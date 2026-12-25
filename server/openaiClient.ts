/**
 * Server-side OpenAI helper used strictly as a secure fallback & studio enhancer
 * alongside Gemini. Never exposes OPENAI_API_KEY to browser code or logs.
 */

const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_TTS_URL = 'https://api.openai.com/v1/audio/speech';
const DEFAULT_CHAT_MODEL = 'gpt-4o-mini';
const ALLOWED_VISION_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const VOICE_MAP: Record<string, 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer'> = {
  Kore: 'nova',
  Puck: 'alloy',
  Charon: 'onyx',
  Fenrir: 'echo',
  Zephyr: 'shimmer',
};

function getOpenAiKey(): string {
  return process.env.OPENAI_API_KEY?.trim() || '';
}

export function isOpenAiConfigured(): boolean {
  return getOpenAiKey().length > 0;
}

function getChatModel(): string {
  const custom = process.env.OPENAI_MODEL?.trim();
  return custom && /^[a-zA-Z0-9._-]+$/.test(custom) ? custom : DEFAULT_CHAT_MODEL;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 25000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function runOpenAiChatCompletion(params: {
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  maxTokens?: number;
}): Promise<string> {
  const apiKey = getOpenAiKey();
  if (!apiKey) {
    throw new Error('OPENAI_NOT_CONFIGURED');
  }

  const resp = await fetchWithTimeout(OPENAI_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getChatModel(),
      messages: [
        { role: 'system', content: params.systemInstruction },
        ...params.messages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      ],
      temperature: 0.6,
      max_tokens: params.maxTokens ?? 900,
    }),
  });

  if (!resp.ok) {
    throw new Error(`OPENAI_HTTP_${resp.status}`);
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error('OPENAI_EMPTY_REPLY');
  }
  return reply;
}

export async function runOpenAiJsonCompletion(params: {
  systemInstruction: string;
  userText: string;
  imageBase64?: string;
  imageMimeType?: string;
  schemaHint?: string;
}): Promise<Record<string, unknown>> {
  const apiKey = getOpenAiKey();
  if (!apiKey) {
    throw new Error('OPENAI_NOT_CONFIGURED');
  }

  const userContent: Array<Record<string, unknown>> = [
    { type: 'text', text: params.userText },
  ];

  if (params.imageBase64) {
    const mime =
      params.imageMimeType && ALLOWED_VISION_MIMES.has(params.imageMimeType.toLowerCase())
        ? params.imageMimeType.toLowerCase()
        : 'image/jpeg';
    userContent.push({
      type: 'image_url',
      image_url: {
        url: `data:${mime};base64,${params.imageBase64}`,
        detail: 'auto',
      },
    });
  }

  const systemWithJsonRule = [
    params.systemInstruction,
    params.schemaHint ? `Return ONLY valid JSON matching this schema:\n${params.schemaHint}` : 'Return ONLY a valid JSON object.',
  ].join('\n\n');

  const resp = await fetchWithTimeout(OPENAI_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getChatModel(),
      messages: [
        { role: 'system', content: systemWithJsonRule },
        { role: 'user', content: params.imageBase64 ? userContent : params.userText },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.45,
    }),
  });

  if (!resp.ok) {
    throw new Error(`OPENAI_HTTP_${resp.status}`);
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const raw = data?.choices?.[0]?.message?.content?.trim() || '{}';
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return JSON.parse(fenced ? fenced[1].trim() : raw) as Record<string, unknown>;
}

export async function synthesizeWithOpenAiTts(
  text: string,
  slow: boolean,
  voice: string
): Promise<string> {
  const apiKey = getOpenAiKey();
  if (!apiKey) {
    throw new Error('OPENAI_NOT_CONFIGURED');
  }

  const mappedVoice = VOICE_MAP[voice] || 'nova';
  const resp = await fetchWithTimeout(OPENAI_TTS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'tts-1',
      voice: mappedVoice,
      input: text.slice(0, 400),
      response_format: 'wav',
      speed: slow ? 0.78 : 1.0,
    }),
  });

  if (!resp.ok) {
    throw new Error(`OPENAI_TTS_HTTP_${resp.status}`);
  }

  const arrayBuffer = await resp.arrayBuffer();
  if (!arrayBuffer.byteLength) {
    throw new Error('OPENAI_TTS_EMPTY');
  }
  return Buffer.from(arrayBuffer).toString('base64');
}
