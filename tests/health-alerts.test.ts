import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { GET } from '@/app/api/briefing/route';
import { capAlertsByKind, computeAlerts, computeCleanupAlerts, computeHealth, type SnapshotBundle } from '@/lib/health';
import { redactPii } from '@/lib/pii';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import type { BotsSnapshot } from '@/lib/bots-snapshot';
import type { CalendarSnapshot, InboxSnapshot } from '@/lib/office-snapshots';

const now = new Date('2026-11-20T10:00:00.000Z');

function monday(partial: Partial<MondaySnapshot> = {}): MondaySnapshot {
  return {
    generatedAt: now.toISOString(),
    tasks: [],
    leads: [],
    quotes: [],
    financeSummary: { boards: [] },
    ...partial,
  };
}

const empty: SnapshotBundle = { monday: null, bots: null, calendar: null, inbox: null, campaigns: null };

describe('alert rules', () => {
  test('a quote untouched for 7 days alerts, and 6 days does not', () => {
    const stale = computeAlerts({
      ...empty,
      monday: monday({
        quotes: [{ id: 'q1', client: 'לקוח', board: 'הצעות', status: 'נשלח', amount: 10, company: '', sentAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-13T10:00:00.000Z' }],
      }),
    }, now);
    expect(stale.map((alert) => alert.kind)).toEqual(['quote', 'quote-followup']);
    expect(stale[0]?.reason).toContain('הצעה בלי עדכון');
    const fresh = computeAlerts({
      ...empty,
      monday: monday({
        quotes: [{ id: 'q2', client: 'לקוח', board: 'הצעות', status: 'נשלח', amount: 10, company: '', sentAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-14T10:00:00.000Z' }],
      }),
    }, now);
    expect(fresh).toEqual([]);
  });

  test('an open task past its due date alerts, and a finished task does not', () => {
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        tasks: [
          { id: 't1', name: 'משימה', board: 'פרויקט', group: 'היום', status: 'בעבודה', owner: 'דנה', dueDate: '2026-11-18', priority: '', updatedAt: '2026-11-19T10:00:00.000Z' },
          { id: 't2', name: 'גמורה', board: 'פרויקט', group: 'היום', status: 'הושלם', owner: 'דנה', dueDate: '2026-11-01', priority: '', updatedAt: '2026-11-19T10:00:00.000Z' },
        ],
      }),
    }, now);
    expect(alerts.map((alert) => alert.kind)).toEqual(['task-overdue']);
    expect(alerts[0]?.name).toBe('משימה');
  });

  test('a task with no update for 14 days alerts', () => {
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        tasks: [{ id: 't3', name: 'ישן', board: 'פרויקט', group: 'היום', status: 'בעבודה', owner: '', dueDate: '', priority: '', updatedAt: '2026-11-06T10:00:00.000Z' }],
      }),
    }, now);
    expect(alerts.some((alert) => alert.kind === 'task-stale')).toBe(true);
  });

  test('a lead with no status change for 3 days alerts, using statusChangedAt when present', () => {
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        leads: [{
          id: 'l1',
          name: 'ליד',
          board: 'לידים',
          group: 'חדש',
          status: 'חדש',
          source: '',
          city: '',
          workType: '',
          company: '',
          createdAt: '2026-11-01T10:00:00.000Z',
          updatedAt: '2026-11-19T10:00:00.000Z',
          statusChangedAt: '2026-11-16T10:00:00.000Z',
        }],
      }),
    }, now);
    expect(alerts.map((alert) => alert.kind)).toEqual(['lead']);
    expect(alerts[0]?.reason).toContain('בלי שינוי סטטוס');
  });

  test('an important unread email older than 2 days alerts, and a plain unread one does not', () => {
    const inbox: InboxSnapshot = {
      generatedAt: now.toISOString(),
      mailbox: 'business',
      threads: [
        { id: 'e1', subject: 'חוזה', fromName: 'דנה', receivedAt: '2026-11-17T10:00:00.000Z', unread: true, labels: ['חשוב'], snippet: 'שורה' },
        { id: 'e2', subject: 'עדכון', fromName: 'דנה', receivedAt: '2026-11-17T10:00:00.000Z', unread: true, labels: [], snippet: 'שורה' },
      ],
    };
    const alerts = computeAlerts({ ...empty, inbox }, now);
    expect(alerts.map((alert) => alert.id)).toEqual(['email:e1']);
  });

  test('a bot with open items and no activity for 7 days alerts', () => {
    const bots: BotsSnapshot = {
      generatedAt: now.toISOString(),
      bots: [{
        id: 'b1',
        name: 'בוט דואר',
        role: 'דואר',
        category: 'mail',
        lastActiveAt: '2026-11-12T10:00:00.000Z',
        status: 'idle',
        routines: [],
        recentWork: [],
        openItems: ['פריט'],
      }],
      errors: [],
    };
    const alerts = computeAlerts({ ...empty, bots }, now);
    expect(alerts.map((alert) => alert.kind)).toEqual(['bot']);
    expect(alerts[0]?.name).toBe('בוט דואר');
  });

  test('alerts sort high severity first, and names hide phones and emails', () => {
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        quotes: [{ id: 'q', client: 'דנה 050-1234567', board: 'הצעות', status: 'נשלח', amount: 1, company: '', sentAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z' }],
        tasks: [{ id: 't', name: 'כתוב אל a@example.com', board: 'פ', group: 'ג', status: 'בעבודה', owner: '', dueDate: '2026-11-01', priority: '', updatedAt: '2026-11-19T10:00:00.000Z' }],
      }),
    }, now);
    expect(alerts[0]?.severity).toBe('high');
    expect(alerts.map((alert) => alert.name).join(' ')).not.toMatch(/050|@/);
    expect(redactPii('123456789')).toBe('מספר מוסתר');
  });

  test('old leads, closed leads, and won leads stay out of the alert list', () => {
    const lead = (id: string, status: string, updatedAt: string) => ({
      id,
      name: id,
      board: 'לידים',
      group: 'חדש',
      status,
      source: '',
      city: '',
      workType: '',
      company: '',
      createdAt: updatedAt,
      updatedAt,
    });
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        leads: [
          lead('old', 'חדש', '2024-12-20T10:00:00.000Z'),
          lead('closed', 'סגור', '2026-11-10T10:00:00.000Z'),
          lead('won', 'נסגר', '2026-11-10T10:00:00.000Z'),
          lead('lost', 'הפסד', '2026-11-10T10:00:00.000Z'),
          lead('live', 'חדש', '2026-11-10T10:00:00.000Z'),
        ],
      }),
    }, now);
    expect(alerts.map((alert) => alert.id)).toEqual(['lead:live']);
  });

  test('within one severity, a newer stuck item ranks before an older one', () => {
    const alerts = computeAlerts({
      ...empty,
      monday: monday({
        quotes: [
          { id: 'older', client: 'ישן', board: 'ה', status: 'נשלח', amount: 1, company: '', sentAt: '2026-10-01T10:00:00.000Z', updatedAt: '2026-10-20T10:00:00.000Z' },
          { id: 'newer', client: 'חדש', board: 'ה', status: 'נשלח', amount: 1, company: '', sentAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z' },
        ],
      }),
    }, now);
    expect(alerts.filter((alert) => alert.kind === 'quote').map((alert) => alert.id)).toEqual(['quote:newer', 'quote:older']);
    expect(alerts.some((alert) => alert.kind === 'quote-followup')).toBe(true);
  });

  test('items older than 90 days move to the cleanup group, and each kind is capped', () => {
    const quotes = Array.from({ length: 25 }, (_, i) => ({
      id: `q${i}`,
      client: `לקוח ${i}`,
      board: 'ה',
      status: 'נשלח',
      amount: 1,
      company: '',
      sentAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
    }));
    const bundle = {
      ...empty,
      monday: monday({
        quotes: [
          ...quotes,
          { id: 'ancient', client: 'עתיק', board: 'ה', status: 'נשלח', amount: 1, company: '', sentAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z' },
        ],
      }),
    };
    const current = computeAlerts(bundle, now);
    const cleanup = computeCleanupAlerts(bundle, now);
    expect(current.some((alert) => alert.id === 'quote:ancient')).toBe(false);
    expect(cleanup.map((alert) => alert.id)).toEqual(['quote:ancient', 'quote-followup:monday:ancient']);
    const capped = capAlertsByKind(current);
    expect(capped.totals.quote).toBe(25);
    expect(capped.shown.filter((alert) => alert.kind === 'quote')).toHaveLength(20);
  });
});

