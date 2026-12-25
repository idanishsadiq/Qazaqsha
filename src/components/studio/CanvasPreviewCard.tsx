import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid,
  Maximize2,
  Monitor,
  Smartphone,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FORMAT_SPECS } from '../../data/socialStudioData';
import type { SocialFormatKey, SocialStudioItem, StudioSlide } from '../../types';
import { renderSlideToCanvas } from '../../utils/socialStudioExport';

export function CanvasPreviewCard({
  item,
  slide,
  slideIdx,
  totalSlides,
  formatKey,
  assetVersion = 0,
  onPrevSlide,
  onNextSlide,
  onSelectSlide,
  largeStage = false,
}: {
  item: SocialStudioItem;
  slide: StudioSlide;
  slideIdx: number;
  totalSlides: number;
  formatKey: SocialFormatKey;
  assetVersion?: number;
  onPrevSlide?: () => void;
  onNextSlide?: () => void;
  onSelectSlide?: (idx: number) => void;
  largeStage?: boolean;
}) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState<boolean>(false);
  const [deviceView, setDeviceView] = useState<'canvas' | 'mobile'>('canvas');
  const [showGuides, setShowGuides] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit' | 'large'>('fit');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const renderTokenRef = useRef(0);

  const spec = FORMAT_SPECS[formatKey] || FORMAT_SPECS.square;

  useEffect(() => {
    const token = ++renderTokenRef.current;
    setRendering(true);
    let cancelled = false;
    void renderSlideToCanvas(item, slide, slideIdx, totalSlides, formatKey)
      .then((canvas) => {
        if (cancelled || token !== renderTokenRef.current) return;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {
        // Ignore transient render failures during typing
      })
      .finally(() => {
        if (!cancelled && token === renderTokenRef.current) {
          setRendering(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [item, slide, slideIdx, totalSlides, formatKey, assetVersion]);

  const maxImgHeightClass =
    zoomMode === 'large'
      ? 'max-h-[760px]'
      : largeStage
      ? 'max-h-[600px]'
      : 'max-h-[480px]';

  return (
    <div className="space-y-3">
      {/* Slim Studio Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-slate-600 font-medium tabular-nums whitespace-nowrap">
          {spec.label} · {spec.width} × {spec.height} ({spec.ratioLabel})
          {totalSlides > 1 ? ` · ${slideIdx + 1}/${totalSlides}` : ''}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F2EFE7] rounded-lg border border-[#E2DDD0]">
            <button
              type="button"
              onClick={() => setDeviceView('canvas')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                deviceView === 'canvas'
                  ? 'bg-white text-[#173F35] shadow-xs'
                  : 'text-slate-600 hover:text-[#173F35]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Canvas</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceView('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                deviceView === 'mobile'
                  ? 'bg-white text-[#173F35] shadow-xs'
                  : 'text-slate-600 hover:text-[#173F35]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Phone</span>
            </button>
          </div>

          {deviceView === 'canvas' && (
            <>
              <button
                type="button"
                onClick={() => setZoomMode((z) => (z === 'fit' ? 'large' : 'fit'))}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                title={zoomMode === 'fit' ? 'Zoom in preview' : 'Fit preview to stage'}
              >
                {zoomMode === 'fit' ? (
                  <ZoomIn className="w-3.5 h-3.5" />
                ) : (
                  <ZoomOut className="w-3.5 h-3.5" />
                )}
                <span>{zoomMode === 'fit' ? 'Fit' : '125%'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  showGuides
                    ? 'bg-[#173F35] text-white border-[#173F35]'
                    : 'border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700'
                }`}
                title="Toggle safe margin guides"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Guides</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title="Open fullscreen preview"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expand</span>
          </button>
        </div>
      </div>

      {/* Main Live Artwork Stage */}
      {deviceView === 'canvas' ? (
        <div
          className={`relative rounded-xl border border-[#DFD9CB] bg-[#EAE6DC] bg-[radial-gradient(#cfc8b7_1px,transparent_1px)] [background-size:16px_16px] p-4 sm:p-6 flex items-center justify-center overflow-auto ${
            largeStage ? 'min-h-[500px]' : 'min-h-[360px]'
          }`}
        >
          {totalSlides > 1 && onPrevSlide && slideIdx > 0 && (
            <button
              type="button"
              onClick={onPrevSlide}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#DCD5C4] text-[#173F35] flex items-center justify-center shadow-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {totalSlides > 1 && onNextSlide && slideIdx < totalSlides - 1 && (
            <button
              type="button"
              onClick={onNextSlide}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#DCD5C4] text-[#173F35] flex items-center justify-center shadow-sm cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {previewUrl ? (
            <div className="relative inline-block">
              <img
                src={previewUrl}
                alt={slide.headline || item.title}
                className={`${maxImgHeightClass} w-auto object-contain rounded-lg border border-black/10 shadow-lg transition-opacity ${
                  rendering ? 'opacity-80' : 'opacity-100'
                }`}
              />
              {showGuides && (
                <div className="pointer-events-none absolute inset-[6.5%] border border-dashed border-[#B5893D] rounded">
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-bold bg-[#173F35]/90 text-[#E7D8BE] px-1.5 py-0.5 rounded">
                    Safe Margin
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs font-medium text-slate-600">
              Rendering high-resolution Qazaqsha canvas...
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-[#EAE6DC] bg-[radial-gradient(#cfc8b7_1px,transparent_1px)] [background-size:16px_16px] border border-[#DFD9CB] p-6 flex justify-center">
          <div className="w-[348px] rounded-[28px] bg-white border border-slate-300 shadow-lg overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#173F35] text-[#E7D8BE] flex items-center justify-center font-serif font-bold text-[12px]">
                  Q
                </span>
                <div>
                  <div className="font-bold text-[#173F35] leading-tight">kz.qazaqsha</div>
                  <div className="text-[10px] text-slate-500">Almaty · Qazaqsha</div>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {totalSlides > 1 ? `${slideIdx + 1}/${totalSlides}` : spec.ratioLabel}
              </span>
            </div>

            <div className="relative bg-[#F5F5F0]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={slide.headline || item.title}
                  className="w-full h-auto block"
                />
              ) : (
                <div className="aspect-square bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                  Rendering...
                </div>
              )}

              {totalSlides > 1 && (onPrevSlide || onNextSlide) && (
                <>
                  {slideIdx > 0 && onPrevSlide && (
                    <button
                      type="button"
                      onClick={onPrevSlide}
                      aria-label="Previous slide in mobile preview"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  {slideIdx < totalSlides - 1 && onNextSlide && (
                    <button
                      type="button"
                      onClick={onNextSlide}
                      aria-label="Next slide in mobile preview"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>

            {totalSlides > 1 && (
              <div className="pt-2.5 flex items-center justify-center gap-1">
                {Array.from({ length: totalSlides }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectSlide?.(idx)}
                    aria-label={`View slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-4 bg-[#173F35]' : 'w-1.5 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="px-3.5 py-3 space-y-1.5 text-[11px]">
              <div className="font-bold text-slate-800">
                {totalSlides > 1 ? `Carousel · ${totalSlides} slides` : spec.label}
              </div>
              <p className="text-slate-600 line-clamp-3 leading-relaxed">
                <span className="font-bold text-[#173F35]">kz.qazaqsha </span>
                {item.hook} {item.caption}
              </p>
              <div className="text-[10px] text-[#9B7845] truncate">{item.hashtags}</div>
            </div>
          </div>
        </div>
      )}

      {totalSlides > 1 && deviceView === 'canvas' && onSelectSlide && (
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {Array.from({ length: totalSlides }, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === slideIdx ? 'w-6 bg-[#173F35]' : 'w-2 bg-[#CFC8B7] hover:bg-[#9B7845]'
              }`}
              aria-label={`Jump to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {fullscreenOpen && previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#132A23] border border-[#B5893D] rounded-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <div className="text-xs font-semibold text-[#E7D8BE] tabular-nums">
                {item.title} · Slide {slideIdx + 1}/{totalSlides} · {spec.width}×{spec.height}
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
                src={previewUrl}
                alt={slide.headline}
                className="max-h-[78vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
