import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="פרויקטים" summary="פרויקטים לפי שלב, עם סכום ההסכם והפריטים הקשורים." missing="אין עדיין רשימת פרויקטים בביצוע." />;
}
