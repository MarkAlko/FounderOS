import { describe, expect, test } from 'vitest';
import { cashflowForecast, changeOrderRate, collectionsView, marginOf, profitFadePp, reminderDraft, skipSaturday } from '@/lib/money-screens';
import type { BankBalances, Outflows, Receivables } from '@/lib/management-snapshots';

const today = '2026-12-24';

const bank: BankBalances = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  accounts: [
    { accountLabel: 'שקלים', source: 'airwallex', currency: 'ILS', balance: 1000, available: 1000, asOf: '2026-12-24', note: null },
    { accountLabel: 'ישן', source: 'monday-bank-board', currency: 'ILS', balance: 500, available: null, asOf: '2024-11-21', note: null },
    { accountLabel: 'דולר', source: 'airwallex', currency: 'USD', balance: -78.54, available: -78.54, asOf: '2026-12-24', note: null },
  ],
  totalsByCurrency: { ILS: 1500, USD: -78.54 },
  sources: [{ source: 'airwallex', status: 'ok', note: null }],
};

const outflows: Outflows = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  items: [
    { name: 'ספק ישן', category: 'supplier-or-subcontractor', amount: 200, date: '2026-11-01', status: 'planned', source: 'monday-supplier-payments', recurring: false },
    { name: 'ספק חדש', category: 'supplier-or-subcontractor', amount: 80, date: '2026-12-20', status: 'planned', source: 'monday-supplier-payments', recurring: false },
    { name: 'משכורת', category: 'payroll', amount: 300, date: '2026-11-30', status: 'paid', source: 'monday-bank-board', recurring: true },
  ],
  summary: { plannedCount: 2, plannedTotal: 280, payrollMonths: 1 },
  notes: [],
};

describe('stage 3 money', () => {
  test('opening balance counts only fresh shekel accounts, and a negative dollar row stays visible', () => {
    const forecast = cashflowForecast({ bank, outflows, today });
    expect(forecast.cash.opening).toBe(1000);
    expect(forecast.cash.stale).toHaveLength(1);
    expect(forecast.cash.accounts.find((account) => account.currency === 'USD')?.balance).toBe(-78.54);
    expect(forecast.cash.totals.USD).toBe(-78.54);
  });

  test('past planned payments stay out of week 1 unless the toggle is on', () => {
    const base = cashflowForecast({ bank, outflows, today });
    const included = cashflowForecast({ bank, outflows, today, includePast: true });
    expect(base.past.count).toBe(1);
    expect(base.past.total).toBe(200);
    expect(included.weeks[0].outflow).toBeGreaterThan(base.weeks[0].outflow);
    expect(base.weeks[0].outflow).toBeLessThan(200);
  });

  test('a recent registration is placed by the assumed lag, and Saturday moves to Sunday', () => {
    expect(skipSaturday('2026-12-26')).toBe('2026-12-27');
    const forecast = cashflowForecast({ bank, outflows, today, lagDays: 30 });
    const dueWeek = forecast.weeks.find((week) => week.outflow >= 80);
    expect(dueWeek).toBeTruthy();
    expect(dueWeek?.start && dueWeek.start > today).toBe(true);
  });

  test('collections show missing amounts, buckets, and a copy-only reminder', () => {
    const receivables: Receivables = {
      generatedAt: '2026-12-24T10:00:00+02:00',
      asOf: today,
      items: [
        { id: '1', company: null, client: 'לקוח', project: 'אתר', amount: null, issueDate: '2026-10-01', dueDate: null, status: 'open', daysOverdue: null, daysSinceIssue: 84, lastUpdate: null, onInvoiceBoard: false },
      ],
      lostItems: [
        { id: '2', company: null, client: 'אבוד', project: null, amount: null, issueDate: '2026-01-01', dueDate: null, status: 'lost', daysOverdue: null, daysSinceIssue: 300, lastUpdate: null, onInvoiceBoard: false },
      ],
      summary: { openCount: 1, openWithAmount: 0, openAmountTotal: 0, lostCount: 1, lostWithAmount: 0, lostAmountTotal: 0 },
      notes: [],
    };
    const view = collectionsView(receivables, undefined, today);
    expect(view.missingAmounts).toBe(true);
    expect(view.buckets.find((bucket) => bucket.label === '61–90')?.count).toBe(1);
    expect(view.lost).toHaveLength(1);
    expect(reminderDraft('לקוח', 'אתר')).toContain('תודה');
  });

  test('margin, profit fade, and change-order rate stay unavailable without expenses', () => {
    expect(marginOf(100, null)).toBeNull();
    expect(marginOf(100, 80)).toBeCloseTo(0.2);
    expect(profitFadePp(0.2, 0.17)).toBeCloseTo(3);
    expect(changeOrderRate(100, null)).toBeNull();
    expect(changeOrderRate(100, 15)).toBeCloseTo(0.15);
  });
});
