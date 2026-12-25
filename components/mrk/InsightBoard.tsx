'use client';

import { useState } from 'react';

export type InsightItem = {
  id: string;
  title: string;
  why: string;
  action: string;
  meta?: string;
  timeline: string[];
  related: string[];
  source: string;
};

export function InsightBoard({ groups }: { groups: { title: string; items: InsightItem[] }[] }) {
  const [open, setOpen] = useState<InsightItem | null>(null);
  const visible = groups.filter((group) => group.items.length > 0);
  if (visible.length === 0) return <p className="mrk-empty">אין פריטים להצגה.</p>;
  return (
    <>
      {visible.map((group) => (
        <section key={group.title} className="mrk-card">
          <h2>{group.title}</h2>
          <ul className="mrk-attention">
            {group.items.map((item) => (
              <li key={item.id}>
                <button type="button" className="mrk-item" onClick={() => setOpen(item)}>
                  <strong>{item.title}</strong>
                  <span>{item.why}</span>
                  <span>מה לעשות: {item.action}</span>
                  {item.meta ? <span>{item.meta}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {open && (
        <aside className="mrk-drawer" role="dialog" aria-label={open.title}>
          <button type="button" className="mrk-quiet" onClick={() => setOpen(null)}>
            סגירה
          </button>
          <h2>{open.title}</h2>
          <p>{open.why}</p>
          <p>מה לעשות: {open.action}</p>
          <h3>ציר זמן</h3>
          <ul>
            {open.timeline.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>פריטים קשורים</h3>
          {open.related.length === 0 ? <p className="mrk-empty">אין פריט קשור.</p> : (
            <ul>
              {open.related.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <p className="mrk-empty">מקור: {open.source}</p>
        </aside>
      )}
    </>
  );
}
