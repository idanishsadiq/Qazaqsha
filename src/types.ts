export type LevelCode = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type QuizQuestionType =
  | 'mcq'
  | 'en2kz'
  | 'kz2en'
  | 'match'
  | 'listen'
  | 'fill'
  | 'arrange'
  | 'suffix'
  | 'pronunciation'
  | 'type';

export interface QuizMatchPair {
  kz: string;
  en: string;
}

export interface QuizQuestion {
  type: QuizQuestionType;
  prompt: string;
  topic?: string;
  options?: string[];
  correct?: string;
  stem?: string;
  tiles?: string[];
  pairs?: QuizMatchPair[];
  audioText?: string;
  guideFallback?: string;
  explanation: string;
}

export interface AlphabetLetter {
  upper: string;
  lower: string;
  name: string;
  approx: string;
  ipa: string;
  example: string;
  translit: string;
  translation: string;
  special: boolean;
  mouthTip: string;
}

export interface SoundContrast {
  pair: string;
  title: string;
  explanation: string;
  examples: { kz: string; en: string; guide: string }[];
}

export interface VocabWord {
  id: string;
  category: string;
  kz: string;
  en: string;
  translit: string;
  guide: string;
  syllables: string;
  exampleKz: string;
  exampleEn: string;
}

export interface GrammarTopic {
  id: string;
  level: LevelCode;
  title: string;
  summary: string;
  explanation: string;
  pattern: string;
  examples: { kz: string; breakdown: string; en: string }[];
  mistake: string;
  quiz: QuizQuestion[];
}

export interface DialogueLine {
  speaker: string;
  kz: string;
  en: string;
  guide: string;
}

export interface ConversationItem {
  id: string;
  title: string;
  level: LevelCode;
  setting: string;
  lines: DialogueLine[];
  comprehension: {
    question: string;
    options: string[];
    correct: string;
  };
}

export interface CourseDeepDiveSection {
  heading: string;
  body: string;
  keyTable?: { kz: string; guide: string; en: string }[];
}

export interface VideoLessonScene {
  title: string;
  kz: string;
  translit: string;
  en: string;
  tip: string;
}

export interface CourseVideoLesson {
  title: string;
  subtitle: string;
  durationLabel: string;
  scenes: VideoLessonScene[];
}

export interface CourseDialogueLine {
  speaker: string;
  kz: string;
  translit: string;
  en: string;
  guide: string;
}

export interface CourseDialogue {
  title: string;
  setting: string;
  lines: CourseDialogueLine[];
}

export type ModuleImageKey = 'steppe' | 'tea' | 'bazaar' | 'family' | 'city';

export interface CourseModule {
  id: string;
  number: number;
  title: string;
  estimatedHours?: string;
  imageKey?: ModuleImageKey;
  objectives: string[];
  explanation: string;
  culturalNote?: string;
  deepDiveSections?: CourseDeepDiveSection[];
  videoLesson?: CourseVideoLesson;
  vocabIds: string[];
  grammarNote: string;
  examples: { kz: string; en: string; guide: string }[];
  dialogue?: CourseDialogue;
  speakingPrompt: string;
  speakingDrills?: { kz: string; en: string; guide: string }[];
  listeningTarget: { kz: string; en: string; guide: string };
  listeningDrills?: { prompt: string; kz: string; guide: string; en: string }[];
  quiz: QuizQuestion[];
  summary: string;
}

export interface CourseLevel {
  code: LevelCode;
  title: string;
  subtitle: string;
  modules: CourseModule[];
}

export interface SrsEntry {
  interval: number;
  repetitions: number;
  easeFactor: number;
  nextReviewAt: number;
  lastRating: 'again' | 'difficult' | 'good' | 'easy';
}

export interface WeeklyDay {
  date: string;
  label: string;
  minutes: number;
}

export type HelpfulnessRating = 1 | 2 | 3 | 4;

export interface QuestionFeedbackItem {
  date: string;
  quizTitle: string;
  topic?: string;
  prompt: string;
  rating: HelpfulnessRating;
  note?: string;
}

export interface QuizHistoryItem {
  date: string;
  topic: string;
  score: number;
  total: number;
}

