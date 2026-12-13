import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Volume2,
  Turtle,
  Mic,
  Square,
  Play,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import {
  playKazakhVoice,
  stopKazakhSpeech,
  isSpeechRecognitionSupported,
  startKazakhRecognition,
  blobToBase64,
  type KazakhVoiceName,
} from '../utils/audio';

const SPECIAL_KZ_CHARS = ['ә', 'і', 'ң', 'ғ', 'ү', 'ұ', 'қ', 'ө', 'һ'];
const COMMON_KZ_ROW = ['а', 'е', 'о', 'у', 'ы', 'м', 'н', 'с', 'т', 'р', 'л', 'к', 'д', 'б', 'ш', 'ж', 'й'];

export function KazakhPatternDivider({ className = '' }: { className?: string }) {
  return <div className={`kazakh-motif-divider ${className}`} aria-hidden="true" />;
}

function SoundWaveBars({ color = 'bg-white' }: { color?: string }) {
  return (
    <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
      {[0, 0.14, 0.28].map((delay, i) => (
        <motion.span
          key={i}
          className={`w-0.5 rounded-full ${color}`}
          animate={{ height: ['35%', '100%', '40%'] }}
          transition={{ duration: 0.65, repeat: Infinity, delay, ease: 'easeInOut' }}
        />
      ))}
    </span>
  );
}

export function KazakhKeyboard({
  onInsert,
  onBackspace,
}: {
  onInsert: (ch: string) => void;
  onBackspace?: () => void;
}) {
  const [showFull, setShowFull] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600">
          Kazakh Cyrillic Helper Keyboard
        </span>
        <button
          type="button"
          onClick={() => setShowFull((v) => !v)}
          className="text-xs font-semibold text-[#1E4D8C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showFull ? 'Special letters only' : 'Show full starter row'}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SPECIAL_KZ_CHARS.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => onInsert(ch)}
            className="min-w-10 h-10 px-2.5 rounded-lg bg-white border border-teal-200 text-sm font-bold text-[#0F2447] hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 transition-colors cursor-pointer"
          >
            {ch}
          </button>
        ))}
        {showFull &&
          COMMON_KZ_ROW.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => onInsert(ch)}
              className="min-w-9 h-10 px-2.5 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#1E4D8C] transition-colors cursor-pointer"
            >
              {ch}
            </button>
          ))}
        {onBackspace && (
          <button
            type="button"
            onClick={onBackspace}
            className="h-10 px-3 rounded-lg bg-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-300 transition-colors cursor-pointer ml-auto whitespace-nowrap shrink-0"
          >
            Backspace
          </button>
        )}
      </div>
    </div>
  );
}

