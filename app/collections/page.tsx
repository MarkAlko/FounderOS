import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="גבייה" summary="בקשות פתוחות, הגיל שלהן, ומי כדאי להתקשר אליו קודם." missing="אין עדיין קובץ גבייה. כשייקלט, הבקשות הפתוחות יופיעו כאן." />;
}
