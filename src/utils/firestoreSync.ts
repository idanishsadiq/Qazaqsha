import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, handleFirestoreError, isAdminEmail, isGmailAddress, OperationType } from '../firebase';
import { COURSE_LEVELS } from '../data/courses';
import type {
  AdminUserSummary,
  AuthLogEntry,
  CertificateRecord,
  LevelCode,
  MembershipTier,
  PaymentItemType,
  PaymentRequest,
  PaymentSettings,
  PaymentStatus,
  QuestionFeedbackItem,
  QuizHistoryItem,
  ReconcileCandidate,
  ReconcileSummary,
  SrsEntry,
  SupportMessage,
  SupportSenderRole,
  SupportThread,
  UserState,
  WeeklyDay,
} from '../types';
import {
  CERTIFICATE_PRICE_KZT,
  DEFAULT_USER_STATE,
  getTodayISO,
  isValidReferralCode,
  LEVEL_PRICE_KZT,
  normalizeReferralCode,
  PLUS_PRICE_KZT,
  PRO_PRICE_KZT,
  QAZAQSHA_CONTACT,
  ACTIVE_REFERRAL_CODE,
} from './storage';

const LEVELS: LevelCode[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const TIERS: MembershipTier[] = ['free', 'go', 'plus', 'pro'];
const GOALS = [5, 10, 15, 30] as const;
const VALID_UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function getFirestoreErrorCode(err: unknown): string {
  return typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: unknown }).code || '')
    : '';
}

async function getTokenEmailVerifiedClaim(uid: string, forceRefresh = false): Promise<boolean> {
  const current = auth.currentUser;
  if (!current || current.uid !== uid) return false;
  try {
    let tokenResult = await current.getIdTokenResult(forceRefresh);
    if (tokenResult.claims.email_verified !== true && !forceRefresh) {
      await current.reload().catch(() => undefined);
      if (current.emailVerified) {
        tokenResult = await current.getIdTokenResult(true);
      }
    }
    return tokenResult.claims.email_verified === true;
  } catch {
    return false;
  }
}

interface AuthDiagSummary {
  expectedUid: string;
  actualUid: string;
  uidMatch: boolean;
  emailVerified: boolean;
  claimVerified: boolean | null;
  tokenErr: string;
  provider: string;
}

async function collectAuthDiag(uid: string, forceRefresh = false): Promise<AuthDiagSummary> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }
  const current = auth.currentUser;
  if (!current) {
    return {
      expectedUid: uid,
      actualUid: 'none',
      uidMatch: false,
      emailVerified: false,
      claimVerified: null,
      tokenErr: 'no_current_user',
      provider: 'none',
    };
  }
  let claimVerified: boolean | null = null;
  let tokenErr = 'none';
  try {
    const tokenResult = await current.getIdTokenResult(forceRefresh);
    claimVerified = tokenResult.claims.email_verified === true;
  } catch (err) {
    tokenErr = getFirestoreErrorCode(err) || (err instanceof Error ? err.message.slice(0, 60) : 'token_error');
  }
  const provider = current.providerData?.[0]?.providerId || 'unknown';
  return {
    expectedUid: uid,
    actualUid: current.uid,
    uidMatch: current.uid === uid,
    emailVerified: Boolean(current.emailVerified),
    claimVerified,
    tokenErr,
    provider,
  };
}

function attachDiagToError(err: unknown, diag: AuthDiagSummary): unknown {
  if (err instanceof Error) {
    const enriched = new Error(err.message);
    (enriched as Error & { code?: string; authDiag?: AuthDiagSummary }).code = getFirestoreErrorCode(err);
    (enriched as Error & { code?: string; authDiag?: AuthDiagSummary }).authDiag = diag;
    return enriched;
  }
  return err;
}

function handleFirestoreErrorWithDiag(
  err: unknown,
  op: OperationType,
  path: string,
  diag?: AuthDiagSummary
): never {
  try {
    handleFirestoreError(err, op, path);
  } catch (wrapped) {
    if (diag && wrapped instanceof Error) {
      try {
        const parsed = JSON.parse(wrapped.message) as Record<string, unknown>;
        parsed.diag = diag;
        throw new Error(JSON.stringify(parsed));
      } catch (reparseErr) {
        if (reparseErr instanceof Error && reparseErr.message.startsWith('{')) {
          throw reparseErr;
        }
      }
    }
    throw wrapped;
  }
}

async function ensureFreshVerifiedToken(uid: string): Promise<AuthDiagSummary> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }
  // Briefly wait if Firebase Auth's currentUser reference lags behind React state
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    for (let i = 0; i < 6; i++) {
      await new Promise((res) => setTimeout(res, 150));
      if (auth.currentUser && auth.currentUser.uid === uid) break;
    }
  }
  const current = auth.currentUser;
  if (!current || current.uid !== uid) {
    return collectAuthDiag(uid, false);
  }
  try {
    const tokenResult = await current.getIdTokenResult(false);
    if (tokenResult.claims.email_verified !== true) {
      await current.reload().catch(() => undefined);
      if (current.emailVerified) {
        await current.getIdToken(true);
        await new Promise((res) => setTimeout(res, 250));
      }
    }
  } catch {
    // Captured in collectAuthDiag below
  }
  return collectAuthDiag(uid, false);
}

async function withCurrentAuthRetry<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }
  const uid = auth.currentUser?.uid;
  return uid ? withAuthRetry(uid, fn) : withTransientRetry(fn);
}

async function withAuthRetry<T>(uid: string, fn: () => Promise<T>): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }
  try {
    return await withTransientRetry(fn);
  } catch (err) {
    if (
      getFirestoreErrorCode(err) === 'permission-denied' &&
      auth.currentUser &&
      auth.currentUser.uid === uid
    ) {
      await auth.currentUser.reload().catch(() => undefined);
      let refreshErr: unknown = null;
      try {
        await auth.currentUser.getIdToken(true);
      } catch (tokErr) {
        refreshErr = tokErr;
      }
      await new Promise((res) => setTimeout(res, 350));
      if (refreshErr) {
        const diag = await collectAuthDiag(uid, false);
        diag.tokenErr = getFirestoreErrorCode(refreshErr) || 'refresh_failed';
        throw attachDiagToError(err, diag);
      }
      return await withTransientRetry(fn);
    }
    throw err;
  }
}

function isTransientFirestoreError(err: unknown): boolean {
  const code = getFirestoreErrorCode(err);
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code === 'resource-exhausted'
  );
}

async function withTransientRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
  baseDelayMs = 350
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientFirestoreError(err) || i === attempts - 1) {
        throw err;
      }
      await new Promise((res) => setTimeout(res, baseDelayMs * (i + 1)));
    }
  }
  throw lastErr;
}

function computeCompletedLevels(completedLessons: unknown): LevelCode[] {
  if (!Array.isArray(completedLessons) || completedLessons.length === 0) return [];
  const done = new Set(
    completedLessons.filter((item): item is string => typeof item === 'string')
  );
  return COURSE_LEVELS.filter(
    (lvl) => lvl.modules.length > 0 && lvl.modules.every((m) => done.has(m.id))
  ).map((lvl) => lvl.code);
}

function sanitizePhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return '';
  return trimmed.slice(0, 400);
}

function sanitizeStringList(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((s) => s.trim().slice(0, 80))
    .slice(0, maxLen);
}

function sanitizeLevelList(arr: unknown): LevelCode[] {
  if (!Array.isArray(arr)) return [];
  const valid = arr.filter((item): item is LevelCode =>
    typeof item === 'string' && LEVELS.includes(item as LevelCode)
  );
  return Array.from(new Set(valid)).slice(0, 5);
}

function sanitizeTier(val: unknown): MembershipTier {
  return typeof val === 'string' && TIERS.includes(val as MembershipTier)
    ? (val as MembershipTier)
    : 'free';
}

function sanitizeExamScores(raw: unknown): Partial<Record<LevelCode, number>> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Partial<Record<LevelCode, number>> = {};
  for (const lvl of LEVELS) {
    const v = (raw as Record<string, unknown>)[lvl];
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[lvl] = Math.max(0, Math.min(100, Math.round(v)));
    }
  }
  return out;
}

function sanitizeWeekly(arr: unknown): WeeklyDay[] {
  if (!Array.isArray(arr)) return DEFAULT_USER_STATE.weeklyActivity;
  return arr
    .filter(
      (d): d is WeeklyDay =>
        typeof d === 'object' &&
        d !== null &&
        typeof (d as WeeklyDay).date === 'string' &&
        typeof (d as WeeklyDay).label === 'string' &&
        typeof (d as WeeklyDay).minutes === 'number'
    )
    .slice(0, 7);
}

function computeSummaryStats(state: UserState) {
  const quizzes = state.quizHistory || [];
  const quizCount = quizzes.length;
  const totals = quizzes.reduce(
    (acc, q) => ({ score: acc.score + (q.score || 0), total: acc.total + Math.max(1, q.total || 1) }),
    { score: 0, total: 0 }
  );
  const quizAvgAccuracy =
    totals.total > 0 ? Math.max(0, Math.min(100, Math.round((totals.score / totals.total) * 100))) : 0;

  const feedbacks = state.questionFeedback || [];
  const feedbackCount = feedbacks.length;
  const avgHelpfulness =
    feedbackCount > 0
      ? Number(
          (
            feedbacks.reduce((sum, f) => sum + Math.max(1, Math.min(4, Number(f.rating) || 3)), 0) /
            feedbackCount
          ).toFixed(2)
        )
      : 0;

  return { quizCount, quizAvgAccuracy, feedbackCount, avgHelpfulness };
}

export function getPriceForItem(itemType: PaymentItemType): number {
  if (itemType === 'plus') return PLUS_PRICE_KZT;
  if (itemType === 'pro') return PRO_PRICE_KZT;
  if (itemType === 'certificate') return CERTIFICATE_PRICE_KZT;
  return LEVEL_PRICE_KZT;
}

