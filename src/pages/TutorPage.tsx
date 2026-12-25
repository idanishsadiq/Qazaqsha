import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Send,
  Bot,
  Sparkles,
  AlertCircle,
  CheckSquare,
  Mic,
  Square,
  Volume2,
  VolumeX,
  Lock,
  Check,
  ArrowRight,
} from 'lucide-react';
import type { LevelCode, PaymentItemType, UserState } from '../types';
import {
  hasPaidMembershipAccess,
  LEVEL_PRICE_KZT,
  PLUS_PRICE_KZT,
  PRO_PRICE_KZT,
} from '../utils/storage';
import { AudioControls } from '../components/KazakhUI';
import { blobToBase64, playKazakhVoice, stopKazakhSpeech } from '../utils/audio';

const MODES = [
  { id: 'beginner', label: '1. Beginner Teacher', desc: 'Simple phrases & starter vocabulary' },
  { id: 'partner', label: '2. Conversation Partner', desc: 'Chat in Kazakh with English help' },
  { id: 'grammar', label: '3. Grammar Teacher', desc: 'Cases, suffixes & clear drills' },
  { id: 'vocabulary', label: '4. Vocabulary Trainer', desc: 'Themed word practice by category' },
  { id: 'simulation', label: '5. Real-Life Simulation', desc: 'Everyday Kazakhstan role-plays' },
];

