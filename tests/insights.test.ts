import { describe, expect, test } from 'vitest';
import { formatInsightMoney, formatInsightWhen } from '@/lib/insights/format';
import { hebrewStatus } from '@/lib/insights/labels';
import { displayName, redactPii } from '@/lib/pii';
import { briefingPayload } from '@/lib/health';
import { mondayQuoteStage } from '@/lib/quote-followup';

describe('insights', () => {
  test('money, dates, and statuses read in Hebrew', () => {
    expect(formatInsightMoney(9_600_000)).toBe('9.6 מיליון ₪');
    expect(formatInsightMoney(92_000)).toBe('92 אלף ₪');
    expect(formatInsightWhen('2026-12-20', new Date('2026-12-25T12:00:00+02:00'))).toBe('לפני 5 ימים');
    expect(formatInsightWhen('2026-12-26', new Date('2026-12-25T12:00:00+02:00'))).toBe('מחר');
    expect(hebrewStatus('FOLLOW UP')).toBe('במעקב');
    expect(hebrewStatus('Working on it')).toBe('בעבודה');
    expect(mondayQuoteStage('יש להכין הצעה')).toBe('draft');
    expect(mondayQuoteStage('ממתין להחלטת לקוח')).toBe('negotiation');
  });

  test('digit-only names stay hidden, and the briefing carries summary sentences', () => {
    expect(displayName('501234567')).toBe('פריט בלי שם');
    expect(displayName('1[phone removed]67455')).toBe('פריט בלי שם');
    expect(redactPii('501234567')).toBe('מספר מוסתר');
    const body = briefingPayload(new Date('2026-12-25T12:00:00+02:00'));
    expect(Array.isArray(body.summary)).toBe(true);
    expect(body.summary.length).toBeGreaterThan(0);
    expect(body.summary.length).toBeLessThanOrEqual(7);
    expect(JSON.stringify(body.summary)).not.toMatch(/@|050/);
  });
});
