import Link from 'next/link';
import { readFinanceSnapshot, readSumitSnapshot } from '@/lib/management-snapshots';
import { cashflowForecast, moneyLabel } from '@/lib/money-screens';
import { formatDateHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { moneyInsight } from '@/lib/insights/summaries';
import { formatInsightMoney, formatInsightWhen } from '@/lib/insights/format';

export const dynamic = 'force-dynamic';

export default async function CashflowPage({ searchParams }: { searchParams?: Promise<{ past?: string; scenario?: string }> }) {
  const params = searchParams ? await searchParams : {};
  const finance = readFinanceSnapshot();
  const today = jerusalemDay(new Date());
  const forecast = cashflowForecast({
    bank: finance?.bankBalances,
    receivables: finance?.receivables,
    history: finance?.paymentHistory,
    outflows: finance?.outflows,
    sumit: readSumitSnapshot(),
    today,
    includePast: params.past === '1',
    scenario: params.scenario === '1',
  });
  const weak = forecast.weeks.filter((week) => week.flag).slice(0, 3);
  const max = Math.max(1, ...forecast.weeks.map((week) => Math.abs(week.close)));
  return (
    <Screen title="תזרים" summary="כמה כסף יש, ומה צפוי לצאת ולהיכנס.">
      <SourceFreshness ids={['finance']} />
      <Situation sentences={moneyInsight()} />
      <KpiRow>
        <Kpi
          label="יתרת פתיחה"
          value={forecast.cash.hasFresh ? formatInsightMoney(forecast.cash.opening) : 'אין נתון'}
          meaning={forecast.cash.hasFresh ? 'רק חשבונות בשקלים שעודכנו השבוע.' : 'אין חשבון עדכני, ולכן אין יתרה לספירה.'}
          compare={forecast.cash.asOf ? formatInsightWhen(forecast.cash.asOf) : undefined}
          tone={forecast.cash.hasFresh && forecast.cash.opening > 0 ? 'good' : 'bad'}
        />
        <Kpi label="תשלומים מהעבר" value={forecast.past.count.toLocaleString('he-IL')} meaning="נרשמו לפני יותר משבועיים. לא נגרעים בלי בדיקה." compare={formatInsightMoney(forecast.past.total)} tone={forecast.past.count ? 'bad' : 'good'} />
        <Kpi label="משכורות לחודש" value={forecast.payroll ? formatInsightMoney(forecast.payroll) : 'אין נתון'} meaning="ממוצע החודשים שכבר שולמו." tone="neutral" />
        <Kpi label="שבועות מתחת לסף" value={forecast.weeks.filter((week) => week.flag).length.toLocaleString('he-IL')} meaning="שבוע שבו היתרה יורדת מתחת לאפס." tone={forecast.weeks.some((week) => week.flag) ? 'bad' : 'good'} />
      </KpiRow>

      <section className="mrk-card">
        <h2>יתרה לפי שבוע</h2>
        <svg viewBox="0 0 520 140" width="100%" height="140" role="img" aria-label="יתרת סגירה לפי שבוע">
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            points={forecast.weeks.map((week, index) => `${20 + index * 38},${120 - ((week.close + max) / (max * 2)) * 100}`).join(' ')}
          />
        </svg>
      </section>

      <Attention items={weak.map((week) => ({ title: `שבוע ${week.index}`, reason: week.flag ?? '' }))} />

      <section className="mrk-card">
        <h2>תשלומים פתוחים מהעבר – לבדיקה</h2>
        <p className="mrk-empty">
          {forecast.past.count.toLocaleString('he-IL')} פריטים · {moneyLabel(forecast.past.total)}
        </p>
        <p>
          <Link href={params.past === '1' ? '/cashflow' : '/cashflow?past=1'}>
            {params.past === '1' ? 'להוציא את תשלומי העבר מהשבוע הראשון' : 'לכלול את תשלומי העבר בשבוע הראשון'}
          </Link>
          {' · '}
          <Link href={params.scenario === '1' ? '/cashflow' : '/cashflow?scenario=1'}>
            {params.scenario === '1' ? 'בלי הצעות שאושרו' : 'תרחיש: לכלול הצעות שאושרו'}
          </Link>
        </p>
      </section>

      {!finance && <Missing text="אין עדיין נתוני תזרים. כשייקלטו יתרות ותשלומים, התחזית תתמלא." />}

      <Details>
        <h2>חשבונות</h2>
        {forecast.cash.accounts.length === 0 ? (
          <Missing text="אין שורות חשבון. אין גם יתרות של בנקים ישראליים." />
        ) : (
          <table className="mrk-table">
            <thead>
              <tr>
                <th>חשבון</th>
                <th>מטבע</th>
                <th>יתרה</th>
                <th>עודכן</th>
              </tr>
            </thead>
            <tbody>
              {forecast.cash.accounts.map((account) => (
                <tr key={account.accountLabel + account.currency}>
                  <td>{account.accountLabel}</td>
                  <td>{account.currency === 'ILS' ? 'שקל' : account.currency === 'USD' ? 'דולר' : account.currency === 'EUR' ? 'אירו' : 'מטבע אחר'}</td>
                  <td>{account.balance.toLocaleString('he-IL')}</td>
                  <td>
                    {formatDateHe(account.asOf)}
                    {account.fresh ? '' : ' · ישן, לא נספר'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p>
          סכומים לפי מטבע:{' '}
          {Object.entries(forecast.cash.totals)
            .map(([currency, total]) => `${currency === 'ILS' ? 'שקל' : currency === 'USD' ? 'דולר' : currency === 'EUR' ? 'אירו' : 'מטבע אחר'} ${total.toLocaleString('he-IL')}`)
            .join(' · ') || 'אין'}
        </p>
        <table className="mrk-table">
          <thead>
            <tr>
              <th>שבוע</th>
              <th>נכנס</th>
              <th>יוצא</th>
              <th>יתרה</th>
            </tr>
          </thead>
          <tbody>
            {forecast.weeks.map((week) => (
              <tr key={week.start}>
                <td>
                  {formatDateHe(week.start)} – {formatDateHe(week.end)}
                </td>
                <td>{week.inflow.toLocaleString('he-IL')}</td>
                <td>{week.outflow.toLocaleString('he-IL')}</td>
                <td>
                  {week.close.toLocaleString('he-IL')}
                  {week.flag ? ` · ${week.flag}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul>
          {forecast.assumptions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}
