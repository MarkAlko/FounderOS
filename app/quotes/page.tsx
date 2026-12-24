import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readSumitSnapshot } from '@/lib/management-snapshots';
import { quotesFunnel } from '@/lib/sales-projects';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

const BUCKET: Record<string, string> = { draft: 'טיוטה', sent: 'נשלח', approved: 'אושר', lost: 'אבד' };

export default function QuotesPage() {
  const funnel = quotesFunnel(readMondaySnapshot(), readSumitSnapshot(), new Date());
  return (
    <Screen title="הצעות מחיר" summary="הצעות ממאנדיי וממערכת ההצעות, לפי טיוטה, נשלח ואושר.">
      <SourceFreshness ids={['monday', 'sumit']} />
      <KpiRow>
        <Kpi label="טיוטה" value={funnel.draft.toLocaleString('he-IL')} compare="עדיין לא יצאו" />
        <Kpi label="נשלח" value={funnel.sent.toLocaleString('he-IL')} compare="מחכות לתשובה" />
        <Kpi label="אושר" value={funnel.approved.toLocaleString('he-IL')} compare="נסגרו" />
        <Kpi label="בלי עדכון" value={funnel.stale.length.toLocaleString('he-IL')} compare="7 ימים ומעלה" />
      </KpiRow>
      <Attention items={funnel.stale.slice(0, 3).map((row) => ({ title: row.client || row.id, reason: 'אין עדכון 7 ימים ומעלה' }))} />
      {funnel.rows.length === 0 && <Missing text="אין עדיין הצעות בתמונות המצב." />}
      <Details>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>חברה</th>
              <th>טיוטה</th>
              <th>נשלח</th>
              <th>אושר</th>
              <th>המרה</th>
              <th>ימים לסגירה</th>
            </tr>
          </thead>
          <tbody>
            {funnel.byCompany.map((row) => (
              <tr key={row.company}>
                <td>{row.company}</td>
                <td>{row.draft.toLocaleString('he-IL')}</td>
                <td>{row.sent.toLocaleString('he-IL')}</td>
                <td>{row.approved.toLocaleString('he-IL')}</td>
                <td>{row.conversion == null ? 'אין סגירות' : `${row.conversion.toLocaleString('he-IL')}%`}</td>
                <td>{row.closeDays == null ? 'אין נתון' : row.closeDays.toLocaleString('he-IL')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mrk-attention">
          {funnel.rows.map((row) => (
            <li key={row.id}>
              <strong>{row.client}</strong>
              <span>
                {BUCKET[row.bucket] ?? row.bucket}
                {row.stale ? ' · בלי עדכון' : ''}
              </span>
            </li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}
