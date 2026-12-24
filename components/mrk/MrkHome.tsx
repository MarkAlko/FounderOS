import Link from 'next/link';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { mrkHomeModel } from '@/lib/mrk-home';
import { formatDateHe } from '@/lib/he-format';
import { OPERATOR_NAME } from '@/lib/operator';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { readHistory } from '@/lib/history';

const NAME = OPERATOR_NAME === 'Operator' ? 'מארק' : OPERATOR_NAME;

export function MrkHome() {
  const model = mrkHomeModel();
  const history = readHistory(30);
  const spark = history.map((row) => row.alerts);
  return (
    <Screen
      title={`${model.greeting}, ${NAME}`}
      summary={`${model.date}. ארבעה מספרים, מה שמחכה היום, והפגישות של היום.`}
    >
      <SourceFreshness ids={['monday', 'finance', 'calendar']} />
      {spark.length > 1 && (
        <svg viewBox="0 0 120 24" width="120" height="24" role="img" aria-label="התראות ב־30 הימים האחרונים">
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            points={spark.map((value, index) => `${(index / (spark.length - 1)) * 120},${22 - (value / Math.max(1, ...spark)) * 20}`).join(' ')}
          />
        </svg>
      )}
      <KpiRow>
        <Kpi
          label="מזומן ידוע"
          value={model.cash ?? 'אין נתון'}
          compare={model.cashMissing ? 'אין יתרה עדכנית מהחשבונות' : 'לעומת שבוע שעבר: אין עדיין היסטוריה'}
          href="/cashflow"
        />
        <Kpi
          label="כסף לגבייה"
          value={model.collect ?? 'אין נתון'}
          compare={model.collectMissing ? 'אין עדיין קובץ גבייה' : 'בקשות פתוחות'}
          href="/collections"
        />
        <Kpi
          label="הצעות פתוחות"
          value={model.quotes ?? 'אין נתון'}
          compare={model.quotesMissing ? 'אין עדיין תמונת הצעות' : 'סכום ההצעות שעדיין פתוחות'}
          href="/quotes"
        />
        <Kpi
          label="פרויקטים בביצוע"
          value={model.projects ?? 'אין נתון'}
          compare={model.projectsMissing ? 'אין עדיין רשימת פרויקטים' : 'לפי הלוחות הפתוחים'}
          href="/projects"
        />
      </KpiRow>

      <section className="mrk-card">
        <h2>מה מחכה לך היום</h2>
        {model.waiting.length === 0 ? (
          <Missing text="אין היום פריט שמחכה לטיפול." />
        ) : (
          <ul className="mrk-attention">
            {model.waiting.map((item) => (
              <li key={item.title + item.reason}>
                <Link href={item.href}>{item.title}</Link>
                <span>{item.reason}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mrk-card">
        <h2>הפגישות של היום</h2>
        {model.meetings.length === 0 ? (
          <Missing text="אין פגישות ביומן להיום, או שעדיין לא נקלטה תמונת יומן." />
        ) : (
          <ul className="mrk-attention">
            {model.meetings.map((meeting) => (
              <li key={meeting.title + meeting.when}>
                <strong>{meeting.title}</strong>
                <span>{formatDateHe(meeting.when)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Attention items={model.attention} />
      <Details>
        <p>
          <Link href="/alerts">כל ההתראות</Link>
          {' · '}
          <Link href="/trends">מגמות</Link>
          {' · '}
          <Link href="/health">מדדי בריאות</Link>
        </p>
      </Details>
    </Screen>
  );
}
