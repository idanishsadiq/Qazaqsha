import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AudioLines,
  CheckCircle2,
  CloudOff,
  Download,
  FileDown,
  RefreshCw,
  RotateCcw,
  Stethoscope,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { UserState, VocabWord } from '../types';
import { VOCAB_CATEGORIES } from '../data/vocabulary';
import { AudioControls } from './KazakhUI';
import {
  cacheVocabAudioBatch,
  countCachedAudioWords,
  drainPendingSm2Sync,
  loadOfflineSm2Store,
  mergeSm2WithUserSrs,
  previewSm2Intervals,
  recordOfflineSm2Review,
  toUserSrsEntry,
  type OfflineSm2Store,
  type Sm2Rating,
} from '../utils/sm2';
import { recordStudyMinutes } from '../utils/storage';

type DeckFilter = 'due' | 'new' | 'lapsed' | 'personal' | 'favorites' | 'all';

function maturityLabel(intervalDays: number, repetitions: number): { label: string; cls: string } {
  if (repetitions === 0 && intervalDays === 0) {
    return { label: 'New / Relearn', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  if (intervalDays < 6) {
    return { label: 'Learning', cls: 'bg-amber-50 text-amber-900 border-amber-200' };
  }
  if (intervalDays < 21) {
    return { label: 'Review', cls: 'bg-teal-50 text-teal-900 border-teal-200' };
  }
  return { label: 'Mastered', cls: 'bg-emerald-50 text-emerald-900 border-emerald-200' };
}

export function OfflineSm2Review({
  words,
  userState,
  updateUserState,
  initialCategory = 'All',
  onPracticePronunciation,
}: {
  words: VocabWord[];
  userState: UserState;
  updateUserState: (updater: (prev: UserState) => UserState) => void;
  initialCategory?: string;
  onPracticePronunciation?: (word: VocabWord) => void;
}) {
  const [store, setStore] = useState<OfflineSm2Store>(() => loadOfflineSm2Store());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('due');
  const [category, setCategory] = useState<string>(initialCategory);
  const [flipped, setFlipped] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);

  // Session metrics
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [sessionComplete, setSessionComplete] = useState(false);

  // Offline audio caching
  const [cachedCount, setCachedCount] = useState(0);
  const [caching, setCaching] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number; failed: number }>({
    done: 0,
    total: 0,
    failed: 0,
  });
  const cacheAbortRef = useRef<AbortController | null>(null);
  const [syncNotice, setSyncNotice] = useState('');

  useEffect(() => {
    setCategory(initialCategory);
    setCardIndex(0);
    setFlipped(false);
    setSessionComplete(false);
  }, [initialCategory]);

  // Listen to browser online/offline transitions
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      cacheAbortRef.current?.abort();
    };
  }, []);

  // Merge offline SM-2 store with userState.srs for display & scheduling
  const mergedCards = useMemo(
    () => mergeSm2WithUserSrs(store, userState.srs),
    [store, userState.srs]
  );

  // Sync queued offline reviews automatically when back online
  const syncPendingNow = useCallback(() => {
    if (store.pendingSyncIds.length === 0) return;
    const { nextStore, entriesToSync } = drainPendingSm2Sync(store);
    setStore(nextStore);
    const count = Object.keys(entriesToSync).length;
    if (count > 0) {
      updateUserState((prev) => ({
        ...prev,
        srs: {
          ...(prev.srs || {}),
          ...entriesToSync,
        },
      }));
      setSyncNotice(`Synced ${count} offline ${count === 1 ? 'review' : 'reviews'}.`);
      window.setTimeout(() => setSyncNotice(''), 3500);
    }
  }, [store, updateUserState]);

  useEffect(() => {
    if (isOnline && store.pendingSyncIds.length > 0) {
      syncPendingNow();
    }
  }, [isOnline, store.pendingSyncIds.length, syncPendingNow]);

  const categoryWords = useMemo(
    () => (category === 'All' ? words : words.filter((w) => w.category === category)),
    [words, category]
  );

  const now = Date.now();

  const deckLists = useMemo(() => {
    const due: VocabWord[] = [];
    const fresh: VocabWord[] = [];
    const lapsed: VocabWord[] = [];
    const personal: VocabWord[] = [];
    const favorites: VocabWord[] = [];

    for (const w of categoryWords) {
      const card = mergedCards[w.id];
      if (!card) {
        fresh.push(w);
      } else {
        if (card.nextReviewAt <= now) due.push(w);
        if (card.lastRating === 'again' || card.lapses > 0) lapsed.push(w);
      }
      if (userState.personalWordIds.includes(w.id)) personal.push(w);
      if (userState.favoriteWordIds.includes(w.id)) favorites.push(w);
    }

    // Prioritize due cards first; include up to 12 new cards if few are due
    const smartDue =
      due.length > 0 ? due : fresh.slice(0, Math.min(12, fresh.length));

    return {
      due: smartDue,
      rawDueCount: due.length,
      new: fresh,
      lapsed,
      personal,
      favorites,
      all: categoryWords,
    };
  }, [categoryWords, mergedCards, now, userState.personalWordIds, userState.favoriteWordIds]);

  const activeDeck = deckLists[deckFilter];
  const currentCard = activeDeck[cardIndex];
  const currentSm2 = currentCard ? mergedCards[currentCard.id] : undefined;
  const intervalPreview = useMemo(() => previewSm2Intervals(currentSm2), [currentSm2]);

  // Count mastered & average ease factor across active category
  const stats = useMemo(() => {
    let mastered = 0;
    let efSum = 0;
    let efCount = 0;
    for (const w of categoryWords) {
      const c = mergedCards[w.id];
      if (!c) continue;
      if (c.interval >= 21) mastered++;
      efSum += c.easeFactor;
      efCount++;
    }
    return {
      mastered,
      avgEf: efCount > 0 ? (efSum / efCount).toFixed(2) : '2.50',
      accuracy:
        sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : null,
    };
  }, [categoryWords, mergedCards, sessionReviewed, sessionCorrect]);

  // Check cached offline audio count for current deck (sample first 40)
  const cacheTargetWords = useMemo(() => activeDeck.slice(0, 40), [activeDeck]);
  useEffect(() => {
    let cancelled = false;
    void countCachedAudioWords(cacheTargetWords).then((n) => {
      if (!cancelled) setCachedCount(n);
    });
    return () => {
      cancelled = true;
    };
  }, [cacheTargetWords]);

  const handleRate = useCallback(
    (rating: Sm2Rating) => {
      if (!currentCard) return;
      const { nextStore, updatedCard } = recordOfflineSm2Review(
        store,
        currentCard.id,
        rating,
        isOnline,
        userState.srs?.[currentCard.id]
      );
      setStore(nextStore);

      // Update app state immediately (syncs to Firestore when online)
      updateUserState((prev) =>
        recordStudyMinutes(
          {
            ...prev,
            srs: {
              ...(prev.srs || {}),
              [currentCard.id]: toUserSrsEntry(updatedCard),
            },
          },
          1
        )
      );

      setSessionReviewed((r) => r + 1);
      if (rating === 'again') {
        setMissedIds((prev) => (prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]));
      } else {
        setSessionCorrect((c) => c + 1);
      }

      setFlipped(false);
      if (cardIndex + 1 >= activeDeck.length) {
        setSessionComplete(true);
      } else {
        setCardIndex((i) => i + 1);
      }
    },
    [currentCard, store, isOnline, userState.srs, updateUserState, cardIndex, activeDeck.length]
  );

  // Keyboard shortcuts: Space/Enter flip, 1-4 rate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (sessionComplete || !currentCard) return;

      if (e.code === 'Space' || e.key === 'Enter') {
        if (!flipped) {
          e.preventDefault();
          setFlipped(true);
        }
      } else if (flipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('difficult');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('good');
        } else if (e.key === '4') {
          e.preventDefault();
          handleRate('easy');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipped, sessionComplete, currentCard, handleRate]);

  const startCacheAudio = async () => {
    if (caching || cacheTargetWords.length === 0) return;
    const ctrl = new AbortController();
    cacheAbortRef.current = ctrl;
    setCaching(true);
    setCacheProgress({ done: 0, total: cacheTargetWords.length, failed: 0 });
    const res = await cacheVocabAudioBatch(
      cacheTargetWords,
      (done, total, failed) => {
        setCacheProgress({ done, total, failed });
        setCachedCount(done);
      },
      ctrl.signal
    );
    setCachedCount(res.cached);
    setCaching(false);
    cacheAbortRef.current = null;
  };

  const stopCacheAudio = () => {
    cacheAbortRef.current?.abort();
    setCaching(false);
  };

  const exportOfflineBackup = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        cards: mergedCards,
        pendingSyncIds: store.pendingSyncIds,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qazaqsha-offline-sm2-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSyncNotice('Offline SM-2 backup exported.');
      window.setTimeout(() => setSyncNotice(''), 3000);
    } catch {
      setSyncNotice('Unable to export backup right now.');
      window.setTimeout(() => setSyncNotice(''), 3000);
    }
  };

  const resetSession = (nextFilter?: DeckFilter) => {
    if (nextFilter) setDeckFilter(nextFilter);
    setCardIndex(0);
    setFlipped(false);
    setSessionComplete(false);
    setSessionReviewed(0);
    setSessionCorrect(0);
    setMissedIds([]);
  };

  const maturity = currentSm2
    ? maturityLabel(currentSm2.interval, currentSm2.repetitions)
    : maturityLabel(0, 0);

  return (
    <div className="space-y-5">
      {/* Offline Status & Audio Pack Toolbar */}
      <div className="rounded-xl bg-[#102922] text-[#F5F5F0] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isOnline
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-100'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Online · Auto-Sync' : 'Offline Mode · Local SM-2'}</span>
            </span>

            {store.pendingSyncIds.length > 0 && (
              <button
                type="button"
                onClick={syncPendingNow}
                disabled={!isOnline}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C4A063]/20 border border-[#C4A063]/50 text-[#F5D08A] text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span className="tabular-nums">{store.pendingSyncIds.length} queued</span>
              </button>
            )}

            {syncNotice && (
              <span className="text-[11px] font-medium text-emerald-200">{syncNotice}</span>
            )}
          </div>
          <p className="text-xs text-[#F5F5F0]/80">
            SuperMemo-2 (SM-2) schedules every review locally in your browser so flashcards work even with zero signal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs text-[#F5F5F0]/80 tabular-nums mr-1">
            Audio cached: <strong className="text-[#F5D08A]">{cachedCount}</strong> / {cacheTargetWords.length}
          </div>
          {!caching ? (
            <button
              type="button"
              onClick={() => void startCacheAudio()}
              disabled={!isOnline || cacheTargetWords.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C4A063] text-[#102922] text-xs font-bold hover:bg-[#d3b278] disabled:opacity-45 cursor-pointer min-h-10"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Audio Offline</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCacheAudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-semibold cursor-pointer min-h-10"
            >
              <X className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Stop ({cacheProgress.done}/{cacheProgress.total})
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={exportOfflineBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[#F5F5F0] text-xs font-semibold cursor-pointer min-h-10"
            title="Download a JSON backup of your offline SM-2 review schedule"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Backup JSON</span>
          </button>
        </div>
      </div>

      {/* Deck Filters + Category + Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {[
            { id: 'due', label: `Due (${deckLists.rawDueCount || deckLists.due.length})` },
            { id: 'new', label: `New (${deckLists.new.length})` },
            { id: 'lapsed', label: `Hard / Lapsed (${deckLists.lapsed.length})` },
            { id: 'personal', label: `My List (${deckLists.personal.length})` },
            { id: 'favorites', label: `Favourites (${deckLists.favorites.length})` },
            { id: 'all', label: `All (${deckLists.all.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => resetSession(tab.id as DeckFilter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                deckFilter === tab.id
                  ? 'bg-[#102922] text-[#F5F5F0]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              const nextCat =
                category === 'Medical and Hospital Vocabulary'
                  ? 'All'
                  : 'Medical and Hospital Vocabulary';
              setCategory(nextCat);
              setCardIndex(0);
              setFlipped(false);
              setSessionComplete(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer min-h-[38px] ${
              category === 'Medical and Hospital Vocabulary'
                ? 'bg-[#173F35] text-white border-[#173F35]'
                : 'bg-white text-[#102922] border-slate-200 hover:border-[#173F35]/50'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Medical Essentials</span>
          </button>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCardIndex(0);
              setFlipped(false);
              setSessionComplete(false);
            }}
            aria-label="Filter SM-2 deck by category"
            className="flex-1 sm:flex-initial px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#102922] min-h-[38px]"
          >
            <option value="All">All Categories</option>
            {VOCAB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live SM-2 Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Reviewed Today', value: String(sessionReviewed) },
          { label: 'Retention', value: stats.accuracy !== null ? `${stats.accuracy}%` : '—' },
          { label: 'Avg Ease Factor', value: stats.avgEf },
          { label: 'Mastered (21d+)', value: String(stats.mastered) },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex items-center justify-between gap-2"
          >
            <span className="text-[11px] font-semibold text-slate-500">{s.label}</span>
            <span className="text-lg font-bold text-[#102922] tabular-nums">{s.value}</span>
          </div>
        ))}
      </div>

      {/* Main Flashcard Stage */}
      {activeDeck.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
          <CloudOff className="w-7 h-7 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-[#102922]">No cards in this deck right now</div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Try switching to <strong>New</strong> or <strong>All</strong> to start building your SM-2 spaced repetition queue offline.
          </p>
        </div>
      ) : sessionComplete ? (
        <div className="max-w-xl mx-auto rounded-2xl bg-[#F5F5F0] border border-[#102922]/15 p-8 text-center space-y-5">
          <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-2xl font-bold text-[#102922] font-pitch-serif">
              Review Session Complete
            </h3>
            <p className="text-xs text-slate-600">
              All intervals were updated using SuperMemo-2 and saved locally for offline access.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-xl font-bold text-[#102922] tabular-nums">{sessionReviewed}</div>
              <div className="text-[11px] text-slate-500 font-medium">Reviewed</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-xl font-bold text-emerald-800 tabular-nums">
                {stats.accuracy ?? 100}%
              </div>
              <div className="text-[11px] text-slate-500 font-medium">Recall Rate</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-xl font-bold text-amber-800 tabular-nums">{missedIds.length}</div>
              <div className="text-[11px] text-slate-500 font-medium">Relearn Soon</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {missedIds.length > 0 && (
              <button
                type="button"
                onClick={() => resetSession('lapsed')}
                className="px-4 py-2.5 rounded-lg bg-[#9B7845] text-white text-xs font-semibold hover:bg-[#826337] cursor-pointer min-h-10"
              >
                Practice Missed Words ({missedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => resetSession(deckFilter)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#102922] text-[#F5F5F0] text-xs font-semibold hover:bg-[#173F35] cursor-pointer min-h-10"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Review Deck Again</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
              <span>
                Card {cardIndex + 1} of {activeDeck.length}
              </span>
              <span>
                {currentSm2
                  ? `EF ${currentSm2.easeFactor.toFixed(2)} · Rep ${currentSm2.repetitions} · Lapses ${currentSm2.lapses}`
                  : 'New card · EF 2.50'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-[#173F35] transition-all duration-300"
                style={{ width: `${Math.round(((cardIndex + 1) / activeDeck.length) * 100)}%` }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentCard.id}-${flipped ? 'back' : 'front'}`}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="rounded-2xl bg-white border border-[#102922]/15 p-6 sm:p-8 shadow-sm space-y-6"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#9B7845]">{currentCard.category}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${maturity.cls}`}
                >
                  {maturity.label}
                </span>
              </div>

              {/* Kazakh Word */}
              <div className="text-center space-y-2 py-2">
                <div className="text-4xl sm:text-5xl font-bold text-[#102922] font-display tracking-tight">
                  {currentCard.kz}
                </div>
                {userState.showTransliteration && (
                  <div className="text-sm text-slate-500 italic">{currentCard.translit}</div>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                  <AudioControls text={currentCard.kz} compact />
                  {onPracticePronunciation && (
                    <button
                      type="button"
                      onClick={() => onPracticePronunciation(currentCard)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F5F0] border border-[#102922]/20 text-[#102922] text-xs font-semibold hover:border-[#9B7845] cursor-pointer min-h-8"
                    >
                      <AudioLines className="w-3.5 h-3.5 text-[#9B7845]" />
                      <span>Compare Voice</span>
                    </button>
                  )}
                </div>
              </div>

              {!flipped ? (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="w-full py-3.5 rounded-xl bg-[#102922] text-[#F5F5F0] text-sm font-semibold hover:bg-[#173F35] cursor-pointer min-h-12"
                >
                  Reveal Meaning &amp; Rate Recall (Space)
                </button>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl bg-[#F5F5F0] border border-[#102922]/10 p-5 text-center space-y-1.5">
                    <div className="text-2xl font-bold text-[#102922]">{currentCard.en}</div>
                    <div className="text-xs text-slate-600">
                      Syllables: <strong>{currentCard.syllables}</strong> · {currentCard.guide}
                    </div>
                    <div className="text-sm text-slate-800 pt-2 border-t border-[#102922]/10 mt-2">
                      <span className="font-semibold text-[#0F2447]">{currentCard.exampleKz}</span>
                      <div className="text-xs text-slate-600 mt-0.5">{currentCard.exampleEn}</div>
                    </div>
                  </div>

                  {/* SM-2 Rating Buttons with live next-interval previews */}
                  <div className="space-y-2">
                    <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      How well did you recall it? (Keys 1–4)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          {
                            id: 'again',
                            key: '1',
                            label: 'Again',
                            cls: 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100',
                          },
                          {
                            id: 'difficult',
                            key: '2',
                            label: 'Hard',
                            cls: 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100',
                          },
                          {
                            id: 'good',
                            key: '3',
                            label: 'Good',
                            cls: 'bg-teal-50 border-teal-300 text-teal-900 hover:bg-teal-100',
                          },
                          {
                            id: 'easy',
                            key: '4',
                            label: 'Easy',
                            cls: 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100',
                          },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => handleRate(btn.id)}
                          className={`rounded-xl border py-3 px-2 text-center cursor-pointer transition-colors min-h-16 ${btn.cls}`}
                        >
                          <div className="text-xs font-bold">
                            {btn.label}{' '}
                            <span className="opacity-55 font-medium">({btn.key})</span>
                          </div>
                          <div className="text-sm font-bold tabular-nums mt-0.5">
                            {intervalPreview[btn.id]}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
