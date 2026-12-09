// @vitest-environment node
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiApp } from '../../server';

describe('Express API routes & security headers', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApiApp({ enableRateLimit: false });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('GET /api/health returns ok with security headers and hides x-powered-by', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('permissions-policy')).toContain('camera=()');
    expect(res.headers.get('x-powered-by')).toBeNull();

    const json = (await res.json()) as { ok: boolean; model: string };
    expect(json.ok).toBe(true);
    expect(typeof json.model).toBe('string');
  });

  it('POST /api/analyze-item rejects empty requests and unsupported image MIME types', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/analyze-item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(emptyRes.status).toBe(400);

    const svgRes = await fetch(`${baseUrl}/api/analyze-item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: 'PHN2Zz4=',
        imageMimeType: 'image/svg+xml',
      }),
    });
    expect(svgRes.status).toBe(400);
  });

  it('POST /api/match-items validates inputs and short-circuits empty candidate lists', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/match-items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(invalidRes.status).toBe(400);

    const emptyCandidatesRes = await fetch(`${baseUrl}/api/match-items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetItem: { id: 'LOST-1', type: 'lost', title: 'Keys' },
        candidates: [],
      }),
    });
    expect(emptyCandidatesRes.status).toBe(200);
    const data = (await emptyCandidatesRes.json()) as { matches: unknown[] };
    expect(data.matches).toEqual([]);

    const oversizedRes = await fetch(`${baseUrl}/api/match-items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetItem: { id: 'LOST-1' },
        candidates: Array.from({ length: 30 }, (_, i) => ({ id: `FND-${i}` })),
      }),
    });
    expect(oversizedRes.status).toBe(400);
  });

  it('POST /api/verification/generate and /evaluate reject invalid payloads', async () => {
    const genRes = await fetch(`${baseUrl}/api/verification/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lostItem: { id: 'LOST-1' } }),
    });
    expect(genRes.status).toBe(400);

    const evalRes = await fetch(`${baseUrl}/api/verification/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ foundItem: { id: 'FND-1' }, questions: [], answers: {} }),
    });
    expect(evalRes.status).toBe(400);
  });
});
