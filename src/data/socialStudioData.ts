import heroLandscapeImg from '../assets/images/hero_kazakhstan_landscape_1796581850385.jpg';
import teaHospitalityImg from '../assets/images/kazakh_tea_hospitality_1796581850569.jpg';
import steppeImg from '../assets/images/kazakh_steppe_heritage_1796591676336.jpg';
import teaImg from '../assets/images/kazakh_hospitality_tea_1796591677237.jpg';
import bazaarImg from '../assets/images/kazakh_bazaar_numbers_1796591678380.jpg';
import cityImg from '../assets/images/kazakh_everyday_city_1796591678147.jpg';
import familyImg from '../assets/images/kazakh_family_home_1796591679527.jpg';
import crestImg from '../assets/images/qazaqpath_certificate_crest_1796591678546.jpg';
import baiterekTwilightImg from '../assets/images/astana_baiterek_twilight_1797694782055.jpg';
import khanShatyrImg from '../assets/images/khan_shatyr_astana_1797694784066.jpg';
import almatySkylineImg from '../assets/images/almaty_skyline_mountains_1797694802338.jpg';
import zenkovCathedralImg from '../assets/images/almaty_zenkov_cathedral_1797694803446.jpg';
import bigAlmatyLakeImg from '../assets/images/big_almaty_lake_1797694782242.jpg';
import charynCanyonImg from '../assets/images/charyn_canyon_golden_1797694783343.jpg';
import turkistanYasawiImg from '../assets/images/turkistan_yasawi_sunset_1797694783774.jpg';
import kazakhCuisineImg from '../assets/images/kazakh_cuisine_table_1797695390839.jpg';
import medExchangeStudentsImg from '../assets/images/kazakh_exchange_med_students_1797695390144.jpg';
import { QAZAQSHA_LOGO_PATH } from '../components/QazaqshaLogo';
import { EXTRA_BUILTIN_BRAND_ASSETS, type BuiltinAssetSpec } from './brandAssetCatalog';
import { enrichAssetWithCuratedMetadata } from './curatedSubjectAssets';
import {
  UPGRADED_DAYS_04_TO_14,
  type DailyInstagramPost,
  type IgPostFormat,
  type IgSlide,
} from './socialStudioDays04To14';
import { CURRICULUM_DAYS_15_TO_30 } from './socialStudioDays15To30';
import type {
  AnimationMotionPreset,
  SocialDesignThemeId,
  SocialFormatKey,
  SocialStudioItem,
  StudioAnimationConfig,
  StudioQcChecklist,
  StudioQuizSpec,
  StudioReelScene,
  StudioSlide,
  StudioStoryFrame,
} from '../types';

export type { DailyInstagramPost, IgPostFormat, IgSlide };

export const STUDIO_MEDIA_URLS = {
  logo: QAZAQSHA_LOGO_PATH,
  heroLandscape: heroLandscapeImg,
  teaHospitality: teaHospitalityImg,
  steppeHeritage: steppeImg,
  teaCulture: teaImg,
  greenBazaar: bazaarImg,
  cityAlmaty: cityImg,
  familyHome: familyImg,
  certificateCrest: crestImg,
  baiterekTwilight: baiterekTwilightImg,
  khanShatyr: khanShatyrImg,
  almatySkyline: almatySkylineImg,
  zenkovCathedral: zenkovCathedralImg,
  bigAlmatyLake: bigAlmatyLakeImg,
  charynCanyon: charynCanyonImg,
  turkistanYasawi: turkistanYasawiImg,
  kazakhCuisine: kazakhCuisineImg,
  medExchangeStudents: medExchangeStudentsImg,
};

export interface StudioPhotoPackItem {
  id: string;
  label: string;
  location: string;
  category: 'Landmarks' | 'Cuisine' | 'Culture' | 'People';
  url: string;
}

export const STUDIO_PHOTO_PACK: StudioPhotoPackItem[] = [
  { id: 'kz-baiterek', label: 'Baiterek Tower', location: 'Astana · Twilight', category: 'Landmarks', url: baiterekTwilightImg },
  { id: 'kz-khan-shatyr', label: 'Khan Shatyr', location: 'Astana', category: 'Landmarks', url: khanShatyrImg },
  { id: 'kz-almaty-skyline', label: 'Almaty Skyline', location: 'Tian Shan Peaks', category: 'Landmarks', url: almatySkylineImg },
  { id: 'kz-big-almaty-lake', label: 'Big Almaty Lake', location: 'Ile-Alatau', category: 'Landmarks', url: bigAlmatyLakeImg },
  { id: 'kz-charyn', label: 'Charyn Canyon', location: 'Golden Hour', category: 'Landmarks', url: charynCanyonImg },
  { id: 'kz-turkistan', label: 'Yasawi Mausoleum', location: 'Turkistan · Sunset', category: 'Landmarks', url: turkistanYasawiImg },
  { id: 'kz-zenkov', label: 'Zenkov Cathedral', location: 'Almaty · Panfilov Park', category: 'Landmarks', url: zenkovCathedralImg },
  { id: 'kz-cuisine', label: 'Kazakh Dastarqan', location: 'Beshbarmak & Baursak', category: 'Cuisine', url: kazakhCuisineImg },
  { id: 'kz-med-students', label: 'Exchange Students', location: 'Medical Study in KZ', category: 'People', url: medExchangeStudentsImg },
  { id: 'kz-hero', label: 'Alpine Steppe', location: 'Kazakhstan', category: 'Landmarks', url: heroLandscapeImg },
  { id: 'kz-tea-hosp', label: 'Tea & Baursak', location: 'Hospitality Table', category: 'Cuisine', url: teaHospitalityImg },
  { id: 'kz-steppe', label: 'Steppe Horizon', location: 'Heritage Sunset', category: 'Culture', url: steppeImg },
  { id: 'kz-bazaar', label: 'Green Bazaar', location: 'Almaty Market', category: 'Culture', url: bazaarImg },
  { id: 'kz-city', label: 'Almaty Streetscape', location: 'Urban Life', category: 'Landmarks', url: cityImg },
  { id: 'kz-family', label: 'Family Home', location: 'Warm Interior', category: 'Culture', url: familyImg },
  { id: 'kz-crest', label: 'Qazaqsha Crest', location: 'Certificate Seal', category: 'Culture', url: crestImg },
];

