import type { SocialStudioItem, StudioQcChecklist, StudioSlide } from '../types';

export interface QcIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'spelling' | 'brand' | 'structure' | 'readability' | 'completeness';
  location: string;
  slideIdx?: number;
  message: string;
  suggestion?: string;
  autoFixable?: boolean;
}

export interface QcReport {
  score: number;
  readyToPublish: boolean;
  kazakhSpecialCount: number;
  issues: QcIssue[];
  fixableCount: number;
  checkedFlagsSuggested: Partial<StudioQcChecklist>;
}

const BRAND_TYPO_RULES: Array<{ pattern: RegExp; replacement: string; label: string }> = [
  { pattern: /\bkazakhsha\b/gi, replacement: 'Qazaqsha', label: 'Kazakhsha → Qazaqsha' },
  { pattern: /\bqazaqpath\b/gi, replacement: 'Qazaqsha', label: 'Qazaqpath → Qazaqsha' },
  { pattern: /\bqazakshah?\b/gi, replacement: 'Qazaqsha', label: 'Qazaksha → Qazaqsha' },
  { pattern: /\bqazaqsha\b/g, replacement: 'Qazaqsha', label: 'qazaqsha → Qazaqsha' },
  { pattern: /\bQAZAQSHA\b/g, replacement: 'Qazaqsha', label: 'QAZAQSHA → Qazaqsha' },
];

// High-confidence unambiguous Kazakh Cyrillic fixes (Russian stand-ins → standard Kazakh Cyrillic)
const KAZAKH_SPELLING_RULES: Array<{ wrong: string; right: string; note: string }> = [
  { wrong: 'Салеметсиз бе', right: 'Сәлеметсіз бе', note: 'Use Kazakh ә and і' },
  { wrong: 'Салеметсіз бе', right: 'Сәлеметсіз бе', note: 'Use Kazakh ә' },
  { wrong: 'Салем', right: 'Сәлем', note: 'Use Kazakh ә in Сәлем' },
  { wrong: 'Рахмет', right: 'Рақмет', note: 'Standard Kazakh orthography uses қ' },
  { wrong: 'Казакша', right: 'Қазақша', note: 'Use Kazakh қ' },
  { wrong: 'Казахша', right: 'Қазақша', note: 'Use Kazakh қ' },
  { wrong: 'Казакстан', right: 'Қазақстан', note: 'Use Kazakh қ' },
  { wrong: 'Казахстан', right: 'Қазақстан', note: 'In Kazakh Cyrillic use Қазақстан' },
  { wrong: 'Калайсын', right: 'Қалайсың', note: 'Use Kazakh қ and ң' },
  { wrong: 'Калайсыз', right: 'Қалайсыз', note: 'Use Kazakh қ' },
  { wrong: 'Кайырлы тан', right: 'Қайырлы таң', note: 'Use Kazakh қ and ң' },
  { wrong: 'Кайырлы тун', right: 'Қайырлы түн', note: 'Use Kazakh қ and ү' },
  { wrong: 'Кешириниз', right: 'Кешіріңіз', note: 'Use Kazakh і and ң' },
  { wrong: 'Отинемин', right: 'Өтінемін', note: 'Use Kazakh ө and і' },
  { wrong: 'Корискенше', right: 'Көріскенше', note: 'Use Kazakh ө and і' },
  { wrong: 'Окасы жок', right: 'Оқасы жоқ', note: 'Use Kazakh қ' },
  { wrong: 'Коп рахмет', right: 'Көп рақмет', note: 'Use Kazakh ө and қ' },
  { wrong: 'Коп ракмет', right: 'Көп рақмет', note: 'Use Kazakh ө and қ' },
  { wrong: 'Ракмет', right: 'Рақмет', note: 'Use Kazakh қ in Рақмет' },
  { wrong: 'Улкен', right: 'Үлкен', note: 'Use Kazakh ү in Үлкен' },
  { wrong: 'Жаксы', right: 'Жақсы', note: 'Use Kazakh қ in Жақсы' },
  { wrong: 'Адеми', right: 'Әдемі', note: 'Use Kazakh ә and і' },
  { wrong: 'Дамди', right: 'Дәмді', note: 'Use Kazakh ә and і' },
  { wrong: 'Саттилик', right: 'Сәттілік', note: 'Use Kazakh ә and і' },
  { wrong: 'Тусинемин', right: 'Түсінемін', note: 'Use Kazakh ү and і' },
  { wrong: 'Билмеймин', right: 'Білмеймін', note: 'Use Kazakh і' },
  { wrong: 'Жок', right: 'Жоқ', note: 'Use Kazakh қ in Жоқ' },
  { wrong: 'Канша', right: 'Қанша', note: 'Use Kazakh қ in Қанша' },
  { wrong: 'Кайда', right: 'Қайда', note: 'Use Kazakh қ in Қайда' },
  { wrong: 'Бул', right: 'Бұл', note: 'Use Kazakh ұ in Бұл' },
  { wrong: 'Кай жер', right: 'Қай жер', note: 'Use Kazakh қ' },
  { wrong: 'Байерек', right: 'Бәйтерек', note: 'Use Kazakh ә in Бәйтерек' },
  { wrong: 'Байтерек', right: 'Бәйтерек', note: 'In Kazakh Cyrillic use Бәйтерек' },
  { wrong: 'Туркистан', right: 'Түркістан', note: 'Use Kazakh ү and і' },
  { wrong: 'Шымкенттеги', right: 'Шымкенттегі', note: 'Use Kazakh і' },
];

