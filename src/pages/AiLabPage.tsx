import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Languages,
  FileAudio,
  Scale,
  FileText,
  Search,
  Globe,
  Compass,
  Send,
  Upload,
  Loader2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Square,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { VOCABULARY } from '../data/vocabulary';
import { GRAMMAR_TOPICS } from '../data/grammar';
import type { LevelCode } from '../types';
import type { NavDestination } from './HomePage';

type LabTab =
  | 'voice'
  | 'translate'
  | 'transcribe'
  | 'score'
  | 'docs'
  | 'semantic'
  | 'search';

const TABS: Array<{ id: LabTab; label: string; icon: typeof Mic; subtitle: string }> = [
  { id: 'voice', label: 'Live Voice', icon: Mic, subtitle: 'Real-time Kazakh call' },
  { id: 'translate', label: 'Translate', icon: Languages, subtitle: 'Speech-to-speech' },
  { id: 'transcribe', label: 'Transcribe', icon: FileAudio, subtitle: 'Live mic or audio file' },
  { id: 'score', label: 'Writing Grader', icon: Scale, subtitle: 'Rubric score & focus' },
  { id: 'docs', label: 'Doc Analyzer', icon: FileText, subtitle: 'PDF, Office, or text' },
  { id: 'semantic', label: 'Smart Search', icon: Search, subtitle: 'Meaning-based lookup' },
  { id: 'search', label: 'Live Search', icon: Globe, subtitle: 'Cited web answers' },
];

const TARGET_LANGUAGES = [
  { code: 'kk', label: 'Kazakh (Қазақша)' },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Russian (Русский)' },
  { code: 'tr', label: 'Turkish (Türkçe)' },
  { code: 'uz', label: 'Uzbek' },
  { code: 'de', label: 'German' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'ar', label: 'Arabic' },
  { code: 'zh', label: 'Chinese' },
];

const VOICE_OPTIONS = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

