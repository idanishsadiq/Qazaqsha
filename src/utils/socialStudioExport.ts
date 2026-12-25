import JSZip from 'jszip';
import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import {
  BUILTIN_BRAND_ASSETS,
  FORMAT_SPECS,
  STUDIO_DESIGN_THEMES,
  STUDIO_MEDIA_URLS,
  type DesignThemeSpec,
} from '../data/socialStudioData';
import {
  formatCanvasFont,
  getStudioFontSpec,
  loadStudioFont,
} from '../data/studioFonts';
import type {
  InstagramRatioKey,
  SocialDesignThemeId,
  SocialFormatKey,
  SocialStudioAsset,
  SocialStudioItem,
  StudioAnimationConfig,
  StudioReelScene,
  StudioSlide,
  StudioStoryFrame,
} from '../types';
import { getReelThemePreset } from './reelTemplates';
import { stripStageDirectionsForCaption } from './reelCommentary';

const loadedImageCache = new Map<string, Promise<HTMLImageElement | null>>();
const customAssetUrlMap = new Map<string, string>();

export function syncStudioAssetRegistry(assets: SocialStudioAsset[]) {
  customAssetUrlMap.clear();
  for (const a of assets) {
    if (a?.id && a?.dataUrl) {
      customAssetUrlMap.set(a.id, a.dataUrl);
    }
  }
}

export function resolveStudioAssetUrl(rawUrl?: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (trimmed.startsWith('asset://')) {
    const assetId = trimmed.slice('asset://'.length);
    const customHit = customAssetUrlMap.get(assetId);
    if (customHit) return customHit;
    const builtinHit = BUILTIN_BRAND_ASSETS.find((b) => b.id === assetId);
    return builtinHit?.dataUrl || '';
  }
  // Only match exact long bundled asset stems at filename boundary to prevent accidental logo/upload replacement
  const stemMatch = trimmed.match(/\/([a-zA-Z0-9_]{12,})(?:-[A-Za-z0-9_-]{6,12})?\.(?:jpe?g|png|webp|svg)(?:\?.*)?$/i);
  if (stemMatch) {
    const stem = stemMatch[1];
    const stemPattern = new RegExp(`[/\\\\_-]${stem}(?:-[A-Za-z0-9_-]{6,12})?\\.(?:jpe?g|png|webp|svg)(?:\\?.*)?$`, 'i');
    const matchedBuiltin = BUILTIN_BRAND_ASSETS.find((b) =>
      stemPattern.test(b.dataUrl)
    );
    if (matchedBuiltin) return matchedBuiltin.dataUrl;
  }
  return trimmed;
}

export function getThemeSpec(themeId: SocialDesignThemeId): DesignThemeSpec {
  return (
    STUDIO_DESIGN_THEMES.find((t) => t.id === themeId) || STUDIO_DESIGN_THEMES[0]
  );
}

let cachedLogoElement: HTMLImageElement | null = null;
let logoPreloadStarted = false;

function ensureLogoElement(): HTMLImageElement | null {
  if (cachedLogoElement && cachedLogoElement.complete && cachedLogoElement.naturalWidth > 0) {
    return cachedLogoElement;
  }
  if (!logoPreloadStarted && typeof Image !== 'undefined') {
    logoPreloadStarted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogoElement = img;
    };
    img.onerror = () => {
      logoPreloadStarted = false;
    };
    img.src = STUDIO_MEDIA_URLS.logo;
  }
  return null;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  const resolved = resolveStudioAssetUrl(src);
  if (!resolved) return Promise.resolve(null);
  const existing = loadedImageCache.get(resolved);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!resolved.startsWith('data:') && !resolved.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (resolved === STUDIO_MEDIA_URLS.logo) {
        cachedLogoElement = img;
      }
      resolve(img);
    };
    img.onerror = () => {
      // Do not cache transient failures forever
      loadedImageCache.delete(resolved);
      resolve(null);
    };
    img.src = resolved;
  });
  loadedImageCache.set(resolved, p);
  return p;
}

