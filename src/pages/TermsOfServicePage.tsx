import { ArrowLeft, FileText } from 'lucide-react';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { COOKIE_POLICY_UPDATED_LABEL } from '../utils/cookieConsent';

const SECTIONS = [
  { id: 'acceptance', label: 'Acceptance' },
  { id: 'accounts', label: 'Accounts & Guest Access' },
  { id: 'enrollments', label: 'Enrollments & Certificates' },
  { id: 'ai-use', label: 'AI Tutor & Learning Tools' },
  { id: 'conduct', label: 'Acceptable Use' },
  { id: 'ip', label: 'Content & Ownership' },
  { id: 'updates', label: 'Updates & Contact' },
] as const;

export function TermsOfServicePage({
  onBackHome,
  onOpenPrivacy,
  onOpenCookieSettings,
  supportEmail,
}: {
  onBackHome: () => void;
  onOpenPrivacy: () => void;
  onOpenCookieSettings: () => void;
  supportEmail?: string;
}) {
  const email = supportEmail || QAZAQSHA_CONTACT.email;

  return (
    <article className="max-w-4xl mx-auto pb-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E2DDD0] bg-white hover:bg-[#F5F5F0] text-xs font-semibold text-[#173F35] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={onOpenPrivacy}
          className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F5F5F0] hover:bg-[#E7D8BE]/45 border border-[#9B7845]/40 text-[#102922] text-xs font-semibold cursor-pointer transition-colors"
        >
          <span>View Privacy Policy</span>
        </button>
      </div>

      {/* Editorial Header */}
      <header className="rounded-2xl bg-[#102922] text-[#F5F5F0] border border-[#C4A063]/40 overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#9B7845] via-[#E7D8BE] to-[#9B7845]" />
        <div className="p-6 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E7D8BE]">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Platform Guidelines</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight text-[#F5F5F0]">
            Qazaqsha Terms of Service
          </h1>
          <p className="text-sm sm:text-base text-[#E7D8BE]/90 max-w-2xl leading-relaxed">
            Straightforward terms for using Qazaqsha&apos;s Kazakh courses, interactive practice
            tools, completion certificates, and learner support channels.
          </p>
          <p className="text-xs font-mono-data text-[#E7D8BE]/75 pt-1">
            Last updated: {COOKIE_POLICY_UPDATED_LABEL} · Effective upon use
          </p>
        </div>
      </header>

      {/* Jump links */}
      <nav
        aria-label="Terms of service sections"
        className="rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex flex-wrap gap-2"
      >
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD0] hover:border-[#9B7845] text-xs font-medium text-[#173F35] transition-colors"
          >
            {section.label}
          </a>
        ))}
      </nav>

      {/* Content */}
      <div className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-10 space-y-9 text-sm text-slate-700 leading-relaxed">
        <section id="acceptance" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">1. Acceptance of Terms</h2>
          <p>
            By accessing or using Qazaqsha, you agree to these Terms of Service and our{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-[#173F35] font-semibold underline hover:text-[#102922] cursor-pointer"
            >
              Privacy Policy
            </button>
            . If you do not agree, please discontinue use of the platform.
          </p>
        </section>

        <section id="accounts" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            2. Accounts &amp; Guest Access
          </h2>
          <p>
            You may explore selected free previews in Open Guest Mode without registering. Creating
            a verified Gmail account enables cloud progress sync, enrollment tracking, support
            messaging, and certificate issuance. You are responsible for keeping your account
            credentials secure and for activity performed under your account.
          </p>
        </section>

        <section id="enrollments" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            3. Enrollments &amp; Certificates
          </h2>
          <p>
            Paid course levels or bundles submitted through manual transfer verification (such as
            Kaspi) are activated after confirmation by a Qazaqsha administrator. Please submit
            accurate transfer details so your request can be verified without delay.
          </p>
          <p>
            Completion certificates reflect achievement within Qazaqsha&apos;s structured A1–C1
            curriculum and can be checked via their unique verification ID. They are independent
            platform certificates and are not government-issued immigration or university exams.
          </p>
        </section>

        <section id="ai-use" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            4. AI Tutor &amp; Learning Tools
          </h2>
          <p>
            The AI Kazakh Tutor and synthesized pronunciation audio are provided as interactive
            study aids. While we tune guidance carefully for modern standard Kazakh, occasional
            inaccuracies may occur. Always cross-check formal, legal, or academic translations with
            qualified native specialists when precision is critical.
          </p>
        </section>

        <section id="conduct" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">5. Acceptable Use</h2>
          <ul className="space-y-2 list-disc pl-5">
            <li>Use Qazaqsha respectfully for personal language learning and educational study.</li>
            <li>
              Do not attempt to disrupt platform availability, bypass access controls, automate
              abuse against tutor/audio endpoints, or impersonate other learners or staff.
            </li>
            <li>
              Accounts engaging in abuse, fraud, or repeated policy violations may be suspended.
            </li>
          </ul>
        </section>

        <section id="ip" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            6. Content &amp; Ownership
          </h2>
          <p>
            Qazaqsha&apos;s curriculum structure, visual identity, custom illustrations, exercises,
            and platform software belong to Qazaqsha and its creator. You may print or share your
            own earned certificates and personal study notes for non-commercial use.
          </p>
        </section>

        <section id="updates" className="space-y-3 rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-5">
          <h2 className="text-lg font-bold text-[#102922] font-display">
            7. Updates, Privacy Controls &amp; Contact
          </h2>
          <p className="text-xs sm:text-sm text-slate-700">
            We may refine these terms as Qazaqsha adds new courses or tools; updated dates are
            always shown at the top of this page. Adjust your browser consent choices anytime via{' '}
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="text-[#173F35] font-semibold underline hover:text-[#102922] cursor-pointer"
            >
              Cookie Settings
            </button>
            , or contact us at{' '}
            <a href={`mailto:${email}`} className="text-[#173F35] font-semibold underline">
              {email}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
