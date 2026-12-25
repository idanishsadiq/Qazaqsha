import { auth } from '../firebase';
import type { SocialStudioItem, SocialStudioMetric } from '../types';

export type InstagramOAuthProvider = 'instagram' | 'facebook';

export interface InstagramAccountSummary {
  authProvider?: InstagramOAuthProvider;
  igUserId: string;
  igUsername: string;
  igName: string;
  igProfilePictureUrl: string;
  followersCount: number;
  followsCount: number;
  mediaCount: number;
  biography: string;
  pageId: string;
  pageName: string;
  tokenExpiresAtMs: number;
}

export interface InstagramDailyInsightPoint {
  date: string;
  reach: number;
  profileViews: number;
  followerDelta: number;
}

export interface InstagramMediaInsightItem {
  igMediaId: string;
  caption: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'STORY';
  mediaProductType: 'FEED' | 'REELS' | 'STORY' | 'AD';
  permalink: string;
  timestamp: string;
  dateLabel: string;
  thumbnailUrl: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reelViews: number;
  storyViews: number;
  storyInteractions: number;
  profileVisits: number;
  followersGained: number;
  totalInteractions: number;
}

export interface InstagramSyncResult {
  account: InstagramAccountSummary;
  dailyInsights: InstagramDailyInsightPoint[];
  mediaMetrics: InstagramMediaInsightItem[];
  syncedAtMs: number;
  warnings: string[];
}

export interface InstagramAuthStatus {
  connected: boolean;
  configured: boolean;
  callbackUrl: string;
  account: InstagramAccountSummary | null;
}

export interface CachedInstagramOverview {
  account: InstagramAccountSummary | null;
  dailyInsights: InstagramDailyInsightPoint[];
  lastSyncedAtMs: number;
}

const IG_OVERVIEW_STORAGE_KEY = 'qazaqsha_ig_analytics_overview_v1';

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export function loadCachedInstagramOverview(): CachedInstagramOverview {
  try {
    const raw = localStorage.getItem(IG_OVERVIEW_STORAGE_KEY);
    if (!raw) return { account: null, dailyInsights: [], lastSyncedAtMs: 0 };
    const parsed = JSON.parse(raw) as Partial<CachedInstagramOverview>;
    return {
      account: parsed.account ?? null,
      dailyInsights: Array.isArray(parsed.dailyInsights) ? parsed.dailyInsights : [],
      lastSyncedAtMs: Number(parsed.lastSyncedAtMs) || 0,
    };
  } catch {
    return { account: null, dailyInsights: [], lastSyncedAtMs: 0 };
  }
}

