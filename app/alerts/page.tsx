import Link from 'next/link';
import { computeAlerts, loadSnapshots } from '@/lib/health';

export const dynamic = 'force-dynamic';

const SEVERITY: Record<string, string> = { high: 'גבוהה', medium: 'בינונית', low: 'נמוכה' };

export default function AlertsPage() {
  const alerts = computeAlerts(loadSnapshots(), new Date());
  return (
    <div>
      <h1 className="text-[20px] font-medium" style={{ color: 'var(--text)' }}>
        התראות
      </h1>
      <p className="mt-2 max-w-[72ch] text-[13px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
        רשימת פריטים תקועים, מחושבת בזמן הפתיחה מתמונות המצב. אין שליחה ואין עדכון של המקור. המיון לפי חומרה.
      </p>
      <p className="mt-3 text-[13px]" style={{ color: 'var(--text)' }}>
        {alerts.length.toLocaleString('he-IL')} התראות
      </p>
      {alerts.length === 0 ? (
        <p className="mt-3 text-[12.5px]" style={{ color: 'var(--text-3)' }}>
          אין פריטים תקועים בתמונות המצב
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {alerts.map((alert) => (
            <li key={alert.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
              <p className="text-[13px] font-medium" style={{ color: 'var(--text)' }}>
                {alert.name}
              </p>
              <p className="mt-1 text-[12.5px]" style={{ color: 'var(--text-2)' }}>
                {alert.reason}
                {' · '}
                חומרה {SEVERITY[alert.severity]}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-[12.5px]">
        <Link href="/health" style={{ color: 'var(--text-2)' }}>
          מדדי בריאות לעסק
        </Link>
      </p>
    </div>
  );
}
