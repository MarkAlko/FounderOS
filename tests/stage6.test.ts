import { describe, expect, test } from 'vitest';
import { answerFromSnapshots } from '@/lib/ask';
import { briefingPayload } from '@/lib/health';
import { METRIC_DEFINITIONS } from '@/lib/metrics/definitions';

describe('stage 6', () => {
  test('a Hebrew question is answered from snapshots, and the briefing keeps the old fields', () => {
    const answer = answerFromSnapshots('כמה לידים יש');
    expect(answer.answer).toMatch(/לידים|אין עדיין/);
    expect(answer.answer).not.toMatch(/@|050/);
    const body = briefingPayload(new Date('2026-12-24T12:00:00+02:00'));
    expect(body).toHaveProperty('health.quotes');
    expect(body).toHaveProperty('alertCount');
    expect(body.cash).toHaveProperty('balance');
    expect(body.cash).toHaveProperty('asOf');
    expect(body.cash).toHaveProperty('outflowsNext7Days');
    expect(body.cash).toHaveProperty('collections');
    expect(body.cash.risks.length).toBeLessThanOrEqual(3);
    expect(typeof body.cash.approvals).toBe('number');
    expect(METRIC_DEFINITIONS.length).toBeGreaterThan(0);
  });
});
