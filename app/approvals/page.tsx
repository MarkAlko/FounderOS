import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="תור אישורים" summary="פריטים שממתינים לאישור. המסך מציג בלבד, בלי פעולה." missing="אין כרגע פריט שממתין לאישור, או שהמקורות עדיין לא נקלטו." />;
}
