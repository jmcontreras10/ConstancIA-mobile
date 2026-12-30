import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BackTo } from '@/shared/components/BackTo';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { GroupExercises } from '@/shared/supersets/GroupExercises';
import type { Workout } from '@/shared/types/workout';

import { groupDone, writeMembers } from './superset';
import { useFinishedWorkout, useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';

/** Groups exercises that already have sets, in the free workout in progress. */
export function GroupInProgressScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { exercise } = useLocalSearchParams<{ exercise?: string }>();
  const { status, data: workout, reload } = useWorkout();
  const save = useSave();

  // The groups of a planned one are the ones of its plan.
  if (status === 'ready' && (!workout || workout.planId)) return <BackTo href="/workout" />;

  async function onGroup(chosen: string[]) {
    const edit = (latest: Workout) => groupDone(latest, chosen, randomUUID());
    if (!(await save(() => workoutsRepo.change(edit)))) return;
    // It opens the superset, ready for its next set.
    const members = (workout?.exercises ?? []).filter((each) => chosen.includes(each.exerciseId));
    const superset = writeMembers(members.map(({ exerciseId }) => ({ exerciseId })));
    router.dismissTo({ pathname: '/workout', params: { superset } });
  }

  return (
    <GroupDone
      workout={workout}
      backTitle={t('workout.exercises')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workout'))}
      start={exercise ? [exercise] : undefined}
      onGroup={(chosen) => void onGroup(chosen)}
      onRetry={status === 'error' ? () => void reload() : undefined}
    />
  );
}

/** The same in a finished one. */
export function GroupPastScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, data: workout, reload } = useFinishedWorkout(id);
  const save = useSave();

  if (status === 'ready' && (!workout || workout.planId)) return <BackTo href="/history" />;

  const back = () =>
    router.canGoBack()
      ? router.back()
      : router.replace({ pathname: '/history/[id]', params: { id } });

  async function onGroup(chosen: string[]) {
    const edit = (latest: Workout) => groupDone(latest, chosen, randomUUID());
    if (await save(() => workoutsRepo.correct(id, edit))) back();
  }

  return (
    <GroupDone
      workout={workout}
      backTitle={workout?.name ?? t('history.workout')}
      onBack={back}
      onGroup={(chosen) => void onGroup(chosen)}
      onRetry={status === 'error' ? () => void reload() : undefined}
    />
  );
}

type Props = {
  workout: Workout | null | undefined;
  backTitle: string;
  onBack: () => void;
  start?: string[];
  onGroup: (exerciseIds: string[]) => void;
  onRetry?: () => void;
};

function GroupDone({ workout, ...rest }: Props) {
  const texts = useWorkoutTexts();
  return (
    <GroupExercises
      exercises={workout?.exercises ?? []}
      describe={({ sets }) => texts.sets(sets.length)}
      {...rest}
    />
  );
}
