import { formatDateHe } from '@/lib/he-format';
import { sourceStatuses } from '@/lib/sources';

const LABEL: Record<string, string> = {
  monday: 'מאנדיי',
  bots: 'בוטים',
  calendar: 'יומן',
  inbox: 'דואר',
  knowledge: 'ידע',
  timeless: 'פגישות',
  whatsapp: 'וואטסאפ',
  sumit: 'הצעות',
  finance: 'כסף',
  campaigns: 'קמפיינים',
};

export function SourceFreshness({ ids }: { ids: string[] }) {
  const rows = sourceStatuses().filter((source) => ids.includes(source.id));
  return (
    <p className="mrk-empty">
      {rows
        .map((source) => {
          const name = LABEL[source.id] ?? source.id;
          if (!source.present) return `${name}: אין קובץ`;
          const when = source.updatedAt ? formatDateHe(source.updatedAt) : '';
          return `${name}: ${source.rows.toLocaleString('he-IL')} שורות${when ? ` · עודכן ${when}` : ''}`;
        })
        .join(' · ')}
    </p>
  );
}
