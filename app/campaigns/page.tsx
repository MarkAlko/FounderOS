import { readCampaignsSnapshot } from '@/lib/management-snapshots';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { campaignsView } from '@/lib/campaigns';
import { formatCompactHe } from '@/lib/he-format';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';

export const dynamic = 'force-dynamic';

export default function CampaignsPage() {
  const view = campaignsView(readCampaignsSnapshot(), readMondaySnapshot());
  if (!view.connected) {
    return (
      <Screen title="קמפיינים" summary="הוצאה, לידים ועלות לליד, כשמקור הקמפיינים יחובר.">
        <Missing text="מקור הנתונים לקמפיינים עוד לא חובר" />
        <p className="mrk-empty">המסך מוכן לקלוט קובץ קמפיינים. עד אז אין כאן מספרים, כי אין מקור מחובר.</p>
      </Screen>
    );
  }
  const maxSpend = Math.max(1, ...view.series.map((point) => point.spend));
  const maxLeads = Math.max(1, ...view.series.map((point) => point.leads));
  const spendLine = view.series.map((point, index) => `${20 + index * (480 / Math.max(1, view.series.length - 1))},${120 - (point.spend / maxSpend) * 100}`).join(' ');
  const leadLine = view.series.map((point, index) => `${20 + index * (480 / Math.max(1, view.series.length - 1))},${120 - (point.leads / maxLeads) * 100}`).join(' ');
  return (
    <Screen title="קמפיינים" summary="הוצאה החודש, לידים, ועלות לליד. התאמה לליד ממאנדיי מסומנת כהתאמה משוערת.">
      <SourceFreshness ids={['campaigns', 'monday']} />
      <Situation sentences={[{ text: `יש ${view.rows.length.toLocaleString('he-IL')} קמפיינים בקובץ שנקלט.`, href: '/campaigns' }]} />
      <KpiRow>
        <Kpi label="הוצאה החודש" value={formatCompactHe(view.spend ?? 0)} compare="סכום הקמפיינים שעודכנו החודש" />
        <Kpi label="לידים" value={(view.leads ?? 0).toLocaleString('he-IL')} compare="מתוך הקמפיינים" />
        <Kpi label="עלות לליד" value={view.cpl == null ? 'אין נתון' : formatCompactHe(view.cpl)} compare="הוצאה חלקי לידים" />
        <Kpi label="המרה" value={view.conversion == null ? 'אין נתון' : `${view.conversion.toLocaleString('he-IL')}%`} compare={view.conversionLabel} />
      </KpiRow>
      <section className="mrk-card">
        <h2>הוצאה מול לידים</h2>
        {view.series.length === 0 ? (
          <Missing text="אין נקודות לתרשים." />
        ) : (
          <svg viewBox="0 0 520 140" width="100%" height="140" role="img" aria-label="הוצאה מול לידים לאורך זמן">
            <polyline fill="none" stroke="var(--accent)" strokeWidth="3" points={spendLine} />
            <polyline fill="none" stroke="var(--warn)" strokeWidth="3" points={leadLine} />
          </svg>
        )}
      </section>
      <Attention items={view.attention} />
      {view.rows.length === 0 && <Missing text="הקובץ נקלט, ואין בו קמפיינים." />}
      <Details>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>קמפיין</th>
              <th>פלטפורמה</th>
              <th>חברה</th>
              <th>סטטוס</th>
              <th>הוצאה</th>
              <th>לידים</th>
              <th>התאמה</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.platform}</td>
                <td>{row.company}</td>
                <td>{row.status}</td>
                <td>{formatCompactHe(row.spend)}</td>
                <td>{row.leads.toLocaleString('he-IL')}</td>
                <td>{row.match ? `התאמה משוערת · ${row.match}` : 'אין התאמה'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Details>
    </Screen>
  );
}
