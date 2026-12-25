import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  CopyPlus,
  Download,
  Eye,
  HelpCircle,
  Maximize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  BUILTIN_BRAND_ASSETS,
  STUDIO_MEDIA_URLS,
  WEEKLY_QUIZ_SERIES_PRESETS,
} from '../../data/socialStudioData';
import type {
  LevelCode,
  PlaceVisionScanResult,
  SocialStudioAsset,
  SocialStudioItem,
  StoryFrameLayout,
  StoryStickerType,
  StudioQuizSpec,
  StudioStoryFrame,
} from '../../types';
import {
  buildGuessIntroFrame,
  buildGuessOutroFrame,
  buildGuessThePlaceFrames,
  buildGuessThePlaceStoryItem,
  deterministicShuffleOptions,
  getGuessThePlaceCatalog,
  inspectBrandAssetsForPlaces,
  partitionCustomAssetsForPlaces,
  type GuessDifficulty,
  type GuessPlaceCategory,
  type GuessPlaceEntry,
} from '../../utils/guessThePlaceStories';
import {
  canvasToImageBlob,
  exportStorySeriesZip,
  renderSlideToCanvas,
  renderStoryToCanvas,
  triggerBlobDownload,
} from '../../utils/socialStudioExport';

const STICKER_TYPES: Array<{ id: StoryStickerType; label: string }> = [
  { id: 'poll', label: 'Poll Sticker' },
  { id: 'quiz', label: 'Quiz Sticker' },
  { id: 'question', label: 'Question Box' },
  { id: 'slider', label: 'Reaction Slider' },
  { id: 'add_yours', label: 'Add Yours / Link CTA' },
  { id: 'none', label: 'No Sticker' },
];

const STORY_LAYOUT_MODES: Array<{ id: StoryFrameLayout; label: string; hint: string }> = [
  { id: 'standard', label: 'Teaching Card', hint: 'Classic Kazakh study card overlay' },
  { id: 'visual_clue', label: 'Guess the Place', hint: 'Full landmark window + clue banner + sticker' },
  { id: 'reveal_spotlight', label: 'Answer Reveal', hint: 'Top landmark view + Kazakh answer reveal card' },
];

const GUESS_CATEGORIES: Array<{ id: 'ALL' | GuessPlaceCategory; label: string }> = [
  { id: 'ALL', label: 'All Places' },
  { id: 'Architecture', label: 'Architecture' },
  { id: 'Geography', label: 'Geography' },
  { id: 'History', label: 'History' },
  { id: 'Cities', label: 'Cities' },
  { id: 'Infrastructure', label: 'Infrastructure' },
  { id: 'Culture', label: 'Culture' },
  { id: 'Uploaded', label: 'Verified Uploads' },
];

const DIFFICULTY_FILTERS: Array<{ id: 'ALL' | GuessDifficulty; label: string }> = [
  { id: 'ALL', label: 'All Levels' },
  { id: 'Easy', label: 'Easy' },
  { id: 'Medium', label: 'Medium' },
  { id: 'Hard', label: 'Hard' },
];

const DIFFICULTY_BADGE_CLASSES: Record<GuessDifficulty, string> = {
  Easy: 'bg-emerald-950/90 text-emerald-200 border-emerald-400/50',
  Medium: 'bg-amber-950/90 text-amber-200 border-amber-400/50',
  Hard: 'bg-rose-950/90 text-rose-200 border-rose-400/50',
};

const STORY_AUTO_DURATION_MS = 5500;

