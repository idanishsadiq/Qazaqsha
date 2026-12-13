import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Download, Printer, CheckCircle2, Eye, X, ExternalLink } from 'lucide-react';
import crestImg from '../assets/images/qazaqpath_certificate_crest_1796591678546.jpg';
import type { LevelCode } from '../types';

const LEVEL_NAMES: Record<LevelCode, { title: string; hours: string; wordsLabel: string }> = {
  A1: {
    title: 'Level A1 — Absolute Beginner Kazakh',
    hours: '60+ Hours Immersive Foundation',
    wordsLabel: '500+ Core Kazakh Words & 10 Modules',
  },
  A2: {
    title: 'Level A2 — Elementary Kazakh',
    hours: 'Everyday Fluency & Cases',
    wordsLabel: '10 Elementary Modules Completed',
  },
  B1: {
    title: 'Level B1 — Intermediate Kazakh',
    hours: 'Conversational Independence',
    wordsLabel: '10 Intermediate Modules Completed',
  },
  B2: {
    title: 'Level B2 — Upper-Intermediate Kazakh',
    hours: 'Academic & Workplace Kazakh',
    wordsLabel: '10 Upper-Intermediate Modules Completed',
  },
  C1: {
    title: 'Level C1 — Advanced Kazakh',
    hours: 'Proficient Cultural & Literary Mastery',
    wordsLabel: '10 Advanced Modules Completed',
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
  const [crestFailed, setCrestFailed] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const effectivePreview = isPreview || paymentLocked;
  const meta = LEVEL_NAMES[level];
  const resolvedCertId = effectivePreview
    ? `QZ-${level}-DEMO00`
    : certId || makeFallbackCode(learnerName || 'Learner', level);
  const displayName = (learnerName || 'Learner').trim();
  const displayScore =
    typeof examScore === 'number' && examScore > 0 ? Math.round(examScore) : null;
  const scoreSummary = displayScore !== null ? `${displayScore}%` : effectivePreview ? '88% (Sample)' : 'Passed (>70%)';

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?verify=${encodeURIComponent(resolvedCertId)}`
      : `https://qazaqsha.app/?verify=${encodeURIComponent(resolvedCertId)}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0F2447', light: '#FFFFFF' },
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

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1130;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Warm ivory certificate background
      ctx.fillStyle = '#FDFBF7';
      ctx.fillRect(0, 0, 1600, 1130);

      // Outer deep navy frame
      ctx.strokeStyle = '#0F2447';
      ctx.lineWidth = 22;
      ctx.strokeRect(36, 36, 1528, 1058);

      // Inner gold filigree border
      ctx.strokeStyle = '#C89B3C';
      ctx.lineWidth = 4;
      ctx.strokeRect(64, 64, 1472, 1002);

      // Secondary turquoise hairline border
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 2;
      ctx.strokeRect(78, 78, 1444, 974);

      // Corner ornamental diamonds
      const corners: [number, number][] = [
        [64, 64],
        [1536, 64],
        [64, 1066],
        [1536, 1066],
      ];
      ctx.fillStyle = '#C89B3C';
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx + 14, cy);
        ctx.lineTo(cx, cy + 14);
        ctx.lineTo(cx - 14, cy);
        ctx.closePath();
        ctx.fill();
      });

      // Load crest image
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.src = crestImg;
        img.onload = () => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(800, 185, 72, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, 728, 113, 144, 144);
          ctx.restore();

          ctx.strokeStyle = '#C89B3C';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(800, 185, 74, 0, Math.PI * 2);
          ctx.stroke();
          resolve();
        };
        img.onerror = () => resolve();
      });

      ctx.textAlign = 'center';

      if (effectivePreview) {
        ctx.fillStyle = '#B45309';
        ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(
          paymentLocked
            ? 'CERTIFICATE PREVIEW · UNLOCK OFFICIAL QR CREDENTIAL FOR 5,000 ₸'
            : 'SAMPLE CERTIFICATE PREVIEW · PASS LEVEL EXAM (>70%) TO UNLOCK OFFICIAL ID',
          800,
          104
        );
      }

      // Brand wordmark
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('QAZAQSHA', 800, 302);

      ctx.fillStyle = '#0D9488';
      ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('THE KAZAKH LANGUAGE LEARNING ECOSYSTEM · ASSESSED CREDENTIAL', 800, 334);

      // Title
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 56px Georgia, "Times New Roman", serif';
      ctx.fillText('Certificate of Completion', 800, 418);

      // Divider
      ctx.strokeStyle = '#C89B3C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(520, 446);
      ctx.lineTo(1080, 446);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('This proudly certifies that', 800, 496);

      // Recipient Name
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 64px Georgia, "Times New Roman", serif';
      ctx.fillText(displayName, 800, 582);

      // Underline beneath name
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(390, 604);
      ctx.lineTo(1210, 604);
      ctx.stroke();

      // Achievement details
      ctx.fillStyle = '#334155';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('has completed all level coursework and passed the Qazaqsha certification examination for', 800, 658);

      ctx.fillStyle = '#0D9488';
      ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(meta.title, 800, 712);

      ctx.fillStyle = '#0F2447';
      ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`Examination Score: ${scoreSummary}   ·   Vocabulary: ${Math.max(wordsMastered, level === 'A1' ? 500 : wordsMastered)} words`, 800, 762);

      ctx.fillStyle = '#64748B';
      ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${meta.wordsLabel} · ${meta.hours}`, 800, 800);

      // Signature & Verification Footer
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Danish Sadiq', 150, 938);
      ctx.strokeStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(150, 950);
      ctx.lineTo(440, 950);
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Founder & Curriculum Lead, Qazaqsha', 150, 978);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(completedDate, 680, 938);
      ctx.fillStyle = '#64748B';
      ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Date Issued', 680, 978);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F2447';
      ctx.font = '700 20px monospace';
      ctx.fillText(resolvedCertId, 1280, 938);
      ctx.fillStyle = '#64748B';
      ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(
        effectivePreview
          ? 'Sample Preview ID'
          : userEmail
          ? `Issued to ${userEmail}`
          : 'Verified Credential ID',
        1280,
        978
      );

      // QR Code on bottom-right
      if (qrDataUrl) {
        await new Promise<void>((resolve) => {
          const qrImg = new Image();
          qrImg.src = qrDataUrl;
          qrImg.onload = () => {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(1322, 858, 144, 144);
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 2;
            ctx.strokeRect(1322, 858, 144, 144);
            ctx.drawImage(qrImg, 1328, 864, 132, 132);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#475569';
            ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText('Scan to verify', 1394, 1022);
            resolve();
          };
          qrImg.onerror = () => resolve();
        });
      }

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `Qazaqsha-${level}-${effectivePreview ? 'Sample-' : ''}Certificate-${displayName.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadedOk(true);
      window.setTimeout(() => setDownloadedOk(false), 4000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#FDFBF7] border-4 border-[#0F2447] p-3 sm:p-5 space-y-5">
      {/* Inner Gold & Teal Credential Frame */}
      <div className="border-2 border-[#C89B3C] rounded-lg p-1.5 sm:p-2 bg-[#FDFBF7]">
        <div className="border border-teal-600/35 rounded-md px-5 py-7 sm:px-10 sm:py-9 bg-white text-center space-y-6">
          {effectivePreview && (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-amber-800">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>
                {paymentLocked
                  ? `Level ${level} Examination Passed (${scoreSummary}) · Unlock Official QR Certificate for 5,000 ₸`
                  : `Sample Certificate Preview · Score >70% on Level ${level} Exam to Earn Official ID`}
              </span>
            </div>
          )}

          <div className="flex flex-col items-center gap-3">
            {!crestFailed ? (
              <img
                src={crestImg}
                alt="Qazaqsha official crest seal"
                referrerPolicy="no-referrer"
                onError={() => setCrestFailed(true)}
                className="w-20 h-20 rounded-full object-cover border-2 border-[#C89B3C]"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-2 border-[#C89B3C] bg-[#0F2447] text-[#C89B3C] flex items-center justify-center">
                <Award className="w-9 h-9" />
              </div>
            )}
            <div className="space-y-1">
              <div className="text-sm font-extrabold tracking-wide text-[#0F2447] font-display">
                QAZAQSHA
              </div>
              <div className="text-xs font-semibold text-teal-700">
                The Kazakh Language Learning Ecosystem · Assessed Credential
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl sm:text-4xl font-bold text-[#0F2447] font-serif">
              Certificate of Completion
            </h3>
            <div className="mx-auto w-48 h-px bg-[#C89B3C]" />
          </div>

          <div className="space-y-2 py-2 max-w-2xl mx-auto">
            <p className="text-xs sm:text-sm text-slate-500">This proudly certifies that</p>
            <div className="text-3xl sm:text-5xl font-bold text-[#0F2447] font-serif pb-2 border-b border-slate-200">
              {displayName}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 pt-2">
              has completed all required modules and passed the level certification examination for
            </p>
            <div className="text-lg sm:text-2xl font-bold text-teal-700 font-display pt-0.5">
              {meta.title}
            </div>
            <div className="text-sm font-bold text-[#0F2447] tabular-nums pt-1">
              Examination Score: {scoreSummary} · Vocabulary: {Math.max(wordsMastered, level === 'A1' ? 500 : wordsMastered)} words
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {meta.wordsLabel} · {meta.hours}
            </p>
          </div>

          <div className="grid sm:grid-cols-12 gap-5 text-xs text-slate-600 pt-5 border-t border-slate-100 items-center">
            <div className="sm:col-span-4 sm:text-left">
              <span className="block font-bold text-sm text-[#0F2447]">Danish Sadiq</span>
              <div className="h-px bg-slate-300 my-1.5" />
              <span>Founder &amp; Curriculum Lead, Qazaqsha</span>
            </div>

            <div className="sm:col-span-3 text-center">
              <span className="block font-bold text-sm text-[#0F2447]">{completedDate}</span>
              <div className="h-px bg-slate-200 my-1.5 sm:hidden" />
              <span>Date Issued</span>
            </div>

            <div className="sm:col-span-5 flex items-center justify-center sm:justify-end gap-3.5">
              <div className="text-center sm:text-right space-y-0.5">
                <span className="block font-bold text-sm text-[#0F2447] font-mono-data">
                  {resolvedCertId}
                </span>
                <span className="block text-[11px] text-slate-500">
                  {effectivePreview
                    ? 'Sample Preview ID'
                    : userEmail
                    ? `Issued to ${userEmail}`
                    : 'Verified Credential ID'}
                </span>
                {!effectivePreview && onVerifyClick && (
                  <button
                    type="button"
                    onClick={() => onVerifyClick(resolvedCertId)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4D8C] hover:underline cursor-pointer"
                  >
                    <span>Verify Online</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              {qrDataUrl && (
                <div className="p-1.5 bg-white border border-slate-200 rounded-lg shrink-0 text-center">
                  <img
                    src={qrDataUrl}
                    alt={`QR verification code for ${resolvedCertId}`}
                    className="w-16 h-16"
                  />
                  <div className="text-[9px] font-semibold text-slate-500 mt-0.5">Scan QR</div>
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Qazaqsha certificates represent Qazaqsha’s own curriculum-assessed Kazakh proficiency records (&gt;70% exam pass standard).
          </p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2447]">
          <Award className="w-4 h-4 text-[#C89B3C] shrink-0" />
          <span>
            {paymentLocked
              ? `Exam passed (${scoreSummary})! Unlock official QR-verified certificate (5,000 ₸, or included with PLUS/PRO).`
              : effectivePreview
              ? `Demo Preview · Pass Level ${level} Exam (>70%) to receive your QR-verified certificate`
              : `Official QR-verified Qazaqsha Certificate active (${scoreSummary}).`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {paymentLocked && onUnlockCertificate && (
            <button
              type="button"
              onClick={onUnlockCertificate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0F2447] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4" />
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {downloadedOk ? (
              <CheckCircle2 className="w-4 h-4 text-teal-300" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {downloadedOk
                ? 'Certificate Downloaded!'
                : downloading
                ? 'Preparing PNG...'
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
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>{effectivePreview ? 'Print / PDF (Official Only)' : 'Print / Save PDF'}</span>
          </button>
          {isPreview && !paymentLocked && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hide Preview</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
