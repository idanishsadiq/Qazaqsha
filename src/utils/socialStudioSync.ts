import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { buildSeedSocialStudioItems } from '../data/socialStudioData';
import type {
  PlaceVisionScanResult,
  SocialStudioAsset,
  SocialStudioItem,
  SocialStudioMetric,
  SocialStudioVersion,
} from '../types';

const LEGACY_POSTED_STORAGE_KEY = 'qazaqsha_admin_ig_posted_v1';
let seedRunPromise: Promise<SocialStudioItem[]> | null = null;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

function sanitizeAssetRef(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') && trimmed.length > 600) {
    return '';
  }
  return trimmed.slice(0, 600);
}

export function buildSafeSocialStudioPayload(item: SocialStudioItem) {
  return {
    id: sanitizeId(item.id),
    title: String(item.title || 'Untitled Qazaqsha Post').slice(0, 240),
    contentType: item.contentType,
    format: item.format,
    designTheme: String(item.designTheme || 'heritage_editorial').slice(0, 64),
    pillar: String(item.pillar || 'Kazakh Language').slice(0, 120),
    status: item.status,
    platform: item.platform,
    platforms: (item.platforms?.length ? item.platforms : [item.platform]).slice(0, 6),
    scheduledDate: String(item.scheduledDate || '').slice(0, 20),
    scheduledTime: String(item.scheduledTime || '18:00').slice(0, 20),
    bestTime: String(item.bestTime || '18:00 Almaty Time').slice(0, 60),
    dayNumber: Math.max(0, Math.min(9999, Math.round(Number(item.dayNumber) || 0))),
    hook: String(item.hook || '').slice(0, 500),
    caption: String(item.caption || '').slice(0, 4500),
    hashtags: String(item.hashtags || '').slice(0, 1500),
    cta: String(item.cta || '').slice(0, 400),
    altText: String(item.altText || '').slice(0, 800),
    bilingualNote: String(item.bilingualNote || '').slice(0, 1500),
    suggestedVisuals: String(item.suggestedVisuals || '').slice(0, 1000),
    backgroundAssetUrl: sanitizeAssetRef(item.backgroundAssetUrl),
    captionVariations: (item.captionVariations || []).slice(0, 6).map((v) => String(v).slice(0, 1200)),
    slides: (item.slides || []).slice(0, 15).map((s, idx) => ({
      id: String(s.id || `s-${idx + 1}`).slice(0, 80),
      headline: String(s.headline || '').slice(0, 200),
      kazakh: String(s.kazakh || '').slice(0, 240),
      translit: String(s.translit || '').slice(0, 240),
      english: String(s.english || '').slice(0, 300),
      body: String(s.body || '').slice(0, 600),
      role: String(s.role || '').slice(0, 80),
      bgTint: String(s.bgTint || '').slice(0, 40),
      accentColor: String(s.accentColor || '').slice(0, 40),
      fontScale: typeof s.fontScale === 'number' ? s.fontScale : 1,
      ornamentStyle: s.ornamentStyle || 'diamond',
      backgroundImageUrl: sanitizeAssetRef(s.backgroundImageUrl),
      overlayOpacity:
        typeof s.overlayOpacity === 'number'
          ? Math.max(0, Math.min(0.95, s.overlayOpacity))
          : 0.56,
      ...(typeof s.cardOpacity === 'number'
        ? { cardOpacity: Math.max(0, Math.min(1, s.cardOpacity)) }
        : {}),
      ...(s.cardTextMode ? { cardTextMode: s.cardTextMode } : {}),
    })),
    stories: (item.stories || []).slice(0, 10).map((st, idx) => ({
      id: String(st.id || `st-${idx + 1}`).slice(0, 80),
      title: String(st.title || '').slice(0, 200),
      kazakh: String(st.kazakh || '').slice(0, 240),
      translit: String(st.translit || '').slice(0, 240),
      english: String(st.english || '').slice(0, 300),
      body: String(st.body || '').slice(0, 500),
      stickerType: st.stickerType || 'none',
      stickerPrompt: String(st.stickerPrompt || '').slice(0, 240),
      stickerOptions: (st.stickerOptions || []).slice(0, 4).map((o) => String(o).slice(0, 120)),
      correctOptionIndex: Math.max(0, Math.min(3, Math.round(Number(st.correctOptionIndex) || 0))),
      backgroundImageUrl: sanitizeAssetRef(st.backgroundImageUrl),
      ...(typeof st.overlayOpacity === 'number'
        ? { overlayOpacity: Math.max(0, Math.min(0.95, st.overlayOpacity)) }
        : {}),
      ...(typeof st.cardOpacity === 'number'
        ? { cardOpacity: Math.max(0, Math.min(1, st.cardOpacity)) }
        : {}),
      ...(st.storyLayout ? { storyLayout: st.storyLayout } : {}),
      ...(st.storyImageFit ? { storyImageFit: st.storyImageFit } : {}),
      ...(st.stickerRenderStyle ? { stickerRenderStyle: st.stickerRenderStyle } : {}),
      ...(st.clueDifficulty ? { clueDifficulty: st.clueDifficulty } : {}),
      ...(st.vocabHighlight ? { vocabHighlight: String(st.vocabHighlight).slice(0, 180) } : {}),
    })),
    reelScenes: (item.reelScenes || []).slice(0, 16).map((sc, idx) => ({
      id: String(sc.id || `sc-${idx + 1}`).slice(0, 80),
      title: String(sc.title || '').slice(0, 180),
      durationSec: Math.max(1, Math.min(120, Math.round(Number(sc.durationSec) || 5))),
      visualCue: String(sc.visualCue || '').slice(0, 300),
      onScreenKazakh: String(sc.onScreenKazakh || '').slice(0, 240),
      translit: String(sc.translit || '').slice(0, 240),
      subtitleEn: String(sc.subtitleEn || '').slice(0, 300),
      voiceoverText: String(sc.voiceoverText || '').slice(0, 600),
      transition: sc.transition || 'slide',
    })),
    quizData: {
      quizType: item.quizData?.quizType || 'mcq',
      weeklyDayTag: String(item.quizData?.weeklyDayTag || 'Daily').slice(0, 40),
      question: String(item.quizData?.question || '').slice(0, 350),
      kazakhFocus: String(item.quizData?.kazakhFocus || '').slice(0, 200),
      options: (item.quizData?.options || []).slice(0, 5).map((o) => String(o).slice(0, 200)),
      correctIndex: Math.max(0, Math.min(4, Math.round(Number(item.quizData?.correctIndex) || 0))),
      explanation: String(item.quizData?.explanation || '').slice(0, 600),
      difficulty: item.quizData?.difficulty || 'A1',
      category: String(item.quizData?.category || 'Vocabulary').slice(0, 80),
    },
    animationConfig: {
      preset: item.animationConfig?.preset || 'word_reveal',
      speed: item.animationConfig?.speed || 'normal',
      durationSec: Math.max(2, Math.min(30, Math.round(Number(item.animationConfig?.durationSec) || 4))),
      bgMotion: item.animationConfig?.bgMotion || 'ornament_drift',
      textReveal: item.animationConfig?.textReveal || 'slide_up',
      highlightKazakhLetters: String(item.animationConfig?.highlightKazakhLetters || '').slice(0, 80),
      loopCount: Math.max(0, Math.min(10, Math.round(Number(item.animationConfig?.loopCount) || 0))),
    },
    qcChecklist: {
      kazakhSpellingVerified: Boolean(item.qcChecklist?.kazakhSpellingVerified),
      grammarVerified: Boolean(item.qcChecklist?.grammarVerified),
      translationVerified: Boolean(item.qcChecklist?.translationVerified),
      pronunciationGuideVerified: Boolean(item.qcChecklist?.pronunciationGuideVerified),
      examplesVerified: Boolean(item.qcChecklist?.examplesVerified),
      culturalAccuracyVerified: Boolean(item.qcChecklist?.culturalAccuracyVerified),
      brandSpellingVerified: Boolean(item.qcChecklist?.brandSpellingVerified),
      adminReviewed: Boolean(item.qcChecklist?.adminReviewed),
      reviewerNotes: String(item.qcChecklist?.reviewerNotes || '').slice(0, 500),
    },
    notes: String(item.notes || '').slice(0, 1500),
    isSeededDay: Boolean(item.isSeededDay),
    versionNumber: Math.max(1, Math.min(10000, Math.round(Number(item.versionNumber) || 1))),
    publishedAtMs: Math.max(0, Math.round(Number(item.publishedAtMs) || 0)),
    createdAtMs: Math.max(1, Math.round(Number(item.createdAtMs) || Date.now())),
    updatedAtMs: Math.max(1, Math.round(Number(item.updatedAtMs) || Date.now())),
  };
}

