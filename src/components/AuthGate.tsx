import { useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  KeyRound,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  auth,
  firebaseProjectId,
  getAuthErrorCode,
  getFriendlyAuthError,
  isGmailAddress,
} from '../firebase';
import { InstagramGlyph } from './ContactHub';
import { QazaqshaLogo } from './QazaqshaLogo';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { registerPendingSignup } from '../utils/firestoreSync';
import {
  getResendCooldownRemaining,
  hasRecentVerificationBeenSent,
  sendQazaqshaPasswordResetEmail,
  sendQazaqshaVerificationEmail,
} from '../utils/emailVerification';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthGate({
  open,
  onClose,
  promptReason,
  user,
  onVerifiedRefresh,
}: {
  open: boolean;
  onClose: () => void;
  promptReason?: string;
  user: User | null;
  onVerifiedRefresh: () => void;
}) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [syncWarning, setSyncWarning] = useState('');
  const [providerHelp, setProviderHelp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Sync cooldown from persisted session state whenever user changes or modal opens
  useEffect(() => {
    if (!open || !user || user.emailVerified) return;
    setResendCooldown(getResendCooldownRemaining(user.uid));
  }, [open, user]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const checkVerificationStatus = async (silent = false) => {
    if (!auth.currentUser) return;
    if (!silent) {
      setBusy(true);
      setError('');
      setInfoMsg('');
    }
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true);
        onVerifiedRefresh();
      } else if (!silent) {
        setError(
          'Your email address is not verified yet. Please open the verification email in your Gmail inbox (check Spam or Promotions if needed) and click VERIFY MY EMAIL.'
        );
      }
    } catch (err) {
      if (!silent) setError(getFriendlyAuthError(err));
    } finally {
      if (!silent) setBusy(false);
    }
  };

  useEffect(() => {
    if (!open || !user || user.emailVerified) return;
    const handleFocus = () => {
      void checkVerificationStatus(true);
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [open, user]);

  if (!open) return null;

  const handleRetryProfileSync = async () => {
    if (!user?.email) return;
    setBusy(true);
    setSyncWarning('');
    setError('');
    try {
      await user.getIdToken(true);
      await registerPendingSignup(user.uid, user.email, user.displayName, user.photoURL);
      setInfoMsg('Your student profile is now synchronized with the Qazaqsha database.');
    } catch (err) {
      setSyncWarning(
        err instanceof Error
          ? err.message
          : 'Could not sync your student profile yet. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Case: Signed in, waiting for email verification link click
  if (user && !user.emailVerified) {
    const alreadySentThisSession = hasRecentVerificationBeenSent(user.uid);
    const learnerGreeting =
      user.displayName?.trim() || (user.email ? user.email.split('@')[0] : '') || 'Learner';

    const handleResend = async () => {
      if (resendCooldown > 0 || busy) return;
      setBusy(true);
      setError('');
      setInfoMsg('');
      try {
        const result = await sendQazaqshaVerificationEmail(user);
        if (result.status === 'already_verified') {
          onVerifiedRefresh();
          return;
        }
        if (result.status === 'cooldown') {
          setResendCooldown(result.remainingSeconds);
          setInfoMsg(
            `Please wait ${result.remainingSeconds} seconds before requesting another verification email.`
          );
          return;
        }
        setResendCooldown(result.remainingSeconds);
        setInfoMsg(`A fresh verification email has been sent to ${user.email}.`);
      } catch (err) {
        setError(getFriendlyAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0] overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
          {/* Forest Green (#173F35) & Heritage Gold (#9B7845) Brand Header */}
          <div className="bg-[#173F35] text-white px-6 py-6 border-b-2 border-[#9B7845] flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2.5 text-sm font-bold tracking-wide text-[#E7D8BE]">
                <QazaqshaLogo size="sm" variant="light" />
                <span>Qazaqsha</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display">
                Welcome to Qazaqsha!
              </h2>
              <p className="text-xs text-[#D5E3DA]">
                Your Gateway to the Kazakh Language.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Continue browsing"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 sm:p-7 space-y-5 bg-white">
            <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <p className="text-xs font-semibold text-[#9B7845]">
                Сәлеметсіз бе, {learnerGreeting}!
              </p>
              <p>
                Thank you for joining <strong className="text-[#173F35]">Qazaqsha</strong>. Your journey towards discovering, learning, and mastering the Kazakh language begins here.
              </p>
              <p>
                To activate your student account and access your synced learning experience, please verify your email address using the link sent to{' '}
                <strong className="text-[#173F35] underline break-all">{user.email}</strong>.
              </p>
            </div>

            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#173F35] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700 space-y-1">
                <p className="font-bold text-[#173F35]">
                  {alreadySentThisSession
                    ? 'Verification email delivered'
                    : 'Verification pending for your account'}
                </p>
                <p className="leading-relaxed">
                  Check your Gmail inbox (and Spam or Promotions folders if needed), click the verification button, and return here or click below to continue.
                </p>
              </div>
            </div>

            {syncWarning && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>Profile sync delayed: {syncWarning}</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRetryProfileSync()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#173F35] text-white font-semibold hover:bg-[#1E5144] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Profile Sync</span>
                </button>
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void checkVerificationStatus(false)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-[#E7D8BE]" />
                <span>
                  {busy ? 'Checking verification status...' : "I've Verified My Email — Continue"}
                </span>
              </button>

              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={() => void handleResend()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F5F5F0] text-[#173F35] border border-[#9B7845]/70 text-xs font-bold hover:bg-[#ECEBE3] disabled:opacity-50 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {resendCooldown > 0
                    ? `Resend Verification Email (${resendCooldown}s)`
                    : 'Resend Verification Email'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void signOut(auth)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Use another Gmail</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  Continue browsing
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#F5F5F0] border-t border-[#E2DDD0] px-6 py-3.5 text-center space-y-0.5">
            <div className="text-xs font-semibold text-[#173F35]">
              Learn the language. Discover the culture. Connect with Kazakhstan.
            </div>
            <div className="text-[11px] text-slate-500">
              Team Qazaqsha · &copy; 2026 Qazaqsha. All rights reserved.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case: Verified user with non-Gmail domain (safety guard)
  if (user && user.emailVerified && !isGmailAddress(user.email || '')) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#173F35]">Gmail Address Required</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-slate-600">
            Qazaqsha requires a verified <strong>@gmail.com</strong> account. You are signed in as {user.email}.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="px-4 py-2.5 rounded-lg bg-[#173F35] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
            >
              Sign Out &amp; Use Gmail
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Browse as Guest
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSyncWarning('');
    setProviderHelp(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!isGmailAddress(cleanEmail)) {
      setError('Please enter a valid Gmail address ending in @gmail.com.');
      return;
    }

    if (mode === 'reset') {
      setBusy(true);
      try {
        await sendQazaqshaPasswordResetEmail(cleanEmail);
        setInfoMsg(`Password reset link sent to ${cleanEmail}. Check your Gmail inbox.`);
      } catch (err) {
        if (getAuthErrorCode(err) === 'auth/operation-not-allowed') setProviderHelp(true);
        setError(getFriendlyAuthError(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Please enter a password of at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your name so we can personalize your Kazakh dashboard.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const cleanName = name.trim().slice(0, 60);
        await updateProfile(cred.user, { displayName: cleanName });
        await cred.user.getIdToken(true);

        const [syncResult, emailResult] = await Promise.allSettled([
          registerPendingSignup(cred.user.uid, cleanEmail, cleanName, cred.user.photoURL),
          sendQazaqshaVerificationEmail(cred.user),
        ]);

        if (syncResult.status === 'rejected') {
          const reason = syncResult.reason;
          setSyncWarning(
            reason instanceof Error
              ? reason.message
              : 'Could not save your profile to the database yet. Click Retry Profile Sync below.'
          );
        }

        if (emailResult.status === 'fulfilled') {
          if (emailResult.value.remainingSeconds > 0) {
            setResendCooldown(emailResult.value.remainingSeconds);
          }
        } else {
          setError(getFriendlyAuthError(emailResult.reason));
        }
      } else {
        // Sign in without auto-sending duplicate verification emails.
        // If unverified, AuthGate shows the Verification Pending screen with manual Resend button.
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      if (getAuthErrorCode(err) === 'auth/operation-not-allowed') setProviderHelp(true);
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid md:grid-cols-12 rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Left Forest Green (#173F35) & Heritage Gold (#9B7845) Brand Panel */}
        <div className="md:col-span-5 bg-[#173F35] text-white p-7 sm:p-8 flex flex-col justify-between space-y-6 border-b-2 md:border-b-0 md:border-r-2 border-[#9B7845]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <QazaqshaLogo size="lg" variant="light" />
                <div>
                  <div className="text-xl font-extrabold tracking-wide font-display">Qazaqsha</div>
                  <div className="text-[11px] text-[#E7D8BE]">Your Gateway to the Kazakh Language.</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign-in"
                className="md:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight font-display">
              Sync Progress &amp; Unlock Full Access.
            </h2>
            <p className="text-sm text-[#DCE7E0] leading-relaxed">
              {promptReason ||
                'Browsing Qazaqsha is completely open. Sign in or create a free Gmail account whenever you are ready to sync streaks across devices, enroll in levels, or earn QR certificates.'}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/15 text-xs text-[#DCE7E0]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E7D8BE] shrink-0" />
              <span>A1 Module 1 Free · GO 30,000 ₸ / level · PLUS 150,000 ₸</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E7D8BE] shrink-0" />
              <span>Kaspi Direct: {QAZAQSHA_CONTACT.kaspiNumber} (Danish Sadiq)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E7D8BE] shrink-0" />
              <span>50 A1–C1 modules, QR certificates &amp; PRO AI Tutor</span>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2">
              <a
                href={`mailto:${QAZAQSHA_CONTACT.email}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold transition-colors whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 text-[#E7D8BE] shrink-0" />
                <span>Mail Us</span>
              </a>
              <a
                href={QAZAQSHA_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold transition-colors whitespace-nowrap"
              >
                <InstagramGlyph className="w-3.5 h-3.5 text-[#E7D8BE] shrink-0" />
                <span>{QAZAQSHA_CONTACT.instagram}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 space-y-5 bg-[#F5F5F0]/55">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 flex gap-1 bg-[#EAE8DF] rounded-lg p-1 border border-[#E2DDD0]">
              {[
                { id: 'signin', label: 'Sign In' },
                { id: 'signup', label: 'Create Account' },
                { id: 'reset', label: 'Reset' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setMode(t.id as AuthMode);
                    setError('');
                    setInfoMsg('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === t.id ? 'bg-white text-[#173F35] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Continue browsing without signing in"
              className="hidden md:inline-flex p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#173F35] font-display">
              {mode === 'signin'
                ? 'Sign in with your Gmail'
                : mode === 'signup'
                ? 'Create your free Qazaqsha account'
                : 'Reset your password'}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {mode === 'signin'
                ? 'Enter your @gmail.com address and password.'
                : mode === 'signup'
                ? 'We will create your synced profile and send a secure verification link to your Gmail inbox.'
                : 'We will send a password reset link to your Gmail address.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Your Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Dana"
                    maxLength={60}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Gmail Address (@gmail.com)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Confirm Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {providerHelp && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-950 space-y-1.5">
                <p className="font-semibold">Firebase Email/Password Sign-In Setup Needed</p>
                <p className="leading-relaxed">
                  Enable <strong>Email/Password</strong> in Firebase Console under{' '}
                  <strong>Authentication &gt; Sign-in method &gt; Add new provider</strong> for project{' '}
                  <code className="font-mono-data">{firebaseProjectId}</code>.
                </p>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signin'
                  ? 'Sign In to Qazaqsha'
                  : mode === 'signup'
                  ? 'Create Account & Verify Email'
                  : 'Send Password Reset Email'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#173F35] cursor-pointer"
              >
                Continue exploring without signing in
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
