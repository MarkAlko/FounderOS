import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readSumitSnapshot } from '@/lib/management-snapshots';
import { quotesFunnel } from '@/lib/sales-projects';
import { quotesInsight } from '@/lib/insights/summaries';
import { formatInsightMoney } from '@/lib/insights/format';
import { hebrewStatus } from '@/lib/insights/labels';
import { HEALTH_THRESHOLDS } from '@/lib/health-thresholds';
import { Attention, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { Situation } from '@/components/mrk/Situation';
import { InsightBoard } from '@/components/mrk/InsightBoard';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { displayName } from '@/lib/pii';

export const dynamic = 'force-dynamic';

const BUCKET: Record<string, string> = { draft: 'טיוטה', sent: 'נשלחה', approved: 'נסגרה', lost: 'נדחתה' };

export default function QuotesPage() {
  const now = new Date();
  const funnel = quotesFunnel(readMondaySnapshot(), readSumitSnapshot(), now);
  const freshStale = funnel.stale.filter((row) => {
    const days = Math.floor((now.getTime() - Date.parse(row.updatedAt)) / 86_400_000);
    return days <= HEALTH_THRESHOLDS.staleDays;
  });
  const groups = [...new Set(funnel.rows.map((row) => row.company))].map((company) => ({
    title: company,
    items: funnel.rows
      .filter((row) => row.company === company && row.bucket !== 'approved' && row.bucket !== 'lost')
      .sort((a, b) => Number(b.stale) - Number(a.stale))
      .slice(0, 12)
      .map((row) => ({
        id: row.id,
        title: displayName(row.client, 'לקוח'),
        why: row.stale ? 'ההצעה פתוחה ולא עודכנה יותר משבוע.' : 'ההצעה עדיין פתוחה.',
        action: row.stale ? 'לעדכן סטטוס במאנדיי' : 'לבדוק אם הלקוח ענה',
        meta: `${BUCKET[row.bucket] ?? hebrewStatus(row.bucket)}${row.amount ? ` · ${formatInsightMoney(row.amount)}` : ''}`,
        timeline: [`נשלחה ${row.date}`, `עודכנה ${row.updatedAt.slice(0, 10)}`],
        related: [],
        source: row.source === 'sumit' ? 'מערכת ההצעות' : 'מאנדיי',
      })),
  }));
  return (
    <Screen title="הצעות מחיר" summary="מה פתוח, מה מחכה לתשובה, ומה כדאי לסגור.">
      <SourceFreshness ids={['monday', 'sumit']} />
      <Situation sentences={quotesInsight(now)} />
      <KpiRow>
        <Kpi label="טיוטה" value={funnel.draft.toLocaleString('he-IL')} meaning="הצעות שעוד לא יצאו ללקוח." tone="neutral" />
        <Kpi label="נשלחו" value={funnel.sent.toLocaleString('he-IL')} meaning="מחכות לתשובה. ככל שיש יותר בלי עדכון, זה פחות טוב." tone={funnel.stale.length > 8 ? 'bad' : 'neutral'} />
        <Kpi label="נסגרו" value={funnel.approved.toLocaleString('he-IL')} meaning="הצעות שאושרו." tone="good" />
        <Kpi
          label="בלי עדכון"
          value={freshStale.length.toLocaleString('he-IL')}
          meaning={`בלי הישנות: ${freshStale.length.toLocaleString('he-IL')}. כולל ישנות: ${funnel.stale.length.toLocaleString('he-IL')}.`}
          tone={freshStale.length ? 'bad' : 'good'}
        />
      </KpiRow>
      <Attention items={freshStale.slice(0, 3).map((row) => ({ title: displayName(row.client, 'לקוח'), reason: 'אין עדכון יותר משבוע', href: '/quotes/follow-up' }))} />
      {funnel.rows.length === 0 && <Missing text="אין עדיין הצעות בתמונות המצב." />}
      <InsightBoard groups={groups} />
    </Screen>
  );
}
