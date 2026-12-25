import { auth } from '../firebase';
import type { PlaceVisionScanResult, SocialStudioAsset } from '../types';
import {
  normalizeCategory,
  normalizeDistractors,
  prepareImageForVisionScan,
  sanitizeSpoilerClue,
} from './guessThePlaceStories';
import { computeAssetFingerprint, savePlaceVisionCache } from './socialStudioSync';

export const AUTO_ORGANIZE_STORAGE_KEY = 'qazaqsha_auto_organized_ids_v1';

let autoOrganizeInFlight = false;

export function isAutoOrganizeInFlight(): boolean {
  return autoOrganizeInFlight;
}

export function setAutoOrganizeInFlight(value: boolean): void {
  autoOrganizeInFlight = value;
}

export function loadAutoOrganizedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(AUTO_ORGANIZE_STORAGE_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.map((x) => String(x))) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

export function persistAutoOrganizedIds(ids: string[]): void {
  if (ids.length === 0) return;
  try {
    const current = loadAutoOrganizedIds();
    for (const id of ids) current.add(id);
    window.localStorage.setItem(
      AUTO_ORGANIZE_STORAGE_KEY,
      JSON.stringify(Array.from(current).slice(-300))
    );
  } catch {
    // Ignore storage write errors
  }
}

export const ORGANIZE_FOLDER_SET = new Set([
  'Brand Marks',
  'Kazakh Ornaments',
  'Kazakhstan Landmarks',
  'Kazakhstan Architecture',
  'Kazakhstan Cities',
  'Kazakhstan Cuisine',
  'Kazakhstan Infrastructure',
  'Monuments & History',
  'Culture & People',
  'Maps & Geography',
  'Editorial Backdrops',
  'Kazakh Alphabet Art',
  'Kazakh Phrase Badges',
  'Carousel & Story Frames',
  'CEFR & Certificates',
  'Custom Uploads',
]);

const ALLOWED_ASSET_CATEGORIES: ReadonlySet<SocialStudioAsset['category']> = new Set([
  'logo',
  'background',
  'ornament',
  'template',
  'audio',
  'upload',
]);

const GENERIC_FILENAME_RE =
  /^(img|image|mage|photo|pic|picture|download|untitled|screenshot|screen[_ -]?shot|gemini[_ -]?generated([_ -]?image)?|chatgpt([_ -]?image)?|dall[_ -]?e|midjourney|whisk|firefly|ideogram|leonardo|flux|imagen|asset|file|copy|new[_ -]?image|whatsapp([_ -]?image)?|telegram|export|canvas|frame|design|output|tmp|temp|pexels|unsplash|istock|shutterstock|freepik|canva|render|slide|overview|batch|sheet|preview|sample|test|draft|final|p\d+|dsc|pxl|\d{2,})([-_ .()a-z0-9]*)$/i;

const HEX_HASH_SUFFIX_RE = /[_-][a-f0-9]{6,}$/i;
const RAW_SLUG_TOKENS_RE = /(?:[-_](?:overview|set[-_ ]?\d+|v\d{1,2}|batch[-_ ]?\d+|part[-_ ]?\d+|draft[-_ ]?\d+|final[-_ ]?\d*|copy[-_ ]?\d*|export[-_ ]?\d*|render[-_ ]?\d*)(?:$|[\s_-])|(?:^|[\s_-])(?:set[-_ ]?\d+|v\d{1,2}|batch[-_ ]?\d+|part[-_ ]?\d+|draft[-_ ]?\d+|render[-_ ]?\d+)(?:$|[\s_-]))/i;

export interface AssetOrganizationOutcome {
  assetId: string;
  previousName: string;
  previousFolder: string;
  previousCategory: SocialStudioAsset['category'];
  previousNotes: string;
  updatedAsset: SocialStudioAsset;
  placeScan: PlaceVisionScanResult;
  source?: 'ai_vision' | 'cached_scan';
}

export function looksLikeRawFilename(name: string): boolean {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length <= 3) return true;
  if (GENERIC_FILENAME_RE.test(cleanName)) return true;
  if (HEX_HASH_SUFFIX_RE.test(cleanName)) return true;
  if (RAW_SLUG_TOKENS_RE.test(cleanName)) return true;
  if (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){2,}/i.test(cleanName)) return true;
  if (/^\d{1,4}[\s_-]+[a-z0-9]/i.test(cleanName)) return true;
  if (/^generated[\s_-]?image/i.test(cleanName)) return true;
  if (/^gemini[\s_-]?generated/i.test(cleanName)) return true;
  // Detect raw snake_case or multi-hyphen kebab-case filenames like 00-overview-set2 or yurt_scene_01
  if (cleanName.includes('_')) return true;
  if ((cleanName.match(/-/g) || []).length >= 2) return true;
  if (/\.(png|jpe?g|webp|svg|gif)$/i.test(cleanName)) return true;
  return false;
}

