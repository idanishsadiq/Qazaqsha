import type { SrsEntry, VocabWord } from '../types';

export type Sm2Rating = 'again' | 'difficult' | 'good' | 'easy';

/** Full SuperMemo-2 (SM-2) card metadata persisted locally for offline review */
export interface Sm2CardState {
  interval: number; // days (0 for relearn-in-minutes)
  repetitions: number;
  easeFactor: number; // starts at 2.5, floor at 1.3
  lapses: number;
  nextReviewAt: number; // unix ms
  lastReviewedAt: number; // unix ms
  lastRating: Sm2Rating;
  lastQuality: 1 | 3 | 4 | 5;
  totalReviews: number;
  correctReviews: number;
}

export interface OfflineSm2Store {
  cards: Record<string, Sm2CardState>;
  pendingSyncIds: string[];
  lastSyncedAt: number | null;
}

export const SM2_STORAGE_KEY = 'qazaqsha_sm2_offline_v1';
export const OFFLINE_AUDIO_CACHE_NAME = 'qazaqsha-vocab-audio-v1';

const RATING_TO_QUALITY: Record<Sm2Rating, 1 | 3 | 4 | 5> = {
  again: 1,
  difficult: 3,
  good: 4,
  easy: 5,
};

const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

export function createDefaultSm2State(now = Date.now()): Sm2CardState {
  return {
    interval: 0,
    repetitions: 0,
    easeFactor: 2.5,
    lapses: 0,
    nextReviewAt: now,
    lastReviewedAt: 0,
    lastRating: 'good',
    lastQuality: 4,
    totalReviews: 0,
    correctReviews: 0,
  };
}

/**
 * Pure SuperMemo-2 (SM-2) scheduling calculation.
 * Ease Factor formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), min 1.3
 */
export function computeNextSm2(
  prev: Sm2CardState | SrsEntry | undefined,
  rating: Sm2Rating,
  now = Date.now()
): Sm2CardState {
  const quality = RATING_TO_QUALITY[rating];
  const base: Sm2CardState = {
    interval: prev?.interval ?? 0,
    repetitions: prev?.repetitions ?? 0,
    easeFactor: prev?.easeFactor ?? 2.5,
    lapses: prev && 'lapses' in prev ? prev.lapses : 0,
    nextReviewAt: prev?.nextReviewAt ?? now,
    lastReviewedAt: prev && 'lastReviewedAt' in prev ? prev.lastReviewedAt : 0,
    lastRating: prev?.lastRating ?? 'good',
    lastQuality: prev && 'lastQuality' in prev ? prev.lastQuality : 4,
    totalReviews: prev && 'totalReviews' in prev ? prev.totalReviews : 0,
    correctReviews: prev && 'correctReviews' in prev ? prev.correctReviews : 0,
  };

  let { interval, repetitions, easeFactor, lapses } = base;
  let nextReviewAt: number;

  if (quality < 3) {
    // Failed recall -> reset repetitions, relearn in 10 minutes
    repetitions = 0;
    interval = 0;
    lapses += 1;
    nextReviewAt = now + TEN_MIN_MS;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      interval = rating === 'easy' ? 4 : 1;
    } else if (repetitions === 2) {
      interval = rating === 'difficult' ? 4 : rating === 'easy' ? 9 : 6;
    } else {
      const modifier = rating === 'difficult' ? 0.8 : rating === 'easy' ? 1.3 : 1.0;
      interval = Math.max(base.interval + 1, Math.round(base.interval * easeFactor * modifier));
    }
    nextReviewAt = now + interval * DAY_MS;
  }

  // Exact SM-2 EF adjustment clamped to [1.3, 3.0]
  const qDiff = 5 - quality;
  easeFactor = easeFactor + (0.1 - qDiff * (0.08 + qDiff * 0.02));
  easeFactor = Math.max(1.3, Math.min(3.0, Number(easeFactor.toFixed(2))));

  return {
    interval,
    repetitions,
    easeFactor,
    lapses,
    nextReviewAt,
    lastReviewedAt: now,
    lastRating: rating,
    lastQuality: quality,
    totalReviews: base.totalReviews + 1,
    correctReviews: base.correctReviews + (quality >= 3 ? 1 : 0),
  };
}

