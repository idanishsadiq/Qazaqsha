import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  History,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Minus,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  BUILTIN_BRAND_ASSETS,
  FORMAT_SPECS,
  STUDIO_DESIGN_THEMES,
  STUDIO_PHOTO_PACK,
} from '../../data/socialStudioData';
import type {
  SocialDesignThemeId,
  SocialFormatKey,
  SocialStudioAsset,
  SocialStudioItem,
  SocialStudioVersion,
  StudioQcChecklist,
  StudioSlide,
} from '../../types';
import {
  canvasToImageBlob,
  exportCarouselZip,
  renderSlideToCanvas,
  triggerBlobDownload,
} from '../../utils/socialStudioExport';
import {
  FEED_CAROUSEL_TEMPLATES,
  SLIDE_ROLE_OPTIONS,
  type FeedCarouselTemplate,
} from '../../utils/feedCarouselTemplates';
import {
  analyzeStudioItemQc,
  applyKazakhAndBrandAutoFixes,
  KAZAKH_SPECIAL_LETTERS_LOWER,
  KAZAKH_SPECIAL_LETTERS_UPPER,
} from '../../utils/kazakhQcChecker';
import { fetchSocialStudioVersions } from '../../utils/socialStudioSync';
import { CanvasPreviewCard } from './CanvasPreviewCard';
import { StudioStyleInspector } from './StudioStyleInspector';

const FEED_FORMAT_KEYS: SocialFormatKey[] = [
  'portrait',
  'square',
  'carousel',
  'landscape',
  'profile',
];

type LeftRailTab = 'themes' | 'photos' | 'templates' | 'slides';
type InspectorTab = 'copy' | 'style' | 'qc';

