import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readFinanceSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { riskScore } from '@/lib/sales-projects';
import { RISK_WEIGHTS } from '@/lib/metrics/definitions';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { projectsInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function RiskPage() {
  const rows = riskScore({
    costs: readFinanceSnapshot()?.projectCosts,
    monday: readMondaySnapshot(),
    whatsapp: readWhatsappSnapshot(),
    history: readFinanceSnapshot()?.paymentHistory,
    now: new Date(),
  });
  return (
    <Screen title="סיכון" summary="ציון בין 0 ל־100 לכל פרויקט, עם הסיבה לידו.">
      <SourceFreshness ids={['finance', 'monday', 'whatsapp']} />
      <Situation sentences={projectsInsight()} />
      <KpiRow>
        <Kpi label="פרויקטים" value={rows.length.toLocaleString('he-IL')} compare="עם ציון" />
        <Kpi label="מעל 60" value={rows.filter((row) => row.score > 60).length.toLocaleString('he-IL')} compare="דורש טיפול" />
      </KpiRow>
      <Attention items={rows.slice(0, 3).map((row) => ({ title: row.name, reason: `${row.score} · ${row.reasons[0]}` }))} />
      {rows.length === 0 && <Missing text="אין עדיין פרויקטים לציון סיכון." />}
      <Details>
        <p className="mrk-empty">
          משקלות: משלם איטי {RISK_WEIGHTS.slowPayer}, משימות באיחור {RISK_WEIGHTS.overdueTasks}, בלי עדכון {RISK_WEIGHTS.staleUpdate}, פנייה פתוחה {RISK_WEIGHTS.whatsappOpen}, שלב תקוע {RISK_WEIGHTS.stuckStage}, סכום בסיכון {RISK_WEIGHTS.quoteAtStake}.
        </p>
        <ul className="mrk-attention">
          {rows.map((row) => (
            <li key={row.id}>
              <strong>
                {row.name} · {row.score}
              </strong>
              <span>{row.reasons.join(' · ')}</span>
            </li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}
