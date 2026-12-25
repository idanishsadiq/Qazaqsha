import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Download, Printer, CheckCircle2, Eye, X, ExternalLink, Maximize2, Smartphone } from 'lucide-react';
import type { LevelCode } from '../types';
import { COURSE_LEVELS } from '../data/courses';
import { QAZAQSHA_LOGO_PATH } from './QazaqshaLogo';
import { QAZAQSHA_BRAND } from '../utils/storage';

const FOUNDER_SIGNATURE_PATH = '/assets/aistudio/dar_danish_sadiq_signature.png';
export const QAZAQSHA_SEAL_PATH = '/assets/aistudio/qazaqsha-seal-3-stamp-rotated_4b5c0bd9.png';

const LEVEL_CERT_META: Record<
  LevelCode,
  { title: string; cefrLabel: string; focusLabel: string }
> = {
  A1: {
    title: 'Level A1 — Absolute Beginner Kazakh',
    cefrLabel: 'CEFR A1 · Breakthrough',
    focusLabel: 'Alphabet, Core Lexicon & Survival',
  },
  A2: {
    title: 'Level A2 — Elementary Kazakh',
    cefrLabel: 'CEFR A2 · Waystage',
    focusLabel: 'Everyday Routines, Cases & Dialogues',
  },
  B1: {
    title: 'Level B1 — Intermediate Kazakh',
    cefrLabel: 'CEFR B1 · Threshold',
    focusLabel: 'Seven Cases, Verb Aspects & Storytelling',
  },
  B2: {
    title: 'Level B2 — Upper-Intermediate Kazakh',
    cefrLabel: 'CEFR B2 · Vantage',
    focusLabel: 'Conditionals, Idioms & Discourse',
  },
  C1: {
    title: 'Level C1 — Advanced Kazakh',
    cefrLabel: 'CEFR C1 · Effective Proficiency',
    focusLabel: 'Rhetoric, Evidentiality & Literature',
  },
};

function makeFallbackCode(learnerName: string, level: LevelCode): string {
  const clean = `${learnerName}|${level}|Qazaqsha`;
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `QZ-${level}-${(hash >>> 0).toString(36).toUpperCase().padStart(6, '0')}`;
}

function formatTruncatedEmail(email: string, maxLen = 28): string {
  if (email.length <= maxLen) return email;
  const atIdx = email.indexOf('@');
  if (atIdx <= 3) return `${email.slice(0, maxLen - 1)}…`;
  const domain = email.slice(atIdx);
  const keepLocal = Math.max(4, maxLen - domain.length - 1);
  return `${email.slice(0, keepLocal)}…${domain}`;
}

function buildScallopedSealPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 28
): string {
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    coords.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${coords.join(' ')} Z`;
}

function OyuCornerMedallion({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 84 84" fill="none" aria-hidden="true" className={className}>
      {/* Stepped architectural gold corner frame */}
      <path d="M4 68 V4 H68" stroke="#C4A063" strokeWidth="2.4" strokeLinecap="square" />
      <path
        d="M12 52 V12 H52"
        stroke="#173F35"
        strokeOpacity="0.4"
        strokeWidth="1.25"
        strokeLinecap="square"
      />
      {/* Traditional Kazakh Qoshqar Müyiz (horn scrollwork) */}
      <path
        d="M14 14 C34 14, 42 26, 30 35 C22 41, 15 34, 21 25"
        stroke="#9B7845"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M14 14 C14 34, 26 42, 35 30 C41 22, 34 15, 25 21"
        stroke="#9B7845"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Tumar diamonds */}
      <path d="M54 6 L61 13 L54 20 L47 13 Z" fill="#C4A063" fillOpacity="0.88" />
      <path d="M6 54 L13 61 L20 54 L13 47 Z" fill="#173F35" fillOpacity="0.72" />
      <circle cx="14" cy="14" r="2.6" fill="#173F35" />
    </svg>
  );
}

function ShanyraqBackdropWatermark({ forceDesktop = false }: { forceDesktop?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      aria-hidden="true"
      className={
        forceDesktop
          ? 'w-88 h-88 text-[#173F35] opacity-[0.035] pointer-events-none select-none'
          : 'w-48 h-48 sm:w-72 sm:h-72 lg:w-88 lg:h-88 text-[#173F35] opacity-[0.035] pointer-events-none select-none'
      }
    >
      <circle cx="180" cy="180" r="164" stroke="currentColor" strokeWidth="1.5" />
      <circle
        cx="180"
        cy="180"
        r="142"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />
      <circle cx="180" cy="180" r="110" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="180" cy="180" r="92" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M90 144 Q180 170 270 144 M84 180 Q180 198 276 180 M90 216 Q180 242 270 216"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M144 90 Q170 180 144 270 M180 84 Q198 180 180 276 M216 90 Q242 180 216 270"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function OfficialNotarySeal({
  level,
  forceDesktop = false,
}: {
  level: LevelCode;
  forceDesktop?: boolean;
}) {
  const [sealFailed, setSealFailed] = useState(false);
  const scallopedPath = buildScallopedSealPath(64, 64, 59, 53, 28);

  if (!sealFailed) {
    return (
      <div className="inline-flex flex-col items-center select-none">
        <img
          src={QAZAQSHA_SEAL_PATH}
          alt="Official Qazaqsha seal"
          onError={() => setSealFailed(true)}
          draggable={false}
          className={`${
            forceDesktop
              ? 'w-32 h-32'
              : 'w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32'
          } object-contain mix-blend-multiply opacity-95 pointer-events-none select-none`}
        />
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-1 select-none" aria-hidden="true">
      <svg viewBox="0 0 128 128" className="w-24 h-24">
        <defs>
          <radialGradient id={`qazaqNotaryGold-${level}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#F8ECCD" />
            <stop offset="48%" stopColor="#D4B072" />
            <stop offset="100%" stopColor="#8A6734" />
          </radialGradient>
        </defs>
        <path
          d={scallopedPath}
          fill={`url(#qazaqNotaryGold-${level})`}
          stroke="#745424"
          strokeWidth="1.6"
        />
        <circle
          cx="64"
          cy="64"
          r="46"
          fill="none"
          stroke="#173F35"
          strokeOpacity="0.5"
          strokeWidth="1.1"
          strokeDasharray="2.5 2.5"
        />
        <circle cx="64" cy="64" r="39" fill="#173F35" stroke="#F1DFB6" strokeWidth="1.6" />
        <circle
          cx="64"
          cy="64"
          r="34"
          fill="none"
          stroke="#C4A063"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        <text
          x="64"
          y="46"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontSize="8.5"
          letterSpacing="1.6"
          fill="#F1DFB6"
        >
          QAZAQSHA
        </text>
        <line
          x1="39"
          y1="52"
          x2="89"
          y2="52"
          stroke="#C4A063"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        <text
          x="64"
          y="68"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontSize="13.5"
          letterSpacing="0.8"
          fill="#FFFFFF"
        >
          LEVEL {level}
        </text>
        <text
          x="64"
          y="82"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="700"
          fontSize="6.4"
          letterSpacing="1.3"
          fill="#E7D8BE"
        >
          OFFICIAL SEAL
        </text>
      </svg>
    </div>
  );
}

function drawCanvasOyuCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: 1 | -1,
  sy: 1 | -1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);

  // Outer stepped architectural frame
  ctx.strokeStyle = '#C4A063';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.lineTo(0, 0);
  ctx.lineTo(118, 0);
  ctx.stroke();

  // Inner forest hairline
  ctx.strokeStyle = 'rgba(23, 63, 53, 0.35)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(16, 86);
  ctx.lineTo(16, 16);
  ctx.lineTo(86, 16);
  ctx.stroke();

  // Kazakh Qoshqar Müyiz curved horn scrollwork
  ctx.strokeStyle = '#9B7845';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.bezierCurveTo(54, 20, 68, 42, 48, 56);
  ctx.bezierCurveTo(34, 65, 22, 54, 32, 38);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.bezierCurveTo(20, 54, 42, 68, 56, 48);
  ctx.bezierCurveTo(65, 34, 54, 22, 38, 32);
  ctx.stroke();

  // Tumar diamonds
  ctx.fillStyle = '#C4A063';
  ctx.beginPath();
  ctx.moveTo(92, 6);
  ctx.lineTo(104, 18);
  ctx.lineTo(92, 30);
  ctx.lineTo(80, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(23, 63, 53, 0.72)';
  ctx.beginPath();
  ctx.moveTo(6, 92);
  ctx.lineTo(18, 104);
  ctx.lineTo(30, 92);
  ctx.lineTo(18, 80);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#173F35';
  ctx.beginPath();
  ctx.arc(20, 20, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCanvasDiamondFrieze(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  y: number,
  step: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  const size = 6.5;
  for (let x = startX; x <= endX; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCanvasShanyraqWatermark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(23, 63, 53, 0.04)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([10, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const offsets = [-0.32, 0, 0.32];
  offsets.forEach((o) => {
    const span = o === 0 ? 0.86 : 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - r * span, cy + r * o);
    ctx.quadraticCurveTo(cx, cy + r * (o + 0.16), cx + r * span, cy + r * o);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + r * o, cy - r * span);
    ctx.quadraticCurveTo(cx + r * (o + 0.16), cy, cx + r * o, cy + r * span);
    ctx.stroke();
  });

  ctx.restore();
}

export function LevelCertificate({
  learnerName,
  userEmail,
  level,
  wordsMastered,
  examScore,
  certId,
  completedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }),
  isPreview = false,
  onClosePreview,
  paymentLocked = false,
  hasPendingPayment = false,
  onUnlockCertificate,
  onVerifyClick,
}: {
  learnerName: string;
  userEmail?: string;
  level: LevelCode;
  wordsMastered: number;
  examScore?: number;
  certId?: string;
  completedDate?: string;
  isPreview?: boolean;
  onClosePreview?: () => void;
  paymentLocked?: boolean;
  hasPendingPayment?: boolean;
  onUnlockCertificate?: () => void;
  onVerifyClick?: (id: string) => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadedOk, setDownloadedOk] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [sigFailed, setSigFailed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [certViewMode, setCertViewMode] = useState<'adaptive' | 'diploma'>('adaptive');
  const [diplomaScale, setDiplomaScale] = useState(1);
  const [diplomaHeight, setDiplomaHeight] = useState(0);
  const diplomaHostRef = useRef<HTMLDivElement | null>(null);
  const diplomaInnerRef = useRef<HTMLDivElement | null>(null);
  const DIPLOMA_DESIGN_WIDTH = 1060;
  const isDiplomaView = certViewMode === 'diploma';

  useEffect(() => {
    if (!isDiplomaView) return;
    const host = diplomaHostRef.current;
    const inner = diplomaInnerRef.current;
    if (!host || !inner) return;

    const measure = () => {
      const hostWidth = host.clientWidth;
      if (hostWidth > 0) {
        setDiplomaScale(Math.min(1, hostWidth / DIPLOMA_DESIGN_WIDTH));
      }
      if (inner.offsetHeight > 0) {
        setDiplomaHeight(inner.offsetHeight);
      }
    };

    measure();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    ro?.observe(host);
    ro?.observe(inner);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isDiplomaView, qrDataUrl, learnerName, level]);

  const effectivePreview = isPreview || paymentLocked;
  const meta = LEVEL_CERT_META[level];
  const levelCourse = COURSE_LEVELS.find((l) => l.code === level);
  const moduleCount = levelCourse?.modules.length || 10;

  const resolvedCertId = effectivePreview
    ? `QZ-${level}-DEMO00`
    : certId || makeFallbackCode(learnerName || 'Learner', level);
  const displayName = (learnerName || 'Learner').trim();
  const displayScore =
    typeof examScore === 'number' && examScore > 0 ? Math.round(examScore) : null;
  const scoreSummary =
    displayScore !== null
      ? `${displayScore}%`
      : effectivePreview
      ? '88% (Sample)'
      : 'Passed (>70%)';

  const curriculumValue =
    wordsMastered >= 20
      ? `${wordsMastered.toLocaleString('en-US')} Words Mastered`
      : '500+ Core Words';

  const issuerMetaText = effectivePreview
    ? 'Sample Preview ID'
    : userEmail
    ? `Issued to ${formatTruncatedEmail(userEmail)}`
    : 'Verified Credential ID';

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?verify=${encodeURIComponent(resolvedCertId)}`
      : `https://qazaqsha.ai.studio/?verify=${encodeURIComponent(resolvedCertId)}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(verifyUrl, {
      width: 280,
      margin: 1,
      color: { dark: '#173F35', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [verifyUrl]);

  const handlePrintCertificate = () => {
    if (typeof document === 'undefined') return;
    document.body.setAttribute('data-printing-certificate', 'true');
    const cleanup = () => {
      document.body.removeAttribute('data-printing-certificate');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const W = 2200;
      const H = 1556;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Outer Forest Green architectural mat
      ctx.fillStyle = '#173F35';
      ctx.fillRect(0, 0, W, H);

      // Hairline gold inlay on outer mat
      ctx.strokeStyle = 'rgba(196, 160, 99, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Archival ivory diploma sheet with subtle radial parchment warmth
      const sheetX = 48;
      const sheetY = 48;
      const sheetW = W - 96;
      const sheetH = H - 96;
      const paperGrad = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 1280);
      paperGrad.addColorStop(0, '#FCF9F3');
      paperGrad.addColorStop(1, '#F6F0E2');
      ctx.fillStyle = paperGrad;
      ctx.fillRect(sheetX, sheetY, sheetW, sheetH);

      // Brushed gold frame + inner emerald hairline
      ctx.strokeStyle = '#C4A063';
      ctx.lineWidth = 5;
      ctx.strokeRect(sheetX + 24, sheetY + 24, sheetW - 48, sheetH - 48);

      ctx.strokeStyle = 'rgba(23, 63, 53, 0.24)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sheetX + 42, sheetY + 42, sheetW - 84, sheetH - 84);

      // Four Corner Kazakh Oyu-Ornek Medallions
      drawCanvasOyuCorner(ctx, sheetX + 54, sheetY + 54, 1, 1);
      drawCanvasOyuCorner(ctx, sheetX + sheetW - 54, sheetY + 54, -1, 1);
      drawCanvasOyuCorner(ctx, sheetX + 54, sheetY + sheetH - 54, 1, -1);
      drawCanvasOyuCorner(ctx, sheetX + sheetW - 54, sheetY + sheetH - 54, -1, -1);

      // Top & bottom subtle Tumar diamond friezes
      drawCanvasDiamondFrieze(
        ctx,
        sheetX + 210,
        sheetX + sheetW - 210,
        sheetY + 72,
        34,
        'rgba(155, 120, 69, 0.28)'
      );
      drawCanvasDiamondFrieze(
        ctx,
        sheetX + 210,
        sheetX + sheetW - 210,
        sheetY + sheetH - 72,
        34,
        'rgba(155, 120, 69, 0.28)'
      );

      // Subtle architectural Shanyraq guilloché emblem behind center
      drawCanvasShanyraqWatermark(ctx, W / 2, 740, 260);

      ctx.textAlign = 'center';

      if (effectivePreview) {
        ctx.fillStyle = '#8A6734';
        ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(
          paymentLocked
            ? 'CERTIFICATE PREVIEW · UNLOCK OFFICIAL QR CREDENTIAL FOR 5,000 ₸'
            : 'SAMPLE CERTIFICATE PREVIEW · PASS LEVEL EXAM (>70%) TO EARN OFFICIAL ID',
          W / 2,
          144
        );
      }

      // Top Qazaqsha Crest Medallion
      const crestX = W / 2;
      const crestY = effectivePreview ? 236 : 216;
      ctx.fillStyle = '#173F35';
      ctx.beginPath();
      ctx.arc(crestX, crestY, 64, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#C4A063';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(crestX, crestY, 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(231, 216, 190, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(crestX, crestY, 55, 0, Math.PI * 2);
      ctx.stroke();

      // Draw official Qazaqsha emblem inside crest (1.615:1 proportion)
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = QAZAQSHA_LOGO_PATH;
        img.onload = () => {
          const maxW = 86;
          const aspect = (img.naturalWidth || 4000) / (img.naturalHeight || 2477);
          const drawW = maxW;
          const drawH = maxW / aspect;
          const off = document.createElement('canvas');
          off.width = 400;
          off.height = Math.round(400 / aspect);
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(img, 0, 0, off.width, off.height);
            octx.globalCompositeOperation = 'source-in';
            octx.fillStyle = '#F3E6CE';
            octx.fillRect(0, 0, off.width, off.height);
            ctx.drawImage(off, crestX - drawW / 2, crestY - drawH / 2, drawW, drawH);
          }
          resolve();
        };
        img.onerror = () => resolve();
      });

      // Brand Wordmark + Dual Slogans
      ctx.fillStyle = '#173F35';
      ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Qazaqsha', W / 2, crestY + 108);

      ctx.fillStyle = '#8A6734';
      ctx.font = '600 21px "DM Sans", system-ui, sans-serif';
      ctx.fillText(`${QAZAQSHA_BRAND.slogan} · ${QAZAQSHA_BRAND.motto}`, W / 2, crestY + 142);

      // Kazakh Archival Header (uses Noto Serif / Cormorant Garamond for full Kazakh Cyrillic glyphs)
      ctx.fillStyle = '#6E5530';
      ctx.font = '700 22px "Noto Serif", "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Қ А З А Қ   Т І Л І Н   М Е Ң Г Е Р У   С Е Р Т И Ф И К А Т Ы', W / 2, crestY + 202);

      // Main English Diploma Heading
      ctx.fillStyle = '#0E241E';
      ctx.font = '700 78px "Cormorant Garamond", "Noto Serif", Georgia, serif';
      ctx.fillText('Certificate of Kazakh Proficiency', W / 2, crestY + 278);

      // Gold Hairline Divider with Center Tumar Diamond
      const ruleY = crestY + 318;
      ctx.strokeStyle = '#C4A063';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 360, ruleY);
      ctx.lineTo(W / 2 - 22, ruleY);
      ctx.moveTo(W / 2 + 22, ruleY);
      ctx.lineTo(W / 2 + 360, ruleY);
      ctx.stroke();

      ctx.fillStyle = '#C4A063';
      ctx.beginPath();
      ctx.moveTo(W / 2, ruleY - 10);
      ctx.lineTo(W / 2 + 10, ruleY);
      ctx.lineTo(W / 2, ruleY + 10);
      ctx.lineTo(W / 2 - 10, ruleY);
      ctx.closePath();
      ctx.fill();

      // Recipient Presentation
      ctx.fillStyle = '#475569';
      ctx.font = '500 26px "DM Sans", system-ui, sans-serif';
      ctx.fillText('This officially certifies that', W / 2, ruleY + 58);

      // Adaptive recipient name sizing so long Kazakh names never clip
      let nameFontSize = 86;
      ctx.font = `700 ${nameFontSize}px "Cormorant Garamond", "Noto Serif", Georgia, serif`;
      while (ctx.measureText(displayName).width > 1420 && nameFontSize > 48) {
        nameFontSize -= 4;
        ctx.font = `700 ${nameFontSize}px "Cormorant Garamond", "Noto Serif", Georgia, serif`;
      }
      ctx.fillStyle = '#0E241E';
      ctx.fillText(displayName, W / 2, ruleY + 148);

      ctx.strokeStyle = 'rgba(196, 160, 99, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 460, ruleY + 174);
      ctx.lineTo(W / 2 + 460, ruleY + 174);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '500 25px "DM Sans", system-ui, sans-serif';
      ctx.fillText(
        `has completed all ${moduleCount} prescribed modules and passed the Qazaqsha certification examination for`,
        W / 2,
        ruleY + 224
      );

      ctx.fillStyle = '#173F35';
      ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(meta.title, W / 2, ruleY + 280);

      // Unboxed 3-Column Credential Ledger
      const ledgerTop = ruleY + 324;
      const ledgerBottom = ledgerTop + 132;
      const ledgerLeft = 220;
      const ledgerRight = W - 220;
      const ledgerW = ledgerRight - ledgerLeft;

      ctx.strokeStyle = '#DFD5BE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ledgerLeft, ledgerTop);
      ctx.lineTo(ledgerRight, ledgerTop);
      ctx.moveTo(ledgerLeft, ledgerBottom);
      ctx.lineTo(ledgerRight, ledgerBottom);
      ctx.moveTo(ledgerLeft + ledgerW / 3, ledgerTop + 20);
      ctx.lineTo(ledgerLeft + ledgerW / 3, ledgerBottom - 20);
      ctx.moveTo(ledgerLeft + (ledgerW * 2) / 3, ledgerTop + 20);
      ctx.lineTo(ledgerLeft + (ledgerW * 2) / 3, ledgerBottom - 20);
      ctx.stroke();

      const colCenters = [
        ledgerLeft + ledgerW / 6,
        ledgerLeft + ledgerW / 2,
        ledgerLeft + (ledgerW * 5) / 6,
      ];

      const ledgerData = [
        { k: 'PROFICIENCY LEVEL', v: meta.cefrLabel, sub: `${moduleCount} Structured Modules` },
        {
          k: 'EXAMINATION SCORE',
          v: scoreSummary,
          sub: effectivePreview ? 'Sample Benchmark (>70% Std.)' : 'Passed (>70% Requirement)',
        },
        { k: 'CURRICULUM SCOPE', v: curriculumValue, sub: meta.focusLabel },
      ];

      ledgerData.forEach((cell, idx) => {
        const cx = colCenters[idx];
        ctx.fillStyle = '#8A6734';
        ctx.font = '700 17px "DM Sans", system-ui, sans-serif';
        ctx.fillText(cell.k, cx, ledgerTop + 36);

        ctx.fillStyle = '#0E241E';
        ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(cell.v, cx, ledgerTop + 76);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
        ctx.fillText(cell.sub, cx, ledgerTop + 108);
      });

      // Balanced 3-Zone Diploma Footer
      // Left Zone: Handwritten Signature Image & Date Issued (x = 180..680)
      const sigBaselineY = 1236;
      const sigDrawn = await new Promise<boolean>((resolve) => {
        const sigImg = new Image();
        sigImg.crossOrigin = 'anonymous';
        sigImg.src = FOUNDER_SIGNATURE_PATH;
        sigImg.onload = () => {
          const maxSigW = 350;
          const maxSigH = 92;
          const aspect = (sigImg.naturalWidth || 984) / (sigImg.naturalHeight || 250);
          let drawW = maxSigW;
          let drawH = drawW / aspect;
          if (drawH > maxSigH) {
            drawH = maxSigH;
            drawW = drawH * aspect;
          }
          ctx.drawImage(sigImg, 180, sigBaselineY - 40 - drawH, drawW, drawH);
          resolve(true);
        };
        sigImg.onerror = () => resolve(false);
      });

      if (!sigDrawn) {
        ctx.save();
        ctx.strokeStyle = '#0E241E';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(180, sigBaselineY - 52);
        ctx.bezierCurveTo(212, sigBaselineY - 96, 224, sigBaselineY - 36, 252, sigBaselineY - 62);
        ctx.bezierCurveTo(278, sigBaselineY - 86, 296, sigBaselineY - 42, 328, sigBaselineY - 58);
        ctx.bezierCurveTo(360, sigBaselineY - 76, 398, sigBaselineY - 54, 456, sigBaselineY - 66);
        ctx.stroke();
        ctx.restore();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0E241E';
      ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Dar Danish Sadiq', 180, sigBaselineY - 10);

      ctx.strokeStyle = '#C4A063';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(180, sigBaselineY + 6);
      ctx.lineTo(540, sigBaselineY + 6);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Founder & Curriculum Lead, Qazaqsha', 180, sigBaselineY + 38);

      ctx.fillStyle = '#0E241E';
      ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(`Issued: ${completedDate}`, 180, sigBaselineY + 70);

      // Center Zone: Official Qazaqsha Stamp Seal (x = W/2 = 1100)
      const sealX = W / 2;
      const sealY = 1208;
      const sealDrawSize = 204;

      const sealDrawn = await new Promise<boolean>((resolve) => {
        const sealImg = new Image();
        sealImg.crossOrigin = 'anonymous';
        sealImg.src = QAZAQSHA_SEAL_PATH;
        sealImg.onload = () => {
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = 0.96;
          ctx.drawImage(
            sealImg,
            sealX - sealDrawSize / 2,
            sealY - sealDrawSize / 2,
            sealDrawSize,
            sealDrawSize
          );
          ctx.restore();
          resolve(true);
        };
        sealImg.onerror = () => resolve(false);
      });

      if (!sealDrawn) {
        const sealGrad = ctx.createRadialGradient(sealX - 16, sealY - 16, 12, sealX, sealY, 76);
        sealGrad.addColorStop(0, '#F8ECCD');
        sealGrad.addColorStop(0.5, '#D4B072');
        sealGrad.addColorStop(1, '#8A6734');

        ctx.save();
        ctx.fillStyle = sealGrad;
        ctx.strokeStyle = '#745424';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const points = 28;
        for (let i = 0; i < points * 2; i++) {
          const angle = (i * Math.PI) / points - Math.PI / 2;
          const rad = i % 2 === 0 ? 74 : 66;
          const px = sealX + Math.cos(angle) * rad;
          const py = sealY + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = 'rgba(23, 63, 53, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sealX, sealY, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#173F35';
        ctx.beginPath();
        ctx.arc(sealX, sealY, 51, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#F1DFB6';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(196, 160, 99, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sealX, sealY, 44, 0, Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F1DFB6';
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('QAZAQSHA', sealX, sealY - 21);

        ctx.strokeStyle = 'rgba(196, 160, 99, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sealX - 30, sealY - 12);
        ctx.lineTo(sealX + 30, sealY - 12);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 19px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`LEVEL ${level}`, sealX, sealY + 10);

        ctx.fillStyle = '#E7D8BE';
        ctx.font = '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('OFFICIAL SEAL', sealX, sealY + 28);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#8A6734';
      ctx.font = '700 20px "IBM Plex Mono", monospace';
      ctx.fillText('qazaqsha.ai.studio', sealX, sealY + 124);

      // Right Zone: Credential ID + QR Box (x = 1440..2020)
      const qBoxSize = 162;
      const qX = W - 180 - qBoxSize; // 1858
      const qY = 1136;

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0E241E';
      ctx.font = '700 27px "IBM Plex Mono", monospace';
      ctx.fillText(resolvedCertId, qX - 28, sigBaselineY - 14, 390);

      ctx.fillStyle = '#475569';
      ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(issuerMetaText, qX - 28, sigBaselineY + 20, 390);

      ctx.fillStyle = '#8A6734';
      ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
      ctx.fillText(
        effectivePreview ? 'Demo Verification Preview' : 'Official Registry Record',
        qX - 28,
        sigBaselineY + 52,
        390
      );

      if (qrDataUrl) {
        await new Promise<void>((resolve) => {
          const qrImg = new Image();
          qrImg.src = qrDataUrl;
          qrImg.onload = () => {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(qX, qY, qBoxSize, qBoxSize);
            ctx.strokeStyle = '#C4A063';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(qX, qY, qBoxSize, qBoxSize);
            ctx.drawImage(qrImg, qX + 9, qY + 9, qBoxSize - 18, qBoxSize - 18);

            ctx.textAlign = 'center';
            ctx.fillStyle = '#173F35';
            ctx.font = '700 16px "DM Sans", system-ui, sans-serif';
            ctx.fillText('Scan to Verify', qX + qBoxSize / 2, qY + qBoxSize + 24);
            resolve();
          };
          qrImg.onerror = () => resolve();
        });
      }

      // Bottom Attestation Statement
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748B';
      ctx.font = '500 17px "DM Sans", system-ui, sans-serif';
      ctx.fillText(
        'Qazaqsha certificates verify curriculum-assessed Kazakh proficiency earned upon completing all level modules and scoring strictly above 70%.',
        W / 2,
        1418
      );

      const fileName = `Qazaqsha-${level}-${effectivePreview ? 'Sample-' : ''}Certificate-${displayName.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;

      const triggerDownload = (href: string, revoke?: () => void) => {
        const link = document.createElement('a');
        link.href = href;
        link.download = fileName;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (revoke) {
          window.setTimeout(revoke, 4000);
        }
      };

      if (typeof canvas.toBlob === 'function') {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          const objectUrl = URL.createObjectURL(blob);
          triggerDownload(objectUrl, () => URL.revokeObjectURL(objectUrl));
        } else {
          triggerDownload(canvas.toDataURL('image/png'));
        }
      } else {
        triggerDownload(canvas.toDataURL('image/png'));
      }

      setDownloadedOk(true);
      window.setTimeout(() => setDownloadedOk(false), 4000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Device-Friendly View Mode Switcher (Phones & Tablets) */}
      <div className="lg:hidden flex flex-wrap items-center justify-between gap-2 px-0.5 print:hidden">
        <span className="text-[11px] font-medium text-slate-600">
          {isDiplomaView
            ? 'Showing exact landscape diploma scaled to fit your screen.'
            : 'Showing readable view optimized for your device.'}
        </span>
        <div
          role="group"
          aria-label="Certificate view mode"
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 w-full sm:w-auto"
        >
          <button
            type="button"
            onClick={() => setCertViewMode('adaptive')}
            aria-pressed={!isDiplomaView}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              !isDiplomaView
                ? 'bg-[#173F35] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#173F35]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Readable View</span>
          </button>
          <button
            type="button"
            onClick={() => setCertViewMode('diploma')}
            aria-pressed={isDiplomaView}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              isDiplomaView
                ? 'bg-[#173F35] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#173F35]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span>Full Diploma</span>
          </button>
        </div>
      </div>

      {/* Printable Certificate Wrapper */}
      <div className="qazaqsha-certificate-print-shell">
        <div
          ref={isDiplomaView ? diplomaHostRef : undefined}
          className={isDiplomaView ? 'qazaqsha-certificate-scale-host w-full overflow-hidden rounded-xl' : 'w-full'}
          style={
            isDiplomaView && diplomaHeight > 0
              ? { height: `${Math.ceil(diplomaHeight * diplomaScale)}px` }
              : undefined
          }
        >
          <div
            ref={isDiplomaView ? diplomaInnerRef : undefined}
            className={isDiplomaView ? 'qazaqsha-certificate-scale-inner' : 'w-full'}
            style={
              isDiplomaView
                ? {
                    width: `${DIPLOMA_DESIGN_WIDTH}px`,
                    transform: `scale(${diplomaScale})`,
                    transformOrigin: 'top left',
                  }
                : undefined
            }
          >
            {/* Outer Qazaqsha Forest Green Frame */}
            <div
              className={`w-full rounded-xl bg-[#173F35] border border-[#0E241E] shadow-sm print:p-3 ${
                isDiplomaView ? 'p-5' : 'p-2 sm:p-4 lg:p-5'
              }`}
            >
              {/* Archival Cream Diploma Stock with Hairline Gold Filigree */}
              <div
                className={`relative rounded-lg bg-[#FBF8F1] border-2 border-[#C4A063] overflow-hidden ${
                  isDiplomaView ? 'p-3' : 'p-1.5 sm:p-2.5 lg:p-3'
                }`}
              >
                <div
                  className={`relative border border-[#173F35]/20 rounded-md text-center ${
                    isDiplomaView
                      ? 'px-12 py-10 space-y-6'
                      : 'px-4 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-10 space-y-5 sm:space-y-6'
                  }`}
                >
                  {/* Subtle Geometric Shanyraq Guilloché Watermark */}
                  <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    aria-hidden="true"
                  >
                    <ShanyraqBackdropWatermark forceDesktop={isDiplomaView} />
                  </div>

                  {/* Traditional Kazakh Corner Oyu-Örnek Medallions */}
                  <OyuCornerMedallion
                    className={`${
                      isDiplomaView ? 'w-14 h-14' : 'w-7 h-7 sm:w-11 sm:h-11 lg:w-14 lg:h-14'
                    } absolute top-2 left-2 sm:top-2.5 sm:left-2.5 pointer-events-none`}
                  />
                  <OyuCornerMedallion
                    className={`${
                      isDiplomaView ? 'w-14 h-14' : 'w-7 h-7 sm:w-11 sm:h-11 lg:w-14 lg:h-14'
                    } absolute top-2 right-2 sm:top-2.5 sm:right-2.5 -scale-x-100 pointer-events-none`}
                  />
                  <OyuCornerMedallion
                    className={`${
                      isDiplomaView ? 'w-14 h-14' : 'w-7 h-7 sm:w-11 sm:h-11 lg:w-14 lg:h-14'
                    } absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 -scale-y-100 pointer-events-none`}
                  />
                  <OyuCornerMedallion
                    className={`${
                      isDiplomaView ? 'w-14 h-14' : 'w-7 h-7 sm:w-11 sm:h-11 lg:w-14 lg:h-14'
                    } absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 -scale-x-100 -scale-y-100 pointer-events-none`}
                  />

                  {effectivePreview && (
                    <div
                      className={`relative flex items-center justify-center gap-1.5 sm:gap-2 font-semibold text-[#8A6734] pt-1 px-4 sm:px-0 ${
                        isDiplomaView ? 'text-xs' : 'text-[11px] sm:text-xs leading-snug'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {paymentLocked
                          ? `Level ${level} Examination Passed (${scoreSummary}) · Unlock Official QR Credential for 5,000 ₸`
                          : `Sample Certificate Preview · Score >70% on Level ${level} Exam to Earn Official ID`}
                      </span>
                    </div>
                  )}

                  {/* Top Forest Green & Gold Crest Medallion + Brand Identity */}
                  <div className="relative flex flex-col items-center gap-2 sm:gap-2.5 pt-1">
                    <div
                      className={`${
                        isDiplomaView ? 'w-20 h-20' : 'w-16 h-16 sm:w-20 sm:h-20'
                      } rounded-full bg-[#173F35] border-[3px] border-[#C4A063] ring-2 ring-[#E7D8BE]/50 ring-inset flex items-center justify-center p-2 sm:p-2.5 shadow-xs`}
                    >
                      {!logoFailed ? (
                        <img
                          src={QAZAQSHA_LOGO_PATH}
                          alt="Qazaqsha official crest emblem"
                          referrerPolicy="no-referrer"
                          onError={() => setLogoFailed(true)}
                          className={`${
                            isDiplomaView ? 'w-13 h-8' : 'w-10 h-6 sm:w-13 sm:h-8'
                          } object-contain brightness-0 invert`}
                        />
                      ) : (
                        <Award
                          className={`${isDiplomaView ? 'w-9 h-9' : 'w-7 h-7 sm:w-9 sm:h-9'} text-[#F3E6CE]`}
                        />
                      )}
                    </div>

                    <div className="space-y-0.5 px-2">
                      <div
                        className={`${
                          isDiplomaView ? 'text-lg' : 'text-base sm:text-lg'
                        } font-extrabold tracking-tight text-[#173F35] font-display`}
                      >
                        Qazaqsha
                      </div>
                      <div
                        className={`${
                          isDiplomaView ? 'text-xs' : 'text-[11px] sm:text-xs'
                        } font-semibold text-[#8A6734] leading-snug`}
                      >
                        {QAZAQSHA_BRAND.slogan} · {QAZAQSHA_BRAND.motto}
                      </div>
                    </div>
                  </div>

                  {/* Archival Credential Title */}
                  <div className="relative space-y-2 sm:space-y-2.5">
                    <div
                      className={`${
                        isDiplomaView
                          ? 'text-xs tracking-[0.22em]'
                          : 'text-[10px] sm:text-xs tracking-[0.1em] sm:tracking-[0.22em]'
                      } font-bold text-[#6E5530] font-certificate-serif`}
                    >
                      ҚАЗАҚ ТІЛІН МЕҢГЕРУ СЕРТИФИКАТЫ
                    </div>
                    <h3
                      className={`${
                        isDiplomaView
                          ? 'text-5xl'
                          : 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl'
                      } font-bold text-[#0E241E] font-certificate-serif leading-tight px-1`}
                    >
                      Certificate of Kazakh Proficiency
                    </h3>
                    <div className="flex items-center justify-center gap-2.5 sm:gap-3 pt-1" aria-hidden="true">
                      <span className={`h-px bg-[#C4A063] ${isDiplomaView ? 'w-32' : 'w-14 sm:w-24 lg:w-32'}`} />
                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rotate-45 bg-[#C4A063] inline-block" />
                      <span className={`h-px bg-[#C4A063] ${isDiplomaView ? 'w-32' : 'w-14 sm:w-24 lg:w-32'}`} />
                    </div>
                  </div>

                  {/* Recipient & Mastery Core */}
                  <div className="relative space-y-2 sm:space-y-2.5 py-1 max-w-2xl mx-auto px-1">
                    <p className={`${isDiplomaView ? 'text-sm' : 'text-xs sm:text-sm'} text-slate-600`}>
                      This officially certifies that
                    </p>
                    <div
                      className={`${
                        isDiplomaView
                          ? 'text-5xl'
                          : 'text-2xl sm:text-4xl lg:text-5xl'
                      } font-bold text-[#0E241E] font-certificate-serif pb-2 sm:pb-2.5 border-b border-[#C4A063]/65 break-words leading-tight`}
                    >
                      {displayName}
                    </div>
                    <p
                      className={`${
                        isDiplomaView ? 'text-sm' : 'text-xs sm:text-sm'
                      } text-slate-600 pt-1.5 sm:pt-2 leading-relaxed`}
                    >
                      has completed all {moduleCount} prescribed modules and passed the Qazaqsha certification examination for
                    </p>
                    <div
                      className={`${
                        isDiplomaView ? 'text-2xl' : 'text-base sm:text-xl lg:text-2xl'
                      } font-extrabold text-[#173F35] font-display pt-0.5 leading-snug`}
                    >
                      {meta.title}
                    </div>
                  </div>

                  {/* 3-Column Unboxed Credential Ledger */}
                  <div
                    className={`relative max-w-3xl mx-auto border-t border-b border-[#DFD5BE] py-3.5 sm:py-4 grid ${
                      isDiplomaView
                        ? 'grid-cols-3 gap-0 divide-x'
                        : 'grid-cols-1 md:grid-cols-3 gap-3 md:gap-0 divide-y md:divide-y-0 md:divide-x'
                    } divide-[#DFD5BE]`}
                  >
                    <div className={`px-3 space-y-0.5 ${isDiplomaView ? 'pt-0' : 'pt-1 md:pt-0'}`}>
                      <div className="text-[10px] font-bold tracking-wider uppercase text-[#8A6734]">
                        Proficiency Level
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#0E241E] font-display">
                        {meta.cefrLabel}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {moduleCount} Structured Modules
                      </div>
                    </div>

                    <div className={`px-3 space-y-0.5 ${isDiplomaView ? 'pt-0' : 'pt-3 md:pt-0'}`}>
                      <div className="text-[10px] font-bold tracking-wider uppercase text-[#8A6734]">
                        Examination Score
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#173F35] font-display tabular-nums">
                        {scoreSummary}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {effectivePreview ? 'Sample Benchmark (>70% Std.)' : 'Passed (>70% Requirement)'}
                      </div>
                    </div>

                    <div className={`px-3 space-y-0.5 ${isDiplomaView ? 'pt-0' : 'pt-3 md:pt-0'}`}>
                      <div className="text-[10px] font-bold tracking-wider uppercase text-[#8A6734]">
                        Curriculum Scope
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#0E241E] font-display tabular-nums">
                        {curriculumValue}
                      </div>
                      <div className="text-[11px] text-slate-500">{meta.focusLabel}</div>
                    </div>
                  </div>

                  {/* Signature, Centered Scalloped Notary Seal & QR Verification Footer */}
                  <div
                    className={`relative grid ${
                      isDiplomaView
                        ? 'grid-cols-12 gap-6'
                        : 'grid-cols-1 md:grid-cols-12 gap-6'
                    } text-xs text-slate-600 pt-2 sm:pt-3 items-center`}
                  >
                    {/* Left: Signature & Issue Date */}
                    <div
                      className={`${
                        isDiplomaView
                          ? 'col-span-4 text-left'
                          : 'md:col-span-4 text-center md:text-left'
                      } space-y-1`}
                    >
                      {!sigFailed ? (
                        <img
                          src={FOUNDER_SIGNATURE_PATH}
                          alt="Official signature of Dar Danish Sadiq"
                          onError={() => setSigFailed(true)}
                          className={`h-11 sm:h-12 w-auto max-w-[205px] object-contain ${
                            isDiplomaView ? 'mx-0' : 'mx-auto md:mx-0'
                          } select-none pointer-events-none`}
                        />
                      ) : (
                        <svg
                          viewBox="0 0 210 42"
                          fill="none"
                          aria-hidden="true"
                          className={`h-8 w-36 ${
                            isDiplomaView ? 'mx-0' : 'mx-auto md:mx-0'
                          } text-[#0E241E]`}
                        >
                          <path
                            d="M6 31 C22 7, 29 36, 44 22 C58 9, 68 33, 84 23 C101 12, 121 27, 152 18"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span className="block font-bold text-sm text-[#0E241E]">Dar Danish Sadiq</span>
                      <div
                        className={`h-px bg-[#C4A063]/75 my-1 ${
                          isDiplomaView ? 'w-full' : 'max-w-[220px] mx-auto md:mx-0 md:max-w-none'
                        }`}
                      />
                      <span className="block text-[11px] text-slate-600">
                        Founder &amp; Curriculum Lead, Qazaqsha
                      </span>
                      <span className="block text-[11px] font-semibold text-[#0E241E] pt-0.5">
                        Issued: {completedDate}
                      </span>
                    </div>

                    {/* Center: Official Qazaqsha Seal */}
                    <div
                      className={`${
                        isDiplomaView ? 'col-span-4' : 'md:col-span-4'
                      } flex flex-col items-center justify-center gap-1`}
                    >
                      <OfficialNotarySeal level={level} forceDesktop={isDiplomaView} />
                      <span className="text-[11px] font-mono-data font-semibold text-[#8A6734]">
                        qazaqsha.ai.studio
                      </span>
                    </div>

                    {/* Right: Credential ID & QR */}
                    <div
                      className={`${
                        isDiplomaView
                          ? 'col-span-4 justify-end'
                          : 'md:col-span-4 justify-center md:justify-end'
                      } flex flex-col sm:flex-row items-center gap-3 sm:gap-3.5`}
                    >
                      <div
                        className={`${
                          isDiplomaView ? 'text-right' : 'text-center md:text-right'
                        } space-y-0.5 min-w-0`}
                      >
                        <span className="block font-bold text-sm text-[#0E241E] font-mono-data break-all">
                          {resolvedCertId}
                        </span>
                        <span className="block text-[11px] text-slate-600 break-words">
                          {issuerMetaText}
                        </span>
                        <span className="block text-[10px] font-semibold text-[#8A6734]">
                          {effectivePreview ? 'Demo Verification Preview' : 'Official Registry Record'}
                        </span>
                        {!effectivePreview && onVerifyClick && (
                          <button
                            type="button"
                            onClick={() => onVerifyClick(resolvedCertId)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173F35] hover:underline cursor-pointer print:hidden pt-0.5"
                          >
                            <span>Verify Online</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {qrDataUrl && (
                        <div className="p-1.5 bg-white border border-[#C4A063] rounded-md shrink-0 text-center">
                          <img
                            src={qrDataUrl}
                            alt={`QR verification code for ${resolvedCertId}`}
                            className="w-16 h-16"
                          />
                          <div className="text-[9px] font-bold text-[#173F35] mt-0.5">
                            Scan to Verify
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="relative text-[10px] sm:text-[11px] text-slate-500 pt-1 px-2 leading-relaxed">
                    Qazaqsha certificates verify curriculum-assessed Kazakh proficiency earned upon completing all level modules and scoring strictly above 70%.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar (hidden when printing) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-0.5 print:hidden">
        <div className="flex items-start sm:items-center gap-2 text-xs font-semibold text-[#173F35]">
          <Award className="w-4 h-4 text-[#9B7845] shrink-0 mt-0.5 sm:mt-0" />
          <span className="leading-snug">
            {paymentLocked
              ? `Exam passed (${scoreSummary}). Unlock your official QR-verified certificate (5,000 ₸, or included with PLUS/PRO).`
              : effectivePreview
              ? `Sample Preview · Score >70% on Level ${level} Exam to receive your official QR-verified certificate.`
              : `Official QR-verified Qazaqsha Certificate active (${scoreSummary}).`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
          {paymentLocked && onUnlockCertificate && (
            <button
              type="button"
              onClick={onUnlockCertificate}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C4A063] hover:bg-[#B28C4D] text-[#0E241E] text-xs font-bold cursor-pointer whitespace-normal sm:whitespace-nowrap text-center shrink-0 transition-colors"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>
                {hasPendingPayment
                  ? 'Certificate Payment Pending'
                  : 'Unlock Certificate · 5,000 ₸'}
              </span>
            </button>
          )}
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPng()}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer whitespace-normal sm:whitespace-nowrap text-center shrink-0 transition-colors"
          >
            {downloadedOk ? (
              <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-[#E7D8BE] shrink-0" />
            )}
            <span>
              {downloadedOk
                ? 'Certificate Downloaded!'
                : downloading
                ? 'Preparing High-Res PNG...'
                : effectivePreview
                ? 'Download Sample PNG'
                : 'Download Certificate (PNG)'}
            </span>
          </button>
          <button
            type="button"
            disabled={effectivePreview}
            title={
              effectivePreview
                ? 'Pass the level exam (>70%) and hold certificate access to print official PDF'
                : 'Print or save official PDF'
            }
            onClick={handlePrintCertificate}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-normal sm:whitespace-nowrap text-center shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>{effectivePreview ? 'Print / PDF (Official Only)' : 'Print / Save PDF'}</span>
          </button>
          {isPreview && !paymentLocked && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Hide Preview</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
