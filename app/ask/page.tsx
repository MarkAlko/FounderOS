import { Attention, Details, Kpi, KpiRow, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { sourceStatuses } from '@/lib/sources';

const LABEL: Record<string, string> = {
  monday: 'מאנדיי',
  bots: 'בוטים',
  calendar: 'יומן',
  inbox: 'דואר',
  knowledge: 'ידע',
  timeless: 'פגישות',
  whatsapp: 'וואטסאפ',
  sumit: 'הצעות',
  finance: 'כסף',
};

export const dynamic = 'force-dynamic';

export default function AskPage() {
  const sources = sourceStatuses();
  const ready = sources.filter((source) => source.present);
  return (
    <Screen title="שאל את המערכת" summary="המסך קורא רק את הקבצים שכבר נקלטו. אין שליחה החוצה.">
      <SourceFreshness ids={sources.map((source) => source.id)} />
      <KpiRow>
        <Kpi label="מקורות שנקלטו" value={ready.length.toLocaleString('he-IL')} compare={`מתוך ${sources.length.toLocaleString('he-IL')}`} />
        <Kpi label="שורות" value={ready.reduce((sum, source) => sum + source.rows, 0).toLocaleString('he-IL')} compare="בלי פרטים אישיים" />
      </KpiRow>
      <Attention items={sources.filter((source) => !source.present).slice(0, 3).map((source) => ({ title: LABEL[source.id] ?? 'מקור', reason: 'המקור עוד לא נקלט' }))} />
      <Details>
        <p>אפשר לשאול על כסף, הצעות, פגישות ומשימות אחרי שהקבצים נקלטו. התשובה נשענת רק עליהם.</p>
      </Details>
    </Screen>
  );
}
