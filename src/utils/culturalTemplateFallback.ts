import type {
  CulturalArtStyleId,
  CulturalCarouselSlide,
  CulturalLanguageMode,
  CulturalResearchDossier,
  ResolvedCulturalOccurrence,
} from '../types';
import { formatOfficialStatusLabel, formatOrdinal } from './culturalCalendarEngine';

const KAZAKH_PHRASE_MAP: Array<{
  match: string;
  phrases: Array<{ kazakh: string; translit: string; english: string; note: string }>;
}> = [
  {
    match: 'independence',
    phrases: [
      { kazakh: 'Тәуелсіздік күні құтты болсын!', translit: 'Tau-el-siz-dik ku-ni qut-ty bol-syn!', english: 'Happy Independence Day!', note: 'Warm civic & festive greeting on 16 December.' },
      { kazakh: 'Егемендік пен азаттық', translit: 'Ye-ge-men-dik pen a-zat-tyq', english: 'Sovereignty and liberty', note: 'Core vocabulary of Kazakhstan’s constitutional independence.' },
      { kazakh: 'Көк туымыз биік болсын', translit: 'Kok tu-y-myz bi-ik bol-syn', english: 'May our sky-blue flag fly high', note: 'Poetic wish celebrating national unity and peace.' },
    ],
  },
  {
    match: 'republic',
    phrases: [
      { kazakh: 'Республика күні құтты болсын!', translit: 'Res-pub-li-ka ku-ni qut-ty bol-syn!', english: 'Happy Republic Day!', note: 'Used across Kazakhstan on 25 October.' },
      { kazakh: 'Егемендік туралы декларация', translit: 'Ye-ge-men-dik tu-ra-ly dek-la-rat-si-ya', english: 'Declaration of State Sovereignty', note: 'Historic 25 October 1990 foundational milestone.' },
      { kazakh: 'Отан — отбасынан басталады', translit: 'O-tan — ot-ba-sy-nan bas-ta-la-dy', english: 'Homeland begins with family', note: 'Classic Kazakh proverb linking home, dignity, and nation.' },
    ],
  },
  {
    match: 'nauryz',
    phrases: [
      { kazakh: 'Наурыз мейрамы құтты болсын!', translit: 'Nau-ryz mey-ra-my qut-ty bol-syn!', english: 'Happy Nauryz Celebration!', note: 'Traditional vernal equinox greeting welcoming renewal.' },
      { kazakh: 'Ұлыс оң болсын, ақ мол болсын!', translit: 'U-lys ong bol-syn, aq mol bol-syn!', english: 'May the nation prosper and abundance flow!', note: 'Ancient bata blessing spoken during Nauryz feasts.' },
      { kazakh: 'Наурыз көже', translit: 'Nau-ryz ko-zhe', english: 'Ceremonial seven-ingredient spring broth', note: 'Symbolic dish shared with neighbors and elders.' },
    ],
  },
  {
    match: 'language',
    phrases: [
      { kazakh: 'Ана тілі — халықтың жаны', translit: 'A-na ti-li — kha-lyq-tyng zha-ny', english: 'Mother tongue is the soul of a people', note: 'Highlights the vital role of native language heritage.' },
      { kazakh: 'Қазақ тілін бірге үйренейік', translit: 'Qa-zaq ti-lin bir-ge uy-re-ney-ik', english: 'Let us learn the Kazakh language together', note: 'Inclusive invitation for language learners worldwide.' },
      { kazakh: 'Тіл тағдыры — ел тағдыры', translit: 'Til tagh-dy-ry — yel tagh-dy-ry', english: 'The destiny of language is the destiny of the nation', note: 'Reflects the educational philosophy of Akhmet Baitursynuly.' },
    ],
  },
  {
    match: 'health',
    phrases: [
      { kazakh: 'Денсаулық — зор байлық', translit: 'Den-sau-lyq — zor bay-lyq', english: 'Health is the greatest wealth', note: 'Timeless Kazakh proverb honored on World Health Day.' },
      { kazakh: 'Аман-есен болыңыз', translit: 'A-man-ye-sen bo-ly-ngyz', english: 'Stay safe and in good health', note: 'Polite Kazakh farewell expressing care for wellbeing.' },
      { kazakh: 'Таза ауа мен салауатты өмір', translit: 'Ta-za au-a men sa-lau-at-ty o-mir', english: 'Clean air and healthy living', note: 'Connects steppe balance with modern preventive health.' },
    ],
  },
  {
    match: 'environment',
    phrases: [
      { kazakh: 'Табиғатты аялайық', translit: 'Ta-bi-ghat-ty a-ya-la-yyq', english: 'Let us cherish nature', note: 'Stewardship call inspired by Kazakhstan’s steppe and mountain ecosystems.' },
      { kazakh: 'Туған жердің табиғаты', translit: 'Tu-ghan zher-ding ta-bi-gha-ty', english: 'Nature of the native land', note: 'Celebrates deserts, alpine lakes, and protected reserves.' },
      { kazakh: 'Жасыл болашақ', translit: 'Zha-syl bo-la-shaq', english: 'A green sustainable future', note: 'Modern ecological phrase used across sustainability campaigns.' },
    ],
  },
];

