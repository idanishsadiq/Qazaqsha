import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  Captions,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Film,
  FlipHorizontal,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Maximize2,
  Mic,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  ANIMATION_MOTION_PRESETS,
  BUILTIN_BRAND_ASSETS,
  REEL_CATEGORIES,
} from '../../data/socialStudioData';
import type {
  AnimationMotionPreset,
  ReelAudioBedPreset,
  ReelCommentaryTone,
  ReelSceneLayout,
  ReelSubtitlePosition,
  ReelSubtitleScale,
  ReelSubtitleStyle,
  ReelThemeId,
  ReelTtsMode,
  ReelTtsVoice,
  SocialStudioAsset,
  SocialStudioItem,
  StudioAnimationConfig,
  StudioReelScene,
} from '../../types';
import {
  COMMENTARY_TONE_PRESETS,
  KAZAKH_SPECIAL_LETTERS,
  REEL_AUDIO_BED_PRESETS,
  REEL_SUBTITLE_STYLES,
  REEL_TTS_MODES,
  REEL_TTS_VOICES,
  analyzeCommentaryPacing,
  buildDirectorCallSheet,
  buildReelSrt,
  buildReelVtt,
  extractWaveformPeaks,
  generateInstantAltHooks,
  requestAiReelCommentaryUpgrade,
  rewriteSceneCommentaryInstant,
  scoreReelCommentary,
  stripStageDirectionsForCaption,
  stripStageDirectionsForTts,
  synthesizeFullReelVoiceover,
  type ReelAltHook,
} from '../../utils/reelCommentary';
import {
  READY_TO_POST_REEL_TEMPLATES,
  REEL_LAYOUT_PRESETS,
  REEL_THEME_PRESETS,
  type ReelTemplateSpec,
} from '../../utils/reelTemplates';
import {
  drawAnimationFrameToCanvas,
  drawReelSceneFrame,
  exportAnimationGif,
  exportReelScenePng,
  exportReelScenesZip,
  exportReelVideo,
  loadReelSceneBackdrop,
  triggerBlobDownload,
} from '../../utils/socialStudioExport';

const STAGE_CUE_CHIPS: Array<{ label: string; token: string }> = [
  { label: 'Pause 0.5s', token: '[PAUSE 0.5s]' },
  { label: 'Beat', token: '[BEAT]' },
  { label: 'Slow', token: '[SLOW]' },
  { label: 'Smile', token: '[SMILE]' },
  { label: 'Warm', token: '[WARM]' },
  { label: 'Em Dash', token: '—' },
];

const TIMELINE_SWATCHES = ['#173F35', '#9B7845', '#0F2447', '#0D9488', '#6B4E37', '#2B5B4E'];

