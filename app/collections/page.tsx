import { readFinanceSnapshot } from '@/lib/management-snapshots';
import { collectionsView, moneyLabel, reminderDraft } from '@/lib/money-screens';
import { formatDateHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { ReminderCopy } from '@/components/mrk/ReminderCopy';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { InsightBoard } from '@/components/mrk/InsightBoard';
import { moneyInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function CollectionsPage() {
  const finance = readFinanceSnapshot();
  const view = collectionsView(finance?.receivables, finance?.paymentHistory, jerusalemDay(new Date()));
  return (
    <Screen title="גבייה" summary="בקשות פתוחות לפי גיל. כשחסר סכום, רואים ספירה ולא ממציאים מספר.">
      <SourceFreshness ids={['finance']} />
      <Situation sentences={moneyInsight().filter((sentence) => sentence.href === '/collections')} />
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
      <InsightBoard
        groups={[
          {
            title: 'לפי דחיפות',
            items: view.ranked.slice(0, 20).map((item) => ({
              id: item.id,
              title: item.client,
              why: item.age == null ? 'אין תאריך הפקה, ולכן אי אפשר לדעת כמה זמן הבקשה פתוחה.' : `הבקשה פתוחה ${item.age.toLocaleString('he-IL')} ימים.`,
              action: 'להתקשר ללקוח',
              meta: item.amount == null ? 'אין סכום' : moneyLabel(item.amount),
              timeline: [item.expected ? `תשלום צפוי ${formatDateHe(item.expected)}` : 'אין ממוצע תשלום'],
              related: item.project ? [item.project] : [],
              source: 'קובץ הגבייה',
            })),
          },
        ]}
      />
      <Details>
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