function loadCanvasImageForSize(
  src: string,
  targetW: number,
  targetH: number
): Promise<HTMLImageElement | null> {
  const resolved = resolveStudioAssetUrl(src);
  if (!resolved) return Promise.resolve(null);
  const decodedSvg = decodeSvgDataUrl(resolved);
  if (!decodedSvg) {
    return loadCanvasImage(resolved);
  }
  const adaptedSvg = adaptSvgTextToDimensions(decodedSvg, targetW, targetH);
  const adaptedUrl = `data:image/svg+xml;utf8,${encodeURIComponent(adaptedSvg)}`;
  const cacheKey = `${resolved}::${targetW}x${targetH}`;
  const existing = loadedImageCache.get(cacheKey);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = adaptedUrl;
  });
  loadedImageCache.set(cacheKey, p);
  return p;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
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

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const scale = Math.max(targetW / iw, targetH / ih);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const dx = (targetW - drawW) / 2;
  const dy = (targetH - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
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

function isDarkColor(color: string): boolean {
  const c = (color || '').trim();
  const rgbaMatch = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  let r = 255;
  let g = 255;
  let b = 255;
  if (rgbaMatch) {
    r = Number(rgbaMatch[1]);
    g = Number(rgbaMatch[2]);
    b = Number(rgbaMatch[3]);
  } else {
    const hex = c.replace(/^#/, '');
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    }
  }
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.56;
}

function drawEditorialCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string,
  lineWidth = 2.5
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'square';
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawLogoImageContainedSync(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  padding: number,
  tintHex?: string
): boolean {
  const natW = logoImg.naturalWidth || 0;
  const natH = logoImg.naturalHeight || 0;
  if (!natW || !natH) return false;

  const availW = Math.max(4, boxW - padding * 2);
  const availH = Math.max(4, boxH - padding * 2);
  const scale = Math.min(availW / natW, availH / natH);
  const drawW = Math.max(1, Math.round(natW * scale));
  const drawH = Math.max(1, Math.round(natH * scale));
  const drawX = Math.round(boxX + (boxW - drawW) / 2);
  const drawY = Math.round(boxY + (boxH - drawH) / 2);

  if (tintHex) {
    // Tint at 2x target display size instead of allocating a giant 4000x2477 canvas
    const offW = Math.max(2, drawW * 2);
    const offH = Math.max(2, drawH * 2);
    const offscreen = document.createElement('canvas');
    offscreen.width = offW;
    offscreen.height = offH;
    const octx = offscreen.getContext('2d');
    if (octx) {
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(logoImg, 0, 0, offW, offH);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = tintHex;
      octx.fillRect(0, 0, offW, offH);
      ctx.drawImage(offscreen, drawX, drawY, drawW, drawH);
      return true;
    }
  }
  ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  return true;
}

async function drawQazaqshaLogoInBox(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  padding: number,
  tintHex?: string
): Promise<boolean> {
  const logoImg = await loadCanvasImage(STUDIO_MEDIA_URLS.logo);
  if (!logoImg) return false;
  return drawLogoImageContainedSync(ctx, logoImg, boxX, boxY, boxW, boxH, padding, tintHex);
}

const KAZAKH_LETTER_NOTES: Array<{ upper: string; lower: string; note: string }> = [
  { upper: 'Ә', lower: 'ә', note: 'Ә (/æ/) — open front "a" like "cat"' },
  { upper: 'Қ', lower: 'қ', note: 'Қ (/q/) — deep back-throat "k" near the uvula' },
  { upper: 'Ө', lower: 'ө', note: 'Ө (/ø/) — round lips like "oo" and say "eh"' },
  { upper: 'Ң', lower: 'ң', note: 'Ң (/ŋ/) — soft nasal "ng" like in "sing"' },
  { upper: 'Ғ', lower: 'ғ', note: 'Ғ (/ʁ/) — soft voiced back-throat "gh"' },
  { upper: 'Ү', lower: 'ү', note: 'Ү (/y/) — round lips like "oo" and say "ee"' },
  { upper: 'Ұ', lower: 'ұ', note: 'Ұ (/ʊ/) — short back "oo" like in "book"' },
  { upper: 'І', lower: 'і', note: 'І (/ɪ/) — crisp short front "i" like "bit"' },
  { upper: 'Һ', lower: 'һ', note: 'Һ (/h/) — gentle breathy voiceless "h"' },
];

function buildSlideStudyInsight(slide: StudioSlide, item: SocialStudioItem): {
  label: string;
  text: string;
} {
  const kz = slide.kazakh || '';
  const hits: string[] = [];
  for (const entry of KAZAKH_LETTER_NOTES) {
    if (kz.includes(entry.upper) || kz.includes(entry.lower)) {
      hits.push(entry.note);
      if (hits.length >= 2) break;
    }
  }
  if (hits.length > 0) {
    return {
      label: 'KAZAKH SOUND FOCUS',
      text: hits.join('   ·   '),
    };
  }
  const hookDiff =
    item.hook &&
    item.hook.trim().toLowerCase() !== slide.english.trim().toLowerCase() &&
    item.hook.trim().toLowerCase() !== slide.body.trim().toLowerCase()
      ? item.hook.trim()
      : '';
  const fallbackText =
    hookDiff ||
    item.bilingualNote ||
    'Speak the Kazakh phrase once slowly by syllables, then repeat at natural conversational pace.';
  return {
    label: (slide.role || item.pillar || 'STUDY TAKEAWAY').toUpperCase(),
    text: fallbackText.slice(0, 175),
  };
}

export async function renderSlideToCanvas(
  item: SocialStudioItem,
  slide: StudioSlide,
  slideIdx: number,
  totalSlides: number,
  formatKey: SocialFormatKey
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const spec = FORMAT_SPECS[formatKey] || FORMAT_SPECS.square;
  const W = spec.width;
  const H = spec.height;
  const theme = getThemeSpec(item.designTheme);
  const customHeadFont = slide.fontFamily?.trim() || '';
  const customBodyFont = slide.bodyFontFamily?.trim() || '';

  if (customHeadFont || customBodyFont) {
    await Promise.all([
      customHeadFont ? loadStudioFont(customHeadFont) : Promise.resolve(),
      customBodyFont ? loadStudioFont(customBodyFont) : Promise.resolve(),
    ]);
  }

  const headFontSpec = getStudioFontSpec(customHeadFont);
  const bodyFontSpec = getStudioFontSpec(customBodyFont);

  const validColor = (c?: string): string => {
    const t = c?.trim() || '';
    return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t) ? t : '';
  };

  const resolvedHeaderBg = validColor(slide.customHeaderBg) || theme.headerBg;
  const resolvedCanvasBg = validColor(slide.bgTint) || theme.bg;
  const resolvedAccent = validColor(slide.accentColor) || theme.accent;
  const resolvedGold = validColor(slide.accentColor) || theme.gold;
  const resolvedCustomCardBg = validColor(slide.customCardBg);
  const resolvedCustomText = validColor(slide.customTextColor);

  const buildHeadlineFont = (sizePx: number, preferredWeight = 700) => {
    if (customHeadFont) {
      const weight = headFontSpec ? headFontSpec.boldWeight : preferredWeight;
      const fallback = headFontSpec?.fallback
        ? `"Plus Jakarta Sans", ${headFontSpec.fallback}`
        : '"Plus Jakarta Sans", system-ui, sans-serif';
      return formatCanvasFont(weight, sizePx, customHeadFont, fallback);
    }
    return theme.serifHeadline
      ? `700 ${Math.round(sizePx)}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`
      : `800 ${Math.round(sizePx)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  };

  const buildBodyFont = (sizePx: number, weight: 'medium' | 'semibold' | 'bold' = 'medium') => {
    if (customBodyFont) {
      const resolvedWeight =
        weight === 'bold'
          ? bodyFontSpec?.boldWeight || 700
          : bodyFontSpec?.regularWeight || 500;
      const fallback = bodyFontSpec?.fallback
        ? `"DM Sans", ${bodyFontSpec.fallback}`
        : '"DM Sans", system-ui, sans-serif';
      return formatCanvasFont(resolvedWeight, sizePx, customBodyFont, fallback);
    }
    if (weight === 'bold') return `700 ${Math.round(sizePx)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    if (weight === 'semibold') return `600 ${Math.round(sizePx)}px "DM Sans", system-ui, sans-serif`;
    return `500 ${Math.round(sizePx)}px "DM Sans", system-ui, sans-serif`;
  };

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  // Special Profile Graphic circular-safe crest layout
  if (formatKey === 'profile') {
    const profileBg = slide.customHeaderBg?.trim() || (theme.headerBg === '#FFFFFF' ? '#173F35' : theme.headerBg);
    const profileIsLight = !isDarkColor(profileBg);
    const profileTextInk = resolvedCustomText || (profileIsLight ? '#173F35' : '#FFFFFF');
    ctx.fillStyle = profileBg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = resolvedGold;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.43, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(231, 216, 190, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.39, 0, Math.PI * 2);
    ctx.stroke();

    await drawQazaqshaLogoInBox(
      ctx,
      Math.round(W * 0.25),
      Math.round(H * 0.22),
      Math.round(W * 0.5),
      Math.round(H * 0.31),
      0,
      profileIsLight ? resolvedAccent : '#FFFFFF'
    );

    ctx.fillStyle = profileTextInk;
    ctx.textAlign = 'center';
    ctx.font = buildHeadlineFont(58, 800);
    ctx.fillText('Qazaqsha', W / 2, H * 0.68);
    ctx.fillStyle = resolvedGold;
    ctx.font = buildBodyFont(22, 'semibold');
    ctx.fillText('qazaqsha.ai.studio', W / 2, H * 0.77);
    ctx.textAlign = 'left';
    return canvas;
  }

  const isLandscape = formatKey === 'landscape';
  const isPortrait = formatKey === 'portrait' || formatKey === 'carousel' || formatKey === 'quiz';
  const bgUrl = slide.backgroundImageUrl || item.backgroundAssetUrl;

  // Base fill
  ctx.fillStyle = resolvedCanvasBg;
  ctx.fillRect(0, 0, W, H);

  // Photography / Brand Asset backdrop whenever background URL is present
  const usePhotoBackdrop = Boolean(bgUrl);
  const scrimAlpha =
    typeof slide.overlayOpacity === 'number'
      ? Math.max(0, Math.min(0.92, slide.overlayOpacity))
      : theme.id === 'cinematic_photography'
      ? 0.68
      : 0.45;

  if (usePhotoBackdrop && bgUrl) {
    const bgImg = await loadCanvasImageForSize(bgUrl, W, H);
    if (bgImg) {
      drawCoverImage(ctx, bgImg, W, H);
      if (scrimAlpha > 0.01) {
        const scrimTint = isDarkColor(resolvedHeaderBg) ? resolvedHeaderBg : '#0E241E';
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, colorWithAlpha(scrimTint, Math.min(0.92, scrimAlpha * 0.9)));
        grad.addColorStop(0.55, colorWithAlpha(scrimTint, scrimAlpha));
        grad.addColorStop(1, colorWithAlpha(scrimTint, Math.min(0.95, scrimAlpha + 0.16)));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  const headerH = isLandscape ? 112 : isPortrait ? 186 : 174;
  const padX = isLandscape ? 54 : 68;
  const isLightHeader = !isDarkColor(resolvedHeaderBg);

  if (!usePhotoBackdrop || theme.id !== 'cinematic_photography' || slide.customHeaderBg) {
    ctx.fillStyle = resolvedHeaderBg;
    ctx.fillRect(0, 0, W, headerH);
    ctx.fillStyle = resolvedGold;
    ctx.fillRect(0, headerH, W, isLandscape ? 5 : 7);
  } else {
    ctx.fillStyle = colorWithAlpha(resolvedGold, 0.72);
    ctx.fillRect(padX, headerH - 6, W - padX * 2, 2);
  }

  if (theme.id === 'kazakh_geometry' || theme.id === 'heritage_editorial') {
    drawKazakhDiamondStrip(
      ctx,
      padX + 12,
      W - padX - 12,
      headerH - 20,
      7,
      colorWithAlpha(resolvedGold, 0.42)
    );
  }

  // Branded Qazaqsha emblem frame + wordmark lockup in header (aspect-preserving centered fit)
  const logoFrameW = isLandscape ? 66 : 88;
  const logoFrameH = isLandscape ? 50 : 68;
  const logoY = Math.round((headerH - logoFrameH) / 2) - (theme.id === 'kazakh_geometry' ? 6 : 0);
  const useLightHeaderInk = isLightHeader && (!usePhotoBackdrop || Boolean(slide.customHeaderBg));
  ctx.save();
  ctx.fillStyle = useLightHeaderInk
    ? colorWithAlpha(resolvedAccent, 0.08)
    : 'rgba(255, 255, 255, 0.10)';
  ctx.strokeStyle = colorWithAlpha(resolvedGold, useLightHeaderInk ? 0.55 : 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, logoY, logoFrameW, logoFrameH, isLandscape ? 12 : 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const logoTint = useLightHeaderInk ? resolvedAccent : '#FFFFFF';
  await drawQazaqshaLogoInBox(
    ctx,
    padX,
    logoY,
    logoFrameW,
    logoFrameH,
    isLandscape ? 9 : 12,
    logoTint
  );

  const brandTextX = padX + logoFrameW + 18;
  ctx.fillStyle = useLightHeaderInk ? (isDarkColor(theme.headerText) ? theme.headerText : '#14261F') : '#FFFFFF';
  ctx.font = `800 ${isLandscape ? 30 : 40}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`;
  ctx.fillText('Qazaqsha', brandTextX, logoY + (isLandscape ? 28 : 36));

  ctx.fillStyle = useLightHeaderInk ? resolvedGold : colorWithAlpha('#FFFFFF', 0.82);
  ctx.font = `600 ${isLandscape ? 14 : 18}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Say It the Kazakh Way.', brandTextX, logoY + (isLandscape ? 46 : 60));

  // Header right metadata (clean monospaced index)
  ctx.textAlign = 'right';
  ctx.fillStyle = useLightHeaderInk ? theme.textMuted : resolvedGold;
  ctx.font = `700 ${isLandscape ? 16 : 20}px "IBM Plex Mono", monospace`;
  const tagText =
    totalSlides > 1
      ? `${item.dayNumber > 0 ? `DAY ${String(item.dayNumber).padStart(2, '0')} · ` : ''}${String(slideIdx + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`
      : item.dayNumber > 0
      ? `DAY ${String(item.dayNumber).padStart(2, '0')} · ${item.pillar.toUpperCase()}`
      : item.pillar.toUpperCase();
  ctx.fillText(tagText, W - padX, logoY + (isLandscape ? 33 : 42));
  ctx.textAlign = 'left';

  // Main Card Container
  const footerReserve = isLandscape ? 58 : 88;
  const cardTop = headerH + (isLandscape ? 20 : 40);
  const cardHeight = H - cardTop - footerReserve;
  const cardWidth = W - padX * 2;
  const cardRadius = isLandscape ? 18 : 26;

  const photoModeOnLightTheme = usePhotoBackdrop && theme.id !== 'cinematic_photography';
  const baseDarkSurface = isDarkColor(theme.surface) && !photoModeOnLightTheme;

  const defaultCardOpacity =
    theme.id === 'cinematic_photography' ? 0.76 : photoModeOnLightTheme ? 0.94 : 1;
  const cardOpacity =
    typeof slide.cardOpacity === 'number'
      ? Math.max(0, Math.min(1, slide.cardOpacity))
      : defaultCardOpacity;

  const defaultCardBg =
    theme.id === 'cinematic_photography'
      ? theme.bg
      : photoModeOnLightTheme
      ? (isDarkColor(theme.surface) ? theme.surface : '#FFFFFF')
      : theme.surface;
  const baseCardSurface = resolvedCustomCardBg || defaultCardBg;

  const darkSurface =
    slide.cardTextMode === 'light'
      ? true
      : slide.cardTextMode === 'dark'
      ? false
      : resolvedCustomCardBg
      ? isDarkColor(resolvedCustomCardBg)
      : baseDarkSurface || (usePhotoBackdrop && cardOpacity < 0.56 && scrimAlpha >= 0.22);

  if (cardOpacity > 0.01) {
    ctx.save();
    if (!usePhotoBackdrop && !isDarkColor(resolvedCanvasBg)) {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
    }
    ctx.fillStyle = colorWithAlpha(baseCardSurface, cardOpacity);
    ctx.beginPath();
    ctx.roundRect(padX, cardTop, cardWidth, cardHeight, cardRadius);
    ctx.fill();
    ctx.restore();
  }

  if (cardOpacity > 0.03) {
    ctx.strokeStyle = colorWithAlpha(theme.border, Math.min(1, Math.max(0.32, cardOpacity)));
    ctx.lineWidth = theme.id === 'minimalist_academic' ? 2 : 3;
    ctx.beginPath();
    ctx.roundRect(padX, cardTop, cardWidth, cardHeight, cardRadius);
    ctx.stroke();

    // Subtle editorial top accent stripe inside the card for bold visual identity
    if (theme.id !== 'minimalist_academic' && theme.id !== 'cinematic_photography') {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, cardTop, cardWidth, cardHeight, cardRadius);
      ctx.clip();
      ctx.fillStyle = colorWithAlpha(resolvedGold, Math.min(1, cardOpacity));
      ctx.fillRect(padX, cardTop, cardWidth, isLandscape ? 5 : 7);
      ctx.restore();
    }
  }

  // Refined corner ornaments on framed editorial/heritage/luxury themes
  if (
    theme.id === 'kazakh_geometry' ||
    theme.id === 'dark_premium' ||
    theme.id === 'heritage_editorial' ||
    theme.id === 'cinematic_photography'
  ) {
    drawEditorialCornerBrackets(
      ctx,
      padX + 18,
      cardTop + 18,
      cardWidth - 36,
      cardHeight - 36,
      isLandscape ? 16 : 24,
      colorWithAlpha(resolvedGold, darkSurface ? 0.58 : 0.48),
      2.5
    );
  }

  // Inner typography & generous editorial spacing
  const innerPadX = isLandscape ? 42 : 64;
  const contentX = padX + innerPadX;
  const contentMaxW = cardWidth - innerPadX * 2;
  const clampScale = (n?: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(0.55, Math.min(1.9, n)) : 1;
  const fontScale = clampScale(slide.fontScale);
  const headScale = clampScale(slide.headlineScale);
  const kzScale = clampScale(slide.kazakhScale);
  const bodyScale = clampScale(slide.bodyScale);

  const cardTextPrimary = resolvedCustomText
    ? resolvedCustomText
    : darkSurface
    ? '#FFFFFF'
    : isDarkColor(theme.textPrimary)
    ? theme.textPrimary
    : '#14261F';
  const cardTextMuted = resolvedCustomText
    ? colorWithAlpha(resolvedCustomText, 0.78)
    : darkSurface
    ? colorWithAlpha('#F1F5F9', 0.86)
    : isDarkColor(theme.textMuted)
    ? theme.textMuted
    : '#475569';
  const headlineColor = slide.accentColor?.trim() || (darkSurface ? resolvedGold : resolvedAccent);

  // Lower Study Insight Panel inside Portrait & Square cards so zero blank half-card void ever exists
  const hasLowerPanel = !isLandscape;
  const lowerPanelH = isPortrait ? 216 : 172;
  const lowerPanelTop = cardTop + cardHeight - lowerPanelH;

  if (hasLowerPanel) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, cardTop, cardWidth, cardHeight, cardRadius);
    ctx.clip();

    if (cardOpacity > 0.02) {
      ctx.fillStyle = darkSurface
        ? colorWithAlpha('#FFFFFF', 0.07 * cardOpacity)
        : colorWithAlpha(resolvedCanvasBg, Math.max(0, cardOpacity * 0.96));
      ctx.fillRect(padX, lowerPanelTop, cardWidth, lowerPanelH);
    }

    if (cardOpacity > 0.04 || usePhotoBackdrop) {
      ctx.fillStyle = darkSurface
        ? colorWithAlpha(resolvedGold, 0.36)
        : colorWithAlpha(theme.border, Math.max(0.35, cardOpacity));
      ctx.fillRect(padX, lowerPanelTop, cardWidth, 2);
    }

    const insight = buildSlideStudyInsight(slide, item);
    let py = lowerPanelTop + (isPortrait ? 38 : 32);

    ctx.fillStyle = darkSurface ? resolvedGold : resolvedAccent;
    ctx.font = `700 ${isPortrait ? 16 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText(insight.label, contentX, py);

    ctx.textAlign = 'right';
    ctx.fillStyle = resolvedCustomText
      ? colorWithAlpha(resolvedCustomText, 0.72)
      : darkSurface
      ? colorWithAlpha('#FFFFFF', 0.72)
      : theme.textMuted;
    ctx.font = buildBodyFont(isPortrait ? 16 : 14, 'semibold');
    ctx.fillText(item.pillar, padX + cardWidth - innerPadX, py);
    ctx.textAlign = 'left';

    py += isPortrait ? 34 : 28;
    ctx.fillStyle = cardTextPrimary;
    ctx.font = buildBodyFont(isPortrait ? 22 : 19, 'semibold');
    const insightLines = wrapCanvasText(ctx, insight.text, contentMaxW);
    for (const line of insightLines.slice(0, 2)) {
      ctx.fillText(line, contentX, py);
      py += isPortrait ? 30 : 25;
    }

    // Centered Diamond motif + Free practice footer inside lower panel
    const stripY = cardTop + cardHeight - (isPortrait ? 66 : 52);
    drawKazakhDiamondStrip(
      ctx,
      contentX + 8,
      contentX + contentMaxW - 8,
      stripY,
      isPortrait ? 7 : 6,
      colorWithAlpha(resolvedGold, darkSurface ? 0.42 : 0.36)
    );

    const ctaY = cardTop + cardHeight - (isPortrait ? 26 : 20);
    ctx.fillStyle = darkSurface && !resolvedCustomText ? resolvedGold : cardTextPrimary;
    ctx.font = buildBodyFont(isPortrait ? 19 : 17, 'bold');
    ctx.fillText('Free lessons & audio: qazaqsha.ai.studio', contentX, ctaY);

    ctx.textAlign = 'right';
    ctx.fillStyle = resolvedCustomText
      ? colorWithAlpha(resolvedCustomText, 0.85)
      : darkSurface
      ? colorWithAlpha('#FFFFFF', 0.85)
      : resolvedAccent;
    ctx.font = `700 ${isPortrait ? 16 : 14}px "IBM Plex Mono", monospace`;
    ctx.fillText(
      totalSlides > 1 ? `SLIDE ${String(slideIdx + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}` : 'A1–C1 KAZAKH',
      padX + cardWidth - innerPadX,
      ctaY
    );
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Compute bounding-box-accurate layout so headline bar never intersects Kazakh cap-heights
  const upperZoneTop = cardTop + (isLandscape ? 22 : 42);
  const upperZoneBottom = hasLowerPanel ? lowerPanelTop - 22 : cardTop + cardHeight - 22;

  const kickerFontSize = Math.round((isLandscape ? 21 : isPortrait ? 28 : 25) * fontScale * headScale);
  ctx.font = buildHeadlineFont(kickerFontSize, 700);
  const headlineLines = wrapCanvasText(ctx, slide.headline, contentMaxW).slice(0, 2);
  const headlineLineH = Math.round(kickerFontSize * 1.28);
  const headlineCapH = Math.round(kickerFontSize * 0.74);

  const kzText = slide.kazakh || '';
  const baseKzSize = isLandscape
    ? kzText.length > 26
      ? 38
      : 52
    : isPortrait
    ? kzText.length > 26
      ? 62
      : kzText.length > 14
      ? 84
      : 108
    : kzText.length > 26
    ? 52
    : kzText.length > 14
    ? 70
    : 90;
  const kzFontSize = Math.round(baseKzSize * fontScale * kzScale);
  ctx.font = buildHeadlineFont(kzFontSize, 800);
  const kzLines = wrapCanvasText(ctx, kzText, contentMaxW).slice(0, 3);
  const kzLineH = Math.round(kzFontSize * 1.15);
  const kzCapH = Math.round(kzFontSize * 0.78);
  const kzDescH = Math.round(kzFontSize * 0.20);

  const trFontSize = Math.round((isLandscape ? 19 : isPortrait ? 28 : 24) * fontScale * bodyScale);
  ctx.font = customBodyFont
    ? buildBodyFont(trFontSize, 'semibold')
    : `600 ${trFontSize}px "IBM Plex Mono", monospace`;
  const trLines = slide.translit ? wrapCanvasText(ctx, slide.translit, contentMaxW).slice(0, 2) : [];
  const trLineH = Math.round(trFontSize * 1.32);
  const trCapH = Math.round(trFontSize * 0.74);
  const trDescH = Math.round(trFontSize * 0.24);

  const isQuizBlock =
    slideIdx === 0 &&
    (theme.id === 'interactive_quiz' || formatKey === 'quiz') &&
    Boolean(item.quizData?.options?.length);
  const quizOpts = isQuizBlock ? item.quizData.options.slice(0, 4) : [];

  const enRaw =
    isQuizBlock && item.quizData?.question && slide.english.trim().startsWith('A)')
      ? item.quizData.question
      : slide.english;
  const enBase = isLandscape
    ? 21
    : isPortrait
    ? enRaw.length > 72
      ? 29
      : 35
    : enRaw.length > 64
    ? 26
    : 31;
  const enFontSize = Math.round(enBase * fontScale * bodyScale);
  ctx.font = buildBodyFont(enFontSize, 'bold');
  const enLines = wrapCanvasText(ctx, enRaw, contentMaxW).slice(0, isLandscape ? 2 : isPortrait ? 4 : 3);
  const enLineH = Math.round(enFontSize * 1.28);
  const enCapH = Math.round(enFontSize * 0.74);
  const enDescH = Math.round(enFontSize * 0.24);

  const bodyFontSize = Math.round((isLandscape ? 18 : isPortrait ? 27 : 24) * fontScale * bodyScale);
  ctx.font = buildBodyFont(bodyFontSize, 'medium');
  const bodyLines =
    !isQuizBlock && slide.body
      ? wrapCanvasText(ctx, slide.body, contentMaxW).slice(0, isLandscape ? 2 : isPortrait ? 5 : 4)
      : [];
  const bodyLineH = Math.round(bodyFontSize * 1.38);
  const bodyCapH = Math.round(bodyFontSize * 0.74);
  const bodyDescH = Math.round(bodyFontSize * 0.24);

  const availableH = Math.max(120, upperZoneBottom - upperZoneTop);
  const quizRowH = isLandscape ? 42 : isPortrait ? 52 : 46;
  const quizRowStep = isLandscape ? 48 : isPortrait ? 60 : 52;

  let gapHeadToBar = isLandscape ? 12 : 16;
  const barH = 4;
  let gapBarToKz = isLandscape ? 18 : isPortrait ? 36 : 28;
  let gapKzToTr = isLandscape ? 8 : isPortrait ? 14 : 11;
  let gapToRule = isLandscape ? 14 : isPortrait ? 30 : 24;
  let gapRuleToEn = isLandscape ? 16 : isPortrait ? 30 : 24;
  let gapEnToBody = isLandscape ? 8 : isPortrait ? 16 : 12;

  const measureLayout = () => {
    const hHeadFirst = headlineLines.length ? headlineCapH : 0;
    const hHeadLast = headlineLines.length
      ? hHeadFirst + (headlineLines.length - 1) * headlineLineH
      : 0;
    const barY = hHeadLast + gapHeadToBar;
    const kzFirst =
      kzLines.length > 0
        ? barY + barH + gapBarToKz + kzCapH
        : barY + barH;
    const kzLast =
      kzLines.length > 0 ? kzFirst + (kzLines.length - 1) * kzLineH : kzFirst;
    const kzBottom = kzLines.length > 0 ? kzLast + kzDescH : kzLast;

    const trFirst = trLines.length > 0 ? kzBottom + gapKzToTr + trCapH : kzBottom;
    const trLast = trLines.length > 0 ? trFirst + (trLines.length - 1) * trLineH : trFirst;
    const trBottom = trLines.length > 0 ? trLast + trDescH : kzBottom;

    const ruleY = trBottom + gapToRule;
    const enFirst = enLines.length > 0 ? ruleY + 2 + gapRuleToEn + enCapH : ruleY + 2;
    const enLast = enLines.length > 0 ? enFirst + (enLines.length - 1) * enLineH : enFirst;
    const enBottom = enLines.length > 0 ? enLast + enDescH : ruleY + 2;

    const bodyFirst = bodyLines.length > 0 ? enBottom + gapEnToBody + bodyCapH : enBottom;
    const bodyLast = bodyLines.length > 0 ? bodyFirst + (bodyLines.length - 1) * bodyLineH : bodyFirst;
    const bodyBottom = bodyLines.length > 0 ? bodyLast + bodyDescH : enBottom;

    const quizTop = enBottom + (isLandscape ? 10 : 18);
    const quizBottom =
      quizOpts.length > 0
        ? quizTop + (quizOpts.length - 1) * quizRowStep + quizRowH
        : enBottom;

    const totalHeight = isQuizBlock ? quizBottom : bodyBottom;
    return {
      hHeadFirst,
      barY,
      kzFirst,
      trFirst,
      ruleY,
      enFirst,
      bodyFirst,
      quizTop,
      totalHeight,
    };
  };

  let layout = measureLayout();
  if (layout.totalHeight > availableH) {
    gapHeadToBar = Math.max(8, Math.round(gapHeadToBar * 0.65));
    gapBarToKz = Math.max(14, Math.round(gapBarToKz * 0.6));
    gapKzToTr = Math.max(6, Math.round(gapKzToTr * 0.65));
    gapToRule = Math.max(10, Math.round(gapToRule * 0.55));
    gapRuleToEn = Math.max(12, Math.round(gapRuleToEn * 0.55));
    gapEnToBody = Math.max(6, Math.round(gapEnToBody * 0.65));
    layout = measureLayout();
  }

  const originY = upperZoneTop + Math.max(6, Math.round((availableH - layout.totalHeight) / 2));

  ctx.save();
  if (usePhotoBackdrop && cardOpacity < 0.65 && darkSurface) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
  }

  // Draw Kicker / Headline + clean accent bar well above Kazakh hero script
  if (headlineLines.length > 0) {
    ctx.fillStyle = headlineColor;
    ctx.font = buildHeadlineFont(kickerFontSize, 700);
    for (let i = 0; i < headlineLines.length; i++) {
      ctx.fillText(headlineLines[i], contentX, originY + layout.hHeadFirst + i * headlineLineH);
    }
    ctx.fillStyle = resolvedGold;
    ctx.beginPath();
    ctx.roundRect(contentX, originY + layout.barY, 72, barH + 1, 2);
    ctx.fill();
  }

  // Draw Hero Kazakh Cyrillic Phrase
  if (kzLines.length > 0) {
    ctx.fillStyle = cardTextPrimary;
    ctx.font = buildHeadlineFont(kzFontSize, 800);
    for (let i = 0; i < kzLines.length; i++) {
      ctx.fillText(kzLines[i], contentX, originY + layout.kzFirst + i * kzLineH);
    }
  }

  // Draw Transliteration (tucked cleanly beneath Kazakh script)
  if (trLines.length > 0) {
    ctx.fillStyle = darkSurface ? resolvedGold : resolvedAccent;
    ctx.font = customBodyFont
      ? buildBodyFont(trFontSize, 'semibold')
      : `600 ${trFontSize}px "IBM Plex Mono", monospace`;
    for (let i = 0; i < trLines.length; i++) {
      ctx.fillText(trLines[i], contentX, originY + layout.trFirst + i * trLineH);
    }
  }

  // Divider Rule
  ctx.fillStyle = darkSurface ? colorWithAlpha(resolvedGold, 0.36) : colorWithAlpha(theme.border, 0.85);
  ctx.fillRect(contentX, originY + layout.ruleY, contentMaxW, 2);

  // English Meaning
  if (enLines.length > 0) {
    ctx.fillStyle = cardTextPrimary;
    ctx.font = buildBodyFont(enFontSize, 'bold');
    for (let i = 0; i < enLines.length; i++) {
      ctx.fillText(enLines[i], contentX, originY + layout.enFirst + i * enLineH);
    }
  }

  // Quiz options with crisp letter badges or Body explanation
  if (isQuizBlock) {
    for (let i = 0; i < quizOpts.length; i++) {
      const boxY = originY + layout.quizTop + i * quizRowStep;
      if (boxY + quizRowH > upperZoneBottom) break;
      ctx.fillStyle = darkSurface
        ? 'rgba(255,255,255,0.12)'
        : colorWithAlpha(resolvedCanvasBg, Math.max(0.82, cardOpacity));
      ctx.strokeStyle = darkSurface ? colorWithAlpha(resolvedGold, 0.55) : theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(contentX, boxY, contentMaxW, quizRowH, 12);
      ctx.fill();
      ctx.stroke();

      // Letter badge chip inside option row
      const badgeSize = Math.round(quizRowH * 0.62);
      const badgeX = contentX + 12;
      const badgeY = boxY + Math.round((quizRowH - badgeSize) / 2);
      ctx.fillStyle = darkSurface ? resolvedGold : resolvedAccent;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, 8);
      ctx.fill();
      ctx.fillStyle = isDarkColor(darkSurface ? resolvedGold : resolvedAccent) ? '#FFFFFF' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.font = `800 ${isPortrait ? 18 : 16}px "IBM Plex Mono", monospace`;
      ctx.fillText(String.fromCharCode(65 + i), badgeX + badgeSize / 2, boxY + Math.round(quizRowH * 0.64));
      ctx.textAlign = 'left';

      ctx.fillStyle = cardTextPrimary;
      ctx.font = buildBodyFont(isPortrait ? 20 : 18, 'bold');
      ctx.fillText(quizOpts[i].slice(0, 56), badgeX + badgeSize + 16, boxY + Math.round(quizRowH * 0.64));
    }
  } else if (bodyLines.length > 0) {
    ctx.fillStyle = cardTextMuted;
    ctx.font = buildBodyFont(bodyFontSize, 'medium');
    for (let i = 0; i < bodyLines.length; i++) {
      const by = originY + layout.bodyFirst + i * bodyLineH;
      if (by > upperZoneBottom) break;
      ctx.fillText(bodyLines[i], contentX, by);
    }
  }
  ctx.restore();

  // Outer Bottom Bar — @kz.qazaqsha strictly on left, Swipe/CTA cleanly on right, WCAG contrast guaranteed
  const footerY = H - (isLandscape ? 21 : 33);
  const darkOuterCanvas = usePhotoBackdrop || isDarkColor(resolvedCanvasBg);

  ctx.fillStyle = darkOuterCanvas ? '#FFFFFF' : resolvedHeaderBg === '#FFFFFF' ? '#111E1A' : resolvedHeaderBg;
  ctx.font = `700 ${isLandscape ? 20 : 24}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('@kz.qazaqsha', padX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = darkOuterCanvas ? resolvedGold : resolvedAccent;
  ctx.font = `600 ${isLandscape ? 19 : 23}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(
    totalSlides > 1 && slideIdx < totalSlides - 1
      ? 'Swipe to continue →'
      : 'Learn. Understand. Speak.',
    W - padX,
    footerY
  );
  ctx.textAlign = 'left';

  return canvas;
}

export async function renderStoryToCanvas(
  item: SocialStudioItem,
  story: StudioStoryFrame,
  storyIdx: number,
  totalStories: number
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const W = 1080;
  const H = 1920;
  const theme = getThemeSpec(item.designTheme);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const bgUrl = story.backgroundImageUrl || item.backgroundAssetUrl;
  const layoutMode = story.storyLayout || 'standard';
  const imageFit = story.storyImageFit || 'contain';
  const stickerStyle = story.stickerRenderStyle || 'printed';
  const difficulty = story.clueDifficulty;
  ctx.fillStyle = '#0E241E';
  ctx.fillRect(0, 0, W, H);

  const fitTextToMaxWidth = (
    text: string,
    maxWidth: number,
    weight: string,
    maxSize: number,
    minSize: number,
    family: string
  ): number => {
    let size = maxSize;
    while (size > minSize) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    }
    ctx.font = `${weight} ${minSize}px ${family}`;
    return minSize;
  };

  const truncateToWidth = (text: string, maxWidth: number): string => {
    const clean = String(text || '').trim();
    if (!clean || ctx.measureText(clean).width <= maxWidth) return clean;
    let out = clean;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
      out = out.slice(0, -1);
    }
    return `${out.trimEnd()}…`;
  };

  const drawDifficultyPill = (
    label: 'Easy' | 'Medium' | 'Hard',
    rightX: number,
    centerY: number
  ): number => {
    const upper = label.toUpperCase();
    ctx.font = '800 16px "IBM Plex Mono", monospace';
    const textW = ctx.measureText(upper).width;
    const pillW = Math.round(textW + 24);
    const pillH = 30;
    const px = rightX - pillW;
    const py = Math.round(centerY - pillH / 2);
    const colors =
      label === 'Easy'
        ? { bg: 'rgba(16, 185, 129, 0.24)', border: '#6EE7B7', text: '#D1FAE5' }
        : label === 'Hard'
          ? { bg: 'rgba(244, 63, 94, 0.24)', border: '#FDA4AF', text: '#FFE4E6' }
          : { bg: 'rgba(245, 158, 11, 0.24)', border: '#FCD34D', text: '#FEF3C7' };
    ctx.fillStyle = colors.bg;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'center';
    ctx.fillText(upper, px + pillW / 2, centerY + 6);
    ctx.textAlign = 'left';
    return pillW;
  };

  const drawShowcaseImage = (
    img: HTMLImageElement | null,
    stageX: number,
    stageY: number,
    stageW: number,
    stageH: number,
    radius: number
  ) => {
    ctx.save();
    ctx.fillStyle = '#081914';
    ctx.beginPath();
    ctx.roundRect(stageX, stageY, stageW, stageH, radius);
    ctx.fill();
    ctx.clip();

    if (img) {
      const iw = Math.max(1, img.naturalWidth || 1);
      const ih = Math.max(1, img.naturalHeight || 1);
      if (imageFit === 'cover') {
        const scale = Math.max(stageW / iw, stageH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, stageX + (stageW - dw) / 2, stageY + (stageH - dh) / 2, dw, dh);
      } else {
        // Uncropped museum-framed fit: soft ambient fill + crisp full original-ratio image
        const coverScale = Math.max(stageW / iw, stageH / ih);
        const cw = iw * coverScale;
        const ch = ih * coverScale;
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(img, stageX + (stageW - cw) / 2, stageY + (stageH - ch) / 2, cw, ch);
        ctx.restore();
        const radGrad = ctx.createRadialGradient(
          stageX + stageW / 2,
          stageY + stageH / 2,
          Math.min(stageW, stageH) * 0.1,
          stageX + stageW / 2,
          stageY + stageH / 2,
          Math.max(stageW, stageH) * 0.72
        );
        radGrad.addColorStop(0, 'rgba(8, 25, 20, 0.42)');
        radGrad.addColorStop(1, 'rgba(6, 18, 14, 0.86)');
        ctx.fillStyle = radGrad;
        ctx.fillRect(stageX, stageY, stageW, stageH);

        const containScale = Math.min(stageW / iw, stageH / ih);
        const dw = iw * containScale;
        const dh = ih * containScale;
        ctx.drawImage(img, stageX + (stageW - dw) / 2, stageY + (stageH - dh) / 2, dw, dh);
      }
    } else {
      drawKazakhDiamondStrip(
        ctx,
        stageX + 40,
        stageX + stageW - 40,
        stageY + stageH / 2,
        26,
        '#C4A063'
      );
    }
    ctx.restore();

    ctx.strokeStyle = '#E7D8BE';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(stageX, stageY, stageW, stageH, radius);
    ctx.stroke();
  };

  const drawNativeStickerSlot = (
    x: number,
    y: number,
    w: number,
    h: number,
    stickerLabel: string,
    promptText: string
  ) => {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 31, 26, 0.74)';
    ctx.strokeStyle = '#E7D8BE';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 26);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E7D8BE';
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    ctx.fillText(
      `DROP INSTAGRAM ${stickerLabel.toUpperCase()} STICKER HERE`,
      x + w / 2,
      y + Math.round(h * 0.36)
    );

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const pSize = fitTextToMaxWidth(
      promptText,
      w - 84,
      '600',
      24,
      18,
      '"DM Sans", system-ui, sans-serif'
    );
    ctx.font = `600 ${pSize}px "DM Sans", system-ui, sans-serif`;
    const pLines = wrapCanvasText(ctx, promptText, w - 84);
    let ly = y + Math.round(h * 0.54);
    for (const pl of pLines.slice(0, 2)) {
      ctx.fillText(pl, x + w / 2, ly);
      ly += Math.round(pSize * 1.28);
    }

    ctx.fillStyle = 'rgba(231, 216, 190, 0.72)';
    ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      'Open sticker options in story-sticker-instructions.txt',
      x + w / 2,
      y + h - 24
    );
    ctx.textAlign = 'left';
    ctx.restore();
  };

  const storyScrim =
    typeof story.overlayOpacity === 'number'
      ? Math.max(0, Math.min(0.92, story.overlayOpacity))
      : 0.65;
  const storyCardOpacity =
    typeof story.cardOpacity === 'number'
      ? Math.max(0, Math.min(1, story.cardOpacity))
      : 0.96;
  const storyLightText = Boolean(bgUrl) && storyCardOpacity < 0.5 && storyScrim >= 0.22;

  // Load crisp raw image directly to prevent SVG double-matting & double-border artifacts
  const rawStageImg = bgUrl ? await loadCanvasImage(bgUrl) : null;
  const loadedBgImg =
    rawStageImg || (bgUrl ? await loadCanvasImageForSize(bgUrl, W, H) : null);

  const storyBaseDark = isDarkColor(theme.headerBg) ? theme.headerBg : theme.accent;
  if (loadedBgImg) {
    drawCoverImage(ctx, loadedBgImg, W, H);
    if (storyScrim > 0.01) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, colorWithAlpha(storyBaseDark, Math.min(0.94, storyScrim * 1.12)));
      grad.addColorStop(0.5, colorWithAlpha(storyBaseDark, storyScrim));
      grad.addColorStop(1, colorWithAlpha(storyBaseDark, Math.min(0.96, storyScrim + 0.18)));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, storyBaseDark);
    bgGrad.addColorStop(0.55, isDarkColor(theme.bg) ? theme.bg : storyBaseDark);
    bgGrad.addColorStop(1, '#0B1713');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    drawKazakhDiamondStrip(ctx, 80, W - 80, 1755, 18, colorWithAlpha(theme.gold, 0.28));
  }

  // Subtle heritage corner brackets inside safe margins
  drawEditorialCornerBrackets(ctx, 46, 98, W - 92, 1660, 28, colorWithAlpha(theme.gold, 0.3), 2);

  // Story Progress Bars (within Instagram top safe margin below 140px)
  const barY = 140;
  const segGap = 12;
  const barW = (W - 140 - segGap * Math.max(0, totalStories - 1)) / Math.max(1, totalStories);
  for (let i = 0; i < totalStories; i++) {
    ctx.fillStyle = i <= storyIdx ? theme.gold : 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(70 + i * (barW + segGap), barY, barW, 8, 4);
    ctx.fill();
  }

  // Branded Qazaqsha emblem frame + lockup at y = 180 (aspect-preserving centered fit)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.strokeStyle = colorWithAlpha(theme.gold, 0.72);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(70, 180, 88, 68, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  await drawQazaqshaLogoInBox(ctx, 70, 180, 88, 68, 12, '#FFFFFF');
  const brandX = 70 + 88 + 18;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 39px "Fraunces", "Plus Jakarta Sans", Georgia, serif';
  ctx.fillText('Qazaqsha', brandX, 214);
  ctx.fillStyle = theme.gold;
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Say It the Kazakh Way.', brandX, 240);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.gold;
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  ctx.fillText(`STORY ${String(storyIdx + 1).padStart(2, '0')} / ${String(totalStories).padStart(2, '0')}`, W - 70, 226);
  ctx.textAlign = 'left';

  if (layoutMode === 'visual_clue') {
    // 1. Floating Clue Header (collision-free left header + right round & difficulty pills)
    const headerX = 72;
    const headerY = 276;
    const headerW = W - 144;
    const headerH = 140;
    ctx.fillStyle = 'rgba(10, 28, 23, 0.90)';
    ctx.strokeStyle = 'rgba(231, 216, 190, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(headerX, headerY, headerW, headerH, 24);
    ctx.fill();
    ctx.stroke();

    // Right pills measured first so Kazakh header NEVER collides
    let rightCursor = headerX + headerW - 26;
    if (difficulty) {
      const diffW = drawDifficultyPill(difficulty, rightCursor, headerY + 38);
      rightCursor -= diffW + 12;
    }
    const roundBadge = truncateToWidth((story.title || 'GUESS THE PLACE').toUpperCase(), 290);
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    const roundTextW = Math.min(270, ctx.measureText(roundBadge).width);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5EEAD4';
    ctx.fillText(truncateToWidth(roundBadge, 270), rightCursor, headerY + 44);
    ctx.textAlign = 'left';
    rightCursor -= roundTextW + 20;

    const maxLeftHeaderW = Math.max(220, rightCursor - (headerX + 28));
    const promptHeader = story.kazakh || 'Бұл қай жер?';
    const pHeadSize = fitTextToMaxWidth(
      promptHeader,
      maxLeftHeaderW,
      '800',
      32,
      21,
      '"Plus Jakarta Sans", system-ui, sans-serif'
    );
    ctx.fillStyle = '#E7D8BE';
    ctx.font = `800 ${pHeadSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(truncateToWidth(promptHeader, maxLeftHeaderW), headerX + 28, headerY + 48);

    const hintSource = story.body || story.english || 'Spot this Kazakhstan landmark';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '500 23px "DM Sans", system-ui, sans-serif';
    const hintLines = wrapCanvasText(ctx, hintSource, headerW - 56);
    let hy = headerY + 86;
    for (const hl of hintLines.slice(0, 2)) {
      ctx.fillText(hl, headerX + 28, hy);
      hy += 30;
    }

    // 2. Unobstructed Brand Asset Showcase (y: 432..1224, preserves true original ratio!)
    const zoneTop = 432;
    const zoneMaxW = W - 144;
    const zoneMaxH = 790;
    const rawW = loadedBgImg?.naturalWidth || 1080;
    const rawH = loadedBgImg?.naturalHeight || 1350;
    const ratio = rawW / Math.max(1, rawH);

    let stageW: number;
    let stageH: number;
    if (imageFit === 'contain') {
      if (zoneMaxW / zoneMaxH > ratio) {
        stageH = zoneMaxH;
        stageW = Math.max(460, Math.min(zoneMaxW, Math.round(stageH * ratio)));
      } else {
        stageW = zoneMaxW;
        stageH = Math.max(420, Math.min(zoneMaxH, Math.round(stageW / ratio)));
      }
    } else if (ratio >= 1.08) {
      stageW = zoneMaxW;
      stageH = Math.max(520, Math.min(zoneMaxH, Math.round(stageW / ratio)));
    } else {
      stageH = zoneMaxH;
      stageW = Math.min(zoneMaxW, Math.round(stageH * Math.max(0.72, ratio)));
    }
    const stageX = Math.round((W - stageW) / 2);
    const stageY = Math.round(zoneTop + (zoneMaxH - stageH) / 2);

    drawShowcaseImage(loadedBgImg, stageX, stageY, stageW, stageH, 28);

    // 3. Bottom Interactive Sticker Zone (y: 1244..1652)
    if (story.stickerType !== 'none') {
      const boxX = 80;
      const boxY = 1244;
      const boxW = W - 160;
      const boxH = 408;

      if (stickerStyle === 'native_slot') {
        drawNativeStickerSlot(
          boxX,
          boxY + 24,
          boxW,
          boxH - 48,
          story.stickerType.replace('_', ' '),
          story.stickerPrompt || 'Where in Kazakhstan is this?'
        );
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
        ctx.strokeStyle = '#C4A063';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9B7845';
        ctx.font = '700 17px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `INSTAGRAM ${story.stickerType.replace('_', ' ').toUpperCase()} · ${story.stickerType === 'quiz' ? 'PICK A / B / C / D' : 'TAP TO ANSWER'}`,
          W / 2,
          boxY + 38
        );

        const promptText = story.stickerPrompt || 'Where in Kazakhstan is this?';
        ctx.fillStyle = '#173F35';
        const promptSize = fitTextToMaxWidth(
          promptText,
          boxW - 72,
          '800',
          27,
          21,
          '"Plus Jakarta Sans", system-ui, sans-serif'
        );
        ctx.font = `800 ${promptSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
        const promptLines = wrapCanvasText(ctx, promptText, boxW - 72).slice(0, 2);
        let py = boxY + 76;
        for (const pl of promptLines) {
          ctx.fillText(pl, W / 2, py);
          py += Math.round(promptSize * 1.2);
        }

        // Dynamic start position guarantees zero overlap with 1- or 2-line prompts!
        const contentTopY = py - 8;
        const contentAvailH = boxY + boxH - 22 - contentTopY;
        const opts = (story.stickerOptions || []).slice(0, 4);

        if (story.stickerType === 'poll' && opts.length === 2) {
          const halfW = (boxW - 84) / 2;
          const pollY = contentTopY + 14;
          const pollH = Math.max(120, Math.min(186, contentAvailH - 20));
          opts.forEach((opt, i) => {
            const px = boxX + 30 + i * (halfW + 24);
            ctx.fillStyle = i === 0 ? '#173F35' : '#FAF4E8';
            ctx.strokeStyle = i === 0 ? '#173F35' : '#C4A063';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(px, pollY, halfW, pollH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = i === 0 ? '#FFFFFF' : '#173F35';
            const optSize = fitTextToMaxWidth(
              opt,
              halfW - 40,
              '800',
              25,
              19,
              '"Plus Jakarta Sans", system-ui, sans-serif'
            );
            ctx.font = `800 ${optSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
            const optLines = wrapCanvasText(ctx, opt, halfW - 36).slice(0, 3);
            const totalTextH = optLines.length * Math.round(optSize * 1.22);
            const startLineY = pollY + (pollH - totalTextH) / 2 + optSize;
            optLines.forEach((ol, li) => {
              ctx.fillText(ol, px + halfW / 2, startLineY + li * Math.round(optSize * 1.22));
            });
          });
        } else if (story.stickerType === 'question' || story.stickerType === 'add_yours') {
          const replyY = contentTopY + 26;
          const replyH = Math.max(96, Math.min(148, contentAvailH - 36));
          ctx.fillStyle = '#F5F5F0';
          ctx.strokeStyle = '#173F35';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(boxX + 44, replyY, boxW - 88, replyH, 20);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#64748B';
          ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
          ctx.fillText(
            truncateToWidth(opts[0] || 'Type your guess here…', boxW - 140),
            W / 2,
            replyY + replyH / 2 + 8
          );
        } else if (story.stickerType === 'slider') {
          const trackY = contentTopY + Math.round(contentAvailH / 2);
          ctx.fillStyle = '#E2DDD0';
          ctx.beginPath();
          ctx.roundRect(boxX + 64, trackY - 10, boxW - 128, 20, 10);
          ctx.fill();
          ctx.fillStyle = '#173F35';
          ctx.beginPath();
          ctx.roundRect(boxX + 64, trackY - 10, Math.round((boxW - 128) * 0.68), 20, 10);
          ctx.fill();
          ctx.fillStyle = '#9B7845';
          ctx.beginPath();
          ctx.arc(boxX + 64 + Math.round((boxW - 128) * 0.68), trackY, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 22px system-ui, sans-serif';
          ctx.fillText('★', boxX + 64 + Math.round((boxW - 128) * 0.68), trackY + 8);
          ctx.fillStyle = '#475569';
          ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
          ctx.fillText(
            truncateToWidth(opts[0] || 'Slide to rate how sure you are!', boxW - 120),
            W / 2,
            trackY + 62
          );
        } else {
          ctx.textAlign = 'left';
          const count = Math.max(1, opts.length);
          const rowGap = 10;
          const rowH = Math.max(46, Math.min(58, Math.floor((contentAvailH - rowGap * (count - 1)) / count)));
          const totalRowsH = count * rowH + (count - 1) * rowGap;
          const startOptY = contentTopY + Math.max(6, Math.floor((contentAvailH - totalRowsH) / 2));

          for (let i = 0; i < opts.length; i++) {
            const ry = startOptY + i * (rowH + rowGap);
            ctx.fillStyle = '#F5F5F0';
            ctx.strokeStyle = '#173F35';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(boxX + 34, ry, boxW - 68, rowH, 14);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#173F35';
            ctx.beginPath();
            ctx.roundRect(boxX + 44, ry + 8, 38, rowH - 16, 10);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 21px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String.fromCharCode(65 + i), boxX + 63, ry + rowH / 2 + 7);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#173F35';
            const optMaxW = boxW - 144;
            const oSize = fitTextToMaxWidth(
              opts[i],
              optMaxW,
              '700',
              23,
              17,
              '"DM Sans", system-ui, sans-serif'
            );
            ctx.font = `700 ${oSize}px "DM Sans", system-ui, sans-serif`;
            ctx.fillText(
              truncateToWidth(opts[i], optMaxW),
              boxX + 98,
              ry + rowH / 2 + Math.round(oSize * 0.34)
            );
          }
        }
        ctx.textAlign = 'left';
      }
    }
  } else if (layoutMode === 'reveal_spotlight') {
    // 1. Crisp Top Uncropped Landmark Frame (y: 276..782) with Answer Seal
    const spotMaxW = W - 144;
    const spotMaxH = 504;
    const rawW = loadedBgImg?.naturalWidth || 1080;
    const rawH = loadedBgImg?.naturalHeight || 1350;
    const ratio = rawW / Math.max(1, rawH);

    let spotW: number;
    let spotH: number;
    if (imageFit === 'contain') {
      if (spotMaxW / spotMaxH > ratio) {
        spotH = spotMaxH;
        spotW = Math.max(460, Math.min(spotMaxW, Math.round(spotH * ratio)));
      } else {
        spotW = spotMaxW;
        spotH = Math.max(330, Math.min(spotMaxH, Math.round(spotW / ratio)));
      }
    } else if (ratio >= 1.15) {
      spotW = spotMaxW;
      spotH = Math.max(380, Math.min(spotMaxH, Math.round(spotW / ratio)));
    } else {
      spotH = spotMaxH;
      spotW = Math.min(spotMaxW, Math.round(spotH * Math.max(0.8, ratio)));
    }
    const spotX = Math.round((W - spotW) / 2);
    const spotY = Math.round(276 + (spotMaxH - spotH) / 2);

    drawShowcaseImage(loadedBgImg, spotX, spotY, spotW, spotH, 26);

    // Floating Answer Reveal Badge on top-left of frame
    ctx.fillStyle = '#173F35';
    ctx.strokeStyle = '#E7D8BE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(spotX + 18, spotY + 18, 226, 40, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E7D8BE';
    ctx.font = '800 17px "IBM Plex Mono", monospace';
    ctx.fillText('✓ ANSWER REVEAL', spotX + 42, spotY + 44);

    if (difficulty) {
      drawDifficultyPill(difficulty, spotX + spotW - 18, spotY + 38);
    }

    // 2. Editorial Kazakh Answer Reveal Card (y: 800..1446)
    const cardX = 72;
    const cardY = 800;
    const cardW = W - 144;
    const cardH = 646;
    const innerW = cardW - 88;
    ctx.fillStyle = '#F5F5F0';
    ctx.strokeStyle = '#C4A063';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.fill();
    ctx.stroke();

    let ry = cardY + 54;
    ctx.fillStyle = '#9B7845';
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.fillText(
      truncateToWidth((story.title || 'ANSWER REVEAL').toUpperCase(), innerW),
      cardX + 44,
      ry
    );
    ry += 74;

    ctx.fillStyle = '#173F35';
    const rkSize = fitTextToMaxWidth(
      story.kazakh,
      innerW,
      '800',
      story.kazakh.length > 26 ? 44 : story.kazakh.length > 18 ? 54 : 64,
      36,
      '"Plus Jakarta Sans", system-ui, sans-serif'
    );
    ctx.font = `800 ${rkSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const rKzLines = wrapCanvasText(ctx, story.kazakh, innerW).slice(0, 2);
    for (const line of rKzLines) {
      ctx.fillText(line, cardX + 44, ry);
      ry += Math.round(rkSize * 1.12);
    }

    if (story.translit) {
      const trSize = fitTextToMaxWidth(
        story.translit,
        innerW,
        '600',
        25,
        18,
        '"IBM Plex Mono", monospace'
      );
      ctx.fillStyle = '#0D9488';
      ctx.font = `600 ${trSize}px "IBM Plex Mono", monospace`;
      ctx.fillText(truncateToWidth(story.translit, innerW), cardX + 44, ry + 2);
      ry += 40;
    }

    ctx.fillStyle = '#D7D0BF';
    ctx.fillRect(cardX + 44, ry + 4, innerW, 2);
    ry += 44;

    const enSize = fitTextToMaxWidth(
      story.english,
      innerW,
      '800',
      34,
      24,
      '"Plus Jakarta Sans", system-ui, sans-serif'
    );
    ctx.fillStyle = '#0F2447';
    ctx.font = `800 ${enSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(truncateToWidth(story.english, innerW), cardX + 44, ry);
    ry += 44;

    if (story.body) {
      ctx.fillStyle = '#475569';
      ctx.font = '500 24px "DM Sans", system-ui, sans-serif';
      const revLines = wrapCanvasText(ctx, story.body, innerW);
      for (const rl of revLines.slice(0, 4)) {
        if (ry > 1278) break;
        ctx.fillText(rl, cardX + 44, ry);
        ry += 34;
      }
    }

    // Bottom Kazakh Key-Word Breakdown Strip inside Reveal Card
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.clip();
    ctx.fillStyle = '#EAE4D5';
    ctx.fillRect(cardX, cardY + cardH - 122, cardW, 122);
    ctx.fillStyle = '#D2C8B2';
    ctx.fillRect(cardX, cardY + cardH - 122, cardW, 2);

    const vocabLine = story.vocabHighlight?.trim();
    if (vocabLine) {
      ctx.fillStyle = '#9B7845';
      ctx.font = '800 16px "IBM Plex Mono", monospace';
      ctx.fillText('KAZAKH WORD BREAKDOWN', cardX + 44, cardY + cardH - 86);
      const vSize = fitTextToMaxWidth(
        vocabLine,
        innerW,
        '700',
        23,
        17,
        '"DM Sans", system-ui, sans-serif'
      );
      ctx.fillStyle = '#173F35';
      ctx.font = `700 ${vSize}px "DM Sans", system-ui, sans-serif`;
      ctx.fillText(truncateToWidth(vocabLine, innerW), cardX + 44, cardY + cardH - 50);
    } else {
      ctx.fillStyle = '#9B7845';
      ctx.font = '700 21px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Explore Kazakhstan in Kazakh · qazaqsha.ai.studio', cardX + 44, cardY + cardH - 56);
    }
    ctx.restore();

    // 3. Compact Bottom Reaction Strip (y: 1468..1640)
    if (story.stickerType !== 'none') {
      if (stickerStyle === 'native_slot') {
        drawNativeStickerSlot(
          92,
          1468,
          W - 184,
          172,
          story.stickerType.replace('_', ' '),
          story.stickerPrompt || 'Have you visited this place?'
        );
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = '#C4A063';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(92, 1468, W - 184, 172, 24);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        const rpText = story.stickerPrompt || 'Have you visited this place?';
        const rpSize = fitTextToMaxWidth(
          rpText,
          W - 240,
          '700',
          26,
          19,
          '"Plus Jakarta Sans", system-ui, sans-serif'
        );
        ctx.fillStyle = '#173F35';
        ctx.font = `700 ${rpSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillText(truncateToWidth(rpText, W - 240), W / 2, 1518);

        const opts = (story.stickerOptions || []).slice(0, 2);
        if (opts.length > 0) {
          const chipW = opts.length === 1 ? 520 : 374;
          const gap = 24;
          const totalW = opts.length * chipW + (opts.length - 1) * gap;
          const startX = (W - totalW) / 2;
          opts.forEach((opt, i) => {
            const cx = startX + i * (chipW + gap);
            ctx.fillStyle = i === 0 ? '#173F35' : '#F5F5F0';
            ctx.strokeStyle = '#173F35';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx, 1546, chipW, 58, 14);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = i === 0 ? '#FFFFFF' : '#173F35';
            ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
            ctx.fillText(truncateToWidth(opt, chipW - 36), cx + chipW / 2, 1583);
          });
        }
        ctx.textAlign = 'left';
      }
    }
  } else {
    // STANDARD TEACHING CARD STORY LAYOUT (Preserved + Intro/Outro vocab support)
    if (storyCardOpacity > 0.01) {
      ctx.fillStyle = colorWithAlpha('#F5F5F0', storyCardOpacity);
      ctx.beginPath();
      ctx.roundRect(72, 340, W - 144, 880, 34);
      ctx.fill();
    }
    if (storyCardOpacity > 0.03) {
      ctx.strokeStyle = colorWithAlpha(theme.gold, Math.min(1, Math.max(0.32, storyCardOpacity)));
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(72, 340, W - 144, 880, 34);
      ctx.stroke();
    }

    let y = 415;
    const storyUpperBottom = 995;
    ctx.fillStyle = storyLightText ? '#E7D8BE' : '#9B7845';
    ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
    ctx.fillText(truncateToWidth(story.title || item.pillar, W - 252), 126, y);
    y += 82;

    ctx.fillStyle = storyLightText ? '#FFFFFF' : '#173F35';
    const kzSize = story.kazakh.length > 26 ? 48 : story.kazakh.length > 16 ? 62 : 76;
    ctx.font = `800 ${kzSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const kzLines = wrapCanvasText(ctx, story.kazakh, W - 252);
    for (const line of kzLines.slice(0, 3)) {
      if (y > storyUpperBottom - 180) break;
      ctx.fillText(line, 126, y);
      y += Math.round(kzSize * 1.15);
    }

    if (story.translit) {
      ctx.fillStyle = storyLightText ? '#5EEAD4' : '#0D9488';
      ctx.font = '600 28px "IBM Plex Mono", monospace';
      ctx.fillText(truncateToWidth(story.translit, W - 252), 126, y + 6);
      y += 50;
    }

    ctx.fillStyle = storyLightText ? 'rgba(231, 216, 190, 0.35)' : '#D7D0BF';
    ctx.fillRect(126, y + 8, W - 252, 2);
    y += 54;

    ctx.fillStyle = storyLightText ? '#FFFFFF' : '#0F2447';
    const enStorySize = story.english.length > 65 ? 30 : 35;
    ctx.font = `700 ${enStorySize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const enLines = wrapCanvasText(ctx, story.english, W - 252);
    for (const line of enLines.slice(0, 3)) {
      if (y > storyUpperBottom - 40) break;
      ctx.fillText(line, 126, y);
      y += Math.round(enStorySize * 1.3);
    }

    if (story.body) {
      y += 12;
      ctx.fillStyle = storyLightText ? '#E2EDE8' : '#475569';
      ctx.font = '500 27px "DM Sans", system-ui, sans-serif';
      const bodyLines = wrapCanvasText(ctx, story.body, W - 252);
      for (const line of bodyLines.slice(0, 4)) {
        if (y > storyUpperBottom) break;
        ctx.fillText(line, 126, y);
        y += 38;
      }
    }

    const storyInsight = story.vocabHighlight?.trim()
      ? { label: 'KAZAKH WORD BREAKDOWN', text: story.vocabHighlight.trim() }
      : buildSlideStudyInsight(
          {
            id: story.id,
            headline: story.title,
            kazakh: story.kazakh,
            translit: story.translit,
            english: story.english,
            body: story.body,
          },
          item
        );
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(72, 340, W - 144, 880, 34);
    ctx.clip();
    if (storyCardOpacity > 0.02) {
      ctx.fillStyle = colorWithAlpha('#EDE9DD', Math.max(0, storyCardOpacity * 0.94));
      ctx.fillRect(72, 1020, W - 144, 200);
    }
    if (storyCardOpacity > 0.04 || Boolean(bgUrl)) {
      ctx.fillStyle = storyLightText
        ? 'rgba(231, 216, 190, 0.35)'
        : colorWithAlpha('#D7D0BF', Math.max(0.25, storyCardOpacity));
      ctx.fillRect(72, 1020, W - 144, 2);
    }
    ctx.fillStyle = storyLightText ? '#E7D8BE' : '#9B7845';
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    ctx.fillText(storyInsight.label, 126, 1066);
    ctx.fillStyle = storyLightText ? '#FFFFFF' : '#173F35';
    ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
    const sInsLines = wrapCanvasText(ctx, storyInsight.text, W - 252);
    let siy = 1106;
    for (const l of sInsLines.slice(0, 2)) {
      ctx.fillText(l, 126, siy);
      siy += 34;
    }
    ctx.fillStyle = storyLightText ? '#E7D8BE' : '#9B7845';
    ctx.font = '700 21px "DM Sans", system-ui, sans-serif';
    ctx.fillText('qazaqsha.ai.studio · Free A1 Lessons', 126, 1188);
    ctx.restore();

    // Interactive Sticker Zone inside Story bottom safe area (1270..1620)
    if (story.stickerType !== 'none') {
      if (stickerStyle === 'native_slot') {
        drawNativeStickerSlot(
          108,
          1270,
          W - 216,
          330,
          story.stickerType.replace('_', ' '),
          story.stickerPrompt
        );
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = '#C4A063';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(108, 1270, W - 216, 330, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9B7845';
        ctx.font = '700 20px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `INSTAGRAM ${story.stickerType.replace('_', ' ').toUpperCase()} STICKER ZONE`,
          W / 2,
          1320
        );

        ctx.fillStyle = '#173F35';
        ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
        const promptLines = wrapCanvasText(ctx, story.stickerPrompt, W - 300).slice(0, 2);
        let sy = 1372;
        for (const pl of promptLines) {
          ctx.fillText(pl, W / 2, sy);
          sy += 38;
        }

        const opts = (story.stickerOptions || []).slice(0, 4);
        const startY = sy + 6;
        const availH = 1580 - startY;
        const step = Math.min(54, Math.max(42, Math.floor(availH / Math.max(1, opts.length))));
        const optH = Math.max(36, step - 10);
        for (let i = 0; i < opts.length; i++) {
          const boxTop = startY + i * step;
          ctx.fillStyle = '#F5F5F0';
          ctx.strokeStyle = '#173F35';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(168, boxTop, W - 336, optH, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#173F35';
          const oSize = fitTextToMaxWidth(
            opts[i],
            W - 380,
            '700',
            opts.length === 4 ? 21 : 24,
            16,
            '"DM Sans", system-ui, sans-serif'
          );
          ctx.font = `700 ${oSize}px "DM Sans", system-ui, sans-serif`;
          ctx.fillText(
            truncateToWidth(opts[i], W - 380),
            W / 2,
            boxTop + Math.round(optH / 2 + oSize * 0.34)
          );
        }
        ctx.textAlign = 'left';
      }
    }
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText('@kz.qazaqsha', 72, 1700);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E7D8BE';
  ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    storyIdx < totalStories - 1
      ? layoutMode === 'visual_clue'
        ? 'Tap next for Answer Reveal ->'
        : 'Tap for next story ->'
      : 'qazaqsha.ai.studio',
    W - 72,
    1700
  );
  ctx.textAlign = 'left';

  return canvas;
}

export function canvasToImageBlob(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpg' = 'png'
): Promise<Blob> {
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.94 : undefined;
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Unable to generate ${format.toUpperCase()} image.`));
      },
      mime,
      quality
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportCarouselZip(
  item: SocialStudioItem,
  formatKey: SocialFormatKey,
  imageFormat: 'png' | 'jpg' = 'png'
): Promise<void> {
  const zip = new JSZip();
  const slug = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');

  for (let i = 0; i < item.slides.length; i++) {
    const canvas = await renderSlideToCanvas(
      item,
      item.slides[i],
      i,
      item.slides.length,
      formatKey
    );
    const blob = await canvasToImageBlob(canvas, imageFormat);
    zip.file(
      `qazaqsha-${slug}-slide-${String(i + 1).padStart(2, '0')}.${imageFormat}`,
      blob
    );
  }

  const readme = [
    `Title: ${item.title}`,
    `Format: ${FORMAT_SPECS[formatKey]?.description || formatKey}`,
    `Theme: ${getThemeSpec(item.designTheme).name}`,
    '',
    '--- CAPTION ---',
    item.caption,
    '',
    '--- HASHTAGS ---',
    item.hashtags,
    '',
    '--- ALT TEXT ---',
    item.altText,
  ].join('\n');

  zip.file('caption-and-alt-text.txt', readme);
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `qazaqsha-${slug}-${formatKey}.zip`);
}

export async function exportStorySeriesZip(
  item: SocialStudioItem,
  imageFormat: 'png' | 'jpg' = 'png'
): Promise<void> {
  const zip = new JSZip();
  const slug = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const frames = item.stories.length ? item.stories : [
    {
      id: 'st-fallback',
      title: item.title,
      kazakh: item.slides[0]?.kazakh || 'Сәлем!',
      translit: item.slides[0]?.translit || 'sah-LEM',
      english: item.slides[0]?.english || item.hook,
      body: item.cta,
      stickerType: 'poll' as const,
      stickerPrompt: 'Did you know this Kazakh phrase?',
      stickerOptions: ['Yes!', 'Saving now!'],
      correctOptionIndex: 0,
    },
  ];

  for (let i = 0; i < frames.length; i++) {
    const canvas = await renderStoryToCanvas(item, frames[i], i, frames.length);
    const blob = await canvasToImageBlob(canvas, imageFormat);
    zip.file(
      `qazaqsha-${slug}-story-${String(i + 1).padStart(2, '0')}.${imageFormat}`,
      blob
    );
  }

  const guideLines = [
    `Qazaqsha Instagram Story Series: ${item.title}`,
    `Total Frames: ${frames.length} (1080x1920, 9:16)`,
    '',
    ...frames.map(
      (f, idx) =>
        [
          `=== Story ${idx + 1}: ${f.title} (${f.storyLayout || 'standard'}) ===`,
          f.clueDifficulty ? `Difficulty: ${f.clueDifficulty}` : null,
          `Kazakh: ${f.kazakh}`,
          `Pronunciation: ${f.translit}`,
          `English: ${f.english}`,
          f.body ? `Text / Clue: ${f.body}` : null,
          f.vocabHighlight ? `Kazakh Word Breakdown: ${f.vocabHighlight}` : null,
          `Sticker Type: ${f.stickerType} (${f.stickerRenderStyle === 'native_slot' ? 'Native IG Sticker Slot' : 'Printed Options'})`,
          `Sticker Prompt: ${f.stickerPrompt}`,
          'Options:',
          ...f.stickerOptions.map(
            (opt, oi) =>
              `  ${String.fromCharCode(65 + oi)}. ${opt}${
                f.stickerType === 'quiz' && oi === f.correctOptionIndex ? '  [CORRECT ANSWER]' : ''
              }`
          ),
          '',
        ]
          .filter((l): l is string => l !== null)
          .join('\n')
    ),
    '--- SUGGESTED CAPTION & HASHTAGS ---',
    item.caption || '',
    item.hashtags || '',
  ];
  zip.file('story-sticker-instructions.txt', guideLines.join('\n'));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `qazaqsha-${slug}-stories.zip`);
}

export function drawAnimationFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  item: SocialStudioItem,
  slide: StudioSlide,
  animConfig: StudioAnimationConfig,
  progress: number // 0..1
) {
  const theme = getThemeSpec(item.designTheme);
  const darkSurface = isDarkColor(theme.surface) || theme.id === 'dark_premium' || theme.id === 'cinematic_photography';
  const hdrDark = isDarkColor(theme.headerBg);

  // Background honors full theme palette
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  // Header
  const headerH = Math.round(H * 0.16);
  ctx.fillStyle = theme.headerBg;
  ctx.fillRect(0, 0, W, headerH);
  ctx.fillStyle = theme.gold;
  ctx.fillRect(0, headerH, W, 5);

  // Drifting Kazakh ornament
  const driftOffset =
    animConfig.bgMotion === 'ornament_drift'
      ? Math.sin(progress * Math.PI * 2) * 28
      : 0;
  drawKazakhDiamondStrip(
    ctx,
    40 + driftOffset,
    W - 40,
    headerH * 0.5,
    Math.round(W * 0.016),
    colorWithAlpha(theme.gold, 0.34)
  );

  // Branded logo emblem + wordmark in header
  const animLogo = ensureLogoElement();
  const animBadgeX = Math.round(W * 0.06);
  const animBadgeW = Math.round(W * 0.068);
  const animBadgeH = Math.round(W * 0.05);
  const animBadgeY = Math.round((headerH - animBadgeH) / 2);
  ctx.save();
  ctx.fillStyle = hdrDark ? 'rgba(255,255,255,0.10)' : colorWithAlpha(theme.accent, 0.08);
  ctx.strokeStyle = colorWithAlpha(theme.gold, 0.65);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(animBadgeX, animBadgeY, animBadgeW, animBadgeH, Math.round(W * 0.012));
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  let animTextX = animBadgeX + animBadgeW + Math.round(W * 0.016);
  if (animLogo) {
    drawLogoImageContainedSync(
      ctx,
      animLogo,
      animBadgeX,
      animBadgeY,
      animBadgeW,
      animBadgeH,
      Math.round(W * 0.009),
      hdrDark ? '#FFFFFF' : theme.accent
    );
  } else {
    animTextX = animBadgeX + animBadgeW + Math.round(W * 0.014);
    ctx.fillStyle = hdrDark ? theme.gold : theme.accent;
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(W * 0.028)}px "Fraunces", Georgia, serif`;
    ctx.fillText('Q', animBadgeX + animBadgeW / 2, animBadgeY + animBadgeH * 0.68);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = hdrDark ? '#FFFFFF' : theme.headerText;
  ctx.font = `800 ${Math.round(W * 0.04)}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`;
  ctx.fillText('Qazaqsha', animTextX, Math.round(headerH * 0.6));
  ctx.textAlign = 'right';
  ctx.fillStyle = hdrDark ? theme.gold : theme.accent;
  ctx.font = `700 ${Math.round(W * 0.023)}px "IBM Plex Mono", monospace`;
  ctx.fillText('@kz.qazaqsha', Math.round(W * 0.94), Math.round(headerH * 0.6));
  ctx.textAlign = 'left';

  // Main Card
  const cardPad = Math.round(W * 0.065);
  const cardY = headerH + Math.round(H * 0.05);
  const cardH = H - cardY - Math.round(H * 0.09);
  ctx.fillStyle = darkSurface ? theme.surface : '#FFFFFF';
  ctx.strokeStyle = darkSurface ? colorWithAlpha(theme.gold, 0.65) : theme.border;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cardPad, cardY, W - cardPad * 2, cardH, 24);
  ctx.fill();
  ctx.stroke();

  const innerX = cardPad + Math.round(W * 0.058);
  const innerW = W - innerX * 2;
  let y = cardY + Math.round(H * 0.095);

  // Fade / slide calculation
  const ease = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const pTitle = ease(progress / 0.28);
  const pKz = ease((progress - 0.12) / 0.35);
  const pTr = ease((progress - 0.32) / 0.28);
  const pEn = ease((progress - 0.48) / 0.3);

  ctx.save();
  ctx.globalAlpha = pTitle;
  ctx.fillStyle = darkSurface ? theme.gold : theme.accent;
  ctx.font = theme.serifHeadline
    ? `700 ${Math.round(W * 0.032)}px "Fraunces", Georgia, serif`
    : `800 ${Math.round(W * 0.031)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(slide.headline || item.title, innerX, y - (1 - pTitle) * 18);
  ctx.restore();

  y += Math.round(H * 0.11);

  // Word-by-word or full Kazakh script with optional special-letter gold highlight
  const kzWords = (slide.kazakh || 'Сәлем!').split(/\s+/).filter(Boolean);
  const fullKz = slide.kazakh || 'Сәлем!';
  const revealedWords =
    animConfig.preset === 'word_reveal' || animConfig.textReveal === 'typewriter'
      ? kzWords.slice(0, Math.max(1, Math.ceil(pKz * kzWords.length))).join(' ')
      : fullKz;

  ctx.save();
  ctx.globalAlpha = Math.max(0.15, pKz);
  const slideOffsetY = animConfig.textReveal === 'slide_up' ? (1 - pKz) * 26 : 0;
  const kzFontSize = Math.round(
    W * (fullKz.length > 22 ? 0.062 : fullKz.length > 12 ? 0.078 : 0.095)
  );
  ctx.font = theme.serifHeadline
    ? `700 ${kzFontSize}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`
    : `800 ${kzFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

  const lines = wrapCanvasText(ctx, revealedWords, innerW);
  const highlightChars = new Set(
    (animConfig.highlightKazakhLetters || 'ӘҒҚҢӨҰҮҺІәғқңөұүһі').split('')
  );

  for (const line of lines.slice(0, 2)) {
    if (animConfig.preset === 'vowel_highlight') {
      let cx = innerX;
      for (const ch of line) {
        ctx.fillStyle = highlightChars.has(ch)
          ? theme.gold
          : darkSurface
          ? '#FFFFFF'
          : theme.textPrimary;
        ctx.fillText(ch, cx, y + slideOffsetY);
        cx += ctx.measureText(ch).width;
      }
    } else {
      ctx.fillStyle = darkSurface ? '#FFFFFF' : theme.textPrimary;
      ctx.fillText(line, innerX, y + slideOffsetY);
    }
    y += Math.round(kzFontSize * 1.18);
  }
  ctx.restore();

  // Pronunciation waveform visual when preset === 'waveform_pronunciation'
  if (animConfig.preset === 'waveform_pronunciation') {
    const bars = 24;
    const barGap = 4;
    const totalBarW = Math.min(innerW, bars * 14);
    const barW = totalBarW / bars - barGap;
    const waveY = y + 8;
    for (let b = 0; b < bars; b++) {
      const amp =
        0.35 +
        0.65 * Math.abs(Math.sin(progress * Math.PI * 6 + b * 0.45));
      const bh = Math.round(10 + amp * 34);
      ctx.fillStyle = b % 3 === 0 ? '#9B7845' : '#0D9488';
      ctx.beginPath();
      ctx.roundRect(innerX + b * (barW + barGap), waveY + (44 - bh) / 2, barW, bh, 3);
      ctx.fill();
    }
    y += 64;
  }

  // Transliteration
  ctx.save();
  ctx.globalAlpha = pTr;
  ctx.fillStyle = darkSurface ? '#5EEAD4' : '#0D9488';
  ctx.font = `600 ${Math.round(W * 0.032)}px "IBM Plex Mono", monospace`;
  ctx.fillText(slide.translit || '', innerX, y + 6);
  ctx.restore();

  y += Math.round(H * 0.065);
  ctx.fillStyle = darkSurface ? 'rgba(231,216,190,0.28)' : '#E2DDD0';
  ctx.fillRect(innerX, y, innerW, 2);
  y += Math.round(H * 0.065);

  // English meaning OR Quiz answer countdown highlight
  ctx.save();
  ctx.globalAlpha = pEn;
  if (animConfig.preset === 'quiz_countdown' && item.quizData?.options?.length) {
    const revealAnswer = progress >= 0.65;
    ctx.fillStyle = darkSurface ? '#FFFFFF' : '#0F2447';
    ctx.font = `700 ${Math.round(W * 0.028)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const qLines = wrapCanvasText(ctx, item.quizData.question, innerW);
    for (const ql of qLines.slice(0, 2)) {
      ctx.fillText(ql, innerX, y);
      y += Math.round(W * 0.036);
    }
    y += 10;
    const opts = item.quizData.options.slice(0, 3);
    for (let i = 0; i < opts.length; i++) {
      const isCorrect = i === item.quizData.correctIndex;
      ctx.fillStyle = revealAnswer && isCorrect ? '#173F35' : '#F5F5F0';
      ctx.beginPath();
      ctx.roundRect(innerX, y - 22, innerW, 34, 8);
      ctx.fill();
      ctx.fillStyle = revealAnswer && isCorrect ? '#FFFFFF' : '#173F35';
      ctx.font = `600 ${Math.round(W * 0.024)}px "DM Sans", system-ui, sans-serif`;
      ctx.fillText(`${String.fromCharCode(65 + i)}) ${opts[i].slice(0, 44)}`, innerX + 12, y);
      y += 42;
    }
  } else {
    ctx.fillStyle = darkSurface ? '#FFFFFF' : '#0F2447';
    ctx.font = `700 ${Math.round(W * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const enLines = wrapCanvasText(ctx, slide.english || item.hook, innerW);
    for (const el of enLines.slice(0, 2)) {
      ctx.fillText(el, innerX, y);
      y += Math.round(W * 0.046);
    }
    y += 8;
    ctx.fillStyle = darkSurface ? '#CBD8D2' : '#475569';
    ctx.font = `500 ${Math.round(W * 0.026)}px "DM Sans", system-ui, sans-serif`;
    const bodyLines = wrapCanvasText(ctx, slide.body || item.cta, innerW);
    for (const bl of bodyLines.slice(0, 3)) {
      if (y > cardY + cardH - 18) break;
      ctx.fillText(bl, innerX, y);
      y += Math.round(W * 0.036);
    }
  }
  ctx.restore();

  // Bottom card bar + progress bar
  ctx.fillStyle = darkSurface ? '#E7D8BE' : '#173F35';
  ctx.font = `700 ${Math.round(W * 0.024)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('@kz.qazaqsha', cardPad, H - 36);
  ctx.textAlign = 'right';
  ctx.fillStyle = darkSurface ? '#CBD8D2' : '#9B7845';
  ctx.fillText('qazaqsha.ai.studio', W - cardPad, H - 36);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(155, 120, 69, 0.2)';
  ctx.fillRect(cardPad, H - 22, W - cardPad * 2, 6);
  ctx.fillStyle = '#9B7845';
  ctx.fillRect(cardPad, H - 22, Math.round((W - cardPad * 2) * progress), 6);
}

export async function exportAnimationGif(
  item: SocialStudioItem,
  slideIdx = 0
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const W = 540;
  const H = 540;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D unavailable for GIF encoding.');

  const animConfig = item.animationConfig;
  const durationSec = Math.max(2, Math.min(8, animConfig.durationSec || 4));
  const fps = 12;
  const totalFrames = Math.max(16, Math.round(durationSec * fps));
  const delayMs = Math.round(1000 / fps);
  const slide = item.slides[slideIdx] || item.slides[0] || {
    id: 's1',
    headline: item.title,
    kazakh: 'Сәлем!',
    translit: 'sah-LEM',
    english: item.hook,
    body: item.cta,
  };

  const gif = GIFEncoder();

  for (let f = 0; f < totalFrames; f++) {
    const progress = f / Math.max(1, totalFrames - 1);
    drawAnimationFrameToCanvas(ctx, W, H, item, slide, animConfig, progress);
    const { data } = ctx.getImageData(0, 0, W, H);
    const palette = quantize(data, 128);
    const index = applyPalette(data, palette);
    gif.writeFrame(index, W, H, {
      palette,
      delay: f === totalFrames - 1 ? delayMs * 5 : delayMs,
    });
  }

  gif.finish();
  return new Blob([Uint8Array.from(gif.bytes())], { type: 'image/gif' });
}

export async function loadReelSceneBackdrop(
  scene: StudioReelScene,
  item: SocialStudioItem,
  targetW = 1080,
  targetH = 1920
): Promise<HTMLImageElement | null> {
  const raw = scene.backgroundImageUrl || (scene.theme === 'heritage_photo' ? item.backgroundAssetUrl : '');
  if (!raw) return null;
  return loadCanvasImageForSize(raw, targetW, targetH);
}

export function drawReelSceneFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  item: SocialStudioItem,
  scene: StudioReelScene,
  sceneIdx: number,
  totalScenes: number,
  localProgress: number,
  options?: {
    backdropImage?: HTMLImageElement | null;
    showSafeZone?: boolean;
  }
) {
  const s = W / 720; // Proportional scale for 540×960, 720×1280, and 1080×1920
  const theme = getReelThemePreset(scene.theme);
  const layout = scene.layout || 'editorial_card';
  const clampedP = Math.max(0, Math.min(1, localProgress));

  // Base gradient background
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow orbs for depth
  ctx.save();
  const glowA = ctx.createRadialGradient(W * 0.82, H * 0.14, 10 * s, W * 0.82, H * 0.14, 340 * s);
  glowA.addColorStop(0, theme.isLight ? 'rgba(155, 120, 69, 0.14)' : 'rgba(196, 160, 99, 0.16)');
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Optional Brand Asset backdrop photo (preserves original ratio when imageFit === 'contain')
  const bgImg = options?.backdropImage || null;
  if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
    ctx.save();
    const fit = scene.imageFit || 'cover';
    const zoomDrift = fit === 'cover' ? 1.0 + clampedP * 0.045 : 1.0;
    if (fit === 'contain') {
      const ratio = Math.min((W - 48 * s) / bgImg.naturalWidth, (H - 180 * s) / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * ratio;
      const dh = bgImg.naturalHeight * ratio;
      ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2 - 20 * s, dw, dh);
    } else {
      const ratio = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight) * zoomDrift;
      const dw = bgImg.naturalWidth * ratio;
      const dh = bgImg.naturalHeight * ratio;
      ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    const dim = Math.max(0.18, Math.min(0.88, (scene.imageDim ?? 56) / 100));
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, `rgba(9, 22, 18, ${Math.min(0.92, dim * 0.9)})`);
    scrim.addColorStop(0.5, `rgba(9, 22, 18, ${dim * 0.72})`);
    scrim.addColorStop(1, `rgba(9, 22, 18, ${Math.min(0.95, dim * 1.12)})`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Subtle double Kazakh editorial frame border
  ctx.save();
  ctx.strokeStyle = bgImg ? 'rgba(231, 216, 190, 0.28)' : theme.accentSoft;
  ctx.lineWidth = Math.max(1.5, 1.5 * s);
  ctx.beginPath();
  ctx.roundRect(24 * s, 26 * s, W - 48 * s, H - 52 * s, 26 * s);
  ctx.stroke();
  ctx.restore();

  // Segmented Instagram Reels Top Progress Bars
  const segGap = 6 * s;
  const segTotalW = W - 96 * s;
  const segCount = Math.max(1, totalScenes);
  const segW = (segTotalW - segGap * (segCount - 1)) / segCount;
  const segY = 50 * s;
  for (let i = 0; i < segCount; i++) {
    const sx = 48 * s + i * (segW + segGap);
    ctx.fillStyle = bgImg || !theme.isLight ? 'rgba(255,255,255,0.22)' : 'rgba(23,63,53,0.16)';
    ctx.beginPath();
    ctx.roundRect(sx, segY, segW, 4.5 * s, 3 * s);
    ctx.fill();
    const fillRatio = i < sceneIdx ? 1 : i === sceneIdx ? clampedP : 0;
    if (fillRatio > 0) {
      ctx.fillStyle = bgImg ? '#E7D8BE' : theme.accent;
      ctx.beginPath();
      ctx.roundRect(sx, segY, Math.max(4 * s, segW * fillRatio), 4.5 * s, 3 * s);
      ctx.fill();
    }
  }

  // Header brand lockup with real Qazaqsha wave logo (left + right safe from IG edges)
  const useLightText = Boolean(bgImg) || !theme.isLight;
  const reelLogo = ensureLogoElement();
  const reelBoxX = 48 * s;
  const reelBoxY = 72 * s;
  const reelBoxW = 56 * s;
  const reelBoxH = 44 * s;
  ctx.save();
  ctx.fillStyle = useLightText ? 'rgba(255,255,255,0.12)' : 'rgba(23,63,53,0.08)';
  ctx.strokeStyle = useLightText ? 'rgba(231,216,190,0.68)' : theme.accent;
  ctx.lineWidth = Math.max(1.5, 1.5 * s);
  ctx.beginPath();
  ctx.roundRect(reelBoxX, reelBoxY, reelBoxW, reelBoxH, 10 * s);
  ctx.fill();
  ctx.stroke();
  if (reelLogo) {
    drawLogoImageContainedSync(
      ctx,
      reelLogo,
      reelBoxX,
      reelBoxY,
      reelBoxW,
      reelBoxH,
      7 * s,
      useLightText ? '#FFFFFF' : theme.accent
    );
  } else {
    ctx.fillStyle = useLightText ? '#E7D8BE' : theme.accent;
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(24 * s)}px "Fraunces", Georgia, serif`;
    ctx.fillText('Q', reelBoxX + reelBoxW / 2, 103 * s);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  ctx.fillStyle = useLightText ? '#FFFFFF' : theme.headerText;
  ctx.font = `800 ${Math.round(31 * s)}px "Fraunces", "Plus Jakarta Sans", Georgia, serif`;
  ctx.fillText('Qazaqsha', 116 * s, 105 * s);

  ctx.textAlign = 'right';
  ctx.fillStyle = useLightText ? '#E7D8BE' : theme.headerSub;
  ctx.font = `700 ${Math.round(15 * s)}px "IBM Plex Mono", monospace`;
  ctx.fillText(`REEL ${String(sceneIdx + 1).padStart(2, '0')}/${String(totalScenes).padStart(2, '0')} · ${scene.durationSec || 4}S`, W - 48 * s, 103 * s);
  ctx.textAlign = 'left';

  drawKazakhDiamondStrip(
    ctx,
    48 * s,
    W - 48 * s,
    136 * s,
    11 * s,
    useLightText ? 'rgba(231, 216, 190, 0.30)' : theme.accentSoft
  );

  // Real transitions: cut (instant), fade, slide, zoom
  const transDur = scene.transition === 'cut' ? 0.001 : 0.24;
  const rawT = Math.min(1, clampedP / transDur);
  const ease = scene.transition === 'cut' ? 1 : 1 - Math.pow(1 - rawT, 3);
  const alpha = scene.transition === 'cut' ? 1 : Math.min(1, 0.15 + ease * 0.85);
  const slideShift = scene.transition === 'slide' ? (1 - ease) * 48 * s : 0;
  const zoomScale = scene.transition === 'zoom' ? 0.92 + ease * 0.08 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, H * 0.46);
  ctx.scale(zoomScale, zoomScale);
  ctx.translate(-W / 2, -H * 0.46 + slideShift);

  // Optional crisp accent eyebrow tag
  const accentLabel = (scene.accentTag || scene.title || '').trim().toUpperCase();
  if (accentLabel) {
    ctx.font = `700 ${Math.round(14 * s)}px "IBM Plex Mono", monospace`;
    const tagText = accentLabel.slice(0, 28);
    const tagW = Math.min(W - 96 * s, ctx.measureText(tagText).width + 32 * s);
    ctx.fillStyle = useLightText ? 'rgba(196, 160, 99, 0.20)' : 'rgba(23, 63, 53, 0.10)';
    ctx.strokeStyle = useLightText ? 'rgba(231, 216, 190, 0.55)' : 'rgba(155, 120, 69, 0.55)';
    ctx.lineWidth = Math.max(1.2, 1.4 * s);
    ctx.beginPath();
    ctx.roundRect(48 * s, 174 * s, tagW, 34 * s, 17 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = useLightText ? '#E7D8BE' : theme.primaryText;
    ctx.fillText(tagText, 64 * s, 196 * s);
  }

  // Scene Title
  ctx.fillStyle = useLightText ? '#E7D8BE' : theme.accent;
  ctx.font = `700 ${Math.round(22 * s)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(scene.title || `Scene ${sceneIdx + 1}`, 48 * s, 250 * s);

  const cardX = 48 * s;
  const cardW = W - 96 * s;
  const cardY = 278 * s;
  const cardH = 602 * s;
  const kzText = scene.onScreenKazakh || 'Сәлем!';

  if (layout === 'bold_hook') {
    // High-impact hero opener built for first 3 seconds (no cramped box)
    const accentCardY = 300 * s;
    ctx.fillStyle = useLightText ? 'rgba(255,255,255,0.06)' : theme.cardBg;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = Math.max(2, 2.5 * s);
    ctx.beginPath();
    ctx.roundRect(cardX, accentCardY, cardW, 560 * s, 28 * s);
    ctx.fill();
    ctx.stroke();

    // Accent bar inside top edge
    ctx.fillStyle = theme.cardBorder;
    ctx.fillRect(cardX + 36 * s, accentCardY + 38 * s, 68 * s, 6 * s);

    let hy = accentCardY + 135 * s;
    const hSize = kzText.length > 18 ? 50 * s : 66 * s;
    ctx.fillStyle = useLightText ? '#FFFFFF' : theme.primaryText;
    ctx.font = `800 ${Math.round(hSize)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const hLines = wrapCanvasText(ctx, kzText, cardW - 76 * s);
    for (const l of hLines.slice(0, 3)) {
      ctx.fillText(l, cardX + 38 * s, hy);
      hy += hSize * 1.15;
    }

    if (scene.translit) {
      ctx.fillStyle = useLightText ? '#E7D8BE' : theme.accent;
      ctx.font = `700 ${Math.round(21 * s)}px "IBM Plex Mono", monospace`;
      const trLines = wrapCanvasText(ctx, scene.translit, cardW - 76 * s);
      for (const tl of trLines.slice(0, 2)) {
        ctx.fillText(tl, cardX + 38 * s, hy + 14 * s);
        hy += 30 * s;
      }
      hy += 22 * s;
    }

    ctx.fillStyle = useLightText ? 'rgba(231, 216, 190, 0.35)' : theme.stripBorder;
    ctx.fillRect(cardX + 38 * s, hy + 6 * s, cardW - 76 * s, 2 * s);
    hy += 50 * s;

    ctx.fillStyle = useLightText ? '#DCE7E0' : theme.secondaryText;
    ctx.font = `600 ${Math.round(28 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const enLines = wrapCanvasText(ctx, scene.subtitleEn, cardW - 76 * s);
    for (const el of enLines.slice(0, 3)) {
      ctx.fillText(el, cardX + 38 * s, hy);
      hy += 38 * s;
    }
  } else if (layout === 'split_compare') {
    // Say This / Not That — Formal vs Casual stacked comparison cards
    const badText = scene.compareBad?.trim() || 'Сәлем (casual)';
    const goodText = scene.compareGood?.trim() || kzText;
    const panelH = 210 * s;

    // Top panel (Contrast / Casual / Mistake)
    ctx.fillStyle = theme.cardBg;
    ctx.strokeStyle = 'rgba(190, 75, 75, 0.45)';
    ctx.lineWidth = Math.max(2, 2.5 * s);
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, panelH, 24 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B91C1C';
    ctx.font = `700 ${Math.round(14 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText('COMPARE · OPTION A', cardX + 32 * s, cardY + 44 * s);

    ctx.fillStyle = theme.primaryText;
    ctx.font = `800 ${Math.round(32 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const badLines = wrapCanvasText(ctx, badText, cardW - 64 * s);
    let by = cardY + 102 * s;
    for (const bl of badLines.slice(0, 2)) {
      ctx.fillText(bl, cardX + 32 * s, by);
      by += 40 * s;
    }

    // Center gold divider badge
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 42 * s, cardY + panelH - 18 * s, 84 * s, 36 * s, 18 * s);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(15 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText('VS', W / 2, cardY + panelH + 6 * s);
    ctx.textAlign = 'left';

    // Bottom panel (Preferred / Polite / Natural)
    const gY = cardY + panelH + 26 * s;
    ctx.fillStyle = theme.cardBg;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = Math.max(2.5, 3 * s);
    ctx.beginPath();
    ctx.roundRect(cardX, gY, cardW, panelH + 14 * s, 24 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0D9488';
    ctx.font = `700 ${Math.round(14 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText('USE THIS · OPTION B', cardX + 32 * s, gY + 46 * s);

    ctx.fillStyle = theme.primaryText;
    ctx.font = `800 ${Math.round(34 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const goodLines = wrapCanvasText(ctx, goodText, cardW - 64 * s);
    let gy = gY + 104 * s;
    for (const gl of goodLines.slice(0, 2)) {
      ctx.fillText(gl, cardX + 32 * s, gy);
      gy += 42 * s;
    }

    if (scene.translit) {
      ctx.fillStyle = theme.accent;
      ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
      ctx.fillText(scene.translit.slice(0, 42), cardX + 32 * s, gY + panelH - 12 * s);
    }

    // Bottom takeaway line
    ctx.fillStyle = useLightText ? '#E7D8BE' : theme.secondaryText;
    ctx.font = `700 ${Math.round(23 * s)}px "DM Sans", system-ui, sans-serif`;
    const subLines = wrapCanvasText(ctx, scene.subtitleEn, cardW - 12 * s);
    let sy = gY + panelH + 62 * s;
    for (const sl of subLines.slice(0, 2)) {
      ctx.fillText(sl, cardX + 6 * s, sy);
      sy += 30 * s;
    }
  } else if (layout === 'dialogue_bubble') {
    // Two-speaker conversation bubbles
    const lineA = scene.speakerA?.trim() || 'Speaker A · Сәлеметсіз бе!';
    const lineB = scene.speakerB?.trim() || `You · ${kzText}`;

    const drawBubble = (bx: number, by: number, bw: number, text: string, tag: string, isRight: boolean) => {
      const parts = text.split('·');
      const speakerLabel = parts.length > 1 ? parts[0].trim().toUpperCase() : tag;
      const bodyText = parts.length > 1 ? parts.slice(1).join('·').trim() : text;
      ctx.font = `700 ${Math.round(26 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const lines = wrapCanvasText(ctx, bodyText, bw - 56 * s).slice(0, 3);
      const bh = Math.max(150 * s, 84 * s + lines.length * 36 * s);

      ctx.fillStyle = isRight ? '#173F35' : theme.cardBg;
      ctx.strokeStyle = isRight ? '#C4A063' : theme.cardBorder;
      ctx.lineWidth = Math.max(2, 2.5 * s);
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 24 * s);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isRight ? '#E7D8BE' : theme.accent;
      ctx.font = `700 ${Math.round(13 * s)}px "IBM Plex Mono", monospace`;
      ctx.fillText(speakerLabel, bx + 28 * s, by + 38 * s);

      ctx.fillStyle = isRight ? '#FFFFFF' : theme.primaryText;
      ctx.font = `700 ${Math.round(26 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      let ty = by + 84 * s;
      for (const l of lines) {
        ctx.fillText(l, bx + 28 * s, ty);
        ty += 36 * s;
      }
      return bh;
    };

    const hA = drawBubble(cardX, cardY + 12 * s, cardW - 54 * s, lineA, 'SPEAKER A', false);
    const hB = drawBubble(cardX + 54 * s, cardY + hA + 42 * s, cardW - 54 * s, lineB, 'YOU', true);

    const metaY = Math.min(cardY + cardH - 12 * s, cardY + hA + hB + 92 * s);
    ctx.fillStyle = useLightText ? 'rgba(255,255,255,0.10)' : 'rgba(23,63,53,0.06)';
    ctx.strokeStyle = useLightText ? 'rgba(231,216,190,0.35)' : theme.stripBorder;
    ctx.lineWidth = Math.max(1.2, 1.5 * s);
    ctx.beginPath();
    ctx.roundRect(cardX, metaY, cardW, 108 * s, 18 * s);
    ctx.fill();
    ctx.stroke();

    if (scene.translit) {
      ctx.fillStyle = useLightText ? '#E7D8BE' : theme.accent;
      ctx.font = `600 ${Math.round(18 * s)}px "IBM Plex Mono", monospace`;
      ctx.fillText(scene.translit.slice(0, 44), cardX + 24 * s, metaY + 40 * s);
    }
    ctx.fillStyle = useLightText ? '#FFFFFF' : theme.primaryText;
    ctx.font = `700 ${Math.round(22 * s)}px "DM Sans", system-ui, sans-serif`;
    const mEn = wrapCanvasText(ctx, scene.subtitleEn, cardW - 48 * s);
    ctx.fillText(mEn[0] || '', cardX + 24 * s, metaY + 78 * s);
  } else {
    // Default signature editorial_card layout
    ctx.fillStyle = theme.cardBg;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = Math.max(2.5, 3 * s);
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 26 * s);
    ctx.fill();
    ctx.stroke();

    let y = cardY + 96 * s;
    ctx.fillStyle = theme.primaryText;
    const kzSize = kzText.length > 22 ? 40 * s : 52 * s;
    ctx.font = `800 ${Math.round(kzSize)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const kzLines = wrapCanvasText(ctx, kzText, cardW - 76 * s);
    for (const l of kzLines.slice(0, 3)) {
      ctx.fillText(l, cardX + 38 * s, y);
      y += kzSize * 1.18;
    }

    if (scene.translit) {
      ctx.fillStyle = theme.id === 'minimal_editorial' ? '#E7D8BE' : '#0D9488';
      ctx.font = `600 ${Math.round(21 * s)}px "IBM Plex Mono", monospace`;
      const trLines = wrapCanvasText(ctx, scene.translit, cardW - 76 * s);
      for (const tl of trLines.slice(0, 2)) {
        ctx.fillText(tl, cardX + 38 * s, y + 8 * s);
        y += 30 * s;
      }
      y += 22 * s;
    }

    ctx.fillStyle = theme.stripBorder;
    ctx.fillRect(cardX + 38 * s, y + 4 * s, cardW - 76 * s, 2 * s);
    y += 46 * s;

    ctx.fillStyle = theme.secondaryText;
    ctx.font = `700 ${Math.round(27 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const enLines = wrapCanvasText(ctx, scene.subtitleEn, cardW - 76 * s);
    for (const el of enLines.slice(0, 3)) {
      ctx.fillText(el, cardX + 38 * s, y);
      y += 36 * s;
    }

    if (scene.showStudyStrip !== false) {
      const reelInsight = buildSlideStudyInsight(
        {
          id: scene.id,
          headline: scene.title,
          kazakh: kzText,
          translit: scene.translit,
          english: scene.subtitleEn,
          body: scene.visualCue,
        },
        item
      );
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 26 * s);
      ctx.clip();
      const rStripY = cardY + cardH - 148 * s;
      ctx.fillStyle = theme.stripBg;
      ctx.fillRect(cardX, rStripY, cardW, 148 * s);
      ctx.fillStyle = theme.stripBorder;
      ctx.fillRect(cardX, rStripY, cardW, 2 * s);
      ctx.fillStyle = theme.accent;
      ctx.font = `700 ${Math.round(14 * s)}px "IBM Plex Mono", monospace`;
      ctx.fillText(reelInsight.label, cardX + 38 * s, rStripY + 38 * s);
      ctx.fillStyle = theme.primaryText;
      ctx.font = `600 ${Math.round(18 * s)}px "DM Sans", system-ui, sans-serif`;
      const rInsLines = wrapCanvasText(ctx, reelInsight.text, cardW - 76 * s);
      let riy = rStripY + 72 * s;
      for (const l of rInsLines.slice(0, 2)) {
        ctx.fillText(l, cardX + 38 * s, riy);
        riy += 26 * s;
      }
      ctx.restore();
    }
  }

  // Captions / Voiceover subtitle bar sitting cleanly inside Reels safe area
  const cleanCaption = stripStageDirectionsForCaption(scene.voiceoverText || '');
  const subStyle = scene.subtitleStyle || 'cinema_bar';
  const subPos = scene.subtitlePosition || 'bottom';
  const subScale = scene.subtitleScale === 'sm' ? 0.86 : scene.subtitleScale === 'lg' ? 1.15 : 1;
  if (cleanCaption && subStyle !== 'hidden') {
    const emphasisSet = new Set(
      String(scene.emphasisWords || '')
        .split(/[,;]+/)
        .map((w) => w.trim().toLowerCase().replace(/^["'«»“”]+|["'«»“”.,!?]+$/g, ''))
        .filter((w) => w.length >= 2)
    );
    const voH = Math.round(148 * s * (subScale > 1 ? 1.08 : 1));
    const voY =
      subPos === 'top'
        ? 198 * s
        : subPos === 'middle'
        ? Math.round((H - voH) / 2)
        : 928 * s;

    if (subStyle === 'word_pop') {
      // Viral Creator Kinetic Pop — shows punchy 2–3 word bursts centered big & bold
      const words = cleanCaption.split(/\s+/).filter(Boolean);
      const chunkSize = 3;
      const chunkCount = Math.max(1, Math.ceil(words.length / chunkSize));
      const chunkIdx = Math.min(chunkCount - 1, Math.floor(clampedP * chunkCount * 1.02));
      const chunkWords = words.slice(chunkIdx * chunkSize, chunkIdx * chunkSize + chunkSize);
      const localWordPos = (clampedP * chunkCount - chunkIdx) * chunkWords.length;
      const activeInChunk = Math.min(chunkWords.length - 1, Math.max(0, Math.floor(localWordPos)));

      const fontSize = Math.round(33 * s * subScale);
      const popCenterY = voY + voH * 0.56;
      ctx.save();
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const totalW = chunkWords.reduce((acc, w) => acc + ctx.measureText(w + ' ').width, 0) - ctx.measureText(' ').width;
      const pillPadX = 28 * s;
      const pillW = Math.min(cardW, totalW + pillPadX * 2);
      const pillH = fontSize * 1.85;
      const pillX = (W - pillW) / 2;
      ctx.fillStyle = 'rgba(11, 27, 22, 0.86)';
      ctx.strokeStyle = 'rgba(196, 160, 99, 0.7)';
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.beginPath();
      ctx.roundRect(pillX, popCenterY - pillH / 2, pillW, pillH, 20 * s);
      ctx.fill();
      ctx.stroke();

      let curX = (W - totalW) / 2;
      ctx.textBaseline = 'middle';
      chunkWords.forEach((word, idx) => {
        const cleanTok = word.toLowerCase().replace(/^["'«»“”]+|["'«»“”.,!?]+$/g, '');
        const isCurrent = idx === activeInChunk;
        const isEmph = emphasisSet.has(cleanTok);
        const ww = ctx.measureText(word).width;
        if (isCurrent) {
          ctx.save();
          ctx.translate(curX + ww / 2, popCenterY);
          const popScale = 1.09;
          ctx.scale(popScale, popScale);
          ctx.fillStyle = '#E7D8BE';
          ctx.shadowColor = 'rgba(196, 160, 99, 0.55)';
          ctx.shadowBlur = 14 * s;
          ctx.textAlign = 'center';
          ctx.fillText(word, 0, 0);
          ctx.restore();
        } else {
          ctx.textAlign = 'left';
          ctx.fillStyle = isEmph ? '#C4A063' : '#FFFFFF';
          ctx.fillText(word, curX, popCenterY);
        }
        curX += ctx.measureText(word + ' ').width;
      });
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
    } else if (subStyle === 'typewriter') {
      // Smooth editorial typewriter reveal with golden cursor bar
      ctx.fillStyle = theme.subtitleBarBg;
      ctx.strokeStyle = 'rgba(196, 160, 99, 0.38)';
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.beginPath();
      ctx.roundRect(cardX, voY, cardW, voH, 18 * s);
      ctx.fill();
      ctx.stroke();

      const charsToShow = Math.max(1, Math.min(cleanCaption.length, Math.ceil(cleanCaption.length * Math.min(1, clampedP * 1.12))));
      const visibleText = cleanCaption.slice(0, charsToShow);
      const fontSize = Math.round(20 * s * subScale);
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", "DM Sans", monospace`;
      const lines = wrapCanvasText(ctx, visibleText, cardW - 60 * s).slice(-3);
      let vy = voY + (lines.length === 1 ? voH * 0.56 : lines.length === 2 ? voH * 0.43 : 46 * s);
      lines.forEach((ln, li) => {
        ctx.fillStyle = theme.subtitleBarText;
        ctx.fillText(ln, cardX + 28 * s, vy);
        if (li === lines.length - 1 && charsToShow < cleanCaption.length) {
          const endX = cardX + 28 * s + ctx.measureText(ln).width + 4 * s;
          ctx.fillStyle = '#C4A063';
          ctx.fillRect(endX, vy - fontSize + 2 * s, 3.5 * s, fontSize + 4 * s);
        }
        vy += Math.round(30 * s * subScale);
      });
    } else if (subStyle === 'karaoke') {
      // Live active-word Heritage Gold highlight synced to playback progress
      ctx.fillStyle = theme.subtitleBarBg;
      ctx.strokeStyle = 'rgba(196, 160, 99, 0.45)';
      ctx.lineWidth = Math.max(1.2, 1.6 * s);
      ctx.beginPath();
      ctx.roundRect(cardX, voY, cardW, voH, 22 * s);
      ctx.fill();
      ctx.stroke();

      const words = cleanCaption.split(/\s+/).filter(Boolean);
      const activeWordIdx = Math.min(
        Math.max(0, words.length - 1),
        Math.floor(clampedP * words.length * 1.04)
      );
      const fontSize = Math.round(21 * s * subScale);
      ctx.font = `700 ${fontSize}px "DM Sans", system-ui, sans-serif`;
      const maxLineW = cardW - 56 * s;
      const lines: Array<Array<{ word: string; idx: number }>> = [[]];
      let lineW = 0;
      words.forEach((word, idx) => {
        const w = ctx.measureText(word + ' ').width;
        if (lines[lines.length - 1].length > 0 && lineW + w > maxLineW) {
          lines.push([]);
          lineW = 0;
        }
        lines[lines.length - 1].push({ word, idx });
        lineW += w;
      });
      // Center vertical window of up to 3 lines around activeWordIdx
      let activeLineIdx = lines.findIndex((ln) => ln.some((it) => it.idx === activeWordIdx));
      if (activeLineIdx < 0) activeLineIdx = 0;
      const startLine = Math.max(0, Math.min(lines.length - 3, activeLineIdx - 1));
      const shownLines = lines.slice(startLine, startLine + 3);
      const lineH = Math.round(32 * s * subScale);
      let vy = voY + (shownLines.length === 1 ? voH * 0.56 : shownLines.length === 2 ? voH * 0.42 : 46 * s);
      for (const lineItems of shownLines) {
        let curX = cardX + 28 * s;
        for (const itemWord of lineItems) {
          const cleanTok = itemWord.word.toLowerCase().replace(/^["'«»“”]+|["'«»“”.,!?]+$/g, '');
          const isCurrent = itemWord.idx === activeWordIdx;
          const isPast = itemWord.idx < activeWordIdx;
          const isEmph = emphasisSet.has(cleanTok);
          const ww = ctx.measureText(itemWord.word).width;
          if (isCurrent) {
            ctx.fillStyle = '#C4A063';
            ctx.beginPath();
            ctx.roundRect(curX - 5 * s, vy - fontSize + 2 * s, ww + 10 * s, fontSize + 10 * s, 7 * s);
            ctx.fill();
            ctx.fillStyle = '#0F2420';
          } else if (isEmph) {
            ctx.fillStyle = '#E7D8BE';
          } else if (isPast) {
            ctx.fillStyle = theme.subtitleBarText;
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.52)';
          }
          ctx.fillText(itemWord.word, curX, vy);
          curX += ctx.measureText(itemWord.word + ' ').width;
        }
        vy += lineH;
      }
    } else if (subStyle === 'floating') {
      // Airy borderless editorial captions with crisp subtle shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.78)';
      ctx.shadowBlur = 15 * s;
      ctx.shadowOffsetY = 3 * s;
      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.round(23 * s * subScale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const voLines = wrapCanvasText(ctx, cleanCaption, cardW - 36 * s);
      let vy = voY + 52 * s;
      for (const vl of voLines.slice(0, 3)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(vl, W / 2, vy);
        vy += Math.round(34 * s * subScale);
      }
      ctx.restore();
      ctx.textAlign = 'left';
    } else {
      // Signature Cinema Bar with Heritage Gold emphasis word highlighting
      ctx.fillStyle = theme.subtitleBarBg;
      ctx.beginPath();
      ctx.roundRect(cardX, voY, cardW, voH, 20 * s);
      ctx.fill();
      ctx.font = `600 ${Math.round(21 * s * subScale)}px "DM Sans", system-ui, sans-serif`;
      const voLines = wrapCanvasText(ctx, cleanCaption, cardW - 56 * s);
      let vy = voY + 46 * s;
      for (const vl of voLines.slice(0, 3)) {
        let curX = cardX + 28 * s;
        for (const w of vl.split(' ')) {
          const cleanTok = w.toLowerCase().replace(/^["'«»“”]+|["'«»“”.,!?]+$/g, '');
          ctx.fillStyle = emphasisSet.has(cleanTok) ? '#E7D8BE' : theme.subtitleBarText;
          ctx.fillText(w, curX, vy);
          curX += ctx.measureText(w + ' ').width;
        }
        vy += Math.round(30 * s * subScale);
      }
    }
  }

  ctx.restore();

  // Bottom handle & ornament line (above bottom safe area)
  drawKazakhDiamondStrip(
    ctx,
    48 * s,
    W - 48 * s,
    H - 134 * s,
    11 * s,
    useLightText ? 'rgba(231, 216, 190, 0.28)' : theme.accentSoft
  );

  ctx.fillStyle = useLightText ? '#FFFFFF' : theme.headerText;
  ctx.font = `700 ${Math.round(21 * s)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('@kz.qazaqsha', 48 * s, H - 84 * s);
  ctx.textAlign = 'right';
  ctx.fillStyle = useLightText ? '#E7D8BE' : theme.accent;
  ctx.font = `600 ${Math.round(18 * s)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('qazaqsha.ai.studio', W - 48 * s, H - 84 * s);
  ctx.textAlign = 'left';

  // Bottom playback progress bar
  ctx.fillStyle = useLightText ? 'rgba(255,255,255,0.20)' : 'rgba(23,63,53,0.16)';
  ctx.fillRect(48 * s, H - 56 * s, W - 96 * s, 7 * s);
  ctx.fillStyle = bgImg ? '#E7D8BE' : theme.cardBorder;
  ctx.fillRect(48 * s, H - 56 * s, Math.round((W - 96 * s) * clampedP), 7 * s);

  // Preview-only Instagram Reels Safe-Zone guide (never drawn during exports)
  if (options?.showSafeZone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.10)';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.setLineDash([8 * s, 6 * s]);

    // Right action rail (Like, Comment, Share, Save)
    ctx.fillRect(W - 108 * s, H * 0.44, 96 * s, H * 0.36);
    ctx.strokeRect(W - 108 * s, H * 0.44, 96 * s, H * 0.36);

    // Bottom IG caption + audio bar zone
    ctx.fillRect(16 * s, H - 220 * s, W - 32 * s, 198 * s);
    ctx.strokeRect(16 * s, H - 220 * s, W - 32 * s, 198 * s);

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.95)';
    ctx.font = `700 ${Math.round(13 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText('IG CAPTION / AUDIO ZONE', 28 * s, H - 196 * s);
    ctx.restore();
  }
}

export async function exportReelScenePng(
  item: SocialStudioItem,
  sceneIdx: number,
  options?: { width?: number; height?: number }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const scenes = item.reelScenes;
  const safeIdx = Math.max(0, Math.min(sceneIdx, scenes.length - 1));
  const scene = scenes[safeIdx];
  const W = options?.width || 1080;
  const H = options?.height || 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');
  const backdropImage = await loadReelSceneBackdrop(scene, item, W, H);
  drawReelSceneFrame(ctx, W, H, item, scene, safeIdx, scenes.length, 0.85, { backdropImage });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG export failed.'))),
      'image/png'
    );
  });
}

export async function exportReelScenesZip(item: SocialStudioItem): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder(`qazaqsha-reel-${item.id}`) || zip;
  for (let i = 0; i < item.reelScenes.length; i++) {
    const png = await exportReelScenePng(item, i, { width: 1080, height: 1920 });
    const slug = (item.reelScenes[i].title || `scene-${i + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    folder.file(`${String(i + 1).padStart(2, '0')}-${slug || 'scene'}.png`, png);
  }
  const scriptLines = item.reelScenes
    .map(
      (sc, idx) =>
        `SCENE ${idx + 1} (${sc.durationSec}s · ${sc.title})\nKazakh: ${sc.onScreenKazakh}\nTranslit: ${sc.translit}\nEnglish: ${sc.subtitleEn}\nVoiceover: ${sc.voiceoverText}\nVisual Cue: ${sc.visualCue}\n`
    )
    .join('\n---\n\n');
  folder.file('shooting-script.txt', scriptLines);
  return zip.generateAsync({ type: 'blob' });
}

export async function exportReelVideo(
  item: SocialStudioItem,
  audioBlob?: Blob | null,
  options?: { hd?: boolean }
): Promise<{ blob: Blob; ext: 'mp4' | 'webm'; mimeType: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support video MediaRecorder export. Use Scene PNG/ZIP export instead.');
  }
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const candidateTypes = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const supportedMime =
    candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  if (!supportedMime) {
    throw new Error('No supported video recording codec found in this browser.');
  }

  const isMp4 = supportedMime.startsWith('video/mp4');
  const W = options?.hd ? 1080 : 720;
  const H = options?.hd ? 1920 : 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  const scenes: StudioReelScene[] = item.reelScenes.length
    ? item.reelScenes
    : [
        {
          id: 'sc-1',
          title: item.title,
          durationSec: 4,
          visualCue: 'Centered Kazakh phrase card',
          onScreenKazakh: item.slides[0]?.kazakh || 'Сәлем!',
          translit: item.slides[0]?.translit || 'sah-LEM',
          subtitleEn: item.slides[0]?.english || item.hook,
          voiceoverText: item.hook,
          transition: 'fade',
        },
      ];

  const backdrops = await Promise.all(
    scenes.map((sc) => loadReelSceneBackdrop(sc, item, W, H))
  );

  const stream = canvas.captureStream(24);
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;

  if (audioBlob) {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AC();
      const dest = audioCtx.createMediaStreamDestination();
      const decoded = await audioCtx.decodeAudioData(await audioBlob.arrayBuffer());
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = decoded;
      audioSource.connect(dest);
      for (const track of dest.stream.getAudioTracks()) {
        stream.addTrack(track);
      }
    } catch {
      // Proceed silently with video-only track if audio decoding fails
    }
  }

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: supportedMime,
    videoBitsPerSecond: options?.hd ? 5_500_000 : 3_200_000,
  });
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: supportedMime }));
    };
  });

  recorder.start(200);
  if (audioSource) {
    try {
      audioSource.start();
    } catch {
      // Ignore start timing failure
    }
  }

  const fps = 24;
  const frameIntervalMs = Math.round(1000 / fps);
  for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
    const scene = scenes[sIdx];
    const frames = Math.max(24, Math.min(240, Math.round((scene.durationSec || 4) * fps)));
    for (let f = 0; f < frames; f++) {
      drawReelSceneFrame(
        ctx,
        W,
        H,
        item,
        scene,
        sIdx,
        scenes.length,
        f / Math.max(1, frames - 1),
        { backdropImage: backdrops[sIdx] }
      );
      await new Promise((r) => setTimeout(r, frameIntervalMs));
    }
  }

  recorder.stop();
  const blob = await stopPromise;
  if (audioCtx) {
    await audioCtx.close().catch(() => {});
  }
  return {
    blob,
    ext: isMp4 ? 'mp4' : 'webm',
    mimeType: supportedMime,
  };
}

function parseSvgLengthValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.endsWith('%')) return null;
  const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)(?:px|pt|pc|cm|mm|in)?$/i);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function extractSvgIntrinsicSize(
  svgText: string,
  fallbackWidth = 1080,
  fallbackHeight = 1080
): { width: number; height: number } {
  const openTag = svgText.match(/<svg\b([^>]*)>/i)?.[1] || '';
  const vbMatch = openTag.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  let rawW: number | null = null;
  let rawH: number | null = null;

  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      rawW = parts[2];
      rawH = parts[3];
    }
  }
  if (!rawW || !rawH) {
    const wAttr = openTag.match(/\bwidth\s*=\s*["']([^"']+)["']/i)?.[1];
    const hAttr = openTag.match(/\bheight\s*=\s*["']([^"']+)["']/i)?.[1];
    const parsedW = parseSvgLengthValue(wAttr);
    const parsedH = parseSvgLengthValue(hAttr);
    if (parsedW && parsedH) {
      rawW = parsedW;
      rawH = parsedH;
    }
  }
  const srcW = rawW || fallbackWidth;
  const srcH = rawH || fallbackHeight;
  const maxDim = Math.max(srcW, srcH);
  const scale = maxDim > 8000 ? 8000 / maxDim : 1;
  return {
    width: Math.max(1, Math.min(8000, Math.round(srcW * scale))),
    height: Math.max(1, Math.min(8000, Math.round(srcH * scale))),
  };
}

