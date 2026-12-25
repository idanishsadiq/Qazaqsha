import type { QuestionFeedbackItem, SrsEntry, UserState, WeeklyDay } from '../types';
import { isAdminEmail } from '../firebase';

const STORAGE_KEY = 'qazaqpath_user_state_v1';

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_lesson', title: 'First Lesson', desc: 'Complete your first structured course lesson' },
  { id: 'words_50', title: 'First 50 Words', desc: 'Learn or mark 50 Kazakh vocabulary words' },
  { id: 'words_100', title: '100 Words Learned', desc: 'Master 100 Kazakh words in your vocabulary' },
  { id: 'alphabet_master', title: 'Alphabet Master', desc: 'Explore 25+ letters and finish alphabet drills' },
  { id: 'streak_7', title: '7-Day Streak', desc: 'Study Kazakh 7 consecutive days' },
  { id: 'first_conversation', title: 'First Conversation', desc: 'Practice a real-life Kazakh dialogue' },
  { id: 'grammar_explorer', title: 'Grammar Explorer', desc: 'Complete 3 grammar classroom exercises' },
];

export function getTodayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function createInitialWeeklyActivity(): WeeklyDay[] {
  const days: WeeklyDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: 0,
    });
  }
  return days;
}

export const LEVEL_PRICE_KZT = 30000;
export const PLUS_PRICE_KZT = 150000;
export const PRO_PRICE_KZT = 200000;
export const CERTIFICATE_PRICE_KZT = 5000;
export const CERT_PASS_MIN_SCORE = 71; // Must score strictly above 70%

export function hasPaidMembershipAccess(
  userState: Pick<UserState, 'membershipTier' | 'unlockedLevels'>,
  userEmail?: string
): boolean {
  return (
    isAdminEmail(userEmail) ||
    userState.membershipTier === 'go' ||
    userState.membershipTier === 'plus' ||
    userState.membershipTier === 'pro' ||
    (Array.isArray(userState.unlockedLevels) && userState.unlockedLevels.length > 0)
  );
}

export const ACTIVE_REFERRAL_CODE = 'KazMSA67';

