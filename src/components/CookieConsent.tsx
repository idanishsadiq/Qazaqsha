import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie, Lock, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  acceptAllCookies,
  acceptEssentialCookiesOnly,
  COOKIE_CONSENT_VERSION,
  COOKIE_POLICY_UPDATED_LABEL,
  formatConsentDate,
  getConsentSummaryLabel,
  saveCookieConsent,
  type CookieConsentState,
} from '../utils/cookieConsent';

export function CookieBanner({
  visible,
  onConsentSaved,
  onOpenCustomize,
  onOpenPrivacy,
  onOpenTerms,
}: {
  visible: boolean;
  onConsentSaved: (next: CookieConsentState) => void;
  onOpenCustomize: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="region"
          aria-label="Cookie and privacy preferences"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed bottom-24 left-3 right-3 md:bottom-5 md:left-5 md:right-auto md:w-[404px] z-40 rounded-2xl bg-[#102922] text-[#F5F5F0] border border-[#C4A063]/45 shadow-xl overflow-hidden"
        >
          <div className="h-0.5 w-full bg-gradient-to-r from-[#9B7845] via-[#E7D8BE] to-[#9B7845]" />
          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#173F35] border border-[#C4A063]/40 text-[#E7D8BE] flex items-center justify-center shrink-0">
                <Cookie className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-bold tracking-tight text-[#F5F5F0] font-display">
                  Your privacy on Qazaqsha
                </h2>
                <p className="text-xs leading-relaxed text-[#E7D8BE]/90">
                  We use essential storage to keep sign-in and learning progress working, plus
                  optional preferences and analytics you control.{' '}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="underline underline-offset-2 text-[#E7D8BE] hover:text-white font-semibold cursor-pointer"
                  >
                    Privacy
                  </button>{' '}
                  ·{' '}
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    className="underline underline-offset-2 text-[#E7D8BE] hover:text-white font-semibold cursor-pointer"
                  >
                    Terms
                  </button>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
              <button
                type="button"
                onClick={() => onConsentSaved(acceptAllCookies())}
                className="col-span-2 sm:flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#C4A063] hover:bg-[#E7D8BE] text-[#102922] text-xs font-extrabold transition-colors cursor-pointer"
              >
                Accept All
              </button>
              <button
                type="button"
                onClick={() => onConsentSaved(acceptEssentialCookiesOnly())}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-[#F5F5F0] border border-[#E7D8BE]/25 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={onOpenCustomize}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-transparent hover:bg-white/10 text-[#E7D8BE] border border-[#C4A063]/40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Customize</span>
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

interface ToggleRowProps {
  id: string;
  title: string;
  description: string;
  examples: string;
  checked: boolean;
  locked?: boolean;
  onToggle?: (next: boolean) => void;
}

function PreferenceToggleRow({
  id,
  title,
  description,
  examples,
  checked,
  locked = false,
  onToggle,
}: ToggleRowProps) {
  return (
    <div className="rounded-xl bg-white border border-[#E2DDD0] p-4 space-y-2">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={id}
              className="text-sm font-bold text-[#102922] font-display cursor-pointer"
            >
              {title}
            </label>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-data font-semibold uppercase tracking-wider text-[#173F35] bg-[#F5F5F0] border border-[#E2DDD0] px-1.5 py-0.5 rounded">
              {locked ? (
                <>
                  <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Always On</span>
                </>
              ) : checked ? (
                <span>Enabled</span>
              ) : (
                <span className="text-slate-500">Off</span>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
        </div>

        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={locked}
          onClick={() => onToggle?.(!checked)}
          className={`relative shrink-0 mt-0.5 w-11 h-6 rounded-full border transition-colors ${
            locked
              ? 'bg-[#173F35]/80 border-[#173F35] cursor-not-allowed opacity-85'
              : checked
                ? 'bg-[#173F35] border-[#173F35] cursor-pointer'
                : 'bg-slate-200 border-slate-300 cursor-pointer hover:bg-slate-300/80'
          }`}
        >
          <span
            className={`block w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
              checked ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
          <span className="sr-only">
            {locked ? `${title} is always enabled` : `Toggle ${title}`}
          </span>
        </button>
      </div>
      <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
        <span className="font-semibold text-slate-700">Includes:</span> {examples}
      </p>
    </div>
  );
}

export function CookiePreferencesModal({
  open,
  currentConsent,
  onClose,
  onConsentSaved,
  onOpenPrivacy,
}: {
  open: boolean;
  currentConsent: CookieConsentState | null;
  onClose: () => void;
  onConsentSaved: (next: CookieConsentState) => void;
  onOpenPrivacy: () => void;
}) {
  const [preferencesEnabled, setPreferencesEnabled] = useState(
    currentConsent ? currentConsent.categories.preferences : true
  );
  const [analyticsEnabled, setAnalyticsEnabled] = useState(
    currentConsent ? currentConsent.categories.analytics : false
  );
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setPreferencesEnabled(currentConsent ? currentConsent.categories.preferences : true);
    setAnalyticsEnabled(currentConsent ? currentConsent.categories.analytics : false);
    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, currentConsent]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#102922]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-prefs-title"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#F5F5F0] border border-[#9B7845]/50 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#102922] text-[#F5F5F0] px-5 py-4 flex items-start justify-between gap-3 border-b border-[#C4A063]/35">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#173F35] border border-[#C4A063]/40 text-[#E7D8BE] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="cookie-prefs-title"
                    className="text-base font-bold text-[#F5F5F0] font-display"
                  >
                    Cookie &amp; Storage Preferences
                  </h2>
                  <p className="text-[11px] text-[#E7D8BE]/85 font-mono-data mt-0.5">
                    Policy v{COOKIE_CONSENT_VERSION} · Updated {COOKIE_POLICY_UPDATED_LABEL}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close cookie preferences"
                className="min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center text-[#E7D8BE] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3 overflow-y-auto">
              <div className="rounded-xl bg-[#E7D8BE]/35 border border-[#9B7845]/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#102922]">
                <span>
                  <span className="font-semibold">Current setting:</span>{' '}
                  {getConsentSummaryLabel(currentConsent)}
                </span>
                {currentConsent && (
                  <span className="font-mono-data text-[11px] text-[#173F35]">
                    Saved {formatConsentDate(currentConsent.decidedAt)}
                  </span>
                )}
              </div>

              <PreferenceToggleRow
                id="consent-essential"
                title="Essential & Security"
                description="Required for Qazaqsha to function reliably, protect your session, preserve active lesson progress, and remember your privacy decision."
                examples="Sign-in session, CSRF & security checks, guest progress state, cookie consent choice."
                checked={true}
                locked={true}
              />

              <PreferenceToggleRow
                id="consent-preferences"
                title="Preferences & Audio Cache"
                description="Helps Qazaqsha remember your study settings and speed up repeated Kazakh audio playback."
                examples="Transliteration toggle, voice/playback speed, study filter selections, local TTS audio cache."
                checked={preferencesEnabled}
                onToggle={setPreferencesEnabled}
              />

              <PreferenceToggleRow
                id="consent-analytics"
                title="Analytics & Personalization"
                description="Optional anonymous usage insights that help us improve lessons, pacing, and mobile usability. Off until you opt in."
                examples="Aggregate page-flow trends and anonymized study experience feedback (no ad tracking)."
                checked={analyticsEnabled}
                onToggle={setAnalyticsEnabled}
              />

              <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
                You can update these choices anytime from <strong>Cookie Settings</strong> in the
                footer. Read our full{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrivacy();
                  }}
                  className="text-[#173F35] font-semibold underline hover:text-[#102922] cursor-pointer"
                >
                  Privacy Policy
                </button>{' '}
                for details on data handling and retention.
              </p>
            </div>

            {/* Footer actions */}
            <div className="px-5 py-4 bg-white border-t border-[#E2DDD0] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onConsentSaved(acceptEssentialCookiesOnly());
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer transition-colors"
              >
                Essential Only
              </button>
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onConsentSaved(
                      saveCookieConsent(
                        { preferences: preferencesEnabled, analytics: analyticsEnabled },
                        'custom'
                      )
                    );
                    onClose();
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E7D8BE]/45 hover:bg-[#E7D8BE]/75 border border-[#9B7845]/50 text-[#102922] text-xs font-bold cursor-pointer transition-colors"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConsentSaved(acceptAllCookies());
                    onClose();
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#173F35] hover:bg-[#102922] text-[#F5F5F0] text-xs font-bold cursor-pointer transition-colors"
                >
                  Accept All
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