export function looksUnorganizedAsset(asset: SocialStudioAsset): boolean {
  if (!asset || asset.id.startsWith('__') || !asset.dataUrl?.startsWith('data:image')) {
    return false;
  }
  if (looksLikeRawFilename(asset.name)) return true;
  if (asset.category === 'upload') return true;
  if (!asset.folder || asset.folder === 'Custom Uploads') return true;
  return false;
}

function titleCaseClean(text: string): string {
  const stopWords = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'and', 'by']);
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && stopWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/**
 * Derives a clean editorial name, category, folder, and note from an existing
 * PlaceVisionScanResult description (used for instant offline organization or
 * as a graceful fallback if Gemini Vision hits a temporary quota limit).
 */
export function deriveOrganizationFromVisionScan(
  asset: SocialStudioAsset,
  scan: PlaceVisionScanResult | undefined
): Omit<AssetOrganizationOutcome, 'placeScan'> | null {
  if (!scan) return null;
  const descRaw = [scan.visualSummary, scan.rejectionReason].filter(Boolean).join(' ').trim();
  if (!scan.isGuessablePlace && descRaw.length < 10) return null;

  let nextName = '';
  let nextCategory: SocialStudioAsset['category'] = 'background';
  let nextFolder = 'Editorial Backdrops';
  let nextNotes = '';

  if (scan.isGuessablePlace && scan.placeTitle) {
    nextName = scan.kazakhName && scan.kazakhName !== scan.placeTitle
      ? `${scan.placeTitle} (${scan.kazakhName})`
      : scan.placeTitle;
    nextCategory = 'background';
    if (scan.category === 'Architecture') nextFolder = 'Kazakhstan Architecture';
    else if (scan.category === 'Cities') nextFolder = 'Kazakhstan Cities';
    else if (scan.category === 'History') nextFolder = 'Monuments & History';
    else if (scan.category === 'Infrastructure') nextFolder = 'Kazakhstan Infrastructure';
    else if (scan.category === 'Culture') nextFolder = 'Culture & People';
    else nextFolder = 'Kazakhstan Landmarks';
    nextNotes = (scan.visualSummary || scan.revealFact || `${scan.placeTitle} — ${scan.region}`).slice(0, 240);
  } else {
    const lower = descRaw.toLowerCase();
    // Clean boiler-plate phrases like "The image is a ... rather than a specific recognizable..."
    const coreClause = descRaw
      .replace(/^the image (?:is|shows|depicts|features|appears to be)\s+(?:a|an)?\s*/i, '')
      .replace(/\s*,?\s*(?:rather than|instead of|not)\s+a?\s*specific.*$/i, '')
      .replace(/\s*,?\s*which\s+(?:is|are)\s+not\s+a?\s*recognizable.*$/i, '')
      .replace(/\.+$/, '')
      .trim();

    if (/\b(logo|emblem|crest|wordmark|seal|brand mark|app icon|monogram)\b/.test(lower)) {
      nextCategory = 'logo';
      nextFolder = 'Brand Marks';
    } else if (/\b(ornament|pattern|border|motif|divider|oyu|geometric trim|decorative frame)\b/.test(lower)) {
      nextCategory = 'ornament';
      nextFolder = 'Kazakh Ornaments';
    } else if (/\b(certificate|cefr|badge|alphabet|cyrillic|phrase card|flashcard|template|quote card|carousel frame|story frame|infographic)\b/.test(lower)) {
      nextCategory = 'template';
      if (/\b(certificate|cefr)\b/.test(lower)) nextFolder = 'CEFR & Certificates';
      else if (/\b(alphabet|cyrillic|letter)\b/.test(lower)) nextFolder = 'Kazakh Alphabet Art';
      else if (/\b(phrase|badge|sticker)\b/.test(lower)) nextFolder = 'Kazakh Phrase Badges';
      else nextFolder = 'Carousel & Story Frames';
    } else if (/\b(beshbarmak|baursak|baurtsak|kumis|kymyz|tea|piala|samovar|food|dish|meal|cuisine|astau|shubat|kurt|kazakh dish|plov|manti|samsa|bread|table spread|hospitality table)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Kazakhstan Cuisine';
    } else if (/\b(yurt|kiiz|dombra|dombira|shanyraq|attire|chapan|saukele|eagle|berkut|nomad|horse|rider|people|family|woman|man|musician|dancer|traditional|festival|nauryz|culture|gathering|celebration|craft)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Culture & People';
    } else if (/\b(map|flag|globe|compass|atlas|region outline|border map)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Maps & Geography';
    } else if (/\b(mosque|cathedral|tower|palace|building|architecture|facade|dome|arch|pavilion)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Kazakhstan Architecture';
    } else if (/\b(city|street|skyline|plaza|square|boulevard|almaty|astana|urban|downtown)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Kazakhstan Cities';
    } else if (/\b(metro|train|rail|station|bridge|airport|stadium|rink|road|highway)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Kazakhstan Infrastructure';
    } else if (/\b(mausoleum|petroglyph|ruin|ancient|silk road|monument|statue|memorial|historic)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Monuments & History';
    } else if (/\b(mountain|lake|canyon|steppe|hill|cliff|desert|dune|river|forest|landscape|meadow|valley|night sky)\b/.test(lower)) {
      nextCategory = 'background';
      nextFolder = 'Kazakhstan Landmarks';
    } else if (/\b(screenshot|meme|ui|interface|document|text only)\b/.test(lower)) {
      nextCategory = 'upload';
      nextFolder = 'Custom Uploads';
    } else {
      nextCategory = 'background';
      nextFolder = 'Editorial Backdrops';
    }

    // Build a crisp 3–6 word title from the cleaned visual clause
    const cleanedWords = coreClause
      .replace(/\b(stylized|flat|generic|simple|vector|digital|colorful|modern|artistic)\b/gi, '')
      .replace(/\b(illustration|artwork|image|photo|picture|drawing|graphic|depicting|showing|featuring)\s+of\s+(?:a|an|the)?\s*/gi, '')
      .replace(/\bin\s+(?:traditional|kazakh)\s+attire\b/gi, 'in Traditional Attire')
      .replace(/[,;()]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const rawTitleParts = cleanedWords.split(' ').filter(Boolean).slice(0, 7);
    const hasIllus = /\billustration\b/i.test(lower);
    const isNight = /\bnight|moonlit|stars|evening\b/i.test(lower);
    let builtTitle = titleCaseClean(rawTitleParts.join(' '));
    if (builtTitle.length < 4) {
      builtTitle = `${nextFolder} ${hasIllus ? 'Illustration' : 'Visual'}`;
    } else if (isNight && !/\bnight|moon/i.test(builtTitle)) {
      builtTitle = `Night ${builtTitle}`;
    }
    if (/\byurt\b/i.test(builtTitle) && !/\bkazakh\b/i.test(builtTitle)) {
      builtTitle = builtTitle.replace(/\bYurt\b/i, 'Kazakh Yurt');
    }
    nextName = builtTitle.slice(0, 90);
    if (hasIllus && !/illustration/i.test(coreClause)) {
      nextNotes = `Illustration: ${coreClause}. Ideal for ${nextFolder} posts and stories.`.slice(0, 260);
    } else {
      nextNotes = `${coreClause.charAt(0).toUpperCase()}${coreClause.slice(1)}. Ready for ${nextFolder} posts and stories.`.slice(0, 260);
    }
  }

  return {
    assetId: asset.id,
    previousName: asset.name,
    previousFolder: asset.folder,
    previousCategory: asset.category,
    previousNotes: asset.notes || '',
    updatedAsset: {
      ...asset,
      name: sanitizeAssetName(nextName, asset.name),
      folder: sanitizeFolder(nextFolder, nextCategory),
      category: nextCategory,
      notes: nextNotes.slice(0, 500),
      updatedAtMs: Date.now(),
    },
    source: 'cached_scan',
  };
}

function sanitizeAssetCategory(raw: unknown, fallback: SocialStudioAsset['category']): SocialStudioAsset['category'] {
  const val = String(raw || '').trim() as SocialStudioAsset['category'];
  return ALLOWED_ASSET_CATEGORIES.has(val) ? val : fallback;
}

function sanitizeFolder(raw: unknown, category: SocialStudioAsset['category']): string {
  const candidate = String(raw || '').trim().slice(0, 80);
  if (ORGANIZE_FOLDER_SET.has(candidate)) return candidate;
  if (category === 'logo') return 'Brand Marks';
  if (category === 'ornament') return 'Kazakh Ornaments';
  if (category === 'template') return 'Carousel & Story Frames';
  if (category === 'background') return 'Editorial Backdrops';
  return 'Custom Uploads';
}

function sanitizeAssetName(raw: unknown, fallback: string): string {
  const clean = String(raw || '')
    .replace(/\s+/g, ' ')
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim()
    .slice(0, 140);
  return clean.length >= 2 ? clean : (fallback || 'Brand Asset').slice(0, 140);
}

async function callCategorizeChunkWithRetry(
  idToken: string,
  prepared: Array<{ id: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp'; base64Data: string }>
): Promise<{
  ok: boolean;
  status: number;
  results?: Array<{ assetId: string; analysis: Record<string, unknown> }>;
  partialWarning?: string;
  message?: string;
}> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch('/api/social-studio/categorize-assets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ assets: prepared }),
      });

      const payload = (await resp.json()) as {
        results?: Array<{ assetId: string; analysis: Record<string, unknown> }>;
        partialWarning?: string;
        message?: string;
      };

      if (resp.ok && Array.isArray(payload.results)) {
        return {
          ok: true,
          status: resp.status,
          results: payload.results,
          partialWarning: payload.partialWarning,
        };
      }

      // Do not retry quota/auth/client validation failures
      if (resp.status === 429 || resp.status === 403 || resp.status === 401 || resp.status === 400) {
        return { ok: false, status: resp.status, message: payload.message };
      }

      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      return { ok: false, status: resp.status, message: payload.message };
    } catch (err) {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      return {
        ok: false,
        status: 0,
        message: err instanceof Error ? err.message : 'Network error while naming assets.',
      };
    }
  }
  return { ok: false, status: 0, message: 'Unable to organize assets right now.' };
}

