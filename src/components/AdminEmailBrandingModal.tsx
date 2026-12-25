import { useState } from 'react';
import { Check, Copy, MailCheck, ShieldCheck, X } from 'lucide-react';

const EMAIL_BRANDING_FIELDS = [
  { label: 'Application Name (Public-facing)', value: 'Qazaqsha' },
  { label: 'Sender Display Name', value: 'Qazaqsha Team' },
  { label: 'Reply-To / Support Email', value: 'hello.qazaqsha@gmail.com' },
  { label: 'Website URL', value: 'https://qazaqsha.ai.studio' },
  {
    label: 'Verification Email Subject',
    value: 'Welcome to Qazaqsha – Verify Your Email Address',
  },
];

const VERIFICATION_PLAIN_BODY = `Welcome to Qazaqsha!

Hello, %DISPLAY_NAME%!

Thank you for joining Qazaqsha. We're excited to have you as part of our growing community.

Please follow the link below to verify your email address and activate your account.

Verify my email address:
%LINK%

If you did not create an account with Qazaqsha, you can safely ignore this email.

Warm regards,
The Qazaqsha Team

Qazaqsha · Learn. Connect. Belong.
https://qazaqsha.ai.studio
© 2026 Qazaqsha. All rights reserved.`;

export function AdminEmailBrandingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [copiedKey, setCopiedKey] = useState('');

  if (!open) return null;

  const copyValue = (key: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F2447] text-teal-300 flex items-center justify-center shrink-0">
              <MailCheck className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F2447]">
                Email Verification Branding (Free-Tier Guide)
              </h2>
              <p className="text-xs text-slate-500">
                What you can customize in Firebase Console for free vs. what Firebase locks on the built-in sender.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email branding guide"
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid lg:grid-cols-12 gap-6">
          {/* Left: Dark-Themed Email Preview Matching Desired Design */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Verification Email Preview
            </div>
            <div className="rounded-2xl bg-[#0B0F0E] p-4 border border-[#22302C]">
              <div className="rounded-xl bg-[#121716] border border-[#22302C] p-5 space-y-4 text-[#F1F5F4]">
                <div className="text-center space-y-1.5">
                  <div className="mx-auto w-10 h-10 rounded-xl bg-[#0F2B26] border border-[#16A37A] flex items-center justify-center">
                    <MailCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">Welcome to Qazaqsha!</h3>
                  <p className="text-[11px] text-slate-400">Verify your email address</p>
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed text-slate-200">
                  <p className="font-medium text-white">Hello, Learner!</p>
                  <p>
                    Thank you for joining Qazaqsha. We&apos;re excited to have you as part of our growing community.
                  </p>
                  <p>
                    Please follow the link below to verify your email address and activate your account.
                  </p>
                </div>

                <div className="rounded-lg bg-[#0F8A7B] py-2.5 px-4 text-center text-xs font-bold text-white">
                  Verify my email address
                </div>

                <div className="space-y-2 text-[11px] leading-relaxed text-slate-300">
                  <p>
                    If you did not create an account with Qazaqsha, you can safely ignore this email.
                  </p>
                  <p>Warm regards,</p>
                  <p className="font-bold text-white">The Qazaqsha Team</p>
                </div>

                <div className="pt-3 border-t border-[#24302D] text-center space-y-1 text-[10px]">
                  <div className="text-slate-300">Qazaqsha · Learn. Connect. Belong.</div>
                  <div className="text-teal-300">qazaqsha.ai.studio</div>
                  <div className="text-slate-500">&copy; 2026 Qazaqsha. All rights reserved.</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Copy Values + Setup Steps */}
          <div className="lg:col-span-7 space-y-5 text-xs">
            <div className="space-y-2">
              <div className="font-bold text-[#0F2447] text-sm">
                Brand Settings to Copy into Firebase Console
              </div>
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                {EMAIL_BRANDING_FIELDS.map((field) => {
                  const isCopied = copiedKey === field.label;
                  return (
                    <div
                      key={field.label}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500">{field.label}</div>
                        <div className="font-semibold text-[#0F2447] break-all">{field.value}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue(field.label, field.value)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0F2447] font-semibold cursor-pointer shrink-0"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0F2447] text-sm">
                  Reference Email Copy (Password Reset / Future SMTP)
                </span>
                <button
                  type="button"
                  onClick={() => copyValue('body', VERIFICATION_PLAIN_BODY)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F2447] hover:bg-[#1E4D8C] text-white font-semibold cursor-pointer"
                >
                  {copiedKey === 'body' ? (
                    <Check className="w-3.5 h-3.5 text-teal-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'body' ? 'Copied Body' : 'Copy Email Body'}</span>
                </button>
              </div>
              <pre className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">
                {VERIFICATION_PLAIN_BODY}
              </pre>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-[11px] leading-relaxed">
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-2 text-emerald-950">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Allowed on Free Tier</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-emerald-900">
                  <li>
                    <strong>Public-facing app name</strong> (<code>Project settings → General</code>): set to <strong>Qazaqsha</strong> to update <code>%APP_NAME%</code>.
                  </li>
                  <li>
                    <strong>Sender display name</strong>, <strong>Reply-to email</strong>, and <strong>Subject line</strong> (<code>Authentication → Templates</code>).
                  </li>
                  <li>
                    <strong>Password reset</strong> plain-text message body.
                  </li>
                  <li>
                    Branded in-app <strong>waiting screen</strong>, <strong>success page</strong>, <strong>expired-link recovery</strong>, and <strong>60s resend cooldown</strong> (already live).
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-4 space-y-2 text-amber-950">
                <div className="font-bold">Restricted by Firebase (Built-in Free Sender)</div>
                <ul className="list-disc list-inside space-y-1 text-amber-900">
                  <li>
                    <strong>Verification email body / HTML</strong> is locked by Firebase on the default sender (anti-phishing rule).
                  </li>
                  <li>
                    <strong>From address</strong> stays <code>noreply@intrepid-jetty-gg33w.firebaseapp.com</code> without a custom domain/SMTP.
                  </li>
                  <li>
                    AI Studio Starter Tier projects may also keep certain Console template fields read-only.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
