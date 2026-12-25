import { postSnapshot } from '@/lib/office-snapshots';
import { WhatsappSnapshotSchema, writeWhatsappSnapshot } from '@/lib/management-snapshots';
import { recordDailyMetrics } from '@/lib/history';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/snapshot/whatsapp. Bearer SNAPSHOT_INGEST_TOKEN. No phones. */
export async function POST(req: Request) {
  const response = await postSnapshot(req, WhatsappSnapshotSchema, writeWhatsappSnapshot, (data) => ({ items: data.items.length }));
  if (response.ok) recordDailyMetrics();
  return response;
}
