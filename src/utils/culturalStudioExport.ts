import JSZip from 'jszip';
import type {
  CulturalArtStyleId,
  CulturalBackdropMode,
  CulturalCarouselRecord,
  CulturalCarouselSlide,
  CulturalTypographyStyle,
} from '../types';
import { QAZAQSHA_LOGO_PATH } from '../components/QazaqshaLogo';
import { resolveCulturalBackdropUrl } from './culturalBackdropCatalog';
import {
  ALL_MOTIFS_META,
  DESIGN_THEMES,
  generateLocalVectorSlideArtwork,
} from './culturalVectorEngine';

const WIDTH = 1080;
const HEIGHT = 1350;

const cachedImages = new Map<string, Promise<HTMLImageElement | null>>();
const MAX_CACHED_IMAGES = 160;

function loadImg(src?: string): Promise<HTMLImageElement | null> {
  const clean = (src || '').trim();
  if (!clean) return Promise.resolve(null);
  const existing = cachedImages.get(clean);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedImages.delete(clean);
      resolve(null);
    };
    img.src = clean;
  });
  if (cachedImages.size >= MAX_CACHED_IMAGES) {
    const oldest = cachedImages.keys().next().value;
    if (oldest) cachedImages.delete(oldest);
  }
  cachedImages.set(clean, promise);
  return promise;
}

