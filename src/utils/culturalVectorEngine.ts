import type {
  CulturalArtStyleId,
  CulturalBackgroundVariant,
  CulturalCarouselSlide,
  CulturalEventCategory,
  CulturalIllustrationFamily,
  CulturalIllustrationPlacement,
  CulturalOrnamentPlacement,
  CulturalTypographyStyle,
  CulturalVectorCompositionConfig,
} from '../types';

export interface DesignThemeSpec {
  id: CulturalArtStyleId;
  label: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  surfaceTint: string;
  cardBg: string;
  headerBg: string;
  ink: string;
  inkSoft: string;
  gold: string;
  accent: string;
  hairline: string;
  dark: boolean;
}

export const DESIGN_THEMES: Record<CulturalArtStyleId, DesignThemeSpec> = {
  heritage_editorial: {
    id: 'heritage_editorial',
    label: 'Heritage Editorial',
    subtitle: 'Warm ivory paper, forest emerald ink & brushed Kazakh gold',
    bgTop: '#FAF4E8',
    bgBottom: '#EFE4CE',
    surfaceTint: '#F4EBD7',
    cardBg: 'rgba(255, 253, 248, 0.94)',
    headerBg: '#173F35',
    ink: '#173F35',
    inkSoft: '#3A5F54',
    gold: '#B89352',
    accent: '#2A7B74',
    hairline: 'rgba(23, 63, 53, 0.16)',
    dark: false,
  },
  minimal_gold_lineart: {
    id: 'minimal_gold_lineart',
    label: 'Minimal Gold Line Art',
    subtitle: 'Crisp alabaster canvas with fine architectural gold ink',
    bgTop: '#FCF9F2',
    bgBottom: '#F5EFE0',
    surfaceTint: '#F8F2E4',
    cardBg: 'rgba(255, 254, 250, 0.95)',
    headerBg: '#142621',
    ink: '#142621',
    inkSoft: '#4B5C56',
    gold: '#C4A063',
    accent: '#9B7845',
    hairline: 'rgba(196, 160, 99, 0.34)',
    dark: false,
  },
  historical_archive: {
    id: 'historical_archive',
    label: 'Historical Archive',
    subtitle: 'Archival cream parchment, sepia ink & institutional grid',
    bgTop: '#F5EFE2',
    bgBottom: '#E6DBC4',
    surfaceTint: '#ECE2CE',
    cardBg: 'rgba(252, 248, 239, 0.93)',
    headerBg: '#2A2118',
    ink: '#2A2118',
    inkSoft: '#5D4D3C',
    gold: '#9B7845',
    accent: '#2B6E68',
    hairline: 'rgba(42, 33, 24, 0.18)',
    dark: false,
  },
  contemporary_cultural_mag: {
    id: 'contemporary_cultural_mag',
    label: 'Contemporary Cultural Magazine',
    subtitle: 'Deep Caspian navy & luminous turquoise editorial contrast',
    bgTop: '#0F2447',
    bgBottom: '#163260',
    surfaceTint: '#132B54',
    cardBg: 'rgba(14, 34, 68, 0.90)',
    headerBg: '#0B1B36',
    ink: '#FAF4E8',
    inkSoft: '#C2D1E3',
    gold: '#D2AE6D',
    accent: '#48A999',
    hairline: 'rgba(210, 174, 109, 0.28)',
    dark: true,
  },
  traditional_kazakh_ornament: {
    id: 'traditional_kazakh_ornament',
    label: 'Traditional Kazakh Ornament',
    subtitle: 'Deep emerald field with classic qoshqar-muiiz gold filigree',
    bgTop: '#0E241E',
    bgBottom: '#173F35',
    surfaceTint: '#123128',
    cardBg: 'rgba(14, 36, 30, 0.90)',
    headerBg: '#091B16',
    ink: '#FAF4E8',
    inkSoft: '#CFE2D8',
    gold: '#C4A063',
    accent: '#4FB0A0',
    hairline: 'rgba(196, 160, 99, 0.30)',
    dark: true,
  },
  modern_educational_infographic: {
    id: 'modern_educational_infographic',
    label: 'Modern Educational Infographic',
    subtitle: 'Clean stone white with structured turquoise & navy clarity',
    bgTop: '#F6F8F7',
    bgBottom: '#EAEFED',
    surfaceTint: '#E4ECE9',
    cardBg: 'rgba(255, 255, 255, 0.95)',
    headerBg: '#0F2447',
    ink: '#0F2447',
    inkSoft: '#435870',
    gold: '#9B7845',
    accent: '#1E7A70',
    hairline: 'rgba(15, 36, 71, 0.14)',
    dark: false,
  },
  elegant_typography: {
    id: 'elegant_typography',
    label: 'Elegant Typography',
    subtitle: 'Soft museum cream celebrating refined Kazakh & Latin lettering',
    bgTop: '#F9F5EB',
    bgBottom: '#F1E8D5',
    surfaceTint: '#F4ECDA',
    cardBg: 'rgba(255, 252, 245, 0.95)',
    headerBg: '#173F35',
    ink: '#173F35',
    inkSoft: '#4F5E57',
    gold: '#A67F43',
    accent: '#0F2447',
    hairline: 'rgba(166, 127, 67, 0.28)',
    dark: false,
  },
  // Backward-compatible aliases mapped seamlessly to the 7 core themes
  ivory_gold_heritage: {
    id: 'ivory_gold_heritage',
    label: 'Heritage Editorial (Classic)',
    subtitle: 'Warm ivory paper, forest emerald ink & brushed gold',
    bgTop: '#FAF4E8',
    bgBottom: '#EFE4CE',
    surfaceTint: '#F4EBD7',
    cardBg: 'rgba(255, 253, 248, 0.94)',
    headerBg: '#173F35',
    ink: '#173F35',
    inkSoft: '#3A5F54',
    gold: '#B89352',
    accent: '#2A7B74',
    hairline: 'rgba(23, 63, 53, 0.16)',
    dark: false,
  },
  navy_steppe_lineart: {
    id: 'navy_steppe_lineart',
    label: 'Contemporary Navy Line Art',
    subtitle: 'Deep Caspian navy & steppe gold',
    bgTop: '#0F2447',
    bgBottom: '#163260',
    surfaceTint: '#132B54',
    cardBg: 'rgba(14, 34, 68, 0.90)',
    headerBg: '#0B1B36',
    ink: '#FAF4E8',
    inkSoft: '#C2D1E3',
    gold: '#D2AE6D',
    accent: '#48A999',
    hairline: 'rgba(210, 174, 109, 0.28)',
    dark: true,
  },
  emerald_arch_lineart: {
    id: 'emerald_arch_lineart',
    label: 'Traditional Emerald Arch',
    subtitle: 'Deep emerald & Silk Road ornament',
    bgTop: '#0E241E',
    bgBottom: '#173F35',
    surfaceTint: '#123128',
    cardBg: 'rgba(14, 36, 30, 0.90)',
    headerBg: '#091B16',
    ink: '#FAF4E8',
    inkSoft: '#CFE2D8',
    gold: '#C4A063',
    accent: '#4FB0A0',
    hairline: 'rgba(196, 160, 99, 0.30)',
    dark: true,
  },
  archival_sepia_ink: {
    id: 'archival_sepia_ink',
    label: 'Historical Archive (Sepia)',
    subtitle: 'Cream parchment & charcoal sepia ink',
    bgTop: '#F5EFE2',
    bgBottom: '#E6DBC4',
    surfaceTint: '#ECE2CE',
    cardBg: 'rgba(252, 248, 239, 0.93)',
    headerBg: '#2A2118',
    ink: '#2A2118',
    inkSoft: '#5D4D3C',
    gold: '#9B7845',
    accent: '#2B6E68',
    hairline: 'rgba(42, 33, 24, 0.18)',
    dark: false,
  },
};

export const PRIMARY_DESIGN_THEME_OPTIONS: Array<{
  id: CulturalArtStyleId;
  label: string;
}> = [
  { id: 'heritage_editorial', label: 'A. Heritage Editorial' },
  { id: 'minimal_gold_lineart', label: 'B. Minimal Gold Line Art' },
  { id: 'historical_archive', label: 'C. Historical Archive' },
  { id: 'contemporary_cultural_mag', label: 'D. Contemporary Cultural Magazine' },
  { id: 'traditional_kazakh_ornament', label: 'E. Traditional Kazakh Ornament' },
  { id: 'modern_educational_infographic', label: 'F. Modern Educational Infographic' },
  { id: 'elegant_typography', label: 'G. Elegant Typography' },
];

export const FAMILY_MOTIFS: Record<CulturalIllustrationFamily, string[]> = {
  kazakhstan_identity: [
    'baiterek_monument',
    'golden_eagle_steppe',
    'yurt_shanyrak',
    'steppe_alatau_peaks',
    'kazakh_ornament_crest',
    'khan_shatyr_pavilion',
    'saukele_shapan_silhouette',
    'republic_sovereign_portal',
  ],
  history: [
    'historical_timeline_ribbon',
    'archival_charter_scroll',
    'khoja_ahmed_mausoleum',
    'milestone_date_monolith',
    'before_after_horizon',
    'historical_assembly_silhouettes',
    'petroglyph_tamgaly_stele',
  ],
  culture: [
    'dombra_heritage',
    'nauryz_tulip_spring',
    'dastarkhan_hospitality',
    'kobyz_strings',
    'kazakh_embroidery_tuskiiz',
    'traditional_kerege_hearth',
    'horseman_steppe_nomad',
  ],
  language: [
    'kazakh_cyrillic_specimen',
    'illuminated_manuscript_book',
    'calligraphy_pen_flourish',
    'bilingual_dialogue_bubbles',
    'poetic_scroll_abai',
    'language_bridge_arch',
  ],
  international: [
    'education_academy_lamp',
    'health_botanical_caduceus',
    'environment_biosphere',
    'science_celestial_astrolabe',
    'literature_folio_quill',
    'peace_olive_dove',
    'human_rights_scales',
    'childrens_rights_tree',
    'womens_achievement_laurel',
    'tourism_charyn_trail',
  ],
};

