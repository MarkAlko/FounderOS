import Link from 'next/link';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readSumitSnapshot } from '@/lib/management-snapshots';
import { QUOTE_COMPANIES, quotesFollowUp } from '@/lib/quote-followup';
import { formatCompactHe } from '@/lib/he-format';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

async function FollowUpPage(query?: { searchParams?: { company?: string } }): Promise<React.ReactNode>;
async function FollowUpPage(query: { searchParams?: Promise<{ company?: string }> }): Promise<React.ReactNode>;
async function FollowUpPage(query?: { searchParams?: { company?: string } | Promise<{ company?: string }> }): Promise<React.ReactNode> {
  const params = (await query?.searchParams) ?? {};
  const company = QUOTE_COMPANIES.find((name) => name === params.company);
  const view = quotesFollowUp(readMondaySnapshot(), readSumitSnapshot(), new Date(), company);
  const max = Math.max(1, ...view.chart.flatMap((row) => row.buckets.map((bucket) => bucket.count)));

  if (!view.connected) {
    return (
      <Screen title="מעקב הצעות" summary="כל הצעה, מהשליחה ועד הסגירה.">
        <Missing text="אין עדיין הצעות בתמונות המצב." />
      </Screen>
    );
  }

  return (
    <Screen title="מעקב הצעות" summary="הצעות פתוחות לפי גיל ולפי חברה. הצעה בלי עדכון 7 ימים דורשת מעקב, ו־21 ימים בסיכון.">
      <SourceFreshness ids={['monday', 'sumit']} />
      <p className="mrk-empty">
        <Link href="/quotes/follow-up">כל החברות</Link>
        {QUOTE_COMPANIES.map((name) => (
          <span key={name}>
            {' · '}
            <Link href={`/quotes/follow-up?company=${encodeURIComponent(name)}`}>{name}</Link>
          </span>
        ))}
      </p>
      <KpiRow>
        <Kpi label="הצעות פתוחות" value={view.openAmount == null ? 'אין נתון' : formatCompactHe(view.openAmount)} compare={`${view.openCount.toLocaleString('he-IL')} הצעות`} />
        <Kpi label="דורש מעקב" value={view.needsFollowUp.toLocaleString('he-IL')} compare="7 ימים ומעלה בלי עדכון" />
        <Kpi label="שיעור סגירה" value={view.winRate == null ? 'אין נתון' : `${view.winRate.toLocaleString('he-IL')}%`} compare="90 הימים האחרונים" />
        <Kpi label="ימים לסגירה" value={view.avgDaysToClose == null ? 'אין נתון' : view.avgDaysToClose.toLocaleString('he-IL')} compare="ממוצע להצעות שנסגרו" />
      </KpiRow>
      <section className="mrk-card">
        <h2>הצעות פתוחות לפי גיל</h2>
        {view.openCount === 0 ? (
          <Missing text="אין הצעות פתוחות." />
        ) : (
          <svg viewBox="0 0 520 160" width="100%" height="160" role="img" aria-label="הצעות פתוחות לפי גיל ולפי חברה">
            {view.chart.map((row, rowIndex) =>
              row.buckets.map((bucket, bucketIndex) => {
                const height = (bucket.count / max) * 90;
                const x = 30 + rowIndex * 160 + bucketIndex * 36;
                return <rect key={`${row.company}-${bucket.bucket}`} x={x} y={120 - height} width="28" height={height} fill="var(--accent)" />;
              }),
            )}
          </svg>
        )}
        <p className="mrk-empty">
          {view.chart.map((row) => `${row.company}: ${row.buckets.map((bucket) => `${bucket.bucket} ${bucket.count.toLocaleString('he-IL')}`).join(', ')}`).join(' · ')}
        </p>
      </section>
      <Attention
        items={view.rows
          .filter((row) => row.urgency === 'risk' || row.urgency === 'follow')
          .slice(0, 3)
          .map((row) => ({ title: row.client, reason: `${row.urgencyLabel} · ${row.daysSinceUpdate.toLocaleString('he-IL')} ימים` }))}
      />
      {view.rows.length === 0 && <Missing text="אין הצעות בחברה שנבחרה." />}
      <Details>
        <ul className="mrk-attention">
          {view.rows.map((row) => (
            <li key={row.id}>
              <strong>{row.client}</strong>
              <span>
                {row.company} · {row.stageLabel} · {row.amount == null ? 'אין סכום' : formatCompactHe(row.amount)} · נשלחה לפני {row.daysSinceSent.toLocaleString('he-IL')} ימים · עודכן לפני {row.daysSinceUpdate.toLocaleString('he-IL')} ימים
                {row.matched ? ' · התאמה משוערת' : ''}
                {row.urgency === 'risk' || row.urgency === 'follow' ? ` · ${row.urgencyLabel}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}

export default FollowUpPage;
