import { NextResponse } from 'next/server';
import { snapshotHasSensitiveKey } from '@/lib/bots-snapshot';
import { SNAPSHOT_MAX_BYTES, snapshotIngestAuth } from '@/lib/monday-snapshot';
import { FinanceIngestSchema, snapshotHasPiiValue, writeFinanceSnapshot } from '@/lib/management-snapshots';
import { recordDailyMetrics } from '@/lib/history';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/snapshot/finance
 * Body: { bankBalances?, receivables?, paymentHistory?, projectCosts?, outflows? }
 * A partial body merges with the file already on disk.
 */
export async function POST(req: Request) {
  const auth = snapshotIngestAuth(req.headers.get('authorization'));
  if (auth === 'absent') return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (auth === 'reject') return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const declared = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > SNAPSHOT_MAX_BYTES) {
    return NextResponse.json({ error: 'too large' }, { status: 413 });
  }
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > SNAPSHOT_MAX_BYTES) return NextResponse.json({ error: 'too large' }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(buf.toString('utf8'));
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  if (snapshotHasSensitiveKey(json) || snapshotHasPiiValue(json)) {
    return NextResponse.json({ error: 'refused' }, { status: 400 });
  }
  const parsed = FinanceIngestSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const saved = writeFinanceSnapshot(parsed.data);
  recordDailyMetrics();
  return NextResponse.json({
    ok: true,
    parts: Object.keys(parsed.data),
    accounts: saved.bankBalances?.accounts.length ?? 0,
    receivables: saved.receivables?.items.length ?? 0,
  });
}
