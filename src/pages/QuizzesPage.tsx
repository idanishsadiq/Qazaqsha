import { useMemo, useState } from 'react';
import type { LevelCode, PaymentItemType, QuizQuestion, UserState } from '../types';
import { QuizEngine } from '../components/QuizEngine';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import {
  hasPaidMembershipAccess,
  recordQuestionFeedback,
  recordStudyMinutes,
} from '../utils/storage';

const ALL_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    type: 'mcq',
    topic: 'Greetings',
    prompt: 'How do you say "Good morning!" in Kazakh?',
    options: ['Қайырлы таң!', 'Сау болыңыз!', 'Түсінбедім', 'Ауа райы'],
    correct: 'Қайырлы таң!',
    explanation: 'Қайырлы таң! (qah-yyr-LY tahng) means Good morning!',
  },
  {
    type: 'en2kz',
    topic: 'Polite Expressions',
    prompt: 'Translate into Kazakh: "Thank you!"',
    options: ['Сәлем!', 'Рақмет!', 'Кешіріңіз', 'Жақсы'],
    correct: 'Рақмет!',
    explanation: 'Рақмет (rahq-MET) is the standard word for Thank you.',
  },
  {
    type: 'kz2en',
    topic: 'Food & Drinks',
    prompt: 'What does "Шай" mean in English?',
    options: ['Water', 'Bread', 'Tea', 'Milk'],
    correct: 'Tea',
    explanation: 'Шай (shy) means tea.',
  },
  {
    type: 'match',
    topic: 'Core Nouns',
    prompt: 'Match each Kazakh word with its English meaning:',
    pairs: [
      { kz: 'Су', en: 'Water' },
      { kz: 'Нан', en: 'Bread' },
      { kz: 'Үй', en: 'House / Home' },
      { kz: 'Кітап', en: 'Book' },
    ],
    explanation: 'Су = Water, Нан = Bread, Үй = House, Кітап = Book.',
  },
  {
    type: 'listen',
    topic: 'Shopping',
    prompt: 'Listen to the phrase and select the correct English translation:',
    audioText: 'Қанша тұрады?',
    guideFallback: 'qahn-SHA too-RAH-dy?',
    options: [
      'How much does it cost?',
      'Where is the metro station?',
      'I am a university student.',
      'Please turn right.',
    ],
    correct: 'How much does it cost?',
    explanation: 'Қанша тұрады? means "How much does it cost?".',
  },
  {
    type: 'fill',
    topic: 'Introductions',
    prompt: 'Fill in the missing word: "Менің ___ — Арман." (My name is Arman.)',
    options: ['атым', 'үйім', 'қалам', 'орындығым'],
    correct: 'атым',
    explanation: 'ат (name) + ым (my) = атым.',
  },
  {
    type: 'arrange',
    topic: 'Word Order (SOV)',
    prompt: 'Arrange the Kazakh words into: "I drink tea."',
    tiles: ['ішемін.', 'шай', 'Мен'],
    correct: 'Мен шай ішемін.',
    explanation: 'Kazakh sentences follow Subject (Мен) + Object (шай) + Verb (ішемін) order.',
  },
  {
    type: 'suffix',
    topic: 'Cases & Harmony',
    stem: 'қала',
    prompt: 'Select the correct Locative suffix to say "in the city":',
    options: ['-да', '-де', '-та', '-те'],
    correct: '-да',
    explanation: 'Қала ends in a back vowel "а", so it takes back Locative -да → қалада.',
  },
  {
    type: 'pronunciation',
    topic: 'Kazakh Sounds',
    prompt: 'Which letter represents the nasal "ng" sound as in "sing" (without a hard g)?',
    options: ['Н', 'Ң', 'Ғ', 'Һ'],
    correct: 'Ң',
    explanation: 'Ң (/ŋ/) is a single nasal sound, as in таң (morning).',
  },
  {
    type: 'type',
    topic: 'Kazakh Typing',
    prompt: 'Type the Kazakh word for "Hello! (informal)" in Cyrillic:',
    correct: 'Сәлем',
    explanation: 'Сәлем (Sälem) uses the special front vowel "ә".',
  },
];

