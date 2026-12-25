import { useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, Stethoscope } from 'lucide-react';
import type { LevelCode, PaymentItemType, QuizQuestion, UserState } from '../types';
import { VOCABULARY } from '../data/vocabulary';
import { AudioControls } from '../components/KazakhUI';
import { QuizEngine } from '../components/QuizEngine';
import { OfflineSm2Review } from '../components/OfflineSm2Review';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import {
  hasPaidMembershipAccess,
  recordQuestionFeedback,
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
  onOpenPayment?: (itemType: PaymentItemType, level: LevelCode, referralCode?: string) => void;
  onTryFreeAlphabet?: () => void;
  onTryFreeModule?: () => void;
}) {
  const [mode, setMode] = useState<'sm2' | 'medical' | 'weekly'>('sm2');
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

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
        type: 'kz2en',
        prompt: 'What does the clinical phrase "Қан қысымы" mean?',
        options: ['Blood pressure', 'Body temperature', 'Pharmacy', 'Pain scale'],
        correct: 'Blood pressure',
        explanation: 'Қан қысымы (qahn qy-sy-MY) means blood pressure.',
      },
      {
        type: 'match',
        prompt: 'Match each Kazakh word with its English meaning:',
        pairs: [
          { kz: 'Су', en: 'Water' },
          { kz: 'Науқас', en: 'Patient' },
          { kz: 'Кітап', en: 'Book' },
          { kz: 'Дәрігер', en: 'Doctor' },
        ],
        explanation: 'Су = Water, Науқас = Patient, Кітап = Book, Дәрігер = Doctor.',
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
        title="Smart Revision & Offline SM-2 Centre"
        subtitle="Strengthen long-term Kazakh retention with offline-capable SuperMemo-2 review queues, cached audio playback, Medical Essentials decks, and Weekly Revision Tests."
        highlights={[
          'Offline-ready SuperMemo-2 scheduling with auto-sync',
          'Save Kazakh audio packs offline for low-signal study',
          'Dedicated Medical & Clinical Essentials quick deck',
          'JSON progress backup and weekly comprehensive recall test',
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
              <div className="font-bold text-[#0F2447] text-sm">How Offline SM-2 Works</div>
              <p>
                Rate each recalled word as <strong>Again</strong>, <strong>Hard</strong>,{' '}
                <strong>Good</strong>, or <strong>Easy</strong>. Reviews are stored locally first so you can study anywhere—even without internet—and sync automatically when back online.
              </p>
            </div>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2447]">
            Smart Revision &amp; Offline SM-2
          </h1>
          <p className="text-sm text-slate-600">
            Review offline with SuperMemo-2 scheduling, cache audio for travel or hospital wards, and export progress anytime.
          </p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto max-w-full">
          {[
            { id: 'sm2', label: 'Offline SM-2 Deck', icon: RefreshCw },
            { id: 'medical', label: 'Medical Essentials', icon: Stethoscope },
            { id: 'weekly', label: 'Weekly Test', icon: CheckCircle2 },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id as 'sm2' | 'medical' | 'weekly')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                mode === t.id ? 'bg-[#0F2447] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === 'weekly' ? (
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
      ) : (
        <OfflineSm2Review
          words={VOCABULARY}
          userState={userState}
          updateUserState={updateUserState}
          initialCategory={
            mode === 'medical' ? 'Medical and Hospital Vocabulary' : 'All'
          }
        />
      )}
    </div>
  );
}