export const ALL_MOTIFS_META: Array<{
  id: string;
  family: CulturalIllustrationFamily;
  label: string;
}> = [
  { id: 'baiterek_monument', family: 'kazakhstan_identity', label: 'Baiterek Tower' },
  { id: 'golden_eagle_steppe', family: 'kazakhstan_identity', label: 'Golden Eagle & Steppe Sun' },
  { id: 'yurt_shanyrak', family: 'kazakhstan_identity', label: 'Yurt & Celestial Shanyrak' },
  { id: 'steppe_alatau_peaks', family: 'kazakhstan_identity', label: 'Alatau Mountains & Steppe' },
  { id: 'kazakh_ornament_crest', family: 'kazakhstan_identity', label: 'Kazakh Ornamental Crest' },
  { id: 'khan_shatyr_pavilion', family: 'kazakhstan_identity', label: 'Khan Shatyr Pavilion' },
  { id: 'saukele_shapan_silhouette', family: 'kazakhstan_identity', label: 'Saukele & Traditional Shapan' },
  { id: 'republic_sovereign_portal', family: 'kazakhstan_identity', label: 'Sovereign Monument Arch' },

  { id: 'historical_timeline_ribbon', family: 'history', label: 'Historical Timeline' },
  { id: 'archival_charter_scroll', family: 'history', label: 'Historical Charter & Seal' },
  { id: 'khoja_ahmed_mausoleum', family: 'history', label: 'Turkestan Mausoleum Dome' },
  { id: 'milestone_date_monolith', family: 'history', label: 'Commemorative Milestone Stele' },
  { id: 'before_after_horizon', family: 'history', label: 'Heritage-to-Modern Contrast' },
  { id: 'historical_assembly_silhouettes', family: 'history', label: 'Historical Thinkers Colonnade' },
  { id: 'petroglyph_tamgaly_stele', family: 'history', label: 'Tamgaly Petroglyph Stone' },

  { id: 'dombra_heritage', family: 'culture', label: 'Carved Two-String Dombra' },
  { id: 'nauryz_tulip_spring', family: 'culture', label: 'Nauryz Steppe Tulips' },
  { id: 'dastarkhan_hospitality', family: 'culture', label: 'Dastarkhan Hospitality Table' },
  { id: 'kobyz_strings', family: 'culture', label: 'Sacred Kobyz Instrument' },
  { id: 'kazakh_embroidery_tuskiiz', family: 'culture', label: 'Tuskiiz Tapestry Pattern' },
  { id: 'traditional_kerege_hearth', family: 'culture', label: 'Yurt Kerege & Hearth' },
  { id: 'horseman_steppe_nomad', family: 'culture', label: 'Steppe Equestrian Horizon' },

  { id: 'kazakh_cyrillic_specimen', family: 'language', label: 'Kazakh Cyrillic 9-Letter Matrix' },
  { id: 'illuminated_manuscript_book', family: 'language', label: 'Illuminated Heritage Manuscript' },
  { id: 'calligraphy_pen_flourish', family: 'language', label: 'Calligraphy Nib & Flourish' },
  { id: 'bilingual_dialogue_bubbles', family: 'language', label: 'Bilingual Speech Cards' },
  { id: 'poetic_scroll_abai', family: 'language', label: 'Poetic Verse Scroll' },
  { id: 'language_bridge_arch', family: 'language', label: 'Phonetic Wave Portal' },

  { id: 'education_academy_lamp', family: 'international', label: 'Education & Academy Lamp' },
  { id: 'health_botanical_caduceus', family: 'international', label: 'Health & Botanical Emblem' },
  { id: 'environment_biosphere', family: 'international', label: 'Environment & Steppe Biosphere' },
  { id: 'science_celestial_astrolabe', family: 'international', label: 'Science & Astrolabe Orbit' },
  { id: 'literature_folio_quill', family: 'international', label: 'World Literature Volumes' },
  { id: 'peace_olive_dove', family: 'international', label: 'Peace Dove & Olive Branch' },
  { id: 'human_rights_scales', family: 'international', label: 'Human Rights & Dignity Scales' },
  { id: 'childrens_rights_tree', family: 'international', label: "Children's Rights Canopy" },
  { id: 'womens_achievement_laurel', family: 'international', label: "Women's Achievement Crown" },
  { id: 'tourism_charyn_trail', family: 'international', label: 'Charyn Canyon & Compass' },
];

export const PLACEMENT_ROTATION: CulturalIllustrationPlacement[] = [
  'top_stage',
  'arch_vignette',
  'split_right',
  'center_medallion',
  'split_left',
  'bottom_horizon',
];

export const ORNAMENT_ROTATION: CulturalOrnamentPlacement[] = [
  'corners',
  'top_frieze',
  'frame_border',
  'side_rails',
  'minimal_hairline',
];

export const BG_VARIANT_ROTATION: CulturalBackgroundVariant[] = [
  'ivory_paper',
  'tinted_wash',
  'steppe_horizon',
  'archival_grid',
];

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function selectDefaultThemeForEvent(
  category: CulturalEventCategory,
  slug: string,
  title: string
): CulturalArtStyleId {
  const lower = `${slug} ${title}`.toLowerCase();
  if (lower.includes('language') || lower.includes('abai') || lower.includes('book') || lower.includes('literacy')) {
    return 'elegant_typography';
  }
  if (lower.includes('nauryz') || lower.includes('dombra') || lower.includes('symbol')) {
    return 'traditional_kazakh_ornament';
  }
  if (lower.includes('independence') || lower.includes('republic') || lower.includes('constitution')) {
    return 'heritage_editorial';
  }
  if (lower.includes('capital') || lower.includes('youth') || lower.includes('women')) {
    return 'contemporary_cultural_mag';
  }
  switch (category) {
    case 'historical_anniversary':
      return 'historical_archive';
    case 'international_day':
      return 'modern_educational_infographic';
    case 'movable_religious':
      return 'minimal_gold_lineart';
    case 'cultural_occasion':
      return 'traditional_kazakh_ornament';
    case 'national_holiday':
    default:
      return 'heritage_editorial';
  }
}

export function inferIllustrationFamily(
  category: CulturalEventCategory,
  eventTitle: string,
  slideText: string
): CulturalIllustrationFamily {
  const txt = `${eventTitle} ${slideText}`.toLowerCase();
  if (
    txt.includes('mother language') ||
    txt.includes('alphabet') ||
    txt.includes('cyrillic') ||
    txt.includes('pronunciation') ||
    txt.includes('vocabulary') ||
    txt.includes('baitursyn') ||
    txt.includes('book') ||
    txt.includes('literacy') ||
    txt.includes('abai')
  ) {
    return 'language';
  }
  if (
    category === 'international_day' ||
    txt.includes('world health') ||
    txt.includes('environment') ||
    txt.includes('human rights') ||
    txt.includes('children') ||
    txt.includes('peace') ||
    txt.includes('tourism') ||
    txt.includes('teachers')
  ) {
    return 'international';
  }
  if (
    category === 'historical_anniversary' ||
    txt.includes('1991') ||
    txt.includes('1990') ||
    txt.includes('1917') ||
    txt.includes('alash') ||
    txt.includes('timeline') ||
    txt.includes('history') ||
    txt.includes('treaty') ||
    txt.includes('declaration')
  ) {
    return 'history';
  }
  if (
    category === 'cultural_occasion' ||
    category === 'movable_religious' ||
    txt.includes('nauryz') ||
    txt.includes('dombra') ||
    txt.includes('yurt') ||
    txt.includes('dastarkhan') ||
    txt.includes('hospitality') ||
    txt.includes('tulip')
  ) {
    return 'culture';
  }
  return 'kazakhstan_identity';
}