const SPECIAL_KZ_RE = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/g;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCase(source: string, replacement: string): string {
  if (source === source.toUpperCase() && source !== source.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (source[0] && source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement.toLowerCase();
}

function findSpellingHits(text: string): Array<{ wrong: string; right: string; note: string }> {
  const hits: Array<{ wrong: string; right: string; note: string }> = [];
  if (!text) return hits;
  for (const rule of KAZAKH_SPELLING_RULES) {
    const re = new RegExp(`(?<![А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі])${escapeRegex(rule.wrong)}(?![А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі])`, 'iu');
    if (re.test(text)) {
      hits.push(rule);
    }
  }
  return hits;
}

function fixBrandInText(text: string): string {
  let out = text;
  // Never touch URLs or handles containing lowercase qazaqsha (like @kz.qazaqsha or qazaqsha.ai.studio)
  const protectedTokens: string[] = [];
  out = out.replace(/(?:https?:\/\/\S+|@[a-z0-9._]+|[a-z0-9._-]+\.(?:ai\.studio|com|kz|org|net)|#[A-Za-z0-9_]+)/gi, (match) => {
    const token = `__QPROTECT_${protectedTokens.length}__`;
    protectedTokens.push(match);
    return token;
  });

  for (const rule of BRAND_TYPO_RULES) {
    out = out.replace(rule.pattern, rule.replacement);
  }

  for (let i = 0; i < protectedTokens.length; i++) {
    out = out.replace(`__QPROTECT_${i}__`, protectedTokens[i]);
  }
  return out;
}

function fixKazakhSpellingInText(text: string): string {
  let out = text;
  for (const rule of KAZAKH_SPELLING_RULES) {
    const re = new RegExp(
      `(?<![А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі])(${escapeRegex(rule.wrong)})(?![А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі])`,
      'giu'
    );
    out = out.replace(re, (m) => matchCase(m, rule.right));
  }
  return out;
}

export function analyzeStudioItemQc(item: SocialStudioItem): QcReport {
  const issues: QcIssue[] = [];
  const slides = item.slides || [];

  const checkText = (text: string, location: string, slideIdx?: number) => {
    if (!text) return;

    // 1. Brand casing check (skip handles/URLs/hashtags)
    const stripped = text.replace(
      /(?:https?:\/\/\S+|@[a-z0-9._]+|[a-z0-9._-]+\.(?:ai\.studio|com|kz|org|net)|#[A-Za-z0-9_]+)/gi,
      ''
    );
    for (const rule of BRAND_TYPO_RULES) {
      if (rule.pattern.test(stripped)) {
        rule.pattern.lastIndex = 0;
        issues.push({
          id: `brand_${location}_${rule.label}`,
          severity: 'error',
          category: 'brand',
          location,
          slideIdx,
          message: `Brand casing issue: "${rule.label}"`,
          suggestion: 'Use exact brand spelling: Qazaqsha',
          autoFixable: true,
        });
      }
    }

    // 2. Kazakh Cyrillic orthography check
    const spHits = findSpellingHits(text);
    for (const hit of spHits) {
      issues.push({
        id: `spell_${location}_${hit.wrong}`,
        severity: 'error',
        category: 'spelling',
        location,
        slideIdx,
        message: `Possible Russian stand-in "${hit.wrong}" → "${hit.right}"`,
        suggestion: hit.note,
        autoFixable: true,
      });
    }
  };

  checkText(item.title, 'Post Title');
  checkText(item.hook, 'Hook');
  checkText(item.caption, 'Caption');
  checkText(item.cta, 'CTA');

  let kazakhSpecialCount = 0;
  let allTranslitOk = slides.length > 0;
  let allEnglishOk = slides.length > 0;

  slides.forEach((s, idx) => {
    const loc = `Slide ${idx + 1}`;
    checkText(s.headline, `${loc} Headline`, idx);
    checkText(s.kazakh, `${loc} Kazakh`, idx);
    checkText(s.english, `${loc} English`, idx);
    checkText(s.body, `${loc} Body`, idx);

    kazakhSpecialCount += (s.kazakh.match(SPECIAL_KZ_RE) || []).length;

    if (!s.kazakh.trim()) {
      issues.push({
        id: `empty_kz_${idx}`,
        severity: 'error',
        category: 'completeness',
        location: loc,
        slideIdx: idx,
        message: 'Missing Kazakh text on slide.',
      });
    }
    if (!s.translit.trim()) {
      allTranslitOk = false;
      issues.push({
        id: `empty_tr_${idx}`,
        severity: 'warning',
        category: 'completeness',
        location: loc,
        slideIdx: idx,
        message: 'Missing pronunciation guide (transliteration).',
      });
    }
    if (!s.english.trim()) {
      allEnglishOk = false;
      issues.push({
        id: `empty_en_${idx}`,
        severity: 'warning',
        category: 'completeness',
        location: loc,
        slideIdx: idx,
        message: 'Missing English translation.',
      });
    }
    if (s.kazakh.length > 52) {
      issues.push({
        id: `len_kz_${idx}`,
        severity: 'warning',
        category: 'readability',
        location: loc,
        slideIdx: idx,
        message: `Kazakh text is dense (${s.kazakh.length}/52 chars) — may shrink on mobile.`,
      });
    }
    if (s.body.length > 155) {
      issues.push({
        id: `len_body_${idx}`,
        severity: 'warning',
        category: 'readability',
        location: loc,
        slideIdx: idx,
        message: `Body copy is long (${s.body.length}/155 chars) — keep slides punchy.`,
      });
    }
    if (idx > 0 && s.kazakh.trim() && s.kazakh.trim() === slides[idx - 1].kazakh.trim()) {
      issues.push({
        id: `dup_kz_${idx}`,
        severity: 'warning',
        category: 'structure',
        location: loc,
        slideIdx: idx,
        message: `Duplicate Kazakh phrase matching Slide ${idx}.`,
      });
    }
  });

  if (!item.caption?.trim()) {
    issues.push({
      id: 'missing_caption',
      severity: 'warning',
      category: 'completeness',
      location: 'Caption',
      message: 'Caption is empty — add context and a question to boost comments.',
    });
  }
  if (!item.hashtags?.trim()) {
    issues.push({
      id: 'missing_hashtags',
      severity: 'info',
      category: 'completeness',
      location: 'Hashtags',
      message: 'No hashtags set yet — add 5–10 Kazakh learning hashtags.',
    });
  }
  if (!item.cta?.trim()) {
    issues.push({
      id: 'missing_cta',
      severity: 'info',
      category: 'structure',
      location: 'CTA',
      message: 'No clear Call to Action (e.g. Save, Comment, Follow).',
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 16 - warningCount * 6 - infoCount * 2));

  const hasSpellErrors = issues.some((i) => i.category === 'spelling');
  const hasBrandErrors = issues.some((i) => i.category === 'brand');

  return {
    score,
    readyToPublish: errorCount === 0 && warningCount <= 1,
    kazakhSpecialCount,
    issues,
    fixableCount: issues.filter((i) => i.autoFixable).length,
    checkedFlagsSuggested: {
      kazakhSpellingVerified: !hasSpellErrors,
      brandSpellingVerified: !hasBrandErrors,
      pronunciationGuideVerified: allTranslitOk,
      translationVerified: allEnglishOk,
    },
  };
}

export function applyKazakhAndBrandAutoFixes(item: SocialStudioItem): {
  updated: SocialStudioItem;
  fixesApplied: number;
} {
  let fixesApplied = 0;

  const cleanStr = (input: string) => {
    const step1 = fixBrandInText(input);
    const step2 = fixKazakhSpellingInText(step1);
    if (step2 !== input) fixesApplied += 1;
    return step2;
  };

  const nextSlides: StudioSlide[] = (item.slides || []).map((s) => ({
    ...s,
    headline: cleanStr(s.headline),
    kazakh: cleanStr(s.kazakh),
    english: cleanStr(s.english),
    body: cleanStr(s.body),
  }));

  const updated: SocialStudioItem = {
    ...item,
    title: cleanStr(item.title),
    hook: cleanStr(item.hook),
    caption: cleanStr(item.caption),
    cta: cleanStr(item.cta),
    slides: nextSlides,
  };

  return { updated, fixesApplied };
}

export const KAZAKH_SPECIAL_LETTERS_UPPER = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];
export const KAZAKH_SPECIAL_LETTERS_LOWER = ['ә', 'ғ', 'қ', 'ң', 'ө', 'ұ', 'ү', 'һ', 'і'];
