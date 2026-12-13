import { useState } from 'react';
import { X, Compass, ArrowRight, CheckCircle2, Sparkles, HelpCircle } from 'lucide-react';
import type { LevelCode } from '../types';

const UNKNOWN_OPTION = '__DONT_KNOW__';

interface PlacementQuestion {
  tier: LevelCode;
  prompt: string;
  options: string[];
  correct: string;
  note: string;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    tier: 'A1',
    prompt: 'What does “Сәлеметсіз бе?” mean in Kazakh?',
    options: ['Goodbye', 'Hello (polite)', 'Thank you', 'Excuse me'],
    correct: 'Hello (polite)',
    note: '“Сәлеметсіз бе?” is the standard polite greeting in Kazakh.',
  },
  {
    tier: 'A1',
    prompt: 'Choose the correct Kazakh translation for “My name is Aliya.”',
    options: [
      'Менің атым Әлия.',
      'Сенің атың Әлия.',
      'Мен Әлияда бармын.',
      'Ол Әлия келді.',
    ],
    correct: 'Менің атым Әлия.',
    note: '“Менің атым...” literally means “My name...”.',
  },
  {
    tier: 'A2',
    prompt: 'Which suffix correctly completes “Мен қала___ барамын” (I am going TO the city)?',
    options: ['-ға', '-да', '-дан', '-пен'],
    correct: '-ға',
    note: 'Back-vowel word “қала” takes dative suffix “-ға” (қалаға).',
  },
  {
    tier: 'A2',
    prompt: 'What is the past tense of “оқу” (to read/study) for “Мен” (I)?',
    options: ['Мен оқимын', 'Мен оқыдым', 'Мен оқыймын', 'Мен оқып отыр'],
    correct: 'Мен оқыдым',
    note: 'Past definite is formed with -ды/-ді + personal ending (-м): оқыдым.',
  },
  {
    tier: 'B1',
    prompt: 'Choose the correct locative form: “Кітап үстел___ жатыр” (The book is on the table).',
    options: ['үстелге', 'үстелден', 'үстелде', 'үстелді'],
    correct: 'үстелде',
    note: 'Front-vowel voiced ending “үстел” takes locative “-де” (үстелде).',
  },
  {
    tier: 'B1',
    prompt: 'What does “Уақытым болса, міндетті түрде барамын” mean?',
    options: [
      'Even though I went, I had no time.',
      'If I have time, I will definitely go.',
      'I always go when I finish work.',
      'I used to go there every week.',
    ],
    correct: 'If I have time, I will definitely go.',
    note: 'The conditional suffix “-са/-се” expresses “if”.',
  },
  {
    tier: 'B2',
    prompt: 'Which postposition fits “Жиналыстан ___ кофе іштік” (We drank coffee AFTER the meeting)?',
    options: ['дейін', 'кейін', 'туралы', 'үшін'],
    correct: 'кейін',
    note: 'Ablative (-дан/-тан) + “кейін” means “after”.',
  },
  {
    tier: 'B2',
    prompt: 'What is the meaning of “Көп түкірсе — көл” (traditional Kazakh proverb)?',
    options: [
      'Patience solves every argument.',
      'Many small contributions create something great.',
      'Never travel alone across the steppe.',
      'Honesty builds lasting trust.',
    ],
    correct: 'Many small contributions create something great.',
    note: 'Literally “When many spit together, it forms a lake” — unity makes strength.',
  },
  {
    tier: 'C1',
    prompt: 'Identify the correct participle construction: “The letter that I wrote yesterday”.',
    options: [
      'Кеше жазатын хатым',
      'Кеше жазған хатым',
      'Кеше жазып хат',
      'Кеше жазу үшін хат',
    ],
    correct: 'Кеше жазған хатым',
    note: 'Past participle “-ған/-ген” modifies the head noun with possessive agreement on “хат”.',
  },
  {
    tier: 'C1',
    prompt: 'In formal Kazakh discourse, what does “Осы орайда атап өткен жөн...” introduce?',
    options: [
      'An informal apology',
      'A worthwhile point to note in this context',
      'A sudden disagreement',
      'A personal invitation',
    ],
    correct: 'A worthwhile point to note in this context',
    note: 'Used in academic, civic, and business Kazakh to highlight an important observation.',
  },
];