export function extractProfilePayload(
  state: UserState,
  uid: string,
  email: string,
  photoURL?: string | null
) {
  const safeName = (state.learnerName || 'Learner').trim().slice(0, 60) || 'Learner';
  const safeLevel: LevelCode = LEVELS.includes(state.level) ? state.level : 'A1';
  const safeGoal = GOALS.includes(state.dailyGoalMinutes) ? state.dailyGoalMinutes : 10;
  const stats = computeSummaryStats(state);
  const cleanPhone = (state.phoneNumber || '').trim().slice(0, 24);
  const cleanExamScores = sanitizeExamScores(state.examScores);
  const cleanPhotoUrl = sanitizePhotoUrl(photoURL);
  const completedLessons = sanitizeStringList(state.completedLessons, 200);
  const rawLastDate = (state.lastActiveDate || '').trim().slice(0, 20);
  const safeLastActiveDate = rawLastDate.length >= 8 ? rawLastDate : getTodayISO();
  const payload: Record<string, unknown> = {
    uid,
    email: email.trim().toLowerCase().slice(0, 160),
    phoneNumber: cleanPhone,
    learnerName: safeName,
    displayName: safeName,
    level: safeLevel,
    dailyGoalMinutes: safeGoal,
    streak: Math.max(
      0,
      Math.min(
        10000,
        Math.round(typeof state.streak === 'number' && Number.isFinite(state.streak) ? state.streak : 1)
      )
    ),
    lastActiveDate: safeLastActiveDate,
    minutesToday: Math.max(0, Math.min(1440, Math.round(state.minutesToday || 0))),
    totalMinutes: Math.max(0, Math.min(1000000, Math.round(state.totalMinutes || 0))),
    weeklyActivity: sanitizeWeekly(state.weeklyActivity),
    showTransliteration: Boolean(state.showTransliteration),
    completedLessons,
    completedLevels: computeCompletedLevels(completedLessons),
    exploredLetters: sanitizeStringList(state.exploredLetters, 50),
    alphabetDrillsCompleted: Math.max(
      0,
      Math.min(10000, Math.round(state.alphabetDrillsCompleted || 0))
    ),
    completedGrammarTopics: sanitizeStringList(state.completedGrammarTopics, 50),
    completedConversations: sanitizeStringList(state.completedConversations, 50),
    completedListening: sanitizeStringList(state.completedListening, 50),
    speakingExercisesCompleted: Math.max(
      0,
      Math.min(100000, Math.round(state.speakingExercisesCompleted || 0))
    ),
    learnedWordIds: sanitizeStringList(state.learnedWordIds, 2000),
    favoriteWordIds: sanitizeStringList(state.favoriteWordIds, 2000),
    personalWordIds: sanitizeStringList(state.personalWordIds, 2000),
    examScores: cleanExamScores,
    quizCount: stats.quizCount,
    quizAvgAccuracy: stats.quizAvgAccuracy,
    feedbackCount: stats.feedbackCount,
    avgHelpfulness: stats.avgHelpfulness,
  };
  if (cleanPhotoUrl) {
    payload.photoURL = cleanPhotoUrl;
  }
  if (state.placementLevel && LEVELS.includes(state.placementLevel)) {
    payload.placementLevel = state.placementLevel;
  }
  if (typeof state.placementScore === 'number' && Number.isFinite(state.placementScore)) {
    payload.placementScore = Math.max(0, Math.min(100, Math.round(state.placementScore)));
  }
  return payload;
}

export function profileFingerprint(state: UserState, uid: string, email: string): string {
  return JSON.stringify(extractProfilePayload(state, uid, email));
}

export function makeFeedbackDocId(quizTitle: string, prompt: string, date: string): string {
  const input = `${quizTitle}|${prompt}|${date}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `qf_${(hash >>> 0).toString(36)}_${date.replace(/[^a-zA-Z0-9]/g, '')}`;
}

export function makeCertificateId(uid: string, level: LevelCode): string {
  const cleanUid = (uid || 'USER').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8) || 'LEARNER';
  return `QZ-${level}-${cleanUid}`;
}

function getBrowserDeviceSummary(): string {
  if (typeof navigator === 'undefined') return 'Web browser';
  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/')) browser = 'Safari';

  let os = 'Desktop';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} · ${os}`.slice(0, 160);
}

