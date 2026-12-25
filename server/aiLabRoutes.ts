import { Router, type Request, type Response } from 'express';
import { ai, decisionsAi, parseGeminiApiError } from './geminiClients.ts';

export const aiLabRouter = Router();

const ALLOWED_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);

// =========================================================================
// 1. Sort, Score & Decide — gemini-decision-2 (ai.decisions.create, v1beta)
// =========================================================================
aiLabRouter.post('/decision', async (req: Request, res: Response) => {
  if (!decisionsAi) {
    res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'Scoring & decisions require GEMINI_API_KEY on the server.',
    });
    return;
  }

  const body = req.body as {
    text?: unknown;
    level?: unknown;
    taskPrompt?: unknown;
  };

  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 2500) : '';
  const level =
    typeof body?.level === 'string' && ALLOWED_LEVELS.has(body.level.toUpperCase())
      ? body.level.toUpperCase()
      : 'A1';
  const taskPrompt =
    typeof body?.taskPrompt === 'string' ? body.taskPrompt.trim().slice(0, 600) : '';

  if (!text) {
    res.status(400).json({
      error: 'INVALID_INPUT',
      message: 'Please enter a Kazakh sentence or short paragraph to evaluate.',
    });
    return;
  }

  const input = [
    taskPrompt ? `Learner prompt: ${taskPrompt}` : '',
    `Target CEFR level: ${level}`,
    `Learner Kazakh submission:\n"${text}"`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    // Run calibrated rubric scoring, error-category classification, and readiness check via gemini-decision-2
    const decision = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input,
      questions: {
        ready_for_next_level: {
          type: 'noul',
          instructions: `Does this Kazakh writing meet the standard expected of a ${level} learner with understandable meaning and mostly standard modern Kazakh?`,
          criteria: {
            true_description: 'Meaning is clear and grammar/vocabulary match or exceed the target level.',
            false_description: 'Errors obscure meaning or fall noticeably below the target level.',
          },
        },
        grammar_focus: {
          type: 'choice',
          instructions: 'Which single Kazakh language area needs the most attention in this submission?',
          criteria: {
            vowel_harmony: 'Vowel harmony & suffix pairing (үндестік заңы)',
            case_endings: 'The 7 Kazakh grammatical case endings',
            word_order: 'Kazakh SOV sentence word order',
            cyrillic_spelling: 'Kazakh Cyrillic letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і)',
            vocabulary_calques: 'Natural modern Kazakh vocabulary without Russian calques',
            politeness_register: 'Politeness register (сен vs сіз)',
          },
        },
        rubric_score: {
          type: 'score',
          instructions: `Rate this learner's Kazakh writing quality for CEFR ${level}.`,
          criteria: [
            'Unintelligible or mostly non-Kazakh.',
            'Basic attempt with major grammar or spelling errors obscuring meaning.',
            'Understandable meaning with noticeable suffix, spelling, or word-order errors.',
            'Clear, mostly accurate standard Kazakh appropriate for the level with minor slips.',
            'Natural, accurate, well-structured standard modern Kazakh exceeding level expectations.',
          ],
        },
      },
    });

    const answers = decision.answers ?? {};
    const ready = answers.ready_for_next_level;
    const focus = answers.grammar_focus;
    const rubric = answers.rubric_score;

    const focusLabels: Record<string, string> = {
      vowel_harmony: 'Vowel harmony & suffixes (үндестік заңы)',
      case_endings: 'Case endings (7 Kazakh cases)',
      word_order: 'Word order (SOV)',
      cyrillic_spelling: 'Kazakh Cyrillic spelling (ә, ғ, қ, ң, ө, ұ, ү, һ, і)',
      vocabulary_calques: 'Natural vocabulary & avoiding Russian calques',
      politeness_register: 'Politeness register (сен vs сіз)',
    };

    const namedFocusProbs: Record<string, number> = {};
    if (focus?.type === 'choice' && focus.probabilities) {
      for (const [k, v] of Object.entries(focus.probabilities)) {
        namedFocusProbs[focusLabels[k] || k] = v;
      }
    }

    res.json({
      model: 'gemini-decision-2',
      level,
      decisions: {
        ready_for_next_level:
          ready?.type === 'noul'
            ? { answer: ready.noul >= 0.5, probability: ready.noul, confidence: ready.confidence }
            : null,
        grammar_focus:
          focus?.type === 'choice'
            ? {
                answer: focusLabels[focus.choice] || focus.choice,
                choiceKey: focus.choice,
                confidence: focus.confidence,
                probabilities: namedFocusProbs,
              }
            : null,
        rubric_score:
          rubric?.type === 'score'
            ? {
                answer: (rubric.score + 1).toFixed(1),
                rawIndex: rubric.score,
                confidence: rubric.confidence,
                probabilities: rubric.probabilities,
              }
            : null,
      },
    });
  } catch (err) {
    const parsed = parseGeminiApiError(err);
    console.warn('[AI Lab /decision] Failed:', parsed.message);
    res.status(parsed.status).json({
      error: parsed.isQuota ? 'QUOTA_EXCEEDED' : parsed.isAuth ? 'API_KEY_INVALID' : 'DECISION_FAILED',
      message: parsed.isQuota
        ? 'Daily Gemini quota reached for scoring. Please try again later.'
        : 'Could not score this writing sample right now.',
    });
  }
});