export interface DesignThemeSpec {
  id: SocialDesignThemeId;
  name: string;
  subtitle: string;
  layoutStyle: 'framed_editorial' | 'clean_grid' | 'split_hero' | 'story_card' | 'vocab_spotlight' | 'quiz_board' | 'dark_luxury' | 'ivory_notebook' | 'photo_scrim' | 'geometric_ornament';
  bg: string;
  surface: string;
  headerBg: string;
  accent: string;
  gold: string;
  textPrimary: string;
  textMuted: string;
  headerText: string;
  border: string;
  serifHeadline: boolean;
}

export const STUDIO_DESIGN_THEMES: DesignThemeSpec[] = [
  {
    id: 'heritage_editorial',
    name: 'Deep Steppe Emerald',
    subtitle: 'Signature forest green & burnished gold editorial framing',
    layoutStyle: 'framed_editorial',
    bg: '#FAF8F3',
    surface: '#FFFFFF',
    headerBg: '#173F35',
    accent: '#173F35',
    gold: '#B5893D',
    textPrimary: '#132A23',
    textMuted: '#4A5550',
    headerText: '#FFFFFF',
    border: '#DCD5C4',
    serifHeadline: true,
  },
  {
    id: 'minimalist_academic',
    name: 'Alabaster Editorial',
    subtitle: 'Gallery ivory & crisp hairline rules for high-clarity lessons',
    layoutStyle: 'clean_grid',
    bg: '#FFFFFF',
    surface: '#F7F6F2',
    headerBg: '#FFFFFF',
    accent: '#173F35',
    gold: '#9B7845',
    textPrimary: '#111E1A',
    textMuted: '#525B57',
    headerText: '#111E1A',
    border: '#DDD9CE',
    serifHeadline: true,
  },
  {
    id: 'modern_typography',
    name: 'Steppe Gold',
    subtitle: 'Sunlit ochre statement block with espresso ink & parchment',
    layoutStyle: 'split_hero',
    bg: '#FAF4E6',
    surface: '#B5832E',
    headerBg: '#231A10',
    accent: '#B5832E',
    gold: '#E8C67F',
    textPrimary: '#FFFFFF',
    textMuted: '#FDF3DE',
    headerText: '#FFFFFF',
    border: '#D5B06B',
    serifHeadline: false,
  },
  {
    id: 'cultural_storytelling',
    name: 'Charyn Terracotta',
    subtitle: 'Warm canyon clay & sienna palette built for culture & cuisine',
    layoutStyle: 'story_card',
    bg: '#FAF1E9',
    surface: '#FFFFFF',
    headerBg: '#8F3F26',
    accent: '#8F3F26',
    gold: '#C97B4B',
    textPrimary: '#2B1812',
    textMuted: '#634A40',
    headerText: '#FFFFFF',
    border: '#E5CEC0',
    serifHeadline: true,
  },
  {
    id: 'bold_vocabulary',
    name: 'Caspian Teal',
    subtitle: 'Coastal deep teal canvas framing crisp high-impact vocabulary',
    layoutStyle: 'vocab_spotlight',
    bg: '#0E4C5C',
    surface: '#F4FAFB',
    headerBg: '#093440',
    accent: '#0E7490',
    gold: '#D4A359',
    textPrimary: '#0B3540',
    textMuted: '#475D63',
    headerText: '#FFFFFF',
    border: '#72B3C2',
    serifHeadline: false,
  },
  {
    id: 'interactive_quiz',
    name: 'Midnight Astana',
    subtitle: 'Twilight navy & sky cyan built for high-save polls & quizzes',
    layoutStyle: 'quiz_board',
    bg: '#EEF3F9',
    surface: '#FFFFFF',
    headerBg: '#0E1F3D',
    accent: '#0E1F3D',
    gold: '#38BDF8',
    textPrimary: '#0E1F3D',
    textMuted: '#4B5B73',
    headerText: '#FFFFFF',
    border: '#C4D2E5',
    serifHeadline: false,
  },
  {
    id: 'dark_premium',
    name: 'Obsidian Luxury',
    subtitle: 'Matte charcoal canvas with luminous champagne gold Cyrillic',
    layoutStyle: 'dark_luxury',
    bg: '#101415',
    surface: '#192022',
    headerBg: '#0A0D0E',
    accent: '#E8C988',
    gold: '#C9A258',
    textPrimary: '#F8FAFC',
    textMuted: '#C7D0D2',
    headerText: '#FFFFFF',
    border: '#A98749',
    serifHeadline: true,
  },
  {
    id: 'ivory_educational',
    name: 'Sage Calm',
    subtitle: 'Soft botanical sage ground with deep pine editorial balance',
    layoutStyle: 'ivory_notebook',
    bg: '#E6EFE9',
    surface: '#FCFDFC',
    headerBg: '#1D473A',
    accent: '#1D473A',
    gold: '#7C9A86',
    textPrimary: '#16362B',
    textMuted: '#4B6359',
    headerText: '#FFFFFF',
    border: '#C3D4C8',
    serifHeadline: true,
  },
  {
    id: 'cinematic_photography',
    name: 'Almaty Glacier',
    subtitle: 'Full-bleed photography with cool alpine slate scrim & sky rim',
    layoutStyle: 'photo_scrim',
    bg: '#0C1E29',
    surface: 'rgba(12, 30, 41, 0.78)',
    headerBg: '#0C1E29',
    accent: '#7DD3FC',
    gold: '#E7D8BE',
    textPrimary: '#FFFFFF',
    textMuted: '#DCEAF2',
    headerText: '#FFFFFF',
    border: 'rgba(186, 230, 253, 0.42)',
    serifHeadline: true,
  },
  {
    id: 'kazakh_geometry',
    name: 'Heritage Manuscript',
    subtitle: 'Archival parchment & steppe burgundy with oyu-örnek framing',
    layoutStyle: 'geometric_ornament',
    bg: '#F5EDE0',
    surface: '#FFFDF8',
    headerBg: '#5C2629',
    accent: '#5C2629',
    gold: '#A67C3D',
    textPrimary: '#301416',
    textMuted: '#634E4F',
    headerText: '#FFFFFF',
    border: '#C9A874',
    serifHeadline: true,
  },
];

export const FORMAT_SPECS: Record<
  SocialFormatKey,
  { label: string; width: number; height: number; ratioLabel: string; description: string }
