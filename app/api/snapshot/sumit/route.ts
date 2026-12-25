import { postSnapshot } from '@/lib/office-snapshots';
import { SumitSnapshotSchema, writeSumitSnapshot } from '@/lib/management-snapshots';
import { recordDailyMetrics } from '@/lib/history';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/snapshot/sumit. Bearer SNAPSHOT_INGEST_TOKEN. Quote amounts only. */
export async function POST(req: Request) {
  const response = await postSnapshot(req, SumitSnapshotSchema, writeSumitSnapshot, (data) => ({ quotes: data.quotes.length }));
  if (response.ok) recordDailyMetrics();
  return response;
}