function colorWithAlpha(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const c = (color || '#FFFFFF').trim();
  const rgbaMatch = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbaMatch) {
    return `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, ${a})`;
  }
  const hex = c.replace(/^#/, '');
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if (hex.length >= 6) {
    const r = parseInt(hex.slice(0, 2), 16) || 255;
    const g = parseInt(hex.slice(2, 4), 16) || 255;
    const b = parseInt(hex.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return `rgba(255, 255, 255, ${a})`;
}

function drawKazakhDiamondStrip(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  xEnd: number,
  yCenter: number,
  radius: number,
  strokeColor: string
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.0;
  const step = radius * 2.75;
  const span = Math.max(0, xEnd - xStart);
  const count = Math.max(1, Math.floor(span / step) + 1);
  const totalW = (count - 1) * step;
  const firstX = xStart + (span - totalW) / 2;
  for (let i = 0; i < count; i++) {
    const x = firstX + i * step;
    ctx.beginPath();
    ctx.moveTo(x, yCenter - radius);
    ctx.lineTo(x + radius, yCenter);
    ctx.lineTo(x, yCenter + radius);
    ctx.lineTo(x - radius, yCenter);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, yCenter, Math.max(2.2, radius * 0.2), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const KAZAKH_LETTER_NOTES: Array<{ upper: string; lower: string; note: string }> = [
  { upper: 'Ә', lower: 'ә', note: 'Ә (/æ/) — open front "a" as in "cat"' },
  { upper: 'Қ', lower: 'қ', note: 'Қ (/q/) — deep back-throat "k" near the uvula' },
  { upper: 'Ө', lower: 'ө', note: 'Ө (/ø/) — rounded lips "oo" while saying "eh"' },
  { upper: 'Ң', lower: 'ң', note: 'Ң (/ŋ/) — nasal "ng" as in "sing"' },
  { upper: 'Ғ', lower: 'ғ', note: 'Ғ (/ʁ/) — soft voiced back-throat "gh"' },
  { upper: 'Ү', lower: 'ү', note: 'Ү (/y/) — rounded lips "oo" while saying "ee"' },
  { upper: 'Ұ', lower: 'ұ', note: 'Ұ (/ʊ/) — crisp short back "oo" as in "book"' },
  { upper: 'І', lower: 'і', note: 'І (/ɪ/) — short front "i" as in "bit"' },
  { upper: 'Һ', lower: 'һ', note: 'Һ (/h/) — gentle breathy voiceless "h"' },
];

function buildCulturalInsight(
  slide: CulturalCarouselSlide,
  carousel: CulturalCarouselRecord
): { label: string; text: string } {
  const explicit = (slide.kazakhKeywordNote || '').trim();
  const kz = slide.kazakhText || '';
  const soundHits: string[] = [];
  for (const entry of KAZAKH_LETTER_NOTES) {
    if (kz.includes(entry.upper) || kz.includes(entry.lower)) {
      soundHits.push(entry.note);
      if (soundHits.length >= 2) break;
    }
  }
  if (explicit && soundHits.length > 0 && explicit.length < 95) {
    return {
      label: 'CULTURAL & SOUND FOCUS',
      text: `${explicit}  ·  ${soundHits[0]}`,
    };
  }
  if (explicit) {
    return {
      label: 'KAZAKH CULTURAL NOTE',
      text: explicit.slice(0, 175),
    };
  }
  if (soundHits.length > 0) {
    return {
      label: 'KAZAKH SOUND FOCUS',
      text: soundHits.join('  ·  '),
    };
  }
  return {
    label: carousel.eventTitle.toUpperCase().slice(0, 40),
    text:
      carousel.researchDossier?.officialStatusLabel ||
      'Speak each Kazakh syllable clearly, then practice at natural conversational pace.',
  };
}

interface TypographyFontSet {
  headline: string;
  kazakh: string;
  body: string;
  mono: string;
  uppercaseHeadline: boolean;
}

function getFontSet(style?: CulturalTypographyStyle, fontScale = 1): TypographyFontSet {
  const s = (n: number) => Math.max(14, Math.round(n * fontScale));
  switch (style) {
    case 'modern_humanist':
      return {
        headline: `800 ${s(38)}px "Plus Jakarta Sans", system-ui, sans-serif`,
        kazakh: `800 ${s(36)}px "Plus Jakarta Sans", system-ui, sans-serif`,
        body: `500 ${s(24)}px "DM Sans", system-ui, sans-serif`,
        mono: `700 ${s(17)}px "IBM Plex Mono", monospace`,
        uppercaseHeadline: false,
      };
    case 'archival_mono':
      return {
        headline: `700 ${s(36)}px "Playfair Display", Georgia, serif`,
        kazakh: `700 ${s(34)}px "Playfair Display", Georgia, serif`,
        body: `500 ${s(23)}px "DM Sans", system-ui, sans-serif`,
        mono: `700 ${s(17)}px "IBM Plex Mono", monospace`,
        uppercaseHeadline: false,
      };
    case 'monument_display':
      return {
        headline: `800 ${s(38)}px "Playfair Display", Georgia, serif`,
        kazakh: `800 ${s(38)}px "Playfair Display", Georgia, serif`,
        body: `500 ${s(24)}px "DM Sans", system-ui, sans-serif`,
        mono: `700 ${s(17)}px "IBM Plex Mono", monospace`,
        uppercaseHeadline: true,
      };
    case 'editorial_serif':
    default:
      return {
        headline: `800 ${s(38)}px "Playfair Display", Georgia, serif`,
        kazakh: `800 ${s(36)}px "Plus Jakarta Sans", system-ui, sans-serif`,
        body: `500 ${s(24)}px "DM Sans", system-ui, sans-serif`,
        mono: `700 ${s(17)}px "IBM Plex Mono", monospace`,
        uppercaseHeadline: false,
      };
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${line} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const nw = img.naturalWidth || 1080;
  const nh = img.naturalHeight || 1350;
  const scale = Math.max(dw / nw, dh / nh);
  const w = nw * scale;
  const h = nh * scale;
  ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}

async function drawHeaderBand(
  ctx: CanvasRenderingContext2D,
  themeHeaderBg: string,
  themeGold: string,
  headerH: number,
  padX: number,
  carousel: CulturalCarouselRecord,
  slideIndex: number,
  totalSlides: number,
  drawOrnamentStrip: boolean
) {
  ctx.fillStyle = themeHeaderBg;
  ctx.fillRect(0, 0, WIDTH, headerH);
  ctx.fillStyle = themeGold;
  ctx.fillRect(0, headerH, WIDTH, 5);

  if (drawOrnamentStrip) {
    drawKazakhDiamondStrip(
      ctx,
      padX + 10,
      WIDTH - padX - 10,
      headerH - 18,
      7,
      'rgba(231, 216, 190, 0.28)'
    );
  }

  const logoImg = await loadImg(QAZAQSHA_LOGO_PATH);
  const logoH = headerH >= 140 ? 54 : 44;
  const logoY = Math.round((headerH - logoH) / 2) - (drawOrnamentStrip ? 6 : 0);
  let textStartX = padX;
  if (logoImg) {
    const nw = logoImg.naturalWidth || 100;
    const nh = logoImg.naturalHeight || 100;
    const logoW = Math.round((nw / Math.max(1, nh)) * logoH);
    const off = document.createElement('canvas');
    off.width = nw;
    off.height = nh;
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(logoImg, 0, 0);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, nw, nh);
      ctx.drawImage(off, padX, logoY, logoW, logoH);
      textStartX = padX + logoW + 18;
    }
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${headerH >= 140 ? 38 : 32}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Qazaqsha', textStartX, logoY + (headerH >= 140 ? 32 : 27));
  ctx.fillStyle = '#E7D8BE';
  ctx.font = `600 ${headerH >= 140 ? 18 : 16}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(
    'Say It the Kazakh Way · Cultural Studio',
    textStartX,
    logoY + (headerH >= 140 ? 56 : 50)
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E7D8BE';
  ctx.font = `700 ${headerH >= 140 ? 19 : 18}px "IBM Plex Mono", monospace`;
  const counterLabel = `${carousel.eventDateIso}  ·  ${String(slideIndex + 1).padStart(
    2,
    '0'
  )}/${String(totalSlides).padStart(2, '0')}`;
  ctx.fillText(counterLabel, WIDTH - padX, logoY + (headerH >= 140 ? 36 : 30));
  ctx.textAlign = 'left';
}

export async function renderCulturalSlideToCanvas(
  carousel: CulturalCarouselRecord,
  slide: CulturalCarouselSlide,
  slideIndex: number
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const totalSlides = carousel.slides.length;
  const styleId: CulturalArtStyleId =
    slide.artStyle || carousel.artStyle || 'heritage_editorial';
  const theme = DESIGN_THEMES[styleId] || DESIGN_THEMES.heritage_editorial;

  const fontScale =
    typeof slide.fontScale === 'number'
      ? Math.max(0.8, Math.min(1.25, slide.fontScale))
      : 1;
  const accentHex = (slide.accentColor || '').trim() || theme.gold;

  // Generate local SVG illustration as primary or seamless fallback
  const generatedVector = generateLocalVectorSlideArtwork({
    eventId: carousel.eventId,
    eventTitle: carousel.eventTitle,
    category: carousel.category,
    targetYear: carousel.targetYear,
    slideIndex,
    totalSlides,
    slideRole: slide.slideRole,
    headline: slide.headline,
    englishBody: slide.englishBody,
    artStyle: styleId,
    artPrompt: slide.artPrompt,
    vectorConfig: slide.vectorConfig,
  });

  const vectorConfig = generatedVector.vectorConfig;
  const placement = vectorConfig.placement;

  // Resolve background photo / curated landmark / brand asset reference if set
  const resolvedBackdrop = resolveCulturalBackdropUrl(slide.backgroundImageUrl);
  const legacyCuratedUrl =
    !resolvedBackdrop &&
    slide.artStatus === 'curated_landmark' &&
    slide.imageDataUrl
      ? slide.imageDataUrl
      : '';
  const backdropSource = resolvedBackdrop || legacyCuratedUrl;
  const hasBackdropAsset = Boolean(backdropSource);

  // Determine effective render mode:
  // If user chose full_bleed (or picked a photo/curated backdrop without explicitly forcing framed_plate/auto_svg),
  // render the lush Instagram Daily Posts Full-Bleed Backdrop + Frosted/Glass Paper Card + Insight Footer!
  const effectiveMode: CulturalBackdropMode =
    slide.backdropMode || (hasBackdropAsset ? 'full_bleed' : 'auto_svg');

  // Fill solid theme base gradient behind artwork
  const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // =========================================================================
  // MODE A: FULL-BLEED INSTAGRAM STUDIO LAYOUT (Photo / Curated Art / Vector)
  // =========================================================================
  if (effectiveMode === 'full_bleed') {
    const bgCandidate = backdropSource || generatedVector.imageDataUrl;
    let bgImg = await loadImg(bgCandidate);
    if (!bgImg && backdropSource) {
      bgImg = await loadImg(generatedVector.imageDataUrl);
    }

    const scrimAlpha =
      typeof slide.overlayOpacity === 'number'
        ? Math.max(0, Math.min(0.92, slide.overlayOpacity))
        : typeof slide.scrimOpacity === 'number'
        ? Math.max(0, Math.min(0.92, slide.scrimOpacity))
        : 0.42;

    if (bgImg) {
      drawCover(ctx, bgImg, 0, 0, WIDTH, HEIGHT);
      if (scrimAlpha > 0.01) {
        const scrimGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        scrimGrad.addColorStop(0, `rgba(12, 32, 26, ${scrimAlpha * 0.85})`);
        scrimGrad.addColorStop(0.52, `rgba(12, 32, 26, ${scrimAlpha})`);
        scrimGrad.addColorStop(1, `rgba(8, 22, 18, ${Math.min(0.94, scrimAlpha + 0.16)})`);
        ctx.fillStyle = scrimGrad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    }

    const padX = 64;
    const headerH = 160;
    const isOrnamentTheme =
      styleId === 'traditional_kazakh_ornament' ||
      styleId === 'emerald_arch_lineart';

    await drawHeaderBand(
      ctx,
      theme.headerBg,
      accentHex,
      headerH,
      padX,
      carousel,
      slideIndex,
      totalSlides,
      isOrnamentTheme
    );

    const footerReserve = 82;
    const cardTop = headerH + 38;
    const cardH = HEIGHT - cardTop - footerReserve;
    const cardW = WIDTH - padX * 2;
    const cardRadius = 26;

    const defaultCardOpacity = theme.dark ? 0.84 : 0.9;
    const cardOpacity =
      typeof slide.cardOpacity === 'number'
        ? Math.max(0, Math.min(1, slide.cardOpacity))
        : defaultCardOpacity;

    const darkSurface =
      slide.cardTextMode === 'light'
        ? true
        : slide.cardTextMode === 'dark'
        ? false
        : theme.dark || (cardOpacity < 0.54 && scrimAlpha >= 0.22);

    const baseCardHex = theme.dark ? '#0E241E' : '#FFFFFF';

    if (cardOpacity > 0.01) {
      ctx.fillStyle = colorWithAlpha(baseCardHex, cardOpacity);
      ctx.beginPath();
      ctx.roundRect(padX, cardTop, cardW, cardH, cardRadius);
      ctx.fill();
    }

    if (cardOpacity > 0.03) {
      ctx.strokeStyle = colorWithAlpha(
        accentHex,
        Math.min(1, Math.max(0.32, cardOpacity))
      );
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(padX, cardTop, cardW, cardH, cardRadius);
      ctx.stroke();
    }

    const innerPadX = 54;
    const contentX = padX + innerPadX;
    const contentMaxW = cardW - innerPadX * 2;

    const primaryInk = darkSurface ? '#FFFFFF' : '#173F35';
    const secondaryInk = darkSurface ? '#DCE7E0' : '#475569';
    const kickerInk = darkSurface ? '#E7D8BE' : accentHex;
    const translitInk = darkSurface ? '#5EEAD4' : '#0D9488';

    // Lower Cultural & Kazakh Sound Insight Panel (prevents blank lower half)
    const lowerPanelH = 216;
    const lowerPanelTop = cardTop + cardH - lowerPanelH;
    const insight = buildCulturalInsight(slide, carousel);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, cardTop, cardW, cardH, cardRadius);
    ctx.clip();

    if (cardOpacity > 0.02) {
      ctx.fillStyle = theme.dark
        ? colorWithAlpha('#FFFFFF', 0.07 * cardOpacity)
        : colorWithAlpha('#F4EFE4', Math.max(0, cardOpacity * 0.94));
      ctx.fillRect(padX, lowerPanelTop, cardW, lowerPanelH);
    }

    if (cardOpacity > 0.04 || Boolean(bgImg)) {
      ctx.fillStyle = darkSurface
        ? colorWithAlpha('#E7D8BE', 0.32)
        : colorWithAlpha('#E0D9C8', Math.max(0.28, cardOpacity));
      ctx.fillRect(padX, lowerPanelTop, cardW, 2);
    }

    let py = lowerPanelTop + 38;
    ctx.fillStyle = darkSurface ? '#E7D8BE' : '#9B7845';
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    ctx.fillText(insight.label, contentX, py);

    ctx.textAlign = 'right';
    ctx.fillStyle = darkSurface ? '#DCE7E0' : '#64748B';
    ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      carousel.anniversaryNumber
        ? `${carousel.anniversaryNumber}th Anniversary`
        : carousel.eventTitle.slice(0, 26),
      padX + cardW - innerPadX,
      py
    );
    ctx.textAlign = 'left';

    py += 34;
    ctx.fillStyle = darkSurface ? '#FFFFFF' : '#173F35';
    ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
    const insLines = wrapText(ctx, insight.text, contentMaxW).slice(0, 2);
    for (const line of insLines) {
      ctx.fillText(line, contentX, py);
      py += 30;
    }

    drawKazakhDiamondStrip(
      ctx,
      contentX + 8,
      contentX + contentMaxW - 8,
      cardTop + cardH - 66,
      7,
      darkSurface ? 'rgba(231, 216, 190, 0.36)' : 'rgba(155, 120, 69, 0.32)'
    );

    const ctaY = cardTop + cardH - 26;
    ctx.fillStyle = darkSurface ? '#E7D8BE' : '#173F35';
    ctx.font = '700 19px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Free lessons & audio: qazaqsha.ai.studio', contentX, ctaY);

    ctx.textAlign = 'right';
    ctx.fillStyle = darkSurface ? '#5EEAD4' : '#9B7845';
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    ctx.fillText(`SLIDE ${slideIndex + 1} / ${totalSlides}`, padX + cardW - innerPadX, ctaY);
    ctx.textAlign = 'left';
    ctx.restore();

    // Bounding-box-measured upper editorial typography inside frosted/solid card
    const upperTop = cardTop + 34;
    const upperBottom = lowerPanelTop - 20;
    const availableH = Math.max(180, upperBottom - upperTop);

    const isSerif =
      vectorConfig.typographyStyle === 'editorial_serif' ||
      vectorConfig.typographyStyle === 'monument_display' ||
      styleId === 'historical_archive' ||
      styleId === 'elegant_typography';

    const annivTag =
      carousel.anniversaryNumber && carousel.anniversaryNumber > 0
        ? ` · ${carousel.anniversaryNumber}TH ANNIVERSARY`
        : '';
    const kickerText = `${(slide.slideRole || 'CULTURAL STORY').toUpperCase()}${annivTag}`;
    const kickerSize = Math.round(21 * fontScale);
    ctx.font = `700 ${kickerSize}px "IBM Plex Mono", monospace`;
    const kickerLines = wrapText(ctx, kickerText, contentMaxW).slice(0, 1);

    const headSize = Math.round(32 * fontScale);
    ctx.font = isSerif
      ? `700 ${headSize}px "Playfair Display", Georgia, serif`
      : `700 ${headSize}px "DM Sans", system-ui, sans-serif`;
    const headRaw =
      vectorConfig.typographyStyle === 'monument_display'
        ? (slide.headline || '').toUpperCase()
        : slide.headline || '';
    const headLines = wrapText(ctx, headRaw, contentMaxW).slice(0, 2);
    const headLineH = Math.round(headSize * 1.24);

    const kzRaw = slide.kazakhText || '';
    const baseKz = kzRaw.length > 34 ? 46 : kzRaw.length > 20 ? 58 : 74;
    const kzSize = Math.round(baseKz * fontScale);
    ctx.font = isSerif
      ? `700 ${kzSize}px "Playfair Display", "Plus Jakarta Sans", serif`
      : `800 ${kzSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const kzLines = wrapText(ctx, kzRaw, contentMaxW).slice(0, 3);
    const kzLineH = Math.round(kzSize * 1.15);

    const trSize = Math.round(24 * fontScale);
    ctx.font = `600 ${trSize}px "IBM Plex Mono", monospace`;
    const trLines = slide.pronunciationGuide
      ? wrapText(ctx, `[ ${slide.pronunciationGuide} ]`, contentMaxW).slice(0, 2)
      : [];
    const trLineH = Math.round(trSize * 1.28);

    const enRaw = slide.englishBody || '';
    const baseEn = enRaw.length > 150 ? 23 : enRaw.length > 85 ? 25 : 28;
    const enSize = Math.round(baseEn * fontScale);
    ctx.font = `500 ${enSize}px "DM Sans", system-ui, sans-serif`;
    const enLines = wrapText(ctx, enRaw, contentMaxW).slice(0, 5);
    const enLineH = Math.round(enSize * 1.36);

    const ruRaw =
      slide.russianText && carousel.languageMode === 'ru' ? slide.russianText : '';
    const ruSize = Math.round(21 * fontScale);
    ctx.font = `500 ${ruSize}px "DM Sans", system-ui, sans-serif`;
    const ruLines = ruRaw ? wrapText(ctx, ruRaw, contentMaxW).slice(0, 2) : [];
    const ruLineH = Math.round(ruSize * 1.32);

    const barH = 4;
    let g1 = 16;
    let g2 = 28;
    let g3 = 12;
    let g4 = 24;
    let g5 = 24;
    let g6 = 12;

    const measureTotal = () => {
      let h = 0;
      if (kickerLines.length) h += kickerSize + 14;
      if (headLines.length) h += headLines.length * headLineH + g1 + barH;
      if (kzLines.length) h += g2 + kzLines.length * kzLineH;
      if (trLines.length) h += g3 + trLines.length * trLineH;
      h += g4 + 2 + g5;
      if (enLines.length) h += enLines.length * enLineH;
      if (ruLines.length) h += g6 + ruLines.length * ruLineH;
      return h;
    };

    let totalH = measureTotal();
    if (totalH > availableH) {
      g1 = 10;
      g2 = 18;
      g3 = 8;
      g4 = 16;
      g5 = 16;
      g6 = 8;
      totalH = measureTotal();
    }

    let cy = upperTop + Math.max(8, Math.round((availableH - totalH) / 2)) + 18;

    ctx.save();
    if (cardOpacity < 0.65 && darkSurface) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }

    if (kickerLines.length) {
      ctx.fillStyle = kickerInk;
      ctx.font = `700 ${kickerSize}px "IBM Plex Mono", monospace`;
      ctx.fillText(kickerLines[0], contentX, cy);
      cy += kickerSize + 14;
    }

    if (headLines.length) {
      ctx.fillStyle = primaryInk;
      ctx.font = isSerif
        ? `700 ${headSize}px "Playfair Display", Georgia, serif`
        : `700 ${headSize}px "DM Sans", system-ui, sans-serif`;
      for (const l of headLines) {
        ctx.fillText(l, contentX, cy);
        cy += headLineH;
      }
      cy += g1 - 12;
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.roundRect(contentX, cy, 68, barH, 2);
      ctx.fill();
      cy += barH + g2;
    }

    if (kzLines.length) {
      ctx.fillStyle = primaryInk;
      ctx.font = isSerif
        ? `700 ${kzSize}px "Playfair Display", "Plus Jakarta Sans", serif`
        : `800 ${kzSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      for (const l of kzLines) {
        ctx.fillText(l, contentX, cy);
        cy += kzLineH;
      }
    }

    if (trLines.length) {
      cy += g3 - 8;
      ctx.fillStyle = translitInk;
      ctx.font = `600 ${trSize}px "IBM Plex Mono", monospace`;
      for (const l of trLines) {
        ctx.fillText(l, contentX, cy);
        cy += trLineH;
      }
    }

    cy += g4 - 8;
    ctx.fillStyle = darkSurface ? 'rgba(231, 216, 190, 0.34)' : '#E2DDD0';
    ctx.fillRect(contentX, cy, contentMaxW, 2);
    cy += 2 + g5;

    if (enLines.length) {
      ctx.fillStyle = secondaryInk;
      ctx.font = `500 ${enSize}px "DM Sans", system-ui, sans-serif`;
      for (const l of enLines) {
        if (cy > upperBottom) break;
        ctx.fillText(l, contentX, cy);
        cy += enLineH;
      }
    }

    if (ruLines.length) {
      cy += g6 - 6;
      ctx.fillStyle = darkSurface ? '#CBD5E1' : '#64748B';
      ctx.font = `500 ${ruSize}px "DM Sans", system-ui, sans-serif`;
      for (const l of ruLines) {
        if (cy > upperBottom) break;
        ctx.fillText(l, contentX, cy);
        cy += ruLineH;
      }
    }
    ctx.restore();

    // Outer Bottom Bar — @kz.qazaqsha on left, Swipe/CTA cleanly on right
    const footerY = HEIGHT - 30;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
    ctx.fillText('@kz.qazaqsha', padX, footerY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#E7D8BE';
    ctx.font = '600 23px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      totalSlides > 1 && slideIndex < totalSlides - 1
        ? 'Swipe to continue →'
        : 'Learn. Understand. Speak.',
      WIDTH - padX,
      footerY
    );
    ctx.textAlign = 'left';

    return canvas;
  }

  // =========================================================================
  // MODE B & C: FRAMED LANDMARK STAGE OR LOCAL VECTOR ENGINE (4:5 Editorial)
  // =========================================================================
  const isFramedBackdrop = effectiveMode === 'framed_plate' && hasBackdropAsset;
  const primarySrc = isFramedBackdrop ? backdropSource : generatedVector.imageDataUrl;
  let artImg = await loadImg(primarySrc);
  let renderedAsFramedPhoto = isFramedBackdrop && Boolean(artImg);

  if (!artImg && isFramedBackdrop) {
    artImg = await loadImg(generatedVector.imageDataUrl);
    renderedAsFramedPhoto = false;
  }
  if (!artImg) {
    throw new Error('Slide SVG illustration failed to rasterize.');
  }

  const headerH = 116;

  if (renderedAsFramedPhoto) {
    const isBottomPhoto = placement === 'bottom_horizon';
    const photoX = 64;
    const photoW = WIDTH - 128;
    const photoH = 486;
    const photoY = isBottomPhoto ? HEIGHT - 64 - photoH : headerH + 28;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(photoX, photoY, photoW, photoH, 20);
    ctx.clip();
    drawCover(ctx, artImg, photoX, photoY, photoW, photoH);
    const softGrad = ctx.createLinearGradient(0, photoY, 0, photoY + photoH);
    const plateScrim =
      typeof slide.overlayOpacity === 'number'
        ? Math.max(0, Math.min(0.85, slide.overlayOpacity * 0.5))
        : 0.14;
    softGrad.addColorStop(0, `rgba(12, 32, 26, ${plateScrim * 0.4})`);
    softGrad.addColorStop(1, `rgba(12, 32, 26, ${plateScrim})`);
    ctx.fillStyle = softGrad;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.restore();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(photoX, photoY, photoW, photoH, 20);
    ctx.stroke();
  } else {
    drawCover(ctx, artImg, 0, 0, WIDTH, HEIGHT);
  }

  await drawHeaderBand(
    ctx,
    theme.headerBg,
    accentHex,
    headerH,
    64,
    carousel,
    slideIndex,
    totalSlides,
    styleId === 'traditional_kazakh_ornament' || styleId === 'emerald_arch_lineart'
  );

  // Split-plate typographic callout on opposite column when placement is split_left / split_right
  if (!renderedAsFramedPhoto && (placement === 'split_left' || placement === 'split_right')) {
    const panelX = placement === 'split_left' ? 546 : 66;
    const panelY = 160;
    const panelW = 468;
    const px = panelX + 34;
    let py = panelY + 56;

    const motifMeta = ALL_MOTIFS_META.find((m) => m.id === vectorConfig.focalMotif);
    ctx.fillStyle = accentHex;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(
      `SLIDE ${String(slideIndex + 1).padStart(2, '0')} OF ${String(totalSlides).padStart(2, '0')}`,
      px,
      py
    );
    py += 38;

    ctx.fillStyle = theme.ink;
    ctx.font = '800 30px "Playfair Display", Georgia, serif';
    const splitTitleLines = wrapText(ctx, carousel.eventTitle, panelW - 68).slice(0, 3);
    for (const line of splitTitleLines) {
      ctx.fillText(line, px, py);
      py += 38;
    }

    py += 10;
    ctx.fillStyle = accentHex;
    ctx.fillRect(px, py, 64, 3);
    py += 34;

    if (carousel.anniversaryNumber && carousel.anniversaryNumber > 0) {
      ctx.fillStyle = theme.accent;
      ctx.font = '700 20px "IBM Plex Mono", monospace';
      ctx.fillText(`${carousel.anniversaryNumber}TH ANNIVERSARY · ${carousel.targetYear}`, px, py);
      py += 32;
    }

    ctx.fillStyle = theme.inkSoft;
    ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
    if (motifMeta) {
      const mLines = wrapText(ctx, `Visual Motif: ${motifMeta.label}`, panelW - 68).slice(0, 2);
      for (const l of mLines) {
        ctx.fillText(l, px, py);
        py += 24;
      }
    }
  }

  // Non-overlapping Typography Card Geometry based strictly on artwork placement
  const isBottomIllustration = placement === 'bottom_horizon';
  const cardTop = isBottomIllustration ? headerH + 26 : 644;
  const cardBottom = isBottomIllustration ? 748 : HEIGHT - 64;
  const cardX = 64;
  const cardW = WIDTH - 128;
  const cardH = cardBottom - cardTop;

  const fonts = getFontSet(vectorConfig.typographyStyle, fontScale);
  const cardAlpha =
    typeof slide.cardOpacity === 'number'
      ? Math.max(0, Math.min(1, slide.cardOpacity))
      : 0.94;
  const darkSurface =
    slide.cardTextMode === 'light'
      ? true
      : slide.cardTextMode === 'dark'
      ? false
      : theme.dark;

  const cardInk = darkSurface ? '#FAF4E8' : '#173F35';
  const cardInkSoft = darkSurface ? '#CFE2D8' : '#4B5C56';
  const cardSurfaceHex = darkSurface ? '#0E241E' : '#FFFDF8';

  if (cardAlpha > 0.01) {
    ctx.fillStyle = colorWithAlpha(cardSurfaceHex, cardAlpha);
    ctx.beginPath();
    ctx.roundRect(cardX, cardTop, cardW, cardH, 24);
    ctx.fill();
  }

  if (cardAlpha > 0.03) {
    ctx.strokeStyle = colorWithAlpha(accentHex, Math.max(0.32, cardAlpha));
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardTop, cardW, cardH, 24);
    ctx.stroke();
  }

  const innerX = cardX + 46;
  const maxW = cardW - 92;
  let y = cardTop + 46;

  ctx.fillStyle = accentHex;
  ctx.font = fonts.mono;
  const annivTag =
    carousel.anniversaryNumber && carousel.anniversaryNumber > 0
      ? ` · ${carousel.anniversaryNumber}TH ANNIVERSARY`
      : '';
  ctx.fillText(
    `${(slide.slideRole || 'CULTURAL STORY').toUpperCase()}${annivTag}`,
    innerX,
    y
  );
  y += Math.round(40 * fontScale);

  const headlineText = fonts.uppercaseHeadline
    ? String(slide.headline || '').toUpperCase()
    : slide.headline;
  ctx.fillStyle = cardInk;
  ctx.font = fonts.headline;
  const headLines = wrapText(ctx, headlineText, maxW).slice(0, 2);
  for (const l of headLines) {
    ctx.fillText(l, innerX, y);
    y += Math.round(42 * fontScale);
  }
  y += 6;

  ctx.fillStyle = accentHex;
  ctx.fillRect(innerX, y, 92, 3);
  y += Math.round(32 * fontScale);

  if (slide.kazakhText) {
    ctx.fillStyle = darkSurface ? '#E7D8BE' : theme.accent;
    ctx.font = fonts.kazakh;
    const kzLines = wrapText(ctx, slide.kazakhText, maxW).slice(0, 2);
    for (const l of kzLines) {
      if (y > cardBottom - 108) break;
      ctx.fillText(l, innerX, y);
      y += Math.round(38 * fontScale);
    }
  }

  if (slide.pronunciationGuide && y < cardBottom - 88) {
    ctx.fillStyle = darkSurface ? '#5EEAD4' : accentHex;
    ctx.font = `600 ${Math.round(19 * fontScale)}px "IBM Plex Mono", monospace`;
    const prLines = wrapText(ctx, `[ ${slide.pronunciationGuide} ]`, maxW).slice(0, 1);
    for (const l of prLines) {
      ctx.fillText(l, innerX, y);
      y += Math.round(28 * fontScale);
    }
  }

  if (slide.englishBody) {
    y += 6;
    ctx.fillStyle = cardInk;
    ctx.font = fonts.body;
    let enLines = wrapText(ctx, slide.englishBody, maxW);
    let bodyStep = Math.round(31 * fontScale);
    if (enLines.length > 5) {
      ctx.font = `500 ${Math.round(21 * fontScale)}px "DM Sans", system-ui, sans-serif`;
      enLines = wrapText(ctx, slide.englishBody, maxW);
      bodyStep = Math.round(27 * fontScale);
    }
    for (const l of enLines.slice(0, 6)) {
      if (y > cardBottom - 54) break;
      ctx.fillText(l, innerX, y);
      y += bodyStep;
    }
  }

  if (slide.russianText && carousel.languageMode === 'ru' && y < cardBottom - 68) {
    y += 4;
    ctx.fillStyle = cardInkSoft;
    ctx.font = `500 ${Math.round(20 * fontScale)}px "DM Sans", system-ui, sans-serif`;
    const ruLines = wrapText(ctx, slide.russianText, maxW).slice(0, 2);
    for (const l of ruLines) {
      if (y > cardBottom - 48) break;
      ctx.fillText(l, innerX, y);
      y += Math.round(26 * fontScale);
    }
  }

  // Lower diamond divider & Qazaqsha footer inside card
  drawKazakhDiamondStrip(
    ctx,
    innerX,
    cardX + cardW - 46,
    cardBottom - 48,
    5,
    darkSurface ? 'rgba(231, 216, 190, 0.28)' : 'rgba(155, 120, 69, 0.25)'
  );

  ctx.fillStyle = cardInkSoft;
  ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
  ctx.fillText('A Living Language. A Clear Path.', innerX, cardBottom - 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = accentHex;
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.fillText('qazaqsha.ai.studio', cardX + cardW - 46, cardBottom - 20);
  ctx.textAlign = 'left';

  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: 'image/png' | 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Could not encode slide canvas.'));
        else resolve(blob);
      },
      mime,
      quality
    );
  });
}

export async function exportCulturalSlidePng(
  carousel: CulturalCarouselRecord,
  slideIndex: number
): Promise<{ blob: Blob; filename: string }> {
  const slide = carousel.slides[slideIndex];
  if (!slide) throw new Error('Slide not found.');
  const canvas = await renderCulturalSlideToCanvas(carousel, slide, slideIndex);
  const blob = await canvasToBlob(canvas, 'image/png', 1);
  const safeSlug = carousel.eventSlug.replace(/[^a-z0-9-]+/gi, '-');
  return {
    blob,
    filename: `qazaqsha-${safeSlug}-${carousel.targetYear}-slide-${String(slideIndex + 1).padStart(2, '0')}.png`,
  };
}

export async function exportCulturalCarouselZip(
  carousel: CulturalCarouselRecord
): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  const safeSlug = carousel.eventSlug.replace(/[^a-z0-9-]+/gi, '-');
  const folder = zip.folder(`${safeSlug}-${carousel.targetYear}`);

  for (let i = 0; i < carousel.slides.length; i++) {
    const canvas = await renderCulturalSlideToCanvas(carousel, carousel.slides[i], i);
    const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
    folder?.file(`slide-${String(i + 1).padStart(2, '0')}.png`, pngBlob);
  }

  const captionDoc = [
    `Qazaqsha Cultural Calendar & Celebration Studio`,
    `Event: ${carousel.eventTitle}`,
    `Date: ${carousel.eventDateIso}`,
    carousel.anniversaryNumber ? `Anniversary: ${carousel.anniversaryNumber}th` : '',
    `Language Mode: ${carousel.languageMode}`,
    `Visual Theme: ${DESIGN_THEMES[carousel.artStyle]?.label || carousel.artStyle}`,
    `Status: ${carousel.status.toUpperCase()} (${carousel.projectionStatus})`,
    '',
    '--- INSTAGRAM CAPTION ---',
    carousel.caption,
    '',
    '--- CALL TO ACTION ---',
    carousel.cta,
    '',
    '--- HASHTAGS ---',
    carousel.hashtags,
    '',
    '--- ACCESSIBILITY ALT TEXT ---',
    carousel.altText,
  ]
    .filter((x) => x !== undefined)
    .join('\n');

  const sourcesDoc = [
    `Verified Research Sources for ${carousel.eventTitle}`,
    `Official Status: ${carousel.researchDossier?.officialStatusLabel || carousel.officialStatus}`,
    `Verified At: ${carousel.researchDossier?.verifiedAtIso || new Date(carousel.updatedAtMs).toISOString()}`,
    '',
    ...(carousel.researchDossier?.sources || []).map(
      (s, idx) => `${idx + 1}. ${s.title} (${s.authority})\n   ${s.url}`
    ),
    '',
    'Uncertainty / Verification Notes:',
    ...(carousel.researchDossier?.uncertaintyFlags?.length
      ? carousel.researchDossier.uncertaintyFlags.map((u) => `- ${u}`)
      : ['- None flagged']),
  ].join('\n');

  folder?.file('instagram_caption_and_hashtags.txt', captionDoc);
  folder?.file('verified_sources.txt', sourcesDoc);

  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    blob,
    filename: `qazaqsha-${safeSlug}-${carousel.targetYear}-carousel.zip`,
  };
}

/**
 * Pure TypeScript multi-page ISO PDF-1.4 builder embedding 4:5 (1080x1350) JPEG pages cleanly.
 * Works inside sandboxed iframes without popups or print-dialog dependency.
 */
export async function exportCulturalCarouselPdf(
  carousel: CulturalCarouselRecord
): Promise<{ blob: Blob; filename: string }> {
  const jpegs: Uint8Array[] = [];
  for (let i = 0; i < carousel.slides.length; i++) {
    const canvas = await renderCulturalSlideToCanvas(carousel, carousel.slides[i], i);
    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    const buf = new Uint8Array(await jpegBlob.arrayBuffer());
    jpegs.push(buf);
  }

  return buildPdfFromJpegBuffers(
    jpegs,
    `qazaqsha-${carousel.eventSlug.replace(/[^a-z0-9-]+/gi, '-')}-${carousel.targetYear}-4x5.pdf`
  );
}

/**
 * Exposed pure helper for deterministic unit verification & PDF byte generation.
 */
export function buildPdfFromJpegBuffers(
  jpegs: Uint8Array[],
  filename: string
): { blob: Blob; filename: string } {
  const ptW = 540;
  const ptH = 675;
  const pageCount = jpegs.length;
  const objects: Array<string | Uint8Array[]> = [];
  const pageObjNums: number[] = [];

  for (let i = 0; i < pageCount; i++) {
    pageObjNums.push(3 + i * 3);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
  );

  const encoder = new TextEncoder();

  for (let i = 0; i < pageCount; i++) {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imgId = pageId + 2;
    const imgBytes = jpegs[i];
    const drawCmd = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im${i} Do\nQ\n`;

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`
    );
    objects.push([
      encoder.encode(
        `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${WIDTH} /Height ${HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
      ),
      imgBytes,
      encoder.encode(`\nendstream\nendobj\n`),
    ]);
  }

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    cursor += arr.length;
  };

  pushBytes(encoder.encode('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n'));

  for (const obj of objects) {
    offsets.push(cursor);
    if (typeof obj === 'string') {
      pushBytes(encoder.encode(obj));
    } else {
      for (const part of obj) pushBytes(part);
    }
  }

  const xrefOffset = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  pushBytes(encoder.encode(xref));

  const merged = new Uint8Array(cursor);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }

  return {
    blob: new Blob([merged], { type: 'application/pdf' }),
    filename,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  if (typeof URL.createObjectURL !== 'function') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
