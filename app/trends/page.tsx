import { readHistory } from '@/lib/history';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';

export const dynamic = 'force-dynamic';

export default function TrendsPage() {
  const month = readHistory(30);
  const quarter = readHistory(90);
  return (
    <Screen title="מגמות" summary="מה שנשמר בכל קליטה, ל־30 יום ול־90 יום. יום בלי רשומה לא מומצא.">
      <KpiRow>
        <Kpi label="ימים ב־30" value={month.length.toLocaleString('he-IL')} compare="רשומות שנשמרו" />
        <Kpi label="ימים ב־90" value={quarter.length.toLocaleString('he-IL')} compare="רשומות שנשמרו" />
        <Kpi label="התראות אחרונות" value={month.at(-1) ? month.at(-1)!.alerts.toLocaleString('he-IL') : 'אין נתון'} compare="ביום האחרון שנשמר" />
      </KpiRow>
      {month.length === 0 && <Missing text="אין עדיין היסטוריה יומית. היא נשמרת בכל קליטה." />}
      <Attention items={[]} />
      <Details>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>יום</th>
              <th>מזומן</th>
              <th>גבייה</th>
              <th>הצעות</th>
              <th>התראות</th>
            </tr>
          </thead>
          <tbody>
            {quarter.map((row) => (
              <tr key={row.date}>
                <td>{row.date}</td>
                <td>{row.cash ?? 'אין נתון'}</td>
                <td>{row.collect ?? 'אין נתון'}</td>
                <td>{row.quotes ?? 'אין נתון'}</td>
                <td>{row.alerts.toLocaleString('he-IL')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Details>
    </Screen>
  );
}
