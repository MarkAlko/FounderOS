const COMPANIES = ['מ.ר.ק ביצוע', 'סופרווד ישראל', 'דגל העתיד'] as const;
const CENTER = ['תל אביב', 'חדרה', 'רחובות', 'רמת גן', 'פתח תקווה', 'חולון', 'בת ים', 'ראשון לציון', 'נתניה', 'הרצליה', 'כפר סבא', 'רעננה', 'הוד השרון', 'ראש העין', 'מודיעין', 'לוד', 'רמלה', 'בני ברק', 'גבעתיים', 'רמת השרון'];
const SOUTH = ['אשדוד', 'אשקלון', 'באר שבע', 'שדרות', 'ירוחם', 'קריית גת', 'קריית מלאכי', 'אופקים', 'נתיבות', 'דימונה', 'יבנה', 'גן יבנה'];

/** חברה מהשדה, ואם חסר מהלוח או מהמיקום. ניחוש מסומן כהתאמה משוערת. */
export function inferQuoteCompany(input: { company?: string | null; board?: string | null; location?: string | null }): { company: string; guessed: boolean } {
  const named = COMPANIES.find((company) => (input.company ?? '').includes(company));
  if (named) return { company: named, guessed: false };
  const board = input.board ?? '';
  if (/דרום/.test(board)) return { company: 'סופרווד ישראל', guessed: true };
  if (/מרכז/.test(board)) return { company: 'מ.ר.ק ביצוע', guessed: true };
  if (/צפון/.test(board)) return { company: 'דגל העתיד', guessed: true };
  const place = input.location ?? '';
  if (SOUTH.some((city) => place.includes(city))) return { company: 'סופרווד ישראל', guessed: true };
  if (CENTER.some((city) => place.includes(city))) return { company: 'מ.ר.ק ביצוע', guessed: true };
  return { company: 'בלי חברה', guessed: false };
}
