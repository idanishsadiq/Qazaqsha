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
