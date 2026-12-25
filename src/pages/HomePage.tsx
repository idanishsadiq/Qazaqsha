import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Mic,
  MessageSquare,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Compass,
  Award,
} from 'lucide-react';
import type { LevelCode, PaymentItemType, PaymentSettings, UserState } from '../types';
import { isAdminEmail } from '../firebase';
import { AudioControls, KazakhPatternDivider } from '../components/KazakhUI';
import { MembershipPlans } from '../components/MembershipPlans';
import { PlacementTestModal } from '../components/PlacementTestModal';
import { ContactHub } from '../components/ContactHub';
import { QazaqshaLogo } from '../components/QazaqshaLogo';
import { AboutQazaqshaSection } from '../components/AboutQazaqshaSection';
import heroLandscapeImg from '../assets/images/hero_kazakhstan_landscape_1796581850385.jpg';
import teaHospitalityImg from '../assets/images/kazakh_tea_hospitality_1796581850569.jpg';

export type NavDestination =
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
  | 'ailab'
  | 'steppe3d'
  | 'admin'
  | 'privacy'
  | 'terms'
  | 'pitch';

const CULTURAL_EXPRESSIONS = [
  {
    tag: 'Қонақжайлылық · Hospitality',
    kz: 'Сүтті шай ішесіз бе?',
    en: 'Would you like tea with milk?',
    note: 'Offering hot milk tea in a porcelain piala with fresh baursak is the timeless heart of Kazakh hospitality (қонақжайлылық).',
  },
  {
    tag: 'Ақ бата · Safe Travels Blessing',
    kz: 'Ақ жол!',
    en: 'Have a bright, safe journey!',
    note: 'Literally "White road!" — Kazakh speakers say Ақ жол! to wish family, friends, or travelers a smooth and blessed journey.',
  },
  {
    tag: 'Сыйластық · Polite Respect',
    kz: 'Сізге көп рақмет!',
    en: 'Thank you very much (polite)!',
    note: 'Using the polite pronoun Сіз shows warmth and respect toward elders, hosts, teachers, and new acquaintances.',
  },
] as const;

