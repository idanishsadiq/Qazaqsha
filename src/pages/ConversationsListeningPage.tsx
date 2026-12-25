import { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Stethoscope,
  MessageSquare,
} from 'lucide-react';
import type { LevelCode, PaymentItemType, QuizQuestion, UserState } from '../types';
import { CONVERSATIONS } from '../data/conversations';
import { AudioControls, MicRecorderPanel } from '../components/KazakhUI';
import { QuizEngine } from '../components/QuizEngine';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import {
  hasPaidMembershipAccess,
  recordQuestionFeedback,
  recordStudyMinutes,
} from '../utils/storage';

type ScenarioFilter = 'all' | 'medical' | 'daily' | 'academic';

const MEDICAL_IDS = new Set([
  'conv-hospital',
  'conv-pharmacy',
  'conv-clinical-history',
  'conv-er-triage',
  'conv-campus-clinic-briefing',
]);
const ACADEMIC_IDS = new Set([
  'conv-university',
  'conv-interview',
  'conv-seminar',
  'conv-research-collab',
]);

function matchesScenarioFilter(id: string, filter: ScenarioFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'medical') return MEDICAL_IDS.has(id);
  if (filter === 'academic') return ACADEMIC_IDS.has(id);
  return !MEDICAL_IDS.has(id) && !ACADEMIC_IDS.has(id);
}