// =========================================================================
// 2. Analyze Docs & Files — gemini-helium via Interactions API
// =========================================================================
const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

aiLabRouter.post('/analyze-doc', async (req: Request, res: Response) => {
  if (!ai) {
    res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'Document analysis requires GEMINI_API_KEY on the server.',
    });
    return;
  }

  const body = req.body as {
    fileName?: unknown;
    mimeType?: unknown;
    base64Data?: unknown;
    textContent?: unknown;
    question?: unknown;
  };

  const fileName = typeof body?.fileName === 'string' ? body.fileName.slice(0, 140) : 'document';
  const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.split(';')[0].trim().toLowerCase() : '';
  const question =
    typeof body?.question === 'string' && body.question.trim()
      ? body.question.trim().slice(0, 1200)
      : 'Summarize the key points of this file, extract useful Kazakh vocabulary or phrases with English translations (if present), and suggest 3 study takeaways.';

  const base64Data =
    typeof body?.base64Data === 'string'
      ? body.base64Data.replace(/^data:[^;]+;base64,/i, '').trim()
      : '';
  const textContent = typeof body?.textContent === 'string' ? body.textContent.slice(0, 60_000) : '';

  if (!base64Data && !textContent) {
    res.status(400).json({
      error: 'INVALID_FILE',
      message: 'Please attach a supported document or paste text to analyze.',
    });
    return;
  }

  if (base64Data && base64Data.length > 14_000_000) {
    res.status(400).json({
      error: 'FILE_TOO_LARGE',
      message: 'Please upload a file smaller than 10 MB.',
    });
    return;
  }

  const systemInstruction =
    'You are the Qazaqsha Document & Study Assistant. Analyze the provided document thoroughly and clearly in structured Markdown. Preserve authentic Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) and explain unfamiliar Kazakh terms accurately. Never fabricate quotes not present in the file.';

  try {
    const inputParts: Array<Record<string, unknown>> = [];

    if (textContent && !base64Data) {
      inputParts.push({
        type: 'text',
        text: `File name: ${fileName}\n\nDocument content:\n${textContent}\n\nTask: ${question}`,
      });
    } else if (base64Data) {
      const mime = ALLOWED_DOC_MIMES.has(rawMime) ? rawMime : 'application/pdf';
      if (mime === 'application/pdf') {
        inputParts.push({
          type: 'document',
          data: base64Data,
          mime_type: mime,
        });
      } else if (mime.startsWith('image/')) {
        inputParts.push({
          type: 'image',
          data: base64Data,
          mime_type: mime,
        });
      } else if (mime.startsWith('text/') || mime === 'application/json') {
        const decodedText = Buffer.from(base64Data, 'base64').toString('utf8').slice(0, 60_000);
        inputParts.push({
          type: 'text',
          text: `File name: ${fileName}\n\n${decodedText}`,
        });
      } else {
        // Office formats (docx, xlsx, pptx) passed as document inline data
        inputParts.push({
          type: 'document',
          data: base64Data,
          mime_type: mime,
        });
      }
      inputParts.push({
        type: 'text',
        text: `File name: ${fileName}\n\n${question}`,
      });
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputParts as Parameters<typeof ai.interactions.create>[0]['input'],
      store: false,
    });

    res.json({
      model: 'gemini-helium',
      fileName,
      analysis: interaction.output_text || 'No text analysis was returned for this file.',
    });
  } catch (err) {
    const parsed = parseGeminiApiError(err);
    console.warn('[AI Lab /analyze-doc] Failed:', parsed.message);
    res.status(parsed.status).json({
      error: parsed.isQuota ? 'QUOTA_EXCEEDED' : parsed.isAuth ? 'API_KEY_INVALID' : 'DOC_ANALYSIS_FAILED',
      message: parsed.isQuota
        ? 'Daily Gemini quota reached for document analysis.'
        : 'Could not analyze this file. Try a PDF, image, or plain text file under 10 MB.',
    });
  }
});

// =========================================================================
// 3. Smart Search & Match — gemini-embedding-2 cosine similarity
// =========================================================================
interface CorpusItem {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  text: string;
  category?: string;
  level?: string;
}

const embeddingCache = new Map<string, number[]>();
const MAX_EMBEDDING_CACHE = 400;

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function getCacheKey(text: string): string {
  return text.trim().toLowerCase().slice(0, 300);
}