> = {
  square: { label: 'Square Feed Post', width: 1080, height: 1080, ratioLabel: '1:1', description: '1080 × 1080 Instagram Feed Square' },
  portrait: { label: 'Portrait Feed Post', width: 1080, height: 1350, ratioLabel: '4:5', description: '1080 × 1350 High-Real-Estate Feed Portrait' },
  landscape: { label: 'Landscape Feed Post', width: 1080, height: 566, ratioLabel: '1.91:1', description: '1080 × 566 Wide Editorial Banner' },
  carousel: { label: 'Educational Carousel', width: 1080, height: 1350, ratioLabel: '4:5', description: '1080 × 1350 Multi-Slide Educational Carousel' },
  profile: { label: 'Profile Graphic', width: 640, height: 640, ratioLabel: '1:1', description: '640 × 640 Circular-Safe Profile Crest' },
  story: { label: 'Instagram Story', width: 1080, height: 1920, ratioLabel: '9:16', description: '1080 × 1920 Full-Screen Vertical Story' },
  reel: { label: 'Instagram Reel', width: 1080, height: 1920, ratioLabel: '9:16', description: '1080 × 1920 Vertical Reel Video & Subtitles' },
  animation: { label: 'Animated Graphic', width: 1080, height: 1080, ratioLabel: '1:1', description: '1080 × 1080 Motion Graphic (GIF & Video)' },
  quiz: { label: 'Quiz & Poll Graphic', width: 1080, height: 1350, ratioLabel: '4:5', description: '1080 × 1350 Interactive Quiz / Poll Slide' },
};

export const REEL_CATEGORIES = [
  '1-Minute Kazakh Lesson Reels',
  'Pronunciation Reels (Slow & Natural Speed)',
  'Grammar Quick-Tip Reels',
  'Common Mistake vs. Natural Kazakh',
  'Cultural Fact & Etiquette Reels',
  'Vocabulary Breakdown Reels',
  'Word of the Day Reels',
  'Sentence Building Reels',
  'Daily Conversation Scenarios',
  'Qazaqsha Platform Feature Spotlights',
];

export const ANIMATION_MOTION_PRESETS: Array<{
  id: AnimationMotionPreset;
  label: string;
  description: string;
}> = [
  { id: 'word_reveal', label: 'Word-by-Word Vocabulary Reveal', description: 'Sequentially reveals Kazakh script, pronunciation guide, and English meaning.' },
  { id: 'kinetic_phrase', label: 'Kinetic Typography Phrase Card', description: 'High-impact editorial slide-in for signature Qazaqsha phrases.' },
  { id: 'vowel_highlight', label: 'Kazakh Sound & Vowel Highlight', description: 'Highlights signature Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і) in gold.' },
  { id: 'waveform_pronunciation', label: 'Pronunciation Waveform Visualizer', description: 'Animated sound-wave bars paired with crisp Cyrillic & syllable cadence.' },
  { id: 'steppe_ornament', label: 'Drifting Oyu-Örnek Heritage Motif', description: 'Subtle continuous movement of Kazakh geometric diamond borders.' },
  { id: 'quiz_countdown', label: 'Quiz Answer Reveal Transition', description: 'Prompts the viewer for 3 seconds before lighting up the correct option.' },
  { id: 'bilingual_flip', label: 'Bilingual Kazakh–English Reveal', description: 'Smooth split-stage wipe connecting Cyrillic phrase to natural English.' },
  { id: 'cultural_crest', label: 'Qazaqsha Emblem Intro & CTA', description: 'Brand crest reveal transitioning into qazaqsha.ai.studio call to action.' },
];

export const HASHTAG_PRESETS: Record<string, string[]> = {
  brandCore: ['#Qazaqsha', '#LearnKazakh', '#KazakhLanguage', '#ҚазақТілі', '#SpeakKazakh'],
  alphabetPronunciation: ['#KazakhAlphabet', '#ҚазақӘліпбиі', '#Pronunciation', '#KazakhSounds'],
  cultureTravel: ['#Kazakhstan', '#KazakhCulture', '#Almaty', '#Astana', '#CentralAsia', '#VisitKazakhstan'],
  grammarStudy: ['#KazakhGrammar', '#VowelHarmony', '#LanguageLearning', '#StudyKazakh', '#EdTech'],
  communityQuiz: ['#KazakhQuiz', '#WordOfTheDay', '#KazakhVocabulary', '#ҚазақшаҮйренейік'],
};

export const CTA_TEMPLATES: string[] = [
  'Start A1 Module 1 completely free — link in bio: qazaqsha.ai.studio',
  'Practice all 42 Kazakh letters with slow & normal audio at qazaqsha.ai.studio',
  'Save this post for your next trip to Almaty or Astana, and comment what phrase you want next!',
  'Drop A, B, or C in the comments before swiping — test your level free on qazaqsha.ai.studio',
  'Share this with a friend learning Kazakh or planning a visit to Kazakhstan!',
  'Earn your QR-verified A1–C1 Kazakh Proficiency Certificate at qazaqsha.ai.studio',
];

