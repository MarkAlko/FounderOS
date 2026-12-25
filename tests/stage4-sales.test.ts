import { describe, expect, test } from 'vitest';
import { fuzzyMatch, mondayBucket, quotesFunnel, riskScore } from '@/lib/sales-projects';
import type { MondaySnapshot } from '@/lib/monday-snapshot';

const now = new Date('2026-12-24T10:00:00.000Z');

describe('stage 4 sales and projects', () => {
  test('monday statuses map into draft, sent, and approved', () => {
    expect(mondayBucket('טיוטה')).toBe('draft');
    expect(mondayBucket('נשלח')).toBe('sent');
    expect(mondayBucket('נסגר')).toBe('approved');
  });

  test('a quote untouched for 7 days is flagged, and conversion is by company', () => {
    const monday: MondaySnapshot = {
      generatedAt: now.toISOString(),
      tasks: [],
      leads: [],
      quotes: [
        { id: 'q1', client: 'לקוח', board: 'ה', status: 'נשלח', amount: 10, company: 'מ.ר.ק ביצוע', sentAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-10T10:00:00.000Z' },
        { id: 'q2', client: 'לקוח', board: 'ה', status: 'נסגר', amount: 10, company: 'מ.ר.ק ביצוע', sentAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z' },
      ],
      financeSummary: { boards: [] },
    };
    const funnel = quotesFunnel(monday, null, now);
    expect(funnel.stale.map((row) => row.id)).toEqual(['q1']);
    expect(funnel.byCompany[0]?.conversion).toBe(100);
  });

  test('fuzzy match labels a shared name, and risk writes a reason', () => {
    expect(fuzzyMatch('אתר הדגמה צפון', 'פגישה אתר הדגמה')).toBe(true);
    const rows = riskScore({
      costs: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        projects: [{ id: 'p1', project: 'אתר', client: 'לקוח', stage: 'תקוע', quotedAmount: 200000, quotedAmountSource: null, recordedExpenses: null, openChangeOrders: null, updatedAt: '2026-11-01' }],
        missing: { recordedExpenses: 'חסר', openChangeOrders: 'חסר', company: 'חסר' },
        notes: [],
      },
      monday: null,
      whatsapp: null,
      history: null,
      now,
    });
    expect(rows[0]?.score).toBeGreaterThan(0);
    expect(rows[0]?.reasons.join(' ')).toMatch(/תקוע|עדכון|גבוה/);
  });
});