export function AudioControls({
  text,
  compact = false,
  voice = 'Kore',
}: {
  text: string;
  compact?: boolean;
  voice?: KazakhVoiceName;
}) {
  const [statusMsg, setStatusMsg] = useState('');
  const [loadingMode, setLoadingMode] = useState<'normal' | 'slow' | null>(null);
  const [playingMode, setPlayingMode] = useState<'normal' | 'slow' | null>(null);

  const handlePlay = async (slow: boolean) => {
    const mode = slow ? 'slow' : 'normal';
    if (playingMode === mode) {
      stopKazakhSpeech();
      setPlayingMode(null);
      return;
    }

    setStatusMsg('');
    setLoadingMode(mode);
    const res = await playKazakhVoice(text, {
      slow,
      voice,
      onStart: () => {
        setLoadingMode(null);
        setPlayingMode(mode);
      },
      onEnd: () => {
        setLoadingMode(null);
        setPlayingMode((curr) => (curr === mode ? null : curr));
      },
      onError: (reason) => {
        setLoadingMode(null);
        setPlayingMode(null);
        setStatusMsg(reason);
      },
    });
    setLoadingMode(null);
    if (!res.supported) {
      setPlayingMode(null);
      setStatusMsg(res.reason || 'Kazakh voice playback unavailable right now.');
    }
  };

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div className="inline-flex items-center gap-2 flex-wrap">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          disabled={loadingMode !== null}
          onClick={() => handlePlay(false)}
          className={`inline-flex items-center gap-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#1E4D8C] ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
          } ${
            playingMode === 'normal'
              ? 'bg-teal-600 text-white hover:bg-teal-700'
              : 'bg-[#0F2447] text-white hover:bg-[#1E4D8C]'
          }`}
          title="Listen to spoken Kazakh pronunciation"
        >
          {playingMode === 'normal' ? (
            <>
              <SoundWaveBars color="bg-white" />
              <Square className="w-3 h-3 shrink-0" />
            </>
          ) : (
            <Volume2 className="w-4 h-4 shrink-0" />
          )}
          <span>
            {loadingMode === 'normal'
              ? 'Loading...'
              : playingMode === 'normal'
              ? 'Stop'
              : 'Listen'}
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          disabled={loadingMode !== null}
          onClick={() => handlePlay(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-teal-600 ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
          } ${
            playingMode === 'slow'
              ? 'bg-teal-600 text-white border border-teal-600'
              : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
          }`}
          title="Play slow Kazakh pronunciation"
        >
          {playingMode === 'slow' ? (
            <>
              <SoundWaveBars color="bg-white" />
              <Square className="w-3 h-3 shrink-0" />
            </>
          ) : (
            <Turtle className="w-4 h-4 shrink-0" />
          )}
          <span>
            {loadingMode === 'slow'
              ? 'Loading...'
              : playingMode === 'slow'
              ? 'Stop'
              : 'Slow'}
          </span>
        </motion.button>
      </div>
      {statusMsg && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2 max-w-sm">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}
    </div>
  );
}

export function MicRecorderPanel({
  targetKazakh,
  targetEnglish = '',
  syllables = '',
  onRecorded,
}: {
  targetKazakh: string;
  targetEnglish?: string;
  syllables?: string;
  onRecorded?: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [speechText, setSpeechText] = useState('');
  const [consentUpload, setConsentUpload] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const urlRef = useRef('');

  useEffect(() => {
    urlRef.current = audioUrl;
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const startRecording = async () => {
    setError('');
    setAiFeedback('');
    setSpeechText('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        onRecorded?.();
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);

      if (isSpeechRecognitionSupported()) {
        recognitionRef.current = startKazakhRecognition({
          onResult: (alts) => {
            if (alts[0]?.transcript) setSpeechText(alts[0].transcript);
          },
          onError: () => {
            // Browser speech recognition is optional; local audio recording still succeeds
          },
        });
      }
    } catch {
      setError('Microphone access was denied. Please grant microphone permission to record yourself.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setRecording(false);
  };

  const clearRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl('');
    setAudioBlob(null);
    setSpeechText('');
    setAiFeedback('');
  };

  const requestAiFeedback = async () => {
    if (!audioBlob || !consentUpload) return;
    setAiLoading(true);
    setError('');
    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const res = await fetch('/api/pronunciation-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: audioBlob.type || 'audio/webm',
          targetKazakh,
          targetEnglish,
          syllables,
        }),
      });
      const data = (await res.json()) as { feedback?: string; message?: string };
      if (!res.ok) {
        setError(data.message || 'AI pronunciation check is currently unavailable.');
      } else {
        setAiFeedback(data.feedback || '');
      }
    } catch {
      setError('Could not connect to server for AI pronunciation feedback. Your local replay still works.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#0F2447]">
            Repeat after me · Voice practice
          </p>
          <p className="text-xs text-slate-600">
            Recordings stay in browser memory only and are never saved or uploaded without consent.
          </p>
        </div>

        {!recording ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={startRecording}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Record Yourself</span>
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={stopRecording}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SoundWaveBars color="bg-white" />
            <Square className="w-4 h-4 shrink-0" />
            <span>Stop Recording</span>
          </motion.button>
        )}
      </div>

      {error && (
        <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {audioUrl && (
        <div className="space-y-3 bg-white rounded-lg border border-slate-200 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-[#0F2447]" />
              <span className="text-xs font-semibold text-slate-700">Your recording</span>
            </div>
            <audio controls src={audioUrl} className="h-9 max-w-full" />
            <button
              type="button"
              onClick={clearRecording}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>

          {speechText && (
            <div className="text-xs bg-teal-50 border border-teal-200 rounded-lg px-3 py-2 text-teal-900">
              <span className="font-semibold">Browser kk-KZ transcript heard: </span>“{speechText}”
            </div>
          )}

          <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentUpload}
                onChange={(e) => setConsentUpload(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                I consent to send this short audio clip once to the Gemini coach for pronunciation feedback (not stored permanently).
              </span>
            </label>

            <button
              type="button"
              disabled={!consentUpload || aiLoading}
              onClick={requestAiFeedback}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F2447] text-white hover:bg-[#1E4D8C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'Analyzing pronunciation...' : 'Get AI Pronunciation Feedback'}</span>
            </button>
          </div>

          {aiFeedback && (
            <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-3.5 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F2447] mb-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>Pronunciation Coaching Feedback</span>
              </div>
              {aiFeedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PronunciationCard({
  kz,
  en,
  translit,
  guide,
  syllables,
  showTranslit = true,
  withRecorder = false,
  onRecorded,
}: {
  kz: string;
  en: string;
  translit?: string;
  guide: string;
  syllables?: string;
  showTranslit?: boolean;
  withRecorder?: boolean;
  onRecorded?: () => void;
}) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-2xl sm:text-3xl font-bold text-[#0F2447] tracking-tight font-display">
            {kz}
          </div>
          {showTranslit && translit && (
            <div className="text-xs text-slate-500">
              Learner transliteration (non-official) · <span className="italic">{translit}</span>
            </div>
          )}
          <div className="text-base font-semibold text-slate-800 pt-1">{en}</div>
        </div>
        <AudioControls text={kz} />
      </div>

      <div className="pt-3 border-t border-slate-100 grid sm:grid-cols-2 gap-4 text-sm">
        <div>
          <span className="block text-xs font-medium text-slate-500">
            Pronunciation guide
          </span>
          <span className="font-medium text-slate-800">{guide}</span>
        </div>
        {syllables && (
          <div>
            <span className="block text-xs font-medium text-slate-500">
              Syllables
            </span>
            <span className="font-bold text-[#0F2447]">{syllables}</span>
          </div>
        )}
      </div>

      {withRecorder && (
        <MicRecorderPanel
          targetKazakh={kz}
          targetEnglish={en}
          syllables={syllables}
          onRecorded={onRecorded}
        />
      )}
    </div>
  );
}
