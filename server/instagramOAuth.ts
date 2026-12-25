import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_SESSIONS = 5000;

export type InstagramOAuthProvider = 'instagram' | 'facebook';

// Direct Instagram API with Instagram Login (Primary — no Facebook Page required)
export const IG_LOGIN_AUTHORIZE_URL = 'https://www.instagram.com/oauth/authorize';
export const IG_LOGIN_TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
export const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';
export const IG_LONG_LIVED_TOKEN_URL = 'https://graph.instagram.com/access_token';
export const IG_LOGIN_SCOPES = 'instagram_business_basic,instagram_business_manage_insights';

// Optional Facebook Login for Business (for Page-linked Instagram accounts)
export const META_GRAPH_VERSION = 'v21.0';
export const FB_LOGIN_AUTHORIZE_URL = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;
export const FB_LOGIN_TOKEN_URL = `https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token`;
export const FB_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
export const FB_LOGIN_SCOPES =
  'instagram_basic,instagram_manage_insights,pages_show_list,pages_read_engagement';

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export interface InstagramAccountSummary {
  authProvider: InstagramOAuthProvider;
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

export interface InstagramSessionEntry {
  authProvider: InstagramOAuthProvider;
  accessToken: string;
  account: InstagramAccountSummary;
  expiresAt: number;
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

interface PendingStateEntry {
  nonceHash: string;
  provider: InstagramOAuthProvider;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, InstagramSessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  return Boolean(originHeader && originHeader === getExpectedOrigin());
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

export function isInstagramOAuthConfigured(): boolean {
  const clientId = (process.env['INSTAGRAM_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['INSTAGRAM_CLIENT_SECRET'] || '').trim();
  return Boolean(
    clientId &&
      clientSecret &&
      clientId !== 'MY_INSTAGRAM_CLIENT_ID' &&
      clientSecret !== 'MY_INSTAGRAM_CLIENT_SECRET'
  );
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(provider: InstagramOAuthProvider = 'instagram'): {
  state: string;
  nonce: string;
} {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    provider,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): { valid: boolean; provider: InstagramOAuthProvider } {
  if (!incomingState || !cookieNonce) return { valid: false, provider: 'instagram' };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false, provider: 'instagram' };
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return { valid: false, provider: entry.provider };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  const valid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);
  return { valid, provider: entry.provider || 'instagram' };
}

export function saveInstagramSession(
  sessionId: string,
  authProvider: InstagramOAuthProvider,
  accessToken: string,
  account: InstagramAccountSummary,
  expiresInSec?: number
): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  const ttlMs =
    typeof expiresInSec === 'number' && expiresInSec > 60
      ? Math.min(SESSION_TTL_MS, expiresInSec * 1000)
      : SESSION_TTL_MS;
  sessions.set(sessionId, {
    authProvider,
    accessToken,
    account,
    expiresAt: now + ttlMs,
  });
}

export function getInstagramSession(
  sessionId: string | undefined
): InstagramSessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteInstagramSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function buildInstagramAuthorizeUrl(
  state: string,
  provider: InstagramOAuthProvider = 'instagram'
): string {
  const clientId = (process.env['INSTAGRAM_CLIENT_ID'] || '').trim();
  const redirectUri = getRedirectUri('/auth/callback');

  if (provider === 'facebook') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: FB_LOGIN_SCOPES,
      state,
    });
    return `${FB_LOGIN_AUTHORIZE_URL}?${params.toString()}`;
  }

  // Direct Instagram Business / Creator Login (https://www.instagram.com/oauth/authorize)
  const params = new URLSearchParams({
    enable_fb_login: '0',
    force_authentication: '1',
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: IG_LOGIN_SCOPES,
    state,
  });
  return `${IG_LOGIN_AUTHORIZE_URL}?${params.toString()}`;
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Instagram connected to Qazaqsha. This window will close automatically.'
    : 'Instagram connection failed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Qazaqsha Instagram Connection</title></head>
  <body style="font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #173F35; background: #F5F5F0;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

async function graphApiGet<T>(
  baseHost: string,
  endpoint: string,
  accessToken: string,
  params?: Record<string, string>
): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = new URL(`${baseHost}${cleanEndpoint}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
  }
  url.searchParams.set('access_token', accessToken);

  const resp = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const data = (await resp.json()) as T & {
    error?: { message?: string; code?: number; type?: string };
    error_message?: string;
  };
  if (!resp.ok || data?.error) {
    const msg =
      data?.error?.message ||
      data?.error_message ||
      `Instagram Graph API returned HTTP ${resp.status}`;
    throw new Error(msg);
  }
  return data;
}

interface RawMetaAccountNode {
  id?: string;
  name?: string;
  instagram_business_account?: {
    id?: string;
    username?: string;
    name?: string;
    profile_picture_url?: string;
    followers_count?: number;
    follows_count?: number;
    media_count?: number;
    biography?: string;
  };
}

export async function exchangeCodeForInstagramSession(
  rawCode: string,
  provider: InstagramOAuthProvider = 'instagram'
): Promise<{
  authProvider: InstagramOAuthProvider;
  accessToken: string;
  account: InstagramAccountSummary;
  expiresInSec: number;
}> {
  const clientId = (process.env['INSTAGRAM_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['INSTAGRAM_CLIENT_SECRET'] || '').trim();
  const redirectUri = getRedirectUri('/auth/callback');
  // Meta appends "#_" to the redirect URL in some flows; strip defensively if forwarded
  const code = rawCode.replace(/#_$/, '').trim();

  if (provider === 'facebook') {
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    });

    const tokenResp = await fetch(`${FB_LOGIN_TOKEN_URL}?${tokenParams.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData?.error?.message || 'Facebook/Meta OAuth token exchange failed.');
    }

    let accessToken = tokenData.access_token;
    let expiresInSec = Number(tokenData.expires_in) || 3600;

    try {
      const longUrl = new URL(FB_LOGIN_TOKEN_URL);
      longUrl.searchParams.set('grant_type', 'fb_exchange_token');
      longUrl.searchParams.set('client_id', clientId);
      longUrl.searchParams.set('client_secret', clientSecret);
      longUrl.searchParams.set('fb_exchange_token', accessToken);

      const longResp = await fetch(longUrl.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (longResp.ok) {
        const longData = (await longResp.json()) as {
          access_token?: string;
          expires_in?: number;
        };
        if (longData.access_token) {
          accessToken = longData.access_token;
          expiresInSec = Number(longData.expires_in) || 5184000;
        }
      }
    } catch {
      // Keep short-lived token cleanly
    }

    const pagesResp = await graphApiGet<{
      data?: RawMetaAccountNode[];
    }>(FB_GRAPH_BASE, '/me/accounts', accessToken, {
      fields:
        'id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}',
      limit: '50',
    });

    const linkedPages = (pagesResp.data || []).filter((p) => p.instagram_business_account?.id);
    if (linkedPages.length === 0) {
      throw new Error(
        'No Instagram Business or Creator account linked to your Facebook Page was found.'
      );
    }

    const preferredPage =
      linkedPages.find((p) => {
        const uname = (p.instagram_business_account?.username || '').toLowerCase();
        return uname === 'kz.qazaqsha' || uname.includes('qazaqsha');
      }) || linkedPages[0];

    const ig = preferredPage.instagram_business_account!;
    const account: InstagramAccountSummary = {
      authProvider: 'facebook',
      igUserId: String(ig.id),
      igUsername: String(ig.username || 'kz.qazaqsha'),
      igName: String(ig.name || preferredPage.name || 'Qazaqsha'),
      igProfilePictureUrl: String(ig.profile_picture_url || ''),
      followersCount: Math.max(0, Number(ig.followers_count) || 0),
      followsCount: Math.max(0, Number(ig.follows_count) || 0),
      mediaCount: Math.max(0, Number(ig.media_count) || 0),
      biography: String(ig.biography || '').slice(0, 300),
      pageId: String(preferredPage.id || ''),
      pageName: String(preferredPage.name || ''),
      tokenExpiresAtMs: Date.now() + expiresInSec * 1000,
    };

    return { authProvider: 'facebook', accessToken, account, expiresInSec };
  }

  // Primary Flow: Direct Instagram API with Instagram Login
  const formBody = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code,
  });

  const tokenResp = await fetch(IG_LOGIN_TOKEN_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBody,
    signal: AbortSignal.timeout(15000),
  });
  const rawTokenJson = (await tokenResp.json()) as {
    access_token?: string;
    user_id?: string | number;
    data?: Array<{ access_token?: string; user_id?: string | number }>;
    error_message?: string;
    error_type?: string;
  };

  const shortToken =
    rawTokenJson.access_token || rawTokenJson.data?.[0]?.access_token || '';
  const tokenUserId =
    rawTokenJson.user_id || rawTokenJson.data?.[0]?.user_id || '';

  if (!tokenResp.ok || !shortToken) {
    throw new Error(
      rawTokenJson.error_message ||
        'Instagram Login token exchange failed. Verify your Instagram App ID, Instagram App Secret, and Redirect URI.'
    );
  }

  let accessToken = shortToken;
  let expiresInSec = 3600;

  // Upgrade to a 60-day long-lived Instagram user token
  try {
    const longUrl = new URL(IG_LONG_LIVED_TOKEN_URL);
    longUrl.searchParams.set('grant_type', 'ig_exchange_token');
    longUrl.searchParams.set('client_secret', clientSecret);
    longUrl.searchParams.set('access_token', shortToken);

    const longResp = await fetch(longUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (longResp.ok) {
      const longData = (await longResp.json()) as {
        access_token?: string;
        expires_in?: number;
      };
      if (longData.access_token) {
        accessToken = longData.access_token;
        expiresInSec = Number(longData.expires_in) || 5184000;
      }
    }
  } catch {
    // Keep short-lived token cleanly
  }

  // Fetch Instagram professional profile directly via graph.instagram.com/v21.0/me
  const profile = await graphApiGet<{
    id?: string;
    user_id?: string;
    username?: string;
    name?: string;
    account_type?: string;
    profile_picture_url?: string;
    followers_count?: number;
    follows_count?: number;
    media_count?: number;
    biography?: string;
  }>(IG_GRAPH_BASE, '/me', accessToken, {
    fields:
      'user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography',
  });

  const igUserId = String(profile.user_id || profile.id || tokenUserId);
  if (!igUserId) {
    throw new Error('Could not resolve Instagram Business/Creator user ID from /me.');
  }

  const account: InstagramAccountSummary = {
    authProvider: 'instagram',
    igUserId,
    igUsername: String(profile.username || 'kz.qazaqsha'),
    igName: String(profile.name || profile.username || 'Qazaqsha'),
    igProfilePictureUrl: String(profile.profile_picture_url || ''),
    followersCount: Math.max(0, Number(profile.followers_count) || 0),
    followsCount: Math.max(0, Number(profile.follows_count) || 0),
    mediaCount: Math.max(0, Number(profile.media_count) || 0),
    biography: String(profile.biography || '').slice(0, 300),
    pageId: '',
    pageName: String(profile.account_type || 'Instagram Business'),
    tokenExpiresAtMs: Date.now() + expiresInSec * 1000,
  };

  return { authProvider: 'instagram', accessToken, account, expiresInSec };
}

