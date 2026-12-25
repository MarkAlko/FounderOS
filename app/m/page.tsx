import Link from 'next/link';
import { mrkHomeModel } from '@/lib/mrk-home';
import { Attention, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { homeInsights } from '@/lib/insights/summaries';

export const dynamic = 'force-dynamic';

export default function MobileBriefPage() {
  const model = mrkHomeModel();
  return (
    <Screen title="תדריך" summary={`${model.greeting}. המספרים של היום, ומה שמחכה.`}>
      <SourceFreshness ids={['monday', 'finance', 'calendar']} />
      <Situation sentences={homeInsights()} />
      <KpiRow>
        <Kpi label="מזומן ידוע" value={model.cash ?? 'אין נתון'} compare="חשבונות עדכניים" href="/cashflow" />
        <Kpi label="כסף לגבייה" value={model.collect ?? 'אין נתון'} compare="בקשות פתוחות" href="/collections" />
        <Kpi label="הצעות פתוחות" value={model.quotes ?? 'אין נתון'} compare="שעדיין לא נסגרו" href="/quotes" />
        <Kpi label="פרויקטים" value={model.projects ?? 'אין נתון'} compare="בביצוע" href="/projects" />
      </KpiRow>
      {model.waiting.length === 0 ? <Missing text="אין היום פריט שמחכה לטיפול." /> : <Attention items={model.waiting.slice(0, 3)} />}
      <p className="mrk-empty">
        <Link href="/">למסך הראשי</Link>
      </p>
    </Screen>
  );
}