function selectSpecificMotifFromText(
  family: CulturalIllustrationFamily,
  eventTitle: string,
  slideText: string,
  slideIndex: number,
  seed: number,
  usedMotifsInCarousel: Set<string>
): string {
  const rawText = `${eventTitle} ${slideText}`;
  const txt = rawText.toLowerCase();
  const candidates: string[] = [];

  // Context-targeted candidates first using strict word boundaries so substrings like "who" or "wait" never misfire
  if (
    /\b(world health|medical|medicine|clinic|hospital|vaccine|healthcare|well-being)\b/i.test(rawText) ||
    /\bWHO\b/.test(rawText)
  ) {
    candidates.push('health_botanical_caduceus');
  }
  if (/\b(environment|ecology|climate|biosphere|aral|biodiversity|conservation)\b/i.test(txt)) {
    candidates.push('environment_biosphere');
  }
  if (/\b(mother language|alphabet|cyrillic|қазақ тілі|language day|vocabulary|orthography)\b/i.test(txt)) {
    candidates.push('kazakh_cyrillic_specimen', 'language_bridge_arch');
  }
  if (/\b(education|teacher|teachers|school|academy|university|student|curriculum)\b/i.test(txt)) {
    candidates.push('education_academy_lamp');
  }
  if (/\b(peace|nuclear|semipalatinsk|disarmament|treaty)\b/i.test(txt)) {
    candidates.push('peace_olive_dove', 'milestone_date_monolith');
  }
  if (/\b(women|woman|girl|girls|motherhood|ана|saukele)\b/i.test(txt)) {
    candidates.push('womens_achievement_laurel', 'saukele_shapan_silhouette');
  }
  if (/\b(human rights|constitution|charter|parliament|constitutional|justice)\b/i.test(txt)) {
    candidates.push('human_rights_scales', 'archival_charter_scroll');
  }
  if (/\b(child|children|childhood|youth|болашақ)\b/i.test(txt)) {
    candidates.push('childrens_rights_tree', 'yurt_shanyrak');
  }
  if (/\b(hero|heroes|legacy|leader|leaders|scholar|assembly|sartayev|jeltoqsan|december 1986|alash|qairat)\b/i.test(txt)) {
    candidates.push('historical_assembly_silhouettes', 'milestone_date_monolith');
  }
  if (/\b(tourism|canyon|charyn|mountain|alatau)\b/i.test(txt)) {
    candidates.push('tourism_charyn_trail', 'steppe_alatau_peaks');
  }
  if (/\b(science|astronomy|space|observatory|satellite|cosmodrome)\b/i.test(txt)) {
    candidates.push('science_celestial_astrolabe');
  }
  if (/\b(book|literature|abai|poet|poetry|manuscript|library)\b/i.test(txt)) {
    candidates.push('literature_folio_quill', 'poetic_scroll_abai', 'illuminated_manuscript_book');
  }
  if (/\b(baiterek|astana|capital|shatyr)\b/i.test(txt)) {
    candidates.push('baiterek_monument', 'khan_shatyr_pavilion');
  }
  if (/\b(eagle|flag|sovereign|sovereignty|independence|emblem)\b/i.test(txt)) {
    candidates.push('golden_eagle_steppe', 'republic_sovereign_portal', 'baiterek_monument');
  }
  if (/\b(republic|declaration|1990|1991|anniversary|chronicle)\b/i.test(txt)) {
    candidates.push('archival_charter_scroll', 'historical_timeline_ribbon', 'before_after_horizon');
  }
  if (/\b(nauryz|spring|tulip|equinox|vernal)\b/i.test(txt)) {
    candidates.push('nauryz_tulip_spring', 'dastarkhan_hospitality', 'yurt_shanyrak');
  }
  if (/\b(dombra|music|kui|kobyz|melody)\b/i.test(txt)) {
    candidates.push('dombra_heritage', 'kobyz_strings');
  }
  if (/\b(turkestan|mausoleum|yasawi|oraza|kurban|eid|ramazan|ait)\b/i.test(txt)) {
    candidates.push('khoja_ahmed_mausoleum', 'dastarkhan_hospitality');
  }
  if (/\b(calligraphy|pronunciation|say it|dialogue|phrase|bilingual|greeting)\b/i.test(txt)) {
    candidates.push('bilingual_dialogue_bubbles', 'calligraphy_pen_flourish');
  }

  // Prioritize Kazakhstan identity, history, culture, and language before appending international UN motifs
  const familyPool = FAMILY_MOTIFS[family];
  const fallbackPool =
    family === 'international'
      ? [
          ...familyPool,
          ...FAMILY_MOTIFS.language,
          ...FAMILY_MOTIFS.culture,
          ...FAMILY_MOTIFS.kazakhstan_identity,
          ...FAMILY_MOTIFS.history,
        ]
      : [
          ...familyPool,
          ...FAMILY_MOTIFS.kazakhstan_identity,
          ...FAMILY_MOTIFS.history,
          ...FAMILY_MOTIFS.culture,
          ...FAMILY_MOTIFS.language,
          ...FAMILY_MOTIFS.international,
        ];

  const ordered = [...candidates];
  for (let i = 0; i < fallbackPool.length; i++) {
    const pick = fallbackPool[(i + slideIndex + (seed % fallbackPool.length)) % fallbackPool.length];
    if (!ordered.includes(pick)) ordered.push(pick);
  }

  for (const m of ordered) {
    if (!usedMotifsInCarousel.has(m)) {
      usedMotifsInCarousel.add(m);
      return m;
    }
  }
  return ordered[slideIndex % ordered.length];
}

export function buildDefaultVectorConfigForSlide(params: {
  eventId: string;
  eventTitle: string;
  category: CulturalEventCategory;
  targetYear: number;
  slideIndex: number;
  slideRole: string;
  headline: string;
  englishBody: string;
  artPrompt?: string;
  artStyle?: CulturalArtStyleId;
  historicalPeriod?: string;
  usedMotifsInCarousel?: Set<string>;
  variationSeedOverride?: number;
}): CulturalVectorCompositionConfig {
  const combinedText = `${params.slideRole} ${params.headline} ${params.englishBody} ${params.artPrompt || ''}`;
  const carouselSeed = hashSeed(`${params.eventId}:${params.targetYear}`);
  const seedBase = hashSeed(
    `${params.eventId}:${params.targetYear}:${params.slideIndex}:${params.variationSeedOverride ?? 0}`
  );
  const family = inferIllustrationFamily(params.category, params.eventTitle, combinedText);
  const used = params.usedMotifsInCarousel || new Set<string>();
  const focalMotif = selectSpecificMotifFromText(
    family,
    params.eventTitle,
    combinedText,
    params.slideIndex,
    seedBase,
    used
  );

  // Use carousel-level seed + slideIndex so slides step smoothly through all placements without adjacent duplicates
  const placement =
    PLACEMENT_ROTATION[((carouselSeed % PLACEMENT_ROTATION.length) + params.slideIndex) % PLACEMENT_ROTATION.length];
  const ornamentPlacement =
    ORNAMENT_ROTATION[((carouselSeed % ORNAMENT_ROTATION.length) + params.slideIndex) % ORNAMENT_ROTATION.length];
  const backgroundVariant =
    BG_VARIANT_ROTATION[((carouselSeed % BG_VARIANT_ROTATION.length) + params.slideIndex) % BG_VARIANT_ROTATION.length];

  const typographyByTheme: Record<CulturalArtStyleId, CulturalTypographyStyle> = {
    heritage_editorial: 'editorial_serif',
    minimal_gold_lineart: 'editorial_serif',
    historical_archive: 'archival_mono',
    contemporary_cultural_mag: 'modern_humanist',
    traditional_kazakh_ornament: 'editorial_serif',
    modern_educational_infographic: 'modern_humanist',
    elegant_typography: 'monument_display',
    ivory_gold_heritage: 'editorial_serif',
    navy_steppe_lineart: 'modern_humanist',
    emerald_arch_lineart: 'editorial_serif',
    archival_sepia_ink: 'archival_mono',
  };

  return {
    family,
    focalMotif,
    placement,
    illustrationScale: Number((0.92 + ((seedBase % 18) / 100)).toFixed(2)),
    ornamentPlacement,
    typographyStyle: typographyByTheme[params.artStyle || 'heritage_editorial'] || 'editorial_serif',
    backgroundVariant,
    variationSeed: params.variationSeedOverride ?? (seedBase % 10000),
    historicalPeriod: params.historicalPeriod,
  };
}

function getMotifBox(placement: CulturalIllustrationPlacement): {
  cx: number;
  cy: number;
  baseScale: number;
  clipRect: [number, number, number, number];
} {
  // SVG coordinate system is 1080 x 1350. Header band occupies y: 0..112.
  switch (placement) {
    case 'split_left':
      return { cx: 295, cy: 385, baseScale: 0.72, clipRect: [56, 132, 480, 505] };
    case 'split_right':
      return { cx: 785, cy: 385, baseScale: 0.72, clipRect: [544, 132, 480, 505] };
    case 'center_medallion':
      return { cx: 540, cy: 372, baseScale: 0.78, clipRect: [180, 128, 720, 490] };
    case 'bottom_horizon':
      return { cx: 540, cy: 1030, baseScale: 0.88, clipRect: [56, 764, 968, 526] };
    case 'arch_vignette':
      return { cx: 540, cy: 382, baseScale: 0.78, clipRect: [140, 128, 800, 505] };
    case 'top_stage':
    default:
      return { cx: 540, cy: 375, baseScale: 0.86, clipRect: [64, 130, 952, 495] };
  }
}