export function formatIntervalLabel(intervalDays: number, rating?: Sm2Rating): string {
  if (rating === 'again' || intervalDays <= 0) return '10m';
  if (intervalDays === 1) return '1d';
  if (intervalDays < 30) return `${intervalDays}d`;
  if (intervalDays < 365) {
    const months = Math.round((intervalDays / 30) * 10) / 10;
    return `${Number.isInteger(months) ? months : months.toFixed(1)}mo`;
  }
  const years = Math.round((intervalDays / 365) * 10) / 10;
  return `${Number.isInteger(years) ? years : years.toFixed(1)}y`;
}

export function previewSm2Intervals(
  prev: Sm2CardState | SrsEntry | undefined
): Record<Sm2Rating, string> {
  const now = Date.now();
  const ratings: Sm2Rating[] = ['again', 'difficult', 'good', 'easy'];
  return ratings.reduce((acc, r) => {
    const next = computeNextSm2(prev, r, now);
    acc[r] = formatIntervalLabel(next.interval, r);
    return acc;
  }, {} as Record<Sm2Rating, string>);
}

/** Convert rich offline SM-2 card state into existing UserState.srs shape */
export function toUserSrsEntry(card: Sm2CardState): SrsEntry {
  return {
    interval: card.interval,
    repetitions: card.repetitions,
    easeFactor: card.easeFactor,
    nextReviewAt: card.nextReviewAt,
    lastRating: card.lastRating,
  };
}

export function loadOfflineSm2Store(): OfflineSm2Store {
  if (typeof window === 'undefined') {
    return { cards: {}, pendingSyncIds: [], lastSyncedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(SM2_STORAGE_KEY);
    if (!raw) return { cards: {}, pendingSyncIds: [], lastSyncedAt: null };
    const parsed = JSON.parse(raw) as Partial<OfflineSm2Store>;
    return {
      cards: parsed.cards && typeof parsed.cards === 'object' ? parsed.cards : {},
      pendingSyncIds: Array.isArray(parsed.pendingSyncIds) ? parsed.pendingSyncIds : [],
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return { cards: {}, pendingSyncIds: [], lastSyncedAt: null };
  }
}

export function saveOfflineSm2Store(store: OfflineSm2Store): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SM2_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota failures
  }
}

/** Merge remote UserState.srs entries into offline SM-2 cards (latest review wins) */
export function mergeSm2WithUserSrs(
  offlineStore: OfflineSm2Store,
  remoteSrs: Record<string, SrsEntry> | undefined
): Record<string, Sm2CardState> {
  const merged: Record<string, Sm2CardState> = { ...offlineStore.cards };
  if (!remoteSrs) return merged;

  for (const [wordId, entry] of Object.entries(remoteSrs)) {
    const local = merged[wordId];
    // Preserve local entry if it is waiting in the offline sync queue
    if (local && offlineStore.pendingSyncIds.includes(wordId)) {
      continue;
    }
    if (!local) {
      merged[wordId] = {
        interval: entry.interval,
        repetitions: entry.repetitions,
        easeFactor: entry.easeFactor,
        lapses: entry.lastRating === 'again' ? 1 : 0,
        nextReviewAt: entry.nextReviewAt,
        lastReviewedAt: 0,
        lastRating: entry.lastRating,
        lastQuality: RATING_TO_QUALITY[entry.lastRating] ?? 4,
        totalReviews: entry.repetitions,
        correctReviews: entry.repetitions,
      };
    } else if (entry.nextReviewAt > local.nextReviewAt && local.lastReviewedAt === 0) {
      merged[wordId] = {
        ...local,
        interval: entry.interval,
        repetitions: entry.repetitions,
        easeFactor: entry.easeFactor,
        nextReviewAt: entry.nextReviewAt,
        lastRating: entry.lastRating,
      };
    }
  }
  return merged;
}

export function recordOfflineSm2Review(
  store: OfflineSm2Store,
  wordId: string,
  rating: Sm2Rating,
  isOnline: boolean,
  fallbackSrs?: SrsEntry
): { nextStore: OfflineSm2Store; updatedCard: Sm2CardState } {
  const existing = store.cards[wordId] || fallbackSrs;
  const updatedCard = computeNextSm2(existing, rating);
  const pendingSet = new Set(store.pendingSyncIds);
  if (isOnline) {
    pendingSet.delete(wordId);
  } else {
    pendingSet.add(wordId);
  }

  const nextStore: OfflineSm2Store = {
    cards: {
      ...store.cards,
      [wordId]: updatedCard,
    },
    pendingSyncIds: Array.from(pendingSet),
    lastSyncedAt: isOnline ? Date.now() : store.lastSyncedAt,
  };
  saveOfflineSm2Store(nextStore);
  return { nextStore, updatedCard };
}