export function HomePage({
  onNavigate,
  userState,
  updateUserState,
  userEmail,
  paymentSettings,
  onOpenPayment,
  onOpenAuth,
}: {
  onNavigate: (page: NavDestination, opts?: { lessonId?: string; level?: LevelCode }) => void;
  userState: UserState;
  updateUserState?: (updater: (prev: UserState) => UserState) => void;
  userEmail?: string;
  paymentSettings?: PaymentSettings;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onOpenAuth?: () => void;
}) {
  const showAdmin = isAdminEmail(userEmail);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [teaImgFailed, setTeaImgFailed] = useState(false);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [cultureIdx, setCultureIdx] = useState(0);
  const activeCulture = CULTURAL_EXPRESSIONS[cultureIdx];

  const levels: { code: LevelCode; name: string; desc: string }[] = [
    { code: 'A1', name: 'Absolute Beginner', desc: 'Module 1 Free Intro · 500+ words, videos & games · GO 30,000 ₸' },
    { code: 'A2', name: 'Elementary', desc: 'Daily routines, shopping & past tense · GO 30,000 ₸ or PLUS' },
    { code: 'B1', name: 'Intermediate', desc: '7 cases, postpositions & conversations · GO 30,000 ₸ or PLUS' },
    { code: 'B2', name: 'Upper Intermediate', desc: 'Idioms, reading & workplace Kazakh · GO 30,000 ₸ or PLUS' },
    { code: 'C1', name: 'Advanced', desc: 'Complex participles & formal discourse · GO 30,000 ₸ or PLUS' },
  ];

  const goalPct = Math.min(
    100,
    Math.round((userState.minutesToday / userState.dailyGoalMinutes) * 100)
  );

  return (
    <div className="space-y-14 pb-16">
      {/* Hero Section */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
        <div className="grid lg:grid-cols-12 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6 bg-[#0F2447] text-white">
            <div className="inline-flex items-center gap-3">
              <QazaqshaLogo size="md" variant="light" />
              <p className="text-xs font-semibold text-teal-300 tracking-wide uppercase">
                Qazaqsha · Say It the Kazakh Way
              </p>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] max-w-xl">
              A Living Language. A Clear Path.
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              Say It the Kazakh Way — built for English speakers with structured A1–C1 courses, cultural context, QR-verified proficiency certificates, and AI conversation practice.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('courses', { lessonId: 'a1-m1' })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#0F2447] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Start A1 Module 1 Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlacementOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-teal-300" />
                <span>
                  {userState.placementLevel
                    ? `Placement: ${userState.placementLevel} (${userState.placementScore}%)`
                    : 'Take Placement Test'}
                </span>
              </button>
              {showAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2447] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin Console</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Interactive Preview + Architectural Backdrop */}
          <div className="lg:col-span-5 relative flex flex-col justify-between p-6 sm:p-8 bg-slate-900 min-h-[380px]">
            {!heroImgFailed ? (
              <img
                src={heroLandscapeImg}
                alt="Sunlit Tian Shan mountains behind modern architecture in Almaty, Kazakhstan"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#0F2447] via-[#1E4D8C] to-teal-700" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2447]/90 via-[#0F2447]/60 to-[#0F2447]/40" />

            <div className="relative z-10 flex items-center justify-between text-xs text-slate-200 font-medium">
              <span>Plan: {userState.membershipTier.toUpperCase()}</span>
              <span className="tabular-nums">
                Level {userState.level} · {userState.completedLessons.length} modules done
              </span>
            </div>

            <div className="relative z-10 rounded-xl bg-white/95 backdrop-blur border border-slate-200 p-5 space-y-4 text-slate-900 mt-6">
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { l: 'Ә', s: '/æ/' },
                  { l: 'Қ', s: '/q/' },
                  { l: 'Ө', s: '/ø/' },
                  { l: 'Ң', s: '/ŋ/' },
                ].map((item, i) => (
                  <motion.button
                    key={item.l}
                    type="button"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + i * 0.05 }}
                    whileHover={{ y: -2, scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onNavigate('alphabet')}
                    className="rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-500 hover:bg-teal-50/60 py-2 transition-colors cursor-pointer"
                  >
                    <div className="text-lg font-bold text-[#0F2447] font-display">{item.l}</div>
                    <div className="text-[11px] font-mono-data text-slate-500">{item.s}</div>
                  </motion.button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-2xl font-bold text-[#0F2447] font-display">Сәлем!</div>
                  <div className="text-xs text-slate-600">
                    Hello! · Syllables: <strong className="text-slate-900">Сә-лем</strong> · sah-LEM
                  </div>
                </div>
                <AudioControls text="Сәлем!" compact />
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-slate-600 tabular-nums">
                  <span>Today’s study goal</span>
                  <span>
                    {userState.minutesToday} / {userState.dailyGoalMinutes} min
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <motion.div
                    className="h-full bg-teal-600"
                    initial={{ width: 0 }}
                    animate={{ width: `${goalPct}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Open-Access Ecosystem Explorer Strip (No Sign-Up Required to Browse) */}
      <section className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0F2447]">
            Explore Inside Qazaqsha — No Login Required to Browse
          </span>
          {!userEmail && onOpenAuth ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="font-semibold text-[#1E4D8C] hover:underline cursor-pointer"
            >
              Optional: Sign in to save progress to cloud
            </button>
          ) : (
            <span className="text-slate-500">50 structured modules · 3,090+ words · 9 dialogues</span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-left">
          {[
            {
              title: 'A1 Module 1',
              sub: 'Full free intro lesson',
              action: () => onNavigate('courses', { lessonId: 'a1-m1' }),
            },
            {
              title: '42-Letter Lab',
              sub: 'Free in all plans · audio & tips',
              action: () => onNavigate('alphabet'),
            },
            {
              title: 'Vocabulary Deck',
              sub: 'Preview · full in paid plans',
              action: () => onNavigate('vocabulary'),
            },
            {
              title: 'Dialogues & Drills',
              sub: 'Preview · full in paid plans',
              action: () => onNavigate('conversations'),
            },
            {
              title: 'AI Tutor Lab',
              sub: 'Preview · included in paid plans',
              action: () => onNavigate('tutor'),
            },
          ].map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={item.action}
              className="rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-teal-50/60 hover:border-teal-400 px-3.5 py-2.5 transition-colors cursor-pointer text-left"
            >
              <div className="text-xs font-bold text-[#0F2447] flex items-center justify-between gap-1">
                <span>{item.title}</span>
                <ArrowRight className="w-3 h-3 text-teal-700 shrink-0" />
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.sub}</div>
            </button>
          ))}
        </div>
      </section>

      <KazakhPatternDivider />

      {/* Pillars + Kazakh Culture & Heritage */}
      <section className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
          {[
            {
              num: '01.',
              icon: BookOpen,
              title: 'Vocabulary & Revision Centre',
              text: 'Master 3,090+ Kazakh words across A1–C1 and thematic collections with flashcards, audio, and spaced repetition.',
              action: () => onNavigate('revision'),
              cta: 'Open Revision Centre',
            },
            {
              num: '02.',
              icon: Mic,
              title: 'Master Kazakh Sounds',
              text: 'Practice the 9 distinctive letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) with mouth-placement tips and voice recording.',
              action: () => onNavigate('alphabet'),
              cta: 'Open Alphabet',
            },
            {
              num: '03.',
              icon: MessageSquare,
              title: 'AI Conversation Laboratory',
              text: 'Role-play restaurants, taxis, clinics, and formal meetings with real-time grammar corrections across all paid plans.',
              action: () => onNavigate('tutor'),
              cta: 'Explore AI Lab',
            },
            {
              num: '04.',
              icon: TrendingUp,
              title: 'Personal Learning Dashboard',
              text: 'Track streaks, completed modules, exam scores, and your verified Digital Achievement Record.',
              action: () => onNavigate('dashboard'),
              cta: 'View Dashboard',
            },
          ].map((pillar, i) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.25, delay: i * 0.05 }}
              whileHover={{ y: -2 }}
              className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4 transition-shadow hover:shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-700 font-mono-data">{pillar.num}</span>
                  <pillar.icon className="w-4 h-4 text-[#1E4D8C]" />
                </div>
                <h2 className="text-lg font-bold text-[#0F2447]">{pillar.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{pillar.text}</p>
              </div>
              <button
                type="button"
                onClick={pillar.action}
                className="self-start text-xs font-semibold text-[#1E4D8C] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{pillar.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </div>

        {/* Kazakh Culture & Heritage Spotlight */}
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col">
          <div className="relative h-56 sm:h-64 bg-slate-100 shrink-0">
            {!teaImgFailed ? (
              <img
                src={teaHospitalityImg}
                alt="Traditional Kazakh milk tea in a patterned ceramic piala with fresh baursak and a study notebook"
                referrerPolicy="no-referrer"
                onError={() => setTeaImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-100 to-teal-50 flex items-center justify-center text-sm font-semibold text-slate-500">
                Kazakh Culture &amp; Heritage
              </div>
            )}
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-teal-700">
                  {activeCulture.tag}
                </span>
                <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5 text-[11px]">
                  {['Tea', 'Blessing', 'Respect'].map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setCultureIdx(idx)}
                      className={`px-2 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        cultureIdx === idx
                          ? 'bg-[#0F2447] text-white'
                          : 'text-slate-600 hover:text-[#0F2447]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="text-xl font-bold text-[#0F2447]">
                “{activeCulture.kz}”
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {activeCulture.note}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <div className="font-bold text-[#0F2447]">Рақмет сізге</div>
                  <div className="text-slate-500">Thank you (polite)</div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <div className="font-bold text-[#0F2447]">Ас болсын!</div>
                  <div className="text-slate-500">Enjoy your meal!</div>
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs text-slate-500">{activeCulture.en}</span>
              <AudioControls text={activeCulture.kz} compact />
            </div>
          </div>
        </div>
      </section>

      {/* About Qazaqsha Section */}
      <AboutQazaqshaSection onNavigate={onNavigate} />

      {/* Membership Architecture: FREE / GO / PLUS / PRO */}
      <MembershipPlans
        currentTier={userState.membershipTier}
        unlockedLevels={userState.unlockedLevels}
        onSelectPlan={onOpenPayment}
        onTryFree={() => onNavigate('courses', { lessonId: 'a1-m1' })}
      />

      {/* Certification Framework */}
      <section className="rounded-2xl bg-white border border-slate-200 p-7 sm:p-9 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#C89B3C]" />
              <span>QAZAQSHA Certification Framework</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
              Proficiency-Based Certificates with QR Verification
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            Passing Requirement: &gt;70% Exam Score
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            { n: '01', t: 'Complete Level', d: 'Finish all 10 structured modules in your chosen level.' },
            { n: '02', t: 'Take Examination', d: 'Complete the 20-question level certification assessment.' },
            { n: '03', t: 'Score Above 70%', d: 'Achieve 71%+ to qualify for official credential issuance.' },
            { n: '04', t: 'Receive Credential', d: 'Displays your name, level, exact score, date & unique ID.' },
            { n: '05', t: 'Verify via QR Code', d: 'Employers or institutions scan the QR code to verify online.' },
          ].map((step) => (
            <div key={step.n} className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-mono-data font-bold text-teal-700">{step.n}</div>
              <div className="font-bold text-[#0F2447] text-sm">{step.t}</div>
              <p className="text-slate-600 leading-relaxed">{step.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Learning Path A1 - C1 */}
      <section className="rounded-2xl bg-white border border-slate-200 p-7 sm:p-9 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-teal-700">
              A1 Module 1 Free · GO 30,000 ₸/level · PLUS 150,000 ₸ · PRO 200,000 ₸
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
              From Beginner A1 to Advanced C1
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E4D8C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Full Curriculum</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-5 gap-4">
          {levels.map((lvl, i) => {
            const isCurrent = userState.level === lvl.code;
            return (
              <motion.button
                key={lvl.code}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.22, delay: i * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate('courses', { level: lvl.code })}
                className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-teal-500 bg-teal-50/40'
                    : 'border-slate-200 bg-slate-50/60 hover:border-[#1E4D8C]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-data text-sm font-bold text-[#0F2447]">{lvl.code}</span>
                  {isCurrent && <CheckCircle2 className="w-4 h-4 text-teal-600" />}
                </div>
                <h3 className="font-bold text-sm text-[#0F2447]">{lvl.name}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{lvl.desc}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      <ContactHub paymentSettings={paymentSettings} />

      <PlacementTestModal
        open={placementOpen}
        onClose={() => setPlacementOpen(false)}
        onComplete={(recLevel, pct) => {
          updateUserState?.((prev) => ({
            ...prev,
            placementLevel: recLevel,
            placementScore: pct,
            level: recLevel,
          }));
        }}
      />
    </div>
  );
}

