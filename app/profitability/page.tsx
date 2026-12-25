import { readFinanceSnapshot } from '@/lib/management-snapshots';
import { moneyLabel, profitabilityView } from '@/lib/money-screens';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { projectsInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function ProfitabilityPage() {
  const view = profitabilityView(readFinanceSnapshot()?.projectCosts);
  const faded = view.rows.filter((row) => row.fadeFlag).slice(0, 3);
  return (
    <Screen title="רווחיות" summary="סכום ההסכם מול ההוצאות. בלי הוצאות, השוליים הם לא זמין.">
      <SourceFreshness ids={['finance']} />
      <Situation sentences={projectsInsight()} />
      {view.expensesMissing && (
        <p className="mrk-card" role="status">
          חסרה עמודת אתר בלוח תשלומי הספקים, ולכן אי אפשר לשייך הוצאה לפרויקט. גם שינויי הזמנה עדיין לא מגיעים.
        </p>
      )}
      <KpiRow>
        <Kpi label="פרויקטים" value={view.rows.length.toLocaleString('he-IL')} compare="מתוך קובץ ההסכמים" />
        <Kpi label="שוליים" value={view.expensesMissing ? 'לא זמין' : 'מחושב'} compare={view.expensesMissing ? 'אין הוצאות רשומות' : 'לפי הפרויקטים'} />
        <Kpi label="שחיקת רווח" value={faded.length.toLocaleString('he-IL')} compare="ירידה מעל 2 נקודות אחוז" />
      </KpiRow>
      <Attention items={faded.map((row) => ({ title: row.name, reason: 'שחיקת רווח מעל 2 נקודות אחוז' }))} />
      {view.rows.length === 0 && <Missing text="אין עדיין רשימת פרויקטים לרווחיות." />}
      <Details>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>פרויקט</th>
              <th>הסכם</th>
              <th>הוצאות</th>
              <th>שוליים</th>
              <th>שינויי הזמנה</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{moneyLabel(row.quoted)}</td>
                <td>{row.expenses == null ? 'לא זמין' : moneyLabel(row.expenses)}</td>
                <td>{row.marginLabel}</td>
                <td>{row.changeRate == null ? 'לא זמין' : `${Math.round(row.changeRate * 1000) / 10}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Details>
    </Screen>
  );
}
