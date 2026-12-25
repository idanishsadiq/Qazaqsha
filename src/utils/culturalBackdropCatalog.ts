import {
  BUILTIN_BRAND_ASSETS,
  STUDIO_MEDIA_URLS,
} from '../data/socialStudioData';
import { CURATED_SUBJECT_ASSETS } from '../data/curatedSubjectAssets';
import type {
  CulturalBackdropMode,
  CulturalEventCategory,
  SocialStudioAsset,
} from '../types';
import { resolveStudioAssetUrl } from './socialStudioExport';

export interface CulturalBackdropOption {
  ref: string; // e.g. 'photo://heroLandscape' or 'asset://qazaq-arch-01'
  label: string;
  previewUrl: string;
  group: 'photography' | 'landmarks' | 'culture' | 'history' | 'custom';
  subtitle: string;
}

export const PHOTO_BACKDROP_OPTIONS: CulturalBackdropOption[] = [
  {
    ref: 'photo://heroLandscape',
    label: 'Kazakhstan Steppe & Mountains',
    previewUrl: STUDIO_MEDIA_URLS.heroLandscape,
    group: 'photography',
    subtitle: 'Scenic alpine peaks & open steppe vista',
  },
  {
    ref: 'photo://cityAlmaty',
    label: 'Almaty City & Everyday Life',
    previewUrl: STUDIO_MEDIA_URLS.cityAlmaty,
    group: 'photography',
    subtitle: 'Modern Kazakhstan urban boulevard',
  },
  {
    ref: 'photo://steppeHeritage',
    label: 'Steppe Cultural Heritage',
    previewUrl: STUDIO_MEDIA_URLS.steppeHeritage,
    group: 'photography',
    subtitle: 'Golden grasslands & nomadic heritage mood',
  },
  {
    ref: 'photo://teaHospitality',
    label: 'Kazakh Tea & Hospitality',
    previewUrl: STUDIO_MEDIA_URLS.teaHospitality,
    group: 'photography',
    subtitle: 'Warm tea table & welcoming dastarkhan',
  },
  {
    ref: 'photo://greenBazaar',
    label: 'Almaty Green Bazaar',
    previewUrl: STUDIO_MEDIA_URLS.greenBazaar,
    group: 'photography',
    subtitle: 'Vibrant market abundance & regional produce',
  },
  {
    ref: 'photo://familyHome',
    label: 'Kazakh Family Sanctuary',
    previewUrl: STUDIO_MEDIA_URLS.familyHome,
    group: 'photography',
    subtitle: 'Warm indoor family & cultural atmosphere',
  },
  {
    ref: 'photo://certificateCrest',
    label: 'Qazaqsha Gold Crest Texture',
    previewUrl: STUDIO_MEDIA_URLS.certificateCrest,
    group: 'photography',
    subtitle: 'Formal emerald & brushed-gold ceremonial crest',
  },
];

const PHOTO_KEY_MAP: Record<string, string> = {
  heroLandscape: STUDIO_MEDIA_URLS.heroLandscape,
  teaHospitality: STUDIO_MEDIA_URLS.teaHospitality,
  steppeHeritage: STUDIO_MEDIA_URLS.steppeHeritage,
  teaCulture: STUDIO_MEDIA_URLS.teaCulture,
  greenBazaar: STUDIO_MEDIA_URLS.greenBazaar,
  cityAlmaty: STUDIO_MEDIA_URLS.cityAlmaty,
  familyHome: STUDIO_MEDIA_URLS.familyHome,
  certificateCrest: STUDIO_MEDIA_URLS.certificateCrest,
};

export function resolveCulturalBackdropUrl(ref?: string): string {
  const clean = String(ref || '').trim();
  if (!clean) return '';
  if (clean.startsWith('photo://')) {
    const key = clean.slice('photo://'.length);
    return PHOTO_KEY_MAP[key] || '';
  }
  if (clean.startsWith('asset://')) {
    const id = clean.slice('asset://'.length);
    const curated = CURATED_SUBJECT_ASSETS.find((a) => a.id === id);
    if (curated) return curated.dataUrl;
    const resolved = resolveStudioAssetUrl(clean);
    if (resolved) return resolved;
  }
  return resolveStudioAssetUrl(clean) || clean;
}

