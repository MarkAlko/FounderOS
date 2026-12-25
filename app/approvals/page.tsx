import Link from 'next/link';
import { readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { approvalQueue } from '@/lib/team-comms';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { teamInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function ApprovalsPage() {
  const queue = approvalQueue({ timeless: readTimelessSnapshot(), sumit: readSumitSnapshot(), whatsapp: readWhatsappSnapshot() });
  return (
    <Screen title="תור אישורים" summary="פריטים שממתינים לאישור. המסך מציג בלבד, ואין כפתור פעולה.">
      <SourceFreshness ids={['timeless', 'sumit', 'whatsapp']} />
      <Situation sentences={teamInsight().slice(0, 2)} />
      <KpiRow>
        <Kpi label="ממתינים" value={queue.length.toLocaleString('he-IL')} compare="פגישות, טיוטות ופניות" />
      </KpiRow>
      <Attention items={queue.slice(0, 3).map((item) => ({ title: item.title, reason: item.source, href: item.href }))} />
      {queue.length === 0 && <Missing text="אין כרגע פריט שממתין לאישור, או שהמקורות עדיין לא נקלטו." />}
      <Details>
        <ul className="mrk-attention">
          {queue.map((item) => (
            <li key={item.id}>
              <Link href={item.href}>{item.title}</Link>
              <span>{item.source}</span>
            </li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}