export const LEGACY_DAILY_INSTAGRAM_POSTS: DailyInstagramPost[] = [
  {
    id: 'day-01',
    day: 1,
    title: 'Welcome to Qazaqsha — Launch Carousel (Pin This Post)',
    format: 'Carousel',
    pillar: 'Brand Launch',
    bestTime: '18:00 Almaty Time',
    hook: 'Welcome to Qazaqsha — Say It the Kazakh Way. A Living Language. A Clear Path.',
    cta: 'Start A1 Module 1 Free at qazaqsha.ai.studio',
    slides: [
      {
        headline: 'Welcome to Qazaqsha',
        kazakh: 'Сәлем!',
        translit: 'sah-LEM',
        english: 'Hello — Say It the Kazakh Way.',
        body: 'A Living Language. A Clear Path. Structured A1–C1 Kazakh lessons built for English speakers.',
      },
      {
        headline: 'Why Learn Kazakh With Qazaqsha?',
        kazakh: 'Қазақ тілі',
        translit: 'kah-ZAHK tee-LEE',
        english: 'Authentic modern Kazakh, never mixed with Russian.',
        body: 'Master all 42 Cyrillic letters, grammar harmony, everyday phrases, and cultural context.',
      },
      {
        headline: 'Learn 3 Essential Words Today',
        kazakh: 'Сәлем! · Рақмет! · Ақ жол!',
        translit: 'sah-LEM · rahk-MET · ahk ZHOL',
        english: 'Hello! · Thank you! · Have a bright, safe journey!',
        body: 'Tap Listen or Slow inside Qazaqsha to hear clear native-style pronunciation.',
      },
      {
        headline: 'Start Free Today',
        kazakh: 'Тілді үйрен',
        translit: 'teel-DEE uey-REN',
        english: 'A Living Language. A Clear Path.',
        body: 'Say It the Kazakh Way — A1 Module 1 and the 42-Letter Alphabet Lab are open free at qazaqsha.ai.studio.',
      },
    ],
    caption: `Сәлем! Welcome to Qazaqsha.

Your gateway to discovering, learning, and mastering the Kazakh language — built from the ground up for English speakers.

Inside Qazaqsha, you can:
• Master all 42 Kazakh Cyrillic letters (including ә, ғ, қ, ң, ө, ұ, ү, һ, і)
• Listen to normal and slow Kazakh pronunciation for every word
• Progress step-by-step from A1 to C1 with grammar, dialogues, and flashcards
• Practice speaking with an AI Kazakh tutor and earn QR-verified proficiency certificates

Start A1 Module 1 completely free — link in bio: qazaqsha.ai.studio

What is the very first Kazakh phrase you want to learn? Comment below.`,
    hashtags:
      '#Qazaqsha #LearnKazakh #KazakhLanguage #ҚазақТілі #Kazakhstan #Almaty #Astana #LanguageLearning #StudyKazakh #CentralAsia',
  },
  {
    id: 'day-02',
    day: 2,
    title: 'How to Pronounce the 4 Signature Kazakh Sounds (Қ, Ә, Ө, Ң)',
    format: 'Reel',
    pillar: 'Pronunciation',
    bestTime: '19:00 Almaty Time',
    hook: '4 Kazakh letters that make you sound natural immediately.',
    cta: 'Practice all 42 letters free in the Qazaqsha Alphabet Lab.',
    slides: [
      {
        headline: '4 Signature Kazakh Letters',
        kazakh: 'Ә · Қ · Ө · Ң',
        translit: '/æ/ · /q/ · /ø/ · /ŋ/',
        english: 'Speak Kazakh clearly from Day 1.',
        body: 'Do not replace these with Russian or English equivalents — each has its own crisp mouth position.',
      },
      {
        headline: 'Deep Throat Sound: Қ',
        kazakh: 'Қазақстан',
        translit: 'kah-zahk-STAHN',
        english: 'Pronounce "k" further back near the uvula.',
        body: 'Demo on camera: say "ka" from the front, then slide the tongue back for a rich "Қа" sound.',
      },
      {
        headline: 'Rounded Front Vowel: Ө',
        kazakh: 'Өмір · Көп',
        translit: 'ø-MEER · køp',
        english: 'Life · Many / A lot',
        body: 'Shape your lips like "oo", then say "eh" — that clean rounded sound is Ө.',
      },
    ],
    caption: `If you want your Kazakh to sound natural right away, start with these four signature letters:

1. Ә (/æ/) — like the "a" in "cat" (e.g., Сәлем — Hello)
2. Қ (/q/) — a deep, back-of-the-throat "k" (e.g., Рақмет — Thank you)
3. Ө (/ø/) — round your lips as if saying "oo" and say "eh" (e.g., Көп — Many)
4. Ң (/ŋ/) — like the "ng" in "sing" (e.g., Оңай — Easy)

You can hear and record every single one of all 42 letters free inside the Qazaqsha Alphabet Lab at qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhAlphabet #LearnKazakh #ҚазақӘліпбиі #Pronunciation #Kazakhstan #Almaty #Astana',
  },
  {
    id: 'day-03',
    day: 3,
    title: 'Kazakh Tea Hospitality — "Сүтті шай ішесіз бе?"',
    format: 'Carousel',
    pillar: 'Culture & Phrases',
    bestTime: '17:30 Almaty Time',
    hook: 'The warmest invitation in every Kazakh home.',
    cta: 'Hear this phrase in Slow & Normal mode on Qazaqsha.',
    slides: [
      {
        headline: 'Kazakh Hospitality Phrase',
        kazakh: 'Сүтті шай ішесіз бе?',
        translit: 'suet-TEE shy ee-sheh-SEEZ beh',
        english: 'Would you like tea with milk?',
        body: 'In Kazakhstan, welcoming guests begins with hot black tea with milk poured into a ceramic piala.',
      },
      {
        headline: 'How to Reply Politely',
        kazakh: 'Иә, рақмет!',
        translit: 'ee-YEH, rahk-MET',
        english: 'Yes, thank you!',
        body: 'Say "Сізге көп рақмет!" (Thank you very much!) to show extra warmth and respect to your host.',
      },
      {
        headline: 'Bonus Table Expression',
        kazakh: 'Ас болсын!',
        translit: 'ahs bol-SYN',
        english: 'Enjoy your meal! (Bon appétit)',
        body: 'Used whenever family or guests sit down together for tea, baursak, or dinner.',
      },
    ],
    caption: `In Kazakh culture, hospitality (қонақжайлылық) is everything — and it almost always begins with one welcoming question:

"Сүтті шай ішесіз бе?"
(suet-TEE shy ee-sheh-SEEZ beh)
Meaning: "Would you like tea with milk?"

How to reply warmly:
• Иә, рақмет! — Yes, thank you!
• Ас болсын! — Enjoy your meal!

Save this post before your next visit to a Kazakh home or café, and listen to real pronunciation inside Qazaqsha (qazaqsha.ai.studio).`,
    hashtags:
      '#Qazaqsha #KazakhCulture #KazakhHospitality #LearnKazakh #KazakhTea #Almaty #Astana #Қонақжайлылық',
  },
  ...UPGRADED_DAYS_04_TO_14,
  ...CURRICULUM_DAYS_15_TO_30,
];

export const WEEKLY_QUIZ_SERIES_PRESETS: Array<{
  id: string;
  weekday: string;
  seriesName: string;
  quiz: StudioQuizSpec;
  storyStickerPrompt: string;
}> = [
  {
    id: 'weekly-mon',
    weekday: 'Monday',
    seriesName: 'Monday Kazakh Word Challenge',
    storyStickerPrompt: 'New week, new word! Which meaning matches "Сәттілік"?',
    quiz: {
      quizType: 'mcq',
      weeklyDayTag: 'Monday',
      question: 'What does "Сәттілік!" mean when starting a new week or exam?',
      kazakhFocus: 'Сәттілік!',
      options: ['Good luck / Success!', 'See you tomorrow', 'Please wait', 'Happy birthday'],
      correctIndex: 0,
      explanation: 'Сәттілік (set-tee-LEEK) comes from сәтті (fortunate/successful) + -лік. Use it to wish someone success!',
      difficulty: 'A1',
      category: 'Vocabulary',
    },
  },
  {
    id: 'weekly-tue',
    weekday: 'Tuesday',
    seriesName: 'Tuesday Pronunciation Test',
    storyStickerPrompt: 'Listen closely on Qazaqsha — how is "Қ" pronounced?',
    quiz: {
      quizType: 'pronunciation',
      weeklyDayTag: 'Tuesday',
      question: 'How does Kazakh "Қ" differ from regular "К"?',
      kazakhFocus: 'Қазақстан · Рақмет',
      options: ['Pronounced deeper in the back of the throat (uvular)', 'Silent before vowels', 'Same as English "ch"', 'Always soft like Russian "к"'],
      correctIndex: 0,
      explanation: 'Kazakh Қ /q/ is articulated deep near the uvula, whereas К /k/ is pronounced forward on the hard palate.',
      difficulty: 'A1',
      category: 'Pronunciation',
    },
  },
  {
    id: 'weekly-wed',
    weekday: 'Wednesday',
    seriesName: 'Wednesday Grammar Poll',
    storyStickerPrompt: 'Polite check! Asking an elder how they are:',
    quiz: {
      quizType: 'mcq',
      weeklyDayTag: 'Wednesday',
      question: 'Which greeting is politely addressed to an elder or teacher (Сіз)?',
      kazakhFocus: 'Қалыңыз қалай?',
      options: ['Қалыңыз қалай?', 'Қалың қалай?', 'Сен қалайсың?', 'Не істеп жатырсың?'],
      correctIndex: 0,
      explanation: 'The suffix -ыңыз marks respectful 2nd person (Сіз), while -ың marks casual 2nd person (Сен).',
      difficulty: 'A1',
      category: 'Grammar',
    },
  },
  {
    id: 'weekly-thu',
    weekday: 'Thursday',
    seriesName: 'Thursday Cultural Fact Quiz',
    storyStickerPrompt: 'Cultural Check: What does "Ақ жол!" symbolize?',
    quiz: {
      quizType: 'culture',
      weeklyDayTag: 'Thursday',
      question: 'Why does the Kazakh blessing "Ақ жол!" literally mean "White road"?',
      kazakhFocus: 'Ақ жол!',
      options: ['White symbolizes purity, openness, and safe fortune', 'It only refers to snowy winters', 'It means a short walk to the shop', 'It is a dish served with tea'],
      correctIndex: 0,
      explanation: 'In Kazakh tradition, "ақ" (white) represents clarity, sincerity, and a bright path ahead for travelers.',
      difficulty: 'A2',
      category: 'Culture',
    },
  },
  {
    id: 'weekly-fri',
    weekday: 'Friday',
    seriesName: 'Friday Translation Challenge',
    storyStickerPrompt: 'Translate: "Сүтті шай ішесіз бе?"',
    quiz: {
      quizType: 'translation',
      weeklyDayTag: 'Friday',
      question: 'What is the most natural translation of "Сүтті шай ішесіз бе?"',
      kazakhFocus: 'Сүтті шай ішесіз бе?',
      options: ['Would you like tea with milk?', 'Where is the nearest bakery?', 'Could you bring the bill?', 'What time does the bus leave?'],
      correctIndex: 0,
      explanation: 'Сүтті (with milk) + шай (tea) + ішесіз бе (will you drink? — polite question).',
      difficulty: 'A1',
      category: 'Hospitality',
    },
  },
  {
    id: 'weekly-sat',
    weekday: 'Saturday',
    seriesName: 'Saturday Real-Life Scenario Quiz',
    storyStickerPrompt: 'At Almaty Green Bazaar — what do you ask first?',
    quiz: {
      quizType: 'mcq',
      weeklyDayTag: 'Saturday',
      question: 'You are shopping at Almaty Green Bazaar. How do you politely ask "How much does this cost?"',
      kazakhFocus: 'Бұл қанша тұрады?',
      options: ['Бұл қанша тұрады?', 'Сіздің атыңыз кім?', 'Ауа райы жақсы ма?', 'Қайырлы түн!'],
      correctIndex: 0,
      explanation: '"Бұл қанша тұрады?" literally asks "This — how much — stands/costs?"',
      difficulty: 'A1',
      category: 'Shopping',
    },
  },
  {
    id: 'weekly-sun',
    weekday: 'Sunday',
    seriesName: 'Sunday Review Recap Quiz',
    storyStickerPrompt: 'Sunday recap! How well do you remember Vowel Harmony?',
    quiz: {
      quizType: 'true_false',
      weeklyDayTag: 'Sunday',
      question: 'True or False: In Kazakh Vowel Harmony, the plural of Дос (friend) is "Достар", whereas Күн (day) becomes "Күндер".',
      kazakhFocus: 'Достар · Күндер',
      options: ['True — Back vowel takes -тар, front vowel takes -дер', 'False — Both use -лар'],
      correctIndex: 0,
      explanation: 'Дос has back vowel о + voiceless consonant с -> -тар. Күн has front vowel ү + nasal н -> -дер.',
      difficulty: 'A2',
      category: 'Grammar Review',
    },
  },
];

export const BUILTIN_BRAND_ASSETS: BuiltinAssetSpec[] = [
  {
    id: 'asset-logo-primary',
    name: 'Qazaqsha Official Emblem Logo',
    folder: 'Brand Marks',
    category: 'logo' as const,
    mimeType: 'image/png',
    width: 4000,
    height: 2477,
    dataUrl: QAZAQSHA_LOGO_PATH,
    notes: 'Official Qazaqsha horizontal wave emblem logo (1.61:1 ratio, transparent PNG). Auto-fits cleanly inside light or dark header frames.',
  },
  {
    id: 'asset-photo-hero',
    name: 'Kazakhstan Alpine & Steppe Landscape',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1600,
    height: 900,
    dataUrl: heroLandscapeImg,
    notes: 'Wide Kazakhstan mountain steppe photography for Cinematic & Launch backdrops.',
  },
  {
    id: 'asset-photo-tea-hospitality',
    name: 'Kazakh Tea & Hospitality Table',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    dataUrl: teaHospitalityImg,
    notes: 'Warm piala black tea with milk and baursak hospitality photograph.',
  },
  {
    id: 'asset-photo-steppe',
    name: 'Steppe Heritage Horizon',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    dataUrl: steppeImg,
    notes: 'Golden-hour steppe background ideal for cultural proverbs & Story cards.',
  },
  {
    id: 'asset-photo-bazaar',
    name: 'Green Bazaar Market Scene',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    dataUrl: bazaarImg,
    notes: 'Vibrant local market texture for numbers, prices, and shopping dialogues.',
  },
  {
    id: 'asset-photo-almaty',
    name: 'Modern Almaty & Astana Streetscape',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    dataUrl: cityImg,
    notes: 'Contemporary Kazakhstan urban street scene for café & city conversation posts.',
  },
  {
    id: 'asset-photo-family',
    name: 'Kazakh Home & Family Gathering',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    dataUrl: familyImg,
    notes: 'Warm interior photography for family, politeness, and greeting vocabulary.',
  },
  {
    id: 'asset-crest-cert',
    name: 'Qazaqsha Proficiency Seal Crest',
    folder: 'Brand Marks',
    category: 'template' as const,
    mimeType: 'image/jpeg',
    width: 1080,
    height: 1080,
    dataUrl: crestImg,
    notes: 'Official certificate & milestone campaign spotlight artwork.',
  },
  {
    id: 'asset-photo-baiterek',
    name: 'Baiterek Tower at Twilight — Astana',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: baiterekTwilightImg,
    notes: 'Iconic Baiterek monument illuminated at blue hour in Astana.',
  },
  {
    id: 'asset-photo-khan-shatyr',
    name: 'Khan Shatyr — Astana',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: khanShatyrImg,
    notes: 'Architectural landmark tent structure on the Astana axis.',
  },
  {
    id: 'asset-photo-almaty-skyline',
    name: 'Almaty Skyline & Tian Shan Mountains',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: almatySkylineImg,
    notes: 'Sweeping view of Almaty framed by snow-capped Ile-Alatau peaks.',
  },
  {
    id: 'asset-photo-zenkov',
    name: 'Zenkov Cathedral — Almaty',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: zenkovCathedralImg,
    notes: 'Historic wooden cathedral in Panfilov Park, Almaty.',
  },
  {
    id: 'asset-photo-big-almaty-lake',
    name: 'Big Almaty Lake — Turquoise Alpine Water',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: bigAlmatyLakeImg,
    notes: 'Crystal alpine lake high above Almaty for serene vocabulary & culture posts.',
  },
  {
    id: 'asset-photo-charyn',
    name: 'Charyn Canyon — Golden Hour',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: charynCanyonImg,
    notes: 'Red rock cliffs of Charyn Canyon at sunset; ideal for Charyn Terracotta theme.',
  },
  {
    id: 'asset-photo-turkistan',
    name: 'Khoja Ahmed Yasawi Mausoleum — Turkistan',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: turkistanYasawiImg,
    notes: 'UNESCO turquoise-tiled dome in Turkistan at warm sunset.',
  },
  {
    id: 'asset-photo-cuisine',
    name: 'Traditional Kazakh Dastarqan Feast',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: kazakhCuisineImg,
    notes: 'Authentic Kazakh table with beshbarmak, golden baursak, and tea.',
  },
  {
    id: 'asset-photo-med-students',
    name: 'Kazakh & International Medical Exchange Students',
    folder: 'Kazakhstan Photography',
    category: 'background' as const,
    mimeType: 'image/jpeg',
    width: 1400,
    height: 1050,
    dataUrl: medExchangeStudentsImg,
    notes: 'Warm campus collaboration photography for student & clinical Kazakh campaigns.',
  },
  {
    id: 'asset-ornament-diamond-svg',
    name: 'Oyu-Örnek Heritage Diamond Strip (SVG)',
    folder: 'Kazakh Ornaments',
    category: 'ornament' as const,
    mimeType: 'image/svg+xml',
    width: 600,
    height: 120,
    dataUrl:
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 120"><rect width="600" height="120" fill="#173F35"/><g fill="none" stroke="#C4A063" stroke-width="2.5"><polygon points="60,20 100,60 60,100 20,60"/><polygon points="180,20 220,60 180,100 140,60"/><polygon points="300,20 340,60 300,100 260,60"/><polygon points="420,20 460,60 420,100 380,60"/><polygon points="540,20 580,60 540,100 500,60"/></g></svg>`
      ),
    notes: 'Reusable gold-on-green Kazakh diamond ornament divider.',
  },
  ...EXTRA_BUILTIN_BRAND_ASSETS,
].map(enrichAssetWithCuratedMetadata);

