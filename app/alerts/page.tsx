import Link from 'next/link';
import { capAlertsByKind, computeAlerts, computeCleanupAlerts, loadSnapshots } from '@/lib/health';
import { HEALTH_THRESHOLDS } from '@/lib/health-thresholds';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';

export const dynamic = 'force-dynamic';

const KIND: Record<string, string> = {
  quote: 'הצעות',
  'quote-followup': 'מעקב הצעות',
  'task-overdue': 'משימות באיחור',
  'task-stale': 'פריטים בלי עדכון',
  lead: 'לידים',
  email: 'דואר',
  bot: 'בוטים',
};

export default function AlertsPage() {
  const now = new Date();
  const bundle = loadSnapshots();
  const alerts = computeAlerts(bundle, now);
  const cleanup = computeCleanupAlerts(bundle, now);
  const capped = capAlertsByKind(alerts);
  const high = alerts.filter((alert) => alert.severity === 'high').length;
  return (
    <Screen title="התראות" summary="פריטים שנתקעו לאחרונה. המיון לפי חומרה, ואחר כך לפי מה שקרה לאחרונה.">
      <KpiRow>
        <Kpi label="התראות פתוחות" value={alerts.length.toLocaleString('he-IL')} compare={`מוצגות עד ${HEALTH_THRESHOLDS.alerts.displayCapPerKind} מכל סוג`} />
        <Kpi label="חומרה גבוהה" value={high.toLocaleString('he-IL')} compare={high > 0 ? 'דורש טיפול' : 'אין פריט בחומרה גבוהה'} />
        <Kpi label="ישנים לניקוי" value={cleanup.length.toLocaleString('he-IL')} compare="מעל 90 יום, בקבוצה נפרדת" />
      </KpiRow>
      <Attention items={alerts.slice(0, 3).map((alert) => ({ title: alert.name, reason: alert.reason }))} />
      {alerts.length === 0 ? (
        <Missing text="אין פריטים תקועים בתמונות המצב." />
      ) : (
        <Details>
          {Object.entries(capped.totals).map(([kind, total]) => (
            <section key={kind} className="mrk-card" style={{ marginBottom: 12 }}>
              <h2>
                {KIND[kind] ?? kind} · {total.toLocaleString('he-IL')}
              </h2>
              <ul className="mrk-attention">
                {capped.shown
                  .filter((alert) => alert.kind === kind)
                  .map((alert) => (
                    <li key={alert.id}>
                      <strong>{alert.name}</strong>
                      <span>{alert.reason}</span>
                    </li>
                  ))}
              </ul>
              {total > HEALTH_THRESHOLDS.alerts.displayCapPerKind && (
                <p className="mrk-empty">
                  מוצגות {HEALTH_THRESHOLDS.alerts.displayCapPerKind} מתוך {total.toLocaleString('he-IL')}
                </p>
              )}
            </section>
          ))}
        </Details>
      )}
      {cleanup.length > 0 && (
        <details className="mrk-details">
          <summary>ישנים – לניקוי · {cleanup.length.toLocaleString('he-IL')}</summary>
          <ul className="mrk-attention">
            {cleanup.slice(0, 20).map((alert) => (
              <li key={alert.id}>
                <strong>{alert.name}</strong>
                <span>{alert.reason}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p>
        <Link href="/">חזרה לראשי</Link>
      </p>
    </Screen>
  );
}
