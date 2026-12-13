import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth, getFriendlyAuthError } from '../firebase';
import { QazaqshaLogo } from './QazaqshaLogo';
import {
  completePasswordResetAction,
  getResendCooldownRemaining,
  sendQazaqshaVerificationEmail,
  validatePasswordResetActionCode,
  verifyEmailActionCode,
} from '../utils/emailVerification';

export interface EmailActionParams {
  mode: 'verifyEmail' | 'resetPassword' | 'verifiedReturn';
  oobCode?: string;
}

export function EmailActionModal({
  action,
  user,
  onClose,
  onVerifiedRefresh,
  onOpenAuth,
}: {
  action: EmailActionParams | null;
  user: User | null;
  onClose: () => void;
  onVerifiedRefresh: () => void;
  onOpenAuth: (reason?: string) => void;
}) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'resetForm'>('loading');
  const [resolvedEmail, setResolvedEmail] = useState('');
  const [message, setMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendNote, setResendNote] = useState('');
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
    setResendNote('');

    const run = async () => {
      if (action.mode === 'verifiedReturn') {
        setStatus('loading');
        try {
          if (auth.currentUser) {
            await auth.currentUser.reload();
            if (auth.currentUser.emailVerified) {
              await auth.currentUser.getIdToken(true);
              if (!cancelled) {
                setResolvedEmail(auth.currentUser.email || '');
                setStatus('success');
                setMessage(
                  'Your email address is verified. Welcome to Qazaqsha—your student profile and synced learning progress are now active.'
                );
                onVerifiedRefreshRef.current();
              }
              return;
            }
          }
          if (!cancelled) {
            setStatus('success');
            setMessage(
              auth.currentUser
                ? 'Thanks for returning from Gmail. Click below if you need to finish confirming your verification status.'
                : 'Your email verification link was opened. Sign in with your verified Gmail account to access your Qazaqsha learning workspace.'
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
          setStatus('error');
          setMessage('Verification code is missing from this link. Please request a fresh verification email.');
          return;
        }
        setStatus('loading');
        try {
          const res = await verifyEmailActionCode(action.oobCode);
          if (cancelled) return;
          setResolvedEmail(res.email || auth.currentUser?.email || '');
          setStatus('success');
          setMessage(
            'Thank you for verifying your email address. Your Qazaqsha account is now active.'
          );
          onVerifiedRefreshRef.current();
        } catch (err) {
          if (cancelled) return;
          setStatus('error');
          setMessage(getFriendlyAuthError(err));
          if (auth.currentUser) {
            setResendCooldown(getResendCooldownRemaining(auth.currentUser.uid));
          }
        }
        return;
      }

      if (action.mode === 'resetPassword') {
        if (!action.oobCode) {
          setStatus('error');
          setMessage('Password reset code is missing or invalid. Please request a new reset email.');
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
          setStatus('error');
          setMessage(getFriendlyAuthError(err));
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [action]);

  if (!action) return null;

  const greetingName =
    user?.displayName?.trim() ||
    (resolvedEmail ? resolvedEmail.split('@')[0] : '') ||
    'Learner';

  const handleResendFromError = async () => {
    if (!user || resendCooldown > 0) return;
    setBusy(true);
    setResendNote('');
    try {
      const result = await sendQazaqshaVerificationEmail(user);
      if (result.status === 'already_verified') {
        setStatus('success');
        setMessage('Your email is already verified! Welcome to Qazaqsha.');
        onVerifiedRefresh();
      } else if (result.status === 'cooldown') {
        setResendCooldown(result.remainingSeconds);
        setResendNote(`Please wait ${result.remainingSeconds}s before requesting another link.`);
      } else {
        setResendCooldown(result.remainingSeconds);
        setResendNote(`A fresh verification email has been sent to ${user.email}.`);
      }
    } catch (err) {
      setResendNote(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!action.oobCode) return;
    if (newPassword.length < 6) {
      setResendNote('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResendNote('Passwords do not match.');
      return;
    }
    setBusy(true);
    setResendNote('');
    try {
      await completePasswordResetAction(action.oobCode, newPassword);
      setStatus('success');
      setMessage('Your password has been updated. You can now sign in to Qazaqsha with your new password.');
    } catch (err) {
      setResendNote(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0] overflow-hidden shadow-2xl">
        {/* Forest Green (#173F35) & Heritage Gold (#9B7845) Brand Header */}
        <div className="bg-[#173F35] text-white px-6 py-5 border-b-2 border-[#9B7845] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2.5 text-sm font-bold tracking-wide text-[#E7D8BE]">
              <QazaqshaLogo size="sm" variant="light" />
              <span>Qazaqsha</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display">
              {status === 'loading'
                ? 'Verifying Your Email...'
                : status === 'resetForm'
                ? 'Choose a New Password'
                : status === 'error'
                ? 'Verification Link Issue'
                : 'Welcome to Qazaqsha!'}
            </h2>
            <p className="text-xs text-[#D5E3DA]">Your Gateway to the Kazakh Language.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification status"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7 space-y-5 bg-white">
          {status === 'loading' && (
            <div className="py-6 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-[#173F35] animate-spin mx-auto" />
              <p className="text-sm text-slate-700">
                Confirming your secure Qazaqsha verification link...
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#173F35] shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm text-slate-800">
                  <div className="text-xs font-semibold text-[#9B7845]">
                    Hello {greetingName},
                  </div>
                  {resolvedEmail && (
                    <div className="font-semibold text-[#173F35]">{resolvedEmail}</div>
                  )}
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700">{message}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {user?.emailVerified ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#E7D8BE]" />
                    <span>Continue to Qazaqsha</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('Sign in with your verified Gmail address to access your learning workspace.');
                    }}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-[#E7D8BE]" />
                    <span>Sign In to Qazaqsha</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-950">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs sm:text-sm">
                  <div className="font-bold">Could not verify this link</div>
                  <p className="leading-relaxed">{message}</p>
                </div>
              </div>

              {resendNote && (
                <div className="rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] px-3.5 py-2.5 text-xs text-[#173F35] font-medium">
                  {resendNote}
                </div>
              )}

              <div className="space-y-2.5">
                {user && !user.emailVerified ? (
                  <button
                    type="button"
                    disabled={busy || resendCooldown > 0}
                    onClick={() => void handleResendFromError()}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>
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
                      onOpenAuth('Sign in to verify your email or request a fresh verification link.');
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In to Request New Link</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[40px] py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Continue browsing
                </button>
              </div>
            </div>
          )}

          {status === 'resetForm' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              {resolvedEmail && (
                <div className="text-xs text-slate-600">
                  Resetting password for <strong className="text-[#173F35]">{resolvedEmail}</strong>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">New Password</label>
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
                <label className="text-xs font-semibold text-slate-700 block">Confirm Password</label>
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
              {resendNote && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                  {resendNote}
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}

          <div className="rounded-lg bg-[#F5F5F0] border border-[#E2DDD0] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#9B7845] shrink-0 mt-0.5" />
            <span>
              Security Notice: Official Qazaqsha verification links expire automatically and never request your password by email.
            </span>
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
