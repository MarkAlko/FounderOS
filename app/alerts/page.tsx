import Link from 'next/link';
import { computeAlerts, loadSnapshots } from '@/lib/health';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';

export const dynamic = 'force-dynamic';

export default function AlertsPage() {
  const alerts = computeAlerts(loadSnapshots(), new Date());
  const high = alerts.filter((alert) => alert.severity === 'high').length;
  return (
    <Screen title="התראות" summary="פריטים שנתקעו. כל פריט מופיע עם הסיבה שלו.">
      <KpiRow>
        <Kpi label="התראות פתוחות" value={alerts.length.toLocaleString('he-IL')} compare="נספרות בזמן פתיחת המסך" />
        <Kpi label="חומרה גבוהה" value={high.toLocaleString('he-IL')} compare={high > 0 ? 'דורש טיפול' : 'אין פריט בחומרה גבוהה'} />
      </KpiRow>
      <Attention items={alerts.slice(0, 3).map((alert) => ({ title: alert.name, reason: alert.reason }))} />
      {alerts.length === 0 ? (
        <Missing text="אין פריטים תקועים בתמונות המצב." />
      ) : (
        <Details>
          <ul className="mrk-attention">
            {alerts.map((alert) => (
              <li key={alert.id}>
                <strong>{alert.name}</strong>
                <span>{alert.reason}</span>
              </li>
            ))}
          </ul>
        </Details>
      )}
      <p>
        <Link href="/">חזרה לראשי</Link>
      </p>
    </Screen>
  );
}
