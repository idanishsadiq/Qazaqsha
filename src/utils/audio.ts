import {
  readOfflineCachedAudioBytes,
  writeOfflineCachedAudioBytes,
} from './sm2';

export type KazakhVoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface SpeechResult {
  supported: boolean;
  voiceName?: string;
  reason?: string;
}

interface CachedAudioPayload {
  base64: string;
  mimeType: string;
}

const ttsAudioCache = new Map<string, CachedAudioPayload>();
const inFlightClientTts = new Map<
  string,
  Promise<{ payload?: CachedAudioPayload; reason?: string; status?: number }>
>();
const MAX_CLIENT_CACHE = 250;
let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeEndHandler: (() => void) | null = null;
let sharedAudioCtx: AudioContext | null = null;
let audioCtxUnlocked = false;
let playbackSeq = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

function unlockAudioContextSynchronously(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!audioCtxUnlocked) {
      const silentBuffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(ctx.destination);
      source.start(0);
      audioCtxUnlocked = true;
    }
  } catch {
    // Ignore unlock failures on restricted browsers
  }
}

function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Fetches raw native Kazakh audio bytes from memory cache, offline Cache API,
 * or /api/tts (best-effort storing into Cache API for offline reuse).
 */
export async function fetchKazakhAudioBytes(
  text: string,
  options: { slow?: boolean; voice?: KazakhVoiceName } = {}
): Promise<{ bytes?: ArrayBuffer; mimeType?: string; fromOfflineCache?: boolean; reason?: string }> {
  const cleanText = text.trim().slice(0, 400);
  if (!cleanText) return { reason: 'No text provided.' };

  const voice = options.voice || 'Kore';
  const slow = Boolean(options.slow);
  const cacheKey = `${voice}:${slow ? 'slow' : 'normal'}:${cleanText}`;

  const mem = ttsAudioCache.get(cacheKey);
  if (mem) {
    const bytes = base64ToUint8Array(mem.base64);
    return { bytes: bytes.buffer, mimeType: mem.mimeType, fromOfflineCache: false };
  }

  const offlineHit = await readOfflineCachedAudioBytes(cleanText, voice, slow);
  if (offlineHit) {
    return {
      bytes: offlineHit.bytes.buffer.slice(0),
      mimeType: offlineHit.mimeType,
      fromOfflineCache: true,
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { reason: 'Offline — audio for this word has not been cached yet.' };
  }

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, slow, voice }),
    });
    const data = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      message?: string;
    };
    if (!res.ok || !data.audioBase64) {
      return { reason: data.message || 'Could not load native Kazakh audio.' };
    }
    const mimeType = data.mimeType || 'audio/wav';
    const payload: CachedAudioPayload = { base64: data.audioBase64, mimeType };
    if (ttsAudioCache.size >= MAX_CLIENT_CACHE) {
      const oldest = ttsAudioCache.keys().next().value;
      if (oldest) ttsAudioCache.delete(oldest);
    }
    ttsAudioCache.set(cacheKey, payload);
    const bytes = base64ToUint8Array(data.audioBase64);
    void writeOfflineCachedAudioBytes(cleanText, bytes, mimeType, voice, slow);
    return { bytes: bytes.buffer, mimeType, fromOfflineCache: false };
  } catch {
    return { reason: 'Voice service is unreachable right now.' };
  }
}

function releaseActiveMedia(): void {
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (activeBufferSource) {
    activeBufferSource.onended = null;
    try {
      activeBufferSource.stop();
    } catch {
      // Already stopped
    }
    activeBufferSource.disconnect();
    activeBufferSource = null;
  }
}

export function getKazakhVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === 'kk-kz') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('kk')) ||
    null
  );
}

export function isKazakhSpeechSupported(): boolean {
  return Boolean(getKazakhVoice());
}

