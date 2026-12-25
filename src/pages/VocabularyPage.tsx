import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Search, Shuffle, Check, Layers, Plus, AudioLines, Brain } from 'lucide-react';
import type { LevelCode, PaymentItemType, UserState, VocabWord } from '../types';
import { VOCABULARY, VOCAB_CATEGORIES } from '../data/vocabulary';
import { AudioControls } from '../components/KazakhUI';
import { PracticeAccessGate } from '../components/PracticeAccessGate';
import { PronunciationLab } from '../components/PronunciationLab';
import { OfflineSm2Review } from '../components/OfflineSm2Review';
import { hasPaidMembershipAccess, recordStudyMinutes } from '../utils/storage';

export function VocabularyPage({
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
  const hasPaidAccess = hasPaidMembershipAccess(userState, userEmail);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [viewMode, setViewMode] = useState<'cards' | 'flip' | 'sm2' | 'pronunciation' | 'personal'>('cards');
  const [labWord, setLabWord] = useState<VocabWord | undefined>(undefined);
  const [flipIndex, setFlipIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const PAGE_SIZE = 24;

  const openPronunciationLab = (word: VocabWord) => {
    setLabWord(word);
    setViewMode('pronunciation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dailyWord = useMemo(() => {
    const dayNum = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
    return VOCABULARY[dayNum % VOCABULARY.length];
  }, []);

  const filtered = useMemo(() => {
    return VOCABULARY.filter((w) => {
      if (viewMode === 'personal' && !userState.personalWordIds.includes(w.id)) return false;
      if (category !== 'All' && w.category !== category) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        w.kz.toLowerCase().includes(q) ||
        w.en.toLowerCase().includes(q) ||
        w.translit.toLowerCase().includes(q)
      );
    });
  }, [category, search, viewMode, userState.personalWordIds]);

  const toggleIdInList = (
    field: 'favoriteWordIds' | 'learnedWordIds' | 'personalWordIds',
    id: string
  ) => {
    updateUserState((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
      };
    });
  };

  const currentFlipWord = filtered[flipIndex % Math.max(1, filtered.length)] || VOCABULARY[0];

  if (!hasPaidAccess) {
    return (
      <PracticeAccessGate
        title="Vocabulary Builder & Interactive Flashcard Deck"
        subtitle={`Master ${VOCABULARY.length}+ Kazakh words across ${VOCAB_CATEGORIES.length} themed categories with native pronunciation, syllable breakdowns, Flip Practice, and your Personal Study List.`}
        highlights={[
          `${VOCABULARY.length}+ words with Kazakh audio & syllable guides`,
          'Offline SM-2 spaced repetition flashcards with cached audio',
          'Real-time Pronunciation & Intonation Lab vs native speakers',
          'Unlocked automatically across GO, PLUS & PRO plans',
        ]}
        userState={userState}
        onOpenPayment={onOpenPayment}
        onTryFreeAlphabet={onTryFreeAlphabet}
        onTryFreeModule={onTryFreeModule}
        preview={
          <div className="grid md:grid-cols-3 gap-4">
            {VOCABULARY.slice(0, 3).map((w) => (
              <div
                key={w.id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-medium text-teal-700">{w.category}</div>
                  <div className="text-xl font-bold text-[#0F2447] font-display">{w.kz}</div>
                  <div className="text-sm font-semibold text-slate-800">{w.en}</div>
                  <div className="text-xs text-slate-500">
                    Syllables: {w.syllables} · {w.guide}
                  </div>
                </div>
                <AudioControls text={w.kz} compact />
              </div>
            ))}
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
            Vocabulary Builder
          </h1>
          <p className="text-sm text-slate-600 tabular-nums">
            {VOCABULARY.length} core words across {VOCAB_CATEGORIES.length} categories · Search, flip flashcards, and build your personal deck.
          </p>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto max-w-full">
          {[
            { id: 'cards', label: 'Word Cards' },
            { id: 'flip', label: 'Flip Practice' },
            { id: 'sm2', label: 'SM-2 Offline', icon: Brain },
            { id: 'pronunciation', label: 'Pronunciation Lab', icon: AudioLines },
            { id: 'personal', label: `My List (${userState.personalWordIds.length})` },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setViewMode(m.id as 'cards' | 'flip' | 'sm2' | 'pronunciation' | 'personal');
                setPageIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-9 ${
                viewMode === m.id ? 'bg-[#102922] text-[#F5F5F0]' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m.icon && <m.icon className="w-3.5 h-3.5" />}
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Daily Word Challenge */}
      <div className="rounded-xl bg-[#0F2447] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-teal-300">
            Daily Word Challenge · {dailyWord.category}
          </span>
          <div className="text-2xl font-bold">
            {dailyWord.kz} <span className="text-teal-300 font-semibold">· {dailyWord.en}</span>
          </div>
          <p className="text-xs text-slate-200">
            {dailyWord.exampleKz} — {dailyWord.exampleEn}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AudioControls text={dailyWord.kz} />
          <button
            type="button"
            onClick={() => openPronunciationLab(dailyWord)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#C4A063]/20 border border-[#C4A063]/45 text-[#F5D08A] text-xs font-semibold hover:bg-[#C4A063]/30 cursor-pointer min-h-9"
          >
            <AudioLines className="w-3.5 h-3.5" />
            <span>Compare Voice</span>
          </button>
        </div>
      </div>

      {/* Filters (hidden in SM-2 Offline & Pronunciation Lab since they have dedicated controls) */}
      {viewMode !== 'sm2' && viewMode !== 'pronunciation' && (
      <div className="grid md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageIdx(0);
            }}
            placeholder="Search Kazakh, English, or transliteration..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="md:col-span-5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPageIdx(0);
            }}
            aria-label="Filter vocabulary category"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-medium"
          >
            <option value="All">All {VOCAB_CATEGORIES.length} Categories</option>
            {VOCAB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() => {
              setViewMode('flip');
              setFlipIndex(Math.floor(Math.random() * Math.max(1, filtered.length)));
              setFlipped(false);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            <span>Random</span>
          </button>
        </div>

        <div className="md:col-span-12 flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
            Thematic Lists:
          </span>
          {[
            { cat: 'Regional Geography of Kazakhstan', label: 'Regional Geography', count: 100 },
            { cat: 'Traditional Kazakh Crafts', label: 'Kazakh Crafts', count: 100 },
            { cat: 'Steppe Flora & Fauna', label: 'Steppe Flora & Fauna', count: 100 },
            { cat: 'Modern Professional Terminology', label: 'Modern Professional', count: 100 },
          ].map((item) => {
            const active = category === item.cat;
            return (
              <button
                key={item.cat}
                type="button"
                onClick={() => {
                  setCategory(active ? 'All' : item.cat);
                  setPageIdx(0);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#102922] border-[#102922] text-[#F5F5F0]'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400 hover:text-teal-800'
                }`}
              >
                <span>{item.label}</span>
                <span className={`text-[10px] tabular-nums ${active ? 'text-[#C4A063]' : 'text-slate-400'}`}>
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {viewMode === 'sm2' ? (
        <OfflineSm2Review
          words={VOCABULARY}
          userState={userState}
          updateUserState={updateUserState}
          initialCategory={category}
          onPracticePronunciation={openPronunciationLab}
        />
      ) : viewMode === 'pronunciation' ? (
        <PronunciationLab
          words={category === 'All' ? VOCABULARY : VOCABULARY.filter((w) => w.category === category)}
          initialWord={labWord || dailyWord}
          showTransliteration={userState.showTransliteration}
          onPracticeComplete={() =>
            updateUserState((prev) =>
              recordStudyMinutes(
                {
                  ...prev,
                  speakingExercisesCompleted: (prev.speakingExercisesCompleted || 0) + 1,
                },
                1
              )
            )
          }
        />
      ) : viewMode === 'flip' ? (
        filtered.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
            No words match your current filter.
          </div>
        ) : (
          <div className="max-w-lg mx-auto space-y-4">
            <AnimatePresence mode="wait">
              <motion.button
                key={`${currentFlipWord.id}-${flipped ? 'back' : 'front'}`}
                type="button"
                initial={{ opacity: 0, rotateX: -12, scale: 0.98 }}
                animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, rotateX: 12, scale: 0.98 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onClick={() => setFlipped((f) => !f)}
                className="w-full min-h-64 rounded-xl bg-white border border-slate-200 hover:border-teal-500 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
              >
                <span className="text-xs font-semibold text-teal-700 mb-3">
                  {flipped ? 'English meaning & example (click to flip back)' : 'Kazakh word (click to reveal)'}
                </span>
                {!flipped ? (
                  <>
                    <div className="text-4xl font-bold text-[#0F2447] font-display">{currentFlipWord.kz}</div>
                    <div className="text-sm text-slate-500 mt-2">
                      Syllables: {currentFlipWord.syllables} · {currentFlipWord.guide}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-[#0F2447]">{currentFlipWord.en}</div>
                    <div className="text-sm text-slate-700 mt-3 font-medium">{currentFlipWord.exampleKz}</div>
                    <div className="text-xs text-slate-500 mt-1">{currentFlipWord.exampleEn}</div>
                  </>
                )}
              </motion.button>
            </AnimatePresence>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AudioControls text={currentFlipWord.kz} compact />
                <button
                  type="button"
                  onClick={() => openPronunciationLab(currentFlipWord)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#102922] hover:border-[#9B7845] cursor-pointer"
                >
                  <AudioLines className="w-3.5 h-3.5 text-[#9B7845]" />
                  <span>Compare</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setFlipIndex((i) => (i + 1) % filtered.length);
                }}
                className="px-4 py-2 rounded-lg bg-[#0F2447] text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Next Card →
              </button>
            </div>
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
          {viewMode === 'personal'
            ? 'Your personal vocabulary list is empty. Click "My List" on any word card to save it here.'
            : 'No vocabulary words matched your search.'}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
            <span>
              Showing{' '}
              <strong>
                {Math.min(filtered.length, pageIdx * PAGE_SIZE + 1)}–
                {Math.min(filtered.length, (pageIdx + 1) * PAGE_SIZE)}
              </strong>{' '}
              of <strong>{filtered.length}</strong> matching words
            </span>
            {Math.ceil(filtered.length / PAGE_SIZE) > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pageIdx === 0}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-semibold text-[#0F2447]">
                  Page {pageIdx + 1} / {Math.ceil(filtered.length / PAGE_SIZE)}
                </span>
                <button
                  type="button"
                  disabled={(pageIdx + 1) * PAGE_SIZE >= filtered.length}
                  onClick={() => setPageIdx((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.slice(pageIdx * PAGE_SIZE, (pageIdx + 1) * PAGE_SIZE).map((w) => {
            const isFav = userState.favoriteWordIds.includes(w.id);
            const isLearned = userState.learnedWordIds.includes(w.id);
            const isPersonal = userState.personalWordIds.includes(w.id);
            return (
              <div
                key={w.id}
                className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-teal-700">{w.category}</span>
                    <button
                      type="button"
                      onClick={() => toggleIdInList('favoriteWordIds', w.id)}
                      aria-label={`Favourite ${w.kz}`}
                      className={`p-1 rounded-md cursor-pointer ${
                        isFav ? 'text-rose-500' : 'text-slate-300 hover:text-rose-400'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div>
                    <div className="text-2xl font-bold text-[#0F2447] font-display">{w.kz}</div>
                    {userState.showTransliteration && (
                      <div className="text-xs text-slate-500 italic">{w.translit}</div>
                    )}
                    <div className="text-base font-semibold text-slate-800 mt-0.5">{w.en}</div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-0.5">
                    <div>
                      <strong className="text-slate-800">Guide:</strong> {w.guide}
                    </div>
                    <div>
                      <strong className="text-slate-800">Syllables:</strong> {w.syllables}
                    </div>
                  </div>

                  <div className="text-xs pt-1">
                    <div className="font-semibold text-[#0F2447]">{w.exampleKz}</div>
                    <div className="text-slate-500">{w.exampleEn}</div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <AudioControls text={w.kz} compact />
                    <button
                      type="button"
                      onClick={() => openPronunciationLab(w)}
                      aria-label={`Compare pronunciation for ${w.kz}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#F5F5F0] text-[11px] font-semibold text-[#102922] hover:border-[#9B7845] cursor-pointer"
                    >
                      <AudioLines className="w-3.5 h-3.5 text-[#9B7845]" />
                      <span>Compare</span>
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleIdInList('learnedWordIds', w.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        isLearned
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isLearned ? 'Learned' : 'Mark Learned'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleIdInList('personalWordIds', w.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        isPersonal
                          ? 'bg-blue-50 border-blue-300 text-[#0F2447]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isPersonal ? <Layers className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isPersonal ? 'In My List' : 'My List'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {Math.ceil(filtered.length / PAGE_SIZE) > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => {
                setPageIdx((p) => Math.max(0, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Previous Page
            </button>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Page {pageIdx + 1} of {Math.ceil(filtered.length / PAGE_SIZE)}
            </span>
            <button
              type="button"
              disabled={(pageIdx + 1) * PAGE_SIZE >= filtered.length}
              onClick={() => {
                setPageIdx((p) => p + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-lg bg-[#0F2447] text-white text-xs font-semibold hover:bg-[#1E4D8C] disabled:opacity-40 cursor-pointer"
            >
              Next Page →
            </button>
          </div>
        )}
        </div>
      )}
    </div>
  );
}