interface RawInsightMetricNode {
  name?: string;
  values?: Array<{ value?: number; end_time?: string }>;
  total_value?: { value?: number };
}

function extractInsightValue(
  nodes: RawInsightMetricNode[] | undefined,
  metricNames: string[]
): number {
  if (!nodes) return 0;
  for (const name of metricNames) {
    const found = nodes.find((n) => n.name === name);
    if (!found) continue;
    if (Array.isArray(found.values) && found.values[0]) {
      const val = Number(found.values[0].value);
      if (Number.isFinite(val)) return Math.max(0, Math.round(val));
    }
    if (found.total_value && typeof found.total_value.value === 'number') {
      return Math.max(0, Math.round(found.total_value.value));
    }
  }
  return 0;
}

async function fetchMediaInsightsSafe(
  baseHost: string,
  mediaId: string,
  mediaProductType: string,
  accessToken: string
): Promise<RawInsightMetricNode[]> {
  const candidateSets =
    mediaProductType === 'REELS'
      ? [
          'views,reach,saved,shares,total_interactions',
          'plays,reach,saved,shares,total_interactions',
          'reach,saved,shares',
        ]
      : mediaProductType === 'STORY'
        ? ['impressions,reach,replies,exits', 'views,reach,replies', 'reach,replies']
        : [
            'reach,views,saved,shares,total_interactions',
            'reach,impressions,saved,shares',
            'reach,saved,shares',
          ];

  for (const metricList of candidateSets) {
    try {
      const res = await graphApiGet<{ data?: RawInsightMetricNode[] }>(
        baseHost,
        `/${mediaId}/insights`,
        accessToken,
        { metric: metricList }
      );
      if (Array.isArray(res.data)) return res.data;
    } catch {
      // Try next compatible Graph API metric subset
    }
  }
  return [];
}

