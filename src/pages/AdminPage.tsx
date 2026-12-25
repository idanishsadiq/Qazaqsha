import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  Users,
  Activity,
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  BookOpen,
  Star,
  Clock,
  ChevronRight,
  X,
  AlertCircle,
  CreditCard,
  Save,
  LockOpen,
  Award,
  XCircle,
  Ban,
  ShieldAlert,
  Crown,
  UserCheck,
  MessageSquare,
  Send,
  Inbox,
  UserPlus,
  ChevronLeft,
  Wrench,
  Upload,
  Check,
  Calendar,
  Presentation,
  MailCheck,
} from 'lucide-react';
import { auth, isAdminEmail } from '../firebase';
import { COURSE_LEVELS } from '../data/courses';
import { QazaqshaLogo } from '../components/QazaqshaLogo';
import { InstagramGlyph } from '../components/ContactHub';
import { AdminEmailBrandingModal } from '../components/AdminEmailBrandingModal';
import {
  AdminInstagramStudio,
  type IgPostFormat,
} from '../components/AdminInstagramStudio';
import { AdminCulturalStudio } from '../components/AdminCulturalStudio';
import { PitchDeckPage } from './PitchDeckPage';
import type {
  AdminUserSummary,
  AuthLogEntry,
  LevelCode,
  MembershipTier,
  PaymentRequest,
  PaymentSettings,
  PaymentStatus,
  QuestionFeedbackItem,
  QuizHistoryItem,
  ReconcileCandidate,
  ReconcileSummary,
  SupportMessage,
  SupportThread,
} from '../types';
import {
  DEFAULT_PAYMENT_SETTINGS,
  fetchAllAdminUsers,
  fetchAllAuthLogs,
  fetchAllPaymentRequestsAdmin,
  fetchAllSupportThreadsAdmin,
  fetchPaymentSettings,
  fetchUserDetailForAdmin,
  findOrphanedUsersFromFirestore,
  markSupportThreadRead,
  parseFirebaseAuthExport,
  reconcileUserCandidatesAdmin,
  reviewPaymentRequestAdmin,
  savePaymentSettings,
  sendSupportMessage,
  subscribeAdminUsers,
  subscribeAllAuthLogsAdmin,
  subscribeAllPaymentRequestsAdmin,
  subscribeAllSupportThreadsAdmin,
  subscribeSupportMessages,
  unblockPaymentUserAdmin,
  updateUserAccessAdmin,
} from '../utils/firestoreSync';

