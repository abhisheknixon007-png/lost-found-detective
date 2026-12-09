import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  createRateLimiter,
  formatSafeGeminiError,
  isValidImageMime,
  parseSafeImagePart,
  resolveConfinedAssetPath,
  sanitizeText,
  validateAnalyzeRequest,
  validateEvaluateRequest,
  validateMatchRequest,
} from '../../server/security';
import { isSafeImageUrl } from '../utils/security';

describe('server/security utilities', () => {
  const assetsDir = path.resolve(process.cwd(), 'src/assets/images');

  it('sanitizes text by trimming and capping length', () => {
    expect(sanitizeText('  hello world  ', 5)).toBe('hello');
    expect(sanitizeText(12345)).toBe('');
    expect(sanitizeText(null)).toBe('');
  });

  it('allows only raster JPEG, PNG, and WebP MIME types', () => {
    expect(isValidImageMime('image/jpeg')).toBe(true);
    expect(isValidImageMime('image/png')).toBe(true);
    expect(isValidImageMime('image/webp')).toBe(true);
    expect(isValidImageMime('image/svg+xml')).toBe(false);
    expect(isValidImageMime('text/html')).toBe(false);
    expect(isValidImageMime(undefined)).toBe(false);
  });

  it('confines local asset resolution strictly within assets directory', () => {
    const valid = resolveConfinedAssetPath(
      '/src/assets/images/item_car_keys_1796799230306.jpg',
      assetsDir
    );
    expect(valid).toBe(path.resolve(assetsDir, 'item_car_keys_1796799230306.jpg'));

    // Path traversal attempts must be rejected
    expect(resolveConfinedAssetPath('/src/assets/images/../../package.json', assetsDir)).toBeNull();
    expect(resolveConfinedAssetPath('/src/assets/images/../server.ts', assetsDir)).toBeNull();
    expect(resolveConfinedAssetPath('/etc/passwd', assetsDir)).toBeNull();
    expect(resolveConfinedAssetPath('/src/assets/images/script.svg', assetsDir)).toBeNull();
    expect(resolveConfinedAssetPath('/src/assets/images/sub/file.jpg', assetsDir)).toBeNull();
  });

  it('rejects invalid MIME types and malformed base64 in parseSafeImagePart', () => {
    expect(() =>
      parseSafeImagePart(assetsDir, undefined, 'YWJj', 'image/svg+xml')
    ).toThrow('INVALID_IMAGE_MIME');

    expect(() =>
      parseSafeImagePart(assetsDir, undefined, '<script>alert(1)</script>', 'image/png')
    ).toThrow('INVALID_IMAGE_DATA');

    const validPart = parseSafeImagePart(
      assetsDir,
      undefined,
      'data:image/png;base64,iVBORw0KGgo=',
      'image/png'
    );
    expect(validPart).toEqual({
      inlineData: {
        mimeType: 'image/png',
        data: 'iVBORw0KGgo=',
      },
    });
  });

  it('validates analyze-item requests', () => {
    expect(validateAnalyzeRequest({}).ok).toBe(false);
    expect(
      validateAnalyzeRequest({
        imageBase64: 'YWJj',
        imageMimeType: 'image/svg+xml',
      }).ok
    ).toBe(false);

    const ok = validateAnalyzeRequest({
      type: 'found',
      category: 'Keys',
      description: 'Found Subaru key fob near Northside Park bench',
      location: 'Northside Park',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data.type).toBe('found');
      expect(ok.data.category).toBe('Keys');
    }
  });

  it('validates match-items requests and enforces candidate limits', () => {
    expect(validateMatchRequest({}).ok).toBe(false);
    expect(validateMatchRequest({ targetItem: { id: '1' }, candidates: 'not-array' }).ok).toBe(
      false
    );

    const tooMany = Array.from({ length: 26 }, (_, i) => ({ id: `c-${i}` }));
    expect(validateMatchRequest({ targetItem: { id: '1' }, candidates: tooMany }).ok).toBe(false);

    const valid = validateMatchRequest({
      targetItem: { id: 'LOST-1' },
      candidates: [{ id: 'FND-1' }],
    });
    expect(valid.ok).toBe(true);
  });

  it('validates verification evaluation requests', () => {
    expect(validateEvaluateRequest({}).ok).toBe(false);
    expect(
      validateEvaluateRequest({
        foundItem: { id: 'FND-1' },
        questions: [],
        answers: {},
      }).ok
    ).toBe(false);

    const valid = validateEvaluateRequest({
      foundItem: { id: 'FND-1' },
      questions: [{ id: 'q1', prompt: 'What is written on the tag?' }],
      answers: { q1: '  Biscuit  ' },
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.answers.q1).toBe('Biscuit');
    }
  });

  it('never leaks raw internal error messages in formatSafeGeminiError', () => {
    const res = formatSafeGeminiError(new Error('Internal secret stack trace at /root/key=123'));
    expect(res.status).toBe(502);
    expect(res.message).not.toContain('secret');
    expect(res.message).not.toContain('/root');

    const missing = formatSafeGeminiError(new Error('MISSING_API_KEY'));
    expect(missing.status).toBe(503);
    expect(missing.code).toBe('MISSING_API_KEY');
  });

  it('enforces per-IP rate limiting with 429 and Retry-After header', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
    const req = { ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } } as never;

    const makeRes = () => {
      const headers: Record<string, string> = {};
      const res = {
        statusCode: 200,
        body: null as unknown,
        setHeader: vi.fn((k: string, v: string) => {
          headers[k] = v;
        }),
        status: vi.fn(function (this: typeof res, code: number) {
          this.statusCode = code;
          return this;
        }),
        json: vi.fn(function (this: typeof res, payload: unknown) {
          this.body = payload;
          return this;
        }),
        headers,
      };
      return res;
    };

    const next = vi.fn();
    limiter(req, makeRes() as never, next);
    limiter(req, makeRes() as never, next);
    expect(next).toHaveBeenCalledTimes(2);

    const blockedRes = makeRes();
    limiter(req, blockedRes as never, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.headers['Retry-After']).toBeDefined();
  });
});

describe('client image URL safety validation', () => {
  it('accepts safe local asset paths, raster base64 data URIs, and HTTPS URLs', () => {
    expect(isSafeImageUrl('/src/assets/images/item_car_keys_1796799230306.jpg')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageUrl('https://example.com/photo.jpg')).toBe(true);
  });

  it('blocks dangerous schemes, SVG data URIs, and traversal paths', () => {
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageUrl('/src/assets/images/../../etc/passwd')).toBe(false);
    expect(isSafeImageUrl('http://insecure.example.com/photo.jpg')).toBe(false);
    expect(isSafeImageUrl('')).toBe(false);
    expect(isSafeImageUrl(undefined)).toBe(false);
  });
});
