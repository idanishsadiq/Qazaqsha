import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import sherpa_onnx from 'sherpa-onnx-node';
import bz2 from 'unbzip2-stream';
import tar from 'tar-stream';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-4-hydrogen';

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

const rawApiKey = process.env.GEMINI_API_KEY;
const hasApiKey = Boolean(rawApiKey && rawApiKey !== 'MY_GEMINI_API_KEY');

const ai = hasApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0.
const ttsAi = hasApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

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
  if (!ttsAi) {
    throw new Error('Gemini TTS unavailable (API key not configured)');
  }
  const voiceName = ALLOWED_TTS_VOICES.has(voice) ? voice : 'Kore';
  const style = slow
    ? 'Slow, super clear, carefully articulated native Kazakh pronunciation for language learners.'
    : 'Clear, natural native Kazakh pronunciation in standard modern Kazakh.';

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(ai),
    });
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          'The AI Tutor requires a configured Gemini API key on the server. All courses, alphabet, vocabulary, grammar, dialogues, and spaced repetition continue to work normally.',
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
      const response = await ai.models.generateContent({
        model: MODEL,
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
    } catch (err) {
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
      (await tryReadCached(piperCacheKey)) || (await tryReadCached(geminiCacheKey));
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
        console.warn('[TTS] Local synthesis unavailable, trying Gemini TTS fallback:', localMsg);
        if (!ttsAi) {
          throw localErr;
        }
        const geminiAudio = await synthesizeWithGeminiTts(text, slow, voice);
        return { audioBase64: geminiAudio, cacheKey: geminiCacheKey };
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
    if (!ai) {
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
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            { inlineData: { mimeType, data: audioBase64 } },
            {
              text: 'Transcribe the spoken words accurately. Use standard Kazakh Cyrillic when the speaker speaks Kazakh, and English when the speaker speaks English. Return only the transcribed text.',
            },
          ],
        },
      });
      res.json({ transcript: (response.text || '').trim() });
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Qazaqsha running on http://0.0.0.0:${PORT}`);
    // Pre-warm offline Kazakh neural voice model in background
    void getLocalKazakhTts().catch((err) => {
      console.warn('[TTS] Background model warmup skipped:', err instanceof Error ? err.message : err);
    });
  });
}

startServer();