const ALL_LEVELS: LevelCode[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadBlob(filename: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatMs(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleString();
}

export function AdminPage({
  userEmail,
  currentUid,
  initialTab,
  onOpenAuth,
  onSelfAccessUpdated,
  onOpenPitchDeck,
}: {
  userEmail: string;
  currentUid?: string;
  initialTab?:
    | 'users'
    | 'logs'
    | 'payments'
    | 'messages'
    | 'instagram'
    | 'cultural_calendar'
    | 'presentation';
  onOpenAuth?: () => void;
  onSelfAccessUpdated?: () => void;
  onOpenPitchDeck?: () => void;
}) {
  const authorized = isAdminEmail(userEmail);

  const [tab, setTab] = useState<
    | 'users'
    | 'logs'
    | 'payments'
    | 'messages'
    | 'instagram'
    | 'cultural_calendar'
    | 'presentation'
  >(initialTab || 'users');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [logs, setLogs] = useState<AuthLogEntry[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [paymentActionId, setPaymentActionId] = useState<string | null>(null);
  const [entitlementSaving, setEntitlementSaving] = useState(false);
  const [upgradeTargetUid, setUpgradeTargetUid] = useState('');
  const [upgradeTier, setUpgradeTier] = useState<MembershipTier>('plus');
  const [upgradeLevels, setUpgradeLevels] = useState<LevelCode[]>([...ALL_LEVELS]);
  const [upgradeCerts, setUpgradeCerts] = useState<LevelCode[]>([...ALL_LEVELS]);
  const [upgradeNotice, setUpgradeNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listenerRetryTick, setListenerRetryTick] = useState(0);
  const retriedAuthRef = useRef(false);

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | LevelCode>('ALL');
  const [membershipFilter, setMembershipFilter] = useState<'ALL' | MembershipTier>('ALL');
  const [verificationFilter, setVerificationFilter] = useState<'ALL' | 'verified' | 'unverified'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'suspended'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'recentLogin' | 'progress'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  const [eventFilter, setEventFilter] = useState<'ALL' | 'signup' | 'login'>('ALL');
  const [chatFilter, setChatFilter] = useState<'ALL' | 'UNREAD' | 'SIGNUPS'>('ALL');
  const [igFormatFilter, setIgFormatFilter] = useState<'ALL' | IgPostFormat>('ALL');
  const [igStatusFilter, setIgStatusFilter] = useState<'ALL' | 'pending' | 'posted'>('ALL');

  const [reconcileModalOpen, setReconcileModalOpen] = useState(false);
  const [emailBrandingOpen, setEmailBrandingOpen] = useState(false);
  const [authExportText, setAuthExportText] = useState('');
  const [reconciling, setReconciling] = useState(false);
  const [reconcileSummary, setReconcileSummary] = useState<ReconcileSummary | null>(null);
  const [reconcileError, setReconcileError] = useState('');

  const [activeChatUid, setActiveChatUid] = useState('');
  const [chatMessages, setChatMessages] = useState<SupportMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');

  const [selectedUser, setSelectedUser] = useState<AdminUserSummary | null>(null);
  const [blockReasonDraft, setBlockReasonDraft] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [userDetail, setUserDetail] = useState<{
    quizzes: QuizHistoryItem[];
    feedback: QuestionFeedbackItem[];
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!authorized) return;
    setLoading(true);
    setError('');
    try {
      const [userRows, logRows, reqRows, paySettings, threadRows] = await Promise.all([
        fetchAllAdminUsers(),
        fetchAllAuthLogs(),
        fetchAllPaymentRequestsAdmin(),
        fetchPaymentSettings(),
        fetchAllSupportThreadsAdmin(),
      ]);
      setUsers(userRows);
      setLogs(logRows);
      setPaymentRequests(reqRows);
      setPaymentSettings(paySettings);
      setThreads(threadRows);
      if (userRows.length > 0) {
        setUpgradeTargetUid((prev) => {
          if (prev && userRows.some((u) => u.uid === prev)) return prev;
          const selfRow = currentUid ? userRows.find((u) => u.uid === currentUid) : undefined;
          return (selfRow || userRows[0]).uid;
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load centralized user records. Make sure latest Firestore rules are deployed.'
      );
    } finally {
      setLoading(false);
    }
  }, [authorized, currentUid]);

  // Real-time Firestore listeners for users, auth logs, payment requests, and support threads
  useEffect(() => {
    if (!authorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    let usersResolved = false;

    let cancelled = false;
    let unsubUsers = () => {};
    let unsubLogs = () => {};
    let unsubPayments = () => {};
    let unsubThreads = () => {};

    const handleListenerError = (label: string) => (err: unknown) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'permission-denied' && !retriedAuthRef.current && auth.currentUser) {
        retriedAuthRef.current = true;
        void (async () => {
          await auth.currentUser?.reload().catch(() => undefined);
          await auth.currentUser?.getIdToken(true).catch(() => undefined);
          await new Promise((res) => setTimeout(res, 350));
          if (!cancelled) {
            setListenerRetryTick((t) => t + 1);
          }
        })();
        return;
      }
      if (label === 'users') {
        setLoading(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to sync centralized user records. Make sure latest Firestore rules are deployed.'
        );
      } else {
        console.warn(`${label} subscription warning:`, err);
      }
    };

    const startListeners = async () => {
      if (typeof auth.authStateReady === 'function') {
        await auth.authStateReady().catch(() => undefined);
      }
      if (cancelled) return;

      unsubUsers = subscribeAdminUsers((userRows) => {
        usersResolved = true;
        retriedAuthRef.current = false;
        setUsers(userRows);
        setLoading(false);
        if (userRows.length > 0) {
          setUpgradeTargetUid((prev) => {
            if (prev && userRows.some((u) => u.uid === prev)) return prev;
            const selfRow = currentUid ? userRows.find((u) => u.uid === currentUid) : undefined;
            return (selfRow || userRows[0]).uid;
          });
        }
        setSelectedUser((prev) =>
          prev ? userRows.find((u) => u.uid === prev.uid) || prev : null
        );
      }, handleListenerError('users'));

      unsubLogs = subscribeAllAuthLogsAdmin(setLogs, handleListenerError('authLogs'));
      unsubPayments = subscribeAllPaymentRequestsAdmin(
        setPaymentRequests,
        handleListenerError('paymentRequests')
      );
      unsubThreads = subscribeAllSupportThreadsAdmin(
        setThreads,
        handleListenerError('supportThreads')
      );

      void fetchPaymentSettings()
        .then(setPaymentSettings)
        .catch((err) => console.warn('Payment settings fetch warning:', err));
    };

    void startListeners();

    const fallbackTimer = window.setTimeout(() => {
      if (!usersResolved) setLoading(false);
    }, 6000);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      unsubUsers();
      unsubLogs();
      unsubPayments();
      unsubThreads();
    };
  }, [authorized, currentUid, listenerRetryTick]);

  const syncUpgradeDraftForUser = useCallback((u: AdminUserSummary) => {
    setUpgradeTargetUid(u.uid);
    setUpgradeTier(u.membershipTier);
    setUpgradeLevels(
      u.membershipTier === 'plus' || u.membershipTier === 'pro'
        ? [...ALL_LEVELS]
        : [...u.unlockedLevels]
    );
    setUpgradeCerts(
      u.membershipTier === 'plus' || u.membershipTier === 'pro'
        ? [...ALL_LEVELS]
        : [...u.unlockedCertificates]
    );
    setUpgradeNotice('');
  }, []);

  const openInspector = async (u: AdminUserSummary) => {
    setSelectedUser(u);
    setBlockReasonDraft(u.blockedReason || '');
    setDetailLoading(true);
    setUserDetail(null);
    try {
      const detail = await fetchUserDetailForAdmin(u.uid);
      setUserDetail(detail);
    } catch {
      setUserDetail({ quizzes: [], feedback: [] });
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search, levelFilter, membershipFilter, verificationFilter, statusFilter, sortBy]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (levelFilter !== 'ALL' && u.level !== levelFilter) return false;
      if (membershipFilter !== 'ALL' && u.membershipTier !== membershipFilter) return false;
      if (verificationFilter === 'verified' && !u.emailVerified) return false;
      if (verificationFilter === 'unverified' && u.emailVerified) return false;
      if (statusFilter !== 'ALL' && u.accountStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.phoneNumber || '').toLowerCase().includes(q) ||
        u.learnerName.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'oldest') {
        return (
          (a.createdAtMs || a.updatedAtMs || a.lastLoginAtMs) -
          (b.createdAtMs || b.updatedAtMs || b.lastLoginAtMs)
        );
      }
      if (sortBy === 'recentLogin') {
        return (
          (b.lastLoginAtMs || b.updatedAtMs || b.createdAtMs) -
          (a.lastLoginAtMs || a.updatedAtMs || a.createdAtMs)
        );
      }
      if (sortBy === 'progress') {
        return (
          b.completedLessonsCount - a.completedLessonsCount ||
          b.learnedWordsCount - a.learnedWordsCount
        );
      }
      return (
        (b.createdAtMs || b.updatedAtMs || b.lastLoginAtMs) -
        (a.createdAtMs || a.updatedAtMs || a.lastLoginAtMs)
      );
    });
    return list;
  }, [users, search, levelFilter, membershipFilter, verificationFilter, statusFilter, sortBy]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalUserPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  const orphanedUsers = useMemo(
    () => findOrphanedUsersFromFirestore(users, logs, threads, paymentRequests),
    [users, logs, threads, paymentRequests]
  );

  const parsedAuthExport = useMemo(() => {
    if (!authExportText.trim()) {
      return { candidates: [] as ReconcileCandidate[], skippedNonGmail: 0, skippedInvalid: 0, parseError: '' };
    }
    try {
      const res = parseFirebaseAuthExport(authExportText);
      return { ...res, parseError: '' };
    } catch (err) {
      return {
        candidates: [] as ReconcileCandidate[],
        skippedNonGmail: 0,
        skippedInvalid: 0,
        parseError: err instanceof Error ? err.message : 'Unable to parse Auth export.',
      };
    }
  }, [authExportText]);

  const handleRunReconciliation = async (candidates: ReconcileCandidate[]) => {
    if (candidates.length === 0 || reconciling) return;
    setReconciling(true);
    setReconcileError('');
    setReconcileSummary(null);
    try {
      const summary = await reconcileUserCandidatesAdmin(candidates);
      setReconcileSummary(summary);
      if (summary.created > 0 || summary.updated > 0) {
        await loadData();
      }
    } catch (err) {
      setReconcileError(
        err instanceof Error ? err.message : 'Reconciliation could not be completed.'
      );
    } finally {
      setReconciling(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (eventFilter !== 'ALL' && l.eventType !== eventFilter) return false;
      if (!q) return true;
      return (
        l.email.toLowerCase().includes(q) ||
        (l.phoneNumber || '').toLowerCase().includes(q) ||
        l.learnerName.toLowerCase().includes(q) ||
        (l.userAgentSummary || '').toLowerCase().includes(q)
      );
    });
  }, [logs, search, eventFilter]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paymentRequests.filter((r) => {
      if (paymentStatusFilter !== 'ALL' && r.status !== paymentStatusFilter) return false;
      if (!q) return true;
      return (
        r.email.toLowerCase().includes(q) ||
        r.learnerName.toLowerCase().includes(q) ||
        r.payerName.toLowerCase().includes(q) ||
        r.referenceCode.toLowerCase().includes(q) ||
        r.level.toLowerCase().includes(q)
      );
    });
  }, [paymentRequests, search, paymentStatusFilter]);

  const pendingPaymentsCount = useMemo(
    () => paymentRequests.filter((r) => r.status === 'pending').length,
    [paymentRequests]
  );

  const unreadMessagesCount = useMemo(
    () => threads.filter((t) => t.unreadByAdmin).length,
    [threads]
  );

  const chatDirectory = useMemo(() => {
    const threadMap = new Map(threads.map((t) => [t.uid, t]));
    const items = users.map((u) => {
      const thread = threadMap.get(u.uid);
      const lastActivityMs = thread
        ? thread.updatedAtMs || thread.createdAtMs || u.createdAtMs
        : u.createdAtMs || u.lastLoginAtMs;
      const isNewSignup =
        u.lastEventType === 'signup' ||
        thread?.lastSenderRole === 'system' ||
        (u.createdAtMs > 0 && Date.now() - u.createdAtMs < 7 * 24 * 60 * 60 * 1000);
      return {
        user: u,
        thread,
        lastActivityMs,
        unreadByAdmin: Boolean(thread?.unreadByAdmin),
        isNewSignup,
      };
    });

    for (const t of threads) {
      if (!users.some((u) => u.uid === t.uid)) {
        const syntheticUser: AdminUserSummary = {
          uid: t.uid,
          email: t.email,
          phoneNumber: t.phoneNumber,
          learnerName: t.learnerName,
          displayName: t.learnerName,
          level: 'A1',
          membershipTier: 'free',
          emailVerified: true,
          isBlocked: false,
          accountStatus: 'active',
          role: 'student',
          examScores: {},
          dailyGoalMinutes: 10,
          streak: 0,
          lastActiveDate: '',
          minutesToday: 0,
          totalMinutes: 0,
          completedLessonsCount: 0,
          completedLevels: [],
          exploredLettersCount: 0,
          learnedWordsCount: 0,
          completedGrammarCount: 0,
          completedConversationsCount: 0,
          completedListeningCount: 0,
          speakingExercisesCompleted: 0,
          quizCount: 0,
          quizAvgAccuracy: 0,
          feedbackCount: 0,
          avgHelpfulness: 0,
          unlockedLevels: [],
          unlockedCertificates: [],
          loginCount: 1,
          lastEventType: 'signup',
          createdAtMs: t.createdAtMs,
          lastLoginAtMs: t.updatedAtMs,
          updatedAtMs: t.updatedAtMs,
        };
        items.push({
          user: syntheticUser,
          thread: t,
          lastActivityMs: t.updatedAtMs || t.createdAtMs,
          unreadByAdmin: t.unreadByAdmin,
          isNewSignup: t.lastSenderRole === 'system',
        });
      }
    }

    items.sort((a, b) => {
      if (a.unreadByAdmin !== b.unreadByAdmin) return a.unreadByAdmin ? -1 : 1;
      return (b.lastActivityMs || 0) - (a.lastActivityMs || 0);
    });

    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (chatFilter === 'UNREAD' && !item.unreadByAdmin) return false;
      if (chatFilter === 'SIGNUPS' && !item.isNewSignup) return false;
      if (!q) return true;
      return (
        item.user.learnerName.toLowerCase().includes(q) ||
        item.user.email.toLowerCase().includes(q) ||
        (item.thread?.lastMessageText || '').toLowerCase().includes(q)
      );
    });
  }, [users, threads, search, chatFilter]);

  useEffect(() => {
    if (tab !== 'messages') return;
    if (!activeChatUid && chatDirectory.length > 0) {
      setActiveChatUid(chatDirectory[0].user.uid);
    }
  }, [tab, activeChatUid, chatDirectory]);

  useEffect(() => {
    if (!authorized || tab !== 'messages' || !activeChatUid) {
      setChatMessages([]);
      return;
    }
    setChatLoading(true);
    setChatError('');
    const unsub = subscribeSupportMessages(
      activeChatUid,
      (msgs) => {
        setChatMessages(msgs);
        setChatLoading(false);
      },
      (err) => {
        setChatLoading(false);
        setChatError(err instanceof Error ? err.message : 'Could not load conversation.');
      }
    );

    return () => unsub();
  }, [authorized, tab, activeChatUid]);

  const activeThreadUnread = useMemo(
    () => Boolean(threads.find((t) => t.uid === activeChatUid)?.unreadByAdmin),
    [threads, activeChatUid]
  );

  useEffect(() => {
    if (!authorized || tab !== 'messages' || !activeChatUid || !activeThreadUnread) return;
    void markSupportThreadRead(activeChatUid, 'admin');
    setThreads((prev) =>
      prev.map((t) => (t.uid === activeChatUid ? { ...t, unreadByAdmin: false } : t))
    );
  }, [authorized, tab, activeChatUid, activeThreadUnread]);

  const activeChatEntry = useMemo(
    () =>
      chatDirectory.find((c) => c.user.uid === activeChatUid) ||
      (users.find((u) => u.uid === activeChatUid)
        ? {
            user: users.find((u) => u.uid === activeChatUid)!,
            thread: threads.find((t) => t.uid === activeChatUid),
            lastActivityMs: 0,
            unreadByAdmin: false,
            isNewSignup: false,
          }
        : undefined),
    [chatDirectory, users, threads, activeChatUid]
  );

  const openLearnerChat = (uid: string) => {
    setActiveChatUid(uid);
    setChatFilter('ALL');
    setSearch('');
    setTab('messages');
  };

  const handleSendAdminMessage = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!activeChatEntry || !chatDraft.trim() || chatSending) return;
    const textToSend = chatDraft.trim();
    setChatSending(true);
    setChatError('');
    try {
      await sendSupportMessage({
        targetUid: activeChatEntry.user.uid,
        targetEmail: activeChatEntry.user.email,
        targetName: activeChatEntry.user.learnerName,
        targetPhone: activeChatEntry.user.phoneNumber,
        senderUid: currentUid || activeChatEntry.user.uid,
        senderName: 'Qazaqsha Team',
        senderRole: 'admin',
        text: textToSend,
      });
      setChatDraft('');
      setThreads((prev) => {
        const exists = prev.some((t) => t.uid === activeChatEntry.user.uid);
        if (!exists) {
          return [
            {
              uid: activeChatEntry.user.uid,
              email: activeChatEntry.user.email,
              learnerName: activeChatEntry.user.learnerName,
              phoneNumber: activeChatEntry.user.phoneNumber,
              signupNotice: `Learner account: ${activeChatEntry.user.learnerName} (${activeChatEntry.user.email})`,
              lastMessageText: textToSend,
              lastSenderRole: 'admin',
              unreadByAdmin: false,
              unreadByUser: true,
              messageCount: 1,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            },
            ...prev,
          ];
        }
        return prev.map((t) =>
          t.uid === activeChatEntry.user.uid
            ? {
                ...t,
                lastMessageText: textToSend,
                lastSenderRole: 'admin',
                unreadByAdmin: false,
                unreadByUser: true,
                messageCount: t.messageCount + 1,
                updatedAtMs: Date.now(),
              }
            : t
        );
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setChatSending(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    setSettingsSavedMsg('');
    setError('');
    try {
      await savePaymentSettings(paymentSettings);
      setSettingsSavedMsg('Direct payout details saved. Learners see them immediately in checkout.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save payout settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleReviewPayment = async (
    req: PaymentRequest,
    decision: 'approved' | 'rejected' | 'blocked'
  ) => {
    setPaymentActionId(req.id);
    setError('');
    try {
      const updated = await reviewPaymentRequestAdmin({ request: req, decision });
      setPaymentRequests((prev) =>
        prev.map((item) =>
          item.id === req.id ? { ...item, status: decision, updatedAtMs: Date.now() } : item
        )
      );
      if (decision === 'approved' || decision === 'blocked') {
        const applyPatch = (u: AdminUserSummary): AdminUserSummary => ({
          ...u,
          membershipTier: updated.membershipTier ?? u.membershipTier,
          isBlocked: updated.isBlocked ?? u.isBlocked,
          blockedReason: updated.blockedReason ?? u.blockedReason,
          unlockedLevels: updated.unlockedLevels ?? u.unlockedLevels,
          unlockedCertificates: updated.unlockedCertificates ?? u.unlockedCertificates,
        });
        setUsers((prev) => prev.map((u) => (u.uid === req.uid ? applyPatch(u) : u)));
        setSelectedUser((prev) => (prev && prev.uid === req.uid ? applyPatch(prev) : prev));
        if (currentUid && req.uid === currentUid) {
          onSelfAccessUpdated?.();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update payment confirmation.');
    } finally {
      setPaymentActionId(null);
    }
  };

  const handleUnblockPaymentUser = async (req: PaymentRequest) => {
    setPaymentActionId(req.id);
    setError('');
    try {
      await unblockPaymentUserAdmin(req);
      setPaymentRequests((prev) =>
        prev.map((item) =>
          item.id === req.id
            ? {
                ...item,
                status: 'pending',
                adminNote: 'Account unblocked by administrator. Payment awaiting re-review.',
                updatedAtMs: Date.now(),
              }
            : item
        )
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === req.uid ? { ...u, isBlocked: false, blockedReason: '' } : u
        )
      );
      setSelectedUser((prev) =>
        prev && prev.uid === req.uid ? { ...prev, isBlocked: false, blockedReason: '' } : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unblock user.');
    } finally {
      setPaymentActionId(null);
    }
  };

  const applyAdminUserPatch = async (
    targetUser: AdminUserSummary,
    patch: {
      membershipTier: MembershipTier;
      unlockedLevels: LevelCode[];
      unlockedCertificates: LevelCode[];
      isBlocked: boolean;
      blockedReason?: string;
      emailVerified?: boolean;
    }
  ) => {
    setEntitlementSaving(true);
    setError('');
    try {
      await updateUserAccessAdmin(targetUser.uid, patch, {
        email: targetUser.email,
        learnerName: targetUser.learnerName,
        phoneNumber: targetUser.phoneNumber,
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, ...patch } : u))
      );
      setSelectedUser((prev) =>
        prev && prev.uid === targetUser.uid ? { ...prev, ...patch } : prev
      );
      if (upgradeTargetUid === targetUser.uid) {
        setUpgradeTier(patch.membershipTier);
        setUpgradeLevels(patch.unlockedLevels);
        setUpgradeCerts(patch.unlockedCertificates);
      }
      if (currentUid && targetUser.uid === currentUid) {
        onSelfAccessUpdated?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update user access.');
    } finally {
      setEntitlementSaving(false);
    }
  };

  const handleToggleUserVerified = async (
    targetUser: AdminUserSummary,
    nextVerified: boolean
  ) => {
    await applyAdminUserPatch(targetUser, {
      membershipTier: targetUser.membershipTier,
      unlockedLevels: targetUser.unlockedLevels,
      unlockedCertificates: targetUser.unlockedCertificates,
      isBlocked: targetUser.isBlocked,
      blockedReason: targetUser.blockedReason,
      emailVerified: nextVerified,
    });
    if (nextVerified) {
      void sendSupportMessage({
        targetUid: targetUser.uid,
        targetEmail: targetUser.email,
        targetName: targetUser.displayName || targetUser.learnerName,
        targetPhone: targetUser.phoneNumber,
        senderUid: currentUid || targetUser.uid,
        senderName: 'Qazaqsha Team',
        senderRole: 'admin',
        text: `Profile marked as verified by Qazaqsha Team for ${targetUser.displayName || targetUser.learnerName} (${targetUser.email}).`,
      }).catch(() => undefined);
    }
  };

  const handleToggleUserEntitlement = async (
    targetUser: AdminUserSummary,
    kind: 'level' | 'certificate',
    lvl: LevelCode
  ) => {
    const nextLevels =
      kind === 'level'
        ? targetUser.unlockedLevels.includes(lvl)
          ? targetUser.unlockedLevels.filter((x) => x !== lvl)
          : [...targetUser.unlockedLevels, lvl]
        : targetUser.unlockedLevels;
    const nextCerts =
      kind === 'certificate'
        ? targetUser.unlockedCertificates.includes(lvl)
          ? targetUser.unlockedCertificates.filter((x) => x !== lvl)
          : [...targetUser.unlockedCertificates, lvl]
        : targetUser.unlockedCertificates;

    const nextTier: MembershipTier =
      targetUser.membershipTier === 'plus' || targetUser.membershipTier === 'pro'
        ? targetUser.membershipTier
        : nextLevels.length > 0
        ? 'go'
        : 'free';

    await applyAdminUserPatch(targetUser, {
      membershipTier: nextTier,
      unlockedLevels: nextLevels,
      unlockedCertificates: nextCerts,
      isBlocked: targetUser.isBlocked,
      blockedReason: targetUser.blockedReason,
    });
  };

  const handleSetUserTier = async (targetUser: AdminUserSummary, nextTier: MembershipTier) => {
    const nextLevels =
      nextTier === 'plus' || nextTier === 'pro'
        ? [...ALL_LEVELS]
        : nextTier === 'free'
        ? []
        : targetUser.unlockedLevels.length > 0
        ? targetUser.unlockedLevels
        : [targetUser.level || 'A1'];
    const nextCerts =
      nextTier === 'plus' || nextTier === 'pro'
        ? [...ALL_LEVELS]
        : nextTier === 'free'
        ? []
        : targetUser.unlockedCertificates;
    await applyAdminUserPatch(targetUser, {
      membershipTier: nextTier,
      unlockedLevels: nextLevels,
      unlockedCertificates: nextCerts,
      isBlocked: targetUser.isBlocked,
      blockedReason: targetUser.blockedReason,
    });
  };

  const handleSelectUpgradeTierPreset = (tier: MembershipTier) => {
    setUpgradeTier(tier);
    setUpgradeNotice('');
    if (tier === 'plus' || tier === 'pro') {
      setUpgradeLevels([...ALL_LEVELS]);
      setUpgradeCerts([...ALL_LEVELS]);
    } else if (tier === 'free') {
      setUpgradeLevels([]);
      setUpgradeCerts([]);
    } else {
      setUpgradeLevels((prev) => (prev.length > 0 ? prev : ['A1']));
    }
  };

  const handleApplyDirectUpgrade = async () => {
    const target = users.find((u) => u.uid === upgradeTargetUid);
    if (!target) return;
    setUpgradeNotice('');
    await applyAdminUserPatch(target, {
      membershipTier: upgradeTier,
      unlockedLevels: upgradeLevels,
      unlockedCertificates: upgradeCerts,
      isBlocked: false,
      blockedReason: '',
    });
    setUpgradeNotice(
      `Updated ${target.learnerName} (${target.email}) to ${upgradeTier.toUpperCase()} · ${
        upgradeLevels.length > 0 ? `Levels: ${upgradeLevels.join(', ')}` : 'Free Module 1 only'
      }.`
    );
  };

  const handleToggleUserBlock = async (targetUser: AdminUserSummary, nextBlocked: boolean) => {
    const reason = nextBlocked
      ? blockReasonDraft.trim() || 'Access suspended by administrator.'
      : '';
    await applyAdminUserPatch(targetUser, {
      membershipTier: nextBlocked ? 'free' : targetUser.membershipTier,
      unlockedLevels: nextBlocked ? [] : targetUser.unlockedLevels,
      unlockedCertificates: nextBlocked ? [] : targetUser.unlockedCertificates,
      isBlocked: nextBlocked,
      blockedReason: reason,
    });
  };

  const kpis = useMemo(() => {
    const totalLessons = users.reduce((s, u) => s + u.completedLessonsCount, 0);
    const totalLogins = logs.length;
    const totalFeedback = users.reduce((s, u) => s + u.feedbackCount, 0);
    const ratedUsers = users.filter((u) => u.feedbackCount > 0 && u.avgHelpfulness > 0);
    const avgHelp =
      ratedUsers.length > 0
        ? (
            ratedUsers.reduce((s, u) => s + u.avgHelpfulness * u.feedbackCount, 0) /
            Math.max(
              1,
              ratedUsers.reduce((s, u) => s + u.feedbackCount, 0)
            )
          ).toFixed(2)
        : '—';
    return { totalLessons, totalLogins, totalFeedback, avgHelp };
  }, [users, logs]);

  if (!authorized) {
    return (
      <div className="rounded-xl bg-white border border-rose-200 p-8 max-w-xl mx-auto text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
        <h1 className="text-xl font-bold text-[#0F2447]">Admin Access Restricted</h1>
        <p className="text-sm text-slate-600">
          This centralized learner directory is reserved exclusively for the verified Qazaqsha administrator account.
        </p>
        {!userEmail && onOpenAuth && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
          >
            Sign In as Administrator
          </button>
        )}
      </div>
    );
  }

  const exportUsersCsv = () => {
    const headers = [
      'uid',
      'displayName',
      'email',
      'emailVerified',
      'accountStatus',
      'membershipTier',
      'unlockedLevels',
      'completedLevels',
      'phoneNumber',
      'level',
      'dailyGoalMinutes',
      'streak',
      'minutesToday',
      'totalMinutes',
      'completedLessons',
      'learnedWords',
      'exploredLetters',
      'completedGrammar',
      'completedConversations',
      'quizCount',
      'quizAvgAccuracy',
      'feedbackCount',
      'avgHelpfulness',
      'loginCount',
      'lastEventType',
      'createdAt',
      'lastLoginAt',
    ];
    const lines = [
      headers.join(','),
      ...users.map((u) =>
        [
          u.uid,
          u.displayName,
          u.email,
          u.emailVerified ? 'verified' : 'unverified',
          u.accountStatus,
          u.membershipTier,
          u.unlockedLevels.join('|'),
          u.completedLevels.join('|'),
          u.phoneNumber || '',
          u.level,
          u.dailyGoalMinutes,
          u.streak,
          u.minutesToday,
          u.totalMinutes,
          u.completedLessonsCount,
          u.learnedWordsCount,
          u.exploredLettersCount,
          u.completedGrammarCount,
          u.completedConversationsCount,
          u.quizCount,
          u.quizAvgAccuracy,
          u.feedbackCount,
          u.avgHelpfulness,
          u.loginCount,
          u.lastEventType,
          formatMs(u.createdAtMs),
          formatMs(u.lastLoginAtMs),
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];
    downloadBlob(
      `qazaqsha-users-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8',
      lines.join('\n')
    );
  };

  const exportFullJson = () => {
    downloadBlob(
      `qazaqsha-admin-export-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8',
      JSON.stringify({ exportedAt: new Date().toISOString(), users, authLogs: logs }, null, 2)
    );
  };

  return (
    <div className="space-y-7 pb-14">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#0F2447] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-teal-300">
            <QazaqshaLogo size="sm" variant="light" />
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Console · {userEmail}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display">
            Centralized Learner &amp; Login Directory
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Every Gmail signup (including pending Gmail confirmations), login event, lesson milestone, quiz accuracy score, and question helpfulness rating collected in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEmailBrandingOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] border border-[#9B7845]/70 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <MailCheck className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>Email Branding</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setReconcileSummary(null);
              setReconcileError('');
              setReconcileModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#9B7845] hover:bg-[#846438] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>
              Reconcile Users{orphanedUsers.length > 0 ? ` (${orphanedUsers.length})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={exportUsersCsv}
            disabled={users.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#0F2447] text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={exportFullJson}
            disabled={users.length === 0 && logs.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white text-[#0F2447] hover:bg-slate-100 text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON Backup</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="break-all">{error}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadData()}
              className="font-bold text-[#173F35] underline cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  void navigator.clipboard.writeText(error).catch(() => undefined);
                }
              }}
              className="font-semibold text-rose-800 underline cursor-pointer"
            >
              Copy Error
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D8C]">
            <Users className="w-4 h-4" />
            <span>Registered Learners</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">{users.length}</div>
          <div className="text-xs text-slate-500 tabular-nums">
            {users.filter((u) => u.emailVerified).length} verified · {users.filter((u) => !u.emailVerified).length} pending
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
            <Activity className="w-4 h-4" />
            <span>Signup &amp; Login Events</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">{kpis.totalLogins}</div>
          <div className="text-xs text-slate-500">Captured across sessions</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <BookOpen className="w-4 h-4" />
            <span>Lessons Completed</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">{kpis.totalLessons}</div>
          <div className="text-xs text-slate-500">Total across all learners</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <Star className="w-4 h-4" />
            <span>Question Helpfulness</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">
            {kpis.avgHelp}
            {kpis.avgHelp !== '—' && <span className="text-sm font-medium text-slate-400"> / 4</span>}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">{kpis.totalFeedback} ratings saved</div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 bg-slate-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'users' ? 'bg-white text-[#0F2447] shadow-xs' : 'text-slate-600'
            }`}
          >
            All Users ({filteredUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('messages')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'messages' ? 'bg-white text-[#0F2447] shadow-xs' : 'text-slate-600'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
            <span>
              Message Box
              {unreadMessagesCount > 0 ? ` (${unreadMessagesCount} new)` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'logs' ? 'bg-white text-[#0F2447] shadow-xs' : 'text-slate-600'
            }`}
          >
            Signup &amp; Login Feed ({filteredLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'payments' ? 'bg-white text-[#0F2447] shadow-xs' : 'text-slate-600'
            }`}
          >
            Payments &amp; Payout Setup
            {pendingPaymentsCount > 0 ? ` (${pendingPaymentsCount} pending)` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('instagram')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'instagram' ? 'bg-white text-[#173F35] shadow-xs' : 'text-slate-600'
            }`}
          >
            <InstagramGlyph className="w-3.5 h-3.5 text-[#9B7845]" />
            <span>Daily Instagram Posts</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cultural_calendar')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'cultural_calendar' ? 'bg-white text-[#173F35] shadow-xs' : 'text-slate-600'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-[#9B7845]" />
            <span>Cultural Calendar &amp; Celebrations</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('presentation')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'presentation' ? 'bg-[#173F35] text-[#E7D8BE] shadow-xs' : 'text-slate-600'
            }`}
          >
            <Presentation className="w-3.5 h-3.5 text-[#C4A063]" />
            <span>Pitch Deck</span>
          </button>
        </div>

        {tab !== 'cultural_calendar' && tab !== 'presentation' && (
        <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'payments'
                  ? 'Search learner, payer, or reference...'
                  : tab === 'messages'
                  ? 'Search learner or message...'
                  : tab === 'instagram'
                  ? 'Search Kazakh phrase, topic, or caption...'
                  : 'Search name, email, or device...'
              }
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {tab === 'users' ? (
            <>
              <select
                value={membershipFilter}
                onChange={(e) => setMembershipFilter(e.target.value as 'ALL' | MembershipTier)}
                aria-label="Filter by membership plan"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Plans</option>
                <option value="free">Free</option>
                <option value="go">Go</option>
                <option value="plus">Plus</option>
                <option value="pro">Pro</option>
              </select>
              <select
                value={verificationFilter}
                onChange={(e) =>
                  setVerificationFilter(e.target.value as 'ALL' | 'verified' | 'unverified')
                }
                aria-label="Filter by verification status"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Verification</option>
                <option value="verified">Verified</option>
                <option value="unverified">Unverified</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'active' | 'suspended')}
                aria-label="Filter by account status"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as 'ALL' | LevelCode)}
                aria-label="Filter by level"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Levels</option>
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
                <option value="B2">B2</option>
                <option value="C1">C1</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'newest' | 'oldest' | 'recentLogin' | 'progress')
                }
                aria-label="Sort learners"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="newest">Registered: Newest</option>
                <option value="oldest">Registered: Oldest</option>
                <option value="recentLogin">Last Login: Recent</option>
                <option value="progress">Progress: Highest</option>
              </select>
            </>
          ) : tab === 'messages' ? (
            <select
              value={chatFilter}
              onChange={(e) => setChatFilter(e.target.value as 'ALL' | 'UNREAD' | 'SIGNUPS')}
              aria-label="Filter inbox threads"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Learners ({users.length})</option>
              <option value="UNREAD">Unread Only ({unreadMessagesCount})</option>
              <option value="SIGNUPS">New Signups</option>
            </select>
          ) : tab === 'logs' ? (
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as 'ALL' | 'signup' | 'login')}
              aria-label="Filter by event type"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Events</option>
              <option value="signup">Signups Only</option>
              <option value="login">Logins Only</option>
            </select>
          ) : tab === 'instagram' ? (
            <>
              <select
                value={igFormatFilter}
                onChange={(e) => setIgFormatFilter(e.target.value as 'ALL' | IgPostFormat)}
                aria-label="Filter by Instagram post format"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Formats</option>
                <option value="Carousel">Carousel</option>
                <option value="Reel">Reel</option>
                <option value="Single Post">Single Post</option>
              </select>
              <select
                value={igStatusFilter}
                onChange={(e) => setIgStatusFilter(e.target.value as 'ALL' | 'pending' | 'posted')}
                aria-label="Filter by Instagram posted status"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="ALL">All Posts</option>
                <option value="pending">Ready to Post</option>
                <option value="posted">Posted</option>
              </select>
            </>
          ) : (
            <select
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value as 'ALL' | PaymentStatus)}
              aria-label="Filter by payment status"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="blocked">Blocked</option>
            </select>
          )}
        </div>
        )}
      </div>

      {/* Main Data View */}
      {tab === 'users' ? (
        <div className="space-y-6">
          {/* Direct Plan Upgrade Console (Admin Right for Any Learner or Own Account) */}
          {users.length > 0 && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700">
                    <Crown className="w-4 h-4" />
                    <span>Direct Plan Upgrade &amp; Access Grant</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0F2447]">
                    Upgrade Yourself or Any Learner Immediately
                  </h2>
                  <p className="text-xs text-slate-500">
                    Assign FREE, GO, PLUS, or PRO access directly—no Kaspi transfer request needed. Changes sync to the account right away.
                  </p>
                </div>

                {currentUid && users.some((u) => u.uid === currentUid) && (
                  <button
                    type="button"
                    onClick={() => {
                      const selfUser = users.find((u) => u.uid === currentUid);
                      if (selfUser) syncUpgradeDraftForUser(selfUser);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Select My Admin Account</span>
                  </button>
                )}
              </div>

              {upgradeNotice && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span>{upgradeNotice}</span>
                </div>
              )}

              <div className="grid lg:grid-cols-12 gap-4 items-end text-xs">
                <div className="lg:col-span-5 space-y-1.5">
                  <label className="font-semibold text-slate-700 block">
                    Target Account
                  </label>
                  <select
                    value={upgradeTargetUid}
                    onChange={(e) => {
                      const picked = users.find((u) => u.uid === e.target.value);
                      if (picked) syncUpgradeDraftForUser(picked);
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.learnerName} ({u.email}) — {u.membershipTier.toUpperCase()}
                        {currentUid && u.uid === currentUid ? ' [You · Admin]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-4 space-y-1.5">
                  <div className="font-semibold text-slate-700">Membership Tier</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['free', 'go', 'plus', 'pro'] as const).map((tierOption) => {
                      const active = upgradeTier === tierOption;
                      return (
                        <button
                          key={tierOption}
                          type="button"
                          onClick={() => handleSelectUpgradeTierPreset(tierOption)}
                          className={`py-2.5 rounded-lg border text-xs font-bold uppercase cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0F2447] border-[#0F2447] text-white'
                              : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {tierOption}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <button
                    type="button"
                    disabled={entitlementSaving || !upgradeTargetUid}
                    onClick={() => void handleApplyDirectUpgrade()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    <span>{entitlementSaving ? 'Applying...' : 'Apply Plan Upgrade'}</span>
                  </button>
                </div>
              </div>

              {/* Granular Levels & Certificates Checklists */}
              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-700">Unlocked Course Levels</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_LEVELS.map((lvl) => {
                      const checked = upgradeLevels.includes(lvl);
                      return (
                        <button
                          key={`direct-lvl-${lvl}`}
                          type="button"
                          onClick={() =>
                            setUpgradeLevels((prev) =>
                              prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl]
                            )
                          }
                          className={`px-3 py-1.5 rounded-md border font-bold cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-700">Unlocked Certificates</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_LEVELS.map((lvl) => {
                      const checked = upgradeCerts.includes(lvl);
                      return (
                        <button
                          key={`direct-cert-${lvl}`}
                          type="button"
                          onClick={() =>
                            setUpgradeCerts((prev) =>
                              prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl]
                            )
                          }
                          className={`px-3 py-1.5 rounded-md border font-bold cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#0F2447] border-[#0F2447] text-white'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {lvl} Cert
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {orphanedUsers.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-amber-700" />
                  <span>
                    {orphanedUsers.length} registered account{orphanedUsers.length === 1 ? '' : 's'} detected in activity/chat/payment logs without a user profile document
                  </span>
                </div>
                <p className="text-amber-800">
                  Safely create their missing profile records using their Firebase UIDs without overwriting existing data.
                </p>
              </div>
              <button
                type="button"
                disabled={reconciling}
                onClick={() => void handleRunReconciliation(orphanedUsers)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>
                  {reconciling
                    ? 'Reconciling...'
                    : `Reconcile Missing Profiles (${orphanedUsers.length})`}
                </span>
              </button>
            </div>
          )}

          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3.5 px-4">Student Name &amp; Email</th>
                  <th className="py-3.5 px-3">Verification</th>
                  <th className="py-3.5 px-3">Registration Date</th>
                  <th className="py-3.5 px-3">Membership &amp; Levels</th>
                  <th className="py-3.5 px-3">Account Status</th>
                  <th className="py-3.5 px-3">Last Login</th>
                  <th className="py-3.5 px-3">Learning Progress</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Loading centralized learner database...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500 space-y-2">
                      <div>No matching student records found.</div>
                      {(search ||
                        levelFilter !== 'ALL' ||
                        membershipFilter !== 'ALL' ||
                        verificationFilter !== 'ALL' ||
                        statusFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setLevelFilter('ALL');
                            setMembershipFilter('ALL');
                            setVerificationFilter('ALL');
                            setStatusFilter('ALL');
                          }}
                          className="text-xs font-semibold text-[#173F35] underline cursor-pointer"
                        >
                          Clear all filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => (
                    <tr
                      key={u.uid}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        u.isBlocked ? 'bg-rose-50/50' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#0F2447] flex items-center gap-2">
                          <span>{u.displayName || u.learnerName}</span>
                          {currentUid && u.uid === currentUid && (
                            <span className="text-[10px] font-bold text-teal-700 font-mono-data">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-slate-600 font-mono-data text-[11px]">{u.email}</div>
                        <div className="text-slate-400 font-mono-data text-[10px] truncate max-w-[200px]">
                          UID: {u.uid}
                        </div>
                        {u.phoneNumber && (
                          <div className="text-teal-700 font-mono-data text-[11px]">
                            {u.phoneNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            u.emailVerified
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {u.emailVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        {formatMs(u.createdAtMs)}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Change plan for ${u.email}`}
                            value={u.membershipTier}
                            disabled={entitlementSaving}
                            onChange={(e) =>
                              void handleSetUserTier(u, e.target.value as MembershipTier)
                            }
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono-data font-bold text-[#0F2447] text-[11px] uppercase cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                          >
                            <option value="free">FREE</option>
                            <option value="go">GO</option>
                            <option value="plus">PLUS</option>
                            <option value="pro">PRO</option>
                          </select>
                          <span className="font-mono-data font-semibold text-slate-600">
                            {u.level}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {u.unlockedLevels.length > 0
                            ? `Unlocked: ${u.unlockedLevels.join(', ')}`
                            : 'Module 1 Free'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            u.accountStatus === 'suspended'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {u.accountStatus === 'suspended' ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        <div>{formatMs(u.lastLoginAtMs)}</div>
                        <div className="text-[10px] text-slate-400">
                          {u.loginCount}x · {u.lastEventType}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 tabular-nums">
                        <div className="font-semibold text-[#0F2447]">
                          {u.completedLessonsCount} / 50 modules
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {u.completedLevels.length > 0
                            ? `Done: ${u.completedLevels.join(', ')}`
                            : 'Levels in progress'}{' '}
                          · {u.learnedWordsCount} words
                          {u.quizCount > 0 ? ` · ${u.quizAvgAccuracy}% quiz` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!u.emailVerified && (
                            <button
                              type="button"
                              disabled={entitlementSaving}
                              onClick={() => void handleToggleUserVerified(u, true)}
                              title={`Mark ${u.displayName || u.learnerName} as verified`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <MailCheck className="w-3.5 h-3.5" />
                              <span>Verify</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openLearnerChat(u.uid)}
                            title={`Chat with ${u.displayName || u.learnerName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-teal-200 bg-teal-50 text-teal-800 font-semibold hover:bg-teal-100 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                          {!(currentUid && u.uid === currentUid) && (
                            <button
                              type="button"
                              disabled={entitlementSaving}
                              onClick={() => void handleToggleUserBlock(u, !u.isBlocked)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                                u.isBlocked
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              }`}
                            >
                              {u.isBlocked ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Ban className="w-3.5 h-3.5" />
                              )}
                              <span>{u.isBlocked ? 'Activate' : 'Suspend'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void openInspector(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-[#1E4D8C] font-semibold hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            <span>Inspect</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {filteredUsers.length > PAGE_SIZE && (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="tabular-nums">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredUsers.length)} of {filteredUsers.length}{' '}
                students
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-semibold"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="font-mono-data font-semibold tabular-nums">
                  Page {safePage} / {totalUserPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalUserPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalUserPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-semibold"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      ) : tab === 'messages' ? (
        <div className="space-y-4">
          {/* Recent Signup Updates Strip */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <UserPlus className="w-4 h-4 text-teal-600 shrink-0" />
              <div>
                <span className="font-bold text-[#0F2447]">Admin Message Box &amp; Signup Updates</span>{' '}
                <span className="text-slate-500">
                  — Every learner who signs up gets a dedicated chat thread automatically. Send updates, answer questions, or unblock accounts.
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-teal-700 tabular-nums">
              {threads.filter((t) => t.unreadByAdmin).length} unread · {users.length} learners
            </span>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden grid lg:grid-cols-12 min-h-[540px]">
            {/* Left Thread Sidebar */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[600px]">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-[#0F2447]">
                <span className="inline-flex items-center gap-1.5">
                  <Inbox className="w-4 h-4 text-teal-600" />
                  <span>All Signups &amp; Chats ({chatDirectory.length})</span>
                </span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {chatDirectory.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No matching learners in inbox yet.
                  </div>
                ) : (
                  chatDirectory.map(({ user: u, thread, lastActivityMs, unreadByAdmin, isNewSignup }) => {
                    const selected = activeChatUid === u.uid;
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => setActiveChatUid(u.uid)}
                        className={`w-full text-left px-4 py-3.5 space-y-1 transition-colors cursor-pointer ${
                          selected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {unreadByAdmin && (
                              <span
                                className="w-2 h-2 rounded-full bg-teal-600 shrink-0"
                                title="Unread update or inquiry"
                              />
                            )}
                            <span className="font-bold text-[#0F2447] truncate">
                              {u.learnerName}
                            </span>
                            {u.isBlocked && (
                              <span className="text-[10px] font-bold text-rose-700 font-mono-data shrink-0">
                                BLOCKED
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                            {lastActivityMs
                              ? new Date(lastActivityMs).toLocaleDateString()
                              : 'New'}
                          </span>
                        </div>

                        <div className="text-[11px] font-mono-data text-slate-500 truncate">
                          {u.email}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <p
                            className={`truncate ${
                              unreadByAdmin ? 'font-semibold text-[#0F2447]' : 'text-slate-600'
                            }`}
                          >
                            {thread?.lastMessageText ||
                              (isNewSignup
                                ? `Signed up (${u.emailVerified ? 'Verified' : 'Pending Gmail'}) — click to message`
                                : 'Click to start chatting with learner')}
                          </p>
                          <span
                            className={`text-[10px] font-bold uppercase shrink-0 ${
                              u.emailVerified ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {u.emailVerified ? u.membershipTier : 'Pending'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Active Conversation Pane */}
            <div className="lg:col-span-8 flex flex-col max-h-[600px]">
              {!activeChatEntry ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-500 space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300" />
                  <p>Select a learner on the left to view their signup record and chat live.</p>
                </div>
              ) : (
                <>
                  {/* Conversation Header */}
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0F2447]">
                          {activeChatEntry.user.learnerName}
                        </h3>
                        <span className="text-[10px] font-mono-data font-bold uppercase text-[#1E4D8C]">
                          {activeChatEntry.user.membershipTier} · {activeChatEntry.user.level}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            activeChatEntry.user.emailVerified ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {activeChatEntry.user.emailVerified
                            ? 'Gmail Verified'
                            : 'Pending Gmail Confirmation'}
                        </span>
                        {activeChatEntry.user.isBlocked && (
                          <span className="text-[10px] font-extrabold text-rose-700 uppercase font-mono-data">
                            Blocked
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono-data text-slate-500 truncate">
                        {activeChatEntry.user.email}
                        {activeChatEntry.user.phoneNumber
                          ? ` · ${activeChatEntry.user.phoneNumber}`
                          : ''}
                        {activeChatEntry.user.createdAtMs
                          ? ` · Joined ${formatMs(activeChatEntry.user.createdAtMs)}`
                          : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      {!(currentUid && activeChatEntry.user.uid === currentUid) && (
                        <button
                          type="button"
                          disabled={entitlementSaving}
                          onClick={() =>
                            void handleToggleUserBlock(
                              activeChatEntry.user,
                              !activeChatEntry.user.isBlocked
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer disabled:opacity-50 ${
                            activeChatEntry.user.isBlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {activeChatEntry.user.isBlocked ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Ban className="w-3.5 h-3.5" />
                          )}
                          <span>{activeChatEntry.user.isBlocked ? 'Unblock' : 'Block'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void openInspector(activeChatEntry.user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-[#1E4D8C] font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        <span>Inspect Profile</span>
                      </button>
                    </div>
                  </div>

                  {/* Message Feed */}
                  <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8FAFC]">
                    {/* Automatic Signup Record Banner */}
                    <div className="rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-[#0F2447]">Signup Update:</strong>{' '}
                        {activeChatEntry.thread?.signupNotice ||
                          `${activeChatEntry.user.learnerName} (${activeChatEntry.user.email}) registered on Qazaqsha.`}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {activeChatEntry.user.createdAtMs
                          ? formatMs(activeChatEntry.user.createdAtMs)
                          : 'Recorded'}
                      </span>
                    </div>

                    {chatLoading ? (
                      <div className="py-8 text-center text-xs text-slate-500">
                        Loading messages...
                      </div>
                    ) : chatMessages.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500">
                        No messages exchanged yet. Send an update or welcome message below—the learner will see it in their Qazaqsha chat box.
                      </div>
                    ) : (
                      chatMessages.map((m) => {
                        const isAdminMsg = m.senderRole === 'admin';
                        const isSystemMsg = m.senderRole === 'system';
                        if (isSystemMsg) {
                          return (
                            <div
                              key={m.id}
                              className="mx-auto max-w-md rounded-lg bg-teal-50/70 border border-teal-200 px-3.5 py-2 text-center text-[11px] text-teal-900"
                            >
                              <div className="font-semibold">{m.text}</div>
                              <div className="text-[10px] text-teal-700 mt-0.5 tabular-nums">
                                {formatMs(m.createdAtMs)}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                                isAdminMsg
                                  ? 'bg-[#0F2447] text-white'
                                  : 'bg-white border border-slate-200 text-slate-800'
                              }`}
                            >
                              <div
                                className={`text-[10px] font-semibold mb-1 ${
                                  isAdminMsg ? 'text-teal-300' : 'text-[#1E4D8C]'
                                }`}
                              >
                                {isAdminMsg ? 'You (Qazaqsha Admin)' : m.senderName}
                              </div>
                              <div className="whitespace-pre-wrap break-words">{m.text}</div>
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                              {formatMs(m.createdAtMs)}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Quick Replies + Composer */}
                  <div className="p-4 border-t border-slate-200 bg-white space-y-2.5">
                    {chatError && (
                      <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                        {chatError}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setChatDraft(
                            `Сәлем, ${activeChatEntry.user.learnerName}! Welcome to Qazaqsha. Reply here anytime if you have questions about lessons, Kaspi enrollment, or certificates.`
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                      >
                        + Welcome update
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChatDraft(
                            `We received your Kaspi payment confirmation (${
                              paymentSettings.kaspiPhoneOrLink || '+77071318456'
                            }) and unlocked your access. Refresh your page to start learning!`
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                      >
                        + Payment unlocked update
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChatDraft(
                            `Reminder: Please verify your Gmail confirmation link so you can reply here, sync progress, and enroll in full courses.`
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                      >
                        + Gmail verify reminder
                      </button>
                    </div>

                    <form onSubmit={handleSendAdminMessage} className="flex gap-2">
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        maxLength={1500}
                        placeholder={`Send an update or reply to ${activeChatEntry.user.learnerName}...`}
                        className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <button
                        type="submit"
                        disabled={chatSending || !chatDraft.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{chatSending ? 'Sending...' : 'Send'}</span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'logs' ? (
        <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No signup or login logs recorded yet.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-1 rounded-md font-semibold uppercase tracking-wide text-[10px] ${
                      log.eventType === 'signup'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-sky-50 text-sky-800 border border-sky-200'
                    }`}
                  >
                    {log.eventType}
                  </span>
                  <div>
                    <span className="font-bold text-[#0F2447]">{log.learnerName}</span>{' '}
                    <span className="text-slate-500 font-mono-data">
                      ({log.email}
                      {log.phoneNumber ? ` · ${log.phoneNumber}` : ''})
                    </span>
                    {log.userAgentSummary && (
                      <div className="text-[11px] text-slate-400 mt-0.5">{log.userAgentSummary}</div>
                    )}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-slate-500 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{log.createdAtLabel}</span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'payments' ? (
        <div className="space-y-6">
          {/* Payment & Payout Financial Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <div className="text-xs font-semibold text-amber-700">Pending Review</div>
              <div className="text-2xl font-bold text-[#0F2447] font-mono-data tabular-nums">
                {pendingPaymentsCount}
              </div>
              <div className="text-[11px] text-slate-500">Awaiting Kaspi verification</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <div className="text-xs font-semibold text-emerald-700">Approved Transfers</div>
              <div className="text-2xl font-bold text-[#0F2447] font-mono-data tabular-nums">
                {paymentRequests.filter((r) => r.status === 'approved').length}
              </div>
              <div className="text-[11px] text-slate-500">Completed enrollments</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-1">
              <div className="text-xs font-semibold text-[#1E4D8C]">Approved Revenue</div>
              <div className="text-2xl font-bold text-[#0F2447] font-mono-data tabular-nums">
                {paymentRequests
                  .filter((r) => r.status === 'approved')
                  .reduce((sum, r) => sum + (r.amountKzt || 0), 0)
                  .toLocaleString('en-US')}{' '}
                ₸
              </div>
              <div className="text-[11px] text-slate-500">Verified direct payouts</div>
            </div>
            <div className="rounded-xl bg-[#0F2447] text-white p-4 space-y-1">
              <div className="text-xs font-semibold text-teal-300">Active Kaspi Target</div>
              <div className="text-sm font-bold font-mono-data truncate">
                {paymentSettings.kaspiPhoneOrLink || DEFAULT_PAYMENT_SETTINGS.kaspiPhoneOrLink}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                Recipient: {paymentSettings.recipientName}
              </div>
            </div>
          </div>

          {/* Direct Payout Settings Form */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-xl bg-white border border-slate-200 p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#0F2447] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-teal-600" />
                  <span>Direct Payout Settings (30,000 ₸ / Level · 5,000 ₸ / Certificate)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your Kaspi Gold phone number or Kaspi Pay link, and/or bank card or IBAN. Learners see these details immediately in checkout and transfer directly to you.
                </p>
              </div>
              <button
                type="submit"
                disabled={settingsSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{settingsSaving ? 'Saving...' : 'Save Payout Details'}</span>
              </button>
            </div>

            {settingsSavedMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{settingsSavedMsg}</span>
              </div>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Recipient Full Name</label>
                <input
                  type="text"
                  value={paymentSettings.recipientName}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, recipientName: e.target.value }))
                  }
                  placeholder="Qazaqsha Team"
                  maxLength={80}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Kaspi Gold Phone or Kaspi Pay Link
                </label>
                <input
                  type="text"
                  value={paymentSettings.kaspiPhoneOrLink}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, kaspiPhoneOrLink: e.target.value }))
                  }
                  placeholder="+7 7XX XXX XX XX or https://pay.kaspi.kz/..."
                  maxLength={160}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-data focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Bank Name (Optional)</label>
                <input
                  type="text"
                  value={paymentSettings.bankName}
                  onChange={(e) => setPaymentSettings((p) => ({ ...p, bankName: e.target.value }))}
                  placeholder="e.g., Kaspi Bank / Halyk Bank"
                  maxLength={80}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Bank Card Number or IBAN (Optional)
                </label>
                <input
                  type="text"
                  value={paymentSettings.bankCardOrIban}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, bankCardOrIban: e.target.value }))
                  }
                  placeholder="KZ... IBAN or card number"
                  maxLength={160}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-data focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Support Email</label>
                <input
                  type="email"
                  value={paymentSettings.supportEmail}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, supportEmail: e.target.value }))
                  }
                  placeholder="hello.qazaqsha@gmail.com"
                  maxLength={120}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Instagram Handle</label>
                <input
                  type="text"
                  value={paymentSettings.instagramHandle}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, instagramHandle: e.target.value }))
                  }
                  placeholder="@kz.qazaqsha"
                  maxLength={60}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                <label className="font-semibold text-slate-700 block">
                  Checkout Instructions for Learners
                </label>
                <textarea
                  rows={2}
                  value={paymentSettings.instructions}
                  onChange={(e) =>
                    setPaymentSettings((p) => ({ ...p, instructions: e.target.value }))
                  }
                  maxLength={500}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </form>

          {/* Payment Confirmations Queue */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F2447]">
                  Learner Payment Confirmations ({filteredPayments.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Verify incoming direct tenge transfers and click Approve &amp; Unlock to grant full level or certificate access immediately.
                </p>
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No payment confirmations match your filter yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredPayments.map((req) => (
                  <div
                    key={req.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs hover:bg-slate-50/70"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-bold text-[#0F2447]">
                        <span>
                          {req.itemType === 'pro'
                            ? 'PRO Membership (All Levels + AI Lab)'
                            : req.itemType === 'plus'
                            ? 'PLUS Membership (All 5 Levels + Certs)'
                            : req.itemType === 'level'
                            ? `GO · Level ${req.level} Full Access`
                            : `Level ${req.level} Official Certificate`}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {req.amountKzt.toLocaleString('en-US')} ₸
                        </span>
                        <span>·</span>
                        <span
                          className={`uppercase font-mono-data text-[11px] ${
                            req.status === 'approved'
                              ? 'text-emerald-700'
                              : req.status === 'blocked'
                              ? 'text-rose-800 font-extrabold'
                              : req.status === 'rejected'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="text-slate-600">
                        <span className="font-semibold text-slate-800">{req.learnerName}</span>{' '}
                        <span className="font-mono-data text-slate-500">
                          ({req.email}
                          {req.phoneNumber ? ` · ${req.phoneNumber}` : ''})
                        </span>
                      </div>

                      <div className="text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                        <span>Method: {req.paymentMethod}</span>
                        <span>· Sender: {req.payerName}</span>
                        <span>
                          · Ref:{' '}
                          <strong className="font-mono-data text-[#0F2447]">
                            {req.referenceCode}
                          </strong>
                        </span>
                        <span>· {formatMs(req.createdAtMs)}</span>
                      </div>

                      {req.note && (
                        <div className="rounded bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-700 italic inline-block mt-1">
                          &ldquo;{req.note}&rdquo;
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            disabled={paymentActionId === req.id}
                            onClick={() => void handleReviewPayment(req, 'approved')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <LockOpen className="w-3.5 h-3.5" />
                            <span>
                              {paymentActionId === req.id ? 'Updating...' : 'Approve & Unlock'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={paymentActionId === req.id}
                            onClick={() => void handleReviewPayment(req, 'rejected')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                          <button
                            type="button"
                            disabled={paymentActionId === req.id}
                            onClick={() => void handleReviewPayment(req, 'blocked')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Block User</span>
                          </button>
                        </>
                      ) : req.status === 'approved' ? (
                        <button
                          type="button"
                          disabled={paymentActionId === req.id}
                          onClick={() => void handleReviewPayment(req, 'blocked')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block &amp; Revoke</span>
                        </button>
                      ) : req.status === 'blocked' ? (
                        <button
                          type="button"
                          disabled={paymentActionId === req.id}
                          onClick={() => void handleUnblockPaymentUser(req)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {paymentActionId === req.id ? 'Unblocking...' : 'Unblock User'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Reviewed {formatMs(req.updatedAtMs)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'instagram' ? (
        <AdminInstagramStudio
          searchQuery={search}
          formatFilter={igFormatFilter}
          statusFilter={igStatusFilter}
        />
      ) : tab === 'cultural_calendar' ? (
        <AdminCulturalStudio />
      ) : (
        <div className="space-y-4">
          <PitchDeckPage
            embedded
            onExit={() => setTab('users')}
            onOpenFullscreenUrl={onOpenPitchDeck}
          />
        </div>
      )}

      {/* User Detail Modal / Drawer */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#0F2447]">
                    {selectedUser.displayName || selectedUser.learnerName}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      selectedUser.emailVerified
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {selectedUser.emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      selectedUser.accountStatus === 'suspended'
                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {selectedUser.accountStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono-data mt-0.5">
                  {selectedUser.email}
                  {selectedUser.phoneNumber ? ` · ${selectedUser.phoneNumber}` : ''}
                  {` · UID: ${selectedUser.uid}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close learner details"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Registered</div>
                  <div className="font-semibold text-[#0F2447] mt-0.5">
                    {formatMs(selectedUser.createdAtMs)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Last Login</div>
                  <div className="font-semibold text-[#0F2447] mt-0.5">
                    {formatMs(selectedUser.lastLoginAtMs)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Modules &amp; Words</div>
                  <div className="font-semibold text-[#0F2447] mt-0.5 tabular-nums">
                    {selectedUser.completedLessonsCount} / 50 · {selectedUser.learnedWordsCount}w
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Streak / Goal</div>
                  <div className="font-semibold text-[#0F2447] mt-0.5 tabular-nums">
                    {selectedUser.streak}d · {selectedUser.dailyGoalMinutes}m/day
                  </div>
                </div>
              </div>

              {/* Learning Progress, Completed Levels, Exam Scores & Certificate Eligibility */}
              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F2447] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#173F35]" />
                  <span>Learning Progress &amp; Exam Performance</span>
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
                    <div className="text-slate-500">Completed Levels</div>
                    <div className="font-semibold text-[#0F2447]">
                      {selectedUser.completedLevels.length > 0
                        ? selectedUser.completedLevels.join(', ')
                        : 'None completed yet'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
                    <div className="text-slate-500">Purchased / Unlocked Levels</div>
                    <div className="font-semibold text-[#0F2447]">
                      {selectedUser.unlockedLevels.length > 0
                        ? selectedUser.unlockedLevels.join(', ')
                        : 'Free tier (A1 Module 1)'}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {COURSE_LEVELS.map((lvl) => {
                    const score = selectedUser.examScores[lvl.code];
                    const hasCertAccess =
                      selectedUser.membershipTier === 'plus' ||
                      selectedUser.membershipTier === 'pro' ||
                      selectedUser.unlockedCertificates.includes(lvl.code);
                    const certEligible = typeof score === 'number' && score > 70 && hasCertAccess;
                    return (
                      <div
                        key={`exam-${lvl.code}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center space-y-0.5"
                      >
                        <div className="font-bold text-[#0F2447]">{lvl.code}</div>
                        <div className="font-mono-data text-slate-700">
                          {typeof score === 'number' ? `${score}%` : '—'}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            certEligible ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {certEligible ? 'Cert ready' : hasCertAccess ? 'Cert access' : 'Locked'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Membership Tier, Account Block & Manual Access Controls */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F2447] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-teal-600" />
                    <span>Membership Tier, Access &amp; Account Status</span>
                  </h3>
                  {entitlementSaving && (
                    <span className="text-[11px] font-semibold text-teal-700">Saving...</span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Membership Plan Tier
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {(['free', 'go', 'plus', 'pro'] as const).map((t) => {
                      const active = selectedUser.membershipTier === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          disabled={entitlementSaving}
                          onClick={() => void handleSetUserTier(selectedUser, t)}
                          className={`py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'bg-[#0F2447] border-[#0F2447] text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Full Level Access (A1 Module 1 is always free)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_LEVELS.map((lvl) => {
                      const active = selectedUser.unlockedLevels.includes(lvl);
                      return (
                        <button
                          key={`lvl-${lvl}`}
                          type="button"
                          disabled={entitlementSaving}
                          onClick={() => void handleToggleUserEntitlement(selectedUser, 'level', lvl)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                            active
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {lvl} {active ? 'Unlocked' : 'Locked'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Official Certificate Entitlements (Included automatically for PLUS / PRO)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_LEVELS.map((lvl) => {
                      const active = selectedUser.unlockedCertificates.includes(lvl);
                      return (
                        <button
                          key={`cert-${lvl}`}
                          type="button"
                          disabled={entitlementSaving}
                          onClick={() =>
                            void handleToggleUserEntitlement(selectedUser, 'certificate', lvl)
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                            active
                              ? 'bg-[#0F2447] border-[#0F2447] text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {lvl} Cert {active ? 'Unlocked' : 'Locked'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Admin Manual Verification Control */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F2447]">
                      <MailCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>
                        Profile Verification ({selectedUser.emailVerified ? 'Verified' : 'Unverified'})
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Marks the learner&apos;s Qazaqsha profile record as verified in the database.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={entitlementSaving}
                    onClick={() =>
                      void handleToggleUserVerified(selectedUser, !selectedUser.emailVerified)
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                      selectedUser.emailVerified
                        ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <MailCheck className="w-3.5 h-3.5" />
                    <span>
                      {selectedUser.emailVerified ? 'Mark Unverified' : 'Verify Learner'}
                    </span>
                  </button>
                </div>

                {/* Block / Unblock Account Control */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-900">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    <span>
                      Account Moderation ({selectedUser.isBlocked ? 'Currently Blocked' : 'Active'})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={blockReasonDraft}
                      onChange={(e) => setBlockReasonDraft(e.target.value)}
                      maxLength={300}
                      placeholder="Optional block reason shown to user..."
                      className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
                    />
                    <button
                      type="button"
                      disabled={entitlementSaving}
                      onClick={() =>
                        void handleToggleUserBlock(selectedUser, !selectedUser.isBlocked)
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                        selectedUser.isBlocked
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{selectedUser.isBlocked ? 'Unblock Account' : 'Block Account'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {detailLoading ? (
                <div className="py-6 text-center text-slate-500">
                  Loading quizzes &amp; question feedback...
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[#0F2447] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-600" />
                      <span>Quiz History ({userDetail?.quizzes.length || 0})</span>
                    </h3>
                    {userDetail && userDetail.quizzes.length > 0 ? (
                      <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                        {userDetail.quizzes.map((q, idx) => (
                          <div key={idx} className="px-3.5 py-2.5 flex justify-between gap-2">
                            <span className="font-medium text-slate-800">{q.topic}</span>
                            <span className="font-mono-data text-teal-700 font-semibold">
                              {q.score}/{q.total} · {q.date}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">No quizzes submitted yet.</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[#0F2447] flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-amber-500" />
                      <span>Question Helpfulness Feedback ({userDetail?.feedback.length || 0})</span>
                    </h3>
                    {userDetail && userDetail.feedback.length > 0 ? (
                      <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                        {userDetail.feedback.map((f, idx) => (
                          <div key={idx} className="p-3 space-y-1">
                            <div className="flex justify-between gap-2">
                              <span className="font-semibold text-[#0F2447]">{f.quizTitle}</span>
                              <span className="font-mono-data font-bold text-amber-700">
                                {f.rating}/4 helpful
                              </span>
                            </div>
                            <div className="text-slate-600">{f.prompt}</div>
                            {f.note && (
                              <div className="rounded bg-slate-50 px-2.5 py-1.5 text-slate-700 italic">
                                &ldquo;{f.note}&rdquo;
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">No question feedback submitted yet.</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Safe User Profile Reconciliation Modal */}
      {reconcileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F2447] flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-[#9B7845]" />
                  <span>Reconcile Missing User Profiles</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Idempotently create Firestore <code className="font-mono-data">/users/&#123;uid&#125;</code> records for Firebase Authentication users without overwriting existing progress.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReconcileModalOpen(false)}
                aria-label="Close reconciliation modal"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {reconcileError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-rose-900">
                  {reconcileError}
                </div>
              )}

              {reconcileSummary && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-700" />
                    <span>Reconciliation Completed</span>
                  </div>
                  <div>
                    Created: <strong>{reconcileSummary.created}</strong> · Updated verification:{' '}
                    <strong>{reconcileSummary.updated}</strong> · Already synced:{' '}
                    <strong>{reconcileSummary.alreadySynced}</strong> · Skipped:{' '}
                    <strong>{reconcileSummary.skippedInvalid}</strong>
                  </div>
                  {reconcileSummary.createdEmails.length > 0 && (
                    <div className="text-[11px] font-mono-data text-emerald-800 pt-1">
                      Added: {reconcileSummary.createdEmails.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#0F2447]">
                      1. Cross-Collection Orphan Detection
                    </div>
                    <div className="text-slate-500">
                      Found {orphanedUsers.length} UID{orphanedUsers.length === 1 ? '' : 's'} in authLogs, supportThreads, or paymentRequests missing a `/users/&#123;uid&#125;` document.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={reconciling || orphanedUsers.length === 0}
                    onClick={() => void handleRunReconciliation(orphanedUsers)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{reconciling ? 'Syncing...' : `Sync ${orphanedUsers.length} Orphaned`}</span>
                  </button>
                </div>
                {orphanedUsers.length > 0 && (
                  <div className="max-h-32 overflow-y-auto rounded border border-slate-200 bg-white divide-y divide-slate-100">
                    {orphanedUsers.map((c) => (
                      <div key={c.uid} className="px-3 py-1.5 flex justify-between gap-2">
                        <span className="font-mono-data text-slate-800">{c.email}</span>
                        <span className="text-slate-400 font-mono-data">
                          {c.uid} · {c.source}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F2447]">
                    2. Import Firebase Authentication Export (JSON or CSV)
                  </div>
                  <p className="text-slate-500">
                    Run <code className="font-mono-data bg-white px-1.5 py-0.5 rounded border border-slate-200">firebase auth:export users.json --format=json</code> (or paste CSV rows <code className="font-mono-data">uid,email,displayName,emailVerified</code>) to sync any legacy Auth-only students.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload JSON / CSV file</span>
                    <input
                      type="file"
                      accept=".json,.csv,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setAuthExportText(reader.result);
                          }
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                  {authExportText && (
                    <button
                      type="button"
                      onClick={() => setAuthExportText('')}
                      className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <textarea
                  rows={5}
                  value={authExportText}
                  onChange={(e) => setAuthExportText(e.target.value)}
                  placeholder={'Paste Firebase auth:export JSON or CSV (uid,email,displayName,emailVerified)...'}
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono-data text-[11px] focus:outline-none focus:ring-2 focus:ring-teal-500"
                />

                {parsedAuthExport.parseError ? (
                  <div className="text-rose-700 font-semibold">{parsedAuthExport.parseError}</div>
                ) : authExportText.trim() ? (
                  <div className="text-slate-600">
                    Ready to reconcile: <strong>{parsedAuthExport.candidates.length}</strong> Gmail accounts
                    {parsedAuthExport.skippedNonGmail > 0
                      ? ` · ${parsedAuthExport.skippedNonGmail} non-Gmail skipped`
                      : ''}
                    {parsedAuthExport.skippedInvalid > 0
                      ? ` · ${parsedAuthExport.skippedInvalid} invalid skipped`
                      : ''}
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={reconciling || parsedAuthExport.candidates.length === 0}
                    onClick={() => void handleRunReconciliation(parsedAuthExport.candidates)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>
                      {reconciling
                        ? 'Reconciling...'
                        : `Reconcile ${parsedAuthExport.candidates.length} Exported Users`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <AdminEmailBrandingModal
        open={emailBrandingOpen}
        onClose={() => setEmailBrandingOpen(false)}
      />
    </div>
  );
}
