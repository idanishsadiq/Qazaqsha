import { useState } from 'react';
import { Check, Copy, CreditCard, ExternalLink, Mail } from 'lucide-react';
import type { PaymentSettings } from '../types';
import { CERTIFICATE_PRICE_KZT, LEVEL_PRICE_KZT, QAZAQSHA_CONTACT } from '../utils/storage';

export function InstagramGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export function XGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function ContactHub({
  paymentSettings,
  compact = false,
  onOpenUnlock,
}: {
  paymentSettings?: PaymentSettings;
  compact?: boolean;
  onOpenUnlock?: () => void;
}) {
  const [copiedField, setCopiedField] = useState<'kaspi' | 'email' | 'instagram' | 'twitter' | ''>('');

  const kaspiNumber =
    paymentSettings?.kaspiPhoneOrLink?.trim() || QAZAQSHA_CONTACT.kaspiNumber;
  const recipientName =
    paymentSettings?.recipientName?.trim() || QAZAQSHA_CONTACT.recipientName;
  const email = paymentSettings?.supportEmail?.trim() || QAZAQSHA_CONTACT.email;
  const instagram =
    paymentSettings?.instagramHandle?.trim() || QAZAQSHA_CONTACT.instagram;
  const igUsername = instagram.replace(/^@/, '');
  const twitter = QAZAQSHA_CONTACT.twitter;

  const copyValue = async (
    field: 'kaspi' | 'email' | 'instagram' | 'twitter',
    value: string
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const mailtoHref = `mailto:${email}?subject=${encodeURIComponent(
    'Qazaqsha Payment & Course Support'
  )}`;

  return (
    <section
      className={`rounded-2xl bg-white border border-slate-200 ${
        compact ? 'p-5 sm:p-6 space-y-4' : 'p-7 sm:p-9 space-y-6'
      }`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-teal-700">
            Direct Support &amp; Kaspi Verification · {email} · {instagram} · X {twitter}
          </div>
          <h2
            className={`${
              compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
            } font-bold text-[#0F2447]`}
          >
            Contact Qazaqsha &amp; Direct Kaspi Payment
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Send level ({LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸) or certificate (
            {CERTIFICATE_PRICE_KZT.toLocaleString('en-US')} ₸) payments directly via Kaspi to{' '}
            <strong className="font-mono-data text-[#0F2447]">{kaspiNumber}</strong>, or reach us
            anytime on Mail, Instagram, or X ({twitter}) for receipt verification and help.
          </p>
        </div>

        {onOpenUnlock && (
          <button
            type="button"
            onClick={onOpenUnlock}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Submit Payment Confirmation</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Kaspi Payment Number */}
        <div className="rounded-xl bg-[#0F2447] text-white p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-teal-300 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" />
                <span>Kaspi Gold / Transfer</span>
              </span>
              <span className="tabular-nums">Direct</span>
            </div>
            <div className="text-xl font-extrabold font-mono-data tracking-tight">
              {kaspiNumber}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              Recipient: <strong className="text-white">{recipientName}</strong>. Paid modules unlock
              after payment is received at this Kaspi number.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-white/15">
            <button
              type="button"
              onClick={() => void copyValue('kaspi', kaspiNumber)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#0F2447] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'kaspi' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedField === 'kaspi' ? 'Kaspi Copied' : 'Copy Kaspi Number'}</span>
            </button>
          </div>
        </div>

        {/* Card 2: Mail Interface */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#1E4D8C] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4" />
                <span>Official Mail</span>
              </span>
              <span>Support &amp; Receipts</span>
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-data text-[#0F2447] break-all">
              {email}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Email your Kaspi payment screenshot, certificate name check, or course questions
              directly to Qazaqsha.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Write Email</span>
            </a>
            <button
              type="button"
              onClick={() => void copyValue('email', email)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'email' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Card 3: Instagram Interface */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-teal-700 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <InstagramGlyph className="w-4 h-4" />
                <span>Instagram</span>
              </span>
              <span>Lessons &amp; DMs</span>
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-data text-[#0F2447]">
              {instagram}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Follow daily Kazakh vocabulary posts and message us directly on Instagram for quick
              payment verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
            <a
              href={`https://instagram.com/${igUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <InstagramGlyph className="w-3.5 h-3.5" />
              <span>Open Instagram</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => void copyValue('instagram', instagram)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'instagram' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedField === 'instagram' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Card 4: X (Twitter) Interface */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#0F2447] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <XGlyph className="w-4 h-4" />
                <span>X (Twitter)</span>
              </span>
              <span>Updates &amp; Threads</span>
            </div>
            <div className="text-sm sm:text-base font-bold font-mono-data text-[#0F2447]">
              {twitter}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Follow daily Kazakh phrases, pronunciation notes, and Qazaqsha announcements on X.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
            <a
              href={QAZAQSHA_CONTACT.twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <XGlyph className="w-3.5 h-3.5" />
              <span>Open X</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => void copyValue('twitter', twitter)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'twitter' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedField === 'twitter' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
