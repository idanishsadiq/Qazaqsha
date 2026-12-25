import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { auth, getAuthErrorCode, getFriendlyAuthError } from '../firebase';
import { QazaqshaLogo } from './QazaqshaLogo';
import { VerificationWaitingView } from './VerificationWaitingView';
import {
  completePasswordResetAction,
  getResendCooldownRemaining,
  refreshCurrentUserVerification,
  sendQazaqshaVerificationEmail,
  validatePasswordResetActionCode,
  verifyEmailActionCode,
} from '../utils/emailVerification';

export interface EmailActionParams {
  mode: 'verifyEmail' | 'resetPassword' | 'verifiedReturn';
  oobCode?: string;
}

type ActionStatus =
  | 'loading'
  | 'success'
  | 'waiting'
  | 'signedOutReturn'
  | 'expired'
  | 'error'
  | 'resetForm';

export function EmailActionModal({
  action,
  user,
  onClose,
  onContinueToDashboard,
  onVerifiedRefresh,
  onOpenAuth,
}: {
  action: EmailActionParams | null;
  user: User | null;
  onClose: () => void;
  onContinueToDashboard?: () => void;
  onVerifiedRefresh: () => void;
  onOpenAuth: (reason?: string) => void;
}) {
  const [status, setStatus] = useState<ActionStatus>('loading');
  const [resolvedEmail, setResolvedEmail] = useState('');
  const [message, setMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [actionNote, setActionNote] = useState('');
  const [actionNoteTone, setActionNoteTone] = useState<'info' | 'error'>('info');
  const onVerifiedRefreshRef = useRef(onVerifiedRefresh);

  useEffect(() => {
    onVerifiedRefreshRef.current = onVerifiedRefresh;
  }, [onVerifiedRefresh]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (!action) return;
    let cancelled = false;
    setActionNote('');
    setActionNoteTone('info');

    const run = async () => {
      if (action.mode === 'verifiedReturn') {
        setStatus('loading');
        try {
          if (auth.currentUser) {
            const refreshed = await refreshCurrentUserVerification();
            if (cancelled) return;
            setResolvedEmail(refreshed.email);
            if (refreshed.verified) {
              setStatus('success');
              setMessage(
                'Your email address is verified. Your Qazaqsha account, progress sync, and learning workspace are now active.'
              );
              onVerifiedRefreshRef.current();
            } else {
              setStatus('waiting');
            }
            return;
          }
          if (!cancelled) {
            setStatus('signedOutReturn');
            setMessage(
              'If you clicked the verification link in Gmail, sign in with your @gmail.com account to access your Qazaqsha dashboard.'
            );
          }
        } catch (err) {
          if (!cancelled) {
            setStatus('error');
            setMessage(getFriendlyAuthError(err));
          }
        }
        return;
      }

      if (action.mode === 'verifyEmail') {
        if (!action.oobCode) {
          setStatus('expired');
          setMessage(
            'The verification code is missing from this link. Request a fresh verification email or refresh your status below.'
          );
          if (auth.currentUser) {
            setResendCooldown(getResendCooldownRemaining(auth.currentUser.uid));
          }
          return;
        }
        setStatus('loading');
        try {
          const res = await verifyEmailActionCode(action.oobCode);
          if (cancelled) return;
          setResolvedEmail(res.email || auth.currentUser?.email || '');
          setStatus('success');
          setMessage(
            res.alreadyVerified
              ? 'Your email address is already verified. Your Qazaqsha account is active and ready to use.'
              : 'Thank you for verifying your email address. Your Qazaqsha account is now active and your learning progress is ready to sync.'
          );
          onVerifiedRefreshRef.current();
        } catch (err) {
          if (cancelled) return;
          const code = getAuthErrorCode(err);
          const isExpiredOrUsed =
            code === 'auth/expired-action-code' || code === 'auth/invalid-action-code';
          setStatus(isExpiredOrUsed ? 'expired' : 'error');
          setMessage(
            isExpiredOrUsed
              ? 'This verification link has expired or has already been used. If you already clicked it in another tab, tap Refresh Status below—otherwise request a fresh link.'
              : getFriendlyAuthError(err)
          );
          if (auth.currentUser) {
            setResendCooldown(getResendCooldownRemaining(auth.currentUser.uid));
          }
        }
        return;
      }

      if (action.mode === 'resetPassword') {
        if (!action.oobCode) {
          setStatus('expired');
          setMessage('The password reset code is missing or invalid. Please request a new reset email.');
          return;
        }
        setStatus('loading');
        try {
          const email = await validatePasswordResetActionCode(action.oobCode);
          if (cancelled) return;
          setResolvedEmail(email);
          setStatus('resetForm');
        } catch (err) {
          if (cancelled) return;
          const code = getAuthErrorCode(err);
          const isExpiredOrUsed =
            code === 'auth/expired-action-code' || code === 'auth/invalid-action-code';
          setStatus(isExpiredOrUsed ? 'expired' : 'error');
          setMessage(
            isExpiredOrUsed
              ? 'This password reset link has expired or has already been used. Please request a new reset email from Sign In.'
              : getFriendlyAuthError(err)
          );
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [action]);

  if (!action) return null;

  if (status === 'waiting' && user && !user.emailVerified) {
    return (
      <VerificationWaitingView
        user={user}
        variant="page"
        onClose={onClose}
        onVerifiedRefresh={() => {
          onVerifiedRefresh();
          setResolvedEmail(auth.currentUser?.email || user.email || '');
          setStatus('success');
          setMessage(
            'Your email address is verified. Your Qazaqsha account, progress sync, and learning workspace are now active.'
          );
        }}
      />
    );
  }

  const greetingName =
    user?.displayName?.trim() ||
    (resolvedEmail ? resolvedEmail.split('@')[0] : '') ||
    'Learner';

  const isVerifiedNow = Boolean(user?.emailVerified || auth.currentUser?.emailVerified);
  const isPasswordResetFlow = action.mode === 'resetPassword';

  const handleRefreshStatus = async () => {
    if (busy) return;
    setBusy(true);
    setActionNote('');
    setActionNoteTone('info');
    try {
      const result = await refreshCurrentUserVerification();
      if (result.verified) {
        setResolvedEmail(result.email || resolvedEmail);
        setStatus('success');
        setMessage(
          'Your email address is verified! Welcome to Qazaqsha—your account and progress sync are now active.'
        );
        onVerifiedRefresh();
      } else if (!auth.currentUser) {
        setActionNoteTone('info');
        setActionNote(
          'You are currently signed out. Sign in with your @gmail.com account to check your verification status or request a fresh link.'
        );
      } else {
        setActionNoteTone('error');
        setActionNote(
          'Your email is still pending verification. Please request a fresh verification email below and check your Inbox, Spam, or Promotions folder.'
        );
      }
    } catch (err) {
      setActionNoteTone('error');
      setActionNote(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendFromError = async () => {
    if (!user || resendCooldown > 0 || busy) return;
    setBusy(true);
    setActionNote('');
    setActionNoteTone('info');
    try {
      const result = await sendQazaqshaVerificationEmail(user);
      if (result.status === 'already_verified') {
        setResolvedEmail(user.email || resolvedEmail);
        setStatus('success');
        setMessage('Your email is already verified! Welcome to Qazaqsha.');
        onVerifiedRefresh();
      } else if (result.status === 'cooldown') {
        setResendCooldown(result.remainingSeconds);
        setActionNote(`Please wait ${result.remainingSeconds} seconds before requesting another link.`);
      } else {
        setResendCooldown(result.remainingSeconds);
        setActionNote(
          `A fresh verification email has been sent to ${user.email}. Please check your Inbox, Spam, or Promotions folder.`
        );
      }
    } catch (err) {
      setActionNoteTone('error');
      setActionNote(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!action.oobCode) return;
    if (newPassword.length < 6) {
      setActionNoteTone('error');
      setActionNote('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setActionNoteTone('error');
      setActionNote('Passwords do not match.');
      return;
    }
    setBusy(true);
    setActionNote('');
    try {
      await completePasswordResetAction(action.oobCode, newPassword);
      setStatus('success');
      setMessage(
        'Your password has been updated. You can now sign in to Qazaqsha with your new password.'
      );
    } catch (err) {
      setActionNoteTone('error');
      setActionNote(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const headerTitle =
    status === 'loading'
      ? 'Confirming your link...'
      : status === 'resetForm'
      ? 'Choose a new password'
      : status === 'expired'
      ? 'Verification link expired'
      : status === 'error'
      ? 'Could not complete link'
      : status === 'signedOutReturn'
      ? 'Ready to continue'
      : isPasswordResetFlow
      ? 'Password updated'
      : 'Email verified!';

  const headerSubtitle =
    status === 'success' && !isPasswordResetFlow
      ? 'Your Qazaqsha account is active and ready to learn.'
      : status === 'expired'
      ? 'Links expire automatically to keep your account secure.'
      : status === 'resetForm'
      ? 'Create a strong password for your Qazaqsha account.'
      : 'Say It the Kazakh Way. · A Living Language. A Clear Path.';

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col">
      <header className="w-full border-b border-[#E2DDD0] bg-white px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#173F35] font-display cursor-pointer"
        >
          <QazaqshaLogo size="md" variant="dark" />
          <span>Qazaqsha</span>
        </button>
        <span className="text-xs text-slate-500 hidden sm:inline">qazaqsha.ai.studio</span>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-xl w-full rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden shadow-xl">
          {/* Forest Green (#173F35) & Heritage Gold (#9B7845) Brand Header */}
          <div className="bg-[#173F35] text-white px-6 sm:px-8 py-7 border-b-2 border-[#9B7845] text-center space-y-3">
            <div className="flex justify-center">
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-[#E7D8BE]/40 flex items-center justify-center">
                {status === 'loading' ? (
                  <RefreshCw className="w-6 h-6 text-[#E7D8BE] animate-spin" />
                ) : status === 'success' ? (
                  <CheckCircle2 className="w-6 h-6 text-[#E7D8BE]" />
                ) : status === 'expired' ? (
                  <Clock className="w-6 h-6 text-[#E7D8BE]" />
                ) : status === 'error' ? (
                  <AlertCircle className="w-6 h-6 text-rose-200" />
                ) : (
                  <QazaqshaLogo size="sm" variant="light" />
                )}
              </div>
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#E7D8BE]">
                <QazaqshaLogo size="sm" variant="light" />
                <span>Qazaqsha</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-display leading-tight">
                {headerTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#DCE7E0] max-w-md mx-auto">
                {headerSubtitle}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6 bg-white">
            {status === 'loading' && (
              <div className="py-8 text-center space-y-3">
                <RefreshCw className="w-7 h-7 text-[#173F35] animate-spin mx-auto" />
                <p className="text-sm text-slate-700">
                  Confirming your secure Qazaqsha link...
                </p>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  {!isPasswordResetFlow && (
                    <div className="text-base font-bold text-[#173F35]">
                      Welcome, {greetingName}!
                    </div>
                  )}
                  {resolvedEmail && (
                    <div className="text-sm font-semibold text-[#9B7845] break-all">
                      {resolvedEmail}
                    </div>
                  )}
                  <p className="text-sm leading-relaxed text-slate-700 max-w-md mx-auto">
                    {message}
                  </p>
                </div>

                {!isPasswordResetFlow && (
                  <div className="grid sm:grid-cols-3 gap-4 py-4 border-y border-[#E2DDD0] text-center sm:text-left">
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">
                        01. Profile Synced
                      </div>
                      <p className="text-xs text-slate-600">
                        Your progress saves across devices.
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">
                        02. Courses Ready
                      </div>
                      <p className="text-xs text-slate-600">
                        Explore A1–C1 lessons and Alphabet Lab.
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">
                        03. Certificates
                      </div>
                      <p className="text-xs text-slate-600">
                        Verified learners can earn QR credentials.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {!isPasswordResetFlow && isVerifiedNow ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onContinueToDashboard) {
                          onContinueToDashboard();
                        } else {
                          onClose();
                        }
                      }}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                    >
                      <span>Continue to Qazaqsha</span>
                      <ArrowRight className="w-4 h-4 text-[#E7D8BE]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth(
                          isPasswordResetFlow
                            ? 'Sign in with your new password to access Qazaqsha.'
                            : 'Sign in with your verified Gmail address to continue to your dashboard.'
                        );
                      }}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                    >
                      <LogIn className="w-4 h-4 text-[#E7D8BE]" />
                      <span>Sign In to Qazaqsha</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {status === 'signedOutReturn' && (
              <div className="space-y-5 text-center">
                <p className="text-sm leading-relaxed text-slate-700 max-w-md mx-auto">
                  {message}
                </p>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('Sign in with your Gmail account to confirm verification and continue learning.');
                    }}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-[#E7D8BE]" />
                    <span>Sign In to Qazaqsha</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full min-h-[42px] py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Back to Qazaqsha
                  </button>
                </div>
              </div>
            )}

            {(status === 'expired' || status === 'error') && (
              <div className="space-y-5">
                <div
                  className={`rounded-xl border p-4 flex items-start gap-3 ${
                    status === 'expired'
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  {status === 'expired' ? (
                    <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 text-xs sm:text-sm">
                    <div className="font-bold">
                      {status === 'expired'
                        ? 'This link is no longer active'
                        : 'Could not verify this link'}
                    </div>
                    <p className="leading-relaxed">{message}</p>
                  </div>
                </div>

                {actionNote && (
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                      actionNoteTone === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {actionNote}
                  </div>
                )}

                <div className="space-y-2.5">
                  {!isPasswordResetFlow && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRefreshStatus()}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <RefreshCw className={`w-4 h-4 text-[#E7D8BE] ${busy ? 'animate-spin' : ''}`} />
                      <span>
                        {busy ? 'Checking status...' : 'Refresh Verification Status'}
                      </span>
                    </button>
                  )}

                  {!isPasswordResetFlow && user && !user.emailVerified ? (
                    <button
                      type="button"
                      disabled={busy || resendCooldown > 0}
                      onClick={() => void handleResendFromError()}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5F5F0] text-[#173F35] border border-[#9B7845]/70 text-xs font-bold hover:bg-[#EAE8DF] disabled:opacity-60 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {resendCooldown > 0
                          ? `Resend Verification Email (${resendCooldown}s)`
                          : 'Resend Verification Email'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth(
                          isPasswordResetFlow
                            ? 'Open the Reset tab to request a fresh password reset link.'
                            : 'Sign in to check your status or request a fresh verification link.'
                        );
                      }}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5F5F0] text-[#173F35] border border-[#9B7845]/70 text-xs font-bold hover:bg-[#EAE8DF] cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>
                        {isPasswordResetFlow
                          ? 'Request New Reset Link'
                          : 'Sign In to Request New Link'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full min-h-[42px] py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Back to Qazaqsha
                  </button>
                </div>
              </div>
            )}

            {status === 'resetForm' && (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                {resolvedEmail && (
                  <div className="text-xs text-slate-600">
                    Resetting password for{' '}
                    <strong className="text-[#173F35]">{resolvedEmail}</strong>
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      minLength={6}
                      required
                      className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Confirm Password
                  </label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F35]"
                  />
                </div>
                {actionNote && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                    {actionNote}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Updating...' : 'Save New Password'}
                </button>
              </form>
            )}

            <div className="rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#9B7845] shrink-0 mt-0.5" />
              <span>
                Security notice: Official Qazaqsha verification links expire automatically and never request your password by email.
              </span>
            </div>
          </div>

          <div className="bg-[#F5F5F0] border-t border-[#E2DDD0] px-6 py-4 text-center space-y-0.5">
            <div className="text-xs font-semibold text-[#173F35]">
              Qazaqsha · Learn. Connect. Belong.
            </div>
            <div className="text-[11px] text-slate-500">
              The Qazaqsha Team · qazaqsha.ai.studio · &copy; 2026 Qazaqsha. All rights reserved.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
