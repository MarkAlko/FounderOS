import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { POST as postTimeless } from '@/app/api/snapshot/timeless/route';
import { POST as postWhatsapp } from '@/app/api/snapshot/whatsapp/route';
import { POST as postSumit } from '@/app/api/snapshot/sumit/route';
import { POST as postFinance } from '@/app/api/snapshot/finance/route';
import { readFinanceSnapshot, readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { historyDir } from '@/lib/history';

const KEYS = ['SNAPSHOT_INGEST_TOKEN', 'MONDAY_SNAPSHOT', 'GLADOS_DATA_DIR', 'GLADOS_STORE', 'GLADOS_TRIAL'] as const;
const saved: Record<string, string | undefined> = {};
let dir = '';

beforeEach(() => {
  for (const key of KEYS) saved[key] = process.env[key];
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mrk-ingest-'));
  process.env.GLADOS_DATA_DIR = dir;
  process.env.MONDAY_SNAPSHOT = '1';
  process.env.SNAPSHOT_INGEST_TOKEN = 'ingest-secret';
  delete process.env.GLADOS_TRIAL;
});

afterEach(() => {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

function post(handler: (req: Request) => Promise<Response>, url: string, body: unknown, token = 'ingest-secret') {
  return handler(
    new Request(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

const timeless = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  source: 'סיכומים',
  windowDays: 30 as const,
  windowStart: '2026-11-24',
  meetings: [
    {
      id: 'tl-20261224-01',
      date: '2026-12-24',
      title: 'פגישת אתר',
      clientOrProject: 'אתר לדוגמה',
      kind: 'meeting' as const,
      decisions: ['להמשיך'],
      actionItems: [{ task: 'לשלוח שרטוט', owner: 'מארק', dueDate: 'בהקדם' }],
    },
  ],
  errors: [],
};

const whatsapp = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  windowDays: 14 as const,
  windowStart: '2026-12-10',
  sourceBots: ['וואטסאפ עסקי'],
  items: [
    {
      id: 'wa-20261224-01',
      date: '2026-12-20',
      clientOrProject: 'אתר לדוגמה',
      summary: 'ממתינים לאישור',
      status: 'open' as const,
      sourceBot: 'וואטסאפ עסקי',
    },
  ],
  errors: [],
};

const sumit = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  windowDays: 60 as const,
  windowStart: '2026-10-25',
  source: 'בוטי הצעות',
  quotes: [
    {
      id: 'sq-20261224-01',
      company: 'מ.ר.ק ביצוע' as const,
      clientName: 'לקוח לדוגמה',
      project: 'אתר לדוגמה',
      amountBeforeVat: 12000,
      status: 'sent' as const,
      date: '2026-12-20',
      quoteNumber: '1001',
      sourceBot: 'הצעות',
    },
  ],
  errors: [],
};

describe('stage 2 ingest', () => {
  test('good timeless, whatsapp, and sumit bodies are stored, and a daily history file is written', async () => {
    expect((await post(postTimeless, 'http://localhost/api/snapshot/timeless', timeless)).status).toBe(200);
    expect((await post(postWhatsapp, 'http://localhost/api/snapshot/whatsapp', whatsapp)).status).toBe(200);
    expect((await post(postSumit, 'http://localhost/api/snapshot/sumit', sumit)).status).toBe(200);
    expect(readTimelessSnapshot()?.meetings).toHaveLength(1);
    expect(readWhatsappSnapshot()?.items).toHaveLength(1);
    expect(readSumitSnapshot()?.quotes).toHaveLength(1);
    expect(fs.readdirSync(historyDir()).some((name) => name.endsWith('.json'))).toBe(true);
  });

  test('finance accepts a partial body and merges a later part', async () => {
    const first = await post(postFinance, 'http://localhost/api/snapshot/finance', {
      receivables: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        asOf: '2026-12-24',
        items: [],
        lostItems: [],
        summary: { openCount: 0, openWithAmount: 0, openAmountTotal: 0, lostCount: 0, lostWithAmount: 0, lostAmountTotal: 0 },
        notes: [],
      },
    });
    expect(first.status).toBe(200);
    const second = await post(postFinance, 'http://localhost/api/snapshot/finance', {
      bankBalances: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        accounts: [
          {
            accountLabel: 'חשבון ראשי',
            source: 'airwallex',
            currency: 'USD',
            balance: -78.54,
            available: -78.54,
            asOf: '2026-12-24',
            note: null,
          },
        ],
        totalsByCurrency: { USD: -78.54 },
        sources: [{ source: 'airwallex', status: 'ok', note: null }],
      },
    });
    expect(second.status).toBe(200);
    const saved = readFinanceSnapshot();
    expect(saved?.receivables?.summary.openCount).toBe(0);
    expect(saved?.bankBalances?.accounts[0]?.balance).toBe(-78.54);
  });

  test('bad shape is 400, a phone is refused, and a wrong bearer is 401', async () => {
    expect((await post(postTimeless, 'http://localhost/api/snapshot/timeless', { nope: true })).status).toBe(400);
    expect((await post(postWhatsapp, 'http://localhost/api/snapshot/whatsapp', { ...whatsapp, items: [{ ...whatsapp.items[0], summary: 'להתקשר 050-1234567' }] })).status).toBe(400);
    expect((await post(postSumit, 'http://localhost/api/snapshot/sumit', sumit, 'wrong')).status).toBe(401);
    delete process.env.SNAPSHOT_INGEST_TOKEN;
    expect((await post(postFinance, 'http://localhost/api/snapshot/finance', {})).status).toBe(404);
  });
});
