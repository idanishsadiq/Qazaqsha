import type { Server as HttpServer, IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { Modality, type LiveServerMessage } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { liveAi } from './geminiClients.ts';

type LiveMode = 'tutor' | 'translate' | 'transcribe';

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const ALLOWED_LANG_CODES = new Set([
  'kk', 'en', 'ru', 'tr', 'uz', 'ky', 'de', 'fr', 'es', 'ar', 'zh', 'ja', 'ko', 'hi', 'ur',
]);

function safeSend(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveWebSockets(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const pathname = (req.url || '').split('?')[0];
    if (
      pathname === '/ws/live-tutor' ||
      pathname === '/ws/live-translate' ||
      pathname === '/ws/live-transcribe'
    ) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
    // Let Vite HMR or other upgrade handlers handle non-matching paths
  });

  wss.on('connection', (clientWs: WebSocket, req: IncomingMessage) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = reqUrl.pathname;
    const mode: LiveMode =
      pathname === '/ws/live-translate'
        ? 'translate'
        : pathname === '/ws/live-transcribe'
        ? 'transcribe'
        : 'tutor';

    if (!liveAi) {
      safeSend(clientWs, {
        type: 'error',
        error: 'AI_NOT_CONFIGURED',
        message: 'Live voice features require GEMINI_API_KEY on the server.',
      });
      clientWs.close(1011, 'GEMINI_API_KEY not configured');
      return;
    }

    const level = (reqUrl.searchParams.get('level') || 'A1').toUpperCase();
    const safeLevel = ['A1', 'A2', 'B1', 'B2', 'C1'].includes(level) ? level : 'A1';
    const rawVoice = reqUrl.searchParams.get('voice') || 'Kore';
    const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Kore';
    const rawTarget = (reqUrl.searchParams.get('target') || 'kk').toLowerCase();
    const targetLanguageCode = ALLOWED_LANG_CODES.has(rawTarget) ? rawTarget : 'kk';
    const scenario = (reqUrl.searchParams.get('scenario') || '').slice(0, 120).trim();
    const rawLang = (reqUrl.searchParams.get('lang') || '').toLowerCase();
    const transcribeLangs = ALLOWED_LANG_CODES.has(rawLang) ? [rawLang] : [];

    let closed = false;
    let sessionRef: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      try {
        sessionRef?.close();
      } catch {
        // Ignore close errors
      }
      sessionRef = null;
    };

    const connectPromise = (async () => {
      try {
        if (mode === 'translate') {
          const session = await liveAi.live.connect({
            model: 'gemini-4-live-translate',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              translationConfig: {
                targetLanguageCode,
                echoTargetLanguage: false,
              },
              ...(reqUrl.searchParams.get('mirrorVoice') === '0'
                ? {
                    speechConfig: {
                      voiceConfig: { prebuiltVoiceConfig: { voiceName } },
                    },
                  }
                : {}),
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'input_transcript',
                    text: content.inputTranscription.text,
                  });
                }
                if (content?.outputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'output_transcript',
                    text: content.outputTranscription.text,
                  });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend(clientWs, {
                      type: 'audio',
                      audio: part.inlineData.data,
                    });
                  }
                }
                if (content?.interrupted) {
                  safeSend(clientWs, { type: 'interrupted' });
                }
                if (content?.turnComplete) {
                  safeSend(clientWs, { type: 'turn_complete' });
                }
              },
              onerror: (ev) => {
                safeSend(clientWs, {
                  type: 'error',
                  message: ev?.message || 'Live translation connection error.',
                });
              },
              onclose: () => {
                if (!closed) {
                  safeSend(clientWs, { type: 'closed' });
                  clientWs.close();
                }
              },
            },
          });
          if (closed) {
            session.close();
            return null;
          }
          sessionRef = session;
          safeSend(clientWs, { type: 'ready', mode, targetLanguageCode });
          return session;
        }

        if (mode === 'transcribe') {
          const session = await liveAi.live.connect({
            model: 'gemini-3.5-transcribe-live',
            config: {
              responseModalities: [Modality.TEXT],
              inputAudioTranscription: {
                languageCodes: transcribeLangs,
              },
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (content?.interimInputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'interim_transcript',
                    text: content.interimInputTranscription.text,
                  });
                }
                if (content?.inputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'transcript',
                    text: content.inputTranscription.text,
                  });
                }
              },
              onerror: (ev) => {
                safeSend(clientWs, {
                  type: 'error',
                  message: ev?.message || 'Live transcription error.',
                });
              },
              onclose: () => {
                if (!closed) {
                  safeSend(clientWs, { type: 'closed' });
                  clientWs.close();
                }
              },
            },
          });
          if (closed) {
            session.close();
            return null;
          }
          sessionRef = session;
          safeSend(clientWs, { type: 'ready', mode });
          return session;
        }

        // Default: Live Voice Kazakh Tutor (gemini-4-live)
        const systemInstruction = [
          'You are the Qazaqsha Live Voice Kazakh Tutor — a warm, encouraging native-level teacher speaking standard modern Kazakh as used in Kazakhstan.',
          `Learner CEFR level: ${safeLevel}. Match your Kazakh speed and vocabulary to this level.`,
          'Keep spoken replies natural, concise (1–3 short sentences), and conversational so the dialogue flows like a real call.',
          'Never mix Russian words into Kazakh as if they were Kazakh. Gently correct mistakes with the exact standard Kazakh phrase.',
          'When explaining grammar or new words, briefly give the English meaning after the Kazakh phrase.',
          scenario ? `Active role-play scenario: ${scenario}. Stay in character naturally.` : '',
        ]
          .filter(Boolean)
          .join(' ');

        const session = await liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction,
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend(clientWs, {
                  type: 'input_transcript',
                  text: content.inputTranscription.text,
                });
              }
              if (content?.outputTranscription?.text) {
                safeSend(clientWs, {
                  type: 'output_transcript',
                  text: content.outputTranscription.text,
                });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend(clientWs, {
                    type: 'audio',
                    audio: part.inlineData.data,
                  });
                }
              }
              if (content?.interrupted) {
                safeSend(clientWs, { type: 'interrupted' });
              }
              if (content?.turnComplete) {
                safeSend(clientWs, { type: 'turn_complete' });
              }
            },
            onerror: (ev) => {
              safeSend(clientWs, {
                type: 'error',
                message: ev?.message || 'Live voice tutor error.',
              });
            },
            onclose: () => {
              if (!closed) {
                safeSend(clientWs, { type: 'closed' });
                clientWs.close();
              }
            },
          },
        });
        if (closed) {
          session.close();
          return null;
        }
        sessionRef = session;
        safeSend(clientWs, { type: 'ready', mode, level: safeLevel, voiceName });
        return session;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to start live Gemini session.';
        console.warn(`[Live WS ${mode}] Connect failed:`, msg);
        safeSend(clientWs, {
          type: 'error',
          error: 'LIVE_CONNECT_FAILED',
          message: msg,
        });
        cleanup();
        clientWs.close();
        return null;
      }
    })();

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
        };
        const session = await connectPromise;
        if (!session || closed) return;

        if (msg.audio && typeof msg.audio === 'string') {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text && typeof msg.text === 'string' && mode === 'tutor') {
          session.sendRealtimeInput({
            text: msg.text.slice(0, 800),
          });
        } else if (msg.type === 'close') {
          cleanup();
          clientWs.close();
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => cleanup());
    clientWs.on('error', () => cleanup());
  });
}
