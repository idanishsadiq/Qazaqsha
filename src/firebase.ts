import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'en';
export const firebaseProjectId = firebaseConfig.projectId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const GMAIL_REGEX = /^[^@\s]+@(gmail|googlemail)\.com$/i;

export function isGmailAddress(email: string): boolean {
  return GMAIL_REGEX.test(email.trim());
}

export const ADMIN_EMAIL = 'idanishsadiq@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

const E164_PHONE_REGEX = /^\+[1-9]\d{6,14}$/;

export function normalizeE164Phone(countryCode: string, localInput: string): string {
  const trimmed = localInput.trim();
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/\D/g, '');
  }
  const ccDigits = countryCode.replace(/\D/g, '');
  let localDigits = trimmed.replace(/\D/g, '');
  // Strip single leading trunk 0 when full country code is prefixed (e.g., 0701 -> +7701)
  if (localDigits.startsWith('0') && localDigits.length > 7) {
    localDigits = localDigits.replace(/^0+/, '');
  }
  return ccDigits ? `+${ccDigits}${localDigits}` : `+${localDigits}`;
}

export function isValidE164Phone(phone: string): boolean {
  return E164_PHONE_REGEX.test(phone.trim());
}

export function getAuthErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code || '');
  }
  return '';
}

export function getFriendlyAuthError(err: unknown): string {
  const code = getAuthErrorCode(err);
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this Gmail address already exists. Please sign in with your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid Gmail address (for example, name@gmail.com).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect Gmail address or password. Please check your details or use Forgot password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before completing this verification.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid phone number in international format (for example, +7 701 123 4567).';
    case 'auth/invalid-verification-code':
      return 'The 6-digit OTP code is incorrect. Please check the SMS and try again.';
    case 'auth/code-expired':
      return 'That OTP code has expired. Click Resend OTP to receive a fresh code.';
    case 'auth/missing-verification-code':
      return 'Please enter the 6-digit OTP code sent to your phone.';
    case 'auth/credential-already-in-use':
      return 'This phone number or Gmail is already linked to another Qazaqsha account. Try signing in directly with Phone + OTP.';
    case 'auth/provider-already-linked':
      return 'This verification method is already linked to your account.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA check could not be completed. Please solve the verification challenge and try again.';
    case 'auth/unauthorized-domain':
      return 'This app domain is not yet authorized in Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/billing-not-enabled':
      return 'Firebase SMS Phone Auth requires SMS/Blaze billing or Firebase Console test phone numbers to send real SMS OTPs.';
    case 'auth/quota-exceeded':
      return 'SMS OTP quota exceeded for this Firebase project. Try again later or check Firebase Console Auth quotas.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method (Email/Password or Phone) is not enabled yet in Firebase Console > Authentication > Sign-in method.';
    case 'auth/expired-action-code':
      return 'This verification link has expired. Please request a fresh verification email.';
    case 'auth/invalid-action-code':
      return 'This verification link is invalid or has already been used. If you already verified your email, click Continue or Sign In.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact Qazaqsha support.';
    case 'auth/unauthorized-continue-uri':
    case 'auth/invalid-continue-uri':
      return 'The redirect domain is not yet authorized in Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this Gmail using a different sign-in method. Try signing in with your email and password.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Please check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}