export function stopKazakhSpeech(): void {
  playbackSeq += 1;
  releaseActiveMedia();
  if (activeEndHandler) {
    const fn = activeEndHandler;
    activeEndHandler = null;
    fn();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Plays Kazakh speech ONLY when a genuine Kazakh (kk / kk-KZ) voice exists.
 * Never simulates Kazakh using an English or Russian voice.
 */
export function speakKazakh(
  text: string,
  options: { slow?: boolean; onEnd?: () => void; onError?: () => void } = {}
): SpeechResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      reason: 'Browser speech synthesis is unavailable on this device.',
    };
  }

  const kkVoice = getKazakhVoice();
  if (!kkVoice) {
    return {
      supported: false,
      reason: 'No local Kazakh (kk-KZ) voice is installed in this browser/OS.',
    };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = kkVoice;
  utterance.lang = kkVoice.lang || 'kk-KZ';
  utterance.rate = options.slow ? 0.62 : 0.94;
  utterance.pitch = 1.0;

  if (options.onEnd) utterance.onend = options.onEnd;
  if (options.onError) utterance.onerror = options.onError;

  window.speechSynthesis.speak(utterance);
  return { supported: true, voiceName: kkVoice.name };
}

/**
 * Plays spoken Kazakh audio using the server Qazaqsha Kazakh voice first (works in all browsers),
 * with local browser kk-KZ speech synthesis as a fallback if unavailable.
 */
