import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BackTo } from '@/shared/components/BackTo';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { GroupExercises } from '@/shared/supersets/GroupExercises';

import { groupExercises } from './plan';
import { useDraftSession } from './usePlan';

/** Groups exercises of a session. */
export function GroupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const texts = usePlanTexts();
  const { id, session: sessionId } = useLocalSearchParams<{ id: string; session: string }>();
  const { status, session, reload, edit } = useDraftSession(id, sessionId);

  if (status === 'ready' && !session) return <BackTo href={`/plans/${id}`} />;

  const back = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(`/plans/${id}/session?session=${sessionId}`);

  async function onGroup(chosen: string[]) {
    if (await edit((latest) => groupExercises(latest, sessionId, chosen, randomUUID()))) back();
  }

  return (
    <GroupExercises
      backTitle={session?.name ?? t('plan.newSession')}
      onBack={back}
      exercises={session?.exercises ?? []}
      describe={texts.exercise}
      onGroup={(chosen) => void onGroup(chosen)}
      onRetry={status === 'error' ? () => void reload() : undefined}
    />
  );
}
