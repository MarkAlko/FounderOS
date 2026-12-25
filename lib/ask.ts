import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readCampaignsSnapshot, readFinanceSnapshot, readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { readCalendarSnapshot } from '@/lib/office-snapshots';
import { mrkHomeModel } from '@/lib/mrk-home';
import { redactPii } from '@/lib/pii';

export type AskAnswer = { answer: string; sources: string[] };

export function answerFromSnapshots(question: string, now = new Date()): AskAnswer {
  const q = question.trim();
  const home = mrkHomeModel(now);
  const monday = readMondaySnapshot();
  const finance = readFinanceSnapshot();
  const calendar = readCalendarSnapshot();
  const timeless = readTimelessSnapshot();
  const whatsapp = readWhatsappSnapshot();
  const sumit = readSumitSnapshot();
  const campaigns = readCampaignsSnapshot();

  if (!q) return { answer: 'כתבו שאלה על כסף, הצעות, לידים, פגישות, משימות או קמפיינים.', sources: [] };

  if (/מזומן|יתרה|בנק/.test(q)) {
    return {
      answer: home.cash ? `המזומן הידוע הוא ${home.cash}.` : 'אין יתרה עדכנית מהחשבונות.',
      sources: finance?.bankBalances ? ['כסף'] : [],
    };
  }
  if (/גבייה|חוב|לגבות/.test(q)) {
    return {
      answer: home.collect ? `לגבייה יש ${home.collect}.` : 'אין עדיין קובץ גבייה.',
      sources: finance?.receivables ? ['כסף'] : [],
    };
  }
  if (/הצעה|הצעות/.test(q)) {
    const open = (monday?.quotes ?? []).length + (sumit?.quotes ?? []).length;
    return {
      answer: monday || sumit ? `יש ${open.toLocaleString('he-IL')} הצעות בקבצים שנקלטו. הסכום הפתוח במסך הראשי הוא ${home.quotes ?? 'אין נתון'}.` : 'אין עדיין תמונת הצעות.',
      sources: [monday ? 'מאנדיי' : '', sumit ? 'הצעות' : ''].filter(Boolean),
    };
  }
  if (/ליד/.test(q)) {
    return {
      answer: monday ? `יש ${monday.leads.length.toLocaleString('he-IL')} לידים בקובץ מאנדיי.` : 'אין עדיין תמונת לידים.',
      sources: monday ? ['מאנדיי'] : [],
    };
  }
  if (/קמפיין|פרסום/.test(q)) {
    return {
      answer: campaigns ? `יש ${campaigns.campaigns.length.toLocaleString('he-IL')} קמפיינים בקובץ שנקלט.` : 'מקור הנתונים לקמפיינים עוד לא חובר.',
      sources: campaigns ? ['קמפיינים'] : [],
    };
  }
  if (/פגיש|יומן/.test(q)) {
    const today = home.meetings.length;
    return {
      answer: calendar ? `היום יש ${today === 1 ? 'פגישה אחת' : `${today.toLocaleString('he-IL')} פגישות`} ביומן.` : 'אין עדיין תמונת יומן.',
      sources: calendar ? ['יומן'] : [],
    };
  }
  if (/משימ/.test(q)) {
    const open = (monday?.tasks ?? []).filter((task) => !/done|הושלם|סגור|closed|בוצע/i.test(task.status)).length;
    return {
      answer: monday ? `יש ${open.toLocaleString('he-IL')} משימות פתוחות.` : 'אין עדיין תמונת משימות.',
      sources: monday ? ['מאנדיי'] : [],
    };
  }
  if (/וואטסאפ|פנייה|פניות/.test(q)) {
    const open = (whatsapp?.items ?? []).filter((item) => item.status === 'open').length;
    return {
      answer: whatsapp ? `יש ${open.toLocaleString('he-IL')} פניות פתוחות.` : 'אין עדיין רשימת פניות.',
      sources: whatsapp ? ['וואטסאפ'] : [],
    };
  }
  if (/סיכום|החלט/.test(q)) {
    return {
      answer: timeless ? `יש ${timeless.meetings.length.toLocaleString('he-IL')} סיכומי פגישות.` : 'אין עדיין סיכומי פגישות.',
      sources: timeless ? ['פגישות'] : [],
    };
  }
  return { answer: redactPii('לא זיהיתי את הנושא. אפשר לשאול על מזומן, גבייה, הצעות, לידים, פגישות, משימות, פניות או קמפיינים.'), sources: [] };
}

/** Optional short rewrite. The context is already stripped of personal data. */
export async function maybeGemini(answer: AskAnswer): Promise<AskAnswer> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || answer.sources.length === 0) return answer;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `ענה בעברית במשפט אחד, בלי להמציא מספר. מקורות: ${answer.sources.join(', ')}. טיוטה: ${answer.answer}` }] }],
      }),
    });
    if (!res.ok) return answer;
    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return answer;
    return { answer: redactPii(text).slice(0, 400), sources: answer.sources };
  } catch {
    return answer;
  }
}
