import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';

export function StubScreen({ title, summary, missing }: { title: string; summary: string; missing: string }) {
  return (
    <Screen title={title} summary={summary}>
      <KpiRow>
        <Kpi label="מצב" value="אין נתון" compare="הקובץ עדיין לא נקלט" />
      </KpiRow>
      <Missing text={missing} />
      <Attention items={[]} />
      <Details>
        <p>המסך קורא רק קבצים שכבר נקלטו. אין שליחה ואין עדכון של המקור.</p>
      </Details>
    </Screen>
  );
}
