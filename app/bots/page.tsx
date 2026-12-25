import Link from 'next/link';
import { readBotsSnapshot } from '@/lib/bots-snapshot';
import { readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { approvalQueue, botsByCategory } from '@/lib/team-comms';
import { BOT_CATEGORY_LABEL, type BotCategory } from '@/lib/bots-labels';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { InsightBoard } from '@/components/mrk/InsightBoard';
import { teamInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function BotsPage() {
  const snap = readBotsSnapshot();
  const groups = botsByCategory(snap);
  const queue = approvalQueue({ timeless: readTimelessSnapshot(), sumit: readSumitSnapshot(), whatsapp: readWhatsappSnapshot() });
  const active = snap?.bots.filter((bot) => bot.status === 'active').length ?? 0;
  const idle = snap?.bots.filter((bot) => bot.status === 'idle').length ?? 0;
  return (
    <Screen title="בוטים" summary="מי עובד, מי ממתין, ומה מחכה לאישור.">
      <SourceFreshness ids={['bots', 'timeless', 'sumit', 'whatsapp']} />
      <Situation sentences={teamInsight()} />
      <KpiRow>
        <Kpi label="פעילים" value={snap ? active.toLocaleString('he-IL') : 'אין נתון'} meaning="בוט פעיל עבד לאחרונה." tone={active ? 'good' : 'bad'} />
        <Kpi label="ממתינים" value={snap ? idle.toLocaleString('he-IL') : 'אין נתון'} meaning="ממתין אינו תקלה לבדו." tone={idle > active ? 'bad' : 'neutral'} />
        <Kpi label="ממתינים לאישור" value={queue.length.toLocaleString('he-IL')} meaning="תצוגה בלבד. אין אישור מהמסך." tone={queue.length ? 'bad' : 'good'} href="/approvals" />
      </KpiRow>
      <Attention items={queue.slice(0, 3).map((item) => ({ title: item.title, reason: item.source, href: item.href }))} />
      {!snap && <Missing text="אין עדיין תמונת בוטים." />}
      <InsightBoard
        groups={groups.map((group) => ({
          title: group.category === 'Monday' ? 'מאנדיי' : group.category === 'WhatsApp' ? 'וואטסאפ' : (BOT_CATEGORY_LABEL[group.category as BotCategory] ?? 'אחר'),
          items: [
            {
              id: group.category,
              title: `${group.active.toLocaleString('he-IL')} פעילים`,
              why: group.idle ? `${group.idle.toLocaleString('he-IL')} בוטים בקבוצה הזו ממתינים.` : 'אין בוט ממתין בקבוצה.',
              action: 'לפתוח את תור האישורים אם יש פריט שמחכה',
              timeline: [],
              related: [],
              source: 'תמונת הבוטים',
            },
          ],
        }))}
      />
      <p className="mrk-empty">
        <Link href="/approvals">תור האישורים</Link>
      </p>
    </Screen>
  );
}
