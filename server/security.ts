import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB binary payload
const MAX_TEXT_LENGTH = 2000;
const MAX_CANDIDATES = 25;
const MAX_QUESTIONS = 10;

export function sanitizeText(value: unknown, maxLen = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isValidImageMime(mime: unknown): mime is string {
  return typeof mime === 'string' && ALLOWED_IMAGE_MIMES.has(mime.toLowerCase());
}

/**
 * Resolves a local asset image strictly confined inside assetsBaseDir
 * using normalized path resolution and trailing path.sep boundary verification.
 */
export function resolveConfinedAssetPath(
  imageUrl: string,
  assetsBaseDir: string
): string | null {
  if (!imageUrl.startsWith('/src/assets/images/')) {
    return null;
  }
  const relativeName = imageUrl.slice('/src/assets/images/'.length);
  if (!relativeName || relativeName.includes('/') || relativeName.includes('\\') || relativeName.includes('..')) {
    return null;
  }
  const ext = path.extname(relativeName).toLowerCase();
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return null;
  }
  const normalizedBase = path.resolve(assetsBaseDir);
  const resolved = path.resolve(normalizedBase, relativeName);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return resolved;
}

export function parseSafeImagePart(
  assetsBaseDir: string,
  imageUrl?: unknown,
  imageBase64?: unknown,
  imageMimeType?: unknown
): { inlineData: { mimeType: string; data: string } } | null {
  if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
    if (!isValidImageMime(imageMimeType)) {
      throw new Error('INVALID_IMAGE_MIME');
    }
    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1] ?? ''
      : imageBase64;
    if (!cleanBase64 || cleanBase64.length > MAX_BASE64_LENGTH) {
      throw new Error('IMAGE_TOO_LARGE');
    }
    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(cleanBase64)) {
      throw new Error('INVALID_IMAGE_DATA');
    }
    return {
      inlineData: {
        mimeType: imageMimeType.toLowerCase(),
        data: cleanBase64,
      },
    };
  }

  if (typeof imageUrl === 'string' && imageUrl.startsWith('data:')) {
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(
      imageUrl
    );
    if (match && match[2].length <= MAX_BASE64_LENGTH) {
      return {
        inlineData: {
          mimeType: match[1].toLowerCase(),
          data: match[2],
        },
      };
    }
    return null;
  }

  if (typeof imageUrl === 'string') {
    const resolvedPath = resolveConfinedAssetPath(imageUrl, assetsBaseDir);
    if (resolvedPath && fs.existsSync(resolvedPath)) {
      const data = fs.readFileSync(resolvedPath).toString('base64');
      const ext = path.extname(resolvedPath).toLowerCase();
      const mimeType =
        ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return {
        inlineData: {
          mimeType,
          data,
        },
      };
    }
  }

  return null;
}

export function validateAnalyzeRequest(body: Record<string, unknown>): {
  ok: true;
  data: {
    type: 'lost' | 'found';
    category: string;
    description: string;
    color: string;
    brandOrMarks: string;
    location: string;
    timestamp: string;
    imageBase64?: string;
    imageMimeType?: string;
  };
} | { ok: false; error: string } {
  const description = sanitizeText(body.description, MAX_TEXT_LENGTH);
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : undefined;
  const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType : undefined;

  if (!description && !imageBase64) {
    return {
      ok: false,
      error: 'Provide either an item description or a photo to analyze.',
    };
  }

  if (imageBase64 && !isValidImageMime(imageMimeType)) {
    return {
      ok: false,
      error: 'Only JPG, PNG, and WebP images are supported.',
    };
  }

  if (imageBase64 && imageBase64.length > MAX_BASE64_LENGTH + 64) {
    return {
      ok: false,
      error: 'Uploaded image exceeds the 6 MB maximum size.',
    };
  }

  return {
    ok: true,
    data: {
      type: body.type === 'found' ? 'found' : 'lost',
      category: sanitizeText(body.category, 60) || 'Other',
      description,
      color: sanitizeText(body.color, 120),
      brandOrMarks: sanitizeText(body.brandOrMarks, 300),
      location: sanitizeText(body.location, 240),
      timestamp: sanitizeText(body.timestamp, 80),
      imageBase64,
      imageMimeType,
    },
  };
}