export function ConversationsListeningPage({
  userState,
  updateUserState,
  userEmail,
  onOpenPayment,
  onTryFreeAlphabet,
  onTryFreeModule,
}: {
  userState: UserState;
  updateUserState: (updater: (prev: UserState) => UserState) => void;
  userEmail?: string;
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onTryFreeAlphabet?: () => void;
  onTryFreeModule?: () => void;
}) {
  const [scenarioFilter, setScenarioFilter] = useState<ScenarioFilter>('all');
  const [selectedId, setSelectedId] = useState(CONVERSATIONS[0].id);
  const [mode, setMode] = useState<'dialogues' | 'roleplay' | 'listening'>('dialogues');
  const [hideRoleIndex, setHideRoleIndex] = useState(-1);
  const [turnIndex, setTurnIndex] = useState(0);
  const [revealHint, setRevealHint] = useState(false);
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

  const filteredConversations = useMemo(
    () => CONVERSATIONS.filter((c) => matchesScenarioFilter(c.id, scenarioFilter)),
    [scenarioFilter]
  );

  const conv =
    filteredConversations.find((c) => c.id === selectedId) ||
    filteredConversations[0] ||
    CONVERSATIONS[0];
  const speakers = Array.from(new Set(conv.lines.map((l) => l.speaker)));

  const selectConversation = (id: string) => {
    setSelectedId(id);
    setHideRoleIndex(-1);
    setTurnIndex(0);
    setRevealHint(false);
  };

  const listeningQuiz = useMemo<QuizQuestion[]>(
    () => [
      {
        type: 'listen',
        prompt: 'Listen to the opening line and select the matching English meaning:',
        audioText: conv.lines[0].kz,
        guideFallback: conv.lines[0].guide,
        options: [
          conv.lines[0].en,
          'Where is the nearest metro station?',
          'I need to see a doctor tomorrow.',
          'Please bring two kilograms of apples.',
        ],
        correct: conv.lines[0].en,
        explanation: `"${conv.lines[0].kz}" means "${conv.lines[0].en}".`,
      },
      {
        type: 'listen',
        prompt: 'Listen to the response and identify the Kazakh phrase:',
        audioText: conv.lines[1]?.kz || conv.lines[0].kz,
        guideFallback: conv.lines[1]?.guide || conv.lines[0].guide,
        options: [
          conv.lines[1]?.en || conv.lines[0].en,
          'Good evening, how are you?',
          'Turn left at the next street.',
          'Today it is raining outside.',
        ],
        correct: conv.lines[1]?.en || conv.lines[0].en,
        explanation: `"${conv.lines[1]?.kz || conv.lines[0].kz}" means "${conv.lines[1]?.en || conv.lines[0].en}".`,
      },
      {
        type: 'mcq',
        prompt: `Dialogue comprehension (${conv.title}): ${conv.comprehension.question}`,
        options: conv.comprehension.options,
        correct: conv.comprehension.correct,
        explanation: `Based on the dialogue "${conv.title}".`,
      },
    ],
    [conv]
  );

  const markDialoguePracticed = () => {
    updateUserState((prev) =>
      recordStudyMinutes(
        {
          ...prev,
          completedConversations: prev.completedConversations.includes(conv.id)
            ? prev.completedConversations
            : [...prev.completedConversations, conv.id],
        },
        3
      )
    );
  };

  if (!hasPaidAccess) {
    const sampleConv = CONVERSATIONS.find((c) => c.id === 'conv-clinical-history') || CONVERSATIONS[0];
    return (
      <PracticeAccessGate
        title="Dialogues & Listening Classroom"
        subtitle={`Practice ${CONVERSATIONS.length} real-life Kazakh dialogues—including medical & clinical exchange scenes—use turn-by-turn role-play, record your voice, and test listening comprehension.`}
        highlights={[
          `${CONVERSATIONS.length} scenarios including clinical & hospital exchanges`,
          'Turn-by-turn interactive role-play mode with cue hints',
          'Normal & slow Kazakh voice playback + mic practice',
          'Listening comprehension quizzes for every scene',
        ]}
        userState={userState}
        onOpenPayment={onOpenPayment}
        onTryFreeAlphabet={onTryFreeAlphabet}
        onTryFreeModule={onTryFreeModule}
        preview={
          <div className="space-y-3">
            <div className="text-xs font-semibold text-teal-700">
              Sample Scene · {sampleConv.title} ({sampleConv.setting})
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {sampleConv.lines.slice(0, 2).map((line, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E4D8C]">{line.speaker}</span>
                    <AudioControls text={line.kz} compact />
                  </div>
                  <div className="text-base font-bold text-[#0F2447]">{line.kz}</div>
                  <div className="text-xs text-slate-600">{line.en}</div>
                </div>
              ))}
            </div>
          </div>
        }
      />
    );
  }

  const activeTurnLine = conv.lines[Math.min(turnIndex, conv.lines.length - 1)];
  const roleToPlay = hideRoleIndex === -1 ? 1 : hideRoleIndex;
  const isUserTurn =
    activeTurnLine && activeTurnLine.speaker === (speakers[roleToPlay] || speakers[0]);

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
            Conversations &amp; Listening Classroom
          </h1>
          <p className="text-sm text-slate-600">
            Practice {CONVERSATIONS.length} real-life Kazakh dialogues—including medical and clinical exchange scenes—in full view, turn-by-turn role-play, or listening quiz mode.
          </p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto max-w-full">
          {(
            [
              { id: 'dialogues', label: 'Full Dialogue' },
              { id: 'roleplay', label: 'Role-Play' },
              { id: 'listening', label: 'Listening Quiz' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setTurnIndex(0);
                setRevealHint(false);
              }}
              className={`min-h-[38px] px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                mode === t.id ? 'bg-[#0F2447] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All Scenes (${CONVERSATIONS.length})` },
            {
              id: 'medical',
              label: `Medical & Clinical (${CONVERSATIONS.filter((c) => matchesScenarioFilter(c.id, 'medical')).length})`,
              icon: Stethoscope,
            },
            {
              id: 'daily',
              label: `Daily Life (${CONVERSATIONS.filter((c) => matchesScenarioFilter(c.id, 'daily')).length})`,
              icon: MessageSquare,
            },
            {
              id: 'academic',
              label: `Academic & Pro (${CONVERSATIONS.filter((c) => matchesScenarioFilter(c.id, 'academic')).length})`,
            },
          ] as const
        ).map((f) => {
          const active = scenarioFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setScenarioFilter(f.id);
                const first = CONVERSATIONS.find((c) => matchesScenarioFilter(c.id, f.id));
                if (first) selectConversation(first.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[38px] transition-colors ${
                active
                  ? 'bg-[#173F35] text-white border-[#173F35]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#173F35]/50'
              }`}
            >
              {'icon' in f && f.icon && <f.icon className="w-3.5 h-3.5" />}
              <span>{f.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Mobile compact horizontal switcher */}
        <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {filteredConversations.map((c) => {
            const done = userState.completedConversations.includes(c.id);
            const active = c.id === conv.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectConversation(c.id)}
                className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer min-w-[175px] ${
                  active
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-white text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={active ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold'}>
                    {c.level}
                    {MEDICAL_IDS.has(c.id) ? ' · Clinical' : ''}
                  </span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </div>
                <div className="font-bold text-xs mt-0.5 truncate">{c.title}</div>
              </button>
            );
          })}
        </div>

        {/* Desktop vertical scene list */}
        <div className="hidden lg:block lg:col-span-4 space-y-2 max-h-[72vh] overflow-y-auto pr-1">
          {filteredConversations.map((c) => {
            const done = userState.completedConversations.includes(c.id);
            const active = c.id === conv.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectConversation(c.id)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-[#1E4D8C]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={active ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold'}>
                    Level {c.level}
                    {MEDICAL_IDS.has(c.id) ? ' · Clinical' : ''}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <div className="font-bold text-sm">{c.title}</div>
                <div className={`text-xs mt-0.5 ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                  {c.setting}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {mode === 'dialogues' && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#0F2447]">{conv.title}</h2>
                  <p className="text-xs text-slate-500">{conv.setting}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {speakers.slice(0, 2).map((sp, idx) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setHideRoleIndex((prev) => (prev === idx ? -1 : idx))}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                        hideRoleIndex === idx
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {hideRoleIndex === idx ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>Practice as {sp.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {conv.lines.map((line, i) => {
                  const isHidden =
                    hideRoleIndex !== -1 && line.speaker === speakers[hideRoleIndex];
                  return (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1E4D8C]">
                          {line.speaker}
                        </span>
                        <AudioControls
                          text={line.kz}
                          compact
                          voice={speakers.indexOf(line.speaker) % 2 === 0 ? 'Kore' : 'Puck'}
                        />
                      </div>
                      {isHidden ? (
                        <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-sm text-teal-900">
                          <strong>Your turn to speak!</strong> Meaning: “{line.en}”
                        </div>
                      ) : (
                        <>
                          <div className="text-base sm:text-lg font-bold text-[#0F2447]">{line.kz}</div>
                          <div className="text-sm font-medium text-slate-700">{line.en}</div>
                          <div className="text-xs text-slate-500">Guide: {line.guide}</div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <MicRecorderPanel
                targetKazakh={conv.lines[0].kz}
                targetEnglish={conv.lines[0].en}
                onRecorded={() => {
                  updateUserState((p) => ({
                    ...p,
                    speakingExercisesCompleted: p.speakingExercisesCompleted + 1,
                  }));
                  markDialoguePracticed();
                }}
              />

              <button
                type="button"
                onClick={markDialoguePracticed}
                className="px-4 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]"
              >
                Mark Conversation Practiced
              </button>
            </div>
          )}

          {mode === 'roleplay' && activeTurnLine && (
            <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-teal-700">
                    Turn-by-Turn Role-Play · Step {turnIndex + 1} of {conv.lines.length}
                  </div>
                  <h2 className="text-xl font-bold text-[#0F2447]">{conv.title}</h2>
                  <p className="text-xs text-slate-500">{conv.setting}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {speakers.slice(0, 2).map((sp, idx) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setHideRoleIndex(idx);
                        setRevealHint(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer min-h-[36px] ${
                        roleToPlay === idx
                          ? 'bg-[#173F35] text-white border-[#173F35]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Play as {sp.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#173F35] transition-all duration-300"
                  style={{ width: `${Math.round(((turnIndex + 1) / conv.lines.length) * 100)}%` }}
                />
              </div>

              <div
                className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
                  isUserTurn
                    ? 'bg-teal-50/60 border-teal-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#0F2447]">
                    {isUserTurn ? `Your Turn · ${activeTurnLine.speaker}` : `Partner · ${activeTurnLine.speaker}`}
                  </span>
                  <AudioControls
                    text={activeTurnLine.kz}
                    compact
                    voice={roleToPlay === 0 ? 'Puck' : 'Kore'}
                  />
                </div>

                {isUserTurn && !revealHint ? (
                  <div className="space-y-3 py-2">
                    <div className="text-xs font-semibold text-teal-800">
                      Say this line aloud in Kazakh:
                    </div>
                    <div className="text-lg sm:text-xl font-bold text-[#0F2447]">
                      “{activeTurnLine.en}”
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevealHint(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-teal-300 text-xs font-semibold text-teal-900 hover:bg-teal-50 cursor-pointer min-h-[38px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Reveal Kazakh Hint</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-xl sm:text-2xl font-bold text-[#0F2447]">
                      {activeTurnLine.kz}
                    </div>
                    <div className="text-sm font-medium text-slate-700">{activeTurnLine.en}</div>
                    <div className="text-xs text-slate-500">Guide: {activeTurnLine.guide}</div>
                  </div>
                )}
              </div>

              {isUserTurn && (
                <MicRecorderPanel
                  targetKazakh={activeTurnLine.kz}
                  targetEnglish={activeTurnLine.en}
                  onRecorded={() => {
                    updateUserState((p) => ({
                      ...p,
                      speakingExercisesCompleted: p.speakingExercisesCompleted + 1,
                    }));
                  }}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={turnIndex === 0}
                    onClick={() => {
                      setTurnIndex((i) => Math.max(0, i - 1));
                      setRevealHint(false);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer min-h-[40px]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTurnIndex(0);
                      setRevealHint(false);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>

                {turnIndex < conv.lines.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTurnIndex((i) => Math.min(conv.lines.length - 1, i + 1));
                      setRevealHint(false);
                    }}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-bold cursor-pointer min-h-[40px]"
                  >
                    <span>Next Turn</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      markDialoguePracticed();
                      setMode('listening');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer min-h-[40px]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Finish &amp; Take Listening Quiz</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'listening' && (
            <QuizEngine
              key={conv.id}
              title={`Listening Test · ${conv.title}`}
              questions={listeningQuiz}
              onQuestionFeedback={(entry) =>
                updateUserState((prev) => recordQuestionFeedback(prev, entry))
              }
              onComplete={({ score, total }) =>
                updateUserState((prev) =>
                  recordStudyMinutes(
                    {
                      ...prev,
                      completedListening: prev.completedListening.includes(conv.id)
                        ? prev.completedListening
                        : [...prev.completedListening, conv.id],
                      quizHistory: [
                        ...prev.quizHistory,
                        {
                          date: new Date().toISOString().slice(0, 10),
                          topic: `Listening: ${conv.title}`,
                          score,
                          total,
                        },
                      ],
                    },
                    3
                  )
                )
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
