import Link from 'next/link';
import { readBotsSnapshot } from '@/lib/bots-snapshot';
import { readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { approvalQueue, botsByCategory } from '@/lib/team-comms';
import { BOT_CATEGORY_LABEL, type BotCategory } from '@/lib/bots-labels';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

export default function BotsPage() {
  const snap = readBotsSnapshot();
  const groups = botsByCategory(snap);
  const queue = approvalQueue({ timeless: readTimelessSnapshot(), sumit: readSumitSnapshot(), whatsapp: readWhatsappSnapshot() });
  const active = snap?.bots.filter((bot) => bot.status === 'active').length ?? 0;
  const idle = snap?.bots.filter((bot) => bot.status === 'idle').length ?? 0;
  return (
    <Screen title="בוטים" summary="בוטים פעילים וממתינים לפי סוג, ותור אישורים לתצוגה בלבד.">
      <SourceFreshness ids={['bots', 'timeless', 'sumit', 'whatsapp']} />
      <KpiRow>
        <Kpi label="פעילים" value={snap ? active.toLocaleString('he-IL') : 'אין נתון'} compare="מתוך תמונת הבוטים" />
        <Kpi label="ממתינים" value={snap ? idle.toLocaleString('he-IL') : 'אין נתון'} compare="בלי פעילות" />
        <Kpi label="ממתינים לאישור" value={queue.length.toLocaleString('he-IL')} compare="תצוגה בלבד" href="/approvals" />
      </KpiRow>
      <Attention items={queue.slice(0, 3).map((item) => ({ title: item.title, reason: item.source, href: item.href }))} />
      {!snap && <Missing text="אין עדיין תמונת בוטים." />}
      <Details>
        <ul className="mrk-attention">
          {groups.map((group) => (
            <li key={group.category}>
              <strong>{group.category === 'Monday' ? 'מאנדיי' : group.category === 'WhatsApp' ? 'וואטסאפ' : (BOT_CATEGORY_LABEL[group.category as BotCategory] ?? 'אחר')}</strong>
              <span>
                פעילים {group.active.toLocaleString('he-IL')} · ממתינים {group.idle.toLocaleString('he-IL')}
              </span>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/approvals">תור האישורים</Link>
        </p>
      </Details>
    </Screen>
  );
}
