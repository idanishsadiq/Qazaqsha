import { useEffect, useState } from 'react';
import { signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  RefreshCw,
  X,
} from 'lucide-react';
import { auth, getFriendlyAuthError } from '../firebase';
import { registerPendingSignup } from '../utils/firestoreSync';
import {
  getResendCooldownRemaining,
  hasRecentVerificationBeenSent,
  refreshCurrentUserVerification,
  sendQazaqshaVerificationEmail,
} from '../utils/emailVerification';
import { QazaqshaLogo } from './QazaqshaLogo';

export function VerificationWaitingView({
  user,
  variant = 'modal',
  initialSyncWarning = '',
  initialError = '',
  initialInfo = '',
  onClose,
  onVerifiedRefresh,
}: {
  user: User;
  variant?: 'modal' | 'page';
  initialSyncWarning?: string;
  initialError?: string;
  initialInfo?: string;
  onClose: () => void;
  onVerifiedRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [infoMsg, setInfoMsg] = useState(initialInfo);
  const [syncWarning, setSyncWarning] = useState(initialSyncWarning);
  const [resendCooldown, setResendCooldown] = useState(() =>
    getResendCooldownRemaining(user.uid)
  );

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  useEffect(() => {
    setInfoMsg(initialInfo);
  }, [initialInfo]);

  useEffect(() => {
    setSyncWarning(initialSyncWarning);
  }, [initialSyncWarning]);

  useEffect(() => {
    setResendCooldown(getResendCooldownRemaining(user.uid));
  }, [user.uid]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const checkStatus = async (silent = false) => {
    if (!auth.currentUser) return;
    if (!silent) {
      setBusy(true);
      setError('');
      setInfoMsg('');
    }
    try {
      const result = await refreshCurrentUserVerification();
      if (result.verified) {
        onVerifiedRefresh();
      } else if (!silent) {
        setError(
          'Your email is not verified yet. Open the verification email in your Gmail inbox (check Spam or Promotions if needed), click the link inside, then tap check again.'
        );
      }
    } catch (err) {
      if (!silent) setError(getFriendlyAuthError(err));
    } finally {
      if (!silent) setBusy(false);
    }
  };

  useEffect(() => {
    const onFocus = () => void checkStatus(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user.uid]);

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
      setInfoMsg(
        `A fresh verification email has been sent to ${user.email}. Please check your Inbox, Spam, or Promotions folder.`
      );
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRetryProfileSync = async () => {
    if (!user.email) return;
    setBusy(true);
    setSyncWarning('');
    setError('');
    try {
      await user.getIdToken(true);
      await registerPendingSignup(
        user.uid,
        user.email,
        auth.currentUser?.displayName || user.displayName,
        user.photoURL
      );
      setInfoMsg('Your learner profile is now synchronized with Qazaqsha.');
    } catch (err) {
      setSyncWarning(
        err instanceof Error
          ? err.message
          : 'Could not sync your learner profile yet. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const learnerGreeting =
    user.displayName?.trim() || (user.email ? user.email.split('@')[0] : '') || 'Learner';
  const alreadySent = hasRecentVerificationBeenSent(user.uid);
  const isPage = variant === 'page';

  const card = (
    <div
      className={`w-full rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden shadow-xl ${
        isPage ? 'max-w-xl' : 'max-w-lg max-h-[92vh] overflow-y-auto'
      }`}
    >
      {/* Heritage Header */}
      <div className="bg-[#173F35] text-white px-6 sm:px-8 py-6 sm:py-7 border-b-2 border-[#9B7845] flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2.5 text-sm font-bold tracking-wide text-[#E7D8BE]">
            <QazaqshaLogo size="sm" variant="light" />
            <span>Qazaqsha</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-display leading-tight">
            Check your Gmail inbox
          </h2>
          <p className="text-xs sm:text-sm text-[#DCE7E0]">
            One quick step to activate your account and sync your Kazakh progress.
          </p>
        </div>
        {!isPage && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Continue browsing"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7D8BE]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-6 sm:p-8 space-y-6 bg-white">
        {/* Greeting + Email Highlight */}
        <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <p className="text-base font-bold text-[#173F35]">
            Hello, {learnerGreeting}!
          </p>
          <p>
            Thank you for joining Qazaqsha. We sent a verification link to{' '}
            <strong className="text-[#173F35] underline break-all">{user.email}</strong>.
          </p>
          <p className="text-xs text-slate-500">
            This page updates automatically as soon as you verify your email in Gmail. If you did
            not create an account, you can safely ignore that email.
          </p>
        </div>

        {/* Clean 3-Step Horizontal / Stacked Guide */}
        <div className="grid sm:grid-cols-3 gap-4 py-4 border-y border-[#E2DDD0]">
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">01. Open Gmail</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Check Inbox, Spam, or Promotions for Qazaqsha.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">02. Click the link</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Follow the verification link inside the message.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#9B7845] tracking-wider">03. Start learning</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Return here and tap Continue to unlock sync.
            </p>
          </div>
        </div>

        {/* Quiet Delivery Status Line */}
        <div className="flex items-start gap-3 text-xs text-slate-600">
          <Mail className="w-4 h-4 text-[#173F35] shrink-0 mt-0.5" />
          <span>
            {alreadySent
              ? 'Verification email sent. It usually arrives within a minute.'
              : 'Waiting for email verification confirmation.'}{' '}
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#173F35] hover:underline whitespace-nowrap"
            >
              <span>Open Gmail</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </span>
        </div>

        {syncWarning && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-950 space-y-2">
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
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void checkStatus(false)}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] disabled:opacity-50 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F35]"
          >
            {busy ? (
              <RefreshCw className="w-4 h-4 animate-spin text-[#E7D8BE]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#E7D8BE]" />
            )}
            <span>
              {busy ? 'Checking status...' : "I've Verified My Email — Check Status"}
            </span>
          </button>

          <button
            type="button"
            disabled={busy || resendCooldown > 0}
            onClick={() => void handleResend()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F5F5F0] text-[#173F35] border border-[#9B7845]/70 text-xs font-bold hover:bg-[#EAE8DF] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span className="tabular-nums">
              {resendCooldown > 0
                ? `Resend Verification Email (${resendCooldown}s)`
                : 'Resend Verification Email'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void signOut(auth)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Use another Gmail</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors"
            >
              {isPage ? 'Back to Qazaqsha' : 'Continue browsing'}
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-[#F5F5F0] border-t border-[#E2DDD0] px-6 py-4 text-center space-y-0.5">
        <div className="text-xs font-semibold text-[#173F35]">
          Qazaqsha · Learn. Connect. Belong.
        </div>
        <div className="text-[11px] text-slate-500">
          The Qazaqsha Team · qazaqsha.ai.studio · &copy; 2026 Qazaqsha. All rights reserved.
        </div>
      </div>
    </div>
  );

  if (isPage) {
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
        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">{card}</main>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      {card}
    </div>
  );
}