const SCENARIOS = [
  'Ordering food in a restaurant',
  'Buying something in a shop',
  'Introducing yourself at university',
  'Asking someone for directions',
  'Talking to a taxi driver',
  'Visiting a doctor',
  'Having a casual conversation with a Kazakh speaker',
];

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export function TutorPage({
  userState,
  userEmail,
  onOpenPayment,
}: {
  userState: UserState;
  userEmail?: string;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
}) {
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);
  const [previewSample, setPreviewSample] = useState<'roleplay' | 'correction'>('roleplay');
  const [mode, setMode] = useState('beginner');
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [correctMode, setCorrectMode] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [aiStatus, setAiStatus] = useState<{ checked: boolean; aiConfigured: boolean }>({
    checked: false,
    aiConfigured: false,
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Сәлеметсіз бе! Welcome to your Qazaqsha AI Conversation Laboratory. Choose a teaching mode on the left, ask a grammar question, speak with the microphone, or type a Kazakh sentence for feedback.',
    },
  ]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { aiConfigured?: boolean }) =>
        setAiStatus({ checked: true, aiConfigured: Boolean(d.aiConfigured) })
      )
      .catch(() => setAiStatus({ checked: true, aiConfigured: false }));

    return () => {
      stopKazakhSpeech();
    };
  }, []);

  if (!hasPaidAccess) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-14">
        <div className="rounded-2xl bg-[#0F2447] text-white p-7 sm:p-10 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
            <Sparkles className="w-4 h-4" />
            <span>Included in All Paid Plans (GO · PLUS · PRO) · AI Conversation Laboratory</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-display leading-tight">
            Go Beyond Studying. Speak Kazakh with Your Personal AI Tutor.
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            The AI Conversation Laboratory turns passive lessons into active Kazakh communication with real-time dialogues, cultural role-plays, and instant sentence feedback — unlocked automatically with any paid Qazaqsha membership.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenPayment?.('level', userState.level || 'A1')}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#0F2447] text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <span>Enroll GO · {LEVEL_PRICE_KZT.toLocaleString('en-US')} ₸/level</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenPayment?.('plus', 'A1')}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <span>PLUS · {PLUS_PRICE_KZT.toLocaleString('en-US')} ₸</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPayment?.('pro', 'A1')}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F2447] text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <span>PRO · {PRO_PRICE_KZT.toLocaleString('en-US')} ₸</span>
            </button>
            <div className="text-xs text-slate-300 inline-flex items-center gap-1.5 ml-1">
              <Lock className="w-3.5 h-3.5 text-teal-300" />
              <span>Current plan: {userState.membershipTier.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {/* Interactive Sample Preview of the AI Conversation Lab */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-teal-700">
                Interactive Experience Preview · Hear How the AI Tutor Teaches
              </div>
              <h2 className="text-lg font-bold text-[#0F2447]">
                Inside the AI Conversation Laboratory
              </h2>
            </div>
            <div className="flex gap-1 bg-slate-100 rounded-lg p-1 text-xs">
              <button
                type="button"
                onClick={() => setPreviewSample('roleplay')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  previewSample === 'roleplay' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
                }`}
              >
                Almaty Café Role-Play
              </button>
              <button
                type="button"
                onClick={() => setPreviewSample('correction')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  previewSample === 'correction' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
                }`}
              >
                5-Part Sentence Feedback
              </button>
            </div>
          </div>

          {previewSample === 'roleplay' ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-start">
                <div className="max-w-xl rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-bold text-teal-700">AI Kazakh Tutor (Café Host)</div>
                  <p className="font-semibold text-[#0F2447]">
                    Сәлеметсіз бе! Қош келдіңіз! Не ішесіз — сүтті шай ма, әлде кофе ме?
                  </p>
                  <p className="text-xs text-slate-600">
                    Hello! Welcome! What will you drink — tea with milk, or coffee?
                  </p>
                  <AudioControls
                    text="Сәлеметсіз бе! Қош келдіңіз! Не ішесіз — сүтті шай ма, әлде кофе ме?"
                    compact
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-md rounded-xl bg-[#0F2447] text-white p-3.5 text-xs space-y-1">
                  <div className="text-teal-300 font-semibold">Learner Response</div>
                  <p className="text-sm font-medium">Маған бір сүтті шай беріңізші, рақмет!</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#0F2447] text-sm">
                Learner input: <span className="text-rose-700">“Мен барады үй.”</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                  <div className="font-bold text-emerald-700">Natural Kazakh Correction</div>
                  <div className="text-sm font-bold text-[#0F2447]">Мен үйге барамын.</div>
                  <div className="text-slate-600">I am going home. (men üy-GE bah-RAH-myn)</div>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                  <div className="font-bold text-[#1E4D8C]">Suffix &amp; Grammar Breakdown</div>
                  <p className="text-slate-600 leading-relaxed">
                    1) Use Dative <strong>-ге</strong> after <strong>үй</strong> (үйге = to home). 2) Verb goes last in SOV order with 1st-person ending <strong>-мын</strong>.
                  </p>
                </div>
              </div>
              <AudioControls text="Мен үйге барамын." compact />
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              title: '5-Part Sentence & Grammar Correction',
              desc: 'Submit any Kazakh sentence and receive your original text, natural correction, English translation, suffix breakdown, and pronunciation guide.',
            },
            {
              title: 'Real-Life Kazakhstan Role-Plays',
              desc: 'Practice ordering at a café, taking a taxi in Almaty, visiting a doctor, or university introductions with adaptive difficulty.',
            },
            {
              title: 'Voice Input & Kazakh Pronunciation',
              desc: 'Speak into your microphone for instant speech-to-text transcription and listen to replies spoken aloud in natural Kazakh.',
            },
            {
              title: 'Full PLUS Curriculum & All Certificates Included',
              desc: 'PRO includes everything in PLUS: all 5 levels (A1–C1, 50 modules) plus all 5 QR-verified certificates upon passing each exam (>70%).',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-xl bg-white border border-slate-200 p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2447]">
                <Check className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{card.title}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const nextMessages: ChatMsg[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setLoading(true);
    setErrorBanner('');

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          mode,
          level: userState.level,
          scenario: mode === 'simulation' ? scenario : '',
          correctMode,
        }),
      });
      const data = (await res.json()) as { reply?: string; message?: string };
      if (!res.ok) {
        setErrorBanner(data.message || 'The AI Tutor could not respond right now.');
      } else {
        const reply = data.reply || 'No response received.';
        setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
        if (autoVoice) {
          void playKazakhVoice(reply.slice(0, 380), {
            onError: (reason) => setErrorBanner(reason),
          });
        }
      }
    } catch {
      setErrorBanner(
        'Could not reach the AI Tutor service. All core courses, alphabet, vocabulary, grammar, and quizzes remain available.'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = async () => {
    if (recordingVoice) {
      mediaRecorderRef.current?.stop();
      setRecordingVoice(false);
      return;
    }

    setErrorBanner('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorBanner('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (blob.size < 200) return;

        setTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: blob.type || 'audio/webm',
            }),
          });
          const data = (await res.json()) as { transcript?: string; message?: string };
          if (!res.ok) {
            setErrorBanner(data.message || 'Could not transcribe voice input.');
          } else if (data.transcript) {
            setInput((prev) => (prev ? `${prev.trim()} ${data.transcript}` : data.transcript!));
          } else {
            setErrorBanner('Could not hear speech clearly. Try speaking closer to the microphone.');
          }
        } catch {
          setErrorBanner('Voice transcription failed. You can still type your message.');
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = mr;
      mr.start();
      setRecordingVoice(true);
    } catch {
      setErrorBanner('Microphone permission was denied. Allow mic access to speak to the tutor.');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
            AI Kazakh Language Tutor &amp; Conversation Laboratory
          </h1>
          <p className="text-sm text-slate-600">
            Adapts to your current level (<strong className="text-[#0F2447]">{userState.level}</strong>), speaks Kazakh aloud, accepts voice input, and gives structured corrections.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (autoVoice) stopKazakhSpeech();
            setAutoVoice((v) => !v);
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            autoVoice
              ? 'bg-teal-50 border-teal-200 text-teal-800'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {autoVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>Auto-speak replies: {autoVoice ? 'On' : 'Off'}</span>
        </button>
      </div>

      {aiStatus.checked && !aiStatus.aiConfigured && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <span>
            AI Tutor responses are currently unavailable because the server Gemini key is not configured. All courses, alphabet, vocabulary, grammar, dialogues, and spaced repetition continue to work normally.
          </span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2">
            <h2 className="text-xs font-semibold text-slate-500">Tutor mode</h2>
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                  mode === m.id
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:border-[#1E4D8C]'
                }`}
              >
                <div className="text-xs font-bold">{m.label}</div>
                <div className={`text-xs mt-0.5 ${mode === m.id ? 'text-slate-200' : 'text-slate-500'}`}>
                  {m.desc}
                </div>
              </button>
            ))}
          </div>

          {mode === 'simulation' && (
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5">
              <label className="text-xs font-semibold text-slate-600 block">
                Role-play scenario
              </label>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
                aria-label="Role-play scenario"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium bg-white"
              >
                {SCENARIOS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => sendMessage(`Let's start the role-play: ${scenario}. Please begin!`)}
                className="w-full py-2.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Start Simulation
              </button>
            </div>
          )}

          <label className="rounded-xl bg-white border border-slate-200 p-4 flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={correctMode}
              onChange={(e) => setCorrectMode(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong className="flex items-center gap-1 text-[#0F2447] mb-0.5">
                <CheckSquare className="w-3.5 h-3.5 text-teal-600" />
                5-Part Sentence Correction Mode
              </strong>
              Return original sentence, corrected Kazakh, English translation, explanation, and pronunciation guide.
            </span>
          </label>
        </div>

        <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 flex flex-col h-[600px]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-teal-600" />
              <span className="font-bold text-sm text-[#0F2447]">Qazaqsha Tutor</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Teach me 3 polite phrases',
                'Explain Қ vs К',
                'Correct: Мен барады үй',
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => sendMessage(quick)}
                  className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 hover:bg-teal-50 text-slate-700 cursor-pointer"
                >
                  {quick}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0F2447] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.content}
                  {m.role === 'assistant' && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200">
                      <AudioControls text={m.content.slice(0, 380)} compact />
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-600 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                <Sparkles className="w-4 h-4 text-teal-600 animate-spin" />
                <span>Preparing your Kazakh lesson...</span>
              </div>
            )}
          </div>

          {errorBanner && (
            <div className="mx-5 mb-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">
              {errorBanner}
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex gap-2">
            <button
              type="button"
              disabled={loading || transcribing}
              onClick={toggleVoiceInput}
              title={recordingVoice ? 'Stop speaking' : 'Speak Kazakh or English using your microphone'}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                recordingVoice
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
              }`}
            >
              {recordingVoice ? (
                <>
                  <Square className="w-4 h-4" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span className="hidden sm:inline">{transcribing ? 'Transcribing...' : 'Speak'}</span>
                </>
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                recordingVoice
                  ? 'Listening... click Stop when finished'
                  : 'Ask in English, type Kazakh, or use Speak...'
              }
              className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F2447] text-white text-sm font-semibold hover:bg-[#1E4D8C] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
