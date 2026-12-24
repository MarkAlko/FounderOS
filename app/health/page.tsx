import type { ReactNode } from 'react';
import { computeHealth, loadSnapshots } from '@/lib/health';
import type { HealthState } from '@/lib/health-thresholds';

export const dynamic = 'force-dynamic';

const STATE_LABEL: Record<HealthState | 'missing', string> = {
  green: 'תקין',
  yellow: 'לתשומת לב',
  red: 'דורש טיפול',
  missing: 'אין תמונת מצב',
};

const STATE_COLOR: Record<HealthState | 'missing', string> = {
  green: 'var(--h6-live-green)',
  yellow: 'var(--h6-gold)',
  red: 'var(--err)',
  missing: 'var(--text-3)',
};

function Card({ title, state, children }: { title: string; state: HealthState | 'missing'; children: ReactNode }) {
  return (
    <section className="rounded-lg border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium" style={{ color: 'var(--text)' }}>
          {title}
        </h2>
        <span className="text-[11.5px]" style={{ color: STATE_COLOR[state] }}>
          {STATE_LABEL[state]}
        </span>
      </div>
      {children}
    </section>
  );
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (rows.length === 0) return <p className="text-[12.5px]" style={{ color: 'var(--text-3)' }}>אין נתונים</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((row) => (
        <li key={row.label} className="text-[12px]" style={{ color: 'var(--text-2)' }}>
          <div className="flex justify-between gap-2">
            <span className="truncate">{row.label}</span>
            <span>{row.value.toLocaleString('he-IL')}</span>
          </div>
          <div className="mt-0.5 h-1.5 rounded-full" style={{ background: 'var(--border)' }}>
            <div className="h-1.5 rounded-full" style={{ width: `${Math.round((row.value / max) * 100)}%`, background: 'var(--accent)' }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function HealthPage() {
  const report = computeHealth(loadSnapshots(), new Date());
  const n = (value: number) => value.toLocaleString('he-IL');
  return (
    <div>
      <h1 className="text-[20px] font-medium" style={{ color: 'var(--text)' }}>
        מדדי בריאות לעסק
      </h1>
      <p className="mt-2 max-w-[72ch] text-[13px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
        המספרים מחושבים רק מתמונות המצב שכבר נקלטו. אין מקור חדש, ואין שליחה החוצה. ירוק תקין, צהוב לתשומת לב, אדום דורש טיפול.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Card title="מכירות והצעות" state={report.quotes.state}>
          <p className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            פתוחות {n(report.quotes.open)} · נשלחו ב־30 יום {n(report.quotes.sent30)} · נסגרו {n(report.quotes.won)} · אבדו {n(report.quotes.lost)}
          </p>
          <p className="mt-1 text-[12.5px]" style={{ color: 'var(--text)' }}>
            שיעור המרה {report.quotes.conversion == null ? 'אין הצעות סגורות' : `${n(report.quotes.conversion)}%`}
          </p>
        </Card>
        <Card title="לידים" state={report.leads.state}>
          <p className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            חדשים ב־7 ימים {n(report.leads.new7)} · ב־30 יום {n(report.leads.new30)}
          </p>
        </Card>
        <Card title="ביצוע" state={report.execution.state}>
          <p className="mb-2 text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            פרויקטים פעילים {n(report.execution.activeProjects)} · באיחור {n(report.execution.overdue)}
          </p>
          <Bars rows={report.execution.byStatus.map((row) => ({ label: row.status, value: row.count }))} />
        </Card>
        <Card title="כספים, סיכום בלבד" state={report.finance.state}>
          {report.finance.boards.length === 0 ? (
            <p className="text-[12.5px]" style={{ color: 'var(--text-3)' }}>אין סיכום כספים בתמונה</p>
          ) : (
            report.finance.boards.map((board) => (
              <div key={board.name} className="mb-2">
                <h3 className="text-[12.5px]" style={{ color: 'var(--text)' }}>{board.name}</h3>
                <Bars rows={board.byStatus.map((row) => ({ label: row.status, value: row.count }))} />
              </div>
            ))
          )}
        </Card>
        <Card title="עומס צוות" state={report.team.state}>
          <Bars rows={report.team.owners.map((row) => ({ label: row.owner, value: row.open }))} />
        </Card>
        <Card title="תיבה" state={report.inbox.state}>
          <p className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            לא נקראו {n(report.inbox.unread)} · חשובים בלי מענה {n(report.inbox.important)}
          </p>
        </Card>
        <Card title="יומן" state={report.calendar.state}>
          <p className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            פגישות השבוע {n(report.calendar.meetingsThisWeek)}
          </p>
        </Card>
        <Card title="בוטים" state={report.bots.state}>
          <p className="text-[12.5px]" style={{ color: 'var(--text-2)' }}>
            פעילים {n(report.bots.active)} · ממתינים {n(report.bots.idle)} · לא ידוע {n(report.bots.unknown)}
          </p>
        </Card>
      </div>
    </div>
  );
}
