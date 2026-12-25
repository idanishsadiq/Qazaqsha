import type { SocialStudioAsset } from '../types';
import { EXTRA_HERITAGE_BRAND_ASSETS } from './brandHeritageAssets';
import {
  CURATED_SUBJECT_ASSETS,
  enrichAssetWithCuratedMetadata,
} from './curatedSubjectAssets';

export type BuiltinAssetSpec = Omit<SocialStudioAsset, 'createdAtMs' | 'updatedAtMs'>;

function svgUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

function makeAsset(
  id: string,
  name: string,
  folder: string,
  category: BuiltinAssetSpec['category'],
  width: number,
  height: number,
  notes: string,
  svg: string
): BuiltinAssetSpec {
  return {
    id,
    name,
    folder,
    category,
    mimeType: 'image/svg+xml',
    width,
    height,
    dataUrl: svgUrl(svg),
    notes,
  };
}

// Shared high-craft Kazakh geometry SVG snippets
const SHANYRAQ_GROUP = (cx: number, cy: number, r: number, color: string, sw = 4) => `
  <g stroke="${color}" fill="none" stroke-width="${sw}" stroke-linecap="round">
    <circle cx="${cx}" cy="${cy}" r="${r}" />
    <circle cx="${cx}" cy="${cy}" r="${Math.round(r * 0.84)}" stroke-opacity="0.55" stroke-width="${Math.max(1.5, sw * 0.55)}" />
    <path d="M ${cx - r * 0.82} ${cy - r * 0.32} Q ${cx} ${cy - r * 0.08} ${cx + r * 0.82} ${cy - r * 0.32}" />
    <path d="M ${cx - r * 0.88} ${cy} Q ${cx} ${cy + r * 0.14} ${cx + r * 0.88} ${cy}" />
    <path d="M ${cx - r * 0.82} ${cy + r * 0.32} Q ${cx} ${cy + r * 0.52} ${cx + r * 0.82} ${cy + r * 0.32}" />
    <path d="M ${cx - r * 0.32} ${cy - r * 0.82} Q ${cx - r * 0.08} ${cy} ${cx - r * 0.32} ${cy + r * 0.82}" />
    <path d="M ${cx} ${cy - r * 0.88} Q ${cx + r * 0.14} ${cy} ${cx} ${cy + r * 0.88}" />
    <path d="M ${cx + r * 0.32} ${cy - r * 0.82} Q ${cx + r * 0.52} ${cy} ${cx + r * 0.32} ${cy + r * 0.82}" />
  </g>
`;

const OYU_CORNER = (x: number, y: number, scale: number, rot: number, color: string) => `
  <g transform="translate(${x},${y}) rotate(${rot}) scale(${scale})" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
    <path d="M 0 0 L 72 0 M 0 0 L 0 72" />
    <path d="M 14 14 C 34 14, 42 28, 30 38 C 22 44, 14 36, 20 26" />
    <path d="M 14 14 C 14 34, 28 42, 38 30 C 44 22, 36 14, 26 20" />
    <polygon points="48,14 56,22 48,30 40,22" />
  </g>
`;

const SILK_ROSETTE = (cx: number, cy: number, r: number, color: string, fill = 'none') => `
  <g transform="translate(${cx},${cy})" stroke="${color}" fill="${fill}" stroke-width="3">
    <rect x="${-r * 0.68}" y="${-r * 0.68}" width="${r * 1.36}" height="${r * 1.36}" rx="6" />
    <rect x="${-r * 0.68}" y="${-r * 0.68}" width="${r * 1.36}" height="${r * 1.36}" rx="6" transform="rotate(45)" />
    <circle cx="0" cy="0" r="${r * 0.36}" />
    <circle cx="0" cy="0" r="${r * 0.12}" fill="${color}" />
  </g>
`;

const HORNS_MOTIF = (cx: number, cy: number, w: number, color: string, sw = 4) => `
  <g transform="translate(${cx},${cy})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round">
    <path d="M 0 0 C ${-w * 0.25} ${-w * 0.45}, ${-w * 0.72} ${-w * 0.35}, ${-w * 0.62} ${w * 0.08} C ${-w * 0.56} ${w * 0.26}, ${-w * 0.36} ${w * 0.22}, ${-w * 0.38} ${w * 0.06}" />
    <path d="M 0 0 C ${w * 0.25} ${-w * 0.45}, ${w * 0.72} ${-w * 0.35}, ${w * 0.62} ${w * 0.08} C ${w * 0.56} ${w * 0.26}, ${w * 0.36} ${w * 0.22}, ${w * 0.38} ${w * 0.06}" />
    <path d="M 0 0 L 0 ${w * 0.32}" />
    <polygon points="0,${-w * 0.28} ${w * 0.10},${-w * 0.14} 0,0 ${-w * 0.10},${-w * 0.14}" fill="${color}" stroke="none" />
  </g>
`;