export function getAllCuratedCulturalBackdrops(
  customAssets: SocialStudioAsset[] = []
): CulturalBackdropOption[] {
  const curatedSeen = new Set<string>();
  const curatedOptions: CulturalBackdropOption[] = [];

  for (const a of CURATED_SUBJECT_ASSETS) {
    if (!a.dataUrl || curatedSeen.has(a.id)) continue;
    curatedSeen.add(a.id);
    const cat = a.subjectCategory || 'Architecture';
    const group: CulturalBackdropOption['group'] =
      cat === 'History'
        ? 'history'
        : cat === 'Culture' || cat === 'Food'
        ? 'culture'
        : 'landmarks';
    curatedOptions.push({
      ref: `asset://${a.id}`,
      label: a.curatedSubjectLabel || a.name,
      previewUrl: a.dataUrl,
      group,
      subtitle: `${cat} · 4:5 Art`,
    });
  }

  for (const b of BUILTIN_BRAND_ASSETS) {
    if (
      !b.dataUrl ||
      curatedSeen.has(b.id) ||
      b.category !== 'background' ||
      !b.mimeType.startsWith('image/')
    ) {
      continue;
    }
    if (Object.values(PHOTO_KEY_MAP).includes(b.dataUrl)) continue;
    curatedSeen.add(b.id);
    const lowerFolder = `${b.folder} ${b.name}`.toLowerCase();
    const group: CulturalBackdropOption['group'] =
      lowerFolder.includes('history') || lowerFolder.includes('map')
        ? 'history'
        : lowerFolder.includes('culture') ||
          lowerFolder.includes('people') ||
          lowerFolder.includes('ornament') ||
          lowerFolder.includes('oyu')
        ? 'culture'
        : 'landmarks';
    curatedOptions.push({
      ref: `asset://${b.id}`,
      label: b.name,
      previewUrl: b.dataUrl,
      group,
      subtitle: b.folder || 'Qazaqsha Asset',
    });
  }

  const customOptions: CulturalBackdropOption[] = customAssets
    .filter((a) => a.dataUrl && a.dataUrl.startsWith('data:image'))
    .map((a) => ({
      ref: `asset://${a.id}`,
      label: a.name,
      previewUrl: a.dataUrl,
      group: 'custom' as const,
      subtitle: a.folder || 'Custom Upload',
    }));

  return [...PHOTO_BACKDROP_OPTIONS, ...customOptions, ...curatedOptions];
}

export type CulturalGeneratorVisualPreset =
  | 'instagram_mix'
  | 'local_vector_only'
  | 'photo://heroLandscape'
  | 'photo://cityAlmaty'
  | 'photo://steppeHeritage'
  | 'photo://teaHospitality'
  | 'photo://greenBazaar'
  | 'photo://familyHome'
  | 'photo://certificateCrest';

export function buildAutoBackdropPlan(params: {
  slug: string;
  title: string;
  category: CulturalEventCategory;
  slideCount: number;
  preset: CulturalGeneratorVisualPreset;
}): Array<{
  backdropMode: CulturalBackdropMode;
  backgroundImageUrl?: string;
  cardOpacity: number;
  overlayOpacity: number;
  artStatus: 'curated_landmark' | 'local_vector';
  artErrorMessage: string;
}> {
  const { slug, title, category, slideCount, preset } = params;

  if (preset === 'local_vector_only') {
    return Array.from({ length: slideCount }, () => ({
      backdropMode: 'auto_svg',
      cardOpacity: 0.94,
      overlayOpacity: 0.35,
      artStatus: 'local_vector',
      artErrorMessage: '',
    }));
  }

  if (preset.startsWith('photo://')) {
    const label =
      PHOTO_BACKDROP_OPTIONS.find((p) => p.ref === preset)?.label ||
      'Kazakhstan Photography';
    return Array.from({ length: slideCount }, () => ({
      backdropMode: 'full_bleed',
      backgroundImageUrl: preset,
      cardOpacity: 0.88,
      overlayOpacity: 0.42,
      artStatus: 'curated_landmark',
      artErrorMessage: `Photography Backdrop: ${label}`,
    }));
  }

  // Smart Instagram-style mix matching the holiday / cultural celebration
  const hay = `${slug} ${title}`.toLowerCase();
  let pool: string[];

  if (hay.includes('independence') || hay.includes('republic') || hay.includes('sovereign') || hay.includes('constitution')) {
    pool = [
      'photo://heroLandscape',
      'asset://qazaq-city-02', // Almaty Republic Square
      'asset://qazaq-arch-01', // Palace of Peace & Reconciliation
      'photo://cityAlmaty',
      'asset://qazaq-city-01', // Astana Ishim Riverfront
      'photo://steppeHeritage',
      'photo://certificateCrest',
    ];
  } else if (hay.includes('nauryz') || hay.includes('tea') || hay.includes('unity') || hay.includes('family')) {
    pool = [
      'photo://steppeHeritage',
      'photo://teaHospitality',
      'asset://qazaq-food-01',
      'photo://familyHome',
      'photo://greenBazaar',
      'photo://heroLandscape',
    ];
  } else if (hay.includes('capital') || hay.includes('astana') || hay.includes('almaty')) {
    pool = [
      'photo://cityAlmaty',
      'asset://qazaq-city-01',
      'asset://qazaq-arch-01',
      'asset://qazaq-city-02',
      'photo://heroLandscape',
    ];
  } else if (category === 'historical_anniversary') {
    pool = [
      'photo://steppeHeritage',
      'asset://qazaq-city-02',
      'photo://heroLandscape',
      'asset://qazaq-arch-01',
      'photo://certificateCrest',
    ];
  } else {
    pool = [
      'photo://heroLandscape',
      'photo://cityAlmaty',
      'photo://steppeHeritage',
      'photo://teaHospitality',
      'photo://familyHome',
      'photo://greenBazaar',
    ];
  }

  return Array.from({ length: slideCount }, (_, idx) => {
    const ref = pool[idx % pool.length];
    return {
      backdropMode: 'full_bleed',
      backgroundImageUrl: ref,
      cardOpacity: idx === 0 ? 0.84 : 0.9,
      overlayOpacity: idx === 0 ? 0.45 : 0.4,
      artStatus: 'curated_landmark',
      artErrorMessage: `Curated Backdrop · ${ref.replace('photo://', '').replace('asset://', '')}`,
    };
  });
}