export type AssetOrientationKey = 'square' | 'portrait' | 'story' | 'landscape';

export function describeAssetRatio(
  width: number,
  height: number
): {
  orientation: AssetOrientationKey;
  orientationLabel: string;
  ratioText: string;
  shortLabel: string;
  numericRatio: number;
} {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const r = w / h;

  const presets: Array<{ ratio: number; text: string }> = [
    { ratio: 9 / 16, text: '9:16' },
    { ratio: 2 / 3, text: '2:3' },
    { ratio: 3 / 4, text: '3:4' },
    { ratio: 4 / 5, text: '4:5' },
    { ratio: 1, text: '1:1' },
    { ratio: 5 / 4, text: '5:4' },
    { ratio: 4 / 3, text: '4:3' },
    { ratio: 3 / 2, text: '3:2' },
    { ratio: 16 / 10, text: '16:10' },
    { ratio: 16 / 9, text: '16:9' },
    { ratio: 1.91, text: '1.91:1' },
    { ratio: 2, text: '2:1' },
    { ratio: 21 / 9, text: '21:9' },
    { ratio: 3, text: '3:1' },
  ];

  let ratioText = '';
  for (const preset of presets) {
    if (Math.abs(r - preset.ratio) / preset.ratio <= 0.045) {
      ratioText = preset.text;
      break;
    }
  }
  if (!ratioText) {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const iw = Math.round(w);
    const ih = Math.round(h);
    const d = gcd(iw, ih);
    const sw = iw / d;
    const sh = ih / d;
    ratioText =
      sw <= 20 && sh <= 20
        ? `${sw}:${sh}`
        : r >= 1
          ? `${r.toFixed(2).replace(/\.00$/, '')}:1`
          : `1:${(1 / r).toFixed(2).replace(/\.00$/, '')}`;
  }

  let orientation: AssetOrientationKey;
  let orientationLabel: string;
  if (r <= 0.65) {
    orientation = 'story';
    orientationLabel = 'Story / Tall';
  } else if (r <= 0.91) {
    orientation = 'portrait';
    orientationLabel = 'Portrait';
  } else if (r < 1.1) {
    orientation = 'square';
    orientationLabel = 'Square';
  } else {
    orientation = 'landscape';
    orientationLabel = 'Landscape';
  }

  const shortTag =
    orientation === 'story'
      ? 'Tall'
      : orientation === 'portrait'
        ? 'Portrait'
        : orientation === 'square'
          ? 'Square'
          : 'Wide';

  return {
    orientation,
    orientationLabel,
    ratioText,
    shortLabel: `${ratioText} ${shortTag}`,
    numericRatio: r,
  };
}

