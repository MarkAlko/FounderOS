import { StubScreen } from '@/components/mrk/StubScreen';
export const dynamic = 'force-dynamic';
export default function Page() {
  return <StubScreen title="פגישות" summary="סיכומי פגישות, החלטות, ומשימות שנשארו פתוחות." missing="אין עדיין סיכומי פגישות." />;
}