export function normalizeReferralCode(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

export function isValidReferralCode(raw: string): boolean {
  return normalizeReferralCode(raw).toUpperCase() === ACTIVE_REFERRAL_CODE.toUpperCase();
}

export interface MembershipPlanDef {
  id: 'free' | 'go' | 'plus' | 'pro';
  name: string;
  tagline: string;
  priceLabel: string;
  billingNote: string;
  summary: string;
  features: string[];
  purpose: string;
  certNote: string;
}

export const MEMBERSHIP_PLANS: MembershipPlanDef[] = [
  {
    id: 'free',
    name: 'FREE',
    tagline: 'Explore',
    priceLabel: '0 ₸',
    billingNote: 'Always free',
    summary: 'Your first step into the Kazakh language.',
    features: [
      'First introductory module of Level 1 (A1)',
      'Full 42-letter Kazakh Alphabet Lab & sound drills',
      'Language Placement Assessment across A1–C1',
      'Full curriculum roadmap & interactive previews',
    ],
    purpose: 'Experience the quality of Qazaqsha before enrolling.',
    certNote: 'Upgrade to any paid plan for full Practice Suite, AI Tutor & levels.',
  },
  {
    id: 'go',
    name: 'GO',
    tagline: 'Flexible learning',
    priceLabel: '30,000 ₸',
    billingNote: 'per level',
    summary: 'Your language journey, one level at a time.',
    features: [
      'Full access to all 10 modules in purchased level',
      'Full Practice Suite (Vocabulary, Grammar, Quizzes, Dialogues & SRS)',
      'AI Kazakh Tutor & Conversation Laboratory included',
      'Access to the level certification examination',
      'Option to unlock additional levels anytime',
    ],
    purpose: 'Modular mastery with full Practice & AI Tutor access.',
    certNote: 'Official QR-verified certificate: +5,000 ₸ after scoring >70%.',
  },
  {
    id: 'plus',
    name: 'PLUS',
    tagline: 'Complete access',
    priceLabel: '150,000 ₸',
    billingNote: 'Full curriculum',
    summary: 'Everything you need from A1 beginner to C1 fluency.',
    features: [
      'All 5 levels unlocked immediately (A1–C1 · 50 modules)',
      'Full Practice Suite + AI Kazakh Tutor included',
      'Full Digital Achievement Record & learning analytics',
      'All level certification examinations included',
      'All level certificates included with zero extra fee',
    ],
    purpose: 'The complete curriculum with certificates included upon passing (>70%).',
    certNote: 'All 5 certificates included (must score >70% on each exam).',
  },
  {
    id: 'pro',
    name: 'PRO',
    tagline: 'Premium AI experience',
    priceLabel: '200,000 ₸',
    billingNote: 'Full curriculum + Priority AI',
    summary: 'Complete A1–C1 ecosystem with priority AI coaching.',
    features: [
      'Everything in PLUS (all 5 levels, Practice Suite & all certificates)',
      'Personal AI Kazakh Tutor & AI Conversation Laboratory',
      'Interactive role-plays for cafés, taxis, clinics & work',
      '5-part grammar, writing & sentence-structure feedback',
      'Adaptive voice practice & speaking pronunciation drills',
    ],
    purpose: 'Transform study into active real-time Kazakh fluency.',
    certNote: 'All 5 certificates included + unlimited AI Conversation Lab.',
  },
];

export const QAZAQSHA_CONTACT = {
  email: 'hello.qazaqsha@gmail.com',
  instagram: '@kz.qazaqsha',
  instagramUrl: 'https://instagram.com/kz.qazaqsha',
  twitter: '@kzqazaqsha',
  twitterUrl: 'https://x.com/kzqazaqsha',
  kaspiNumber: '+77071318456',
  kaspiDisplay: '+7 707 131 84 56',
  recipientName: 'Dar Danish Sadiq',
} as const;

export const QAZAQSHA_BRAND = {
  name: 'Qazaqsha',
  slogan: 'Say It the Kazakh Way.',
  motto: 'A Living Language. A Clear Path.',
  combinedSlogan: 'Say It the Kazakh Way. A Living Language. A Clear Path.',
} as const;

export const DEFAULT_USER_STATE: UserState = {
  learnerName: 'Learner',
  phoneNumber: '',
  level: 'A1',
  dailyGoalMinutes: 10,
  streak: 1,
  lastActiveDate: getTodayISO(),
  minutesToday: 0,
  totalMinutes: 0,
  weeklyActivity: createInitialWeeklyActivity(),
  showTransliteration: true,
  completedLessons: [],
  exploredLetters: [],
  alphabetDrillsCompleted: 0,
  completedGrammarTopics: [],
  completedConversations: [],
  completedListening: [],
  speakingExercisesCompleted: 0,
  learnedWordIds: ['gr-1', 'gr-2', 'gr-3'],
  favoriteWordIds: ['gr-1'],
  personalWordIds: [],
  quizHistory: [],
  questionFeedback: [],
  srs: {},
  membershipTier: 'free',
  isBlocked: false,
  blockedReason: '',
  examScores: {},
  unlockedLevels: [],
  unlockedCertificates: [],
};

export function loadUserState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const merged: UserState = { ...DEFAULT_USER_STATE, ...parsed };

    const today = getTodayISO();
    if (merged.lastActiveDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yISO = yesterday.toISOString().slice(0, 10);
      merged.streak = merged.lastActiveDate === yISO ? merged.streak + 1 : 1;
      merged.lastActiveDate = today;
      merged.minutesToday = 0;
    }

    const existingByDate = Object.fromEntries(
      (merged.weeklyActivity || []).map((w) => [w.date, w.minutes])
    );
    merged.weeklyActivity = createInitialWeeklyActivity().map((day) => ({
      ...day,
      minutes: existingByDate[day.date] ?? 0,
    }));

    return merged;
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveUserState(state: UserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordStudyMinutes(state: UserState, mins = 2): UserState {
  const today = getTodayISO();
  const weeklyActivity = (state.weeklyActivity || createInitialWeeklyActivity()).map((d) =>
    d.date === today ? { ...d, minutes: d.minutes + mins } : d
  );
  return {
    ...state,
    lastActiveDate: today,
    minutesToday: (state.minutesToday || 0) + mins,
    totalMinutes: (state.totalMinutes || 0) + mins,
    weeklyActivity,
  };
}

export function recordQuestionFeedback(
  state: UserState,
  entry: Omit<QuestionFeedbackItem, 'date'>
): UserState {
  const item: QuestionFeedbackItem = {
    ...entry,
    date: getTodayISO(),
  };
  const existing = state.questionFeedback || [];
  const idx = existing.findIndex(
    (f) => f.quizTitle === item.quizTitle && f.prompt === item.prompt && f.date === item.date
  );
  const next =
    idx >= 0
      ? existing.map((f, i) => (i === idx ? item : f))
      : [...existing.slice(-99), item];
  return {
    ...state,
    questionFeedback: next,
  };
}

export function scheduleSrsWord(
  srsMap: Record<string, SrsEntry>,
  wordId: string,
  rating: 'again' | 'difficult' | 'good' | 'easy'
): Record<string, SrsEntry> {
  const prev = srsMap[wordId] || {
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
  };

  let { interval, repetitions, easeFactor } = prev;
  const now = Date.now();

  if (rating === 'again') {
    repetitions = 0;
    interval = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === 'difficult') {
    repetitions += 1;
    interval = repetitions === 1 ? 1 : Math.max(1, Math.round(interval * 1.2));
    easeFactor = Math.max(1.3, easeFactor - 0.12);
  } else if (rating === 'good') {
    repetitions += 1;
    interval = repetitions === 1 ? 1 : repetitions === 2 ? 4 : Math.round(interval * easeFactor);
  } else {
    repetitions += 1;
    interval = repetitions === 1 ? 3 : Math.round(interval * easeFactor * 1.3);
    easeFactor = Math.min(2.8, easeFactor + 0.1);
  }

  const nextReviewAt =
    rating === 'again' ? now + 10 * 60 * 1000 : now + interval * 24 * 60 * 60 * 1000;

  return {
    ...srsMap,
    [wordId]: {
      interval,
      repetitions,
      easeFactor,
      nextReviewAt,
      lastRating: rating,
    },
  };
}

export function getEarnedAchievements(state: UserState): string[] {
  const earned: string[] = [];
  if (state.completedLessons.length >= 1) earned.push('first_lesson');
  if (state.learnedWordIds.length >= 50) earned.push('words_50');
  if (state.learnedWordIds.length >= 100) earned.push('words_100');
  if (state.exploredLetters.length >= 25 && state.alphabetDrillsCompleted >= 1) {
    earned.push('alphabet_master');
  }
  if (state.streak >= 7) earned.push('streak_7');
  if (state.completedConversations.length >= 1) earned.push('first_conversation');
  if (state.completedGrammarTopics.length >= 3) earned.push('grammar_explorer');
  return earned;
}
