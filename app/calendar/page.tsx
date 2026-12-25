import { readCalendarSnapshot } from '@/lib/office-snapshots';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { calendarInsight } from '@/lib/insights/summaries';
import { formatDateHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { redactPii } from '@/lib/pii';

export const dynamic = 'force-dynamic';

export default function CalendarPage() {
  const snap = readCalendarSnapshot();
  const today = jerusalemDay(new Date());
  const events = (snap?.events ?? []).filter((event) => jerusalemDay(new Date(event.start)) === today);
  return (
    <Screen title="יומן" summary="הפגישות של היום, מתוך תמונת היומן שנקלטה.">
      <SourceFreshness ids={['calendar']} />
      <Situation sentences={calendarInsight()} />
      <KpiRow>
        <Kpi label="פגישות היום" value={snap ? events.length.toLocaleString('he-IL') : 'אין נתון'} compare={snap ? formatDateHe(new Date()) : 'אין תמונת יומן'} />
      </KpiRow>
      {!snap ? (
        <Missing text="אין עדיין תמונת יומן. כשתיקלט, הפגישות יופיעו כאן." />
      ) : events.length === 0 ? (
        <Missing text="אין פגישות ביומן להיום." />
      ) : (
        <ul className="mrk-attention">
          {events.map((event) => (
            <li key={event.id}>
              <strong>{redactPii(event.title)}</strong>
              <span>{formatDateHe(event.start)}</span>
            </li>
          ))}
        </ul>
      )}
      <Attention items={[]} />
      <Details>
        <p>היומן לקריאה בלבד. אין יצירה ואין שינוי של פגישה מהמסך הזה.</p>
      </Details>
    </Screen>
  );
}
