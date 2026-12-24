import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="הצעות מחיר" summary="הצעות בטיוטה, שנשלחו, ושאושרו, לפי חברה." missing="אין עדיין הצעות בתמונת המצב." />;
}