export function saveCachedInstagramOverview(data: CachedInstagramOverview): void {
  try {
    localStorage.setItem(IG_OVERVIEW_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Sign in with the verified Qazaqsha administrator account first.');
  }
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchInstagramAuthStatus(): Promise<InstagramAuthStatus> {
  const headers = await getAdminAuthHeaders();
  const resp = await fetch('/api/auth/status', {
    method: 'GET',
    headers,
    credentials: 'include',
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<InstagramAuthStatus> & {
    message?: string;
  };
  if (!resp.ok) {
    throw new Error(data.message || 'Unable to check Instagram connection status.');
  }
  return {
    connected: Boolean(data.connected),
    configured: Boolean(data.configured),
    callbackUrl: String(data.callbackUrl || `${window.location.origin}/auth/callback`),
    account: data.account ?? null,
  };
}

export async function fetchInstagramAuthUrl(
  provider: InstagramOAuthProvider = 'instagram'
): Promise<{ url: string; callbackUrl: string; provider: InstagramOAuthProvider }> {
  const headers = await getAdminAuthHeaders();
  const resp = await fetch(`/api/auth/url?provider=${encodeURIComponent(provider)}`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });
  const data = (await resp.json().catch(() => ({}))) as {
    url?: string;
    callbackUrl?: string;
    provider?: InstagramOAuthProvider;
    message?: string;
  };
  if (!resp.ok || !data.url) {
    throw new Error(data.message || 'Unable to start Instagram OAuth.');
  }
  return {
    url: data.url,
    callbackUrl: data.callbackUrl || `${window.location.origin}/auth/callback`,
    provider: data.provider || provider,
  };
}

export async function syncInstagramAnalyticsFromServer(): Promise<InstagramSyncResult> {
  const headers = await getAdminAuthHeaders();
  const resp = await fetch('/api/instagram/sync', {
    method: 'POST',
    headers,
    credentials: 'include',
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<InstagramSyncResult> & {
    message?: string;
  };
  if (!resp.ok || !data.account) {
    throw new Error(data.message || 'Instagram Insights sync failed.');
  }
  const result: InstagramSyncResult = {
    account: data.account,
    dailyInsights: Array.isArray(data.dailyInsights) ? data.dailyInsights : [],
    mediaMetrics: Array.isArray(data.mediaMetrics) ? data.mediaMetrics : [],
    syncedAtMs: Number(data.syncedAtMs) || Date.now(),
    warnings: Array.isArray(data.warnings) ? data.warnings : [],
  };
  saveCachedInstagramOverview({
    account: result.account,
    dailyInsights: result.dailyInsights,
    lastSyncedAtMs: result.syncedAtMs,
  });
  return result;
}

export async function disconnectInstagramAccount(): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const resp = await fetch('/api/auth/logout', {
    method: 'POST',
    headers,
    credentials: 'include',
  });
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { message?: string };
    throw new Error(data.message || 'Unable to disconnect Instagram account.');
  }
  saveCachedInstagramOverview({ account: null, dailyInsights: [], lastSyncedAtMs: 0 });
}

export interface StudioMediaMatch {
  matchedItem: SocialStudioItem | null;
  confidence: 'exact_day' | 'phrase_match' | 'topic_match' | 'unmatched';
  reason: string;
}

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'your',
  'you',
  'how',
  'what',
  'when',
  'into',
  'about',
  'learn',
  'kazakh',
  'qazaqsha',
  'daily',
  'post',
  'instagram',
  'kazakhstan',
  'word',
  'phrase',
]);

function extractKazakhCyrillicTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[а-яёәғқңөұүһі]{3,}/g) || [];
  return Array.from(new Set(matches));
}

function extractEnglishTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z]{4,}/g) || [];
  return Array.from(new Set(matches.filter((w) => !STOPWORDS.has(w))));
}

