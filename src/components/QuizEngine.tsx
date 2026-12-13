import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  Trophy,
  MessageSquareHeart,
} from 'lucide-react';
import type { HelpfulnessRating, QuestionFeedbackItem, QuizQuestion } from '../types';
import { AudioControls, KazakhKeyboard } from './KazakhUI';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const HELPFULNESS_OPTIONS: { value: HelpfulnessRating; label: string }[] = [
  { value: 1, label: 'Not helpful' },
  { value: 2, label: 'A little' },
  { value: 3, label: 'Helpful' },
  { value: 4, label: 'Very helpful' },
];

export function QuizEngine({
  questions,
  title = 'Interactive Practice',
  onComplete,
  onQuestionFeedback,
}: {
  questions: QuizQuestion[];
  title?: string;
  onComplete?: (result: { score: number; total: number; weakAreas: string[] }) => void;
  onQuestionFeedback?: (entry: Omit<QuestionFeedbackItem, 'date'>) => void;
}) {
  const [seed, setSeed] = useState(0);
  const randomized = useMemo(() => shuffle(questions), [questions, seed]);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [arranged, setArranged] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [activeLeft, setActiveLeft] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [weakAreas, setWeakAreas] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [feedbackMap, setFeedbackMap] = useState<
    Record<number, { rating: HelpfulnessRating; note: string }>
  >({});
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const q = randomized[index];

  const shuffledMatchRight = useMemo(() => {
    if (q?.type !== 'match' || !q.pairs) return [];
    return shuffle(q.pairs.map((p) => p.en));
  }, [q]);

  const resetQuestionState = () => {
    setSelected('');
    setArranged([]);
    setTyped('');
    setMatchedPairs({});
    setActiveLeft('');
    setSubmitted(false);
    setIsCorrect(false);
    setNoteDraft('');
    setNoteSaved(false);
  };

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setIndex(0);
    setScore(0);
    setWeakAreas([]);
    setFinished(false);
    setFeedbackMap({});
    resetQuestionState();
  };

  if (!q) {
    return (
      <div className="p-6 rounded-xl border border-slate-200 bg-white text-sm text-slate-600">
        No quiz questions available for this section yet.
      </div>
    );
  }

  const submitHelpfulness = (rating: HelpfulnessRating, noteText?: string) => {
    const cleanNote = (noteText ?? noteDraft).trim();
    setFeedbackMap((prev) => ({
      ...prev,
      [index]: { rating, note: cleanNote },
    }));
    onQuestionFeedback?.({
      quizTitle: title,
      topic: q.topic,
      prompt: q.prompt,
      rating,
      note: cleanNote || undefined,
    });
    if (noteText !== undefined) {
      setNoteSaved(true);
    }
  };

  const checkAnswer = () => {
    let ok = false;
    if (q.type === 'arrange') {
      ok = arranged.join(' ').trim() === (q.correct || '').trim();
    } else if (q.type === 'type') {
      const normalize = (s: string) => s.trim().toLowerCase().replace(/[.!?]/g, '');
      ok = normalize(typed) === normalize(q.correct || '');
    } else if (q.type === 'match' && q.pairs) {
      ok = q.pairs.every((p) => matchedPairs[p.kz] === p.en);
    } else {
      ok = selected === q.correct;
    }

    setIsCorrect(ok);
    setSubmitted(true);
    if (ok) {
      setScore((s) => s + 1);
    } else {
      setWeakAreas((prev) => [...prev, q.topic || q.prompt]);
    }
  };

  const handleNext = () => {
    if (index + 1 < randomized.length) {
      setIndex((i) => i + 1);
      resetQuestionState();
    } else {
      setFinished(true);
      onComplete?.({
        score,
        total: randomized.length,
        weakAreas,
      });
    }
  };

  const canSubmit = (): boolean => {
    if (q.type === 'arrange') return arranged.length > 0;
    if (q.type === 'type') return typed.trim().length > 0;
    if (q.type === 'match' && q.pairs) return Object.keys(matchedPairs).length === q.pairs.length;
    return Boolean(selected);
  };

  if (finished) {
    const pct = Math.round((score / randomized.length) * 100);
    const ratedEntries = Object.values(feedbackMap);
    const avgHelpful =
      ratedEntries.length > 0
        ? (
            ratedEntries.reduce((sum, item) => sum + item.rating, 0) / ratedEntries.length
          ).toFixed(1)
        : null;

    return (
      <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#0F2447]">Quiz Complete</h3>
            <p className="text-sm text-slate-600 tabular-nums">
              Score: <strong className="text-[#0F2447]">{score} / {randomized.length}</strong> · {pct}% accuracy
              {avgHelpful ? ` · Helpfulness: ${avgHelpful} / 4 (${ratedEntries.length} rated)` : ''}
            </p>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <motion.div
            className="h-full bg-[#1E4D8C]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>

        {weakAreas.length > 0 ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm">
            <p className="font-semibold text-amber-900 mb-1.5">Recommended areas to revise</p>
            <ul className="list-disc pl-5 text-amber-900 space-y-1 text-xs">
              {weakAreas.slice(0, 4).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900 font-medium">
            Complete accuracy! All concepts in this practice set are solid.
          </div>
        )}

        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] text-white text-sm font-semibold hover:bg-[#1E4D8C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      </div>
    );
  }

  const currentFeedback = feedbackMap[index];

  return (
    <AnimatePresence mode="wait">
    <motion.div
      key={`${seed}-${index}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-teal-700">{title}</div>
          <h4 className="text-base sm:text-lg font-bold text-[#0F2447]">{q.prompt}</h4>
        </div>
        <span className="text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap shrink-0">
          {index + 1} / {randomized.length}
        </span>
      </div>

      {q.type === 'listen' && q.audioText && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-700">Listen carefully and select the matching meaning</p>
            {q.guideFallback && (
              <p className="text-xs text-slate-500 mt-1">Pronunciation hint: {q.guideFallback}</p>
            )}
          </div>
          <AudioControls text={q.audioText} />
        </div>
      )}

      {q.type === 'suffix' && q.stem && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-lg font-bold text-[#0F2447]">
          <span>{q.stem}</span>
          <span className="text-teal-700">+ {selected || '___'}</span>
        </div>
      )}

      {q.options && (
        <div className="grid sm:grid-cols-2 gap-2.5">
          {q.options.map((opt) => {
            const active = selected === opt;
            let cls = 'border-slate-200 bg-white hover:border-[#1E4D8C] text-slate-800';
            if (submitted) {
              if (opt === q.correct) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
              else if (active && opt !== q.correct) cls = 'border-rose-400 bg-rose-50 text-rose-900';
            } else if (active) {
              cls = 'border-[#0F2447] bg-blue-50/70 text-[#0F2447] ring-2 ring-blue-100';
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={submitted}
                onClick={() => setSelected(opt)}
                className={`text-left px-4 py-3 rounded-lg border font-medium text-sm transition-colors cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {q.type === 'arrange' && q.tiles && (
        <div className="space-y-3">
          <div className="min-h-14 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-3 flex flex-wrap gap-2">
            {arranged.length === 0 ? (
              <span className="text-xs text-slate-500 self-center">Click word tiles below in the right order...</span>
            ) : (
              arranged.map((tile, idx) => (
                <button
                  key={`${tile}-${idx}`}
                  type="button"
                  disabled={submitted}
                  onClick={() => setArranged((prev) => prev.filter((_, i) => i !== idx))}
                  className="px-3 py-1.5 rounded-lg bg-[#0F2447] text-white text-sm font-semibold cursor-pointer"
                >
                  {tile}
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {q.tiles.map((tile, idx) => {
              const usedCount = arranged.filter((t) => t === tile).length;
              const totalCount = q.tiles!.filter((t) => t === tile).length;
              const usedUp = usedCount >= totalCount;
              return (
                <button
                  key={`${tile}-${idx}`}
                  type="button"
                  disabled={submitted || usedUp}
                  onClick={() => setArranged((prev) => [...prev, tile])}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                >
                  {tile}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {q.type === 'type' && (
        <div className="space-y-3">
          <input
            type="text"
            value={typed}
            disabled={submitted}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Type in Kazakh Cyrillic..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-base font-semibold text-[#0F2447] focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          {!submitted && (
            <KazakhKeyboard
              onInsert={(ch) => setTyped((t) => t + ch)}
              onBackspace={() => setTyped((t) => t.slice(0, -1))}
            />
          )}
        </div>
      )}

      {q.type === 'match' && q.pairs && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">Kazakh (select first)</p>
            {q.pairs.map((p) => {
              const chosen = matchedPairs[p.kz];
              return (
                <button
                  key={p.kz}
                  type="button"
                  disabled={submitted}
                  onClick={() => setActiveLeft(p.kz)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    activeLeft === p.kz
                      ? 'border-teal-500 bg-teal-50 text-teal-900'
                      : chosen
                      ? 'border-blue-300 bg-blue-50 text-[#0F2447]'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span>{p.kz}</span>
                  {chosen && <span className="block text-xs text-blue-800 font-normal">Matched: {chosen}</span>}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">English meaning</p>
            {shuffledMatchRight.map((en) => (
              <button
                key={en}
                type="button"
                disabled={submitted || !activeLeft}
                onClick={() => {
                  if (!activeLeft) return;
                  setMatchedPairs((prev) => ({ ...prev, [activeLeft]: en }));
                  setActiveLeft('');
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#1E4D8C] disabled:opacity-60 text-sm font-medium cursor-pointer"
              >
                {en}
              </button>
            ))}
          </div>
        </div>
      )}

      {submitted && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-3"
        >
          <div
            className={`rounded-lg p-4 border text-sm space-y-1 ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{isCorrect ? 'Correct' : 'Not quite right'}</span>
            </div>
            {!isCorrect && q.correct && (
              <p>
                Correct answer: <strong>{q.correct}</strong>
              </p>
            )}
            {!isCorrect && q.type === 'match' && q.pairs && (
              <p>
                Correct pairs: {q.pairs.map((p) => `${p.kz} = ${p.en}`).join(' · ')}
              </p>
            )}
            <p className="text-xs opacity-90 pt-0.5">{q.explanation}</p>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2447]">
                <MessageSquareHeart className="w-4 h-4 text-teal-600 shrink-0" />
                <span>How much did this question help you?</span>
              </span>
              {currentFeedback && (
                <span className="text-xs font-medium text-teal-700">
                  Feedback saved ({currentFeedback.rating}/4)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HELPFULNESS_OPTIONS.map((opt) => {
                const picked = currentFeedback?.rating === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => submitHelpfulness(opt.value)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      picked
                        ? 'bg-[#0F2447] text-white border-[#0F2447]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-500'
                    }`}
                  >
                    {opt.value} · {opt.label}
                  </button>
                );
              })}
            </div>

            {currentFeedback && (
              <div className="flex gap-2 items-center pt-1">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => {
                    setNoteDraft(e.target.value);
                    setNoteSaved(false);
                  }}
                  placeholder="Optional: tell us what helped or felt unclear..."
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={() => submitHelpfulness(currentFeedback.rating, noteDraft)}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {noteSaved ? 'Saved' : 'Save note'}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}

      <div className="flex justify-end">
        {!submitted ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={!canSubmit()}
            onClick={checkAnswer}
            className="px-5 py-2.5 rounded-lg bg-[#0F2447] text-white text-sm font-semibold hover:bg-[#1E4D8C] disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            Check Answer
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <span>{index + 1 < randomized.length ? 'Next Question' : 'See Results'}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        )}
      </div>
    </motion.div>
    </AnimatePresence>
  );
}
