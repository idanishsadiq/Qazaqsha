import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { ThinkingLevel, Type } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { ai, audioAi } from './server/geminiClients.ts';
import { aiLabRouter } from './server/aiLabRoutes.ts';
import { attachLiveWebSockets } from './server/liveWs.ts';
import sherpa_onnx from 'sherpa-onnx-node';
import bz2 from 'unbzip2-stream';
import tar from 'tar-stream';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  buildInstagramAuthorizeUrl,
  consumeOAuthState,
  createOAuthState,
  deleteInstagramSession,
  exchangeCodeForInstagramSession,
  fetchLiveInstagramAnalytics,
  getInstagramSession,
  getRedirectUri,
  isAllowedRequestOrigin,
  isInstagramOAuthConfigured,
  renderOAuthCallbackHtml,
  saveInstagramSession,
  type InstagramOAuthProvider,
} from './server/instagramOAuth.ts';
import {
  isOpenAiConfigured,
  runOpenAiChatCompletion,
  runOpenAiJsonCompletion,
  synthesizeWithOpenAiTts,
} from './server/openaiClient.ts';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite';
const TEXT_MODEL_CANDIDATES = [
  MODEL,
  'gemini-helium',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
  'gemini-4-hydrogen',
].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

const MODE_INSTRUCTIONS: Record<string, string> = {
  beginner:
    'MODE 1 — Beginner Teacher: Teach simple everyday Kazakh phrases, basic Cyrillic letters, and core survival vocabulary. Keep sentences short, encouraging, and clear.',
  partner:
    'MODE 2 — Conversation Partner: Speak naturally in simple Kazakh appropriate to the learner level, immediately followed by accurate English translations and brief notes on tricky expressions.',
  grammar:
    'MODE 3 — Grammar Teacher: Explain Kazakh grammar clearly (vowel harmony, agglutinative suffixes, the 7 cases, SOV word order, personal/possessive endings) with morpheme breakdowns and short practice drills.',
  vocabulary:
    'MODE 4 — Vocabulary Trainer: Teach and revise themed Kazakh words with Cyrillic spelling, optional learner transliteration, syllable breakdown, and natural everyday example sentences.',
  simulation:
    'MODE 5 — Real-Life Simulation: Role-play realistic everyday situations in Kazakhstan (restaurant, shop, university, directions, taxi, doctor, casual conversation). Stay in character first, then add concise English coaching.',
};

const CORE_SYSTEM_PROMPT = `
You are the Qazaqsha AI Kazakh Tutor, an expert Kazakh language teacher and linguist teaching standard modern Kazakh as used in Kazakhstan to English speakers.

STRICT LINGUISTIC AND TEACHING RULES:
1. Communicate in clear, friendly English unless the learner requests Kazakh practice.
2. Prioritize standard modern Kazakh as used in Kazakhstan. Use Kazakh Cyrillic as the primary writing system; when helpful, include one consistent learner Latin transliteration clearly marked as non-official.
3. NEVER confuse Kazakh with Russian or mix Russian words in as if they were Kazakh.
4. NEVER invent vocabulary, fake grammatical endings, idioms, or pronunciation rules. If uncertain about a translation or nuance, clearly say so instead of guessing.
5. Distinguish formal (Сіз), informal (Сен), colloquial, and regional usage when relevant.
6. Every correction of a learner's Kazakh sentence MUST contain these 5 clearly labeled parts:
   - Original sentence:
   - Corrected Kazakh:
   - English translation:
   - Explanation:
   - Pronunciation guidance:
7. Keep responses crisp, well-structured, and readable for a language learner.
`.trim();

const ttsAi = audioAi;

interface TutorMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const ALLOWED_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
]);

const ttsCache = new Map<string, string>();
const inFlightTts = new Map<string, Promise<string>>();
const MAX_TTS_CACHE = 400;
const TTS_DISK_CACHE_DIR = '/tmp/qazaqpath-tts-cache';

const PIPER_BASE_DIR = '/tmp/qazaqpath-piper-kk';
const PIPER_MODEL_DIR = path.join(PIPER_BASE_DIR, 'vits-piper-kk_KZ-raya-x_low');
const PIPER_MODEL_URL =
  'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-kk_KZ-raya-x_low.tar.bz2';

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

type OfflineTtsInstance = InstanceType<typeof sherpa_onnx.OfflineTts>;
let localTtsInstance: OfflineTtsInstance | null = null;
let localTtsInitPromise: Promise<OfflineTtsInstance> | null = null;
let localTtsDisabledUntil = 0;

function hasValidPiperModelFiles(): boolean {
  const onnxPath = path.join(PIPER_MODEL_DIR, 'kk_KZ-raya-x_low.onnx');
  const tokensPath = path.join(PIPER_MODEL_DIR, 'tokens.txt');
  const dataDir = path.join(PIPER_MODEL_DIR, 'espeak-ng-data');
  try {
    return (
      fsSync.existsSync(onnxPath) &&
      fsSync.statSync(onnxPath).size > 1_000_000 &&
      fsSync.existsSync(tokensPath) &&
      fsSync.existsSync(dataDir)
    );
  } catch {
    return false;
  }
}

async function extractTarBz2PureNode(archiveBuffer: Buffer, destDir: string): Promise<void> {
  const resolvedDest = path.resolve(destDir);
  const extract = tar.extract();

  extract.on('entry', (header, stream, next) => {
    const cleanName = String(header.name || '').replace(/^(\.\/)+/, '');
    const targetPath = path.resolve(resolvedDest, cleanName);

    if (!cleanName || (targetPath !== resolvedDest && !targetPath.startsWith(resolvedDest + path.sep))) {
      stream.resume();
      next();
      return;
    }

    if (header.type === 'directory') {
      fs.mkdir(targetPath, { recursive: true })
        .then(() => {
          stream.resume();
          next();
        })
        .catch((err) => {
          stream.resume();
          next(err instanceof Error ? err : new Error(String(err)));
        });
      return;
    }

    if (header.type === 'file') {
      fs.mkdir(path.dirname(targetPath), { recursive: true })
        .then(() => {
          const out = fsSync.createWriteStream(targetPath);
          stream.pipe(out);
          out.on('finish', () => next());
          out.on('error', (err) => next(err));
        })
        .catch((err) => {
          stream.resume();
          next(err instanceof Error ? err : new Error(String(err)));
        });
      return;
    }

    stream.resume();
    next();
  });

  await pipeline(Readable.from(archiveBuffer), bz2(), extract);
}

