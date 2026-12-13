import { useMemo, useState } from 'react';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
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
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode) => void;
  onTryFreeAlphabet?: () => void;
  onTryFreeModule?: () => void;
}) {
  const [selectedId, setSelectedId] = useState(CONVERSATIONS[0].id);
  const [mode, setMode] = useState<'dialogues' | 'listening'>('dialogues');
  const [hideRoleIndex, setHideRoleIndex] = useState(-1);
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

  const conv = CONVERSATIONS.find((c) => c.id === selectedId) || CONVERSATIONS[0];
  const speakers = Array.from(new Set(conv.lines.map((l) => l.speaker)));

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
    const sampleConv = CONVERSATIONS[0];
    return (
      <PracticeAccessGate
        title="Dialogues & Listening Classroom"
        subtitle={`Practice ${CONVERSATIONS.length} real-life Kazakh dialogues, hide one speaker to role-play aloud, record your voice, and test listening comprehension at normal or slow speed.`}
        highlights={[
          `${CONVERSATIONS.length} everyday Kazakhstan dialogue scenarios`,
          'Interactive role-play mode (hide speaker lines)',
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

  return (
    <div className="space-y-8 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
            Conversations & Listening Classroom
          </h1>
          <p className="text-sm text-slate-600">
            Practice 9 real-life Kazakh dialogues, hide one speaker to role-play, and test listening comprehension at normal or slow speed.
          </p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setMode('dialogues')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'dialogues' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
            }`}
          >
            Conversation Classroom
          </button>
          <button
            type="button"
            onClick={() => setMode('listening')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'listening' ? 'bg-[#0F2447] text-white' : 'text-slate-600'
            }`}
          >
            Listening Practice
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2">
          {CONVERSATIONS.map((c) => {
            const done = userState.completedConversations.includes(c.id);
            const active = c.id === conv.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  setHideRoleIndex(-1);
                }}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-[#1E4D8C]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={active ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold'}>
                    Level {c.level}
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
          {mode === 'dialogues' ? (
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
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
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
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
                          <div className="text-lg font-bold text-[#0F2447]">{line.kz}</div>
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
                className="px-4 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                Mark Conversation Practiced
              </button>
            </div>
          ) : (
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