describe('health metrics', () => {
  test('conversion, new leads, overdue work, and the bank board stay out of finance', () => {
    const report = computeHealth({
      monday: monday({
        quotes: [
          { id: 'w', client: 'א', board: 'ה', status: 'נסגר', amount: 1, company: '', sentAt: '2026-11-10T10:00:00.000Z', updatedAt: '2026-11-10T10:00:00.000Z' },
          { id: 'l', client: 'ב', board: 'ה', status: 'הפסד', amount: 1, company: '', sentAt: '2026-11-10T10:00:00.000Z', updatedAt: '2026-11-10T10:00:00.000Z' },
          { id: 'o', client: 'ג', board: 'ה', status: 'נשלח', amount: 1, company: '', sentAt: '2026-11-18T10:00:00.000Z', updatedAt: '2026-11-18T10:00:00.000Z' },
        ],
        leads: [{ id: 'n', name: 'חדש', board: 'ל', group: 'ג', status: 'חדש', source: '', city: '', workType: '', company: '', createdAt: '2026-11-18T10:00:00.000Z', updatedAt: '2026-11-18T10:00:00.000Z' }],
        tasks: [{ id: 't', name: 'מ', board: 'פרויקט', group: 'ג', status: 'בעבודה', owner: 'דנה', dueDate: '2026-11-01', priority: '', updatedAt: '2026-11-19T10:00:00.000Z' }],
        financeSummary: { boards: [{ name: 'גבייה', byStatus: [{ status: 'פתוח', count: 2, total: 40 }] }, { name: '7890955175', byStatus: [{ status: 'x', count: 1, total: 1 }] }] },
      }),
      bots: null,
      calendar: null,
      inbox: null,
      campaigns: null,
    }, now);
    expect(report.quotes.conversion).toBe(50);
    expect(report.quotes.open).toBe(1);
    expect(report.quotes.sent30).toBe(3);
    expect(report.leads.new7).toBe(1);
    expect(report.execution.overdue).toBe(1);
    expect(report.execution.activeProjects).toBe(1);
    expect(report.team.owners).toEqual([{ owner: 'דנה', open: 1 }]);
    expect(report.finance.boards.map((board) => board.name)).toEqual(['גבייה']);
  });

  test('meetings this week and bot status counts', () => {
    const calendar: CalendarSnapshot = {
      generatedAt: now.toISOString(),
      calendar: 'Holdings',
      events: [
        { id: 'c1', title: 'פגישה', start: '2026-11-21T08:00:00.000Z', end: '2026-11-21T09:00:00.000Z', allDay: false, location: '', attendeesCount: 2 },
        { id: 'c2', title: 'רחוק', start: '2026-12-10T08:00:00.000Z', end: '2026-12-10T09:00:00.000Z', allDay: false, location: '', attendeesCount: 0 },
      ],
    };
    const bots: BotsSnapshot = {
      generatedAt: now.toISOString(),
      bots: [
        { id: 'a', name: 'א', role: '', category: 'mail', lastActiveAt: now.toISOString(), status: 'active', routines: [], recentWork: [], openItems: [] },
        { id: 'b', name: 'ב', role: '', category: 'mail', lastActiveAt: null, status: 'idle', routines: [], recentWork: [], openItems: [] },
      ],
      errors: [],
    };
    const report = computeHealth({ ...empty, calendar, bots }, now);
    expect(report.calendar.meetingsThisWeek).toBe(1);
    expect(report.bots.active).toBe(1);
    expect(report.bots.idle).toBe(1);
  });
});

