import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  Captions,
  Sparkles,
  Trophy,
  Check,
  Shuffle,
  Gamepad2,
  Headphones,
} from 'lucide-react';
import steppeImg from '../assets/images/kazakh_steppe_heritage_1796591676336.jpg';
import teaImg from '../assets/images/kazakh_hospitality_tea_1796591677237.jpg';
import bazaarImg from '../assets/images/kazakh_bazaar_numbers_1796591678380.jpg';
import familyImg from '../assets/images/kazakh_family_home_1796591679527.jpg';
import cityImg from '../assets/images/kazakh_everyday_city_1796591678147.jpg';
import type { CourseVideoLesson, ModuleImageKey, VocabWord } from '../types';
import { playKazakhVoice, stopKazakhSpeech } from '../utils/audio';
import { AudioControls, PronunciationCard } from './KazakhUI';

export const MODULE_MEDIA_MAP: Record<ModuleImageKey, { src: string; alt: string; caption: string }> = {
  steppe: {
    src: steppeImg,
    alt: 'Kazakhstan sunlit steppe with traditional white yurt and Alatau mountains',
    caption: 'Kazakh Steppe & Heritage',
  },
  tea: {
    src: teaImg,
    alt: 'Traditional Kazakh dastarkhan tea table with porcelain kesse bowl, baursak, and apples',
    caption: 'Kazakh Hospitality & Dastarkhan',
  },
  bazaar: {
    src: bazaarImg,
    alt: 'Sunny open-air Almaty Green Bazaar fruit and bread market',
    caption: 'Kazakh Bazaar & Everyday Shopping',
  },
  family: {
    src: familyImg,
    alt: 'Warm multi-generational Kazakh family reading together in a bright home with a dombra',
    caption: 'Kazakh Family & Home Life',
  },
  city: {
    src: cityImg,
    alt: 'Lively sunlit pedestrian avenue and cafe terrace in Astana, Kazakhstan',
    caption: 'Modern Kazakhstan Everyday Life',
  },
};

