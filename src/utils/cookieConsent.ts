export type CookieCategory = 'essential' | 'preferences' | 'analytics';

export type CookieConsentMethod = 'accept_all' | 'essential_only' | 'custom';

export interface CookieConsentState {
  version: number;
  decidedAt: string;
  method: CookieConsentMethod;
  categories: {
    essential: true;
    preferences: boolean;
    analytics: boolean;
  };
}

export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_STORAGE_KEY = 'qazaqsha_cookie_consent_v1';
export const COOKIE_POLICY_UPDATED_LABEL = 'December 2026';

type ConsentListener = (state: CookieConsentState | null) => void;
const listeners = new Set<ConsentListener>();

function emit(state: CookieConsentState | null) {
  listeners.forEach((listener) => {
    try {
      listener(state);
    } catch {
      // Keep other listeners running
    }
  });
}

function isValidConsent(raw: unknown): raw is CookieConsentState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<CookieConsentState>;
  if (candidate.version !== COOKIE_CONSENT_VERSION) return false;
  if (typeof candidate.decidedAt !== 'string' || !candidate.decidedAt) return false;
  if (
    candidate.method !== 'accept_all' &&
    candidate.method !== 'essential_only' &&
    candidate.method !== 'custom'
  ) {
    return false;
  }
  if (!candidate.categories || typeof candidate.categories !== 'object') return false;
  return (
    candidate.categories.essential === true &&
    typeof candidate.categories.preferences === 'boolean' &&
    typeof candidate.categories.analytics === 'boolean'
  );
}

export function loadCookieConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidConsent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(
  categories: { preferences: boolean; analytics: boolean },
  method: CookieConsentMethod
): CookieConsentState {
  const next: CookieConsentState = {
    version: COOKIE_CONSENT_VERSION,
    decidedAt: new Date().toISOString(),
    method,
    categories: {
      essential: true,
      preferences: Boolean(categories.preferences),
      analytics: Boolean(categories.analytics),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures gracefully
    }
  }
  emit(next);
  return next;
}

export function acceptAllCookies(): CookieConsentState {
  return saveCookieConsent({ preferences: true, analytics: true }, 'accept_all');
}

export function acceptEssentialCookiesOnly(): CookieConsentState {
  return saveCookieConsent({ preferences: false, analytics: false }, 'essential_only');
}

export function hasConsent(category: CookieCategory): boolean {
  if (category === 'essential') return true;
  const state = loadCookieConsent();
  if (!state) return false;
  return Boolean(state.categories[category]);
}

export function subscribeCookieConsent(listener: ConsentListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function formatConsentDate(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function getConsentSummaryLabel(state: CookieConsentState | null): string {
  if (!state) return 'No choice saved yet';
  if (state.method === 'accept_all') return 'All categories accepted';
  if (state.method === 'essential_only') return 'Essential only';
  const enabled: string[] = ['Essential'];
  if (state.categories.preferences) enabled.push('Preferences');
  if (state.categories.analytics) enabled.push('Analytics');
  return enabled.join(' · ');
}