export async function autoNameAndCategorizeAssets(
  assets: SocialStudioAsset[],
  existingPlaceCache: Record<string, PlaceVisionScanResult>,
  options?: {
    onProgress?: (done: number, total: number, currentAssetName: string) => void;
    onAssetOrganized?: (outcome: AssetOrganizationOutcome) => Promise<void>;
    persistPlaceCache?: boolean;
  }
): Promise<{
  outcomes: AssetOrganizationOutcome[];
  updatedPlaceCache: Record<string, PlaceVisionScanResult>;
  errors: string[];
}> {
  const eligible = assets.filter(
    (a) => a && !a.id.startsWith('__') && a.dataUrl?.startsWith('data:image')
  );
  if (eligible.length === 0) {
    return { outcomes: [], updatedPlaceCache: existingPlaceCache, errors: [] };
  }

  const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
  if (!idToken) {
    return {
      outcomes: [],
      updatedPlaceCache: existingPlaceCache,
      errors: ['Please sign in as the Qazaqsha administrator to auto-name and categorize assets.'],
    };
  }

  const nextPlaceCache: Record<string, PlaceVisionScanResult> = { ...existingPlaceCache };
  const outcomes: AssetOrganizationOutcome[] = [];
  const errors: string[] = [];

  // Gentle chunk size (2 per call) to avoid Gemini burst rate limits & ensure reliable retry
  const chunkSize = 2;
  for (let offset = 0; offset < eligible.length; offset += chunkSize) {
    const chunk = eligible.slice(offset, offset + chunkSize);
    options?.onProgress?.(offset, eligible.length, chunk[0]?.name || 'Asset');

    const prepared = (
      await Promise.all(chunk.map((a) => prepareImageForVisionScan(a)))
    ).filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (prepared.length === 0) {
      errors.push(`Skipped ${chunk.map((a) => a.name).join(', ')} (could not decode image).`);
      continue;
    }

    const res = await callCategorizeChunkWithRetry(idToken, prepared);
    if (!res.ok || !res.results) {
      errors.push(res.message || 'Visual naming & categorization failed.');
      // Fall back to existing cached vision descriptions so assets with prior scans still get cleaned up
      for (const fallbackAsset of eligible.slice(offset)) {
        const cachedScan = existingPlaceCache[fallbackAsset.id];
        const derived = deriveOrganizationFromVisionScan(fallbackAsset, cachedScan);
        if (!derived || !cachedScan) continue;
        const fallbackOutcome: AssetOrganizationOutcome = {
          ...derived,
          placeScan: cachedScan,
        };
        try {
          await options?.onAssetOrganized?.(fallbackOutcome);
          outcomes.push(fallbackOutcome);
        } catch {
          // Keep original error message intact
        }
      }
      break;
    }

    const now = Date.now();
    for (const item of res.results) {
      const asset = chunk.find((a) => a.id === item.assetId);
      if (!asset) continue;
      const raw = item.analysis || {};

      const nextCategory = sanitizeAssetCategory(raw.assetCategory, asset.category);
      const nextFolder = sanitizeFolder(raw.suggestedFolder, nextCategory);
      const nextName = sanitizeAssetName(raw.suggestedName, asset.name);
      const rawNotes = String(raw.notes || '').replace(/\s+/g, ' ').trim();
      const nextNotes = (rawNotes || asset.notes || `${nextName} (${nextFolder})`).slice(0, 500);

      const updatedAsset: SocialStudioAsset = {
        ...asset,
        name: nextName,
        folder: nextFolder,
        category: nextCategory,
        notes: nextNotes,
        updatedAtMs: now,
      };

      // Also build/refresh PlaceVisionScanResult so Guess the Place stays in sync with zero extra API calls
      const placeCat = normalizeCategory(raw.placeCategory);
      const placeTitle = typeof raw.placeTitle === 'string' ? raw.placeTitle.trim() : '';
      const confidence =
        raw.confidence === 'high' || raw.confidence === 'medium' || raw.confidence === 'low'
          ? raw.confidence
          : 'low';
      const validPlace =
        Boolean(raw.isGuessablePlace) && confidence !== 'low' && placeTitle.length >= 2;
      const kazakhName =
        typeof raw.kazakhName === 'string' && raw.kazakhName.trim()
          ? raw.kazakhName.trim()
          : placeTitle;

      const placeScan: PlaceVisionScanResult = {
        assetId: asset.id,
        fingerprint: computeAssetFingerprint(updatedAsset),
        isGuessablePlace: validPlace,
        isKazakhstanPlace: Boolean(raw.isKazakhstanPlace),
        confidence,
        rejectionReason: validPlace
          ? ''
          : typeof raw.rejectionReason === 'string' && raw.rejectionReason.trim()
            ? raw.rejectionReason.trim()
            : 'No recognizable landmark, monument, or geographical place was visually detected.',
        visualSummary: nextNotes.slice(0, 220),
        placeTitle: validPlace ? placeTitle : '',
        kazakhName: validPlace ? kazakhName : '',
        translit:
          validPlace && typeof raw.translit === 'string' && raw.translit.trim()
            ? raw.translit.trim()
            : 'Kazakhstan Landmark',
        category: placeCat,
        region:
          validPlace && typeof raw.region === 'string' && raw.region.trim()
            ? raw.region.trim()
            : Boolean(raw.isKazakhstanPlace)
              ? 'Kazakhstan'
              : 'World Landmark',
        cluePrompt:
          validPlace && typeof raw.cluePrompt === 'string' && raw.cluePrompt.trim()
            ? sanitizeSpoilerClue(raw.cluePrompt, placeTitle, kazakhName)
            : 'Look closely at the architectural silhouette and landscape features.',
        revealFact:
          validPlace && typeof raw.revealFact === 'string' && raw.revealFact.trim()
            ? raw.revealFact.trim()
            : `${placeTitle} — practice describing landmarks in Kazakh: "Бұл өте әдемі жер!"`,
        distractors: normalizeDistractors(raw.distractors, placeTitle, placeCat),
        scannedAtMs: now,
      };

      nextPlaceCache[asset.id] = placeScan;

      const outcome: AssetOrganizationOutcome = {
        assetId: asset.id,
        previousName: asset.name,
        previousFolder: asset.folder,
        previousCategory: asset.category,
        previousNotes: asset.notes || '',
        updatedAsset,
        placeScan,
        source: 'ai_vision',
      };

      try {
        await options?.onAssetOrganized?.(outcome);
      } catch (err) {
        errors.push(
          `Saved "${nextName}" locally, failed Firestore update: ${err instanceof Error ? err.message : 'Unknown error'}`
        );
      }
      outcomes.push(outcome);
    }

    options?.onProgress?.(Math.min(offset + chunk.length, eligible.length), eligible.length, chunk[chunk.length - 1]?.name || 'Asset');

    if (res.partialWarning) {
      errors.push(res.partialWarning);
      break;
    }
  }

  if (options?.persistPlaceCache !== false && outcomes.length > 0) {
    try {
      await savePlaceVisionCache(nextPlaceCache);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Unable to save visual recognition cache.');
    }
  }

  return {
    outcomes,
    updatedPlaceCache: nextPlaceCache,
    errors,
  };
}
