import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  createRateLimiter,
  formatSafeGeminiError,
  parseSafeImagePart,
  sanitizeText,
  securityHeadersMiddleware,
  validateAnalyzeRequest,
  validateEvaluateRequest,
  validateMatchRequest,
} from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const ASSETS_BASE_DIR = path.resolve(__dirname, 'src/assets/images');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = status === 429 || (typeof status === 'number' && status >= 500);
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function compactReportForPrompt(item: Record<string, unknown>) {
  return {
    id: sanitizeText(item.id, 64),
    type: item.type === 'found' ? 'found' : 'lost',
    title: sanitizeText(item.title, 160),
    category: sanitizeText(item.category, 60),
    description: sanitizeText(item.description, 1500),
    color: sanitizeText(item.color, 120),
    brandOrMarks: sanitizeText(item.brandOrMarks, 300),
    location: sanitizeText(item.location, 240),
    timestamp: sanitizeText(item.timestamp, 80),
    extractedAttributes: item.extractedAttributes ?? undefined,
  };
}

export function createApiApp(options?: { enableRateLimit?: boolean }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '10mb' }));

  const enableRateLimit = options?.enableRateLimit ?? true;
  if (enableRateLimit) {
    const apiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40 });
    app.use('/api/analyze-item', apiLimiter);
    app.use('/api/match-items', apiLimiter);
    app.use('/api/verification', apiLimiter);
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  // 1. Multimodal Item Attribute Extraction
  app.post('/api/analyze-item', async (req, res) => {
    try {
      const validation = validateAnalyzeRequest(req.body ?? {});
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error, code: 'VALIDATION_ERROR' });
      }

      const {
        type,
        category,
        description,
        color,
        brandOrMarks,
        location,
        timestamp,
        imageBase64,
        imageMimeType,
      } = validation.data;

      const parts: Array<Record<string, unknown>> = [];
      const imgPart = parseSafeImagePart(ASSETS_BASE_DIR, undefined, imageBase64, imageMimeType);
      if (imgPart) {
        parts.push(imgPart);
      }

      const ai = getGeminiClient();

      const prompt = [
        `You are an expert Lost & Found investigator analyzing a ${type === 'found' ? 'FOUND' : 'LOST'} item report.`,
        'Extract clean, factual, structured attributes from the provided description and photo (if attached).',
        'If a photo is provided, prioritize visual evidence from the photo and merge it with the reporter text.',
        `Reporter-selected category: ${category || 'Unspecified'}`,
        `Reporter-noted color: ${color || 'Unspecified'}`,
        `Reporter-noted brand or marks: ${brandOrMarks || 'None provided'}`,
        `Location: ${location || 'Unspecified'}`,
        `Timestamp: ${timestamp || 'Unspecified'}`,
        `Description: ${description || 'No text description provided.'}`,
        'Produce a concise case title (4-8 words), normalized category (one of: Phone, Wallet, Backpack, Keys, Laptop, Umbrella, Earbuds, Accessories, Other), primary color, material, detected brand, 3-5 concrete distinguishing features, and a crisp 1-2 sentence investigator summary.',
      ].join('\n');

      parts.push({ text: prompt });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                conciseTitle: { type: Type.STRING },
                category: { type: Type.STRING },
                color: { type: Type.STRING },
                material: { type: Type.STRING },
                brand: { type: Type.STRING },
                distinguishingFeatures: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                summary: { type: Type.STRING },
              },
              required: [
                'conciseTitle',
                'category',
                'color',
                'material',
                'brand',
                'distinguishingFeatures',
                'summary',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ extracted: parsed });
    } catch (err) {
      console.error('[api/analyze-item] error:', err);
      const formatted = formatSafeGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 2. Smart Matching Engine
  app.post('/api/match-items', async (req, res) => {
    try {
      const validation = validateMatchRequest(req.body ?? {});
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error, code: 'VALIDATION_ERROR' });
      }

      const { targetItem, candidates } = validation;
      if (candidates.length === 0) {
        return res.json({ matches: [] });
      }

      const ai = getGeminiClient();

      const compactTarget = compactReportForPrompt(targetItem);
      const compactCandidates = candidates.map((c) => compactReportForPrompt(c));

      const parts: Array<Record<string, unknown>> = [];
      const targetImg = parseSafeImagePart(ASSETS_BASE_DIR, targetItem.photoUrl);
      if (targetImg) {
        parts.push({ text: `Photo of target item (${compactTarget.id}):` });
        parts.push(targetImg);
      }

      for (const candidate of candidates.slice(0, 6)) {
        const cImg = parseSafeImagePart(ASSETS_BASE_DIR, candidate.photoUrl);
        if (cImg) {
          parts.push({ text: `Photo of candidate item (${sanitizeText(candidate.id, 64)}):` });
          parts.push(cImg);
        }
      }

      const prompt = [
        'You are the Lost & Found Detective Smart Matching Engine.',
        'Compare the TARGET item against every opposite-type CANDIDATE item.',
        'Score each candidate rigorously from 0 to 100 across 4 dimensions:',
        '1. visualAttributeScore (category, color, material, brand, distinguishing marks, photo cues)',
        '2. descriptionScore (semantic overlap of item details and context)',
        '3. timeProximityScore (how plausibly close the lost and found timestamps are; a found item normally occurs at or after the lost timestamp, or within a small reporting window)',
        '4. locationProximityScore (same venue, transit line, adjacent district, or plausible commuter corridor)',
        'Compute overallConfidence (0-100). Completely different categories (e.g., keys vs laptop) MUST score under 15.',
        'Return ONLY candidates with overallConfidence >= 30, sorted highest to lowest, maximum 5 matches.',
        'For each match, write a concise 1-2 sentence explanation of why they match, plus 2-4 concrete sharedClues and any notable discrepancies.',
        `TARGET ITEM:\n${JSON.stringify(compactTarget, null, 2)}`,
        `CANDIDATE ITEMS:\n${JSON.stringify(compactCandidates, null, 2)}`,
      ].join('\n\n');

      parts.push({ text: prompt });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                matches: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      candidateId: { type: Type.STRING },
                      overallConfidence: { type: Type.INTEGER },
                      visualAttributeScore: { type: Type.INTEGER },
                      descriptionScore: { type: Type.INTEGER },
                      timeProximityScore: { type: Type.INTEGER },
                      locationProximityScore: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      sharedClues: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      discrepancies: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      'candidateId',
                      'overallConfidence',
                      'visualAttributeScore',
                      'descriptionScore',
                      'timeProximityScore',
                      'locationProximityScore',
                      'explanation',
                      'sharedClues',
                      'discrepancies',
                    ],
                  },
                },
              },
              required: ['matches'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{"matches":[]}').trim());
      return res.json({ matches: parsed.matches ?? [] });
    } catch (err) {
      console.error('[api/match-items] error:', err);
      const formatted = formatSafeGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 3. Agentic Ownership Verification — Question Generation
  app.post('/api/verification/generate', async (req, res) => {
    try {
      const { lostItem, foundItem, matchExplanation } = req.body ?? {};

      if (
        !lostItem ||
        typeof lostItem !== 'object' ||
        Array.isArray(lostItem) ||
        !foundItem ||
        typeof foundItem !== 'object' ||
        Array.isArray(foundItem)
      ) {
        return res
          .status(400)
          .json({ error: 'Both lostItem and foundItem are required.', code: 'VALIDATION_ERROR' });
      }

      const ai = getGeminiClient();

      const parts: Array<Record<string, unknown>> = [];
      const foundImg = parseSafeImagePart(ASSETS_BASE_DIR, foundItem.photoUrl);
      if (foundImg) {
        parts.push({ text: 'Photo of the FOUND item in custody:' });
        parts.push(foundImg);
      }

      const prompt = [
        'You are an autonomous Lost & Found ownership verification agent.',
        'Generate 4 sharp, specific ownership verification questions to test whether the claimant is the true owner of the FOUND item.',
        'CRITICAL SECURITY RULES:',
        '- Questions MUST be answerable ONLY by the true owner (e.g., contents inside pockets/compartments, engravings, initials, lockscreen wallpaper, hidden tag, exact key count, specific wear/sticker/card inside).',
        '- NEVER reveal or hint at the correct answers in the question wording!',
        '- Do NOT ask trivial questions already publicly obvious from the lost listing title.',
        '- Also produce a sealed evaluatorRubric (internal grading guidance summarizing what a true owner should know based on the found item and private finder notes). The UI will NEVER show evaluatorRubric to the claimant.',
        `LOST REPORT:\n${JSON.stringify(compactReportForPrompt(lostItem), null, 2)}`,
        `FOUND REPORT (INCLUDING SEALED FINDER NOTES):\n${JSON.stringify(
          {
            ...compactReportForPrompt(foundItem),
            privateDetails:
              sanitizeText(foundItem.privateDetails, 1500) ||
              'No extra sealed notes provided; rely on visual details, interior contents, and purchase/usage specifics.',
          },
          null,
          2
        )}`,
        `MATCH CONTEXT: ${sanitizeText(matchExplanation, 500) || 'High-confidence match.'}`,
      ].join('\n\n');

      parts.push({ text: prompt });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      prompt: { type: Type.STRING },
                      focusArea: { type: Type.STRING },
                    },
                    required: ['id', 'prompt', 'focusArea'],
                  },
                },
                evaluatorRubric: { type: Type.STRING },
              },
              required: ['questions', 'evaluatorRubric'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      console.error('[api/verification/generate] error:', err);
      const formatted = formatSafeGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // 4. Agentic Ownership Verification — Answer Evaluation
  app.post('/api/verification/evaluate', async (req, res) => {
    try {
      const validation = validateEvaluateRequest(req.body ?? {});
      if (!validation.ok) {
        return res.status(400).json({ error: validation.error, code: 'VALIDATION_ERROR' });
      }

      const { lostItem, foundItem, evaluatorRubric } = req.body ?? {};
      const { questions, answers } = validation;

      const ai = getGeminiClient();

      const qaPairs = questions.map((q) => ({
        question: q.prompt,
        claimantAnswer: answers[q.id] || '(No answer provided)',
      }));

      const prompt = [
        'You are the Lost & Found Detective ownership adjudication agent.',
        'Evaluate the claimant answers against the FOUND item details, sealed private finder notes, and evaluator rubric.',
        'Return one verdict:',
        '- "verified": Claimant provided specific, accurate, consistent details strongly proving ownership.',
        '- "needs_more_info": Answers are partially consistent or plausible but vague/incomplete; ask one targeted follow-up question.',
        '- "rejected": Answers directly contradict the found item or sealed finder notes, or are guesses/empty.',
        'ABSOLUTE CONFIDENTIALITY RULE:',
        '- NEVER reveal, quote, or leak the correct answers or sealed finder details in your reasoning or followUpQuestion!',
        '- Even when rejecting or asking for more info, only speak in high-level terms (e.g., "The interior contents described did not align with our custody record").',
        `FOUND ITEM CUSTODY RECORD:\n${JSON.stringify(
          {
            ...compactReportForPrompt(foundItem as Record<string, unknown>),
            privateDetails:
              sanitizeText((foundItem as Record<string, unknown>).privateDetails, 1500) ||
              'None recorded',
          },
          null,
          2
        )}`,
        `LOST ITEM REPORT:\n${JSON.stringify(
          lostItem && typeof lostItem === 'object'
            ? compactReportForPrompt(lostItem as Record<string, unknown>)
            : {},
          null,
          2
        )}`,
        `SEALED EVALUATOR RUBRIC:\n${sanitizeText(evaluatorRubric, 2000) || 'Evaluate specificity, internal consistency, and alignment with custody record.'}`,
        `CLAIMANT Q&A:\n${JSON.stringify(qaPairs, null, 2)}`,
      ].join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Never reveal any secret or sealed custody details to the claimant in your reasoning. Keep reasoning concise (2-3 sentences), fair, and professional.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: {
                  type: Type.STRING,
                  enum: ['verified', 'needs_more_info', 'rejected'],
                },
                confidenceScore: { type: Type.INTEGER },
                reasoning: { type: Type.STRING },
                followUpQuestion: { type: Type.STRING },
              },
              required: ['verdict', 'confidenceScore', 'reasoning'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      console.error('[api/verification/evaluate] error:', err);
      const formatted = formatSafeGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  return app;
}

export async function createServer() {
  const app = createApiApp({ enableRateLimit: true });

  // Vite dev middleware or static production build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lost & Found Detective server running on http://0.0.0.0:${PORT}`);
  });
}

const isDirectEntry =
  process.env.VITEST !== 'true' &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  createServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