function floatToPcm16Base64(input: Float32Array): string {
  const buf = new ArrayBuffer(input.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const samples = Math.floor(bytes.length / 2);
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function wsUrl(pathWithQuery: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${pathWithQuery}`;
}

export function AiLabPage({
  defaultLevel,
  onNavigate,
}: {
  defaultLevel: LevelCode;
  onNavigate: (dest: NavDestination) => void;
}) {
  const [activeTab, setActiveTab] = useState<LabTab>('voice');

  // Shared live session state & refs
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const activeLiveModeRef = useRef<'voice' | 'translate' | 'transcribe' | null>(null);

  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [liveMode, setLiveMode] = useState<'voice' | 'translate' | 'transcribe' | null>(null);
  const [liveError, setLiveError] = useState('');

  // Live Voice Tutor options
  const [tutorLevel, setTutorLevel] = useState<LevelCode>(defaultLevel);
  const [tutorVoice, setTutorVoice] = useState('Kore');
  const [tutorScenario, setTutorScenario] = useState('');
  const [tutorTextInput, setTutorTextInput] = useState('');
  const [voiceTranscripts, setVoiceTranscripts] = useState<
    Array<{ id: string; role: 'user' | 'tutor'; text: string }>
  >([]);

  // Live Translation options
  const [targetLang, setTargetLang] = useState('kk');
  const [mirrorVoice, setMirrorVoice] = useState(true);
  const [translateLog, setTranslateLog] = useState<
    Array<{ id: string; input?: string; output?: string }>
  >([]);

  // Live + File Transcribe state
  const [transcribeLang, setTranscribeLang] = useState('');
  const [liveInterim, setLiveInterim] = useState('');
  const [liveFinalText, setLiveFinalText] = useState('');
  const [audioFileBusy, setAudioFileBusy] = useState(false);
  const [audioFileResult, setAudioFileResult] = useState('');
  const [audioFileError, setAudioFileError] = useState('');

  // Writing Grader (gemini-decision-2)
  const [gradeLevel, setGradeLevel] = useState<LevelCode>(defaultLevel);
  const [gradePrompt, setGradePrompt] = useState('Introduce yourself and describe your day in Almaty.');
  const [gradeText, setGradeText] = useState('Сәлеметсіз бе! Менің атым Дана. Мен Алматыда тұрамын және қазақ тілін үйренемін.');
  const [gradeBusy, setGradeBusy] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [gradeResult, setGradeResult] = useState<{
    ready_for_next_level?: { value?: boolean; answer?: boolean; confidence?: number } | null;
    grammar_focus?: { value?: string; answer?: string; probabilities?: Record<string, number>; confidence?: number } | null;
    rubric_score?: { value?: number | string; answer?: number | string; scores?: Record<string, number>; probabilities?: Record<string, number> } | null;
  } | null>(null);

  // Document Analyzer (gemini-helium)
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState(
    'Summarize this document, extract key Kazakh vocabulary with English translations, and give 3 study takeaways.'
  );
  const [docBusy, setDocBusy] = useState(false);
  const [docError, setDocError] = useState('');
  const [docAnalysis, setDocAnalysis] = useState('');

  // Semantic Search (gemini-embedding-2)
  const [semQuery, setSemQuery] = useState('polite phrases at a hospital or doctor visit');
  const [semBusy, setSemBusy] = useState(false);
  const [semError, setSemError] = useState('');
  const [semResults, setSemResults] = useState<
    Array<{ id: string; kind: string; title: string; subtitle: string; category?: string; level?: string; score: number }>
  >([]);

  // Grounded Google Search (gemini-helium + google_search)
  const [webQuery, setWebQuery] = useState('What are the main Nauryz celebrations and dates in Kazakhstan?');
  const [webBusy, setWebBusy] = useState(false);
  const [webError, setWebError] = useState('');
  const [webAnswer, setWebAnswer] = useState('');
  const [webSources, setWebSources] = useState<Array<{ url: string; title?: string }>>([]);

  // Compact Qazaqsha corpus for semantic search (60 entries from real vocab + grammar)
  const searchCorpus = useMemo(() => {
    const grammarItems = GRAMMAR_TOPICS.slice(0, 18).map((g) => ({
      id: `grammar-${g.id}`,
      kind: 'Grammar',
      title: g.title,
      subtitle: g.summary,
      category: 'Grammar Classroom',
      level: g.level,
      text: `${g.title}. ${g.summary} ${g.explanation.slice(0, 220)}`,
    }));
    const vocabItems = VOCABULARY.slice(0, 60).map((v) => ({
      id: `vocab-${v.id}`,
      kind: 'Vocabulary',
      title: `${v.kz} — ${v.en}`,
      subtitle: `${v.translit} · ${v.exampleKz} (${v.exampleEn})`,
      category: v.category,
      text: `${v.kz} (${v.translit}) means ${v.en}. Category: ${v.category}. Example: ${v.exampleKz} — ${v.exampleEn}`,
    }));
    return [...grammarItems, ...vocabItems];
  }, []);

  const stopPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  };

  const playPcmChunk = (base64: string) => {
    if (!outputCtxRef.current) {
      outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
    const ctx = outputCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const float32 = base64Pcm16ToFloat32(base64);
    if (float32.length === 0) return;
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const stopLiveSession = () => {
    activeLiveModeRef.current = null;
    stopPlaybackQueue();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setLiveStatus('idle');
    setLiveMode(null);
  };

  useEffect(() => {
    return () => {
      stopLiveSession();
    };
  }, []);

  const startLiveSession = async (mode: 'voice' | 'translate' | 'transcribe') => {
    stopLiveSession();
    setLiveError('');
    setLiveStatus('connecting');
    setLiveMode(mode);
    activeLiveModeRef.current = mode;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const params = new URLSearchParams();
      let endpoint = '/ws/live-tutor';
      if (mode === 'voice') {
        endpoint = '/ws/live-tutor';
        params.set('level', tutorLevel);
        params.set('voice', tutorVoice);
        if (tutorScenario.trim()) params.set('scenario', tutorScenario.trim());
      } else if (mode === 'translate') {
        endpoint = '/ws/live-translate';
        params.set('target', targetLang);
        params.set('voice', tutorVoice);
        params.set('mirrorVoice', mirrorVoice ? '1' : '0');
      } else {
        endpoint = '/ws/live-transcribe';
        if (transcribeLang) params.set('lang', transcribeLang);
      }

      const ws = new WebSocket(wsUrl(`${endpoint}?${params.toString()}`));
      wsRef.current = ws;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      if (mode !== 'transcribe') {
        outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
        nextStartTimeRef.current = outputCtxRef.current.currentTime;
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type?: string;
            audio?: string;
            text?: string;
            message?: string;
          };
          if (msg.type === 'ready') {
            setLiveStatus('live');
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            source.connect(processor);
            processor.connect(inputCtx.destination);
            processor.onaudioprocess = (e) => {
              if (ws.readyState !== WebSocket.OPEN) return;
              const base64 = floatToPcm16Base64(e.inputBuffer.getChannelData(0));
              ws.send(JSON.stringify({ audio: base64 }));
            };
          } else if (msg.type === 'audio' && msg.audio && activeLiveModeRef.current !== 'transcribe') {
            playPcmChunk(msg.audio);
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue();
          } else if (msg.type === 'input_transcript' && msg.text) {
            if (activeLiveModeRef.current === 'voice') {
              setVoiceTranscripts((prev) => [
                ...prev.slice(-24),
                { id: `${Date.now()}-${Math.random()}`, role: 'user', text: msg.text || '' },
              ]);
            } else if (activeLiveModeRef.current === 'translate') {
              setTranslateLog((prev) => [
                ...prev.slice(-20),
                { id: `${Date.now()}-${Math.random()}`, input: msg.text || '' },
              ]);
            }
          } else if (msg.type === 'output_transcript' && msg.text) {
            if (activeLiveModeRef.current === 'voice') {
              setVoiceTranscripts((prev) => [
                ...prev.slice(-24),
                { id: `${Date.now()}-${Math.random()}`, role: 'tutor', text: msg.text || '' },
              ]);
            } else if (activeLiveModeRef.current === 'translate') {
              setTranslateLog((prev) => [
                ...prev.slice(-20),
                { id: `${Date.now()}-${Math.random()}`, output: msg.text || '' },
              ]);
            }
          } else if (msg.type === 'interim_transcript') {
            setLiveInterim(msg.text || '');
          } else if (msg.type === 'transcript' && msg.text) {
            setLiveInterim('');
            setLiveFinalText((prev) => (prev ? `${prev} ${msg.text}` : msg.text || ''));
          } else if (msg.type === 'error') {
            setLiveError(msg.message || 'Live session encountered an error.');
            setLiveStatus('error');
          } else if (msg.type === 'closed') {
            stopLiveSession();
          }
        } catch {
          // Ignore invalid JSON
        }
      };

      ws.onerror = () => {
        setLiveError('Could not connect to live Gemini session. Check microphone permissions and try again.');
        setLiveStatus('error');
      };

      ws.onclose = () => {
        if (activeLiveModeRef.current) {
          stopLiveSession();
        }
      };
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? err.message
          : 'Microphone access is required for live voice features.'
      );
      setLiveStatus('error');
      stopLiveSession();
    }
  };

  const handleSendTutorText = () => {
    const clean = tutorTextInput.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: clean }));
    setVoiceTranscripts((prev) => [
      ...prev.slice(-24),
      { id: `${Date.now()}`, role: 'user', text: clean },
    ]);
    setTutorTextInput('');
  };

  const handleAudioFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setAudioFileBusy(true);
    setAudioFileError('');
    setAudioFileResult('');
    try {
      const base64 = await fileToBase64(file);
      const resp = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: file.type || 'audio/wav',
        }),
      });
      const data = (await resp.json()) as { transcript?: string; message?: string };
      if (!resp.ok) throw new Error(data.message || 'Transcription failed');
      setAudioFileResult(data.transcript || '(No speech detected)');
    } catch (err) {
      setAudioFileError(err instanceof Error ? err.message : 'Could not transcribe file.');
    } finally {
      setAudioFileBusy(false);
    }
  };

  const handleGradeSubmit = async () => {
    if (!gradeText.trim()) return;
    setGradeBusy(true);
    setGradeError('');
    setGradeResult(null);
    try {
      const resp = await fetch('/api/ai/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: gradeText,
          level: gradeLevel,
          taskPrompt: gradePrompt,
        }),
      });
      const data = (await resp.json()) as {
        decisions?: typeof gradeResult;
        message?: string;
      };
      if (!resp.ok) throw new Error(data.message || 'Scoring failed');
      setGradeResult(data.decisions || null);
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : 'Could not score writing.');
    } finally {
      setGradeBusy(false);
    }
  };

  const handleAnalyzeDoc = async () => {
    if (!docFile) return;
    setDocBusy(true);
    setDocError('');
    setDocAnalysis('');
    try {
      const base64Data = await fileToBase64(docFile);
      const resp = await fetch('/api/ai/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: docFile.name,
          mimeType: docFile.type || 'application/octet-stream',
          base64Data,
          question: docQuestion,
        }),
      });
      const data = (await resp.json()) as { analysis?: string; message?: string };
      if (!resp.ok) throw new Error(data.message || 'Analysis failed');
      setDocAnalysis(data.analysis || '');
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Could not analyze document.');
    } finally {
      setDocBusy(false);
    }
  };

  const handleSemanticSearch = async () => {
    if (!semQuery.trim()) return;
    setSemBusy(true);
    setSemError('');
    try {
      const resp = await fetch('/api/ai/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: semQuery,
          items: searchCorpus,
          topK: 8,
        }),
      });
      const data = (await resp.json()) as {
        results?: typeof semResults;
        message?: string;
      };
      if (!resp.ok) throw new Error(data.message || 'Search failed');
      setSemResults(data.results || []);
    } catch (err) {
      setSemError(err instanceof Error ? err.message : 'Semantic search failed.');
    } finally {
      setSemBusy(false);
    }
  };

  const handleGroundedSearch = async () => {
    if (!webQuery.trim()) return;
    setWebBusy(true);
    setWebError('');
    setWebAnswer('');
    setWebSources([]);
    try {
      const resp = await fetch('/api/ai/search-grounded', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: webQuery }),
      });
      const data = (await resp.json()) as {
        answer?: string;
        sources?: Array<{ url: string; title?: string }>;
        message?: string;
      };
      if (!resp.ok) throw new Error(data.message || 'Web search failed');
      setWebAnswer(data.answer || '');
      setWebSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'Grounded web search failed.');
    } finally {
      setWebBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#173F35] text-white border border-[#9B7845]/70 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-md">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E7D8BE]">
            <Sparkles className="w-4 h-4" />
            <span>Qazaqsha AI &amp; Practice Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display leading-tight">
            Speak, Translate, Score &amp; Explore Kazakh
          </h1>
          <p className="text-sm text-[#DCE7E0] leading-relaxed">
            Real-time voice conversations, speech-to-speech interpretation, instant audio transcription, rubric writing feedback, document study notes, semantic lookup, and live Kazakhstan web search.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('steppe3d')}
          className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#9B7845] hover:bg-[#8A6838] text-white text-sm font-bold transition-colors cursor-pointer shrink-0 shadow-sm"
        >
          <Compass className="w-4 h-4" />
          <span>Open 3D Steppe Explorer</span>
        </button>
      </div>

      {/* Tab Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (activeLiveModeRef.current && t.id !== 'voice' && t.id !== 'translate' && t.id !== 'transcribe') {
                  stopLiveSession();
                }
                setActiveTab(t.id);
              }}
              className={`rounded-xl border px-3 py-3 text-left transition-all cursor-pointer flex flex-col gap-1 ${
                active
                  ? 'bg-[#173F35] text-white border-[#9B7845] shadow-sm'
                  : 'bg-white text-slate-800 border-[#E2DDD0] hover:border-[#9B7845]/60 hover:bg-[#F5F5F0]/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E7D8BE]' : 'text-[#173F35]'}`} />
                <span className="text-xs font-bold truncate">{t.label}</span>
              </div>
              <span className={`text-[11px] truncate ${active ? 'text-[#D5E3DA]' : 'text-slate-500'}`}>
                {t.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Global Live Error Notice */}
      {liveError && (activeTab === 'voice' || activeTab === 'translate' || activeTab === 'transcribe') && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
          <span>{liveError}</span>
        </div>
      )}

      {/* TAB 1: Live Voice Tutor */}
      {activeTab === 'voice' && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="grid sm:grid-cols-3 gap-3 flex-1">
              <label className="space-y-1 text-xs font-semibold text-slate-700">
                <span>CEFR Level</span>
                <select
                  value={tutorLevel}
                  onChange={(e) => setTutorLevel(e.target.value as LevelCode)}
                  disabled={liveMode === 'voice'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {(['A1', 'A2', 'B1', 'B2', 'C1'] as LevelCode[]).map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700">
                <span>Tutor Voice</span>
                <select
                  value={tutorVoice}
                  onChange={(e) => setTutorVoice(e.target.value)}
                  disabled={liveMode === 'voice'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-slate-700">
                <span>Role-Play Scenario (optional)</span>
                <input
                  type="text"
                  value={tutorScenario}
                  onChange={(e) => setTutorScenario(e.target.value)}
                  disabled={liveMode === 'voice'}
                  placeholder="e.g., Ordering tea in Almaty"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
            </div>

            {liveMode === 'voice' ? (
              <button
                type="button"
                onClick={stopLiveSession}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-bold cursor-pointer shrink-0"
              >
                <Square className="w-4 h-4" />
                <span>End Call</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startLiveSession('voice')}
                disabled={liveStatus === 'connecting'}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer shrink-0 disabled:opacity-60"
              >
                {liveStatus === 'connecting' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                <span>{liveStatus === 'connecting' ? 'Connecting...' : 'Start Voice Call'}</span>
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 min-h-[240px] max-h-[380px] overflow-y-auto space-y-3">
            {voiceTranscripts.length === 0 ? (
              <div className="h-[200px] flex flex-col items-center justify-center text-center text-slate-500 space-y-2">
                <Volume2 className="w-7 h-7 text-[#9B7845]" />
                <p className="text-sm font-semibold text-[#173F35]">
                  {liveMode === 'voice' && liveStatus === 'live'
                    ? 'Listening — speak in Kazakh or English!'
                    : 'Start a live call to talk naturally with your Kazakh tutor.'}
                </p>
                <p className="text-xs max-w-md">
                  You can interrupt anytime while the tutor is speaking. Audio streams at 16 kHz in and 24 kHz out.
                </p>
              </div>
            ) : (
              voiceTranscripts.map((line) => (
                <div
                  key={line.id}
                  className={`flex ${line.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      line.role === 'user'
                        ? 'bg-[#173F35] text-white'
                        : 'bg-white border border-[#E2DDD0] text-slate-900'
                    }`}
                  >
                    <div className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${line.role === 'user' ? 'text-[#E7D8BE]' : 'text-[#9B7845]'}`}>
                      {line.role === 'user' ? 'You' : 'Qazaqsha Tutor'}
                    </div>
                    {line.text}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={tutorTextInput}
              onChange={(e) => setTutorTextInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendTutorText()}
              disabled={liveMode !== 'voice' || liveStatus !== 'live'}
              placeholder="Or type a message during the live call..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={handleSendTutorText}
              disabled={liveMode !== 'voice' || liveStatus !== 'live' || !tutorTextInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#173F35] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Live Speech-to-Speech Translation */}
      {activeTab === 'translate' && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="grid sm:grid-cols-2 gap-3 flex-1">
              <label className="space-y-1 text-xs font-semibold text-slate-700">
                <span>Translate Spoken Audio Into</span>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  disabled={liveMode === 'translate'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {TARGET_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2.5 pt-5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mirrorVoice}
                  onChange={(e) => setMirrorVoice(e.target.checked)}
                  disabled={liveMode === 'translate'}
                  className="rounded border-slate-300 accent-[#173F35]"
                />
                <span>Mirror speaker&apos;s natural voice</span>
              </label>
            </div>

            {liveMode === 'translate' ? (
              <button
                type="button"
                onClick={stopLiveSession}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-bold cursor-pointer shrink-0"
              >
                <Square className="w-4 h-4" />
                <span>Stop Interpreter</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startLiveSession('translate')}
                disabled={liveStatus === 'connecting'}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer shrink-0 disabled:opacity-60"
              >
                <Languages className="w-4 h-4" />
                <span>{liveStatus === 'connecting' ? 'Connecting...' : 'Start Live Interpreter'}</span>
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 min-h-[240px] max-h-[380px] overflow-y-auto space-y-2.5">
            {translateLog.length === 0 ? (
              <div className="h-[200px] flex flex-col items-center justify-center text-center text-slate-500 space-y-1.5">
                <Languages className="w-7 h-7 text-[#9B7845]" />
                <p className="text-sm font-semibold text-[#173F35]">
                  Speak naturally and hear the live translated audio back.
                </p>
                <p className="text-xs">Works across English, Kazakh, Russian, Turkish, and 70+ languages.</p>
              </div>
            ) : (
              translateLog.map((entry) => (
                <div key={entry.id} className="rounded-lg bg-white border border-[#E2DDD0] px-3.5 py-2.5 text-sm">
                  {entry.input && (
                    <div className="text-slate-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-2">Heard</span>
                      {entry.input}
                    </div>
                  )}
                  {entry.output && (
                    <div className="text-[#173F35] font-medium">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#9B7845] mr-2">Translated</span>
                      {entry.output}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Live & File Audio Transcription */}
      {activeTab === 'transcribe' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#173F35] font-display">Live Mic Transcription</h2>
                <p className="text-xs text-slate-600">Real-time streaming speech-to-text in Kazakh Cyrillic or English.</p>
              </div>
              {liveMode === 'transcribe' ? (
                <button
                  type="button"
                  onClick={stopLiveSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  <MicOff className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startLiveSession('transcribe')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173F35] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Start Mic</span>
                </button>
              )}
            </div>

            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Language Hint</span>
              <select
                value={transcribeLang}
                onChange={(e) => setTranscribeLang(e.target.value)}
                disabled={liveMode === 'transcribe'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">Auto-detect language</option>
                <option value="kk">Kazakh (kk)</option>
                <option value="en">English (en)</option>
                <option value="ru">Russian (ru)</option>
              </select>
            </label>

            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 min-h-[160px] text-sm text-slate-900 leading-relaxed whitespace-pre-wrap">
              {liveFinalText || liveInterim ? (
                <>
                  <span>{liveFinalText}</span>
                  {liveInterim && <span className="text-slate-500 italic"> {liveInterim}</span>}
                </>
              ) : (
                <span className="text-slate-400">Your live transcript will appear here as you speak...</span>
              )}
            </div>
            {(liveFinalText || liveInterim) && (
              <button
                type="button"
                onClick={() => {
                  setLiveFinalText('');
                  setLiveInterim('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-[#173F35] cursor-pointer"
              >
                Clear transcript
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-4 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-[#173F35] font-display">Upload Audio Clip</h2>
              <p className="text-xs text-slate-600">Transcribe MP3, WAV, WebM, M4A, or OGG recordings via v1beta transcription.</p>
            </div>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#C7BEA6] bg-[#F5F5F0]/70 hover:bg-[#F5F5F0] px-4 py-8 text-center cursor-pointer transition-colors">
              <Upload className="w-6 h-6 text-[#173F35] mb-2" />
              <span className="text-xs font-bold text-[#173F35]">
                {audioFileBusy ? 'Transcribing audio...' : 'Choose an audio file (max ~6 MB)'}
              </span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                disabled={audioFileBusy}
                onChange={(e) => void handleAudioFileUpload(e.target.files?.[0])}
              />
            </label>
            {audioFileError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                {audioFileError}
              </div>
            )}
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 min-h-[120px] text-sm text-slate-900 whitespace-pre-wrap">
              {audioFileResult || <span className="text-slate-400">File transcript output will appear here.</span>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Writing Grader (gemini-decision-2) */}
      {activeTab === 'score' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-lg font-bold text-[#173F35] font-display">Kazakh Writing Rubric Grader</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="space-y-1 text-xs font-semibold text-slate-700">
                <span>Target Level</span>
                <select
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value as LevelCode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {(['A1', 'A2', 'B1', 'B2', 'C1'] as LevelCode[]).map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-semibold text-slate-700">
                <span>Writing Prompt</span>
                <input
                  type="text"
                  value={gradePrompt}
                  onChange={(e) => setGradePrompt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>Your Kazakh Text</span>
              <textarea
                rows={5}
                value={gradeText}
                onChange={(e) => setGradeText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed"
                placeholder="Write a few sentences in Kazakh Cyrillic..."
              />
            </label>
            {gradeError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                {gradeError}
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleGradeSubmit()}
              disabled={gradeBusy || !gradeText.trim()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer disabled:opacity-50"
            >
              {gradeBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scale className="w-4 h-4" />}
              <span>{gradeBusy ? 'Scoring...' : 'Evaluate Writing'}</span>
            </button>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-4 shadow-xs">
            <h3 className="text-lg font-bold text-[#173F35] font-display">Calibrated Evaluation</h3>
            {!gradeResult ? (
              <p className="text-sm text-slate-500">
                Submit a Kazakh sentence to receive a calibrated 1–5 CEFR rubric score, primary grammar area to review, and level-readiness check.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rubric Score</div>
                    <div className="text-3xl font-extrabold text-[#173F35] mt-1 font-display">
                      {String(gradeResult.rubric_score?.answer ?? gradeResult.rubric_score?.value ?? '—')} / 5
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Meets {gradeLevel} Standard
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <CheckCircle2 className={`w-5 h-5 ${Boolean(gradeResult.ready_for_next_level?.answer ?? gradeResult.ready_for_next_level?.value) ? 'text-emerald-700' : 'text-amber-600'}`} />
                      <span className="text-sm font-bold text-slate-900">
                        {Boolean(gradeResult.ready_for_next_level?.answer ?? gradeResult.ready_for_next_level?.value)
                          ? 'Yes — on track'
                          : 'Needs more practice'}
                      </span>
                    </div>
                  </div>
                </div>

                {gradeResult.grammar_focus && (
                  <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#9B7845]">
                      Primary Focus Area
                    </div>
                    <div className="text-sm font-bold text-[#173F35]">
                      {String(gradeResult.grammar_focus.answer ?? gradeResult.grammar_focus.value ?? '')}
                    </div>
                    {gradeResult.grammar_focus.probabilities && (
                      <div className="space-y-1.5 pt-1">
                        {Object.entries(gradeResult.grammar_focus.probabilities)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 4)
                          .map(([label, prob]) => (
                            <div key={label} className="space-y-0.5">
                              <div className="flex justify-between text-[11px] text-slate-600">
                                <span className="truncate pr-2">{label}</span>
                                <span className="font-semibold">{Math.round(prob * 100)}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#E2DDD0] overflow-hidden">
                                <div
                                  className="h-full bg-[#173F35] rounded-full"
                                  style={{ width: `${Math.max(2, Math.round(prob * 100))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Document & File Analyzer */}
      {activeTab === 'docs' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-lg font-bold text-[#173F35] font-display">Analyze Study Docs &amp; Files</h2>
            <p className="text-xs text-slate-600">
              Upload a PDF, Word/Excel/PowerPoint document, image, or text file to extract Kazakh vocabulary, summaries, and study questions.
            </p>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#C7BEA6] bg-[#F5F5F0]/70 hover:bg-[#F5F5F0] px-4 py-7 text-center cursor-pointer transition-colors">
              <Upload className="w-6 h-6 text-[#173F35] mb-2" />
              <span className="text-xs font-bold text-[#173F35] truncate max-w-full">
                {docFile ? docFile.name : 'Select PDF, DOCX, XLSX, PPTX, TXT, or Image'}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.xlsx,.pptx,.txt,.md,.csv,.json,image/*"
                className="hidden"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              <span>What should we analyze?</span>
              <textarea
                rows={3}
                value={docQuestion}
                onChange={(e) => setDocQuestion(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
              />
            </label>
            {docError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                {docError}
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleAnalyzeDoc()}
              disabled={docBusy || !docFile}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer disabled:opacity-50"
            >
              {docBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              <span>{docBusy ? 'Analyzing file...' : 'Analyze Document'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-3 shadow-xs">
            <h3 className="text-lg font-bold text-[#173F35] font-display">Analysis Notes</h3>
            <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 min-h-[260px] text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {docAnalysis || <span className="text-slate-400">Upload a file and run analysis to see structured notes here.</span>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Smart Semantic Search (gemini-embedding-2) */}
      {activeTab === 'semantic' && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#173F35] font-display">Smart Meaning Search</h2>
            <p className="text-xs text-slate-600">
              Search Qazaqsha grammar lessons and vocabulary by meaning — even without exact Kazakh spelling.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={semQuery}
              onChange={(e) => setSemQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSemanticSearch()}
              placeholder="e.g., polite greetings for older people, suffix rules, food words..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => void handleSemanticSearch()}
              disabled={semBusy || !semQuery.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer disabled:opacity-50 shrink-0"
            >
              {semBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>{semBusy ? 'Searching...' : 'Search by Meaning'}</span>
            </button>
          </div>
          {semError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
              {semError}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {semResults.map((r) => (
              <div key={r.id} className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9B7845]">
                    {r.kind}{r.level ? ` · ${r.level}` : ''}
                  </span>
                  <span className="text-[11px] font-semibold text-[#173F35]">
                    {Math.round(r.score * 100)}% match
                  </span>
                </div>
                <div className="text-sm font-bold text-[#173F35]">{r.title}</div>
                <div className="text-xs text-slate-600 leading-relaxed">{r.subtitle}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: Grounded Google Search */}
      {activeTab === 'search' && (
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#173F35] font-display">Live Kazakhstan &amp; Language Search</h2>
            <p className="text-xs text-slate-600">
              Get current facts about Kazakhstan holidays, travel, universities, and Kazakh language news with web citations.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={webQuery}
              onChange={(e) => setWebQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleGroundedSearch()}
              placeholder="Ask about Kazakhstan events, cities, visas, or Kazakh language updates..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => void handleGroundedSearch()}
              disabled={webBusy || !webQuery.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#1E5144] text-white text-sm font-bold border border-[#9B7845] cursor-pointer disabled:opacity-50 shrink-0"
            >
              {webBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
              <span>{webBusy ? 'Searching web...' : 'Search Web'}</span>
            </button>
          </div>
          {webError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
              {webError}
            </div>
          )}
          {webAnswer && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F5F5F0] border border-[#E2DDD0] p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {webAnswer}
              </div>
              {webSources.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#9B7845]">Sources</div>
                  <div className="flex flex-wrap gap-2">
                    {webSources.map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2DDD0] hover:border-[#9B7845] text-xs font-semibold text-[#173F35]"
                      >
                        <span className="truncate max-w-[220px]">{s.title || s.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