async function appendAuthLog(
  uid: string,
  email: string,
  phoneNumber: string | null | undefined,
  learnerName: string,
  eventType: 'signup' | 'login'
): Promise<void> {
  const logId = `al_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `authLogs/${logId}`;
  const cleanPhone = (phoneNumber || '').trim().slice(0, 24);
  try {
    await setDoc(doc(db, 'authLogs', logId), {
      uid,
      email: email.trim().toLowerCase().slice(0, 160),
      ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
      learnerName: (learnerName || 'Learner').trim().slice(0, 60) || 'Learner',
      eventType,
      userAgentSummary: getBrowserDeviceSummary(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Auth log write skipped:', path, err);
  }
}

const pendingSignupInFlight = new Map<string, Promise<void>>();

export async function registerPendingSignup(
  uid: string,
  email: string,
  displayName?: string | null,
  photoURL?: string | null
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!uid || !cleanEmail) return;

  const existingTask = pendingSignupInFlight.get(uid);
  if (existingTask) return existingTask;

  const task = (async () => {
    const userDocPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    try {
      const resolvedName =
        (displayName || '').trim().slice(0, 60) ||
        (cleanEmail.split('@')[0] || 'Learner').slice(0, 60) ||
        'Learner';
      const cleanPhotoUrl = sanitizePhotoUrl(photoURL);

      const snap = await withAuthRetry(uid, () => getDoc(userRef));
      if (snap.exists()) {
        // Preserve existing learning data; only repair missing displayName/photoURL if verified
        const existingData = snap.data();
        const fallbackPrefix = (cleanEmail.split('@')[0] || '').slice(0, 60);
        const storedName = typeof existingData.learnerName === 'string' ? existingData.learnerName : '';
        const shouldUpgradeName =
          Boolean((displayName || '').trim()) &&
          (!storedName || storedName === 'Learner' || storedName === fallbackPrefix);
        if (shouldUpgradeName || !existingData.displayName || (cleanPhotoUrl && !existingData.photoURL)) {
          await withTransientRetry(() =>
            updateDoc(userRef, {
              ...(shouldUpgradeName ? { learnerName: resolvedName, displayName: resolvedName } : !existingData.displayName ? { displayName: storedName || resolvedName } : {}),
              ...(cleanPhotoUrl && !existingData.photoURL ? { photoURL: cleanPhotoUrl } : {}),
              updatedAt: serverTimestamp(),
            })
          ).catch(() => {
            // Unverified accounts wait until verified before updating existing doc
          });
        }
        return;
      }

      const baseState: UserState = {
        ...DEFAULT_USER_STATE,
        learnerName: resolvedName,
      };
      const payload = extractProfilePayload(baseState, uid, cleanEmail, cleanPhotoUrl);

      const writePendingUserDoc = async (verifiedFlag: boolean) => {
        await withTransientRetry(() =>
          setDoc(userRef, {
            ...payload,
            membershipTier: 'free',
            isBlocked: false,
            accountStatus: 'active',
            role: 'student',
            emailVerified: verifiedFlag,
            loginCount: 1,
            lastEventType: 'signup',
            lastLoginAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      };

      const initialVerified = await getTokenEmailVerifiedClaim(uid, false);
      try {
        await writePendingUserDoc(initialVerified);
      } catch (writeErr) {
        const code = getFirestoreErrorCode(writeErr);
        if (code === 'permission-denied') {
          // Handle concurrent create race (e.g. loadOrCreateUserState just created users/{uid})
          const retrySnap = await withTransientRetry(() => getDoc(userRef)).catch(() => null);
          if (retrySnap && retrySnap.exists()) {
            return;
          }
          if (auth.currentUser && auth.currentUser.uid === uid) {
            await auth.currentUser.reload().catch(() => undefined);
            const refreshedVerified = await getTokenEmailVerifiedClaim(uid, true);
            await writePendingUserDoc(refreshedVerified);
          } else {
            throw writeErr;
          }
        } else {
          throw writeErr;
        }
      }

      const sessionKey = `qazaqpath_auth_recorded_${uid}`;
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(sessionKey, getTodayISO());
      }
      await Promise.allSettled([
        appendAuthLog(uid, cleanEmail, '', resolvedName, 'signup'),
        ensureInitialSignupSupportThread(uid, cleanEmail, resolvedName, ''),
      ]);
    } catch (err) {
      const diag = await collectAuthDiag(uid, false).catch(() => undefined);
      handleFirestoreErrorWithDiag(err, OperationType.WRITE, userDocPath, diag);
    } finally {
      pendingSignupInFlight.delete(uid);
    }
  })();

  pendingSignupInFlight.set(uid, task);
  return task;
}

function hydrateUserStateFromDoc(
  data: Record<string, unknown>,
  email: string,
  displayName: string | null | undefined,
  fallback: UserState
): { state: UserState; resolvedName: string; storedName: string } {
  const unlockedLevels = sanitizeLevelList(data.unlockedLevels);
  const rawTier = sanitizeTier(data.membershipTier);
  const effectiveTier: MembershipTier =
    rawTier !== 'free' ? rawTier : unlockedLevels.length > 0 ? 'go' : 'free';
  const fallbackPrefix = (email.split('@')[0] || '').slice(0, 60);
  const cleanDisplayName = (displayName || '').trim().slice(0, 60);
  const storedName =
    typeof data.learnerName === 'string' && data.learnerName.trim()
      ? data.learnerName
      : typeof data.displayName === 'string' && data.displayName.trim()
      ? data.displayName
      : fallback.learnerName;
  const resolvedName =
    cleanDisplayName && (storedName === 'Learner' || storedName === fallbackPrefix)
      ? cleanDisplayName
      : storedName;

  const state: UserState = {
    ...fallback,
    learnerName: resolvedName,
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    level: LEVELS.includes(data.level as LevelCode) ? (data.level as LevelCode) : 'A1',
    dailyGoalMinutes: GOALS.includes(data.dailyGoalMinutes as 5 | 10 | 15 | 30)
      ? (data.dailyGoalMinutes as 5 | 10 | 15 | 30)
      : 10,
    streak: typeof data.streak === 'number' ? data.streak : 1,
    lastActiveDate:
      typeof data.lastActiveDate === 'string' ? data.lastActiveDate : getTodayISO(),
    minutesToday: typeof data.minutesToday === 'number' ? data.minutesToday : 0,
    totalMinutes: typeof data.totalMinutes === 'number' ? data.totalMinutes : 0,
    weeklyActivity: sanitizeWeekly(data.weeklyActivity),
    showTransliteration:
      typeof data.showTransliteration === 'boolean' ? data.showTransliteration : true,
    completedLessons: sanitizeStringList(data.completedLessons, 200),
    exploredLetters: sanitizeStringList(data.exploredLetters, 50),
    alphabetDrillsCompleted:
      typeof data.alphabetDrillsCompleted === 'number' ? data.alphabetDrillsCompleted : 0,
    completedGrammarTopics: sanitizeStringList(data.completedGrammarTopics, 50),
    completedConversations: sanitizeStringList(data.completedConversations, 50),
    completedListening: sanitizeStringList(data.completedListening, 50),
    speakingExercisesCompleted:
      typeof data.speakingExercisesCompleted === 'number'
        ? data.speakingExercisesCompleted
        : 0,
    learnedWordIds: sanitizeStringList(data.learnedWordIds, 2000),
    favoriteWordIds: sanitizeStringList(data.favoriteWordIds, 2000),
    personalWordIds: sanitizeStringList(data.personalWordIds, 2000),
    membershipTier: effectiveTier,
    isBlocked: data.isBlocked === true || data.accountStatus === 'suspended',
    blockedReason: typeof data.blockedReason === 'string' ? data.blockedReason : '',
    placementLevel: LEVELS.includes(data.placementLevel as LevelCode)
      ? (data.placementLevel as LevelCode)
      : undefined,
    placementScore: typeof data.placementScore === 'number' ? data.placementScore : undefined,
    examScores: sanitizeExamScores(data.examScores),
    unlockedLevels,
    unlockedCertificates: sanitizeLevelList(data.unlockedCertificates),
    referralCode:
      typeof data.referralCode === 'string' && data.referralCode ? data.referralCode : undefined,
  };

  return { state, resolvedName, storedName };
}

export async function loadOrCreateUserState(
  uid: string,
  email: string,
  displayName?: string | null,
  lastSignInTime?: string | null,
  photoURL?: string | null
): Promise<UserState> {
  const pendingTask = pendingSignupInFlight.get(uid);
  if (pendingTask) {
    try {
      await pendingTask;
    } catch {
      // Proceed to check/create user doc directly
    }
  }

  const userDocPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const effectiveDisplayName =
    (displayName || '').trim() ||
    (auth.currentUser && auth.currentUser.uid === uid ? auth.currentUser.displayName || '' : '').trim() ||
    null;

  let baseState: UserState = {
    ...DEFAULT_USER_STATE,
    learnerName: (effectiveDisplayName || email.split('@')[0] || 'Learner').slice(0, 60),
  };

  let isNewSignup = false;
  let existingLoginCount = 0;
  let shouldMarkVerified = false;
  let upgradedLearnerName: string | null = null;
  let needsStandardFieldBackfill = false;
  let needsLegacyFieldHeal = false;
  let healPhotoUrl = false;
  let healPlacementLevel = false;
  let healPlacementScore = false;
  let existingSummaryStats = {
    quizCount: 0,
    quizAvgAccuracy: 0,
    feedbackCount: 0,
    avgHelpfulness: 0,
  };
  const cleanPhotoUrl = sanitizePhotoUrl(photoURL);

  const initialDiag = await ensureFreshVerifiedToken(uid);

  let snap;
  try {
    try {
      snap = await withAuthRetry(uid, () => getDoc(userRef));
    } catch (firstErr) {
      if (getFirestoreErrorCode(firstErr) === 'permission-denied') {
        if (auth.currentUser && auth.currentUser.uid === uid) {
          await auth.currentUser.reload().catch(() => undefined);
          await auth.currentUser.getIdToken(true).catch(() => undefined);
          await new Promise((res) => setTimeout(res, 400));
        }
        snap = await getDocFromServer(userRef);
      } else {
        throw firstErr;
      }
    }
  } catch (err) {
    const finalDiag =
      err instanceof Error && 'authDiag' in err && (err as { authDiag?: AuthDiagSummary }).authDiag
        ? (err as { authDiag: AuthDiagSummary }).authDiag
        : await collectAuthDiag(uid, false).catch(() => initialDiag);
    handleFirestoreErrorWithDiag(err, OperationType.GET, userDocPath, finalDiag);
  }

  if (snap.exists()) {
    const data = snap.data();
    existingLoginCount = typeof data.loginCount === 'number' ? data.loginCount : 1;
    existingSummaryStats = {
      quizCount: Math.max(0, Math.min(100000, Math.round(Number(data.quizCount || 0) || 0))),
      quizAvgAccuracy: Math.max(
        0,
        Math.min(100, Math.round(Number(data.quizAvgAccuracy || 0) || 0))
      ),
      feedbackCount: Math.max(
        0,
        Math.min(100000, Math.round(Number(data.feedbackCount || 0) || 0))
      ),
      avgHelpfulness: Math.max(
        0,
        Math.min(4, Number((Number(data.avgHelpfulness || 0) || 0).toFixed(2)))
      ),
    };
    shouldMarkVerified = data.emailVerified !== true;
    needsStandardFieldBackfill =
      !data.displayName ||
      !data.completedLevels ||
      (Boolean(cleanPhotoUrl) && !data.photoURL);

    const rawPhoto = data.photoURL;
    if (
      rawPhoto !== undefined &&
      rawPhoto !== null &&
      rawPhoto !== '' &&
      (typeof rawPhoto !== 'string' ||
        rawPhoto.length > 400 ||
        !/^https?:\/\//i.test(rawPhoto))
    ) {
      healPhotoUrl = true;
      needsLegacyFieldHeal = true;
    }

    const rawPlacementLevel = data.placementLevel;
    if (
      rawPlacementLevel !== undefined &&
      rawPlacementLevel !== null &&
      rawPlacementLevel !== '' &&
      !LEVELS.includes(rawPlacementLevel as LevelCode)
    ) {
      healPlacementLevel = true;
      needsLegacyFieldHeal = true;
    }

    const rawPlacementScore = data.placementScore;
    if (
      rawPlacementScore !== undefined &&
      rawPlacementScore !== null &&
      (typeof rawPlacementScore !== 'number' ||
        !Number.isFinite(rawPlacementScore) ||
        rawPlacementScore < 0 ||
        rawPlacementScore > 100)
    ) {
      healPlacementScore = true;
      needsLegacyFieldHeal = true;
    }

    const hydrated = hydrateUserStateFromDoc(data, email, effectiveDisplayName, baseState);
    if (hydrated.resolvedName !== hydrated.storedName) {
      upgradedLearnerName = hydrated.resolvedName;
    }
    baseState = hydrated.state;
  } else {
    isNewSignup = true;
    const payload = extractProfilePayload(baseState, uid, email, cleanPhotoUrl);
    const writeVerifiedUserDoc = async (verifiedFlag: boolean) => {
      await withTransientRetry(() =>
        setDoc(userRef, {
          ...payload,
          membershipTier: 'free',
          isBlocked: false,
          accountStatus: 'active',
          role: 'student',
          emailVerified: verifiedFlag,
          loginCount: 1,
          lastEventType: 'signup',
          lastLoginAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    };
    try {
      const initialVerified = await getTokenEmailVerifiedClaim(uid, false);
      try {
        await writeVerifiedUserDoc(initialVerified);
      } catch (writeErr) {
        const code = getFirestoreErrorCode(writeErr);
        if (code === 'permission-denied') {
          // Handle concurrent create race (e.g. registerPendingSignup just created users/{uid})
          const retrySnap = await withAuthRetry(uid, () => getDoc(userRef)).catch(() => null);
          if (retrySnap && retrySnap.exists()) {
            isNewSignup = false;
            const retryData = retrySnap.data();
            existingLoginCount = typeof retryData.loginCount === 'number' ? retryData.loginCount : 1;
            shouldMarkVerified = retryData.emailVerified !== true;
            const hydrated = hydrateUserStateFromDoc(retryData, email, effectiveDisplayName, baseState);
            if (hydrated.resolvedName !== hydrated.storedName) {
              upgradedLearnerName = hydrated.resolvedName;
            }
            baseState = hydrated.state;
          } else if (auth.currentUser && auth.currentUser.uid === uid) {
            await auth.currentUser.reload().catch(() => undefined);
            const refreshedVerified = await getTokenEmailVerifiedClaim(uid, true);
            await new Promise((res) => setTimeout(res, 300));
            await writeVerifiedUserDoc(refreshedVerified);
          } else {
            throw writeErr;
          }
        } else {
          throw writeErr;
        }
      }
    } catch (err) {
      const finalDiag = await collectAuthDiag(uid, false).catch(() => initialDiag);
      handleFirestoreErrorWithDiag(err, OperationType.CREATE, userDocPath, finalDiag);
    }
  }

  // Normalize streak and daily minutes across days
  const today = getTodayISO();
  let dayRolledOver = false;
  if (baseState.lastActiveDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yISO = yesterday.toISOString().slice(0, 10);
    baseState.streak = baseState.lastActiveDate === yISO ? baseState.streak + 1 : 1;
    baseState.lastActiveDate = today;
    baseState.minutesToday = 0;
    dayRolledOver = true;
  }

  // Record centralized signup or login event once per sign-in session (skip update if blocked)
  const sessionKey = `qazaqpath_auth_recorded_${uid}`;
  const signInMarker = lastSignInTime || today;
  const previousMarker =
    typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(sessionKey) : null;

  if (isNewSignup) {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(sessionKey, signInMarker);
    }
    await Promise.allSettled([
      appendAuthLog(uid, email, baseState.phoneNumber, baseState.learnerName, 'signup'),
      ensureInitialSignupSupportThread(
        uid,
        email,
        baseState.learnerName,
        baseState.phoneNumber
      ),
      ensureVerifiedJoinNotification(
        uid,
        email,
        baseState.learnerName,
        baseState.phoneNumber
      ),
    ]);
  } else if (
    !baseState.isBlocked &&
    (previousMarker !== signInMarker ||
      shouldMarkVerified ||
      upgradedLearnerName ||
      needsStandardFieldBackfill ||
      needsLegacyFieldHeal ||
      dayRolledOver)
  ) {
    const isFreshSessionLogin = previousMarker !== signInMarker;
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(sessionKey, signInMarker);
    }
    const safeExistingCount = Number.isFinite(existingLoginCount) ? Math.max(0, Math.round(existingLoginCount)) : 1;
    const nextLoginCount = isFreshSessionLogin
      ? Math.max(1, Math.min(1000000, safeExistingCount + 1))
      : Math.max(1, safeExistingCount);

    const loginPatch: Record<string, unknown> = {
      loginCount: nextLoginCount,
      lastEventType: 'login',
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const tokenClaimVerified = shouldMarkVerified
      ? await getTokenEmailVerifiedClaim(uid, true)
      : false;
    if (shouldMarkVerified && tokenClaimVerified) {
      loginPatch.emailVerified = true;
    }
    if (dayRolledOver) {
      loginPatch.streak = Math.max(0, Math.min(10000, Math.round(baseState.streak || 1)));
      loginPatch.lastActiveDate = baseState.lastActiveDate;
      loginPatch.minutesToday = 0;
    }
    if (upgradedLearnerName) {
      loginPatch.learnerName = upgradedLearnerName;
      loginPatch.displayName = upgradedLearnerName;
    } else if (needsStandardFieldBackfill) {
      loginPatch.displayName = baseState.learnerName;
      loginPatch.completedLevels = computeCompletedLevels(baseState.completedLessons);
      if (cleanPhotoUrl) loginPatch.photoURL = cleanPhotoUrl;
    }
    if (healPhotoUrl) {
      loginPatch.photoURL = cleanPhotoUrl || '';
    }
    if (healPlacementLevel) {
      loginPatch.placementLevel = baseState.placementLevel || '';
    }
    if (healPlacementScore) {
      loginPatch.placementScore =
        typeof baseState.placementScore === 'number' ? baseState.placementScore : null;
    }
    if (needsLegacyFieldHeal) {
      Object.assign(loginPatch, existingSummaryStats);
    }

    try {
      if (auth.currentUser && auth.currentUser.uid === uid && shouldMarkVerified) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
      }
      try {
        await withTransientRetry(() => updateDoc(userRef, loginPatch));
      } catch (innerErr) {
        const code =
          typeof innerErr === 'object' && innerErr !== null && 'code' in innerErr
            ? String((innerErr as { code?: unknown }).code || '')
            : '';
        if (code === 'permission-denied' && auth.currentUser && auth.currentUser.uid === uid) {
          await auth.currentUser.getIdToken(true).catch(() => undefined);
          await updateDoc(userRef, loginPatch);
        } else {
          throw innerErr;
        }
      }
    } catch (err) {
      // Do not fail profile hydration if login-metadata backfill encounters a rules/transient error
      console.warn('Login metadata sync skipped for', userDocPath, err);
    }
    if (isFreshSessionLogin || shouldMarkVerified) {
      void appendAuthLog(uid, email, baseState.phoneNumber, baseState.learnerName, 'login');
      if (tokenClaimVerified || !shouldMarkVerified) {
        void ensureVerifiedJoinNotification(
          uid,
          email,
          baseState.learnerName,
          baseState.phoneNumber
        );
      }
    }
  }

  // Load bounded subcollections in parallel (skip for brand-new accounts with no history yet)
  const quizPath = `users/${uid}/quizHistory`;
  const feedbackPath = `users/${uid}/questionFeedback`;
  const srsPath = `users/${uid}/srs`;

  let quizHistory: QuizHistoryItem[] = [];
  let questionFeedback: QuestionFeedbackItem[] = [];
  const srs: Record<string, SrsEntry> = {};

  if (!isNewSignup) {
    const loadSubcollection = async (path: string) => {
      try {
        return await withAuthRetry(uid, () =>
          getDocs(
            query(collection(db, path), where('uid', '==', uid), limit(path === srsPath ? 250 : 100))
          )
        );
      } catch (err) {
        // Preserve full structured diagnostic context without discarding the loaded main profile
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          return null;
        }
      }
    };

    const claimVerified = await getTokenEmailVerifiedClaim(uid, false);
    if (claimVerified) {
      const [quizSnap, feedbackSnap, srsSnap] = await Promise.all([
        loadSubcollection(quizPath),
        loadSubcollection(feedbackPath),
        loadSubcollection(srsPath),
      ]);

      if (quizSnap) {
        quizHistory = quizSnap.docs
          .map((d) => d.data())
          .map((d) => ({
            date: String(d.date || today),
            topic: String(d.topic || 'Quiz'),
            score: Number(d.score || 0),
            total: Math.max(1, Number(d.total || 1)),
          }));
      }

      if (feedbackSnap) {
        questionFeedback = feedbackSnap.docs
          .map((d) => d.data())
          .map((d) => ({
            date: String(d.date || today),
            quizTitle: String(d.quizTitle || 'Quiz'),
            topic: typeof d.topic === 'string' ? d.topic : undefined,
            prompt: String(d.prompt || ''),
            rating: ([1, 2, 3, 4].includes(Number(d.rating)) ? Number(d.rating) : 3) as
              | 1
              | 2
              | 3
              | 4,
            note: typeof d.note === 'string' ? d.note : undefined,
          }));
      }

      if (srsSnap) {
        for (const d of srsSnap.docs) {
          const data = d.data();
          const wordId = String(data.wordId || d.id);
          const lastRating = ['again', 'difficult', 'good', 'easy'].includes(
            String(data.lastRating)
          )
            ? (String(data.lastRating) as SrsEntry['lastRating'])
            : 'good';
          srs[wordId] = {
            interval: Number(data.interval || 0),
            repetitions: Number(data.repetitions || 0),
            easeFactor: Number(data.easeFactor || 2.5),
            nextReviewAt: Number(data.nextReviewAt || Date.now()),
            lastRating,
          };
        }
      }
    }
  }

  return {
    ...baseState,
    quizHistory,
    questionFeedback,
    srs,
  };
}

export async function saveUserProfileToFirestore(
  uid: string,
  email: string,
  state: UserState,
  photoURL?: string | null
): Promise<void> {
  if (state.isBlocked) return;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }
  try {
    const claimVerified = await getTokenEmailVerifiedClaim(uid, false);
    const payload = extractProfilePayload(state, uid, email, photoURL);
    const { uid: _u, email: _e, ...mutableFields } = payload;
    await withAuthRetry(uid, () =>
      updateDoc(ref, {
        ...mutableFields,
        ...(claimVerified ? { emailVerified: true } : {}),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    let fallbackErr: unknown = null;
    try {
      const snap = await withAuthRetry(uid, () => getDoc(ref));
      if (!snap.exists()) {
        const claimVerified = await getTokenEmailVerifiedClaim(uid, false);
        const payload = extractProfilePayload(state, uid, email, photoURL);
        try {
          await withAuthRetry(uid, () =>
            setDoc(ref, {
              ...payload,
              membershipTier: 'free',
              isBlocked: false,
              accountStatus: 'active',
              role: 'student',
              emailVerified: claimVerified,
              loginCount: 1,
              lastEventType: 'login',
              lastLoginAt: serverTimestamp(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
          return;
        } catch (createErr) {
          fallbackErr = createErr;
        }
      }
    } catch {
      // Fall through to report original error context
    }
    const diag = await collectAuthDiag(uid, false).catch(() => undefined);
    if (fallbackErr) {
      handleFirestoreErrorWithDiag(fallbackErr, OperationType.CREATE, path, diag);
    }
    handleFirestoreErrorWithDiag(err, OperationType.UPDATE, path, diag);
  }
}

export async function saveQuizHistoryEntry(
  uid: string,
  item: QuizHistoryItem
): Promise<void> {
  const entryId = `qh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/quizHistory/${entryId}`;
  try {
    await withAuthRetry(uid, () =>
      setDoc(doc(db, 'users', uid, 'quizHistory', entryId), {
        uid,
        date: item.date.slice(0, 20),
        topic: item.topic.slice(0, 120) || 'Quiz',
        score: Math.max(0, Math.min(500, Math.round(item.score))),
        total: Math.max(1, Math.min(500, Math.round(item.total))),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveQuestionFeedbackEntry(
  uid: string,
  item: QuestionFeedbackItem
): Promise<void> {
  const feedbackId = makeFeedbackDocId(item.quizTitle, item.prompt, item.date);
  const path = `users/${uid}/questionFeedback/${feedbackId}`;
  const ref = doc(db, 'users', uid, 'questionFeedback', feedbackId);

  try {
    await withAuthRetry(uid, async () => {
      const existingSnap = await getDoc(ref);
      const cleanNote = item.note ? item.note.trim().slice(0, 500) : '';

      if (existingSnap.exists()) {
        const updatePayload: Record<string, unknown> = {
          rating: item.rating,
          date: item.date.slice(0, 20),
          updatedAt: serverTimestamp(),
        };
        if (cleanNote) updatePayload.note = cleanNote;
        await updateDoc(ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          uid,
          date: item.date.slice(0, 20),
          quizTitle: item.quizTitle.slice(0, 140) || 'Quiz',
          prompt: item.prompt.slice(0, 400) || 'Question',
          rating: item.rating,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.topic) createPayload.topic = item.topic.slice(0, 140);
        if (cleanNote) createPayload.note = cleanNote;
        await setDoc(ref, createPayload);
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSrsWordEntry(
  uid: string,
  wordId: string,
  entry: SrsEntry
): Promise<void> {
  const safeWordId = wordId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'word_item';
  const path = `users/${uid}/srs/${safeWordId}`;
  const ref = doc(db, 'users', uid, 'srs', safeWordId);

  try {
    await withAuthRetry(uid, async () => {
      const existingSnap = await getDoc(ref);
      const mutable = {
        interval: Math.max(0, Math.min(3650, Math.round(entry.interval))),
        repetitions: Math.max(0, Math.min(10000, Math.round(entry.repetitions))),
        easeFactor: Math.max(1.0, Math.min(4.0, Number(entry.easeFactor.toFixed(2)))),
        nextReviewAt: Math.max(0, Math.round(entry.nextReviewAt)),
        lastRating: entry.lastRating,
        updatedAt: serverTimestamp(),
      };

      if (existingSnap.exists()) {
        await updateDoc(ref, mutable);
      } else {
        await setDoc(ref, {
          uid,
          wordId: safeWordId,
          ...mutable,
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds || 0) * 1000;
  }
  return 0;
}

function mapAdminUserSummary(id: string, data: Record<string, unknown>): AdminUserSummary {
  const unlockedLevels = sanitizeLevelList(data.unlockedLevels);
  const rawTier = sanitizeTier(data.membershipTier);
  const effectiveTier: MembershipTier =
    rawTier !== 'free' ? rawTier : unlockedLevels.length > 0 ? 'go' : 'free';
  const email = String(data.email || '');
  const resolvedName =
    (typeof data.displayName === 'string' && data.displayName.trim()) ||
    (typeof data.learnerName === 'string' && data.learnerName.trim()) ||
    'Learner';
  const isSuspended = data.isBlocked === true || data.accountStatus === 'suspended';
  const storedCompletedLevels = sanitizeLevelList(data.completedLevels);
  const derivedCompletedLevels =
    storedCompletedLevels.length > 0
      ? storedCompletedLevels
      : computeCompletedLevels(data.completedLessons);

  return {
    uid: String(data.uid || id),
    email,
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : undefined,
    learnerName: resolvedName,
    displayName: resolvedName,
    photoURL: typeof data.photoURL === 'string' && data.photoURL ? data.photoURL : undefined,
    level: LEVELS.includes(data.level as LevelCode) ? (data.level as LevelCode) : 'A1',
    membershipTier: effectiveTier,
    emailVerified: data.emailVerified === true,
    isBlocked: isSuspended,
    accountStatus: isSuspended ? 'suspended' : 'active',
    blockedReason: typeof data.blockedReason === 'string' ? data.blockedReason : undefined,
    role: email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'student',
    placementLevel: LEVELS.includes(data.placementLevel as LevelCode)
      ? (data.placementLevel as LevelCode)
      : undefined,
    placementScore: typeof data.placementScore === 'number' ? data.placementScore : undefined,
    examScores: sanitizeExamScores(data.examScores),
    dailyGoalMinutes: GOALS.includes(data.dailyGoalMinutes as 5 | 10 | 15 | 30)
      ? (data.dailyGoalMinutes as 5 | 10 | 15 | 30)
      : 10,
    streak: Number(data.streak || 0),
    lastActiveDate: String(data.lastActiveDate || ''),
    minutesToday: Number(data.minutesToday || 0),
    totalMinutes: Number(data.totalMinutes || 0),
    completedLessonsCount: Array.isArray(data.completedLessons) ? data.completedLessons.length : 0,
    completedLevels: derivedCompletedLevels,
    exploredLettersCount: Array.isArray(data.exploredLetters) ? data.exploredLetters.length : 0,
    learnedWordsCount: Array.isArray(data.learnedWordIds) ? data.learnedWordIds.length : 0,
    completedGrammarCount: Array.isArray(data.completedGrammarTopics)
      ? data.completedGrammarTopics.length
      : 0,
    completedConversationsCount: Array.isArray(data.completedConversations)
      ? data.completedConversations.length
      : 0,
    completedListeningCount: Array.isArray(data.completedListening)
      ? data.completedListening.length
      : 0,
    speakingExercisesCompleted: Number(data.speakingExercisesCompleted || 0),
    quizCount: Number(data.quizCount || 0),
    quizAvgAccuracy: Number(data.quizAvgAccuracy || 0),
    feedbackCount: Number(data.feedbackCount || 0),
    avgHelpfulness: Number(data.avgHelpfulness || 0),
    unlockedLevels,
    unlockedCertificates: sanitizeLevelList(data.unlockedCertificates),
    loginCount: Number(data.loginCount || 1),
    lastEventType: data.lastEventType === 'signup' ? 'signup' : 'login',
    createdAtMs: tsToMs(data.createdAt),
    lastLoginAtMs: tsToMs(data.lastLoginAt) || tsToMs(data.updatedAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function fetchAllAdminUsers(): Promise<AdminUserSummary[]> {
  try {
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady().catch(() => undefined);
    }
    const uid = auth.currentUser?.uid || '';
    const snap = uid
      ? await withAuthRetry(uid, () => getDocs(query(collection(db, 'users'), limit(1000))))
      : await getDocs(query(collection(db, 'users'), limit(1000)));
    const rows = snap.docs.map((d) => mapAdminUserSummary(d.id, d.data()));
    rows.sort(
      (a, b) =>
        (b.createdAtMs || b.updatedAtMs || b.lastLoginAtMs) -
        (a.createdAtMs || a.updatedAtMs || a.lastLoginAtMs)
    );
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export function subscribeAdminUsers(
  onUsers: (rows: AdminUserSummary[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'users'), limit(1000)),
    (snap) => {
      const rows = snap.docs.map((d) => mapAdminUserSummary(d.id, d.data()));
      rows.sort(
        (a, b) =>
          (b.createdAtMs || b.updatedAtMs || b.lastLoginAtMs) -
          (a.createdAtMs || a.updatedAtMs || a.lastLoginAtMs)
      );
      onUsers(rows);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Admin users listener warning:', err);
    }
  );
}

function mapAuthLog(id: string, data: Record<string, unknown>): AuthLogEntry {
  const ms = tsToMs(data.createdAt);
  return {
    id,
    uid: String(data.uid || ''),
    email: String(data.email || ''),
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : undefined,
    learnerName: String(data.learnerName || 'Learner'),
    eventType: data.eventType === 'signup' ? 'signup' : 'login',
    userAgentSummary:
      typeof data.userAgentSummary === 'string' ? data.userAgentSummary : undefined,
    createdAtMs: ms,
    createdAtLabel: ms ? new Date(ms).toLocaleString() : 'Just now',
  };
}

export async function fetchAllAuthLogs(): Promise<AuthLogEntry[]> {
  try {
    const snap = await withCurrentAuthRetry(() =>
      getDocs(query(collection(db, 'authLogs'), limit(500)))
    );
    const logs = snap.docs.map((d) => mapAuthLog(d.id, d.data()));
    logs.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return logs;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'authLogs');
  }
}

export function subscribeAllAuthLogsAdmin(
  onLogs: (logs: AuthLogEntry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'authLogs'), limit(500)),
    (snap) => {
      const logs = snap.docs.map((d) => mapAuthLog(d.id, d.data()));
      logs.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onLogs(logs);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Auth logs listener warning:', err);
    }
  );
}

export async function fetchUserDetailForAdmin(targetUid: string): Promise<{
  quizzes: QuizHistoryItem[];
  feedback: QuestionFeedbackItem[];
}> {
  try {
    const [quizSnap, feedbackSnap] = await withCurrentAuthRetry(() =>
      Promise.all([
        getDocs(
          query(collection(db, `users/${targetUid}/quizHistory`), where('uid', '==', targetUid), limit(100))
        ),
        getDocs(
          query(
            collection(db, `users/${targetUid}/questionFeedback`),
            where('uid', '==', targetUid),
            limit(100)
          )
        ),
      ])
    );

    const quizzes: QuizHistoryItem[] = quizSnap.docs.map((d) => {
      const data = d.data();
      return {
        date: String(data.date || ''),
        topic: String(data.topic || 'Quiz'),
        score: Number(data.score || 0),
        total: Math.max(1, Number(data.total || 1)),
      };
    });

    const feedback: QuestionFeedbackItem[] = feedbackSnap.docs.map((d) => {
      const data = d.data();
      return {
        date: String(data.date || ''),
        quizTitle: String(data.quizTitle || 'Quiz'),
        topic: typeof data.topic === 'string' ? data.topic : undefined,
        prompt: String(data.prompt || ''),
        rating: ([1, 2, 3, 4].includes(Number(data.rating)) ? Number(data.rating) : 3) as 1 | 2 | 3 | 4,
        note: typeof data.note === 'string' ? data.note : undefined,
      };
    });

    return { quizzes, feedback };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${targetUid}`);
  }
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  recipientName: QAZAQSHA_CONTACT.recipientName,
  kaspiPhoneOrLink: QAZAQSHA_CONTACT.kaspiNumber,
  bankCardOrIban: '',
  bankName: 'Kaspi Gold',
  instructions:
    'Send your exact membership or certificate amount in tenge (₸) via Kaspi Gold to +77071318456 with your order reference in the transfer note, then submit confirmation below.',
  supportEmail: QAZAQSHA_CONTACT.email,
  instagramHandle: QAZAQSHA_CONTACT.instagram,
};

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const path = 'settings/payment';
  try {
    const snap = await withCurrentAuthRetry(() => getDoc(doc(db, 'settings', 'payment')));
    if (!snap.exists()) return DEFAULT_PAYMENT_SETTINGS;
    const d = snap.data();
    const savedKaspi = String(d.kaspiPhoneOrLink || '').trim().slice(0, 160);
    const savedBankName = String(d.bankName || '').trim().slice(0, 80);
    return {
      recipientName: String(d.recipientName || DEFAULT_PAYMENT_SETTINGS.recipientName).slice(0, 80),
      kaspiPhoneOrLink: savedKaspi || DEFAULT_PAYMENT_SETTINGS.kaspiPhoneOrLink,
      bankCardOrIban: String(d.bankCardOrIban || '').slice(0, 160),
      bankName: savedBankName || DEFAULT_PAYMENT_SETTINGS.bankName,
      instructions: String(d.instructions || DEFAULT_PAYMENT_SETTINGS.instructions).slice(0, 500),
      supportEmail: String(d.supportEmail || QAZAQSHA_CONTACT.email).slice(0, 120),
      instagramHandle: String(d.instagramHandle || QAZAQSHA_CONTACT.instagram).slice(0, 60),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function savePaymentSettings(settings: PaymentSettings): Promise<void> {
  const path = 'settings/payment';
  try {
    await withCurrentAuthRetry(() =>
      setDoc(doc(db, 'settings', 'payment'), {
        recipientName: (settings.recipientName || 'Dar Danish Sadiq').trim().slice(0, 80) || 'Dar Danish Sadiq',
        kaspiPhoneOrLink: (settings.kaspiPhoneOrLink || '').trim().slice(0, 160),
        bankCardOrIban: (settings.bankCardOrIban || '').trim().slice(0, 160),
        bankName: (settings.bankName || '').trim().slice(0, 80),
        instructions: (settings.instructions || '').trim().slice(0, 500),
        supportEmail: (settings.supportEmail || QAZAQSHA_CONTACT.email).trim().slice(0, 120),
        instagramHandle: (settings.instagramHandle || QAZAQSHA_CONTACT.instagram).trim().slice(0, 60),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function mapPaymentRequest(id: string, data: Record<string, unknown>): PaymentRequest {
  const rawType = String(data.itemType || 'level');
  const itemType: PaymentItemType =
    rawType === 'plus' || rawType === 'pro' || rawType === 'certificate' ? rawType : 'level';
  const level: LevelCode = LEVELS.includes(data.level as LevelCode) ? (data.level as LevelCode) : 'A1';
  const rawStatus = String(data.status || 'pending');
  const status: PaymentStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' || rawStatus === 'blocked'
      ? rawStatus
      : 'pending';
  return {
    id,
    uid: String(data.uid || ''),
    email: String(data.email || ''),
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : undefined,
    learnerName: String(data.learnerName || 'Learner'),
    itemType,
    level,
    amountKzt: Number(data.amountKzt || getPriceForItem(itemType)),
    paymentMethod: String(data.paymentMethod || ''),
    payerName: String(data.payerName || ''),
    referenceCode: String(data.referenceCode || ''),
    note: typeof data.note === 'string' ? data.note : undefined,
    status,
    adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function fetchUserPaymentRequests(uid: string): Promise<PaymentRequest[]> {
  const path = 'paymentRequests';
  try {
    const snap = await withAuthRetry(uid, () =>
      getDocs(query(collection(db, path), where('uid', '==', uid), limit(50)))
    );
    const list = snap.docs.map((d) => mapPaymentRequest(d.id, d.data()));
    list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitPaymentRequest(params: {
  uid: string;
  email: string;
  phoneNumber?: string;
  learnerName: string;
  itemType: PaymentItemType;
  level: LevelCode;
  paymentMethod: string;
  payerName: string;
  referenceCode: string;
  note?: string;
}): Promise<PaymentRequest> {
  const reqId = `pr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `paymentRequests/${reqId}`;
  const amountKzt = getPriceForItem(params.itemType);
  const cleanPhone = (params.phoneNumber || '').trim().slice(0, 24);
  const cleanNote = (params.note || '').trim().slice(0, 300);

  const payload: Record<string, unknown> = {
    uid: params.uid,
    email: params.email.trim().toLowerCase().slice(0, 160),
    ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
    learnerName: (params.learnerName || 'Learner').trim().slice(0, 60) || 'Learner',
    itemType: params.itemType,
    level: params.level,
    amountKzt,
    paymentMethod: params.paymentMethod.trim().slice(0, 60) || 'Kaspi Transfer',
    payerName: params.payerName.trim().slice(0, 80) || 'Learner',
    referenceCode: params.referenceCode.trim().slice(0, 80) || reqId,
    ...(cleanNote ? { note: cleanNote } : {}),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await withAuthRetry(params.uid, () => setDoc(doc(db, 'paymentRequests', reqId), payload));
    return {
      id: reqId,
      uid: params.uid,
      email: String(payload.email),
      phoneNumber: cleanPhone || undefined,
      learnerName: String(payload.learnerName),
      itemType: params.itemType,
      level: params.level,
      amountKzt,
      paymentMethod: String(payload.paymentMethod),
      payerName: String(payload.payerName),
      referenceCode: String(payload.referenceCode),
      note: cleanNote || undefined,
      status: 'pending',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function redeemReferralCode(params: {
  uid: string;
  email: string;
  learnerName: string;
  code: string;
  itemType: PaymentItemType;
  level: LevelCode;
  currentTier: MembershipTier;
  currentUnlockedLevels: LevelCode[];
  currentUnlockedCertificates: LevelCode[];
}): Promise<{
  code: string;
  membershipTier: MembershipTier;
  unlockedLevels: LevelCode[];
  unlockedCertificates: LevelCode[];
}> {
  const cleanCode = normalizeReferralCode(params.code);
  if (!isValidReferralCode(cleanCode)) {
    throw new Error('Invalid referral code. Please check the spelling and try again.');
  }
  const canonicalCode = ACTIVE_REFERRAL_CODE;

  const tierRank: Record<MembershipTier, number> = { free: 0, go: 1, plus: 2, pro: 3 };
  let nextTier: MembershipTier = params.currentTier;
  let nextLevels = new Set<LevelCode>(params.currentUnlockedLevels || []);
  let nextCerts = new Set<LevelCode>(params.currentUnlockedCertificates || []);

  if (params.itemType === 'pro') {
    nextTier = 'pro';
    LEVELS.forEach((l) => {
      nextLevels.add(l);
      nextCerts.add(l);
    });
  } else if (params.itemType === 'plus') {
    if (tierRank[nextTier] < tierRank.plus) nextTier = 'plus';
    LEVELS.forEach((l) => {
      nextLevels.add(l);
      nextCerts.add(l);
    });
  } else if (params.itemType === 'level') {
    if (tierRank[nextTier] < tierRank.go) nextTier = 'go';
    nextLevels.add(params.level);
  } else if (params.itemType === 'certificate') {
    nextCerts.add(params.level);
  }

  const unlockedLevels = Array.from(nextLevels).slice(0, 5);
  const unlockedCertificates = Array.from(nextCerts).slice(0, 5);

  const redId = `ref_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const userRef = doc(db, 'users', params.uid);
  const redRef = doc(db, 'referralRedemptions', redId);

  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      membershipTier: nextTier,
      unlockedLevels,
      unlockedCertificates,
      referralCode: canonicalCode,
      updatedAt: serverTimestamp(),
    });
    batch.set(redRef, {
      uid: params.uid,
      email: params.email.trim().toLowerCase().slice(0, 160),
      learnerName: (params.learnerName || 'Learner').trim().slice(0, 60) || 'Learner',
      code: canonicalCode,
      itemType: params.itemType,
      level: params.level,
      grantedTier: nextTier,
      createdAt: serverTimestamp(),
    });
    await withAuthRetry(params.uid, () => batch.commit());
    return {
      code: canonicalCode,
      membershipTier: nextTier,
      unlockedLevels,
      unlockedCertificates,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function fetchAllPaymentRequestsAdmin(): Promise<PaymentRequest[]> {
  const path = 'paymentRequests';
  try {
    const snap = await withCurrentAuthRetry(() =>
      getDocs(query(collection(db, path), limit(250)))
    );
    const list = snap.docs.map((d) => mapPaymentRequest(d.id, d.data()));
    list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function reviewPaymentRequestAdmin(params: {
  request: PaymentRequest;
  decision: 'approved' | 'rejected' | 'blocked';
  adminNote?: string;
}): Promise<{
  membershipTier?: MembershipTier;
  isBlocked?: boolean;
  blockedReason?: string;
  unlockedLevels?: LevelCode[];
  unlockedCertificates?: LevelCode[];
}> {
  const { request, decision, adminNote } = params;
  const reqRef = doc(db, 'paymentRequests', request.id);
  const userRef = doc(db, 'users', request.uid);
  const cleanAdminNote = (adminNote || '').trim().slice(0, 300);

  const runCommitWithTokenRetry = async (op: () => Promise<void>) => {
    try {
      await op();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'permission-denied' && auth.currentUser) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        await op();
        return;
      }
      throw err;
    }
  };

  try {
    if (decision === 'rejected') {
      const patch: Record<string, unknown> = {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      };
      if (cleanAdminNote) patch.adminNote = cleanAdminNote;
      await runCommitWithTokenRetry(() => updateDoc(reqRef, patch));
      return {};
    }

    if (decision === 'blocked') {
      const reason =
        cleanAdminNote ||
        `Blocked during verification for reference ${request.referenceCode}. Contact ${QAZAQSHA_CONTACT.email}.`;
      const userSnap = await getDoc(userRef);
      await runCommitWithTokenRetry(async () => {
        const batch = writeBatch(db);
        batch.update(reqRef, {
          status: 'blocked',
          adminNote: reason.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
        if (userSnap.exists()) {
          batch.update(userRef, {
            isBlocked: true,
            accountStatus: 'suspended',
            blockedReason: reason.slice(0, 300),
            membershipTier: 'free',
            unlockedLevels: [],
            unlockedCertificates: [],
            updatedAt: serverTimestamp(),
          });
        } else {
          const basePayload = extractProfilePayload(
            {
              ...DEFAULT_USER_STATE,
              learnerName: request.learnerName || 'Learner',
              phoneNumber: request.phoneNumber || '',
            },
            request.uid,
            request.email
          );
          batch.set(userRef, {
            ...basePayload,
            membershipTier: 'free',
            isBlocked: true,
            accountStatus: 'suspended',
            role: 'student',
            blockedReason: reason.slice(0, 300),
            unlockedLevels: [],
            unlockedCertificates: [],
            emailVerified: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      });
      return {
        membershipTier: 'free',
        isBlocked: true,
        blockedReason: reason,
        unlockedLevels: [],
        unlockedCertificates: [],
      };
    }

    const userSnap = await getDoc(userRef);
    const userData = userSnap.exists() ? userSnap.data() : {};
    const currentLevels = sanitizeLevelList(userData.unlockedLevels);
    const currentCerts = sanitizeLevelList(userData.unlockedCertificates);
    const currentTier = sanitizeTier(userData.membershipTier);

    let nextLevels = currentLevels;
    let nextCerts = currentCerts;
    let nextTier: MembershipTier = currentTier;

    if (request.itemType === 'pro') {
      nextLevels = [...LEVELS];
      nextCerts = [...LEVELS];
      nextTier = 'pro';
    } else if (request.itemType === 'plus') {
      nextLevels = [...LEVELS];
      nextCerts = [...LEVELS];
      nextTier = currentTier === 'pro' ? 'pro' : 'plus';
    } else if (request.itemType === 'level') {
      nextLevels = sanitizeLevelList([...currentLevels, request.level]);
      nextTier = currentTier === 'plus' || currentTier === 'pro' ? currentTier : 'go';
    } else if (request.itemType === 'certificate') {
      nextCerts = sanitizeLevelList([...currentCerts, request.level]);
    }

    await runCommitWithTokenRetry(async () => {
      const batch = writeBatch(db);
      const reqPatch: Record<string, unknown> = {
        status: 'approved',
        updatedAt: serverTimestamp(),
      };
      if (cleanAdminNote) reqPatch.adminNote = cleanAdminNote;
      batch.update(reqRef, reqPatch);
      if (userSnap.exists()) {
        batch.update(userRef, {
          membershipTier: nextTier,
          isBlocked: false,
          accountStatus: 'active',
          blockedReason: '',
          unlockedLevels: nextLevels,
          unlockedCertificates: nextCerts,
          updatedAt: serverTimestamp(),
        });
      } else {
        const basePayload = extractProfilePayload(
          {
            ...DEFAULT_USER_STATE,
            learnerName: request.learnerName || 'Learner',
            phoneNumber: request.phoneNumber || '',
          },
          request.uid,
          request.email
        );
        batch.set(userRef, {
          ...basePayload,
          membershipTier: nextTier,
          isBlocked: false,
          accountStatus: 'active',
          role: 'student',
          blockedReason: '',
          unlockedLevels: nextLevels,
          unlockedCertificates: nextCerts,
          emailVerified: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    });
    return {
      membershipTier: nextTier,
      isBlocked: false,
      blockedReason: '',
      unlockedLevels: nextLevels,
      unlockedCertificates: nextCerts,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `paymentRequests/${request.id}`);
  }
}

export async function updateUserAccessAdmin(
  targetUid: string,
  patch: {
    membershipTier: MembershipTier;
    unlockedLevels: LevelCode[];
    unlockedCertificates: LevelCode[];
    isBlocked: boolean;
    blockedReason?: string;
    emailVerified?: boolean;
  },
  fallbackMeta?: {
    email?: string;
    learnerName?: string;
    phoneNumber?: string;
  }
): Promise<void> {
  const path = `users/${targetUid}`;
  const userRef = doc(db, 'users', targetUid);
  const blocked = Boolean(patch.isBlocked);
  const accessPatch: Record<string, unknown> = {
    membershipTier: sanitizeTier(patch.membershipTier),
    unlockedLevels: sanitizeLevelList(patch.unlockedLevels),
    unlockedCertificates: sanitizeLevelList(patch.unlockedCertificates),
    isBlocked: blocked,
    accountStatus: blocked ? 'suspended' : 'active',
    blockedReason: (patch.blockedReason || '').trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.emailVerified === 'boolean') {
    accessPatch.emailVerified = patch.emailVerified;
  }
  try {
    await withCurrentAuthRetry(async () => {
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        await updateDoc(userRef, accessPatch);
      } else if (fallbackMeta?.email) {
        const basePayload = extractProfilePayload(
          {
            ...DEFAULT_USER_STATE,
            learnerName: fallbackMeta.learnerName || 'Learner',
            phoneNumber: fallbackMeta.phoneNumber || '',
          },
          targetUid,
          fallbackMeta.email
        );
        await setDoc(userRef, {
          ...basePayload,
          ...accessPatch,
          role: 'student',
          emailVerified: true,
          createdAt: serverTimestamp(),
        });
      } else {
        throw new Error('User profile document does not exist yet.');
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

function mapCertificateDoc(id: string, data: Record<string, unknown>): CertificateRecord {
  const level: LevelCode = LEVELS.includes(data.level as LevelCode) ? (data.level as LevelCode) : 'A1';
  return {
    certId: String(data.certId || id),
    uid: String(data.uid || ''),
    learnerName: String(data.learnerName || 'Learner'),
    level,
    examScore: Math.max(0, Math.min(100, Math.round(Number(data.examScore || 0)))),
    wordsMastered: Math.max(0, Math.round(Number(data.wordsMastered || 0))),
    issuedDateLabel: String(data.issuedDateLabel || ''),
    revoked: data.revoked === true,
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function issueCertificateRecord(params: {
  uid: string;
  learnerName: string;
  level: LevelCode;
  examScore: number;
  wordsMastered: number;
  issuedDateLabel: string;
}): Promise<CertificateRecord> {
  const safeScore = Math.max(71, Math.min(100, Math.round(params.examScore)));
  const certId = makeCertificateId(params.uid, params.level);
  const path = `certificates/${certId}`;
  const ref = doc(db, 'certificates', certId);
  const cleanName = (params.learnerName || 'Learner').trim().slice(0, 60) || 'Learner';
  const cleanWords = Math.max(0, Math.min(10000, Math.round(params.wordsMastered)));
  const cleanDate = (params.issuedDateLabel || '').trim().slice(0, 40) || getTodayISO();

  try {
    await withAuthRetry(params.uid, async () => {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          learnerName: cleanName,
          examScore: safeScore,
          wordsMastered: cleanWords,
          issuedDateLabel: cleanDate,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          certId,
          uid: params.uid,
          learnerName: cleanName,
          level: params.level,
          examScore: safeScore,
          wordsMastered: cleanWords,
          issuedDateLabel: cleanDate,
          revoked: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
    return {
      certId,
      uid: params.uid,
      learnerName: cleanName,
      level: params.level,
      examScore: safeScore,
      wordsMastered: cleanWords,
      issuedDateLabel: cleanDate,
      revoked: false,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCertificateById(certId: string): Promise<CertificateRecord | null> {
  const cleanId = certId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (cleanId.length < 6) return null;
  const path = `certificates/${cleanId}`;
  try {
    const snap = await withTransientRetry(() => getDoc(doc(db, 'certificates', cleanId)));
    if (!snap.exists()) return null;
    return mapCertificateDoc(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchUserCertificates(uid: string): Promise<CertificateRecord[]> {
  const path = 'certificates';
  try {
    const snap = await withAuthRetry(uid, () =>
      getDocs(query(collection(db, path), where('uid', '==', uid), limit(10)))
    );
    const list = snap.docs.map((d) => mapCertificateDoc(d.id, d.data()));
    list.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function setCertificateRevokedAdmin(certId: string, revoked: boolean): Promise<void> {
  const path = `certificates/${certId}`;
  try {
    await withCurrentAuthRetry(() =>
      updateDoc(doc(db, 'certificates', certId), {
        revoked: Boolean(revoked),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function unblockPaymentUserAdmin(request: PaymentRequest): Promise<void> {
  const path = `paymentRequests/${request.id}`;
  const reqRef = doc(db, 'paymentRequests', request.id);
  const userRef = doc(db, 'users', request.uid);
  const runCommit = async (userExists: boolean) => {
    const batch = writeBatch(db);
    batch.update(reqRef, {
      status: 'pending',
      adminNote: 'Account unblocked by administrator. Payment awaiting re-review.',
      updatedAt: serverTimestamp(),
    });
    if (userExists) {
      batch.update(userRef, {
        isBlocked: false,
        accountStatus: 'active',
        blockedReason: '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  };

  try {
    const userSnap = await getDoc(userRef);
    try {
      await runCommit(userSnap.exists());
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'permission-denied' && auth.currentUser) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        await runCommit(userSnap.exists());
        return;
      }
      throw err;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function mapSupportThread(id: string, data: Record<string, unknown>): SupportThread {
  const rawRole = String(data.lastSenderRole || 'system');
  const lastSenderRole: SupportSenderRole =
    rawRole === 'admin' || rawRole === 'learner' ? rawRole : 'system';
  return {
    uid: String(data.uid || id),
    email: String(data.email || ''),
    learnerName: String(data.learnerName || 'Learner'),
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : undefined,
    signupNotice: String(data.signupNotice || ''),
    lastMessageText: String(data.lastMessageText || ''),
    lastSenderRole,
    unreadByAdmin: data.unreadByAdmin === true,
    unreadByUser: data.unreadByUser === true,
    messageCount: Math.max(0, Math.round(Number(data.messageCount || 0))),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapSupportMessage(id: string, data: Record<string, unknown>): SupportMessage {
  const rawRole = String(data.senderRole || 'learner');
  const senderRole: SupportSenderRole =
    rawRole === 'admin' || rawRole === 'system' ? rawRole : 'learner';
  return {
    id,
    uid: String(data.uid || ''),
    senderUid: String(data.senderUid || ''),
    senderRole,
    senderName: String(data.senderName || 'Qazaqsha'),
    text: String(data.text || ''),
    createdAtMs: tsToMs(data.createdAt) || Date.now(),
  };
}

async function ensureInitialSignupSupportThread(
  uid: string,
  email: string,
  learnerName: string,
  phoneNumber?: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 160);
  const cleanName = (learnerName || 'Learner').trim().slice(0, 60) || 'Learner';
  const cleanPhone = (phoneNumber || '').trim().slice(0, 24);
  const threadRef = doc(db, 'supportThreads', uid);
  try {
    const existingSnap = await getDoc(threadRef);
    if (existingSnap.exists()) return;

    const signupNotice = `New signup: ${cleanName} (${cleanEmail})`.slice(0, 240);
    const welcomeText =
      `Welcome to Qazaqsha, ${cleanName}! Signed up with ${cleanEmail}. Use this chat anytime to ask questions or get course & payment updates from our admin.`;

    const commitBatch = async () => {
      const batch = writeBatch(db);
      batch.set(threadRef, {
        uid,
        email: cleanEmail,
        ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
        learnerName: cleanName,
        signupNotice,
        lastMessageText: welcomeText,
        lastSenderRole: 'system',
        unreadByAdmin: true,
        unreadByUser: false,
        messageCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'supportThreads', uid, 'messages', 'msg_signup'), {
        uid,
        senderUid: auth.currentUser?.uid || uid,
        senderRole: 'system',
        senderName: 'Qazaqsha Signup Update',
        text: `${signupNotice} · Registered and ready to chat.`,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    };

    try {
      await commitBatch();
    } catch (commitErr) {
      const code =
        typeof commitErr === 'object' && commitErr !== null && 'code' in commitErr
          ? String((commitErr as { code?: unknown }).code || '')
          : '';
      if (code === 'permission-denied' && auth.currentUser && auth.currentUser.uid === uid) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        await commitBatch();
      } else {
        throw commitErr;
      }
    }
  } catch (err) {
    console.warn('Initial support thread creation skipped:', `supportThreads/${uid}`, err);
  }
}

export async function ensureVerifiedJoinNotification(
  uid: string,
  email: string,
  learnerName: string,
  phoneNumber?: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 160);
  if (!uid || !cleanEmail || isAdminEmail(cleanEmail)) return;
  const cleanName = (learnerName || 'Learner').trim().slice(0, 60) || 'Learner';
  const cleanPhone = (phoneNumber || '').trim().slice(0, 24);
  const claimVerified = await getTokenEmailVerifiedClaim(uid, false);
  if (!claimVerified) return;

  const threadRef = doc(db, 'supportThreads', uid);
  const msgRef = doc(db, 'supportThreads', uid, 'messages', 'msg_verified');
  try {
    const existingMsg = await getDoc(msgRef);
    if (existingMsg.exists()) return;

    const existingThread = await getDoc(threadRef);
    const verifiedNotice = `Verified learner joined: ${cleanName} (${cleanEmail})`.slice(0, 240);
    const verifiedText =
      `Verified learner joined Qazaqsha: ${cleanName} (${cleanEmail}) confirmed their email address and activated their account.`.slice(
        0,
        1500
      );

    const commit = async () => {
      const batch = writeBatch(db);
      if (existingThread.exists()) {
        const data = existingThread.data();
        const currentCount =
          typeof data.messageCount === 'number' && Number.isFinite(data.messageCount)
            ? Math.max(0, Math.round(data.messageCount))
            : 1;
        batch.update(threadRef, {
          learnerName: cleanName,
          ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
          signupNotice: verifiedNotice,
          lastMessageText: verifiedText,
          lastSenderRole: 'system',
          unreadByAdmin: true,
          messageCount: Math.min(100000, currentCount + 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(threadRef, {
          uid,
          email: cleanEmail,
          ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
          learnerName: cleanName,
          signupNotice: verifiedNotice,
          lastMessageText: verifiedText,
          lastSenderRole: 'system',
          unreadByAdmin: true,
          unreadByUser: false,
          messageCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(msgRef, {
        uid,
        senderUid: auth.currentUser?.uid || uid,
        senderRole: 'system',
        senderName: 'Qazaqsha Team',
        text: verifiedText,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    };

    try {
      await commit();
    } catch (err) {
      if (getFirestoreErrorCode(err) === 'permission-denied' && auth.currentUser?.uid === uid) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        await commit();
      } else {
        throw err;
      }
    }
  } catch (err) {
    console.warn('Verified join notification skipped:', `supportThreads/${uid}/messages/msg_verified`, err);
  }
}

export async function fetchAllSupportThreadsAdmin(): Promise<SupportThread[]> {
  const path = 'supportThreads';
  try {
    const snap = await withCurrentAuthRetry(() =>
      getDocs(query(collection(db, path), limit(500)))
    );
    const list = snap.docs.map((d) => mapSupportThread(d.id, d.data()));
    list.sort((a, b) => (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchSupportThreadForUser(uid: string): Promise<SupportThread | null> {
  const path = `supportThreads/${uid}`;
  try {
    const snap = await withAuthRetry(uid, () => getDoc(doc(db, 'supportThreads', uid)));
    if (!snap.exists()) return null;
    return mapSupportThread(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export function subscribeSupportThread(
  uid: string,
  onThread: (thread: SupportThread | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `supportThreads/${uid}`;
  return onSnapshot(
    doc(db, 'supportThreads', uid),
    (snap) => {
      if (!snap.exists()) {
        onThread(null);
      } else {
        onThread(mapSupportThread(snap.id, snap.data()));
      }
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Support thread listener warning:', path, err);
    }
  );
}

export function subscribeSupportMessages(
  uid: string,
  onMessages: (messages: SupportMessage[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `supportThreads/${uid}/messages`;
  const q = query(collection(db, path), where('uid', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapSupportMessage(d.id, d.data()));
      items.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
      onMessages(items);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Support messages listener warning:', path, err);
    }
  );
}

export async function sendSupportMessage(params: {
  targetUid: string;
  targetEmail: string;
  targetName: string;
  targetPhone?: string;
  senderUid: string;
  senderName: string;
  senderRole: 'learner' | 'admin';
  text: string;
}): Promise<SupportMessage> {
  const cleanText = params.text.trim().slice(0, 1500);
  if (!cleanText) {
    throw new Error('Message cannot be empty.');
  }

  const targetUid = params.targetUid;
  const cleanEmail = params.targetEmail.trim().toLowerCase().slice(0, 160);
  const cleanTargetName = (params.targetName || 'Learner').trim().slice(0, 60) || 'Learner';
  const cleanPhone = (params.targetPhone || '').trim().slice(0, 24);
  const cleanSenderName = (params.senderName || 'Qazaqsha').trim().slice(0, 60) || 'Qazaqsha';
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `supportThreads/${targetUid}/messages/${msgId}`;
  const threadRef = doc(db, 'supportThreads', targetUid);
  const msgRef = doc(db, 'supportThreads', targetUid, 'messages', msgId);

  try {
    await withCurrentAuthRetry(async () => {
      const existingSnap = await getDoc(threadRef);
      const batch = writeBatch(db);

      if (!existingSnap.exists()) {
        batch.set(threadRef, {
          uid: targetUid,
          email: cleanEmail,
          ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
          learnerName: cleanTargetName,
          signupNotice: `Learner account: ${cleanTargetName} (${cleanEmail})`.slice(0, 240),
          lastMessageText: cleanText,
          lastSenderRole: params.senderRole,
          unreadByAdmin: params.senderRole === 'learner',
          unreadByUser: params.senderRole === 'admin',
          messageCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const prevCount = Number(existingSnap.data().messageCount || 0);
        batch.update(threadRef, {
          learnerName: cleanTargetName,
          ...(cleanPhone ? { phoneNumber: cleanPhone } : {}),
          lastMessageText: cleanText,
          lastSenderRole: params.senderRole,
          unreadByAdmin: params.senderRole === 'learner',
          unreadByUser: params.senderRole === 'admin',
          messageCount: Math.max(1, Math.min(100000, prevCount + 1)),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(msgRef, {
        uid: targetUid,
        senderUid: params.senderUid,
        senderRole: params.senderRole,
        senderName: cleanSenderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
    });

    return {
      id: msgId,
      uid: targetUid,
      senderUid: params.senderUid,
      senderRole: params.senderRole,
      senderName: cleanSenderName,
      text: cleanText,
      createdAtMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function markSupportThreadRead(
  targetUid: string,
  readerRole: 'admin' | 'learner'
): Promise<void> {
  const path = `supportThreads/${targetUid}`;
  const threadRef = doc(db, 'supportThreads', targetUid);
  try {
    await withCurrentAuthRetry(async () => {
      const snap = await getDoc(threadRef);
      if (!snap.exists()) return;
      const data = snap.data();
      if (readerRole === 'admin' && data.unreadByAdmin === true) {
        await updateDoc(threadRef, {
          unreadByAdmin: false,
          updatedAt: serverTimestamp(),
        });
      } else if (readerRole === 'learner' && data.unreadByUser === true) {
        await updateDoc(threadRef, {
          unreadByUser: false,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    console.warn('Mark thread read skipped:', path, err);
  }
}

export function subscribeAllSupportThreadsAdmin(
  onThreads: (threads: SupportThread[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'supportThreads'), limit(500)),
    (snap) => {
      const list = snap.docs.map((d) => mapSupportThread(d.id, d.data()));
      list.sort((a, b) => (b.updatedAtMs || b.createdAtMs) - (a.updatedAtMs || a.createdAtMs));
      onThreads(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Support threads listener warning:', err);
    }
  );
}

export function subscribeAllPaymentRequestsAdmin(
  onRequests: (list: PaymentRequest[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    query(collection(db, 'paymentRequests'), limit(250)),
    (snap) => {
      const list = snap.docs.map((d) => mapPaymentRequest(d.id, d.data()));
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onRequests(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.warn('Payment requests listener warning:', err);
    }
  );
}

export function findOrphanedUsersFromFirestore(
  existingUsers: AdminUserSummary[],
  authLogs: AuthLogEntry[],
  threads: SupportThread[],
  paymentRequests: PaymentRequest[]
): ReconcileCandidate[] {
  const existingUids = new Set(existingUsers.map((u) => u.uid));
  const candidateMap = new Map<string, ReconcileCandidate>();

  const register = (c: ReconcileCandidate) => {
    const uid = c.uid.trim();
    const email = c.email.trim().toLowerCase();
    if (!VALID_UID_REGEX.test(uid) || !isGmailAddress(email) || existingUids.has(uid)) return;
    if (!candidateMap.has(uid)) {
      candidateMap.set(uid, {
        ...c,
        uid,
        email,
        learnerName: (c.learnerName || email.split('@')[0] || 'Learner').trim().slice(0, 60) || 'Learner',
      });
    } else {
      const prev = candidateMap.get(uid)!;
      candidateMap.set(uid, {
        ...prev,
        learnerName:
          prev.learnerName === 'Learner' && c.learnerName !== 'Learner'
            ? c.learnerName
            : prev.learnerName,
        phoneNumber: prev.phoneNumber || c.phoneNumber,
        emailVerified: prev.emailVerified || c.emailVerified,
      });
    }
  };

  for (const log of authLogs) {
    register({
      uid: log.uid,
      email: log.email,
      learnerName: log.learnerName,
      phoneNumber: log.phoneNumber,
      emailVerified: log.eventType === 'login',
      source: 'authLogs',
    });
  }

  for (const t of threads) {
    register({
      uid: t.uid,
      email: t.email,
      learnerName: t.learnerName,
      phoneNumber: t.phoneNumber,
      emailVerified: t.lastSenderRole === 'learner',
      source: 'supportThreads',
    });
  }

  for (const r of paymentRequests) {
    register({
      uid: r.uid,
      email: r.email,
      learnerName: r.learnerName,
      phoneNumber: r.phoneNumber,
      emailVerified: true,
      source: 'paymentRequests',
    });
  }

  return Array.from(candidateMap.values());
}

export function parseFirebaseAuthExport(rawText: string): {
  candidates: ReconcileCandidate[];
  skippedNonGmail: number;
  skippedInvalid: number;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { candidates: [], skippedNonGmail: 0, skippedInvalid: 0 };
  }

  const candidates: ReconcileCandidate[] = [];
  let skippedNonGmail = 0;
  let skippedInvalid = 0;

  const pushEntry = (raw: Record<string, unknown>) => {
    const uid = String(raw.localId || raw.uid || raw.UID || '').trim();
    const email = String(raw.email || raw.Email || '').trim().toLowerCase();
    if (!VALID_UID_REGEX.test(uid) || !email) {
      skippedInvalid += 1;
      return;
    }
    if (!isGmailAddress(email)) {
      skippedNonGmail += 1;
      return;
    }
    const name =
      String(raw.displayName || raw.learnerName || raw.name || '').trim().slice(0, 60) ||
      (email.split('@')[0] || 'Learner').slice(0, 60) ||
      'Learner';
    const rawVerified = raw.emailVerified;
    const emailVerified =
      rawVerified === true || String(rawVerified).toLowerCase() === 'true';
    const photoURL = sanitizePhotoUrl(raw.photoUrl || raw.photoURL);
    candidates.push({
      uid,
      email,
      learnerName: name,
      emailVerified,
      photoURL: photoURL || undefined,
      source: 'authExport',
    });
  };

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { users?: unknown }).users)
      ? ((parsed as { users: unknown[] }).users)
      : [parsed];
    for (const item of list) {
      if (typeof item === 'object' && item !== null) {
        pushEntry(item as Record<string, unknown>);
      } else {
        skippedInvalid += 1;
      }
    }
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return { candidates, skippedNonGmail, skippedInvalid };
    const splitCsv = (line: string) =>
      line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
    const firstCols = splitCsv(lines[0]).map((c) => c.toLowerCase());
    const hasHeader =
      firstCols.includes('uid') || firstCols.includes('localid') || firstCols.includes('email');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    for (const line of dataLines) {
      const cols = splitCsv(line);
      if (hasHeader) {
        const obj: Record<string, string> = {};
        firstCols.forEach((h, idx) => {
          obj[h] = cols[idx] || '';
        });
        pushEntry({
          uid: obj.uid || obj.localid || obj['user uid'] || '',
          email: obj.email || '',
          displayName: obj.displayname || obj['display name'] || obj.name || '',
          emailVerified: obj.emailverified || obj['email verified'] || 'false',
        });
      } else if (cols.length >= 2) {
        pushEntry({
          uid: cols[0],
          email: cols[1],
          displayName: cols[2] || '',
          emailVerified: cols[3] || 'false',
        });
      } else {
        skippedInvalid += 1;
      }
    }
  }

  return { candidates, skippedNonGmail, skippedInvalid };
}

export async function reconcileUserCandidatesAdmin(
  candidates: ReconcileCandidate[]
): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = {
    created: 0,
    updated: 0,
    alreadySynced: 0,
    skippedInvalid: 0,
    createdEmails: [],
  };

  for (const c of candidates) {
    const uid = c.uid.trim();
    const email = c.email.trim().toLowerCase();
    if (!VALID_UID_REGEX.test(uid) || !isGmailAddress(email)) {
      summary.skippedInvalid += 1;
      continue;
    }
    const userRef = doc(db, 'users', uid);
    let currentOp: OperationType = OperationType.GET;
    try {
      await withCurrentAuthRetry(async () => {
        currentOp = OperationType.GET;
        const existingSnap = await getDoc(userRef);
        if (existingSnap.exists()) {
          const existingData = existingSnap.data();
          if (c.emailVerified && existingData.emailVerified !== true) {
            currentOp = OperationType.UPDATE;
            await updateDoc(userRef, {
              emailVerified: true,
              updatedAt: serverTimestamp(),
            });
            summary.updated += 1;
          } else {
            summary.alreadySynced += 1;
          }
          return;
        }

        const safeName =
          (c.learnerName || '').trim().slice(0, 60) ||
          (email.split('@')[0] || 'Learner').slice(0, 60) ||
          'Learner';
        const basePayload = extractProfilePayload(
          {
            ...DEFAULT_USER_STATE,
            learnerName: safeName,
            phoneNumber: c.phoneNumber || '',
          },
          uid,
          email,
          c.photoURL
        );

        currentOp = OperationType.CREATE;
        try {
          await setDoc(userRef, {
            ...basePayload,
            membershipTier: 'free',
            isBlocked: false,
            accountStatus: 'active',
            role: 'student',
            emailVerified: Boolean(c.emailVerified),
            loginCount: 1,
            lastEventType: 'signup',
            lastLoginAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (createErr) {
          if (getFirestoreErrorCode(createErr) === 'permission-denied') {
            const recheck = await getDoc(userRef).catch(() => null);
            if (recheck && recheck.exists()) {
              if (c.emailVerified && recheck.data().emailVerified !== true) {
                currentOp = OperationType.UPDATE;
                await updateDoc(userRef, {
                  emailVerified: true,
                  updatedAt: serverTimestamp(),
                });
                summary.updated += 1;
              } else {
                summary.alreadySynced += 1;
              }
              return;
            }
          }
          throw createErr;
        }

        await ensureInitialSignupSupportThread(uid, email, safeName, c.phoneNumber);
        summary.created += 1;
        summary.createdEmails.push(email);
      });
    } catch (err) {
      const diag = auth.currentUser
        ? await collectAuthDiag(auth.currentUser.uid, false).catch(() => undefined)
        : undefined;
      handleFirestoreErrorWithDiag(err, currentOp, `users/${uid}`, diag);
    }
  }

  return summary;
}
