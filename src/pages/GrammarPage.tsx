import { useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { LevelCode, PaymentItemType, UserState } from '../types';
import { GRAMMAR_TOPICS } from '../data/grammar';
import { QuizEngine } from '../components/QuizEngine';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import { hasPaidMembershipAccess, recordQuestionFeedback } from '../utils/storage';

export function GrammarPage({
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
  const [selectedId, setSelectedId] = useState(GRAMMAR_TOPICS[0].id);
  const topic = GRAMMAR_TOPICS.find((t) => t.id === selectedId) || GRAMMAR_TOPICS[0];
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

  if (!hasPaidAccess) {
    const sample = GRAMMAR_TOPICS[0];
    return (
      <PracticeAccessGate
        title="Kazakh Grammar Classroom & Suffix Drills"
        subtitle={`Explore ${GRAMMAR_TOPICS.length} structured Kazakh grammar modules covering vowel harmony, the 7 noun cases, verb tenses, and interactive practice quizzes.`}
        highlights={[
          `${GRAMMAR_TOPICS.length} complete A1–C1 grammar workshops`,
          'Clear English formulas & morpheme breakdowns',
          'Common pitfalls explained for English speakers',
          'Interactive suffix & sentence-building quizzes',
        ]}
        userState={userState}
        onOpenPayment={onOpenPayment}
        onTryFreeAlphabet={onTryFreeAlphabet}
        onTryFreeModule={onTryFreeModule}
        preview={
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <div className="text-xs font-semibold text-teal-700">
                Sample Topic · Level {sample.level}
              </div>
              <h3 className="text-lg font-bold text-[#0F2447]">{sample.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600">{sample.explanation}</p>
              <div className="pt-2 border-t border-slate-200 text-xs">
                <span className="font-semibold text-[#1E4D8C]">Pattern: </span>
                <code className="font-mono-data font-bold text-[#0F2447]">{sample.pattern}</code>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {sample.examples.slice(0, 2).map((ex, i) => (
                <div key={i} className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
                  <div className="font-bold text-[#0F2447] text-sm">{ex.kz}</div>
                  <div className="text-teal-700 font-semibold">{ex.breakdown}</div>
                  <div className="text-slate-600">{ex.en}</div>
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
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
          Kazakh Grammar Classroom
        </h1>
        <p className="text-sm text-slate-600">
          Simple English explanations, grammatical patterns, morpheme-by-morpheme breakdowns, common pitfalls, and practice drills.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Compact horizontal switcher on mobile */}
        <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {GRAMMAR_TOPICS.map((t) => {
            const done = userState.completedGrammarTopics.includes(t.id);
            const active = t.id === topic.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer min-w-[180px] ${
                  active
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-white text-slate-800 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={active ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold'}>
                    Level {t.level}
                  </span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </div>
                <div className="font-bold text-xs mt-0.5 truncate">{t.title}</div>
              </button>
            );
          })}
        </div>

        {/* Desktop vertical topic sidebar */}
        <div className="hidden lg:block lg:col-span-4 space-y-2 max-h-[72vh] overflow-y-auto pr-1">
          {GRAMMAR_TOPICS.map((t) => {
            const done = userState.completedGrammarTopics.includes(t.id);
            const active = t.id === topic.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2447] text-white border-[#0F2447]'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-[#1E4D8C]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={active ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold'}>
                    Level {t.level}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <div className="font-bold text-sm">{t.title}</div>
                <p className={`text-xs mt-1 ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                  {t.summary}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
            <div>
              <span className="text-xs font-semibold text-teal-700">Level {topic.level}</span>
              <h2 className="text-2xl font-bold text-[#0F2447] mt-1">{topic.title}</h2>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{topic.explanation}</p>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-1">
              <span className="text-xs font-semibold text-[#1E4D8C] block">
                Grammatical pattern
              </span>
              <code className="text-sm font-bold text-[#0F2447] font-mono-data">{topic.pattern}</code>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500">
                Word-by-word breakdown and examples
              </h3>
              {topic.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-sm space-y-1"
                >
                  <div className="font-bold text-[#0F2447] text-base">{ex.kz}</div>
                  <div className="text-xs font-semibold text-teal-700">{ex.breakdown}</div>
                  <div className="text-slate-700">{ex.en}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Common mistake by English speakers</strong>
                <span>{topic.mistake}</span>
              </div>
            </div>
          </div>

          <QuizEngine
            key={topic.id}
            title={`Practice · ${topic.title}`}
            questions={topic.quiz}
            onQuestionFeedback={(entry) =>
              updateUserState((prev) => recordQuestionFeedback(prev, entry))
            }
            onComplete={({ score, total }) =>
              updateUserState((prev) => ({
                ...prev,
                completedGrammarTopics: prev.completedGrammarTopics.includes(topic.id)
                  ? prev.completedGrammarTopics
                  : [...prev.completedGrammarTopics, topic.id],
                quizHistory: [
                  ...prev.quizHistory,
                  { date: new Date().toISOString().slice(0, 10), topic: topic.title, score, total },
                ],
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}
