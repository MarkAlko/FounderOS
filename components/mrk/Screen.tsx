import type { ReactNode } from 'react';
import Link from 'next/link';

export function Screen({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <div className="mrk-screen">
      <h1>{title}</h1>
      <p className="mrk-summary">{summary}</p>
      {children}
    </div>
  );
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <div className="mrk-kpis">{children}</div>;
}

export function Kpi({
  label,
  value,
  compare,
  meaning,
  tone,
  trend,
  href,
}: {
  label: string;
  value: string;
  compare?: string;
  meaning?: string;
  tone?: 'good' | 'bad' | 'neutral';
  trend?: string | null;
  href?: string;
}) {
  const body = (
    <>
      <div className="mrk-kpi-label">{label}</div>
      <div className="mrk-kpi-value">
        {value}
        {trend ? <span className="mrk-trend"> {trend}</span> : null}
      </div>
      {meaning && <div className={`mrk-kpi-compare mrk-tone-${tone ?? 'neutral'}`}>{meaning}</div>}
      {compare && <div className="mrk-kpi-compare">{compare}</div>}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="mrk-card mrk-kpi">
        {body}
      </Link>
    );
  }
  return <div className="mrk-card mrk-kpi">{body}</div>;
}

export function Attention({ items }: { items: { title: string; reason: string; href?: string }[] }) {
  const shown = items.slice(0, 3);
  return (
    <section className="mrk-card">
      <h2>דורש תשומת לב</h2>
      {shown.length === 0 ? (
        <p className="mrk-empty">אין כרגע פריט שדורש תשומת לב.</p>
      ) : (
        <ul className="mrk-attention">
          {shown.map((item) => (
            <li key={item.title + item.reason}>
              {item.href ? <Link href={item.href}>{item.title}</Link> : <strong>{item.title}</strong>}
              <span>{item.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Details({ children }: { children: ReactNode }) {
  return (
    <details className="mrk-details">
      <summary>לפרטים</summary>
      <div>{children}</div>
    </details>
  );
}

export function Missing({ text }: { text: string }) {
  return <p className="mrk-empty">{text}</p>;
}
