import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Monitor,
  Palette,
  Smartphone,
  X,
} from 'lucide-react';
import type { CulturalCarouselRecord } from '../../types';
import { PHOTO_BACKDROP_OPTIONS } from '../../utils/culturalBackdropCatalog';
import { ALL_MOTIFS_META, DESIGN_THEMES } from '../../utils/culturalVectorEngine';
import {
  exportCulturalCarouselPdf,
  exportCulturalCarouselZip,
  exportCulturalSlidePng,
  renderCulturalSlideToCanvas,
  triggerBlobDownload,
} from '../../utils/culturalStudioExport';

interface Props {
  carousel: CulturalCarouselRecord;
  slideIndex: number;
  onSelectSlide: (idx: number) => void;
  assetVersion?: number;
}

export function CulturalSlideCanvasPreview({
  carousel,
  slideIndex,
  onSelectSlide,
  assetVersion = 0,
}: Props) {
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [deviceView, setDeviceView] = useState<'canvas' | 'mobile'>('canvas');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [exportingKind, setExportingKind] = useState<'png' | 'zip' | 'pdf' | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const renderTokenRef = useRef(0);

  const safeIndex = Math.max(0, Math.min(slideIndex, carousel.slides.length - 1));
  const slide = carousel.slides[safeIndex];

  useEffect(() => {
    if (!slide) return;
    const token = ++renderTokenRef.current;
    let cancelled = false;
    setRendering(true);
    setRenderError(null);
    renderCulturalSlideToCanvas(carousel, slide, safeIndex)
      .then((canvas) => {
        if (!cancelled && token === renderTokenRef.current) {
          setPreviewDataUrl(canvas.toDataURL('image/png'));
          setRenderError(null);
        }
      })
      .catch((err) => {
        if (!cancelled && token === renderTokenRef.current) {
          setPreviewDataUrl('');
          setRenderError(
            err instanceof Error ? err.message : 'Unable to render 4:5 slide preview.'
          );
        }
      })
      .finally(() => {
        if (!cancelled && token === renderTokenRef.current) {
          setRendering(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [carousel, slide, safeIndex, assetVersion]);

  const handleDownloadPng = async () => {
    setExportingKind('png');
    setExportMessage(null);
    try {
      const { blob, filename } = await exportCulturalSlidePng(carousel, safeIndex);
      triggerBlobDownload(blob, filename);
      setExportMessage(`Exported ${filename}`);
    } catch (e) {
      setExportMessage(e instanceof Error ? e.message : 'PNG export failed.');
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadZip = async () => {
    setExportingKind('zip');
    setExportMessage(null);
    try {
      const { blob, filename } = await exportCulturalCarouselZip(carousel);
      triggerBlobDownload(blob, filename);
      setExportMessage(
        `Exported full carousel ZIP (${carousel.slides.length} slides + caption + sources)`
      );
    } catch (e) {
      setExportMessage(e instanceof Error ? e.message : 'ZIP export failed.');
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExportingKind('pdf');
    setExportMessage(null);
    try {
      const { blob, filename } = await exportCulturalCarouselPdf(carousel);
      triggerBlobDownload(blob, filename);
      setExportMessage(`Exported 4:5 multi-page PDF (${carousel.slides.length} pages)`);
    } catch (e) {
      setExportMessage(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setExportingKind(null);
    }
  };

  if (!slide) return null;

  const hasPhotoOrCurated =
    Boolean(slide.backgroundImageUrl) || slide.artStatus === 'curated_landmark';
  const isFullBleed =
    slide.backdropMode === 'full_bleed' ||
    (Boolean(slide.backgroundImageUrl) && slide.backdropMode !== 'framed_plate');
  const theme = DESIGN_THEMES[slide.artStyle] || DESIGN_THEMES.heritage_editorial;
  const motifLabel =
    ALL_MOTIFS_META.find((m) => m.id === slide.vectorConfig?.focalMotif)?.label ||
    'Kazakh Cultural Composition';
  const photoLabel = PHOTO_BACKDROP_OPTIONS.find(
    (p) => p.ref === slide.backgroundImageUrl
  )?.label;

  return (
    <div className="space-y-4">
      {/* Live 4:5 Stage Header with Graphic / Mobile Feed / Expand controls */}
      <div className="rounded-2xl border border-[#E2DDD0] bg-[#F5F5F0] p-4 flex flex-col items-center gap-3">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="font-mono-data font-bold text-[#173F35] tabular-nums">
            4:5 PORTRAIT · 1080×1350 · Slide {safeIndex + 1}/{carousel.slides.length}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 p-0.5 bg-white/80 rounded-lg border border-[#E2DDD0]">
              <button
                type="button"
                onClick={() => setDeviceView('canvas')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  deviceView === 'canvas'
                    ? 'bg-[#173F35] text-white'
                    : 'text-slate-600 hover:text-[#173F35]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Graphic</span>
              </button>
              <button
                type="button"
                onClick={() => setDeviceView('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  deviceView === 'mobile'
                    ? 'bg-[#173F35] text-white'
                    : 'text-slate-600 hover:text-[#173F35]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile Feed</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!previewDataUrl}
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
              title="Open fullscreen 4:5 preview"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Expand</span>
            </button>
          </div>
        </div>

        {/* Preview Body */}
        {deviceView === 'canvas' ? (
          <div className="relative w-full max-w-[390px] aspect-[4/5] rounded-xl overflow-hidden border border-[#C4A063]/60 shadow-sm bg-[#FAF4E8]">
            {renderError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center gap-2 bg-rose-50 text-rose-900">
                <div className="text-xs font-bold">Preview Render Error</div>
                <div className="text-[11px]">{renderError}</div>
              </div>
            ) : previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt={`${carousel.eventTitle} — Slide ${safeIndex + 1}`}
                className={`w-full h-full object-contain transition-opacity ${
                  rendering ? 'opacity-75' : 'opacity-100'
                }`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                Rendering 4:5 slide...
              </div>
            )}
          </div>
        ) : (
          <div className="w-full flex justify-center py-1">
            <div className="w-[330px] rounded-[26px] bg-white border border-slate-300 shadow-sm overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#173F35] text-white flex items-center justify-center font-bold text-[11px]">
                    Q
                  </span>
                  <div>
                    <div className="font-bold text-[#173F35] leading-tight">kz.qazaqsha</div>
                    <div className="text-[10px] text-slate-500">
                      Almaty · {carousel.eventDateIso}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-mono-data tabular-nums">
                  {safeIndex + 1}/{carousel.slides.length}
                </span>
              </div>

              {previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt={slide.headline || carousel.eventTitle}
                  className={`w-full aspect-[4/5] object-cover block bg-[#F5F5F0] transition-opacity ${
                    rendering ? 'opacity-75' : 'opacity-100'
                  }`}
                />
              ) : (
                <div className="aspect-[4/5] bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                  Rendering...
                </div>
              )}

              {/* Carousel indicator dots */}
              {carousel.slides.length > 1 && (
                <div className="flex items-center justify-center gap-1 pt-2.5">
                  {carousel.slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSlide(idx)}
                      aria-label={`Select slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex ? 'w-4 bg-[#173F35]' : 'w-1.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              )}

              <div className="px-3.5 py-2.5 space-y-1 text-[11px]">
                <div className="font-bold text-slate-800">
                  {carousel.slides.length}-slide Cultural Carousel · 4:5 Portrait
                </div>
                <p className="text-slate-600 line-clamp-3 leading-relaxed">
                  <span className="font-bold text-[#173F35]">kz.qazaqsha </span>
                  {carousel.caption}
                </p>
                <div className="text-[10px] text-[#9B7845] truncate">{carousel.hashtags}</div>
              </div>
            </div>
          </div>
        )}

        {/* Provenance Line */}
        <div
          className={`w-full rounded-lg border px-3 py-2 text-[11px] flex items-start gap-2 ${
            hasPhotoOrCurated
              ? 'bg-[#FAF4E8] border-[#C4A063] text-[#0F2447]'
              : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
          }`}
        >
          {hasPhotoOrCurated ? (
            <ImageIcon className="w-4 h-4 shrink-0 text-[#9B7845] mt-0.5" />
          ) : (
            <Palette className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="font-bold">
              {isFullBleed
                ? photoLabel
                  ? `Full-Bleed Backdrop: ${photoLabel}`
                  : 'Full-Bleed Backdrop + Frosted Card Layout'
                : hasPhotoOrCurated
                ? 'Framed 4:5 Curated Artwork Stage'
                : 'Local Vector Illustration (1080×1350 SVG)'}
            </div>
            <div className="text-[10.5px] opacity-90 break-words">
              {`Theme: ${theme.label} · Card ${Math.round(
                (typeof slide.cardOpacity === 'number' ? slide.cardOpacity : 0.9) * 100
              )}% · Dimming ${Math.round(
                (typeof slide.overlayOpacity === 'number'
                  ? slide.overlayOpacity
                  : slide.scrimOpacity || 0.42) * 100
              )}%${hasPhotoOrCurated ? '' : ` · Motif: ${motifLabel}`}`}
            </div>
          </div>
        </div>

        {/* Slide Stepper */}
        <div className="w-full flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={safeIndex <= 0}
            onClick={() => onSelectSlide(Math.max(0, safeIndex - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1">
            {carousel.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSlide(idx)}
                className={`w-7 h-7 rounded-md text-xs font-bold font-mono-data cursor-pointer transition-colors ${
                  idx === safeIndex
                    ? 'bg-[#173F35] text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safeIndex >= carousel.slides.length - 1}
            onClick={() => onSelectSlide(Math.min(carousel.slides.length - 1, safeIndex + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Export Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Carousel Downloads &amp; Print-Ready Exports
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={exportingKind !== null}
            onClick={() => void handleDownloadPng()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0F2447] cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#173F35]" />
            <span>{exportingKind === 'png' ? 'Rendering...' : 'Slide PNG (4:5)'}</span>
          </button>

          <button
            type="button"
            disabled={exportingKind !== null}
            onClick={() => void handleDownloadZip()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E4F43] text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileArchive className="w-3.5 h-3.5" />
            <span>{exportingKind === 'zip' ? 'Bundling...' : 'Full ZIP'}</span>
          </button>

          <button
            type="button"
            disabled={exportingKind !== null}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{exportingKind === 'pdf' ? 'Building...' : '4:5 Carousel PDF'}</span>
          </button>
        </div>
        {exportMessage && (
          <div className="text-[11px] text-emerald-800 font-medium">{exportMessage}</div>
        )}
      </div>

      {/* Fullscreen Modal */}
      {fullscreenOpen && previewDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-[#173F35] border border-[#9B7845] rounded-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <div className="text-xs font-semibold text-[#E7D8BE] tabular-nums">
                {carousel.eventTitle} · Slide {safeIndex + 1}/{carousel.slides.length} · 1080×1350 (4:5)
              </div>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close fullscreen preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-center bg-black/30 rounded-xl p-4">
              <img
                src={previewDataUrl}
                alt={slide.headline}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
