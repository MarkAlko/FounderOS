import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GET } from '@/app/api/health/sources/route';
import { writeMondaySnapshot, readMondaySnapshot, snapshotReadDir } from '@/lib/monday-snapshot';
import { mrkHomeModel } from '@/lib/mrk-home';

const KEYS = ['SNAPSHOT_INGEST_TOKEN', 'MONDAY_SNAPSHOT', 'GLADOS_DATA_DIR', 'GLADOS_STORE', 'GLADOS_TRIAL'] as const;
const saved: Record<string, string | undefined> = {};
let dataDir = '';
let storeDir = '';

beforeEach(() => {
  for (const key of KEYS) saved[key] = process.env[key];
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mrk-data-'));
  storeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mrk-store-'));
  process.env.GLADOS_DATA_DIR = dataDir;
  process.env.GLADOS_STORE = storeDir;
  process.env.SNAPSHOT_INGEST_TOKEN = 'ingest-secret';
  delete process.env.MONDAY_SNAPSHOT;
  delete process.env.GLADOS_TRIAL;
});

afterEach(() => {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  fs.rmSync(dataDir, { recursive: true, force: true });
  fs.rmSync(storeDir, { recursive: true, force: true });
});

const monday = {
  generatedAt: '2026-12-24T10:00:00.000Z',
  tasks: [{ id: 't1', name: 'משימה', board: 'אתר', group: 'פתוח', status: 'בעבודה', owner: '', dueDate: '', priority: '', updatedAt: '2026-12-24T10:00:00.000Z' }],
  leads: [],
  quotes: [{ id: 'q1', client: 'לקוח', board: 'הצעות', status: 'נשלח', amount: 1500, company: '', sentAt: '2026-12-20T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z' }],
  financeSummary: { boards: [] },
};

describe('snapshot sources reach the screens', () => {
  test('a trial with an empty store still reads snapshots from GLADOS_DATA_DIR', () => {
    process.env.GLADOS_TRIAL = '1';
    fs.writeFileSync(path.join(dataDir, 'monday-snapshot.json'), JSON.stringify(monday));
    expect(snapshotReadDir()).toBe(dataDir);
    expect(readMondaySnapshot()?.quotes).toHaveLength(1);
    expect(mrkHomeModel(new Date('2026-12-24T12:00:00.000Z')).quotesMissing).toBe(false);
  });

  test('the sources check needs the bearer and reports page row counts', async () => {
    fs.writeFileSync(path.join(dataDir, 'monday-snapshot.json'), JSON.stringify(monday));
    expect(GET(new Request('http://localhost/api/health/sources')).status).toBe(401);
    const res = GET(new Request('http://localhost/api/health/sources', { headers: { authorization: 'Bearer ingest-secret' } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    const home = body.pages.find((page: { href: string }) => page.href === '/');
    expect(home.rows).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toMatch(/phone|email|@/);
  });
});
