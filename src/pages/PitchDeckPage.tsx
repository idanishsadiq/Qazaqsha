import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { toJpeg, toPng } from 'html-to-image';
import {
  ArrowLeft,
  ArrowRight,
  Asterisk,
  AudioLines,
  Award,
  BookOpen,
  Brain,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Globe2,
  Grid2X2,
  HeartHandshake,
  ImageDown,
  Instagram,
  Languages,
  Layers,
  Loader2,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Presentation,
  Printer,
  Sparkles,
  Stethoscope,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { QazaqshaLogo } from '../components/QazaqshaLogo';
import { QAZAQSHA_CONTACT } from '../utils/storage';
import { STUDIO_DESIGN_THEMES } from '../data/socialStudioData';
import baiterekImg from '../assets/images/astana_baiterek_twilight_1797694782055.jpg';
import khanShatyrImg from '../assets/images/khan_shatyr_astana_1797694784066.jpg';
import almatySkylineImg from '../assets/images/almaty_skyline_mountains_1797694802338.jpg';
import charynCanyonImg from '../assets/images/charyn_canyon_golden_1797694783343.jpg';
import bigAlmatyLakeImg from '../assets/images/big_almaty_lake_1797694782242.jpg';
import turkistanImg from '../assets/images/turkistan_yasawi_sunset_1797694783774.jpg';
import zenkovImg from '../assets/images/almaty_zenkov_cathedral_1797694803446.jpg';
import exchangeMedImg from '../assets/images/kazakh_exchange_med_students_1797695390144.jpg';
import kazakhCuisineImg from '../assets/images/kazakh_cuisine_table_1797695390839.jpg';
import teaHospitalityImg from '../assets/images/kazakh_tea_hospitality_1796581850569.jpg';
import bazaarImg from '../assets/images/kazakh_bazaar_numbers_1796591678380.jpg';
import steppeImg from '../assets/images/kazakh_steppe_heritage_1796591676336.jpg';
import everydayCityImg from '../assets/images/kazakh_everyday_city_1796591678147.jpg';
import familyHomeImg from '../assets/images/kazakh_family_home_1796591679527.jpg';

interface PitchSlide {
  id: string;
  label: string;
  title: string;
  thumbImg: string;
  notes: string;
  render: () => ReactNode;
}

const SLIDE_W = 1280;
const SLIDE_H = 720;

function SlideChromeHeader({
  section,
  dark = false,
}: {
  section: string;
  dark?: boolean;
}) {
  return (
    <div
      className={`h-12 px-14 flex items-center justify-between text-[11px] font-mono-data uppercase tracking-[0.16em] shrink-0 border-b ${
        dark
          ? 'text-[#FAF9F5]/70 border-white/10'
          : 'text-[#0E1614]/60 border-[#0E1614]/8'
      }`}
    >
      <div className="inline-flex items-center gap-2">
        <QazaqshaLogo size="xs" variant={dark ? 'light' : 'dark'} />
        <span className="font-bold tracking-[0.2em]">QAZAQSHA</span>
      </div>
      <span>{section}</span>
      <span>KazMSA · NGA · 2026</span>
    </div>
  );
}

function SlideChromeFooter({
  num,
  total,
  dark = false,
  tag,
}: {
  num: number;
  total: number;
  dark?: boolean;
  tag: string;
}) {
  return (
    <div
      className={`h-10 px-14 flex items-center justify-between text-[11px] font-mono-data uppercase tracking-[0.16em] shrink-0 border-t ${
        dark
          ? 'border-white/12 text-[#FAF9F5]/55'
          : 'border-[#0E1614]/10 text-[#0E1614]/55'
      }`}
    >
      <span>{tag}</span>
      <span className="tabular-nums font-semibold">
        {String(num).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
    </div>
  );
}

function SparkBadge({
  bg = 'bg-[#E8C858]',
  fg = 'text-[#0E1614]',
  size = 'w-11 h-11',
}: {
  bg?: string;
  fg?: string;
  size?: string;
}) {
  return (
    <div
      className={`${size} rounded-xl ${bg} ${fg} inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Asterisk className="w-6 h-6 stroke-[2.5]" />
    </div>
  );
}

const MARKET_SEGMENTS = [
  {
    label: 'IFMSA / KazMSA Exchanges',
    pct: 42,
    color: '#173F35',
    detail: 'Incoming 4-week SCOPE & SCORE medical students across 8 university cities',
  },
  {
    label: 'International Students & Expats',
    pct: 28,
    color: '#E8C858',
    detail: 'Degree students, researchers, diplomats & global professionals living in KZ',
  },
  {
    label: 'Diaspora & Heritage Learners',
    pct: 18,
    color: '#0F766E',
    detail: 'English speakers abroad reconnecting with Kazakh identity & family roots',
  },
  {
    label: 'Travelers & Culture Curious',
    pct: 12,
    color: '#0E1614',
    detail: 'Visitors exploring Almaty, Astana, Turkistan & the Kazakh steppe',
  },
];

function MarketDonutChart() {
  const radius = 100;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <svg
      viewBox="0 0 280 280"
      className="w-[290px] h-[290px] shrink-0"
      role="img"
      aria-label="Target learner focus breakdown donut chart"
    >
      <g transform="rotate(-90 140 140)">
        {MARKET_SEGMENTS.map((seg) => {
          const dash = (seg.pct / 100) * circumference;
          const node = (
            <circle
              key={seg.label}
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="44"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offsetAcc}
            />
          );
          offsetAcc += dash;
          return node;
        })}
      </g>
      <circle cx="140" cy="140" r="72" fill="#FAF9F5" />
      <text
        x="140"
        y="134"
        textAnchor="middle"
        fill="#0E1614"
        fontSize="34"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, Manrope, sans-serif"
      >
        100%
      </text>
      <text
        x="140"
        y="156"
        textAnchor="middle"
        fill="#173F35"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="1.6"
        fontFamily="IBM Plex Mono, monospace"
      >
        ENGLISH-FIRST
      </text>
    </svg>
  );
}

const SLIDE_COUNT = 14;

const KAZMSA_LCS = [
  'Asfendiyarov NMU · Almaty',
  'Astana Medical University',
  'Karaganda Medical University',
  'Semey State Medical University',
  'West-Kazakhstan MU · Aqtobe',
  'KRMU · Almaty',
  'Ahmet Yassawi · Turkistan',
  'South KZ Medical Academy · Shymkent',
];

const SLIDES: PitchSlide[] = [
  // 01 — COVER
  {
    id: 'cover',
    label: 'Cover',
    title: 'Qazaqsha — KazMSA NGA Project',
    thumbImg: baiterekImg,
    notes:
      'Introduce Qazaqsha clearly as a personal project built by Dar Danish Sadiq for KazMSA NGA — designed to help incoming international students and global learners study Kazakh directly through English.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans overflow-hidden">
        <SlideChromeHeader section="Project Presentation" />

        <div className="px-14 pt-5 pb-5 grid grid-cols-12 gap-8 items-end">
          <div className="col-span-6 space-y-4">
            <div className="inline-flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#0E1614]/12 shadow-sm flex items-center justify-center p-2 shrink-0">
                <QazaqshaLogo size="lg" variant="dark" alt="Qazaqsha wave logo" />
              </div>
              <div>
                <div className="text-[30px] font-display font-extrabold tracking-tight leading-none text-[#0E1614]">
                  Qazaqsha
                </div>
                <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] mt-1 font-semibold">
                  English → Modern Kazakh · KazMSA NGA
                </div>
              </div>
            </div>

            <p className="text-[15.5px] text-[#0E1614]/75 leading-relaxed max-w-[440px]">
              An English-first Kazakh language and culture platform built for international learners, medical exchange students, and anyone curious about Kazakhstan.
            </p>

            <div className="flex items-end gap-8 pt-1">
              <div>
                <div className="text-[36px] font-display font-extrabold tracking-[-0.03em] leading-none text-[#0E1614] tabular-nums">
                  652+
                </div>
                <div className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#0E1614]/60 mt-1">
                  Core Words
                </div>
              </div>
              <div>
                <div className="text-[36px] font-display font-extrabold tracking-[-0.03em] leading-none text-[#173F35] tabular-nums">
                  42
                </div>
                <div className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#0E1614]/60 mt-1">
                  Alphabet Letters
                </div>
              </div>
              <div>
                <div className="text-[36px] font-display font-extrabold tracking-[-0.03em] leading-none text-[#9B7845] tabular-nums">
                  A1–C1
                </div>
                <div className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#0E1614]/60 mt-1">
                  50 Modules
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-6 text-right">
            <div className="inline-block px-3.5 py-1 rounded-full bg-[#173F35] text-[#E8C858] text-[11px] font-mono-data uppercase tracking-[0.16em] font-bold mb-3">
              Project for KazMSA · NGA
            </div>
            <h1 className="text-[76px] font-display font-extrabold leading-[0.94] tracking-[-0.045em] text-[#0E1614]">
              Say It the
              <br />
              <span className="text-[#173F35]">Kazakh Way</span>
            </h1>
          </div>
        </div>

        {/* Cinematic rounded hero photo band */}
        <div className="px-14 pb-6 flex-1 min-h-0 flex">
          <div className="relative w-full h-full rounded-[28px] overflow-hidden bg-[#0E1614]">
            <img
              src={baiterekImg}
              alt="Baiterek Tower in Astana at twilight"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B1915]/92 via-[#0B1915]/48 to-[#0B1915]/20" />

            <div className="absolute top-6 right-6">
              <SparkBadge bg="bg-[#E8C858]" fg="text-[#0E1614]" size="w-11 h-11" />
            </div>

            <div className="absolute top-6 left-7 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[12px] font-semibold">
              <QazaqshaLogo size="xs" variant="light" />
              <span>A Living Language · A Clear Path</span>
            </div>

            <div className="absolute bottom-6 left-7 right-7 flex items-end justify-between gap-6 text-white">
              <div className="space-y-1">
                <div className="text-[28px] font-bold font-pitch-serif leading-tight">
                  Built in Kazakhstan for <span className="italic text-[#E8C858]">global</span> learners.
                </div>
                <div className="text-[13px] text-white/85 font-mono-data uppercase tracking-[0.14em]">
                  Builder: <strong className="text-[#E8C858]">Dar Danish Sadiq</strong> · Project for KazMSA / NGA
                </div>
              </div>
              <div className="text-right text-[11px] font-mono-data uppercase tracking-[0.14em] text-[#E8C858] shrink-0">
                Baiterek Tower · Astana
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={1} total={SLIDE_COUNT} tag="Qazaqsha · Builder: Dar Danish Sadiq" />
      </div>
    ),
  },

  // 02 — OVERVIEW / FOUR PILLARS (Richer content + visual elements!)
  {
    id: 'agenda',
    label: 'Overview',
    title: 'Four pillars of Qazaqsha.',
    thumbImg: almatySkylineImg,
    notes:
      'Give the audience the full roadmap of this presentation: why the language gap exists, how the platform works, why KazMSA & IFMSA exchanges benefit immediately, and how culture guides the future.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Presentation Overview" />

        <div className="px-14 pt-3 pb-1 flex items-end justify-between gap-6">
          <h2 className="text-[40px] font-display font-extrabold tracking-[-0.035em] leading-none">
            Four Pillars of <span className="text-[#173F35]">Qazaqsha</span>
          </h2>
          <p className="text-[13.5px] text-[#0E1614]/65 max-w-[420px] text-right leading-snug">
            From breaking the Russian-bridge barrier to helping IFMSA exchange students speak warmly on day one.
          </p>
        </div>

        <div className="px-14 flex-1 py-4 grid grid-cols-4 gap-4 min-h-0">
          {[
            {
              num: '01',
              tag: 'LANGUAGE GAP',
              title: 'The Gap',
              icon: Languages,
              sub: 'Learning Kazakh directly from English remains fragmented, outdated, and heavily tied to Russian-language textbooks.',
              points: [
                'Most guides assume fluent Russian',
                'No clear A1 → C1 English roadmap',
                'Missing live speaking & pitch feedback',
              ],
              stat: '80.1%',
              statLbl: 'KZ speak Kazakh',
              bg: 'bg-[#E8C858]',
              text: 'text-[#0E1614]',
              muted: 'text-[#0E1614]/80',
              pill: 'bg-[#0E1614]/12 text-[#0E1614]',
              line: 'border-[#0E1614]/18',
            },
            {
              num: '02',
              tag: 'LIVE PLATFORM',
              title: 'The Product',
              icon: AudioLines,
              sub: 'A calm web studio combining structured curriculum, real-time voice coaching, offline memory science, and cultural context.',
              points: [
                '42-letter Alphabet & vowel harmony',
                'Pronunciation Lab pitch overlay',
                'Offline SM-2 flashcards + 15 dialogues',
              ],
              stat: '50',
              statLbl: 'A1–C1 Modules',
              bg: 'bg-[#EAE7DF]',
              text: 'text-[#0E1614]',
              muted: 'text-[#0E1614]/75',
              pill: 'bg-[#173F35]/12 text-[#173F35]',
              line: 'border-[#0E1614]/14',
            },
            {
              num: '03',
              tag: 'EXCHANGE WEDGE',
              title: 'Medical Wedge',
              icon: Stethoscope,
              sub: 'Designed around incoming KazMSA / IFMSA students who speak strong English (B2/C1) and begin Kazakh from zero.',
              points: [
                '4-week SCOPE & SCORE rotations',
                '8 active Local Committees across KZ',
                'Polite Сіз patient & pharmacy decks',
              ],
              stat: '8 LCs',
              statLbl: 'Medical Cities',
              bg: 'bg-[#0E1614]',
              text: 'text-[#FAF9F5]',
              muted: 'text-[#FAF9F5]/78',
              pill: 'bg-white/12 text-[#E8C858]',
              line: 'border-white/15',
            },
            {
              num: '04',
              tag: 'VISION & HERITAGE',
              title: 'Culture & Future',
              icon: Compass,
              sub: 'Language lives in hospitality, landmarks, and community — growing sustainably with a free-access goal for exchange cohorts.',
              points: [
                'Landmarks, cuisine & 36 events',
                '10 Instagram Studio design themes',
                'Free goal for IFMSA exchanges',
              ],
              stat: '169+',
              statLbl: 'Cultural Assets',
              bg: 'bg-[#173F35]',
              text: 'text-[#FAF9F5]',
              muted: 'text-[#FAF9F5]/82',
              pill: 'bg-[#E8C858]/20 text-[#E8C858]',
              line: 'border-[#E8C858]/25',
            },
          ].map((p) => (
            <div
              key={p.num}
              className={`${p.bg} ${p.text} rounded-[24px] p-6 flex flex-col justify-between min-h-0`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-[9.5px] font-mono-data font-bold uppercase tracking-[0.14em] ${p.pill}`}>
                    {p.tag}
                  </span>
                  <p.icon className="w-5 h-5 opacity-85 shrink-0" />
                </div>

                <h3 className="text-[25px] font-display font-extrabold tracking-[-0.02em] leading-tight">
                  {p.title}
                </h3>

                <p className={`text-[13px] leading-relaxed ${p.muted}`}>{p.sub}</p>

                <ul className={`space-y-1.5 pt-2.5 border-t ${p.line} text-[12px] font-medium ${p.muted}`}>
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-80" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`pt-3 mt-2 border-t ${p.line} flex items-end justify-between gap-2`}>
                <div>
                  <div className="text-[22px] font-display font-extrabold leading-none tabular-nums">
                    {p.stat}
                  </div>
                  <div className={`text-[9.5px] font-mono-data uppercase tracking-[0.12em] mt-1 ${p.muted}`}>
                    {p.statLbl}
                  </div>
                </div>
                <div className="text-[54px] font-display font-extrabold leading-[0.8] tracking-[-0.05em] tabular-nums opacity-90">
                  {p.num}
                </div>
              </div>
            </div>
          ))}
        </div>

        <SlideChromeFooter num={2} total={SLIDE_COUNT} tag="Qazaqsha · Four Pillars" />
      </div>
    ),
  },

  // 03 — EXECUTIVE SUMMARY (Expanded + richer Big Almaty Lake image!)
  {
    id: 'summary',
    label: 'Summary',
    title: 'Executive Summary',
    thumbImg: bigAlmatyLakeImg,
    notes:
      'Summarize Qazaqsha in plain language: one calm, English-first learning platform uniting alphabet, grammar, voice science, offline flashcards, and Kazakh culture for newcomers and exchange students.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Executive Summary" />

        <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-5 min-h-0">
          <div className="grid grid-cols-12 gap-8 items-end">
            <h2 className="col-span-6 text-[62px] font-display font-extrabold leading-[0.96] tracking-[-0.04em]">
              Executive
              <br />
              <span className="text-[#173F35]">Summary</span>
            </h2>
            <div className="col-span-6 space-y-2 pb-1">
              <p className="text-[16.5px] text-[#0E1614]/80 leading-relaxed">
                Qazaqsha replaces scattered PDFs and Russian-dependent textbooks with one structured, English-to-Kazakh learning studio built specifically for newcomers in Kazakhstan.
              </p>
              <p className="text-[13.5px] text-[#0E1614]/65 leading-relaxed">
                Whether arriving for a 4-week KazMSA / IFMSA clinical rotation, university degree, or cultural journey, learners gain practical Kazakh, pronunciation confidence, and authentic local context from day one.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-7 items-stretch flex-1 min-h-0">
            <div className="col-span-5 relative rounded-[24px] overflow-hidden bg-[#0E1614] min-h-0">
              <img
                src={bigAlmatyLakeImg}
                alt="Big Almaty Lake surrounded by Trans-Ili Alatau mountain peaks"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1915]/85 via-transparent to-transparent" />
              <div className="absolute top-4 left-4">
                <SparkBadge bg="bg-[#E8C858]" fg="text-[#0E1614]" size="w-10 h-10" />
              </div>
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                <div>
                  <div className="text-[10.5px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858]">
                    Trans-Ili Alatau
                  </div>
                  <div className="text-[18px] font-bold font-pitch-serif">Big Almaty Lake</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-[10px] font-mono-data uppercase tracking-[0.14em]">
                  Kazakhstan
                </span>
              </div>
            </div>

            <div className="col-span-7 flex flex-col justify-between gap-4 min-h-0">
              <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
                <div className="rounded-[22px] bg-white border border-[#0E1614]/10 p-5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold">
                      01 · Clear Path
                    </div>
                    <h3 className="text-[20px] font-display font-extrabold tracking-tight">
                      English-First Pedagogy
                    </h3>
                    <p className="text-[13.5px] text-[#0E1614]/72 leading-relaxed">
                      Every Kazakh letter, vowel harmony rule, seven cases, and polite <strong>Сіз</strong> dialogue is explained in clear English — zero Russian required.
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-data uppercase tracking-[0.12em] text-[#173F35] pt-3">
                    42 Letters · 14 Grammar Topics
                  </div>
                </div>

                <div className="rounded-[22px] bg-white border border-[#0E1614]/10 p-5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#9B7845] font-bold">
                      02 · Real Fluency
                    </div>
                    <h3 className="text-[20px] font-display font-extrabold tracking-tight">
                      Voice, Memory &amp; Culture
                    </h3>
                    <p className="text-[13.5px] text-[#0E1614]/72 leading-relaxed">
                      Live pitch/intonation comparison, offline SM-2 spaced repetition, hospital &amp; bazaar dialogues, and Kazakhstan cultural guides keep learning real.
                    </p>
                  </div>
                  <div className="text-[11px] font-mono-data uppercase tracking-[0.12em] text-[#9B7845] pt-3">
                    Web Audio Lab · Offline SM-2
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] bg-[#173F35] text-[#FAF9F5] p-5 grid grid-cols-4 gap-4 shrink-0">
                {[
                  ['42', 'Letters', '9 unique sounds'],
                  ['50', 'Modules', 'A1 to C1 CEFR'],
                  ['652+', 'Words', '29 categories'],
                  ['15', 'Dialogues', 'Hospital to café'],
                ].map(([val, lbl, sub]) => (
                  <div key={lbl}>
                    <div className="text-[32px] font-display font-extrabold text-[#E8C858] leading-none tabular-nums">
                      {val}
                    </div>
                    <div className="text-[12.5px] font-bold mt-1">{lbl}</div>
                    <div className="text-[10.5px] text-[#FAF9F5]/65 font-mono-data mt-0.5">{sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={3} total={SLIDE_COUNT} tag="Qazaqsha · Executive Summary" />
      </div>
    ),
  },

  // 04 — THE PROBLEM (Logo beside Qazaqsha + Plus Jakarta Sans headline!)
  {
    id: 'problem',
    label: 'Problem',
    title: 'Learning Kazakh in English is broken.',
    thumbImg: charynCanyonImg,
    notes:
      'Highlight the three exact walls English speakers hit in week one: scattered PDFs, Russian-first textbooks, and zero speaking or intonation feedback.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="The Problem" />

        <div className="flex-1 px-14 py-6 grid grid-cols-12 gap-10 items-center min-h-0">
          <div className="col-span-6 space-y-4">
            {[
              {
                num: '01',
                head: 'No structured roadmap',
                body: 'Learners bounce between random YouTube clips and outdated PDFs with zero step-by-step A1 → C1 progression.',
                cls: 'bg-[#0E1614] text-[#FAF9F5]',
                numCls: 'text-[#E8C858]',
                bodyCls: 'text-[#FAF9F5]/78',
              },
              {
                num: '02',
                head: 'Built for Russian speakers',
                body: 'Nearly all serious Kazakh textbooks assume fluent Russian, leaving international students facing a double translation wall.',
                cls: 'bg-[#E8C858] text-[#0E1614]',
                numCls: 'text-[#0E1614]/60',
                bodyCls: 'text-[#0E1614]/82',
              },
              {
                num: '03',
                head: 'No intonation feedback or proof',
                body: 'Flashcards ignore the 9 unique Kazakh sounds, polite Сіз registers, and offer no verifiable exam certificate.',
                cls: 'bg-[#EAE7DF] text-[#0E1614]',
                numCls: 'text-[#173F35]',
                bodyCls: 'text-[#0E1614]/75',
              },
            ].map((card) => (
              <div key={card.num} className={`${card.cls} rounded-[22px] p-6 space-y-2`}>
                <div className={`text-[11px] font-mono-data font-bold tracking-[0.16em] ${card.numCls}`}>
                  WALL {card.num}
                </div>
                <h3 className="text-[25px] font-display font-extrabold tracking-tight leading-tight">
                  {card.head}
                </h3>
                <p className={`text-[14.5px] leading-relaxed ${card.bodyCls}`}>{card.body}</p>
              </div>
            ))}
          </div>

          <div className="col-span-6 h-full flex flex-col justify-between gap-5 py-1 min-h-0">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2.5">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#0E1614]/12 shadow-sm">
                  <QazaqshaLogo size="xs" variant="dark" />
                  <span className="text-[12px] font-display font-extrabold tracking-tight text-[#0E1614]">
                    Qazaqsha
                  </span>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-[#173F35] text-[#E8C858] text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                  The Problem
                </span>
              </div>
              <h2 className="text-[54px] font-display font-extrabold leading-[1.0] tracking-[-0.04em] text-[#0E1614]">
                Motivation isn&apos;t missing.{' '}
                <span className="text-[#173F35]">Clarity is.</span>
              </h2>
            </div>

            <div className="relative flex-1 min-h-[210px] rounded-[24px] overflow-hidden bg-[#0E1614]">
              <img
                src={charynCanyonImg}
                alt="Charyn Canyon golden rock formations in Kazakhstan"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1614]/90 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-white">
                <div>
                  <div className="text-[10.5px] font-mono-data uppercase tracking-[0.18em] text-[#E8C858]">
                    9 Uniquely Kazakh Letters
                  </div>
                  <div className="text-[28px] font-bold tracking-[0.14em] mt-1 font-mono-data">
                    Ә Ғ Қ Ң Ө Ұ Ү Һ І
                  </div>
                </div>
                <span className="text-[11px] font-mono-data uppercase text-white/75">Charyn Canyon</span>
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={4} total={SLIDE_COUNT} tag="Qazaqsha · The Problem" />
      </div>
    ),
  },

  // 05 — MARKET OPPORTUNITY (Researched Official 2021 Census + 2025 KZ Statistics!)
  {
    id: 'market',
    label: 'Language Data',
    title: 'Real Kazakhstan language demographics & the English gap.',
    thumbImg: steppeImg,
    notes:
      'Cite official Bureau of National Statistics (stat.gov.kz) 2021 Census and early 2025 figures: 20.28M total population, 71.3% ethnic Kazakhs (14.46M), 80.1% Kazakh speakers, 99.1% native tongue among ethnic Kazakhs, 83.7% Russian speakers. Emphasize why incoming IFMSA/KazMSA students (e.g. from Italy with B2/C1 English) need Kazakh taught directly via English.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#FAF9F5] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Market Opportunity · Official Data" />

        <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex items-end justify-between gap-8">
            <div>
              <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold mb-1">
                Kazakhstan Census (2021) &amp; 2025 National Statistics (stat.gov.kz)
              </div>
              <h2 className="text-[46px] font-display font-extrabold leading-[0.98] tracking-[-0.035em]">
                A Rising Kazakh-Speaking <span className="text-[#173F35]">Nation</span>
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[38px] font-display font-extrabold leading-none text-[#173F35] tabular-nums">
                20.28M
              </div>
              <div className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#0E1614]/60 mt-1">
                Population (Early 2025)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
            {/* Left: Official Language & Demographic Bars */}
            <div className="col-span-7 rounded-[24px] bg-white border border-[#0E1614]/10 p-6 flex flex-col justify-between">
              <div className="text-[12px] font-mono-data uppercase tracking-[0.15em] text-[#0E1614]/60 font-bold">
                Verified Demographics &amp; Spoken Language Proficiency
              </div>

              <div className="space-y-4 my-auto">
                {[
                  {
                    label: 'Ethnic Kazakhs identifying Kazakh as native tongue',
                    pct: 99.1,
                    note: '2021 Census',
                    color: 'bg-[#173F35]',
                  },
                  {
                    label: 'Total population reporting Russian proficiency',
                    pct: 83.7,
                    note: 'Urban & interethnic',
                    color: 'bg-[#0E1614]/70',
                  },
                  {
                    label: 'Total population reporting Kazakh proficiency',
                    pct: 80.1,
                    note: 'Fastest rising share',
                    color: 'bg-[#0F766E]',
                  },
                  {
                    label: 'Ethnic Kazakhs share of population (14.46M people)',
                    pct: 71.3,
                    note: 'Early 2025 (↑ from 70.4%)',
                    color: 'bg-[#C4A063]',
                  },
                  {
                    label: 'Total population speaking Kazakh daily',
                    pct: 49.3,
                    note: '~63.5% of ethnic Kazakhs',
                    color: 'bg-[#173F35]/80',
                  },
                  {
                    label: 'Ethnic Russians share of population (2.96M people)',
                    pct: 14.6,
                    note: 'Early 2025 (↓ from 23.7% in 2009)',
                    color: 'bg-[#0E1614]/35',
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[13px] font-bold text-[#0E1614] leading-tight">
                        {row.label}
                      </span>
                      <span className="text-[13px] font-mono-data font-bold text-[#173F35] shrink-0 tabular-nums">
                        {row.pct}%
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#EAE7DF] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <div className="text-[10.5px] text-[#0E1614]/55 font-mono-data">{row.note}</div>
                  </div>
                ))}
              </div>

              <div className="text-[10px] font-mono-data text-[#0E1614]/50 pt-2 border-t border-[#0E1614]/8">
                Source: Bureau of National Statistics of the Republic of Kazakhstan (2021 Census &amp; 2025 estimates)
              </div>
            </div>

            {/* Right: Why English-First + Cultural Value + IFMSA Gap */}
            <div className="col-span-5 flex flex-col justify-between gap-4">
              <div className="rounded-[24px] bg-[#173F35] text-[#FAF9F5] p-6 space-y-2.5 flex-1 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858] font-bold">
                  <Globe2 className="w-4 h-4" />
                  <span>The Russian-Bridge Problem</span>
                </div>
                <h3 className="text-[22px] font-display font-extrabold leading-tight">
                  International students speak <span className="text-[#E8C858]">English</span>, not Russian.
                </h3>
                <p className="text-[13.5px] text-[#FAF9F5]/82 leading-relaxed">
                  Students arriving via <strong>KazMSA / IFMSA exchanges</strong> (for example from Italy, Spain, or Germany) typically hold <strong>B2–C1 English</strong> and start Kazakh at <strong>A1</strong>. Because most existing textbooks teach Kazakh <em>through Russian</em>, they are locked out from day one.
                </p>
              </div>

              <div className="rounded-[24px] bg-[#E8C858] text-[#0E1614] p-6 space-y-2.5 flex-1 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-[11px] font-mono-data uppercase tracking-[0.16em] font-bold">
                  <HeartHandshake className="w-4 h-4" />
                  <span>Why Kazakh Matters</span>
                </div>
                <h3 className="text-[22px] font-display font-extrabold leading-tight">
                  Language unlocks culture &amp; trust.
                </h3>
                <p className="text-[13.5px] text-[#0E1614]/82 leading-relaxed">
                  Kazakh preserves centuries of hospitality, poetry, and national identity. Even a few warm phrases — <em>Сәлеметсіз бе</em> or <em>Рахмет</em> — transform how locals, elders, and hospital patients welcome international guests.
                </p>
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={5} total={SLIDE_COUNT} tag="Qazaqsha · Official KZ Language Data" />
      </div>
    ),
  },

  // 06 — KAZMSA & IFMSA MEDICAL EXCHANGES
  {
    id: 'medical',
    label: 'KazMSA & IFMSA',
    title: 'Built for KazMSA & IFMSA medical exchanges.',
    thumbImg: exchangeMedImg,
    notes:
      'Highlight KazMSA (founded 2014, Kazakhstan’s IFMSA NMO) and its 4-week SCOPE clinical & SCORE research exchanges across 8 Local Committees. Incoming students speak English (e.g., B2/C1 from Italy & Europe) and benefit immediately from A1 Kazakh bedside phrases.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="KazMSA & IFMSA Exchanges" />

        <div className="flex-1 px-14 py-5 grid grid-cols-12 gap-9 items-stretch min-h-0">
          <div className="col-span-5 relative rounded-[28px] overflow-hidden bg-[#0E1614] min-h-0">
            <img
              src={exchangeMedImg}
              alt="International exchange medical students in Kazakhstan"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1915]/90 via-[#0B1915]/15 to-transparent" />
            <div className="absolute top-5 left-5 px-3.5 py-2 rounded-xl bg-[#E8C858] text-[#0E1614] font-extrabold text-[12px] inline-flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              <span>IFMSA · SCOPE &amp; SCORE</span>
            </div>
            <div className="absolute bottom-5 left-5 right-5 text-white space-y-1.5">
              <div className="text-[10.5px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858]">
                Est. 2014 · Kazakhstan NMO
              </div>
              <div className="text-[22px] font-bold font-pitch-serif leading-tight">
                4-week clinical &amp; research exchanges — English mandatory, Kazakh appreciated.
              </div>
            </div>
          </div>

          <div className="col-span-7 flex flex-col justify-between gap-4 min-h-0">
            <div>
              <h2 className="text-[46px] font-display font-extrabold leading-[1.0] tracking-[-0.035em]">
                Built for <span className="text-[#173F35]">KazMSA &amp; IFMSA</span> Exchanges.
              </h2>
              <p className="text-[14px] text-[#0E1614]/72 mt-2 leading-relaxed">
                Incoming students from countries like Italy, Europe, Asia, and worldwide arrive with strong English (B2/C1) for SCOPE &amp; SCORE placements — Qazaqsha equips them with warm A1–A2 Kazakh for wards, pharmacies, and daily life.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                ['01', 'Patient Rapport', 'Polite Сіз greetings build instant trust with elderly patients on clinical rounds.'],
                ['02', 'Campus Survival', 'Navigate hostels, green bazaars, pharmacies & transit smoothly in week one.'],
                ['03', 'Verified Proof', 'QR-checked A1–C1 exam certificates for CVs and exchange portfolios.'],
              ].map(([n, head, body]) => (
                <div
                  key={n}
                  className="rounded-[18px] bg-white border border-[#0E1614]/10 p-4 space-y-1.5"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#173F35] text-[#E8C858] font-mono-data font-bold text-[12px] inline-flex items-center justify-center">
                    {n}
                  </span>
                  <div className="text-[15px] font-display font-extrabold text-[#0E1614] pt-0.5">{head}</div>
                  <p className="text-[12px] text-[#0E1614]/70 leading-snug">{body}</p>
                </div>
              ))}
            </div>

            {/* 8 Active Local Committees Grid */}
            <div className="rounded-[18px] bg-[#EAE7DF] p-4 space-y-2">
              <div className="text-[10.5px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold">
                8 Active KazMSA Local Committees Across Kazakhstan
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] font-semibold text-[#0E1614]/82">
                {KAZMSA_LCS.map((lc) => (
                  <div key={lc} className="flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#173F35] shrink-0" />
                    <span className="truncate">{lc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[18px] bg-[#173F35] text-white px-5 py-3 flex items-center justify-between gap-4 shrink-0">
              <div>
                <div className="text-[18px] font-bold font-pitch-serif text-[#E8C858]">
                  «Қай жеріңіз ауырады?»
                </div>
                <div className="text-[11.5px] text-white/80">Where does it hurt? (polite clinical Kazakh)</div>
              </div>
              <span className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#E8C858] shrink-0">
                Clinical Deck
              </span>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={6} total={SLIDE_COUNT} tag="Qazaqsha · KazMSA & IFMSA" />
      </div>
    ),
  },

  // 07 — PRODUCT OVERVIEW (Live App Phone Mockup + Floating Badge)
  {
    id: 'product',
    label: 'Product',
    title: 'Product Overview — Live Web App',
    thumbImg: khanShatyrImg,
    notes:
      'Showcase the live platform already built inside Qazaqsha — including the real-time Pronunciation & Intonation Lab and Offline SM-2 flashcard engine.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#FAF9F5] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Product Overview · Live Interface" />

        <div className="flex-1 px-14 py-4 grid grid-cols-12 gap-10 items-center min-h-0">
          <div className="col-span-6 space-y-5">
            <h2 className="text-[62px] font-display font-extrabold leading-[0.95] tracking-[-0.04em]">
              Product
              <br />
              <span className="text-[#173F35]">Overview</span>
            </h2>
            <p className="text-[16.5px] text-[#0E1614]/75 leading-relaxed max-w-[470px]">
              One focused web platform shipped and running live — uniting real-time voice coaching, offline memory science, structured CEFR modules, and Kazakh culture.
            </p>

            <div className="grid grid-cols-2 gap-3.5 pt-1">
              {[
                {
                  icon: AudioLines,
                  head: 'Pronunciation Lab',
                  sub: 'Live Web Audio pitch contour & energy overlay vs native Kazakh speech',
                },
                {
                  icon: WifiOff,
                  head: 'Offline SM-2 Deck',
                  sub: 'Local spaced repetition scheduling + cached audio with auto cloud sync',
                },
                {
                  icon: Brain,
                  head: 'Smart Revision',
                  sub: 'Due, Difficult, Forgotten & Weekly Recall tests synced with your streak',
                },
                {
                  icon: Award,
                  head: 'QR Certificates',
                  sub: '20-question CEFR exams (71%+ pass) with instant online verification',
                },
              ].map((item) => (
                <div
                  key={item.head}
                  className="rounded-[18px] bg-white border border-[#0E1614]/10 p-4 space-y-1.5"
                >
                  <item.icon className="w-5 h-5 text-[#173F35]" />
                  <div className="text-[15px] font-display font-extrabold text-[#0E1614]">{item.head}</div>
                  <div className="text-[12px] text-[#0E1614]/68 leading-snug">{item.sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Phone mockup + floating Steppe Gold stat badge */}
          <div className="col-span-6 relative flex items-center justify-center">
            <div className="w-[324px] h-[508px] rounded-[42px] bg-[#0E1614] p-3.5 shadow-[0_30px_65px_rgba(14,22,20,0.22)] relative">
              <div className="w-24 h-5 bg-[#0E1614] rounded-b-2xl mx-auto absolute top-3 left-1/2 -translate-x-1/2 z-10" />
              <div className="w-full h-full rounded-[32px] bg-[#F6F5F0] overflow-hidden flex flex-col justify-between p-5 pt-8">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5">
                    <QazaqshaLogo size="xs" variant="dark" />
                    <span className="text-[10px] font-mono-data uppercase tracking-[0.14em] text-[#173F35] font-bold">
                      Pronunciation Lab
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#173F35] text-[#E8C858] text-[9.5px] font-bold">
                    LIVE
                  </span>
                </div>

                <div className="text-center space-y-1">
                  <div className="text-[31px] font-extrabold text-[#173F35] font-display leading-tight">
                    Сәлеметсіз бе!
                  </div>
                  <div className="text-[12px] text-[#0E1614]/60">Hello! (polite) · sə-le-met-siz be</div>
                </div>

                <div className="rounded-2xl bg-[#0F2620] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-data text-[#E8C858]">
                    <span>INTONATION MATCH</span>
                    <span className="font-bold">88%</span>
                  </div>
                  <svg viewBox="0 0 240 80" className="w-full h-20" aria-hidden="true">
                    <path
                      d="M8 54 C 42 22, 68 62, 108 38 C 142 18, 178 46, 232 24"
                      fill="none"
                      stroke="#E8C858"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                    <path
                      d="M8 58 C 44 26, 70 58, 108 42 C 145 20, 176 42, 232 28"
                      fill="none"
                      stroke="#5EEAD4"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="flex items-center justify-between text-[9px] text-white/65 font-mono-data">
                    <span>-- Native Kazakh</span>
                    <span className="text-[#5EEAD4]">— Your Voice</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#0E1614]/70">
                    <span>SM-2 OFFLINE REVIEW</span>
                    <span className="text-[#173F35]">Cached ✓</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {[
                      ['Again', '10m', 'bg-rose-100 text-rose-900'],
                      ['Hard', '1d', 'bg-amber-100 text-amber-900'],
                      ['Good', '6d', 'bg-teal-100 text-teal-900'],
                      ['Easy', '14d', 'bg-emerald-100 text-emerald-900'],
                    ].map(([l, t, c]) => (
                      <div key={l} className={`${c} rounded-xl py-2`}>
                        <div className="text-[9px] font-bold">{l}</div>
                        <div className="text-[11px] font-extrabold tabular-nums">{t}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -right-1 bottom-12 w-[162px] rounded-[22px] bg-[#E8C858] text-[#0E1614] p-4 shadow-xl space-y-2">
              <div className="text-[40px] font-display font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                12+
              </div>
              <div className="text-[11.5px] font-bold leading-snug">
                Interactive learning modules built in
              </div>
              <div className="w-full h-16 rounded-xl overflow-hidden">
                <img
                  src={khanShatyrImg}
                  alt="Khan Shatyr Astana"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={7} total={SLIDE_COUNT} tag="Qazaqsha · Live Web Interface" />
      </div>
    ),
  },

  // 08 — NEW: ECOSYSTEM, HOW IT WORKS & 10 VISUAL THEMES
  {
    id: 'ecosystem',
    label: 'Modules & Themes',
    title: 'How the whole platform fits together — plus 10 visual themes.',
    thumbImg: khanShatyrImg,
    notes:
      'Give a deeper second overview slide showing every learning module inside Qazaqsha alongside the 10 curated editorial color themes used inside the built-in Instagram & Content Studio.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Product Overview · Modules & Themes" />

        <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex items-end justify-between gap-6">
            <div>
              <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold mb-1">
                Complete Ecosystem &amp; Design System
              </div>
              <h2 className="text-[46px] font-display font-extrabold leading-[0.98] tracking-[-0.035em]">
                How It Works &amp; <span className="text-[#173F35]">Visual Themes</span>
              </h2>
            </div>
            <p className="text-[13.5px] text-[#0E1614]/68 max-w-[380px] text-right leading-snug">
              Every lesson, quiz, voice drill, and social post shares one cohesive Kazakh design language.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
            {/* Left: 6 Core Platform Modules */}
            <div className="col-span-6 grid grid-cols-2 gap-3.5 min-h-0">
              {[
                {
                  icon: BookOpen,
                  title: '42-Letter Alphabet Lab',
                  desc: 'Sound drills & articulation coaching for all 9 unique Kazakh letters (Ә Ғ Қ Ң Ө Ұ Ү Һ І).',
                  badge: 'FREE ENTRY',
                },
                {
                  icon: Layers,
                  title: '14 Grammar Topics',
                  desc: 'From vowel harmony (Үндестік заңы) and 7 cases to formal discourse explained in English.',
                  badge: 'A1 → C1',
                },
                {
                  icon: MessageSquare,
                  title: '15 Real-Life Dialogues',
                  desc: 'Hospital, pharmacy, restaurant, transit, university, bazaar & Nauryz conversations.',
                  badge: 'CLINICAL + DAILY',
                },
                {
                  icon: Sparkles,
                  title: '652+ Curated Words',
                  desc: 'Organized across 29 themed packs including Medical, Body Parts, Emergency & Culture.',
                  badge: '29 CATEGORIES',
                },
                {
                  icon: Calendar,
                  title: '36-Event Cultural Calendar',
                  desc: 'Kazakh holidays, traditions, food & landmarks tied straight into learning and posts.',
                  badge: 'HERITAGE',
                },
                {
                  icon: Users,
                  title: 'Content & Reels Studio',
                  desc: 'Canva-style Instagram creator workspace generating carousels, stories & voiceover quizzes.',
                  badge: '@KZ.QAZAQSHA',
                },
              ].map((mod) => (
                <div
                  key={mod.title}
                  className="rounded-[20px] bg-white border border-[#0E1614]/10 p-4 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <mod.icon className="w-4.5 h-4.5 text-[#173F35]" />
                      <span className="text-[9px] font-mono-data uppercase tracking-[0.12em] font-bold px-2 py-0.5 rounded-full bg-[#EAE7DF] text-[#173F35]">
                        {mod.badge}
                      </span>
                    </div>
                    <h3 className="text-[15.5px] font-display font-extrabold leading-tight text-[#0E1614]">
                      {mod.title}
                    </h3>
                    <p className="text-[12px] text-[#0E1614]/68 leading-snug">{mod.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Right: Real 10 Editorial Themes from Qazaqsha Studio */}
            <div className="col-span-6 rounded-[24px] bg-[#0E1614] text-[#FAF9F5] p-5 flex flex-col justify-between min-h-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10.5px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858] font-bold">
                    Live Brand Palette System
                  </div>
                  <h3 className="text-[22px] font-display font-extrabold leading-tight mt-0.5">
                    10 Project Design Themes
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-mono-data text-[#E8C858] uppercase tracking-[0.12em]">
                  WCAG AA
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 my-3 flex-1 min-h-0">
                {STUDIO_DESIGN_THEMES.map((theme) => (
                  <div
                    key={theme.id}
                    className="rounded-xl p-2.5 flex items-center gap-3 border border-white/12 bg-white/5"
                  >
                    <div
                      className="w-10 h-10 rounded-lg border border-white/20 shrink-0 overflow-hidden flex flex-col"
                      style={{ backgroundColor: theme.bg }}
                    >
                      <div className="h-3.5 w-full" style={{ backgroundColor: theme.headerBg }} />
                      <div className="flex-1 flex items-center justify-center gap-1 px-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: theme.gold }}
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-white truncate">{theme.name}</div>
                      <div className="text-[9.5px] font-mono-data text-white/60 truncate">
                        {theme.headerBg} · {theme.gold}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-white/70 flex items-center justify-between pt-2 border-t border-white/10">
                <span>Powers Instagram Carousels, Stories, Quizzes &amp; Reels</span>
                <span className="font-mono-data text-[#E8C858]">{QAZAQSHA_CONTACT.instagram}</span>
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={8} total={SLIDE_COUNT} tag="Qazaqsha · Modules & Visual Themes" />
      </div>
    ),
  },

  // 09 — LEARN. SPEAK. RETAIN. (Expanded rich descriptive copy!)
  {
    id: 'pillars',
    label: 'How It Works',
    title: 'Learn. Speak. Retain.',
    thumbImg: almatySkylineImg,
    notes:
      'Keep this punchy and memorable — three clear stages matching how learners genuinely progress from complete beginner to confident everyday and clinical Kazakh.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Core Learning Loop" />

        <div className="flex-1 px-14 py-6 flex flex-col justify-between gap-6 min-h-0">
          <div className="flex items-end justify-between gap-8">
            <h2 className="text-[60px] font-display font-extrabold leading-[0.98] tracking-[-0.04em]">
              Learn. Speak. <span className="text-[#173F35]">Retain.</span>
            </h2>
            <p className="text-[15px] text-[#0E1614]/72 max-w-[430px] text-right leading-relaxed">
              Every module moves learners smoothly from understanding grammar in English, to speaking naturally out loud, to keeping words permanently in memory — even offline.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 flex-1 min-h-0">
            {[
              {
                tag: 'STEP 01 · FOUNDATION',
                title: 'Learn Structured',
                bg: 'bg-[#E8C858]',
                fg: 'text-[#0E1614]',
                muted: 'text-[#0E1614]/82',
                intro:
                  'Build rock-solid reading and grammar intuition in plain English before memorizing long phrases.',
                items: [
                  '42-letter Alphabet Lab covering all 9 unique Kazakh sounds',
                  'Front vs back vowel harmony and 7 cases explained clearly',
                  '50 guided A1 → C1 modules, 15 dialogues & cultural notes',
                  'Polite Сіз vs informal сен forms highlighted from day one',
                ],
                metric: '652+',
                metricSub: 'Words · 29 themed packs',
              },
              {
                tag: 'STEP 02 · VOICE LAB',
                title: 'Speak & Compare',
                bg: 'bg-[#173F35]',
                fg: 'text-[#FAF9F5]',
                muted: 'text-[#FAF9F5]/82',
                intro:
                  'Move from silent reading to confident speaking with real-time audio feedback modeled on native Kazakh.',
                items: [
                  'Record your voice with live waveform and pitch tracking',
                  'Overlay your intonation curve against native Kazakh audio',
                  'Switch between Native, Slow, Yours & A/B side-by-side playback',
                  'Articulation tips for tricky sounds like қ, ғ, ң, ө, and ү',
                ],
                metric: 'Real-Time',
                metricSub: 'Web Audio pitch analysis',
              },
              {
                tag: 'STEP 03 · LONG-TERM',
                title: 'Retain Offline',
                bg: 'bg-[#0E1614]',
                fg: 'text-[#FAF9F5]',
                muted: 'text-[#FAF9F5]/78',
                intro:
                  'Review efficiently on buses, hospital breaks, or flights without losing your daily study momentum.',
                items: [
                  'SuperMemo-2 (SM-2) intervals schedule every card automatically',
                  'One-click offline audio caching saved right in your browser',
                  'Live next-review previews (Again, Hard, Good, Easy) + shortcuts',
                  'Syncs progress back online automatically when signal returns',
                ],
                metric: 'SM-2',
                metricSub: 'Works with zero signal',
              },
            ].map((card) => (
              <div
                key={card.title}
                className={`${card.bg} ${card.fg} rounded-[28px] p-7 flex flex-col justify-between min-h-0`}
              >
                <div className="space-y-3">
                  <div className="text-[11px] font-mono-data uppercase tracking-[0.18em] font-bold opacity-75">
                    {card.tag}
                  </div>
                  <h3 className="text-[30px] font-display font-extrabold tracking-tight leading-tight">
                    {card.title}
                  </h3>
                  <p className={`text-[13.5px] leading-relaxed ${card.muted}`}>{card.intro}</p>
                  <ul className={`space-y-2 text-[13px] leading-snug ${card.muted} pt-2 border-t border-current/15`}>
                    {card.items.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-current/15 flex items-baseline justify-between gap-2 shrink-0">
                  <span className="text-[30px] font-display font-extrabold tracking-[-0.03em] tabular-nums">
                    {card.metric}
                  </span>
                  <span className={`text-[11.5px] font-medium ${card.muted}`}>{card.metricSub}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <SlideChromeFooter num={9} total={SLIDE_COUNT} tag="Qazaqsha · Learn. Speak. Retain." />
      </div>
    ),
  },

  // 10 — KAZAKHSTAN LANDMARKS, PLACES & CULTURE (ALL FULL-FRAME CLEAN PHOTOS — ZERO HALF-CUT IMAGES!)
  {
    id: 'landmarks',
    label: 'Landmarks & Culture',
    title: 'Showcasing Kazakhstan’s landmarks, places & culture.',
    thumbImg: turkistanImg,
    notes:
      'Every card uses a crisp full-frame photograph of Kazakhstan’s real landmarks. Emphasize that Qazaqsha teaches Kazakhstan’s culture, geography, and heritage alongside the language itself.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#0E1614] text-[#FAF9F5] font-pitch-sans">
        <SlideChromeHeader section="Culture · Landmarks & Places" dark />

        <div className="flex-1 px-14 py-4 flex flex-col justify-between gap-4 min-h-0">
          <div className="flex items-end justify-between gap-6 shrink-0">
            <div className="space-y-1">
              <h2 className="text-[44px] font-display font-extrabold leading-[1.0] tracking-[-0.035em]">
                Kazakhstan&apos;s <span className="text-[#E8C858] font-pitch-serif italic font-semibold">Landmarks</span> &amp; Places
              </h2>
              <p className="text-[14px] text-[#FAF9F5]/75">
                Qazaqsha goes beyond vocabulary — showcasing and teaching Kazakhstan&apos;s rich culture, history, and geography to global learners.
              </p>
            </div>
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/10 border border-[#E8C858]/35 shrink-0">
              <QazaqshaLogo size="sm" variant="light" />
              <div className="text-left">
                <div className="text-[13px] font-display font-extrabold text-white leading-none">
                  Qazaqsha
                </div>
                <div className="text-[9.5px] font-mono-data uppercase tracking-[0.14em] text-[#E8C858] mt-0.5">
                  Language + Heritage
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 grid-rows-2 gap-4 flex-1 min-h-0">
            {[
              { img: baiterekImg, title: 'Baiterek Tower', place: 'Astana · Capital Symbol' },
              { img: khanShatyrImg, title: 'Khan Shatyr', place: 'Astana · Modern Design' },
              { img: turkistanImg, title: 'Yasawi Mausoleum', place: 'Turkistan · Silk Road' },
              { img: charynCanyonImg, title: 'Charyn Canyon', place: 'Almaty Region · Nature' },
              { img: bigAlmatyLakeImg, title: 'Big Almaty Lake', place: 'Trans-Ili Alatau' },
              { img: almatySkylineImg, title: 'Almaty & Tian Shan', place: 'Cultural Heart' },
              { img: zenkovImg, title: 'Zenkov Cathedral', place: 'Almaty · Panfilov Park' },
              { img: steppeImg, title: 'The Great Steppe', place: 'Nomadic Heritage' },
            ].map((item) => (
              <div
                key={item.title}
                className="relative rounded-[18px] overflow-hidden border border-white/14 bg-[#173F35] min-h-0"
              >
                <img
                  src={item.img}
                  alt={`${item.title} — ${item.place}`}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09120F]/92 via-[#09120F]/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5">
                  <div className="text-[14.5px] font-display font-bold text-white leading-tight">
                    {item.title}
                  </div>
                  <div className="text-[9.5px] font-mono-data uppercase tracking-[0.13em] text-[#E8C858] mt-0.5">
                    {item.place}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <SlideChromeFooter num={10} total={SLIDE_COUNT} dark tag="Qazaqsha · Teaching Language & Culture" />
      </div>
    ),
  },

  // 11 — CULTURE & HOSPITALITY (Fixed Image Framing — Full Frame Inside Explicit Grid Rows!)
  {
    id: 'culture',
    label: 'Culture & Table',
    title: 'Language lives at the table.',
    thumbImg: kazakhCuisineImg,
    notes:
      'Every photo is now properly framed inside clean grid rows. Explain how learners remember phrases tied to hospitality, tea, markets, and everyday Kazakh warmth.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Culture & Hospitality" />

        <div className="flex-1 px-14 py-5 grid grid-cols-12 gap-8 items-stretch min-h-0">
          {/* Left: Properly constrained two-row photo collage */}
          <div className="col-span-7 grid grid-cols-2 grid-rows-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4 h-full min-h-0">
            <div className="col-span-2 relative rounded-[24px] overflow-hidden bg-[#0E1614] min-h-0">
              <img
                src={kazakhCuisineImg}
                alt="Kazakh dastarqan table with beshbarmak, baursaks, and piala milk tea"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1614]/82 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                <div>
                  <div className="text-[10px] font-mono-data uppercase tracking-[0.18em] text-[#E8C858]">
                    Kazakh Dastarqan
                  </div>
                  <div className="text-[17px] font-bold">Beshbarmak · Baursak · Milk Tea in Piala</div>
                </div>
              </div>
            </div>

            <div className="relative rounded-[20px] overflow-hidden bg-[#0E1614] min-h-0">
              <img
                src={teaHospitalityImg}
                alt="Traditional Kazakh tea hospitality poured into piala bowls"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1614]/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3.5 text-white">
                <div className="text-[12.5px] font-bold">Tea &amp; Hospitality</div>
                <div className="text-[9.5px] font-mono-data uppercase tracking-[0.12em] text-[#E8C858]">
                  Қонақжайлылық
                </div>
              </div>
            </div>

            <div className="relative rounded-[20px] overflow-hidden bg-[#0E1614] min-h-0">
              <img
                src={bazaarImg}
                alt="Kazakh Green Bazaar market everyday life"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1614]/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3.5 text-white">
                <div className="text-[12.5px] font-bold">Green Bazaar Life</div>
                <div className="text-[9.5px] font-mono-data uppercase tracking-[0.12em] text-[#E8C858]">
                  Everyday Kazakh
                </div>
              </div>
            </div>
          </div>

          {/* Right: Warm copy, phrases & cultural calendar badge */}
          <div className="col-span-5 flex flex-col justify-between py-1 min-h-0">
            <div className="space-y-2">
              <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold">
                Living Heritage
              </div>
              <h2 className="text-[46px] font-display font-extrabold leading-[1.02] tracking-[-0.035em]">
                Language lives
                <br />
                at the{' '}
                <span className="font-pitch-serif italic font-semibold text-[#173F35]">
                  table.
                </span>
              </h2>
              <p className="text-[13.5px] text-[#0E1614]/72 leading-relaxed">
                People remember phrases tied to warmth, meals, and real places. Qazaqsha teaches Kazakh hospitality traditions directly inside beginner lessons.
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                ['Қош келдіңіз!', 'Welcome! (polite hospitality greeting)'],
                ['Ас болсын!', 'Enjoy your meal! (said at every table)'],
                ['Сүтті шай ішесіз бе?', 'Would you like Kazakh milk tea?'],
              ].map(([kz, en]) => (
                <div key={kz} className="rounded-[18px] bg-white border border-[#0E1614]/10 px-5 py-3">
                  <div className="text-[21px] font-bold font-pitch-serif text-[#173F35] leading-snug">
                    {kz}
                  </div>
                  <div className="text-[12px] text-[#0E1614]/65">{en}</div>
                </div>
              ))}
            </div>

            <div className="rounded-[18px] bg-[#E8C858] p-3.5 flex items-center gap-3 shrink-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#0E1614]/15">
                <img
                  src={familyHomeImg}
                  alt="Warm Kazakh home hospitality"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#0E1614]/15 bg-[#173F35] flex items-center justify-center p-2">
                <QazaqshaLogo size="sm" variant="light" />
              </div>
              <p className="text-[12px] font-bold text-[#0E1614] leading-snug">
                Paired with a 36-event Kazakh Cultural &amp; Holiday Calendar built right into the app.
              </p>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={11} total={SLIDE_COUNT} tag="Qazaqsha · Culture & Hospitality" />
      </div>
    ),
  },

  // 12 — NEW: INTERNATIONAL LEARNER REACH & DISCOVERY
  {
    id: 'reach',
    label: 'Global Reach',
    title: 'How international students discover & grow with Qazaqsha.',
    thumbImg: everydayCityImg,
    notes:
      'Show who Qazaqsha serves globally — led by IFMSA/KazMSA exchange medical students, international degree students, expats, heritage learners, and curious travelers.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#FAF9F5] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Audience & Learner Journey" />

        <div className="flex-1 px-14 py-5 grid grid-cols-12 gap-9 items-center min-h-0">
          <div className="col-span-6 space-y-4">
            <h2 className="text-[48px] font-display font-extrabold leading-[0.98] tracking-[-0.035em]">
              Who Learns With <span className="text-[#173F35]">Qazaqsha</span>
            </h2>
            <p className="text-[14.5px] text-[#0E1614]/72 leading-relaxed">
              Every year, thousands of English-speaking students, doctors, expats, and travelers enter Kazakhstan — plus global diaspora learners seeking a calm modern way to learn Kazakh.
            </p>

            <div className="space-y-3 pt-1">
              {MARKET_SEGMENTS.map((seg) => (
                <div key={seg.label} className="flex items-start gap-3">
                  <span
                    className="w-4 h-4 rounded-md mt-1 shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <div className="flex-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-[15.5px] font-display font-bold text-[#0E1614]">
                        {seg.label}
                      </span>
                      <span className="text-[15px] font-extrabold font-mono-data text-[#173F35] tabular-nums">
                        {seg.pct}%
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#0E1614]/65 leading-snug">{seg.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-6 flex flex-col items-center justify-between gap-4 h-full min-h-0">
            <div className="flex-1 flex items-center justify-center min-h-0">
              <MarketDonutChart />
            </div>

            <div className="w-full rounded-[20px] bg-white border border-[#0E1614]/10 p-3 flex items-center gap-4 shrink-0">
              <div className="w-28 h-20 rounded-[14px] overflow-hidden shrink-0">
                <img
                  src={everydayCityImg}
                  alt="Everyday city life in Kazakhstan"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="space-y-1 pr-2">
                <div className="text-[10.5px] font-mono-data uppercase tracking-[0.14em] text-[#173F35] font-bold">
                  Organic Discovery Engine
                </div>
                <div className="text-[13.5px] font-display font-extrabold text-[#0E1614]">
                  Campus Word-of-Mouth + {QAZAQSHA_CONTACT.instagram}
                </div>
                <p className="text-[11.5px] text-[#0E1614]/65 leading-snug">
                  Bite-sized Instagram carousels, quizzes &amp; pronunciation reels bring international learners straight to the free Alphabet &amp; A1 modules.
                </p>
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={12} total={SLIDE_COUNT} tag="Qazaqsha · Global Learner Reach" />
      </div>
    ),
  },

  // 13 — FUTURE VISION & FREE EXCHANGE ACCESS (Replaces Business Model!)
  {
    id: 'future',
    label: 'Future Vision',
    title: 'How we want to proceed — free for IFMSA exchange students.',
    thumbImg: baiterekImg,
    notes:
      'There is no pricing table or sales pitch here — share our sincere vision: keep Qazaqsha growing around community needs and aim to provide free access for incoming IFMSA / KazMSA exchange students.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#FAF9F5] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="Future Vision & Access" />

        <div className="flex-1 px-14 py-6 flex flex-col justify-between gap-6 min-h-0">
          <div className="grid grid-cols-12 gap-8 items-end">
            <div className="col-span-6">
              <div className="text-[11px] font-mono-data uppercase tracking-[0.16em] text-[#173F35] font-bold mb-1">
                Looking Ahead · Student-First Mission
              </div>
              <h2 className="text-[54px] font-display font-extrabold leading-[0.98] tracking-[-0.04em]">
                Future <span className="text-[#173F35]">Vision</span>
              </h2>
            </div>
            <p className="col-span-6 text-[15.5px] text-[#0E1614]/75 leading-relaxed">
              Rather than launching with a rigid business model, our focus is on impact first — building trust with learners and exploring how to make core access <strong>free for incoming IFMSA &amp; KazMSA exchange students</strong>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-5 flex-1 min-h-0">
            {[
              {
                num: '01',
                tag: 'ACCESS GOAL',
                title: 'Free for IFMSA Exchanges',
                desc: 'We aim to offer incoming SCOPE & SCORE medical exchange students complimentary access to A1 survival Kazakh, cultural etiquette, and hospital phrases before they even land in Kazakhstan.',
                points: [
                  'Pre-arrival orientation pack',
                  'Bedside polite Сіз dialogues',
                  'Offline flashcards for wards & transit',
                ],
                bg: 'bg-[#173F35]',
                fg: 'text-[#FAF9F5]',
                badge: 'bg-[#E8C858] text-[#0E1614]',
              },
              {
                num: '02',
                tag: 'COMMUNITY GROWTH',
                title: 'Built With Local Voices',
                desc: 'Partner organically with KazMSA Local Committees, medical students, and native Kazakh speakers to record clearer voices, test phrases in clinics, and gather real student feedback.',
                points: [
                  'Native speaker audio expansion',
                  'Feedback from 8 university cities',
                  'Student-contributed cultural stories',
                ],
                bg: 'bg-white border border-[#0E1614]/12',
                fg: 'text-[#0E1614]',
                badge: 'bg-[#EAE7DF] text-[#173F35]',
              },
              {
                num: '03',
                tag: 'LONG-TERM PATH',
                title: 'Expanding Beyond Basics',
                desc: 'Over time, expand from A1–C1 everyday Kazakh into specialized medical, travel, and heritage packs — plus university workshops and open cultural resources for international guests.',
                points: [
                  'Richer clinical Kazakh phrasebooks',
                  'Live campus welcome workshops',
                  'Open Kazakh heritage storytelling',
                ],
                bg: 'bg-[#0E1614]',
                fg: 'text-[#FAF9F5]',
                badge: 'bg-white/15 text-[#E8C858]',
              },
            ].map((card) => (
              <div
                key={card.num}
                className={`${card.bg} ${card.fg} rounded-[26px] p-7 flex flex-col justify-between min-h-0`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[32px] font-display font-extrabold tracking-[-0.03em] tabular-nums opacity-90">
                      {card.num}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-mono-data font-bold uppercase tracking-[0.12em] ${card.badge}`}>
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="text-[22px] font-display font-extrabold leading-tight">
                    {card.title}
                  </h3>
                  <p className="text-[13.5px] opacity-80 leading-relaxed">{card.desc}</p>
                  <ul className="space-y-2 pt-2.5 border-t border-current/15 text-[13px] font-medium opacity-90">
                    {card.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#E8C858] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[18px] bg-[#E8C858] px-6 py-3.5 flex items-center justify-between gap-6 text-[#0E1614] shrink-0">
            <div className="text-[14px] font-bold">
              Community First: Built independently as a helpful bridge for international students entering Kazakhstan.
            </div>
            <span className="text-[12px] font-mono-data uppercase tracking-[0.14em] font-bold shrink-0">
              {QAZAQSHA_CONTACT.instagram}
            </span>
          </div>
        </div>

        <SlideChromeFooter num={13} total={SLIDE_COUNT} tag="Qazaqsha · Future Vision" />
      </div>
    ),
  },

  // 14 — 2026 ROADMAP & CLOSING (Official Qazaqsha Wave Logo instead of QR!)
  {
    id: 'closing',
    label: 'Roadmap & Thanks',
    title: '2026 Roadmap — Let’s make Kazakh accessible.',
    thumbImg: khanShatyrImg,
    notes:
      'Close warmly on the 2026 roadmap and direct contact details. Credit builder Dar Danish Sadiq and KazMSA / NGA.',
    render: () => (
      <div className="w-[1280px] h-[720px] flex flex-col justify-between bg-[#F6F5F0] text-[#0E1614] font-pitch-sans">
        <SlideChromeHeader section="2026 Roadmap & Closing" />

        <div className="flex-1 px-14 py-4 flex flex-col justify-between gap-6 min-h-0">
          {/* Horizontal connected roadmap */}
          <div className="space-y-4">
            <h2 className="text-[48px] font-display font-extrabold tracking-[-0.035em] leading-none">
              2026 <span className="text-[#173F35]">Roadmap</span>
            </h2>

            <div className="grid grid-cols-4 gap-4 relative">
              {[
                {
                  q: 'Q1 2026',
                  title: 'Platform Live',
                  desc: 'Alphabet Lab, A1–C1 modules, Pronunciation Lab & Offline SM-2 flashcards shipped.',
                },
                {
                  q: 'Q2 2026',
                  title: 'Exchange Pilots',
                  desc: 'Test Qazaqsha with incoming KazMSA / IFMSA medical exchange students in Almaty & Astana.',
                },
                {
                  q: 'Q3 2026',
                  title: 'Clinical Packs',
                  desc: 'Expand bedside Kazakh phrasebooks, native audio recordings & pharmacy role-plays.',
                },
                {
                  q: 'Q4 2026',
                  title: 'Community Scale',
                  desc: 'Grow across all 8 Local Committees, share cultural guides & welcome global learners.',
                },
              ].map((step, i) => (
                <div key={step.q} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-mono-data font-bold uppercase tracking-[0.14em] ${
                        i === 0
                          ? 'bg-[#173F35] text-[#E8C858]'
                          : i === 1
                          ? 'bg-[#E8C858] text-[#0E1614]'
                          : 'bg-[#EAE7DF] text-[#0E1614]'
                      }`}
                    >
                      {step.q}
                    </span>
                    {i < 3 && <span className="flex-1 h-[2px] bg-[#0E1614]/15" />}
                  </div>
                  <div className="rounded-[20px] bg-white border border-[#0E1614]/10 p-5 space-y-1.5 min-h-[126px]">
                    <div className="text-[19px] font-display font-extrabold tracking-tight text-[#0E1614]">
                      {step.title}
                    </div>
                    <p className="text-[13px] text-[#0E1614]/70 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Closing Banner with Official Qazaqsha Wave Logo (no QR!) */}
          <div className="relative rounded-[28px] overflow-hidden bg-[#0E1614] text-[#FAF9F5] p-10 flex items-center justify-between gap-8 flex-1 min-h-[245px]">
            <img
              src={khanShatyrImg}
              alt="Khan Shatyr Astana twilight"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0E1614]/95 via-[#0E1614]/82 to-[#173F35]/72" />

            <div className="relative space-y-4 max-w-[680px]">
              <div className="inline-flex items-center gap-2.5">
                <SparkBadge bg="bg-[#E8C858]" fg="text-[#0E1614]" size="w-9 h-9" />
                <span className="text-[12px] font-mono-data uppercase tracking-[0.2em] text-[#E8C858] font-bold">
                  Thank You · KazMSA NGA Project
                </span>
              </div>
              <h3 className="text-[54px] font-display font-extrabold leading-[0.98] tracking-[-0.04em]">
                Let&apos;s make Kazakh{' '}
                <span className="font-pitch-serif italic font-semibold text-[#E8C858]">
                  accessible.
                </span>
              </h3>
              <div className="flex flex-wrap items-center gap-6 pt-1 text-[14px] text-[#FAF9F5]/92">
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#E8C858]" />
                  <span>{QAZAQSHA_CONTACT.email}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Instagram className="w-4 h-4 text-[#E8C858]" />
                  <span>{QAZAQSHA_CONTACT.instagram}</span>
                </span>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center gap-3 shrink-0 bg-white/10 backdrop-blur-md border border-[#E8C858]/40 rounded-[26px] px-8 py-7 min-w-[210px]">
              <QazaqshaLogo
                size="lg"
                variant="light"
                alt="Qazaqsha official wave logo"
                className="h-14 w-auto"
              />
              <div className="text-center">
                <div className="text-[20px] font-display font-extrabold tracking-tight text-white leading-none">
                  Qazaqsha
                </div>
                <div className="text-[10px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858] mt-1.5">
                  Say It the Kazakh Way
                </div>
              </div>
            </div>
          </div>
        </div>

        <SlideChromeFooter num={14} total={SLIDE_COUNT} tag="Builder: Dar Danish Sadiq · Qazaqsha · KazMSA NGA" />
      </div>
    ),
  },
];

export function PitchDeckPage({
  onExit,
  embedded = false,
  onOpenFullscreenUrl,
}: {
  onExit: () => void;
  embedded?: boolean;
  onOpenFullscreenUrl?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scale, setScale] = useState(1);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportScale, setExportScale] = useState<2 | 3>(2);
  const [exportTargetIndex, setExportTargetIndex] = useState<number | null>(null);
  const [exportingMode, setExportingMode] = useState<'single' | 'all' | 'pptx' | null>(null);
  const [exportProgress, setExportProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: SLIDES.length,
  });
  const [exportNotice, setExportNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [readyDownload, setReadyDownload] = useState<{
    url: string;
    filename: string;
    label: string;
  } | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const exportHostRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const slide = useMemo(() => SLIDES[index], [index]);
  const progressPct = ((index + 1) / SLIDES.length) * 100;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const padX = embedded ? 28 : 48;
      const padY = embedded ? 24 : 36;
      const next = Math.min(
        (rect.width - padX) / SLIDE_W,
        (rect.height - padY) / SLIDE_H,
        1.25
      );
      setScale(Math.max(0.24, next));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [embedded, showNotes]);

  const goPrev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1)), []);

  const toggleFullscreen = useCallback(async () => {
    if (embedded && onOpenFullscreenUrl) {
      onOpenFullscreenUrl();
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await (deckRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Embedded preview iframes may block Fullscreen API
    }
  }, [embedded, onOpenFullscreenUrl]);

  const handlePrint = useCallback(() => {
    document.body.setAttribute('data-printing-pitch', 'true');
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.body.removeAttribute('data-printing-pitch');
      }, 400);
    }, 80);
  }, []);

  const showExportToast = useCallback((text: string, isError = false) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setExportNotice({ text, isError });
    noticeTimerRef.current = window.setTimeout(() => {
      setExportNotice(null);
      noticeTimerRef.current = null;
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [exportMenuOpen]);

  const clearReadyDownload = useCallback(() => {
    setReadyDownload((prev) => {
      if (prev && prev.url.startsWith('blob:')) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      setReadyDownload((prev) => {
        if (prev && prev.url.startsWith('blob:')) {
          URL.revokeObjectURL(prev.url);
        }
        return null;
      });
    };
  }, []);

  const waitForFramePaint = useCallback(async (node: HTMLElement) => {
    if ('fonts' in document) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise<void>((r) => window.setTimeout(r, 1500)),
        ]);
      } catch {
        // Ignore font readiness issues
      }
    }
    const imgs = Array.from(node.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete || img.naturalWidth === 0) {
          await new Promise<void>((resolve) => {
            const timeout = window.setTimeout(resolve, 3000);
            img.addEventListener(
              'load',
              () => {
                window.clearTimeout(timeout);
                resolve();
              },
              { once: true }
            );
            img.addEventListener(
              'error',
              () => {
                window.clearTimeout(timeout);
                resolve();
              },
              { once: true }
            );
          });
        }
        if (typeof img.decode === 'function' && img.naturalWidth > 0) {
          try {
            await img.decode();
          } catch {
            // Ignore decode errors on already painted/fallback assets
          }
        }
      })
    );
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }, []);

  const captureSlideDataUrl = useCallback(
    async (
      slideIdx: number,
      pixelRatio: number,
      format: 'png' | 'jpeg' = 'png'
    ): Promise<string> => {
      setExportTargetIndex(slideIdx);

      // Wait until React commits the requested slide index into the portaled capture host
      let host: HTMLDivElement | null = null;
      for (let attempt = 0; attempt < 50; attempt++) {
        await new Promise<void>((r) => window.setTimeout(r, 20));
        const candidate = exportHostRef.current;
        if (candidate && candidate.dataset.exportIdx === String(slideIdx)) {
          host = candidate;
          break;
        }
      }
      if (!host) throw new Error('Export canvas unavailable.');

      await waitForFramePaint(host);
      const target = (host.firstElementChild as HTMLElement | null) || host;

      let canReadStylesheets = true;
      for (const sheet of Array.from(document.styleSheets)) {
        if (sheet.href && !sheet.href.startsWith(window.location.origin)) {
          try {
            void sheet.cssRules;
          } catch {
            canReadStylesheets = false;
            break;
          }
        }
      }

      const attemptCapture = async (ratio: number, skipFonts: boolean, fmt: 'png' | 'jpeg') => {
        const opts = {
          width: SLIDE_W,
          height: SLIDE_H,
          pixelRatio: ratio,
          cacheBust: false,
          skipFonts,
          skipAutoScale: true,
          backgroundColor: '#F6F5F0',
        };
        const out =
          fmt === 'jpeg'
            ? await toJpeg(target, { ...opts, quality: 0.9 })
            : await toPng(target, opts);
        if (!out || out.length < 1500) {
          throw new Error('Blank frame captured');
        }
        return out;
      };

      const attempts: Array<[number, boolean, 'png' | 'jpeg']> = [
        [pixelRatio, !canReadStylesheets, format],
        [pixelRatio, true, format],
        [Math.min(pixelRatio, 1), true, format],
        [1, true, format === 'jpeg' ? 'png' : 'jpeg'],
      ];

      let lastErr: unknown;
      for (const [ratio, skipFonts, fmt] of attempts) {
        try {
          return await attemptCapture(ratio, skipFonts, fmt);
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr instanceof Error ? lastErr : new Error('Slide capture failed');
    },
    [waitForFramePaint]
  );

  const triggerDownload = useCallback((href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => link.remove(), 250);
  }, []);

  const handleExportSinglePng = useCallback(
    async (targetIdx = index) => {
      if (exportingMode) return;
      setExportMenuOpen(false);
      setExportingMode('single');
      setExportProgress({ done: 0, total: 1 });
      const resLabel = `${SLIDE_W * exportScale}x${SLIDE_H * exportScale}`;
      try {
        const dataUrl = await captureSlideDataUrl(targetIdx, exportScale, 'png');
        const s = SLIDES[targetIdx];
        const filename = `qazaqsha-slide-${String(targetIdx + 1).padStart(2, '0')}-${s.id}-${resLabel}.png`;
        triggerDownload(dataUrl, filename);
        showExportToast(`Saved slide ${targetIdx + 1} (${resLabel} PNG)`);
      } catch {
        showExportToast('Could not export PNG. Try again or use PDF export.', true);
      } finally {
        setExportTargetIndex(null);
        setExportingMode(null);
      }
    },
    [captureSlideDataUrl, exportScale, exportingMode, index, showExportToast, triggerDownload]
  );

  const handleExportAllPngs = useCallback(async () => {
    if (exportingMode) return;
    setExportMenuOpen(false);
    setExportingMode('all');
    const resLabel = `${SLIDE_W * exportScale}x${SLIDE_H * exportScale}`;
    setExportProgress({ done: 0, total: SLIDES.length });
    try {
      const zip = new JSZip();
      const folder = zip.folder(`qazaqsha-presentation-${resLabel}`) || zip;

      for (let i = 0; i < SLIDES.length; i++) {
        setExportProgress({ done: i + 1, total: SLIDES.length });
        const dataUrl = await captureSlideDataUrl(i, exportScale, 'png');
        const base64 = dataUrl.split(',')[1] || '';
        const filename = `${String(i + 1).padStart(2, '0')}-${SLIDES[i].id}.png`;
        folder.file(filename, base64, { base64: true });
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `qazaqsha-presentation-${resLabel}.zip`);
      window.setTimeout(() => URL.revokeObjectURL(url), 15000);
      showExportToast(`Saved all ${SLIDES.length} slides (${resLabel} ZIP)`);
    } catch {
      showExportToast('Batch PNG export failed. Try exporting single slides or PDF.', true);
    } finally {
      setExportTargetIndex(null);
      setExportingMode(null);
    }
  }, [captureSlideDataUrl, exportScale, exportingMode, showExportToast, triggerDownload]);

  const handleExportPptx = useCallback(async () => {
    if (exportingMode) return;
    setExportMenuOpen(false);
    clearReadyDownload();
    setExportingMode('pptx');
    setExportProgress({ done: 0, total: SLIDES.length });
    try {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';
      pptx.title = 'Qazaqsha — KazMSA NGA Presentation';
      pptx.author = 'Dar Danish Sadiq';
      pptx.subject = 'English-first Kazakh language and culture platform for KazMSA / IFMSA';
      pptx.company = 'Qazaqsha';

      for (let i = 0; i < SLIDES.length; i++) {
        setExportProgress({ done: i + 1, total: SLIDES.length });
        const dataUrl = await captureSlideDataUrl(i, 1.5, 'jpeg');
        const pptSlide = pptx.addSlide();
        pptSlide.addImage({
          data: dataUrl,
          x: 0,
          y: 0,
          w: 13.333,
          h: 7.5,
        });
        if (SLIDES[i].notes) {
          pptSlide.addNotes(SLIDES[i].notes);
        }
      }

      const rawOutput = await pptx.write({ outputType: 'arraybuffer' });
      const buffer =
        rawOutput instanceof Blob
          ? await rawOutput.arrayBuffer()
          : rawOutput instanceof ArrayBuffer
          ? rawOutput
          : new Uint8Array(rawOutput as Uint8Array).buffer;

      const pptxMime =
        'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      const blob = new Blob([buffer], { type: pptxMime });
      const url = URL.createObjectURL(blob);
      const filename = 'qazaqsha-kazmsa-presentation.pptx';

      setReadyDownload({
        url,
        filename,
        label: `PowerPoint deck ready (${SLIDES.length} slides · ${(blob.size / (1024 * 1024)).toFixed(1)} MB)`,
      });
      triggerDownload(url, filename);
      showExportToast(`PowerPoint ready (${SLIDES.length} slides .PPTX)`);
    } catch (err) {
      console.error('PPTX export failed:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error';
      showExportToast(`PPTX failed: ${msg}. Try PDF export.`, true);
    } finally {
      setExportTargetIndex(null);
      setExportingMode(null);
    }
  }, [captureSlideDataUrl, clearReadyDownload, exportingMode, showExportToast, triggerDownload]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'ArrowRight' || (event.key === ' ' && !embedded) || event.key === 'PageDown') {
        if (!showGrid) {
          event.preventDefault();
          goNext();
        }
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        if (!showGrid) {
          event.preventDefault();
          goPrev();
        }
      } else if (event.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (event.key.toLowerCase() === 'g') {
        setShowGrid((v) => !v);
      } else if (event.key.toLowerCase() === 'f' && !embedded) {
        void toggleFullscreen();
      } else if (event.key === 'Escape') {
        if (exportMenuOpen) setExportMenuOpen(false);
        else if (showGrid) setShowGrid(false);
        else if (showNotes) setShowNotes(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [embedded, exportMenuOpen, goNext, goPrev, showGrid, showNotes, toggleFullscreen]);

  return (
    <div
      ref={deckRef}
      className={`${
        embedded
          ? 'rounded-2xl overflow-hidden border border-[#0E1614]/15 shadow-lg'
          : 'min-h-screen'
      } w-full bg-[#131716] text-[#FAF9F5] flex flex-col select-none font-pitch-sans relative isolate`}
    >
      {/* Top Controls */}
      <header className="pitch-no-print relative z-20 h-13 shrink-0 px-4 sm:px-5 bg-[#0E1211] border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {!embedded && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF9F5] text-xs font-semibold cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          )}
          <div className="inline-flex items-center gap-2 truncate text-xs font-mono-data text-[#FAF9F5]/80">
            <QazaqshaLogo size="xs" variant="light" />
            <strong className="text-[#E8C858]">Qazaqsha</strong>
            <span className="truncate">
              · {String(index + 1).padStart(2, '0')} {slide.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="All slides (G)"
            className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              showGrid ? 'bg-[#E8C858] text-[#0E1614]' : 'bg-white/10 hover:bg-white/20 text-[#FAF9F5]'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Slides</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            title="Speaker notes (N)"
            className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              showNotes ? 'bg-[#E8C858] text-[#0E1614]' : 'bg-white/10 hover:bg-white/20 text-[#FAF9F5]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Notes</span>
          </button>
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              disabled={Boolean(exportingMode)}
              title="Export high-resolution PNG images"
              aria-expanded={exportMenuOpen}
              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-70 ${
                exportMenuOpen || exportingMode
                  ? 'bg-[#173F35] text-[#E8C858] ring-1 ring-[#E8C858]/50'
                  : 'bg-white/10 hover:bg-white/20 text-[#FAF9F5]'
              }`}
            >
              {exportingMode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden md:inline tabular-nums">
                {exportingMode === 'all'
                  ? `Exporting ${exportProgress.done}/${exportProgress.total}`
                  : exportingMode === 'single'
                  ? 'Saving…'
                  : 'PNG'}
              </span>
            </button>

            <AnimatePresence>
              {exportMenuOpen && !exportingMode && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-64 rounded-xl bg-[#0E1614] border border-[#E8C858]/35 shadow-2xl p-2.5 z-50 space-y-2.5"
                >
                  <div className="px-2 pt-0.5 flex items-center justify-between">
                    <span className="text-[10px] font-mono-data uppercase tracking-[0.16em] text-[#E8C858] font-bold">
                      PNG Resolution
                    </span>
                    <div className="flex gap-1 bg-white/10 rounded-lg p-0.5">
                      {([2, 3] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setExportScale(ratio)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums cursor-pointer transition-colors ${
                            exportScale === ratio
                              ? 'bg-[#E8C858] text-[#0E1614]'
                              : 'text-[#FAF9F5]/80 hover:text-white'
                          }`}
                        >
                          {ratio === 2 ? '2× QHD' : '3× 4K'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] font-mono-data text-[#FAF9F5]/60 px-2 tabular-nums">
                    Output: {SLIDE_W * exportScale} × {SLIDE_H * exportScale} px
                  </div>

                  <div className="space-y-1 border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleExportPptx()}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[#0E1614] bg-[#E8C858] hover:bg-[#f2d674] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PowerPoint ({SLIDES.length} Slides)</span>
                      </span>
                      <span className="text-[10px] font-mono-data font-bold">.PPTX</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportSinglePng(index)}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[#FAF9F5] hover:bg-white/10 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ImageDown className="w-3.5 h-3.5 text-[#E8C858]" aria-hidden="true" />
                        <span>Current Slide ({String(index + 1).padStart(2, '0')})</span>
                      </span>
                      <span className="text-[10px] font-mono-data text-[#E8C858]">.PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportAllPngs()}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[#FAF9F5] hover:bg-white/10 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="w-3.5 h-3.5 text-[#E8C858]" aria-hidden="true" />
                        <span>All {SLIDES.length} Slides (ZIP)</span>
                      </span>
                      <span className="text-[10px] font-mono-data text-[#E8C858]">.ZIP</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={() => void handleExportPptx()}
            disabled={Boolean(exportingMode)}
            title="Download PowerPoint (.pptx) with speaker notes"
            className="min-h-[34px] px-2.5 rounded-lg bg-[#173F35] hover:bg-[#1f5446] border border-[#E8C858]/40 text-[#E8C858] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors disabled:opacity-70"
          >
            {exportingMode === 'pptx' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              {exportingMode === 'pptx'
                ? `${exportProgress.done}/${exportProgress.total}`
                : 'PPTX'}
            </span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            title="Export PDF"
            className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#FAF9F5] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">PDF</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title={embedded ? 'Present fullscreen' : 'Fullscreen (F)'}
            className="min-h-[34px] px-3 rounded-lg bg-[#E8C858] hover:bg-[#f2d674] text-[#0E1614] inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{embedded ? 'Present' : isFullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </header>

      {/* Scaled 16:9 Stage */}
      <div
        ref={stageRef}
        className={`pitch-no-print relative flex items-center justify-center overflow-hidden ${
          embedded ? 'h-[610px] sm:h-[640px] w-full' : 'flex-1 w-full'
        }`}
      >
        <div
          className="relative rounded-2xl overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/12 shrink-0"
          style={{
            width: `${SLIDE_W * scale}px`,
            height: `${SLIDE_H * scale}px`,
          }}
        >
          <div
            style={{
              width: `${SLIDE_W}px`,
              height: `${SLIDE_H}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {slide.render()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <button
          type="button"
          onClick={goPrev}
          disabled={index === 0}
          aria-label="Previous slide"
          className="hidden md:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-0 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          disabled={index === SLIDES.length - 1}
          aria-label="Next slide"
          className="hidden md:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-0 transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Optional Speaker Notes */}
      <AnimatePresence>
        {showNotes && (
          <motion.section
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.16 }}
            aria-label="Speaker notes"
            className="pitch-no-print bg-[#173F35] border-t border-[#E8C858]/35 overflow-hidden shrink-0"
          >
            <div className="max-w-5xl mx-auto px-5 py-3 flex items-start justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-[10px] font-mono-data uppercase tracking-[0.2em] text-[#E8C858]">
                  Speaker Notes · Slide {index + 1}
                </p>
                <p className="text-xs sm:text-sm text-[#FAF9F5]/95 leading-relaxed select-text">
                  {slide.notes}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotes(false)}
                aria-label="Close speaker notes"
                className="p-1.5 rounded-lg text-[#E8C858] hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom Progress & Controls */}
      <footer className="pitch-no-print shrink-0 bg-[#0E1211] border-t border-white/10">
        <div className="h-[2px] w-full bg-white/10">
          <div
            className="h-full bg-[#E8C858] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="px-5 h-13 flex items-center justify-between gap-4">
          <span className="text-[11px] font-mono-data text-[#FAF9F5]/60 hidden sm:inline">
            ← → navigate · N notes · G slides · {embedded ? 'Present for fullscreen' : 'F fullscreen'}
          </span>
          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            <button
              type="button"
              onClick={goPrev}
              disabled={index === 0}
              className="min-h-[34px] px-3.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGrid(true)}
              className="min-h-[34px] px-3.5 rounded-lg bg-[#173F35] border border-[#E8C858]/40 text-[#E8C858] text-xs font-mono-data font-bold tabular-nums cursor-pointer"
            >
              {String(index + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={index === SLIDES.length - 1}
              className="min-h-[34px] px-3.5 rounded-lg bg-[#E8C858] hover:bg-[#f2d674] disabled:opacity-35 text-[#0E1614] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>

      {/* Slide Overview Grid */}
      <AnimatePresence>
        {showGrid && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pitch-no-print fixed inset-0 z-50 bg-[#0B0E0D]/96 backdrop-blur-md p-6 sm:p-8 overflow-y-auto"
          >
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-2xl font-display font-extrabold text-[#FAF9F5]">
                  All {SLIDES.length} Slides
                </h2>
                <button
                  type="button"
                  onClick={() => setShowGrid(false)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SLIDES.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      setShowGrid(false);
                    }}
                    className={`group relative text-left rounded-xl overflow-hidden border transition-all cursor-pointer aspect-[16/9] ${
                      idx === index
                        ? 'border-[#E8C858] ring-2 ring-[#E8C858]'
                        : 'border-white/15 hover:border-[#E8C858]'
                    }`}
                  >
                    <img
                      src={item.thumbImg}
                      alt={item.title}
                      className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E0D]/95 via-[#0B0E0D]/55 to-[#0B0E0D]/20" />
                    <div className="relative h-full p-3.5 flex flex-col justify-between">
                      <span className="text-[10px] font-mono-data uppercase tracking-[0.18em] text-[#E8C858]">
                        {String(idx + 1).padStart(2, '0')} · {item.label}
                      </span>
                      <span className="text-sm font-display font-extrabold text-white leading-snug">
                        {item.title}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline export feedback toast */}
      <AnimatePresence>
        {exportNotice && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            role="status"
            aria-live="polite"
            className={`pitch-no-print fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-semibold shadow-xl border inline-flex items-center gap-2 ${
              exportNotice.isError
                ? 'bg-rose-950 border-rose-500/50 text-rose-100'
                : 'bg-[#173F35] border-[#E8C858]/50 text-[#FAF9F5]'
            }`}
          >
            {!exportNotice.isError && <Check className="w-3.5 h-3.5 text-[#E8C858]" aria-hidden="true" />}
            <span>{exportNotice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Portaled capture host + opaque progress / direct download overlay on document.body */}
      {typeof document !== 'undefined' &&
        (exportTargetIndex !== null || exportingMode !== null || readyDownload !== null) &&
        createPortal(
          <>
            {exportTargetIndex !== null && (
              <div
                ref={exportHostRef}
                data-export-idx={String(exportTargetIndex)}
                aria-hidden="true"
                className="pitch-no-print fixed left-0 top-0 z-[90] pointer-events-none overflow-hidden bg-[#F6F5F0]"
                style={{ width: `${SLIDE_W}px`, height: `${SLIDE_H}px` }}
              >
                <div style={{ width: `${SLIDE_W}px`, height: `${SLIDE_H}px` }}>
                  {SLIDES[exportTargetIndex].render()}
                </div>
              </div>
            )}

            {exportingMode !== null && (
              <div
                role="status"
                aria-live="polite"
                className="pitch-no-print fixed inset-0 z-[100] bg-[#0B0E0D] flex flex-col items-center justify-center p-6 text-center text-[#FAF9F5]"
              >
                <div className="w-full max-w-md rounded-2xl bg-[#131C19] border border-[#E8C858]/35 p-7 space-y-4 shadow-2xl">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#173F35] text-[#E8C858] mx-auto">
                    <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-display font-extrabold">
                      {exportingMode === 'pptx'
                        ? 'Building PowerPoint (.pptx)…'
                        : exportingMode === 'all'
                        ? 'Exporting PNG Archive (.zip)…'
                        : 'Saving Slide PNG…'}
                    </h3>
                    <p className="text-xs font-mono-data text-[#FAF9F5]/70 tabular-nums">
                      Rendering slide {Math.max(1, exportProgress.done)} of {exportProgress.total}
                    </p>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#E8C858] transition-all duration-200"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((exportProgress.done / Math.max(1, exportProgress.total)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {readyDownload && exportingMode === null && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="PowerPoint download ready"
                className="pitch-no-print fixed inset-0 z-[100] bg-[#0B0E0D]/80 backdrop-blur-sm flex items-center justify-center p-6"
              >
                <div className="w-full max-w-md rounded-2xl bg-[#131C19] border border-[#E8C858]/45 p-7 space-y-5 shadow-2xl text-center text-[#FAF9F5]">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#173F35] text-[#E8C858] mx-auto">
                    <Presentation className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-display font-extrabold">Your PPTX is Ready</h3>
                    <p className="text-xs text-[#FAF9F5]/75">{readyDownload.label}</p>
                    <p className="text-[11px] font-mono-data text-[#E8C858] break-all">
                      {readyDownload.filename}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={readyDownload.url}
                      download={readyDownload.filename}
                      rel="noopener"
                      className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#E8C858] hover:bg-[#f2d674] text-[#0E1614] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Download .PPTX</span>
                    </a>
                    <button
                      type="button"
                      onClick={clearReadyDownload}
                      className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF9F5] text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body
        )}

      {/* Print-only all-slides layout */}
      <div className="qazaqsha-pitch-print-shell hidden">
        {SLIDES.map((item) => (
          <section
            key={`print-${item.id}`}
            className="qazaqsha-pitch-print-slide w-[1280px] h-[720px] overflow-hidden"
          >
            {item.render()}
          </section>
        ))}
      </div>
    </div>
  );
}
