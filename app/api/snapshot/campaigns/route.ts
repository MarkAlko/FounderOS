import { postSnapshot } from '@/lib/office-snapshots';
import { CampaignsSnapshotSchema, writeCampaignsSnapshot } from '@/lib/management-snapshots';
import { recordDailyMetrics } from '@/lib/history';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/snapshot/campaigns. Bearer SNAPSHOT_INGEST_TOKEN. Campaign totals only. */
export async function POST(req: Request) {
  const response = await postSnapshot(req, CampaignsSnapshotSchema, writeCampaignsSnapshot, (data) => ({ campaigns: data.campaigns.length }));
  if (response.ok) recordDailyMetrics();
  return response;
}