export function drainPendingSm2Sync(store: OfflineSm2Store): {
  nextStore: OfflineSm2Store;
  entriesToSync: Record<string, SrsEntry>;
} {
  const entriesToSync: Record<string, SrsEntry> = {};
  for (const id of store.pendingSyncIds) {
    const card = store.cards[id];
    if (card) {
      entriesToSync[id] = toUserSrsEntry(card);
    }
  }
  const nextStore: OfflineSm2Store = {
    ...store,
    pendingSyncIds: [],
    lastSyncedAt: Date.now(),
  };
  saveOfflineSm2Store(nextStore);
  return { nextStore, entriesToSync };
}

/** Build deterministic Cache API URL key for a Kazakh vocabulary audio clip */
export function getOfflineAudioCacheUrl(text: string, voice = 'Kore', slow = false): string {
  const clean = encodeURIComponent(text.trim().slice(0, 400));
  return `/__offline_tts__/${voice}/${slow ? 'slow' : 'normal'}/${clean}`;
}

export async function isAudioCachedOffline(text: string, voice = 'Kore', slow = false): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const match = await cache.match(getOfflineAudioCacheUrl(text, voice, slow));
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function countCachedAudioWords(words: VocabWord[]): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    let count = 0;
    for (const w of words) {
      const m = await cache.match(getOfflineAudioCacheUrl(w.kz, 'Kore', false));
      if (m) count++;
    }
    return count;
  } catch {
    return 0;
  }
}

export async function readOfflineCachedAudioBytes(
  text: string,
  voice = 'Kore',
  slow = false
): Promise<{ bytes: Uint8Array<ArrayBuffer>; mimeType: string } | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const match = await cache.match(getOfflineAudioCacheUrl(text, voice, slow));
    if (!match) return null;
    const buf = await match.arrayBuffer();
    return {
      bytes: new Uint8Array(buf),
      mimeType: match.headers.get('content-type') || 'audio/wav',
    };
  } catch {
    return null;
  }
}

export async function writeOfflineCachedAudioBytes(
  text: string,
  bytes: Uint8Array<ArrayBuffer>,
  mimeType = 'audio/wav',
  voice = 'Kore',
  slow = false
): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const res = new Response(bytes.buffer.slice(0), {
      headers: {
        'Content-Type': mimeType,
        'X-Qazaqsha-Cached-At': String(Date.now()),
      },
    });
    await cache.put(getOfflineAudioCacheUrl(text, voice, slow), res);
  } catch {
    // Ignore quota errors
  }
}

/**
 * Batch-caches native Kazakh TTS audio for the given vocabulary deck
 * into the browser Cache API so flashcards speak natively offline.
 */
export async function cacheVocabAudioBatch(
  words: VocabWord[],
  onProgress?: (cached: number, total: number, failed: number) => void,
  signal?: AbortSignal
): Promise<{ cached: number; failed: number }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cached: 0, failed: words.length };
  }

  let cached = 0;
  let failed = 0;
  const total = words.length;

  for (const w of words) {
    if (signal?.aborted) break;
    const already = await isAudioCachedOffline(w.kz, 'Kore', false);
    if (already) {
      cached++;
      onProgress?.(cached, total, failed);
      continue;
    }

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: w.kz, slow: false, voice: 'Kore' }),
        signal,
      });
      if (!res.ok) {
        failed++;
      } else {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const binary = atob(data.audioBase64);
          const buf = new ArrayBuffer(binary.length);
          const bytes = new Uint8Array(buf);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          await writeOfflineCachedAudioBytes(w.kz, bytes, data.mimeType || 'audio/wav', 'Kore', false);
          cached++;
        } else {
          failed++;
        }
      }
    } catch {
      if (signal?.aborted) break;
      failed++;
    }

    onProgress?.(cached, total, failed);
    // Gentle spacing so we don't overwhelm the voice endpoint
    await new Promise((r) => setTimeout(r, 120));
  }

  return { cached, failed };
}
