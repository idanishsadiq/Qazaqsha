import { useEffect, useState, type FormEvent } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  Flame,
  BookOpen,
  CheckCircle2,
  Target,
  Award,
  ArrowRight,
  User,
  Headphones,
  Mic,
  Mail,
  KeyRound,
  LogOut,
  AlertCircle,
  ShieldCheck,
  Phone,
  Eye,
  CreditCard,
  Compass,
  ExternalLink,
} from 'lucide-react';
import type {
  LevelCode,
  PaymentItemType,
  PaymentRequest,
  PaymentSettings,
  UserState,
} from '../types';
import { COURSE_LEVELS } from '../data/courses';
import { VOCABULARY } from '../data/vocabulary';
import {
  ACHIEVEMENTS,
  CERT_PASS_MIN_SCORE,
  CERTIFICATE_PRICE_KZT,
  getEarnedAchievements,
  LEVEL_PRICE_KZT,
  QAZAQSHA_CONTACT,
} from '../utils/storage';
import { makeCertificateId } from '../utils/firestoreSync';
import { auth, getFriendlyAuthError, isAdminEmail } from '../firebase';
import { LevelCertificate } from '../components/LevelCertificate';
import { PlacementTestModal } from '../components/PlacementTestModal';
import { ContactHub } from '../components/ContactHub';
import type { NavDestination } from './HomePage';

