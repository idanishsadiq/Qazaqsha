import { useMemo, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  STUDIO_DESIGN_THEMES,
} from '../../data/socialStudioData';
import {
  loadStudioFont,
  STUDIO_FONT_CATEGORIES,
  STUDIO_FONTS,
  type StudioFontCategory,
} from '../../data/studioFonts';
import type { SocialStudioItem, StudioSlide } from '../../types';

const QUICK_COLOR_SWATCHES = [
  '#173F35',
  '#0E241E',
  '#1B3A4B',
  '#4A1D3F',
  '#6E3B26',
  '#B5893D',
  '#D4AF37',
  '#FAF8F3',
  '#FFFFFF',
  '#14261F',
];

function ColorFieldRow({
  label,
  value,
  fallback,
  onChange,
  onReset,
}: {
  label: string;
  value?: string;
  fallback: string;
  onChange: (hex: string) => void;
  onReset: () => void;
}) {
  const displayHex = (value?.trim() || fallback).toUpperCase();
  const safePickerHex = /^#[0-9A-F]{6}$/i.test(displayHex)
    ? displayHex
    : /^#[0-9A-F]{3}$/i.test(displayHex)
    ? `#${displayHex[1]}${displayHex[1]}${displayHex[2]}${displayHex[2]}${displayHex[3]}${displayHex[3]}`
    : '#173F35';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-700">{label}</span>
        {value ? (
          <button
            type="button"
            onClick={onReset}
            className="text-[10px] font-semibold text-slate-500 hover:text-[#173F35] cursor-pointer"
          >
            Reset
          </button>
        ) : (
          <span className="text-[10px] text-slate-400">Theme</span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={safePickerHex}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color picker`}
          className="w-8 h-7 rounded border border-[#DCD5C4] p-0.5 bg-white cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value || ''}
          placeholder={fallback}
          onChange={(e) => {
            const raw = e.target.value.trim();
            if (!raw) {
              onReset();
              return;
            }
            const normalized = raw.startsWith('#') ? raw : `#${raw}`;
            onChange(normalized);
          }}
          className="w-full rounded-md border border-[#DCD5C4] px-2 py-1 text-[11px] font-mono-data uppercase text-[#132A23] bg-white"
        />
      </div>
    </div>
  );
}