export type MembershipTier = 'free' | 'go' | 'plus' | 'pro';

export interface CertificateRecord {
  certId: string;
  uid: string;
  learnerName: string;
  level: LevelCode;
  examScore: number;
  wordsMastered: number;
  issuedDateLabel: string;
  revoked?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserState {
  learnerName: string;
  phoneNumber?: string;
  level: LevelCode;
  dailyGoalMinutes: 5 | 10 | 15 | 30;
  streak: number;
  lastActiveDate: string;
  minutesToday: number;
  totalMinutes: number;
  weeklyActivity: WeeklyDay[];
  showTransliteration: boolean;
  completedLessons: string[];
  exploredLetters: string[];
  alphabetDrillsCompleted: number;
  completedGrammarTopics: string[];
  completedConversations: string[];
  completedListening: string[];
  speakingExercisesCompleted: number;
  learnedWordIds: string[];
  favoriteWordIds: string[];
  personalWordIds: string[];
  quizHistory: QuizHistoryItem[];
  questionFeedback: QuestionFeedbackItem[];
  srs: Record<string, SrsEntry>;
  membershipTier: MembershipTier;
  isBlocked: boolean;
  blockedReason?: string;
  placementLevel?: LevelCode;
  placementScore?: number;
  examScores: Partial<Record<LevelCode, number>>;
  unlockedLevels: LevelCode[];
  unlockedCertificates: LevelCode[];
  referralCode?: string;
}

export interface ReferralRedemption {
  id: string;
  uid: string;
  email: string;
  learnerName: string;
  code: string;
  itemType: PaymentItemType;
  level: LevelCode;
  grantedTier: MembershipTier;
  createdAtMs: number;
}

export type PaymentItemType = 'level' | 'plus' | 'pro' | 'certificate';
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'blocked';

export interface PaymentRequest {
  id: string;
  uid: string;
  email: string;
  phoneNumber?: string;
  learnerName: string;
  itemType: PaymentItemType;
  level: LevelCode;
  amountKzt: number;
  paymentMethod: string;
  payerName: string;
  referenceCode: string;
  note?: string;
  status: PaymentStatus;
  adminNote?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PaymentSettings {
  recipientName: string;
  kaspiPhoneOrLink: string;
  bankCardOrIban: string;
  bankName: string;
  instructions: string;
  supportEmail: string;
  instagramHandle: string;
}

export interface AuthLogEntry {
  id: string;
  uid: string;
  email: string;
  phoneNumber?: string;
  learnerName: string;
  eventType: 'signup' | 'login';
  userAgentSummary?: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface AdminUserSummary {
  uid: string;
  email: string;
  phoneNumber?: string;
  learnerName: string;
  displayName: string;
  photoURL?: string;
  level: LevelCode;
  membershipTier: MembershipTier;
  emailVerified: boolean;
  isBlocked: boolean;
  accountStatus: 'active' | 'suspended';
  blockedReason?: string;
  role: 'student' | 'admin';
  placementLevel?: LevelCode;
  placementScore?: number;
  examScores: Partial<Record<LevelCode, number>>;
  dailyGoalMinutes: 5 | 10 | 15 | 30;
  streak: number;
  lastActiveDate: string;
  minutesToday: number;
  totalMinutes: number;
  completedLessonsCount: number;
  completedLevels: LevelCode[];
  exploredLettersCount: number;
  learnedWordsCount: number;
  completedGrammarCount: number;
  completedConversationsCount: number;
  completedListeningCount: number;
  speakingExercisesCompleted: number;
  quizCount: number;
  quizAvgAccuracy: number;
  feedbackCount: number;
  avgHelpfulness: number;
  unlockedLevels: LevelCode[];
  unlockedCertificates: LevelCode[];
  loginCount: number;
  lastEventType: 'signup' | 'login';
  createdAtMs: number;
  lastLoginAtMs: number;
  updatedAtMs: number;
}

export interface ReconcileCandidate {
  uid: string;
  email: string;
  learnerName: string;
  phoneNumber?: string;
  emailVerified?: boolean;
  photoURL?: string;
  source: 'authLogs' | 'supportThreads' | 'paymentRequests' | 'certificates' | 'authExport';
}

export interface ReconcileSummary {
  created: number;
  updated: number;
  alreadySynced: number;
  skippedInvalid: number;
  createdEmails: string[];
}

export type SupportSenderRole = 'system' | 'learner' | 'admin';

export interface SupportThread {
  uid: string;
  email: string;
  learnerName: string;
  phoneNumber?: string;
  signupNotice: string;
  lastMessageText: string;
  lastSenderRole: SupportSenderRole;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  messageCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SupportMessage {
  id: string;
  uid: string;
  senderUid: string;
  senderRole: SupportSenderRole;
  senderName: string;
  text: string;
  createdAtMs: number;
}

export type SocialContentType =
  | 'feed'
  | 'carousel'
  | 'story'
  | 'reel'
  | 'animation'
  | 'quiz'
  | 'campaign';

export type SocialFormatKey =
  | 'square'
  | 'portrait'
  | 'landscape'
  | 'carousel'
  | 'profile'
  | 'story'
  | 'reel'
  | 'animation'
  | 'quiz';

export type SocialDesignThemeId =
  | 'heritage_editorial'
  | 'minimalist_academic'
  | 'modern_typography'
  | 'cultural_storytelling'
  | 'bold_vocabulary'
  | 'interactive_quiz'
  | 'dark_premium'
  | 'ivory_educational'
  | 'cinematic_photography'
  | 'kazakh_geometry';

export type SocialContentStatus =
  | 'draft'
  | 'review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived';

export type SocialPlatformKey = 'instagram' | 'facebook' | 'tiktok' | 'youtube_shorts';

export type StoryStickerType = 'none' | 'poll' | 'quiz' | 'question' | 'slider' | 'add_yours';

export type StoryFrameLayout = 'standard' | 'visual_clue' | 'reveal_spotlight';

export type AnimationMotionPreset =
  | 'word_reveal'
  | 'kinetic_phrase'
  | 'vowel_highlight'
  | 'waveform_pronunciation'
  | 'steppe_ornament'
  | 'quiz_countdown'
  | 'bilingual_flip'
  | 'cultural_crest';

export type StudioSectionId =
  | 'dashboard'
  | 'feed'
  | 'stories'
  | 'reels'
  | 'animations'
  | 'quizzes'
  | 'calendar'
  | 'captions'
  | 'assets'
  | 'analytics'
  | 'tracker'
  | 'ai_generator';

export interface StudioSlide {
  id: string;
  headline: string;
  kazakh: string;
  translit: string;
  english: string;
  body: string;
  role?: string;
  bgTint?: string;
  accentColor?: string;
  fontScale?: number;
  fontFamily?: string;
  bodyFontFamily?: string;
  headlineScale?: number;
  kazakhScale?: number;
  bodyScale?: number;
  customHeaderBg?: string;
  customCardBg?: string;
  customTextColor?: string;
  ornamentStyle?: 'diamond' | 'steppe_wave' | 'crest' | 'minimal';
  backgroundImageUrl?: string;
  overlayOpacity?: number;
  cardOpacity?: number;
  cardTextMode?: 'auto' | 'dark' | 'light';
}

export interface StudioStoryFrame {
  id: string;
  title: string;
  kazakh: string;
  translit: string;
  english: string;
  body: string;
  stickerType: StoryStickerType;
  stickerPrompt: string;
  stickerOptions: string[];
  correctOptionIndex: number;
  backgroundImageUrl?: string;
  overlayOpacity?: number;
  cardOpacity?: number;
  storyLayout?: StoryFrameLayout;
  storyImageFit?: 'contain' | 'cover';
  stickerRenderStyle?: 'printed' | 'native_slot';
  clueDifficulty?: 'Easy' | 'Medium' | 'Hard';
  vocabHighlight?: string;
}

export type ReelThemeId =
  | 'steppe_emerald'
  | 'golden_hour'
  | 'almaty_twilight'
  | 'minimal_editorial'
  | 'heritage_photo';

export type ReelSceneLayout =
  | 'editorial_card'
  | 'bold_hook'
  | 'split_compare'
  | 'dialogue_bubble';

export type ReelSubtitleStyle =
  | 'cinema_bar'
  | 'karaoke'
  | 'word_pop'
  | 'typewriter'
  | 'floating'
  | 'hidden';

export type ReelSubtitlePosition = 'top' | 'middle' | 'bottom';
export type ReelSubtitleScale = 'sm' | 'md' | 'lg';
export type ReelTtsMode = 'script' | 'kazakh_only' | 'drill_repeat';
export type ReelAudioBedPreset = 'none' | 'steppe_pad' | 'soft_pulse' | 'vinyl_warmth';

export type ReelCommentaryTone =
  | 'warm_host'
  | 'punchy_hook'
  | 'storyteller'
  | 'pronunciation_coach'
  | 'street_friend'
  | 'quiz_host';

export type ReelTtsVoice = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface StudioReelScene {
  id: string;
  title: string;
  durationSec: number;
  visualCue: string;
  onScreenKazakh: string;
  translit: string;
  subtitleEn: string;
  voiceoverText: string;
  transition: 'cut' | 'slide' | 'fade' | 'zoom';
  layout?: ReelSceneLayout;
  theme?: ReelThemeId;
  backgroundImageUrl?: string;
  imageFit?: 'cover' | 'contain';
  imageDim?: number;
  accentTag?: string;
  compareBad?: string;
  compareGood?: string;
  speakerA?: string;
  speakerB?: string;
  showStudyStrip?: boolean;
  subtitleStyle?: ReelSubtitleStyle;
  subtitlePosition?: ReelSubtitlePosition;
  subtitleScale?: ReelSubtitleScale;
  ttsMode?: ReelTtsMode;
  deliveryTone?: ReelCommentaryTone;
  deliveryNote?: string;
  emphasisWords?: string;
  ttsVoice?: ReelTtsVoice;
}

export interface StudioQuizSpec {
  quizType: 'mcq' | 'true_false' | 'translation' | 'pronunciation' | 'culture' | 'poll';
  weeklyDayTag: string;
  question: string;
  kazakhFocus: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: LevelCode;
  category: string;
}

export interface StudioAnimationConfig {
  preset: AnimationMotionPreset;
  speed: 'slow' | 'normal' | 'snappy';
  durationSec: number;
  bgMotion: 'subtle_pan' | 'ornament_drift' | 'static';
  textReveal: 'typewriter' | 'slide_up' | 'fade_stagger';
  highlightKazakhLetters: string;
  loopCount: number;
}

export interface StudioQcChecklist {
  kazakhSpellingVerified: boolean;
  grammarVerified: boolean;
  translationVerified: boolean;
  pronunciationGuideVerified: boolean;
  examplesVerified: boolean;
  culturalAccuracyVerified: boolean;
  brandSpellingVerified: boolean;
  adminReviewed: boolean;
  reviewerNotes: string;
}

export interface SocialStudioItem {
  id: string;
  title: string;
  contentType: SocialContentType;
  format: SocialFormatKey;
  designTheme: SocialDesignThemeId;
  pillar: string;
  status: SocialContentStatus;
  platform: SocialPlatformKey;
  platforms: SocialPlatformKey[];
  scheduledDate: string;
  scheduledTime: string;
  bestTime: string;
  dayNumber: number;
  hook: string;
  caption: string;
  hashtags: string;
  cta: string;
  altText: string;
  bilingualNote: string;
  suggestedVisuals: string;
  backgroundAssetUrl: string;
  captionVariations: string[];
  slides: StudioSlide[];
  stories: StudioStoryFrame[];
  reelScenes: StudioReelScene[];
  quizData: StudioQuizSpec;
  animationConfig: StudioAnimationConfig;
  qcChecklist: StudioQcChecklist;
  notes: string;
  isSeededDay: boolean;
  versionNumber: number;
  publishedAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SocialStudioVersion {
  versionId: string;
  itemId: string;
  versionNumber: number;
  summary: string;
  snapshot: Record<string, unknown>;
  savedByEmail: string;
  createdAtMs: number;
}

export type CuratedSubjectCategory =
  | 'Geography'
  | 'Architecture'
  | 'History'
  | 'Culture'
  | 'Cities'
  | 'Food'
  | 'Infrastructure';

export type InstagramRatioKey = 'native' | 'square' | 'portrait' | 'story' | 'landscape';

export interface SocialStudioAsset {
  id: string;
  name: string;
  folder: string;
  category: 'logo' | 'background' | 'ornament' | 'template' | 'audio' | 'upload';
  mimeType: string;
  width: number;
  height: number;
  dataUrl: string;
  notes: string;
  subjectCategory?: CuratedSubjectCategory;
  curatedSubjectId?: string;
  curatedSubjectLabel?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PlaceVisionScanResult {
  assetId: string;
  fingerprint: string;
  isGuessablePlace: boolean;
  isKazakhstanPlace: boolean;
  confidence: 'high' | 'medium' | 'low';
  rejectionReason: string;
  visualSummary: string;
  placeTitle: string;
  kazakhName: string;
  translit: string;
  category: 'Architecture' | 'Geography' | 'History' | 'Cities' | 'Infrastructure' | 'Culture';
  region: string;
  cluePrompt: string;
  revealFact: string;
  distractors: [string, string, string];
  scannedAtMs: number;
}

export interface SocialStudioMetric {
  id: string;
  itemId: string;
  itemTitle: string;
  category: string;
  format: string;
  platform: SocialPlatformKey;
  dateLabel: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  storyViews: number;
  storyInteractions: number;
  pollResponses: number;
  reelViews: number;
  avgWatchSeconds: number;
  profileVisits: number;
  followersGained: number;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AiGeneratedCampaign {
  title: string;
  pillar: string;
  bestTime: string;
  designTheme: SocialDesignThemeId;
  hook: string;
  slides: Array<{
    headline: string;
    kazakh: string;
    translit: string;
    english: string;
    body: string;
    role: string;
  }>;
  stories: Array<{
    title: string;
    kazakh: string;
    translit: string;
    english: string;
    body: string;
    stickerType: StoryStickerType;
    stickerPrompt: string;
    stickerOptions: string[];
    correctOptionIndex: number;
  }>;
  poll: {
    question: string;
    options: string[];
    stickerNote: string;
  };
  quiz: {
    question: string;
    kazakhFocus: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    difficulty: LevelCode;
    category: string;
  };
  reelScript: {
    title: string;
    category: string;
    durationSec: number;
    hook: string;
    scenes: Array<{
      title: string;
      durationSec: number;
      visualCue: string;
      onScreenKazakh: string;
      translit: string;
      subtitleEn: string;
      voiceoverText: string;
      transition: 'cut' | 'slide' | 'fade' | 'zoom';
    }>;
  };
  caption: string;
  bilingualNote: string;
  hashtags: string;
  cta: string;
  captionVariations: string[];
  suggestedVisuals: string;
  altText: string;
  linguisticNotes: string[];
}

export type CulturalSectionId =
  | 'calendar'
  | 'upcoming'
  | 'generator'
  | 'anniversaries'
  | 'library'
  | 'approval'
  | 'sources'
  | 'settings';

export type CulturalEventCategory =
  | 'national_holiday'
  | 'cultural_occasion'
  | 'international_day'
  | 'historical_anniversary'
  | 'movable_religious';

export type CulturalPriorityClass =
  | 'kazakhstan_national_priority'
  | 'kazakh_cultural_literary'
  | 'international_observance'
  | 'historical_anniversary'
  | 'movable_religious';

export type CulturalOfficialStatus =
  | 'official_national_holiday'
  | 'official_public_holiday'
  | 'official_professional_cultural_day'
  | 'un_unesco_international_day'
  | 'historical_anniversary_milestone'
  | 'movable_religious_observance';

export type CulturalRecurrenceType = 'annual_fixed' | 'annual_nth_weekday' | 'movable_dates' | 'one_time';

export type CulturalProjectionStatus = 'confirmed' | 'projected' | 'requires_verification';

export type CulturalLanguageMode = 'en' | 'kk' | 'ru' | 'en_kk';

export type CulturalArtStyleId =
  | 'heritage_editorial'
  | 'minimal_gold_lineart'
  | 'historical_archive'
  | 'contemporary_cultural_mag'
  | 'traditional_kazakh_ornament'
  | 'modern_educational_infographic'
  | 'elegant_typography'
  | 'ivory_gold_heritage'
  | 'navy_steppe_lineart'
  | 'emerald_arch_lineart'
  | 'archival_sepia_ink';

export type CulturalIllustrationFamily =
  | 'kazakhstan_identity'
  | 'history'
  | 'culture'
  | 'language'
  | 'international';

export type CulturalIllustrationPlacement =
  | 'top_stage'
  | 'split_left'
  | 'split_right'
  | 'center_medallion'
  | 'bottom_horizon'
  | 'arch_vignette';

export type CulturalOrnamentPlacement =
  | 'corners'
  | 'top_frieze'
  | 'frame_border'
  | 'side_rails'
  | 'minimal_hairline';

export type CulturalTypographyStyle =
  | 'editorial_serif'
  | 'modern_humanist'
  | 'archival_mono'
  | 'monument_display';

export type CulturalBackgroundVariant =
  | 'ivory_paper'
  | 'tinted_wash'
  | 'archival_grid'
  | 'steppe_horizon';

export interface CulturalVectorCompositionConfig {
  family: CulturalIllustrationFamily;
  focalMotif: string;
  placement: CulturalIllustrationPlacement;
  illustrationScale: number; // 0.75 .. 1.25
  ornamentPlacement: CulturalOrnamentPlacement;
  typographyStyle: CulturalTypographyStyle;
  backgroundVariant: CulturalBackgroundVariant;
  variationSeed: number;
  historicalPeriod?: string;
}

export type CulturalCarouselWorkflowStatus =
  | 'draft'
  | 'awaiting_approval'
  | 'approved'
  | 'published'
  | 'archived';

export type CulturalSlideArtStatus =
  | 'pending'
  | 'local_vector'
  | 'curated_landmark'
  | 'ai_generated'
  | 'fallback_api_unavailable';

export interface CulturalResearchSource {
  title: string;
  url: string;
  authority: string;
  verifiedAt?: string;
}

export interface CulturalHistoricalDossier {
  whatHappened: string;
  whenItHappened: string;
  whyItMatters: string;
  keyFigures: string[];
  impactOnKazakhstan: string;
  meaningToday: string;
}

export interface CulturalEvent {
  id: string;
  slug: string;
  title: string;
  titleKazakh: string;
  titleRussian?: string;
  category: CulturalEventCategory;
  priorityClass: CulturalPriorityClass;
  officialStatus: CulturalOfficialStatus;
  recurrenceType: CulturalRecurrenceType;
  month: number; // 1-12
  day: number; // 1-31
  durationDays?: number;
  nthWeekday?: {
    nth: number; // e.g. 1 for first, -1 for last
    weekday: number; // 0 Sun .. 6 Sat
  };
  movableDatesByYear?: Record<
    string,
    {
      month: number;
      day: number;
      endMonth?: number;
      endDay?: number;
      status: CulturalProjectionStatus;
      note?: string;
    }
  >;
  eventYear?: number; // e.g. 1991 for Independence Day
  summary: string;
  historicalContext?: CulturalHistoricalDossier;
  kazakhKeywords: string[];
  observanceAuthority: string;
  statusNote: string;
  uncertainFields?: string[];
  sources: CulturalResearchSource[];
  isCustom: boolean;
  enabled: boolean;
  leadTimeOverrideDays?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type CulturalAutomationStage =
  | 'today'
  | 'finalize_1d'
  | 'approval_3d'
  | 'draft_7d'
  | 'research_14d'
  | 'upcoming_window';

export interface ResolvedCulturalOccurrence {
  occurrenceKey: string; // slug:YYYY
  eventId: string;
  slug: string;
  event: CulturalEvent;
  targetYear: number;
  dateIso: string; // YYYY-MM-DD (Asia/Almaty start date)
  endDateIso: string; // YYYY-MM-DD
  daysUntil: number;
  isToday: boolean;
  isOngoing: boolean;
  anniversaryNumber: number | null;
  anniversaryLabel: string | null;
  projectionStatus: CulturalProjectionStatus;
  dateNote?: string;
  automationStage: CulturalAutomationStage | null;
  existingCarouselId?: string;
  existingCarouselStatus?: CulturalCarouselWorkflowStatus;
}

export type CulturalBackdropMode = 'auto_svg' | 'full_bleed' | 'framed_plate';

export interface CulturalCarouselSlide {
  id: string;
  order: number;
  slideRole: string;
  headline: string;
  englishBody: string;
  kazakhText: string;
  pronunciationGuide: string;
  russianText?: string;
  kazakhKeywordNote?: string;
  artPrompt: string;
  artStyle: CulturalArtStyleId;
  layoutMode: 'overlay_card' | 'split_illustration' | 'editorial_frame';
  scrimOpacity: number;
  backdropMode?: CulturalBackdropMode;
  backgroundImageUrl?: string;
  cardOpacity?: number;
  overlayOpacity?: number;
  cardTextMode?: 'auto' | 'dark' | 'light';
  fontScale?: number;
  accentColor?: string;
  vectorConfig?: CulturalVectorCompositionConfig;
  imageDataUrl?: string;
  artStatus: CulturalSlideArtStatus;
  artModelUsed?: string;
  artErrorMessage?: string;
}

export interface CulturalResearchDossier {
  eventTitle: string;
  verifiedDateText: string;
  officialStatusLabel: string;
  kazakhstanSignificance: string;
  isMovableOrUncertain: boolean;
  projectionStatus: CulturalProjectionStatus;
  uncertaintyFlags: string[];
  historicalBreakdown: CulturalHistoricalDossier;
  keyKazakhVocabulary: Array<{
    kazakh: string;
    translit: string;
    english: string;
  }>;
  sources: CulturalResearchSource[];
  verifiedAtIso: string;
  searchGrounded: boolean;
}

export interface CulturalCarouselRecord {
  id: string;
  eventId: string;
  eventSlug: string;
  eventYearKey: string; // slug:YYYY
  versionNumber: number;
  eventTitle: string;
  eventDateIso: string;
  targetYear: number;
  anniversaryNumber: number | null;
  category: CulturalEventCategory;
  officialStatus: CulturalOfficialStatus;
  projectionStatus: CulturalProjectionStatus;
  languageMode: CulturalLanguageMode;
  artStyle: CulturalArtStyleId;
  status: CulturalCarouselWorkflowStatus;
  slides: CulturalCarouselSlide[];
  caption: string;
  hashtags: string;
  cta: string;
  altText: string;
  suggestedPublishDate: string;
  researchDossier: CulturalResearchDossier;
  qcChecklist: {
    datesAndOfficialStatusVerified: boolean;
    kazakhCyrillicVerified: boolean;
    historicalAccuracyVerified: boolean;
    sourcesReviewed: boolean;
    visualReadabilityChecked: boolean;
    adminApprovedForPublish: boolean;
  };
  notes: string;
  approvedByEmail?: string;
  approvedAtMs?: number;
  publishedAtMs?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CulturalSlideArtDoc {
  id: string;
  carouselId: string;
  slideId: string;
  imageDataUrl: string;
  artStatus: CulturalSlideArtStatus;
  artModelUsed: string;
  artErrorMessage: string;
  artPrompt: string;
  artStyle: CulturalArtStyleId;
  updatedAtMs: number;
}

export interface CulturalStudioSettings {
  autoDetectEnabled: boolean;
  timezone: 'Asia/Almaty';
  researchLeadDays: number;
  draftLeadDays: number;
  approvalLeadDays: number;
  finalizeLeadDays: number;
  defaultSlideCountMode: 'auto' | 'fixed';
  defaultSlideCount: number;
  defaultLanguageMode: CulturalLanguageMode;
  defaultArtStyle: CulturalArtStyleId;
  preventDuplicatesPerEventYear: boolean;
  requireAuthoritativeSources: boolean;
  strictKazakhCyrillic: boolean;
  updatedAtMs: number;
}