export async function fetchLiveInstagramAnalytics(
  session: InstagramSessionEntry
): Promise<InstagramSyncResult> {
  const { accessToken, authProvider } = session;
  const baseHost = authProvider === 'facebook' ? FB_GRAPH_BASE : IG_GRAPH_BASE;
  const warnings: string[] = [];
  let account = { ...session.account };

  // 1. Refresh live Instagram Business profile metadata
  try {
    const profileEndpoint = authProvider === 'facebook' ? `/${account.igUserId}` : '/me';
    const profileFields =
      authProvider === 'facebook'
        ? 'id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography'
        : 'user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography';

    const freshProfile = await graphApiGet<{
      id?: string;
      user_id?: string;
      username?: string;
      name?: string;
      profile_picture_url?: string;
      followers_count?: number;
      follows_count?: number;
      media_count?: number;
      biography?: string;
    }>(baseHost, profileEndpoint, accessToken, { fields: profileFields });

    account = {
      ...account,
      igUserId: String(freshProfile.user_id || freshProfile.id || account.igUserId),
      igUsername: String(freshProfile.username || account.igUsername),
      igName: String(freshProfile.name || account.igName),
      igProfilePictureUrl: String(freshProfile.profile_picture_url || account.igProfilePictureUrl),
      followersCount: Math.max(0, Number(freshProfile.followers_count) ?? account.followersCount),
      followsCount: Math.max(0, Number(freshProfile.follows_count) ?? account.followsCount),
      mediaCount: Math.max(0, Number(freshProfile.media_count) ?? account.mediaCount),
      biography: String(freshProfile.biography || account.biography).slice(0, 300),
    };
    session.account = account;
  } catch (err) {
    warnings.push(
      `Profile refresh fallback used: ${err instanceof Error ? err.message : 'Unable to refresh profile'}`
    );
  }

  // 2. Fetch account-level daily reach, profile views, and follower deltas (last 14 days)
  const dailyMap = new Map<string, InstagramDailyInsightPoint>();
  const nowSec = Math.floor(Date.now() / 1000);
  const sinceSec = nowSec - 14 * 24 * 60 * 60;

  const ensureDay = (dateIso: string): InstagramDailyInsightPoint => {
    const existing = dailyMap.get(dateIso);
    if (existing) return existing;
    const created: InstagramDailyInsightPoint = {
      date: dateIso,
      reach: 0,
      profileViews: 0,
      followerDelta: 0,
    };
    dailyMap.set(dateIso, created);
    return created;
  };

  for (const metricCandidate of ['reach,profile_views', 'reach']) {
    try {
      const accountInsights = await graphApiGet<{ data?: RawInsightMetricNode[] }>(
        baseHost,
        `/${account.igUserId}/insights`,
        accessToken,
        {
          metric: metricCandidate,
          period: 'day',
          since: String(sinceSec),
          until: String(nowSec),
        }
      );
      for (const series of accountInsights.data || []) {
        for (const pt of series.values || []) {
          const day = String(pt.end_time || '').slice(0, 10);
          if (!day) continue;
          const row = ensureDay(day);
          const v = Math.max(0, Math.round(Number(pt.value) || 0));
          if (series.name === 'reach') row.reach = v;
          if (series.name === 'profile_views') row.profileViews = v;
        }
      }
      break;
    } catch {
      // Fallback to single metric if profile_views requires metric_type=total_value
    }
  }

  try {
    const followerSeries = await graphApiGet<{ data?: RawInsightMetricNode[] }>(
      baseHost,
      `/${account.igUserId}/insights`,
      accessToken,
      {
        metric: 'follower_count',
        period: 'day',
        since: String(sinceSec),
        until: String(nowSec),
      }
    );
    for (const series of followerSeries.data || []) {
      for (const pt of series.values || []) {
        const day = String(pt.end_time || '').slice(0, 10);
        if (!day) continue;
        ensureDay(day).followerDelta = Math.max(0, Math.round(Number(pt.value) || 0));
      }
    }
  } catch {
    // Follower count daily insight may be unavailable for smaller accounts; skip cleanly
  }

  const dailyInsights = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // 3. Fetch recent posts/carousels/reels and active stories
  interface RawMediaNode {
    id?: string;
    caption?: string;
    media_type?: string;
    media_product_type?: string;
    permalink?: string;
    timestamp?: string;
    like_count?: number;
    comments_count?: number;
    thumbnail_url?: string;
    media_url?: string;
  }

  const mediaItemsRaw: RawMediaNode[] = [];
  const mediaEndpoint = authProvider === 'facebook' ? `/${account.igUserId}/media` : '/me/media';
  try {
    const mediaResp = await graphApiGet<{ data?: RawMediaNode[] }>(
      baseHost,
      mediaEndpoint,
      accessToken,
      {
        fields:
          'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url',
        limit: '25',
      }
    );
    if (Array.isArray(mediaResp.data)) {
      mediaItemsRaw.push(...mediaResp.data);
    }
  } catch (err) {
    warnings.push(
      `Media feed fetch error: ${err instanceof Error ? err.message : 'Unable to list media'}`
    );
  }

  try {
    const storyEndpoint =
      authProvider === 'facebook' ? `/${account.igUserId}/stories` : '/me/stories';
    const storyResp = await graphApiGet<{ data?: RawMediaNode[] }>(
      baseHost,
      storyEndpoint,
      accessToken,
      {
        fields: 'id,caption,media_type,permalink,timestamp,thumbnail_url,media_url',
        limit: '10',
      }
    );
    for (const st of storyResp.data || []) {
      mediaItemsRaw.push({ ...st, media_product_type: 'STORY' });
    }
  } catch {
    // No active stories or optional
  }

  // 4. Fetch per-media insights in small batches of 5
  const mediaMetrics: InstagramMediaInsightItem[] = [];
  for (let i = 0; i < mediaItemsRaw.length; i += 5) {
    const batch = mediaItemsRaw.slice(i, i + 5);
    const resolvedBatch = await Promise.all(
      batch.map(async (item): Promise<InstagramMediaInsightItem | null> => {
        if (!item.id) return null;
        const productType = String(item.media_product_type || 'FEED').toUpperCase();
        const mediaType = String(item.media_type || 'IMAGE').toUpperCase();
        const insightNodes = await fetchMediaInsightsSafe(
          baseHost,
          item.id,
          productType,
          accessToken
        );

        const reach = extractInsightValue(insightNodes, ['reach']);
        const impressions = extractInsightValue(insightNodes, ['impressions', 'views']);
        const plays = extractInsightValue(insightNodes, ['views', 'plays']);
        const saves = extractInsightValue(insightNodes, ['saved']);
        const shares = extractInsightValue(insightNodes, ['shares']);
        const replies = extractInsightValue(insightNodes, ['replies']);
        const totalInteractions = extractInsightValue(insightNodes, ['total_interactions']);
        const likes = Math.max(0, Math.round(Number(item.like_count) || 0));
        const comments = Math.max(0, Math.round(Number(item.comments_count) || 0));
        const isoDate =
          String(item.timestamp || '').slice(0, 10) || new Date().toISOString().slice(0, 10);

        const isStory = productType === 'STORY' || mediaType === 'STORY';
        const isReel = productType === 'REELS';

        return {
          igMediaId: String(item.id),
          caption: String(item.caption || '').slice(0, 1800),
          mediaType:
            mediaType === 'CAROUSEL_ALBUM' || mediaType === 'VIDEO' || mediaType === 'STORY'
              ? mediaType
              : 'IMAGE',
          mediaProductType:
            productType === 'REELS' || productType === 'STORY' || productType === 'AD'
              ? productType
              : 'FEED',
          permalink: String(item.permalink || ''),
          timestamp: String(item.timestamp || ''),
          dateLabel: isoDate,
          thumbnailUrl: String(item.thumbnail_url || item.media_url || ''),
          reach,
          impressions: impressions || reach,
          likes,
          comments,
          shares,
          saves,
          reelViews: isReel ? plays || impressions || reach : 0,
          storyViews: isStory ? impressions || reach : 0,
          storyInteractions: isStory ? replies : 0,
          profileVisits: 0,
          followersGained: 0,
          totalInteractions: totalInteractions || likes + comments + saves + shares,
        };
      })
    );

    for (const entry of resolvedBatch) {
      if (entry) mediaMetrics.push(entry);
    }
  }

  return {
    account,
    dailyInsights,
    mediaMetrics,
    syncedAtMs: Date.now(),
    warnings,
  };
}