export async function ensureSeededSocialStudioItems(): Promise<SocialStudioItem[]> {
  if (seedRunPromise) return seedRunPromise;
  seedRunPromise = (async () => {
    let legacyPosted: string[] = [];
    try {
      const raw = localStorage.getItem(LEGACY_POSTED_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) {
        legacyPosted = parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Ignore storage read failure
    }

    const seeds = buildSeedSocialStudioItems(legacyPosted);
    try {
      const existingSnap = await getDocs(query(collection(db, 'socialStudioItems'), limit(150)));
      const existingMap = new Map<string, SocialStudioItem>();
      for (const docSnap of existingSnap.docs) {
        existingMap.set(docSnap.id, docSnap.data() as SocialStudioItem);
      }
      const missing = seeds.filter((seed) => !existingMap.has(seed.id));
      for (const item of missing) {
        const safe = buildSafeSocialStudioPayload(item);
        await setDoc(doc(db, 'socialStudioItems', safe.id), {
          ...safe,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Refresh stale copy or upgrade Days 04–14 to the rich 4–5 slide 30-day curriculum
      // while NEVER overwriting Days 01–03 or already-published posts.
      const hasStaleSeedCopy = (existing: SocialStudioItem): boolean => {
        if ((existing.dayNumber || 0) >= 1 && (existing.dayNumber || 0) <= 3) {
          return false;
        }
        const allText = JSON.stringify({
          hook: existing.hook,
          caption: existing.caption,
          slides: existing.slides,
        });
        return (
          allText.includes('"Рақмет! · Ақ жол!"') ||
          allText.includes('teel-DEE uy-REN') ||
          allText.includes('(Рақмет сізге)') ||
          allText.includes('yeh-KEH') ||
          allText.includes('audio flashbacks') ||
          allText.includes('eh-keh-lee-ngyz-SHEE') ||
          allText.includes('keh-shee-ree-NEEZ') ||
          allText.includes('Please / You’re welcome') ||
          allText.includes('A) Goodbye  ·  B) Wonderful') ||
          allText.includes('True or False: What does')
        );
      };

      const needsCurriculum30Upgrade = (
        existing: SocialStudioItem,
        seed: SocialStudioItem
      ): boolean => {
        if (!existing.isSeededDay) return false;
        const dayNum = seed.dayNumber || 0;
        if (dayNum < 4 || dayNum > 14) return false;
        if (existing.status === 'published') return false;
        return !String(existing.notes || '').includes('[30d-v2]');
      };

      for (const seed of seeds) {
        const existing = existingMap.get(seed.id);
        if (!existing) continue;
        // Strictly preserve Days 01–03 since the user has already posted from them
        if ((seed.dayNumber || 0) >= 1 && (seed.dayNumber || 0) <= 3) continue;

        const stale = hasStaleSeedCopy(existing);
        const upgradeV2 = needsCurriculum30Upgrade(existing, seed);
        if (!stale && !upgradeV2) continue;

        const patched: SocialStudioItem = {
          ...existing,
          title: upgradeV2 ? seed.title : existing.title,
          contentType: upgradeV2 ? seed.contentType : existing.contentType,
          format: upgradeV2 ? seed.format : existing.format,
          pillar: upgradeV2 ? seed.pillar : existing.pillar,
          hook: seed.hook,
          caption: seed.caption,
          hashtags: upgradeV2 ? seed.hashtags : existing.hashtags,
          cta: upgradeV2 ? seed.cta : existing.cta,
          altText: upgradeV2 ? seed.altText : existing.altText,
          captionVariations: upgradeV2 ? seed.captionVariations : existing.captionVariations,
          slides: seed.slides,
          stories: seed.stories,
          reelScenes: seed.reelScenes,
          quizData: seed.quizData,
          bilingualNote: seed.bilingualNote,
          notes: upgradeV2 ? seed.notes : existing.notes,
          versionNumber: upgradeV2
            ? Math.max(2, (existing.versionNumber || 1) + 1)
            : existing.versionNumber || 1,
          updatedAtMs: Date.now(),
        };
        const safe = buildSafeSocialStudioPayload(patched);
        await setDoc(
          doc(db, 'socialStudioItems', safe.id),
          {
            ...safe,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      return existingSnap.docs.map((d) => d.data() as SocialStudioItem);
    } catch (err) {
      seedRunPromise = null;
      handleFirestoreError(err, OperationType.LIST, 'socialStudioItems');
    }
  })();
  return seedRunPromise;
}

export function subscribeSocialStudioItems(
  onData: (items: SocialStudioItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'socialStudioItems';
  const q = query(collection(db, path), orderBy('updatedAtMs', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as SocialStudioItem);
      onData(list);
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        console.warn(`Firestore listener error (${path}):`, err);
      }
    }
  );
}

export async function saveSocialStudioItem(
  item: SocialStudioItem,
  isNew: boolean,
  versionSummary?: string
): Promise<SocialStudioItem> {
  const now = Date.now();
  const nextItem: SocialStudioItem = {
    ...item,
    id: sanitizeId(item.id),
    versionNumber: isNew ? 1 : (item.versionNumber || 1) + (versionSummary ? 1 : 0),
    createdAtMs: item.createdAtMs || now,
    updatedAtMs: now,
  };
  const safe = buildSafeSocialStudioPayload(nextItem);
  const path = `socialStudioItems/${safe.id}`;
  const docRef = doc(db, 'socialStudioItems', safe.id);
  try {
    let actuallyNew = isNew;
    if (!actuallyNew) {
      const existingSnap = await getDoc(docRef);
      if (!existingSnap.exists()) {
        actuallyNew = true;
      }
    }

    await setDoc(
      docRef,
      actuallyNew
        ? {
            ...safe,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
        : {
            ...safe,
            updatedAt: serverTimestamp(),
          },
      { merge: !actuallyNew }
    );

    if (versionSummary) {
      const versionId = sanitizeId(`v${safe.versionNumber}_${now}`);
      const versionPath = `socialStudioItems/${safe.id}/versions/${versionId}`;
      try {
        await setDoc(doc(db, 'socialStudioItems', safe.id, 'versions', versionId), {
          versionId,
          itemId: safe.id,
          versionNumber: safe.versionNumber,
          summary: versionSummary.slice(0, 240),
          snapshot: {
            title: safe.title,
            designTheme: safe.designTheme,
            hook: safe.hook,
            caption: safe.caption,
            hashtags: safe.hashtags,
            slides: safe.slides,
            stories: safe.stories,
            reelScenes: safe.reelScenes,
          },
          savedByEmail: (auth.currentUser?.email || 'hello.qazaqsha@gmail.com').slice(0, 160),
          createdAtMs: now,
          createdAt: serverTimestamp(),
        });
      } catch (vErr) {
        handleFirestoreError(vErr, OperationType.CREATE, versionPath);
      }
    }
    return nextItem;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSocialStudioItem(itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `socialStudioItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'socialStudioItems', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchSocialStudioVersions(itemId: string): Promise<SocialStudioVersion[]> {
  const safeId = sanitizeId(itemId);
  const path = `socialStudioItems/${safeId}/versions`;
  try {
    const snap = await getDocs(
      query(collection(db, 'socialStudioItems', safeId, 'versions'), orderBy('createdAtMs', 'desc'), limit(20))
    );
    return snap.docs.map((d) => d.data() as SocialStudioVersion);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export const HIDDEN_BUILTIN_ASSETS_DOC_ID = 'system_hidden_builtin_assets';

export function parseHiddenBuiltinAssetIds(assets: SocialStudioAsset[]): string[] {
  const tombstone = assets.find((a) => a.id === HIDDEN_BUILTIN_ASSETS_DOC_ID);
  if (!tombstone?.dataUrl?.startsWith('deleted:')) return [];
  try {
    const parsed = JSON.parse(tombstone.dataUrl.slice('deleted:'.length)) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function saveHiddenBuiltinAssetIds(ids: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(ids.filter((x) => typeof x === 'string' && x.length > 0)));
  const now = Date.now();
  const docRef = doc(db, 'socialStudioAssets', HIDDEN_BUILTIN_ASSETS_DOC_ID);
  const path = `socialStudioAssets/${HIDDEN_BUILTIN_ASSETS_DOC_ID}`;
  try {
    const existingSnap = await getDoc(docRef);
    const actuallyNew = !existingSnap.exists();
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<SocialStudioAsset>)
      : null;

    const payload = {
      id: HIDDEN_BUILTIN_ASSETS_DOC_ID,
      name: 'Hidden Built-in Assets',
      folder: '__system__',
      category: 'upload' as const,
      mimeType: 'application/json',
      width: 0,
      height: 0,
      dataUrl: `deleted:${JSON.stringify(uniqueIds)}`.slice(0, 649000),
      notes: 'Deleted built-in asset IDs',
      createdAtMs: Number(existingData?.createdAtMs) || now,
      updatedAtMs: now,
    };

    await setDoc(
      docRef,
      actuallyNew
        ? { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
        : { ...payload, updatedAt: serverTimestamp() },
      { merge: !actuallyNew }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export const PLACE_VISION_CACHE_DOC_ID = 'system_place_vision_cache';

export function computeAssetFingerprint(asset: Pick<SocialStudioAsset, 'dataUrl' | 'mimeType' | 'width' | 'height'>): string {
  const src = String(asset.dataUrl || '');
  const head = src.slice(0, 64);
  const tail = src.slice(-48);
  return `${asset.mimeType}:${asset.width}x${asset.height}:${src.length}:${head}:${tail}`;
}

export function parsePlaceVisionCache(
  assets: SocialStudioAsset[]
): Record<string, PlaceVisionScanResult> {
  const cacheDoc = assets.find((a) => a.id === PLACE_VISION_CACHE_DOC_ID);
  if (!cacheDoc?.dataUrl?.startsWith('vision:')) return {};
  try {
    const parsed = JSON.parse(cacheDoc.dataUrl.slice('vision:'.length)) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    return parsed as Record<string, PlaceVisionScanResult>;
  } catch {
    return {};
  }
}

export async function savePlaceVisionCache(
  cache: Record<string, PlaceVisionScanResult>
): Promise<void> {
  const now = Date.now();
  const docRef = doc(db, 'socialStudioAssets', PLACE_VISION_CACHE_DOC_ID);
  const path = `socialStudioAssets/${PLACE_VISION_CACHE_DOC_ID}`;
  // Keep compact within Firestore 650KB string limit
  const entries = Object.entries(cache).slice(-250);
  const serialized = `vision:${JSON.stringify(Object.fromEntries(entries))}`.slice(0, 649000);
  try {
    const existingSnap = await getDoc(docRef);
    const actuallyNew = !existingSnap.exists();
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<SocialStudioAsset>)
      : null;

    const payload = {
      id: PLACE_VISION_CACHE_DOC_ID,
      name: 'AI Place Vision Cache',
      folder: '__system__',
      category: 'upload' as const,
      mimeType: 'application/json',
      width: 0,
      height: 0,
      dataUrl: serialized,
      notes: 'Visual place recognition cache (ignores filenames)',
      createdAtMs: Number(existingData?.createdAtMs) || now,
      updatedAtMs: now,
    };

    await setDoc(
      docRef,
      actuallyNew
        ? { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
        : { ...payload, updatedAt: serverTimestamp() },
      { merge: !actuallyNew }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeSocialStudioAssets(
  onData: (assets: SocialStudioAsset[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'socialStudioAssets';
  const q = query(collection(db, path), orderBy('updatedAtMs', 'desc'), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as SocialStudioAsset));
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        console.warn(`Firestore listener error (${path}):`, err);
      }
    }
  );
}

export async function saveSocialStudioAsset(
  asset: SocialStudioAsset,
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(asset.id);
  const now = Date.now();
  const path = `socialStudioAssets/${safeId}`;
  const trimmedDataUrl = String(asset.dataUrl || '').trim();
  if (!trimmedDataUrl) {
    throw new Error('Asset data URL cannot be empty.');
  }
  const payload = {
    id: safeId,
    name: String(asset.name || 'Untitled Asset').slice(0, 140),
    folder: String(asset.folder || 'Custom Uploads').slice(0, 80),
    category: asset.category || 'upload',
    mimeType: String(asset.mimeType || 'image/webp').slice(0, 80),
    width: Math.max(0, Math.min(8000, Math.round(Number(asset.width) || 0))),
    height: Math.max(0, Math.min(8000, Math.round(Number(asset.height) || 0))),
    dataUrl: trimmedDataUrl.slice(0, 649000),
    notes: String(asset.notes || '').slice(0, 500),
    createdAtMs: asset.createdAtMs || now,
    updatedAtMs: now,
  };
  const docRef = doc(db, 'socialStudioAssets', safeId);
  try {
    let actuallyNew = isNew;
    if (!actuallyNew) {
      const snap = await getDoc(docRef);
      if (!snap.exists()) actuallyNew = true;
    }
    await setDoc(
      docRef,
      actuallyNew
        ? { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
        : { ...payload, updatedAt: serverTimestamp() },
      { merge: !actuallyNew }
    );
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSocialStudioAsset(assetId: string): Promise<void> {
  const safeId = sanitizeId(assetId);
  try {
    await deleteDoc(doc(db, 'socialStudioAssets', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `socialStudioAssets/${safeId}`);
  }
}

export function subscribeSocialStudioAnalytics(
  onData: (metrics: SocialStudioMetric[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'socialStudioAnalytics';
  const q = query(collection(db, path), orderBy('updatedAtMs', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as SocialStudioMetric));
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        console.warn(`Firestore listener error (${path}):`, err);
      }
    }
  );
}

export async function saveSocialStudioMetric(
  metric: SocialStudioMetric,
  isNew: boolean
): Promise<void> {
  const safeId = sanitizeId(metric.id);
  const now = Date.now();
  const path = `socialStudioAnalytics/${safeId}`;
  const docRef = doc(db, 'socialStudioAnalytics', safeId);
  const clampInt = (n: number) => Math.max(0, Math.min(100_000_000, Math.round(Number(n) || 0)));

  try {
    const existingSnap = await getDoc(docRef);
    const actuallyNew = isNew && !existingSnap.exists() ? true : !existingSnap.exists();
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Partial<SocialStudioMetric>)
      : null;

    const payload = {
      id: safeId,
      itemId: String(metric.itemId || '').slice(0, 128),
      itemTitle: String(metric.itemTitle || 'Qazaqsha Post').slice(0, 240),
      category: String(metric.category || 'Vocabulary').slice(0, 100),
      format: String(metric.format || 'carousel').slice(0, 40),
      platform: metric.platform || 'instagram',
      dateLabel: String(metric.dateLabel || new Date().toISOString().slice(0, 10)).slice(0, 40),
      reach: clampInt(metric.reach),
      impressions: clampInt(metric.impressions),
      likes: clampInt(metric.likes),
      comments: clampInt(metric.comments),
      shares: clampInt(metric.shares),
      saves: clampInt(metric.saves),
      storyViews: clampInt(metric.storyViews),
      storyInteractions: clampInt(metric.storyInteractions),
      pollResponses: clampInt(metric.pollResponses),
      reelViews: clampInt(metric.reelViews),
      avgWatchSeconds: Math.max(0, Math.min(3600, Number(metric.avgWatchSeconds) || 0)),
      profileVisits: clampInt(metric.profileVisits),
      followersGained: clampInt(metric.followersGained),
      notes: String(metric.notes || '').slice(0, 600),
      createdAtMs: Number(existingData?.createdAtMs) || metric.createdAtMs || now,
      updatedAtMs: now,
    };

    await setDoc(
      docRef,
      actuallyNew
        ? { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
        : { ...payload, updatedAt: serverTimestamp() },
      { merge: !actuallyNew }
    );
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSocialStudioMetric(metricId: string): Promise<void> {
  const safeId = sanitizeId(metricId);
  try {
    await deleteDoc(doc(db, 'socialStudioAnalytics', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `socialStudioAnalytics/${safeId}`);
  }
}
