import { NextResponse } from 'next/server';
import { snapshotIngestAuth } from '@/lib/monday-snapshot';
import { sourcesHealth } from '@/lib/sources';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/health/sources. Bearer SNAPSHOT_INGEST_TOKEN. Row counts only, no personal data. */
export function GET(req: Request) {
  const auth = snapshotIngestAuth(req.headers.get('authorization'));
  if (auth === 'absent') return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (auth === 'reject') return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json(sourcesHealth());
}
