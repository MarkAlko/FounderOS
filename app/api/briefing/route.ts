import { NextResponse } from 'next/server';
import { briefingPayload } from '@/lib/health';
import { snapshotIngestAuth } from '@/lib/monday-snapshot';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/briefing
 * Authorization: Bearer <SNAPSHOT_INGEST_TOKEN>
 * Missing token env → 404. Missing or wrong bearer → 401.
 * Returns computed health metrics and the top alerts. No phone, email, or id numbers.
 */
export function GET(req: Request) {
  const auth = snapshotIngestAuth(req.headers.get('authorization'));
  if (auth === 'absent') return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (auth === 'reject') return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json(briefingPayload());
}