// =====================================================================
// 1. OFFICIAL BRAND MARKS & BADGES (10 NEW + 2 ORIGINAL = 12)
// =====================================================================
const BRAND_MARKS: BuiltinAssetSpec[] = [
  makeAsset(
    'qazaq-mark-01',
    'Qazaqsha Gold Seal Medallion',
    'Brand Marks',
    'logo',
    1080,
    1080,
    'Luxury forest-green and brushed-gold brand seal for corners, covers, and certificates.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <radialGradient id="g1" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stop-color="#1E5144"/><stop offset="100%" stop-color="#0F2C24"/>
        </radialGradient>
        <linearGradient id="gold1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F1DFC0"/><stop offset="50%" stop-color="#C4A063"/><stop offset="100%" stop-color="#8A693A"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1080" fill="url(#g1)"/>
      <circle cx="540" cy="540" r="410" fill="none" stroke="url(#gold1)" stroke-width="10"/>
      <circle cx="540" cy="540" r="376" fill="none" stroke="#E7D8BE" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="10 10"/>
      ${SHANYRAQ_GROUP(540, 415, 118, '#E7D8BE', 5)}
      <text x="540" y="640" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="96" fill="#FFFFFF">Qazaqsha</text>
      <text x="540" y="704" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="28" letter-spacing="4" fill="#E7D8BE">YOUR GATEWAY TO KAZAKH</text>
      <text x="540" y="795" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="24" fill="#C4A063">@kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-02',
    'Qazaqsha Ivory Monogram Crest',
    'Brand Marks',
    'logo',
    1080,
    1080,
    'Clean ivory editorial monogram crest with green Q emblem and heritage border.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <rect x="70" y="70" width="940" height="940" rx="48" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
      <circle cx="540" cy="450" r="205" fill="#173F35" stroke="#C4A063" stroke-width="6"/>
      ${SHANYRAQ_GROUP(540, 450, 140, '#E7D8BE', 4.5)}
      <text x="540" y="760" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="88" fill="#173F35">Qazaqsha</text>
      <text x="540" y="824" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="26" fill="#9B7845">Say It the Kazakh Way. · A Living Language. A Clear Path.</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-03',
    'Qazaqsha Editorial Wordmark Banner',
    'Brand Marks',
    'logo',
    1200,
    400,
    'Wide website & social header wordmark banner in Forest Green and Heritage Gold.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
      <rect width="1200" height="400" fill="#173F35"/>
      <rect x="24" y="24" width="1152" height="352" rx="18" fill="none" stroke="#9B7845" stroke-width="3"/>
      ${SHANYRAQ_GROUP(190, 200, 88, '#E7D8BE', 4)}
      <text x="325" y="198" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="96" fill="#FFFFFF">Qazaqsha</text>
      <text x="328" y="256" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="26" fill="#E7D8BE">Say It the Kazakh Way. · A Living Language. A Clear Path.</text>
      <text x="328" y="302" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="22" fill="#5EEAD4">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-04',
    'Instagram Profile Avatar — Forest Gold',
    'Brand Marks',
    'logo',
    640,
    640,
    'Circular-safe Instagram profile picture featuring Shanyraq and Qazaqsha lockup.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
      <rect width="640" height="640" fill="#173F35"/>
      <circle cx="320" cy="320" r="286" fill="none" stroke="#C4A063" stroke-width="10"/>
      <circle cx="320" cy="320" r="264" fill="none" stroke="#E7D8BE" stroke-opacity="0.3" stroke-width="2"/>
      ${SHANYRAQ_GROUP(320, 250, 92, '#E7D8BE', 4.5)}
      <text x="320" y="420" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="68" fill="#FFFFFF">Qazaqsha</text>
      <text x="320" y="472" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="22" fill="#E7D8BE">@kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-05',
    'Instagram Profile Avatar — Obsidian Emerald',
    'Brand Marks',
    'logo',
    640,
    640,
    'Dark obsidian circular-safe Instagram profile avatar with bold gold Qazaqsha emblem.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
      <defs>
        <radialGradient id="obs" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#173F35"/><stop offset="100%" stop-color="#0A1A15"/>
        </radialGradient>
      </defs>
      <rect width="640" height="640" fill="url(#obs)"/>
      <circle cx="320" cy="320" r="280" fill="none" stroke="#C4A063" stroke-width="8"/>
      ${SILK_ROSETTE(320, 235, 92, '#C4A063')}
      <text x="320" y="425" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="66" fill="#FFFFFF">Qazaqsha</text>
      <text x="320" y="478" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="21" fill="#5EEAD4">KAZAKH A1–C1</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-06',
    'Qazaqsha Verified Study Badge (A1–C1)',
    'Brand Marks',
    'logo',
    1080,
    1080,
    'Clean square stamp showcasing structured A1–C1 curriculum and free A1 Module 1.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <polygon points="540,90 950,320 950,760 540,990 130,760 130,320" fill="#173F35" stroke="#C4A063" stroke-width="10"/>
      <polygon points="540,126 918,338 918,742 540,954 162,742 162,338" fill="none" stroke="#E7D8BE" stroke-opacity="0.35" stroke-width="2"/>
      ${HORNS_MOTIF(540, 295, 160, '#C4A063', 5)}
      <text x="540" y="465" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="30" fill="#5EEAD4">CEFR CURRICULUM</text>
      <text x="540" y="575" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="112" fill="#FFFFFF">A1 – C1</text>
      <text x="540" y="660" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="700" font-size="42" fill="#E7D8BE">Qazaqsha</text>
      <text x="540" y="742" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="28" fill="#DCE7E0">50 Modules · Audio · Certificates</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-07',
    'Bilingual Corner Stamp — Қазақша · English',
    'Brand Marks',
    'logo',
    1080,
    1080,
    'Architectural stamp celebrating authentic modern Kazakh taught clearly in English.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0F2447"/>
      <rect x="88" y="88" width="904" height="904" rx="44" fill="#FFFFFF"/>
      <rect x="120" y="120" width="840" height="840" rx="32" fill="none" stroke="#173F35" stroke-width="4"/>
      ${OYU_CORNER(136, 136, 1.1, 0, '#9B7845')}
      ${OYU_CORNER(944, 136, 1.1, 90, '#9B7845')}
      ${OYU_CORNER(944, 944, 1.1, 180, '#9B7845')}
      ${OYU_CORNER(136, 944, 1.1, 270, '#9B7845')}
      <text x="540" y="385" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="28" fill="#9B7845">AUTHENTIC KAZAKH</text>
      <text x="540" y="510" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="94" fill="#173F35">Қазақша</text>
      <line x1="320" y1="565" x2="760" y2="565" stroke="#E2DDD0" stroke-width="3"/>
      <text x="540" y="655" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="72" fill="#0F2447">Qazaqsha</text>
      <text x="540" y="730" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="28" fill="#0D9488">Built for English Speakers</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-08',
    'Qazaqsha Academic Ribbon Seal',
    'Brand Marks',
    'logo',
    1080,
    1080,
    'Heritage ivory and brass academic crest for milestone & course launch announcements.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#EFECE3"/>
      <circle cx="540" cy="490" r="320" fill="#FFFFFF" stroke="#9B7845" stroke-width="8"/>
      <circle cx="540" cy="490" r="286" fill="none" stroke="#173F35" stroke-width="3"/>
      ${SHANYRAQ_GROUP(540, 385, 86, '#173F35', 4)}
      <text x="540" y="555" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="700" font-size="78" fill="#173F35">Qazaqsha</text>
      <rect x="260" y="610" width="560" height="68" rx="14" fill="#173F35"/>
      <text x="540" y="654" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="700" font-size="28" fill="#E7D8BE">qazaqsha.ai.studio · @kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-09',
    'Social Handle Bar — Ivory Gold (@kz.qazaqsha)',
    'Brand Marks',
    'logo',
    1200,
    400,
    'Clean horizontal signature strip featuring @kz.qazaqsha and qazaqsha.ai.studio.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
      <rect width="1200" height="400" fill="#F5F5F0"/>
      <rect x="40" y="70" width="1120" height="260" rx="28" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
      <circle cx="170" cy="200" r="72" fill="#173F35"/>
      ${SHANYRAQ_GROUP(170, 200, 48, '#E7D8BE', 3)}
      <text x="280" y="190" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="68" fill="#173F35">@kz.qazaqsha</text>
      <text x="280" y="252" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="28" fill="#9B7845">Daily Kazakh Lessons · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-mark-10',
    'Social Handle Bar — Dark Emerald (@kz.qazaqsha)',
    'Brand Marks',
    'logo',
    1200,
    400,
    'High-contrast dark emerald watermark bar for Reels, YouTube Shorts, and carousels.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
      <rect width="1200" height="400" fill="#0E241E"/>
      <rect x="40" y="70" width="1120" height="260" rx="28" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <circle cx="170" cy="200" r="72" fill="#0A1A15" stroke="#C4A063" stroke-width="3"/>
      ${SHANYRAQ_GROUP(170, 200, 48, '#E7D8BE', 3)}
      <text x="280" y="190" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="68" fill="#FFFFFF">@kz.qazaqsha</text>
      <text x="280" y="252" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="28" fill="#E7D8BE">Qazaqsha · Say It the Kazakh Way.</text>
    </svg>`
  ),
];

// =====================================================================
// 2. OYU-ÖRNEK KAZAKH ORNAMENTS (15 NEW + 1 ORIGINAL = 16)
// =====================================================================
const KAZAKH_ORNAMENTS: BuiltinAssetSpec[] = [
  makeAsset(
    'qazaq-oyu-01',
    'Qoshqar Müiiz Arch Motif (Gold on Emerald)',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Traditional Kazakh Ram-Horn (Қошқар мүйіз) centerpiece motif in brushed gold.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#173F35"/>
      <rect x="56" y="56" width="968" height="968" rx="32" fill="none" stroke="#C4A063" stroke-width="4"/>
      ${OYU_CORNER(84, 84, 1.25, 0, '#E7D8BE')}
      ${OYU_CORNER(996, 84, 1.25, 90, '#E7D8BE')}
      ${OYU_CORNER(996, 996, 1.25, 180, '#E7D8BE')}
      ${OYU_CORNER(84, 996, 1.25, 270, '#E7D8BE')}
      ${HORNS_MOTIF(540, 520, 460, '#C4A063', 10)}
      ${HORNS_MOTIF(540, 560, 460, '#E7D8BE', 5)}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-02',
    'Shanyraq Sun-Dome Medallion (Ivory & Gold)',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Architectural yurt dome (Шаңырақ) emblem symbolizing home, unity, and heritage.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <circle cx="540" cy="540" r="390" fill="#FFFFFF" stroke="#9B7845" stroke-width="6"/>
      ${SHANYRAQ_GROUP(540, 540, 310, '#173F35', 10)}
      <circle cx="540" cy="540" r="345" fill="none" stroke="#C4A063" stroke-width="3" stroke-dasharray="14 10"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-03',
    'Shanyraq Radial Emblem (Deep Forest)',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Deep forest-green Shanyraq gold radial medallion for dark editorial slide backdrops.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <radialGradient id="shg" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#1E5144"/><stop offset="100%" stop-color="#0B1F1A"/>
        </radialGradient>
      </defs>
      <rect width="1080" height="1080" fill="url(#shg)"/>
      ${SHANYRAQ_GROUP(540, 540, 320, '#E7D8BE', 9)}
      <circle cx="540" cy="540" r="380" fill="none" stroke="#9B7845" stroke-opacity="0.6" stroke-width="4"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-04',
    'Silk Road 8-Point Rosette Tile',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Repeating geometric 8-point rosette tile inspired by Turkestan mausoleum mosaics.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0F2447"/>
      <g opacity="0.92">
        ${SILK_ROSETTE(270, 270, 155, '#C4A063')}
        ${SILK_ROSETTE(810, 270, 155, '#C4A063')}
        ${SILK_ROSETTE(270, 810, 155, '#C4A063')}
        ${SILK_ROSETTE(810, 810, 155, '#C4A063')}
        ${SILK_ROSETTE(540, 540, 210, '#5EEAD4', 'rgba(23,63,53,0.4)')}
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-05',
    'Kerege Yurt Lattice Pattern (Ivory & Teal)',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Interlocking nomadic lattice (Кереге) architectural pattern on crisp ivory.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#FAF9F5"/>
      <g stroke="#173F35" stroke-opacity="0.18" stroke-width="6">
        ${Array.from({ length: 12 }, (_, i) => {
          const offset = (i - 3) * 160;
          return `<line x1="${offset}" y1="0" x2="${offset + 1080}" y2="1080"/><line x1="${offset + 1080}" y1="0" x2="${offset}" y2="1080"/>`;
        }).join('')}
      </g>
      <rect x="64" y="64" width="952" height="952" rx="28" fill="none" stroke="#9B7845" stroke-width="5"/>
      ${SILK_ROSETTE(540, 540, 125, '#9B7845', '#FAF9F5')}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-06',
    'Tumar Triangular Amulet Geometry',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Traditional Kazakh Tumar (Тұмар) protective triangular symmetry in gold & emerald.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#173F35"/>
      <polygon points="540,150 900,820 180,820" fill="#0F2C24" stroke="#C4A063" stroke-width="8"/>
      <polygon points="540,240 820,765 260,765" fill="none" stroke="#E7D8BE" stroke-width="3"/>
      <polygon points="540,360 720,700 360,700" fill="none" stroke="#5EEAD4" stroke-width="3"/>
      <circle cx="540" cy="580" r="56" fill="#C4A063" fill-opacity="0.22" stroke="#E7D8BE" stroke-width="4"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-07',
    'Heritage Diamond Divider Strip (Ivory)',
    'Kazakh Ornaments',
    'ornament',
    1200,
    300,
    'Clean ivory horizontal Kazakh diamond border strip for light editorial layouts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
      <rect width="1200" height="300" fill="#F5F5F0"/>
      <line x1="60" y1="80" x2="1140" y2="80" stroke="#9B7845" stroke-width="3"/>
      <line x1="60" y1="220" x2="1140" y2="220" stroke="#9B7845" stroke-width="3"/>
      <g fill="none" stroke="#173F35" stroke-width="3.5">
        ${Array.from({ length: 11 }, (_, i) => {
          const cx = 100 + i * 100;
          return `<polygon points="${cx},112 ${cx + 38},150 ${cx},188 ${cx - 38},150"/><circle cx="${cx}" cy="150" r="8" fill="#9B7845" stroke="none"/>`;
        }).join('')}
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-08',
    'Double Wave Qazaq Border (Teal & Gold)',
    'Kazakh Ornaments',
    'ornament',
    1200,
    300,
    'Flowing steppe river curve motif in Steppe Teal and Heritage Gold.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300">
      <rect width="1200" height="300" fill="#102C25"/>
      <path d="M 0 150 Q 150 60 300 150 T 600 150 T 900 150 T 1200 150" fill="none" stroke="#C4A063" stroke-width="6"/>
      <path d="M 0 150 Q 150 240 300 150 T 600 150 T 900 150 T 1200 150" fill="none" stroke="#5EEAD4" stroke-width="4" stroke-opacity="0.8"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-09',
    'Emerald Octagon Heritage Tile',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Symmetrical emerald and brushed-gold octagon tile pattern.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0E241E"/>
      ${[270, 810].flatMap((x) =>
        [270, 810].map(
          (y) => `
          <polygon points="${x - 110},${y - 230} ${x + 110},${y - 230} ${x + 230},${y - 110} ${x + 230},${y + 110} ${x + 110},${y + 230} ${x - 110},${y + 230} ${x - 230},${y + 110} ${x - 230},${y - 110}" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
          ${HORNS_MOTIF(x, y, 120, '#E7D8BE', 4)}
        `
        )
      ).join('')}
      ${SILK_ROSETTE(540, 540, 120, '#C4A063', '#0E241E')}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-10',
    'Steppe Chevron Woven Band (Warm Sand)',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Woven felt rug (Сырмақ) inspired zig-zag geometry in sand, terracotta, and green.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F4EFE4"/>
      ${Array.from({ length: 6 }, (_, row) => {
        const y = 130 + row * 165;
        const color = row % 3 === 0 ? '#173F35' : row % 3 === 1 ? '#9B7845' : '#A04A34';
        return `<polyline points="0,${y} 135,${y - 60} 270,${y} 405,${y - 60} 540,${y} 675,${y - 60} 810,${y} 945,${y - 60} 1080,${y}" fill="none" stroke="${color}" stroke-width="14" stroke-linejoin="round"/>`;
      }).join('')}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-11',
    'Royal Ivory Lattice Tile Pattern',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Delicate cream-and-gold architectural lattice grid for clean educational backdrops.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#FAF9F5"/>
      <g fill="none" stroke="#9B7845" stroke-opacity="0.28" stroke-width="3">
        ${[180, 540, 900].flatMap((x) =>
          [180, 540, 900].map((y) => `<circle cx="${x}" cy="${y}" r="140"/><polygon points="${x},${y - 140} ${x + 140},${y} ${x},${y + 140} ${x - 140},${y}"/>`)
        ).join('')}
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-12',
    'Minimalist Gold Corner Flourish Frame',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1350,
    'Subtle Kazakh corner filigree framing crisp white editorial space.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FFFFFF"/>
      <rect x="44" y="44" width="992" height="1262" rx="20" fill="none" stroke="#E2DDD0" stroke-width="3"/>
      ${OYU_CORNER(72, 72, 1.4, 0, '#9B7845')}
      ${OYU_CORNER(1008, 72, 1.4, 90, '#9B7845')}
      ${OYU_CORNER(1008, 1278, 1.4, 180, '#9B7845')}
      ${OYU_CORNER(72, 1278, 1.4, 270, '#9B7845')}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-13',
    'Obsidian Gold Starburst Ornament',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Dramatic dark obsidian canvas with fine golden starburst lines and center medallion.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0A1A15"/>
      <g stroke="#C4A063" stroke-opacity="0.28" stroke-width="2">
        ${Array.from({ length: 24 }, (_, i) => {
          const ang = (i * Math.PI) / 12;
          return `<line x1="540" y1="540" x2="${Math.round(540 + Math.cos(ang) * 520)}" y2="${Math.round(540 + Math.sin(ang) * 520)}"/>`;
        }).join('')}
      </g>
      ${SILK_ROSETTE(540, 540, 180, '#E7D8BE', '#0E241E')}
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-14',
    'Almaty Apple & Mountain Minimalist Seal',
    'Kazakh Ornaments',
    'ornament',
    1080,
    1080,
    'Almaty (City of Apples) tribute mark beneath Trans-Ili Alatau mountain lines.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <circle cx="540" cy="540" r="360" fill="#173F35" stroke="#9B7845" stroke-width="6"/>
      <polyline points="230,620 380,410 490,530 620,350 760,540 850,620" fill="none" stroke="#E7D8BE" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="540" cy="660" r="64" fill="#A04A34"/>
      <path d="M 540 595 Q 565 555 595 570 Q 570 605 540 595 Z" fill="#5EEAD4"/>
      <text x="540" y="805" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#E7D8BE">ALMATY · АЛМАТЫ</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-oyu-15',
    'Steppe Horizon Triple Diamond Crest',
    'Kazakh Ornaments',
    'ornament',
    1200,
    400,
    'Balanced three-diamond divider with subtle gold horizon wings.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
      <rect width="1200" height="400" fill="#173F35"/>
      <line x1="90" y1="200" x2="430" y2="200" stroke="#C4A063" stroke-width="3"/>
      <line x1="770" y1="200" x2="1110" y2="200" stroke="#C4A063" stroke-width="3"/>
      <polygon points="500,150 550,200 500,250 450,200" fill="none" stroke="#E7D8BE" stroke-width="4"/>
      <polygon points="600,125 675,200 600,275 525,200" fill="#9B7845" fill-opacity="0.25" stroke="#E7D8BE" stroke-width="5"/>
      <polygon points="700,150 750,200 700,250 650,200" fill="none" stroke="#E7D8BE" stroke-width="4"/>
    </svg>`
  ),
];

// =====================================================================
// 3. KAZAKHSTAN LANDMARK & HERITAGE ILLUSTRATIONS (12 — 4:5 VERTICAL, ZERO TEXT)
// =====================================================================
const LANDMARK_ILLUSTRATIONS: BuiltinAssetSpec[] = [
  makeAsset(
    'qazaq-land-01',
    'Baiterek Tower Golden Dawn — Astana',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Architectural line-art poster of Astana’s Baiterek Tower with curved poplar steel cradle, radiant golden orb, stepped marble esplanade, and Esil promenade reflection.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="skyB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#071326"/><stop offset="46%" stop-color="#143A31"/><stop offset="86%" stop-color="#A67E43"/><stop offset="100%" stop-color="#C4A063"/>
        </linearGradient>
        <radialGradient id="orb" cx="36%" cy="32%" r="64%">
          <stop offset="0%" stop-color="#FFFDF0"/><stop offset="48%" stop-color="#ECC266"/><stop offset="88%" stop-color="#A87F42"/><stop offset="100%" stop-color="#7D5C2B"/>
        </radialGradient>
        <linearGradient id="esilWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D241E"/><stop offset="100%" stop-color="#040D0B"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#skyB)"/>
      <!-- Architectural blueprint compass rings & dawn rays -->
      <g stroke="#F8ECCD" fill="none">
        <circle cx="540" cy="400" r="415" stroke-opacity="0.09" stroke-width="1.5" stroke-dasharray="6 14"/>
        <circle cx="540" cy="400" r="335" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="10 10"/>
        <circle cx="540" cy="400" r="255" stroke-opacity="0.22" stroke-width="1.5"/>
      </g>
      <circle cx="540" cy="400" r="230" fill="#FFF2CC" fill-opacity="0.09"/>
      <circle cx="540" cy="400" r="158" fill="#FFF2CC" fill-opacity="0.14"/>
      <g stroke="#FFF9E2" stroke-opacity="0.14" stroke-width="1.5">
        <line x1="540" y1="100" x2="540" y2="215"/><line x1="255" y1="400" x2="365" y2="400"/>
        <line x1="715" y1="400" x2="825" y2="400"/><line x1="335" y1="195" x2="410" y2="270"/>
        <line x1="745" y1="195" x2="670" y2="270"/>
      </g>
      <!-- Distant Nurzhol skyline silhouette anchored along horizon (y=1140) -->
      <g fill="#0A1E19" fill-opacity="0.58">
        <rect x="45" y="1020" width="68" height="120"/><rect x="128" y="975" width="84" height="165"/>
        <rect x="228" y="1045" width="62" height="95"/><rect x="792" y="1040" width="64" height="100"/>
        <rect x="872" y="968" width="86" height="172"/><rect x="974" y="1015" width="62" height="125"/>
      </g>
      <!-- Stepped marble esplanade terrace, balustrades & promenade lamps -->
      <polygon points="180,1140 235,1098 845,1098 900,1140" fill="#0E241E" stroke="#C4A063" stroke-width="2.5"/>
      <polygon points="295,1098 345,1054 735,1054 785,1098" fill="#13342B" stroke="#E7D8BE" stroke-width="2.5"/>
      <rect x="405" y="1010" width="270" height="44" rx="4" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <g stroke="#C4A063" stroke-opacity="0.6" stroke-width="2">
        ${Array.from({ length: 9 }, (_, idx) => `<line x1="${432 + idx * 27}" y1="1010" x2="${432 + idx * 27}" y2="1054"/>`).join('')}
      </g>
      <g stroke="#E7D8BE" stroke-width="2">
        <line x1="265" y1="1098" x2="265" y2="1058"/><circle cx="265" cy="1054" r="5" fill="#FFF9E2"/>
        <line x1="815" y1="1098" x2="815" y2="1058"/><circle cx="815" cy="1054" r="5" fill="#FFF9E2"/>
      </g>
      <!-- Inner octagonal glass elevator shaft & structural rings -->
      <rect x="524" y="492" width="32" height="518" fill="#0B221D" stroke="#C4A063" stroke-opacity="0.65" stroke-width="2"/>
      <line x1="540" y1="492" x2="540" y2="1010" stroke="#5EEAD4" stroke-opacity="0.35" stroke-width="2"/>
      <!-- Golden Sun Sphere cradled softly inside poplar branches -->
      <circle cx="540" cy="400" r="90" fill="url(#orb)" stroke="#FFF6D6" stroke-width="3.5"/>
      <ellipse cx="540" cy="400" rx="90" ry="24" fill="none" stroke="#8A6734" stroke-opacity="0.4" stroke-width="1.8"/>
      <ellipse cx="540" cy="400" rx="34" ry="90" fill="none" stroke="#FFF9E2" stroke-opacity="0.35" stroke-width="1.8"/>
      <path d="M 480 358 Q 515 322 560 330" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="3" stroke-linecap="round"/>
      <!-- Authentic curved hyperboloid steel lattice & organic flaring poplar crown -->
      <path d="M 452 1010 Q 512 755 500 540 C 482 475, 432 420, 418 345 Q 465 375 490 420 Q 512 340 540 282 Q 568 340 590 420 Q 615 375 662 345 C 648 420, 598 475, 580 540 Q 568 755 628 1010 Z" fill="#FAF8F2" fill-opacity="0.09" stroke="#FAF8F2" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Dense crisp diagrid lattice geometry -->
      <g stroke="#F8ECCD" stroke-opacity="0.78" stroke-width="2.1" fill="none">
        <path d="M 472 1010 Q 518 755 514 510 C 495 450, 458 400, 444 358"/>
        <path d="M 608 1010 Q 562 755 566 510 C 585 450, 622 400, 636 358"/>
        <path d="M 505 1010 Q 528 755 528 492"/>
        <path d="M 575 1010 Q 552 755 552 492"/>
        <line x1="466" y1="930" x2="614" y2="930"/><line x1="478" y1="840" x2="602" y2="840"/>
        <line x1="488" y1="750" x2="592" y2="750"/><line x1="496" y1="660" x2="584" y2="660"/>
        <line x1="500" y1="570" x2="580" y2="570"/>
        <path d="M 464 975 L 606 885 M 616 975 L 474 885 M 474 885 L 596 795 M 606 885 L 484 795 M 484 795 L 588 705 M 596 795 L 492 705 M 492 705 L 582 615 M 588 705 L 498 615 M 498 615 L 578 525 M 582 615 L 502 525"/>
        <path d="M 500 540 Q 445 480 422 365"/><path d="M 580 540 Q 635 480 658 365"/>
        <path d="M 468 492 Q 540 508 612 492"/>
      </g>
      <!-- Esil River parapet & crisp shimmer water reflection -->
      <rect x="0" y="1140" width="1080" height="210" fill="url(#esilWater)"/>
      <rect x="0" y="1140" width="1080" height="6" fill="#C4A063" fill-opacity="0.85"/>
      <g fill="#E7D8BE" fill-opacity="0.14">
        <polygon points="462,1146 502,1270 578,1270 618,1146"/>
        <circle cx="540" cy="1295" r="44"/>
      </g>
      <g stroke="#ECC266" stroke-opacity="0.34" stroke-width="2.2">
        <line x1="290" y1="1178" x2="790" y2="1178"/>
        <line x1="360" y1="1215" x2="720" y2="1215"/>
        <line x1="420" y1="1252" x2="660" y2="1252"/>
        <line x1="465" y1="1290" x2="615" y2="1290"/>
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-02',
    'Khan Shatyr Architectural Dusk — Astana',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Architectural dusk line-art of Astana’s Khan Shatyr steel-cable diagrid tent seated squarely on its terraced circular parkland podium.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="ksk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#07121E"/><stop offset="56%" stop-color="#143830"/><stop offset="100%" stop-color="#0C1F3D"/>
        </linearGradient>
        <radialGradient id="ksGlow" cx="56%" cy="76%" r="54%">
          <stop offset="0%" stop-color="#FFF2CC" stop-opacity="0.62"/><stop offset="56%" stop-color="#D4B072" stop-opacity="0.24"/><stop offset="100%" stop-color="#C4A063" stop-opacity="0.06"/>
        </radialGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#ksk)"/>
      <circle cx="835" cy="235" r="44" fill="#F8ECCD" fill-opacity="0.9"/>
      <circle cx="835" cy="235" r="88" fill="#F8ECCD" fill-opacity="0.1"/>
      <g fill="#E7D8BE" fill-opacity="0.72">
        <circle cx="195" cy="205" r="2.5"/><circle cx="340" cy="145" r="2"/><circle cx="510" cy="175" r="2.5"/>
        <circle cx="945" cy="355" r="2"/><circle cx="145" cy="360" r="2"/>
      </g>
      <!-- Flanking Lovers' Park conifers seated along terrace level (y=1062) -->
      <g fill="#081612">
        <polygon points="35,1062 58,970 82,1062"/><polygon points="75,1062 102,955 128,1062"/>
        <polygon points="955,1062 982,955 1008,1062"/><polygon points="1000,1062 1024,975 1048,1062"/>
      </g>
      <!-- Terraced Elliptical Granite Podium Base (y=1036..1088) -->
      <rect x="64" y="1062" width="952" height="26" rx="6" fill="#0E241E" stroke="#C4A063" stroke-width="2.5"/>
      <rect x="115" y="1036" width="850" height="26" rx="4" fill="#173F35" stroke="#E7D8BE" stroke-opacity="0.75" stroke-width="2"/>
      <g fill="#0A1A15" stroke="#E7D8BE" stroke-opacity="0.34" stroke-width="1.5">
        ${Array.from({ length: 11 }, (_, idx) => `<rect x="${150 + idx * 72}" y="1042" width="44" height="14" rx="2"/>`).join('')}
      </g>
      <!-- Central Architectural Entrance Portal -->
      <path d="M 468 1036 L 468 972 Q 540 940 612 972 L 612 1036 Z" fill="#0E241E" stroke="#ECC266" stroke-width="2.5"/>
      <!-- Khan Shatyr canted parabolic ETFE tent anchored flush onto terrace -->
      <path d="M 145 1036 Q 370 818 665 250 L 702 260 Q 785 752 945 1036 Z" fill="url(#ksGlow)" stroke="#E7D8BE" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Internal tilted tripod steel mast & tension spire -->
      <line x1="684" y1="254" x2="732" y2="152" stroke="#FFF2CC" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="732" cy="152" r="5" fill="#FFF9E2"/>
      <line x1="684" y1="254" x2="545" y2="1036" stroke="#F8ECCD" stroke-opacity="0.26" stroke-width="5"/>
      <line x1="684" y1="254" x2="425" y2="1036" stroke="#F8ECCD" stroke-opacity="0.16" stroke-width="3"/>
      <line x1="684" y1="254" x2="725" y2="1036" stroke="#F8ECCD" stroke-opacity="0.16" stroke-width="3"/>
      <!-- Tensioned radial cables, hoop rings & secondary cross-diagrid -->
      <g stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="2" fill="none">
        <path d="M 245 1036 Q 450 780 665 250"/><path d="M 355 1036 Q 520 755 671 253"/>
        <path d="M 475 1036 Q 585 740 677 255"/><path d="M 605 1036 Q 655 735 683 257"/>
        <path d="M 730 1036 Q 725 745 690 259"/><path d="M 845 1036 Q 775 765 696 261"/>
        <path d="M 235 900 Q 545 935 878 900"/><path d="M 332 760 Q 565 790 822 760"/>
        <path d="M 422 620 Q 595 642 778 620"/><path d="M 515 475 Q 625 490 742 475"/>
        <path d="M 595 350 Q 655 360 720 350"/>
      </g>
      <!-- Foreground plaza stone pavement & fountain basin reflection -->
      <rect x="0" y="1088" width="1080" height="262" fill="#081410"/>
      <line x1="0" y1="1088" x2="1080" y2="1088" stroke="#C4A063" stroke-opacity="0.78" stroke-width="3"/>
      <polygon points="365,1088 715,1088 860,1350 220,1350" fill="#102C25" fill-opacity="0.42"/>
      <g stroke="#E7D8BE" stroke-opacity="0.22" stroke-width="2">
        <line x1="250" y1="1155" x2="830" y2="1155"/><line x1="175" y1="1225" x2="905" y2="1225"/>
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-03',
    'Medeu & Shymbulak Alpine Peaks — Almaty',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Zailiyskiy Alatau faceted snow massifs above steel-lattice Shymbulak cableway pylons, terraced Medeu mudflow dam, and glowing ice speed-skating arena.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09162D"/><stop offset="56%" stop-color="#1A493E"/><stop offset="100%" stop-color="#173F35"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#msky)"/>
      <circle cx="215" cy="235" r="78" fill="#F8ECCD" fill-opacity="0.2"/>
      <circle cx="215" cy="235" r="44" fill="#F8ECCD" fill-opacity="0.88"/>
      <!-- High Zailiyskiy Alatau snow massifs with sunlit/shadow facets -->
      <polygon points="0,955 245,435 450,685 715,305 960,620 1080,520 1080,1350 0,1350" fill="#102C25"/>
      <polygon points="715,305 960,620 715,780 650,780" fill="#0B201B" fill-opacity="0.6"/>
      <polygon points="245,435 450,685 245,780 185,780" fill="#0B201B" fill-opacity="0.56"/>
      <polygon points="715,305 820,468 740,425 715,495 628,472" fill="#FFFFFF"/>
      <polygon points="245,435 322,568 250,532 245,595 175,575" fill="#F1F5F9"/>
      <polygon points="960,620 1080,520 1080,670 985,675" fill="#E2E8F0"/>
      <!-- Grounded Shymbulak Summit Station Lodge & Steel Lattice Pylon -->
      <rect x="915" y="592" width="76" height="44" rx="4" fill="#173F35" stroke="#E7D8BE" stroke-width="2.5"/>
      <polygon points="906,592 953,562 1000,592" fill="#C4A063" stroke="#0A1D18" stroke-width="2"/>
      <!-- Grounded Steel Lattice Cableway Pylon anchored firmly in ridge rock -->
      <path d="M 544 855 L 566 786 L 588 855 M 552 830 L 580 830 M 558 808 L 574 808" fill="none" stroke="#E7D8BE" stroke-width="3"/>
      <line x1="544" y1="786" x2="588" y2="786" stroke="#C4A063" stroke-width="4"/>
      <path d="M 566 786 Q 748 708 925 604" fill="none" stroke="#E7D8BE" stroke-opacity="0.7" stroke-width="2.5"/>
      <!-- Suspended Alpine Gondola attached cleanly to haul cable midpoint -->
      <line x1="746" y1="704" x2="746" y2="722" stroke="#E7D8BE" stroke-width="2.5"/>
      <rect x="730" y="722" width="32" height="24" rx="5" fill="#C4A063" stroke="#0A1D18" stroke-width="2"/>
      <rect x="736" y="727" width="20" height="9" rx="2" fill="#FFF9E2" fill-opacity="0.82"/>
      <!-- Layered Tien Shan Pine Forest Slopes cradling Medeu Valley -->
      <polygon points="0,1080 215,790 445,980 700,740 945,975 1080,865 1080,1350 0,1350" fill="#0A1D18"/>
      <g fill="#071410">
        ${[45, 88, 132, 178, 222, 268, 815, 860, 905, 950, 995, 1038].map((x, idx) => {
          const h = idx % 2 === 0 ? 115 : 88;
          const y = 1045 - (idx > 5 ? (idx - 6) * 8 : idx * 6);
          return `<polygon points="${x - 20},${y} ${x},${y - h} ${x + 20},${y}"/>`;
        }).join('')}
      </g>
      <!-- Medeu Terraced Mudflow Dam & Stadium Floodlight Towers -->
      <polygon points="165,1135 225,1038 855,1038 915,1135" fill="#13332B" stroke="#C4A063" stroke-opacity="0.65" stroke-width="2.5"/>
      <line x1="196" y1="1085" x2="884" y2="1085" stroke="#E7D8BE" stroke-opacity="0.35" stroke-width="2"/>
      <!-- Floodlight stanchions with gentle arena glow -->
      <polygon points="270,1012 435,1145 315,1145" fill="#FFF9E2" fill-opacity="0.08"/>
      <polygon points="810,1012 645,1145 765,1145" fill="#FFF9E2" fill-opacity="0.08"/>
      <line x1="270" y1="1125" x2="270" y2="1008" stroke="#E7D8BE" stroke-width="3.5"/>
      <rect x="254" y="1000" width="32" height="12" rx="3" fill="#FFF2CC"/>
      <line x1="810" y1="1125" x2="810" y2="1008" stroke="#E7D8BE" stroke-width="3.5"/>
      <rect x="794" y="1000" width="32" height="12" rx="3" fill="#FFF2CC"/>
      <!-- Iconic Medeu High-Altitude Ice Oval -->
      <ellipse cx="540" cy="1152" rx="308" ry="68" fill="#173F35" stroke="#5EEAD4" stroke-width="4"/>
      <ellipse cx="540" cy="1152" rx="246" ry="46" fill="#CCFBF1" fill-opacity="0.92"/>
      <ellipse cx="540" cy="1152" rx="192" ry="30" fill="none" stroke="#0D9488" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="10 8"/>
      <line x1="375" y1="1152" x2="705" y2="1152" stroke="#0D9488" stroke-opacity="0.25" stroke-width="2"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-04',
    'Charyn Canyon Valley of Castles',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Architectural geological line-art of Charyn Canyon tiered red-sandstone castle towers, faceted shadow gullies, and winding turquoise river.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="chSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#171422"/><stop offset="48%" stop-color="#96472D"/><stop offset="100%" stop-color="#ECC266"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#chSky)"/>
      <circle cx="540" cy="465" r="158" fill="#FFF2D6" fill-opacity="0.45"/>
      <circle cx="540" cy="465" r="95" fill="#FFF9E2" fill-opacity="0.4"/>
      <!-- Distant sunlit flat canyon mesa horizon -->
      <polygon points="0,840 95,755 245,755 315,795 395,825 685,825 765,785 845,738 975,742 1080,820 1080,970 0,970" fill="#9E5132" fill-opacity="0.58"/>
      <!-- Towering stratified castle hoodoo spires (Left & Right) -->
      <polygon points="0,975 75,665 135,602 205,605 245,675 315,642 365,748 425,652 492,975" fill="#944127" stroke="#E7B95D" stroke-opacity="0.48" stroke-width="2.5"/>
      <polygon points="180,605 205,605 245,675 215,975 155,975" fill="#592213" fill-opacity="0.62"/>
      <polygon points="335,678 365,748 425,652 405,975 315,975" fill="#4E1C0F" fill-opacity="0.58"/>
      <polygon points="588,975 662,640 708,555 785,562 848,655 918,615 995,625 1080,895 1080,975" fill="#853922" stroke="#E7B95D" stroke-opacity="0.48" stroke-width="2.5"/>
      <polygon points="765,560 785,562 848,655 815,975 745,975" fill="#4A1A0E" fill-opacity="0.65"/>
      <polygon points="965,622 995,625 1080,895 1080,975 940,975" fill="#4A1A0E" fill-opacity="0.55"/>
      <!-- Stepped sedimentary strata terraces & vertical flute fissures -->
      <g stroke="#F8ECCD" stroke-opacity="0.34" stroke-width="2">
        <line x1="92" y1="652" x2="225" y2="652"/><line x1="55" y1="730" x2="455" y2="730"/>
        <line x1="25" y1="815" x2="478" y2="815"/>
        <line x1="688" y1="612" x2="825" y2="612"/><line x1="642" y1="705" x2="1032" y2="705"/>
        <line x1="612" y1="798" x2="1062" y2="798"/>
      </g>
      <g stroke="#3A1208" stroke-opacity="0.45" stroke-width="2">
        <line x1="138" y1="605" x2="118" y2="925"/><line x1="742" y1="560" x2="722" y2="935"/><line x1="955" y1="622" x2="940" y2="945"/>
      </g>
      <!-- Foreground canyon floor slopes & winding emerald Charyn river -->
      <polygon points="0,1045 275,850 510,1035 795,820 1080,1030 1080,1350 0,1350" fill="#421B10"/>
      <path d="M 495 1035 Q 585 1118 468 1208 Q 395 1272 505 1350 L 642 1350 Q 558 1268 632 1188 Q 685 1108 562 1035 Z" fill="#173F35"/>
      <path d="M 522 1060 Q 598 1135 512 1215 Q 468 1275 555 1350" fill="none" stroke="#5EEAD4" stroke-opacity="0.58" stroke-width="3"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-05',
    'Kaindy Lake Emerald Submerged Pines',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Turquoise alpine waters, misty Tien Shan pine ridge, and weathered submerged Schrenk spruce trunks showing underwater needle boughs and concentric surface rings.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="kain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091815"/><stop offset="44%" stop-color="#173F35"/><stop offset="52%" stop-color="#0E9488"/><stop offset="100%" stop-color="#041D1C"/>
        </linearGradient>
        <linearGradient id="trunkFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EFE7D6" stop-opacity="0.9"/>
          <stop offset="48%" stop-color="#C4A063" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0D9488" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#kain)"/>
      <!-- Background rocky Tien Shan ridge & soft alpine morning mist -->
      <polygon points="0,635 225,405 485,575 795,370 1080,585 1080,662 0,662" fill="#0D2620"/>
      <path d="M 0 605 Q 320 560 640 600 T 1080 585 L 1080 655 L 0 655 Z" fill="#CCFBF1" fill-opacity="0.08"/>
      <!-- Tiered lakeside Tien Shan spruces along rocky promontories -->
      <path d="M 0 642 L 220 655 L 245 664 L 0 664 Z M 835 664 L 860 652 L 1080 638 L 1080 664 Z" fill="#06120F"/>
      <g fill="#081713">
        ${[42, 85, 132, 182, 895, 945, 995, 1042].map((x, idx) => {
          const h = idx % 2 === 0 ? 128 : 98;
          return `<polygon points="${x - 24},656 ${x},${656 - h} ${x + 24},656"/>`;
        }).join('')}
      </g>
      <!-- Glassy Kaindy Turquoise Water -->
      <rect x="0" y="660" width="1080" height="690" fill="#0D9488" fill-opacity="0.42"/>
      <line x1="0" y1="660" x2="1080" y2="660" stroke="#99F6E4" stroke-opacity="0.52" stroke-width="2.5"/>
      <!-- 6 Varied Submerged Spruce Trunks fading organically + broken aerial branches -->
      <g stroke="url(#trunkFade)" stroke-linecap="round">
        <line x1="175" y1="505" x2="175" y2="1285" stroke-width="7"/>
        <line x1="335" y1="440" x2="335" y2="1325" stroke-width="9"/>
        <line x1="495" y1="388" x2="495" y2="1340" stroke-width="11"/>
        <line x1="655" y1="425" x2="655" y2="1340" stroke-width="10.5"/>
        <line x1="795" y1="495" x2="795" y2="1315" stroke-width="8"/>
        <line x1="920" y1="555" x2="920" y2="1265" stroke-width="6.5"/>
      </g>
      <!-- Weathered aerial dead twig stubs above waterline -->
      <g stroke="#E7D8BE" stroke-opacity="0.72" stroke-width="3" stroke-linecap="round">
        <line x1="335" y1="530" x2="305" y2="555"/><line x1="495" y1="485" x2="532" y2="510"/>
        <line x1="495" y1="560" x2="458" y2="585"/><line x1="655" y1="510" x2="622" y2="538"/>
        <line x1="655" y1="590" x2="688" y2="612"/><line x1="795" y1="575" x2="825" y2="598"/>
      </g>
      <!-- Submerged ghostly emerald spruce needle boughs below waterline -->
      <g stroke="#5EEAD4" stroke-opacity="0.32" stroke-width="3.5" fill="none" stroke-linecap="round">
        <path d="M 295 925 L 335 900 L 375 925 M 285 995 L 335 965 L 385 995"/>
        <path d="M 450 905 L 495 876 L 540 905 M 438 982 L 495 950 L 552 982 M 425 1068 L 495 1032 L 565 1068"/>
        <path d="M 612 935 L 655 908 L 698 935 M 600 1015 L 655 985 L 710 1015 M 588 1098 L 655 1062 L 722 1098"/>
      </g>
      <!-- Concentric waterline surface rings hugging each trunk -->
      <g fill="none" stroke="#99F6E4" stroke-opacity="0.55" stroke-width="2.2">
        <ellipse cx="175" cy="818" rx="40" ry="8"/><ellipse cx="335" cy="852" rx="52" ry="10"/>
        <ellipse cx="495" cy="878" rx="64" ry="12"/><ellipse cx="655" cy="862" rx="60" ry="11"/>
        <ellipse cx="795" cy="832" rx="48" ry="9"/><ellipse cx="920" cy="805" rx="38" ry="8"/>
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-06',
    'Altyn-Emel Singing Dunes Gold',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Sweeping sunlit sand crests with fluid S-curved wind-sculpted shadow slip-faces of Altyn-Emel Singing Dunes beneath twilight stars.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="duneSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#08142B"/><stop offset="64%" stop-color="#13305E"/><stop offset="100%" stop-color="#1F4D5E"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#duneSky)"/>
      <circle cx="805" cy="270" r="76" fill="#F8ECCD" fill-opacity="0.94"/>
      <circle cx="805" cy="270" r="138" fill="#F8ECCD" fill-opacity="0.12"/>
      <g fill="#FFF2CC" fill-opacity="0.82">
        <circle cx="240" cy="205" r="3"/><circle cx="480" cy="175" r="2.5"/><circle cx="630" cy="140" r="3"/>
        <circle cx="155" cy="340" r="2"/><circle cx="385" cy="295" r="2"/>
      </g>
      <!-- Distant Dzungarian Alatau range -->
      <polygon points="0,715 190,615 415,690 660,595 920,675 1080,625 1080,765 0,765" fill="#162F50"/>
      <!-- Primary Dune Wave: sunlit slope & smooth S-curved slip-face shadow -->
      <path d="M 0 725 Q 345 505 690 745 T 1080 665 L 1080 1350 L 0 1350 Z" fill="#D9B678"/>
      <path d="M 0 725 Q 345 505 690 745 C 585 815, 425 875, 0 925 Z" fill="#9A7237"/>
      <!-- Midground Dune Wave -->
      <path d="M 0 925 Q 425 695 820 945 T 1080 885 L 1080 1350 L 0 1350 Z" fill="#BA8E4E"/>
      <path d="M 0 925 Q 425 695 820 945 C 695 1020, 495 1075, 0 1125 Z" fill="#7D5C2C"/>
      <!-- Foreground Dune Crest & Wind Ripples -->
      <path d="M 0 1125 Q 380 960 780 1125 T 1080 1065 L 1080 1350 L 0 1350 Z" fill="#6B4F28"/>
      <g fill="none" stroke="#FFF6D6" stroke-opacity="0.45" stroke-width="2.2">
        <path d="M 0 725 Q 345 505 690 745 T 1080 665"/>
        <path d="M 0 925 Q 425 695 820 945 T 1080 885"/>
        <path d="M 0 1125 Q 380 960 780 1125 T 1080 1065"/>
      </g>
      <g fill="none" stroke="#F8ECCD" stroke-opacity="0.18" stroke-width="1.8">
        <path d="M 190 1205 Q 360 1165 540 1210 T 920 1195"/>
        <path d="M 110 1275 Q 340 1245 560 1280 T 980 1265"/>
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-07',
    'Kiiz Üi Yurt Under Steppe Stars',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Traditional Kazakh yurt with kerege lattice, basqur oyu frieze, carved wooden sykyrlauyk door, hearth smoke, and steppe meadow.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#091814"/>
      <g fill="#E7D8BE">
        <circle cx="190" cy="195" r="3"/><circle cx="410" cy="135" r="3.5" fill="#FFFFFF"/><circle cx="690" cy="180" r="3"/>
        <circle cx="885" cy="335" r="3.5" fill="#FFFFFF"/><circle cx="145" cy="400" r="2.5" fill="#5EEAD4"/>
        <circle cx="315" cy="275" r="2"/><circle cx="620" cy="260" r="2"/>
      </g>
      <circle cx="820" cy="215" r="46" fill="#F8ECCD"/><circle cx="838" cy="205" r="40" fill="#091814"/>
      <!-- Rolling steppe foothills -->
      <path d="M 0 970 Q 320 880 610 955 T 1080 925 L 1080 1030 L 0 1030 Z" fill="#102C25"/>
      <!-- Hearth smoke ribbon rising from Shanyraq -->
      <path d="M 540 695 C 515 620, 585 555, 535 465 C 495 395, 565 335, 540 275" fill="none" stroke="#E7D8BE" stroke-opacity="0.24" stroke-width="8" stroke-linecap="round"/>
      <!-- Grounded oval steppe shadow beneath Kiiz Ui -->
      <rect x="0" y="1020" width="1080" height="330" fill="#173F35"/>
      <ellipse cx="540" cy="1024" rx="295" ry="18" fill="#071310" fill-opacity="0.62"/>
      <!-- Kiiz Ui felt dome & walls -->
      <path d="M 270 1020 L 292 835 Q 540 605 788 835 L 810 1020 Z" fill="#FAF4E8" stroke="#C4A063" stroke-width="5"/>
      <!-- Uyq dome ribs radiating from shanyraq -->
      <g stroke="#DFD5BE" stroke-width="2" fill="none">
        <path d="M 480 715 Q 405 755 335 832"/><path d="M 510 710 Q 465 765 425 832"/>
        <path d="M 540 708 L 540 832"/><path d="M 570 710 Q 615 765 655 832"/>
        <path d="M 600 715 Q 675 755 745 832"/>
      </g>
      <!-- Shanyraq wooden dome ring -->
      <path d="M 465 725 Q 540 672 615 725" fill="#C4A063" fill-opacity="0.34" stroke="#9B7845" stroke-width="7" stroke-linecap="round"/>
      <line x1="505" y1="704" x2="575" y2="718" stroke="#9B7845" stroke-width="3"/>
      <line x1="575" y1="704" x2="505" y2="718" stroke="#9B7845" stroke-width="3"/>
      <!-- Basqur decorative woven frieze with Kazakh oyu diamonds -->
      <rect x="292" y="832" width="496" height="28" fill="#173F35"/>
      <g fill="none" stroke="#C4A063" stroke-width="2">
        ${Array.from({ length: 12 }, (_, idx) => {
          const cx = 315 + idx * 41;
          return `<polygon points="${cx},838 ${cx + 12},846 ${cx},854 ${cx - 12},846"/>`;
        }).join('')}
      </g>
      <!-- Subtle kerege felt seam lines & tension ropes -->
      <g stroke="#DFD5BE" stroke-width="1.8">
        <line x1="365" y1="860" x2="352" y2="1020"/><line x1="425" y1="860" x2="418" y2="1020"/>
        <line x1="655" y1="860" x2="662" y2="1020"/><line x1="715" y1="860" x2="728" y2="1020"/>
      </g>
      <!-- Carved Sykyrlauyk wooden double door -->
      <rect x="488" y="860" width="104" height="160" rx="6" fill="#8A6734" stroke="#173F35" stroke-width="4"/>
      <line x1="540" y1="860" x2="540" y2="1020" stroke="#3D2912" stroke-width="3"/>
      <rect x="502" y="876" width="30" height="124" rx="3" fill="#ECC266" fill-opacity="0.34" stroke="#593E1E" stroke-width="2"/>
      <rect x="548" y="876" width="30" height="124" rx="3" fill="#ECC266" fill-opacity="0.34" stroke="#593E1E" stroke-width="2"/>
      <circle cx="532" cy="942" r="4" fill="#FFF2CC"/><circle cx="548" cy="942" r="4" fill="#FFF2CC"/>
      <line x1="0" y1="1020" x2="1080" y2="1020" stroke="#C4A063" stroke-opacity="0.5" stroke-width="3"/>
      <!-- Delicate foreground steppe grass tufts -->
      <g stroke="#0A1F1A" stroke-width="3.5" stroke-linecap="round">
        <path d="M 165 1110 L 152 1085 M 165 1110 L 168 1080 M 165 1110 L 180 1088"/>
        <path d="M 885 1095 L 872 1070 M 885 1095 L 888 1065 M 885 1095 L 900 1074"/>
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-08',
    'Dombra Acoustic Heritage Instrument',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Architectural technical line-art poster of the Kazakh two-stringed dombra with wood grain contour, inlaid rosette, acoustically spaced frets, and tuning pegs.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F4EFE4"/>
      <rect x="52" y="52" width="976" height="1246" rx="28" fill="#FAF8F2" stroke="#C4A063" stroke-width="4"/>
      <circle cx="540" cy="835" r="345" fill="none" stroke="#C4A063" stroke-opacity="0.26" stroke-width="2.5" stroke-dasharray="10 10"/>
      <circle cx="540" cy="835" r="275" fill="none" stroke="#173F35" stroke-opacity="0.1" stroke-width="2"/>
      <!-- Pear-shaped wooden body -->
      <path d="M 540 615 C 635 615, 725 740, 710 890 C 698 1005, 625 1085, 540 1085 C 455 1085, 382 1005, 370 890 C 355 740, 445 615, 540 615 Z" fill="#9B7845" stroke="#173F35" stroke-width="6"/>
      <path d="M 540 638 C 618 638, 692 750, 678 885 C 668 982, 608 1052, 540 1052 C 472 1052, 412 982, 402 885 C 388 750, 462 638, 540 638 Z" fill="#C49A64"/>
      <!-- Subtle spruce soundboard wood-grain contour arcs -->
      <g fill="none" stroke="#9B7845" stroke-opacity="0.32" stroke-width="2">
        <path d="M 465 685 Q 435 855 468 1018"/><path d="M 615 685 Q 645 855 612 1018"/>
      </g>
      <!-- Ornamental wooden soundboard inlay around soundhole -->
      <circle cx="540" cy="795" r="50" fill="none" stroke="#173F35" stroke-opacity="0.4" stroke-width="2"/>
      <circle cx="540" cy="795" r="42" fill="none" stroke="#E7D8BE" stroke-opacity="0.65" stroke-width="2.5" stroke-dasharray="6 6"/>
      <circle cx="540" cy="795" r="28" fill="#173F35" stroke="#E7D8BE" stroke-width="3.5"/>
      <!-- Tapered neck & carved peghead with peg stems -->
      <polygon points="522,210 558,210 564,625 516,625" fill="#593E1E" stroke="#173F35" stroke-width="4"/>
      <path d="M 510 155 L 570 155 L 562 215 L 518 215 Z" fill="#3D2912" stroke="#173F35" stroke-width="4"/>
      <line x1="514" y1="175" x2="494" y2="175" stroke="#173F35" stroke-width="6"/>
      <line x1="566" y1="195" x2="586" y2="195" stroke="#173F35" stroke-width="6"/>
      <circle cx="490" cy="175" r="10" fill="#173F35" stroke="#C4A063" stroke-width="2"/><circle cx="590" cy="195" r="10" fill="#173F35" stroke="#C4A063" stroke-width="2"/>
      <!-- Acoustically graduated frets (Perne) -->
      <g stroke="#E7D8BE" stroke-width="2.5">
        ${[246, 282, 316, 348, 379, 408, 435, 460, 484, 507, 528, 548, 567, 585].map((fy) => `<line x1="521" y1="${fy}" x2="559" y2="${fy}"/>`).join('')}
      </g>
      <!-- Carved wooden bridge (Tiyek) & Tailpiece pin -->
      <rect x="502" y="948" width="76" height="14" rx="4" fill="#3D2912" stroke="#E7D8BE" stroke-width="1.5"/>
      <rect x="526" y="1032" width="28" height="22" rx="4" fill="#173F35"/>
      <line x1="532" y1="185" x2="532" y2="1035" stroke="#FFF8EB" stroke-width="2.5"/>
      <line x1="548" y1="185" x2="548" y2="1035" stroke="#FFF8EB" stroke-width="2.5"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-09',
    'Golden Eagle & Steppe Sun',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Detailed soaring golden eagle with layered covert & primary feather linework over a radiant Heritage Gold sun and steppe horizon.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <circle cx="540" cy="560" r="365" fill="none" stroke="#C4A063" stroke-opacity="0.3" stroke-width="2" stroke-dasharray="10 10"/>
      <circle cx="540" cy="560" r="310" fill="#C4A063" fill-opacity="0.16" stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="3"/>
      <circle cx="540" cy="560" r="238" fill="#D4B072"/>
      <!-- Detailed soaring Berkut eagle with notched primary feathers & hooked head -->
      <path d="M 185 468 L 246 462 L 204 495 L 262 496 L 232 527 L 294 527 Q 390 546 488 592 L 500 535 Q 485 516 462 522 L 498 506 Q 536 502 548 530 L 556 592 Q 690 546 786 527 L 848 527 L 818 496 L 876 495 L 834 462 L 895 468 Q 725 380 582 494 L 540 484 L 498 494 Q 355 380 185 468 Z" fill="#0E241E"/>
      <path d="M 498 598 L 476 696 L 512 678 L 540 714 L 568 678 L 604 696 L 582 598 Z" fill="#0E241E"/>
      <!-- Fine gold covert & primary feather line-art + eagle eye highlight -->
      <circle cx="508" cy="516" r="3" fill="#FFF9E2"/>
      <g stroke="#C4A063" stroke-opacity="0.52" stroke-width="2" fill="none" stroke-linecap="round">
        <path d="M 472 528 Q 375 456 228 470"/><path d="M 478 548 Q 382 490 250 502"/><path d="M 484 568 Q 405 524 282 530"/>
        <path d="M 608 528 Q 705 456 852 470"/><path d="M 602 548 Q 698 490 830 502"/><path d="M 596 568 Q 675 524 798 530"/>
        <line x1="540" y1="602" x2="540" y2="698"/><line x1="522" y1="602" x2="506" y2="678"/><line x1="558" y1="602" x2="574" y2="678"/>
      </g>
      <polygon points="0,1040 280,910 540,1000 820,895 1080,1025 1080,1350 0,1350" fill="#0A1A15"/>
      <polygon points="0,1145 350,1035 675,1125 940,1025 1080,1095 1080,1350 0,1350" fill="#06120F"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-10',
    'Baursak & Piala Tea Hospitality',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Perspective ceramic piala tea bowl with Kazakh gold ornament over a table runner and golden baursaks served on a carved wooden astau tray.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <rect x="64" y="64" width="952" height="1222" rx="34" fill="#FFFDF8" stroke="#DFD5BE" stroke-width="4"/>
      <circle cx="540" cy="595" r="365" fill="#F4EFE4"/>
      <!-- Grounded hospitality wooden table surface -->
      <rect x="66" y="965" width="948" height="318" rx="22" fill="#EFE6D3" stroke="#C4A063" stroke-opacity="0.45" stroke-width="2"/>
      <rect x="200" y="965" width="680" height="318" fill="#E7D8BE" fill-opacity="0.48"/>
      <!-- Rising tea steam -->
      <path d="M 465 445 Q 445 385 475 335 M 540 425 Q 520 365 550 310 M 615 445 Q 595 385 625 335" fill="none" stroke="#9B7845" stroke-width="5" stroke-linecap="round"/>
      <!-- Perspective Piala bowl body, foot ring & porcelain saucer -->
      <ellipse cx="540" cy="836" rx="150" ry="22" fill="#E7D8BE" stroke="#C4A063" stroke-width="3.5"/>
      <path d="M 325 545 L 755 545 Q 732 785 540 808 Q 348 785 325 545 Z" fill="#173F35" stroke="#C4A063" stroke-width="6"/>
      <ellipse cx="540" cy="545" rx="215" ry="34" fill="#E7D8BE" stroke="#C4A063" stroke-width="5"/>
      <ellipse cx="540" cy="552" rx="188" ry="22" fill="#9B5924"/>
      <path d="M 445 552 Q 540 562 635 552" fill="none" stroke="#FFF2CC" stroke-opacity="0.45" stroke-width="2.5"/>
      <path d="M 340 605 Q 540 625 740 605" fill="none" stroke="#E7D8BE" stroke-dasharray="14 10" stroke-width="4"/>
      <path d="M 475 685 C 505 645, 575 645, 605 685 C 575 725, 505 725, 475 685 Z" fill="none" stroke="#ECC266" stroke-width="3"/>
      <rect x="455" y="808" width="170" height="22" rx="8" fill="#9B7845"/>
      <!-- Carved Astau wooden tray grounded flush on tabletop (y=965) -->
      <ellipse cx="540" cy="968" rx="275" ry="46" fill="#6E4E24"/>
      <ellipse cx="540" cy="952" rx="265" ry="42" fill="#8A6734" stroke="#593E1E" stroke-width="4"/>
      <ellipse cx="540" cy="950" rx="228" ry="30" fill="#9B7845"/>
      <ellipse cx="395" cy="918" rx="50" ry="32" fill="#D99B52" stroke="#9B7845" stroke-width="3"/>
      <ellipse cx="490" cy="908" rx="54" ry="34" fill="#E7B95D" stroke="#9B7845" stroke-width="3"/>
      <ellipse cx="595" cy="920" rx="52" ry="32" fill="#D99B52" stroke="#9B7845" stroke-width="3"/>
      <ellipse cx="685" cy="914" rx="46" ry="30" fill="#E7B95D" stroke="#9B7845" stroke-width="3"/>
      <ellipse cx="540" cy="895" rx="44" ry="26" fill="#F0C972" stroke="#9B7845" stroke-width="2.5"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-11',
    'Steppe Tulip (Qyzğaldaq) Botanical Art',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Detailed museum botanical plate of Kazakhstan’s wild steppe tulip grounded on an earthen meadow mound.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F5F5F0"/>
      <rect x="70" y="70" width="940" height="1210" rx="34" fill="#FFFDF8" stroke="#DFD5BE" stroke-width="4"/>
      <circle cx="540" cy="590" r="305" fill="#F4EFE4" stroke="#C4A063" stroke-opacity="0.35" stroke-width="2.5"/>
      <path d="M 300 1105 Q 540 1050 780 1105 L 755 1138 L 325 1138 Z" fill="#173F35" fill-opacity="0.18"/>
      <!-- Companion steppe grass blades -->
      <g stroke="#1E5144" stroke-opacity="0.65" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M 455 1102 Q 420 1015 385 975"/><path d="M 625 1102 Q 660 1015 695 975"/>
      </g>
      <path d="M 540 610 L 540 1095" stroke="#173F35" stroke-width="11" stroke-linecap="round"/>
      <path d="M 540 1015 Q 395 885 362 715 Q 478 815 540 1015 Z" fill="#1E5144"/>
      <path d="M 540 1015 Q 685 885 718 715 Q 602 815 540 1015 Z" fill="#0D9488"/>
      <!-- Overlapping multi-layered vermilion petals & botanical veins -->
      <path d="M 405 405 Q 405 628 540 642 Q 675 628 675 405 Q 608 468 540 338 Q 472 468 405 405 Z" fill="#B64632" stroke="#8C2F20" stroke-width="3"/>
      <path d="M 476 386 Q 540 302 604 386 Q 568 552 540 595 Q 512 552 476 386 Z" fill="#D96B43" stroke="#9A3624" stroke-width="2"/>
      <path d="M 540 330 L 540 585 M 462 425 Q 505 510 535 585 M 618 425 Q 575 510 545 585" fill="none" stroke="#FFF2CC" stroke-opacity="0.36" stroke-width="2"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-land-12',
    'Köl-Sai Pine Reflection Backdrop',
    'Kazakhstan Landmarks',
    'background',
    1080,
    1350,
    'Mirror alpine lake reflection bordered by lush multi-tiered Tien Shan pine forests of Köl-Sai Lakes.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="kols" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#143830"/><stop offset="48%" stop-color="#0D9488"/><stop offset="100%" stop-color="#0C1F3D"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#kols)"/>
      <circle cx="805" cy="240" r="54" fill="#F8ECCD" fill-opacity="0.86"/>
      <polygon points="0,700 240,455 510,660 800,395 1080,675 1080,700 0,700" fill="#0B1F1A"/>
      <polygon points="800,395 862,482 800,455 738,485" fill="#F1F5F9" fill-opacity="0.78"/>
      <!-- Soft mountain-base mist ribbon -->
      <path d="M 0 658 Q 360 635 720 662 T 1080 650 L 1080 700 L 0 700 Z" fill="#CCFBF1" fill-opacity="0.1"/>
      <!-- Shoreline rocky promontories & tiered Tien Shan pines (10 varied pines) -->
      <path d="M 0 692 L 265 692 L 235 705 L 0 705 Z M 815 692 L 1080 692 L 1080 705 L 845 705 Z" fill="#06120F"/>
      <g fill="#081713">
        ${[42, 85, 130, 178, 222, 858, 902, 948, 995, 1040].map((x, idx) => {
          const h = idx % 2 === 0 ? 155 : 118;
          return `<polygon points="${x - 26},696 ${x},${696 - h} ${x + 26},696"/>`;
        }).join('')}
      </g>
      <line x1="0" y1="700" x2="1080" y2="700" stroke="#99F6E4" stroke-opacity="0.45" stroke-width="2.5"/>
      <!-- Mirrored mountains & pines -->
      <polygon points="0,700 240,945 510,740 800,1005 1080,725 1080,700 0,700" fill="#0A1A15" fill-opacity="0.45"/>
      <g fill="#081713" fill-opacity="0.42">
        ${[42, 85, 130, 178, 222, 858, 902, 948, 995, 1040].map((x, idx) => {
          const h = idx % 2 === 0 ? 155 : 118;
          return `<polygon points="${x - 26},700 ${x},${700 + h} ${x + 26},700"/>`;
        }).join('')}
      </g>
      <g stroke="#99F6E4" stroke-opacity="0.34" stroke-width="3">
        <line x1="120" y1="780" x2="960" y2="780"/><line x1="200" y1="880" x2="880" y2="880"/><line x1="150" y1="1040" x2="930" y2="1040"/>
      </g>
    </svg>`
  ),
];

// =====================================================================
// 4. EDITORIAL BACKDROPS & LUXURY TEXTURES (16)
// =====================================================================
const EDITORIAL_BACKDROPS: BuiltinAssetSpec[] = [
  ['qazaq-bg-01', 'Forest Emerald Silk Wash', '#1E5144', '#0B1F1A', '#C4A063'],
  ['qazaq-bg-02', 'Obsidian Gold Luxury', '#173F35', '#071410', '#E7D8BE'],
  ['qazaq-bg-03', 'Parchment Ivory Manuscript', '#FAF9F5', '#EDE8DA', '#9B7845'],
  ['qazaq-bg-04', 'Midnight Astana Navy', '#163464', '#0A1830', '#C4A063'],
  ['qazaq-bg-05', 'Steppe Teal Lagoon', '#0D9488', '#0A3B36', '#E7D8BE'],
  ['qazaq-bg-06', 'Warm Terracotta Dusk', '#9B4D32', '#471C10', '#F1DFC0'],
  ['qazaq-bg-07', 'Almaty Dawn Cream', '#FFFDF8', '#F2E7D5', '#9B7845'],
  ['qazaq-bg-08', 'Royal Heritage Brass', '#9B7845', '#523C1E', '#FFFFFF'],
  ['qazaq-bg-09', 'Sage Botanical Mist', '#EDF3EE', '#D4E2D8', '#173F35'],
  ['qazaq-bg-10', 'Deep Plum Cultural Velvet', '#4C1D3D', '#240B1C', '#E7D8BE'],
].map(([id, name, c1, c2, border]) =>
  makeAsset(
    id,
    name,
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    `Layered ${name} studio backdrop ready for 4:5 portrait and 1:1 square Instagram posts.`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="bg_${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#bg_${id})"/>
      <circle cx="880" cy="220" r="320" fill="${border}" fill-opacity="0.08"/>
      <circle cx="180" cy="1120" r="280" fill="${border}" fill-opacity="0.06"/>
      <rect x="44" y="44" width="992" height="1262" rx="26" fill="none" stroke="${border}" stroke-opacity="0.45" stroke-width="3"/>
    </svg>`
  )
).concat([
  makeAsset(
    'qazaq-bg-11',
    'Crisp Ivory Architectural Grid',
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    'Academic notebook grid backdrop for grammar rules, vowel harmony, and study charts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <g stroke="#173F35" stroke-opacity="0.07" stroke-width="2">
        ${Array.from({ length: 18 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="1350"/>`).join('')}
        ${Array.from({ length: 23 }, (_, i) => `<line x1="0" y1="${i * 60}" x2="1080" y2="${i * 60}"/>`).join('')}
      </g>
      <rect x="48" y="48" width="984" height="1254" rx="22" fill="none" stroke="#9B7845" stroke-width="3"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-bg-12',
    'Dark Emerald Architectural Grid',
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    'Dark forest engineering grid backdrop for modern typography and quiz posts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0E241E"/>
      <g stroke="#E7D8BE" stroke-opacity="0.09" stroke-width="2">
        ${Array.from({ length: 18 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="1350"/>`).join('')}
        ${Array.from({ length: 23 }, (_, i) => `<line x1="0" y1="${i * 60}" x2="1080" y2="${i * 60}"/>`).join('')}
      </g>
      <rect x="48" y="48" width="984" height="1254" rx="22" fill="none" stroke="#C4A063" stroke-opacity="0.5" stroke-width="3"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-bg-13',
    'Minimalist Cream Arch Sanctuary',
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    'Soft cream arch portal framing center-aligned Kazakh vocabulary cards.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <path d="M 110 1240 L 110 470 A 430 430 0 0 1 970 470 L 970 1240 Z" fill="#F5F5F0" stroke="#C4A063" stroke-width="6"/>
      <path d="M 140 1210 L 140 480 A 400 400 0 0 1 940 480 L 940 1210 Z" fill="none" stroke="#9B7845" stroke-opacity="0.35" stroke-width="2"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-bg-14',
    'Kazakhstan Postcard Frame (Қазақстан)',
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    'Vintage postcard aesthetic with heritage stamp corner and warm ivory framing.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#EFECE3"/>
      <rect x="64" y="64" width="952" height="1222" rx="18" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
      <rect x="800" y="106" width="170" height="200" rx="10" fill="#173F35" stroke="#C4A063" stroke-width="3"/>
      ${SHANYRAQ_GROUP(885, 190, 48, '#E7D8BE', 3)}
      <text x="885" y="280" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="18" fill="#E7D8BE">KAZAKHSTAN</text>
      <text x="120" y="160" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="22" fill="#9B7845">POSTCARD · ҚАЗАҚСТАН</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-bg-15',
    'Emerald & Teal Aurora Steppe',
    'Editorial Backdrops',
    'background',
    1080,
    1350,
    'Smooth modern gradient wash blending Qazaqsha Forest Green and Steppe Teal.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <linearGradient id="aur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0B1F1A"/><stop offset="50%" stop-color="#173F35"/><stop offset="100%" stop-color="#0D9488"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#aur)"/>
      <circle cx="540" cy="400" r="460" fill="#5EEAD4" fill-opacity="0.08"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-bg-16',
    'Golden Hour Radial Spotlight',
    'Editorial Backdrops',
    'background',
    1080,
    1080,
    'Warm brass radial light on dark forest backdrop for hero quotes and single posts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <radialGradient id="ghr" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#4A391E"/><stop offset="55%" stop-color="#173F35"/><stop offset="100%" stop-color="#0A1A15"/>
        </radialGradient>
      </defs>
      <rect width="1080" height="1080" fill="url(#ghr)"/>
      <rect x="44" y="44" width="992" height="992" rx="28" fill="none" stroke="#C4A063" stroke-opacity="0.45" stroke-width="3"/>
    </svg>`
  ),
]);

// =====================================================================
// 5. KAZAKH ALPHABET CALLIGRAPHY ART PLATES (12)
// =====================================================================
const ALPHABET_CARDS: BuiltinAssetSpec[] = (
  [
    ['qazaq-alpha-01', 'Ә ә', '/æ/', 'Сәлем', 'Open front "a" like in "cat"', '#173F35', '#F5F5F0'],
    ['qazaq-alpha-02', 'Ғ ғ', '/ʁ/', 'Ғарыш', 'Soft voiced uvular "gh"', '#0F2447', '#FFFFFF'],
    ['qazaq-alpha-03', 'Қ қ', '/q/', 'Қазақстан', 'Deep back-throat uvular "k"', '#102C25', '#FAF9F5'],
    ['qazaq-alpha-04', 'Ң ң', '/ŋ/', 'Қалың', 'Nasal "ng" like in "sing"', '#173F35', '#F4EFE4'],
    ['qazaq-alpha-05', 'Ө ө', '/ø/', 'Өмір', 'Rounded "oo" lips + "eh" vowel', '#1E5144', '#FFFFFF'],
    ['qazaq-alpha-06', 'Ұ ұ', '/ʊ/', 'Ұлт', 'Short back "oo" like in "book"', '#0F2447', '#F5F5F0'],
    ['qazaq-alpha-07', 'Ү ү', '/y/', 'Үйрен', 'Rounded "oo" lips + "ee" vowel', '#173F35', '#FFFFFF'],
    ['qazaq-alpha-08', 'Һ һ', '/h/', 'Қаһарман', 'Soft breathy voiceless "h"', '#0E241E', '#FAF9F5'],
    ['qazaq-alpha-09', 'І і', '/ɪ/', 'Тіл', 'Crisp short front "i" like "bit"', '#102C25', '#F5F5F0'],
  ] as const
).map(([id, letter, ipa, ex, desc, ink, bg]) =>
  makeAsset(
    id,
    `Letter Spotlight: ${letter} (${ipa})`,
    'Kazakh Alphabet Art',
    'template',
    1080,
    1080,
    `Signature Kazakh letter calligraphy plate teaching ${letter} ${ipa} with example "${ex}".`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="${bg}"/>
      <rect x="64" y="64" width="952" height="952" rx="36" fill="#FFFFFF" stroke="#9B7845" stroke-width="5"/>
      <text x="120" y="150" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="24" fill="#9B7845">KAZAKH SIGNATURE LETTER · @kz.qazaqsha</text>
      <circle cx="540" cy="445" r="215" fill="${ink}" stroke="#C4A063" stroke-width="6"/>
      <text x="540" y="510" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="168" fill="#FFFFFF">${letter}</text>
      <text x="540" y="750" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="42" fill="#0D9488">${ipa}  ·  ${ex}</text>
      <text x="540" y="825" text-anchor="middle" font-family="DM Sans, system-ui, sans-serif" font-weight="600" font-size="30" fill="#475569">${desc}</text>
      <text x="540" y="935" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="22" fill="#9B7845">Practice audio free at qazaqsha.ai.studio</text>
    </svg>`
  )
).concat([
  makeAsset(
    'qazaq-alpha-10',
    'All 9 Signature Kazakh Letters Plate',
    'Kazakh Alphabet Art',
    'template',
    1080,
    1080,
    'Clean 3×3 typographic poster featuring all 9 uniquely Kazakh Cyrillic letters.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#173F35"/>
      <text x="540" y="128" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="46" fill="#FFFFFF">9 Signature Kazakh Letters</text>
      ${['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І']
        .map((ch, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const x = 135 + col * 280;
          const y = 195 + row * 245;
          return `<rect x="${x}" y="${y}" width="250" height="215" rx="22" fill="#F5F5F0" stroke="#C4A063" stroke-width="4"/><text x="${x + 125}" y="${y + 145}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="112" fill="#173F35">${ch}</text>`;
        })
        .join('')}
      <text x="540" y="995" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="24" fill="#E7D8BE">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-alpha-11',
    '42-Letter Alphabet Lab Promo Banner',
    'Kazakh Alphabet Art',
    'template',
    1080,
    566,
    'Landscape banner highlighting Qazaqsha’s 42-Letter Alphabet Lab with slow & normal audio.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="566" viewBox="0 0 1080 566">
      <rect width="1080" height="566" fill="#0F2447"/>
      <rect x="36" y="36" width="1008" height="494" rx="24" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <text x="540" y="185" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#5EEAD4">INTERACTIVE ALPHABET LAB</text>
      <text x="540" y="300" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="82" fill="#FFFFFF">42 Kazakh Letters</text>
      <text x="540" y="385" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="30" fill="#E7D8BE">Hear Slow &amp; Natural Audio · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-alpha-12',
    'Vowel Harmony Visual Chart (Жуан vs Жіңішке)',
    'Kazakh Alphabet Art',
    'template',
    1080,
    1350,
    'Side-by-side infographic plate showing Back (Жуан) vs Front (Жіңішке) Kazakh vowels.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F5F5F0"/>
      <text x="540" y="140" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="52" fill="#173F35">Kazakh Vowel Harmony</text>
      <text x="540" y="195" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="26" fill="#9B7845">Үндестік заңы</text>
      <rect x="70" y="260" width="445" height="860" rx="28" fill="#173F35"/>
      <rect x="565" y="260" width="445" height="860" rx="28" fill="#FFFFFF" stroke="#173F35" stroke-width="5"/>
      <text x="292" y="365" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="36" fill="#E7D8BE">BACK (Жуан)</text>
      <text x="292" y="545" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="68" fill="#FFFFFF">а · о · ұ · ы</text>
      <text x="292" y="720" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="54" fill="#5EEAD4">Достар</text>
      <text x="292" y="780" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="28" fill="#DCE7E0">Friends (-тар)</text>
      <text x="788" y="365" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="36" fill="#9B7845">FRONT (Жіңішке)</text>
      <text x="788" y="545" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="62" fill="#173F35">ә · ө · ү · і · е</text>
      <text x="788" y="720" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="54" fill="#0D9488">Күндер</text>
      <text x="788" y="780" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="28" fill="#475569">Days (-дер)</text>
      <text x="540" y="1245" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="26" fill="#173F35">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  ),
]);

// =====================================================================
// 6. KAZAKH PHRASE & CULTURAL ART BADGES (12)
// =====================================================================
const PHRASE_BADGES: BuiltinAssetSpec[] = (
  [
    ['qazaq-phrase-01', 'Сәлем!', 'sah-LEM', 'Hello!', '#173F35', '#F5F5F0'],
    ['qazaq-phrase-02', 'Рақмет!', 'rahk-MET', 'Thank you!', '#0F2447', '#FFFFFF'],
    ['qazaq-phrase-03', 'Ақ жол!', 'ahk ZHOL', 'Have a safe journey!', '#102C25', '#FAF9F5'],
    ['qazaq-phrase-04', 'Ас болсын!', 'ahs bol-SYN', 'Enjoy your meal!', '#173F35', '#F4EFE4'],
    ['qazaq-phrase-05', 'Керемет!', 'keh-reh-MET', 'Wonderful / Great!', '#0D9488', '#FFFFFF'],
    ['qazaq-phrase-06', 'Тамаша!', 'tah-mah-SHAH', 'Fantastic / Amazing!', '#173F35', '#FFFFFF'],
    ['qazaq-phrase-07', 'Сәттілік!', 'set-tee-LEEK', 'Good luck / Success!', '#0F2447', '#F5F5F0'],
    ['qazaq-phrase-08', 'Қош келдіңіз!', 'kosh kel-dee-NGEEZ', 'Welcome! (Polite)', '#1E5144', '#FAF9F5'],
    ['qazaq-phrase-09', 'Қайырлы таң!', 'ky-yr-LY tahng', 'Good morning!', '#9B7845', '#FFFDF8'],
    ['qazaq-phrase-10', 'Қайырлы кеш!', 'ky-yr-LY kesh', 'Good evening!', '#E7D8BE', '#0A1A15'],
    ['qazaq-phrase-11', 'Бәрі жақсы болады', 'beh-REE zhahk-SY boh-LAH-dy', 'Everything will be good', '#173F35', '#FFFFFF'],
    ['qazaq-phrase-12', 'Қазақша сөйлейік!', 'kah-zahk-SHAH søy-ley-EEK', 'Let us speak Kazakh!', '#102C25', '#F5F5F0'],
  ] as ReadonlyArray<readonly [string, string, string, string, string, string]>
).map(([id, kz, tr, en, accent, bg], i) => {
  const dark = bg === '#0A1A15';
  const ink = dark ? '#FFFFFF' : '#173F35';
  return makeAsset(
    id,
    `Phrase Stamp: ${kz} (${en})`,
    'Kazakh Phrase Badges',
    'template',
    1080,
    1080,
    `Ready-to-post 1:1 Kazakh vocabulary card for "${kz}" (${en}).`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="${bg}"/>
      <rect x="64" y="64" width="952" height="952" rx="34" fill="none" stroke="${accent}" stroke-width="6"/>
      ${HORNS_MOTIF(540, 210, 140, dark ? '#C4A063' : '#9B7845', 4.5)}
      <text x="540" y="485" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="${kz.length > 15 ? 74 : 104}" fill="${ink}">${kz}</text>
      <text x="540" y="575" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="34" fill="${dark ? '#5EEAD4' : '#0D9488'}">${tr}</text>
      <line x1="250" y1="640" x2="830" y2="640" stroke="${dark ? '#C4A063' : '#D7D0BF'}" stroke-width="3"/>
      <text x="540" y="735" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="44" fill="${dark ? '#E7D8BE' : '#0F2447'}">${en}</text>
      <text x="112" y="948" font-family="DM Sans, sans-serif" font-weight="700" font-size="24" fill="${dark ? '#FFFFFF' : '#173F35'}">@kz.qazaqsha</text>
      <text x="968" y="948" text-anchor="end" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="22" fill="${dark ? '#C4A063' : '#9B7845'}">CARD ${String(i + 1).padStart(2, '0')} · qazaqsha.ai.studio</text>
    </svg>`
  );
});

// =====================================================================
// 7. CAROUSEL & STORY FRAME TEMPLATES (14)
// =====================================================================
const FRAME_TEMPLATES: BuiltinAssetSpec[] = [
  makeAsset(
    'qazaq-tpl-01',
    'Portrait Heritage Arch Overlay (4:5)',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    '1080×1350 emerald border frame with classic Kazakh yurt arch interior.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <path d="M 76 1270 L 76 410 A 464 464 0 0 1 1004 410 L 1004 1270 Z" fill="#FFFFFF" stroke="#C4A063" stroke-width="6"/>
      ${SHANYRAQ_GROUP(540, 195, 58, '#E7D8BE', 3)}
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-02',
    'Minimalist Academic Notebook (4:5)',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'Crisp parchment study sheet with ruled margin and brass binder accent.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <line x1="128" y1="0" x2="128" y2="1350" stroke="#C4A063" stroke-width="3"/>
      <g stroke="#DCE0D6" stroke-width="2">
        ${Array.from({ length: 17 }, (_, i) => `<line x1="0" y1="${130 + i * 70}" x2="1080" y2="${130 + i * 70}"/>`).join('')}
      </g>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-03',
    'Gold Foil Double-Border Square Frame (1:1)',
    'Carousel & Story Frames',
    'template',
    1080,
    1080,
    'Clean 1:1 forest green canvas framed by double hairline gold lines.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0E241E"/>
      <rect x="48" y="48" width="984" height="984" rx="28" fill="none" stroke="#C4A063" stroke-width="5"/>
      <rect x="68" y="68" width="944" height="944" rx="20" fill="none" stroke="#E7D8BE" stroke-opacity="0.45" stroke-width="2"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-04',
    'Quiz Show Spotlight Stage (Navy & Gold)',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'Structured dark navy spotlight stage crafted for high-engagement Instagram quiz posts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <defs>
        <radialGradient id="qspot" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stop-color="#1A3A70"/><stop offset="100%" stop-color="#0A1830"/>
        </radialGradient>
      </defs>
      <rect width="1080" height="1350" fill="url(#qspot)"/>
      <rect x="64" y="64" width="952" height="1222" rx="30" fill="none" stroke="#C4A063" stroke-width="4"/>
      <text x="540" y="138" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="24" fill="#E7D8BE">KAZAKH CHALLENGE · @kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-05',
    'Word of the Day Flashcard Frame (Teal & Ivory)',
    'Carousel & Story Frames',
    'template',
    1080,
    1080,
    'Dual-tone flashcard base with teal top band and clean ivory study card.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <rect width="1080" height="220" fill="#0D9488"/>
      <text x="540" y="130" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="44" fill="#FFFFFF">WORD OF THE DAY</text>
      <rect x="68" y="170" width="944" height="825" rx="28" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-06',
    'Story Top-Safe Yurt Arch Frame (9:16)',
    'Carousel & Story Frames',
    'template',
    1080,
    1920,
    'Full 1080×1920 Instagram Story backdrop respecting Instagram top & bottom safe zones.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect width="1080" height="1920" fill="#173F35"/>
      <rect x="64" y="250" width="952" height="1360" rx="40" fill="#F5F5F0" stroke="#C4A063" stroke-width="5"/>
      ${SHANYRAQ_GROUP(540, 155, 48, '#E7D8BE', 3)}
      <text x="540" y="1760" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="28" fill="#E7D8BE">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-07',
    'Story Poll Stage Backdrop (9:16)',
    'Carousel & Story Frames',
    'template',
    1080,
    1920,
    '9:16 Story canvas with dedicated sticker stage box at lower third.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
      <rect width="1080" height="1920" fill="#0F2447"/>
      <rect x="72" y="290" width="936" height="860" rx="34" fill="#FFFFFF"/>
      <rect x="110" y="1220" width="860" height="360" rx="28" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <text x="540" y="1415" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="32" fill="#E7D8BE">TAP POLL / QUIZ STICKER HERE</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-08',
    'Side-by-Side Comparison Frame (Сіз vs Сен)',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'Two-column comparison layout built for Formal vs Casual or Mistake vs Natural Kazakh.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#F5F5F0"/>
      <rect x="64" y="160" width="460" height="1060" rx="26" fill="#173F35"/>
      <rect x="556" y="160" width="460" height="1060" rx="26" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
      <text x="294" y="250" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="40" fill="#E7D8BE">POLITE (Сіз)</text>
      <text x="786" y="250" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="40" fill="#173F35">CASUAL (Сен)</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-09',
    'Reel Title Cover Frame (9:16)',
    'Carousel & Story Frames',
    'template',
    1080,
    1920,
    '9:16 vertical Reel cover backdrop with bold center banner area.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
      <defs>
        <linearGradient id="rlc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0E241E"/><stop offset="100%" stop-color="#173F35"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#rlc)"/>
      <rect x="86" y="560" width="908" height="720" rx="38" fill="#F5F5F0" stroke="#C4A063" stroke-width="6"/>
      <text x="540" y="1420" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="30" fill="#5EEAD4">1-MINUTE KAZAKH REEL · @kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-10',
    'Carousel Hook Cover Frame',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'High-impact dark emerald hook frame with subtle arrow prompt at bottom right.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <rect x="64" y="64" width="952" height="1140" rx="30" fill="#FFFFFF"/>
      <text x="64" y="1282" font-family="DM Sans, sans-serif" font-weight="700" font-size="28" fill="#FFFFFF">@kz.qazaqsha</text>
      <text x="1016" y="1282" text-anchor="end" font-family="DM Sans, sans-serif" font-weight="700" font-size="28" fill="#E7D8BE">Swipe to continue →</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-11',
    'Carousel Final CTA Banner Frame',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'Closing slide template driving followers to start A1 Module 1 free at qazaqsha.ai.studio.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#0F2C24"/>
      ${SHANYRAQ_GROUP(540, 320, 120, '#E7D8BE', 5)}
      <text x="540" y="560" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="68" fill="#FFFFFF">Start Learning Free</text>
      <text x="540" y="645" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="34" fill="#E7D8BE">A1 Module 1 &amp; 42-Letter Alphabet Lab</text>
      <rect x="210" y="745" width="660" height="110" rx="22" fill="#9B7845"/>
      <text x="540" y="814" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="34" fill="#FFFFFF">qazaqsha.ai.studio</text>
      <text x="64" y="1282" font-family="DM Sans, sans-serif" font-weight="700" font-size="28" fill="#FFFFFF">@kz.qazaqsha</text>
      <text x="1016" y="1282" text-anchor="end" font-family="DM Sans, sans-serif" font-weight="600" font-size="26" fill="#E7D8BE">Learn. Understand. Speak.</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-12',
    '10-Minute Daily Habit Visual Card',
    'Carousel & Story Frames',
    'template',
    1080,
    1080,
    'Study habit milestone card encouraging 10 minutes of daily Kazakh practice.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <rect x="64" y="64" width="952" height="952" rx="34" fill="#FFFFFF" stroke="#173F35" stroke-width="5"/>
      <circle cx="540" cy="430" r="190" fill="none" stroke="#E2DDD0" stroke-width="26"/>
      <circle cx="540" cy="430" r="190" fill="none" stroke="#0D9488" stroke-width="26" stroke-dasharray="895 1200" stroke-linecap="round"/>
      <text x="540" y="455" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="96" fill="#173F35">10 min</text>
      <text x="540" y="735" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="48" fill="#0F2447">Daily Kazakh Study Goal</text>
      <text x="540" y="810" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="28" fill="#9B7845">Track streaks free on qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-13',
    'Pronunciation Audio Waveform Stage',
    'Carousel & Story Frames',
    'template',
    1080,
    1080,
    'Audio pronunciation backdrop featuring crisp emerald & gold waveform bars.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0E241E"/>
      <rect x="64" y="64" width="952" height="952" rx="30" fill="#173F35" stroke="#C4A063" stroke-width="4"/>
      <g transform="translate(150, 440)">
        ${[50, 120, 85, 175, 220, 140, 260, 195, 110, 240, 165, 95, 190, 130, 65]
          .map(
            (h, idx) =>
              `<rect x="${idx * 54}" y="${130 - h / 2}" width="30" height="${h}" rx="15" fill="${idx % 3 === 0 ? '#C4A063' : '#5EEAD4'}"/>`
          )
          .join('')}
      </g>
      <text x="540" y="840" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="28" fill="#E7D8BE">SLOW &amp; NATURAL KAZAKH AUDIO</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-tpl-14',
    'Dialogue Bubble Conversation Backdrop',
    'Carousel & Story Frames',
    'template',
    1080,
    1350,
    'Clean dialogue illustration stage for Almaty café, bazaar, and taxi conversations.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#FAF9F5"/>
      <rect x="84" y="210" width="660" height="230" rx="28" fill="#173F35"/>
      <rect x="336" y="510" width="660" height="230" rx="28" fill="#FFFFFF" stroke="#9B7845" stroke-width="4"/>
      <rect x="84" y="810" width="660" height="230" rx="28" fill="#0D9488"/>
      <text x="540" y="1215" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="34" fill="#173F35">Real-Life Kazakh Dialogues · @kz.qazaqsha</text>
    </svg>`
  ),
];

// =====================================================================
// 8. CEFR LEVEL & CERTIFICATE GRAPHICS (10)
// =====================================================================
const CEFR_CERTIFICATE_ASSETS: BuiltinAssetSpec[] = (
  [
    ['qazaq-cefr-a1', 'A1', 'Foundations · Free Module 1', '#173F35', '#E7D8BE'],
    ['qazaq-cefr-a2', 'A2', 'Elementary · Everyday Life', '#0D9488', '#FFFFFF'],
    ['qazaq-cefr-b1', 'B1', 'Intermediate · Conversations', '#9B7845', '#FFFFFF'],
    ['qazaq-cefr-b2', 'B2', 'Upper-Intermediate · Fluency', '#0F2447', '#E7D8BE'],
    ['qazaq-cefr-c1', 'C1', 'Mastery · Academic & Pro', '#0A1A15', '#C4A063'],
  ] as const
).map(([id, lvl, sub, bg, accent]) =>
  makeAsset(
    id,
    `CEFR Level ${lvl} Proficiency Crest`,
    'CEFR & Certificates',
    'template',
    1080,
    1080,
    `Official Qazaqsha CEFR ${lvl} level spotlight crest (${sub}).`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <circle cx="540" cy="510" r="370" fill="${bg}" stroke="#C4A063" stroke-width="10"/>
      <circle cx="540" cy="510" r="334" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="3"/>
      <text x="540" y="325" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="30" fill="${accent}">QAZAQSHA LEVEL</text>
      <text x="540" y="570" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="220" fill="#FFFFFF">${lvl}</text>
      <text x="540" y="685" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="34" fill="${accent}">${sub}</text>
      <text x="540" y="990" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="24" fill="#173F35">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  )
).concat([
  makeAsset(
    'qazaq-cefr-qr',
    'QR-Verified Certificate Corner Seal',
    'CEFR & Certificates',
    'logo',
    1080,
    1080,
    'Official verified credential seal for certificate launch campaigns.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#173F35"/>
      <circle cx="540" cy="540" r="380" fill="#FFFFFF" stroke="#C4A063" stroke-width="14"/>
      <circle cx="540" cy="540" r="340" fill="none" stroke="#173F35" stroke-width="4" stroke-dasharray="10 8"/>
      ${SHANYRAQ_GROUP(540, 365, 92, '#173F35', 4.5)}
      <text x="540" y="545" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="68" fill="#173F35">QR VERIFIED</text>
      <text x="540" y="618" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="34" fill="#9B7845">Qazaqsha Proficiency</text>
      <text x="540" y="700" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#0D9488">SCORE &gt;70% STANDARD</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-cefr-exam',
    '20-Question Exam Milestone Graphic',
    'CEFR & Certificates',
    'template',
    1080,
    1080,
    'Visual badge celebrating Qazaqsha’s 20-question certification assessment.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#0F2447"/>
      <rect x="88" y="88" width="904" height="904" rx="40" fill="#FFFFFF"/>
      <text x="540" y="340" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="30" fill="#9B7845">CERTIFICATION ASSESSMENT</text>
      <text x="540" y="535" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="140" fill="#173F35">20 Qs</text>
      <text x="540" y="640" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="40" fill="#0F2447">71%+ Passing Requirement</text>
      <text x="540" y="845" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#0D9488">qazaqsha.ai.studio · @kz.qazaqsha</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-cefr-roadmap',
    '50-Module A1–C1 Roadmap Emblem',
    'CEFR & Certificates',
    'template',
    1080,
    1350,
    'Structured 5-level, 50-module curriculum progression poster.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#173F35"/>
      <text x="540" y="155" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="56" fill="#FFFFFF">50-Module Roadmap</text>
      ${['A1 · Foundations', 'A2 · Elementary', 'B1 · Intermediate', 'B2 · Upper-Int.', 'C1 · Mastery']
        .map(
          (lbl, idx) =>
            `<rect x="110" y="${235 + idx * 185}" width="860" height="140" rx="22" fill="#F5F5F0" stroke="#C4A063" stroke-width="4"/><text x="160" y="${320 + idx * 185}" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="44" fill="#173F35">${lbl}</text><text x="920" y="${320 + idx * 185}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="28" fill="#9B7845">10 MODULES</text>`
        )
        .join('')}
      <text x="540" y="1250" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="28" fill="#E7D8BE">@kz.qazaqsha · qazaqsha.ai.studio</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-cefr-compass',
    'Placement Test Compass Graphic',
    'CEFR & Certificates',
    'template',
    1080,
    1080,
    'Visual compass emblem promoting Qazaqsha’s free CEFR Kazakh Placement Test.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#FAF9F5"/>
      <circle cx="540" cy="480" r="280" fill="#173F35" stroke="#C4A063" stroke-width="8"/>
      <polygon points="540,245 595,480 540,715 485,480" fill="#E7D8BE"/>
      <polygon points="540,245 595,480 485,480" fill="#C4A063"/>
      <circle cx="540" cy="480" r="28" fill="#0F2447" stroke="#FFFFFF" stroke-width="4"/>
      <text x="540" y="850" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="48" fill="#173F35">Free Placement Test</text>
      <text x="540" y="920" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#9B7845">Find Your Level: A1 to C1</text>
    </svg>`
  ),
  makeAsset(
    'qazaq-cefr-passed',
    'Proficiency Passed Stamp (71%+ Standard)',
    'CEFR & Certificates',
    'logo',
    1080,
    1080,
    'Clean rubber-stamp style credential badge for learner congratulations posts.',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="#F5F5F0"/>
      <g transform="rotate(-10 540 540)">
        <rect x="140" y="340" width="800" height="400" rx="34" fill="#FFFFFF" stroke="#173F35" stroke-width="14"/>
        <rect x="166" y="366" width="748" height="348" rx="22" fill="none" stroke="#9B7845" stroke-width="4"/>
        <text x="540" y="515" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="96" fill="#173F35">CERTIFIED</text>
        <text x="540" y="610" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="38" fill="#0D9488">QAZAQSHA · 71%+ EXAM PASS</text>
      </g>
    </svg>`
  ),
]);

// =====================================================================
// 9. KAZAKH CULTURE & TRAVEL ILLUSTRATION BADGES (10 MORE -> 111+ TOTAL)
// =====================================================================
const CULTURE_EXTRAS: BuiltinAssetSpec[] = [
  ['qazaq-cult-01', '7 Kazakh Numbers (1–7) Visual Card', 'Kazakh Phrase Badges', 'template', 'Бір · Екі · Үш · Төрт · Бес · Алты · Жеті', '1 through 7 in Kazakh'],
  ['qazaq-cult-02', 'Days of the Week Header Plate', 'Kazakh Phrase Badges', 'template', 'Дүйсенбі – Жексенбі', 'Monday to Sunday in Kazakh'],
  ['qazaq-cult-03', 'Four Seasons in Kazakhstan Card', 'Kazakh Phrase Badges', 'template', 'Көктем · Жаз · Күз · Қыс', 'Spring · Summer · Autumn · Winter'],
  ['qazaq-cult-04', 'Kazakh Family Tree Starter Plate', 'Kazakh Phrase Badges', 'template', 'Ата · Әже · Әке · Ана', 'Grandfather · Grandmother · Father · Mother'],
  ['qazaq-cult-05', 'Almaty Café Ordering Mini Card', 'Kazakh Phrase Badges', 'template', 'Бір шай, өтінемін!', 'One tea, please!'],
  ['qazaq-cult-06', 'Green Bazaar Market Question Card', 'Kazakh Phrase Badges', 'template', 'Бұл қанша тұрады?', 'How much does this cost?'],
  ['qazaq-cult-07', 'Kazakh Nature Elements Poster', 'Kazakh Phrase Badges', 'template', 'Тау · Көл · Дала · Аспан', 'Mountain · Lake · Steppe · Sky'],
  ['qazaq-cult-08', 'Nauryz Spring Celebration Emblem', 'Kazakh Phrase Badges', 'template', 'Наурыз мейрамы құтты болсын!', 'Happy Nauryz Celebration!'],
  ['qazaq-cult-09', 'Polite Travel Starter Stamp', 'Kazakh Phrase Badges', 'template', 'Кешіріңіз · Қайда?', 'Excuse me · Where?'],
  ['qazaq-cult-10', 'Qazaqsha AI Tutor Spotlight Card', 'Kazakh Phrase Badges', 'template', 'Қазақша сөйлесейік', 'Let us chat in Kazakh'],
].map(([id, name, folder, cat, kz, en], i) => {
  const palette = [
    ['#173F35', '#F5F5F0', '#C4A063'],
    ['#0F2447', '#FFFFFF', '#9B7845'],
    ['#102C25', '#FAF9F5', '#5EEAD4'],
    ['#0E241E', '#F4EFE4', '#C4A063'],
    ['#173F35', '#FFFFFF', '#0D9488'],
  ][i % 5];
  return makeAsset(
    id,
    name,
    folder,
    cat as BuiltinAssetSpec['category'],
    1080,
    1080,
    `Educational square card highlighting "${kz}" (${en}).`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <rect width="1080" height="1080" fill="${palette[1]}"/>
      <rect x="64" y="64" width="952" height="952" rx="34" fill="#FFFFFF" stroke="${palette[0]}" stroke-width="6"/>
      <rect x="64" y="64" width="952" height="150" rx="34" fill="${palette[0]}"/>
      <text x="540" y="154" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="26" fill="#E7D8BE">QAZAQSHA STUDY CARD · @kz.qazaqsha</text>
      <text x="540" y="505" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="${kz.length > 26 ? 48 : kz.length > 18 ? 58 : 74}" fill="#173F35">${kz}</text>
      <line x1="260" y1="585" x2="820" y2="585" stroke="#E2DDD0" stroke-width="3"/>
      <text x="540" y="685" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="40" fill="#0F2447">${en}</text>
      ${HORNS_MOTIF(540, 845, 110, palette[2], 4)}
      <text x="540" y="965" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="24" fill="#9B7845">Free lessons &amp; audio: qazaqsha.ai.studio</text>
    </svg>`
  );
});

export const EXTRA_BUILTIN_BRAND_ASSETS: BuiltinAssetSpec[] = [
  ...BRAND_MARKS,
  ...KAZAKH_ORNAMENTS,
  ...LANDMARK_ILLUSTRATIONS,
  ...EDITORIAL_BACKDROPS,
  ...ALPHABET_CARDS,
  ...PHRASE_BADGES,
  ...FRAME_TEMPLATES,
  ...CEFR_CERTIFICATE_ASSETS,
  ...CULTURE_EXTRAS,
  ...EXTRA_HERITAGE_BRAND_ASSETS,
  ...CURATED_SUBJECT_ASSETS,
].map(enrichAssetWithCuratedMetadata);