export function PlacementTestModal({
  open,
  onClose,
  onComplete,
}: {
  open: boolean;
  onClose: () => void;
  onComplete: (recommendedLevel: LevelCode, scorePct: number) => void;
}) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [unknownCount, setUnknownCount] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!open) return null;

  const q = PLACEMENT_QUESTIONS[step];
  const finalPct = Math.round((correctCount / PLACEMENT_QUESTIONS.length) * 100);
  const recommendedLevel: LevelCode =
    finalPct >= 85
      ? 'C1'
      : finalPct >= 70
      ? 'B2'
      : finalPct >= 50
      ? 'B1'
      : finalPct >= 30
      ? 'A2'
      : 'A1';

  const handleNext = () => {
    if (!selected) return;
    const isUnknown = selected === UNKNOWN_OPTION;
    const isRight = !isUnknown && selected === q.correct;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrect);
    if (isUnknown) {
      setUnknownCount((c) => c + 1);
    }
    setSelected(null);

    if (step + 1 < PLACEMENT_QUESTIONS.length) {
      setStep((s) => s + 1);
    } else {
      const pct = Math.round((nextCorrect / PLACEMENT_QUESTIONS.length) * 100);
      const rec: LevelCode =
        pct >= 85 ? 'C1' : pct >= 70 ? 'B2' : pct >= 50 ? 'B1' : pct >= 30 ? 'A2' : 'A1';
      setFinished(true);
      onComplete(rec, pct);
    }
  };

  const resetAndClose = () => {
    setStep(0);
    setSelected(null);
    setCorrectCount(0);
    setUnknownCount(0);
    setFinished(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full overflow-hidden shadow-xl">
        <div className="bg-[#0F2447] text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>Qazaqsha Language Placement Assessment</span>
            </div>
            <h2 className="text-lg font-bold font-display">
              {finished ? 'Placement Recommendation Ready' : `Question ${step + 1} of ${PLACEMENT_QUESTIONS.length} · Level ${q.tier}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close placement assessment"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!finished ? (
            <>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all"
                  style={{ width: `${((step + 1) / PLACEMENT_QUESTIONS.length) * 100}%` }}
                />
              </div>

              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-bold text-[#0F2447]">{q.prompt}</h3>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const active = selected === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelected(opt)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0F2447] text-white border-[#0F2447]'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-[#1E4D8C]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setSelected(UNKNOWN_OPTION)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer flex items-center gap-2.5 ${
                      selected === UNKNOWN_OPTION
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-600 border-dashed border-slate-300 hover:border-teal-600 hover:text-[#0F2447]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="font-semibold">I don&apos;t know / Not sure yet</div>
                      <div
                        className={`text-[11px] ${
                          selected === UNKNOWN_OPTION ? 'text-teal-100' : 'text-slate-500'
                        }`}
                      >
                        Skip without guessing — helps place you accurately at your real level
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="text-xs text-slate-500">
                  A1 Module 1 &amp; Alphabet stay free regardless of score.
                </span>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {step + 1 === PLACEMENT_QUESTIONS.length
                      ? 'Finish & View Level'
                      : selected === UNKNOWN_OPTION
                      ? 'Skip Question'
                      : 'Next'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-full bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-teal-700 tabular-nums">
                  Diagnostic Score: {finalPct}% ({correctCount}/{PLACEMENT_QUESTIONS.length} correct
                  {unknownCount > 0 ? ` · ${unknownCount} skipped` : ''})
                </div>
                <h3 className="text-2xl font-extrabold text-[#0F2447] font-display">
                  Recommended Starting Level: {recommendedLevel}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Your profile has been updated to Level {recommendedLevel}. You can still explore Level A1 Module 1 and the full Kazakh Alphabet free anytime, or enroll in a paid tier for Practice and AI Tutor.
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Saved to your Qazaqsha learner profile</span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-6 py-2.5 rounded-lg bg-[#0F2447] hover:bg-[#1E4D8C] text-white text-xs font-semibold cursor-pointer"
                >
                  Continue Learning
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
