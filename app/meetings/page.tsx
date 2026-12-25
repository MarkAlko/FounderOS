import { readTimelessSnapshot } from '@/lib/management-snapshots';
import { formatDateHe } from '@/lib/he-format';
import { redactPii } from '@/lib/pii';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { teamInsight } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function MeetingsPage() {
  const snap = readTimelessSnapshot();
  const meetings = snap?.meetings ?? [];
  const actions = meetings.flatMap((meeting) => meeting.actionItems);
  return (
    <Screen title="פגישות" summary="סיכומי פגישות, החלטות ומשימות. מועד חופשי מוצג כמו שנכתב.">
      <SourceFreshness ids={['timeless']} />
      <Situation sentences={teamInsight().filter((sentence) => sentence.href === '/meetings')} />
      <KpiRow>
        <Kpi label="פגישות" value={snap ? meetings.length.toLocaleString('he-IL') : 'אין נתון'} compare="בחלון האחרון" />
        <Kpi label="משימות" value={snap ? actions.length.toLocaleString('he-IL') : 'אין נתון'} compare="מתוך הסיכומים" />
      </KpiRow>
      <Attention items={meetings.slice(0, 3).map((meeting) => ({ title: redactPii(meeting.title), reason: redactPii(meeting.clientOrProject) }))} />
      {!snap && <Missing text="אין עדיין סיכומי פגישות." />}
      <Details>
        {meetings.map((meeting) => (
          <section key={meeting.id} className="mrk-card" style={{ marginBottom: 12 }}>
            <h2>
              {redactPii(meeting.title)} · {formatDateHe(meeting.date)}
            </h2>
            {meeting.decisions.map((decision) => (
              <p key={decision} className="mrk-empty">
                {redactPii(decision)}
              </p>
            ))}
            {meeting.actionItems.map((action) => (
              <p key={action.task} className="mrk-empty">
                {redactPii(action.task)}
                {action.dueDate ? ` · ${redactPii(action.dueDate)}` : ''}
              </p>
            ))}
          </section>
        ))}
      </Details>
    </Screen>
  );
}