aiLabRouter.post('/semantic-search', async (req: Request, res: Response) => {
  if (!ai) {
    res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'Smart semantic search requires GEMINI_API_KEY on the server.',
    });
    return;
  }

  const body = req.body as {
    query?: unknown;
    items?: unknown;
    topK?: unknown;
  };

  const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 300) : '';
  const topK =
    typeof body?.topK === 'number' && Number.isFinite(body.topK)
      ? Math.max(1, Math.min(20, Math.round(body.topK)))
      : 8;

  if (!query) {
    res.status(400).json({ error: 'INVALID_QUERY', message: 'Please enter a search query.' });
    return;
  }

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const items: CorpusItem[] = rawItems
    .slice(0, 80)
    .filter((x): x is CorpusItem => typeof x === 'object' && x !== null && 'text' in x && 'title' in x)
    .map((x, idx) => ({
      id: String(x.id || `item-${idx}`),
      kind: String(x.kind || 'entry').slice(0, 32),
      title: String(x.title || '').slice(0, 140),
      subtitle: String(x.subtitle || '').slice(0, 220),
      text: String(x.text || '').slice(0, 400),
      category: typeof x.category === 'string' ? x.category.slice(0, 80) : undefined,
      level: typeof x.level === 'string' ? x.level.slice(0, 8) : undefined,
    }));

  if (items.length === 0) {
    res.status(400).json({ error: 'EMPTY_CORPUS', message: 'No items provided to search.' });
    return;
  }

  try {
    // Always embed query
    const queryResult = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [query],
    });
    const queryVec = queryResult.embeddings?.[0]?.values;
    if (!queryVec || queryVec.length === 0) {
      throw new Error('Empty embedding vector returned for query.');
    }

    // Embed only uncached items in a single batch
    const missingIndices: number[] = [];
    const missingTexts: string[] = [];
    items.forEach((item, i) => {
      if (!embeddingCache.has(getCacheKey(item.text))) {
        missingIndices.push(i);
        missingTexts.push(item.text);
      }
    });

    if (missingTexts.length > 0) {
      const chunkSize = 40;
      for (let start = 0; start < missingTexts.length; start += chunkSize) {
        const chunkTexts = missingTexts.slice(start, start + chunkSize);
        const chunkIndices = missingIndices.slice(start, start + chunkSize);
        const batchRes = await ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: chunkTexts,
        });
        (batchRes.embeddings ?? []).forEach((emb, j) => {
          const vals = emb?.values;
          if (!vals || vals.length === 0) return;
          const itemIdx = chunkIndices[j];
          const key = getCacheKey(items[itemIdx].text);
          if (embeddingCache.size >= MAX_EMBEDDING_CACHE) {
            const oldest = embeddingCache.keys().next().value;
            if (oldest) embeddingCache.delete(oldest);
          }
          embeddingCache.set(key, vals);
        });
      }
    }

    const scored = items
      .map((item) => {
        const vec = embeddingCache.get(getCacheKey(item.text));
        const similarity = vec ? cosineSimilarity(queryVec, vec) : 0;
        return {
          ...item,
          score: Number(similarity.toFixed(4)),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    res.json({
      model: 'gemini-embedding-2',
      query,
      results: scored,
    });
  } catch (err) {
    const parsed = parseGeminiApiError(err);
    console.warn('[AI Lab /semantic-search] Failed:', parsed.message);
    res.status(parsed.status).json({
      error: parsed.isQuota ? 'QUOTA_EXCEEDED' : parsed.isAuth ? 'API_KEY_INVALID' : 'EMBEDDING_FAILED',
      message: parsed.isQuota
        ? 'Daily Gemini quota reached for semantic search.'
        : 'Could not run semantic search right now.',
    });
  }
});

// =========================================================================
// 4. Google Search Grounding — gemini-helium + google_search tool
// =========================================================================
aiLabRouter.post('/search-grounded', async (req: Request, res: Response) => {
  if (!ai) {
    res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'Live web search requires GEMINI_API_KEY on the server.',
    });
    return;
  }

  const body = req.body as { query?: unknown };
  const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 600) : '';
  if (!query) {
    res.status(400).json({ error: 'INVALID_QUERY', message: 'Please enter a question to search.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are the Qazaqsha Live Kazakhstan & Language Search Assistant. Answer clearly and accurately using grounded Google Search results. Preserve authentic Kazakh Cyrillic (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) where relevant and cite factual details naturally.',
      input: query,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const sources: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      model: 'gemini-helium',
      query,
      answer: interaction.output_text || 'No grounded answer returned.',
      sources,
    });
  } catch (err) {
    const parsed = parseGeminiApiError(err);
    console.warn('[AI Lab /search-grounded] Failed:', parsed.message);
    res.status(parsed.status).json({
      error: parsed.isQuota ? 'QUOTA_EXCEEDED' : parsed.isAuth ? 'API_KEY_INVALID' : 'SEARCH_FAILED',
      message: parsed.isQuota
        ? 'Daily Gemini quota reached for live web search.'
        : 'Could not run grounded Google Search right now.',
    });
  }
});