export function StoriesAndQuizzesSection({
  mode,
  activeItem,
  customAssets = [],
  hiddenBuiltinIds = [],
  placeVisionCache = {},
  onSavePlaceVisionCache,
  onChangeDraft,
  onSaveDraft,
  onCreateStoryItem,
  saving,
}: {
  mode: 'stories' | 'quizzes';
  activeItem: SocialStudioItem;
  customAssets?: SocialStudioAsset[];
  hiddenBuiltinIds?: string[];
  placeVisionCache?: Record<string, PlaceVisionScanResult>;
  onSavePlaceVisionCache?: (cache: Record<string, PlaceVisionScanResult>) => void;
  onChangeDraft: (updated: SocialStudioItem) => void;
  onSaveDraft: (updated: SocialStudioItem, versionNote?: string) => Promise<void>;
  onCreateStoryItem?: (newItem: SocialStudioItem) => Promise<void>;
  saving: boolean;
}) {
  const [storyIdx, setStoryIdx] = useState(0);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState('');
  const [quizPreviewUrl, setQuizPreviewUrl] = useState('');
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const [copiedSticker, setCopiedSticker] = useState(false);
  const [copiedSeriesGuide, setCopiedSeriesGuide] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);

  // Interactive Tap-Through Story Play Preview Simulator state
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [playIdx, setPlayIdx] = useState(0);
  const [playPaused, setPlayPaused] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [playAnswers, setPlayAnswers] = useState<Record<number, number>>({});
  const [playRenderedUrls, setPlayRenderedUrls] = useState<Record<string, string>>({});
  const [playRendering, setPlayRendering] = useState(false);

  // Guess the Place Brand Asset Story Builder state
  const [showGuessBuilder, setShowGuessBuilder] = useState(true);
  const [showSkippedPanel, setShowSkippedPanel] = useState(false);
  const [scanningPlaces, setScanningPlaces] = useState(false);
  const [scanStatusMsg, setScanStatusMsg] = useState('');
  const autoScannedRef = useRef<string>('');
  const failedScanKeyRef = useRef<string>('');
  const [placeCategory, setPlaceCategory] = useState<'ALL' | GuessPlaceCategory>('ALL');
  const [placeDifficulty, setPlaceDifficulty] = useState<'ALL' | GuessDifficulty>('ALL');
  const [placeSearch, setPlaceSearch] = useState('');
  const [selectedPlaceIds, setSelectedPlaceIds] = useState<string[]>([
    'place-baiterek',
    'place-charyn',
    'place-yasawi',
  ]);
  const [includeRevealFrames, setIncludeRevealFrames] = useState(true);
  const [includeIntroFrame, setIncludeIntroFrame] = useState(false);
  const [includeOutroFrame, setIncludeOutroFrame] = useState(false);
  const [guessStickerType, setGuessStickerType] = useState<'quiz' | 'poll'>('quiz');
  const [guessImageFit, setGuessImageFit] = useState<'contain' | 'cover'>('contain');
  const [guessStickerStyle, setGuessStickerStyle] = useState<'printed' | 'native_slot'>('printed');
  const [creatingSeries, setCreatingSeries] = useState(false);

  const customAssetPartition = useMemo(
    () => partitionCustomAssetsForPlaces(customAssets, placeVisionCache),
    [customAssets, placeVisionCache]
  );

  const placeCatalog = useMemo(
    () => getGuessThePlaceCatalog(customAssets, hiddenBuiltinIds, placeVisionCache),
    [customAssets, hiddenBuiltinIds, placeVisionCache]
  );

  const runPlaceVisionScan = async (forceAll = false) => {
    const eligible = customAssets.filter(
      (a) => a.dataUrl.startsWith('data:image') && a.category !== 'logo'
    );
    if (eligible.length === 0) {
      setScanStatusMsg('No custom image uploads to scan.');
      return;
    }
    const scanKey = eligible.map((a) => a.id).sort().join(',');
    if (forceAll) {
      failedScanKeyRef.current = '';
    }
    setScanningPlaces(true);
    setScanStatusMsg(`Scanning ${eligible.length} uploaded asset(s) by visual pixels...`);
    try {
      const { updatedCache, newlyScanned, errors } = await inspectBrandAssetsForPlaces(
        eligible,
        placeVisionCache,
        {
          forceRescanIds: forceAll ? eligible.map((a) => a.id) : undefined,
          onProgress: (done, total) => {
            setScanStatusMsg(`Visual place check: ${done}/${total} inspected...`);
          },
        }
      );
      if (newlyScanned.length > 0) {
        onSavePlaceVisionCache?.(updatedCache);
      }
      const verifiedNow = newlyScanned.filter((r) => r.isGuessablePlace).length;
      const skippedNow = newlyScanned.length - verifiedNow;
      if (errors.length > 0) {
        failedScanKeyRef.current = scanKey;
        setScanStatusMsg(errors[0]);
      } else if (newlyScanned.length === 0) {
        setScanStatusMsg('All uploaded assets are already visually verified.');
      } else {
        failedScanKeyRef.current = '';
        setScanStatusMsg(
          `AI Vision verified ${verifiedNow} real place${verifiedNow === 1 ? '' : 's'} and excluded ${skippedNow} non-place upload${skippedNow === 1 ? '' : 's'}.`
        );
      }
    } finally {
      setScanningPlaces(false);
    }
  };

  // Auto-scan newly uploaded unscanned assets once when opening Stories tab (avoid retry spam on quota/error)
  useEffect(() => {
    if (mode !== 'stories' || scanningPlaces) return;
    if (customAssetPartition.unscannedAssets.length === 0) return;
    const key = customAssetPartition.unscannedAssets.map((a) => a.id).sort().join(',');
    if (autoScannedRef.current === key || failedScanKeyRef.current === key) return;
    autoScannedRef.current = key;
    void runPlaceVisionScan(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, customAssetPartition.unscannedAssets]);

  // Keep selected IDs valid if assets are deleted/restored
  useEffect(() => {
    const validIds = new Set(placeCatalog.map((p) => p.id));
    setSelectedPlaceIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length > 0) return kept;
      return placeCatalog.slice(0, 3).map((p) => p.id);
    });
  }, [placeCatalog]);

  const filteredPlaces = useMemo(() => {
    const q = placeSearch.trim().toLowerCase();
    return placeCatalog.filter((p) => {
      if (placeCategory !== 'ALL' && p.category !== placeCategory) return false;
      if (placeDifficulty !== 'ALL' && p.difficulty !== placeDifficulty) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.kazakh.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        p.cluePrompt.toLowerCase().includes(q) ||
        (p.vocabHighlight && p.vocabHighlight.toLowerCase().includes(q))
      );
    });
  }, [placeCatalog, placeCategory, placeDifficulty, placeSearch]);

  const selectedPlaces = useMemo(() => {
    const map = new Map(placeCatalog.map((p) => [p.id, p]));
    return selectedPlaceIds
      .map((id) => map.get(id))
      .filter((x): x is GuessPlaceEntry => Boolean(x));
  }, [placeCatalog, selectedPlaceIds]);

  const reservedFrames = (includeIntroFrame ? 1 : 0) + (includeOutroFrame ? 1 : 0);
  const maxAvailableFrames = Math.max(1, 8 - reservedFrames);
  const maxSelectablePlaces = includeRevealFrames
    ? Math.max(1, Math.floor(maxAvailableFrames / 2))
    : maxAvailableFrames;

  // Trim selectedPlaceIds whenever frame budget shrinks
  useEffect(() => {
    setSelectedPlaceIds((prev) =>
      prev.length > maxSelectablePlaces ? prev.slice(0, maxSelectablePlaces) : prev
    );
  }, [maxSelectablePlaces]);

  const predictedFrameCount = Math.min(
    8,
    selectedPlaces.length * (includeRevealFrames ? 2 : 1) +
      (selectedPlaces.length > 0 ? reservedFrames : 0)
  );

  const stories: StudioStoryFrame[] = useMemo(
    () =>
      activeItem.stories.length
        ? activeItem.stories
        : [
            {
              id: 'st-1',
              title: activeItem.title,
              kazakh: activeItem.slides[0]?.kazakh || 'Сәлем!',
              translit: activeItem.slides[0]?.translit || 'sah-LEM',
              english: activeItem.slides[0]?.english || activeItem.hook,
              body: activeItem.cta,
              stickerType: 'poll',
              stickerPrompt: 'Did you know this Kazakh phrase?',
              stickerOptions: ['Yes, I know it!', 'Saving to learn!'],
              correctOptionIndex: 0,
            },
          ],
    [activeItem.stories, activeItem.title, activeItem.slides, activeItem.hook, activeItem.cta]
  );
  const safeStoryIdx = Math.min(storyIdx, stories.length - 1);
  const activeStory = stories[safeStoryIdx];
  const activeLayout: StoryFrameLayout = activeStory.storyLayout || 'standard';

  useEffect(() => {
    setStoryIdx(0);
    setNotice('');
    setPlayModalOpen(false);
    setPlayAnswers({});
    setPlayRenderedUrls({});
  }, [activeItem.id]);

  // Render live 1080x1920 Story preview
  useEffect(() => {
    if (mode !== 'stories') return;
    let cancelled = false;
    void renderStoryToCanvas(activeItem, activeStory, safeStoryIdx, stories.length)
      .then((canvas) => {
        if (!cancelled) setStoryPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode, activeItem, activeStory, safeStoryIdx, stories.length]);

  // Render live 1080x1350 Quiz graphic preview
  useEffect(() => {
    if (mode !== 'quizzes') return;
    let cancelled = false;
    const quizSlide = {
      id: 'quiz-card',
      headline: `${activeItem.quizData.weeklyDayTag || 'Interactive'} · ${activeItem.quizData.category || 'Kazakh Quiz'}`,
      kazakh: activeItem.quizData.kazakhFocus || 'Керемет!',
      translit: `CEFR ${activeItem.quizData.difficulty || 'A1'} · ${activeItem.quizData.quizType.toUpperCase()}`,
      english: activeItem.quizData.question,
      body: activeItem.quizData.explanation,
    };
    void renderSlideToCanvas(
      { ...activeItem, designTheme: 'interactive_quiz' },
      quizSlide,
      0,
      1,
      'quiz'
    )
      .then((canvas) => {
        if (!cancelled) setQuizPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode, activeItem]);

  const openPlaySimulator = useCallback(() => {
    setPlayIdx(0);
    setPlayProgress(0);
    setPlayPaused(false);
    setPlayAnswers({});
    setPlayModalOpen(true);
  }, []);

  // Pre-render all story frames while Play Preview Simulator is open for instant tap-through
  useEffect(() => {
    if (!playModalOpen || mode !== 'stories') return;
    let cancelled = false;
    setPlayRendering(true);
    const renderAll = async () => {
      const rendered: Record<string, string> = {};
      for (let i = 0; i < stories.length; i++) {
        if (cancelled) return;
        try {
          const canvas = await renderStoryToCanvas(activeItem, stories[i], i, stories.length);
          if (cancelled) return;
          const url = canvas.toDataURL('image/png');
          rendered[String(i)] = url;
          setPlayRenderedUrls((prev) => ({ ...prev, [String(i)]: url }));
        } catch {
          // Keep going if a single frame fails
        }
      }
      if (!cancelled) {
        setPlayRenderedUrls(rendered);
        setPlayRendering(false);
      }
    };
    void renderAll();
    return () => {
      cancelled = true;
    };
  }, [playModalOpen, mode, activeItem, stories]);

  // Auto-advance timer for Play Preview Simulator
  useEffect(() => {
    if (!playModalOpen || playPaused || playRendering) return;
    const tickMs = 100;
    const step = (tickMs / STORY_AUTO_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setPlayProgress((prev) => {
        if (prev + step >= 100) {
          if (playIdx < stories.length - 1) {
            setPlayIdx((idx) => Math.min(stories.length - 1, idx + 1));
            return 0;
          }
          setPlayPaused(true);
          return 100;
        }
        return prev + step;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [playModalOpen, playPaused, playRendering, playIdx, stories.length]);

  // Keyboard shortcuts for Play Preview Simulator
  useEffect(() => {
    if (!playModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlayModalOpen(false);
      } else if (e.key === 'ArrowRight') {
        setPlayIdx((i) => Math.min(stories.length - 1, i + 1));
        setPlayProgress(0);
      } else if (e.key === 'ArrowLeft') {
        setPlayIdx((i) => Math.max(0, i - 1));
        setPlayProgress(0);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlayPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playModalOpen, stories.length]);

  const updateStory = (patch: Partial<StudioStoryFrame>) => {
    const next = stories.map((s, idx) => (idx === safeStoryIdx ? { ...s, ...patch } : s));
    onChangeDraft({ ...activeItem, stories: next });
  };

  const addStoryFrame = () => {
    if (stories.length >= 8) return;
    const nextFrame: StudioStoryFrame = {
      id: `st_${Date.now()}`,
      title: `Story ${stories.length + 1}: Quick Tip`,
      kazakh: 'Сізге көп рақмет!',
      translit: 'seez-GEH køp rahk-MET',
      english: 'Thank you very much! (Polite)',
      body: 'Practice this inside Qazaqsha’s Audio Player.',
      stickerType: 'question',
      stickerPrompt: 'What Kazakh word should we teach tomorrow?',
      stickerOptions: ['Type your reply'],
      correctOptionIndex: 0,
      storyLayout: 'standard',
      storyImageFit: guessImageFit,
      stickerRenderStyle: guessStickerStyle,
    };
    const next = [...stories, nextFrame];
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(next.length - 1);
  };

  const addIntroQuickFrame = () => {
    if (stories.length >= 8) {
      setNotice('Story series is already at the 8-frame limit. Delete a frame first.');
      return;
    }
    const intro = buildGuessIntroFrame(selectedPlaces.length > 0 ? selectedPlaces : placeCatalog.slice(0, 3));
    const next = [intro, ...stories];
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(0);
    setNotice('Inserted Intro Cover frame at position 1.');
  };

  const addOutroQuickFrame = () => {
    if (stories.length >= 8) {
      setNotice('Story series is already at the 8-frame limit. Delete a frame first.');
      return;
    }
    const outro = buildGuessOutroFrame(selectedPlaces.length > 0 ? selectedPlaces : placeCatalog.slice(0, 3));
    const next = [...stories, outro];
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(next.length - 1);
    setNotice('Added Score & Challenge Outro frame at the end.');
  };

  const duplicateStoryFrame = (idxToDup: number) => {
    if (stories.length >= 8) {
      setNotice('Maximum 8 Story frames reached.');
      return;
    }
    const source = stories[idxToDup];
    const copy: StudioStoryFrame = {
      ...source,
      id: `st_${Date.now()}_${idxToDup}`,
      title: `${source.title} (Copy)`,
      stickerOptions: [...(source.stickerOptions || [])],
    };
    const next = [...stories.slice(0, idxToDup + 1), copy, ...stories.slice(idxToDup + 1)];
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(idxToDup + 1);
    setNotice(`Duplicated Frame ${idxToDup + 1}.`);
  };

  const moveStoryFrame = (fromIdx: number, direction: -1 | 1) => {
    const toIdx = fromIdx + direction;
    if (toIdx < 0 || toIdx >= stories.length) return;
    const next = [...stories];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(toIdx);
  };

  const removeStoryFrame = (idxToRemove: number) => {
    if (stories.length <= 1) return;
    const next = stories.filter((_, idx) => idx !== idxToRemove);
    onChangeDraft({ ...activeItem, stories: next });
    setStoryIdx(Math.max(0, Math.min(safeStoryIdx, next.length - 1)));
  };

  const shuffleActiveStickerOptions = () => {
    const opts = activeStory.stickerOptions || [];
    if (opts.length < 2) return;
    const safeCorrect = Math.min(
      Math.max(0, activeStory.correctOptionIndex || 0),
      opts.length - 1
    );
    const correctLabel = opts[safeCorrect];
    const others = opts.filter((_, i) => i !== safeCorrect);
    // Rotate seed so each click produces a visibly different ordering when possible
    const shuffled = deterministicShuffleOptions(
      correctLabel,
      others,
      `${activeStory.id}-${Date.now()}`
    );
    if (shuffled.options.length === opts.length) {
      let nextOptions = shuffled.options;
      let nextCorrect = shuffled.correctIndex;
      if (nextOptions.every((v, i) => v === opts[i])) {
        // Guarantee a change if deterministic slot matched the current order
        const rotated = [...opts.slice(1), opts[0]];
        nextOptions = rotated;
        nextCorrect = (safeCorrect - 1 + opts.length) % opts.length;
      }
      updateStory({ stickerOptions: nextOptions, correctOptionIndex: nextCorrect });
      setNotice(
        `Shuffled options. Correct answer is now ${String.fromCharCode(65 + nextCorrect)}.`
      );
    }
  };

  const togglePlaceSelection = (id: string) => {
    if (selectedPlaceIds.includes(id)) {
      setSelectedPlaceIds((prev) => prev.filter((itemId) => itemId !== id));
      return;
    }
    if (selectedPlaceIds.length >= maxSelectablePlaces) {
      setNotice(
        `Limit reached: max ${maxSelectablePlaces} place${maxSelectablePlaces === 1 ? '' : 's'} with your current ${includeRevealFrames ? 'Reveal' : 'Guess-only'}${includeIntroFrame || includeOutroFrame ? ' + Intro/Outro' : ''} settings. Deselect one or turn off Reveal/Intro/Outro to add more.`
      );
      return;
    }
    setSelectedPlaceIds((prev) => [...prev, id]);
  };

  const getBuilderOptions = () => ({
    includeRevealFrames,
    stickerType: guessStickerType,
    storyImageFit: guessImageFit,
    stickerRenderStyle: guessStickerStyle,
    includeIntroFrame,
    includeOutroFrame,
  });

  const loadPresetPack = (packIds: string[], label: string) => {
    const catalogMap = new Map(placeCatalog.map((p) => [p.id, p]));
    const filtered = packIds.filter((id) => catalogMap.has(id)).slice(0, maxSelectablePlaces);
    const chosen = filtered.length > 0 ? filtered : placeCatalog.slice(0, maxSelectablePlaces).map((p) => p.id);
    setSelectedPlaceIds(chosen);
    // Preserve exact preset order instead of catalog order
    const entries = chosen
      .map((id) => catalogMap.get(id))
      .filter((p): p is GuessPlaceEntry => Boolean(p));
    if (entries.length > 0) {
      const frames = buildGuessThePlaceFrames(entries, getBuilderOptions());
      onChangeDraft({
        ...activeItem,
        stories: frames,
      });
      setStoryIdx(0);
      setNotice(`Loaded ${label} (${frames.length} Story frames).`);
    }
  };

  const loadSurpriseMix = () => {
    if (placeCatalog.length === 0) return;
    const pool =
      placeDifficulty === 'ALL'
        ? placeCatalog
        : placeCatalog.filter((p) => p.difficulty === placeDifficulty);
    const sourcePool = pool.length > 0 ? pool : placeCatalog;
    const shuffled = [...sourcePool].sort(() => Math.random() - 0.5);
    const targetCount = Math.min(3, maxSelectablePlaces);
    const picked: GuessPlaceEntry[] = [];
    const seenCategories = new Set<string>();
    for (const item of shuffled) {
      if (picked.length >= targetCount) break;
      if (!seenCategories.has(item.category)) {
        picked.push(item);
        seenCategories.add(item.category);
      }
    }
    for (const item of shuffled) {
      if (picked.length >= targetCount) break;
      if (!picked.some((p) => p.id === item.id)) picked.push(item);
    }
    setSelectedPlaceIds(picked.map((p) => p.id));
    const frames = buildGuessThePlaceFrames(picked, getBuilderOptions());
    onChangeDraft({ ...activeItem, stories: frames });
    setStoryIdx(0);
    setNotice(
      `Generated Surprise Guess the Place pack: ${picked.map((p) => p.title).join(', ')}.`
    );
  };

  const handleApplyGuessToCurrent = () => {
    if (selectedPlaces.length === 0) {
      setNotice('Select at least 1 place or brand asset below first.');
      return;
    }
    const frames = buildGuessThePlaceFrames(selectedPlaces, getBuilderOptions());
    onChangeDraft({
      ...activeItem,
      stories: frames,
    });
    setStoryIdx(0);
    setNotice(
      `Updated current draft with ${frames.length} Guess the Place frame${frames.length === 1 ? '' : 's'}.`
    );
  };

  const handleCreateNewGuessSeries = async () => {
    if (!onCreateStoryItem || selectedPlaces.length === 0) return;
    setCreatingSeries(true);
    setNotice('');
    try {
      const newItem = buildGuessThePlaceStoryItem(selectedPlaces, getBuilderOptions());
      await onCreateStoryItem(newItem);
      setStoryIdx(0);
      setNotice(`Created new saved Story Series "${newItem.title}" (${newItem.stories.length} frames).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to create Story Series.');
    } finally {
      setCreatingSeries(false);
    }
  };

  const handleDownloadStoryPng = async () => {
    setExporting(true);
    setNotice('');
    try {
      const canvas = await renderStoryToCanvas(
        activeItem,
        activeStory,
        safeStoryIdx,
        stories.length
      );
      const blob = await canvasToImageBlob(canvas, 'png');
      triggerBlobDownload(
        blob,
        `qazaqsha-${activeItem.id}-story-${safeStoryIdx + 1}-1080x1920.png`
      );
      setNotice(`Downloaded 1080×1920 PNG for Story Frame ${safeStoryIdx + 1}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Story export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadStoryZip = async () => {
    setExporting(true);
    setNotice('');
    try {
      await exportStorySeriesZip(activeItem, 'png');
      setNotice(`Downloaded ${stories.length}-frame Story Series (.ZIP) + interactive sticker guide.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Story ZIP export failed.');
    } finally {
      setExporting(false);
    }
  };

  const copyStickerSpec = async () => {
    const spec = [
      `Instagram Story Sticker Setup — Frame ${safeStoryIdx + 1}/${stories.length}`,
      activeStory.clueDifficulty ? `Difficulty: ${activeStory.clueDifficulty}` : '',
      `Type: ${activeStory.stickerType} (${activeStory.stickerRenderStyle === 'native_slot' ? 'Native IG Sticker Slot' : 'Printed Preview'})`,
      `Prompt: ${activeStory.stickerPrompt}`,
      'Options:',
      ...(activeStory.stickerOptions || []).map(
        (o, i) =>
          `${i + 1}. ${o}${activeStory.stickerType === 'quiz' && i === activeStory.correctOptionIndex ? ' [CORRECT]' : ''}`
      ),
      activeStory.vocabHighlight ? `Kazakh Word Breakdown: ${activeStory.vocabHighlight}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(spec);
      setCopiedSticker(true);
      window.setTimeout(() => setCopiedSticker(false), 2000);
    } catch {
      setNotice('Clipboard permission denied.');
    }
  };

  const copyFullSeriesGuide = async () => {
    const lines: string[] = [
      `QAZAQSHA INSTAGRAM STORY SERIES GUIDE`,
      `Title: ${activeItem.title}`,
      `Total Frames: ${stories.length}`,
      `Best Time: ${activeItem.bestTime || '19:00 Almaty Time'}`,
      '',
    ];
    stories.forEach((st, idx) => {
      lines.push(`--- FRAME ${idx + 1}: ${st.title}${st.clueDifficulty ? ` [${st.clueDifficulty}]` : ''} ---`);
      lines.push(`Layout: ${st.storyLayout || 'standard'} | Image Fit: ${st.storyImageFit || 'contain'} | Sticker Mode: ${st.stickerRenderStyle || 'printed'}`);
      if (st.kazakh) lines.push(`Kazakh: ${st.kazakh}${st.translit ? ` (${st.translit})` : ''}`);
      if (st.english) lines.push(`English: ${st.english}`);
      if (st.body) lines.push(`Text / Clue: ${st.body}`);
      if (st.vocabHighlight) lines.push(`Kazakh Word Breakdown: ${st.vocabHighlight}`);
      if (st.stickerType !== 'none') {
        lines.push(`Sticker (${st.stickerType.toUpperCase()}): ${st.stickerPrompt}`);
        (st.stickerOptions || []).forEach((opt, oi) => {
          const isAns =
            (st.stickerType === 'quiz' || st.storyLayout === 'visual_clue') &&
            oi === (st.correctOptionIndex || 0);
          lines.push(`  ${String.fromCharCode(65 + oi)}) ${opt}${isAns ? '  [CORRECT]' : ''}`);
        });
      }
      lines.push('');
    });
    if (activeItem.caption) {
      lines.push('--- COMPANION CAPTION ---');
      lines.push(activeItem.caption);
      lines.push('');
    }
    if (activeItem.hashtags?.trim()) {
      lines.push(`Hashtags: ${activeItem.hashtags.trim()}`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSeriesGuide(true);
      setNotice(`Copied full ${stories.length}-frame posting guide to clipboard.`);
      window.setTimeout(() => setCopiedSeriesGuide(false), 2200);
    } catch {
      setNotice('Clipboard permission denied.');
    }
  };

  const updateQuiz = (patch: Partial<StudioQuizSpec>) => {
    onChangeDraft({
      ...activeItem,
      quizData: {
        ...activeItem.quizData,
        ...patch,
      },
    });
  };

  const applyWeeklyQuizPreset = (presetIdx: number) => {
    const preset = WEEKLY_QUIZ_SERIES_PRESETS[presetIdx];
    if (!preset) return;
    onChangeDraft({
      ...activeItem,
      title: `${preset.seriesName}: ${preset.quiz.kazakhFocus}`,
      quizData: { ...preset.quiz },
      stories: [
        {
          id: `st_${Date.now()}`,
          title: preset.seriesName,
          kazakh: preset.quiz.kazakhFocus,
          translit: `${preset.weekday} Series`,
          english: preset.quiz.question,
          body: preset.quiz.explanation,
          stickerType: 'quiz',
          stickerPrompt: preset.storyStickerPrompt,
          stickerOptions: preset.quiz.options,
          correctOptionIndex: preset.quiz.correctIndex,
        },
        ...stories.slice(1),
      ],
    });
    setNotice(`Loaded ${preset.weekday} recurring quiz template.`);
  };

  const exportQuizCardPng = async () => {
    setExporting(true);
    setNotice('');
    try {
      const quizSlide = {
        id: 'quiz-card',
        headline: `${activeItem.quizData.weeklyDayTag || 'Interactive'} · ${activeItem.quizData.category || 'Kazakh Quiz'}`,
        kazakh: activeItem.quizData.kazakhFocus || 'Керемет!',
        translit: `CEFR ${activeItem.quizData.difficulty || 'A1'} · ${activeItem.quizData.quizType.toUpperCase()}`,
        english: activeItem.quizData.question,
        body: activeItem.quizData.explanation,
      };
      const canvas = await renderSlideToCanvas(
        { ...activeItem, designTheme: 'interactive_quiz' },
        quizSlide,
        0,
        1,
        'quiz'
      );
      const blob = await canvasToImageBlob(canvas, 'png');
      triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-quiz-1080x1350.png`);
      setNotice('Downloaded 1080×1350 Interactive Quiz graphic.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Quiz export failed.');
    } finally {
      setExporting(false);
    }
  };

  if (mode === 'stories') {
    return (
      <div className="space-y-6">
        {/* Brand Assets -> "Guess the Place" Story Series Generator */}
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="bg-[#FAF9F5] border-b border-[#E2DDD0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Compass className="w-4 h-4 text-[#9B7845] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  Guess the Place · Story Series Generator from Brand Assets
                </h3>
                <p className="text-xs text-slate-600">
                  Pick places or custom uploads from your Brand Asset Library to auto-build unobstructed 9:16 clue + quiz frames paired with Kazakh Answer Reveals.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuessBuilder((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-white hover:bg-[#F5F5F0] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {showGuessBuilder ? 'Hide Generator' : 'Open Place Generator'}
            </button>
          </div>

          {showGuessBuilder && (
            <div className="p-5 space-y-4">
              {/* Quick Theme Packs & Surprise Mix */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={loadSurpriseMix}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#E7D8BE]" />
                    <span>Surprise 3-Place Game</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadPresetPack(
                        ['place-baiterek', 'place-khan-shatyr', 'place-almaty-square'],
                        'Astana & Almaty Classics'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Astana &amp; Almaty Classics
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadPresetPack(
                        ['place-charyn', 'place-kolsai', 'place-boszhira'],
                        'Natural Wonders'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Natural Wonders
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadPresetPack(
                        ['place-yasawi', 'place-aisha-bibi', 'place-tamgaly'],
                        'UNESCO & Silk Road'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    UNESCO &amp; Silk Road
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadPresetPack(
                        ['place-sauran', 'place-aktau-lighthouse', 'place-altyn-emel-aktau'],
                        'Hard Mode Challenge'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Hard Mode Challenge
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={placeSearch}
                    onChange={(e) => setPlaceSearch(e.target.value)}
                    placeholder="Search places, regions..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-48"
                  />
                </div>
              </div>

              {/* AI Visual Place Recognition Status Bar (Ignores Arbitrary Filenames) */}
              {customAssets.some((a) => a.dataUrl.startsWith('data:image') && a.category !== 'logo') && (
                <div className="rounded-lg bg-[#FAF9F5] border border-[#E2DDD0] px-3.5 py-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-700">
                      <span className="font-bold text-[#173F35]">AI Visual Place Filter: </span>
                      <span className="tabular-nums">
                        {customAssetPartition.verifiedPlaces.length} verified upload
                        {customAssetPartition.verifiedPlaces.length === 1 ? '' : 's'}
                      </span>
                      {' · '}
                      <span className="tabular-nums">
                        {customAssetPartition.rejectedNonPlaces.length} non-place skipped
                      </span>
                      {customAssetPartition.unscannedAssets.length > 0 && (
                        <>
                          {' · '}
                          <span className="text-amber-700 font-semibold tabular-nums">
                            {customAssetPartition.unscannedAssets.length} pending scan
                          </span>
                        </>
                      )}
                      {scanStatusMsg && (
                        <span className="text-slate-500"> · {scanStatusMsg}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {customAssetPartition.rejectedNonPlaces.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowSkippedPanel((v) => !v)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          {showSkippedPanel
                            ? 'Hide Skipped'
                            : `View Skipped (${customAssetPartition.rejectedNonPlaces.length})`}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={scanningPlaces}
                        onClick={() =>
                          void runPlaceVisionScan(
                            customAssetPartition.unscannedAssets.length === 0
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <RefreshCw className={`w-3 h-3 ${scanningPlaces ? 'animate-spin' : ''}`} />
                        <span>
                          {scanningPlaces
                            ? 'Scanning Pixels...'
                            : customAssetPartition.unscannedAssets.length > 0
                              ? `Scan ${customAssetPartition.unscannedAssets.length} Upload(s)`
                              : 'Re-scan Uploads'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {showSkippedPanel && customAssetPartition.rejectedNonPlaces.length > 0 && (
                    <div className="pt-2 border-t border-[#E2DDD0] grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {customAssetPartition.rejectedNonPlaces.map(({ asset, scan }) => (
                        <div
                          key={asset.id}
                          className="flex items-start gap-2.5 rounded-lg bg-white border border-slate-200 p-2 text-[11px]"
                        >
                          <img
                            src={asset.dataUrl}
                            alt={asset.name}
                            className="w-11 h-11 rounded object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-800 truncate flex items-center gap-1">
                              <ShieldAlert className="w-3 h-3 text-amber-600 shrink-0" />
                              <span className="truncate">{asset.name}</span>
                            </div>
                            <div className="text-slate-500 line-clamp-2 mt-0.5">
                              {scan.rejectionReason || scan.visualSummary}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Category & Difficulty Filter Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {GUESS_CATEGORIES.map((cat) => {
                    const count =
                      cat.id === 'ALL'
                        ? placeCatalog.length
                        : placeCatalog.filter((p) => p.category === cat.id).length;
                    if (cat.id === 'Uploaded' && count === 0) return null;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPlaceCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums whitespace-nowrap shrink-0 ${
                          placeCategory === cat.id
                            ? 'bg-[#173F35] text-white border-[#173F35]'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {cat.label} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {DIFFICULTY_FILTERS.map((df) => (
                    <button
                      key={df.id}
                      type="button"
                      onClick={() => setPlaceDifficulty(df.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                        placeDifficulty === df.id
                          ? df.id === 'Hard'
                            ? 'bg-rose-700 text-white border-rose-700'
                            : df.id === 'Medium'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : df.id === 'Easy'
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {df.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual Brand Asset Picker Grid */}
              <div className="max-h-[300px] overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {filteredPlaces.map((place) => {
                  const orderIdx = selectedPlaceIds.indexOf(place.id);
                  const isSelected = orderIdx !== -1;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => togglePlaceSelection(place.id)}
                      title={
                        place.isCustom
                          ? `Visually detected: ${place.title} (${place.confidence || 'verified'} confidence)`
                          : `${place.title} · ${place.difficulty}${place.vocabHighlight ? ` · ${place.vocabHighlight}` : ''}`
                      }
                      className={`group text-left rounded-lg border overflow-hidden transition-colors cursor-pointer flex flex-col ${
                        isSelected
                          ? 'border-[#173F35] ring-2 ring-[#9B7845]/50 bg-[#FAF9F5]'
                          : 'border-slate-200 bg-white hover:border-[#9B7845]'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-[#0E241E] relative overflow-hidden flex items-center justify-center">
                        {place.previewUrl ? (
                          <img
                            src={place.previewUrl}
                            alt={place.title}
                            loading="lazy"
                            className="w-full h-full object-contain p-1"
                          />
                        ) : null}
                        <span
                          className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wide ${DIFFICULTY_BADGE_CLASSES[place.difficulty]}`}
                        >
                          {place.difficulty}
                        </span>
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-[#173F35] text-[#E7D8BE] border border-[#9B7845] text-xs font-bold flex items-center justify-center tabular-nums">
                            {orderIdx + 1}
                          </span>
                        )}
                      </div>
                      <div className="p-2 space-y-0.5">
                        <div className="text-[11px] font-bold text-[#173F35] truncate">
                          {place.title}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {place.kazakh !== place.title ? `${place.kazakh} · ` : ''}
                          {place.isCustom ? `AI Verified · ${place.region}` : place.region}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredPlaces.length === 0 && (
                  <div className="col-span-full py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                    No places match the current category, difficulty, or search filter.
                  </div>
                )}
              </div>

              {/* Action Controls Bar */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={includeRevealFrames}
                      onChange={(e) => setIncludeRevealFrames(e.target.checked)}
                      className="accent-[#173F35] cursor-pointer"
                    />
                    <span>Answer Reveals</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={includeIntroFrame}
                      onChange={(e) => setIncludeIntroFrame(e.target.checked)}
                      className="accent-[#173F35] cursor-pointer"
                    />
                    <span>Intro Cover</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={includeOutroFrame}
                      onChange={(e) => setIncludeOutroFrame(e.target.checked)}
                      className="accent-[#173F35] cursor-pointer"
                    />
                    <span>Score Outro</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 font-medium">
                    <span>Sticker:</span>
                    <select
                      value={guessStickerType}
                      onChange={(e) => setGuessStickerType(e.target.value as 'quiz' | 'poll')}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-semibold text-[#173F35]"
                    >
                      <option value="quiz">Quiz (A/B/C/D)</option>
                      <option value="poll">Poll (2 Options)</option>
                    </select>
                  </label>

                  <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setGuessImageFit('contain')}
                      className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                        guessImageFit === 'contain'
                          ? 'bg-[#173F35] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Fit · No Crop
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuessImageFit('cover')}
                      className={`px-2.5 py-1 cursor-pointer border-l border-slate-300 whitespace-nowrap ${
                        guessImageFit === 'cover'
                          ? 'bg-[#173F35] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Fill · Crop
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setGuessStickerStyle('printed')}
                      className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                        guessStickerStyle === 'printed'
                          ? 'bg-[#173F35] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Printed Options
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuessStickerStyle('native_slot')}
                      className={`px-2.5 py-1 cursor-pointer border-l border-slate-300 whitespace-nowrap ${
                        guessStickerStyle === 'native_slot'
                          ? 'bg-[#173F35] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Native IG Slot
                    </button>
                  </div>

                  <span className="text-[11px] font-semibold text-[#9B7845] tabular-nums ml-auto">
                    {selectedPlaces.length}/{maxSelectablePlaces} places · builds {predictedFrameCount}/8 frames
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={selectedPlaces.length === 0}
                    onClick={handleApplyGuessToCurrent}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#173F35] bg-white hover:bg-[#F5F5F0] text-[#173F35] text-xs font-semibold cursor-pointer disabled:opacity-45 whitespace-nowrap"
                  >
                    <span>Load into Current Story</span>
                  </button>
                  {onCreateStoryItem && (
                    <button
                      type="button"
                      disabled={selectedPlaces.length === 0 || creatingSeries || saving}
                      onClick={() => void handleCreateNewGuessSeries()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer disabled:opacity-45 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#E7D8BE]" />
                      <span>
                        {creatingSeries ? 'Creating Series...' : 'Create & Save New Story Series'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Preview + Editor Grid */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Sticky Story Preview (1080x1920) */}
          <div className="lg:col-span-5 lg:sticky lg:top-4 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
                <Tv className="w-4 h-4 text-[#9B7845]" />
                <span>1080×1920 Story Preview</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={openPlaySimulator}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#173F35] hover:bg-[#1E5144] text-white border border-[#9B7845] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  title="Test this Story series as an interactive tap-through Instagram Story"
                >
                  <Play className="w-3 h-3 text-[#E7D8BE]" />
                  <span>Play Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    showSafeZone
                      ? 'bg-[#173F35] text-white border-[#173F35]'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                  title="Toggle Instagram 9:16 top/bottom safe-zone overlay"
                >
                  <Eye className="w-3 h-3" />
                  <span>Safe Zone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  title="Expand fullscreen Story preview"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Expand</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex flex-col items-center gap-3">
              {storyPreviewUrl ? (
                <div className="relative inline-block">
                  <img
                    src={storyPreviewUrl}
                    alt={activeStory.title}
                    className="max-h-[540px] w-auto rounded-2xl border border-slate-300 shadow-xs"
                  />
                  {showSafeZone && (
                    <div className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden flex flex-col justify-between">
                      <div className="h-[14%] bg-amber-500/20 border-b border-dashed border-amber-300 flex items-end justify-center pb-1">
                        <span className="text-[10px] font-bold text-amber-950 bg-amber-100/90 px-1.5 py-0.5 rounded">
                          IG Profile &amp; Progress Safe Area
                        </span>
                      </div>
                      <div className="h-[22%] bg-amber-500/20 border-t border-dashed border-amber-300 flex items-start justify-center pt-1">
                        <span className="text-[10px] font-bold text-amber-950 bg-amber-100/90 px-1.5 py-0.5 rounded">
                          Bottom Reply / Sticker Safe Area
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-[480px] flex items-center justify-center text-xs text-slate-500">
                  Rendering 1080×1920 Story...
                </div>
              )}

              {stories.length > 1 && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={safeStoryIdx === 0}
                    onClick={() => setStoryIdx((i) => Math.max(0, i - 1))}
                    className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Previous Story frame"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 text-[#173F35]" />
                  </button>
                  <span className="text-[11px] font-semibold text-[#173F35] tabular-nums">
                    {activeLayout === 'visual_clue'
                      ? 'Guess the Place'
                      : activeLayout === 'reveal_spotlight'
                        ? 'Answer Reveal'
                        : 'Teaching Card'}{' '}
                    · {safeStoryIdx + 1}/{stories.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeStoryIdx >= stories.length - 1}
                    onClick={() => setStoryIdx((i) => Math.min(stories.length - 1, i + 1))}
                    className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Next Story frame"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-[#173F35]" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadStoryPng()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>Export Story PNG</span>
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadStoryZip()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5F5F0] hover:bg-[#ECEAE0] text-[#173F35] border border-[#E2DDD0] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Series ({stories.length} ZIP)</span>
              </button>
              <button
                type="button"
                onClick={() => void copyStickerSpec()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {copiedSticker ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSticker ? 'Sticker Copied' : 'Copy Sticker'}</span>
              </button>
              <button
                type="button"
                onClick={() => void copyFullSeriesGuide()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {copiedSeriesGuide ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSeriesGuide ? 'Full Guide Copied' : 'Copy Full Series Guide'}</span>
              </button>
            </div>
            {notice && <div className="text-xs font-semibold text-emerald-700">{notice}</div>}
          </div>

          {/* Right Story Series Builder */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  Instagram Story Series Builder (Safe-Zone Aware)
                </h3>
                <p className="text-xs text-slate-500">
                  Design up to 8 Story frames using Teaching Cards, Guess the Place showcases, or Answer Reveals.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void onSaveDraft(activeItem, `Updated ${stories.length}-frame Story series`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>{saving ? 'Saving...' : 'Save Stories'}</span>
              </button>
            </div>

            {/* Story Frame Tabs & Management Bar */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {stories.map((st, idx) => (
                  <button
                    key={st.id || idx}
                    type="button"
                    onClick={() => setStoryIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums whitespace-nowrap ${
                      idx === safeStoryIdx
                        ? 'bg-[#173F35] text-white border-[#173F35]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Frame {idx + 1}
                    {st.storyLayout === 'visual_clue'
                      ? ' · Guess'
                      : st.storyLayout === 'reveal_spotlight'
                        ? ' · Reveal'
                        : ''}
                  </button>
                ))}
                {stories.length < 8 && (
                  <button
                    type="button"
                    onClick={addStoryFrame}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#9B7845] text-[#9B7845] text-xs font-semibold hover:bg-[#F5F5F0] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Frame</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  disabled={safeStoryIdx === 0}
                  onClick={() => moveStoryFrame(safeStoryIdx, -1)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Move Left</span>
                </button>
                <button
                  type="button"
                  disabled={safeStoryIdx >= stories.length - 1}
                  onClick={() => moveStoryFrame(safeStoryIdx, 1)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>Move Right</span>
                </button>
                <button
                  type="button"
                  disabled={stories.length >= 8}
                  onClick={() => duplicateStoryFrame(safeStoryIdx)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <CopyPlus className="w-3 h-3" />
                  <span>Duplicate</span>
                </button>
                {stories.length < 8 && (
                  <>
                    <button
                      type="button"
                      onClick={addIntroQuickFrame}
                      className="px-2 py-1 rounded-md border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      + Intro
                    </button>
                    <button
                      type="button"
                      onClick={addOutroQuickFrame}
                      className="px-2 py-1 rounded-md border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      + Outro
                    </button>
                  </>
                )}
                {stories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStoryFrame(safeStoryIdx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-700 font-semibold cursor-pointer ml-auto whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete Frame</span>
                  </button>
                )}
              </div>
            </div>

            {/* Story Frame Layout Style Selector */}
            <div className="rounded-xl bg-[#FAF9F5] border border-[#E2DDD0] p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#173F35]">Frame Visual Layout</div>
              <div className="grid sm:grid-cols-3 gap-2">
                {STORY_LAYOUT_MODES.map((m) => {
                  const active = activeLayout === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateStory({
                          storyLayout: m.id,
                          ...(m.id === 'visual_clue'
                            ? { cardOpacity: 0, overlayOpacity: 0.56 }
                            : m.id === 'reveal_spotlight'
                              ? { cardOpacity: 0.96, overlayOpacity: 0.62 }
                              : {}),
                        })
                      }
                      className={`text-left p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-white text-[#173F35] border-slate-200 hover:border-[#9B7845]'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.label}</div>
                      <div className={`text-[10px] mt-0.5 ${active ? 'text-[#DCE7E0]' : 'text-slate-500'}`}>
                        {m.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">
                  {activeLayout === 'reveal_spotlight'
                    ? 'Reveal Header (Region / Label)'
                    : 'Frame Header Title'}
                </span>
                <input
                  type="text"
                  value={activeStory.title}
                  onChange={(e) => updateStory({ title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Brand Asset / Backdrop</span>
                <select
                  value={activeStory.backgroundImageUrl || ''}
                  onChange={(e) => updateStory({ backgroundImageUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="">Forest Green &amp; Gold Gradient</option>
                  <optgroup label="Photography Backdrops">
                    <option value={STUDIO_MEDIA_URLS.heroLandscape}>Kazakhstan Landscape</option>
                    <option value={STUDIO_MEDIA_URLS.teaHospitality}>Kazakh Tea Hospitality</option>
                    <option value={STUDIO_MEDIA_URLS.steppeHeritage}>Steppe Horizon</option>
                    <option value={STUDIO_MEDIA_URLS.greenBazaar}>Green Bazaar</option>
                    <option value={STUDIO_MEDIA_URLS.cityAlmaty}>Almaty Streetscape</option>
                  </optgroup>
                  {customAssets.filter((a) => a.dataUrl.startsWith('data:image')).length > 0 && (
                    <optgroup label="Custom Uploaded Assets">
                      {customAssets
                        .filter((a) => a.dataUrl.startsWith('data:image'))
                        .map((a) => (
                          <option key={a.id} value={`asset://${a.id}`}>
                            Custom: {a.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Qazaqsha Brand Asset Library">
                    {BUILTIN_BRAND_ASSETS.filter(
                      (a) =>
                        !hiddenBuiltinIds.includes(a.id) &&
                        a.mimeType.startsWith('image/') &&
                        a.category !== 'logo'
                    ).map((a) => (
                      <option key={a.id} value={`asset://${a.id}`}>
                        {a.folder}: {a.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">
                  {activeLayout === 'visual_clue'
                    ? 'Clue Prompt Header (Kazakh)'
                    : activeLayout === 'reveal_spotlight'
                      ? 'Revealed Place Name (Kazakh)'
                      : 'Kazakh Phrase'}
                </span>
                <input
                  type="text"
                  value={activeStory.kazakh}
                  onChange={(e) => updateStory({ kazakh: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-[#173F35]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Pronunciation Guide</span>
                <input
                  type="text"
                  value={activeStory.translit}
                  onChange={(e) => updateStory({ translit: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-data"
                />
              </label>
              <label className="space-y-1 block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">
                  {activeLayout === 'reveal_spotlight'
                    ? 'Revealed Place Name (English)'
                    : 'English Prompt / Meaning'}
                </span>
                <input
                  type="text"
                  value={activeStory.english}
                  onChange={(e) => updateStory({ english: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">
                  {activeLayout === 'visual_clue'
                    ? 'Visual Clue Hint (shown above artwork — keep spoiler-free)'
                    : activeLayout === 'reveal_spotlight'
                      ? 'Cultural & Linguistic Reveal Fact'
                      : 'Teaching Note / Context'}
                </span>
                <textarea
                  rows={2}
                  value={activeStory.body}
                  onChange={(e) => updateStory({ body: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">
                  Kazakh Word Breakdown (optional — shown on Reveal &amp; Teaching cards)
                </span>
                <input
                  type="text"
                  value={activeStory.vocabHighlight || ''}
                  onChange={(e) => updateStory({ vocabHighlight: e.target.value })}
                  placeholder="e.g., шат (joyful) · шатыр (tent/roof)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Artwork Fit Mode</span>
                <select
                  value={activeStory.storyImageFit || 'contain'}
                  onChange={(e) =>
                    updateStory({ storyImageFit: e.target.value as 'contain' | 'cover' })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="contain">Fit · No Crop (Museum Frame)</option>
                  <option value="cover">Fill · Edge-to-Edge Crop</option>
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Difficulty Badge</span>
                <select
                  value={activeStory.clueDifficulty || ''}
                  onChange={(e) =>
                    updateStory({
                      clueDifficulty: e.target.value
                        ? (e.target.value as GuessDifficulty)
                        : undefined,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="">None (Hidden)</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </label>

              {activeLayout === 'standard' && (
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-slate-700">
                    Story Card Opacity ({Math.round((typeof activeStory.cardOpacity === 'number' ? activeStory.cardOpacity : 0.96) * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={typeof activeStory.cardOpacity === 'number' ? activeStory.cardOpacity : 0.96}
                    onChange={(e) => updateStory({ cardOpacity: Number(e.target.value) })}
                    className="w-full accent-[#173F35] cursor-pointer"
                  />
                </label>
              )}
              <label className={`space-y-1 block ${activeLayout === 'standard' ? '' : 'sm:col-span-2'}`}>
                <span className="text-xs font-semibold text-slate-700">
                  Ambient Backdrop Dimming ({Math.round((typeof activeStory.overlayOpacity === 'number' ? activeStory.overlayOpacity : 0.65) * 100)}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.05}
                  value={typeof activeStory.overlayOpacity === 'number' ? activeStory.overlayOpacity : 0.65}
                  onChange={(e) => updateStory({ overlayOpacity: Number(e.target.value) })}
                  className="w-full accent-[#173F35] cursor-pointer"
                />
              </label>
            </div>

            {/* Interactive Sticker Controls */}
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#173F35]">Interactive Instagram Sticker Zone</div>
                <select
                  value={activeStory.stickerRenderStyle || 'printed'}
                  onChange={(e) =>
                    updateStory({
                      stickerRenderStyle: e.target.value as 'printed' | 'native_slot',
                    })
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold bg-white text-[#173F35]"
                  title="Choose between printed options preview or a clean drop-zone for real Instagram stickers"
                >
                  <option value="printed">Render: Printed Options</option>
                  <option value="native_slot">Render: Native IG Sticker Slot</option>
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-slate-700">Sticker Template Type</span>
                  <select
                    value={activeStory.stickerType}
                    onChange={(e) =>
                      updateStory({ stickerType: e.target.value as StoryStickerType })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    {STICKER_TYPES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-slate-700">Sticker Prompt / Question</span>
                  <input
                    type="text"
                    value={activeStory.stickerPrompt}
                    onChange={(e) => updateStory({ stickerPrompt: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </label>
              </div>

              {activeStory.stickerType !== 'none' && (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Interactive Options ({(activeStory.stickerOptions || []).length}/4)
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(activeStory.stickerOptions?.length || 0) >= 2 && (
                        <button
                          type="button"
                          onClick={shuffleActiveStickerOptions}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D0C0] bg-[#FAF9F5] hover:bg-[#F0ECE1] text-[#173F35] text-[11px] font-semibold cursor-pointer"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Shuffle Options</span>
                        </button>
                      )}
                      {(activeStory.stickerOptions?.length || 0) < 4 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateStory({
                              stickerOptions: [
                                ...(activeStory.stickerOptions || []),
                                `Option ${(activeStory.stickerOptions?.length || 0) + 1}`,
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#173F35] text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Option</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2">
                    {(activeStory.stickerOptions || []).map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <span className="w-5 text-[11px] font-bold text-[#9B7845] tabular-nums shrink-0">
                          {String.fromCharCode(65 + idx)})
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...(activeStory.stickerOptions || [])];
                            nextOpts[idx] = e.target.value;
                            updateStory({ stickerOptions: nextOpts });
                          }}
                          className="flex-1 min-w-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        />
                        {(activeStory.stickerOptions?.length || 0) > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpts = (activeStory.stickerOptions || []).filter(
                                (_, i) => i !== idx
                              );
                              updateStory({
                                stickerOptions: nextOpts,
                                correctOptionIndex: Math.min(
                                  activeStory.correctOptionIndex || 0,
                                  Math.max(0, nextOpts.length - 1)
                                ),
                              });
                            }}
                            aria-label={`Remove option ${idx + 1}`}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {activeStory.stickerType === 'quiz' && (activeStory.stickerOptions?.length || 0) > 0 && (
                    <label className="space-y-1 block max-w-xs">
                      <span className="text-xs font-semibold text-slate-700">Correct Answer</span>
                      <select
                        value={Math.min(
                          activeStory.correctOptionIndex || 0,
                          Math.max(0, (activeStory.stickerOptions?.length || 1) - 1)
                        )}
                        onChange={(e) => updateStory({ correctOptionIndex: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                      >
                        {(activeStory.stickerOptions || []).map((opt, idx) => (
                          <option key={idx} value={idx}>
                            {String.fromCharCode(65 + idx)}) {opt.slice(0, 28)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fullscreen 9:16 Story Preview Modal */}
        {fullscreenOpen && storyPreviewUrl && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setFullscreenOpen(false)}
          >
            <div
              className="relative max-w-lg w-full rounded-2xl bg-[#173F35] border border-[#9B7845] p-4 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between text-white text-xs">
                <span className="font-bold">
                  Story Frame {safeStoryIdx + 1} / {stories.length} · 1080 × 1920 (9:16)
                </span>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Close fullscreen Story preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="rounded-xl bg-black/30 p-3 flex justify-center">
                <img
                  src={storyPreviewUrl}
                  alt={activeStory.title}
                  className="max-h-[78vh] w-auto object-contain rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {/* Interactive Tap-Through Story Play Preview Simulator */}
        {playModalOpen && (() => {
          const safePlayIdx = Math.min(playIdx, stories.length - 1);
          const curFrame = stories[safePlayIdx];
          const curUrl = playRenderedUrls[String(safePlayIdx)] || storyPreviewUrl;
          const isQuizFrame =
            (curFrame.stickerType === 'quiz' || curFrame.storyLayout === 'visual_clue') &&
            (curFrame.stickerOptions?.length || 0) >= 2;
          const chosenOpt = playAnswers[safePlayIdx];
          const correctOpt = Math.min(
            Math.max(0, curFrame.correctOptionIndex || 0),
            Math.max(0, (curFrame.stickerOptions?.length || 1) - 1)
          );
          const quizFrameIndices = stories
            .map((st, idx) =>
              (st.stickerType === 'quiz' || st.storyLayout === 'visual_clue') &&
              (st.stickerOptions?.length || 0) >= 2
                ? idx
                : -1
            )
            .filter((idx) => idx >= 0);
          const correctCount = quizFrameIndices.filter((idx) => {
            const ans = playAnswers[idx];
            if (ans === undefined) return false;
            const st = stories[idx];
            const cor = Math.min(
              Math.max(0, st.correctOptionIndex || 0),
              Math.max(0, (st.stickerOptions?.length || 1) - 1)
            );
            return ans === cor;
          }).length;
          const nextIsReveal = stories[safePlayIdx + 1]?.storyLayout === 'reveal_spotlight';

          return (
            <div
              className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setPlayModalOpen(false)}
            >
              <div
                className="w-full max-w-4xl rounded-2xl bg-[#0F2620] border border-[#9B7845] p-4 shadow-2xl grid md:grid-cols-12 gap-5 items-center"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Phone 9:16 Stage */}
                <div className="md:col-span-6 flex flex-col items-center">
                  <div className="relative w-full max-w-[330px] aspect-[9/16] rounded-[28px] overflow-hidden bg-black border-2 border-[#9B7845]/70 shadow-xl select-none">
                    {curUrl ? (
                      <img
                        src={curUrl}
                        alt={curFrame.title}
                        className="w-full h-full object-contain bg-[#0E241E]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#DCE7E0]">
                        Rendering Story frame...
                      </div>
                    )}

                    {/* Segmented IG Progress Bars */}
                    <div className="absolute top-2.5 inset-x-3 flex gap-1 z-20 pointer-events-none">
                      {stories.map((_, i) => (
                        <div key={i} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                          <div
                            className="h-full bg-[#E7D8BE] transition-[width] duration-100 ease-linear"
                            style={{
                              width:
                                i < safePlayIdx
                                  ? '100%'
                                  : i === safePlayIdx
                                    ? `${playProgress}%`
                                    : '0%',
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Top Controls Overlay */}
                    <div className="absolute top-5 inset-x-3 flex items-center justify-between z-20">
                      <span className="text-[10px] font-bold text-white bg-black/45 px-2 py-0.5 rounded-md tabular-nums">
                        {safePlayIdx + 1} / {stories.length}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPlayPaused((p) => !p)}
                          className="p-1.5 rounded-md bg-black/50 hover:bg-black/75 text-white cursor-pointer"
                          aria-label={playPaused ? 'Resume Story' : 'Pause Story'}
                        >
                          {playPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPlayIdx(0);
                            setPlayProgress(0);
                            setPlayPaused(false);
                            setPlayAnswers({});
                          }}
                          className="p-1.5 rounded-md bg-black/50 hover:bg-black/75 text-white cursor-pointer"
                          aria-label="Restart Story preview"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Tap Left / Right Navigation Zones */}
                    <button
                      type="button"
                      onClick={() => {
                        setPlayIdx((i) => Math.max(0, i - 1));
                        setPlayProgress(0);
                      }}
                      aria-label="Previous Story frame"
                      className="absolute inset-y-12 left-0 w-[32%] z-10 cursor-pointer bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPlayIdx((i) => Math.min(stories.length - 1, i + 1));
                        setPlayProgress(0);
                      }}
                      aria-label="Next Story frame"
                      className="absolute inset-y-12 right-0 w-[32%] z-10 cursor-pointer bg-transparent"
                    />
                  </div>
                </div>

                {/* Interactive Tester & Scoreboard Sidebar */}
                <div className="md:col-span-6 space-y-4 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#E7D8BE]">
                        Interactive Story Simulator
                      </div>
                      <h4 className="text-base font-bold mt-0.5">{curFrame.title}</h4>
                      <p className="text-xs text-[#DCE7E0]/85 mt-0.5">
                        Tap the left/right edges of the phone, or use arrow keys + Space to pause.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlayModalOpen(false)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                      aria-label="Close Play Preview"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {quizFrameIndices.length > 0 && (
                    <div className="rounded-xl bg-white/8 border border-white/15 px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <span className="text-[#DCE7E0]">Live Playtest Score</span>
                      <span className="font-bold text-[#E7D8BE] tabular-nums">
                        {correctCount} / {quizFrameIndices.length} correct
                      </span>
                    </div>
                  )}

                  {curFrame.stickerType !== 'none' && (curFrame.stickerOptions?.length || 0) > 0 && (
                    <div className="rounded-xl bg-white/8 border border-[#9B7845]/50 p-4 space-y-2.5">
                      <div className="text-xs font-bold text-[#E7D8BE]">
                        {curFrame.stickerPrompt}
                      </div>
                      <div className="space-y-1.5">
                        {(curFrame.stickerOptions || []).map((opt, oi) => {
                          const picked = chosenOpt === oi;
                          const isCorrect = isQuizFrame && oi === correctOpt;
                          const showFeedback = chosenOpt !== undefined;
                          let btnClass =
                            'bg-white/10 hover:bg-white/20 border-white/20 text-white';
                          if (showFeedback && isQuizFrame) {
                            if (isCorrect) {
                              btnClass =
                                'bg-emerald-600/85 border-emerald-300 text-white';
                            } else if (picked) {
                              btnClass = 'bg-rose-700/85 border-rose-300 text-white';
                            } else {
                              btnClass = 'bg-white/5 border-white/10 text-white/60';
                            }
                          } else if (picked) {
                            btnClass = 'bg-[#9B7845] border-[#E7D8BE] text-white';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => {
                                setPlayAnswers((prev) => ({ ...prev, [safePlayIdx]: oi }));
                                setPlayPaused(true);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${btnClass}`}
                            >
                              <span>
                                {String.fromCharCode(65 + oi)}) {opt}
                              </span>
                              {showFeedback && isQuizFrame && isCorrect && (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {chosenOpt !== undefined && isQuizFrame && (
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span
                            className={
                              chosenOpt === correctOpt
                                ? 'text-emerald-300 font-bold'
                                : 'text-amber-300 font-bold'
                            }
                          >
                            {chosenOpt === correctOpt
                              ? 'Жарайсың! Correct answer.'
                              : 'Close! Check the highlighted answer.'}
                          </span>
                          {nextIsReveal && (
                            <button
                              type="button"
                              onClick={() => {
                                setPlayIdx((i) => Math.min(stories.length - 1, i + 1));
                                setPlayProgress(0);
                                setPlayPaused(false);
                              }}
                              className="px-2.5 py-1 rounded-md bg-[#E7D8BE] text-[#173F35] text-[11px] font-bold cursor-pointer"
                            >
                              Jump to Reveal →
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {curFrame.vocabHighlight && (
                    <div className="rounded-xl bg-[#173F35] border border-[#9B7845]/60 px-3.5 py-2.5 text-xs">
                      <span className="font-bold text-[#E7D8BE]">Kazakh Word Breakdown: </span>
                      <span className="text-[#DCE7E0]">{curFrame.vocabHighlight}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={safePlayIdx === 0}
                      onClick={() => {
                        setPlayIdx((i) => Math.max(0, i - 1));
                        setPlayProgress(0);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer disabled:opacity-35"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={safePlayIdx >= stories.length - 1}
                      onClick={() => {
                        setPlayIdx((i) => Math.min(stories.length - 1, i + 1));
                        setPlayProgress(0);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#9B7845] hover:bg-[#b08a52] text-white text-xs font-semibold cursor-pointer disabled:opacity-35"
                    >
                      <span>Next Frame</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // Interactive Polls & Quizzes Mode
  const q = activeItem.quizData;
  return (
    <div className="space-y-6">
      {/* Monday–Sunday Recurring Weekly Quiz Launcher */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#173F35]">
              Recurring Weekly Interactive Series (Monday–Sunday)
            </h3>
            <p className="text-xs text-slate-500">
              Click any day of the week to load a ready-made Kazakh challenge into your Quiz &amp; Story editor.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#9B7845]">{q.weeklyDayTag} Active</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2">
          {WEEKLY_QUIZ_SERIES_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyWeeklyQuizPreset(idx)}
              className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                q.weeklyDayTag === preset.weekday
                  ? 'bg-[#173F35] text-white border-[#173F35]'
                  : 'bg-[#F5F5F0] text-[#173F35] border-[#E2DDD0] hover:bg-[#ECE8DB]'
              }`}
            >
              <div className="text-[11px] font-bold opacity-80">{preset.weekday}</div>
              <div className="text-xs font-bold mt-0.5 truncate">{preset.quiz.kazakhFocus}</div>
              <div className="text-[10px] opacity-75 truncate">{preset.quiz.category}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Quiz Graphic Preview */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
            <HelpCircle className="w-4 h-4 text-[#9B7845]" />
            <span>1080×1350 Quiz Feed Card Preview</span>
          </div>

          <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 flex justify-center">
            {quizPreviewUrl ? (
              <img
                src={quizPreviewUrl}
                alt={q.question}
                className="max-h-[470px] w-auto rounded-lg border border-slate-200 shadow-xs"
              />
            ) : (
              <div className="h-[360px] flex items-center justify-center text-xs text-slate-500">
                Rendering Quiz Board...
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void exportQuizCardPng()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>Download Quiz Graphic (1080×1350 PNG)</span>
          </button>
          {notice && <div className="text-xs font-semibold text-emerald-700">{notice}</div>}
        </div>

        {/* Quiz Editor */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <h3 className="text-sm font-bold text-[#173F35]">
              Edit Interactive Poll / Quiz Details
            </h3>
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveDraft(activeItem, `Updated ${q.weeklyDayTag} quiz`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
              <span>{saving ? 'Saving...' : 'Save Quiz'}</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Quiz Format</span>
              <select
                value={q.quizType}
                onChange={(e) =>
                  updateQuiz({ quizType: e.target.value as StudioQuizSpec['quizType'] })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="mcq">Multiple Choice</option>
                <option value="true_false">True / False</option>
                <option value="translation">Translation Challenge</option>
                <option value="pronunciation">Pronunciation Test</option>
                <option value="culture">Cultural Fact Quiz</option>
                <option value="poll">Community Poll</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Difficulty Level</span>
              <select
                value={q.difficulty}
                onChange={(e) => updateQuiz({ difficulty: e.target.value as LevelCode })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {(['A1', 'A2', 'B1', 'B2', 'C1'] as LevelCode[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    CEFR {lvl}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Category Tag</span>
              <input
                type="text"
                value={q.category}
                onChange={(e) => updateQuiz({ category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Kazakh Focus Phrase</span>
              <input
                type="text"
                value={q.kazakhFocus}
                onChange={(e) => updateQuiz({ kazakhFocus: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-[#173F35]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-slate-700">Correct Answer Option</span>
              <select
                value={q.correctIndex}
                onChange={(e) => updateQuiz({ correctIndex: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {(q.options || []).map((opt, idx) => (
                  <option key={idx} value={idx}>
                    Option {String.fromCharCode(65 + idx)}: {opt.slice(0, 32)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Quiz Question</span>
            <input
              type="text"
              value={q.question}
              onChange={(e) => updateQuiz({ question: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">Answer Options</span>
            {(q.options || []).map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-6 text-xs font-bold text-[#9B7845] tabular-nums">
                  {String.fromCharCode(65 + idx)})
                </span>
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const nextOpts = [...q.options];
                    nextOpts[idx] = e.target.value;
                    updateQuiz({ options: nextOpts });
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>

          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">
              Linguistic Explanation (shown in Answer Reveal slide / comment)
            </span>
            <textarea
              rows={3}
              value={q.explanation}
              onChange={(e) => updateQuiz({ explanation: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