function pickPhrasesForOccurrence(occ: ResolvedCulturalOccurrence) {
  const hay = `${occ.slug} ${occ.event.title}`.toLowerCase();
  const matched = KAZAKH_PHRASE_MAP.find((entry) => hay.includes(entry.match));
  if (matched) return matched.phrases;

  const kws = occ.event.kazakhKeywords || [];
  return [
    {
      kazakh: occ.event.titleKazakh || kws[0] || 'Қазақ мәдениеті',
      translit: occ.event.title,
      english: occ.event.title,
      note: 'Official Kazakh title of the observance.',
    },
    {
      kazakh: kws[1] ? `${kws[1]} — рухани мұра` : 'Мәдени мұра мен бірлік',
      translit: 'Ma-de-ni mu-ra men bir-lik',
      english: 'Cultural heritage and shared unity',
      note: 'Highlights enduring cultural values across Kazakhstan.',
    },
    {
      kazakh: 'Құрмет пен тағылым',
      translit: 'Qur-met pen ta-ghy-lym',
      english: 'Respect and living wisdom',
      note: 'Reflective closing expression for learners.',
    },
  ];
}

export function buildVerifiedFallbackDossier(
  occ: ResolvedCulturalOccurrence,
  uncertaintyNote?: string
): CulturalResearchDossier {
  const ctx = occ.event.historicalContext;
  const phrases = pickPhrasesForOccurrence(occ);
  const uncertaintyFlags = [...(occ.event.uncertainFields || [])];
  if (uncertaintyNote && !uncertaintyFlags.includes(uncertaintyNote)) {
    uncertaintyFlags.push(uncertaintyNote);
  }
  if (!occ.event.sources.length) {
    uncertaintyFlags.push('No external citation link saved yet — please add an official source URL in Section 7 before publishing.');
  }

  return {
    eventTitle: occ.event.title,
    verifiedDateText: occ.endDateIso && occ.endDateIso !== occ.dateIso ? `${occ.dateIso} – ${occ.endDateIso}` : occ.dateIso,
    officialStatusLabel: formatOfficialStatusLabel(occ.event.officialStatus),
    kazakhstanSignificance: occ.event.summary,
    isMovableOrUncertain: occ.projectionStatus !== 'confirmed' || uncertaintyFlags.length > 0,
    projectionStatus: occ.projectionStatus,
    uncertaintyFlags,
    historicalBreakdown: ctx || {
      whatHappened: occ.event.summary,
      whenItHappened: occ.event.eventYear
        ? `${occ.dateIso} (Originating milestone: ${occ.event.eventYear})`
        : occ.dateIso,
      whyItMatters: occ.event.statusNote,
      keyFigures: ['Scholars, community leaders, and citizens of Kazakhstan'],
      impactOnKazakhstan: occ.event.summary,
      meaningToday: `Observed in ${occ.targetYear} with educational reflection across Kazakhstan and Qazaqsha learning communities.`,
    },
    keyKazakhVocabulary: phrases.map((p) => ({
      kazakh: p.kazakh,
      translit: p.translit,
      english: p.english,
    })),
    sources: (occ.event.sources || []).map((s) => ({
      ...s,
      verifiedAt: s.verifiedAt || new Date().toISOString(),
    })),
    verifiedAtIso: new Date().toISOString(),
    searchGrounded: false,
  };
}