export function FeedCarouselStudioSection({
  items,
  activeItem,
  customAssets,
  hiddenBuiltinIds = [],
  onSelectItem,
  onChangeDraft,
  onSaveDraft,
  onDeleteDraft,
  saving,
}: {
  items: SocialStudioItem[];
  activeItem: SocialStudioItem;
  customAssets: SocialStudioAsset[];
  hiddenBuiltinIds?: string[];
  onSelectItem: (id: string) => void;
  onChangeDraft: (updated: SocialStudioItem) => void;
  onSaveDraft: (updated: SocialStudioItem, versionNote?: string) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  saving: boolean;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [leftTab, setLeftTab] = useState<LeftRailTab>('themes');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('copy');
  const [photoFilter, setPhotoFilter] = useState<'ALL' | 'Landmarks' | 'Cuisine' | 'Culture' | 'People' | 'Library'>('ALL');
  const [showLibraryDrawer, setShowLibraryDrawer] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState('');
  const [undoStack, setUndoStack] = useState<SocialStudioItem[]>([]);
  const [redoStack, setRedoStack] = useState<SocialStudioItem[]>([]);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [versions, setVersions] = useState<SocialStudioVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [exportNotice, setExportNotice] = useState('');
  const [exporting, setExporting] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [templateFilter, setTemplateFilter] = useState<'all' | 'carousel' | 'single'>('all');
  const [replaceCaptionOnTemplate, setReplaceCaptionOnTemplate] = useState(true);
  const [templateBackup, setTemplateBackup] = useState<SocialStudioItem | null>(null);
  const [kzShiftUpper, setKzShiftUpper] = useState(false);
  const [fontVersion, setFontVersion] = useState(0);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const selectedFormat: SocialFormatKey = FEED_FORMAT_KEYS.includes(activeItem.format)
    ? activeItem.format
    : 'portrait';

  useEffect(() => {
    setSlideIdx(0);
    setUndoStack([]);
    setRedoStack([]);
    setExportNotice('');
    setShowVersions(false);
    setTemplateBackup(null);
  }, [activeItem.id]);

  const slides = activeItem.slides.length
    ? activeItem.slides
    : [
        {
          id: 's1',
          headline: activeItem.title,
          kazakh: 'Сәлем!',
          translit: 'sah-LEM',
          english: activeItem.hook || 'Welcome to Qazaqsha',
          body: activeItem.cta || 'Start learning Kazakh at qazaqsha.ai.studio',
        },
      ];
  const safeSlideIdx = Math.min(slideIdx, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeSlideIdx];

  const applyEdit = (nextItem: SocialStudioItem) => {
    setUndoStack((prev) => [...prev.slice(-14), activeItem]);
    setRedoStack([]);
    onChangeDraft(nextItem);
  };

  const handleUndo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, activeItem]);
    onChangeDraft(prev);
  };

  const handleRedo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, activeItem]);
    onChangeDraft(next);
  };

  const updateActiveSlide = (patch: Partial<StudioSlide>) => {
    const nextSlides = slides.map((s, idx) => (idx === safeSlideIdx ? { ...s, ...patch } : s));
    applyEdit({ ...activeItem, slides: nextSlides });
  };

  const addSlide = () => {
    if (slides.length >= 12) return;
    const newSlide: StudioSlide = {
      id: `s_${Date.now()}`,
      headline: `Slide ${slides.length + 1}: Key Point`,
      kazakh: 'Рақмет!',
      translit: 'rahk-MET',
      english: 'Thank you!',
      body: 'Add a clear cultural or grammatical explanation here.',
      role: 'Educational Point',
      ornamentStyle: 'diamond',
    };
    const nextSlides = [...slides, newSlide];
    applyEdit({ ...activeItem, slides: nextSlides, contentType: 'carousel', format: 'carousel' });
    setSlideIdx(nextSlides.length - 1);
  };

  const duplicateSlide = () => {
    if (slides.length >= 12) return;
    const copy: StudioSlide = { ...activeSlide, id: `s_${Date.now()}` };
    const nextSlides = [...slides];
    nextSlides.splice(safeSlideIdx + 1, 0, copy);
    applyEdit({ ...activeItem, slides: nextSlides });
    setSlideIdx(safeSlideIdx + 1);
  };

  const removeSlide = (idxToRemove: number) => {
    if (slides.length <= 1) return;
    const nextSlides = slides.filter((_, idx) => idx !== idxToRemove);
    applyEdit({ ...activeItem, slides: nextSlides });
    setSlideIdx(Math.max(0, Math.min(safeSlideIdx, nextSlides.length - 1)));
  };

  const moveSlide = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= slides.length || fromIdx === toIdx) return;
    const nextSlides = [...slides];
    const [moved] = nextSlides.splice(fromIdx, 1);
    nextSlides.splice(toIdx, 0, moved);
    applyEdit({ ...activeItem, slides: nextSlides });
    setSlideIdx(toIdx);
  };

  const toggleQcFlag = (key: keyof StudioQcChecklist) => {
    const current = activeItem.qcChecklist;
    if (typeof current[key] !== 'boolean') return;
    applyEdit({
      ...activeItem,
      qcChecklist: {
        ...current,
        [key]: !current[key],
      },
    });
  };

  const handleLoadVersions = async () => {
    setShowVersions((v) => !v);
    if (!showVersions) {
      setLoadingVersions(true);
      try {
        const list = await fetchSocialStudioVersions(activeItem.id);
        setVersions(list);
      } catch {
        setVersions([]);
      } finally {
        setLoadingVersions(false);
      }
    }
  };

  const handleRestoreVersion = (ver: SocialStudioVersion) => {
    const snap = ver.snapshot as Partial<SocialStudioItem>;
    applyEdit({
      ...activeItem,
      title: typeof snap.title === 'string' ? snap.title : activeItem.title,
      designTheme: (snap.designTheme as SocialDesignThemeId) || activeItem.designTheme,
      hook: typeof snap.hook === 'string' ? snap.hook : activeItem.hook,
      caption: typeof snap.caption === 'string' ? snap.caption : activeItem.caption,
      hashtags: typeof snap.hashtags === 'string' ? snap.hashtags : activeItem.hashtags,
      slides: Array.isArray(snap.slides) ? (snap.slides as StudioSlide[]) : activeItem.slides,
    });
    setExportNotice(`Restored snapshot v${ver.versionNumber}. Save to persist.`);
    setShowVersions(false);
  };

  const handleDownloadSingle = async (imgFormat: 'png' | 'jpg') => {
    setExporting(true);
    setExportNotice('');
    try {
      const canvas = await renderSlideToCanvas(
        activeItem,
        activeSlide,
        safeSlideIdx,
        slides.length,
        selectedFormat
      );
      const blob = await canvasToImageBlob(canvas, imgFormat);
      const spec = FORMAT_SPECS[selectedFormat];
      triggerBlobDownload(
        blob,
        `qazaqsha-${activeItem.id}-slide${safeSlideIdx + 1}-${spec.width}x${spec.height}.${imgFormat}`
      );
      setExportNotice(`Exported ${spec.width}×${spec.height} ${imgFormat.toUpperCase()}.`);
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadCarouselZip = async (imgFormat: 'png' | 'jpg') => {
    setExporting(true);
    setExportNotice('');
    try {
      await exportCarouselZip(activeItem, selectedFormat, imgFormat);
      setExportNotice(`Downloaded ${slides.length}-slide ZIP.`);
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopySlideScript = async () => {
    const scriptText = slides
      .map(
        (s, idx) =>
          `Slide ${idx + 1} (${s.role || 'Slide'}): ${s.headline}\nKazakh: ${s.kazakh}\nPronunciation: ${s.translit}\nEnglish: ${s.english}\nNote: ${s.body}`
      )
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(scriptText);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyCaptionPack = async () => {
    const text = [activeItem.caption, activeItem.cta, activeItem.hashtags]
      .filter((p) => p && p.trim())
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCaption(true);
      setExportNotice('Copied caption & hashtags.');
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      setExportNotice('Unable to copy caption.');
    }
  };

  const handleApplyTemplate = (tpl: FeedCarouselTemplate) => {
    setTemplateBackup(activeItem);
    const now = Date.now();
    const nextSlides: StudioSlide[] = tpl.slides.map((s, idx) => ({
      ...s,
      id: `s_${now}_${idx + 1}`,
    }));
    applyEdit({
      ...activeItem,
      format: tpl.format,
      contentType: tpl.format === 'carousel' ? 'carousel' : 'feed',
      designTheme: tpl.designTheme,
      pillar: tpl.pillar,
      slides: nextSlides,
      ...(replaceCaptionOnTemplate
        ? {
            title: tpl.title,
            hook: tpl.hook,
            caption: tpl.caption,
            hashtags: tpl.hashtags,
            cta: tpl.cta,
          }
        : {}),
    });
    setSlideIdx(0);
    setExportNotice(`Applied "${tpl.title}".`);
  };

  const handleRestoreTemplateBackup = () => {
    if (!templateBackup) return;
    onChangeDraft(templateBackup);
    setTemplateBackup(null);
    setSlideIdx(0);
    setExportNotice('Restored previous post.');
  };

  const handleInsertKazakhLetter = (letter: string) => {
    updateActiveSlide({ kazakh: `${activeSlide.kazakh || ''}${letter}` });
  };

  const qcReport = analyzeStudioItemQc(activeItem);

  const handleAutoFixQc = () => {
    const { updated, fixesApplied } = applyKazakhAndBrandAutoFixes(activeItem);
    if (fixesApplied === 0) {
      setExportNotice('Everything looks clean.');
      return;
    }
    const postReport = analyzeStudioItemQc(updated);
    applyEdit({
      ...updated,
      qcChecklist: {
        ...updated.qcChecklist,
        ...postReport.checkedFlagsSuggested,
      },
    });
    setExportNotice(`Auto-fixed ${fixesApplied} field${fixesApplied === 1 ? '' : 's'}.`);
  };

  const handleSyncQcChecklist = () => {
    applyEdit({
      ...activeItem,
      qcChecklist: {
        ...activeItem.qcChecklist,
        ...qcReport.checkedFlagsSuggested,
      },
    });
    setExportNotice(`Auto-checked QC (score ${qcReport.score}/100).`);
  };

  const filteredLibrary = items.filter((it) => {
    const q = libraryFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      it.title.toLowerCase().includes(q) ||
      it.pillar.toLowerCase().includes(q) ||
      it.slides.some((s) => s.kazakh.toLowerCase().includes(q))
    );
  });

  const visibleTemplates = FEED_CAROUSEL_TEMPLATES.filter((t) =>
    templateFilter === 'all'
      ? true
      : templateFilter === 'carousel'
      ? t.format === 'carousel'
      : t.format !== 'carousel'
  );

  const activeSlideBg = activeSlide.backgroundImageUrl || activeItem.backgroundAssetUrl || '';
  const hasBg = Boolean(activeSlideBg);
  const currentCardOpacity =
    typeof activeSlide.cardOpacity === 'number'
      ? activeSlide.cardOpacity
      : activeItem.designTheme === 'cinematic_photography'
      ? 0.76
      : hasBg
      ? 0.94
      : 1;
  const currentOverlay =
    typeof activeSlide.overlayOpacity === 'number' ? activeSlide.overlayOpacity : 0.45;

  const libraryPhotos = [
    ...customAssets.filter((a) => a.dataUrl.startsWith('data:image')),
    ...BUILTIN_BRAND_ASSETS.filter(
      (a) => !hiddenBuiltinIds.includes(a.id) && a.mimeType.startsWith('image/')
    ),
  ];

  const applyPhotoUrl = (url: string, applyAll = false) => {
    const nextSlides = slides.map((s, idx) =>
      applyAll || idx === safeSlideIdx
        ? { ...s, backgroundImageUrl: url, overlayOpacity: url ? Math.max(0.35, s.overlayOpacity ?? 0.5) : 0 }
        : s
    );
    applyEdit({
      ...activeItem,
      backgroundAssetUrl: applyAll ? url : !url && activeItem.backgroundAssetUrl === activeSlideBg ? '' : activeItem.backgroundAssetUrl,
      slides: nextSlides,
    });
    if (applyAll) setExportNotice('Applied photo to all slides.');
  };

  const handleCycleQuickPhoto = (delta: -1 | 1) => {
    if (STUDIO_PHOTO_PACK.length === 0) return;
    const currentIdx = STUDIO_PHOTO_PACK.findIndex((p) => p.url === activeSlideBg);
    const nextIdx =
      currentIdx === -1
        ? delta === 1
          ? 0
          : STUDIO_PHOTO_PACK.length - 1
        : (currentIdx + delta + STUDIO_PHOTO_PACK.length) % STUDIO_PHOTO_PACK.length;
    const chosen = STUDIO_PHOTO_PACK[nextIdx];
    applyPhotoUrl(chosen.url);
    setExportNotice(`Photo: ${chosen.label}`);
  };

  const handleQuickPhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      setExportNotice('Please select an image file (JPG, PNG, or WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      applyPhotoUrl(dataUrl);
      setExportNotice(`Loaded "${file.name}".`);
    };
    reader.readAsDataURL(file);
  };

  const currentOverallScale = typeof activeSlide.fontScale === 'number' ? activeSlide.fontScale : 1;
  const bumpOverallScale = (delta: number) => {
    const next = Math.max(0.6, Math.min(1.8, Math.round((currentOverallScale + delta) * 20) / 20));
    updateActiveSlide({ fontScale: next });
  };

  return (
    <div className="space-y-3">
      {/* Collapsible Library Switcher & Version History (only rendered when toggled) */}
      {showLibraryDrawer && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#132A23]">
              All Posts &amp; Scheduled Days ({filteredLibrary.length})
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={libraryFilter}
                  onChange={(e) => setLibraryFilter(e.target.value)}
                  placeholder="Search title or Kazakh..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-[#DCD5C4] text-xs w-56"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowLibraryDrawer(false)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] text-xs font-semibold text-slate-600 hover:bg-[#FAF8F3] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
          <div className="max-h-[210px] overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-2 pr-1">
            {filteredLibrary.map((it) => {
              const selected = it.id === activeItem.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    onSelectItem(it.id);
                    setShowLibraryDrawer(false);
                  }}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#173F35] text-white border-[#173F35]'
                      : 'bg-[#FAF8F3] hover:bg-white border-[#E2DDD0] text-[#132A23]'
                  }`}
                >
                  <div className={`text-[10px] font-mono-data tabular-nums flex items-center justify-between gap-1 ${selected ? 'text-[#E7D8BE]' : 'text-[#9B7845]'}`}>
                    <span>{it.dayNumber > 0 ? `D${String(it.dayNumber).padStart(2, '0')} · ` : ''}{it.format.toUpperCase()}</span>
                    <span>{it.status}</span>
                  </div>
                  <div className="text-xs font-bold mt-0.5 truncate">{it.title}</div>
                  <div className={`text-[11px] truncate ${selected ? 'text-white/75' : 'text-slate-500'}`}>
                    {it.slides[0]?.kazakh || it.hook}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showVersions && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#132A23]">
            <span>Saved Snapshot History</span>
            <button
              type="button"
              onClick={() => setShowVersions(false)}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>
          {loadingVersions ? (
            <div className="text-xs text-slate-500">Loading history...</div>
          ) : versions.length === 0 ? (
            <div className="text-xs text-slate-500">No snapshots yet. Click Save to capture one.</div>
          ) : (
            <div className="divide-y divide-[#ECE8DD] border border-[#E2DDD0] rounded-lg max-h-48 overflow-y-auto">
              {versions.map((ver) => (
                <div key={ver.versionId} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#132A23] tabular-nums">
                      v{ver.versionNumber} · {ver.summary}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(ver.createdAtMs).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreVersion(ver)}
                    className="px-2.5 py-1 rounded-md border border-[#E2DDD0] hover:bg-[#FAF8F3] font-semibold text-[#173F35] cursor-pointer"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CANVA-STYLE 3-PANE VISUAL WORKSPACE */}
      <div className="grid xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Compact Preset Rail (Themes · Photos · Templates · Slides) */}
        <aside className="xl:col-span-3 rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden xl:sticky xl:top-4">
          <div className="grid grid-cols-4 border-b border-[#ECE8DD] bg-[#FAF8F3]">
            {(
              [
                ['themes', 'Themes', Palette],
                ['photos', 'Photos', ImageIcon],
                ['templates', 'Layouts', LayoutTemplate],
                ['slides', `Slides`, Layers],
              ] as Array<[LeftRailTab, string, typeof Palette]>
            ).map(([id, label, Icon]) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLeftTab(id)}
                  className={`py-2.5 px-1 flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'bg-white text-[#173F35] border-[#173F35]'
                      : 'text-slate-500 border-transparent hover:text-[#173F35]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{id === 'slides' ? `${label} (${slides.length})` : label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3 max-h-[680px] overflow-y-auto space-y-3">
            {/* THEMES PANEL — 10 Distinct Color Palettes */}
            {leftTab === 'themes' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-0.5">
                  <span>Color Palettes</span>
                  <span className="tabular-nums">10 styles</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_DESIGN_THEMES.map((theme) => {
                    const active = theme.id === activeItem.designTheme;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => applyEdit({ ...activeItem, designTheme: theme.id })}
                        className={`text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                          active
                            ? 'border-[#173F35] ring-2 ring-[#173F35]/20 bg-[#FAF8F3]'
                            : 'border-[#E2DDD0] hover:border-[#9B7845] bg-white'
                        }`}
                      >
                        <div className="h-8 flex">
                          <div className="flex-1" style={{ backgroundColor: theme.headerBg }} />
                          <div className="w-1/3" style={{ backgroundColor: theme.bg }} />
                          <div className="w-3" style={{ backgroundColor: theme.gold }} />
                        </div>
                        <div className="px-2 py-1.5">
                          <div className="text-[11px] font-bold text-[#132A23] leading-tight truncate">
                            {theme.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PHOTOS PANEL — Real Kazakhstan Landmarks, Cuisine & Library */}
            {leftTab === 'photos' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'Landmarks', 'Cuisine', 'Culture', 'People', 'Library'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPhotoFilter(cat)}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
                        photoFilter === cat
                          ? 'bg-[#173F35] text-white'
                          : 'bg-[#F4F1EA] text-slate-600 hover:bg-[#EAE5D9]'
                      }`}
                    >
                      {cat === 'ALL' ? 'All' : cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => applyPhotoUrl('')}
                    className="text-[11px] font-semibold text-slate-600 hover:text-[#173F35] underline cursor-pointer"
                  >
                    Clear photo
                  </button>
                  {slides.length > 1 && activeSlideBg && (
                    <button
                      type="button"
                      onClick={() => applyPhotoUrl(activeSlideBg, true)}
                      className="text-[11px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
                    >
                      Apply to all slides
                    </button>
                  )}
                </div>

                {photoFilter === 'Library' ? (
                  <div className="grid grid-cols-2 gap-2">
                    {libraryPhotos.slice(0, 40).map((asset) => {
                      const refUrl = `asset://${asset.id}`;
                      const selected = activeSlideBg === refUrl;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => applyPhotoUrl(refUrl)}
                          className={`group rounded-lg overflow-hidden border text-left cursor-pointer ${
                            selected ? 'border-[#173F35] ring-2 ring-[#B5893D]' : 'border-[#E2DDD0] hover:border-[#9B7845]'
                          }`}
                        >
                          <img src={asset.dataUrl} alt={asset.name} className="w-full h-20 object-cover bg-[#F4F1EA]" />
                          <div className="px-1.5 py-1 text-[10px] font-medium text-[#132A23] truncate bg-white">
                            {asset.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {STUDIO_PHOTO_PACK.filter(
                      (p) => photoFilter === 'ALL' || p.category === photoFilter
                    ).map((photo) => {
                      const selected = activeSlideBg === photo.url;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => applyPhotoUrl(photo.url)}
                          className={`group rounded-lg overflow-hidden border text-left cursor-pointer ${
                            selected ? 'border-[#173F35] ring-2 ring-[#B5893D]' : 'border-[#E2DDD0] hover:border-[#9B7845]'
                          }`}
                        >
                          <img src={photo.url} alt={photo.label} className="w-full h-20 object-cover" />
                          <div className="px-1.5 py-1 bg-white">
                            <div className="text-[10px] font-bold text-[#132A23] truncate">{photo.label}</div>
                            <div className="text-[9px] text-slate-500 truncate">{photo.location}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TEMPLATES PANEL */}
            {leftTab === 'templates' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-md border border-[#E2DDD0] overflow-hidden text-[10px] font-semibold">
                    {(['all', 'carousel', 'single'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTemplateFilter(f)}
                        className={`px-2 py-1 capitalize cursor-pointer ${
                          templateFilter === f ? 'bg-[#173F35] text-white' : 'text-slate-600 hover:bg-[#FAF8F3]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  {templateBackup && (
                    <button
                      type="button"
                      onClick={handleRestoreTemplateBackup}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Undo
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-1.5 text-[10px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceCaptionOnTemplate}
                    onChange={(e) => setReplaceCaptionOnTemplate(e.target.checked)}
                    className="accent-[#173F35]"
                  />
                  <span>Replace caption &amp; hashtags too</span>
                </label>

                <div className="space-y-2">
                  {visibleTemplates.map((tpl) => {
                    const themeSpec =
                      STUDIO_DESIGN_THEMES.find((t) => t.id === tpl.designTheme) || STUDIO_DESIGN_THEMES[0];
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl)}
                        className="w-full text-left rounded-xl border border-[#E2DDD0] hover:border-[#9B7845] overflow-hidden bg-[#FAF8F3] hover:bg-white transition-colors cursor-pointer"
                      >
                        <div className="h-2 flex">
                          <div className="flex-1" style={{ backgroundColor: themeSpec.headerBg }} />
                          <div className="w-1/4" style={{ backgroundColor: themeSpec.bg }} />
                          <div className="w-4" style={{ backgroundColor: themeSpec.gold }} />
                        </div>
                        <div className="p-2.5 space-y-0.5">
                          <div className="text-[10px] font-mono-data text-[#9B7845] uppercase">{tpl.badge}</div>
                          <div className="text-xs font-bold text-[#132A23] leading-snug">{tpl.title}</div>
                          <div className="text-[10px] text-slate-500 line-clamp-2">{tpl.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SLIDES PANEL */}
            {leftTab === 'slides' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={addSlide}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#173F35] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={duplicateSlide}
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E2DDD0] text-slate-700 text-[11px] font-semibold hover:bg-[#FAF8F3] cursor-pointer"
                    title="Duplicate current slide"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSlide(safeSlideIdx)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold cursor-pointer"
                      title="Delete current slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {slides.map((s, idx) => {
                    const isSelected = idx === safeSlideIdx;
                    return (
                      <div
                        key={s.id || idx}
                        draggable
                        onDragStart={() => setDragSlideIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragSlideIdx !== null) moveSlide(dragSlideIdx, idx);
                          setDragSlideIdx(null);
                        }}
                        className={`rounded-lg border p-2 flex items-start justify-between gap-2 cursor-grab transition-colors ${
                          isSelected
                            ? 'bg-[#173F35] text-white border-[#173F35]'
                            : 'bg-[#FAF8F3] text-[#132A23] border-[#E2DDD0] hover:bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className={`text-[10px] font-mono-data tabular-nums ${isSelected ? 'text-[#E7D8BE]' : 'text-[#9B7845]'}`}>
                            Slide {String(idx + 1).padStart(2, '0')} · {s.role || 'Point'}
                          </div>
                          <div className="text-xs font-bold truncate mt-0.5">{s.kazakh || s.headline}</div>
                          <div className={`text-[10px] truncate ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>
                            {s.english || s.headline}
                          </div>
                        </button>
                        <div className="flex flex-col gap-0.5 shrink-0">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => moveSlide(idx, idx - 1)}
                              aria-label="Move slide up"
                              className="opacity-70 hover:opacity-100 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                          )}
                          {idx < slides.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moveSlide(idx, idx + 1)}
                              aria-label="Move slide down"
                              className="opacity-70 hover:opacity-100 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANE: Dominant Live Artwork Canvas + Slim Action & Export Bars */}
        <section className="xl:col-span-6 rounded-2xl bg-white border border-[#E2DDD0] p-4 space-y-3">
          {/* Top Canvas Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#ECE8DD]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowLibraryDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FAF8F3] hover:bg-[#F0ECE1] text-[#132A23] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[#9B7845]" />
                <span>Browse ({items.length})</span>
              </button>
              <select
                value={selectedFormat}
                onChange={(e) =>
                  applyEdit({ ...activeItem, format: e.target.value as SocialFormatKey })
                }
                aria-label="Canvas aspect ratio format"
                className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#173F35]"
              >
                {FEED_FORMAT_KEYS.map((fk) => (
                  <option key={fk} value={fk}>
                    {FORMAT_SPECS[fk].label} ({FORMAT_SPECS[fk].ratioLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                className="p-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] disabled:opacity-35 text-slate-700 cursor-pointer"
                title="Undo"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                className="p-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] disabled:opacity-35 text-slate-700 cursor-pointer"
                title="Redo"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleLoadVersions()}
                className="p-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700 cursor-pointer"
                title={`Version history (v${activeItem.versionNumber || 1})`}
              >
                <History className="w-3.5 h-3.5" />
              </button>
              {!activeItem.isSeededDay && (
                <button
                  type="button"
                  onClick={() => void onDeleteDraft(activeItem.id)}
                  className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                  title="Delete draft"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void onSaveDraft(activeItem, `Saved changes (${slides.length} slides)`)
                }
                className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>

          {/* Dominant Live Canvas */}
          <CanvasPreviewCard
            largeStage
            item={activeItem}
            slide={activeSlide}
            slideIdx={safeSlideIdx}
            totalSlides={slides.length}
            formatKey={selectedFormat}
            assetVersion={customAssets.length + fontVersion}
            onPrevSlide={() => setSlideIdx((i) => Math.max(0, i - 1))}
            onNextSlide={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
            onSelectSlide={(idx) => setSlideIdx(idx)}
          />

          {/* Quick Controls Bar: Text Size · Font · Instant Image Swapper */}
          <div className="rounded-xl border border-[#E2DDD0] bg-[#FAF8F3] px-3 py-2 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Quick Text Size A- / A+ */}
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mr-1">
                  Text
                </span>
                <button
                  type="button"
                  onClick={() => bumpOverallScale(-0.05)}
                  className="w-6 h-6 rounded-md border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] cursor-pointer"
                  title="Decrease text size"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-10 text-center text-[11px] font-mono-data font-bold text-[#132A23] tabular-nums">
                  {Math.round(currentOverallScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => bumpOverallScale(0.05)}
                  className="w-6 h-6 rounded-md border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] cursor-pointer"
                  title="Increase text size"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Quick Jump to Font & Color Controls */}
              <button
                type="button"
                onClick={() => setInspectorTab('style')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DCD5C4] bg-white hover:border-[#9B7845] text-[11px] font-semibold text-[#132A23] cursor-pointer"
                title="Open 48 fonts & color customizer"
              >
                <Type className="w-3 h-3 text-[#9B7845]" />
                <span className="truncate max-w-[130px]">
                  {activeSlide.fontFamily || 'Default Font'}
                </span>
                <span className="text-[10px] text-slate-400">· Colors</span>
              </button>
            </div>

            {/* Quick Image Swapper Strip */}
            <div className="flex items-center gap-1.5 pt-1.5 border-t border-[#E9E4D8]">
              <input
                ref={quickPhotoInputRef}
                type="file"
                accept="image/*"
                onChange={handleQuickPhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => handleCycleQuickPhoto(-1)}
                className="w-6 h-8 rounded-md border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] shrink-0 cursor-pointer"
                title="Previous photo"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1 overflow-x-auto flex-1 py-0.5">
                {STUDIO_PHOTO_PACK.slice(0, 8).map((photo) => {
                  const selected = activeSlideBg === photo.url;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => applyPhotoUrl(photo.url)}
                      title={`${photo.label} — ${photo.location}`}
                      className={`w-10 h-8 rounded-md overflow-hidden border shrink-0 transition-transform cursor-pointer ${
                        selected
                          ? 'border-[#173F35] ring-2 ring-[#B5893D] scale-105'
                          : 'border-[#DCD5C4] hover:border-[#9B7845]'
                      }`}
                    >
                      <img src={photo.url} alt={photo.label} className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => handleCycleQuickPhoto(1)}
                className="w-6 h-8 rounded-md border border-[#DCD5C4] bg-white hover:bg-[#173F35] hover:text-white flex items-center justify-center text-[#173F35] shrink-0 cursor-pointer"
                title="Next photo"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => quickPhotoInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 h-8 rounded-md border border-[#173F35] bg-white hover:bg-[#173F35] hover:text-white text-[10px] font-semibold text-[#173F35] shrink-0 cursor-pointer"
                title="Upload custom image from device"
              >
                <Upload className="w-3 h-3" />
                <span>Upload</span>
              </button>
              {hasBg && (
                <button
                  type="button"
                  onClick={() => applyPhotoUrl('')}
                  className="w-7 h-8 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 flex items-center justify-center text-rose-700 shrink-0 cursor-pointer"
                  title="Clear photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Bottom Export & Copy Bar */}
          <div className="pt-2.5 border-t border-[#ECE8DD] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadSingle('png')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>Export PNG</span>
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadSingle('jpg')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-[#132A23] text-[11px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <span>JPG</span>
              </button>
              {slides.length > 1 && (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownloadCarouselZip('png')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D7D0BF] bg-[#FAF8F3] hover:bg-[#F0ECE1] text-[#173F35] text-[11px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>All {slides.length} (.ZIP)</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopySlideScript()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? 'Copied' : 'Slides'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyCaptionPack()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] bg-white hover:bg-[#FAF8F3] text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {copiedCaption ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#9B7845]" />}
                <span>{copiedCaption ? 'Copied' : 'Caption'}</span>
              </button>
            </div>
          </div>

          {exportNotice && (
            <div className="text-[11px] font-semibold text-emerald-700">{exportNotice}</div>
          )}
        </section>

        {/* RIGHT PANE: Contextual Inspector (Copy · Style · QC) */}
        <aside className="xl:col-span-3 rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden xl:sticky xl:top-4">
          <div className="grid grid-cols-3 border-b border-[#ECE8DD] bg-[#FAF8F3]">
            {(
              [
                ['copy', 'Copy', Type],
                ['style', 'Style', Sliders],
                ['qc', `QC ${qcReport.score}`, ShieldCheck],
              ] as Array<[InspectorTab, string, typeof Type]>
            ).map(([id, label, Icon]) => {
              const active = inspectorTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInspectorTab(id)}
                  className={`py-2.5 px-1 flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'bg-white text-[#173F35] border-[#173F35]'
                      : 'text-slate-500 border-transparent hover:text-[#173F35]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 max-h-[680px] overflow-y-auto space-y-3.5">
            {/* COPY INSPECTOR */}
            {inspectorTab === 'copy' && (
              <>
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Headline / Kicker</span>
                  <input
                    type="text"
                    value={activeSlide.headline}
                    onChange={(e) => updateActiveSlide({ headline: e.target.value })}
                    className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                    <span>Kazakh Cyrillic</span>
                    <span className={`tabular-nums text-[10px] ${activeSlide.kazakh.length > 52 ? 'text-amber-700 font-bold' : 'text-slate-400'}`}>
                      {activeSlide.kazakh.length}/52
                    </span>
                  </span>
                  <input
                    type="text"
                    value={activeSlide.kazakh}
                    onChange={(e) => updateActiveSlide({ kazakh: e.target.value })}
                    className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-2 text-sm font-bold text-[#132A23]"
                  />
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {(kzShiftUpper ? KAZAKH_SPECIAL_LETTERS_UPPER : KAZAKH_SPECIAL_LETTERS_LOWER).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleInsertKazakhLetter(ch)}
                        className="w-6 h-6 rounded border border-[#DCD5C4] bg-[#FAF8F3] hover:bg-[#173F35] hover:text-white text-[11px] font-bold text-[#173F35] cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setKzShiftUpper((u) => !u)}
                      className="px-1.5 h-6 rounded border border-[#E2DDD0] bg-white text-[10px] font-bold text-slate-600 cursor-pointer"
                    >
                      {kzShiftUpper ? 'abc' : 'ABC'}
                    </button>
                  </div>
                </div>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Pronunciation Guide</span>
                  <input
                    type="text"
                    value={activeSlide.translit}
                    onChange={(e) => updateActiveSlide({ translit: e.target.value })}
                    className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs font-mono-data"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">English Translation</span>
                  <input
                    type="text"
                    value={activeSlide.english}
                    onChange={(e) => updateActiveSlide({ english: e.target.value })}
                    className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                    <span>Supporting Note</span>
                    <span className={`tabular-nums text-[10px] ${activeSlide.body.length > 155 ? 'text-amber-700 font-bold' : 'text-slate-400'}`}>
                      {activeSlide.body.length}/155
                    </span>
                  </span>
                  <textarea
                    rows={3}
                    value={activeSlide.body}
                    onChange={(e) => updateActiveSlide({ body: e.target.value })}
                    className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <div className="pt-2 border-t border-[#ECE8DD] space-y-2.5">
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Post Title</span>
                    <input
                      type="text"
                      value={activeItem.title}
                      onChange={(e) => applyEdit({ ...activeItem, title: e.target.value })}
                      className="w-full rounded-lg border border-[#DCD5C4] px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-semibold text-slate-600">Pillar</span>
                      <input
                        type="text"
                        value={activeItem.pillar}
                        onChange={(e) => applyEdit({ ...activeItem, pillar: e.target.value })}
                        className="w-full rounded-lg border border-[#DCD5C4] px-2 py-1.5 text-xs"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-semibold text-slate-600">Slide Role</span>
                      <select
                        value={activeSlide.role || 'Educational Point'}
                        onChange={(e) => updateActiveSlide({ role: e.target.value })}
                        className="w-full rounded-lg border border-[#DCD5C4] px-2 py-1.5 text-xs bg-white"
                      >
                        {SLIDE_ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* STYLE INSPECTOR */}
            {inspectorTab === 'style' && (
              <StudioStyleInspector
                activeItem={activeItem}
                activeSlide={activeSlide}
                slides={slides}
                currentCardOpacity={currentCardOpacity}
                currentOverlay={currentOverlay}
                updateActiveSlide={updateActiveSlide}
                onFontLoaded={() => setFontVersion((v) => v + 1)}
                onApplyAllSlides={() => {
                  const nextSlides = slides.map((s) => ({
                    ...s,
                    cardOpacity: currentCardOpacity,
                    overlayOpacity: currentOverlay,
                    cardTextMode: activeSlide.cardTextMode || 'auto',
                    fontScale: activeSlide.fontScale || 1,
                    headlineScale: activeSlide.headlineScale || 1,
                    kazakhScale: activeSlide.kazakhScale || 1,
                    bodyScale: activeSlide.bodyScale || 1,
                    fontFamily: activeSlide.fontFamily || '',
                    bodyFontFamily: activeSlide.bodyFontFamily || '',
                    customHeaderBg: activeSlide.customHeaderBg || '',
                    bgTint: activeSlide.bgTint || '',
                    customCardBg: activeSlide.customCardBg || '',
                    customTextColor: activeSlide.customTextColor || '',
                    accentColor: activeSlide.accentColor || '',
                  }));
                  applyEdit({ ...activeItem, slides: nextSlides });
                  setExportNotice('Applied fonts, sizes & colors to all slides.');
                }}
              />
            )}

            {/* QC INSPECTOR */}
            {inspectorTab === 'qc' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#132A23] tabular-nums">
                      Score {qcReport.score}/100
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {qcReport.kazakhSpecialCount} special KZ letters
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {qcReport.fixableCount > 0 && (
                      <button
                        type="button"
                        onClick={handleAutoFixQc}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#173F35] text-white text-[10px] font-semibold cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3 text-[#E7D8BE]" />
                        Fix {qcReport.fixableCount}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSyncQcChecklist}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#DCD5C4] bg-[#FAF8F3] text-[#173F35] text-[10px] font-semibold cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-[#9B7845]" />
                      Check
                    </button>
                  </div>
                </div>

                {qcReport.issues.length === 0 ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] font-medium text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Zero spelling or brand issues detected.</span>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {qcReport.issues.map((issue) => (
                      <div
                        key={issue.id}
                        className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                          issue.severity === 'error'
                            ? 'bg-rose-50 border-rose-200 text-rose-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="font-bold">{issue.location}</div>
                        <div>{issue.message}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-[#ECE8DD]">
                  {(
                    [
                      ['kazakhSpellingVerified', 'Kazakh Cyrillic Spelling'],
                      ['grammarVerified', 'Grammar & Harmony'],
                      ['translationVerified', 'English Meaning'],
                      ['pronunciationGuideVerified', 'Pronunciation Guide'],
                      ['examplesVerified', 'Natural Examples'],
                      ['culturalAccuracyVerified', 'Cultural Accuracy'],
                      ['brandSpellingVerified', 'Qazaqsha Casing'],
                      ['adminReviewed', 'Admin Approved'],
                    ] as Array<[keyof StudioQcChecklist, string]>
                  ).map(([key, label]) => {
                    const checked = Boolean(activeItem.qcChecklist?.[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleQcFlag(key)}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left text-[11px] cursor-pointer ${
                          checked
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-[#FAF8F3] border-[#E2DDD0] text-slate-600'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            checked ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        <span className="font-medium">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
