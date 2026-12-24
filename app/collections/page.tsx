import { readFinanceSnapshot } from '@/lib/management-snapshots';
import { collectionsView, moneyLabel, reminderDraft } from '@/lib/money-screens';
import { formatDateHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { ReminderCopy } from '@/components/mrk/ReminderCopy';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

export default function CollectionsPage() {
  const finance = readFinanceSnapshot();
  const view = collectionsView(finance?.receivables, finance?.paymentHistory, jerusalemDay(new Date()));
  return (
    <Screen title="גבייה" summary="בקשות פתוחות לפי גיל. כשחסר סכום, רואים ספירה ולא ממציאים מספר.">
      <SourceFreshness ids={['finance']} />
      {view.missingAmounts && (
        <p className="mrk-card" role="status">
          חסרים סכומים בבקשות הגבייה במנדיי
        </p>
      )}
      <KpiRow>
        <Kpi label="בקשות פתוחות" value={view.openCount.toLocaleString('he-IL')} compare={view.missingAmounts ? 'בלי סכומים' : 'כולל סכום כשיש'} />
        <Kpi label="מעל 90 יום" value={(view.buckets[3]?.count ?? 0).toLocaleString('he-IL')} compare="דורש טיפול" />
        <Kpi label="פריטים אבודים" value={view.lost.length.toLocaleString('he-IL')} compare="מוצגים בנפרד" />
      </KpiRow>
      <section className="mrk-card">
        <h2>גיל הבקשות</h2>
        <ul className="mrk-attention">
          {view.buckets.map((bucket) => (
            <li key={bucket.label}>
              <strong>{bucket.label}</strong>
              <span>{bucket.count.toLocaleString('he-IL')} בקשות</span>
            </li>
          ))}
        </ul>
      </section>
      <Attention
        items={view.ranked.slice(0, 3).map((item) => ({
          title: item.client,
          reason: item.age == null ? 'אין תאריך הפקה' : `פתוח ${item.age} ימים`,
        }))}
      />
      {!finance?.receivables && <Missing text="אין עדיין קובץ גבייה." />}
      <Details>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>לקוח</th>
              <th>גיל</th>
              <th>תשלום צפוי</th>
              <th>סכום</th>
            </tr>
          </thead>
          <tbody>
            {view.ranked.map((item) => (
              <tr key={item.id}>
                <td>{item.client}</td>
                <td>{item.age == null ? 'אין תאריך' : item.age.toLocaleString('he-IL')}</td>
                <td>{item.expected ? formatDateHe(item.expected) : 'אין ממוצע תשלום'}</td>
                <td>{moneyLabel(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {view.ranked[0] && <ReminderCopy text={reminderDraft(view.ranked[0].client, view.ranked[0].project)} />}
        <h2>אבודים</h2>
        {view.lost.length === 0 ? (
          <Missing text="אין פריטים אבודים בקובץ." />
        ) : (
          <ul className="mrk-attention">
            {view.lost.map((item) => (
              <li key={item.id}>
                <strong>{item.client}</strong>
                <span>{moneyLabel(item.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Details>
    </Screen>
  );
}
