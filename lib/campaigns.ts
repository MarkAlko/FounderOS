import type { CampaignsSnapshot } from '@/lib/management-snapshots';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import { fuzzyMatch } from '@/lib/sales-projects';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { redactPii } from '@/lib/pii';

const PLATFORM: Record<string, string> = { meta: 'מטא', google: 'גוגל', tiktok: 'טיקטוק', other: 'אחר' };
const COMPANY: Record<string, string> = {
  'מ.ר.ק ביצוע': 'מ.ר.ק ביצוע',
  'סופרווד ישראל': 'סופרווד ישראל',
  'דגל העתיד': 'דגל העתיד',
  other: 'אחר',
};

function monthOf(iso: string): string {
  return jerusalemDay(new Date(iso)).slice(0, 7);
}

export function campaignsView(snap: CampaignsSnapshot | null, monday: MondaySnapshot | null, now = new Date()) {
  if (!snap) {
    return {
      connected: false as const,
      spend: null,
      leads: null,
      cpl: null,
      conversion: null,
      conversionLabel: 'לידים להצעות',
      series: [] as { day: string; spend: number; leads: number }[],
      rows: [] as never[],
      attention: [] as { title: string; reason: string }[],
    };
  }
  const month = jerusalemDay(now).slice(0, 7);
  const rows = snap.campaigns.map((campaign) => {
    const match = (monday?.leads ?? []).find((lead) => fuzzyMatch(campaign.name, `${lead.source} ${lead.name} ${lead.company}`));
    const cpl = campaign.costPerLead ?? (campaign.leads > 0 ? campaign.spend / campaign.leads : null);
    return {
      id: campaign.id,
      name: redactPii(campaign.name),
      platform: PLATFORM[campaign.platform] ?? 'אחר',
      company: COMPANY[campaign.company] ?? 'אחר',
      status: redactPii(campaign.status),
      spend: campaign.spend,
      leads: campaign.leads,
      cpl,
      updatedAt: campaign.updatedAt,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      wonDeals: campaign.wonDeals,
      match: match ? redactPii(match.name) : null,
    };
  });
  const monthRows = rows.filter((row) => monthOf(row.updatedAt) === month || (row.startDate ?? '').startsWith(month));
  const basis = monthRows.length ? monthRows : rows;
  const spend = basis.reduce((sum, row) => sum + row.spend, 0);
  const leads = basis.reduce((sum, row) => sum + row.leads, 0);
  const won = basis.reduce((sum, row) => sum + (row.wonDeals ?? 0), 0);
  const hasWon = basis.some((row) => row.wonDeals != null);
  const byDay = new Map<string, { spend: number; leads: number }>();
  for (const row of rows) {
    const day = (row.startDate || row.updatedAt).slice(0, 10);
    const current = byDay.get(day) ?? { spend: 0, leads: 0 };
    current.spend += row.spend;
    current.leads += row.leads;
    byDay.set(day, current);
  }
  const series = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, value]) => ({ day, ...value }));
  const avgCpl = leads > 0 ? spend / leads : null;
  const attention: { title: string; reason: string }[] = [];
  for (const row of rows) {
    if (attention.length >= 3) break;
    if (row.spend > 0 && row.leads === 0) attention.push({ title: row.name, reason: 'יש הוצאה ואין לידים' });
    else if (avgCpl != null && row.cpl != null && row.cpl > avgCpl * 1.5) attention.push({ title: row.name, reason: 'עלות לליד גבוהה' });
    else if (row.endDate && row.endDate < jerusalemDay(now) && row.spend > 0 && /active|פעיל|running/i.test(row.status)) {
      attention.push({ title: row.name, reason: 'הקמפיין הסתיים ועדיין מוציא' });
    }
  }
  return {
    connected: true as const,
    spend,
    leads,
    cpl: avgCpl,
    conversion: leads > 0 && hasWon ? Math.round((won / leads) * 1000) / 10 : null,
    conversionLabel: hasWon ? 'לידים לעסקאות' : 'אין עדיין עסקאות מקושרות',
    series,
    rows,
    attention,
  };
}