export async function compressImageFileForAssetLibrary(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  mimeType: string;
}> {
  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    if (text.length > 300_000) {
      throw new Error('SVG asset exceeds 300 KB limit.');
    }
    const intrinsic = extractSvgIntrinsicSize(text, 1080, 1080);
    return {
      dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(text)}`,
      width: intrinsic.width,
      height: intrinsic.height,
      mimeType: 'image/svg+xml',
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported image format.'));
      el.src = objectUrl;
    });
    const maxDim = 1440;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.drawImage(img, 0, 0, width, height);

    let mimeType = 'image/jpeg';
    let dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (dataUrl.length > 600_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }
    if (file.type === 'image/png' && dataUrl.length < 480_000) {
      const pngUrl = canvas.toDataURL('image/png');
      if (pngUrl.length < 520_000) {
        mimeType = 'image/png';
        dataUrl = pngUrl;
      }
    }
    if (dataUrl.length > 640_000) {
      throw new Error('Image is still too large after compression. Please choose a smaller image.');
    }
    return { dataUrl, width, height, mimeType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface InstagramRatioSpec {
  key: InstagramRatioKey;
  label: string;
  shortLabel: string;
  ratioText: string;
  width: number;
  height: number;
  studioFormat: SocialFormatKey;
}

export const INSTAGRAM_RATIO_LIST: InstagramRatioSpec[] = [
  {
    key: 'portrait',
    label: '4:5 Portrait Feed (1080×1350)',
    shortLabel: '4:5 Portrait',
    ratioText: '4:5',
    width: 1080,
    height: 1350,
    studioFormat: 'portrait',
  },
  {
    key: 'square',
    label: '1:1 Square Feed (1080×1080)',
    shortLabel: '1:1 Square',
    ratioText: '1:1',
    width: 1080,
    height: 1080,
    studioFormat: 'square',
  },
  {
    key: 'story',
    label: '9:16 Story & Reel (1080×1920)',
    shortLabel: '9:16 Story',
    ratioText: '9:16',
    width: 1080,
    height: 1920,
    studioFormat: 'story',
  },
  {
    key: 'landscape',
    label: '1.91:1 Landscape Feed (1080×566)',
    shortLabel: '1.91:1 Wide',
    ratioText: '1.91:1',
    width: 1080,
    height: 566,
    studioFormat: 'landscape',
  },
];

export const INSTAGRAM_RATIO_MAP: Record<Exclude<InstagramRatioKey, 'native'>, InstagramRatioSpec> = {
  portrait: INSTAGRAM_RATIO_LIST[0],
  square: INSTAGRAM_RATIO_LIST[1],
  story: INSTAGRAM_RATIO_LIST[2],
  landscape: INSTAGRAM_RATIO_LIST[3],
};

function decodeSvgDataUrl(dataUrl: string): string | null {
  const trimmed = String(dataUrl || '').trim();
  if (trimmed.startsWith('data:image/svg+xml;utf8,')) {
    try {
      return decodeURIComponent(trimmed.slice('data:image/svg+xml;utf8,'.length));
    } catch {
      return trimmed.slice('data:image/svg+xml;utf8,'.length);
    }
  }
  if (trimmed.startsWith('data:image/svg+xml;base64,')) {
    try {
      return atob(trimmed.slice('data:image/svg+xml;base64,'.length));
    } catch {
      return null;
    }
  }
  return null;
}

function parseSvgGradientMap(svgText: string): Map<string, { first: string; last: string }> {
  const map = new Map<string, { first: string; last: string }>();
  for (const m of svgText.matchAll(
    /<(?:linearGradient|radialGradient)\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:linearGradient|radialGradient)>/gi
  )) {
    const id = m[1];
    const body = m[2];
    const stops = Array.from(body.matchAll(/stop-color="(#[0-9a-fA-F]{3,8})"/gi)).map(
      (s) => s[1]
    );
    if (stops.length > 0) {
      map.set(id, { first: stops[0], last: stops[stops.length - 1] });
    }
  }
  return map;
}

function expandHex6(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function blendHexColors(baseHex: string, overlayHex: string, alpha: number): string {
  const [br, bg, bb] = expandHex6(baseHex);
  const [or, og, ob] = expandHex6(overlayHex);
  const a = Math.max(0, Math.min(1, alpha));
  const r = Math.round(br * (1 - a) + or * a);
  const g = Math.round(bg * (1 - a) + og * a);
  const b = Math.round(bb * (1 - a) + ob * a);
  return (
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

function resolveSvgFillColor(
  fillRaw: string,
  gradMap: Map<string, { first: string; last: string }>,
  edge: 'top' | 'bottom'
): string | null {
  const fill = (fillRaw || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(fill)) return fill;
  const urlM = fill.match(/^url\(#([^)]+)\)$/);
  if (urlM) {
    const g = gradMap.get(urlM[1]);
    if (g) return edge === 'top' ? g.first : g.last;
  }
  return null;
}

function spansBottomEdge(tagName: string, attrs: string, srcW: number, srcH: number): boolean {
  if (tagName === 'rect') {
    const xM = attrs.match(/\bx="(-?\d+(?:\.\d+)?)"/i);
    const yM = attrs.match(/\by="(-?\d+(?:\.\d+)?)"/i);
    const wM = attrs.match(/\bwidth="(\d+(?:\.\d+)?)"/i);
    const hM = attrs.match(/\bheight="(\d+(?:\.\d+)?)"/i);
    const x = xM ? Number(xM[1]) : 0;
    const y = yM ? Number(yM[1]) : 0;
    const w = wM ? Number(wM[1]) : 0;
    const h = hM ? Number(hM[1]) : 0;
    return x <= 25 && w >= srcW - 50 && y >= srcH * 0.45 && y + h >= srcH - 25;
  }
  const coordsText =
    tagName === 'path'
      ? attrs.match(/\bd="([^"]+)"/i)?.[1] || ''
      : attrs.match(/\bpoints="([^"]+)"/i)?.[1] || '';
  if (!coordsText) return false;
  const nums = coordsText.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
  let touchesBottomLeft = false;
  let touchesBottomRight = false;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const px = nums[i];
    const py = nums[i + 1];
    if (py >= srcH - 25) {
      if (px <= 25) touchesBottomLeft = true;
      if (px >= srcW - 25) touchesBottomRight = true;
    }
  }
  return touchesBottomLeft && touchesBottomRight;
}

function extractSvgAtmosphereColors(
  svgText: string,
  srcW = 1080,
  srcH = 1350
): {
  topColor: string;
  midColor: string;
  bottomColor: string;
  isFramedMat: boolean;
} {
  const gradMap = parseSvgGradientMap(svgText);
  const bodyNoDefs = svgText.replace(/<defs\b[\s\S]*?<\/defs>/gi, '');

  // Primary background element (usually first rect covering whole viewport)
  const firstRectMatch = bodyNoDefs.match(/<rect\b([^>]*)\/?>/i);
  const firstRectAttrs = firstRectMatch?.[1] || '';
  const firstRectFill = firstRectAttrs.match(/\bfill="([^"]+)"/i)?.[1] || '';
  const isSolidOuterRect = /^#[0-9a-fA-F]{3,8}$/.test(firstRectFill);

  const topColor = resolveSvgFillColor(firstRectFill, gradMap, 'top') || '#0E241E';
  const midColor = resolveSvgFillColor(firstRectFill, gradMap, 'bottom') || topColor;
  let bottomColor = midColor;
  let hasBottomGroundBand = false;

  // Painter's algorithm scan of full-width bottom-spanning rects/paths/polygons
  for (const m of bodyNoDefs.matchAll(/<(rect|path|polygon)\b([^>]*)>/gi)) {
    const tagName = m[1].toLowerCase();
    const attrs = m[2];
    const fillAttr = attrs.match(/\bfill="([^"]+)"/i)?.[1] || '';
    if (!fillAttr || fillAttr === 'none' || fillAttr === 'transparent') continue;
    const opacityAttr = attrs.match(/\bfill-opacity="([^"]+)"/i)?.[1];
    const alpha = opacityAttr !== undefined ? Number(opacityAttr) : 1;
    if (Number.isNaN(alpha) || alpha < 0.25) continue;

    if (!spansBottomEdge(tagName, attrs, srcW, srcH)) continue;

    const resolved = resolveSvgFillColor(fillAttr, gradMap, 'bottom');
    if (!resolved) continue;

    if (alpha >= 0.88) {
      bottomColor = resolved;
    } else {
      bottomColor = blendHexColors(bottomColor, resolved, alpha);
    }
    hasBottomGroundBand = true;
  }

  return {
    topColor,
    midColor,
    bottomColor,
    isFramedMat: isSolidOuterRect && !hasBottomGroundBand,
  };
}

export function adaptSvgTextToDimensions(
  svgText: string,
  targetWidth: number,
  targetHeight: number,
  fallbackW = 1080,
  fallbackH = 1350,
  preserveTransparency = false
): string {
  const clean = svgText.replace(/<\?xml[\s\S]*?\?>/gi, '').trim();
  const openTagMatch = clean.match(/^<svg\b([^>]*)>/i);
  const closeIdx = clean.lastIndexOf('</svg>');
  if (!openTagMatch || closeIdx === -1) return clean;

  const attrs = openTagMatch[1];
  const innerBody = clean.slice(openTagMatch[0].length, closeIdx);
  const vbMatch = attrs.match(/viewBox="([^"]+)"/i);
  let srcW = fallbackW;
  let srcH = fallbackH;
  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      srcW = parts[2];
      srcH = parts[3];
    }
  } else {
    const wMatch = attrs.match(/\bwidth="(\d+(?:\.\d+)?)"/i);
    const hMatch = attrs.match(/\bheight="(\d+(?:\.\d+)?)"/i);
    if (wMatch && Number(wMatch[1]) > 0) srcW = Number(wMatch[1]);
    if (hMatch && Number(hMatch[1]) > 0) srcH = Number(hMatch[1]);
  }

  // Exact or nearly identical aspect ratio: resize viewport directly
  if (Math.abs(srcW / srcH - targetWidth / targetHeight) < 0.025) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${srcW} ${srcH}">${innerBody}</svg>`;
  }

  const scale = Math.min(targetWidth / srcW, targetHeight / srcH);
  const drawW = Number((srcW * scale).toFixed(2));
  const drawH = Number((srcH * scale).toFixed(2));
  const offsetX = Number(((targetWidth - drawW) / 2).toFixed(2));
  const offsetY = Number(((targetHeight - drawH) / 2).toFixed(2));

  if (preserveTransparency) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}">
    <svg x="${offsetX}" y="${offsetY}" width="${drawW}" height="${drawH}" viewBox="0 0 ${srcW} ${srcH}" preserveAspectRatio="xMidYMid meet">
      ${innerBody}
    </svg>
  </svg>`;
  }

  const { topColor, midColor, bottomColor, isFramedMat } = extractSvgAtmosphereColors(
    clean,
    srcW,
    srcH
  );
  const isTallExtend = targetHeight / targetWidth > srcH / srcW;

  const bgLayer = isTallExtend
    ? `<rect width="${targetWidth}" height="${Math.ceil(targetHeight * 0.55)}" fill="${topColor}"/>
       <rect y="${Math.floor(targetHeight * 0.45)}" width="${targetWidth}" height="${Math.ceil(targetHeight * 0.55)}" fill="${bottomColor}"/>`
    : `<defs>
         <linearGradient id="igAdaptBg" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0%" stop-color="${topColor}"/>
           <stop offset="68%" stop-color="${midColor}"/>
           <stop offset="100%" stop-color="${bottomColor}"/>
         </linearGradient>
       </defs>
       <rect width="${targetWidth}" height="${targetHeight}" fill="url(#igAdaptBg)"/>`;

  const subtleBorder =
    !isTallExtend && !isFramedMat
      ? `<rect x="${offsetX}" y="${offsetY}" width="${drawW}" height="${drawH}" fill="none" stroke="#C4A063" stroke-opacity="0.34" stroke-width="2"/>`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}">
    ${bgLayer}
    <svg x="${offsetX}" y="${offsetY}" width="${drawW}" height="${drawH}" viewBox="0 0 ${srcW} ${srcH}" preserveAspectRatio="xMidYMid meet">
      ${innerBody}
    </svg>
    ${subtleBorder}
  </svg>`;
}