export function StudioStyleInspector({
  activeItem,
  activeSlide,
  slides,
  currentCardOpacity,
  currentOverlay,
  updateActiveSlide,
  onApplyAllSlides,
  onFontLoaded,
}: {
  activeItem: SocialStudioItem;
  activeSlide: StudioSlide;
  slides: StudioSlide[];
  currentCardOpacity: number;
  currentOverlay: number;
  updateActiveSlide: (patch: Partial<StudioSlide>) => void;
  onApplyAllSlides: () => void;
  onFontLoaded: () => void;
}) {
  const [fontSearch, setFontSearch] = useState('');
  const [fontCategory, setFontCategory] = useState<'ALL' | 'CYR' | StudioFontCategory>('ALL');
  const [activeSwatchTarget, setActiveSwatchTarget] = useState<
    'customHeaderBg' | 'bgTint' | 'customCardBg' | 'customTextColor' | 'accentColor'
  >('customHeaderBg');

  const theme =
    STUDIO_DESIGN_THEMES.find((t) => t.id === activeItem.designTheme) || STUDIO_DESIGN_THEMES[0];

  const overallScale = typeof activeSlide.fontScale === 'number' ? activeSlide.fontScale : 1;
  const headScale = typeof activeSlide.headlineScale === 'number' ? activeSlide.headlineScale : 1;
  const kzScale = typeof activeSlide.kazakhScale === 'number' ? activeSlide.kazakhScale : 1;
  const bodyScale = typeof activeSlide.bodyScale === 'number' ? activeSlide.bodyScale : 1;

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return STUDIO_FONTS.filter((f) => {
      if (fontCategory === 'CYR' && !f.cyrillic) return false;
      if (fontCategory !== 'ALL' && fontCategory !== 'CYR' && f.category !== fontCategory) {
        return false;
      }
      if (!q) return true;
      return (
        f.family.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [fontSearch, fontCategory]);

  const handleSelectHeadlineFont = (family: string) => {
    updateActiveSlide({ fontFamily: family });
    if (family) {
      void loadStudioFont(family).then(() => onFontLoaded());
    }
  };

  const handleSelectBodyFont = (family: string) => {
    updateActiveSlide({ bodyFontFamily: family });
    if (family) {
      void loadStudioFont(family).then(() => onFontLoaded());
    }
  };

  const clampScale = (v: number) => Math.max(0.6, Math.min(1.8, Math.round(v * 20) / 20));
  const hasCustomColors = Boolean(
    activeSlide.customHeaderBg ||
      activeSlide.bgTint ||
      activeSlide.customCardBg ||
      activeSlide.customTextColor ||
      activeSlide.accentColor
  );

  return (
    <div className="space-y-4">
      {/* TEXT SIZE CONTROLS */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#132A23]">Text Size</span>
          {(overallScale !== 1 || headScale !== 1 || kzScale !== 1 || bodyScale !== 1) && (
            <button
              type="button"
              onClick={() =>
                updateActiveSlide({
                  fontScale: 1,
                  headlineScale: 1,
                  kazakhScale: 1,
                  bodyScale: 1,
                })
              }
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Reset sizes
            </button>
          )}
        </div>

        {/* Overall Scale Stepper + Slider */}
        <div className="rounded-xl border border-[#E2DDD0] bg-[#FAF8F3] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-slate-600">All Text</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateActiveSlide({ fontScale: clampScale(overallScale - 0.05) })}
                className="w-6 h-6 rounded border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] cursor-pointer"
                title="Decrease all text size"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-10 text-center text-[11px] font-mono-data font-bold text-[#132A23] tabular-nums">
                {Math.round(overallScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => updateActiveSlide({ fontScale: clampScale(overallScale + 0.05) })}
                className="w-6 h-6 rounded border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] cursor-pointer"
                title="Increase all text size"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.05}
            value={overallScale}
            onChange={(e) => updateActiveSlide({ fontScale: Number(e.target.value) })}
            className="w-full accent-[#173F35] cursor-pointer"
          />
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['S', 0.85],
                ['M', 1],
                ['L', 1.15],
                ['XL', 1.35],
              ] as const
            ).map(([label, val]) => (
              <button
                key={label}
                type="button"
                onClick={() => updateActiveSlide({ fontScale: val })}
                className={`py-1 rounded text-[10px] font-bold border cursor-pointer ${
                  Math.abs(overallScale - val) < 0.02
                    ? 'bg-[#173F35] text-white border-[#173F35]'
                    : 'bg-white text-slate-600 border-[#DCD5C4] hover:border-[#9B7845]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Per-Element Multipliers */}
        <div className="space-y-2 pt-0.5">
          {(
            [
              ['Headline', 'headlineScale', headScale],
              ['Kazakh Script', 'kazakhScale', kzScale],
              ['English & Body', 'bodyScale', bodyScale],
            ] as const
          ).map(([label, key, val]) => (
            <label key={key} className="space-y-1 block">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-slate-600">{label}</span>
                <span className="font-mono-data text-slate-500 tabular-nums">
                  {Math.round(val * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.05}
                value={val}
                onChange={(e) => updateActiveSlide({ [key]: Number(e.target.value) })}
                className="w-full accent-[#9B7845] cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 48 CURATED FONTS PICKER */}
      <div className="space-y-2 pt-3 border-t border-[#ECE8DD]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#132A23]">
            Fonts ({STUDIO_FONTS.length})
          </span>
          {(activeSlide.fontFamily || activeSlide.bodyFontFamily) && (
            <button
              type="button"
              onClick={() => updateActiveSlide({ fontFamily: '', bodyFontFamily: '' })}
              className="text-[10px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
            >
              Reset font
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={fontSearch}
            onChange={(e) => setFontSearch(e.target.value)}
            placeholder="Search 48 fonts..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[#DCD5C4] text-[11px] bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              ['ALL', 'All'],
              ['CYR', 'Cyrillic'],
              ...STUDIO_FONT_CATEGORIES.map((c) => [c, c] as const),
            ] as Array<['ALL' | 'CYR' | StudioFontCategory, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFontCategory(id)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                fontCategory === id
                  ? 'bg-[#173F35] text-white'
                  : 'bg-[#F4F1EA] text-slate-600 hover:bg-[#EAE5D9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="max-h-52 overflow-y-auto rounded-lg border border-[#E2DDD0] divide-y divide-[#F1EDE4] bg-white">
          <button
            type="button"
            onClick={() => handleSelectHeadlineFont('')}
            className={`w-full px-2.5 py-1.5 flex items-center justify-between text-left cursor-pointer ${
              !activeSlide.fontFamily ? 'bg-[#173F35] text-white' : 'hover:bg-[#FAF8F3] text-[#132A23]'
            }`}
          >
            <span className="text-[11px] font-semibold">Theme Default Font</span>
            {!activeSlide.fontFamily && <Check className="w-3.5 h-3.5 shrink-0" />}
          </button>
          {filteredFonts.map((font) => {
            const selected = activeSlide.fontFamily === font.family;
            return (
              <button
                key={font.family}
                type="button"
                onClick={() => handleSelectHeadlineFont(font.family)}
                onMouseEnter={() => {
                  void loadStudioFont(font.family);
                }}
                className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#173F35] text-white'
                    : 'hover:bg-[#FAF8F3] text-[#132A23]'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className="text-xs font-semibold truncate leading-tight"
                    style={{ fontFamily: `"${font.family}", ${font.fallback}` }}
                  >
                    {font.family}
                  </div>
                  <div
                    className={`text-[9px] flex items-center gap-1.5 ${
                      selected ? 'text-[#E7D8BE]' : 'text-slate-400'
                    }`}
                  >
                    <span>{font.category}</span>
                    {font.cyrillic && <span>· KZ/Cyrillic</span>}
                  </div>
                </div>
                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>

        <label className="space-y-1 block pt-1">
          <span className="text-[10px] font-semibold text-slate-600">Body / English Font</span>
          <select
            value={activeSlide.bodyFontFamily || ''}
            onChange={(e) => handleSelectBodyFont(e.target.value)}
            className="w-full rounded-lg border border-[#DCD5C4] px-2 py-1.5 text-[11px] bg-white font-medium text-[#132A23]"
          >
            <option value="">Theme default (DM Sans / Plus Jakarta)</option>
            {STUDIO_FONTS.map((f) => (
              <option key={f.family} value={f.family}>
                {f.family} ({f.category})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* CUSTOM COLORS */}
      <div className="space-y-2.5 pt-3 border-t border-[#ECE8DD]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#132A23]">Custom Colors</span>
          {hasCustomColors && (
            <button
              type="button"
              onClick={() =>
                updateActiveSlide({
                  customHeaderBg: '',
                  bgTint: '',
                  customCardBg: '',
                  customTextColor: '',
                  accentColor: '',
                })
              }
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Reset all
            </button>
          )}
        </div>

        {/* Quick Swatches for fast 1-click styling */}
        <div className="space-y-1.5 rounded-xl border border-[#E2DDD0] bg-[#FAF8F3] p-2">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-slate-600">Quick swatch →</span>
            <select
              value={activeSwatchTarget}
              onChange={(e) =>
                setActiveSwatchTarget(
                  e.target.value as typeof activeSwatchTarget
                )
              }
              className="rounded border border-[#DCD5C4] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#173F35]"
            >
              <option value="customHeaderBg">Header</option>
              <option value="bgTint">Background</option>
              <option value="customCardBg">Card Paper</option>
              <option value="customTextColor">Text Ink</option>
              <option value="accentColor">Accent &amp; Gold</option>
            </select>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {QUICK_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => updateActiveSlide({ [activeSwatchTarget]: hex })}
                title={`Apply ${hex}`}
                className="w-full aspect-square rounded border border-black/15 hover:scale-110 transition-transform cursor-pointer"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <ColorFieldRow
            label="Header Bar"
            value={activeSlide.customHeaderBg}
            fallback={theme.headerBg}
            onChange={(hex) => updateActiveSlide({ customHeaderBg: hex })}
            onReset={() => updateActiveSlide({ customHeaderBg: '' })}
          />
          <ColorFieldRow
            label="Canvas Background"
            value={activeSlide.bgTint}
            fallback={theme.bg}
            onChange={(hex) => updateActiveSlide({ bgTint: hex })}
            onReset={() => updateActiveSlide({ bgTint: '' })}
          />
          <ColorFieldRow
            label="Card Surface"
            value={activeSlide.customCardBg}
            fallback={theme.surface}
            onChange={(hex) => updateActiveSlide({ customCardBg: hex })}
            onReset={() => updateActiveSlide({ customCardBg: '' })}
          />
          <ColorFieldRow
            label="Primary Text Ink"
            value={activeSlide.customTextColor}
            fallback={theme.textPrimary}
            onChange={(hex) => updateActiveSlide({ customTextColor: hex })}
            onReset={() => updateActiveSlide({ customTextColor: '' })}
          />
          <ColorFieldRow
            label="Accent &amp; Gold"
            value={activeSlide.accentColor}
            fallback={theme.gold}
            onChange={(hex) => updateActiveSlide({ accentColor: hex })}
            onReset={() => updateActiveSlide({ accentColor: '' })}
          />
        </div>
      </div>

      {/* SURFACE & PHOTO BLENDING */}
      <div className="space-y-2.5 pt-3 border-t border-[#ECE8DD]">
        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-700">Card Paper Opacity</span>
            <span className="font-mono-data text-slate-500 tabular-nums">
              {Math.round(currentCardOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={currentCardOpacity}
            onChange={(e) => updateActiveSlide({ cardOpacity: Number(e.target.value) })}
            className="w-full accent-[#173F35] cursor-pointer"
          />
        </label>

        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-700">Photo Scrim Darkness</span>
            <span className="font-mono-data text-slate-500 tabular-nums">
              {Math.round(currentOverlay * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={currentOverlay}
            onChange={(e) => updateActiveSlide({ overlayOpacity: Number(e.target.value) })}
            className="w-full accent-[#173F35] cursor-pointer"
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-[11px] font-semibold text-slate-700">Auto Text Contrast</span>
          <select
            value={activeSlide.cardTextMode || 'auto'}
            onChange={(e) =>
              updateActiveSlide({
                cardTextMode: e.target.value as 'auto' | 'dark' | 'light',
              })
            }
            className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs bg-white font-medium"
          >
            <option value="auto">Auto (recommended)</option>
            <option value="dark">Dark Ink</option>
            <option value="light">Light Ink</option>
          </select>
        </label>
      </div>

      {slides.length > 1 && (
        <button
          type="button"
          onClick={onApplyAllSlides}
          className="w-full py-2 rounded-lg border border-[#173F35]/30 bg-[#173F35] hover:bg-[#1E5144] text-[11px] font-semibold text-white cursor-pointer"
        >
          Apply Fonts, Sizes &amp; Colors to All Slides
        </button>
      )}
    </div>
  );
}
