import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Ban,
  MailCheck,
  LogIn,
  AlertCircle,
  Cookie,
  Home,
  BookOpen,
  Layers,
  MessageSquare,
  User as UserIcon,
} from 'lucide-react';
import type {
  LevelCode,
  PaymentItemType,
  PaymentRequest,
  PaymentSettings,
  SupportThread,
  UserState,
} from './types';
import {
  DEFAULT_USER_STATE,
  loadUserState,
  QAZAQSHA_BRAND,
  QAZAQSHA_CONTACT,
  saveUserState,
} from './utils/storage';
import {
  loadCookieConsent,
  subscribeCookieConsent,
  type CookieConsentState,
} from './utils/cookieConsent';
import { syncPageSeo } from './utils/seo';
import { auth, isAdminEmail, isGmailAddress } from './firebase';
import {
  DEFAULT_PAYMENT_SETTINGS,
  fetchPaymentSettings,
  fetchUserPaymentRequests,
  loadOrCreateUserState,
  profileFingerprint,
  registerPendingSignup,
  saveQuestionFeedbackEntry,
  saveQuizHistoryEntry,
  saveSrsWordEntry,
  saveUserProfileToFirestore,
  subscribeSupportThread,
} from './utils/firestoreSync';
import { AuthGate } from './components/AuthGate';
import { EmailActionModal, type EmailActionParams } from './components/EmailActionModal';
import { VerificationWaitingView } from './components/VerificationWaitingView';
import { PaymentModal } from './components/PaymentModal';
import { CertificateVerifyPage } from './components/CertificateVerifyPage';
import { LearnerMessageDrawer } from './components/LearnerMessageDrawer';
import { CookieBanner, CookiePreferencesModal } from './components/CookieConsent';
import { ViewErrorBoundary, ViewLoadingSkeleton } from './components/ViewErrorBoundary';
import { QazaqshaLogo } from './components/QazaqshaLogo';
import { HomePage, type NavDestination } from './pages/HomePage';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AlphabetPage = lazy(() =>
  import('./pages/AlphabetPage').then((m) => ({ default: m.AlphabetPage }))
);
const CoursesPage = lazy(() =>
  import('./pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const VocabularyPage = lazy(() =>
  import('./pages/VocabularyPage').then((m) => ({ default: m.VocabularyPage }))
);
const GrammarPage = lazy(() =>
  import('./pages/GrammarPage').then((m) => ({ default: m.GrammarPage }))
);
const QuizzesPage = lazy(() =>
  import('./pages/QuizzesPage').then((m) => ({ default: m.QuizzesPage }))
);
const ConversationsListeningPage = lazy(() =>
  import('./pages/ConversationsListeningPage').then((m) => ({
    default: m.ConversationsListeningPage,
  }))
);
const RevisionPage = lazy(() =>
  import('./pages/RevisionPage').then((m) => ({ default: m.RevisionPage }))
);
const TutorPage = lazy(() => import('./pages/TutorPage').then((m) => ({ default: m.TutorPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsOfServicePage = lazy(() =>
  import('./pages/TermsOfServicePage').then((m) => ({ default: m.TermsOfServicePage }))
);
const PitchDeckPage = lazy(() =>
  import('./pages/PitchDeckPage').then((m) => ({ default: m.PitchDeckPage }))
);
const AiLabPage = lazy(() =>
  import('./pages/AiLabPage').then((m) => ({ default: m.AiLabPage }))
);
const SteppeWorldPage = lazy(() =>
  import('./pages/SteppeWorldPage').then((m) => ({ default: m.SteppeWorldPage }))
);

type PracticeTab = 'vocabulary' | 'grammar' | 'quizzes' | 'conversations' | 'revision';

const PRACTICE_TABS: { id: PracticeTab; label: string }[] = [
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'conversations', label: 'Dialogues & Listening' },
  { id: 'revision', label: 'Spaced Revision' },
];

const ROUTE_PREFETCHERS: Partial<Record<NavDestination, () => Promise<unknown>>> = {
  dashboard: () => import('./pages/DashboardPage'),
  alphabet: () => import('./pages/AlphabetPage'),
  courses: () => import('./pages/CoursesPage'),
  vocabulary: () => import('./pages/VocabularyPage'),
  grammar: () => import('./pages/GrammarPage'),
  quizzes: () => import('./pages/QuizzesPage'),
  conversations: () => import('./pages/ConversationsListeningPage'),
  revision: () => import('./pages/RevisionPage'),
  tutor: () => import('./pages/TutorPage'),
  ailab: () => import('./pages/AiLabPage'),
  steppe3d: () => import('./pages/SteppeWorldPage'),
};

function prefetchRoute(dest: NavDestination) {
  const load = ROUTE_PREFETCHERS[dest];
  if (load) {
    void load().catch(() => {});
  }
}

function formatSyncErrorDetail(err: unknown): string {
  if (!(err instanceof Error)) return '';
  try {
    const parsed = JSON.parse(err.message) as {
      error?: string;
      operationType?: string;
      path?: string | null;
      authInfo?: {
        userId?: string | null;
        emailVerified?: boolean | null;
      };
      diag?: {
        expectedUid?: string;
        actualUid?: string;
        uidMatch?: boolean;
        emailVerified?: boolean;
        claimVerified?: boolean | null;
        tokenErr?: string;
        provider?: string;
      };
    };
    if (parsed.error) {
      const base = `${parsed.operationType || 'sync'} ${parsed.path || ''}: ${parsed.error}`.trim();
      if (parsed.error.toLowerCase().includes('permission')) {
        if (parsed.diag) {
          return `${base} [auth=${parsed.diag.actualUid}, match=${String(parsed.diag.uidMatch)}, verified=${String(parsed.diag.emailVerified)}, claim=${String(parsed.diag.claimVerified)}, tokErr=${parsed.diag.tokenErr || 'none'}, prov=${parsed.diag.provider || 'unknown'}]`;
        }
        if (parsed.authInfo) {
          const authUid = parsed.authInfo.userId || 'none';
          const verifiedFlag = String(Boolean(parsed.authInfo.emailVerified));
          return `${base} [auth=${authUid}, verified=${verifiedFlag}]`;
        }
      }
      return base;
    }
  } catch {
    return err.message.slice(0, 140);
  }
  return '';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userEmailVerified, setUserEmailVerified] = useState(false);
  const [authTick, setAuthTick] = useState(0);
  const [cloudSyncError, setCloudSyncError] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [verificationPageOpen, setVerificationPageOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | undefined>(undefined);
  const [pendingPaymentIntent, setPendingPaymentIntent] = useState<{
    itemType: PaymentItemType;
    level: LevelCode;
    referralCode?: string;
  } | null>(null);

  const [page, setPage] = useState<NavDestination>(() => {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    if (params.get('pitch') === '1') return 'pitch';
    return 'home';
  });
  const [initialLessonId, setInitialLessonId] = useState<string | null>(null);
  const [initialCourseLevel, setInitialCourseLevel] = useState<LevelCode | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [supportThread, setSupportThread] = useState<SupportThread | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<'users' | 'logs' | 'payments' | 'messages' | 'instagram'>('users');
  const [paymentModalTarget, setPaymentModalTarget] = useState<{
    itemType: PaymentItemType;
    level: LevelCode;
    referralCode?: string;
  } | null>(null);

  const [cookieConsent, setCookieConsent] = useState<CookieConsentState | null>(() =>
    loadCookieConsent()
  );
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  const [verifyCertId, setVerifyCertId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('verify');
    return param ? param.trim().toUpperCase() : null;
  });

  useEffect(() => subscribeCookieConsent((next) => setCookieConsent(next)), []);

  useEffect(() => {
    syncPageSeo(page, { verifyMode: verifyCertId !== null });
  }, [page, verifyCertId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const [emailAction, setEmailAction] = useState<EmailActionParams | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const oobCode = params.get('oobCode') || undefined;
    if (mode === 'verifyEmail' || mode === 'resetPassword') {
      return { mode, oobCode };
    }
    if (params.get('verifiedReturn') === '1') {
      return { mode: 'verifiedReturn' };
    }
    return null;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const hadAuthParams =
      url.searchParams.has('mode') ||
      url.searchParams.has('oobCode') ||
      url.searchParams.has('verifiedReturn') ||
      url.searchParams.has('passwordResetReturn') ||
      url.pathname === '/auth/action';
    if (!hadAuthParams) return;

    if (url.pathname === '/auth/action') {
      url.pathname = '/';
    }
    url.searchParams.delete('mode');
    url.searchParams.delete('oobCode');
    url.searchParams.delete('apiKey');
    url.searchParams.delete('lang');
    url.searchParams.delete('continueUrl');
    url.searchParams.delete('verifiedReturn');
    url.searchParams.delete('passwordResetReturn');
    window.history.replaceState({}, '', url.toString());
  }, []);

  const lastFingerprintRef = useRef('');
  const syncLoadedUidRef = useRef<string | null>(null);
  const prevSyncedSubcollectionsRef = useRef<{
    uid: string;
    quizHistory: UserState['quizHistory'];
    questionFeedback: UserState['questionFeedback'];
    srs: UserState['srs'];
  } | null>(null);

  useEffect(() => {
    const unsub = onIdTokenChanged(auth, (fbUser) => {
      setUser(fbUser);
      setUserEmailVerified(Boolean(fbUser?.emailVerified));
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isVerifiedGmailUser = Boolean(
    authReady && user && userEmailVerified && isGmailAddress(user.email || '')
  );

  // Record pending signup in Firestore and auto-detect Gmail verification even if modal was closed
  useEffect(() => {
    if (!authReady || !user || userEmailVerified || !user.email || !isGmailAddress(user.email)) {
      return;
    }

    let cancelled = false;
    let checking = false;

    const signupSyncTimer = window.setTimeout(() => {
      if (cancelled) return;
      void registerPendingSignup(
        user.uid,
        user.email!,
        auth.currentUser?.displayName || user.displayName,
        user.photoURL
      )
        .then(() => {
          if (!cancelled) setCloudSyncError('');
        })
        .catch((err) => {
          if (!cancelled) {
            console.error('Failed to register pending signup:', err);
            setCloudSyncError('Unable to sync your signup record right now. Click Retry Sync or refresh.');
          }
        });
    }, 1800);

    const checkVerified = async () => {
      if (cancelled || checking || !auth.currentUser) return;
      checking = true;
      try {
        await auth.currentUser.reload();
        if (!cancelled && auth.currentUser.emailVerified) {
          await auth.currentUser.getIdToken(true);
          setUserEmailVerified(true);
          setAuthTick((t) => t + 1);
        }
      } catch {
        // Ignore transient offline errors during background polling
      } finally {
        checking = false;
      }
    };

    void checkVerified();

    const onFocus = () => void checkVerified();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void checkVerified();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(() => void checkVerified(), 5000);

    return () => {
      cancelled = true;
      window.clearTimeout(signupSyncTimer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [authReady, user, userEmailVerified]);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthPromptReason(reason);
    setAuthModalOpen(true);
  }, []);

  const handleVerifiedRefresh = useCallback(() => {
    setUserEmailVerified(Boolean(auth.currentUser?.emailVerified));
    setAuthTick((t) => t + 1);
  }, []);

  const handleOpenPayment = useCallback(
    (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => {
      if (!isVerifiedGmailUser) {
        setPendingPaymentIntent({ itemType, level, referralCode });
        openAuthModal(
          referralCode
            ? `Sign in or create a free Gmail account to activate your free plan with code ${referralCode}.`
            : 'Sign in or create a free Gmail account to complete your Kaspi enrollment and activate access on your profile.'
        );
        return;
      }
      setPaymentModalTarget({ itemType, level, referralCode });
    },
    [isVerifiedGmailUser, openAuthModal]
  );

  // When a user finishes verifying/signing in, automatically close Auth modal & resume pending checkout
  useEffect(() => {
    if (isVerifiedGmailUser) {
      setAuthModalOpen(false);
      setVerificationPageOpen(false);
      setAuthPromptReason(undefined);
      if (pendingPaymentIntent) {
        setPaymentModalTarget(pendingPaymentIntent);
        setPendingPaymentIntent(null);
      }
    }
  }, [isVerifiedGmailUser, pendingPaymentIntent]);

  // Load Firestore profile & subcollections once verified Gmail user is active; otherwise stay on local guest state
  useEffect(() => {
    if (!isVerifiedGmailUser || !user?.email) {
      syncLoadedUidRef.current = null;
      lastFingerprintRef.current = '';
      prevSyncedSubcollectionsRef.current = null;
      if (authReady && !user) {
        setPaymentRequests([]);
        setPaymentSettings(DEFAULT_PAYMENT_SETTINGS);
        setUserState(loadUserState());
      }
      return;
    }

    let cancelled = false;
    loadOrCreateUserState(
      user.uid,
      user.email,
      auth.currentUser?.displayName || user.displayName,
      user.metadata?.lastSignInTime,
      user.photoURL
    )
      .then((loaded) => {
        if (cancelled) return;
        const guest = loadUserState();
        const isFreshCloudAccount =
          loaded.completedLessons.length === 0 &&
          loaded.learnedWordIds.length <= 3 &&
          loaded.exploredLetters.length === 0 &&
          !loaded.placementLevel;
        const hasGuestProgress =
          guest.completedLessons.length > 0 ||
          guest.learnedWordIds.length > 3 ||
          guest.exploredLetters.length > 0 ||
          Boolean(guest.placementLevel);

        const mergedState: UserState =
          isFreshCloudAccount && hasGuestProgress
            ? {
                ...loaded,
                learnerName:
                  guest.learnerName && guest.learnerName !== 'Learner'
                    ? guest.learnerName
                    : loaded.learnerName,
                level: guest.placementLevel || guest.level || loaded.level,
                placementLevel: guest.placementLevel || loaded.placementLevel,
                placementScore:
                  typeof guest.placementScore === 'number'
                    ? guest.placementScore
                    : loaded.placementScore,
                completedLessons: guest.completedLessons,
                exploredLetters: guest.exploredLetters,
                learnedWordIds: Array.from(
                  new Set([...loaded.learnedWordIds, ...guest.learnedWordIds])
                ),
                favoriteWordIds: Array.from(
                  new Set([...loaded.favoriteWordIds, ...guest.favoriteWordIds])
                ),
                completedGrammarTopics: guest.completedGrammarTopics,
                completedConversations: guest.completedConversations,
                completedListening: guest.completedListening,
              }
            : loaded;

        lastFingerprintRef.current = profileFingerprint(loaded, user.uid, user.email!);
        syncLoadedUidRef.current = user.uid;
        prevSyncedSubcollectionsRef.current = {
          uid: user.uid,
          quizHistory: mergedState.quizHistory,
          questionFeedback: mergedState.questionFeedback,
          srs: mergedState.srs,
        };
        setCloudSyncError('');
        setUserState(mergedState);
      })
      .catch((err) => {
        console.error('Failed to load learner state:', err);
        if (!cancelled) {
          const detail = formatSyncErrorDetail(err);
          setCloudSyncError(
            detail
              ? `Cloud profile sync encountered an error (${detail}). Your local progress is still preserved.`
              : 'Cloud profile sync encountered an error. Your local progress is still preserved.'
          );
        }
      });

    fetchPaymentSettings()
      .then((settings) => {
        if (!cancelled) setPaymentSettings(settings);
      })
      .catch(() => {
        // Non-blocking fallback to defaults
      });

    fetchUserPaymentRequests(user.uid)
      .then((reqs) => {
        if (!cancelled) setPaymentRequests(reqs);
      })
      .catch(() => {
        // Non-blocking fallback
      });

    return () => {
      cancelled = true;
    };
  }, [isVerifiedGmailUser, authReady, user?.uid, user?.email, user?.metadata?.lastSignInTime, authTick]);

  // Listen to learner's support thread summary for live unread indicator
  useEffect(() => {
    if (!isVerifiedGmailUser || !user?.uid || !user?.email || isAdminEmail(user.email)) {
      setSupportThread(null);
      return;
    }
    const unsub = subscribeSupportThread(user.uid, (thread) => {
      setSupportThread(thread);
    });
    return () => unsub();
  }, [isVerifiedGmailUser, user?.uid, user?.email]);

  // Persist guest changes locally when not signed in; debounce Firestore writes when signed in
  useEffect(() => {
    if (!isVerifiedGmailUser || !user?.email) {
      saveUserState(userState);
      return;
    }
    if (syncLoadedUidRef.current !== user.uid) return;

    const fp = profileFingerprint(userState, user.uid, user.email);
    if (fp === lastFingerprintRef.current) return;

    const timer = window.setTimeout(() => {
      void saveUserProfileToFirestore(user.uid, user.email!, userState, user.photoURL)
        .then(() => {
          lastFingerprintRef.current = fp;
          setCloudSyncError('');
        })
        .catch((err) => {
          console.error('Failed to save learner profile:', err);
          const detail = formatSyncErrorDetail(err);
          setCloudSyncError(
            detail
              ? `Cloud profile sync encountered an error (${detail}). Click Retry Sync to retry.`
              : 'Cloud profile sync encountered an error. Click Retry Sync to retry.'
          );
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [userState, isVerifiedGmailUser, user?.uid, user?.email, user?.photoURL]);

  // Persist subcollection deltas outside state updaters (StrictMode-safe with error handling)
  useEffect(() => {
    if (!isVerifiedGmailUser || !user?.uid) return;
    if (syncLoadedUidRef.current !== user.uid) return;

    const prev = prevSyncedSubcollectionsRef.current;
    if (!prev || prev.uid !== user.uid) {
      prevSyncedSubcollectionsRef.current = {
        uid: user.uid,
        quizHistory: userState.quizHistory,
        questionFeedback: userState.questionFeedback,
        srs: userState.srs,
      };
      return;
    }

    if (
      userState.quizHistory !== prev.quizHistory &&
      userState.quizHistory.length > prev.quizHistory.length
    ) {
      const addedItems = userState.quizHistory.slice(prev.quizHistory.length);
      for (const added of addedItems) {
        if (added) {
          void saveQuizHistoryEntry(user.uid, added).catch((err) =>
            console.warn('Quiz history sync warning:', err)
          );
        }
      }
    }

    if (userState.questionFeedback !== prev.questionFeedback) {
      for (const item of userState.questionFeedback) {
        const old = prev.questionFeedback.find(
          (f) =>
            f.quizTitle === item.quizTitle &&
            f.prompt === item.prompt &&
            f.date === item.date
        );
        if (!old || old.rating !== item.rating || old.note !== item.note) {
          void saveQuestionFeedbackEntry(user.uid, item).catch((err) =>
            console.warn('Question feedback sync warning:', err)
          );
        }
      }
    }

    if (userState.srs !== prev.srs) {
      for (const [wordId, entry] of Object.entries(userState.srs)) {
        const prevEntry = prev.srs[wordId];
        if (
          !prevEntry ||
          prevEntry.nextReviewAt !== entry.nextReviewAt ||
          prevEntry.lastRating !== entry.lastRating
        ) {
          void saveSrsWordEntry(user.uid, wordId, entry).catch((err) =>
            console.warn('SRS sync warning:', err)
          );
        }
      }
    }

    prevSyncedSubcollectionsRef.current = {
      uid: user.uid,
      quizHistory: userState.quizHistory,
      questionFeedback: userState.questionFeedback,
      srs: userState.srs,
    };
  }, [
    userState.quizHistory,
    userState.questionFeedback,
    userState.srs,
    isVerifiedGmailUser,
    user?.uid,
  ]);

  const updateUserState = useCallback(
    (updater: (prev: UserState) => UserState) => {
      setUserState((prev) => updater(prev));
    },
    []
  );

  const closeVerifyView = () => {
    setVerifyCertId(null);
    if (typeof window !== 'undefined' && window.location.search.includes('verify=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('verify');
      window.history.replaceState({}, '', url.toString());
    }
  };

  if (verifyCertId !== null) {
    return (
      <CertificateVerifyPage
        initialCertId={verifyCertId}
        onBack={closeVerifyView}
      />
    );
  }

  if (emailAction !== null) {
    return (
      <MotionConfig reducedMotion="user">
        <EmailActionModal
          action={emailAction}
          user={user}
          onClose={() => setEmailAction(null)}
          onContinueToDashboard={() => {
            setEmailAction(null);
            if (isVerifiedGmailUser || auth.currentUser?.emailVerified) {
              setPage('dashboard');
            }
          }}
          onVerifiedRefresh={handleVerifiedRefresh}
          onOpenAuth={(reason) => openAuthModal(reason)}
        />
      </MotionConfig>
    );
  }

  if (verificationPageOpen && authReady && user && !userEmailVerified) {
    return (
      <MotionConfig reducedMotion="user">
        <VerificationWaitingView
          user={user}
          variant="page"
          onClose={() => setVerificationPageOpen(false)}
          onVerifiedRefresh={() => {
            handleVerifiedRefresh();
            setVerificationPageOpen(false);
            setPage('dashboard');
          }}
        />
      </MotionConfig>
    );
  }

  if (page === 'pitch') {
    return (
      <MotionConfig reducedMotion="user">
        <ViewErrorBoundary
          resetKey="pitch"
          onReturnHome={() => {
            if (typeof window !== 'undefined' && window.location.search.includes('pitch=')) {
              const url = new URL(window.location.href);
              url.searchParams.delete('pitch');
              window.history.replaceState({}, '', url.toString());
            }
            setPage('home');
          }}
        >
          <Suspense fallback={<div className="min-h-screen bg-[#0B1E19] flex items-center justify-center text-[#E7D8BE] text-sm font-mono-data">Loading Qazaqsha Pitch Deck…</div>}>
            <PitchDeckPage
              onExit={() => {
                if (typeof window !== 'undefined' && window.location.search.includes('pitch=')) {
                  const url = new URL(window.location.href);
                  url.searchParams.delete('pitch');
                  window.history.replaceState({}, '', url.toString());
                }
                setPage('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </Suspense>
        </ViewErrorBoundary>
      </MotionConfig>
    );
  }

  const verifiedEmail = isVerifiedGmailUser ? user?.email || '' : '';
  const isAdmin = isAdminEmail(verifiedEmail);

  if (isVerifiedGmailUser && userState.isBlocked && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-rose-200 p-7 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <Ban className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F2447]">Account Access Suspended</h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {userState.blockedReason ||
              'Access to this account has been suspended by the Qazaqsha administrator.'}
          </p>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
            <div>Account: <strong className="font-mono-data text-[#0F2447]">{verifiedEmail}</strong></div>
            <div>
              Support:{' '}
              <a
                href={`mailto:${QAZAQSHA_CONTACT.email}`}
                className="text-[#1E4D8C] font-semibold hover:underline"
              >
                {QAZAQSHA_CONTACT.email}
              </a>{' '}
              · Instagram {QAZAQSHA_CONTACT.instagram} · X {QAZAQSHA_CONTACT.twitter}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setUserState(DEFAULT_USER_STATE);
              void signOut(auth);
            }}
            className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  const navigate = (
    nextPage: NavDestination,
    opts: { lessonId?: string; level?: LevelCode } = {}
  ) => {
    setPage(nextPage);
    setInitialLessonId(opts.lessonId || null);
    setInitialCourseLevel(opts.level || null);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPracticeGroup =
    page === 'vocabulary' ||
    page === 'grammar' ||
    page === 'quizzes' ||
    page === 'conversations' ||
    page === 'revision';

  const topLinks: { id: NavDestination; label: string; active: boolean }[] = [
    { id: 'courses', label: 'Courses', active: page === 'courses' },
    { id: 'alphabet', label: 'Alphabet', active: page === 'alphabet' },
    { id: 'vocabulary', label: 'Practice', active: isPracticeGroup },
    { id: 'tutor', label: 'AI Tutor', active: page === 'tutor' },
    { id: 'ailab', label: 'AI Lab', active: page === 'ailab' || page === 'steppe3d' },
    { id: 'dashboard', label: 'Dashboard', active: page === 'dashboard' },
  ];

  const unverifiedPendingUser = Boolean(authReady && user && !userEmailVerified);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-3 lg:gap-8">
          {/* Zone 1: Single-line brand lockup */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2 sm:gap-2.5 text-lg font-extrabold tracking-tight text-[#0F2447] font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QazaqshaLogo size="md" variant="dark" />
            <span>Qazaqsha</span>
          </button>

          {/* Zone 2: 6 concise single-line nav links (tighter at iPad portrait 768px) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-3.5 lg:gap-6 text-[13px] lg:text-sm font-medium text-slate-600">
            {topLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                aria-current={link.active ? 'page' : undefined}
                onMouseEnter={() => prefetchRoute(link.id)}
                onFocus={() => prefetchRoute(link.id)}
                onClick={() => navigate(link.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                  link.active
                    ? 'text-[#0F2447] font-semibold border-teal-600'
                    : 'border-transparent hover:text-[#0F2447]'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isVerifiedGmailUser ? (
              <button
                type="button"
                onClick={() => navigate('courses')}
                className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0F2447] rounded-lg hover:bg-[#1E4D8C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Learning
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openAuthModal(
                    unverifiedPendingUser
                      ? 'Confirm your Gmail verification link to finish signing in.'
                      : 'Sign in or create a free Gmail account to sync progress across devices and unlock courses.'
                  )
                }
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F2447] rounded-lg hover:bg-[#1E4D8C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{unverifiedPendingUser ? 'Confirm Gmail' : 'Sign In'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-primary-nav"
              className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
              aria-label={mobileOpen ? 'Close Menu' : 'Open Menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 grid grid-cols-2 gap-2"
          >
            {topLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                aria-current={link.active ? 'page' : undefined}
                onClick={() => navigate(link.id)}
                className={`min-h-[44px] px-3 py-2.5 rounded-lg text-xs font-semibold text-left cursor-pointer ${
                  link.active ? 'bg-[#0F2447] text-white' : 'bg-slate-50 text-slate-700'
                }`}
              >
                {link.label}
              </button>
            ))}
            {isVerifiedGmailUser ? (
              <button
                type="button"
                onClick={() => navigate('courses')}
                className="col-span-2 min-h-[44px] px-3 py-2.5 rounded-lg text-xs font-semibold bg-teal-600 text-white text-center cursor-pointer"
              >
                Start Learning
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                className="col-span-2 min-h-[44px] px-3 py-2.5 rounded-lg text-xs font-semibold bg-[#0F2447] text-white text-center cursor-pointer"
              >
                {unverifiedPendingUser ? 'Confirm Gmail Verification' : 'Sign In / Create Account'}
              </button>
            )}
          </nav>
        )}
      </header>

      {/* Non-blocking verification reminder only when user started signup/signin and hasn't clicked link yet */}
      {unverifiedPendingUser && (
        <div className="bg-[#F5F5F0] border-b border-[#9B7845]/60 px-4 py-2 text-xs text-[#173F35]">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <MailCheck className="w-4 h-4 text-[#173F35] shrink-0" />
              <span>
                Email verification pending for <strong>{user?.email}</strong> — check your inbox to activate synced access.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVerificationPageOpen(true)}
                className="font-bold text-[#173F35] underline hover:text-[#1E5144] cursor-pointer whitespace-nowrap"
              >
                Verify Email
              </button>
              <span className="text-[#9B7845]">·</span>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {cloudSyncError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-950">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{cloudSyncError}</span>
            </div>
            <div className="flex items-center gap-3">
              {user?.email && (
                <button
                  type="button"
                  onClick={() => {
                    setCloudSyncError('');
                    void (async () => {
                      if (auth.currentUser) {
                        await auth.currentUser.reload().catch(() => undefined);
                        await auth.currentUser.getIdToken(true).catch(() => undefined);
                        setUserEmailVerified(Boolean(auth.currentUser.emailVerified));
                      }
                      if (auth.currentUser?.emailVerified) {
                        lastFingerprintRef.current = '';
                        setAuthTick((t) => t + 1);
                      } else {
                        await registerPendingSignup(
                          user.uid,
                          user.email!,
                          user.displayName,
                          user.photoURL
                        ).catch((retryErr) => {
                          console.error('Retry signup sync failed:', retryErr);
                          const detail = formatSyncErrorDetail(retryErr);
                          setCloudSyncError(
                            detail
                              ? `Unable to sync right now (${detail}). Please try again in a moment.`
                              : 'Unable to sync right now. Please try again in a moment.'
                          );
                        });
                      }
                    })();
                  }}
                  className="font-bold text-[#173F35] underline hover:text-[#1E5144] cursor-pointer"
                >
                  Retry Sync
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    void navigator.clipboard.writeText(cloudSyncError).catch(() => undefined);
                  }
                }}
                className="font-semibold text-rose-800 underline hover:text-rose-950 cursor-pointer"
              >
                Copy Error
              </button>
              <button
                type="button"
                onClick={() => {
                  setCloudSyncError('');
                  void signOut(auth).then(() => setAuthModalOpen(true));
                }}
                className="font-semibold text-rose-800 underline hover:text-rose-950 cursor-pointer"
              >
                Sign Out &amp; Re-login
              </button>
              <button
                type="button"
                onClick={() => setCloudSyncError('')}
                aria-label="Dismiss sync notice"
                className="text-rose-700 hover:text-rose-950 font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Sub-Navigation Toolbar when inside learning/practice views */}
      {page !== 'home' && page !== 'privacy' && page !== 'terms' && (
        <div className="border-b border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {isPracticeGroup ? (
              <div
                role="tablist"
                aria-label="Practice sections"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto scrollbar-none max-w-full"
              >
                {PRACTICE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={page === t.id}
                    onMouseEnter={() => prefetchRoute(t.id)}
                    onFocus={() => prefetchRoute(t.id)}
                    onClick={() => navigate(t.id)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      page === t.id
                        ? 'bg-white text-[#0F2447] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F2447]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs font-medium text-slate-500">
                Standard Modern Kazakh · Level {userState.level}
                {!isVerifiedGmailUser ? ' · Open Guest Preview' : ''}
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialTab('users');
                    navigate('admin');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    page === 'admin'
                      ? 'bg-amber-400 border-amber-500 text-[#0F2447]'
                      : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Console</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  updateUserState((p) => ({ ...p, showTransliteration: !p.showTransliteration }))
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                title="Toggle optional non-official learner Latin transliteration"
              >
                <span className="hidden sm:inline">Learner transliteration</span>
                <span className="sm:hidden">Translit</span>: {userState.showTransliteration ? 'On' : 'Off'}
              </button>

              {isVerifiedGmailUser ? (
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  title={`Signed in as ${verifiedEmail}`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal('Sign in to sync your progress across devices and manage enrollments.')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in to sync</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-8">
        <ViewErrorBoundary resetKey={page} onReturnHome={() => navigate('home')}>
          <Suspense fallback={<ViewLoadingSkeleton />}>
            <AnimatePresence mode="wait">
              <motion.div
                key={page}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {page === 'home' && (
                  <HomePage
                    onNavigate={navigate}
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    paymentSettings={paymentSettings}
                    onOpenPayment={handleOpenPayment}
                    onOpenAuth={() => openAuthModal()}
                  />
                )}
                {page === 'dashboard' && (
                  <DashboardPage
                    userEmail={verifiedEmail}
                    userUid={user?.uid}
                    userState={userState}
                    updateUserState={updateUserState}
                    onNavigate={navigate}
                    paymentRequests={paymentRequests}
                    paymentSettings={paymentSettings}
                    onOpenPayment={handleOpenPayment}
                    onOpenVerify={(id) => setVerifyCertId(id)}
                    onOpenAuth={() =>
                      openAuthModal('Sign in or create a free Gmail account to sync progress and manage your profile.')
                    }
                  />
                )}
                {page === 'alphabet' && (
                  <AlphabetPage userState={userState} updateUserState={updateUserState} />
                )}
                {page === 'courses' && (
                  <CoursesPage
                    userState={userState}
                    updateUserState={updateUserState}
                    initialLessonId={initialLessonId}
                    initialLevel={initialCourseLevel}
                    userEmail={verifiedEmail}
                    userUid={user?.uid}
                    paymentRequests={paymentRequests}
                    paymentSettings={paymentSettings}
                    onOpenPayment={handleOpenPayment}
                    onOpenVerify={(id) => setVerifyCertId(id)}
                  />
                )}
                {page === 'vocabulary' && (
                  <VocabularyPage
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                    onTryFreeAlphabet={() => navigate('alphabet')}
                    onTryFreeModule={() => navigate('courses', { lessonId: 'a1-m1' })}
                  />
                )}
                {page === 'grammar' && (
                  <GrammarPage
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                    onTryFreeAlphabet={() => navigate('alphabet')}
                    onTryFreeModule={() => navigate('courses', { lessonId: 'a1-m1' })}
                  />
                )}
                {page === 'quizzes' && (
                  <QuizzesPage
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                    onTryFreeAlphabet={() => navigate('alphabet')}
                    onTryFreeModule={() => navigate('courses', { lessonId: 'a1-m1' })}
                  />
                )}
                {page === 'conversations' && (
                  <ConversationsListeningPage
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                    onTryFreeAlphabet={() => navigate('alphabet')}
                    onTryFreeModule={() => navigate('courses', { lessonId: 'a1-m1' })}
                  />
                )}
                {page === 'revision' && (
                  <RevisionPage
                    userState={userState}
                    updateUserState={updateUserState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                    onTryFreeAlphabet={() => navigate('alphabet')}
                    onTryFreeModule={() => navigate('courses', { lessonId: 'a1-m1' })}
                  />
                )}
                {page === 'tutor' && (
                  <TutorPage
                    userState={userState}
                    userEmail={verifiedEmail}
                    onOpenPayment={handleOpenPayment}
                  />
                )}
                {page === 'ailab' && (
                  <AiLabPage
                    defaultLevel={userState.level || 'A1'}
                    onNavigate={(dest) => navigate(dest)}
                  />
                )}
                {page === 'steppe3d' && (
                  <SteppeWorldPage onNavigate={(dest) => navigate(dest)} />
                )}
                {page === 'admin' && (
                  <AdminPage
                    userEmail={verifiedEmail}
                    currentUid={user?.uid}
                    initialTab={adminInitialTab}
                    onOpenAuth={() => openAuthModal('Sign in with your verified administrator Gmail account.')}
                    onSelfAccessUpdated={() => setAuthTick((t) => t + 1)}
                    onOpenPitchDeck={() => navigate('pitch')}
                  />
                )}
                {page === 'privacy' && (
                  <PrivacyPolicyPage
                    onBackHome={() => navigate('home')}
                    onOpenCookieSettings={() => setCookieModalOpen(true)}
                    onOpenTerms={() => navigate('terms')}
                    supportEmail={paymentSettings.supportEmail}
                  />
                )}
                {page === 'terms' && (
                  <TermsOfServicePage
                    onBackHome={() => navigate('home')}
                    onOpenPrivacy={() => navigate('privacy')}
                    onOpenCookieSettings={() => setCookieModalOpen(true)}
                    supportEmail={paymentSettings.supportEmail}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </ViewErrorBoundary>
      </main>

      {!(isAdmin && page === 'admin') && page !== 'steppe3d' && (
        <LearnerMessageDrawer
          isAdmin={isAdmin}
          isVerifiedUser={isVerifiedGmailUser}
          unverifiedPendingEmail={unverifiedPendingUser ? user?.email || undefined : undefined}
          uid={user?.uid}
          email={verifiedEmail}
          learnerName={userState.learnerName || 'Learner'}
          phoneNumber={userState.phoneNumber}
          thread={supportThread}
          onOpenAuth={(reason) => openAuthModal(reason)}
          onOpenAdminInbox={() => {
            setAdminInitialTab('messages');
            navigate('admin');
          }}
        />
      )}

      <AuthGate
        open={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingPaymentIntent(null);
          setAuthPromptReason(undefined);
        }}
        promptReason={authPromptReason}
        user={user}
        onVerifiedRefresh={handleVerifiedRefresh}
      />

      <PaymentModal
        open={Boolean(paymentModalTarget)}
        onClose={() => setPaymentModalTarget(null)}
        uid={user?.uid || ''}
        email={verifiedEmail}
        phoneNumber={userState.phoneNumber}
        learnerName={userState.learnerName || 'Learner'}
        itemType={paymentModalTarget?.itemType || 'level'}
        level={paymentModalTarget?.level || 'A1'}
        paymentSettings={paymentSettings}
        existingRequests={paymentRequests}
        initialReferralCode={paymentModalTarget?.referralCode}
        currentTier={userState.membershipTier}
        currentUnlockedLevels={userState.unlockedLevels}
        currentUnlockedCertificates={userState.unlockedCertificates}
        onSubmitted={(req) => {
          setPaymentRequests((prev) => [req, ...prev]);
        }}
        onReferralRedeemed={(res) => {
          setUserState((prev) => ({
            ...prev,
            membershipTier: res.membershipTier,
            unlockedLevels: res.unlockedLevels,
            unlockedCertificates: res.unlockedCertificates,
            referralCode: res.code,
          }));
        }}
      />

      <CookieBanner
        visible={cookieConsent === null && !cookieModalOpen && page !== 'admin'}
        onConsentSaved={(next) => setCookieConsent(next)}
        onOpenCustomize={() => setCookieModalOpen(true)}
        onOpenPrivacy={() => navigate('privacy')}
        onOpenTerms={() => navigate('terms')}
      />

      <CookiePreferencesModal
        open={cookieModalOpen}
        currentConsent={cookieConsent}
        onClose={() => setCookieModalOpen(false)}
        onConsentSaved={(next) => setCookieConsent(next)}
        onOpenPrivacy={() => navigate('privacy')}
      />

      <footer className="border-t border-[#E2DDD0] bg-[#F5F5F0] text-[#102922] mt-12 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="h-0.5 w-full bg-gradient-to-r from-[#173F35]/20 via-[#C4A063]/60 to-[#173F35]/20" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
            {/* Brand column */}
            <div className="md:col-span-5 space-y-3">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="inline-flex items-center gap-2.5 text-base font-extrabold tracking-tight text-[#102922] font-display cursor-pointer"
              >
                <QazaqshaLogo size="sm" variant="dark" />
                <span>{QAZAQSHA_BRAND.name}</span>
              </button>
              <p className="text-slate-600 leading-relaxed max-w-sm">
                {QAZAQSHA_BRAND.slogan} {QAZAQSHA_BRAND.motto}
              </p>
              <p className="text-[11px] font-mono-data text-[#173F35]">
                {isVerifiedGmailUser
                  ? `Signed in · ${verifiedEmail}${userState.phoneNumber ? ` (${userState.phoneNumber})` : ''}`
                  : 'Open Guest Explorer Mode'}{' '}
                · Tier: {userState.membershipTier.toUpperCase()}
              </p>
            </div>

            {/* Explore column */}
            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#9B7845]">
                Explore
              </h3>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('courses')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Courses (A1–C1)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('alphabet')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Alphabet Lab
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('vocabulary')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Practice Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('tutor')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    AI Kazakh Tutor
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setVerifyCertId('')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Verify Certificate
                  </button>
                </li>
              </ul>
            </div>

            {/* Connect column */}
            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#9B7845]">
                Connect
              </h3>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <a
                    href={`mailto:${paymentSettings.supportEmail || QAZAQSHA_CONTACT.email}`}
                    className="hover:text-[#173F35] hover:underline"
                  >
                    {paymentSettings.supportEmail || QAZAQSHA_CONTACT.email}
                  </a>
                </li>
                <li>
                  <a
                    href={QAZAQSHA_CONTACT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#173F35] hover:underline"
                  >
                    Instagram {paymentSettings.instagramHandle || QAZAQSHA_CONTACT.instagram}
                  </a>
                </li>
                <li>
                  <a
                    href={QAZAQSHA_CONTACT.twitterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#173F35] hover:underline"
                  >
                    X {QAZAQSHA_CONTACT.twitter}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('home');
                      window.setTimeout(() => {
                        document
                          .getElementById('about-qazaqsha')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }, 80);
                    }}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    About Qazaqsha
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('pitch')}
                    className="text-[#173F35] font-semibold hover:underline cursor-pointer"
                  >
                    Pitch Deck Presentation
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal column */}
            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#9B7845]">
                Legal
              </h3>
              <ul className="space-y-2 text-slate-700">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('privacy')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('terms')}
                    className="hover:text-[#173F35] hover:underline cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setCookieModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[#173F35] font-semibold hover:underline cursor-pointer"
                  >
                    <Cookie className="w-3.5 h-3.5 text-[#9B7845]" aria-hidden="true" />
                    <span>Cookie Settings</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E2DDD0] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>© {new Date().getFullYear()} {QAZAQSHA_BRAND.name}. All rights reserved.</span>
            <span className="font-semibold text-[#102922]">The Qazaqsha Team · qazaqsha.ai.studio</span>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-14">
          {(
            [
              { id: 'home' as NavDestination, label: 'Home', icon: Home, active: page === 'home' },
              { id: 'courses' as NavDestination, label: 'Courses', icon: BookOpen, active: page === 'courses' },
              { id: 'vocabulary' as NavDestination, label: 'Practice', icon: Layers, active: isPracticeGroup },
              { id: 'tutor' as NavDestination, label: 'Tutor', icon: MessageSquare, active: page === 'tutor' },
              { id: 'dashboard' as NavDestination, label: 'Profile', icon: UserIcon, active: page === 'dashboard' },
            ]
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                onClick={() => navigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer min-h-[56px] ${
                  item.active ? 'text-[#173F35]' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 ${item.active ? 'stroke-[2.5]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
    </MotionConfig>
  );
}
