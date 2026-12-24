import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="תזרים" summary="תחזית ל־13 שבועות לפי היתרות והתשלומים שנקלטו." missing="אין עדיין נתוני תזרים. כשייקלטו יתרות ותשלומים, התחזית תופיע כאן." />;
}
