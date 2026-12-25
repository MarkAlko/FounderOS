import { describe, expect, test } from 'vitest';
import { mondayQuoteStage, quotesFollowUp } from '@/lib/quote-followup';
import { HEALTH_THRESHOLDS } from '@/lib/health-thresholds';
import { briefingPayload } from '@/lib/health';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import type { SumitSnapshot } from '@/lib/management-snapshots';

const now = new Date('2026-12-24T12:00:00.000Z');

const monday: MondaySnapshot = {
  generatedAt: now.toISOString(),
  tasks: [],
  leads: [],
  quotes: [
    { id: 'q1', client: 'לקוח אלון', board: 'ה', status: 'נשלח', amount: 1000, company: 'מ.ר.ק ביצוע', sentAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-10T10:00:00.000Z' },
    { id: 'q2', client: 'לקוח ב', board: 'ה', status: 'משא ומתן', amount: 2000, company: 'סופרווד ישראל', sentAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-20T10:00:00.000Z' },
    { id: 'q3', client: 'לקוח ג', board: 'ה', status: 'נסגר', amount: 500, company: 'דגל העתיד', sentAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z' },
  ],
  financeSummary: { boards: [] },
};

const sumit: SumitSnapshot = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  windowDays: 60,
  windowStart: '2026-10-25',
  source: 'בוט',
  quotes: [
    { id: 's1', company: 'מ.ר.ק ביצוע', clientName: 'לקוח אלון', project: 'אתר', amountBeforeVat: 1000, status: 'sent', date: '2026-12-01', quoteNumber: null, sourceBot: 'בוט' },
    { id: 's2', company: 'דגל העתיד', clientName: 'לקוח ד', project: 'גג', amountBeforeVat: 800, status: 'sent', date: '2026-12-20', quoteNumber: null, sourceBot: 'בוט' },
  ],
  errors: [],
};

describe('quote follow-up', () => {
  test('status mapping, dedupe, and the 7 and 21 day rules', () => {
    expect(mondayQuoteStage('נשלח')).toBe('sent');
    expect(mondayQuoteStage('במעקב')).toBe('followup');
    expect(mondayQuoteStage('משא ומתן')).toBe('negotiation');
    expect(mondayQuoteStage('נסגר')).toBe('won');
    expect(mondayQuoteStage('נדחה')).toBe('lost');
    expect(HEALTH_THRESHOLDS.quoteFollowUp).toEqual({ needsDays: 7, riskDays: 21 });

    const view = quotesFollowUp(monday, sumit, now);
    expect(view.rows.filter((row) => row.matched)).toHaveLength(1);
    expect(view.rows.some((row) => row.id === 'sumit:s1')).toBe(false);
    expect(view.rows.find((row) => row.id === 'monday:q1')?.urgencyLabel).toBe('דורש מעקב');
    expect(view.rows.find((row) => row.id === 'monday:q2')?.urgencyLabel).toBe('בסיכון');
    expect(view.winRate).toBeNull();
    expect(view.avgDaysToClose).toBeNull();
    expect(view.winRateReason).toContain('פחות מ־3');
    expect(JSON.stringify(view.top)).not.toMatch(/@|050/);
  });

  test('the briefing carries a follow-up block and keeps the old fields', () => {
    const body = briefingPayload(now);
    expect(body).toHaveProperty('health.quotes');
    expect(body.quotesFollowUp).toHaveProperty('count');
    expect(body.quotesFollowUp).toHaveProperty('totalAmount');
    expect(body.quotesFollowUp.top.length).toBeLessThanOrEqual(5);
  });
});