export function QuizzesPage({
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
  const [filterType, setFilterType] = useState<'all' | 'grammar' | 'vocab'>('all');
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);

  const activeQuestions = useMemo(() => {
    if (filterType === 'grammar') {
      return ALL_QUIZ_QUESTIONS.filter((q) =>
        ['arrange', 'suffix', 'fill', 'pronunciation'].includes(q.type)
      );
    }
    if (filterType === 'vocab') {
      return ALL_QUIZ_QUESTIONS.filter((q) =>
        ['mcq', 'en2kz', 'kz2en', 'match', 'listen', 'type'].includes(q.type)
      );
    }
    return ALL_QUIZ_QUESTIONS;
  }, [filterType]);

  if (!hasPaidAccess) {
    const sampleQ = ALL_QUIZ_QUESTIONS[0];
    return (
      <PracticeAccessGate
        title="Interactive Quiz Studio (10 Exercise Formats)"
        subtitle="Train recall across multiple-choice, Kazakh typing, word-order arranging, suffix harmony, listening comprehension, and pair-matching drills."
        highlights={[
          'All 10 interactive Kazakh exercise formats',
          'Instant answer explanations & grammar notes',
          'Question helpfulness rating & score history',
          'Unlocked across GO, PLUS & PRO memberships',
        ]}
        userState={userState}
        onOpenPayment={onOpenPayment}
        onTryFreeAlphabet={onTryFreeAlphabet}
        onTryFreeModule={onTryFreeModule}
        preview={
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <div className="font-semibold text-teal-700">Sample Question · {sampleQ.topic}</div>
              <div className="text-sm font-bold text-[#0F2447]">{sampleQ.prompt}</div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {(sampleQ.options || []).map((opt) => (
                  <div
                    key={opt}
                    className="rounded-lg bg-white border border-slate-200 px-2.5 py-2 text-slate-700 font-medium"
                  >
                    {opt}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <div className="font-semibold text-[#1E4D8C]">Included Quiz Modes</div>
              <ul className="space-y-1.5 text-slate-600">
                <li>· Word-Order SOV Sentence Builder</li>
                <li>· Vowel-Harmony Suffix Selector</li>
                <li>· Audio Listening Comprehension</li>
                <li>· Pair Matching &amp; Cyrillic Typing</li>
              </ul>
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
            Interactive Quiz Studio
          </h1>
          <p className="text-sm text-slate-600">
            Practice all 10 interactive exercise formats with randomized questions, immediate explanations, and score tracking.
          </p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {[
            { id: 'all', label: 'All 10 Formats' },
            { id: 'vocab', label: 'Vocabulary & Listening' },
            { id: 'grammar', label: 'Grammar & Structure' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id as 'all' | 'grammar' | 'vocab')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                filterType === f.id ? 'bg-[#0F2447] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <QuizEngine
        key={filterType}
        title="Kazakh Interactive Quiz"
        questions={activeQuestions}
        onQuestionFeedback={(entry) =>
          updateUserState((prev) => recordQuestionFeedback(prev, entry))
        }
        onComplete={({ score, total }) =>
          updateUserState((prev) =>
            recordStudyMinutes(
              {
                ...prev,
                quizHistory: [
                  ...prev.quizHistory,
                  {
                    date: new Date().toISOString().slice(0, 10),
                    topic: `Quiz Studio (${filterType})`,
                    score,
                    total,
                  },
                ],
              },
              4
            )
          )
        }
      />

      {userState.quizHistory.length > 0 && (
        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
          <h2 className="text-base font-bold text-[#0F2447]">Recent Quiz Scores</h2>
          <div className="divide-y divide-slate-100 text-sm">
            {userState.quizHistory
              .slice(-5)
              .reverse()
              .map((h, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-slate-800">{h.topic}</span>
                    <span className="text-xs text-slate-500 ml-2">· {h.date}</span>
                  </div>
                  <span className="font-bold text-[#0F2447] tabular-nums">
                    {h.score} / {h.total}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
      {(userState.questionFeedback || []).length > 0 && (
        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F2447]">Question Helpfulness Feedback</h2>
            <span className="text-xs font-semibold text-teal-700 tabular-nums">
              Avg{' '}
              {(
                userState.questionFeedback.reduce((sum, f) => sum + f.rating, 0) /
                userState.questionFeedback.length
              ).toFixed(1)}{' '}
              / 4 · {userState.questionFeedback.length} rated
            </span>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {userState.questionFeedback
              .slice(-5)
              .reverse()
              .map((f, i) => (
                <div key={i} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="font-medium text-slate-800">{f.prompt}</div>
                    {f.note && <div className="text-xs text-slate-500">Note: {f.note}</div>}
                  </div>
                  <span className="text-xs font-bold text-[#0F2447] tabular-nums whitespace-nowrap shrink-0">
                    {f.rating} / 4
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
