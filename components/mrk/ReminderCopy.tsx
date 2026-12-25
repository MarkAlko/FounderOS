'use client';

import { useState } from 'react';

export function ReminderCopy({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className="mrk-quiet" onClick={() => setOpen((value) => !value)}>
        טיוטת תזכורת
      </button>
      {open && (
        <label className="mrk-card" style={{ display: 'block', marginTop: 8 }}>
          <span className="mrk-kpi-label">העתקה בלבד. שום דבר לא נשלח.</span>
          <textarea readOnly value={text} rows={4} style={{ width: '100%', marginTop: 8 }} />
        </label>
      )}
    </div>
  );
}
