import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AudioLines,
  CheckCircle2,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { VocabWord } from '../types';
import {
  blobToBase64,
  fetchKazakhAudioBytes,
  isSpeechRecognitionSupported,
  playKazakhVoice,
  startKazakhRecognition,
  stopKazakhSpeech,
} from '../utils/audio';
import {
  buildSyllableGuideProfile,
  comparePronunciationContours,
  decodeAudioBytesToProfile,
  decodeBlobToProfile,
  estimatePitchHz,
  getKazakhPhoneticTips,
  type PitchContourProfile,
  type PronunciationComparison,
} from '../utils/pitchAnalysis';

interface AttemptRecord {
  id: number;
  overall: number;
  intonation: number | null;
  rhythm: number;
  paceLabel: string;
}

const FEATURED_LETTERS = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];

function pickFeaturedWords(words: VocabWord[]): VocabWord[] {
  const special = words.filter((w) =>
    FEATURED_LETTERS.some((ch) => w.kz.toUpperCase().includes(ch))
  );
  const pool = special.length >= 10 ? special : words;
  return pool.slice(0, 24);
}

function scoreTone(score: number | null): { bg: string; text: string; label: string } {
  if (score === null) {
    return { bg: 'bg-slate-100 border-slate-200', text: 'text-slate-600', label: 'N/A' };
  }
  if (score >= 82) {
    return { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-900', label: 'Strong' };
  }
  if (score >= 62) {
    return { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-900', label: 'Close' };
  }
  return { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-900', label: 'Keep trying' };
}

export function PronunciationLab({
  words,
  initialWord,
  showTransliteration = true,
  onPracticeComplete,
  onClose,
}: {
  words: VocabWord[];
  initialWord?: VocabWord;
  showTransliteration?: boolean;
  onPracticeComplete?: () => void;
  onClose?: () => void;
}) {
  const featured = useMemo(() => pickFeaturedWords(words), [words]);
  const [selectedWordId, setSelectedWordId] = useState<string>(
    initialWord?.id || featured[0]?.id || words[0]?.id || ''
  );

  useEffect(() => {
    if (initialWord?.id) {
      setSelectedWordId(initialWord.id);
    }
  }, [initialWord?.id]);

  const targetWord = useMemo(
    () =>
      words.find((w) => w.id === selectedWordId) ||
      initialWord ||
      featured[0] ||
      words[0],
    [words, selectedWordId, initialWord, featured]
  );

  const [nativeProfile, setNativeProfile] = useState<PitchContourProfile | null>(null);
  const [nativeLoading, setNativeLoading] = useState(false);
  const [nativeStatus, setNativeStatus] = useState<string>('');
  const [isPlayingNative, setIsPlayingNative] = useState(false);
  const [isPlayingMine, setIsPlayingMine] = useState(false);
  const [isComparingAb, setIsComparingAb] = useState(false);

  const [recording, setRecording] = useState(false);
  const [liveHz, setLiveHz] = useState(0);
  const [liveLevel, setLiveLevel] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [learnerUrl, setLearnerUrl] = useState('');
  const [learnerBlob, setLearnerBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState('');
  const [comparison, setComparison] = useState<PronunciationComparison | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);

  // Optional consented AI coaching
  const [consentUpload, setConsentUpload] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recAudioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const liveSamplesRef = useRef<number[]>([]);
  const chunksRef = useRef<Blob[]>([]);
  const recStartedAtRef = useRef<number>(0);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const transcriptRef = useRef<string>('');
  const mineAudioRef = useRef<HTMLAudioElement | null>(null);
  const nativeProfileRef = useRef<PitchContourProfile | null>(null);
  const learnerUrlRef = useRef<string>('');
  const seqRef = useRef(0);

  useEffect(() => {
    nativeProfileRef.current = nativeProfile;
  }, [nativeProfile]);

  useEffect(() => {
    learnerUrlRef.current = learnerUrl;
  }, [learnerUrl]);

  const stopRecordingHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (recAudioCtxRef.current) {
      void recAudioCtxRef.current.close().catch(() => {});
      recAudioCtxRef.current = null;
    }
    analyserRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRecordingHardware();
      stopKazakhSpeech();
      if (mineAudioRef.current) {
        mineAudioRef.current.pause();
        mineAudioRef.current = null;
      }
      if (learnerUrlRef.current) {
        URL.revokeObjectURL(learnerUrlRef.current);
      }
    };
  }, [stopRecordingHardware]);

  // Reset per-word recording state and fetch native pitch contour
  useEffect(() => {
    if (!targetWord) return;
    seqRef.current += 1;
    const reqSeq = seqRef.current;

    if (learnerUrlRef.current) {
      URL.revokeObjectURL(learnerUrlRef.current);
      learnerUrlRef.current = '';
    }
    setLearnerUrl('');
    setLearnerBlob(null);
    setComparison(null);
    setTranscript('');
    transcriptRef.current = '';
    setAiFeedback('');
    setError('');
    setAttempts([]);
    setRecordingDuration(0);

    let cancelled = false;
    const loadNativeContour = async () => {
      setNativeLoading(true);
      setNativeStatus('Loading native Kazakh contour…');
      const res = await fetchKazakhAudioBytes(targetWord.kz, { slow: false, voice: 'Kore' });
      if (cancelled || reqSeq !== seqRef.current) return;

      if (res.bytes) {
        try {
          const profile = await decodeAudioBytesToProfile(
            res.bytes,
            res.fromOfflineCache ? 'Native Kazakh audio (offline cache)' : 'Native Kazakh audio'
          );
          if (cancelled || reqSeq !== seqRef.current) return;
          setNativeProfile(profile);
          setNativeStatus(
            res.fromOfflineCache
              ? 'Native contour loaded from offline cache'
              : 'Native Kazakh pitch contour ready'
          );
          setNativeLoading(false);
          return;
        } catch {
          // Fall through to syllable stress guide
        }
      }

      const fallback = buildSyllableGuideProfile(targetWord.syllables, targetWord.kz);
      setNativeProfile(fallback);
      setNativeStatus(
        res.reason || 'Using syllable stress guide — connect online for native audio curve'
      );
      setNativeLoading(false);
    };

    void loadNativeContour();
    return () => {
      cancelled = true;
    };
  }, [targetWord?.id]);

  // Draw static / comparison canvas when idle
  const drawOverlayCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Background cream-slate gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#FCFBF8');
    bg.addColorStop(1, '#F3F2EC');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const padX = 18;
    const topY = 20;
    const pitchH = Math.round(height * 0.62);
    const energyTop = topY + pitchH + 18;
    const energyH = Math.max(24, height - energyTop - 16);
    const plotW = width - padX * 2;

    // Subtle pitch gridlines (-6, 0, +6 semitones)
    ctx.strokeStyle = 'rgba(16, 41, 34, 0.08)';
    ctx.lineWidth = 1;
    [-6, 0, 6].forEach((st) => {
      const y = topY + pitchH / 2 - (st / 9) * (pitchH / 2 - 8);
      ctx.beginPath();
      ctx.setLineDash(st === 0 ? [4, 4] : []);
      ctx.moveTo(padX, y);
      ctx.lineTo(width - padX, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(16, 41, 34, 0.45)';
      ctx.font = '500 10px Manrope, system-ui, sans-serif';
      ctx.fillText(st === 0 ? '0 st' : st > 0 ? `+${st}` : `${st}`, 4, y + 3);
    });

    const mapX = (i: number, len: number) => padX + (i / Math.max(1, len - 1)) * plotW;
    const mapPitchY = (st: number) =>
      topY + pitchH / 2 - (Math.max(-8.5, Math.min(8.5, st)) / 9) * (pitchH / 2 - 8);

    // Draw Energy / Stress strip baseline
    ctx.fillStyle = 'rgba(16, 41, 34, 0.05)';
    ctx.fillRect(padX, energyTop, plotW, energyH);
    ctx.fillStyle = 'rgba(16, 41, 34, 0.5)';
    ctx.font = '600 9px Manrope, system-ui, sans-serif';
    ctx.fillText('RHYTHM & STRESS ENERGY', padX, energyTop - 5);

    const drawEnergyBars = (energy: number[], fill: string, offsetPx: number, widthRatio: number) => {
      if (energy.length === 0) return;
      const step = plotW / energy.length;
      ctx.fillStyle = fill;
      energy.forEach((val, i) => {
        const barH = Math.max(2, val * (energyH - 4));
        ctx.fillRect(
          padX + i * step + offsetPx,
          energyTop + energyH - barH,
          Math.max(2, step * widthRatio),
          barH
        );
      });
    };

    const drawPitchLine = (
      series: (number | null)[],
      color: string,
      dashed: boolean,
      lineWidth: number
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (dashed) ctx.setLineDash([7, 5]);
      else ctx.setLineDash([]);

      let drawing = false;
      ctx.beginPath();
      for (let i = 0; i < series.length; i++) {
        const v = series[i];
        if (v === null || Number.isNaN(v)) {
          drawing = false;
          continue;
        }
        const x = mapX(i, series.length);
        const y = mapPitchY(v);
        if (!drawing) {
          ctx.moveTo(x, y);
          drawing = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    if (comparison) {
      drawEnergyBars(comparison.nativeEnergyResampled, 'rgba(196, 160, 99, 0.55)', 0, 0.45);
      drawEnergyBars(comparison.learnerEnergyResampled, 'rgba(16, 128, 108, 0.72)', 2.5, 0.45);
      drawPitchLine(comparison.nativeSemitonesResampled, '#B6893D', true, 2.75);
      drawPitchLine(comparison.learnerSemitonesResampled, '#0F766E', false, 3);
    } else if (nativeProfile) {
      drawEnergyBars(nativeProfile.energy, 'rgba(196, 160, 99, 0.55)', 0, 0.78);
      drawPitchLine(nativeProfile.semitones, '#B6893D', true, 2.75);
    } else {
      ctx.fillStyle = 'rgba(16, 41, 34, 0.45)';
      ctx.font = '500 12px Manrope, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Preparing native Kazakh contour…', width / 2, topY + pitchH / 2);
      ctx.textAlign = 'left';
    }
  }, [comparison, nativeProfile]);

  useEffect(() => {
    if (!recording) {
      drawOverlayCanvas();
    }
  }, [recording, drawOverlayCanvas]);

  useEffect(() => {
    const onResize = () => {
      if (!recording) drawOverlayCanvas();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [recording, drawOverlayCanvas]);

  const playNative = useCallback(
    async (slow = false) => {
      if (!targetWord) return;
      setIsPlayingNative(true);
      await playKazakhVoice(targetWord.kz, {
        slow,
        onEnd: () => setIsPlayingNative(false),
        onError: () => setIsPlayingNative(false),
      });
    },
    [targetWord]
  );

  const playMine = useCallback(() => {
    if (!learnerUrl) return;
    stopKazakhSpeech();
    if (mineAudioRef.current) {
      mineAudioRef.current.pause();
    }
    const audio = new Audio(learnerUrl);
    mineAudioRef.current = audio;
    setIsPlayingMine(true);
    audio.onended = () => setIsPlayingMine(false);
    audio.onerror = () => setIsPlayingMine(false);
    void audio.play().catch(() => setIsPlayingMine(false));
  }, [learnerUrl]);

  const playAbCompare = useCallback(async () => {
    if (!targetWord || !learnerUrl) return;
    setIsComparingAb(true);
    setIsPlayingNative(true);
    await new Promise<void>((resolve) => {
      void playKazakhVoice(targetWord.kz, {
        slow: false,
        onEnd: () => {
          setIsPlayingNative(false);
          resolve();
        },
        onError: () => {
          setIsPlayingNative(false);
          resolve();
        },
      });
    });
    await new Promise((r) => setTimeout(r, 420));
    await new Promise<void>((resolve) => {
      const audio = new Audio(learnerUrl);
      mineAudioRef.current = audio;
      setIsPlayingMine(true);
      audio.onended = () => {
        setIsPlayingMine(false);
        resolve();
      };
      audio.onerror = () => {
        setIsPlayingMine(false);
        resolve();
      };
      void audio.play().catch(() => {
        setIsPlayingMine(false);
        resolve();
      });
    });
    setIsComparingAb(false);
  }, [targetWord, learnerUrl]);

  const analyzeRecording = useCallback(
    async (blob: Blob) => {
      if (!targetWord) return;
      setAnalyzing(true);
      setError('');
      try {
        const learnerProfile = await decodeBlobToProfile(blob, 'Your recording');
        const reference =
          nativeProfileRef.current || buildSyllableGuideProfile(targetWord.syllables, targetWord.kz);
        const result = comparePronunciationContours(
          reference,
          learnerProfile,
          targetWord.kz,
          transcriptRef.current || undefined
        );
        setComparison(result);
        setAttempts((prev) => [
          {
            id: Date.now(),
            overall: result.overallScore,
            intonation: result.intonationScore,
            rhythm: result.rhythmScore,
            paceLabel: result.paceLabel,
          },
          ...prev.slice(0, 3),
        ]);
        onPracticeComplete?.();
      } catch {
        setError('Could not analyze this audio format. Try recording a slightly longer attempt.');
      } finally {
        setAnalyzing(false);
      }
    },
    [targetWord, onPracticeComplete]
  );

  const startRecording = async () => {
    if (!targetWord) return;
    stopKazakhSpeech();
    setError('');
    setAiFeedback('');
    setTranscript('');
    transcriptRef.current = '';
    setLiveHz(0);
    setLiveLevel(0);
    liveSamplesRef.current = [];
    chunksRef.current = [];

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        const ctx = new AudioCtxCtor();
        recAudioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.25;
        src.connect(analyser);
        analyserRef.current = analyser;
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recStartedAtRef.current = performance.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stopRecordingHardware();
        setRecording(false);
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        if (learnerUrlRef.current) {
          URL.revokeObjectURL(learnerUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        learnerUrlRef.current = url;
        setLearnerUrl(url);
        setLearnerBlob(blob);
        setRecordingDuration(Math.max(0.2, (performance.now() - recStartedAtRef.current) / 1000));
        // Slight delay lets SpeechRecognition finish emitting final transcript
        window.setTimeout(() => {
          void analyzeRecording(blob);
        }, 280);
      };

      // Optional browser kk-KZ speech recognition in parallel
      if (isSpeechRecognitionSupported()) {
        try {
          recognitionRef.current = startKazakhRecognition({
            onResult: (alts) => {
              const best = alts[0]?.transcript || '';
              if (best) {
                transcriptRef.current = best;
                setTranscript(best);
              }
            },
            onError: () => {
              // Silent fallback — pitch & rhythm analysis still runs independently
            },
          });
        } catch {
          // Ignore if browser rejects parallel SpeechRecognition
        }
      }

      recorder.start();
      setRecording(true);

      // Real-time waveform + live pitch contour loop
      const drawLiveFrame = () => {
        const canvas = canvasRef.current;
        const analyser = analyserRef.current;
        if (!canvas || !analyser) return;

        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.max(100, Math.round(rect.width));
        const height = Math.max(100, Math.round(rect.height));
        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
          canvas.width = width * dpr;
          canvas.height = height * dpr;
        }

        const timeData = new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(timeData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) sumSq += timeData[i] * timeData[i];
        const rms = Math.sqrt(sumSq / timeData.length);
        const level = Math.min(1, rms * 5.2);
        setLiveLevel(level);

        const sampleRate = recAudioCtxRef.current?.sampleRate || 44100;
        const { hz } = estimatePitchHz(timeData, sampleRate);
        if (hz > 0) setLiveHz(Math.round(hz));

        liveSamplesRef.current.push(hz);
        if (liveSamplesRef.current.length > 90) {
          liveSamplesRef.current.shift();
        }
        setRecordingDuration((performance.now() - recStartedAtRef.current) / 1000);

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = '#0F2620';
          ctx.fillRect(0, 0, width, height);

          // Faint native reference contour behind live waveform
          const ref = nativeProfileRef.current;
          if (ref && ref.semitones.length > 1) {
            ctx.save();
            ctx.strokeStyle = 'rgba(196, 160, 99, 0.42)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            let started = false;
            ref.semitones.forEach((st, i) => {
              if (st === null) {
                started = false;
                return;
              }
              const x = 16 + (i / (ref.semitones.length - 1)) * (width - 32);
              const y = height * 0.45 - (Math.max(-8, Math.min(8, st)) / 9) * (height * 0.3);
              if (!started) {
                ctx.moveTo(x, y);
                started = true;
              } else {
                ctx.lineTo(x, y);
              }
            });
            ctx.stroke();
            ctx.restore();
          }

          // Live waveform trace
          ctx.strokeStyle = '#5EEAD4';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const sliceW = width / timeData.length;
          for (let i = 0; i < timeData.length; i += 2) {
            const x = i * sliceW;
            const y = height * 0.5 + timeData[i] * (height * 0.42);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Live pitch trail dots
          const trail = liveSamplesRef.current;
          trail.forEach((p, idx) => {
            if (p <= 0) return;
            const x = 16 + (idx / Math.max(1, trail.length - 1)) * (width - 32);
            const norm = (Math.max(80, Math.min(380, p)) - 80) / 300;
            const y = height * 0.85 - norm * (height * 0.65);
            ctx.fillStyle = idx === trail.length - 1 ? '#F5D08A' : 'rgba(245, 208, 138, 0.4)';
            ctx.beginPath();
            ctx.arc(x, y, idx === trail.length - 1 ? 4.5 : 2, 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.fillStyle = 'rgba(245, 245, 240, 0.82)';
          ctx.font = '600 11px Manrope, system-ui, sans-serif';
          ctx.fillText(
            `LISTENING LIVE · ${hz > 0 ? `${Math.round(hz)} Hz` : 'Speak now'}`,
            14,
            20
          );
        }

        rafRef.current = requestAnimationFrame(drawLiveFrame);
      };

      rafRef.current = requestAnimationFrame(drawLiveFrame);
    } catch {
      stopRecordingHardware();
      setError('Microphone permission was denied. Allow mic access in your browser to compare your voice.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopRecordingHardware();
      setRecording(false);
    }
  };

  const requestAiFeedback = async () => {
    if (!learnerBlob || !consentUpload || !targetWord) return;
    setAiLoading(true);
    setError('');
    try {
      const audioBase64 = await blobToBase64(learnerBlob);
      const res = await fetch('/api/pronunciation-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: learnerBlob.type || 'audio/webm',
          targetKazakh: targetWord.kz,
          targetEnglish: targetWord.en,
          syllables: targetWord.syllables,
        }),
      });
      const data = (await res.json()) as { feedback?: string; message?: string };
      if (!res.ok) {
        setError(data.message || 'Voice coaching is unavailable right now.');
      } else {
        setAiFeedback(data.feedback || '');
      }
    } catch {
      setError('Could not reach the coaching service.');
    } finally {
      setAiLoading(false);
    }
  };

  if (!targetWord) {
    return null;
  }

  const phoneticTips = getKazakhPhoneticTips(targetWord.kz);
  const overallStyle = scoreTone(comparison?.overallScore ?? null);
  const intonationStyle = scoreTone(comparison?.intonationScore ?? null);
  const rhythmStyle = scoreTone(comparison?.rhythmScore ?? null);
  const transcriptStyle = scoreTone(comparison?.transcriptScore ?? null);

  return (
    <div className="rounded-2xl bg-[#F5F5F0] border border-[#102922]/15 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="bg-[#102922] text-[#F5F5F0] px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C4A063]">
            <AudioLines className="w-3.5 h-3.5" />
            <span>Pronunciation &amp; Intonation Lab</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold font-pitch-serif tracking-tight">
            Record &amp; Compare Against Native Kazakh
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedWordId}
            onChange={(e) => setSelectedWordId(e.target.value)}
            aria-label="Choose a Kazakh word to practice"
            className="max-w-[210px] px-3 py-2 rounded-lg bg-[#173F35] border border-[#C4A063]/35 text-[#F5F5F0] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#C4A063]"
          >
            {initialWord && !featured.some((w) => w.id === initialWord.id) && (
              <option value={initialWord.id}>
                {initialWord.kz} — {initialWord.en}
              </option>
            )}
            {featured.map((w) => (
              <option key={w.id} value={w.id}>
                {w.kz} — {w.en}
              </option>
            ))}
          </select>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pronunciation Lab"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#F5F5F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Target Word + Audio Controls */}
        <div className="rounded-xl bg-white border border-[#102922]/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9B7845]">
              {targetWord.category} · Syllables: {targetWord.syllables}
            </div>
            <div className="text-3xl sm:text-4xl font-bold text-[#102922] font-display">
              {targetWord.kz}
            </div>
            <div className="text-sm text-slate-700">
              <strong className="text-[#0F2447]">{targetWord.en}</strong>
              {showTransliteration && (
                <span className="text-slate-500 italic"> · {targetWord.translit}</span>
              )}
              <span className="text-slate-500"> · {targetWord.guide}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void playNative(false)}
              disabled={recording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#102922] text-[#F5F5F0] text-xs font-semibold hover:bg-[#173F35] disabled:opacity-50 cursor-pointer min-h-10"
            >
              <Volume2 className="w-4 h-4 text-[#C4A063]" />
              <span>{isPlayingNative ? 'Playing…' : 'Native'}</span>
            </button>
            <button
              type="button"
              onClick={() => void playNative(true)}
              disabled={recording}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-white border border-[#102922]/20 text-[#102922] text-xs font-semibold hover:bg-[#F5F5F0] disabled:opacity-50 cursor-pointer min-h-10"
            >
              <span>Slow</span>
            </button>
            {learnerUrl && (
              <>
                <button
                  type="button"
                  onClick={playMine}
                  disabled={recording || isComparingAb}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-teal-50 border border-teal-300 text-teal-900 text-xs font-semibold hover:bg-teal-100 disabled:opacity-50 cursor-pointer min-h-10"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isPlayingMine && !isComparingAb ? 'Playing…' : 'Yours'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void playAbCompare()}
                  disabled={recording || isComparingAb}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#C4A063]/20 border border-[#9B7845]/40 text-[#102922] text-xs font-semibold hover:bg-[#C4A063]/30 disabled:opacity-50 cursor-pointer min-h-10"
                >
                  <Activity className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>{isComparingAb ? 'Comparing…' : 'A/B Compare'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Visual Contour & Waveform Canvas */}
        <div className="rounded-xl bg-white border border-[#102922]/12 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#102922]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#9B7845]">
                <span className="w-5 h-0.5 border-t-2 border-dashed border-[#B6893D]" />
                Native Kazakh melody
              </span>
              <span className="inline-flex items-center gap-1.5 text-teal-800">
                <span className="w-5 h-0.5 bg-teal-700 rounded-full" />
                Your intonation (semitones)
              </span>
            </div>
            <span className="text-slate-500 font-medium">
              {nativeLoading ? 'Analyzing native audio…' : nativeStatus}
            </span>
          </div>

          <div className="relative">
            <canvas
              ref={canvasRef}
              className="w-full h-56 sm:h-64 block"
              aria-label="Real-time waveform and pitch intonation contour comparison chart"
            />
            {analyzing && (
              <div className="absolute inset-0 bg-[#102922]/45 backdrop-blur-[1px] flex items-center justify-center">
                <span className="px-4 py-2 rounded-lg bg-white text-[#102922] text-xs font-bold shadow">
                  Comparing pitch contour &amp; rhythm…
                </span>
              </div>
            )}
          </div>

          {/* Recording Control Bar */}
          <div className="px-4 py-3.5 bg-[#FAF9F5] border-t border-[#102922]/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!recording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#102922] text-[#F5F5F0] text-sm font-semibold hover:bg-[#173F35] cursor-pointer min-h-11 shadow-sm"
                >
                  <Mic className="w-4 h-4 text-[#C4A063]" />
                  <span>{comparison ? 'Record Again' : 'Start Recording'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 cursor-pointer min-h-11 shadow-sm"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop &amp; Compare</span>
                </button>
              )}

              {comparison && !recording && (
                <button
                  type="button"
                  onClick={() => {
                    setComparison(null);
                    setLearnerUrl('');
                    setLearnerBlob(null);
                    setTranscript('');
                    transcriptRef.current = '';
                    setAiFeedback('');
                    if (learnerUrlRef.current) {
                      URL.revokeObjectURL(learnerUrlRef.current);
                      learnerUrlRef.current = '';
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
              {recording ? (
                <>
                  <div className="w-20 h-2 rounded-full bg-slate-200 overflow-hidden" aria-hidden="true">
                    <div
                      className="h-full bg-teal-600 transition-all duration-75"
                      style={{ width: `${Math.max(6, Math.round(liveLevel * 100))}%` }}
                    />
                  </div>
                  <span className="font-semibold text-[#102922]">
                    {recordingDuration.toFixed(1)}s · {liveHz > 0 ? `${liveHz} Hz` : 'listening…'}
                  </span>
                </>
              ) : (
                <span>
                  Pitch curves are normalized in semitones so every voice range compares fairly.
                </span>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-900">
            {error}
          </div>
        )}

        {/* Comparison Metrics Grid */}
        {comparison && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                title: 'Overall Match',
                value: `${comparison.overallScore}%`,
                sub: overallStyle.label,
                style: overallStyle,
              },
              {
                title: 'Intonation Contour',
                value:
                  comparison.intonationScore !== null ? `${comparison.intonationScore}%` : '—',
                sub:
                  comparison.intonationScore !== null
                    ? intonationStyle.label
                    : 'Not enough voiced pitch',
                style: intonationStyle,
              },
              {
                title: 'Rhythm & Stress',
                value: `${comparison.rhythmScore}%`,
                sub: `${comparison.paceLabel} (${comparison.durationRatio.toFixed(2)}×)`,
                style: rhythmStyle,
              },
              {
                title: 'Speech Recognition',
                value:
                  comparison.transcriptScore !== null ? `${comparison.transcriptScore}%` : 'N/A',
                sub:
                  comparison.transcriptScore !== null
                    ? `Heard: "${transcript}"`
                    : isSpeechRecognitionSupported()
                    ? 'No kk-KZ transcript captured'
                    : 'kk-KZ STT unavailable in browser',
                style: transcriptStyle,
              },
            ].map((m) => (
              <div
                key={m.title}
                className={`rounded-xl border p-4 space-y-1 ${m.style.bg} ${m.style.text}`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                  {m.title}
                </div>
                <div className="text-2xl font-bold tabular-nums">{m.value}</div>
                <div className="text-xs font-medium opacity-90 truncate" title={m.sub}>
                  {m.sub}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actionable Feedback & Kazakh Phonetic Tips */}
        <div className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-7 rounded-xl bg-white border border-[#102922]/10 p-4 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#102922]">
              <CheckCircle2 className="w-4 h-4 text-teal-700" />
              <span>{comparison ? 'Real-Time Coaching Notes' : 'Kazakh Pronunciation Tips'}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {(comparison ? comparison.tips : phoneticTips.length > 0 ? phoneticTips : [
                'Listen once at Normal speed, then press Start Recording and match the gold contour.',
                'Kazakh primary stress typically rises gently on the final syllable of the word.',
              ]).map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C4A063] shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-5 rounded-xl bg-white border border-[#102922]/10 p-4 space-y-3 flex flex-col justify-between">
            {attempts.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#102922]">Recent Attempts</div>
                <div className="flex flex-wrap gap-2">
                  {attempts.map((a, idx) => (
                    <div
                      key={a.id}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F5F5F0] border border-[#102922]/10 text-[11px] font-semibold text-[#102922] tabular-nums"
                    >
                      #{attempts.length - idx}: <strong>{a.overall}%</strong> · {a.paceLabel}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed">
                Your recording stays strictly in this browser tab. All pitch and rhythm comparison runs locally on your device.
              </div>
            )}

            {learnerBlob && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentUpload}
                    onChange={(e) => setConsentUpload(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>Upload this clip once for detailed phonetic feedback</span>
                </label>
                <button
                  type="button"
                  disabled={!consentUpload || aiLoading}
                  onClick={() => void requestAiFeedback()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#173F35] text-[#F5F5F0] text-xs font-semibold hover:bg-[#102922] disabled:opacity-45 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C4A063]" />
                  <span>{aiLoading ? 'Analyzing clip…' : 'Get Detailed Coaching'}</span>
                </button>
                {aiFeedback && (
                  <div className="rounded-lg bg-[#F5F5F0] border border-[#C4A063]/35 p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {aiFeedback}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
