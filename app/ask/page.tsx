import { Attention, Details, Kpi, KpiRow, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { answerFromSnapshots, maybeGemini } from '@/lib/ask';
import { sourceStatuses } from '@/lib/sources';
import { Situation } from '@/components/mrk/Situation';
import { homeInsights } from '@/lib/insights/summaries';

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
  campaigns: 'קמפיינים',
};

export const dynamic = 'force-dynamic';

async function AskPage(query?: { searchParams?: { q?: string } }): Promise<React.ReactNode>;
async function AskPage(query: { searchParams?: Promise<{ q?: string }> }): Promise<React.ReactNode>;
async function AskPage(query?: { searchParams?: { q?: string } | Promise<{ q?: string }> }): Promise<React.ReactNode> {
  const params = (await query?.searchParams) ?? {};
  const question = params.q?.trim() ?? '';
  const result = question ? await maybeGemini(answerFromSnapshots(question)) : null;
  const sources = sourceStatuses();
  const ready = sources.filter((source) => source.present);
  return (
    <Screen title="שאל את המערכת" summary="שאלה בעברית על הקבצים שכבר נקלטו. אין שליחה החוצה, אלא אם מפתח התשובות מוגדר.">
      <SourceFreshness ids={sources.map((source) => source.id)} />
      <Situation sentences={homeInsights().slice(0, 3)} />
      <form className="mrk-card" action="/ask" method="get">
        <label htmlFor="q">השאלה</label>
        <input id="q" name="q" defaultValue={question} placeholder="למשל: כמה כסף לגבייה" />
        <button type="submit">שאלו</button>
      </form>
      {result && (
        <section className="mrk-card">
          <h2>תשובה</h2>
          <p>{result.answer}</p>
          <p className="mrk-empty">{result.sources.length ? `מקורות: ${result.sources.join(', ')}` : 'אין מקור לשאלה הזו'}</p>
        </section>
      )}
      <KpiRow>
        <Kpi label="מקורות שנקלטו" value={ready.length.toLocaleString('he-IL')} compare={`מתוך ${sources.length.toLocaleString('he-IL')}`} />
        <Kpi label="שורות" value={ready.reduce((sum, source) => sum + source.rows, 0).toLocaleString('he-IL')} compare="בלי פרטים אישיים" />
      </KpiRow>
      <Attention items={sources.filter((source) => !source.present).slice(0, 3).map((source) => ({ title: LABEL[source.id] ?? 'מקור', reason: 'המקור עוד לא נקלט' }))} />
      <Details>
        <p>התשובה נשענת רק על הקבצים שנקלטו. מספרים שלא נקלטו לא מומצאים.</p>
      </Details>
    </Screen>
  );
}

export default AskPage;