export function buildStructuredTemplateCarousel(params: {
  occurrence: ResolvedCulturalOccurrence;
  dossier: CulturalResearchDossier;
  slideCount: number; // 5..10
  languageMode: CulturalLanguageMode;
  artStyle: CulturalArtStyleId;
  customDirective?: string;
}): {
  slides: Array<
    Pick<
      CulturalCarouselSlide,
      | 'slideRole'
      | 'headline'
      | 'englishBody'
      | 'kazakhText'
      | 'pronunciationGuide'
      | 'russianText'
      | 'kazakhKeywordNote'
      | 'artPrompt'
      | 'layoutMode'
    >
  >;
  caption: string;
  hashtags: string;
  cta: string;
  altText: string;
  suggestedPublishDate: string;
} {
  const { occurrence: occ, dossier, slideCount, languageMode } = params;
  const count = Math.max(5, Math.min(10, Math.trunc(slideCount || 7)));
  const phrases = pickPhrasesForOccurrence(occ);
  const ctx = dossier.historicalBreakdown;
  const annivTag =
    occ.anniversaryNumber && occ.anniversaryNumber > 0
      ? `${formatOrdinal(occ.anniversaryNumber)} Anniversary (${occ.event.eventYear}–${occ.targetYear})`
      : `${occ.dateIso}`;

  const blueprintSlides: Array<
    Pick<
      CulturalCarouselSlide,
      | 'slideRole'
      | 'headline'
      | 'englishBody'
      | 'kazakhText'
      | 'pronunciationGuide'
      | 'russianText'
      | 'kazakhKeywordNote'
      | 'artPrompt'
      | 'layoutMode'
    >
  > = [
    {
      slideRole: 'Visual Hook',
      headline: occ.anniversaryNumber
        ? `${occ.event.title}: ${formatOrdinal(occ.anniversaryNumber)} Anniversary`
        : occ.event.title,
      englishBody: `${annivTag}. ${occ.event.statusNote}`,
      kazakhText: occ.event.titleKazakh || phrases[0].kazakh,
      pronunciationGuide: phrases[0].translit,
      russianText: occ.event.titleRussian || '',
      kazakhKeywordNote: phrases[0].note,
      artPrompt: `Monumental opening emblem for ${occ.event.title}`,
      layoutMode: 'editorial_frame',
    },
    {
      slideRole: 'What Happened & Origins',
      headline: 'How This Milestone Began',
      englishBody: ctx.whatHappened || occ.event.summary,
      kazakhText: phrases[1]?.kazakh || phrases[0].kazakh,
      pronunciationGuide: phrases[1]?.translit || phrases[0].translit,
      russianText: languageMode === 'ru' ? ctx.whatHappened : '',
      kazakhKeywordNote: phrases[1]?.note || '',
      artPrompt: `Historical origin chronicle for ${occ.event.title}`,
      layoutMode: 'split_illustration',
    },
    {
      slideRole: 'Chronology & Turning Point',
      headline: `Why ${occ.event.eventYear || occ.dateIso} Changed Everything`,
      englishBody: `${ctx.whenItHappened}. ${ctx.whyItMatters}`,
      kazakhText: phrases[2]?.kazakh || phrases[0].kazakh,
      pronunciationGuide: phrases[2]?.translit || phrases[0].translit,
      russianText: '',
      kazakhKeywordNote: phrases[2]?.note || '',
      artPrompt: `Timeline milestone marker for ${occ.event.title}`,
      layoutMode: 'editorial_frame',
    },
    {
      slideRole: 'Key Voices & Builders',
      headline: 'People Who Shaped This Legacy',
      englishBody:
        ctx.keyFigures && ctx.keyFigures.length > 0
          ? `Remembering ${ctx.keyFigures.slice(0, 3).join(', ')} and generations who preserved civic dignity and culture.`
          : 'Communities, educators, artists, and families carrying forward Kazakhstan’s living heritage.',
      kazakhText: 'Ұрпақтан ұрпаққа жеткен аманат',
      pronunciationGuide: 'ur-paq-tan ur-paq-qa zhet-ken a-ma-nat',
      russianText: '',
      kazakhKeywordNote: 'Аманат (amanat) expresses a sacred trust passed between generations.',
      artPrompt: `Silhouettes of cultural builders and scholars`,
      layoutMode: 'split_illustration',
    },
    {
      slideRole: 'Kazakh Vocabulary Spotlight',
      headline: 'Say It the Kazakh Way',
      englishBody: `"${phrases[0].english}" — ${phrases[0].note}`,
      kazakhText: phrases[0].kazakh,
      pronunciationGuide: phrases[0].translit,
      russianText: '',
      kazakhKeywordNote: 'Practice speaking aloud gently with clear vowel harmony.',
      artPrompt: `Kazakh Cyrillic lettering composition`,
      layoutMode: 'editorial_frame',
    },
    {
      slideRole: 'Cultural Symbolism',
      headline: 'Traditions & Living Symbols',
      englishBody: ctx.impactOnKazakhstan || occ.event.summary,
      kazakhText: phrases[1]?.kazakh || 'Дәстүр мен заман сабақтастығы',
      pronunciationGuide: phrases[1]?.translit || 'das-tur men za-man sa-baq-tas-ty-ghy',
      russianText: '',
      kazakhKeywordNote: 'Connecting ancestral artistry with contemporary Kazakhstan.',
      artPrompt: `Traditional Kazakh ornament and cultural motifs`,
      layoutMode: 'split_illustration',
    },
    {
      slideRole: 'Kazakhstan Impact',
      headline: 'Influence Across the Steppe',
      englishBody: `Recognized under ${occ.event.observanceAuthority}. ${ctx.whyItMatters}`,
      kazakhText: 'Ел бірлігі — ең асыл қазына',
      pronunciationGuide: 'yel bir-li-gi — yeng a-syl qa-zy-na',
      russianText: '',
      kazakhKeywordNote: 'Бірлік (unity) anchors Kazakhstan’s civic calendar.',
      artPrompt: `Steppe horizon and mountain silhouette`,
      layoutMode: 'editorial_frame',
    },
    {
      slideRole: 'Meaning Today',
      headline: `Why It Matters in ${occ.targetYear}`,
      englishBody: ctx.meaningToday,
      kazakhText: phrases[2]?.kazakh || 'Болашаққа сеніммен қадам',
      pronunciationGuide: phrases[2]?.translit || 'bo-la-shaq-qa se-nim-men qa-dam',
      russianText: '',
      kazakhKeywordNote: 'Living heritage expressed in daily Kazakh speech.',
      artPrompt: `Bridge connecting historical roots to modern Kazakhstan`,
      layoutMode: 'split_illustration',
    },
    {
      slideRole: 'Community Reflection',
      headline: 'Words Shared Across Generations',
      englishBody:
        occ.event.kazakhKeywords?.length
          ? `Key expressions to remember: ${occ.event.kazakhKeywords.slice(0, 4).join(' · ')}.`
          : 'Pause today to share one thoughtful Kazakh phrase with family, friends, or fellow learners.',
      kazakhText: occ.event.kazakhKeywords?.[0] || phrases[0].kazakh,
      pronunciationGuide: phrases[0].translit,
      russianText: '',
      kazakhKeywordNote: params.customDirective ? `Editorial focus: ${params.customDirective.slice(0, 90)}` : '',
      artPrompt: `Bilingual dialogue and Kazakh cultural memory`,
      layoutMode: 'editorial_frame',
    },
    {
      slideRole: 'Save & Learn With Qazaqsha',
      headline: 'Continue With Qazaqsha',
      englishBody: `Save this guide, share it with someone learning Kazakh, and explore daily lessons at Qazaqsha — A Living Language. A Clear Path.`,
      kazakhText: 'Қазақша сөйлейік!',
      pronunciationGuide: 'qa-zaq-sha soy-ley-ik!',
      russianText: '',
      kazakhKeywordNote: 'Say It the Kazakh Way · qazaqsha.ai.studio',
      artPrompt: `Qazaqsha editorial emblem with golden eagle & starlight`,
      layoutMode: 'editorial_frame',
    },
  ];

  // Pick a balanced subset matching requested count (always keeping Hook #1 and CTA last)
  const selectedSlides =
    count >= 10
      ? blueprintSlides
      : [
          blueprintSlides[0],
          ...blueprintSlides.slice(1, count - 1),
          blueprintSlides[blueprintSlides.length - 1],
        ];

  const cleanTag = occ.event.title.replace(/[^a-zA-Z0-9]+/g, '');
  return {
    slides: selectedSlides,
    caption: [
      `${occ.event.title} (${occ.event.titleKazakh}) — ${annivTag}.`,
      '',
      occ.event.summary,
      '',
      `Say It the Kazakh Way: "${phrases[0].kazakh}" [${phrases[0].translit}] — ${phrases[0].english}.`,
      dossier.isMovableOrUncertain
        ? `\nNote: Date status is ${occ.projectionStatus.toUpperCase()} — confirm local Kazakhstan announcements before publishing.`
        : '',
    ]
      .filter(Boolean)
      .join('\n'),
    hashtags: `#Qazaqsha #Kazakhstan #${cleanTag} #LearnKazakh #KazakhCulture #SayItTheKazakhWay #Қазақстан #ҚазақТілі #CentralAsia #SteppeHeritage`,
    cta: 'Save this carousel for your Kazakh vocabulary notes and explore Qazaqsha.',
    altText: `4:5 editorial vector-illustrated educational carousel from Qazaqsha about ${occ.event.title} (${occ.dateIso}) featuring Kazakh Cyrillic phrases and historical context.`,
    suggestedPublishDate: occ.dateIso,
  };
}
