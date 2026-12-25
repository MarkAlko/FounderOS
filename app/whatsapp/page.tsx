import { readWhatsappSnapshot } from '@/lib/management-snapshots';
import { formatDateHe } from '@/lib/he-format';
import { redactPii } from '@/lib/pii';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { teamInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function WhatsappPage() {
  const snap = readWhatsappSnapshot();
  const open = (snap?.items ?? []).filter((item) => item.status === 'open');
  return (
    <Screen title="וואטסאפ" summary="פניות פתוחות מהוואטסאפ העסקי. אין מענה מהמסך.">
      <SourceFreshness ids={['whatsapp']} />
      <Situation sentences={teamInsight().filter((sentence) => sentence.href === '/whatsapp')} />
      <KpiRow>
        <Kpi label="פתוחות" value={snap ? open.length.toLocaleString('he-IL') : 'אין נתון'} compare="בחלון האחרון" />
      </KpiRow>
      <Attention items={open.slice(0, 3).map((item) => ({ title: redactPii(item.clientOrProject), reason: redactPii(item.summary) }))} />
      {!snap && <Missing text="אין עדיין רשימת פניות." />}
      {snap && open.length === 0 && <Missing text="אין פניות פתוחות בחלון שנקלט." />}
      <Details>
        <ul className="mrk-attention">
          {open.map((item) => (
            <li key={item.id}>
              <strong>{redactPii(item.clientOrProject)}</strong>
              <span>
                {redactPii(item.summary)} · {formatDateHe(item.date)}
              </span>
            </li>
          ))}
        </ul>
      </Details>
    </Screen>
  );
}
