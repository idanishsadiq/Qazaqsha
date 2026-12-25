import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  sendEmailVerification,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  type ActionCodeSettings,
  type User,
} from 'firebase/auth';
import { auth, getAuthErrorCode } from '../firebase';

export const VERIFICATION_RESEND_COOLDOWN_SEC = 60;

const SENT_AT_KEY_PREFIX = 'qazaqsha_verify_sent_at_';
const PENDING_EMAIL_SESSIONS = new Map<string, Promise<SendVerificationResult>>();

export interface SendVerificationResult {
  status: 'sent' | 'already_verified' | 'cooldown';
  remainingSeconds: number;
  usedDefaultFallback: boolean;
}

export function getVerificationActionCodeSettings(): ActionCodeSettings | undefined {
  if (typeof window === 'undefined') return undefined;
  const origin = window.location.origin;
  if (!origin || origin === 'null') return undefined;
  return {
    url: `${origin}/?verifiedReturn=1`,
    handleCodeInApp: false,
  };
}

export function getPasswordResetActionCodeSettings(): ActionCodeSettings | undefined {
  if (typeof window === 'undefined') return undefined;
  const origin = window.location.origin;
  if (!origin || origin === 'null') return undefined;
  return {
    url: `${origin}/?passwordResetReturn=1`,
    handleCodeInApp: false,
  };
}

export function getResendCooldownRemaining(uid: string): number {
  if (!uid || typeof sessionStorage === 'undefined') return 0;
  try {
    const raw = sessionStorage.getItem(`${SENT_AT_KEY_PREFIX}${uid}`);
    if (!raw) return 0;
    const sentAt = Number(raw);
    if (!Number.isFinite(sentAt) || sentAt <= 0) return 0;
    const elapsedSec = Math.floor((Date.now() - sentAt) / 1000);
    return Math.max(0, VERIFICATION_RESEND_COOLDOWN_SEC - elapsedSec);
  } catch {
    return 0;
  }
}

export function hasRecentVerificationBeenSent(uid: string): boolean {
  if (!uid || typeof sessionStorage === 'undefined') return false;
  try {
    return Boolean(sessionStorage.getItem(`${SENT_AT_KEY_PREFIX}${uid}`));
  } catch {
    return false;
  }
}

function recordVerificationSent(uid: string): void {
  if (!uid || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(`${SENT_AT_KEY_PREFIX}${uid}`, String(Date.now()));
  } catch {
    // Ignore storage restriction in private browsing
  }
}

export async function sendQazaqshaVerificationEmail(
  user: User
): Promise<SendVerificationResult> {
  const inflight = PENDING_EMAIL_SESSIONS.get(user.uid);
  if (inflight) return inflight;

  const task = (async (): Promise<SendVerificationResult> => {
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        return {
          status: 'already_verified',
          remainingSeconds: 0,
          usedDefaultFallback: false,
        };
      }

      const remaining = getResendCooldownRemaining(user.uid);
      if (remaining > 0) {
        return {
          status: 'cooldown',
          remainingSeconds: remaining,
          usedDefaultFallback: false,
        };
      }

      const settings = getVerificationActionCodeSettings();
      let usedDefaultFallback = false;

      if (settings) {
        try {
          await sendEmailVerification(user, settings);
        } catch (err) {
          const code = getAuthErrorCode(err);
          if (
            code === 'auth/unauthorized-continue-uri' ||
            code === 'auth/invalid-continue-uri' ||
            code === 'auth/missing-continue-uri'
          ) {
            await sendEmailVerification(user);
            usedDefaultFallback = true;
          } else {
            throw err;
          }
        }
      } else {
        await sendEmailVerification(user);
        usedDefaultFallback = true;
      }

      recordVerificationSent(user.uid);
      return {
        status: 'sent',
        remainingSeconds: VERIFICATION_RESEND_COOLDOWN_SEC,
        usedDefaultFallback,
      };
    } finally {
      PENDING_EMAIL_SESSIONS.delete(user.uid);
    }
  })();

  PENDING_EMAIL_SESSIONS.set(user.uid, task);
  return task;
}

export async function sendQazaqshaPasswordResetEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const settings = getPasswordResetActionCodeSettings();
  if (settings) {
    try {
      await sendPasswordResetEmail(auth, cleanEmail, settings);
      return;
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (
        code === 'auth/unauthorized-continue-uri' ||
        code === 'auth/invalid-continue-uri' ||
        code === 'auth/missing-continue-uri'
      ) {
        await sendPasswordResetEmail(auth, cleanEmail);
        return;
      }
      throw err;
    }
  }
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function refreshCurrentUserVerification(): Promise<{
  verified: boolean;
  email: string;
  displayName: string;
}> {
  const current = auth.currentUser;
  if (!current) {
    return { verified: false, email: '', displayName: '' };
  }
  await current.reload();
  if (current.emailVerified) {
    await current.getIdToken(true);
  }
  return {
    verified: Boolean(current.emailVerified),
    email: current.email || '',
    displayName: current.displayName || '',
  };
}

export async function verifyEmailActionCode(oobCode: string): Promise<{
  email: string;
  alreadyVerified: boolean;
}> {
  try {
    const info = await checkActionCode(auth, oobCode);
    const email = info.data.email || '';
    await applyActionCode(auth, oobCode);
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
    }
    return { email: email || auth.currentUser?.email || '', alreadyVerified: false };
  } catch (err) {
    const code = getAuthErrorCode(err);
    if (
      (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') &&
      auth.currentUser
    ) {
      await auth.currentUser.reload().catch(() => undefined);
      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true).catch(() => undefined);
        return { email: auth.currentUser.email || '', alreadyVerified: true };
      }
    }
    throw err;
  }
}

export async function validatePasswordResetActionCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function completePasswordResetAction(
  oobCode: string,
  newPassword: string
): Promise<void> {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