export function resolveRatioDimensions(
  asset: Pick<SocialStudioAsset, 'width' | 'height'>,
  ratioKey: InstagramRatioKey
): { width: number; height: number } {
  if (ratioKey === 'native') {
    const rawW = Math.max(1, Number(asset.width) || 1080);
    const rawH = Math.max(1, Number(asset.height) || 1080);
    return { width: Math.round(rawW), height: Math.round(rawH) };
  }
  const spec = INSTAGRAM_RATIO_MAP[ratioKey];
  return { width: spec.width, height: spec.height };
}

export function adaptAssetDataUrlToRatio(
  asset: Pick<SocialStudioAsset, 'dataUrl' | 'mimeType' | 'width' | 'height'> &
    Partial<Pick<SocialStudioAsset, 'category'>>,
  ratioKey: InstagramRatioKey,
  preserveTransparency?: boolean
): { dataUrl: string; width: number; height: number } {
  const dims = resolveRatioDimensions(asset, ratioKey);
  if (ratioKey === 'native' || !asset.mimeType.includes('svg')) {
    return { dataUrl: asset.dataUrl, width: dims.width, height: dims.height };
  }
  const svgText = decodeSvgDataUrl(asset.dataUrl);
  if (!svgText) {
    return { dataUrl: asset.dataUrl, width: dims.width, height: dims.height };
  }
  const isTransparentMark =
    preserveTransparency ?? (asset.category === 'logo' || asset.category === 'ornament');
  const adapted = adaptSvgTextToDimensions(
    svgText,
    dims.width,
    dims.height,
    asset.width || 1080,
    asset.height || 1350,
    isTransparentMark
  );
  return {
    dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(adapted)}`,
    width: dims.width,
    height: dims.height,
  };
}

export async function convertAssetUrlToPngBlob(
  assetUrl: string,
  targetWidth = 1080,
  targetHeight = 1080,
  fitMode: 'cover' | 'contain' = 'contain',
  options?: { preserveTransparency?: boolean; matteColor?: string }
): Promise<Blob> {
  const rawW = Math.max(1, Number(targetWidth) || 1080);
  const rawH = Math.max(1, Number(targetHeight) || 1080);
  // Scale proportionally so neither edge exceeds 2400px without distorting ratio
  const clampScale = Math.min(1, 2400 / Math.max(rawW, rawH));
  const w = Math.max(64, Math.round(rawW * clampScale));
  const h = Math.max(64, Math.round(rawH * clampScale));
  const preserveTransparency = Boolean(options?.preserveTransparency);

  const decodedSvg = decodeSvgDataUrl(assetUrl);
  const renderUrl = decodedSvg
    ? `data:image/svg+xml;utf8,${encodeURIComponent(
        adaptSvgTextToDimensions(decodedSvg, w, h, w, h, preserveTransparency)
      )}`
    : assetUrl;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not render asset to PNG.'));
    el.src = renderUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.clearRect(0, 0, w, h);

  const natW = Math.max(1, img.naturalWidth || w);
  const natH = Math.max(1, img.naturalHeight || h);
  if (Math.abs(natW / natH - w / h) < 0.02) {
    ctx.drawImage(img, 0, 0, w, h);
  } else if (fitMode === 'cover') {
    const scale = Math.max(w / natW, h / natH);
    const dw = natW * scale;
    const dh = natH * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    if (!preserveTransparency) {
      ctx.fillStyle = options?.matteColor || '#0E241E';
      ctx.fillRect(0, 0, w, h);
    }
    const scale = Math.min(w / natW, h / natH);
    const dw = natW * scale;
    const dh = natH * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  return canvasToImageBlob(canvas, 'png');
}

export async function exportAssetAllRatiosZip(
  asset: SocialStudioAsset,
  fitMode: 'contain' | 'cover' = 'contain'
): Promise<Blob> {
  const zip = new JSZip();
  const safeBase = asset.id.replace(/[^a-zA-Z0-9_-]+/g, '-');
  const isSvg = asset.mimeType.includes('svg');
  const rawSvg = isSvg ? decodeSvgDataUrl(asset.dataUrl) : null;
  const isTransparentMark = asset.category === 'logo' || asset.category === 'ornament';
  const effectiveFit: 'contain' | 'cover' = isTransparentMark ? 'contain' : fitMode;

  // Always include the uncropped Original Ratio file first
  const origDims = resolveRatioDimensions(asset, 'native');
  const origScale = Math.max(1, Math.min(2400 / Math.max(origDims.width, origDims.height), 1080 / Math.min(origDims.width, origDims.height)));
  const exportOrigW = Math.round(origDims.width * (isSvg ? origScale : 1));
  const exportOrigH = Math.round(origDims.height * (isSvg ? origScale : 1));
  const origSuffix = `original_${origDims.width}x${origDims.height}`;
  if (rawSvg) {
    zip.file(`${safeBase}-${origSuffix}.svg`, rawSvg);
  }
  const origPng = await convertAssetUrlToPngBlob(
    asset.dataUrl,
    exportOrigW,
    exportOrigH,
    'contain',
    { preserveTransparency: isTransparentMark || asset.mimeType.includes('png') }
  );
  zip.file(`${safeBase}-${origSuffix}.png`, origPng);

  for (const spec of INSTAGRAM_RATIO_LIST) {
    const folderName = `${spec.ratioText.replace(/:/g, 'x')}_${spec.width}x${spec.height}`;
    if (rawSvg) {
      const adaptedSvg = adaptSvgTextToDimensions(
        rawSvg,
        spec.width,
        spec.height,
        asset.width || 1080,
        asset.height || 1350,
        isTransparentMark
      );
      zip.file(`${safeBase}-${folderName}.svg`, adaptedSvg);
    }
    const pngBlob = await convertAssetUrlToPngBlob(
      asset.dataUrl,
      spec.width,
      spec.height,
      effectiveFit,
      { preserveTransparency: isTransparentMark }
    );
    zip.file(`${safeBase}-${folderName}.png`, pngBlob);
  }

  return zip.generateAsync({ type: 'blob' });
}