function buildOrnamentSvg(
  ornamentPlacement: CulturalOrnamentPlacement,
  t: DesignThemeSpec
): string {
  const cornerScroll = (tx: number, ty: number, sx: number, sy: number) => `
    <g transform="translate(${tx},${ty}) scale(${sx},${sy})" fill="none" stroke="${t.gold}" stroke-width="2.2" stroke-opacity="0.72">
      <path d="M 0 0 L 74 0 M 0 0 L 0 74"/>
      <path d="M 14 14 C 34 14 42 28 28 38 C 18 45 14 34 22 26" stroke-width="2"/>
      <path d="M 14 14 C 14 34 28 42 38 28" stroke-width="1.8"/>
      <circle cx="8" cy="8" r="2.6" fill="${t.gold}" stroke="none"/>
    </g>`;

  switch (ornamentPlacement) {
    case 'top_frieze':
      return `
        <g opacity="0.75">
          <line x1="60" y1="138" x2="1020" y2="138" stroke="${t.gold}" stroke-width="1.5"/>
          <path d="M 120 138 Q 145 118 170 138 T 220 138 T 270 138 T 320 138 T 370 138 T 420 138 T 470 138 T 520 138 T 570 138 T 620 138 T 670 138 T 720 138 T 770 138 T 820 138 T 870 138 T 920 138 T 960 138" fill="none" stroke="${t.gold}" stroke-width="1.6"/>
          <polygon points="540,126 552,138 540,150 528,138" fill="${t.gold}"/>
        </g>`;
    case 'frame_border':
      return `
        <rect x="38" y="126" width="1004" height="1184" rx="22" fill="none" stroke="${t.gold}" stroke-width="2" stroke-opacity="0.62"/>
        <rect x="52" y="140" width="976" height="1156" rx="14" fill="none" stroke="${t.ink}" stroke-width="1" stroke-opacity="0.18"/>
        <polygon points="540,116 552,126 540,136 528,126" fill="${t.gold}"/>
        <polygon points="540,1300 552,1310 540,1320 528,1310" fill="${t.gold}"/>`;
    case 'side_rails':
      return `
        <g opacity="0.65" stroke="${t.gold}" fill="none" stroke-width="1.8">
          <line x1="42" y1="150" x2="42" y2="1280"/>
          <line x1="1038" y1="150" x2="1038" y2="1280"/>
          <circle cx="42" cy="420" r="6" fill="${t.gold}"/>
          <circle cx="1038" cy="420" r="6" fill="${t.gold}"/>
          <circle cx="42" cy="960" r="6" fill="${t.gold}"/>
          <circle cx="1038" cy="960" r="6" fill="${t.gold}"/>
        </g>`;
    case 'minimal_hairline':
      return `
        <rect x="48" y="132" width="984" height="1174" rx="16" fill="none" stroke="${t.hairline}" stroke-width="1.5"/>`;
    case 'corners':
    default:
      return `
        ${cornerScroll(46, 134, 1, 1)}
        ${cornerScroll(1034, 134, -1, 1)}
        ${cornerScroll(46, 1304, 1, -1)}
        ${cornerScroll(1034, 1304, -1, -1)}`;
  }
}

function buildBackgroundLayers(
  variant: CulturalBackgroundVariant,
  t: DesignThemeSpec,
  seed: number
): string {
  const stepCurveY = 1090 + (seed % 45);
  let extra = '';
  if (variant === 'archival_grid') {
    extra = `
      <pattern id="archGrid_${seed}" width="54" height="54" patternUnits="userSpaceOnUse">
        <path d="M 54 0 L 0 0 0 54" fill="none" stroke="${t.hairline}" stroke-width="0.9"/>
      </pattern>
      <rect width="1080" height="1350" fill="url(#archGrid_${seed})" opacity="0.55"/>`;
  } else if (variant === 'tinted_wash') {
    const cx = 320 + (seed % 440);
    const cy = 340 + (seed % 180);
    extra = `
      <circle cx="${cx}" cy="${cy}" r="360" fill="${t.gold}" fill-opacity="0.09"/>
      <circle cx="${1080 - cx}" cy="${cy + 380}" r="280" fill="${t.accent}" fill-opacity="0.07"/>`;
  } else if (variant === 'steppe_horizon') {
    extra = `
      <path d="M 0 ${stepCurveY - 80} Q 290 ${stepCurveY - 140} 580 ${stepCurveY - 75} T 1080 ${stepCurveY - 90} L 1080 1350 L 0 1350 Z" fill="${t.surfaceTint}" fill-opacity="0.55"/>
      <path d="M 0 ${stepCurveY} Q 340 ${stepCurveY - 45} 690 ${stepCurveY + 10} T 1080 ${stepCurveY - 15}" fill="none" stroke="${t.gold}" stroke-opacity="0.35" stroke-width="1.8"/>`;
  } else {
    extra = `
      <pattern id="paperTex_${seed}" width="64" height="64" patternUnits="userSpaceOnUse">
        <circle cx="14" cy="22" r="0.9" fill="${t.ink}" fill-opacity="0.05"/>
        <circle cx="48" cy="50" r="0.8" fill="${t.gold}" fill-opacity="0.08"/>
      </pattern>
      <rect width="1080" height="1350" fill="url(#paperTex_${seed})"/>`;
  }
  return extra;
}

/**
 * Renders the focal vector illustration centered around (0, 0) in a canonical [-260..260, -240..240] box
 * so it can be cleanly scaled & placed anywhere on the 1080x1350 frame without overlapping typography.
 */