async function ensurePiperKazakhModel(): Promise<void> {
  if (hasValidPiperModelFiles()) {
    return;
  }

  await fs.mkdir(PIPER_BASE_DIR, { recursive: true });
  const resp = await fetch(PIPER_MODEL_URL, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch Kazakh voice model (HTTP ${resp.status})`);
  }
  const archiveBuffer = Buffer.from(await resp.arrayBuffer());

  try {
    await extractTarBz2PureNode(archiveBuffer, PIPER_BASE_DIR);
  } catch (pureErr) {
    const archivePath = path.join(PIPER_BASE_DIR, 'model.tar.bz2');
    try {
      await fs.writeFile(archivePath, archiveBuffer);
      await execFileAsync('python3', [
        '-c',
        'import sys, tarfile\nwith tarfile.open(sys.argv[1], "r:bz2") as tf:\n  tf.extractall(sys.argv[2])\n',
        archivePath,
        PIPER_BASE_DIR,
      ]);
    } catch {
      throw pureErr;
    } finally {
      await fs.rm(archivePath, { force: true }).catch(() => {});
    }
  }

  if (!hasValidPiperModelFiles()) {
    throw new Error('Kazakh Piper model files missing after extraction');
  }
}

async function getLocalKazakhTts(): Promise<OfflineTtsInstance> {
  if (localTtsInstance) return localTtsInstance;
  if (!localTtsInitPromise) {
    localTtsInitPromise = (async () => {
      await ensurePiperKazakhModel();
      const instance = new sherpa_onnx.OfflineTts({
        model: {
          vits: {
            model: path.join(PIPER_MODEL_DIR, 'kk_KZ-raya-x_low.onnx'),
            tokens: path.join(PIPER_MODEL_DIR, 'tokens.txt'),
            dataDir: path.join(PIPER_MODEL_DIR, 'espeak-ng-data'),
          },
          numThreads: 2,
          debug: 0,
        },
      });
      localTtsInstance = instance;
      localTtsDisabledUntil = 0;
      return instance;
    })().catch((err) => {
      localTtsInitPromise = null;
      localTtsDisabledUntil = Date.now() + 5 * 60_000;
      throw err;
    });
  }
  return localTtsInitPromise;
}

async function synthesizeWithGeminiTts(text: string, slow: boolean, voice: string): Promise<string> {
  if (!audioAi) {
    throw new Error('Gemini TTS unavailable (API key not configured)');
  }
  const voiceName = ALLOWED_TTS_VOICES.has(voice) ? voice : 'Kore';
  const style = slow
    ? 'Slow, super clear, carefully articulated native Kazakh pronunciation for language learners.'
    : 'Clear, natural native Kazakh pronunciation in standard modern Kazakh.';

  // Gemini 3.8 TTS requires v1beta Interactions API with response_format: { type: "audio" }
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          voice: voiceName,
        },
      ],
    },
    store: false,
  });

  const base64Audio = interaction.output_audio?.data;
  if (!base64Audio) {
    throw new Error('Empty Gemini TTS audio generated');
  }
  return base64Audio;
}

function float32ToWavBase64(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
  buffer.writeUInt16LE(1, 20); // AudioFormat (PCM = 1)
  buffer.writeUInt16LE(1, 22); // NumChannels (Mono = 1)
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate
  buffer.writeUInt16LE(2, 32); // BlockAlign
  buffer.writeUInt16LE(16, 34); // BitsPerSample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    buffer.writeInt16LE(int16, 44 + i * 2);
  }

  return buffer.toString('base64');
}

function getTtsDiskPath(cacheKey: string): string {
  const hash = crypto.createHash('sha256').update(cacheKey).digest('hex');
  return path.join(TTS_DISK_CACHE_DIR, `${hash}.b64`);
}

function parseGeminiError(err: unknown): {
  status: number;
  isQuota: boolean;
  isAuth: boolean;
} {
  const errObj = err as { status?: number; message?: string } | null;
  const msg = String(errObj?.message || err || '');
  const statusCode = typeof errObj?.status === 'number' ? errObj.status : 0;
  const isQuota =
    statusCode === 429 ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota');
  const isAuth =
    statusCode === 403 ||
    statusCode === 401 ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID');
  return {
    status: isQuota ? 429 : isAuth ? 403 : 502,
    isQuota,
    isAuth,
  };
}

const ADMIN_EMAIL_LOWER = 'idanishsadiq@gmail.com';
let cachedFirebaseProjectId = '';

function getFirebaseProjectId(): string {
  if (cachedFirebaseProjectId) return cachedFirebaseProjectId;
  try {
    const configPath = path.join(__dirname, 'firebase-applet-config.json');
    const raw = fsSync.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    if (typeof parsed.projectId === 'string' && parsed.projectId && parsed.projectId !== 'remixed-project-id') {
      cachedFirebaseProjectId = parsed.projectId;
    }
  } catch {
    // Ignore missing config fallback
  }
  return cachedFirebaseProjectId;
}

function getFirebaseAdminAuthClient() {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error('Firebase projectId is not configured.');
  }
  const firebaseApp = getApps().length ? getApp() : initializeApp({ projectId });
  return getAdminAuth(firebaseApp);
}

async function verifyAdminRequest(req: Request): Promise<{ ok: true; email: string } | { ok: false; status: number; message: string }> {
  const authHeader = req.headers.authorization;
  const token = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { ok: false, status: 401, message: 'Admin authentication token is required.' };
  }
  try {
    const decoded = await getFirebaseAdminAuthClient().verifyIdToken(token);
    const email = (decoded.email || '').trim().toLowerCase();
    if (email !== ADMIN_EMAIL_LOWER || decoded.email_verified !== true) {
      return { ok: false, status: 403, message: 'Only the verified Qazaqsha administrator may use AI Studio generation.' };
    }
    return { ok: true, email };
  } catch {
    return { ok: false, status: 401, message: 'Invalid or expired admin session token. Please sign in again.' };
  }
}

const SOCIAL_STUDIO_THEMES = [
  'heritage_editorial',
  'minimalist_academic',
  'modern_typography',
  'cultural_storytelling',
  'bold_vocabulary',
  'interactive_quiz',
  'dark_premium',
  'ivory_educational',
  'cinematic_photography',
  'kazakh_geometry',
] as const;

const VARIATION_PROMPTS: Record<string, string> = {
  generate: 'Create a complete, high-craft original social media educational campaign package on this topic.',
  regenerate: 'Create a completely fresh angle, new hook, new Kazakh examples, and different visual theme for this topic.',
  improve_design: 'Significantly elevate visual hierarchy, choose a refined designTheme, sharpen typography pacing, and tighten visual cues.',
  more_engaging: 'Make the hook punchier, add stronger curiosity gaps, livelier everyday Kazakh examples, and higher-engagement comments CTA.',
  more_educational: 'Deepen linguistic clarity: add syllable pronunciation notes, vowel-harmony or grammar insight, and practical learner takeaways.',
  shorter: 'Make every slide headline, body copy, Reel narration, and caption crisp, concise, and fast-reading while keeping full Kazakh accuracy.',
  more_sophisticated: 'Elevate the tone to cultured museum/editorial Qazaqsha prestige with nuanced cultural context and refined English prose.',
  change_visual_style: 'Pick a notably different designTheme from the current one and adapt slide pacing and visual direction to match it.',
  another_variation: 'Keep the core teaching topic, but produce an alternative framing, different examples, and new Story/Quiz angles.',
};

const BASE_OAUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_OAUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

async function startServer() {
  const app = express();
  // Nginx terminates TLS in AI Studio and forwards X-Forwarded-Proto: https.
  // Trust proxy is mandatory so Secure + SameSite=None cookies persist inside the iframe.
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(ai),
      instagramConfigured: isInstagramOAuthConfigured(),
    });
  });

  app.get('/api/tts/status', (_req: Request, res: Response) => {
    res.json({
      localPiperReady: Boolean(localTtsInstance),
      localPiperFilesPresent: hasValidPiperModelFiles(),
      geminiTtsConfigured: Boolean(audioAi),
      openAiTtsConfigured: isOpenAiConfigured(),
      cacheEntries: ttsCache.size,
    });
  });

  // AI Lab endpoints (decision scoring, document analysis, semantic search, Google Search grounding)
  app.use('/api/ai', aiLabRouter);

  // Instagram Business / Creator OAuth 2.0 routes (admin-gated initiation, status, sync, logout)
  app.get('/api/auth/url', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!isInstagramOAuthConfigured()) {
      res.status(400).json({
        error: 'INSTAGRAM_OAUTH_NOT_CONFIGURED',
        callbackUrl: getRedirectUri('/auth/callback'),
        message:
          'Add INSTAGRAM_CLIENT_ID and INSTAGRAM_CLIENT_SECRET in AI Studio Settings > Secrets to connect your Instagram Business account.',
      });
      return;
    }

    const requestedProvider: InstagramOAuthProvider =
      req.query['provider'] === 'facebook' ? 'facebook' : 'instagram';

    const { state, nonce } = createOAuthState(requestedProvider);
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_OAUTH_COOKIE_OPTIONS,
      maxAge: 10 * 60 * 1000,
    });

    res.json({
      url: buildInstagramAuthorizeUrl(state, requestedProvider),
      provider: requestedProvider,
      callbackUrl: getRedirectUri('/auth/callback'),
    });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req: Request, res: Response) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const errorDescription =
      typeof req.query['error_description'] === 'string' ? req.query['error_description'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_OAUTH_COOKIE_OPTIONS);

    const stateCheck = consumeOAuthState(state, stateNonce);
    if (error || !code || !stateCheck.valid) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, errorDescription || error || 'Invalid or expired OAuth state.'));
      return;
    }

    if (!isInstagramOAuthConfigured()) {
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Instagram OAuth credentials are not configured on the server.'));
      return;
    }

    try {
      const { authProvider, accessToken, account, expiresInSec } =
        await exchangeCodeForInstagramSession(code, stateCheck.provider);
      const sessionId = crypto.randomBytes(32).toString('hex');
      saveInstagramSession(sessionId, authProvider, accessToken, account, expiresInSec);

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_OAUTH_COOKIE_OPTIONS,
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('[Instagram OAuth] Callback error:', err);
      const msg = err instanceof Error ? err.message : 'Instagram token exchange failed';
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, msg));
    }
  });

  app.get('/api/auth/status', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getInstagramSession(sid);
    res.json({
      connected: Boolean(session),
      configured: isInstagramOAuthConfigured(),
      callbackUrl: getRedirectUri('/auth/callback'),
      account: session ? session.account : null,
    });
  });

  app.post('/api/instagram/sync', async (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'FORBIDDEN_ORIGIN', message: 'Forbidden request origin.' });
      return;
    }
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const session = getInstagramSession(sid);
    if (!session) {
      res.status(401).json({
        error: 'INSTAGRAM_NOT_CONNECTED',
        message: 'Connect your Instagram Business account before syncing insights.',
      });
      return;
    }

    try {
      const payload = await fetchLiveInstagramAnalytics(session);
      res.json(payload);
    } catch (err) {
      console.error('[Instagram Sync] Error:', err);
      res.status(500).json({
        error: 'INSTAGRAM_SYNC_FAILED',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to fetch Instagram insights right now. Reconnect if permissions expired.',
      });
    }
  });

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'FORBIDDEN_ORIGIN', message: 'Forbidden request origin.' });
      return;
    }
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    deleteInstagramSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_OAUTH_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    if (!ai && !isOpenAiConfigured()) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          'The AI Tutor requires a configured Gemini or OpenAI API key on the server. All courses, alphabet, vocabulary, grammar, dialogues, and spaced repetition continue to work normally.',
      });
      return;
    }

    const body = req.body as {
      messages?: unknown;
      mode?: unknown;
      level?: unknown;
      scenario?: unknown;
      correctMode?: unknown;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Please enter a message.' });
      return;
    }

    const sanitizedMessages: TutorMessageInput[] = body.messages
      .slice(-14)
      .filter(
        (m): m is { role: unknown; content: unknown } =>
          typeof m === 'object' && m !== null && 'content' in m
      )
      .map((m): TutorMessageInput => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content ?? '').slice(0, 2000).trim(),
      }))
      .filter((m) => m.content.length > 0);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Message cannot be empty.' });
      return;
    }

    const modeKey = typeof body.mode === 'string' && body.mode in MODE_INSTRUCTIONS ? body.mode : 'beginner';
    const level = typeof body.level === 'string' && ALLOWED_LEVELS.has(body.level) ? body.level : 'A1';
    const scenario = typeof body.scenario === 'string' ? body.scenario.slice(0, 140).trim() : '';
    const correctMode = Boolean(body.correctMode);

    const systemInstruction = [
      CORE_SYSTEM_PROMPT,
      `Learner current level: ${level}. Adapt vocabulary and grammar complexity accordingly.`,
      MODE_INSTRUCTIONS[modeKey],
      scenario ? `Active real-life simulation scenario: ${scenario}.` : '',
      correctMode
        ? 'The learner enabled strict correction mode. Apply the 5-part correction format to their Kazakh input.'
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      if (ai) {
        let lastModelErr: unknown;
        for (const candidateModel of TEXT_MODEL_CANDIDATES) {
          try {
            const response = await ai.models.generateContent({
              model: candidateModel,
              contents: sanitizedMessages.map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
              config: {
                systemInstruction,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });

            res.json({
              reply: response.text || 'I could not generate a response right now. Please try again.',
            });
            return;
          } catch (modelErr) {
            lastModelErr = modelErr;
            const parsedModel = parseGeminiError(modelErr);
            if (parsedModel.isAuth) break;
          }
        }
        throw lastModelErr || new Error('GEMINI_ALL_MODELS_FAILED');
      }
      throw new Error('GEMINI_NOT_CONFIGURED');
    } catch (err) {
      if (isOpenAiConfigured()) {
        try {
          const openAiReply = await runOpenAiChatCompletion({
            systemInstruction,
            messages: sanitizedMessages,
          });
          res.json({ reply: openAiReply });
          return;
        } catch (openAiErr) {
          console.warn('[Tutor] OpenAI fallback failed:', openAiErr instanceof Error ? openAiErr.message : 'error');
        }
      }
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        console.warn('[Tutor] Gemini quota exceeded (429)');
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message:
            'Daily AI Tutor quota reached for the current free-tier API key. Upgrade to a billing-enabled key in Settings > Secrets to increase your quota.',
        });
        return;
      }
      if (parsed.isAuth) {
        console.warn('[Tutor] Gemini authentication error (403)');
        res.status(403).json({
          error: 'API_KEY_INVALID',
          message: 'Please check your Gemini API key in Settings > Secrets.',
        });
        return;
      }
      console.warn('[Tutor] Request failed:', parsed.status);
      res.status(502).json({
        error: 'AI_REQUEST_FAILED',
        message: 'Could not reach the AI Tutor service right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/pronunciation-feedback', async (req: Request, res: Response) => {
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          'AI audio feedback is unavailable because the server Gemini key is not configured. Your local microphone recording and replay still work.',
      });
      return;
    }

    const body = req.body as {
      audioBase64?: unknown;
      mimeType?: unknown;
      targetKazakh?: unknown;
      targetEnglish?: unknown;
      syllables?: unknown;
    };

    const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64 : '';
    const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
    const targetKazakh = typeof body?.targetKazakh === 'string' ? body.targetKazakh.slice(0, 200).trim() : '';
    const targetEnglish = typeof body?.targetEnglish === 'string' ? body.targetEnglish.slice(0, 200).trim() : '';
    const syllables = typeof body?.syllables === 'string' ? body.syllables.slice(0, 200).trim() : '';

    if (!audioBase64 || !targetKazakh || audioBase64.length > 8_000_000) {
      res.status(400).json({
        error: 'INVALID_AUDIO',
        message: 'Please record a short audio clip first.',
      });
      return;
    }

    const prompt = `
The learner explicitly consented to send this temporary short voice clip for Kazakh pronunciation coaching.
Target Kazakh phrase: "${targetKazakh}"
English meaning: "${targetEnglish}"
Syllable breakdown: "${syllables}"

Listen to the audio carefully and respond in clear, encouraging English with these 4 short sections:
1. Understood or unclear: State clearly whether the spoken Kazakh phrase was recognizable (never invent fake numerical accuracy percentages).
2. Sounds to practice: Point out specific Kazakh consonants or vowels (such as қ, ғ, ө, ү, ұ, ә, ң, і, һ) if any need attention.
3. Syllable clarity: Note which syllables sounded clear or rushed/unclear.
4. How to improve: Give 1–2 concrete tongue, lip, or mouth placement tips.
`.trim();

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        feedback: response.text || 'Could not evaluate audio clearly. Try speaking closer to the microphone.',
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        console.warn('[Pronunciation] Gemini quota exceeded (429)');
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message:
            'Daily AI pronunciation feedback quota reached for the current free-tier API key. Local recording and replay still work.',
        });
        return;
      }
      console.warn('[Pronunciation] Request failed:', parsed.status);
      res.status(502).json({
        error: 'AI_AUDIO_FAILED',
        message: 'Could not evaluate the recording with AI right now. Local replay still works.',
      });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const body = req.body as {
      text?: unknown;
      slow?: unknown;
      voice?: unknown;
    };

    const rawText = typeof body?.text === 'string' ? body.text : '';
    const text = rawText.replace(/[*_`#|>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
    const slow = Boolean(body?.slow);
    const voice =
      typeof body?.voice === 'string' && ALLOWED_TTS_VOICES.has(body.voice) ? body.voice : 'Kore';

    if (!text) {
      res.status(400).json({ error: 'INVALID_TEXT', message: 'Text is required for speech.' });
      return;
    }

    const piperCacheKey = `piper-v1:${slow ? 'slow' : 'normal'}:${text}`;
    const geminiCacheKey = `gemini-tts-v1:${slow ? 'slow' : 'normal'}:${voice}:${text}`;
    const openAiCacheKey = `openai-tts-v1:${slow ? 'slow' : 'normal'}:${voice}:${text}`;

    const tryReadCached = async (key: string): Promise<string | null> => {
      const mem = ttsCache.get(key);
      if (mem) return mem;
      try {
        const disk = await fs.readFile(getTtsDiskPath(key), 'utf8');
        if (disk) {
          if (ttsCache.size >= MAX_TTS_CACHE) {
            const oldestKey = ttsCache.keys().next().value;
            if (oldestKey) ttsCache.delete(oldestKey);
          }
          ttsCache.set(key, disk);
          return disk;
        }
      } catch {
        // Cache miss on disk
      }
      return null;
    };

    const saveCache = (key: string, audioBase64: string) => {
      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(key, audioBase64);
      fs.mkdir(TTS_DISK_CACHE_DIR, { recursive: true })
        .then(() => fs.writeFile(getTtsDiskPath(key), audioBase64, 'utf8'))
        .catch(() => {});
    };

    const cachedAudio =
      (await tryReadCached(piperCacheKey)) ||
      (await tryReadCached(geminiCacheKey)) ||
      (await tryReadCached(openAiCacheKey));
    if (cachedAudio) {
      res.json({ audioBase64: cachedAudio, mimeType: 'audio/wav', cached: true });
      return;
    }

    const synthesizeLocalWithBound = async (): Promise<string> => {
      if (Date.now() < localTtsDisabledUntil) {
        throw new Error('Local Piper TTS temporarily disabled after init failure');
      }

      const initPromise = getLocalKazakhTts();
      const tts =
        localTtsInstance ||
        (ttsAi
          ? await Promise.race([
              initPromise,
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Local Piper init timed out')), 4500)
              ),
            ])
          : await initPromise);

      const generated = tts.generate({
        text,
        sid: 0,
        speed: slow ? 0.72 : 1.0,
      });
      if (!generated?.samples?.length) {
        throw new Error('Empty audio generated');
      }
      return float32ToWavBase64(generated.samples, generated.sampleRate || 16000);
    };

    const synthesizeResilient = async (): Promise<{ audioBase64: string; cacheKey: string }> => {
      try {
        const localAudio = await synthesizeLocalWithBound();
        return { audioBase64: localAudio, cacheKey: piperCacheKey };
      } catch (localErr) {
        const localMsg = localErr instanceof Error ? localErr.message : String(localErr);
        console.warn('[TTS] Local synthesis unavailable, trying cloud TTS fallback:', localMsg);
        if (ttsAi) {
          try {
            const geminiAudio = await synthesizeWithGeminiTts(text, slow, voice);
            return { audioBase64: geminiAudio, cacheKey: geminiCacheKey };
          } catch (geminiErr) {
            if (isOpenAiConfigured()) {
              console.warn('[TTS] Gemini TTS unavailable, trying OpenAI WAV fallback');
              const openAiAudio = await synthesizeWithOpenAiTts(text, slow, voice);
              return { audioBase64: openAiAudio, cacheKey: openAiCacheKey };
            }
            throw geminiErr;
          }
        }
        if (isOpenAiConfigured()) {
          const openAiAudio = await synthesizeWithOpenAiTts(text, slow, voice);
          return { audioBase64: openAiAudio, cacheKey: openAiCacheKey };
        }
        throw localErr;
      }
    };

    const dedupeKey = `${slow ? 'slow' : 'normal'}:${voice}:${text}`;
    try {
      let pending = inFlightTts.get(dedupeKey);
      if (!pending) {
        pending = synthesizeResilient()
          .then(({ audioBase64, cacheKey }) => {
            saveCache(cacheKey, audioBase64);
            return audioBase64;
          })
          .finally(() => {
            inFlightTts.delete(dedupeKey);
          });
        inFlightTts.set(dedupeKey, pending);
      }

      const base64Audio = await pending;
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        console.warn('[TTS] Gemini TTS quota exceeded (429)');
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message: 'Kazakh voice service is momentarily busy. Please click Listen again in a moment.',
        });
        return;
      }
      console.warn('[TTS] All synthesis providers failed:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'TTS_FAILED',
        message: 'Could not synthesize Kazakh audio right now. Please click Listen again.',
      });
    }
  });

  app.post('/api/transcribe', async (req: Request, res: Response) => {
    if (!audioAi) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Voice transcription requires a configured Gemini API key on the server.',
      });
      return;
    }

    const body = req.body as {
      audioBase64?: unknown;
      mimeType?: unknown;
    };

    const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64 : '';
    const rawMime =
      typeof body?.mimeType === 'string'
        ? body.mimeType.split(';')[0].trim().toLowerCase()
        : 'audio/webm';
    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

    if (!audioBase64 || audioBase64.length > 8_000_000) {
      res.status(400).json({
        error: 'INVALID_AUDIO',
        message: 'Please record a short voice message first.',
      });
      return;
    }

    try {
      // gemini-3.5-transcribe requires v1beta Interactions API
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transcribe the spoken words accurately. Use standard Kazakh Cyrillic when the speaker speaks Kazakh, and English when the speaker speaks English. Return only the transcribed text.',
          },
        ],
        store: false,
      });
      res.json({ transcript: (interaction.output_text || '').trim() });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        console.warn('[Transcribe] Gemini quota exceeded (429)');
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message:
            'Daily voice transcription quota reached for the current free-tier API key. Upgrade to a billing-enabled key in Settings > Secrets.',
        });
        return;
      }
      console.warn('[Transcribe] Request failed:', parsed.status);
      res.status(502).json({
        error: 'TRANSCRIBE_FAILED',
        message: 'Could not transcribe voice input right now.',
      });
    }
  });

  app.post('/api/social-studio/generate', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'AI generation requires a configured Gemini API key on the server.',
      });
      return;
    }

    const body = req.body as {
      topic?: unknown;
      variationAction?: unknown;
      currentDirection?: unknown;
      currentDraft?: unknown;
      campaignFocus?: unknown;
      cefrLevel?: unknown;
    };

    const topic = typeof body?.topic === 'string' ? body.topic.trim().slice(0, 400) : '';
    if (!topic) {
      res.status(400).json({
        error: 'INVALID_TOPIC',
        message: 'Please enter a Kazakh language or culture topic first.',
      });
      return;
    }

    const rawAction = typeof body?.variationAction === 'string' ? body.variationAction : 'generate';
    const variationAction = rawAction in VARIATION_PROMPTS ? rawAction : 'generate';
    const currentDirection =
      typeof body?.currentDirection === 'string' &&
      SOCIAL_STUDIO_THEMES.includes(body.currentDirection as (typeof SOCIAL_STUDIO_THEMES)[number])
        ? body.currentDirection
        : '';

    const VALID_CAMPAIGN_FOCUSES: Record<string, string> = {
      carousel: 'Educational Carousel Series (prioritize crisp swipeable visual teaching slides)',
      guess_story: 'Interactive Story Game & Quiz Series (prioritize Poll/Quiz Story stickers & visual trivia)',
      grammar_spotlight: 'Kazakh Grammar & Vowel Harmony Breakdown (prioritize clear structure & contrast examples)',
      spoken_reel: 'Spoken Everyday Dialogue Reel (prioritize natural spoken Kazakh scenes & rhythmic pronunciation)',
    };
    const campaignFocusDesc =
      typeof body?.campaignFocus === 'string' && body.campaignFocus in VALID_CAMPAIGN_FOCUSES
        ? VALID_CAMPAIGN_FOCUSES[body.campaignFocus]
        : '';
    const VALID_CEFR_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);
    const cefrLevel =
      typeof body?.cefrLevel === 'string' && VALID_CEFR_LEVELS.has(body.cefrLevel.toUpperCase())
        ? body.cefrLevel.toUpperCase()
        : '';

    const draftObj =
      typeof body?.currentDraft === 'object' && body.currentDraft !== null
        ? (body.currentDraft as { title?: unknown; hook?: unknown; caption?: unknown; slidesSummary?: unknown })
        : null;
    const draftContext = draftObj
      ? [
          typeof draftObj.title === 'string' ? `Existing title: ${draftObj.title.slice(0, 180)}` : '',
          typeof draftObj.hook === 'string' ? `Existing hook: ${draftObj.hook.slice(0, 240)}` : '',
          typeof draftObj.slidesSummary === 'string'
            ? `Existing slide summary: ${draftObj.slidesSummary.slice(0, 500)}`
            : '',
          typeof draftObj.caption === 'string' ? `Existing caption excerpt: ${draftObj.caption.slice(0, 400)}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

    const studioSystemPrompt = `
You are the Creative Director and Senior Kazakh Linguist for Qazaqsha (website: https://qazaqsha.ai.studio/).

BRAND & SPELLING RULES (STRICT):
1. Official brand name spelling: Qazaqsha (ONLY uppercase Q, all other letters lowercase — never write QAZAQSHA, qazaqsha, or QazaqPath).
2. Aesthetic identity: refined academic heritage editorial — Forest Green (#173F35), Heritage Gold (#9B7845), Ivory (#F5F5F0), White (#FFFFFF).
3. Use authentic, standard modern Kazakh as used in Kazakhstan in Kazakh Cyrillic (ә, ғ, қ, ң, ө, ұ, ү, һ, і) with accurate learner Latin phonetic guides. NEVER mix Russian words into Kazakh examples.
4. NEVER fabricate fake Instagram engagement stats or follower counts.
5. Whenever switching visual direction away from "${currentDirection || 'none'}", choose a distinct theme from: ${SOCIAL_STUDIO_THEMES.join(', ')}.

DELIVERABLE REQUIREMENTS:
- Produce a complete, cohesive social media campaign centered on the user's topic:
  1. 7-slide educational Instagram Carousel covering: (1) Opening hook, (2) Topic introduction, (3) Main educational breakdown, (4) Real-world examples & explanations, (5) Visual/spoken demonstration tip, (6) Key summary takeaway, (7) Engaging follow/save/try-on-Qazaqsha CTA.
  2. 5-frame Instagram Story series (1080x1920) including at least 2 interactive sticker frames (Poll / Quiz / Question / Slider / Add Yours).
  3. 1 focused Interactive Instagram Poll (with sticker prompt and options).
  4. 1 Interactive Quiz (question, 4 options, correctIndex 0-3, clear linguistic explanation, CEFR difficulty, Kazakh phrase focus).
  5. 30-second Instagram Reel script & 4-5 scene storyboard (9:16 vertical, visual cues, on-screen Kazakh text, transliteration, English subtitles, voiceover script, transitions).
  6. Instagram Caption + 3 Caption Variations + Bilingual EN/KZ explanation note + Curated Hashtags + CTA + Accessibility Alt Text + Linguistic QC review notes.
`.trim();

    const userPrompt = [
      `Topic: "${topic}"`,
      campaignFocusDesc ? `Primary Campaign Focus: ${campaignFocusDesc}` : '',
      cefrLevel ? `Target Learner CEFR Level: ${cefrLevel}` : '',
      `Directive: ${VARIATION_PROMPTS[variationAction]}`,
      currentDirection && variationAction === 'change_visual_style'
        ? `Avoid repeating designTheme "${currentDirection}"; choose a fresh contrasting theme.`
        : '',
      draftContext ? `Reference existing draft to refine:\n${draftContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        pillar: { type: Type.STRING },
        bestTime: { type: Type.STRING },
        designTheme: {
          type: Type.STRING,
          enum: [...SOCIAL_STUDIO_THEMES],
        },
        hook: { type: Type.STRING },
        slides: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              kazakh: { type: Type.STRING },
              translit: { type: Type.STRING },
              english: { type: Type.STRING },
              body: { type: Type.STRING },
              role: { type: Type.STRING },
            },
            required: ['headline', 'kazakh', 'translit', 'english', 'body', 'role'],
          },
        },
        stories: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              kazakh: { type: Type.STRING },
              translit: { type: Type.STRING },
              english: { type: Type.STRING },
              body: { type: Type.STRING },
              stickerType: {
                type: Type.STRING,
                enum: ['none', 'poll', 'quiz', 'question', 'slider', 'add_yours'],
              },
              stickerPrompt: { type: Type.STRING },
              stickerOptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctOptionIndex: { type: Type.INTEGER },
            },
            required: ['title', 'kazakh', 'translit', 'english', 'body', 'stickerType', 'stickerPrompt', 'stickerOptions', 'correctOptionIndex'],
          },
        },
        poll: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            stickerNote: { type: Type.STRING },
          },
          required: ['question', 'options', 'stickerNote'],
        },
        quiz: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            kazakhFocus: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
            difficulty: { type: Type.STRING, enum: ['A1', 'A2', 'B1', 'B2', 'C1'] },
            category: { type: Type.STRING },
          },
          required: ['question', 'kazakhFocus', 'options', 'correctIndex', 'explanation', 'difficulty', 'category'],
        },
        reelScript: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            durationSec: { type: Type.INTEGER },
            hook: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  durationSec: { type: Type.INTEGER },
                  visualCue: { type: Type.STRING },
                  onScreenKazakh: { type: Type.STRING },
                  translit: { type: Type.STRING },
                  subtitleEn: { type: Type.STRING },
                  voiceoverText: { type: Type.STRING },
                  transition: { type: Type.STRING, enum: ['cut', 'slide', 'fade', 'zoom'] },
                },
                required: [
                  'title',
                  'durationSec',
                  'visualCue',
                  'onScreenKazakh',
                  'translit',
                  'subtitleEn',
                  'voiceoverText',
                  'transition',
                ],
              },
            },
          },
          required: ['title', 'category', 'durationSec', 'hook', 'scenes'],
        },
        caption: { type: Type.STRING },
        bilingualNote: { type: Type.STRING },
        hashtags: { type: Type.STRING },
        cta: { type: Type.STRING },
        captionVariations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        suggestedVisuals: { type: Type.STRING },
        altText: { type: Type.STRING },
        linguisticNotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'title',
        'pillar',
        'bestTime',
        'designTheme',
        'hook',
        'slides',
        'stories',
        'poll',
        'quiz',
        'reelScript',
        'caption',
        'bilingualNote',
        'hashtags',
        'cta',
        'captionVariations',
        'suggestedVisuals',
        'altText',
        'linguisticNotes',
      ],
    };

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        config: {
          systemInstruction: studioSystemPrompt,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text || '').trim();
      const parsedJson = JSON.parse(rawText) as Record<string, unknown>;
      // Enforce official Qazaqsha spelling across returned JSON string values
      const normalizeSpelling = (val: unknown): unknown => {
        if (typeof val === 'string') {
          return val.replace(/\bQAZAQSHA\b/g, 'Qazaqsha').replace(/\bqazaqsha\b(?!\.ai\.studio|\.kz)/g, 'Qazaqsha');
        }
        if (Array.isArray(val)) return val.map(normalizeSpelling);
        if (typeof val === 'object' && val !== null) {
          const out: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(val)) {
            out[k] = normalizeSpelling(v);
          }
          return out;
        }
        return val;
      };

      res.json({
        generated: normalizeSpelling(parsedJson),
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message: 'Daily Gemini quota reached for the configured API key.',
        });
        return;
      }
      if (parsed.isAuth) {
        res.status(403).json({
          error: 'API_KEY_INVALID',
          message: 'Please verify your server Gemini API key.',
        });
        return;
      }
      console.warn('[Social Studio AI] Generation failed:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'SOCIAL_AI_FAILED',
        message: 'Could not generate the campaign package right now. Please try again.',
      });
    }
  });

  // =========================================================================
  // QAZAQSHA CULTURAL CALENDAR & CELEBRATION STUDIO ENDPOINTS (ADMIN ONLY)
  // Visual artwork is 100% local 4:5 SVG vector generation (no paid image API).
  // =========================================================================

  const culturalResearchCache = new Map<string, { ts: number; data: Record<string, unknown> }>();
  const culturalCarouselCache = new Map<string, { ts: number; data: Record<string, unknown> }>();
  const CACHE_TTL_MS = 30 * 60 * 1000;

  const setBoundedCache = (
    cache: Map<string, { ts: number; data: Record<string, unknown> }>,
    key: string,
    data: Record<string, unknown>,
    maxEntries = 100
  ) => {
    if (cache.size >= maxEntries) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.set(key, { ts: Date.now(), data });
  };

  type InteractionInput = NonNullable<Parameters<NonNullable<typeof ai>['interactions']['create']>[0]['input']>;

  const runGeminiInteractionResilient = async (params: {
    input: InteractionInput;
    system_instruction: string;
    tools?: Array<{ type: 'google_search' }>;
    response_format?: { type: 'text'; mime_type: 'application/json'; schema: Record<string, unknown> };
    generation_config?: { thinking_level: 'low' | 'medium' };
  }) => {
    if (!ai) {
      throw new Error('AI_NOT_CONFIGURED');
    }

    let lastErr: unknown;
    for (const candidateModel of TEXT_MODEL_CANDIDATES) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: candidateModel,
            input: params.input,
            system_instruction: params.system_instruction,
            ...(params.tools ? { tools: params.tools } : {}),
            ...(params.response_format ? { response_format: params.response_format } : {}),
            ...(params.generation_config ? { generation_config: params.generation_config } : {}),
            store: false,
          });
          return { interaction, modelUsed: candidateModel };
        } catch (err) {
          lastErr = err;
          const parsed = parseGeminiError(err);
          const status = parsed.status || 0;
          const isAuthFatal = status === 400 || status === 401 || status === 403;
          if (isAuthFatal) break; // Try next model candidate if 404/403, do not sleep retry 400/401/403
          if (status === 404) break; // Switch to fallback model immediately
          if (attempt < 2) {
            const backoffMs = 450 * Math.pow(2, attempt) + Math.floor(Math.random() * 180);
            await new Promise((r) => setTimeout(r, backoffMs));
          }
        }
      }
    }
    throw lastErr;
  };

  const extractJsonFromInteractionText = (raw: string): Record<string, unknown> => {
    const trimmed = raw.trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
    return JSON.parse(candidate) as Record<string, unknown>;
  };

  const normalizeQazaqshaBrandDeep = (val: unknown): unknown => {
    if (typeof val === 'string') {
      return val
        .replace(/\bQAZAQSHA\b/g, 'Qazaqsha')
        .replace(/\bqazaqsha\b(?!\.ai\.studio|\.kz)/g, 'Qazaqsha');
    }
    if (Array.isArray(val)) return val.map(normalizeQazaqshaBrandDeep);
    if (typeof val === 'object' && val !== null) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val)) {
        out[k] = normalizeQazaqshaBrandDeep(v);
      }
      return out;
    }
    return val;
  };

  const ALLOWED_VISION_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const PLACE_VISION_SCHEMA = {
    type: 'object',
    properties: {
      isGuessablePlace: {
        type: 'boolean',
        description:
          'True ONLY if the image visually depicts a recognizable real-world landmark, monument, architectural attraction, city square/skyline, archaeological site, mountain/canyon/lake, or distinctive geographical place. False for random objects, textures, abstract patterns, logos, UI screenshots, text cards, memes, plain food dishes, or unidentifiable scenery.',
      },
      isKazakhstanPlace: {
        type: 'boolean',
        description: 'True if the landmark or geographical place is located in Kazakhstan.',
      },
      confidence: {
        type: 'string',
        enum: ['high', 'medium', 'low'],
      },
      rejectionReason: {
        type: 'string',
        description:
          'Short plain-English explanation when isGuessablePlace is false or confidence is low.',
      },
      visualSummary: {
        type: 'string',
        description: 'Brief factual description of what is actually visible in the image.',
      },
      placeTitle: {
        type: 'string',
        description: 'Accurate real-world English name of the visible place (empty if not a recognizable place).',
      },
      kazakhName: {
        type: 'string',
        description: 'Authentic modern Kazakh Cyrillic name using proper letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І).',
      },
      translit: {
        type: 'string',
        description: 'Consistent learner Latin phonetic guide (e.g. "bay-teh-REK").',
      },
      category: {
        type: 'string',
        enum: ['Architecture', 'Geography', 'History', 'Cities', 'Infrastructure', 'Culture'],
      },
      region: {
        type: 'string',
        description: 'City and/or region label, e.g. "Astana · Left Bank" or "Almaty Region".',
      },
      cluePrompt: {
        type: 'string',
        description:
          'Engaging spoiler-free visual clue describing architectural shapes or terrain WITHOUT revealing the place or city name.',
      },
      revealFact: {
        type: 'string',
        description:
          'Concise educational cultural & Kazakh vocabulary note for the Answer Reveal slide.',
      },
      distractors: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Exactly 3 plausible wrong landmark options in format "English Name · Қазақша" distinct from placeTitle.',
      },
    },
    required: [
      'isGuessablePlace',
      'isKazakhstanPlace',
      'confidence',
      'rejectionReason',
      'visualSummary',
      'placeTitle',
      'kazakhName',
      'translit',
      'category',
      'region',
      'cluePrompt',
      'revealFact',
      'distractors',
    ],
  };

  app.post('/api/social-studio/inspect-places', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Gemini visual inspection requires a configured server GEMINI_API_KEY.',
      });
      return;
    }

    const body = req.body as { assets?: unknown };
    if (!Array.isArray(body?.assets) || body.assets.length === 0) {
      res.status(400).json({ error: 'INVALID_ASSETS', message: 'Provide at least one image asset to inspect.' });
      return;
    }

    const batch = body.assets
      .slice(0, 6)
      .filter(
        (a): a is { id: unknown; mimeType: unknown; base64Data: unknown } =>
          typeof a === 'object' && a !== null && 'id' in a && 'base64Data' in a
      )
      .map((a) => ({
        id: String(a.id).slice(0, 140),
        mimeType:
          typeof a.mimeType === 'string' && ALLOWED_VISION_MIMES.has(a.mimeType.toLowerCase())
            ? (a.mimeType.toLowerCase() as 'image/png' | 'image/jpeg' | 'image/webp')
            : ('image/jpeg' as const),
        base64Data: String(a.base64Data || '').replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').trim(),
      }))
      .filter((a) => a.id && a.base64Data.length > 32 && a.base64Data.length <= 2_600_000);

    if (batch.length === 0) {
      res.status(400).json({
        error: 'INVALID_IMAGES',
        message: 'No valid raster images were included for visual place recognition.',
      });
      return;
    }

    const visionSystemInstruction = `
You are a Kazakhstan geography & heritage visual curator for Qazaqsha.
CRITICAL TASK:
Examine ONLY the visual image pixels provided. Never invent a landmark if the image does not show one.
- Set isGuessablePlace = true ONLY when the image genuinely shows a recognizable real-world landmark, architectural monument, historic site, cityscape, mountain, canyon, or lake suitable for a "Guess the Place" Instagram trivia game.
- Set isGuessablePlace = false when the image shows abstract patterns, plain backgrounds, decorative ornaments, logos, app UI screenshots, random indoor objects, plain plates of food/drinks, memes, generic stock textures, or ambiguous close-ups where no landmark/place can be identified.
- When isGuessablePlace = true, identify the EXACT real-world place you visually see (for example Baiterek Tower in Astana, Charyn Canyon, Khan Shatyr, Kaindy Lake, Big Almaty Lake, Kolsai Lakes, Yasawi Mausoleum in Turkistan, Boszhira Cliffs, Kok-Tobe, Medeu, etc.) with authentic Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І), learner Latin pronunciation guide, spoiler-free visual cluePrompt (never mention the place or city name inside cluePrompt), revealFact, and 3 plausible wrong options.
- Always spell the brand as "Qazaqsha".
`.trim();

    try {
      const results = await Promise.all(
        batch.map(async (item) => {
          const { interaction } = await runGeminiInteractionResilient({
            system_instruction: visionSystemInstruction,
            input: [
              {
                type: 'image',
                mime_type: item.mimeType,
                data: item.base64Data,
              },
              {
                type: 'text',
                text: 'Inspect this visual asset carefully. Does it depict a real recognizable landmark or geographical place? If yes, identify the exact place strictly from what is visible in the image, write a spoiler-free visual clue, authentic Kazakh Cyrillic name, pronunciation guide, cultural reveal fact, and 3 plausible Kazakhstan place distractors. If it is not a recognizable place, set isGuessablePlace=false and explain why in rejectionReason.',
              },
            ],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: PLACE_VISION_SCHEMA,
            },
            generation_config: { thinking_level: 'low' },
          });

          const parsed = extractJsonFromInteractionText(interaction.output_text || '{}');
          const normalized = normalizeQazaqshaBrandDeep(parsed) as Record<string, unknown>;
          return {
            assetId: item.id,
            analysis: normalized,
          };
        })
      );

      res.json({ results });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      if (parsedErr.isQuota) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message: 'Gemini free-tier quota reached during visual scanning. Please try again shortly.',
        });
        return;
      }
      if (parsedErr.isAuth) {
        res.status(403).json({
          error: 'API_KEY_INVALID',
          message: 'Please check your server Gemini API key in Settings > Secrets.',
        });
        return;
      }
      console.warn('[Social Studio Vision] Place scan failed:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'VISION_SCAN_FAILED',
        message: 'Could not visually inspect the uploaded assets right now. Please try again.',
      });
    }
  });

  const ALLOWED_ASSET_FOLDERS = [
    'Brand Marks',
    'Kazakh Ornaments',
    'Kazakhstan Landmarks',
    'Kazakhstan Architecture',
    'Kazakhstan Cities',
    'Kazakhstan Cuisine',
    'Kazakhstan Infrastructure',
    'Monuments & History',
    'Culture & People',
    'Maps & Geography',
    'Editorial Backdrops',
    'Kazakh Alphabet Art',
    'Kazakh Phrase Badges',
    'Carousel & Story Frames',
    'CEFR & Certificates',
    'Custom Uploads',
  ] as const;

  const ASSET_ORGANIZE_SCHEMA = {
    type: 'object',
    properties: {
      suggestedName: {
        type: 'string',
        description:
          'Clean, descriptive 2-7 word English title naming EXACTLY what is visible in the image (e.g. "Baiterek Tower Sunset Silhouette", "Qazaqsha Gold Emblem Logo", "Kazakh Beshbarmak on Astau", "Oyu-Ornek Gold Divider", "Charyn Canyon Red Cliffs"). Never invent a filename or use words like IMG, Screenshot, or Untitled.',
      },
      assetCategory: {
        type: 'string',
        enum: ['logo', 'background', 'ornament', 'template', 'upload'],
        description:
          'logo = brand emblem/wordmark/seal/avatar icon; ornament = Kazakh decorative border/pattern/motif/divider; template = story/carousel frame, certificate, badge, phrase/alphabet graphic card; background = photo/scene/landscape/city/food/landmark/illustration usable as a backdrop; upload = miscellaneous/screenshot/other.',
      },
      suggestedFolder: {
        type: 'string',
        enum: [...ALLOWED_ASSET_FOLDERS],
        description: 'Best matching Brand Asset Library folder for what is visually depicted.',
      },
      notes: {
        type: 'string',
        description:
          'One concise sentence describing what is visible and how to use it in Qazaqsha Instagram posts or stories (max 180 chars).',
      },
      isGuessablePlace: {
        type: 'boolean',
        description:
          'True ONLY if the image visually depicts a recognizable real-world landmark, architectural attraction, monument, historic site, cityscape, mountain, canyon, or lake suitable for a Guess the Place trivia game.',
      },
      isKazakhstanPlace: {
        type: 'boolean',
        description: 'True if the recognized place is in Kazakhstan.',
      },
      confidence: {
        type: 'string',
        enum: ['high', 'medium', 'low'],
      },
      rejectionReason: {
        type: 'string',
        description: 'Short plain-English note when isGuessablePlace is false or confidence is low.',
      },
      placeTitle: {
        type: 'string',
        description: 'Accurate real-world English place name (empty string if not a recognizable place).',
      },
      kazakhName: {
        type: 'string',
        description: 'Authentic modern Kazakh Cyrillic place name (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І). Empty if not a place.',
      },
      translit: {
        type: 'string',
        description: 'Learner Latin pronunciation guide for the place (empty if not a place).',
      },
      placeCategory: {
        type: 'string',
        enum: ['Architecture', 'Geography', 'History', 'Cities', 'Infrastructure', 'Culture'],
      },
      region: {
        type: 'string',
        description: 'City or region of the place (e.g. "Astana", "Almaty Region"). Empty if not a place.',
      },
      cluePrompt: {
        type: 'string',
        description: 'Spoiler-free visual clue without mentioning the place or city name (empty if not a place).',
      },
      revealFact: {
        type: 'string',
        description: 'Concise cultural and Kazakh language reveal fact (empty if not a place).',
      },
      distractors: {
        type: 'array',
        items: { type: 'string' },
        description: 'Up to 3 plausible wrong landmark options in format "English Name · Қазақша" (empty array if not a place).',
      },
    },
    required: [
      'suggestedName',
      'assetCategory',
      'suggestedFolder',
      'notes',
      'isGuessablePlace',
      'isKazakhstanPlace',
      'confidence',
      'rejectionReason',
      'placeTitle',
      'kazakhName',
      'translit',
      'placeCategory',
      'region',
      'cluePrompt',
      'revealFact',
      'distractors',
    ],
  };

  app.post('/api/social-studio/categorize-assets', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai && !isOpenAiConfigured()) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Visual asset naming requires a configured server GEMINI_API_KEY or OPENAI_API_KEY.',
      });
      return;
    }

    const body = req.body as { assets?: unknown };
    if (!Array.isArray(body?.assets) || body.assets.length === 0) {
      res.status(400).json({ error: 'INVALID_ASSETS', message: 'Provide at least one image asset to name and categorize.' });
      return;
    }

    const batch = body.assets
      .slice(0, 4)
      .filter(
        (a): a is { id: unknown; mimeType: unknown; base64Data: unknown } =>
          typeof a === 'object' && a !== null && 'id' in a && 'base64Data' in a
      )
      .map((a) => ({
        id: String(a.id).slice(0, 140),
        mimeType:
          typeof a.mimeType === 'string' && ALLOWED_VISION_MIMES.has(a.mimeType.toLowerCase())
            ? (a.mimeType.toLowerCase() as 'image/png' | 'image/jpeg' | 'image/webp')
            : ('image/jpeg' as const),
        base64Data: String(a.base64Data || '').replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '').trim(),
      }))
      .filter((a) => a.id && a.base64Data.length > 32 && a.base64Data.length <= 2_600_000);

    if (batch.length === 0) {
      res.status(400).json({
        error: 'INVALID_IMAGES',
        message: 'No valid raster images were included for visual naming & categorization.',
      });
      return;
    }

    const organizeSystemInstruction = `
You are the Brand Asset Library curator for Qazaqsha (a premium Kazakh language learning platform).
Your job is to inspect ONLY the visual image pixels provided and accurately:
1. Give it a crisp, descriptive, editorial 2–7 word title (suggestedName) matching EXACTLY what is visible (do NOT output generic names like "Image", "Photo", "Download", "Generic Yurt", "Overview", "Set 2", or "Asset", and NEVER reuse codes like "00-overview-set2" or "Gemini_Generated_Image").
   - For real landmarks: use the authentic real-world name (e.g., "Baiterek Tower Golden Sphere", "Khan Shatyr Transparent Tent", "Charyn Canyon Red Cliffs").
   - For stylized illustrations or scenes: describe the mood & subject vividly (e.g., "Moonlit Steppe Yurt & Gathering", "Kazakh Baursak & Tea Table", "Traditional Dombra Player Portrait", "Qazaqsha Gold Emblem Logo", "Oyu-Ornek Floral Corner").
   - For overview grids, collages, or multi-icon/poster sheets: summarize the visual collection (e.g., "Kazakhstan Heritage Icons Overview", "Kazakh Landmark Poster Collection", "Brand Emblem & Motif Sheet").
2. Choose the exact assetCategory:
   - "logo" for brand marks, emblems, wordmarks, crests, app icons, seals
   - "ornament" for decorative Kazakh geometric patterns, borders, dividers, motifs, textile trims
   - "template" for Story/Carousel frames, certificates, CEFR badges, alphabet cards, phrase cards, designed infographic/quote slides
   - "background" for photos, illustrations, scenes, landscapes, landmarks, architecture, cities, food, tea, people, yurts, culture, maps, editorial backdrops
   - "upload" only for unrelated screenshots, memes, or misc images that fit nowhere else
3. Choose the single best suggestedFolder from the allowed enum:
   - Brand Marks (logos, seals, monograms)
   - Kazakh Ornaments (patterns, borders, motifs)
   - Kazakhstan Landmarks (natural wonders, famous monuments, lakes, canyons)
   - Kazakhstan Architecture (towers, mosques, cathedrals, modern buildings)
   - Kazakhstan Cities (Astana, Almaty, streetscapes, skylines, squares)
   - Kazakhstan Cuisine (beshbarmak, baursak, kumis, tea hospitality, dishes)
   - Kazakhstan Infrastructure (metro, bridges, railways, sports arenas)
   - Monuments & History (mausoleums, petroglyphs, ancient Silk Road sites)
   - Culture & People (yurts, steppe gatherings, dombra, eagle hunters, traditional attire, crafts, illustrations of Kazakh life)
   - Maps & Geography (maps, steppe panoramas, mountains, rivers, deserts)
   - Editorial Backdrops (abstract textures, gradients, minimal backgrounds)
   - Kazakh Alphabet Art (Cyrillic letters, pronunciation visuals)
   - Kazakh Phrase Badges (illustrated phrase stickers or badges)
   - Carousel & Story Frames (borders, frames, templates, slide layouts)
   - CEFR & Certificates (certificates, level seals, milestones)
   - Custom Uploads (unrelated misc screenshots/objects)
4. Write a concise 1-sentence visual note (notes, max 180 chars) describing what it shows and how to use it (do NOT write negative phrasing like "Not a place" or "rather than a landmark").
5. Also evaluate whether the image is a real recognizable landmark/place for a "Guess the Place" game (isGuessablePlace = true ONLY for genuine landmarks, monuments, historic sites, cityscapes, or natural wonders). Stylized yurt/culture illustrations should be isGuessablePlace = false, while still receiving an awesome name, category = "background", folder = "Culture & People", and warm editorial notes. Always spell the brand "Qazaqsha".
`.trim();

    const results: Array<{ assetId: string; analysis: Record<string, unknown> }> = [];
    let partialWarning = '';

    for (const item of batch) {
      try {
        let parsed: Record<string, unknown>;
        if (ai) {
          try {
            const { interaction } = await runGeminiInteractionResilient({
              system_instruction: organizeSystemInstruction,
              input: [
                {
                  type: 'image',
                  mime_type: item.mimeType,
                  data: item.base64Data,
                },
                {
                  type: 'text',
                  text: 'Examine this image carefully. Name it accurately based solely on what you see, assign its exact assetCategory and suggestedFolder, write a brief usage note, and determine whether it is a recognizable place for Guess the Place trivia.',
                },
              ],
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: ASSET_ORGANIZE_SCHEMA,
              },
              generation_config: { thinking_level: 'low' },
            });
            parsed = extractJsonFromInteractionText(interaction.output_text || '{}');
          } catch (geminiErr) {
            if (!isOpenAiConfigured()) throw geminiErr;
            parsed = await runOpenAiJsonCompletion({
              systemInstruction: organizeSystemInstruction,
              userText:
                'Examine this image carefully. Name it accurately based solely on what you see, assign its exact assetCategory and suggestedFolder, write a brief usage note, and determine whether it is a recognizable place for Guess the Place trivia.',
              imageBase64: item.base64Data,
              imageMimeType: item.mimeType,
              schemaHint: JSON.stringify(ASSET_ORGANIZE_SCHEMA),
            });
          }
        } else {
          parsed = await runOpenAiJsonCompletion({
            systemInstruction: organizeSystemInstruction,
            userText:
              'Examine this image carefully. Name it accurately based solely on what you see, assign its exact assetCategory and suggestedFolder, write a brief usage note, and determine whether it is a recognizable place for Guess the Place trivia.',
            imageBase64: item.base64Data,
            imageMimeType: item.mimeType,
            schemaHint: JSON.stringify(ASSET_ORGANIZE_SCHEMA),
          });
        }
        const normalized = normalizeQazaqshaBrandDeep(parsed) as Record<string, unknown>;
        results.push({
          assetId: item.id,
          analysis: normalized,
        });
      } catch (err) {
        const parsedErr = parseGeminiError(err);
        if (parsedErr.isQuota) {
          partialWarning = 'AI quota reached during asset naming. Wait a minute and click Retry.';
          if (results.length === 0) {
            res.status(429).json({
              error: 'QUOTA_EXCEEDED',
              message: partialWarning,
            });
            return;
          }
          break;
        }
        if (parsedErr.isAuth) {
          partialWarning = 'Please check your server Gemini or OpenAI API key in Settings > Secrets.';
          if (results.length === 0) {
            res.status(403).json({
              error: 'API_KEY_INVALID',
              message: partialWarning,
            });
            return;
          }
          break;
        }
        console.warn('[Social Studio Vision] Asset organize failed:', err instanceof Error ? err.message : err);
        partialWarning = 'Could not visually name & categorize some assets right now. Please try again.';
        if (results.length === 0 && item === batch[batch.length - 1]) {
          res.status(502).json({
            error: 'ASSET_ORGANIZE_FAILED',
            message: partialWarning,
          });
          return;
        }
      }
    }

    res.json({ results, ...(partialWarning ? { partialWarning } : {}) });
  });

  const REEL_COMMENTARY_SCHEMA = {
    type: 'object',
    properties: {
      retentionScore: {
        type: 'integer',
        description: 'Estimated Reels retention score (0–100) for the upgraded script.',
      },
      hookAnalysis: {
        type: 'string',
        description: 'One concise director sentence critiquing and explaining why the new opening 2 seconds retain viewers.',
      },
      engagementPrompt: {
        type: 'string',
        description: 'One natural pinned-comment question that sparks replies, guesses, or saves.',
      },
      altHooks: {
        type: 'array',
        description: 'Three distinct alternative opening voiceover hooks for Scene 1 (curiosity, mistake_fix, cultural_story).',
        items: {
          type: 'object',
          properties: {
            angle: { type: 'string' },
            line: { type: 'string' },
          },
          required: ['angle', 'line'],
        },
      },
      scenes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            sceneId: { type: 'string' },
            voiceoverText: {
              type: 'string',
              description:
                'Natural, rhythmic spoken voiceover script tailored to the chosen tone. Include occasional [PAUSE 0.5s] or [SLOW] cues where impactful. Keep authentic Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) intact.',
            },
            deliveryNote: {
              type: 'string',
              description: 'Short 1-sentence camera delivery direction (energy, pause timing, smile/tone).',
            },
            emphasisWords: {
              type: 'string',
              description: 'Comma-separated 1–3 key words from the voiceover to highlight in Heritage Gold on screen.',
            },
            durationSec: {
              type: 'integer',
              description: 'Recommended scene duration in seconds (3–15) matching natural speaking pace.',
            },
          },
          required: ['sceneId', 'voiceoverText', 'deliveryNote', 'emphasisWords', 'durationSec'],
        },
      },
    },
    required: ['scenes'],
  };

  app.post('/api/social-studio/upgrade-reel-commentary', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai && !isOpenAiConfigured()) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Commentary director requires a configured server GEMINI_API_KEY or OPENAI_API_KEY.',
      });
      return;
    }

    const body = req.body as {
      title?: unknown;
      hook?: unknown;
      cta?: unknown;
      tone?: unknown;
      scenes?: unknown;
    };

    if (!Array.isArray(body?.scenes) || body.scenes.length === 0) {
      res.status(400).json({ error: 'INVALID_SCENES', message: 'Provide Reel scenes to upgrade.' });
      return;
    }

    const tone = String(body.tone || 'warm_host').slice(0, 40);
    const toneGuideMap: Record<string, string> = {
      warm_host: 'Warm, encouraging native-teacher host with crisp pauses and natural flow.',
      punchy_hook: 'Scroll-stopping high-retention short-form creator; punch first 3 words, zero filler.',
      storyteller: 'Calm, poetic cultural storyteller ideal for proverbs and heritage hospitality.',
      pronunciation_coach: 'Articulate pronunciation coach highlighting authentic Kazakh sounds (Қ, Ғ, Ң, Ә, Ө, Ү, Ұ, Һ, І).',
      street_friend: 'Relaxed Almaty/Astana friend giving real everyday spoken tips with warmth.',
      quiz_host: 'Playful quiz host building micro-suspense before reveals to trigger comments.',
    };
    const toneDesc = toneGuideMap[tone] || toneGuideMap.warm_host;

    const cleanScenes = body.scenes.slice(0, 14).map((sc, idx) => {
      const s = (sc || {}) as Record<string, unknown>;
      return {
        id: String(s.id || `sc-${idx + 1}`).slice(0, 80),
        title: String(s.title || `Scene ${idx + 1}`).slice(0, 120),
        durationSec: Math.max(2, Math.min(25, Number(s.durationSec) || 5)),
        onScreenKazakh: String(s.onScreenKazakh || '').slice(0, 160),
        translit: String(s.translit || '').slice(0, 160),
        subtitleEn: String(s.subtitleEn || '').slice(0, 180),
        voiceoverText: String(s.voiceoverText || '').slice(0, 320),
        visualCue: String(s.visualCue || '').slice(0, 180),
      };
    });

    const systemInstruction = `
You are an elite short-form Instagram Reels script & voiceover director for Qazaqsha (a premium Kazakh language learning platform).
Rewrite EVERY scene's voiceover commentary so it sounds genuinely magnetic, natural when spoken aloud on camera, tightly paced for Reels retention, and pedagogically clear for learners.
- Requested tone: ${toneDesc}
- Always preserve exact Kazakh Cyrillic orthography (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) — never replace with Russian stand-ins (e.g., always Рақмет not Рахмет, Сәлем not Салем, Қазақша not Казакша).
- Always spell the brand "Qazaqsha".
- Scene 1 must hook viewers immediately in the first 1.5 seconds (no boring "Hi guys welcome back").
- Final scene must include a warm, natural save/comment/share CTA.
- Keep spoken lines concise enough to read comfortably within each scene's durationSec (roughly 2.2 words/sec for calm tones, 2.7 words/sec for punchy).
- Include 1 subtle stage cue like [PAUSE 0.5s], [BEAT], or [SLOW] where it elevates rhythm.
- Also provide retentionScore (0-100), a 1-sentence hookAnalysis, a pinned engagementPrompt question, and 3 distinct altHooks for Scene 1 (angles: "Curiosity", "Mistake Fix", "Cultural Story").
- Return matching sceneId for every input scene in exact order.
`.trim();

    try {
      const payloadJson = JSON.stringify({
        reelTitle: String(body.title || '').slice(0, 160),
        hook: String(body.hook || '').slice(0, 240),
        cta: String(body.cta || '').slice(0, 200),
        scenes: cleanScenes,
      });

      let rawParsed: Record<string, unknown>;
      if (ai) {
        try {
          const { interaction } = await runGeminiInteractionResilient({
            system_instruction: systemInstruction,
            input: [{ type: 'text', text: payloadJson }],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: REEL_COMMENTARY_SCHEMA,
            },
            generation_config: { thinking_level: 'low' },
          });
          rawParsed = extractJsonFromInteractionText(interaction.output_text || '{}');
        } catch (geminiErr) {
          if (!isOpenAiConfigured()) throw geminiErr;
          rawParsed = await runOpenAiJsonCompletion({
            systemInstruction,
            userText: payloadJson,
            schemaHint: JSON.stringify(REEL_COMMENTARY_SCHEMA),
          });
        }
      } else {
        rawParsed = await runOpenAiJsonCompletion({
          systemInstruction,
          userText: payloadJson,
          schemaHint: JSON.stringify(REEL_COMMENTARY_SCHEMA),
        });
      }

      const parsed = rawParsed as {
        retentionScore?: number;
        hookAnalysis?: string;
        engagementPrompt?: string;
        altHooks?: Array<{ angle?: string; line?: string }>;
        scenes?: Array<{
          sceneId?: string;
          voiceoverText?: string;
          deliveryNote?: string;
          emphasisWords?: string;
          durationSec?: number;
        }>;
      };
      const normalized = normalizeQazaqshaBrandDeep(parsed) as typeof parsed;
      res.json({
        scenes: Array.isArray(normalized?.scenes) ? normalized.scenes : [],
        retentionScore: typeof normalized?.retentionScore === 'number' ? Math.max(0, Math.min(100, Math.round(normalized.retentionScore))) : undefined,
        hookAnalysis: typeof normalized?.hookAnalysis === 'string' ? normalized.hookAnalysis : undefined,
        engagementPrompt: typeof normalized?.engagementPrompt === 'string' ? normalized.engagementPrompt : undefined,
        altHooks: Array.isArray(normalized?.altHooks)
          ? normalized.altHooks
              .filter((h) => h && typeof h.line === 'string' && h.line.trim())
              .slice(0, 3)
              .map((h) => ({ angle: String(h.angle || 'Alt Hook'), line: String(h.line) }))
          : [],
      });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      if (parsedErr.isQuota) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message: 'Gemini free-tier quota reached. Try Instant Smart Rewrite right now (zero quota) or wait a minute.',
        });
        return;
      }
      if (parsedErr.isAuth) {
        res.status(403).json({
          error: 'API_KEY_INVALID',
          message: 'Please check your server Gemini API key in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({
        error: 'COMMENTARY_UPGRADE_FAILED',
        message: 'Could not upgrade commentary with AI right now. Try Instant Smart Rewrite instead.',
      });
    }
  });

  const inferAuthorityLabel = (url: string, title?: string): string => {
    const lower = url.toLowerCase();
    if (lower.includes('akorda.kz')) return 'Akorda (Presidency of Kazakhstan)';
    if (lower.includes('egov.kz') || lower.includes('gov.kz') || lower.includes('adilet.zan.kz')) {
      return 'Government of Kazakhstan';
    }
    if (lower.includes('muftyat.kz')) return 'SAMK / Muftyat.kz';
    if (lower.includes('unesco.org')) return 'UNESCO';
    if (lower.includes('unicef.org')) return 'UNICEF';
    if (lower.includes('who.int')) return 'WHO';
    if (lower.includes('un.org') || lower.includes('unwto.org')) return 'United Nations';
    if (lower.includes('e-history.kz') || lower.includes('inform.kz') || lower.includes('astanatimes.com')) {
      return 'Kazakhstan Historical & National Archive';
    }
    return title?.slice(0, 48) || 'Verified Web Citation';
  };

  app.get('/api/cultural-studio/status', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }
    res.json({
      aiConfigured: Boolean(ai),
      textModel: MODEL,
      fallbackModels: TEXT_MODEL_CANDIDATES,
      vectorEngine: 'local-svg-4x5-1080x1350',
      paidImageApiRequired: false,
    });
  });

  app.post('/api/cultural-studio/research', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        fallbackRecommended: true,
        message: 'Gemini text key is not configured on the server; using verified local calendar records.',
      });
      return;
    }

    const body = req.body as {
      title?: unknown;
      titleKazakh?: unknown;
      category?: unknown;
      dateIso?: unknown;
      targetYear?: unknown;
      eventYear?: unknown;
      anniversaryNumber?: unknown;
      existingSummary?: unknown;
      officialStatus?: unknown;
      isMovable?: unknown;
      forceRefresh?: unknown;
    };

    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 200) : '';
    const titleKazakh = typeof body?.titleKazakh === 'string' ? body.titleKazakh.trim().slice(0, 200) : '';
    const dateIso = typeof body?.dateIso === 'string' ? body.dateIso.trim().slice(0, 24) : '';
    const targetYear =
      typeof body?.targetYear === 'number' && Number.isFinite(body.targetYear)
        ? Math.trunc(body.targetYear)
        : 2026;
    const eventYear =
      typeof body?.eventYear === 'number' && Number.isFinite(body.eventYear)
        ? Math.trunc(body.eventYear)
        : null;
    const anniversaryNumber =
      typeof body?.anniversaryNumber === 'number' && Number.isFinite(body.anniversaryNumber)
        ? Math.trunc(body.anniversaryNumber)
        : null;
    const category = typeof body?.category === 'string' ? body.category.trim().slice(0, 60) : 'cultural_occasion';
    const existingSummary =
      typeof body?.existingSummary === 'string' ? body.existingSummary.trim().slice(0, 800) : '';
    const isMovable = Boolean(body?.isMovable);
    const forceRefresh = Boolean(body?.forceRefresh);

    if (!title) {
      res.status(400).json({ error: 'INVALID_EVENT', message: 'Event title is required for verification.' });
      return;
    }

    const cacheKey = `${title.toLowerCase()}::${targetYear}::${dateIso}`;
    const cached = !forceRefresh ? culturalResearchCache.get(cacheKey) : undefined;
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      res.json({ dossier: cached.data, cached: true });
      return;
    }

    try {
      const researchQuery = [
        `Research and fact-check the observance "${title}"${titleKazakh ? ` (${titleKazakh})` : ''} in Kazakhstan for ${targetYear} (target date ${dateIso || String(targetYear)}).`,
        eventYear ? `Historical founding/event year: ${eventYear}. Dynamic anniversary count in ${targetYear}: ${anniversaryNumber ?? targetYear - eventYear} years.` : '',
        isMovable
          ? `CRITICAL: This is a movable lunar/religious celebration. Check official announcements for ${targetYear} in Kazakhstan (Spiritual Administration of Muslims of Kazakhstan / muftyat.kz / gov.kz / egov.kz) and state clearly whether the ${targetYear} date is OFFICIALLY CONFIRMED or astronomically PROJECTED.`
          : `Verify its official legal status in Kazakhstan today (e.g., whether it is a statutory National Holiday, State Public Holiday / non-working day, official cultural/professional day, UN/UNESCO/WHO international day, or historical anniversary—note post-2022 Kazakhstan Holiday Law updates carefully).`,
        existingSummary ? `Context note: ${existingSummary}` : '',
        `Provide: (1) Verified date and official status in Kazakhstan, (2) Historical background: what happened, when, why it mattered, key historical figures, impact on Kazakhstan, meaning today, (3) Authentic modern Kazakh Cyrillic vocabulary (ә, ғ, қ, ң, ө, ұ, ү, һ, і) with phonetics, and (4) Explicit uncertainty warnings if any date or detail is projected or disputed.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      let rawGroundedText = '';
      const citedSources: Array<{ title: string; url: string; authority: string; verifiedAt: string }> = [];
      const seenUrls = new Set<string>();
      const verifiedAtIso = new Date().toISOString();
      let groundingWarning = '';

      try {
        const { interaction: searchInteraction } = await runGeminiInteractionResilient({
          system_instruction:
            'You are an authoritative Kazakhstan historian, cultural researcher, and Kazakh linguist for Qazaqsha. Verify facts via Google Search prioritizing official Kazakhstan portals (akorda.kz, egov.kz, gov.kz, adilet.zan.kz, muftyat.kz, e-history.kz) and official UN/UNESCO/WHO/UNICEF sources. Never invent dates, statistics, or laws; explicitly flag anything uncertain or projected.',
          input: researchQuery,
          tools: [{ type: 'google_search' }],
        });

        rawGroundedText = (searchInteraction.output_text || '').trim();
        for (const step of searchInteraction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                    seenUrls.add(ann.url);
                    citedSources.push({
                      title: (ann.title || 'Authoritative Source').slice(0, 140),
                      url: ann.url,
                      authority: inferAuthorityLabel(ann.url, ann.title),
                      verifiedAt: verifiedAtIso,
                    });
                  }
                }
              }
            }
          }
        }
      } catch (searchErr) {
        // Live search grounding may be unavailable on some free-tier keys; synthesize carefully from verified calendar prompt without inventing URLs
        const parsedSearchErr = parseGeminiError(searchErr);
        groundingWarning = parsedSearchErr.isQuota
          ? 'Live Google Search grounding quota reached; dossier requires human verification against official sources.'
          : 'Live Google Search grounding was unavailable for this project; dossier retains existing verified records without inventing new links.';
        const { interaction: plainInteraction } = await runGeminiInteractionResilient({
          system_instruction:
            'You are an authoritative Kazakhstan historian and Kazakh linguist for Qazaqsha. Summarize established historical facts cleanly and honestly, preserving Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І). Never invent source URLs or unverified statistics.',
          input: researchQuery,
          generation_config: { thinking_level: 'low' },
        });
        rawGroundedText = (plainInteraction.output_text || '').trim();
      }

      const dossierSchema = {
        type: 'object',
        properties: {
          eventTitle: { type: 'string' },
          verifiedDateText: { type: 'string' },
          officialStatusLabel: { type: 'string' },
          kazakhstanSignificance: { type: 'string' },
          isMovableOrUncertain: { type: 'boolean' },
          projectionStatus: {
            type: 'string',
            enum: ['confirmed', 'projected', 'requires_verification'],
          },
          uncertaintyFlags: { type: 'array', items: { type: 'string' } },
          historicalBreakdown: {
            type: 'object',
            properties: {
              whatHappened: { type: 'string' },
              whenItHappened: { type: 'string' },
              whyItMatters: { type: 'string' },
              keyFigures: { type: 'array', items: { type: 'string' } },
              impactOnKazakhstan: { type: 'string' },
              meaningToday: { type: 'string' },
            },
            required: [
              'whatHappened',
              'whenItHappened',
              'whyItMatters',
              'keyFigures',
              'impactOnKazakhstan',
              'meaningToday',
            ],
          },
          keyKazakhVocabulary: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kazakh: { type: 'string' },
                translit: { type: 'string' },
                english: { type: 'string' },
              },
              required: ['kazakh', 'translit', 'english'],
            },
          },
        },
        required: [
          'eventTitle',
          'verifiedDateText',
          'officialStatusLabel',
          'kazakhstanSignificance',
          'isMovableOrUncertain',
          'projectionStatus',
          'uncertaintyFlags',
          'historicalBreakdown',
          'keyKazakhVocabulary',
        ],
      };

      const { interaction: structInteraction } = await runGeminiInteractionResilient({
        system_instruction:
          'Convert the verified research dossier into clean structured JSON. Preserve exact Kazakh Cyrillic letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І). Never invent facts absent from the research text.',
        input: `Research Output for "${title}" (${category}, ${dateIso}):\n\n${rawGroundedText.slice(0, 7500)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: dossierSchema,
        },
        generation_config: { thinking_level: 'low' },
      });

      const dossierJson = extractJsonFromInteractionText(structInteraction.output_text || '{}');
      const existingFlags = Array.isArray(dossierJson.uncertaintyFlags)
        ? (dossierJson.uncertaintyFlags as string[])
        : [];
      if (groundingWarning && !existingFlags.includes(groundingWarning)) {
        existingFlags.push(groundingWarning);
      }

      const finalDossier = normalizeQazaqshaBrandDeep({
        ...dossierJson,
        uncertaintyFlags: existingFlags,
        sources: citedSources,
        verifiedAtIso,
        searchGrounded: citedSources.length > 0,
      }) as Record<string, unknown>;

      setBoundedCache(culturalResearchCache, cacheKey, finalDossier);
      res.json({ dossier: finalDossier });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isQuota) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          fallbackRecommended: true,
          message: 'Gemini free-tier quota reached; local verified calendar records remain ready.',
        });
        return;
      }
      console.warn('[Cultural Research AI] Failed:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'CULTURAL_RESEARCH_FAILED',
        fallbackRecommended: true,
        message: 'Live web verification unavailable right now; existing verified calendar citations will be used.',
      });
    }
  });

  app.post('/api/cultural-studio/generate-carousel', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        fallbackRecommended: true,
        message: 'Gemini text key is not configured; generating from structured Qazaqsha cultural template instead.',
      });
      return;
    }

    const body = req.body as {
      eventTitle?: unknown;
      titleKazakh?: unknown;
      dateIso?: unknown;
      targetYear?: unknown;
      anniversaryNumber?: unknown;
      category?: unknown;
      officialStatus?: unknown;
      languageMode?: unknown;
      artStyle?: unknown;
      slideCountMode?: unknown;
      requestedSlideCount?: unknown;
      researchDossier?: unknown;
      customInstructions?: unknown;
      forceRefresh?: unknown;
    };

    const eventTitle = typeof body?.eventTitle === 'string' ? body.eventTitle.trim().slice(0, 200) : '';
    const titleKazakh = typeof body?.titleKazakh === 'string' ? body.titleKazakh.trim().slice(0, 200) : '';
    const dateIso = typeof body?.dateIso === 'string' ? body.dateIso.trim().slice(0, 24) : '';
    const targetYear =
      typeof body?.targetYear === 'number' && Number.isFinite(body.targetYear)
        ? Math.trunc(body.targetYear)
        : 2026;
    const anniversaryNumber =
      typeof body?.anniversaryNumber === 'number' && Number.isFinite(body.anniversaryNumber)
        ? Math.trunc(body.anniversaryNumber)
        : null;
    const languageMode =
      typeof body?.languageMode === 'string' && ['en', 'kk', 'ru', 'en_kk'].includes(body.languageMode)
        ? body.languageMode
        : 'en_kk';
    const ALLOWED_ART_STYLES = new Set([
      'heritage_editorial',
      'minimal_gold_lineart',
      'historical_archive',
      'contemporary_cultural_mag',
      'traditional_kazakh_ornament',
      'modern_educational_infographic',
      'elegant_typography',
      'ivory_gold_heritage',
      'navy_steppe_lineart',
      'emerald_arch_lineart',
      'archival_sepia_ink',
    ]);
    const artStyle =
      typeof body?.artStyle === 'string' && ALLOWED_ART_STYLES.has(body.artStyle)
        ? body.artStyle
        : 'heritage_editorial';
    const slideCountMode = body?.slideCountMode === 'fixed' ? 'fixed' : 'auto';
    const requestedSlideCount =
      typeof body?.requestedSlideCount === 'number' && Number.isFinite(body.requestedSlideCount)
        ? Math.max(5, Math.min(10, Math.trunc(body.requestedSlideCount)))
        : 7;
    const customInstructions =
      typeof body?.customInstructions === 'string' ? body.customInstructions.trim().slice(0, 600) : '';
    const dossierText =
      body?.researchDossier && typeof body.researchDossier === 'object'
        ? JSON.stringify(body.researchDossier).slice(0, 6000)
        : '';
    const forceRefresh = Boolean(body?.forceRefresh);

    if (!eventTitle) {
      res.status(400).json({ error: 'INVALID_EVENT', message: 'Event title is required.' });
      return;
    }

    const cacheKey = `${eventTitle.toLowerCase()}::${targetYear}::${languageMode}::${slideCountMode}:${requestedSlideCount}::${artStyle}::${customInstructions}`;
    const cached = !forceRefresh ? culturalCarouselCache.get(cacheKey) : undefined;
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      res.json({ carousel: cached.data, cached: true });
      return;
    }

    const langDirectiveMap: Record<string, string> = {
      en: 'Primary slide body in refined editorial English, each slide featuring authentic Kazakh Cyrillic phrase/term with learner Latin pronunciation guide.',
      kk: 'Primary narrative in authentic standard modern Kazakh Cyrillic alongside concise English explanation/context and learner pronunciation cues.',
      ru: 'Include Russian editorial translation (`russianText`) alongside authentic Kazakh Cyrillic heritage terms, pronunciation guide, and concise English summary.',
      en_kk:
        'Balanced bilingual English + authentic Kazakh Cyrillic (`Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І`) storytelling across every slide with clear pronunciation guides.',
    };

    const slideRule =
      slideCountMode === 'fixed'
        ? `Generate EXACTLY ${requestedSlideCount} carousel slides (must be ${requestedSlideCount} items in the slides array).`
        : `Choose the ideal slide count between 6 and 9 slides depending on the historical richness and cultural depth of this occasion.`;

    const systemPrompt = `
You are the Editorial Director and Senior Kazakh Linguist for Qazaqsha (Taglines: "Say It the Kazakh Way" / "A Living Language. A Clear Path.").

CRITICAL STANDARDS:
1. Brand spelling: ALWAYS "Qazaqsha" (capital Q only).
2. Authentic Kazakh Cyrillic: NEVER drop or corrupt special Kazakh letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І). Never mix Russian vocabulary into Kazakh phrases.
3. Cultural & historical honesty: Ground all historical dates, names, and anniversary counts strictly in verified facts. ${anniversaryNumber ? `Note: ${targetYear} marks the exact ${anniversaryNumber}th anniversary.` : ''}
4. Slide diversity: Never use rigid boilerplate phrasing. Adapt slide progression naturally to the occasion (e.g., cover emblem -> historical origins -> turning point/key figures -> Kazakh cultural symbol/tradition -> authentic Kazakh vocabulary & pronunciation -> living meaning today -> warm Qazaqsha save/share CTA).
5. Language configuration: ${langDirectiveMap[languageMode]}
6. ${slideRule}
7. For EACH slide, craft a DISTINCT visual scene description (\`artPrompt\`) tailored to our local vector motif engine (Kazakhstan monuments, Baiterek, golden eagle, yurt/shanyrak, dombra, Nauryz tulips, Kazakh alphabet calligraphy, historical timelines, or international emblems)—every slide must focus on a distinct visual subject.
8. Include a deeply written Instagram caption, 8–15 curated relevant hashtags, accessible altText describing the 4:5 carousel series, CTA, and suggestedPublishDate (YYYY-MM-DD).
`.trim();

    const userInput = [
      `Occasion: ${eventTitle}${titleKazakh ? ` / ${titleKazakh}` : ''}`,
      `Date: ${dateIso} (${targetYear})`,
      anniversaryNumber ? `Historical Anniversary Count: ${anniversaryNumber}` : '',
      `Visual Theme Direction: ${artStyle}`,
      customInstructions ? `Admin editorial directive: ${customInstructions}` : '',
      dossierText ? `Verified Research Dossier (stay strictly faithful to this):\n${dossierText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const carouselSchema = {
      type: 'object',
      properties: {
        slides: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              slideRole: { type: 'string' },
              headline: { type: 'string' },
              englishBody: { type: 'string' },
              kazakhText: { type: 'string' },
              pronunciationGuide: { type: 'string' },
              russianText: { type: 'string' },
              kazakhKeywordNote: { type: 'string' },
              artPrompt: { type: 'string' },
              layoutMode: {
                type: 'string',
                enum: ['editorial_frame', 'split_illustration', 'overlay_card'],
              },
            },
            required: [
              'slideRole',
              'headline',
              'englishBody',
              'kazakhText',
              'pronunciationGuide',
              'russianText',
              'kazakhKeywordNote',
              'artPrompt',
              'layoutMode',
            ],
          },
        },
        caption: { type: 'string' },
        hashtags: { type: 'string' },
        cta: { type: 'string' },
        altText: { type: 'string' },
        suggestedPublishDate: { type: 'string' },
      },
      required: ['slides', 'caption', 'hashtags', 'cta', 'altText', 'suggestedPublishDate'],
    };

    try {
      const { interaction, modelUsed } = await runGeminiInteractionResilient({
        system_instruction: systemPrompt,
        input: userInput,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: carouselSchema,
        },
        generation_config: { thinking_level: 'low' },
      });

      const parsed = extractJsonFromInteractionText(interaction.output_text || '{}');
      const normalized = normalizeQazaqshaBrandDeep(parsed) as Record<string, unknown>;
      setBoundedCache(culturalCarouselCache, cacheKey, normalized);
      res.json({ carousel: normalized, modelUsed });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      if (parsedErr.isQuota) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          fallbackRecommended: true,
          message: 'Gemini free-tier quota reached; use structured template generation so your carousel continues seamlessly.',
        });
        return;
      }
      console.warn('[Cultural Carousel AI] Failed:', err instanceof Error ? err.message : err);
      res.status(502).json({
        error: 'CULTURAL_CAROUSEL_FAILED',
        fallbackRecommended: true,
        message: 'Could not reach Gemini text generation right now; structured template fallback recommended.',
      });
    }
  });

  app.post('/api/cultural-studio/regenerate-caption', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminRequest(req);
    if (adminCheck.ok === false) {
      res.status(adminCheck.status).json({
        error: adminCheck.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        message: adminCheck.message,
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        fallbackRecommended: true,
        message: 'Gemini text key is not configured on the server.',
      });
      return;
    }

    const body = req.body as {
      eventTitle?: unknown;
      dateIso?: unknown;
      languageMode?: unknown;
      slidesSummary?: unknown;
      tone?: unknown;
    };

    const eventTitle = typeof body?.eventTitle === 'string' ? body.eventTitle.trim().slice(0, 200) : '';
    const dateIso = typeof body?.dateIso === 'string' ? body.dateIso.trim().slice(0, 24) : '';
    const languageMode = typeof body?.languageMode === 'string' ? body.languageMode : 'en_kk';
    const slidesSummary = typeof body?.slidesSummary === 'string' ? body.slidesSummary.slice(0, 2500) : '';
    const tone = typeof body?.tone === 'string' ? body.tone.slice(0, 120) : 'editorial, respectful, educational';

    if (!eventTitle) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Event title is required.' });
      return;
    }

    const captionSchema = {
      type: 'object',
      properties: {
        caption: { type: 'string' },
        hashtags: { type: 'string' },
        cta: { type: 'string' },
        altText: { type: 'string' },
      },
      required: ['caption', 'hashtags', 'cta', 'altText'],
    };

    try {
      const { interaction } = await runGeminiInteractionResilient({
        system_instruction:
          'You are Qazaqsha’s Senior Editor. Write an authentic, engaging Instagram carousel caption, 8–15 hashtags (never repetitive spam), clear CTA mentioning Qazaqsha ("Say It the Kazakh Way"), and descriptive altText. Preserve Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І).',
        input: `Occasion: ${eventTitle} (${dateIso})\nLanguage mode: ${languageMode}\nTone: ${tone}\nSlide content:\n${slidesSummary}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: captionSchema,
        },
        generation_config: { thinking_level: 'low' },
      });

      const parsed = extractJsonFromInteractionText(interaction.output_text || '{}');
      res.json({ updated: normalizeQazaqshaBrandDeep(parsed) });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      res.status(parsedErr.isQuota ? 429 : 502).json({
        error: parsedErr.isQuota ? 'QUOTA_EXCEEDED' : 'CAPTION_REGEN_FAILED',
        fallbackRecommended: true,
        message: parsedErr.isQuota
          ? 'Daily Gemini free-tier quota reached; you can edit or assemble the caption locally.'
          : 'Could not regenerate caption right now.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = createHttpServer(app);
  attachLiveWebSockets(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Qazaqsha running on http://0.0.0.0:${PORT}`);
    // Pre-warm offline Kazakh neural voice model in background
    void getLocalKazakhTts().catch((err) => {
      console.warn('[TTS] Background model warmup skipped:', err instanceof Error ? err.message : err);
    });
  });
}

startServer();