export const DEFAULT_QC_CHECKLIST: StudioQcChecklist = {
  kazakhSpellingVerified: true,
  grammarVerified: true,
  translationVerified: true,
  pronunciationGuideVerified: true,
  examplesVerified: true,
  culturalAccuracyVerified: true,
  brandSpellingVerified: true,
  adminReviewed: true,
  reviewerNotes: 'Verified standard modern Kazakh Cyrillic and official Qazaqsha casing.',
};

export const DEFAULT_ANIMATION_CONFIG: StudioAnimationConfig = {
  preset: 'word_reveal',
  speed: 'normal',
  durationSec: 4,
  bgMotion: 'ornament_drift',
  textReveal: 'slide_up',
  highlightKazakhLetters: 'Ә Ғ Қ Ң Ө Ұ Ү Һ І',
  loopCount: 0,
};

function offsetIsoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const DAY_THEME_ROTATION: SocialDesignThemeId[] = [
  'heritage_editorial',
  'bold_vocabulary',
  'cultural_storytelling',
  'minimalist_academic',
  'modern_typography',
  'cinematic_photography',
  'ivory_educational',
  'kazakh_geometry',
  'dark_premium',
  'minimalist_academic',
  'cinematic_photography',
  'heritage_editorial',
  'interactive_quiz',
  'dark_premium',
  // Days 15–30
  'cinematic_photography',
  'ivory_educational',
  'cultural_storytelling',
  'minimalist_academic',
  'bold_vocabulary',
  'cinematic_photography',
  'modern_typography',
  'heritage_editorial',
  'kazakh_geometry',
  'ivory_educational',
  'dark_premium',
  'minimalist_academic',
  'bold_vocabulary',
  'cultural_storytelling',
  'cinematic_photography',
  'dark_premium',
];