export function ReelsAndAnimationSection({
  mode,
  activeItem,
  customAssets = [],
  hiddenBuiltinIds = [],
  onChangeDraft,
  onSaveDraft,
  saving,
}: {
  mode: 'reels' | 'animations';
  activeItem: SocialStudioItem;
  customAssets?: SocialStudioAsset[];
  hiddenBuiltinIds?: string[];
  onChangeDraft: (updated: SocialStudioItem) => void;
  onSaveDraft: (updated: SocialStudioItem, versionNote?: string) => Promise<void>;
  saving: boolean;
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showTemplates, setShowTemplates] = useState(true);
  const [showAssetPicker, setShowAssetPicker] = useState(false);
  const [hdExport, setHdExport] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [ttsSlow, setTtsSlow] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsBatchProgress, setTtsBatchProgress] = useState('');
  const [voiceAudioBlob, setVoiceAudioBlob] = useState<Blob | null>(null);
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string>('');
  const [audioSourceLabel, setAudioSourceLabel] = useState('');
  const [recordingMic, setRecordingMic] = useState(false);
  const [commentaryTone, setCommentaryTone] = useState<ReelCommentaryTone>('warm_host');
  const [selectedVoice, setSelectedVoice] = useState<ReelTtsVoice>('Kore');
  const [aiRewritingCommentary, setAiRewritingCommentary] = useState(false);
  const [commentaryBackup, setCommentaryBackup] = useState<StudioReelScene[] | null>(null);
  const [showTeleprompter, setShowTeleprompter] = useState(false);
  const [teleprompterAutoScroll, setTeleprompterAutoScroll] = useState(false);
  const [teleprompterFontPx, setTeleprompterFontPx] = useState(28);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState(1.0);
  const [teleprompterMirror, setTeleprompterMirror] = useState(false);
  const [teleprompterCountdown, setTeleprompterCountdown] = useState<number | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [audioBedPreset, setAudioBedPreset] = useState<ReelAudioBedPreset>('steppe_pad');
  const [audioBedVolume, setAudioBedVolume] = useState(0.14);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [waveformDurSec, setWaveformDurSec] = useState(0);
  const [playheadFrac, setPlayheadFrac] = useState(0);
  const [kzLowercase, setKzLowercase] = useState(false);
  const [aiHookAnalysis, setAiHookAnalysis] = useState('');
  const [aiEngagementPrompt, setAiEngagementPrompt] = useState('');
  const [aiAltHooks, setAiAltHooks] = useState<ReelAltHook[]>([]);
  const [copiedEngagement, setCopiedEngagement] = useState(false);
  const [previewScrub, setPreviewScrub] = useState(0.85);
  const [templateBackup, setTemplateBackup] = useState<{
    scenes: StudioReelScene[];
    hook: string;
    cta: string;
    pillar: string;
  } | null>(null);

  const reelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropCacheRef = useRef<Map<string, HTMLImageElement | null>>(new Map());
  const voiceoverRef = useRef<HTMLTextAreaElement | null>(null);
  const teleprompterScrollRef = useRef<HTMLDivElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const vuAudioCtxRef = useRef<AudioContext | null>(null);
  const vuRafRef = useRef<number>(0);
  const [backdropTick, setBackdropTick] = useState(0);

  // Animation preview state
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animProgress, setAnimProgress] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const scenes: StudioReelScene[] = activeItem.reelScenes.length
    ? activeItem.reelScenes
    : [
        {
          id: 'sc-1',
          title: 'Scene 1: Hook',
          durationSec: 5,
          visualCue: 'Clean Qazaqsha header + Kazakh phrase card',
          onScreenKazakh: activeItem.slides[0]?.kazakh || 'Сәлем!',
          translit: activeItem.slides[0]?.translit || 'sah-LEM',
          subtitleEn: activeItem.slides[0]?.english || activeItem.hook,
          voiceoverText: activeItem.hook,
          transition: 'fade',
          layout: 'editorial_card',
          theme: 'steppe_emerald',
        },
      ];
  const safeSceneIdx = Math.min(sceneIdx, scenes.length - 1);
  const activeScene = scenes[safeSceneIdx];

  const availableBackdrops = useMemo(() => {
    const hiddenSet = new Set(hiddenBuiltinIds);
    const builtins = BUILTIN_BRAND_ASSETS.filter(
      (b) => !hiddenSet.has(b.id) && b.category === 'background'
    );
    const uploads = customAssets.filter(
      (a) => a.dataUrl?.startsWith('data:image') && a.category !== 'audio'
    );
    return [...uploads, ...builtins];
  }, [customAssets, hiddenBuiltinIds]);

  const setOkNotice = (msg: string) => {
    setNoticeIsError(false);
    setNotice(msg);
  };

  const setErrNotice = (msg: string) => {
    setNoticeIsError(true);
    setNotice(msg);
  };

  useEffect(() => {
    setSceneIdx(0);
    setReelPlaying(false);
    setNotice('');
    setNoticeIsError(false);
    setTemplateBackup(null);
    setCommentaryBackup(null);
    setShowTeleprompter(false);
    setTeleprompterAutoScroll(false);
    setAudioSourceLabel('');
    setPreviewScrub(0.85);
    setWaveformPeaks([]);
    setWaveformDurSec(0);
    setPlayheadFrac(0);
    setAiHookAnalysis('');
    setAiEngagementPrompt('');
    setAiAltHooks([]);
    setTeleprompterCountdown(null);
  }, [activeItem.id]);

  // Decode waveform peaks whenever attached voiceover Blob updates
  useEffect(() => {
    if (!voiceAudioBlob) {
      setWaveformPeaks([]);
      setWaveformDurSec(0);
      return;
    }
    let cancelled = false;
    void extractWaveformPeaks(voiceAudioBlob, 68)
      .then(({ peaks, durationSec }) => {
        if (cancelled) return;
        setWaveformPeaks(peaks);
        setWaveformDurSec(durationSec);
      })
      .catch(() => {
        if (!cancelled) {
          setWaveformPeaks([]);
          setWaveformDurSec(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [voiceAudioBlob]);

  // Sync audio playback when Play All toggles on/off
  useEffect(() => {
    const audioEl = previewAudioRef.current;
    if (!audioEl || !voiceAudioUrl) return;
    if (reelPlaying) {
      const startSec = scenes
        .slice(0, safeSceneIdx)
        .reduce((sum, sc) => sum + Math.max(2, sc.durationSec || 4), 0);
      try {
        audioEl.currentTime = Math.min(audioEl.duration || startSec, startSec);
      } catch {
        // ignore seek before metadata
      }
      void audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
    // Intentionally toggle only when reelPlaying or voiceAudioUrl flips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reelPlaying, voiceAudioUrl]);

  // Smooth teleprompter auto-scroll with adjustable speed multiplier
  useEffect(() => {
    if (!showTeleprompter || !teleprompterAutoScroll) return;
    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const el = teleprompterScrollRef.current;
      if (el) {
        const dt = Math.min(80, now - last);
        el.scrollTop += dt * 0.048 * teleprompterSpeed;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) {
          setTeleprompterAutoScroll(false);
          return;
        }
      }
      last = now;
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [showTeleprompter, teleprompterAutoScroll, teleprompterSpeed]);

  // 3-2-1 studio countdown before auto-scroll + mic recording
  useEffect(() => {
    if (teleprompterCountdown === null) return;
    if (teleprompterCountdown <= 0) {
      setTeleprompterCountdown(null);
      setTeleprompterAutoScroll(true);
      if (!recordingMic) {
        void toggleMicRecording();
      }
      return;
    }
    const t = window.setTimeout(() => {
      setTeleprompterCountdown((c) => (c === null ? null : c - 1));
    }, 850);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teleprompterCountdown]);

  // Preload active scene backdrop image (and all scene backdrops when playing)
  useEffect(() => {
    if (mode !== 'reels') return;
    let cancelled = false;
    const targets = reelPlaying ? scenes : [activeScene];
    for (const sc of targets) {
      const key = `${sc.id}::${sc.backgroundImageUrl || ''}::${sc.theme === 'heritage_photo' ? activeItem.backgroundAssetUrl || '' : ''}`;
      if (backdropCacheRef.current.has(key)) continue;
      void loadReelSceneBackdrop(sc, activeItem, 720, 1280).then((img) => {
        if (cancelled) return;
        backdropCacheRef.current.set(key, img);
        setBackdropTick((t) => t + 1);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [mode, reelPlaying, activeScene, scenes, activeItem]);

  // Live 9:16 WYSIWYG Canvas preview (matches export pixel-for-pixel)
  useEffect(() => {
    if (mode !== 'reels') return;
    const canvas = reelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getBackdrop = (sc: StudioReelScene) => {
      const key = `${sc.id}::${sc.backgroundImageUrl || ''}::${sc.theme === 'heritage_photo' ? activeItem.backgroundAssetUrl || '' : ''}`;
      return backdropCacheRef.current.get(key) || null;
    };

    if (!reelPlaying) {
      drawReelSceneFrame(
        ctx,
        canvas.width,
        canvas.height,
        activeItem,
        activeScene,
        safeSceneIdx,
        scenes.length,
        previewScrub,
        {
          backdropImage: getBackdrop(activeScene),
          showSafeZone,
        }
      );
      return;
    }

    let rafId = 0;
    let curIdx = safeSceneIdx;
    let sceneStartMs = performance.now();

    const tick = (now: number) => {
      const sc = scenes[curIdx] || scenes[0];
      const durMs = Math.max(1500, (sc.durationSec || 4) * 1000);
      const elapsed = now - sceneStartMs;
      if (elapsed >= durMs) {
        if (curIdx + 1 < scenes.length) {
          curIdx += 1;
          setSceneIdx(curIdx);
          sceneStartMs = now;
        } else {
          setReelPlaying(false);
          setSceneIdx(0);
          return;
        }
      }
      const activeSc = scenes[curIdx] || scenes[0];
      const activeDur = Math.max(1500, (activeSc.durationSec || 4) * 1000);
      const localP = Math.min(1, Math.max(0, (now - sceneStartMs) / activeDur));
      const totalDurMs = Math.max(
        1500,
        scenes.reduce((sum, s) => sum + Math.max(1500, (s.durationSec || 4) * 1000), 0)
      );
      const elapsedBeforeMs = scenes
        .slice(0, curIdx)
        .reduce((sum, s) => sum + Math.max(1500, (s.durationSec || 4) * 1000), 0);
      setPlayheadFrac(Math.min(1, (elapsedBeforeMs + localP * activeDur) / totalDurMs));
      drawReelSceneFrame(
        ctx,
        canvas.width,
        canvas.height,
        activeItem,
        activeSc,
        curIdx,
        scenes.length,
        localP,
        {
          backdropImage: getBackdrop(activeSc),
          showSafeZone,
        }
      );
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, reelPlaying, activeItem, activeScene, safeSceneIdx, scenes, showSafeZone, backdropTick, previewScrub]);

  // Animation Studio live requestAnimationFrame loop
  useEffect(() => {
    if (mode !== 'animations') return;
    const canvas = animCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animCfg = activeItem.animationConfig;
    const speedFactor = animCfg.speed === 'snappy' ? 0.72 : animCfg.speed === 'slow' ? 1.4 : 1;
    const durationMs = Math.max(1800, (animCfg.durationSec || 4) * 1000 * speedFactor);
    const slide = activeItem.slides[0] || {
      id: 's1',
      headline: activeItem.title,
      kazakh: 'Сәлем!',
      translit: 'sah-LEM',
      english: activeItem.hook,
      body: activeItem.cta,
    };

    if (!animPlaying) {
      drawAnimationFrameToCanvas(ctx, canvas.width, canvas.height, activeItem, slide, animCfg, animProgress || 1);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = (elapsed % durationMs) / durationMs;
      drawAnimationFrameToCanvas(ctx, canvas.width, canvas.height, activeItem, slide, animCfg, p);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, animPlaying, activeItem, animProgress]);

  const updateScene = (patch: Partial<StudioReelScene>) => {
    const next = scenes.map((s, idx) => (idx === safeSceneIdx ? { ...s, ...patch } : s));
    onChangeDraft({ ...activeItem, reelScenes: next });
  };

  const applyThemeToAllScenes = (themeId: ReelThemeId) => {
    const next = scenes.map((s) => ({ ...s, theme: themeId }));
    onChangeDraft({ ...activeItem, reelScenes: next });
    setOkNotice(`Applied theme to all ${scenes.length} scene${scenes.length === 1 ? '' : 's'}.`);
  };

  const applyTemplate = (tpl: ReelTemplateSpec) => {
    setTemplateBackup({
      scenes: activeItem.reelScenes.length ? activeItem.reelScenes : scenes,
      hook: activeItem.hook,
      cta: activeItem.cta,
      pillar: activeItem.pillar,
    });
    const now = Date.now();
    const builtScenes: StudioReelScene[] = tpl.scenes.map((sc, idx) => ({
      ...sc,
      id: `sc_${now}_${idx + 1}`,
      // Inherit active background asset automatically for photo templates if available
      backgroundImageUrl:
        sc.theme === 'heritage_photo' && !sc.backgroundImageUrl
          ? activeItem.backgroundAssetUrl || ''
          : sc.backgroundImageUrl,
    }));
    onChangeDraft({
      ...activeItem,
      pillar: tpl.category,
      hook: tpl.hook,
      cta: tpl.cta,
      reelScenes: builtScenes,
    });
    setSceneIdx(0);
    setReelPlaying(false);
    setOkNotice(`Loaded "${tpl.title}" (${builtScenes.length} scenes, ${tpl.durationSec}s). Click Save Reel to keep.`);
  };

  const restoreTemplateBackup = () => {
    if (!templateBackup) return;
    onChangeDraft({
      ...activeItem,
      reelScenes: templateBackup.scenes,
      hook: templateBackup.hook,
      cta: templateBackup.cta,
      pillar: templateBackup.pillar,
    });
    setTemplateBackup(null);
    setSceneIdx(0);
    setOkNotice('Restored your previous Reel storyboard.');
  };

  const addScene = () => {
    if (scenes.length >= 16) return;
    const nextScene: StudioReelScene = {
      id: `sc_${Date.now()}`,
      title: `Scene ${scenes.length + 1}: Teaching Point`,
      durationSec: 5,
      visualCue: 'Speak clearly on camera with centered Kazakh caption',
      onScreenKazakh: 'Рақмет!',
      translit: 'rahq-MET',
      subtitleEn: 'Thank you!',
      voiceoverText: 'Repeat after me: Рақмет.',
      transition: 'slide',
      layout: activeScene.layout || 'editorial_card',
      theme: activeScene.theme || 'steppe_emerald',
      accentTag: 'NEW SCENE',
      showStudyStrip: true,
    };
    const next = [...scenes, nextScene];
    onChangeDraft({ ...activeItem, reelScenes: next });
    setSceneIdx(next.length - 1);
  };

  const duplicateScene = () => {
    if (scenes.length >= 16) return;
    const copy: StudioReelScene = {
      ...activeScene,
      id: `sc_${Date.now()}`,
      title: `${activeScene.title} (Copy)`,
    };
    const next = [
      ...scenes.slice(0, safeSceneIdx + 1),
      copy,
      ...scenes.slice(safeSceneIdx + 1),
    ];
    onChangeDraft({ ...activeItem, reelScenes: next });
    setSceneIdx(safeSceneIdx + 1);
    setOkNotice('Duplicated current scene.');
  };

  const moveScene = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= scenes.length) return;
    const next = [...scenes];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChangeDraft({ ...activeItem, reelScenes: next });
    setSceneIdx(toIdx);
  };

  const removeScene = (idxToRemove: number) => {
    if (scenes.length <= 1) return;
    const next = scenes.filter((_, idx) => idx !== idxToRemove);
    onChangeDraft({ ...activeItem, reelScenes: next });
    setSceneIdx(Math.max(0, Math.min(safeSceneIdx, next.length - 1)));
  };

  const copyTeleprompterScript = async () => {
    const lines = [
      `QAZAQSHA REEL — ${activeItem.title}`,
      `Hook: ${activeItem.hook}`,
      '',
      ...scenes.map(
        (sc, idx) =>
          `[${idx + 1}/${scenes.length} · ${sc.durationSec}s · ${sc.title}]\nSay: ${sc.voiceoverText}\nShow: ${sc.onScreenKazakh} (${sc.translit}) — ${sc.subtitleEn}\nCue: ${sc.visualCue}`
      ),
      '',
      `CTA: ${activeItem.cta}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedScript(true);
      setOkNotice('Copied full shooting script & teleprompter guide.');
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      setErrNotice('Could not copy script to clipboard.');
    }
  };

  const handleSelectTone = (tone: ReelCommentaryTone) => {
    setCommentaryTone(tone);
    const preset = COMMENTARY_TONE_PRESETS.find((t) => t.id === tone);
    if (preset) setSelectedVoice(preset.recommendedVoice);
  };

  const handleInstantRewriteScene = () => {
    setCommentaryBackup(scenes);
    const patch = rewriteSceneCommentaryInstant(activeScene, safeSceneIdx, scenes.length, commentaryTone);
    updateScene(patch);
    const toneLabel = COMMENTARY_TONE_PRESETS.find((t) => t.id === commentaryTone)?.label || commentaryTone;
    setOkNotice(`Rewrote Scene ${safeSceneIdx + 1} commentary in "${toneLabel}" style.`);
  };

  const handleInstantRewriteAllScenes = () => {
    setCommentaryBackup(scenes);
    const next = scenes.map((sc, idx) => ({
      ...sc,
      ...rewriteSceneCommentaryInstant(sc, idx, scenes.length, commentaryTone),
    }));
    onChangeDraft({ ...activeItem, reelScenes: next });
    const toneLabel = COMMENTARY_TONE_PRESETS.find((t) => t.id === commentaryTone)?.label || commentaryTone;
    setOkNotice(`Rewrote commentary across all ${scenes.length} scenes (${toneLabel}).`);
  };

  const handleAiUpgradeAllCommentary = async () => {
    setAiRewritingCommentary(true);
    setNotice('');
    try {
      const res = await requestAiReelCommentaryUpgrade(activeItem, scenes, commentaryTone);
      if (!res.ok || !res.upgraded?.length) {
        setErrNotice(res.message || 'Could not upgrade commentary right now. Try Instant Rewrite instead.');
        return;
      }
      setCommentaryBackup(scenes);
      const preset = COMMENTARY_TONE_PRESETS.find((t) => t.id === commentaryTone);
      const byId = new Map(res.upgraded.map((u) => [u.sceneId, u]));
      const next = scenes.map((sc, idx) => {
        const match = byId.get(sc.id) || res.upgraded![idx];
        if (!match) return sc;
        return {
          ...sc,
          voiceoverText: match.voiceoverText || sc.voiceoverText,
          deliveryNote: match.deliveryNote || sc.deliveryNote,
          emphasisWords: match.emphasisWords || sc.emphasisWords,
          deliveryTone: commentaryTone,
          ttsVoice: sc.ttsVoice || preset?.recommendedVoice || selectedVoice,
          durationSec: Math.max(2, Math.min(25, Math.round(match.durationSec || sc.durationSec || 4))),
        };
      });
      onChangeDraft({ ...activeItem, reelScenes: next });
      if (res.hookAnalysis) setAiHookAnalysis(res.hookAnalysis);
      if (res.engagementPrompt) setAiEngagementPrompt(res.engagementPrompt);
      if (res.altHooks?.length) setAiAltHooks(res.altHooks);
      const scoreTag =
        typeof res.retentionScore === 'number' ? ` · Est. Retention ${res.retentionScore}/100` : '';
      setOkNotice(
        `AI Director upgraded all ${scenes.length} scenes + A/B Hook Lab${scoreTag}.`
      );
    } finally {
      setAiRewritingCommentary(false);
    }
  };

  const applyHookToSceneOne = (hookObj: ReelAltHook) => {
    setCommentaryBackup(scenes);
    const next = scenes.map((sc, idx) =>
      idx === 0 ? { ...sc, voiceoverText: hookObj.line } : sc
    );
    onChangeDraft({
      ...activeItem,
      hook: stripStageDirectionsForCaption(hookObj.line),
      reelScenes: next,
    });
    setSceneIdx(0);
    setOkNotice(`Applied "${hookObj.angle}" hook to Scene 1!`);
  };

  const handleCopyEngagementPrompt = async () => {
    if (!aiEngagementPrompt) return;
    try {
      await navigator.clipboard.writeText(aiEngagementPrompt);
      setCopiedEngagement(true);
      setOkNotice('Copied pinned comment prompt!');
      window.setTimeout(() => setCopiedEngagement(false), 1800);
    } catch {
      setErrNotice('Could not copy pinned comment prompt.');
    }
  };

  const handleUndoCommentary = () => {
    if (!commentaryBackup) return;
    onChangeDraft({ ...activeItem, reelScenes: commentaryBackup });
    setCommentaryBackup(null);
    setOkNotice('Restored your previous Reel commentary.');
  };

  const handleInsertStageCue = (token: string) => {
    const el = voiceoverRef.current;
    const current = activeScene.voiceoverText || '';
    if (!el) {
      updateScene({ voiceoverText: `${current}${current && !current.endsWith(' ') ? ' ' : ''}${token} ` });
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const before = current.slice(0, start);
    const after = current.slice(end);
    const lead = before && !before.endsWith(' ') ? ' ' : '';
    const trail = after && !after.startsWith(' ') ? ' ' : after ? '' : ' ';
    const nextVal = `${before}${lead}${token}${trail}${after}`;
    updateScene({ voiceoverText: nextVal });
    window.requestAnimationFrame(() => {
      el.focus();
      const caret = (before + lead + token + trail).length;
      el.setSelectionRange(caret, caret);
    });
  };

  const applySubtitleStyleToAll = (style: ReelSubtitleStyle) => {
    const next = scenes.map((sc) => ({ ...sc, subtitleStyle: style }));
    onChangeDraft({ ...activeItem, reelScenes: next });
    const label = REEL_SUBTITLE_STYLES.find((s) => s.id === style)?.label || style;
    setOkNotice(`Applied "${label}" captions to all ${scenes.length} scenes.`);
  };

  const applyCaptionLayoutToAll = (pos: ReelSubtitlePosition, scale: ReelSubtitleScale) => {
    const next = scenes.map((sc) => ({
      ...sc,
      subtitlePosition: pos,
      subtitleScale: scale,
    }));
    onChangeDraft({ ...activeItem, reelScenes: next });
    setOkNotice(`Synced caption position (${pos}) & size (${scale.toUpperCase()}) across all scenes.`);
  };

  const handleExportSrt = () => {
    const srt = buildReelSrt(scenes);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-subtitles.srt`);
    setOkNotice(`Exported ${scenes.length}-scene .SRT subtitle file (stage cues stripped cleanly).`);
  };

  const handleExportVtt = () => {
    const vtt = buildReelVtt(scenes);
    const blob = new Blob([vtt], { type: 'text/vtt;charset=utf-8' });
    triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-subtitles.vtt`);
    setOkNotice(`Exported ${scenes.length}-scene WebVTT (.vtt) subtitle track.`);
  };

  const handleExportCallSheet = () => {
    const sheet = buildDirectorCallSheet(activeItem, scenes, aiEngagementPrompt || undefined);
    const blob = new Blob([sheet], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-call-sheet.txt`);
    setOkNotice('Downloaded full Director Call Sheet with timestamps & cues.');
  };

  const handleDownloadAudioWav = () => {
    if (!voiceAudioBlob) return;
    const ext = voiceAudioBlob.type.includes('webm') ? 'webm' : 'wav';
    triggerBlobDownload(voiceAudioBlob, `qazaqsha-${activeItem.id}-voiceover.${ext}`);
    setOkNotice(`Downloaded mastered voiceover audio (.${ext.toUpperCase()}).`);
  };

  const handleSeekWaveform = (frac: number) => {
    const clamped = Math.max(0, Math.min(1, frac));
    setPlayheadFrac(clamped);
    const totalS = Math.max(1, scenes.reduce((sum, s) => sum + Math.max(2, s.durationSec || 4), 0));
    const targetSec = clamped * totalS;
    let cursor = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = Math.max(2, scenes[i].durationSec || 4);
      if (targetSec <= cursor + dur || i === scenes.length - 1) {
        setSceneIdx(i);
        setPreviewScrub(Math.max(0.05, Math.min(1, (targetSec - cursor) / dur)));
        break;
      }
      cursor += dur;
    }
    const audioEl = previewAudioRef.current;
    if (audioEl && audioEl.duration) {
      audioEl.currentTime = Math.min(audioEl.duration, clamped * audioEl.duration);
    }
  };

  const synthesizeKazakhVoiceover = async () => {
    const modeNow: ReelTtsMode = activeScene.ttsMode || 'script';
    const raw =
      modeNow === 'kazakh_only'
        ? activeScene.onScreenKazakh || activeScene.voiceoverText
        : activeScene.voiceoverText || activeScene.onScreenKazakh;
    const spoken = stripStageDirectionsForTts(raw);
    if (!spoken.trim()) return;
    const voice = activeScene.ttsVoice || selectedVoice;
    setTtsLoading(true);
    setTtsBatchProgress('');
    setNotice('');
    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: spoken.slice(0, 380), slow: ttsSlow, voice }),
      });
      const data = (await resp.json()) as { audioBase64?: string; mimeType?: string; message?: string };
      if (!resp.ok || !data.audioBase64) {
        throw new Error(data.message || 'Could not synthesize Kazakh voiceover.');
      }
      const binStr = atob(data.audioBase64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      if (voiceAudioUrl) URL.revokeObjectURL(voiceAudioUrl);
      const url = URL.createObjectURL(blob);
      setVoiceAudioBlob(blob);
      setVoiceAudioUrl(url);
      setAudioSourceLabel(`Scene ${safeSceneIdx + 1} · ${voice}${ttsSlow ? ' (0.72×)' : ''}`);
      const audio = new Audio(url);
      void audio.play();
      setOkNotice(`Synthesized Scene ${safeSceneIdx + 1} voiceover with ${voice}!`);
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'TTS synthesis failed.');
    } finally {
      setTtsLoading(false);
    }
  };

  const handleSynthesizeFullReel = async () => {
    setTtsLoading(true);
    setTtsBatchProgress(`0/${scenes.length}`);
    setNotice('');
    try {
      const { blob, synthesizedCount, errors } = await synthesizeFullReelVoiceover(scenes, {
        voice: selectedVoice,
        slow: ttsSlow,
        bedPreset: audioBedPreset,
        bedVolume: audioBedVolume,
        onProgress: (done, total) => setTtsBatchProgress(`${done + 1}/${total}`),
      });
      if (voiceAudioUrl) URL.revokeObjectURL(voiceAudioUrl);
      const url = URL.createObjectURL(blob);
      setVoiceAudioBlob(blob);
      setVoiceAudioUrl(url);
      const bedLabel =
        audioBedPreset !== 'none'
          ? ` + ${REEL_AUDIO_BED_PRESETS.find((b) => b.id === audioBedPreset)?.label || audioBedPreset}`
          : '';
      setAudioSourceLabel(`Mastered (${synthesizedCount}/${scenes.length} scenes)${bedLabel}`);
      const audio = new Audio(url);
      void audio.play();
      if (errors.length) {
        setErrNotice(
          `Built mastered WAV for ${synthesizedCount}/${scenes.length} scenes (${errors[0]}).`
        );
      } else {
        setOkNotice(
          `Broadcast-mastered full-Reel WAV ready (${synthesizedCount} scenes${bedLabel}, auto-ducked & normalized)!`
        );
      }
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'Full-Reel voiceover synthesis failed.');
    } finally {
      setTtsLoading(false);
      setTtsBatchProgress('');
    }
  };

  const stopVuMeter = () => {
    if (vuRafRef.current) {
      cancelAnimationFrame(vuRafRef.current);
      vuRafRef.current = 0;
    }
    if (vuAudioCtxRef.current) {
      void vuAudioCtxRef.current.close().catch(() => {});
      vuAudioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  const toggleMicRecording = async () => {
    if (recordingMic && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingMic(false);
      stopVuMeter();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      // Real-time VU level analyzer for the live recording meter
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new AC();
        vuAudioCtxRef.current = ac;
        const src = ac.createMediaStreamSource(stream);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / buf.length);
          setMicLevel(Math.min(1, rms * 3.4));
          vuRafRef.current = requestAnimationFrame(loop);
        };
        vuRafRef.current = requestAnimationFrame(loop);
      } catch {
        // fallback gracefully if Web Audio VU fails
      }

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        stopVuMeter();
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (voiceAudioUrl) URL.revokeObjectURL(voiceAudioUrl);
        const url = URL.createObjectURL(blob);
        setVoiceAudioBlob(blob);
        setVoiceAudioUrl(url);
        setAudioSourceLabel('Live Mic Recording');
        setOkNotice('Recorded custom voiceover audio ready to mix into your Reel export.');
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecordingMic(true);
    } catch {
      stopVuMeter();
      setErrNotice('Microphone permission was denied or unavailable in this browser.');
    }
  };

  const handleExportReelVideo = async () => {
    setExporting(true);
    setOkNotice(
      `Rendering ${hdExport ? '1080×1920 Full HD' : '720×1280 fast'} 9:16 video — please keep this tab open...`
    );
    try {
      const itemToExport: SocialStudioItem = { ...activeItem, reelScenes: scenes };
      const { blob, ext } = await exportReelVideo(itemToExport, voiceAudioBlob, { hd: hdExport });
      triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-reel.${ext}`);
      setOkNotice(
        `Exported ${hdExport ? '1080×1920' : '720×1280'} ${ext.toUpperCase()} Reel video${voiceAudioBlob ? ' with voiceover audio track' : ''}.`
      );
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'Video export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportScenePng = async () => {
    setExporting(true);
    try {
      const itemToExport: SocialStudioItem = { ...activeItem, reelScenes: scenes };
      const blob = await exportReelScenePng(itemToExport, safeSceneIdx, { width: 1080, height: 1920 });
      triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-scene-${safeSceneIdx + 1}.png`);
      setOkNotice(`Downloaded Scene ${safeSceneIdx + 1} as crisp 1080×1920 PNG.`);
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportAllScenesZip = async () => {
    setExporting(true);
    setOkNotice(`Packing all ${scenes.length} scenes (1080×1920 PNG) + shooting script...`);
    try {
      const itemToExport: SocialStudioItem = { ...activeItem, reelScenes: scenes };
      const blob = await exportReelScenesZip(itemToExport);
      triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-scenes.zip`);
      setOkNotice(`Exported all ${scenes.length} scenes + script ZIP.`);
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportAnimationGif = async () => {
    setExporting(true);
    setOkNotice('Encoding looping animated GIF frames...');
    try {
      const blob = await exportAnimationGif(activeItem, 0);
      triggerBlobDownload(blob, `qazaqsha-${activeItem.id}-animated.gif`);
      setOkNotice('Exported real looping Qazaqsha animated GIF.');
    } catch (err) {
      setErrNotice(err instanceof Error ? err.message : 'GIF export failed.');
    } finally {
      setExporting(false);
    }
  };

  const updateAnim = (patch: Partial<StudioAnimationConfig>) => {
    onChangeDraft({
      ...activeItem,
      animationConfig: {
        ...activeItem.animationConfig,
        ...patch,
      },
    });
  };

  if (mode === 'reels') {
    const totalSec = scenes.reduce((sum, s) => sum + (s.durationSec || 4), 0);
    const activeLayout: ReelSceneLayout = activeScene.layout || 'editorial_card';
    const activeTheme: ReelThemeId = activeScene.theme || 'steppe_emerald';
    const activeSubtitleStyle: ReelSubtitleStyle = activeScene.subtitleStyle || 'cinema_bar';
    const activeSubtitlePos: ReelSubtitlePosition = activeScene.subtitlePosition || 'bottom';
    const activeSubtitleScale: ReelSubtitleScale = activeScene.subtitleScale || 'md';
    const activeTtsMode: ReelTtsMode = activeScene.ttsMode || 'script';
    const activeTone: ReelCommentaryTone = activeScene.deliveryTone || commentaryTone;
    const activeVoice: ReelTtsVoice = activeScene.ttsVoice || selectedVoice;
    const scenePacing = analyzeCommentaryPacing(
      activeScene.voiceoverText || '',
      activeScene.durationSec || 4,
      activeTone
    );
    const retentionReport = scoreReelCommentary(scenes, activeItem.hook, activeItem.cta);
    const shownAltHooks = aiAltHooks.length ? aiAltHooks : generateInstantAltHooks(scenes);
    const pacingLabel =
      totalSec < 12 ? 'Short Teaser' : totalSec <= 30 ? 'Sweet Spot (12–30s)' : 'Long Form (30s+)';
    const pacingTone =
      totalSec <= 30 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-800 bg-amber-50 border-amber-200';
    const scenePacingTone =
      scenePacing.status === 'perfect'
        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
        : scenePacing.status === 'tight'
        ? 'text-rose-800 bg-rose-50 border-rose-200'
        : 'text-amber-800 bg-amber-50 border-amber-200';
    const retentionColor =
      retentionReport.totalScore >= 82
        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
        : retentionReport.totalScore >= 64
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-rose-800 bg-rose-50 border-rose-200';

    return (
      <div className="space-y-5">
        {/* Ready-to-Post Kazakh Reel Template Gallery */}
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-[#F5F5F0] border-b border-slate-200">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-[#9B7845]" />
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  Ready-to-Post Kazakh Reel Templates
                </h3>
                <p className="text-[11px] text-slate-600">
                  One-click polished multi-scene storyboards with themes, layouts, authentic Kazakh Cyrillic &amp; voiceover scripts.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {templateBackup && (
                <button
                  type="button"
                  onClick={restoreTemplateBackup}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold cursor-pointer hover:bg-amber-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo Template</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTemplates((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#173F35] hover:bg-slate-50 cursor-pointer"
              >
                {showTemplates ? 'Hide Templates' : `Show Templates (${READY_TO_POST_REEL_TEMPLATES.length})`}
              </button>
            </div>
          </div>

          {showTemplates && (
            <div className="p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {READY_TO_POST_REEL_TEMPLATES.map((tpl) => {
                const themeSpec = REEL_THEME_PRESETS.find((t) => t.id === tpl.theme) || REEL_THEME_PRESETS[0];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="group text-left rounded-xl border border-slate-200 hover:border-[#9B7845] bg-white overflow-hidden transition-all cursor-pointer flex flex-col"
                  >
                    <div
                      className="h-2.5 w-full"
                      style={{ background: themeSpec.swatch }}
                    />
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-data font-bold">
                          <span className="text-[#9B7845] uppercase">{tpl.badge}</span>
                          <span className="text-slate-500 tabular-nums">
                            {tpl.scenes.length} scenes · {tpl.durationSec}s
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#173F35] group-hover:text-[#0F2447] leading-snug">
                          {tpl.title}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>
                      <div className="text-[11px] font-semibold text-[#173F35] pt-1 border-t border-slate-100 flex items-center justify-between">
                        <span>Use Template</span>
                        <span className="text-[#9B7845]">→</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Real WYSIWYG 9:16 Canvas Preview & Export */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
                <Film className="w-4 h-4 text-[#9B7845]" />
                <span>Live 9:16 Reel Canvas</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    showSafeZone
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Safe Zone</span>
                </button>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {safeSceneIdx + 1}/{scenes.length} · {totalSec}s
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/5 border border-[#E2DDD0] p-3 flex flex-col items-center gap-2">
              <canvas
                ref={reelCanvasRef}
                width={540}
                height={960}
                className="w-full max-w-[330px] aspect-[9/16] rounded-xl shadow-sm bg-[#102922]"
              />
              {!reelPlaying && (
                <label className="w-full max-w-[330px] flex items-center gap-2 text-[10px] font-semibold text-slate-600 px-1">
                  <span className="shrink-0">Caption Preview</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={Math.round(previewScrub * 100)}
                    onChange={(e) => setPreviewScrub(Number(e.target.value) / 100)}
                    className="flex-1 accent-[#9B7845] cursor-pointer"
                  />
                  <span className="tabular-nums w-8 text-right">{Math.round(previewScrub * 100)}%</span>
                </label>
              )}
            </div>

            {/* Visual Proportional Timeline Strip */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600">Scene Pacing Timeline</span>
                <span className={`px-2 py-0.5 rounded border font-semibold tabular-nums ${pacingTone}`}>
                  {totalSec}s · {pacingLabel}
                </span>
              </div>
              <div className="flex gap-1 h-7 w-full">
                {scenes.map((sc, idx) => {
                  const pct = Math.max(8, ((sc.durationSec || 4) / Math.max(1, totalSec)) * 100);
                  const isSel = idx === safeSceneIdx;
                  return (
                    <button
                      key={sc.id || idx}
                      type="button"
                      onClick={() => {
                        setReelPlaying(false);
                        setSceneIdx(idx);
                      }}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: TIMELINE_SWATCHES[idx % TIMELINE_SWATCHES.length],
                      }}
                      title={`Scene ${idx + 1}: ${sc.title} (${sc.durationSec}s)`}
                      className={`rounded-md text-[10px] font-bold text-white tabular-nums transition-all cursor-pointer truncate px-1 ${
                        isSel ? 'ring-2 ring-[#C4A063] ring-offset-1 opacity-100' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      S{idx + 1} · {sc.durationSec}s
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Playback & Audio Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setReelPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold cursor-pointer hover:bg-[#173668]"
              >
                {reelPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{reelPlaying ? 'Pause' : 'Play All'}</span>
              </button>

              <button
                type="button"
                disabled={ttsLoading}
                onClick={() => void synthesizeKazakhVoiceover()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F5F5F0] hover:bg-[#ECE8DB] text-[#173F35] border border-[#E2DDD0] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#9B7845]" />
                <span>{ttsLoading && !ttsBatchProgress ? 'Voicing...' : `Voice S${safeSceneIdx + 1}`}</span>
              </button>

              <button
                type="button"
                onClick={() => setTtsSlow((s) => !s)}
                className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer tabular-nums"
              >
                {ttsSlow ? '0.72×' : '1.0×'}
              </button>

              <button
                type="button"
                onClick={() => setShowTeleprompter(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#9B7845]/50 bg-[#FDF9F0] hover:bg-[#F5EBD6] text-[#173F35] text-xs font-semibold cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#9B7845]" />
                <span>Teleprompter</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleMicRecording()}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  recordingMic
                    ? 'bg-rose-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {recordingMic ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{recordingMic ? 'Stop' : 'Mic'}</span>
              </button>
            </div>

            {voiceAudioUrl && (
              <div className="pt-2 space-y-2 rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#173F35]">
                    <AudioLines className="w-3.5 h-3.5 text-[#9B7845]" />
                    <span>{audioSourceLabel || 'Voiceover Track'}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {waveformDurSec > 0 && (
                      <span className="text-[10px] font-mono-data text-slate-500 tabular-nums">
                        {waveformDurSec.toFixed(1)}s
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleDownloadAudioWav}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold text-[#173F35] hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#9B7845]" />
                      <span>WAV</span>
                    </button>
                  </div>
                </div>
                {waveformPeaks.length > 0 && (
                  <div
                    role="slider"
                    aria-label="Audio waveform scrubber"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(playheadFrac * 100)}
                    tabIndex={0}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      handleSeekWaveform((e.clientX - rect.left) / Math.max(1, rect.width));
                    }}
                    className="h-12 w-full rounded-lg bg-[#102922] px-2 flex items-center gap-[2px] cursor-pointer overflow-hidden"
                  >
                    {waveformPeaks.map((pk, idx) => {
                      const frac = idx / Math.max(1, waveformPeaks.length - 1);
                      const played = frac <= playheadFrac;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-full transition-colors ${
                            played ? 'bg-[#C4A063]' : 'bg-[#DCE7E0]/45'
                          }`}
                          style={{ height: `${Math.max(14, Math.round(pk * 92))}%` }}
                        />
                      );
                    })}
                  </div>
                )}
                <audio
                  ref={previewAudioRef}
                  src={voiceAudioUrl}
                  controls
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0) setPlayheadFrac(el.currentTime / el.duration);
                  }}
                  className="w-full h-8"
                />
              </div>
            )}

            {/* Export Controls */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Export Resolution</span>
                <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setHdExport(true)}
                    className={`px-2.5 py-1 cursor-pointer ${
                      hdExport ? 'bg-[#173F35] text-white' : 'text-slate-600'
                    }`}
                  >
                    1080×1920 HD
                  </button>
                  <button
                    type="button"
                    onClick={() => setHdExport(false)}
                    className={`px-2.5 py-1 cursor-pointer ${
                      !hdExport ? 'bg-[#173F35] text-white' : 'text-slate-600'
                    }`}
                  >
                    720×1280 Fast
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportReelVideo()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>
                  {exporting
                    ? 'Rendering Reel...'
                    : `Download Reel Video (${hdExport ? '1080×1920' : '720×1280'})`}
                </span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportScenePng()}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportAllScenesZip()}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer disabled:opacity-50"
                >
                  <Layers className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>ZIP</span>
                </button>
                <button
                  type="button"
                  onClick={() => void copyTeleprompterScript()}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#9B7845]" />}
                  <span>{copiedScript ? 'Copied' : 'Script'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSrt}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>.SRT</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportVtt}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>.VTT</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCallSheet}
                  className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>Call Sheet</span>
                </button>
              </div>
            </div>

            {notice && (
              <div
                className={`text-xs font-semibold rounded-lg px-3 py-2 border ${
                  noticeIsError
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {notice}
              </div>
            )}
          </div>

          {/* Right Scene Visual Designer & Storyboard Editor */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold text-[#173F35]">
                  Visual Theme, Layout &amp; Scene Storyboard
                </h3>
                <p className="text-xs text-slate-500">
                  Design polished 9:16 frames with Qazaqsha editorial themes, layouts, and Brand Asset backdrops.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void onSaveDraft({ ...activeItem, reelScenes: scenes }, `Updated ${scenes.length}-scene Reel storyboard`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
                <span>{saving ? 'Saving...' : 'Save Reel'}</span>
              </button>
            </div>

            {/* Category & Hook */}
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Reel Category</span>
                <select
                  value={activeItem.pillar}
                  onChange={(e) => onChangeDraft({ ...activeItem, pillar: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  {REEL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!REEL_CATEGORIES.includes(activeItem.pillar) && (
                    <option value={activeItem.pillar}>{activeItem.pillar}</option>
                  )}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Opening Reel Hook</span>
                <input
                  type="text"
                  value={activeItem.hook}
                  onChange={(e) => onChangeDraft({ ...activeItem, hook: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
            </div>

            {/* Scene Selector, Duplicate, Reorder */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
              {scenes.map((sc, idx) => (
                <div
                  key={sc.id || idx}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    idx === safeSceneIdx
                      ? 'bg-[#173F35] text-white border-[#173F35]'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setReelPlaying(false);
                      setSceneIdx(idx);
                    }}
                    className="cursor-pointer tabular-nums"
                  >
                    S{idx + 1} ({sc.durationSec}s)
                  </button>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveScene(idx, idx - 1)}
                      aria-label="Move scene earlier"
                      className="cursor-pointer opacity-75 hover:opacity-100"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                  )}
                  {idx < scenes.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveScene(idx, idx + 1)}
                      aria-label="Move scene later"
                      className="cursor-pointer opacity-75 hover:opacity-100"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addScene}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#9B7845] text-[#9B7845] text-xs font-semibold cursor-pointer hover:bg-[#F5F5F0]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={duplicateScene}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50"
              >
                <Copy className="w-3 h-3" />
                <span>Duplicate</span>
              </button>
              {scenes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeScene(safeSceneIdx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {/* 5 Editorial Visual Theme Swatches */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#173F35]">Visual Theme</span>
                <button
                  type="button"
                  onClick={() => applyThemeToAllScenes(activeTheme)}
                  className="text-[11px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
                >
                  Apply to all {scenes.length} scenes
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {REEL_THEME_PRESETS.map((t) => {
                  const selected = activeTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateScene({ theme: t.id })}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#173F35] ring-2 ring-[#C4A063]/60 bg-[#F5F5F0]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="h-6 rounded-md border border-black/10 mb-1.5"
                        style={{ background: t.swatch }}
                      />
                      <div className="text-[11px] font-bold text-[#173F35] truncate">{t.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Scene Layout Presets */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#173F35]">Scene Layout</span>
              <div className="grid sm:grid-cols-4 gap-2">
                {REEL_LAYOUT_PRESETS.map((ly) => {
                  const selected = activeLayout === ly.id;
                  return (
                    <button
                      key={ly.id}
                      type="button"
                      onClick={() => updateScene({ layout: ly.id })}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-[#F5F5F0] text-[#173F35] border-[#E2DDD0] hover:bg-[#ECE8DB]'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{ly.label}</div>
                      <div className={`text-[10px] mt-0.5 line-clamp-2 ${selected ? 'text-[#DCE7E0]' : 'text-slate-600'}`}>
                        {ly.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brand Asset Backdrop Picker */}
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#173F35]">
                  <ImageIcon className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>Scene Backdrop Image (Optional)</span>
                </div>
                <div className="flex items-center gap-2">
                  {activeScene.backgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() => updateScene({ backgroundImageUrl: '' })}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-white text-[11px] font-semibold text-rose-700 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAssetPicker((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-[#173F35] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#1E5144]"
                  >
                    {showAssetPicker ? 'Close Library' : 'Pick Brand Asset'}
                  </button>
                </div>
              </div>

              {(activeScene.backgroundImageUrl || activeTheme === 'heritage_photo') && (
                <div className="flex flex-wrap items-center gap-4 text-[11px]">
                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    <span>Fit</span>
                    <select
                      value={activeScene.imageFit || 'cover'}
                      onChange={(e) => updateScene({ imageFit: e.target.value as 'cover' | 'contain' })}
                      className="rounded border border-slate-300 bg-white px-2 py-1"
                    >
                      <option value="cover">Fill 9:16</option>
                      <option value="contain">Keep Original Ratio</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 font-semibold text-slate-700 flex-1 min-w-[160px]">
                    <span>Dim {activeScene.imageDim ?? 56}%</span>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      value={activeScene.imageDim ?? 56}
                      onChange={(e) => updateScene({ imageDim: Number(e.target.value) })}
                      className="flex-1 accent-[#173F35]"
                    />
                  </label>
                </div>
              )}

              {showAssetPicker && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto pt-1">
                  {availableBackdrops.slice(0, 30).map((asset) => {
                    const refUrl = `asset://${asset.id}`;
                    const picked = activeScene.backgroundImageUrl === refUrl;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          updateScene({
                            backgroundImageUrl: refUrl,
                            theme: 'heritage_photo',
                            imageDim: activeScene.imageDim ?? 54,
                          });
                          setShowAssetPicker(false);
                        }}
                        title={asset.name}
                        className={`rounded-lg overflow-hidden border aspect-[4/5] bg-white cursor-pointer relative ${
                          picked ? 'border-[#173F35] ring-2 ring-[#C4A063]' : 'border-slate-200 hover:border-[#9B7845]'
                        }`}
                      >
                        <img
                          src={asset.dataUrl}
                          alt={asset.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Scene Metadata */}
            <div className="grid sm:grid-cols-4 gap-3">
              <label className="space-y-1 block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">Scene Title</span>
                <input
                  type="text"
                  value={activeScene.title}
                  onChange={(e) => updateScene({ title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Eyebrow Tag</span>
                <input
                  type="text"
                  value={activeScene.accentTag || ''}
                  placeholder="E.G. DAILY KAZAKH"
                  onChange={(e) => updateScene({ accentTag: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Seconds</span>
                <input
                  type="number"
                  min={2}
                  max={25}
                  value={activeScene.durationSec}
                  onChange={(e) => updateScene({ durationSec: Math.max(2, Math.min(25, Number(e.target.value) || 4)) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
              </label>
            </div>

            {/* Contextual Layout Fields */}
            {activeLayout === 'split_compare' && (
              <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/70">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-rose-800">Option A (Contrast / Casual)</span>
                  <input
                    type="text"
                    value={activeScene.compareBad || ''}
                    placeholder="Сәлем! (friends)"
                    onChange={(e) => updateScene({ compareBad: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-teal-800">Option B (Use This / Polite)</span>
                  <input
                    type="text"
                    value={activeScene.compareGood || ''}
                    placeholder="Сәлеметсіз бе! (respectful)"
                    onChange={(e) => updateScene({ compareGood: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </label>
              </div>
            )}

            {activeLayout === 'dialogue_bubble' && (
              <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/70">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#173F35]">Speaker A Bubble (Name · Line)</span>
                  <input
                    type="text"
                    value={activeScene.speakerA || ''}
                    placeholder="Barista · Сәлеметсіз бе!"
                    onChange={(e) => updateScene({ speakerA: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#173F35]">Speaker B Bubble (Name · Line)</span>
                  <input
                    type="text"
                    value={activeScene.speakerB || ''}
                    placeholder="You · Маған бір латте беріңізші."
                    onChange={(e) => updateScene({ speakerB: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </label>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">On-Screen Kazakh Cyrillic</span>
                <input
                  type="text"
                  value={activeScene.onScreenKazakh}
                  onChange={(e) => updateScene({ onScreenKazakh: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-[#173F35]"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Transliteration / Pronunciation</span>
                <input
                  type="text"
                  value={activeScene.translit}
                  onChange={(e) => updateScene({ translit: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-data"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">English Subtitle</span>
                <input
                  type="text"
                  value={activeScene.subtitleEn}
                  onChange={(e) => updateScene({ subtitleEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Scene Transition</span>
                <select
                  value={activeScene.transition}
                  onChange={(e) =>
                    updateScene({ transition: e.target.value as StudioReelScene['transition'] })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="fade">Smooth Fade</option>
                  <option value="slide">Editorial Slide</option>
                  <option value="zoom">Zoom Accent</option>
                  <option value="cut">Crisp Cut</option>
                </select>
              </label>
            </div>

            {activeLayout === 'editorial_card' && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeScene.showStudyStrip !== false}
                  onChange={(e) => updateScene({ showStudyStrip: e.target.checked })}
                  className="accent-[#173F35]"
                />
                <span>Show lower Study Insight strip inside phrase card</span>
              </label>
            )}

            {/* Commentary & Voiceover Director Pro */}
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#E2DDD0]">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#173F35]">
                    <Captions className="w-4 h-4 text-[#9B7845]" />
                    <span>Commentary &amp; Voiceover Director</span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold tabular-nums ${retentionColor}`}>
                      Retention {retentionReport.totalScore}/100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Hook Lab, Retention Coach, 6 kinetic caption styles, Drill ×2 audio, auto-ducked beds &amp; Teleprompter Pro.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {commentaryBackup && (
                    <button
                      type="button"
                      onClick={handleUndoCommentary}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-semibold cursor-pointer hover:bg-amber-100"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowTeleprompter(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#9B7845]/50 text-[#173F35] text-[11px] font-semibold cursor-pointer hover:bg-[#FDF9F0]"
                  >
                    <Maximize2 className="w-3 h-3 text-[#9B7845]" />
                    <span>Teleprompter Pro</span>
                  </button>
                </div>
              </div>

              {/* Retention Coach Scorecard & A/B Hook Lab */}
              <div className="rounded-xl bg-white border border-[#E2DDD0] p-3 space-y-2.5">
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Hook', val: retentionReport.hookScore },
                    { label: 'Pacing', val: retentionReport.pacingScore },
                    { label: 'Kazakh', val: retentionReport.kazakhScore },
                    { label: 'CTA', val: retentionReport.ctaScore },
                  ].map((m) => (
                    <div key={m.label} className="rounded-lg bg-[#F5F5F0] px-2 py-1.5">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">{m.label}</div>
                      <div className="text-xs font-bold text-[#173F35] tabular-nums">{m.val}</div>
                    </div>
                  ))}
                </div>
                {aiHookAnalysis && (
                  <p className="text-[11px] text-[#173F35] bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-2.5 py-1.5">
                    <span className="font-bold">AI Director Note:</span> {aiHookAnalysis}
                  </p>
                )}
                {retentionReport.issues.length > 0 && (
                  <div className="space-y-1 text-[10px] text-amber-900">
                    {retentionReport.issues.map((issue, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <span className="text-[#9B7845] font-bold">•</span>
                        <span>{issue}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#173F35] uppercase tracking-wide">
                    <span>A/B Opening Hook Lab (Click to apply to Scene 1)</span>
                    {aiAltHooks.length > 0 && <span className="text-[#9B7845]">AI-Tuned</span>}
                  </div>
                  <div className="grid sm:grid-cols-3 gap-1.5">
                    {shownAltHooks.map((hk, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applyHookToSceneOne(hk)}
                        className="text-left rounded-lg border border-slate-200 hover:border-[#9B7845] bg-[#FDFCF8] p-2 cursor-pointer transition-colors"
                      >
                        <div className="text-[10px] font-bold text-[#9B7845] uppercase">{hk.angle}</div>
                        <div className="text-[11px] text-[#173F35] line-clamp-2 mt-0.5 leading-snug">
                          {stripStageDirectionsForCaption(hk.line)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                {aiEngagementPrompt && (
                  <div className="pt-1.5 flex items-center justify-between gap-2 text-[11px] bg-[#FDF9F0] border border-[#E2DDD0] rounded-lg px-2.5 py-1.5">
                    <span className="text-[#173F35] truncate">
                      <span className="font-bold">Pinned Comment:</span> {aiEngagementPrompt}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyEngagementPrompt()}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold text-[#173F35] cursor-pointer"
                    >
                      {copiedEngagement ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-[#9B7845]" />}
                      <span>{copiedEngagement ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 6 Creator Tone Presets + Instant / AI Rewrites */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#173F35]">Creator Tone</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleInstantRewriteScene}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[#173F35] text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Zap className="w-3 h-3 text-[#9B7845]" />
                      <span>Rewrite S{safeSceneIdx + 1}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleInstantRewriteAllScenes}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[#173F35] text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Zap className="w-3 h-3 text-[#9B7845]" />
                      <span>Rewrite All</span>
                    </button>
                    <button
                      type="button"
                      disabled={aiRewritingCommentary}
                      onClick={() => void handleAiUpgradeAllCommentary()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white border border-[#9B7845] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Wand2 className="w-3 h-3 text-[#E7D8BE]" />
                      <span>{aiRewritingCommentary ? 'Directing...' : 'AI Director Rewrite'}</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {COMMENTARY_TONE_PRESETS.map((tone) => {
                    const selected = activeTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => handleSelectTone(tone.id)}
                        className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#173F35] text-white border-[#173F35]'
                            : 'bg-white text-[#173F35] border-slate-200 hover:border-[#9B7845]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold truncate">{tone.label}</span>
                          <span className={`text-[10px] tabular-nums ${selected ? 'text-[#E7D8BE]' : 'text-slate-400'}`}>
                            {tone.wpm}wpm
                          </span>
                        </div>
                        <div className={`text-[10px] line-clamp-1 mt-0.5 ${selected ? 'text-[#DCE7E0]' : 'text-slate-500'}`}>
                          {tone.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Caption Styles + Position & Size */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#173F35]">On-Video Caption Style</span>
                  <button
                    type="button"
                    onClick={() => applySubtitleStyleToAll(activeSubtitleStyle)}
                    className="text-[11px] font-semibold text-[#9B7845] hover:underline cursor-pointer"
                  >
                    Apply style to all {scenes.length}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {REEL_SUBTITLE_STYLES.map((style) => {
                    const selected = activeSubtitleStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => updateScene({ subtitleStyle: style.id })}
                        title={style.description}
                        className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0F2447] text-white border-[#0F2447]'
                            : 'bg-white text-[#173F35] border-slate-200 hover:border-[#9B7845]'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{style.label}</div>
                        <div className={`text-[10px] line-clamp-1 mt-0.5 ${selected ? 'text-slate-200' : 'text-slate-500'}`}>
                          {style.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeSubtitleStyle !== 'hidden' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">Position:</span>
                      {(['top', 'middle', 'bottom'] as ReelSubtitlePosition[]).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => updateScene({ subtitlePosition: pos })}
                          className={`px-2 py-0.5 rounded border font-semibold capitalize cursor-pointer ${
                            activeSubtitlePos === pos
                              ? 'bg-[#173F35] text-white border-[#173F35]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">Size:</span>
                      {(['sm', 'md', 'lg'] as ReelSubtitleScale[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateScene({ subtitleScale: sz })}
                          className={`px-2 py-0.5 rounded border font-semibold uppercase cursor-pointer ${
                            activeSubtitleScale === sz
                              ? 'bg-[#173F35] text-white border-[#173F35]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => applyCaptionLayoutToAll(activeSubtitlePos, activeSubtitleScale)}
                        className="text-[10px] font-semibold text-[#9B7845] hover:underline cursor-pointer ml-1"
                      >
                        Sync all
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Script Textarea + Stage Cues + Kazakh Letter Bar + Pacing */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#173F35]">
                    Voiceover Script (Stage cues hidden from captions &amp; .SRT/.VTT)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold tabular-nums ${scenePacingTone}`}>
                      <Clock className="w-3 h-3" />
                      <span>{scenePacing.label}</span>
                    </span>
                    {scenePacing.status !== 'perfect' && scenePacing.words > 0 && scenePacing.suggestedSec !== activeScene.durationSec && (
                      <button
                        type="button"
                        onClick={() => updateScene({ durationSec: scenePacing.suggestedSec })}
                        className="px-2 py-0.5 rounded bg-[#173F35] text-white text-[10px] font-semibold cursor-pointer hover:bg-[#1E5144]"
                      >
                        Match {scenePacing.suggestedSec}s
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  ref={voiceoverRef}
                  rows={3}
                  value={activeScene.voiceoverText}
                  onChange={(e) => updateScene({ voiceoverText: e.target.value })}
                  placeholder='Write spoken commentary... use [PAUSE 0.5s] or [SLOW] for delivery cues.'
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed"
                />
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-semibold text-slate-500 mr-1">Kazakh:</span>
                  {KAZAKH_SPECIAL_LETTERS.map((ch) => {
                    const out = kzLowercase ? ch.toLowerCase() : ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleInsertStageCue(out)}
                        className="w-6 h-6 rounded bg-white border border-[#E2DDD0] hover:border-[#9B7845] text-[11px] font-bold text-[#173F35] cursor-pointer"
                      >
                        {out}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setKzLowercase((v) => !v)}
                    className="px-1.5 h-6 rounded bg-[#ECE8DB] text-[10px] font-bold text-[#173F35] cursor-pointer ml-1"
                  >
                    {kzLowercase ? 'aa' : 'AA'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-500">Cue:</span>
                  {STAGE_CUE_CHIPS.map((chip) => (
                    <button
                      key={chip.token}
                      type="button"
                      onClick={() => handleInsertStageCue(chip.token)}
                      className="px-2 py-0.5 rounded bg-white border border-[#E2DDD0] hover:border-[#9B7845] text-[10px] font-mono-data font-semibold text-[#173F35] cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                  <span className="ml-auto text-[10px] text-slate-500 tabular-nums">
                    {scenePacing.words} words{scenePacing.pauses ? ` · ${scenePacing.pauses} pause${scenePacing.pauses === 1 ? '' : 's'}` : ''}
                  </span>
                </div>
              </div>

              {/* Emphasis Words, Delivery Direction & Camera Cue */}
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Gold Emphasis Words (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={activeScene.emphasisWords || ''}
                    placeholder="e.g. Сәлем, Рақмет, Qazaqsha"
                    onChange={(e) => updateScene({ emphasisWords: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Vocal Delivery Direction (Teleprompter only)
                  </span>
                  <input
                    type="text"
                    value={activeScene.deliveryNote || ''}
                    placeholder="e.g. Smile warmly; pause before Kazakh phrase"
                    onChange={(e) => updateScene({ deliveryNote: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-[11px] font-semibold text-slate-700">Camera &amp; Visual Direction Cue</span>
                <input
                  type="text"
                  value={activeScene.visualCue}
                  onChange={(e) => updateScene({ visualCue: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </label>

              {/* Studio Voice, Drill Mode & Auto-Ducked Ambient Bed */}
              <div className="pt-3 border-t border-[#E2DDD0] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#173F35]">
                    Studio Voice Mastering ({activeVoice})
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={ttsLoading}
                      onClick={() => void synthesizeKazakhVoiceover()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[11px] font-semibold text-[#173F35] cursor-pointer disabled:opacity-50"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#9B7845]" />
                      <span>Voice S{safeSceneIdx + 1}</span>
                    </button>
                    <button
                      type="button"
                      disabled={ttsLoading}
                      onClick={() => void handleSynthesizeFullReel()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#173F35] hover:bg-[#1E5144] border border-[#9B7845] text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#E7D8BE]" />
                      <span>
                        {ttsBatchProgress
                          ? `Mastering ${ttsBatchProgress}...`
                          : `Master Full Reel (${scenes.length} scenes · WAV)`}
                      </span>
                    </button>
                  </div>
                </div>

                {/* TTS Mode per scene */}
                <div className="grid grid-cols-3 gap-1.5">
                  {REEL_TTS_MODES.map((tm) => {
                    const selected = activeTtsMode === tm.id;
                    return (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => updateScene({ ttsMode: tm.id })}
                        title={tm.description}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0F2447] text-white border-[#0F2447]'
                            : 'bg-white text-[#173F35] border-slate-200 hover:border-[#9B7845]'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{tm.label}</div>
                        <div className={`text-[10px] truncate ${selected ? 'text-slate-200' : 'text-slate-500'}`}>
                          {tm.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 5 Voices */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {REEL_TTS_VOICES.map((voice) => {
                    const selected = activeVoice === voice.id;
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => {
                          setSelectedVoice(voice.id);
                          updateScene({ ttsVoice: voice.id });
                        }}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#173F35] text-white border-[#173F35]'
                            : 'bg-white text-[#173F35] border-slate-200 hover:border-[#9B7845]'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{voice.label}</div>
                        <div className={`text-[10px] truncate ${selected ? 'text-[#E7D8BE]' : 'text-slate-500'}`}>
                          {voice.style}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Ambient Bed Preset + Sidechain Auto-Duck Volume */}
                <div className="rounded-lg bg-white border border-[#E2DDD0] p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#173F35]">
                      <Music2 className="w-3.5 h-3.5 text-[#9B7845]" />
                      <span>Ambient Bed (Auto-Ducked Under Speech)</span>
                    </span>
                    {audioBedPreset !== 'none' && (
                      <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
                        <span>Level {Math.round((audioBedVolume / 0.35) * 100)}%</span>
                        <input
                          type="range"
                          min={5}
                          max={35}
                          value={Math.round(audioBedVolume * 100)}
                          onChange={(e) => setAudioBedVolume(Number(e.target.value) / 100)}
                          className="w-20 accent-[#173F35]"
                        />
                      </label>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {REEL_AUDIO_BED_PRESETS.map((bed) => {
                      const selected = audioBedPreset === bed.id;
                      return (
                        <button
                          key={bed.id}
                          type="button"
                          onClick={() => setAudioBedPreset(bed.id)}
                          title={bed.description}
                          className={`px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                            selected
                              ? 'bg-[#173F35] text-white border-[#173F35]'
                              : 'bg-[#F5F5F0] text-[#173F35] border-[#E2DDD0] hover:border-[#9B7845]'
                          }`}
                        >
                          {bed.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Teleprompter Pro Full-Screen Modal */}
        {showTeleprompter && (
          <div className="fixed inset-0 z-50 bg-[#0B1B16]/96 backdrop-blur-sm flex flex-col text-[#F5F5F0]">
            <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#102922]">
              <div className="flex items-center gap-2.5">
                <Captions className="w-5 h-5 text-[#C4A063]" />
                <div>
                  <div className="text-sm font-bold flex items-center gap-2">
                    <span>{activeItem.title} — Teleprompter Pro</span>
                    {recordingMic && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-[10px] font-bold uppercase tracking-wider">
                        ON AIR
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#DCE7E0]/80">
                    {scenes.length} scenes · {totalSec}s total · Gold pills are silent cues
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Real-time Mic VU Meter */}
                {recordingMic && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/35 border border-white/15">
                    <span className="text-[10px] font-mono-data text-[#DCE7E0]">MIC</span>
                    <div className="w-20 h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-75 ${
                          micLevel > 0.8 ? 'bg-rose-500' : micLevel > 0.45 ? 'bg-[#C4A063]' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${Math.max(4, Math.round(micLevel * 100))}%` }}
                      />
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-1.5 text-[11px] text-[#DCE7E0]">
                  <span>Size</span>
                  <input
                    type="range"
                    min={20}
                    max={44}
                    value={teleprompterFontPx}
                    onChange={(e) => setTeleprompterFontPx(Number(e.target.value))}
                    className="w-16 accent-[#C4A063]"
                  />
                </label>

                <label className="flex items-center gap-1.5 text-[11px] text-[#DCE7E0]">
                  <span>{teleprompterSpeed.toFixed(1)}×</span>
                  <input
                    type="range"
                    min={5}
                    max={20}
                    value={Math.round(teleprompterSpeed * 10)}
                    onChange={(e) => setTeleprompterSpeed(Number(e.target.value) / 10)}
                    className="w-16 accent-[#C4A063]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setTeleprompterMirror((m) => !m)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    teleprompterMirror
                      ? 'bg-[#C4A063] text-[#102922] border-[#C4A063]'
                      : 'border-white/20 text-white hover:bg-white/10'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Mirror</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (teleprompterScrollRef.current) teleprompterScrollRef.current.scrollTop = 0;
                    setTeleprompterAutoScroll(false);
                    setTeleprompterCountdown(3);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>3-2-1 &amp; Record</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!teleprompterAutoScroll && teleprompterScrollRef.current) {
                      const el = teleprompterScrollRef.current;
                      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
                        el.scrollTop = 0;
                      }
                    }
                    setTeleprompterAutoScroll((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C4A063] text-[#102922] text-xs font-bold cursor-pointer hover:bg-[#D5B57B]"
                >
                  {teleprompterAutoScroll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{teleprompterAutoScroll ? 'Pause' : 'Scroll'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void toggleMicRecording()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    recordingMic ? 'bg-rose-600 text-white' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {recordingMic ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{recordingMic ? 'Stop' : 'Mic'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTeleprompterAutoScroll(false);
                    setTeleprompterCountdown(null);
                    setShowTeleprompter(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold cursor-pointer hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {teleprompterCountdown !== null && (
              <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center pointer-events-none">
                <div className="w-36 h-36 rounded-full border-4 border-[#C4A063] bg-[#102922] flex flex-col items-center justify-center">
                  <div className="text-6xl font-bold text-[#E7D8BE] tabular-nums">
                    {teleprompterCountdown > 0 ? teleprompterCountdown : 'GO'}
                  </div>
                </div>
              </div>
            )}

            <div
              ref={teleprompterScrollRef}
              className={`flex-1 overflow-y-auto px-6 py-10 space-y-12 max-w-4xl mx-auto w-full ${
                teleprompterMirror ? '-scale-x-100' : ''
              }`}
            >
              {scenes.map((sc, idx) => {
                const rawScript =
                  sc.voiceoverText || stripStageDirectionsForCaption(`${sc.onScreenKazakh} — ${sc.subtitleEn}`);
                const parts = rawScript.split(/(\[[^\]]+\])/g);
                return (
                  <div
                    id={`tele-scene-${idx}`}
                    key={sc.id || idx}
                    className="space-y-3 border-b border-white/10 pb-10"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-data uppercase tracking-wider text-[#C4A063]">
                      <span>
                        Scene {idx + 1}/{scenes.length} · {sc.durationSec}s
                      </span>
                      <span className="text-white/40">|</span>
                      <span className="text-[#DCE7E0]">{sc.title}</span>
                    </div>
                    {sc.deliveryNote && (
                      <div className="text-sm italic text-[#E7D8BE]/85">
                        Direction: {sc.deliveryNote}
                      </div>
                    )}
                    <p
                      className="font-semibold leading-snug tracking-tight text-white"
                      style={{ fontSize: `${teleprompterFontPx}px` }}
                    >
                      {parts.map((part, pIdx) =>
                        /^\[[^\]]+\]$/.test(part) ? (
                          <span
                            key={pIdx}
                            className="inline-block mx-1 px-2 py-0.5 rounded bg-[#C4A063]/20 text-[#E7D8BE] text-[0.58em] align-middle font-mono-data uppercase"
                          >
                            {part.slice(1, -1)}
                          </span>
                        ) : (
                          <span key={pIdx}>{part}</span>
                        )
                      )}
                    </p>
                    <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-lg font-bold text-[#E7D8BE]">{sc.onScreenKazakh}</span>
                      <span className="text-sm font-mono-data text-[#DCE7E0]/80">{sc.translit}</span>
                      <span className="text-sm text-white/75">{sc.subtitleEn}</span>
                    </div>
                  </div>
                );
              })}
              <div className="h-44" />
            </div>

            {/* Scene Quick-Jump Bar */}
            <div className="px-5 py-2.5 border-t border-white/10 bg-[#102922] flex flex-wrap items-center justify-center gap-1.5">
              {scenes.map((sc, idx) => (
                <button
                  key={sc.id || idx}
                  type="button"
                  onClick={() => {
                    const node = document.getElementById(`tele-scene-${idx}`);
                    node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-[#C4A063] hover:text-[#102922] text-[11px] font-semibold tabular-nums cursor-pointer transition-colors"
                >
                  S{idx + 1} · {sc.durationSec}s
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Animation Studio Mode (preserved cleanly)
  const animCfg = activeItem.animationConfig;
  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-[#173F35]">
            <Sparkles className="w-4 h-4 text-[#9B7845]" />
            <span>Live Motion Canvas (540×540 GIF / Video)</span>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {animCfg.durationSec}s loop
          </span>
        </div>

        <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-3 flex justify-center">
          <canvas
            ref={animCanvasRef}
            width={540}
            height={540}
            className="w-full max-w-[380px] aspect-square rounded-lg border border-slate-200 bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAnimPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold cursor-pointer"
          >
            {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{animPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAnimProgress(0);
              setAnimPlaying(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportAnimationGif()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] disabled:opacity-50 cursor-pointer ml-auto"
          >
            <Download className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>{exporting ? 'Encoding GIF...' : 'Export Animated GIF'}</span>
          </button>
        </div>

        {notice && (
          <div
            className={`text-xs font-semibold ${
              noticeIsError ? 'text-amber-800' : 'text-emerald-700'
            }`}
          >
            {notice}
          </div>
        )}
      </div>

      <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-[#173F35]">
              Animation &amp; Motion Preset Controls
            </h3>
            <p className="text-xs text-slate-500">
              Preview kinetic Kazakh typography, pronunciation waveforms, drifting motifs, and export real looping GIFs.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveDraft(activeItem, `Updated animation (${animCfg.preset})`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] hover:bg-[#1E5144] text-white text-xs font-semibold border border-[#9B7845] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#E7D8BE]" />
            <span>{saving ? 'Saving...' : 'Save Preset'}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {ANIMATION_MOTION_PRESETS.map((preset) => {
            const active = animCfg.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateAnim({ preset: preset.id as AnimationMotionPreset })}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#173F35] text-white border-[#173F35]'
                    : 'bg-[#F5F5F0] text-[#173F35] border-[#E2DDD0] hover:bg-[#ECE8DB]'
                }`}
              >
                <div className="text-xs font-bold">{preset.label}</div>
                <div className={`text-[11px] mt-1 ${active ? 'text-[#DCE7E0]' : 'text-slate-600'}`}>
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Playback Speed</span>
            <select
              value={animCfg.speed}
              onChange={(e) => updateAnim({ speed: e.target.value as StudioAnimationConfig['speed'] })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="slow">Slow Study Pace</option>
              <option value="normal">Natural Editorial</option>
              <option value="snappy">Snappy Hook</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Loop Duration (sec)</span>
            <input
              type="number"
              min={2}
              max={10}
              value={animCfg.durationSec}
              onChange={(e) => updateAnim({ durationSec: Number(e.target.value) || 4 })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-slate-700">Background Ornament</span>
            <select
              value={animCfg.bgMotion}
              onChange={(e) =>
                updateAnim({ bgMotion: e.target.value as StudioAnimationConfig['bgMotion'] })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="ornament_drift">Drifting Oyu-Örnek</option>
              <option value="subtle_pan">Subtle Pan</option>
              <option value="static">Static Border</option>
            </select>
          </label>
        </div>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-slate-700">
            Kazakh Letters to Highlight in Heritage Gold (for Vowel/Sound Highlight preset)
          </span>
          <input
            type="text"
            value={animCfg.highlightKazakhLetters}
            onChange={(e) => updateAnim({ highlightKazakhLetters: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-[#173F35]"
          />
        </label>
      </div>
    </div>
  );
}
