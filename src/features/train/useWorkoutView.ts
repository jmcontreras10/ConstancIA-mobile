import { useGlobalSearchParams, useLocalSearchParams, useRouter } from 'expo-router';

import type { PickerFilter } from '@/shared/exercises/ExercisePicker';
import { muscleGroups } from '@/shared/types/exercise';

/** What the workout screen shows: an exercise, or the picker when there is none. */
type View = { exercise?: string; search?: string; group?: string };

export function useWorkoutView() {
  const router = useRouter();
  const view = useLocalSearchParams<View>();
  const show = ({ exercise, search, group }: View) => router.setParams({ exercise, search, group });
  const filter: PickerFilter = {
    search: view.search ?? '',
    group: muscleGroups.find((group) => group === view.group) ?? null,
  };

  return {
    exercise: view.exercise,
    filter,
    open: (exercise: string, { search, group }: PickerFilter) =>
      show({ exercise, search, group: group ?? undefined }),
    /** Back to the picker, as it was left. */
    chooseAgain: () => show({ ...view, exercise: undefined }),
    /** Back to the picker, as at the start. */
    chooseNext: () => show({}),
  };
}

/** The same for the side panel, which is outside of the screen. */
export function useWorkoutViewFromPanel() {
  const router = useRouter();
  const { exercise } = useGlobalSearchParams<View>();
  return { exercise, open: (id: string) => router.setParams({ exercise: id }) };
}