const DAY_BG_ROTATION: string[] = [
  almatySkylineImg,
  baiterekTwilightImg,
  kazakhCuisineImg,
  '',
  bigAlmatyLakeImg,
  charynCanyonImg,
  cityImg,
  turkistanYasawiImg,
  khanShatyrImg,
  '',
  bazaarImg,
  zenkovCathedralImg,
  '',
  crestImg,
  // Days 15–30
  baiterekTwilightImg,
  almatySkylineImg,
  teaHospitalityImg,
  '',
  medExchangeStudentsImg,
  bigAlmatyLakeImg,
  '',
  bazaarImg,
  familyImg,
  turkistanYasawiImg,
  charynCanyonImg,
  '',
  khanShatyrImg,
  steppeImg,
  kazakhCuisineImg,
  zenkovCathedralImg,
];

export function buildSeedSocialStudioItems(postedLegacyIds: string[] = []): SocialStudioItem[] {
  const now = Date.now();
  const legacyItems: SocialStudioItem[] = LEGACY_DAILY_INSTAGRAM_POSTS.map((p, index) => {
    const isPublished = postedLegacyIds.includes(p.id);
    const theme = DAY_THEME_ROTATION[index % DAY_THEME_ROTATION.length];
    const bgUrl = DAY_BG_ROTATION[index % DAY_BG_ROTATION.length];
    const slides: StudioSlide[] = p.slides.map((s, sIdx) => ({
      id: `${p.id}-s${sIdx + 1}`,
      headline: s.headline,
      kazakh: s.kazakh,
      translit: s.translit,
      english: s.english,
      body: s.body,
      role: sIdx === 0 ? 'Opening Hook' : sIdx === p.slides.length - 1 ? 'CTA & Takeaway' : 'Educational Point',
      ornamentStyle: index % 2 === 0 ? 'diamond' : 'crest',
      backgroundImageUrl: bgUrl,
      overlayOpacity: bgUrl ? 0.56 : 0,
    }));

    const midSlide = p.slides[Math.min(1, p.slides.length - 1)] || p.slides[0];
    const stories: StudioStoryFrame[] = [
      {
        id: `${p.id}-st1`,
        title: `Day ${String(p.day).padStart(2, '0')} · ${p.pillar}`,
        kazakh: p.slides[0]?.kazakh || 'Сәлем!',
        translit: p.slides[0]?.translit || 'sah-LEM',
        english: p.slides[0]?.english || p.hook,
        body: p.hook,
        stickerType: 'poll',
        stickerPrompt: p.storyPollPrompt || 'Did you know this Kazakh phrase already?',
        stickerOptions: p.storyPollOptions || ['Yes, I use it!', 'New to me — saving!'],
        correctOptionIndex: 0,
        backgroundImageUrl: bgUrl,
      },
      ...(p.day >= 4 && p.slides.length >= 2
        ? [
            {
              id: `${p.id}-st2`,
              title: midSlide.headline,
              kazakh: midSlide.kazakh,
              translit: midSlide.translit,
              english: midSlide.english,
              body: midSlide.body,
              stickerType: 'quiz' as const,
              stickerPrompt: p.quizOverride?.question || `What does "${midSlide.kazakh}" mean?`,
              stickerOptions: p.quizOverride?.options || [midSlide.english, 'See you tomorrow'],
              correctOptionIndex: p.quizOverride?.correctIndex ?? 0,
              backgroundImageUrl: bgUrl,
            },
          ]
        : []),
      {
        id: `${p.id}-st${p.day >= 4 && p.slides.length >= 2 ? 3 : 2}`,
        title: 'Quick Listening & Practice',
        kazakh: p.slides[p.slides.length - 1]?.kazakh || p.slides[0]?.kazakh || 'Рақмет!',
        translit: p.slides[p.slides.length - 1]?.translit || p.slides[0]?.translit || 'rahk-MET',
        english: p.slides[p.slides.length - 1]?.english || 'Practice on Qazaqsha',
        body: p.cta,
        stickerType: 'add_yours',
        stickerPrompt: 'Tap to practice Slow & Normal audio at qazaqsha.ai.studio',
        stickerOptions: ['Start Free A1 Lesson'],
        correctOptionIndex: 0,
        backgroundImageUrl: bgUrl,
      },
    ];

    const reelScenes: StudioReelScene[] = p.slides.map((s, rIdx) => ({
      id: `${p.id}-sc${rIdx + 1}`,
      title: `Scene ${rIdx + 1}: ${s.headline}`,
      durationSec: 6,
      visualCue: bgUrl ? 'Kazakhstan cultural backdrop + centered Qazaqsha card' : 'Clean Forest Green & Ivory animated type card',
      onScreenKazakh: s.kazakh,
      translit: s.translit,
      subtitleEn: s.english,
      voiceoverText: `${s.kazakh}. ${s.english}. ${s.body}`,
      transition: rIdx === 0 ? 'fade' : 'slide',
    }));

    const isQuizDay = p.id === 'day-13' || p.id === 'day-30';
    const quizData: StudioQuizSpec = p.quizOverride || {
      quizType: 'mcq',
      weeklyDayTag: `Day ${String(p.day).padStart(2, '0')}`,
      question: `Quick check: What does "${p.slides[0]?.kazakh || 'Сәлем!'}" mean?`,
      kazakhFocus: p.slides[0]?.kazakh || 'Сәлем!',
      options: [
        p.slides[0]?.english || 'Hello',
        'See you next week',
        'Where is the train station?',
      ],
      correctIndex: 0,
      explanation: p.slides[0]?.body || p.hook,
      difficulty: 'A1',
      category: p.pillar,
    };

    return {
      id: p.id,
      title: p.title,
      contentType:
        p.format === 'Carousel' ? 'carousel' : p.format === 'Reel' ? 'reel' : isQuizDay ? 'quiz' : 'feed',
      format:
        p.format === 'Carousel' ? 'carousel' : p.format === 'Reel' ? 'reel' : 'square',
      designTheme: theme,
      pillar: p.pillar,
      status: isPublished ? 'published' : 'scheduled',
      platform: 'instagram',
      platforms: ['instagram'],
      scheduledDate: offsetIsoDate(index),
      scheduledTime: p.bestTime.slice(0, 5) || '18:00',
      bestTime: p.bestTime,
      dayNumber: p.day,
      hook: p.hook,
      caption: p.caption,
      hashtags: p.hashtags,
      cta: p.cta,
      altText: `Qazaqsha educational ${p.format.toLowerCase()} teaching "${p.slides[0]?.kazakh}" (${p.slides[0]?.english}).`,
      bilingualNote: `Kazakh focus: ${p.slides.map((s) => s.kazakh).join(' · ')} — taught with clear English explanations and non-official phonetic guides.`,
      suggestedVisuals: `${theme.replace(/_/g, ' ')} styling with Qazaqsha Forest Green (#173F35) and Heritage Gold (#9B7845).`,
      backgroundAssetUrl: bgUrl,
      captionVariations: [
        p.caption,
        `${p.hook}\n\n${p.slides[0]?.kazakh} (${p.slides[0]?.translit}) — ${p.slides[0]?.english}\n\n${p.cta}`,
        `Save this for your Kazakh notes!\n\n${p.slides.map((s) => `• ${s.kazakh} — ${s.english}`).join('\n')}\n\nPractice free at qazaqsha.ai.studio.`,
      ],
      slides,
      stories,
      reelScenes,
      quizData,
      animationConfig: { ...DEFAULT_ANIMATION_CONFIG },
      qcChecklist: { ...DEFAULT_QC_CHECKLIST },
      notes:
        p.day <= 3
          ? `Original Day ${String(p.day).padStart(2, '0')} launch calendar item.`
          : `Day ${String(p.day).padStart(2, '0')} 30-day curriculum carousel [30d-v2].`,
      isSeededDay: true,
      versionNumber: 1,
      publishedAtMs: isPublished ? now : 0,
      createdAtMs: now,
      updatedAtMs: now,
    };
  });

  const weeklyQuizzes: SocialStudioItem[] = WEEKLY_QUIZ_SERIES_PRESETS.map((preset, idx) => ({
    id: preset.id,
    title: `${preset.seriesName}: ${preset.quiz.kazakhFocus}`,
    contentType: 'quiz',
    format: 'quiz',
    designTheme: 'interactive_quiz',
    pillar: `Weekly ${preset.weekday} Quiz`,
    status: 'approved',
    platform: 'instagram',
    platforms: ['instagram'],
    scheduledDate: offsetIsoDate(LEGACY_DAILY_INSTAGRAM_POSTS.length + idx),
    scheduledTime: '19:00',
    bestTime: '19:00 Almaty Time',
    dayNumber: 0,
    hook: preset.storyStickerPrompt,
    caption: `${preset.seriesName}!\n\n${preset.quiz.question}\n\n${preset.quiz.options.map((opt, i) => `${String.fromCharCode(65 + i)}) ${opt}`).join('\n')}\n\nComment your answer below! Full audio and explanations live on qazaqsha.ai.studio.`,
    hashtags: '#Qazaqsha #KazakhQuiz #LearnKazakh #ҚазақТілі #KazakhVocabulary #EdTech',
    cta: 'Test your Kazakh CEFR level free at qazaqsha.ai.studio',
    altText: `Qazaqsha interactive ${preset.weekday} quiz asking about ${preset.quiz.kazakhFocus}.`,
    bilingualNote: preset.quiz.explanation,
    suggestedVisuals: 'Interactive Quiz Board with Qazaqsha Navy, Forest Green & Heritage Gold answer cards.',
    backgroundAssetUrl: '',
    captionVariations: [
      `${preset.quiz.question} Drop A, B, or C in the comments!`,
    ],
    slides: [
      {
        id: `${preset.id}-s1`,
        headline: preset.seriesName,
        kazakh: preset.quiz.kazakhFocus,
        translit: `CEFR ${preset.quiz.difficulty} · ${preset.quiz.category}`,
        english: preset.quiz.question,
        body: preset.quiz.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join('   ·   '),
        role: 'Quiz Card',
        ornamentStyle: 'diamond',
      },
      {
        id: `${preset.id}-s2`,
        headline: 'Answer & Explanation',
        kazakh: preset.quiz.options[preset.quiz.correctIndex] || preset.quiz.kazakhFocus,
        translit: 'Correct Answer',
        english: preset.quiz.explanation,
        body: 'Practice this concept interactively in Qazaqsha.',
        role: 'Reveal Card',
        ornamentStyle: 'crest',
      },
    ],
    stories: [
      {
        id: `${preset.id}-st1`,
        title: preset.seriesName,
        kazakh: preset.quiz.kazakhFocus,
        translit: `${preset.weekday} Challenge`,
        english: preset.quiz.question,
        body: 'Tap the Quiz Sticker in Instagram Stories!',
        stickerType: 'quiz',
        stickerPrompt: preset.quiz.question,
        stickerOptions: preset.quiz.options,
        correctOptionIndex: preset.quiz.correctIndex,
      },
    ],
    reelScenes: [
      {
        id: `${preset.id}-sc1`,
        title: 'Quiz Prompt',
        durationSec: 5,
        visualCue: 'Show Kazakh phrase large + 3 second countdown bar',
        onScreenKazakh: preset.quiz.kazakhFocus,
        translit: '',
        subtitleEn: preset.quiz.question,
        voiceoverText: preset.quiz.question,
        transition: 'fade',
      },
      {
        id: `${preset.id}-sc2`,
        title: 'Answer Reveal',
        durationSec: 5,
        visualCue: 'Highlight winning option in Qazaqsha Forest Green',
        onScreenKazakh: preset.quiz.options[preset.quiz.correctIndex] || '',
        translit: '',
        subtitleEn: preset.quiz.explanation,
        voiceoverText: preset.quiz.explanation,
        transition: 'slide',
      },
    ],
    quizData: preset.quiz,
    animationConfig: {
      ...DEFAULT_ANIMATION_CONFIG,
      preset: 'quiz_countdown',
    },
    qcChecklist: { ...DEFAULT_QC_CHECKLIST },
    notes: `Recurring ${preset.weekday} engagement series.`,
    isSeededDay: false,
    versionNumber: 1,
    publishedAtMs: 0,
    createdAtMs: now,
    updatedAtMs: now,
  }));

  return [...legacyItems, ...weeklyQuizzes];
}