export function matchInstagramMediaToStudioItem(
  media: InstagramMediaInsightItem,
  studioItems: SocialStudioItem[]
): StudioMediaMatch {
  const caption = (media.caption || '').trim();
  const lower = caption.toLowerCase();

  // 1. Direct Day number mention e.g. "Day 4", "Day 04", "#day12"
  const dayMatch = lower.match(/\bday[\s#-]*0?([1-9]|[12][0-9]|30)\b/i);
  if (dayMatch) {
    const dayNum = Number(dayMatch[1]);
    const exactItem = studioItems.find((it) => it.dayNumber === dayNum);
    if (exactItem) {
      return {
        matchedItem: exactItem,
        confidence: 'exact_day',
        reason: `Matched Day ${String(dayNum).padStart(2, '0')} in caption`,
      };
    }
  }

  // 2. Score overlap across Kazakh Cyrillic phrases, hooks, titles, and format
  const mediaKazakh = new Set(extractKazakhCyrillicTokens(caption));
  const mediaEnglish = new Set(extractEnglishTokens(caption));

  let bestItem: SocialStudioItem | null = null;
  let bestScore = 0;
  let bestKazakhHits = 0;

  for (const item of studioItems) {
    let score = 0;
    let kazakhHits = 0;

    const itemKazakhPool = new Set(
      extractKazakhCyrillicTokens(
        [
          item.hook,
          item.caption,
          ...(item.slides || []).map((s) => `${s.kazakh} ${s.headline}`),
          ...(item.reelScenes || []).map((r) => r.onScreenKazakh),
          ...(item.stories || []).map((st) => st.kazakh),
        ].join(' ')
      )
    );

    for (const tok of mediaKazakh) {
      if (itemKazakhPool.has(tok)) {
        kazakhHits += 1;
        score += 6;
      }
    }

    const itemEnglishPool = new Set(
      extractEnglishTokens(`${item.title} ${item.hook} ${item.pillar}`)
    );
    for (const tok of mediaEnglish) {
      if (itemEnglishPool.has(tok)) {
        score += 2;
      }
    }

    // Slight format alignment bonus
    if (
      (media.mediaProductType === 'REELS' && item.contentType === 'reel') ||
      (media.mediaType === 'CAROUSEL_ALBUM' && item.contentType === 'carousel') ||
      (media.mediaProductType === 'STORY' && item.contentType === 'story')
    ) {
      score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestKazakhHits = kazakhHits;
      bestItem = item;
    }
  }

  if (bestItem && (bestKazakhHits >= 2 || bestScore >= 8)) {
    return {
      matchedItem: bestItem,
      confidence: bestKazakhHits >= 2 ? 'phrase_match' : 'topic_match',
      reason:
        bestKazakhHits >= 2
          ? `Matched ${bestKazakhHits} Kazakh vocabulary tokens with ${bestItem.dayNumber > 0 ? `Day ${bestItem.dayNumber}` : bestItem.title}`
          : `Matched topic keywords with ${bestItem.title}`,
    };
  }

  return {
    matchedItem: null,
    confidence: 'unmatched',
    reason: 'Live Instagram post (unlinked to a specific draft)',
  };
}

function resolveMediaFormatLabel(media: InstagramMediaInsightItem): string {
  if (media.mediaProductType === 'REELS') return 'reel';
  if (media.mediaProductType === 'STORY' || media.mediaType === 'STORY') return 'story';
  if (media.mediaType === 'CAROUSEL_ALBUM') return 'carousel';
  return 'square';
}

export function buildSyncedMetricRecord(
  media: InstagramMediaInsightItem,
  match: StudioMediaMatch
): SocialStudioMetric {
  const now = Date.now();
  const cleanSnippet = (media.caption || '').replace(/\s+/g, ' ').trim();
  const fallbackTitle = cleanSnippet
    ? cleanSnippet.slice(0, 88) + (cleanSnippet.length > 88 ? '…' : '')
    : `Instagram ${resolveMediaFormatLabel(media)} (${media.dateLabel})`;

  const itemTitle = match.matchedItem
    ? `${match.matchedItem.dayNumber > 0 ? `Day ${String(match.matchedItem.dayNumber).padStart(2, '0')} · ` : ''}${match.matchedItem.title}`
    : fallbackTitle;

  // Compact metadata persisted safely inside `notes` (strictly within firestore.rules 600-char limit)
  const metaParts = [
    `[ig:${media.igMediaId}]`,
    media.permalink ? `[url:${media.permalink}]` : '',
    `[match:${match.confidence}]`,
    match.reason,
  ].filter(Boolean);
  const notes = metaParts.join(' ').slice(0, 580);

  return {
    id: `ig_${media.igMediaId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120),
    itemId: match.matchedItem?.id || `ig_unlinked_${media.igMediaId}`.slice(0, 120),
    itemTitle: itemTitle.slice(0, 240),
    category: match.matchedItem?.pillar || 'Instagram Feed',
    format: resolveMediaFormatLabel(media),
    platform: 'instagram',
    dateLabel: media.dateLabel || new Date().toISOString().slice(0, 10),
    reach: media.reach,
    impressions: media.impressions,
    likes: media.likes,
    comments: media.comments,
    shares: media.shares,
    saves: media.saves,
    storyViews: media.storyViews,
    storyInteractions: media.storyInteractions,
    pollResponses: 0,
    reelViews: media.reelViews,
    avgWatchSeconds: 0,
    profileVisits: media.profileVisits,
    followersGained: media.followersGained,
    notes,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function parseSyncedMetricMeta(notes: string): {
  isAutoSynced: boolean;
  igMediaId: string;
  permalink: string;
  matchConfidence: string;
  summary: string;
} {
  const raw = String(notes || '');
  const idMatch = raw.match(/\[ig:([^\]]+)\]/);
  const urlMatch = raw.match(/\[url:(https:\/\/[^\]]+)\]/);
  const confMatch = raw.match(/\[match:([^\]]+)\]/);
  const summary = raw
    .replace(/\[ig:[^\]]+\]/g, '')
    .replace(/\[url:[^\]]+\]/g, '')
    .replace(/\[match:[^\]]+\]/g, '')
    .trim();
  return {
    isAutoSynced: Boolean(idMatch),
    igMediaId: idMatch?.[1] || '',
    permalink: urlMatch?.[1] || '',
    matchConfidence: confMatch?.[1] || '',
    summary,
  };
}
