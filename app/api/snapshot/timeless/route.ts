import { postSnapshot } from '@/lib/office-snapshots';
import { TimelessSnapshotSchema, writeTimelessSnapshot } from '@/lib/management-snapshots';
import { recordDailyMetrics } from '@/lib/history';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/snapshot/timeless. Bearer SNAPSHOT_INGEST_TOKEN. Read-only summaries. */
export async function POST(req: Request) {
  const response = await postSnapshot(req, TimelessSnapshotSchema, writeTimelessSnapshot, (data) => ({ meetings: data.meetings.length }));
  if (response.ok) recordDailyMetrics();
  return response;
}
