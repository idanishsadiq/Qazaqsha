import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Star, AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import type { LevelCode, PaymentItemType, QuizQuestion, UserState } from '../types';
import { VOCABULARY } from '../data/vocabulary';
import { AudioControls } from '../components/KazakhUI';
import { QuizEngine } from '../components/QuizEngine';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import {
  hasPaidMembershipAccess,
  recordQuestionFeedback,
  recordStudyMinutes,
  scheduleSrsWord,
} from '../utils/storage';

export function RevisionPage({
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
  const [tab, setTab] = useState<'daily' | 'difficult' | 'forgotten' | 'favorites' | 'weekly'>('daily');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

  const now = Date.now();
  const srs = userState.srs || {};

  const dailyList = useMemo(() => {
    const due = VOCABULARY.filter((w) => {
      const entry = srs[w.id];
      if (!entry) return userState.learnedWordIds.includes(w.id);
      return entry.nextReviewAt <= now;
    });
    return due.length > 0 ? due : VOCABULARY.slice(0, 6);
  }, [srs, userState.learnedWordIds, now]);

  const difficultList = useMemo(
    () =>
      VOCABULARY.filter((w) => {
        const rating = srs[w.id]?.lastRating;
        return rating === 'difficult';
      }),
    [srs]
  );

  const forgottenList = useMemo(
    () => VOCABULARY.filter((w) => srs[w.id]?.lastRating === 'again'),
    [srs]
  );

  const favoritesList = useMemo(
    () => VOCABULARY.filter((w) => userState.favoriteWordIds.includes(w.id)),
    [userState.favoriteWordIds]
  );

  const activeDeck =
    tab === 'difficult'
      ? difficultList
      : tab === 'forgotten'
      ? forgottenList
      : tab === 'favorites'
      ? favoritesList
      : dailyList;

  const currentCard = activeDeck[idx % Math.max(1, activeDeck.length)];

  const rateCard = (rating: 'again' | 'difficult' | 'good' | 'easy') => {
    if (!currentCard) return;
    updateUserState((prev) =>
      recordStudyMinutes(
        {
          ...prev,
          srs: scheduleSrsWord(prev.srs || {}, currentCard.id, rating),
        },
        1
      )
    );
    setRevealed(false);
    setIdx((i) => i + 1);
  };

  const weeklyQuestions = useMemo<QuizQuestion[]>(
    () => [
      {
        type: 'kz2en',
        prompt: 'What does "Рақмет!" mean?',
        options: ['Thank you!', 'Goodbye!', 'Excuse me', 'How much?'],
        correct: 'Thank you!',
        explanation: 'Рақмет (rahq-MET) means Thank you!',
      },
      {
        type: 'en2kz',
        prompt: 'Choose the polite Kazakh greeting for "Hello!":',
        options: ['Сәлеметсіз бе!', 'Кешіріңіз', 'Түсінбедім', 'Аялдама'],
        correct: 'Сәлеметсіз бе!',
        explanation: 'Сәлеметсіз бе! is the polite greeting.',
      },
      {
        type: 'match',
        prompt: 'Match each Kazakh word with its English meaning:',
        pairs: [
          { kz: 'Су', en: 'Water' },
          { kz: 'Нан', en: 'Bread' },
          { kz: 'Кітап', en: 'Book' },
          { kz: 'Үй', en: 'House / Home' },
        ],
        explanation: 'Су = Water, Нан = Bread, Кітап = Book, Үй = House / Home.',
      },
      {
        type: 'type',
        prompt: 'Type the Kazakh word for "Hello! (informal)":',
        correct: 'Сәлем',
        explanation: 'Сәлем (Sälem) is the everyday informal greeting.',
      },
      {
        type: 'arrange',
        prompt: 'Arrange the words to say "I drink tea":',
        tiles: ['ішемін.', 'шай', 'Мен'],
        correct: 'Мен шай ішемін.',
        explanation: 'Kazakh uses Subject (Мен) + Object (шай) + Verb (ішемін).',
      },
    ],
    []
  );

  if (!hasPaidAccess) {
    const sampleWord = VOCABULARY[0];
    return (
      <PracticeAccessGate
        title="Smart Revision & Spaced Repetition Centre"
        subtitle="Strengthen long-term Kazakh retention with adaptive SRS review queues (Daily, Difficult, Forgotten, Favourites) and Weekly Revision Tests."
        highlights={[
          'Adaptive Spaced Repetition scheduling (Again / Good / Easy)',
          'Dedicated Difficult, Forgotten & Favourites review decks',
          'Weekly comprehensive recall test with explanations',
          'Synced across devices with GO, PLUS & PRO plans',
        ]}
        userState={userState}
        onOpenPayment={onOpenPayment}
        onTryFreeAlphabet={onTryFreeAlphabet}
        onTryFreeModule={onTryFreeModule}
        preview={
          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-2 text-center">
              <div className="text-xs font-semibold text-teal-700">{sampleWord.category}</div>
              <div className="text-3xl font-bold text-[#0F2447] font-display">{sampleWord.kz}</div>
              <div className="text-sm font-semibold text-slate-700">{sampleWord.en}</div>
              <div className="flex justify-center pt-1">
                <AudioControls text={sampleWord.kz} compact />
              </div>
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="font-bold text-[#0F2447] text-sm">How SRS Scheduling Works</div>
              <p>
                Rate each recalled word as <strong>Again (10m)</strong>, <strong>Difficult (1d)</strong>,{' '}
                <strong>Good (1–4d)</strong>, or <strong>Easy (3d+)</strong> and Qazaqsha automatically schedules your next review right before you forget it.
              </p>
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
            Smart Revision & Spaced Repetition
          </h1>
          <p className="text-sm text-slate-600">
            Rate recall after each card to schedule your next review automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {[
            { id: 'daily', label: `Daily (${dailyList.length})`, icon: RefreshCw },
            { id: 'difficult', label: `Difficult (${difficultList.length})`, icon: AlertCircle },
            { id: 'forgotten', label: `Forgotten (${forgottenList.length})`, icon: RotateCcw },
            { id: 'favorites', label: `Favourites (${favoritesList.length})`, icon: Star },
            { id: 'weekly', label: 'Weekly Test', icon: CheckCircle2 },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as 'daily' | 'difficult' | 'forgotten' | 'favorites' | 'weekly');
                setIdx(0);
                setRevealed(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                tab === t.id ? 'bg-[#0F2447] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'weekly' ? (
        <QuizEngine
          title="Weekly Revision Test"
          questions={weeklyQuestions}
          onQuestionFeedback={(entry) =>
            updateUserState((prev) => recordQuestionFeedback(prev, entry))
          }
          onComplete={({ score, total }) =>
            updateUserState((prev) => ({
              ...prev,
              quizHistory: [
                ...prev.quizHistory,
                { date: new Date().toISOString().slice(0, 10), topic: 'Weekly Revision', score, total },
              ],
            }))
          }
        />
      ) : activeDeck.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
          No words in this list yet. Rate words during daily review or star favourites in Vocabulary.
        </div>
      ) : (
        <AnimatePresence mode="wait">
        <motion.div
          key={`${tab}-${currentCard.id}-${idx}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="max-w-xl mx-auto rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-teal-700">{currentCard.category}</span>
            <span className="tabular-nums">
              Card {(idx % activeDeck.length) + 1} / {activeDeck.length}
            </span>
          </div>

          <div className="text-center space-y-2 py-4">
            <div className="text-4xl font-bold text-[#0F2447] font-display">{currentCard.kz}</div>
            {userState.showTransliteration && (
              <div className="text-xs text-slate-500 italic">{currentCard.translit}</div>
            )}
            <div className="pt-2 flex justify-center">
              <AudioControls text={currentCard.kz} compact />
            </div>
          </div>

          {!revealed ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setRevealed(true)}
              className="w-full py-3 rounded-lg bg-[#0F2447] text-white text-sm font-semibold hover:bg-[#1E4D8C] cursor-pointer"
            >
              Show Meaning & Example
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-center space-y-1">
                <div className="text-xl font-bold text-[#0F2447]">{currentCard.en}</div>
                <div className="text-xs text-slate-600">
                  Syllables: {currentCard.syllables} · {currentCard.guide}
                </div>
                <div className="text-xs text-slate-700 pt-2">
                  <strong>{currentCard.exampleKz}</strong> — {currentCard.exampleEn}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'again', label: 'Again', sub: '10m', cls: 'bg-rose-50 border-rose-200 text-rose-900' },
                  { id: 'difficult', label: 'Difficult', sub: '1d', cls: 'bg-amber-50 border-amber-200 text-amber-900' },
                  { id: 'good', label: 'Good', sub: '1–4d', cls: 'bg-blue-50 border-blue-200 text-[#0F2447]' },
                  { id: 'easy', label: 'Easy', sub: '3d+', cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
                ].map((btn) => (
                  <motion.button
                    key={btn.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => rateCard(btn.id as 'again' | 'difficult' | 'good' | 'easy')}
                    className={`rounded-lg border py-2.5 px-2 text-center hover:opacity-90 cursor-pointer ${btn.cls}`}
                  >
                    <div className="text-xs font-bold">{btn.label}</div>
                    <div className="text-[11px] opacity-75 tabular-nums">{btn.sub}</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
