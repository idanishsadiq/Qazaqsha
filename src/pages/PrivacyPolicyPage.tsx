import { ArrowLeft, Cookie, ShieldCheck } from 'lucide-react';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { COOKIE_POLICY_UPDATED_LABEL } from '../utils/cookieConsent';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'data-we-store', label: 'What We Store' },
  { id: 'cookies', label: 'Cookies & Local Storage' },
  { id: 'ai-audio', label: 'AI Tutor & Audio Features' },
  { id: 'payments', label: 'Enrollments & Certificates' },
  { id: 'your-rights', label: 'Your Choices & Rights' },
  { id: 'contact', label: 'Contact' },
] as const;

export function PrivacyPolicyPage({
  onBackHome,
  onOpenCookieSettings,
  onOpenTerms,
  supportEmail,
}: {
  onBackHome: () => void;
  onOpenCookieSettings: () => void;
  onOpenTerms: () => void;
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
          onClick={onOpenCookieSettings}
          className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#173F35] hover:bg-[#102922] text-[#F5F5F0] text-xs font-semibold cursor-pointer transition-colors"
        >
          <Cookie className="w-4 h-4 text-[#E7D8BE]" aria-hidden="true" />
          <span>Manage Cookie Settings</span>
        </button>
      </div>

      {/* Editorial Header */}
      <header className="rounded-2xl bg-[#102922] text-[#F5F5F0] border border-[#C4A063]/40 overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#9B7845] via-[#E7D8BE] to-[#9B7845]" />
        <div className="p-6 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#E7D8BE]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Privacy &amp; Data Protection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight text-[#F5F5F0]">
            Qazaqsha Privacy Policy
          </h1>
          <p className="text-sm sm:text-base text-[#E7D8BE]/90 max-w-2xl leading-relaxed">
            Clear, plain-language details about what Qazaqsha stores to help you learn modern
            Kazakh, how optional preferences work, and how you stay in control of your data.
          </p>
          <p className="text-xs font-mono-data text-[#E7D8BE]/75 pt-1">
            Last updated: {COOKIE_POLICY_UPDATED_LABEL} · Applies to Qazaqsha web platform
          </p>
        </div>
      </header>

      {/* Jump links */}
      <nav
        aria-label="Privacy policy sections"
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
        <section id="overview" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">1. Overview</h2>
          <p>
            Qazaqsha is an English-to-Kazakh learning platform designed to help learners master the
            Kazakh alphabet, pronunciation, vocabulary, grammar, listening, and conversation skills.
            We collect only the information needed to deliver lessons, sync your progress when you
            choose to sign in, process manual course enrollments, and respond to support messages.
          </p>
          <p>
            We do not sell your personal information or run third-party advertising trackers on
            Qazaqsha.
          </p>
        </section>

        <section id="data-we-store" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">2. What We Store</h2>
          <ul className="space-y-2.5 list-disc pl-5">
            <li>
              <strong className="text-[#102922]">Open Guest Explorer Mode:</strong> When browsing
              without an account, lesson progress, placement results, favorite words, and display
              settings remain strictly in your browser&apos;s local storage.
            </li>
            <li>
              <strong className="text-[#102922]">Verified Gmail Accounts:</strong> If you sign in
              and verify a Gmail account, we store your email address, display name, profile photo
              (if provided by sign-in), optional phone number you enter for enrollment support, and
              cloud-synced learning progress (completed lessons, quiz history, spaced repetition
              intervals, and certificates).
            </li>
            <li>
              <strong className="text-[#102922]">Support Messages:</strong> Messages you send via
              the learner support drawer are stored so Qazaqsha administrators can reply to your
              questions and enrollment requests.
            </li>
          </ul>
        </section>

        <section id="cookies" className="space-y-4">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            3. Cookies &amp; Local Storage
          </h2>
          <p>
            We organize browser storage and cookies into three transparent categories that you can
            review or update at any time from{' '}
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="text-[#173F35] font-semibold underline hover:text-[#102922] cursor-pointer"
            >
              Cookie Settings
            </button>
            .
          </p>
          <div className="overflow-x-auto rounded-xl border border-[#E2DDD0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F5F0] text-[#102922] border-b border-[#E2DDD0]">
                <tr>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 px-4 font-semibold text-[#102922] whitespace-nowrap">
                    Essential &amp; Security
                  </td>
                  <td className="py-3 px-4 font-mono-data text-[#173F35] whitespace-nowrap">
                    ALWAYS ON
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    Authentication sessions, security checks, core guest learning progress, and your
                    saved cookie consent record.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[#102922] whitespace-nowrap">
                    Preferences &amp; Audio Cache
                  </td>
                  <td className="py-3 px-4 font-mono-data text-slate-700 whitespace-nowrap">
                    OPTIONAL
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    Transliteration toggle, voice and playback speed choices, UI filter memory, and
                    cached Kazakh pronunciation audio for faster replay.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[#102922] whitespace-nowrap">
                    Analytics &amp; Personalization
                  </td>
                  <td className="py-3 px-4 font-mono-data text-slate-700 whitespace-nowrap">
                    OPT-IN (OFF)
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    Anonymous, aggregate usage insights used strictly to improve lesson clarity and
                    mobile usability. Never enabled before your consent.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="ai-audio" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            4. AI Tutor &amp; Audio Features
          </h2>
          <p>
            When you message the AI Kazakh Tutor or request synthesized Kazakh pronunciation audio,
            your prompt text is sent securely through Qazaqsha&apos;s server endpoint to generate an
            educational reply or audio clip. Avoid entering sensitive personal details, passwords,
            or payment credentials inside tutor conversations.
          </p>
          <p>
            Optional pronunciation recording features remain inactive unless you explicitly click to
            record and consent to audio submission.
          </p>
        </section>

        <section id="payments" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            5. Enrollments &amp; Certificates
          </h2>
          <p>
            Manual course enrollments (such as Kaspi transfer requests) record only the reference
            details you submit to verify access to A1–C1 levels. Qazaqsha does not store credit or
            debit card numbers on its servers.
          </p>
          <p>
            Official course completion certificates are issued with a unique certificate ID so
            learners, educators, or employers can verify completion status through the{' '}
            <strong>Verify Certificate</strong> page.
          </p>
        </section>

        <section id="your-rights" className="space-y-3">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            6. Your Choices &amp; Rights
          </h2>
          <ul className="space-y-2 list-disc pl-5">
            <li>Withdraw or adjust optional cookie categories anytime in Cookie Settings.</li>
            <li>Clear browser storage in your browser settings to wipe guest-mode local data.</li>
            <li>
              Request a copy, correction, or deletion of your verified account record by contacting
              Qazaqsha support below.
            </li>
            <li>
              Review how services are provided in our{' '}
              <button
                type="button"
                onClick={onOpenTerms}
                className="text-[#173F35] font-semibold underline hover:text-[#102922] cursor-pointer"
              >
                Terms of Service
              </button>
              .
            </li>
          </ul>
        </section>

        <section id="contact" className="space-y-3 rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-5">
          <h2 className="text-lg font-bold text-[#102922] font-display">7. Privacy Contact</h2>
          <p className="text-xs sm:text-sm text-slate-700">
            Questions about this policy or your account data? Email{' '}
            <a href={`mailto:${email}`} className="text-[#173F35] font-semibold underline">
              {email}
            </a>{' '}
            or reach out via Instagram{' '}
            <a
              href={QAZAQSHA_CONTACT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#173F35] font-semibold underline"
            >
              {QAZAQSHA_CONTACT.instagram}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