export function ModuleHeroIllustration({
  imageKey = 'steppe',
  moduleNumber,
  title,
  estimatedHours,
}: {
  imageKey?: ModuleImageKey;
  moduleNumber: number;
  title: string;
  estimatedHours?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const media = MODULE_MEDIA_MAP[imageKey] || MODULE_MEDIA_MAP.steppe;

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-[#0F2447] min-h-48 sm:min-h-56">
      {!imgFailed ? (
        <img
          src={media.src}
          alt={media.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-48 sm:h-60 object-cover object-center"
        />
      ) : (
        <div className="w-full h-48 sm:h-60 bg-gradient-to-br from-[#0F2447] via-[#1E4D8C] to-teal-700" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-white space-y-1">
        <div className="text-xs font-medium text-teal-300">
          Module {moduleNumber} · {media.caption}
          {estimatedHours ? ` · ${estimatedHours}` : ''}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">{title}</h1>
      </div>
    </div>
  );
}

/**
 * Interactive synchronized canvas + audio video lesson player.
 * Uses real Kazakh neural TTS audio synced scene-by-scene over animated visual canvas frames.
 */
export function KazakhVideoLesson({
  lesson,
  imageKey = 'steppe',
  showTransliteration,
}: {
  lesson: CourseVideoLesson;
  imageKey?: ModuleImageKey;
  showTransliteration: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [slow, setSlow] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const playingRef = useRef(false);
  const sceneIdxRef = useRef(0);
  const slowRef = useRef(false);

  const media = MODULE_MEDIA_MAP[imageKey] || MODULE_MEDIA_MAP.steppe;
  const scenes = lesson.scenes;
  const currentScene = scenes[sceneIdx] || scenes[0];

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    sceneIdxRef.current = sceneIdx;
  }, [sceneIdx]);

  useEffect(() => {
    slowRef.current = slow;
  }, [slow]);

  // Reset on lesson change
  useEffect(() => {
    stopKazakhSpeech();
    setPlaying(false);
    setSpeaking(false);
    setSceneIdx(0);
    return () => {
      stopKazakhSpeech();
    };
  }, [lesson.title]);

  // Load background illustration for canvas
  useEffect(() => {
    const img = new Image();
    img.src = media.src;
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, [media.src]);

  // Canvas animation loop
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;
      const t = (now - start) / 1000;

      ctx.clearRect(0, 0, W, H);

      // Background image with gentle motion when playing
      const bg = bgImgRef.current;
      if (bg && bg.complete && bg.naturalWidth > 0) {
        const scale = playingRef.current ? 1.04 + Math.sin(t * 0.45) * 0.03 : 1.02;
        const dw = W * scale;
        const dh = H * scale;
        const dx = (W - dw) / 2 + (playingRef.current ? Math.cos(t * 0.35) * 10 : 0);
        const dy = (H - dh) / 2;
        ctx.drawImage(bg, dx, dy, dw, dh);
      } else {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#0F2447');
        g.addColorStop(1, '#1E4D8C');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Scrim for crystal clear contrast
      const scrim = ctx.createLinearGradient(0, 0, 0, H);
      scrim.addColorStop(0, 'rgba(15, 36, 71, 0.72)');
      scrim.addColorStop(0.5, 'rgba(15, 36, 71, 0.58)');
      scrim.addColorStop(1, 'rgba(8, 21, 44, 0.90)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);

      // Top chapter bar
      ctx.fillStyle = 'rgba(20, 184, 166, 0.92)';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${currentScene.title}`, 44, 52);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
      const badgeText = `Scene ${sceneIdx + 1} / ${scenes.length} · ${slow ? '0.75x Slow' : '1.0x Normal'}`;
      const bw = ctx.measureText(badgeText).width;
      ctx.fillText(badgeText, W - bw - 44, 52);

      // Center Kazakh phrase card
      const kzText = currentScene.kz;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      const baseFont = kzText.length > 38 ? 34 : kzText.length > 26 ? 40 : 48;
      ctx.font = `700 ${baseFont}px "Plus Jakarta Sans", system-ui, sans-serif`;

      // Simple line wrap for canvas
      const words = kzText.split(' ');
      const lines: string[] = [];
      let cur = '';
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(test).width > W - 120 && cur) {
          lines.push(cur);
          cur = word;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);

      const startY = H / 2 - ((lines.length - 1) * (baseFont + 10)) / 2 - 14;
      lines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, startY + idx * (baseFont + 12));
      });

      // Audio visualizer wave bar
      const barCount = 24;
      const barSpan = barCount * 14;
      const barStartX = W / 2 - barSpan / 2;
      const barY = startY + lines.length * (baseFont + 12) + 18;
      for (let i = 0; i < barCount; i++) {
        const amp = speaking
          ? 8 + Math.abs(Math.sin(t * 7.5 + i * 0.65)) * 22
          : playingRef.current
          ? 5 + Math.abs(Math.sin(t * 3 + i * 0.4)) * 7
          : 4;
        ctx.fillStyle = speaking ? '#2DD4BF' : 'rgba(255,255,255,0.35)';
        ctx.fillRect(barStartX + i * 14, barY - amp / 2, 7, amp);
      }

      // Captions (English + optional Transliteration)
      if (showCaptions) {
        if (showTransliteration) {
          ctx.fillStyle = '#99F6E4';
          ctx.font = 'italic 500 21px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillText(currentScene.translit, W / 2, H - 96);
        }
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(currentScene.en, W / 2, H - 62);
      }

      // Bottom progress bar
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, H - 8, W, 8);
      ctx.fillStyle = '#14B8A6';
      ctx.fillRect(0, H - 8, ((sceneIdx + 1) / Math.max(1, scenes.length)) * W, 8);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [currentScene, sceneIdx, scenes.length, showCaptions, showTransliteration, slow, speaking]);

  const playSceneAudio = async (idx: number, autoAdvance: boolean) => {
    const target = scenes[idx];
    if (!target) return;
    setSceneIdx(idx);
    await playKazakhVoice(target.kz, {
      slow: slowRef.current,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false);
        if (autoAdvance && playingRef.current) {
          const next = idx + 1;
          if (next < scenes.length) {
            window.setTimeout(() => {
              if (playingRef.current) {
                void playSceneAudio(next, true);
              }
            }, 900);
          } else {
            setPlaying(false);
          }
        }
      },
      onError: () => {
        setSpeaking(false);
        setPlaying(false);
      },
    });
  };

  const togglePlay = () => {
    if (playing) {
      playingRef.current = false;
      setPlaying(false);
      setSpeaking(false);
      stopKazakhSpeech();
    } else {
      playingRef.current = true;
      setPlaying(true);
      void playSceneAudio(sceneIdx, true);
    }
  };

  const jumpScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    stopKazakhSpeech();
    setSpeaking(false);
    setSceneIdx(clamped);
    if (playingRef.current) {
      void playSceneAudio(clamped, true);
    }
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0F2447]">{lesson.title}</h3>
          <p className="text-xs text-slate-600">
            {lesson.subtitle} · {lesson.durationLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSlow((s) => !s)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              slow
                ? 'bg-teal-50 border-teal-400 text-teal-800'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {slow ? 'Speed: 0.75x Slow' : 'Speed: 1.0x Normal'}
          </button>
          <button
            type="button"
            onClick={() => setShowCaptions((c) => !c)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              showCaptions
                ? 'bg-[#0F2447] border-[#0F2447] text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <Captions className="w-3.5 h-3.5" />
            <span>Captions</span>
          </button>
        </div>
      </div>

      {/* Interactive 16:9 Canvas Stage */}
      <div className="bg-[#08152C] relative">
        <canvas
          ref={canvasRef}
          width={960}
          height={500}
          onClick={togglePlay}
          className="w-full h-auto block cursor-pointer"
        />
      </div>

      {/* Playback Controls + Coach Tip */}
      <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{playing ? 'Pause Video' : 'Play Video Lesson'}</span>
            </button>
            <button
              type="button"
              onClick={() => jumpScene(sceneIdx - 1)}
              disabled={sceneIdx === 0}
              aria-label="Previous scene"
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => jumpScene(sceneIdx + 1)}
              disabled={sceneIdx === scenes.length - 1}
              aria-label="Next scene"
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playingRef.current = true;
                setPlaying(true);
                void playSceneAudio(0, true);
              }}
              aria-label="Restart video lesson"
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playingRef.current = false;
              setPlaying(false);
              void playSceneAudio(sceneIdx, false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Replay This Scene Audio</span>
          </button>
        </div>

        <div className="rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
          <strong className="text-[#0F2447]">Coach tip:</strong> {currentScene.tip}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {scenes.map((sc, i) => (
            <button
              key={sc.title}
              type="button"
              onClick={() => jumpScene(i)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                i === sceneIdx
                  ? 'bg-[#0F2447] text-white border-[#0F2447]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-teal-500'
              }`}
            >
              {i + 1}. {sc.title.split('·')[1]?.trim() || sc.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive batch vocabulary deck for 50+ words per module.
 */
export function KazakhFlashDeck({
  words,
  learnedIds,
  showTranslit,
  onToggleLearned,
  onMarkBatchLearned,
}: {
  words: VocabWord[];
  learnedIds: string[];
  showTranslit: boolean;
  onToggleLearned: (id: string) => void;
  onMarkBatchLearned: (ids: string[]) => void;
}) {
  const BATCH_SIZE = 10;
  const totalBatches = Math.max(1, Math.ceil(words.length / BATCH_SIZE));
  const [batchIdx, setBatchIdx] = useState(0);
  const [view, setView] = useState<'grid' | 'flip'>('grid');
  const [flipIdx, setFlipIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const safeBatch = Math.min(batchIdx, totalBatches - 1);
  const batchWords = words.slice(safeBatch * BATCH_SIZE, (safeBatch + 1) * BATCH_SIZE);
  const learnedInModule = words.filter((w) => learnedIds.includes(w.id)).length;
  const activeFlip = batchWords[flipIdx % Math.max(1, batchWords.length)] || words[0];

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-teal-700 tabular-nums">
            Module Vocabulary Progress · {learnedInModule} / {words.length} words mastered
          </div>
          <h3 className="text-lg font-bold text-[#0F2447]">
            Batch {safeBatch + 1} of {totalBatches} ({batchWords.length} words)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                view === 'grid' ? 'bg-white text-[#0F2447] shadow-sm' : 'text-slate-600'
              }`}
            >
              Cards & Audio
            </button>
            <button
              type="button"
              onClick={() => {
                setView('flip');
                setFlipIdx(0);
                setFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                view === 'flip' ? 'bg-white text-[#0F2447] shadow-sm' : 'text-slate-600'
              }`}
            >
              Flashcard Drill
            </button>
          </div>
          <button
            type="button"
            onClick={() => onMarkBatchLearned(batchWords.map((w) => w.id))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark Batch Learned</span>
          </button>
        </div>
      </div>

      {/* Batch Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: totalBatches }, (_, i) => {
          const slice = words.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
          const doneCount = slice.filter((w) => learnedIds.includes(w.id)).length;
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                setBatchIdx(i);
                setFlipIdx(0);
                setFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer ${
                safeBatch === i
                  ? 'bg-[#0F2447] text-white border-[#0F2447]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-500'
              }`}
            >
              Words {i * BATCH_SIZE + 1}–{i * BATCH_SIZE + slice.length} ({doneCount}/{slice.length})
            </button>
          );
        })}
      </div>

      {view === 'flip' && activeFlip ? (
        <div className="max-w-lg mx-auto space-y-4">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-60 rounded-xl bg-white border border-slate-200 hover:border-teal-500 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
          >
            <span className="text-xs font-semibold text-teal-700 mb-3">
              {flipped ? 'English meaning & example (tap to flip)' : 'Kazakh word (tap to reveal)'}
            </span>
            {!flipped ? (
              <>
                <div className="text-3xl sm:text-4xl font-bold text-[#0F2447]">{activeFlip.kz}</div>
                <div className="text-xs text-slate-500 mt-2">
                  {activeFlip.syllables} · {activeFlip.guide}
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-[#0F2447]">{activeFlip.en}</div>
                <div className="text-sm text-slate-700 mt-3 font-medium">{activeFlip.exampleKz}</div>
                <div className="text-xs text-slate-500 mt-1">{activeFlip.exampleEn}</div>
              </>
            )}
          </button>

          <div className="flex items-center justify-between gap-2">
            <AudioControls text={activeFlip.kz} compact />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onToggleLearned(activeFlip.id)}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                  learnedIds.includes(activeFlip.id)
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {learnedIds.includes(activeFlip.id) ? 'Mastered ✓' : 'Mark Learned'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setFlipIdx((i) => (i + 1) % batchWords.length);
                }}
                className="px-4 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold cursor-pointer"
              >
                Next ({(flipIdx % batchWords.length) + 1}/{batchWords.length}) →
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {batchWords.map((v) => {
            const mastered = learnedIds.includes(v.id);
            return (
              <div key={v.id} className="space-y-2">
                <PronunciationCard
                  kz={v.kz}
                  en={v.en}
                  translit={v.translit}
                  guide={v.guide}
                  syllables={v.syllables}
                  showTranslit={showTranslit}
                />
                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="text-slate-600 truncate max-w-[70%]">
                    <strong className="text-[#0F2447]">{v.exampleKz}</strong> — {v.exampleEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleLearned(v.id)}
                    className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer shrink-0 ${
                      mastered
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-teal-500'
                    }`}
                  >
                    {mastered ? 'Learned ✓' : 'Mark Learned'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Interactive Memory & Speed Word Match Game across rounds of 6 words.
 */
export function KazakhMatchGame({ words }: { words: VocabWord[] }) {
  const [roundOffset, setRoundOffset] = useState(0);
  const [selectedKz, setSelectedKz] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);

  const roundWords = useMemo(() => {
    if (words.length === 0) return [];
    const out: VocabWord[] = [];
    for (let i = 0; i < Math.min(6, words.length); i++) {
      out.push(words[(roundOffset + i) % words.length]);
    }
    return out;
  }, [words, roundOffset]);

  const shuffledEnglish = useMemo(() => {
    const copy = [...roundWords];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 5 + roundOffset + 3) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [roundWords, roundOffset]);

  const handleKzClick = (w: VocabWord) => {
    if (matchedIds.includes(w.id)) return;
    setSelectedKz(w.id);
    setWrongPair(false);
    void playKazakhVoice(w.kz);
  };

  const handleEnClick = (w: VocabWord) => {
    if (!selectedKz || matchedIds.includes(w.id)) return;
    setMoves((m) => m + 1);
    if (selectedKz === w.id) {
      setMatchedIds((prev) => [...prev, w.id]);
      setStreak((s) => s + 1);
      setSelectedKz(null);
      setWrongPair(false);
    } else {
      setStreak(0);
      setWrongPair(true);
      window.setTimeout(() => setWrongPair(false), 500);
    }
  };

  const nextRound = () => {
    setRoundOffset((o) => (o + 6) % Math.max(1, words.length));
    setMatchedIds([]);
    setSelectedKz(null);
    setWrongPair(false);
  };

  const allMatched = roundWords.length > 0 && matchedIds.length === roundWords.length;

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
            <Gamepad2 className="w-4 h-4" />
            <span>Audio Word Match Arena</span>
          </div>
          <h3 className="text-lg font-bold text-[#0F2447]">Tap a Kazakh word (hear it!) then tap its English meaning</h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
          <span className="text-slate-600">Combo: <strong className="text-teal-700">{streak}</strong></span>
          <span className="text-slate-600">Moves: <strong className="text-[#0F2447]">{moves}</strong></span>
          <button
            type="button"
            onClick={nextRound}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>New Set of 6</span>
          </button>
        </div>
      </div>

      {allMatched ? (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-emerald-700" />
            <div>
              <div className="font-bold text-emerald-900">Round Cleared!</div>
              <div className="text-xs text-emerald-800">Play another set of 6 words from this module.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={nextRound}
            className="px-4 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold hover:bg-[#1E4D8C] cursor-pointer"
          >
            Next 6 Words →
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">Kazakh (tap to hear & select)</p>
            {roundWords.map((w) => {
              const matched = matchedIds.includes(w.id);
              const selected = selectedKz === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={matched}
                  onClick={() => handleKzClick(w)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-bold transition-colors cursor-pointer flex items-center justify-between ${
                    matched
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-65'
                      : selected
                      ? 'bg-[#0F2447] border-[#0F2447] text-white'
                      : 'bg-slate-50 border-slate-200 text-[#0F2447] hover:border-teal-500'
                  }`}
                >
                  <span>{w.kz}</span>
                  <Volume2 className="w-4 h-4 shrink-0 opacity-75" />
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">English meaning</p>
            {shuffledEnglish.map((w) => {
              const matched = matchedIds.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={matched || !selectedKz}
                  onClick={() => handleEnClick(w)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    matched
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-65'
                      : wrongPair && selectedKz
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-[#1E4D8C] disabled:opacity-60'
                  }`}
                >
                  {w.en}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Interactive Listen & Catch Speed Challenge across module words.
 */
export function KazakhAudioSprint({ words }: { words: VocabWord[] }) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const target = words[(round * 7) % Math.max(1, words.length)];
  const options = useMemo(() => {
    if (!target || words.length < 4) return words.slice(0, 4);
    const list: VocabWord[] = [target];
    let step = 3;
    while (list.length < 4 && step < words.length + 10) {
      const cand = words[((round * 7) + step) % words.length];
      if (!list.some((x) => x.id === cand.id)) list.push(cand);
      step += 5;
    }
    return list.sort((a, b) => a.en.localeCompare(b.en));
  }, [target, words, round]);

  if (!target) return null;

  const choose = (w: VocabWord) => {
    if (pickedId) return;
    setPickedId(w.id);
    if (w.id === target.id) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const next = () => {
    setPickedId(null);
    setRound((r) => r + 1);
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D8C]">
            <Headphones className="w-4 h-4" />
            <span>Listen & Catch Audio Sprint</span>
          </div>
          <h3 className="text-lg font-bold text-[#0F2447]">Press Listen, hear the Kazakh word, and pick its meaning</h3>
        </div>
        <div className="text-xs font-semibold text-slate-600 tabular-nums">
          Score: <strong className="text-[#0F2447]">{score}</strong> · Streak: <strong className="text-teal-700">{streak}</strong>
        </div>
      </div>

      <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          {pickedId ? (
            <span>
              Word: <strong className="text-[#0F2447] text-sm">{target.kz}</strong> ({target.guide})
            </span>
          ) : (
            <span>Click Listen (or Slow) to hear the mystery word</span>
          )}
        </div>
        <AudioControls text={target.kz} />
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        {options.map((opt) => {
          const isTarget = opt.id === target.id;
          const isPicked = pickedId === opt.id;
          let cls = 'bg-white border-slate-200 text-slate-800 hover:border-[#1E4D8C]';
          if (pickedId) {
            if (isTarget) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
            else if (isPicked) cls = 'bg-rose-50 border-rose-400 text-rose-900';
          }
          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(pickedId)}
              onClick={() => choose(opt)}
              className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${cls}`}
            >
              {opt.en}
            </button>
          );
        })}
      </div>

      {pickedId && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next Audio Word →</span>
          </button>
        </div>
      )}
    </div>
  );
}
