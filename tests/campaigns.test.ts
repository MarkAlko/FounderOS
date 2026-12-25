import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { POST } from '@/app/api/snapshot/campaigns/route';
import CampaignsPage from '@/app/campaigns/page';
import { campaignsView } from '@/lib/campaigns';
import { readCampaignsSnapshot } from '@/lib/management-snapshots';
import { briefingPayload } from '@/lib/health';
import type { MondaySnapshot } from '@/lib/monday-snapshot';

const KEYS = ['SNAPSHOT_INGEST_TOKEN', 'MONDAY_SNAPSHOT', 'GLADOS_DATA_DIR', 'GLADOS_STORE', 'GLADOS_TRIAL'] as const;
const saved: Record<string, string | undefined> = {};
let dir = '';

beforeEach(() => {
  for (const key of KEYS) saved[key] = process.env[key];
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mrk-campaigns-'));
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

const body = {
  generatedAt: '2026-12-24T10:00:00+02:00',
  source: 'adapter',
  campaigns: [
    {
      id: 'c1',
      name: 'קמפיין חורף',
      platform: 'meta',
      company: 'מ.ר.ק ביצוע',
      status: 'פעיל',
      startDate: '2026-12-01',
      endDate: null,
      budget: 8000,
      spend: 1200,
      impressions: 40000,
      clicks: 900,
      leads: 30,
      costPerLead: 40,
      wonDeals: 3,
      revenue: 18000,
      updatedAt: '2026-12-24T09:00:00+02:00',
      source: 'meta',
    },
    {
      id: 'c2',
      name: 'קמפיין ריק',
      platform: 'google',
      company: 'other',
      status: 'פעיל',
      startDate: '2026-12-02',
      endDate: null,
      budget: 1000,
      spend: 400,
      impressions: 1000,
      clicks: 10,
      leads: 0,
      costPerLead: null,
      wonDeals: null,
      revenue: null,
      updatedAt: '2026-12-24T09:00:00+02:00',
      source: 'google',
    },
  ],
};

function post(payload: unknown, token = 'ingest-secret') {
  return POST(
    new Request('http://localhost/api/snapshot/campaigns', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

describe('campaigns snapshot', () => {
  test('ingest stores campaigns, refuses a phone, and the screen stays empty until a file arrives', async () => {
    const empty = renderToStaticMarkup(CampaignsPage());
    expect(empty).toContain('מקור הנתונים לקמפיינים עוד לא חובר');
    expect(empty).not.toMatch(/1,?200|1200/);
    expect(briefingPayload().health.campaigns.state).toBe('missing');
    expect(briefingPayload().missing).toContain('campaigns');

    expect((await post(body, 'wrong')).status).toBe(401);
    expect((await post({ ...body, campaigns: [{ ...body.campaigns[0], name: '050-1234567' }] })).status).toBe(400);
    expect((await post(body)).status).toBe(200);
    expect(readCampaignsSnapshot()?.campaigns).toHaveLength(2);

    const monday = {
      leads: [{ id: 'l1', name: 'קמפיין חורף', board: 'ל', group: 'ג', status: 'חדש', source: 'מטא', city: '', workType: '', company: '', createdAt: '2026-12-20T10:00:00.000Z', updatedAt: '2026-12-20T10:00:00.000Z' }],
    } as MondaySnapshot;
    const view = campaignsView(readCampaignsSnapshot(), monday, new Date('2026-12-24T12:00:00+02:00'));
    expect(view.leads).toBe(30);
    expect(view.attention[0]?.reason).toBe('יש הוצאה ואין לידים');
    expect(view.rows[0]?.match).toBe('קמפיין חורף');
    const html = renderToStaticMarkup(CampaignsPage());
    expect(html).toContain('התאמה משוערת');
    expect(html).not.toContain('מקור הנתונים לקמפיינים עוד לא חובר');
  });
});
