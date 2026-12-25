import Link from 'next/link';
import { Attention, Missing, Screen } from '@/components/mrk/Screen';
import { Situation } from '@/components/mrk/Situation';
import { homeInsights } from '@/lib/insights/summaries';
import { mrkHomeModel } from '@/lib/mrk-home';
import { formatInsightWhen } from '@/lib/insights/format';
import { OPERATOR_NAME } from '@/lib/operator';
import { computeAlerts, loadSnapshots } from '@/lib/health';

const NAME = OPERATOR_NAME === 'Operator' ? 'מארק' : OPERATOR_NAME;

export function MrkHome() {
  const now = new Date();
  const model = mrkHomeModel(now);
  const sentences = homeInsights(now);
  const attention = computeAlerts(loadSnapshots(), now)
    .slice(0, 3)
    .map((alert) => ({ title: alert.name, reason: alert.reason, href: '/alerts' }));
  return (
    <Screen title="תמונת מצב" summary={`${model.greeting}, ${NAME}. משפטים קצרים על הכסף, המכירות, הפרויקטים והצוות.`}>
      <Situation sentences={sentences} />
      <Attention items={attention} />
      <section className="mrk-card">
        <h2>הפגישות של היום</h2>
        {model.meetings.length === 0 ? (
          <Missing text="אין פגישות ביומן להיום, או שעדיין לא נקלטה תמונת יומן." />
        ) : (
          <ul className="mrk-attention">
            {model.meetings.map((meeting) => (
              <li key={meeting.title + meeting.when}>
                <strong>{meeting.title}</strong>
                <span>{formatInsightWhen(meeting.when, now)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mrk-empty">
        <Link href="/alerts">כל ההתראות</Link>
      </p>
    </Screen>
  );
}