export function DashboardPage({
  userEmail,
  userUid,
  userState,
  updateUserState,
  onNavigate,
  paymentRequests = [],
  paymentSettings,
  onOpenPayment,
  onOpenVerify,
  onOpenAuth,
}: {
  userEmail: string;
  userUid?: string;
  userState: UserState;
  updateUserState: (updater: (prev: UserState) => UserState) => void;
  onNavigate: (page: NavDestination, opts?: { lessonId?: string; level?: LevelCode }) => void;
  paymentRequests?: PaymentRequest[];
  paymentSettings?: PaymentSettings;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onOpenVerify?: (certId: string) => void;
  onOpenAuth?: () => void;
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userState.learnerName || 'Learner');
  const [phoneInput, setPhoneInput] = useState(userState.phoneNumber || '');

  useEffect(() => {
    if (!editingName) {
      setNameInput(userState.learnerName || 'Learner');
    }
  }, [userState.learnerName, editingName]);

  useEffect(() => {
    setPhoneInput(userState.phoneNumber || '');
  }, [userState.phoneNumber]);
  const [phoneSavedMsg, setPhoneSavedMsg] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [previewCertLevel, setPreviewCertLevel] = useState<LevelCode | null>('A1');
  const [placementOpen, setPlacementOpen] = useState(false);

  const isAdmin = isAdminEmail(userEmail);
  const hasAllLevels =
    isAdmin || userState.membershipTier === 'plus' || userState.membershipTier === 'pro';
  const isLevelPaid = (lvlCode: LevelCode): boolean =>
    hasAllLevels || userState.unlockedLevels.includes(lvlCode);
  const isCertPaid = (lvlCode: LevelCode): boolean =>
    hasAllLevels || userState.unlockedCertificates.includes(lvlCode);

  const allModules = COURSE_LEVELS.flatMap((lvl) =>
    lvl.modules.map((m) => ({ ...m, levelCode: lvl.code }))
  );
  const completedCount = userState.completedLessons.length;
  const overallPct = Math.round((completedCount / allModules.length) * 100);

  const recommended =
    allModules.find((m) => !userState.completedLessons.includes(m.id)) || allModules[0];
  const recommendedAccessible =
    (recommended.levelCode === 'A1' && recommended.number === 1) ||
    isLevelPaid(recommended.levelCode);

  const earnedIds = getEarnedAchievements(userState);
  const maxWeekly = Math.max(15, ...(userState.weeklyActivity || []).map((d) => d.minutes));

  const quizTotals = userState.quizHistory.reduce(
    (acc, q) => ({ score: acc.score + q.score, total: acc.total + q.total }),
    { score: 0, total: 0 }
  );
  const quizAccuracy =
    quizTotals.total > 0 ? Math.round((quizTotals.score / quizTotals.total) * 100) : 0;

  const saveName = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim().slice(0, 60) || 'Learner';
    updateUserState((prev) => ({
      ...prev,
      learnerName: cleanName,
    }));
    if (auth.currentUser) {
      void updateProfile(auth.currentUser, { displayName: cleanName }).catch(() => undefined);
    }
    setNameInput(cleanName);
    setEditingName(false);
  };

  const savePhone = (e: FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    setPhoneSavedMsg('');
    const clean = phoneInput.trim().slice(0, 24);
    if (clean && !/^\+?[0-9\s\-()]{7,24}$/.test(clean)) {
      setPhoneError('Enter a valid phone number (7–24 characters, e.g. +7 701 123 4567) or leave blank.');
      return;
    }
    updateUserState((prev) => ({
      ...prev,
      phoneNumber: clean,
    }));
    setPhoneSavedMsg(clean ? 'Phone number saved to your profile.' : 'Phone number cleared from profile.');
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');
    if (!auth.currentUser || !userEmail) return;
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    setPwBusy(true);
    try {
      const cred = EmailAuthProvider.credential(userEmail, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Your account password has been updated.');
    } catch (err) {
      setPwError(getFriendlyAuthError(err));
    } finally {
      setPwBusy(false);
    }
  };

  const handleSendReset = async () => {
    if (!userEmail) return;
    setPwBusy(true);
    setPwError('');
    setPwMsg('');
    try {
      const { sendQazaqshaPasswordResetEmail } = await import('../utils/emailVerification');
      await sendQazaqshaPasswordResetEmail(userEmail);
      setPwMsg(`Password reset email sent to ${userEmail}.`);
    } catch (err) {
      setPwError(getFriendlyAuthError(err));
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="space-y-8 pb-14">
      {/* Welcome & Continue */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 flex-wrap">
            <User className="w-4 h-4" />
            <span>
              Plan: <strong className="uppercase">{userState.membershipTier}</strong> ·{' '}
              {userEmail ? `Verified profile · ${userEmail}` : 'Open Guest Explorer · Saved in browser'}
            </span>
            {!userEmail && onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="font-bold text-[#1E4D8C] hover:underline cursor-pointer"
              >
                Sign in to sync
              </button>
            )}
          </div>
          {!editingName ? (
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
                Қош келдіңіз, {userState.learnerName}!
              </h1>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="text-xs font-semibold text-[#1E4D8C] hover:underline cursor-pointer"
              >
                Edit name
              </button>
            </div>
          ) : (
            <form onSubmit={saveName} className="flex items-center gap-2">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                aria-label="Learner display name"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#0F2447] text-white text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </form>
          )}
          <p className="text-sm text-slate-600 tabular-nums">
            Level <strong className="text-[#0F2447]">{userState.level}</strong> · Overall course progress{' '}
            <strong className="text-teal-700">{overallPct}%</strong> · Quizzes completed{' '}
            <strong className="text-[#0F2447]">{userState.quizHistory.length}</strong>
            {quizTotals.total > 0 ? ` (${quizAccuracy}% accuracy)` : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setPlacementOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0F2447] font-semibold text-xs transition-colors whitespace-normal sm:whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-teal-600 shrink-0" />
            <span>
              {userState.placementLevel
                ? `Placement: ${userState.placementLevel} (${userState.placementScore}%)`
                : 'Language Placement Test'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              recommendedAccessible
                ? onNavigate('courses', { lessonId: recommended.id })
                : onOpenPayment
                ? onOpenPayment('level', recommended.levelCode)
                : onNavigate('courses')
            }
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white font-semibold text-sm transition-colors whitespace-normal sm:whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {recommendedAccessible
                ? 'Continue Learning'
                : `Enroll Level ${recommended.levelCode} (${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸)`}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {isAdminEmail(userEmail) && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-[#0F2447]">
                Administrator Access Active ({userEmail})
              </div>
              <p className="text-xs text-slate-700">
                View all registered learners, centralized signup/login activity logs, quiz analytics, and CSV/JSON exports in one place.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Admin Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold">
            <Flame className="w-4 h-4" />
            <span>Daily streak</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">{userState.streak} days</div>
          <p className="text-xs text-slate-500">Practice daily to grow your streak</p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-teal-700 text-xs font-semibold">
            <BookOpen className="w-4 h-4" />
            <span>Words learned</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">
            {userState.learnedWordIds.length}
            <span className="text-sm font-medium text-slate-400"> / {VOCABULARY.length}</span>
          </div>
          <p className="text-xs text-slate-500">Mark words learned in Vocabulary</p>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[#1E4D8C] text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Lessons completed</span>
          </div>
          <div className="text-3xl font-bold text-[#0F2447] tabular-nums">
            {completedCount}
            <span className="text-sm font-medium text-slate-400"> / {allModules.length}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 mt-2 overflow-hidden">
            <div className="h-full bg-[#1E4D8C]" style={{ width: `${overallPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
            <Target className="w-4 h-4" />
            <span>Daily goal</span>
          </div>
          <div className="text-lg font-bold text-[#0F2447] tabular-nums">
            {userState.minutesToday} / {userState.dailyGoalMinutes} min
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {([5, 10, 15, 30] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updateUserState((p) => ({ ...p, dailyGoalMinutes: m }))}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer tabular-nums ${
                  userState.dailyGoalMinutes === m
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Listening & Speaking counters */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Headphones className="w-5 h-5 text-[#1E4D8C]" />
            <div>
              <div className="text-sm font-semibold text-[#0F2447]">Listening exercises completed</div>
              <div className="text-xs text-slate-500">Dialogue and audio comprehension checks</div>
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0F2447] tabular-nums">
            {userState.completedListening.length}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mic className="w-5 h-5 text-teal-600" />
            <div>
              <div className="text-sm font-semibold text-[#0F2447]">Speaking exercises completed</div>
              <div className="text-xs text-slate-500">Microphone repeat-after-me recordings</div>
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0F2447] tabular-nums">
            {userState.speakingExercisesCompleted}
          </div>
        </div>
      </div>

      {/* Recommended Next + Weekly Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl bg-[#0F2447] text-white p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-teal-300">
              {recommendedAccessible
                ? 'Recommended next lesson'
                : `Kaspi payment (${paymentSettings?.kaspiPhoneOrLink || QAZAQSHA_CONTACT.kaspiNumber}) required`}
            </span>
            <h2 className="text-xl font-bold">
              {recommended.levelCode} · Module {recommended.number}: {recommended.title}
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              {recommendedAccessible
                ? recommended.explanation
                : `Send ${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸ via Kaspi to ${paymentSettings?.kaspiPhoneOrLink || QAZAQSHA_CONTACT.kaspiNumber} and submit your confirmation to unlock Level ${recommended.levelCode} Modules 2–10.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              recommendedAccessible
                ? onNavigate('courses', { lessonId: recommended.id })
                : onOpenPayment
                ? onOpenPayment('level', recommended.levelCode)
                : onNavigate('courses')
            }
            className={`self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              recommendedAccessible
                ? 'bg-teal-500 text-[#0F2447] hover:bg-teal-400'
                : 'bg-amber-400 text-[#0F2447] hover:bg-amber-300'
            }`}
          >
            <span>
              {recommendedAccessible
                ? 'Start Lesson'
                : `Pay ${LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸ to Unlock`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F2447]">Weekly learning activity</h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Total time: {userState.totalMinutes} min
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end h-40 pt-4">
            {(userState.weeklyActivity || []).map((day) => {
              const heightPct = Math.max(8, Math.round((day.minutes / maxWeekly) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5 sm:gap-2 h-full justify-end min-w-0">
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-600 tabular-nums">{day.minutes}m</span>
                  <div className="w-full max-w-10 rounded-t-lg bg-slate-100 flex items-end h-28 overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-[#1E4D8C] to-teal-500 rounded-t-lg transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] sm:text-xs font-medium text-slate-600 truncate">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold text-[#0F2447]">Achievements</h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {earnedIds.length} / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = earnedIds.includes(a.id);
            return (
              <div
                key={a.id}
                className={`rounded-lg border p-4 transition-colors ${
                  unlocked
                    ? 'border-teal-300 bg-teal-50/50'
                    : 'border-slate-200 bg-slate-50 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-[#0F2447]">{a.title}</span>
                  {unlocked && <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600">{a.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Digital Achievement Record & Level Certificates */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#C89B3C]" />
              <h2 className="text-lg font-bold text-[#0F2447]">
                Digital Achievement Record &amp; Certificates
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              A1 Module 1 is free for everyone. Complete all 10 modules of a level and score &gt;70% on its final examination to earn your QR-verified certificate (included in PLUS &amp; PRO, or {CERTIFICATE_PRICE_KZT.toLocaleString('en-US')} ₸ in GO).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewCertLevel((cur) => (cur ? null : 'A1'))}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{previewCertLevel ? 'Hide Certificate Preview' : 'Show Certificate Demo'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {COURSE_LEVELS.map((lvl) => {
            const done = lvl.modules.filter((m) =>
              userState.completedLessons.includes(m.id)
            ).length;
            const total = lvl.modules.length;
            const pct = Math.round((done / Math.max(1, total)) * 100);
            const completedAll = done === total && total > 0;
            const levelPaid = isLevelPaid(lvl.code);
            const certPaid = isCertPaid(lvl.code);
            const examScore = userState.examScores?.[lvl.code];
            const passedExam = typeof examScore === 'number' && examScore >= CERT_PASS_MIN_SCORE;
            const certId = userUid && passedExam ? makeCertificateId(userUid, lvl.code) : null;
            const isSelected = previewCertLevel === lvl.code;
            return (
              <div
                key={lvl.code}
                className={`rounded-lg border p-3.5 space-y-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#0F2447] bg-slate-50 ring-1 ring-[#0F2447]'
                    : completedAll && passedExam && certPaid
                    ? 'border-[#C89B3C] bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPreviewCertLevel(lvl.code)}
                  className="w-full text-left space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#0F2447]">Level {lvl.code}</span>
                    <span className={completedAll ? 'text-emerald-700 tabular-nums' : 'text-slate-500 tabular-nums'}>
                      {completedAll ? '10/10' : `${done}/${total}`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full ${completedAll ? 'bg-emerald-600' : 'bg-[#1E4D8C]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">{lvl.title}</div>
                  {typeof examScore === 'number' && (
                    <div
                      className={`text-[11px] font-bold tabular-nums ${
                        passedExam ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      Exam: {examScore}% {passedExam ? '(Passed)' : '(Need >70%)'}
                    </div>
                  )}
                </button>

                <div className="pt-1 border-t border-slate-200/80 flex items-center justify-between gap-1 text-[11px]">
                  <span className={levelPaid ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                    {levelPaid ? 'Full Access' : lvl.code === 'A1' ? 'M1 Free' : 'GO Plan'}
                  </span>
                  {!levelPaid && onOpenPayment ? (
                    <button
                      type="button"
                      onClick={() => onOpenPayment('level', lvl.code)}
                      className="font-bold text-[#1E4D8C] hover:underline cursor-pointer"
                    >
                      30,000 ₸
                    </button>
                  ) : certId && certPaid && onOpenVerify ? (
                    <button
                      type="button"
                      onClick={() => onOpenVerify(certId)}
                      className="inline-flex items-center gap-0.5 font-bold text-[#1E4D8C] hover:underline cursor-pointer"
                    >
                      <span>Verify</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {previewCertLevel && (() => {
          const selectedLvl = COURSE_LEVELS.find((l) => l.code === previewCertLevel);
          const completedAll =
            Boolean(selectedLvl) &&
            selectedLvl!.modules.length > 0 &&
            selectedLvl!.modules.every((m) => userState.completedLessons.includes(m.id));
          const examScore = userState.examScores?.[previewCertLevel];
          const passedExam = typeof examScore === 'number' && examScore >= CERT_PASS_MIN_SCORE;
          const certPaid = isCertPaid(previewCertLevel);
          const certId =
            userUid && passedExam ? makeCertificateId(userUid, previewCertLevel) : undefined;
          const pendingCert = paymentRequests.some(
            (r) =>
              r.itemType === 'certificate' &&
              r.level === previewCertLevel &&
              r.status === 'pending'
          );
          const fullyOfficial = completedAll && passedExam && certPaid;
          return (
            <LevelCertificate
              key={`dash-cert-${previewCertLevel}`}
              learnerName={userState.learnerName}
              userEmail={userEmail}
              level={previewCertLevel}
              wordsMastered={userState.learnedWordIds.length}
              examScore={examScore}
              certId={certId}
              isPreview={!fullyOfficial}
              paymentLocked={completedAll && passedExam && !certPaid}
              hasPendingPayment={pendingCert}
              onUnlockCertificate={
                completedAll && passedExam && !certPaid
                  ? () => onOpenPayment?.('certificate', previewCertLevel)
                  : undefined
              }
              onVerifyClick={onOpenVerify}
              onClosePreview={!fullyOfficial ? () => setPreviewCertLevel(null) : undefined}
            />
          );
        })()}

        {paymentRequests.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2447]">
              <CreditCard className="w-3.5 h-3.5 text-teal-600" />
              <span>Your Enrollment &amp; Payment Confirmations</span>
            </div>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              {paymentRequests.slice(0, 6).map((req) => (
                <div
                  key={req.id}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-[#0F2447]">
                      {req.itemType === 'pro'
                        ? 'PRO Membership (All Levels + AI Lab)'
                        : req.itemType === 'plus'
                        ? 'PLUS Membership (All 5 Levels + Certs)'
                        : req.itemType === 'level'
                        ? `GO · Level ${req.level} Full Access`
                        : `Level ${req.level} Official Certificate`}
                    </span>{' '}
                    <span className="text-slate-500 font-mono-data">
                      · {req.amountKzt.toLocaleString('en-US')} ₸ · Ref: {req.referenceCode}
                    </span>
                    {req.adminNote && (
                      <div className="text-[11px] text-slate-600 mt-0.5">{req.adminNote}</div>
                    )}
                  </div>
                  <span
                    className={`font-semibold capitalize ${
                      req.status === 'approved'
                        ? 'text-emerald-700'
                        : req.status === 'blocked' || req.status === 'rejected'
                        ? 'text-rose-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ContactHub compact paymentSettings={paymentSettings} />

      {/* Profile Details & Account Management */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F2447]">
              <KeyRound className="w-4 h-4 text-teal-600" />
              <span>
                {userEmail
                  ? 'Profile Details & Account Security'
                  : 'Profile & Cloud Sync (Optional)'}
              </span>
            </div>
            <p className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
              <Mail className="w-3.5 h-3.5 text-teal-600" />
              <span>
                {userEmail ? (
                  <>
                    Signed in as <strong>{userEmail}</strong> (Confirmed)
                    {userState.phoneNumber ? ` · Phone: ${userState.phoneNumber}` : ''}
                  </>
                ) : (
                  'Your preview progress is currently stored in this browser. Sign in with Gmail anytime to sync across devices or enroll in levels.'
                )}
              </span>
            </p>
          </div>

          {userEmail ? (
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : onOpenAuth ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Sign In / Create Free Account</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>

        {/* Optional Phone Number in Profile */}
        <form
          onSubmit={savePhone}
          className="pt-3 border-t border-slate-100 space-y-2"
        >
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-teal-600" />
            <span>Phone Number (Optional Profile Detail)</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g., +7 701 123 4567"
              maxLength={24}
              className="min-w-0 w-full sm:w-auto sm:flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 sm:py-2 text-xs font-mono-data focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-0 w-full sm:w-auto px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer whitespace-nowrap"
            >
              Save Phone Number
            </button>
          </div>
          {phoneError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{phoneError}</span>
            </div>
          )}
          {phoneSavedMsg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{phoneSavedMsg}</span>
            </div>
          )}
        </form>

        {userEmail && (
          <>
            <form onSubmit={handlePasswordChange} className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                required
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (6+ characters)"
                minLength={6}
                required
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={pwBusy}
                  className="flex-1 px-4 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold hover:bg-[#1E4D8C] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Update Password
                </button>
                <button
                  type="button"
                  disabled={pwBusy}
                  onClick={() => void handleSendReset()}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Email Reset
                </button>
              </div>
            </form>

            {pwError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pwError}</span>
              </div>
            )}
            {pwMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{pwMsg}</span>
              </div>
            )}
          </>
        )}
      </div>

      <PlacementTestModal
        open={placementOpen}
        onClose={() => setPlacementOpen(false)}
        onComplete={(recLevel, pct) => {
          updateUserState((prev) => ({
            ...prev,
            placementLevel: recLevel,
            placementScore: pct,
            level: recLevel,
          }));
        }}
      />
    </div>
  );
}