function renderFocalMotifSvg(motif: string, t: DesignThemeSpec, seed: number): string {
  const halo = `<circle cx="0" cy="0" r="206" fill="${t.surfaceTint}" fill-opacity="0.65" stroke="${t.gold}" stroke-width="1.5" stroke-opacity="0.45"/>`;

  switch (motif) {
    case 'baiterek_monument':
      return `
        ${halo}
        <g stroke="${t.ink}" stroke-linecap="round" stroke-linejoin="round">
          <path d="M -210 175 Q -80 138 0 155 T 210 175" fill="none" stroke="${t.gold}" stroke-width="2"/>
          <path d="M -115 175 L 115 175" stroke-width="3.2"/>
          <path d="M -68 175 L -32 82 L 32 82 L 68 175 Z" fill="${t.gold}" fill-opacity="0.14" stroke-width="2.6"/>
          <path d="M -42 82 C -26 -25 -28 -82 -56 -112" fill="none" stroke-width="3"/>
          <path d="M 42 82 C 26 -25 28 -82 56 -112" fill="none" stroke-width="3"/>
          <path d="M -16 82 L -14 -86 M 0 82 L 0 -92 M 16 82 L 14 -86" fill="none" stroke-width="2"/>
          <path d="M -26 24 L 26 24 M -22 -24 L 22 -24 M -30 -72 L 30 -72" stroke="${t.gold}" stroke-width="1.8"/>
          <circle cx="0" cy="-126" r="48" fill="${t.gold}" fill-opacity="0.28" stroke="${t.gold}" stroke-width="3.4"/>
          <circle cx="0" cy="-126" r="64" fill="none" stroke="${t.gold}" stroke-dasharray="5 7" stroke-width="1.8"/>
        </g>`;

    case 'golden_eagle_steppe':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="-42" r="88" fill="${t.gold}" fill-opacity="0.22" stroke="${t.gold}" stroke-width="2.6"/>
          <g stroke="${t.gold}" stroke-width="1.6" stroke-opacity="0.7">
            <line x1="0" y1="-152" x2="0" y2="-172"/>
            <line x1="78" y1="-120" x2="92" y2="-134"/>
            <line x1="-78" y1="-120" x2="-92" y2="-134"/>
            <line x1="110" y1="-42" x2="132" y2="-42"/>
            <line x1="-110" y1="-42" x2="-132" y2="-42"/>
          </g>
          <!-- Soaring Steppe Berkut Eagle -->
          <path d="M -178 -16 C -115 -68 -55 -42 -12 -14 L 0 -28 L 12 -14 C 55 -42 115 -68 178 -16 C 122 18 72 22 24 14 L 0 42 L -24 14 C -72 22 -122 18 -178 -16 Z" fill="${t.ink}" fill-opacity="0.14" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -130 -6 Q -65 6 -22 -2 M 130 -6 Q 65 6 22 -2" fill="none" stroke="${t.gold}" stroke-width="2"/>
          <!-- Steppe horizon -->
          <path d="M -210 132 Q -95 92 0 120 T 210 125" fill="none" stroke="${t.ink}" stroke-width="2.6"/>
          <path d="M -190 162 Q -60 138 80 160 T 195 154" fill="none" stroke="${t.accent}" stroke-width="2"/>
        </g>`;

    case 'yurt_shanyrak':
      return `
        ${halo}
        <g stroke="${t.ink}" stroke-linecap="round" stroke-linejoin="round">
          <!-- Celestial Shanyrak Medallion -->
          <circle cx="0" cy="-76" r="82" fill="${t.gold}" fill-opacity="0.12" stroke="${t.gold}" stroke-width="3"/>
          <circle cx="0" cy="-76" r="64" fill="none" stroke="${t.ink}" stroke-width="2"/>
          <path d="M -52 -92 Q 0 -76 52 -92 M -52 -60 Q 0 -76 52 -60 M -16 -134 Q 0 -76 -16 -18 M 16 -134 Q 0 -76 16 -18" fill="none" stroke="${t.gold}" stroke-width="2.2"/>
          <!-- Yurt Kiiz Ui -->
          <path d="M -165 162 L -165 82 Q -120 18 0 18 Q 120 18 165 82 L 165 162 Z" fill="${t.gold}" fill-opacity="0.12" stroke-width="3"/>
          <path d="M -48 18 L 48 18 M -165 84 L 165 84" stroke="${t.gold}" stroke-width="2.2"/>
          <rect x="-32" y="92" width="64" height="70" rx="4" fill="${t.ink}" fill-opacity="0.10" stroke-width="2.6"/>
          <line x1="0" y1="92" x2="0" y2="162" stroke="${t.gold}" stroke-width="1.8"/>
        </g>`;

    case 'steppe_alatau_peaks':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="88" cy="-118" r="34" fill="${t.gold}" fill-opacity="0.26" stroke="${t.gold}" stroke-width="2.4"/>
          <path d="M -215 92 L -112 -52 L -38 35 L 48 -108 L 138 20 L 215 -34 L 215 92 Z" fill="${t.ink}" fill-opacity="0.10" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -132 -22 L -112 -52 L -86 -16 M 24 -70 L 48 -108 L 76 -64" fill="none" stroke="${t.gold}" stroke-width="2.2"/>
          <!-- Glacial Alpine River -->
          <path d="M -25 92 C -70 120 75 140 -40 176 L 45 176 C 125 138 2 118 18 92 Z" fill="${t.accent}" fill-opacity="0.22" stroke="${t.accent}" stroke-width="2.2"/>
          <path d="M -195 145 Q -95 132 -15 148 M 58 148 Q 130 134 198 150" fill="none" stroke="${t.ink}" stroke-width="2"/>
        </g>`;

    case 'kazakh_ornament_crest':
      return `
        ${halo}
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="0,-168 145,0 0,168 -145,0" fill="${t.gold}" fill-opacity="0.10" stroke="${t.gold}" stroke-width="3"/>
          <polygon points="0,-130 110,0 0,130 -110,0" stroke="${t.ink}" stroke-width="2"/>
          <!-- Central Qoshqar-Muiiz Double Ram Horn -->
          <path d="M 0 -74 C -48 -74 -64 -26 -28 -12 C -58 2 -52 54 0 54 C 52 54 58 2 28 -12 C 64 -26 48 -74 0 -74 Z" stroke="${t.ink}" stroke-width="3.2" fill="${t.accent}" fill-opacity="0.14"/>
          <circle cx="0" cy="-12" r="14" fill="${t.gold}" stroke="none"/>
          <circle cx="0" cy="-152" r="5" fill="${t.gold}"/>
          <circle cx="0" cy="152" r="5" fill="${t.gold}"/>
        </g>`;

    case 'khan_shatyr_pavilion':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -175 158 L -32 -162 L 128 158 Z" fill="${t.gold}" fill-opacity="0.12" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -32 -162 L -96 158 M -32 -162 L -32 158 M -32 -162 L 38 158" stroke="${t.gold}" stroke-width="2"/>
          <path d="M -140 90 Q -20 68 95 90 M -108 24 Q -24 6 62 24 M -76 -42 Q -28 -55 24 -42" fill="none" stroke="${t.ink}" stroke-width="1.8" stroke-opacity="0.65"/>
          <ellipse cx="-24" cy="158" rx="168" ry="18" fill="${t.accent}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="2.4"/>
        </g>`;

    case 'saukele_shapan_silhouette':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <!-- Towering Saukele Cone & Aigrette -->
          <path d="M 0 -174 C -10 -150 -14 -138 0 -122 C 14 -138 10 -150 0 -174 Z" fill="${t.gold}" stroke="${t.gold}" stroke-width="2"/>
          <path d="M -46 18 L -8 -122 L 8 -122 L 46 18 Z" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -32 -28 L 32 -28 M -22 -68 L 22 -68" stroke="${t.gold}" stroke-width="2.2"/>
          <!-- Shapan Robe Shoulders & Collar Ornament -->
          <path d="M -126 164 L -94 48 L -46 18 L 46 18 L 94 48 L 126 164 Z" fill="${t.accent}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="3"/>
          <path d="M 0 18 L 0 164 M -18 56 Q 0 74 18 56 M -26 98 Q 0 118 26 98" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
        </g>`;

    case 'republic_sovereign_portal':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -155 162 L -155 -28 Q -155 -154 0 -154 Q 155 -154 155 -28 L 155 162" fill="${t.gold}" fill-opacity="0.10" stroke="${t.ink}" stroke-width="3.2"/>
          <path d="M -112 162 L -112 -18 Q -112 -112 0 -112 Q 112 -112 112 -18 L 112 162" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
          <circle cx="0" cy="-34" r="40" fill="${t.accent}" fill-opacity="0.20" stroke="${t.gold}" stroke-width="2.4"/>
          <path d="M -195 162 L 195 162" stroke="${t.ink}" stroke-width="3"/>
        </g>`;

    case 'historical_timeline_ribbon':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <line x1="-170" y1="0" x2="170" y2="0" stroke="${t.gold}" stroke-width="3.5"/>
          <g fill="${t.cardBg}" stroke="${t.ink}" stroke-width="2.6">
            <circle cx="-135" cy="0" r="18"/>
            <circle cx="-45" cy="0" r="22" fill="${t.gold}" fill-opacity="0.26"/>
            <circle cx="45" cy="0" r="18"/>
            <circle cx="135" cy="0" r="26" fill="${t.accent}" fill-opacity="0.24"/>
          </g>
          <path d="M -135 -18 L -135 -92 L -75 -92 M -45 22 L -45 96 L 18 96 M 45 -18 L 45 -88 L 112 -88 M 135 26 L 135 104 L 188 104" fill="none" stroke="${t.ink}" stroke-width="2.2"/>
          <rect x="-155" y="-128" width="96" height="36" rx="6" fill="${t.gold}" fill-opacity="0.16" stroke="${t.gold}" stroke-width="1.8"/>
          <rect x="-62" y="96" width="96" height="36" rx="6" fill="${t.ink}" fill-opacity="0.08" stroke="${t.ink}" stroke-width="1.8"/>
          <rect x="40" y="-124" width="96" height="36" rx="6" fill="${t.accent}" fill-opacity="0.14" stroke="${t.accent}" stroke-width="1.8"/>
        </g>`;

    case 'archival_charter_scroll':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <rect x="-112" y="-138" width="224" height="276" rx="14" fill="${t.gold}" fill-opacity="0.12" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -112 -118 C -138 -118 -138 -148 -112 -148 L 112 -148 C 138 -148 138 -118 112 -118" fill="${t.surfaceTint}" stroke="${t.ink}" stroke-width="2.4"/>
          <line x1="-72" y1="-78" x2="72" y2="-78" stroke="${t.gold}" stroke-width="3"/>
          <line x1="-72" y1="-42" x2="72" y2="-42" stroke="${t.ink}" stroke-width="2" stroke-opacity="0.6"/>
          <line x1="-72" y1="-12" x2="54" y2="-12" stroke="${t.ink}" stroke-width="2" stroke-opacity="0.6"/>
          <line x1="-72" y1="18" x2="66" y2="18" stroke="${t.ink}" stroke-width="2" stroke-opacity="0.6"/>
          <!-- Wax Sovereign Seal -->
          <circle cx="48" cy="82" r="34" fill="${t.accent}" fill-opacity="0.24" stroke="${t.gold}" stroke-width="2.8"/>
          <path d="M 36 112 L 28 154 L 48 140 L 68 154 L 60 112" fill="${t.gold}" fill-opacity="0.30" stroke="${t.ink}" stroke-width="2"/>
        </g>`;

    case 'khoja_ahmed_mausoleum':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <!-- Ribbed Turquoise Dome -->
          <path d="M -68 -48 C -72 -136 0 -174 0 -174 C 0 -174 72 -136 68 -48 Z" fill="${t.accent}" fill-opacity="0.26" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -24 -48 C -22 -125 0 -174 0 -174 C 0 -174 22 -125 24 -48" fill="none" stroke="${t.gold}" stroke-width="2"/>
          <!-- Monumental Pishtaq Portal -->
          <rect x="-148" y="-48" width="296" height="214" fill="${t.gold}" fill-opacity="0.10" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -72 166 L -72 28 Q -72 -26 0 -26 Q 72 -26 72 28 L 72 166" fill="${t.ink}" fill-opacity="0.08" stroke="${t.gold}" stroke-width="2.8"/>
          <rect x="-124" y="-22" width="32" height="154" fill="none" stroke="${t.gold}" stroke-width="1.6"/>
          <rect x="92" y="-22" width="32" height="154" fill="none" stroke="${t.gold}" stroke-width="1.6"/>
        </g>`;

    case 'milestone_date_monolith':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -88 158 L -68 -134 L 0 -164 L 68 -134 L 88 158 Z" fill="${t.gold}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="3.2"/>
          <rect x="-42" y="-84" width="84" height="148" rx="6" fill="none" stroke="${t.gold}" stroke-width="2.2"/>
          <circle cx="0" cy="-34" r="24" fill="${t.accent}" fill-opacity="0.22" stroke="${t.gold}" stroke-width="2.2"/>
          <line x1="-26" y1="22" x2="26" y2="22" stroke="${t.ink}" stroke-width="2.5"/>
          <line x1="-20" y1="42" x2="20" y2="42" stroke="${t.ink}" stroke-width="2"/>
          <path d="M -135 158 L 135 158 M -165 174 L 165 174" stroke="${t.ink}" stroke-width="2.8"/>
        </g>`;

    case 'before_after_horizon':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="-96" cy="-12" r="82" fill="${t.surfaceTint}" stroke="${t.ink}" stroke-width="2.6"/>
          <circle cx="96" cy="-12" r="82" fill="${t.gold}" fill-opacity="0.16" stroke="${t.gold}" stroke-width="2.8"/>
          <!-- Left: Traditional Yurt -->
          <path d="M -146 32 L -146 4 Q -96 -42 -46 4 L -46 32 Z" fill="none" stroke="${t.ink}" stroke-width="2.5"/>
          <!-- Right: Modern Spire -->
          <path d="M 96 -72 L 96 36 M 66 36 L 96 -42 L 126 36 Z" fill="${t.accent}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2.5"/>
          <!-- Connecting Arc of Continuity -->
          <path d="M -96 96 Q 0 148 92 98" fill="none" stroke="${t.gold}" stroke-width="3"/>
          <polygon points="104,92 84,91 92,108" fill="${t.gold}"/>
          <circle cx="0" cy="122" r="7" fill="${t.gold}"/>
        </g>`;

    case 'historical_assembly_silhouettes':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -175 -70 L 175 -70 M -150 -92 L 150 -92 M -185 152 L 185 152" stroke="${t.ink}" stroke-width="3"/>
          <line x1="-145" y1="-70" x2="-145" y2="152" stroke="${t.gold}" stroke-width="2.5"/>
          <line x1="-50" y1="-70" x2="-50" y2="152" stroke="${t.gold}" stroke-width="2.5"/>
          <line x1="50" y1="-70" x2="50" y2="152" stroke="${t.gold}" stroke-width="2.5"/>
          <line x1="145" y1="-70" x2="145" y2="152" stroke="${t.gold}" stroke-width="2.5"/>
          <!-- Three Stylized Scholarly Silhouettes -->
          <circle cx="-95" cy="18" r="18" fill="${t.ink}" fill-opacity="0.24" stroke="${t.ink}" stroke-width="2.2"/>
          <path d="M -126 152 C -126 88 -64 88 -64 152" fill="${t.ink}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="2.2"/>
          <circle cx="0" cy="8" r="22" fill="${t.gold}" fill-opacity="0.34" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M -38 152 C -38 78 38 78 38 152" fill="${t.gold}" fill-opacity="0.24" stroke="${t.ink}" stroke-width="2.4"/>
          <circle cx="95" cy="18" r="18" fill="${t.accent}" fill-opacity="0.24" stroke="${t.ink}" stroke-width="2.2"/>
          <path d="M 64 152 C 64 88 126 88 126 152" fill="${t.accent}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="2.2"/>
        </g>`;

    case 'petroglyph_tamgaly_stele':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -130 162 L -110 -112 Q 0 -174 118 -108 L 138 162 Z" fill="${t.gold}" fill-opacity="0.14" stroke="${t.ink}" stroke-width="3"/>
          <!-- Tamgaly Sun-Headed Motif -->
          <circle cx="0" cy="-68" r="28" fill="none" stroke="${t.gold}" stroke-width="2.8"/>
          <circle cx="0" cy="-68" r="44" fill="none" stroke="${t.gold}" stroke-dasharray="4 6" stroke-width="2.2"/>
          <path d="M 0 -40 L 0 44 M -46 -12 L 46 -12 M 0 44 L -34 114 M 0 44 L 34 114" fill="none" stroke="${t.ink}" stroke-width="3.2"/>
        </g>`;

    case 'dombra_heritage':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <!-- Acoustic Sound Waves -->
          <circle cx="-18" cy="54" r="126" fill="none" stroke="${t.gold}" stroke-dasharray="8 8" stroke-width="1.6"/>
          <circle cx="-18" cy="54" r="160" fill="none" stroke="${t.accent}" stroke-dasharray="4 10" stroke-width="1.4"/>
          <!-- Dombra tilted cleanly -->
          <g transform="rotate(24)">
            <path d="M 0 -20 C -58 -15 -78 44 -68 104 C -58 158 -24 182 0 182 C 24 182 58 158 68 104 C 78 44 58 -15 0 -20 Z" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="3.2"/>
            <rect x="-11" y="-176" width="22" height="162" rx="4" fill="${t.surfaceTint}" stroke="${t.ink}" stroke-width="2.8"/>
            <circle cx="0" cy="68" r="15" fill="${t.ink}" fill-opacity="0.18" stroke="${t.gold}" stroke-width="2.2"/>
            <line x1="-4" y1="-172" x2="-4" y2="146" stroke="${t.gold}" stroke-width="1.6"/>
            <line x1="4" y1="-172" x2="4" y2="146" stroke="${t.gold}" stroke-width="1.6"/>
            <path d="M -11 -132 L 11 -132 M -11 -96 L 11 -96 M -11 -60 L 11 -60" stroke="${t.ink}" stroke-width="1.8"/>
          </g>
        </g>`;

    case 'nauryz_tulip_spring':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -210 156 Q -70 116 35 144 T 210 148" fill="none" stroke="${t.accent}" stroke-width="2.4"/>
          <path d="M 0 142 Q -6 36 0 -24" fill="none" stroke="${t.ink}" stroke-width="3.2"/>
          <path d="M 0 92 Q -78 42 -84 -18 Q -32 8 0 68" fill="${t.accent}" fill-opacity="0.20" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M 0 74 Q 78 24 84 -36 Q 32 -10 0 52" fill="${t.accent}" fill-opacity="0.20" stroke="${t.ink}" stroke-width="2.4"/>
          <!-- Central Greigii Steppe Tulip -->
          <path d="M 0 -24 C -58 -28 -72 -96 -42 -148 Q -14 -116 0 -92 Q 14 -116 42 -148 C 72 -96 58 -28 0 -24 Z" fill="${t.gold}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -22 -102 Q 0 -168 22 -102" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
          <!-- Flanking small buds -->
          <path d="M -110 142 Q -104 68 -95 16" fill="none" stroke="${t.inkSoft}" stroke-width="2"/>
          <circle cx="-95" cy="8" r="14" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2"/>
          <path d="M 110 144 Q 104 72 95 22" fill="none" stroke="${t.inkSoft}" stroke-width="2"/>
          <circle cx="95" cy="14" r="14" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2"/>
        </g>`;

    case 'dastarkhan_hospitality':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="0" cy="84" rx="174" ry="44" fill="${t.gold}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -132 114 L -132 162 M 132 114 L 132 162 M 0 128 L 0 164" stroke="${t.ink}" stroke-width="2.8"/>
          <!-- Ceremonial Samovar / Teapot + Kese Bowls -->
          <path d="M -38 66 C -52 24 -36 -28 0 -32 C 36 -28 52 24 38 66 Z" fill="${t.accent}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2.8"/>
          <path d="M 38 8 C 66 -8 68 38 38 42" fill="none" stroke="${t.ink}" stroke-width="2.6"/>
          <path d="M -38 14 L -68 0" stroke="${t.ink}" stroke-width="2.8"/>
          <!-- Flanking Piala Bowls & Baursak Plate -->
          <path d="M -126 76 C -126 100 -82 100 -82 76 Z" fill="${t.gold}" fill-opacity="0.26" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M 82 76 C 82 100 126 100 126 76 Z" fill="${t.gold}" fill-opacity="0.26" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M -12 -64 Q -24 -94 -8 -118 M 12 -64 Q 26 -96 10 -122" fill="none" stroke="${t.gold}" stroke-width="2"/>
        </g>`;

    case 'kobyz_strings':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -16 142 C -58 142 -66 78 -36 32 C -58 -16 -38 -64 0 -70 C 38 -64 58 -16 36 32 C 66 78 58 142 16 142 Z" fill="${t.gold}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="3.2"/>
          <path d="M -12 -70 L -12 -156 Q 0 -174 12 -156 L 12 -70" fill="none" stroke="${t.ink}" stroke-width="2.8"/>
          <line x1="-4" y1="-148" x2="-4" y2="128" stroke="${t.gold}" stroke-width="1.8"/>
          <line x1="4" y1="-148" x2="4" y2="128" stroke="${t.gold}" stroke-width="1.8"/>
          <!-- Horsehair Bow -->
          <path d="M -138 64 Q 0 -18 144 -54" fill="none" stroke="${t.accent}" stroke-width="2.6"/>
          <line x1="-132" y1="68" x2="140" y2="-48" stroke="${t.inkSoft}" stroke-width="1.2"/>
        </g>`;

    case 'kazakh_embroidery_tuskiiz':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <rect x="-152" y="-142" width="304" height="284" rx="14" fill="${t.gold}" fill-opacity="0.10" stroke="${t.ink}" stroke-width="3"/>
          <rect x="-126" y="-116" width="252" height="232" rx="8" fill="none" stroke="${t.gold}" stroke-width="2.2"/>
          <polygon points="0,-88 88,0 0,88 -88,0" fill="${t.accent}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="2.8"/>
          <circle cx="0" cy="0" r="36" fill="${t.gold}" fill-opacity="0.28" stroke="${t.gold}" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="12" fill="${t.ink}"/>
        </g>`;

    case 'traditional_kerege_hearth':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -168 48 L 168 -118 M -168 -32 L 168 -198 M -168 128 L 168 -38" stroke="${t.gold}" stroke-width="2" stroke-opacity="0.65"/>
          <path d="M -168 -118 L 168 48 M -168 -38 L 168 128 M -168 -198 L 168 -32" stroke="${t.ink}" stroke-width="2" stroke-opacity="0.35"/>
          <rect x="-92" y="18" width="184" height="128" rx="18" fill="${t.cardBg}" stroke="${t.ink}" stroke-width="3"/>
          <path d="M 0 118 C -32 118 -38 78 -10 58 C -4 44 10 42 14 58 C 36 74 30 118 0 118 Z" fill="${t.gold}" fill-opacity="0.34" stroke="${t.gold}" stroke-width="2.6"/>
        </g>`;

    case 'horseman_steppe_nomad':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="96" cy="-102" r="46" fill="${t.gold}" fill-opacity="0.24" stroke="${t.gold}" stroke-width="2.4"/>
          <path d="M -210 132 Q -65 92 65 126 T 210 116" fill="none" stroke="${t.ink}" stroke-width="2.8"/>
          <!-- Stylized Equestrian Line Silhouette -->
          <path d="M -92 104 L -68 38 L -28 24 L 38 18 L 78 -26 L 106 -14 L 84 26 L 98 104 M -28 24 L -10 -34 L 18 -48 L 14 -16 M 38 18 L 48 104" fill="none" stroke="${t.ink}" stroke-width="3.2"/>
          <circle cx="8" cy="-64" r="14" fill="${t.accent}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
        </g>`;

    case 'kazakh_cyrillic_specimen': {
      const letters = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];
      return `
        ${halo}
        <g font-family="'Plus Jakarta Sans', 'DejaVu Sans', 'Inter', system-ui, sans-serif" font-weight="700" text-anchor="middle">
          ${letters
            .map((ch, idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const x = (col - 1) * 116;
              const y = (row - 1) * 110;
              return `
                <rect x="${x - 42}" y="${y - 42}" width="84" height="84" rx="14" fill="${idx % 2 === 0 ? t.gold : t.accent}" fill-opacity="0.14" stroke="${t.gold}" stroke-width="2"/>
                <text x="${x}" y="${y + 15}" font-size="42" fill="${t.ink}">${ch}</text>`;
            })
            .join('')}
        </g>`;
    }

    case 'illuminated_manuscript_book':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -178 112 L -178 -108 Q -90 -132 0 -92 Q 90 -132 178 -108 L 178 112 Q 90 88 0 124 Q -90 88 -178 112 Z" fill="${t.gold}" fill-opacity="0.14" stroke="${t.ink}" stroke-width="3.2"/>
          <line x1="0" y1="-92" x2="0" y2="124" stroke="${t.gold}" stroke-width="2.6"/>
          <path d="M -138 -62 L -36 -62 M -138 -24 L -36 -24 M -138 14 L -48 14 M 36 -62 L 138 -62 M 36 -24 L 138 -24 M 36 14 L 122 14" stroke="${t.ink}" stroke-width="2" stroke-opacity="0.65"/>
          <path d="M 68 98 L 68 164 L 84 150 L 100 164 L 100 104" fill="${t.accent}" fill-opacity="0.34" stroke="${t.gold}" stroke-width="2"/>
        </g>`;

    case 'calligraphy_pen_flourish':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -165 112 C -90 128 -35 58 24 -12 C 62 -56 122 -72 152 -24 C 174 14 114 78 46 68" fill="none" stroke="${t.gold}" stroke-width="3.2"/>
          <g transform="rotate(34)">
            <path d="M 0 -138 L 28 -44 L 16 42 L -16 42 L -28 -44 Z" fill="${t.accent}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="3"/>
            <line x1="0" y1="-138" x2="0" y2="-48" stroke="${t.gold}" stroke-width="2.2"/>
            <circle cx="0" cy="-46" r="6" fill="${t.gold}"/>
          </g>
        </g>`;

    case 'bilingual_dialogue_bubbles':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <rect x="-175" y="-122" width="224" height="122" rx="22" fill="${t.gold}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -120 0 L -138 36 L -92 0" fill="${t.gold}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="2.6"/>
          <line x1="-136" y1="-76" x2="12" y2="-76" stroke="${t.ink}" stroke-width="2.8"/>
          <line x1="-136" y1="-42" x2="-24" y2="-42" stroke="${t.gold}" stroke-width="2.4"/>

          <rect x="-42" y="18" width="218" height="122" rx="22" fill="${t.accent}" fill-opacity="0.16" stroke="${t.accent}" stroke-width="3"/>
          <path d="M 118 140 L 136 172 L 88 140" fill="${t.accent}" fill-opacity="0.16" stroke="${t.accent}" stroke-width="2.6"/>
          <line x1="-4" y1="64" x2="136" y2="64" stroke="${t.ink}" stroke-width="2.8"/>
          <line x1="-4" y1="98" x2="96" y2="98" stroke="${t.gold}" stroke-width="2.4"/>
        </g>`;

    case 'poetic_scroll_abai':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <rect x="-118" y="-138" width="236" height="276" rx="12" fill="${t.surfaceTint}" stroke="${t.gold}" stroke-width="2.8"/>
          <circle cx="0" cy="-86" r="24" fill="${t.gold}" fill-opacity="0.24" stroke="${t.gold}" stroke-width="2"/>
          <line x1="-74" y1="-34" x2="74" y2="-34" stroke="${t.ink}" stroke-width="2.6"/>
          <line x1="-60" y1="2" x2="60" y2="2" stroke="${t.inkSoft}" stroke-width="2"/>
          <line x1="-74" y1="38" x2="74" y2="38" stroke="${t.ink}" stroke-width="2.6"/>
          <line x1="-54" y1="74" x2="54" y2="74" stroke="${t.inkSoft}" stroke-width="2"/>
          <path d="M -32 108 Q 0 124 32 108" fill="none" stroke="${t.gold}" stroke-width="2.2"/>
        </g>`;

    case 'language_bridge_arch':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -178 134 C -178 -62 178 -62 178 134" fill="none" stroke="${t.gold}" stroke-width="3.2"/>
          <path d="M -134 134 C -134 -14 134 -14 134 134" fill="none" stroke="${t.accent}" stroke-width="2.4"/>
          <circle cx="-116" cy="18" r="22" fill="${t.gold}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
          <circle cx="116" cy="18" r="22" fill="${t.accent}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M -68 -86 Q 0 -132 68 -86" fill="none" stroke="${t.ink}" stroke-width="2.6"/>
        </g>`;

    case 'education_academy_lamp':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M 0 -154 L 0 -106 M -62 -128 L -42 -96 M 62 -128 L 42 -96" stroke="${t.gold}" stroke-width="2.6"/>
          <path d="M -78 -36 C -78 -84 78 -84 78 -36 L 44 12 L -44 12 Z" fill="${t.gold}" fill-opacity="0.24" stroke="${t.ink}" stroke-width="3"/>
          <rect x="-132" y="34" width="264" height="32" rx="6" fill="${t.accent}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="2.6"/>
          <rect x="-112" y="76" width="224" height="34" rx="6" fill="${t.gold}" fill-opacity="0.16" stroke="${t.ink}" stroke-width="2.6"/>
          <rect x="-92" y="120" width="184" height="34" rx="6" fill="none" stroke="${t.ink}" stroke-width="2.6"/>
        </g>`;

    case 'health_botanical_caduceus':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="0" r="142" fill="none" stroke="${t.accent}" stroke-width="2.4" stroke-dasharray="10 6"/>
          <line x1="0" y1="-132" x2="0" y2="146" stroke="${t.ink}" stroke-width="3.2"/>
          <path d="M 0 -42 C -58 -48 -72 -102 -28 -114 C 0 -106 8 -68 0 -42 Z" fill="${t.accent}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M 0 -18 C 58 -24 72 -78 28 -90 C 0 -82 -8 -44 0 -18 Z" fill="${t.gold}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M -120 74 L -64 74 L -40 24 L -12 114 L 16 48 L 42 74 L 120 74" fill="none" stroke="${t.gold}" stroke-width="3.2"/>
        </g>`;

    case 'environment_biosphere':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="-12" r="136" fill="${t.accent}" fill-opacity="0.14" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -112 24 L -56 -72 L -14 -20 L 38 -88 L 110 24 Z" fill="${t.gold}" fill-opacity="0.20" stroke="${t.ink}" stroke-width="2.8"/>
          <path d="M -126 42 Q -38 22 48 56 T 126 44" fill="none" stroke="${t.accent}" stroke-width="3"/>
          <path d="M -102 74 Q 0 56 102 76" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
          <!-- Protective Sprout Leaf -->
          <path d="M 0 124 L 0 168 M 0 150 Q -36 124 -52 94 Q -18 98 0 132" fill="${t.accent}" fill-opacity="0.30" stroke="${t.ink}" stroke-width="2.4"/>
        </g>`;

    case 'science_celestial_astrolabe':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="0" r="144" fill="none" stroke="${t.gold}" stroke-width="2.6"/>
          <ellipse cx="0" cy="0" rx="164" ry="58" transform="rotate(28)" fill="none" stroke="${t.ink}" stroke-width="2.2"/>
          <ellipse cx="0" cy="0" rx="164" ry="58" transform="rotate(-28)" fill="none" stroke="${t.accent}" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="24" fill="${t.gold}" fill-opacity="0.34" stroke="${t.ink}" stroke-width="2.6"/>
          <circle cx="-112" cy="-76" r="8" fill="${t.gold}"/>
          <circle cx="118" cy="72" r="8" fill="${t.accent}"/>
        </g>`;

    case 'literature_folio_quill':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <rect x="-132" y="18" width="264" height="44" rx="8" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2.8"/>
          <rect x="-112" y="-36" width="224" height="44" rx="8" fill="${t.accent}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="2.8"/>
          <path d="M 28 -36 C 58 -124 128 -164 148 -144 C 134 -88 86 -52 28 -36 Z" fill="${t.gold}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.6"/>
          <line x1="-102" y1="88" x2="102" y2="88" stroke="${t.gold}" stroke-width="2.4"/>
        </g>`;

    case 'peace_olive_dove':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="-12" r="144" fill="none" stroke="${t.gold}" stroke-width="2" stroke-dasharray="6 6"/>
          <path d="M -132 18 C -94 -76 -16 -96 18 -34 C 52 -92 128 -86 146 -22 C 92 -14 58 26 16 58 C -28 92 -98 78 -132 18 Z" fill="${t.accent}" fill-opacity="0.18" stroke="${t.ink}" stroke-width="3"/>
          <path d="M -42 96 Q 28 74 102 104" fill="none" stroke="${t.gold}" stroke-width="2.8"/>
          <circle cx="64" cy="90" r="8" fill="${t.gold}"/>
          <circle cx="32" cy="82" r="7" fill="${t.gold}"/>
        </g>`;

    case 'human_rights_scales':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <line x1="0" y1="-132" x2="0" y2="146" stroke="${t.ink}" stroke-width="3.2"/>
          <line x1="-138" y1="-88" x2="138" y2="-88" stroke="${t.gold}" stroke-width="3.4"/>
          <path d="M -138 -88 L -172 18 L -104 18 Z M 138 -88 L 104 18 L 172 18 Z" fill="none" stroke="${t.ink}" stroke-width="2"/>
          <path d="M -182 18 C -182 62 -94 62 -94 18 Z" fill="${t.gold}" fill-opacity="0.26" stroke="${t.ink}" stroke-width="2.6"/>
          <path d="M 94 18 C 94 62 182 62 182 18 Z" fill="${t.accent}" fill-opacity="0.26" stroke="${t.ink}" stroke-width="2.6"/>
          <path d="M -72 146 L 72 146" stroke="${t.ink}" stroke-width="3.2"/>
        </g>`;

    case 'childrens_rights_tree':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M 0 156 L 0 14 M 0 64 L -52 12 M 0 46 L 54 -4" fill="none" stroke="${t.ink}" stroke-width="3.6"/>
          <circle cx="0" cy="-58" r="98" fill="${t.accent}" fill-opacity="0.20" stroke="${t.ink}" stroke-width="2.8"/>
          <circle cx="-64" cy="-16" r="56" fill="${t.gold}" fill-opacity="0.18" stroke="${t.gold}" stroke-width="2.2"/>
          <circle cx="64" cy="-16" r="56" fill="${t.gold}" fill-opacity="0.18" stroke="${t.gold}" stroke-width="2.2"/>
          <path d="M -128 156 L 128 156" stroke="${t.ink}" stroke-width="2.6"/>
        </g>`;

    case 'womens_achievement_laurel':
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="-24" r="76" fill="${t.gold}" fill-opacity="0.20" stroke="${t.gold}" stroke-width="2.8"/>
          <path d="M -128 74 C -158 -24 -116 -128 -36 -152 M 128 74 C 158 -24 116 -128 36 -152" fill="none" stroke="${t.accent}" stroke-width="3"/>
          <polygon points="0,-166 28,-112 -28,-112" fill="${t.gold}" fill-opacity="0.28" stroke="${t.ink}" stroke-width="2.4"/>
          <path d="M -76 118 Q 0 154 76 118" fill="none" stroke="${t.ink}" stroke-width="2.8"/>
        </g>`;

    case 'tourism_charyn_trail':
    default:
      return `
        ${halo}
        <g stroke-linecap="round" stroke-linejoin="round">
          <path d="M -195 148 L -142 -78 L -78 -36 L -42 148 Z" fill="${t.gold}" fill-opacity="0.22" stroke="${t.ink}" stroke-width="2.8"/>
          <path d="M 195 148 L 136 -96 L 68 -44 L 38 148 Z" fill="${t.accent}" fill-opacity="0.20" stroke="${t.ink}" stroke-width="2.8"/>
          <path d="M -32 148 C -22 92 26 68 8 18" fill="none" stroke="${t.gold}" stroke-width="3"/>
          <circle cx="0" cy="-86" r="34" fill="none" stroke="${t.gold}" stroke-width="2.4"/>
          <polygon points="0,-130 9,-86 0,-42 -9,-86" fill="${t.gold}"/>
        </g>`;
  }
}

const SVG_DATA_URI_CACHE = new Map<string, string>();
const MAX_SVG_CACHE = 400;

export interface SlideArtworkInput {
  eventId: string;
  eventTitle: string;
  category: CulturalEventCategory;
  targetYear: number;
  slideIndex: number;
  totalSlides: number;
  slideRole: string;
  headline: string;
  englishBody: string;
  artStyle: CulturalArtStyleId;
  artPrompt?: string;
  vectorConfig?: CulturalVectorCompositionConfig;
}

export function generateLocalVectorSlideArtwork(input: SlideArtworkInput): {
  imageDataUrl: string;
  svgMarkup: string;
  vectorConfig: CulturalVectorCompositionConfig;
  usedFallbackMotif: boolean;
} {
  const rawConfig =
    input.vectorConfig ||
    buildDefaultVectorConfigForSlide({
      eventId: input.eventId,
      eventTitle: input.eventTitle,
      category: input.category,
      targetYear: input.targetYear,
      slideIndex: input.slideIndex,
      slideRole: input.slideRole,
      headline: input.headline,
      englishBody: input.englishBody,
      artPrompt: input.artPrompt,
      artStyle: input.artStyle,
    });

  const isKnownMotif = ALL_MOTIFS_META.some((m) => m.id === rawConfig.focalMotif);
  const usedFallbackMotif = !isKnownMotif;
  const config: CulturalVectorCompositionConfig = isKnownMotif
    ? rawConfig
    : { ...rawConfig, focalMotif: 'baiterek_monument' };

  const cacheKey = JSON.stringify([
    input.artStyle,
    config.family,
    config.focalMotif,
    config.placement,
    config.illustrationScale,
    config.ornamentPlacement,
    config.backgroundVariant,
    config.variationSeed,
  ]);

  const theme = DESIGN_THEMES[input.artStyle] || DESIGN_THEMES.heritage_editorial;
  const motifBox = getMotifBox(config.placement);
  const effectiveScale = Number(
    (motifBox.baseScale * Math.max(0.75, Math.min(1.25, config.illustrationScale || 1))).toFixed(3)
  );
  const clipId = `motifClip_${Math.abs(config.variationSeed)}_${input.slideIndex}`;

  const archFrameSvg =
    config.placement === 'arch_vignette'
      ? `<path d="M 220 595 L 220 295 Q 220 148 540 148 Q 860 148 860 295 L 860 595 Z" fill="${theme.surfaceTint}" fill-opacity="0.45" stroke="${theme.gold}" stroke-width="2.4"/>`
      : '';

  const splitAccentSvg =
    config.placement === 'split_left'
      ? `<rect x="546" y="160" width="468" height="440" rx="18" fill="${theme.surfaceTint}" fill-opacity="0.48" stroke="${theme.hairline}" stroke-width="1.6"/>`
      : config.placement === 'split_right'
      ? `<rect x="66" y="160" width="468" height="440" rx="18" fill="${theme.surfaceTint}" fill-opacity="0.48" stroke="${theme.hairline}" stroke-width="1.6"/>`
      : '';

  const focalSvg = renderFocalMotifSvg(config.focalMotif, theme, config.variationSeed);
  const ornamentSvg = buildOrnamentSvg(config.ornamentPlacement, theme);
  const bgExtra = buildBackgroundLayers(config.backgroundVariant, theme, config.variationSeed);

  const svgMarkup = `
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="bgGrad_${config.variationSeed}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.bgTop}"/>
      <stop offset="100%" stop-color="${theme.bgBottom}"/>
    </linearGradient>
    <clipPath id="${clipId}">
      <rect x="${motifBox.clipRect[0]}" y="${motifBox.clipRect[1]}" width="${motifBox.clipRect[2]}" height="${motifBox.clipRect[3]}" rx="18"/>
    </clipPath>
  </defs>

  <rect width="1080" height="1350" fill="url(#bgGrad_${config.variationSeed})"/>
  ${bgExtra}
  ${ornamentSvg}
  ${archFrameSvg}
  ${splitAccentSvg}

  <g clip-path="url(#${clipId})">
    <g transform="translate(${motifBox.cx}, ${motifBox.cy}) scale(${effectiveScale})">
      ${focalSvg}
    </g>
  </g>
</svg>`.trim();

  let imageDataUrl = SVG_DATA_URI_CACHE.get(cacheKey);
  if (!imageDataUrl) {
    imageDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;
    if (SVG_DATA_URI_CACHE.size >= MAX_SVG_CACHE) {
      const oldest = SVG_DATA_URI_CACHE.keys().next().value;
      if (oldest) SVG_DATA_URI_CACHE.delete(oldest);
    }
    SVG_DATA_URI_CACHE.set(cacheKey, imageDataUrl);
  }

  return {
    imageDataUrl,
    svgMarkup,
    vectorConfig: config,
    usedFallbackMotif,
  };
}

/**
 * Helper used when building a full carousel (5-10 slides) so every slide receives
 * its own distinct focal motif, placement, ornament, and background arrangement.
 */
export function buildUniqueVectorSlideConfigsForCarousel(params: {
  eventId: string;
  eventTitle: string;
  category: CulturalEventCategory;
  targetYear: number;
  artStyle: CulturalArtStyleId;
  historicalPeriod?: string;
  slides: Array<Pick<CulturalCarouselSlide, 'slideRole' | 'headline' | 'englishBody' | 'artPrompt'>>;
}): CulturalVectorCompositionConfig[] {
  const usedMotifs = new Set<string>();
  return params.slides.map((s, idx) =>
    buildDefaultVectorConfigForSlide({
      eventId: params.eventId,
      eventTitle: params.eventTitle,
      category: params.category,
      targetYear: params.targetYear,
      slideIndex: idx,
      slideRole: s.slideRole,
      headline: s.headline,
      englishBody: s.englishBody,
      artPrompt: s.artPrompt,
      artStyle: params.artStyle,
      historicalPeriod: params.historicalPeriod,
      usedMotifsInCarousel: usedMotifs,
    })
  );
}