describe('briefing endpoint', () => {
  const saved = process.env.SNAPSHOT_INGEST_TOKEN;
  beforeEach(() => {
    delete process.env.SNAPSHOT_INGEST_TOKEN;
  });
  afterEach(() => {
    if (saved === undefined) delete process.env.SNAPSHOT_INGEST_TOKEN;
    else process.env.SNAPSHOT_INGEST_TOKEN = saved;
  });

  test('missing token env is 404, a wrong bearer is 401, and a good bearer returns the shape', async () => {
    expect(GET(new Request('http://localhost/api/briefing')).status).toBe(404);
    process.env.SNAPSHOT_INGEST_TOKEN = 'brief-secret';
    expect(GET(new Request('http://localhost/api/briefing', { headers: { authorization: 'Bearer nope' } })).status).toBe(401);
    const res = GET(new Request('http://localhost/api/briefing', { headers: { authorization: 'Bearer brief-secret' } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('generatedAt');
    expect(body).toHaveProperty('health.quotes');
    expect(body).toHaveProperty('health.leads');
    expect(body).toHaveProperty('health.execution');
    expect(body).toHaveProperty('health.finance');
    expect(body).toHaveProperty('health.team');
    expect(body).toHaveProperty('health.inbox');
    expect(body).toHaveProperty('health.calendar');
    expect(body).toHaveProperty('health.bots');
    expect(Array.isArray(body.alerts)).toBe(true);
    expect(body.alerts.length).toBeLessThanOrEqual(5);
    expect(JSON.stringify(body)).not.toMatch(/@|phone|email/i);
  });
});
