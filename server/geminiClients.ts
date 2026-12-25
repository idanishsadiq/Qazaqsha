import { GoogleGenAI } from '@google/genai';

const rawApiKey = process.env.GEMINI_API_KEY;
export const hasGeminiApiKey = Boolean(rawApiKey && rawApiKey !== 'MY_GEMINI_API_KEY');

const BASE_HEADERS = {
  'User-Agent': 'aistudio-build',
};

// Shared default client (v1 on @google/genai >= 3.x) for Gemini Helium, Embeddings, Google Search grounding.
export const ai = hasGeminiApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      httpOptions: { headers: BASE_HEADERS },
    })
  : null;

// Audio transcription and TTS require v1beta on @google/genai >= 3.x.
export const audioAi = hasGeminiApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: BASE_HEADERS },
    })
  : null;

// Live API (BidiGenerateContent) and /voices require v1beta on @google/genai >= 3.x.
export const liveAi = hasGeminiApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: BASE_HEADERS },
    })
  : null;

// Decisions API (gemini-decision-2) requires v1beta on @google/genai >= 3.2.0.
export const decisionsAi = hasGeminiApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: BASE_HEADERS },
    })
  : null;

export function parseGeminiApiError(err: unknown): {
  status: number;
  isQuota: boolean;
  isAuth: boolean;
  message: string;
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
    message: msg,
  };
}