export async function playKazakhVoice(
  text: string,
  options: {
    slow?: boolean;
    voice?: KazakhVoiceName;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (reason: string) => void;
  } = {}
): Promise<SpeechResult> {
  const cleanText = text.trim().slice(0, 400);
  if (!cleanText) {
    return { supported: false, reason: 'Nothing to pronounce.' };
  }

  // Unlock iOS Safari AudioContext synchronously inside user tap before any await.
  unlockAudioContextSynchronously();
  stopKazakhSpeech();
  const currentSeq = playbackSeq;

  const voice = options.voice || 'Kore';
  const slow = Boolean(options.slow);
  const cacheKey = `${voice}:${slow ? 'slow' : 'normal'}:${cleanText}`;

  const playWithAudioContext = async (bytes: Uint8Array): Promise<boolean> => {
    const ctx = getAudioContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const decoded = await ctx.decodeAudioData(copy.buffer);
      if (currentSeq !== playbackSeq) return true;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(ctx.destination);
      activeBufferSource = source;
      activeEndHandler = options.onEnd || null;

      source.onended = () => {
        if (activeBufferSource === source) {
          activeBufferSource.disconnect();
          activeBufferSource = null;
        }
        if (activeEndHandler === options.onEnd) {
          activeEndHandler = null;
        }
        options.onEnd?.();
      };

      options.onStart?.();
      source.start(0);
      return true;
    } catch {
      return false;
    }
  };

  const playPayload = async (payload: CachedAudioPayload): Promise<SpeechResult> => {
    if (currentSeq !== playbackSeq) {
      return { supported: true, voiceName: 'Qazaqsha Kazakh Voice' };
    }

    let bytes: Uint8Array<ArrayBuffer>;
    try {
      bytes = base64ToUint8Array(payload.base64);
    } catch {
      options.onEnd?.();
      return { supported: false, reason: 'Invalid Kazakh audio data received.' };
    }

    const blob = new Blob([bytes.buffer], { type: payload.mimeType || 'audio/wav' });
    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    activeAudio = audio;
    activeObjectUrl = objectUrl;
    activeEndHandler = options.onEnd || null;

    audio.onended = () => {
      if (activeAudio === audio) {
        releaseActiveMedia();
      }
      activeEndHandler = null;
      options.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) {
        releaseActiveMedia();
      }
      activeEndHandler = null;
      options.onError?.('Audio playback failed on this browser.');
    };

    options.onStart?.();
    try {
      await audio.play();
      return { supported: true, voiceName: 'Qazaqsha Kazakh Voice' };
    } catch {
      if (activeAudio === audio) {
        releaseActiveMedia();
      }
      // iOS Safari may block a new HTMLAudioElement after a long async fetch;
      // fall back to the pre-unlocked Web Audio AudioContext.
      const playedViaWebAudio = await playWithAudioContext(bytes);
      if (playedViaWebAudio) {
        return { supported: true, voiceName: 'Qazaqsha Kazakh Voice' };
      }
      activeEndHandler = null;
      options.onEnd?.();
      return {
        supported: false,
        reason: 'Browser blocked autoplay. Click Listen again to play.',
      };
    }
  };

  const cached = ttsAudioCache.get(cacheKey);
  if (cached) {
    return playPayload(cached);
  }

  // Check persistent offline Cache API before making a network call
  const offlineCached = await readOfflineCachedAudioBytes(cleanText, voice, slow);
  if (currentSeq !== playbackSeq) {
    return { supported: true, voiceName: 'Qazaqsha Kazakh Voice' };
  }
  if (offlineCached) {
    const payload: CachedAudioPayload = {
      base64: uint8ArrayToBase64(offlineCached.bytes),
      mimeType: offlineCached.mimeType,
    };
    ttsAudioCache.set(cacheKey, payload);
    return playPayload(payload);
  }

  // If offline and not cached, go straight to local browser kk-KZ speech if available
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (isKazakhSpeechSupported()) {
      options.onStart?.();
      const fallback = speakKazakh(cleanText, {
        slow,
        onEnd: options.onEnd,
        onError: () => options.onError?.('Offline voice playback unavailable.'),
      });
      if (fallback.supported) return fallback;
    }
    options.onEnd?.();
    const reason = 'Offline — cache deck audio while online for native playback.';
    options.onError?.(reason);
    return { supported: false, reason };
  }

  const fetchAudioFromServer = async (): Promise<{
    payload?: CachedAudioPayload;
    reason?: string;
    status?: number;
  }> => {
    let lastReason = '';
    let lastStatus = 0;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 18_000);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleanText, slow, voice }),
          signal: controller.signal,
        });
        lastStatus = res.status;
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          message?: string;
        };

        if (res.ok && data.audioBase64) {
          const payload: CachedAudioPayload = {
            base64: data.audioBase64,
            mimeType: data.mimeType || 'audio/wav',
          };
          if (ttsAudioCache.size >= MAX_CLIENT_CACHE) {
            const oldest = ttsAudioCache.keys().next().value;
            if (oldest) ttsAudioCache.delete(oldest);
          }
          ttsAudioCache.set(cacheKey, payload);
          // Best-effort persist into offline Cache API for future offline review
          try {
            const rawBytes = base64ToUint8Array(payload.base64);
            void writeOfflineCachedAudioBytes(cleanText, rawBytes, payload.mimeType, voice, slow);
          } catch {
            // Ignore cache persistence errors
          }
          return { payload, status: res.status };
        }

        lastReason = data.message || '';
        // Do not retry quota, auth, or validation errors
        if (res.status === 429 || res.status === 400 || res.status === 403) {
          return { reason: lastReason, status: res.status };
        }
      } catch {
        lastReason = 'Could not reach the voice service right now.';
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    return { reason: lastReason, status: lastStatus };
  };

  let pending = inFlightClientTts.get(cacheKey);
  if (!pending) {
    pending = fetchAudioFromServer().finally(() => {
      inFlightClientTts.delete(cacheKey);
    });
    inFlightClientTts.set(cacheKey, pending);
  }

  const serverRes = await pending;
  if (currentSeq !== playbackSeq) {
    return { supported: true, voiceName: 'Qazaqsha Kazakh Voice' };
  }

  if (serverRes.payload) {
    return playPayload(serverRes.payload);
  }

  if (isKazakhSpeechSupported()) {
    options.onStart?.();
    const fallback = speakKazakh(cleanText, {
      slow,
      onEnd: options.onEnd,
      onError: () => options.onError?.('Voice playback unavailable.'),
    });
    if (fallback.supported) return fallback;
  }

  options.onEnd?.();
  const reason =
    serverRes.reason ||
    'Kazakh voice audio is temporarily busy. Please click Listen again in a moment.';
  options.onError?.(reason);
  return { supported: false, reason };
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<SpeechRecognitionAlternativeLike>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function startKazakhRecognition(callbacks: {
  onResult?: (transcripts: { transcript: string; confidence: number }[]) => void;
  onError?: (reason: string) => void;
  onEnd?: () => void;
}): SpeechRecognitionInstanceLike | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.('Kazakh speech recognition is unavailable in this browser.');
    return null;
  }

  const rec = new Ctor();
  rec.lang = 'kk-KZ';
  rec.interimResults = false;
  rec.maxAlternatives = 3;

  rec.onresult = (event) => {
    const first = event.results[0];
    if (!first) return;
    const alts = Array.from(first).map((r) => ({
      transcript: r.transcript,
      confidence: r.confidence,
    }));
    callbacks.onResult?.(alts);
  };
  rec.onerror = (e) => callbacks.onError?.(e.error || 'Recognition failed');
  rec.onend = () => callbacks.onEnd?.();
  rec.start();
  return rec;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}
