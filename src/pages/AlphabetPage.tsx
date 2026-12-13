import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { AlphabetLetter, QuizQuestion, UserState } from '../types';
import { KAZAKH_ALPHABET, SOUND_CONTRASTS } from '../data/alphabet';
import { AudioControls, MicRecorderPanel } from '../components/KazakhUI';
import { QuizEngine } from '../components/QuizEngine';
import { recordQuestionFeedback } from '../utils/storage';

export function AlphabetPage({
  userState,
  updateUserState,
}: {
  userState: UserState;
  updateUserState: (updater: (prev: UserState) => UserState) => void;
}) {
  const [selectedLetter, setSelectedLetter] = useState<AlphabetLetter>(KAZAKH_ALPHABET[1]);
  const [filterSpecial, setFilterSpecial] = useState(false);
  const [tab, setTab] = useState<'grid' | 'contrasts' | 'drills'>('grid');

  const visibleLetters = filterSpecial
    ? KAZAKH_ALPHABET.filter((l) => l.special)
    : KAZAKH_ALPHABET;

  const selectLetter = (letter: AlphabetLetter) => {
    setSelectedLetter(letter);
    if (!userState.exploredLetters.includes(letter.upper)) {
      updateUserState((prev) => ({
        ...prev,
        exploredLetters: [...prev.exploredLetters, letter.upper],
      }));
    }
  };

  const drillQuestions = useMemo<QuizQuestion[]>(
    () => [
      {
        type: 'listen',
        prompt: 'Listen and identify the word starting with deep uvular Қ:',
        audioText: 'Қала',
        guideFallback: 'qah-LAH (deep throat Қ)',
        options: ['Қала (City)', 'Кітап (Book)', 'Гүл (Flower)', 'Үй (House)'],
        correct: 'Қала (City)',
        explanation: 'Қала starts with deep uvular Қ and means "City".',
      },
      {
        type: 'pronunciation',
        prompt: 'Which letter sounds like "ng" in "sing" (without a hard "g")?',
        options: ['Н', 'Ң', 'Ғ', 'Һ'],
        correct: 'Ң',
        explanation: 'Ң (/ŋ/) is a single nasal sound as in "таң" (morning).',
      },
      {
        type: 'mcq',
        prompt: 'Match the letter "Ү ү" with its example word:',
        options: ['Үй (House)', 'Ұстаз (Teacher)', 'Алма (Apple)', 'Ыдыс (Dish)'],
        correct: 'Үй (House)',
        explanation: 'Үй (üy) begins with the front rounded vowel Ү.',
      },
      {
        type: 'mcq',
        prompt: 'How do "Қ" and "К" differ in Kazakh?',
        options: [
          'Қ is deep throat (back vowels); К is front palate (front vowels)',
          'Қ is silent; К is rolled',
          'They have identical pronunciation',
          'Қ is only used in loanwords',
        ],
        correct: 'Қ is deep throat (back vowels); К is front palate (front vowels)',
        explanation: 'Kazakh harmony pairs Қ with back vowels and К with front vowels.',
      },
      {
        type: 'match',
        prompt: 'Match each distinctive Kazakh letter word with its English meaning:',
        pairs: [
          { kz: 'Әке', en: 'Father' },
          { kz: 'Қала', en: 'City' },
          { kz: 'Үй', en: 'House / Home' },
          { kz: 'Таң', en: 'Morning / Dawn' },
        ],
        explanation: 'Әке = Father, Қала = City, Үй = House, Таң = Morning.',
      },
    ],
    []
  );

  return (
    <div className="space-y-8 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
            Kazakh Cyrillic Alphabet (42 Letters)
          </h1>
          <p className="text-sm text-slate-600">
            Included free across all versions · Official modern Kazakh script with mouth position, IPA, audio, sound contrasts, and drills.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {[
            { id: 'grid', label: 'Alphabet Grid' },
            { id: 'contrasts', label: 'Similar Sounds' },
            { id: 'drills', label: 'Practice Drills' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'grid' | 'contrasts' | 'drills')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-[#0F2447] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'grid' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                Explored {userState.exploredLetters.length} of 42 letters
              </span>
              <button
                type="button"
                onClick={() => setFilterSpecial((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterSpecial
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-teal-50 text-teal-800 border-teal-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{filterSpecial ? 'Showing 9 Special Letters' : 'Focus 9 Special Kazakh Letters'}</span>
              </button>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
              {visibleLetters.map((item) => {
                const active = selectedLetter.upper === item.upper;
                const explored = userState.exploredLetters.includes(item.upper);
                return (
                  <motion.button
                    key={item.upper}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => selectLetter(item)}
                    className={`relative rounded-lg border py-3 px-1 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F2447] bg-[#0F2447] text-white'
                        : item.special
                        ? 'border-teal-300 bg-teal-50/60 text-[#0F2447] hover:border-teal-500'
                        : 'border-slate-200 bg-slate-50/70 text-[#0F2447] hover:border-[#1E4D8C]'
                    }`}
                  >
                    <div className="text-lg font-bold font-display">
                      {item.upper} {item.lower}
                    </div>
                    <div className={`text-[10px] font-mono-data ${active ? 'text-teal-200' : 'text-slate-500'}`}>
                      {item.ipa}
                    </div>
                    {explored && !active && (
                      <CheckCircle2 className="w-3 h-3 text-teal-600 absolute top-1.5 right-1.5" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
          <motion.div
            key={selectedLetter.upper}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-5 lg:sticky lg:top-20"
          >
            <div className="space-y-1">
              <div className="text-5xl font-bold text-[#0F2447] font-display">
                {selectedLetter.upper} {selectedLetter.lower}
              </div>
              <p className="text-xs text-slate-600">
                Letter name: <strong className="text-slate-900">{selectedLetter.name}</strong> · IPA:{' '}
                <strong className="font-mono-data text-slate-900">{selectedLetter.ipa}</strong>
                {selectedLetter.special ? ' · Distinctive Kazakh letter' : ''}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3 text-sm">
              <div>
                <span className="text-xs font-medium text-slate-500 block">
                  Approximate English sound
                </span>
                <span className="font-semibold text-slate-900">{selectedLetter.approx}</span>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500 block">
                  Tongue, lips, and mouth position
                </span>
                <span className="text-slate-700 leading-relaxed">{selectedLetter.mouthTip}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <span className="text-xs font-medium text-teal-700 block">Example word</span>
                <div className="text-2xl font-bold text-[#0F2447] font-display">
                  {selectedLetter.example}
                </div>
                <div className="text-sm font-semibold text-slate-800">
                  {selectedLetter.translation}
                  {userState.showTransliteration && (
                    <span className="text-xs text-slate-500 font-normal ml-2">
                      · translit: <span className="italic">{selectedLetter.translit}</span>
                    </span>
                  )}
                </div>
              </div>
              <AudioControls text={selectedLetter.example} />
            </div>

            <MicRecorderPanel
              targetKazakh={selectedLetter.example}
              targetEnglish={selectedLetter.translation}
              onRecorded={() =>
                updateUserState((p) => ({
                  ...p,
                  speakingExercisesCompleted: p.speakingExercisesCompleted + 1,
                }))
              }
            />
          </motion.div>
          </AnimatePresence>
        </div>
      )}

      {tab === 'contrasts' && (
        <div className="grid md:grid-cols-2 gap-5">
          {SOUND_CONTRASTS.map((c) => (
            <div key={c.pair} className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <div>
                <div className="text-lg font-bold text-teal-700 font-display">{c.pair}</div>
                <h2 className="text-lg font-bold text-[#0F2447] mt-0.5">{c.title}</h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{c.explanation}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                {c.examples.map((ex) => (
                  <div
                    key={ex.kz}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3"
                  >
                    <div>
                      <div className="font-bold text-[#0F2447]">
                        {ex.kz} <span className="font-medium text-slate-700">· {ex.en}</span>
                      </div>
                      <div className="text-xs text-slate-500">{ex.guide}</div>
                    </div>
                    <AudioControls text={ex.kz} compact />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'drills' && (
        <QuizEngine
          title="Alphabet & Sound Recognition"
          questions={drillQuestions}
          onQuestionFeedback={(entry) =>
            updateUserState((p) => recordQuestionFeedback(p, entry))
          }
          onComplete={({ score, total }) =>
            updateUserState((p) => ({
              ...p,
              alphabetDrillsCompleted: p.alphabetDrillsCompleted + 1,
              quizHistory: [
                ...p.quizHistory,
                { date: new Date().toISOString().slice(0, 10), topic: 'Alphabet Drills', score, total },
              ],
            }))
          }
        />
      )}
    </div>
  );
}
