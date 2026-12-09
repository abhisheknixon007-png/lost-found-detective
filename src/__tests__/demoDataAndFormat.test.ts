import { describe, expect, it } from 'vitest';
import { createInitialDemoData, ITEM_CATEGORIES, SAFE_PICKUP_ZONES } from '../data/demoData';
import { formatDateTime, formatRelativeTime, toLocalDateTimeInputValue } from '../utils/format';
import { isSafeImageUrl } from '../utils/security';

describe('demoData integrity', () => {
  it('loads realistic lost and found demo items covering all 5 recovery stages', () => {
    const { reports, matches, notifications } = createInitialDemoData();

    expect(reports.length).toBeGreaterThanOrEqual(8);
    expect(matches.length).toBeGreaterThanOrEqual(3);
    expect(notifications.length).toBeGreaterThanOrEqual(3);

    const lostReports = reports.filter((r) => r.type === 'lost');
    const foundReports = reports.filter((r) => r.type === 'found');
    expect(lostReports.length).toBeGreaterThan(0);
    expect(foundReports.length).toBeGreaterThan(0);

    const statuses = new Set(reports.map((r) => r.status));
    expect(statuses.has('Reported')).toBe(true);
    expect(statuses.has('Matched')).toBe(true);
    expect(statuses.has('Verification Pending')).toBe(true);
    expect(statuses.has('Verified')).toBe(true);
    expect(statuses.has('Recovered')).toBe(true);
  });

  it('links every match to existing opposite-type reports with bounded confidence scores', () => {
    const { reports, matches } = createInitialDemoData();
    const byId = new Map(reports.map((r) => [r.id, r]));

    for (const match of matches) {
      const lost = byId.get(match.lostItemId);
      const found = byId.get(match.foundItemId);
      expect(lost).toBeDefined();
      expect(found).toBeDefined();
      expect(lost?.type).toBe('lost');
      expect(found?.type).toBe('found');
      expect(match.overallConfidence).toBeGreaterThanOrEqual(0);
      expect(match.overallConfidence).toBeLessThanOrEqual(100);
    }
  });

  it('includes sealed privateDetails on found items and safe photo URLs', () => {
    const { reports } = createInitialDemoData();
    const foundWithPrivate = reports.filter((r) => r.type === 'found' && Boolean(r.privateDetails));
    expect(foundWithPrivate.length).toBeGreaterThan(0);

    for (const r of reports) {
      if (r.photoUrl) {
        expect(isSafeImageUrl(r.photoUrl)).toBe(true);
      }
    }
    expect(ITEM_CATEGORIES.length).toBeGreaterThanOrEqual(7);
    expect(SAFE_PICKUP_ZONES.length).toBeGreaterThanOrEqual(4);
  });
});

describe('date & time formatting helpers', () => {
  it('formats relative timestamps across seconds, minutes, hours, and days', () => {
    const now = Date.now();
    expect(formatRelativeTime(new Date(now - 10_000).toISOString())).toBe('Just now');
    expect(formatRelativeTime(new Date(now - 15 * 60_000).toISOString())).toBe('15m ago');
    expect(formatRelativeTime(new Date(now - 3 * 3600_000).toISOString())).toBe('3h ago');
    expect(formatRelativeTime(new Date(now - 2 * 86_400_000).toISOString())).toBe('2d ago');
    expect(formatRelativeTime('not-a-date')).toBe('not-a-date');
  });

  it('formats date strings and returns input safely when invalid', () => {
    const formatted = formatDateTime('2026-06-15T14:30:00.000Z');
    expect(formatted.length).toBeGreaterThan(4);
    expect(formatDateTime('invalid-date')).toBe('invalid-date');
  });

  it('produces valid datetime-local input strings', () => {
    const val = toLocalDateTimeInputValue(new Date(2026, 4, 9, 8, 5));
    expect(val).toBe('2026-05-09T08:05');
  });
});
