import { ArrowRight } from 'lucide-react';
import type { LevelCode } from '../types';
import { QazaqshaLogo } from './QazaqshaLogo';
import { QAZAQSHA_BRAND, QAZAQSHA_CONTACT } from '../utils/storage';

type HomeNavFn = (
  page:
    | 'home'
    | 'dashboard'
    | 'alphabet'
    | 'courses'
    | 'vocabulary'
    | 'grammar'
    | 'quizzes'
    | 'conversations'
    | 'revision'
    | 'tutor'
    | 'admin',
  opts?: { lessonId?: string; level?: LevelCode }
) => void;

const METHODOLOGY_HIGHLIGHTS = [
  {
    label: '01. Standard Modern Kazakh',
    detail:
      'Every lesson teaches authentic Kazakh as spoken across Kazakhstan today—honoring vowel harmony, the 9 distinctive Kazakh sounds (ә, ғ, қ, ң, ө, ұ, ү, һ, і), and formal (Сіз) vs. informal (Сен) register.',
  },
  {
    label: '02. Structured A1–C1 Progression',
    detail:
      'Step seamlessly from phonetic Cyrillic mastery and everyday hospitality phrases through all 7 grammatical cases, real-world dialogues, and QR-verified proficiency certification.',
  },
  {
    label: '03. Built Around Spoken Confidence',
    detail:
      'Combine normal and slow native Kazakh pronunciation playback, syllable breakdowns, spaced repetition flashcards, and interactive AI conversation practice in one unified workspace.',
  },
] as const;

const PLATFORM_FACTS = [
  { label: 'Curriculum Track', value: 'A1–C1 · 50 Modules' },
  { label: 'Core Lexicon', value: '3,090+ Audio Words' },
  { label: 'Alphabet Training', value: '42 Letters · 9 Unique Sounds' },
  { label: 'Level Exams', value: '20 Questions · >70% Pass' },
  { label: 'Official Channels', value: `Instagram ${QAZAQSHA_CONTACT.instagram} · X ${QAZAQSHA_CONTACT.twitter}` },
  { label: 'Creator & Support', value: `${QAZAQSHA_CONTACT.recipientName} · ${QAZAQSHA_CONTACT.email}` },
] as const;

export function AboutQazaqshaSection({ onNavigate }: { onNavigate: HomeNavFn }) {
  return (
    <section
      id="about-qazaqsha"
      aria-labelledby="about-qazaqsha-heading"
      className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
    >
      <div className="grid lg:grid-cols-12 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#9B7845] tracking-wide">
              About Qazaqsha · Built for English-Speaking Learners
            </p>

            <h2
              id="about-qazaqsha-heading"
              className="text-2xl sm:text-3xl font-bold text-[#173F35] tracking-tight leading-snug max-w-2xl"
            >
              A Dedicated Ecosystem for Discovering Kazakh Language and Living Culture
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Qazaqsha was founded to bridge English speakers with the beauty, precision, and warmth of the Kazakh language. Whether you are living in Kazakhstan, connecting with Kazakh heritage, or preparing for study and work, Qazaqsha gives you a clear, linguistically grounded path from your very first greeting to confident everyday conversation.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {METHODOLOGY_HIGHLIGHTS.map((item) => (
              <div key={item.label} className="py-4 space-y-1">
                <h3 className="text-sm font-bold text-[#0F2447]">{item.label}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('courses', { lessonId: 'a1-m1' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs sm:text-sm font-semibold border border-[#9B7845] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start A1 Module 1 Free</span>
              <ArrowRight className="w-4 h-4 text-[#E7D8BE]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('alphabet')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5F5F0] hover:bg-[#ECEAE0] text-[#173F35] text-xs sm:text-sm font-semibold border border-[#E2DDD0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore 42-Letter Lab</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Heritage & Structured Facts Column */}
        <div className="lg:col-span-5 bg-[#F5F5F0] border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between">
          <div className="bg-[#173F35] text-white p-7 sm:p-8 border-b-2 border-[#9B7845] space-y-3">
            <div className="inline-flex items-center gap-3">
              <QazaqshaLogo size="lg" variant="light" />
              <div>
                <div className="text-xl font-extrabold tracking-wide font-display">Qazaqsha</div>
                <div className="text-xs text-[#E7D8BE]">{QAZAQSHA_BRAND.slogan}</div>
              </div>
            </div>
            <p className="text-sm text-[#DCE7E0] leading-relaxed">
              {QAZAQSHA_BRAND.motto} Learn the language. Discover the culture. Connect with Kazakhstan.
            </p>
          </div>

          <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
            <dl className="divide-y divide-[#E2DDD0] border-t border-b border-[#E2DDD0]">
              {PLATFORM_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="py-3 flex items-baseline justify-between gap-4 text-xs sm:text-sm"
                >
                  <dt className="text-slate-600 font-medium shrink-0">{fact.label}</dt>
                  <dd className="text-[#173F35] font-bold text-right tabular-nums break-words">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <div className="font-bold text-[#173F35]">
                Тілді үйрен. Мәдениетті таны. Қазақстанмен байланыс.
              </div>
              <p>
                Open Guest Explorer Mode lets anyone inspect A1 Module 1, practice all 42 Kazakh letters, and preview vocabulary before creating a free synced profile.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
