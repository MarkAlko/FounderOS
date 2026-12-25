import Link from 'next/link';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readSumitSnapshot } from '@/lib/management-snapshots';
import { QUOTE_COMPANIES, quotesFollowUp } from '@/lib/quote-followup';
import { quotesInsight } from '@/lib/insights/summaries';
import { formatInsightMoney, formatInsightWhen } from '@/lib/insights/format';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { Situation } from '@/components/mrk/Situation';
import { InsightBoard } from '@/components/mrk/InsightBoard';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

async function FollowUpPage(query?: { searchParams?: { company?: string } }): Promise<React.ReactNode>;
async function FollowUpPage(query: { searchParams?: Promise<{ company?: string }> }): Promise<React.ReactNode>;
async function FollowUpPage(query?: { searchParams?: { company?: string } | Promise<{ company?: string }> }): Promise<React.ReactNode> {
  const params = (await query?.searchParams) ?? {};
  const company = QUOTE_COMPANIES.find((name) => name === params.company);
  const now = new Date();
  const view = quotesFollowUp(readMondaySnapshot(), readSumitSnapshot(), now, company);
  const open = view.rows.filter((row) => row.stage === 'sent' || row.stage === 'followup' || row.stage === 'negotiation');
  const fresh = open.filter((row) => !row.stale);
  const stale = open.filter((row) => row.stale);
  const freshAmount = fresh.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const companies = [...new Set(view.rows.map((row) => row.company))];

  if (!view.connected) {
    return (
      <Screen title="מעקב הצעות" summary="כל הצעה, מהשליחה ועד הסגירה.">
        <Missing text="אין עדיין הצעות בתמונות המצב." />
      </Screen>
    );
  }

  const toItem = (row: (typeof view.rows)[number]) => ({
    id: row.id,
    title: row.client,
    why: row.stale
      ? `לא עודכנה ${formatInsightWhen(row.updatedAt, now)}, וכנראה כבר לא רלוונטית.`
      : row.urgency === 'risk' || row.urgency === 'follow'
        ? `${row.urgencyLabel}: עברו ${row.daysSinceUpdate.toLocaleString('he-IL')} ימים בלי עדכון.`
        : 'ההצעה פתוחה ועודכנה לאחרונה.',
    action: row.stage === 'draft' ? 'להכין את ההצעה' : 'לעדכן סטטוס במאנדיי או להתקשר ללקוח',
    meta: `${row.company}${row.companyGuessed ? ' · התאמה משוערת' : ''} · ${row.stageLabel}${row.amount == null ? '' : ` · ${formatInsightMoney(row.amount)}`}${row.matched ? ' · התאמה משוערת' : ''}`,
    timeline: [`נשלחה ${formatInsightWhen(row.updatedAt, now)}`, `עדכון אחרון ${formatInsightWhen(row.updatedAt, now)}`],
    related: row.matched ? ['התאמה משוערת להצעה ממערכת ההצעות'] : [],
    source: row.id.startsWith('sumit:') ? 'מערכת ההצעות' : 'מאנדיי',
  });

  return (
    <Screen title="מעקב הצעות" summary="הצעות פתוחות לפי דחיפות. ישנות מוסתרות מהמספר הראשי.">
      <SourceFreshness ids={['monday', 'sumit']} />
      <Situation sentences={quotesInsight(now)} />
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
        <Kpi
          label="הצעות פתוחות"
          value={fresh.some((row) => row.amount !== null) ? formatInsightMoney(freshAmount) : fresh.length.toLocaleString('he-IL')}
          meaning={`בלי ישנות: ${fresh.length.toLocaleString('he-IL')}. כולל ישנות: ${open.length.toLocaleString('he-IL')}.`}
          tone={fresh.length < 16 ? 'neutral' : 'bad'}
        />
        <Kpi label="דורש מעקב" value={view.needsFollowUp.toLocaleString('he-IL')} meaning="7 ימים ומעלה בלי עדכון. זה דורש טיפול." tone={view.needsFollowUp ? 'bad' : 'good'} />
        <Kpi label="שיעור סגירה" value={view.winRate === null ? 'אין מספיק נתונים' : `${view.winRate.toLocaleString('he-IL')}%`} meaning={view.winRateReason ?? 'מתוך הצעות מאנדיי שנסגרו או נדחו ב־90 הימים האחרונים.'} tone={view.winRate === null ? 'neutral' : view.winRate < 40 ? 'bad' : 'good'} />
        <Kpi label="ימים לסגירה" value={view.avgDaysToClose === null ? 'אין מספיק נתונים' : view.avgDaysToClose.toLocaleString('he-IL')} meaning={view.closeDaysReason ?? 'ממוצע מהשליחה ועד הסגירה.'} tone="neutral" />
      </KpiRow>
      <Attention
        items={fresh
          .filter((row) => row.urgency === 'risk' || row.urgency === 'follow')
          .slice(0, 3)
          .map((row) => ({ title: row.client, reason: `${row.urgencyLabel} · ${formatInsightWhen(row.updatedAt, now)}` }))}
      />
      {view.rows.length === 0 && <Missing text="אין הצעות בחברה שנבחרה." />}
      <InsightBoard
        groups={companies.map((name) => ({
          title: name,
          items: fresh.filter((row) => row.company === name).map(toItem),
        }))}
      />
      {stale.length !== 0 && (
        <Details>
          <h2>כנראה לא מעודכן</h2>
          <InsightBoard groups={[{ title: 'לא עודכנו יותר מ־60 יום', items: stale.map(toItem) }]} />
        </Details>
      )}
    </Screen>
  );
}

export default FollowUpPage;
