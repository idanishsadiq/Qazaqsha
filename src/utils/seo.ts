import type { NavDestination } from '../pages/HomePage';

interface PageSeoMeta {
  title: string;
  description: string;
}

const DEFAULT_TITLE = 'Qazaqsha — Say It the Kazakh Way.';
const DEFAULT_DESCRIPTION =
  'Say It the Kazakh Way. A Living Language. A Clear Path. Learn Kazakh through English with interactive alphabet training, pronunciation lab, structured A1–C1 courses, grammar classroom, real-life dialogues, spaced repetition, and an AI Kazakh tutor.';

const PAGE_SEO: Record<NavDestination, PageSeoMeta> = {
  home: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  courses: {
    title: 'Structured Kazakh Courses (A1–C1) — Qazaqsha',
    description:
      'Follow a guided A1 to C1 Kazakh curriculum with interactive lessons, native audio cues, pronunciation drills, and completion certificates.',
  },
  alphabet: {
    title: 'Kazakh Alphabet & Pronunciation Lab — Qazaqsha',
    description:
      'Master all 42 letters of the modern Kazakh Cyrillic alphabet with audio pronunciation, example words, and listening practice.',
  },
  vocabulary: {
    title: 'Kazakh Vocabulary Builder — Qazaqsha',
    description:
      'Build everyday Kazakh vocabulary with audio flashcards, example sentences, favorites, and optional learner transliteration.',
  },
  grammar: {
    title: 'Kazakh Grammar Classroom — Qazaqsha',
    description:
      'Learn Kazakh vowel harmony, cases, suffixes, and sentence structure with clear English explanations and interactive examples.',
  },
  quizzes: {
    title: 'Kazakh Practice Quizzes — Qazaqsha',
    description:
      'Test your Kazakh reading, vocabulary, and grammar skills with level-based quizzes and instant feedback.',
  },
  conversations: {
    title: 'Kazakh Dialogues & Listening — Qazaqsha',
    description:
      'Practice natural Kazakh conversations and listening comprehension across real-life hospitality, travel, and daily situations.',
  },
  revision: {
    title: 'Spaced Repetition Review — Qazaqsha',
    description:
      'Lock in Kazakh vocabulary with smart spaced repetition reviews tailored to the words you need to revisit.',
  },
  tutor: {
    title: 'AI Kazakh Tutor — Qazaqsha',
    description:
      'Practice speaking and writing Kazakh anytime with an interactive AI tutor tuned for modern standard Kazakh.',
  },
  ailab: {
    title: 'AI & Practice Lab — Qazaqsha',
    description:
      'Live Kazakh voice calls, real-time speech translation, transcription, rubric writing grading, document study notes, semantic search, and grounded Kazakhstan web search.',
  },
  steppe3d: {
    title: '3D Kazakh Steppe Explorer — Qazaqsha',
    description:
      'Explore an interactive 3D Kazakh yurt camp and Tian Shan steppe while collecting spoken Kazakh vocabulary lanterns.',
  },
  dashboard: {
    title: 'Learner Dashboard — Qazaqsha',
    description:
      'Track your Kazakh course progress, review streaks, quiz history, saved words, and completion certificates.',
  },
  admin: {
    title: 'Admin Console — Qazaqsha',
    description: 'Qazaqsha administrative management workspace.',
  },
  privacy: {
    title: 'Privacy Policy — Qazaqsha',
    description:
      'How Qazaqsha handles learner accounts, local storage, cookie preferences, voice features, and your privacy rights.',
  },
  terms: {
    title: 'Terms of Service — Qazaqsha',
    description:
      'Terms governing the use of Qazaqsha courses, certificates, enrollments, AI tutor tools, and learner accounts.',
  },
  pitch: {
    title: 'Qazaqsha Pitch Deck — Say It the Kazakh Way.',
    description:
      'Interactive 12-slide presentation introducing Qazaqsha: the English-to-Kazakh learning ecosystem, AI Tutor, QR-verified certificates, and built-in content studio.',
  },
};

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function syncPageSeo(page: NavDestination, options?: { verifyMode?: boolean }) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const meta: PageSeoMeta = options?.verifyMode
    ? {
        title: 'Verify Certificate — Qazaqsha',
        description:
          'Verify an official Qazaqsha Kazakh language course completion certificate by certificate ID.',
      }
    : PAGE_SEO[page] || PAGE_SEO.home;

  document.title = meta.title;
  upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  const canonicalHref = `${window.location.origin}${window.location.pathname}`;
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalHref);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalHref);
}
