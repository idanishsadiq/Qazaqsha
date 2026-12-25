import { useState, type FormEvent } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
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
  KeyRound,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  auth,
  getAuthErrorCode,
  getFriendlyAuthError,
  isGmailAddress,
} from '../firebase';
import { InstagramGlyph } from './ContactHub';
import { QazaqshaLogo } from './QazaqshaLogo';
import { VerificationWaitingView } from './VerificationWaitingView';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { registerPendingSignup } from '../utils/firestoreSync';
import {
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

  if (!open) return null;

  // Case: Signed in, waiting for email verification link click
  if (user && !user.emailVerified) {
    return (
      <VerificationWaitingView
        user={user}
        variant="modal"
        initialSyncWarning={syncWarning}
        initialError={error}
        initialInfo={infoMsg}
        onClose={onClose}
        onVerifiedRefresh={onVerifiedRefresh}
      />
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
        try {
          await updateProfile(cred.user, { displayName: cleanName });
        } catch (profileErr) {
          console.warn('Initial displayName update delayed:', profileErr);
        }
        await cred.user.getIdToken(true).catch(() => undefined);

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

        if (emailResult.status === 'rejected') {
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

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMsg('');
    setSyncWarning('');
    setProviderHelp(false);
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      if (cred.user.email && isGmailAddress(cred.user.email)) {
        await cred.user.getIdToken(true).catch(() => undefined);
        if (!cred.user.emailVerified) {
          try {
            await registerPendingSignup(
              cred.user.uid,
              cred.user.email.trim().toLowerCase(),
              cred.user.displayName,
              cred.user.photoURL
            );
          } catch (syncErr) {
            console.warn('Google profile registration deferred:', syncErr);
          }
        }
        onVerifiedRefresh();
      }
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // User dismissed popup — no loud error needed
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Google Sign-In is not enabled yet in authentication settings (Authentication > Sign-in method > Google).'
        );
        return;
      }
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
                  <div className="text-[11px] text-[#E7D8BE]">Say It the Kazakh Way.</div>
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
              <span>Kaspi Direct: {QAZAQSHA_CONTACT.kaspiNumber} (Qazaqsha)</span>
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
                <p className="font-semibold">Email/Password Sign-In Not Enabled Yet</p>
                <p className="leading-relaxed">
                  Please enable <strong>Email/Password</strong> in your Qazaqsha authentication settings under{' '}
                  <strong>Authentication &gt; Sign-in method</strong>.
                </p>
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

              {mode !== 'reset' && (
                <>
                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-[#E2DDD0]" />
                    <span className="px-2.5 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      or
                    </span>
                    <div className="flex-grow border-t border-[#E2DDD0]" />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleSignIn()}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors shadow-2xs"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </>
              )}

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