export function validateMatchRequest(body: Record<string, unknown>): {
  ok: true;
  targetItem: Record<string, unknown>;
  candidates: Array<Record<string, unknown>>;
} | { ok: false; error: string } {
  const { targetItem, candidates } = body;
  if (!targetItem || typeof targetItem !== 'object' || Array.isArray(targetItem)) {
    return { ok: false, error: 'A valid targetItem object is required.' };
  }
  if (!Array.isArray(candidates)) {
    return { ok: false, error: 'candidates must be an array.' };
  }
  if (candidates.length > MAX_CANDIDATES) {
    return {
      ok: false,
      error: `Too many candidates provided (maximum ${MAX_CANDIDATES}).`,
    };
  }
  const validCandidates = candidates.filter(
    (c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object' && !Array.isArray(c)
  );
  return {
    ok: true,
    targetItem: targetItem as Record<string, unknown>,
    candidates: validCandidates,
  };
}

export function validateEvaluateRequest(body: Record<string, unknown>): {
  ok: true;
  questions: Array<{ id: string; prompt: string }>;
  answers: Record<string, string>;
} | { ok: false; error: string } {
  const { foundItem, questions, answers } = body;
  if (!foundItem || typeof foundItem !== 'object' || Array.isArray(foundItem)) {
    return { ok: false, error: 'foundItem is required.' };
  }
  if (!Array.isArray(questions) || questions.length === 0 || questions.length > MAX_QUESTIONS) {
    return {
      ok: false,
      error: `Provide between 1 and ${MAX_QUESTIONS} verification questions.`,
    };
  }
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { ok: false, error: 'answers must be an object mapping question IDs to responses.' };
  }

  const sanitizedQuestions = questions
    .filter(
      (q): q is { id: string; prompt: string } =>
        Boolean(q) &&
        typeof (q as { id?: unknown }).id === 'string' &&
        typeof (q as { prompt?: unknown }).prompt === 'string'
    )
    .map((q) => ({
      id: sanitizeText(q.id, 64),
      prompt: sanitizeText(q.prompt, 500),
    }));

  if (sanitizedQuestions.length === 0) {
    return { ok: false, error: 'No valid verification questions were provided.' };
  }

  const sanitizedAnswers: Record<string, string> = {};
  for (const q of sanitizedQuestions) {
    const rawAns = (answers as Record<string, unknown>)[q.id];
    sanitizedAnswers[q.id] = sanitizeText(rawAns, 1000);
  }

  return { ok: true, questions: sanitizedQuestions, answers: sanitizedAnswers };
}

export function formatSafeGeminiError(err: unknown): {
  status: number;
  message: string;
  code: string;
} {
  if (err instanceof Error) {
    if (err.message === 'MISSING_API_KEY') {
      return {
        status: 503,
        code: 'MISSING_API_KEY',
        message:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run live AI analysis.',
      };
    }
    if (err.message === 'INVALID_IMAGE_MIME') {
      return {
        status: 400,
        code: 'INVALID_IMAGE_MIME',
        message: 'Unsupported image format. Upload a JPG, PNG, or WebP image.',
      };
    }
    if (err.message === 'IMAGE_TOO_LARGE') {
      return {
        status: 413,
        code: 'IMAGE_TOO_LARGE',
        message: 'Uploaded image exceeds the 6 MB maximum size.',
      };
    }
    if (err.message === 'INVALID_IMAGE_DATA') {
      return {
        status: 400,
        code: 'INVALID_IMAGE_DATA',
        message: 'Uploaded image data could not be decoded.',
      };
    }
  }

  const anyErr = err as { status?: number; message?: string };
  const rawMessage = anyErr?.message || '';
  const status = anyErr?.status;

  if (status === 400 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message:
        'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Permission denied by the Gemini API. Check your API key permissions in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'AI rate limit reached. Please wait a few seconds and retry.',
    };
  }
  return {
    status: 502,
    code: 'GEMINI_ERROR',
    message: 'AI analysis could not be completed right now. Please try again shortly.',
  };
}

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  next();
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      // Prune stale keys periodically to bound memory
      if (hits.size > 500) {
        for (const [k, v] of hits.entries()) {
          if (now >= v.resetAt) hits.delete(k);
        }
      }
      next();
      return;
    }

    if (entry.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    entry.count += 1;
    next();
  };
}
