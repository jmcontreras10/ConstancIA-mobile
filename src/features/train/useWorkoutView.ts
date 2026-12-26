import { useGlobalSearchParams, useLocalSearchParams, useRouter } from 'expo-router';

import type { PickerFilter } from '@/shared/exercises/ExercisePicker';
import { muscleGroups } from '@/shared/types/exercise';

import { type Member, readMembers, writeMembers } from './superset';

/**
 * What the workout screen shows: an exercise, or the main screen when there is none. That is the
 * picker, or the list of the session when following a plan, where the picker opens with `pick`.
 */
type View = {
  exercise?: string;
  /** The exercises of a superset, which are logged together. */
  superset?: string;
  search?: string;
  group?: string;
  pick?: string;
  /** The planned exercise that the one being chosen takes the place of. */
  replaces?: string;
};

export function useWorkoutView() {
  const router = useRouter();
  const view = useLocalSearchParams<View>();
  const show = ({ exercise, superset, search, group, pick, replaces }: View) =>
    router.setParams({ exercise, superset, search, group, pick, replaces });
  const members = readMembers(view.superset);
  const openSuperset = (chosen: Member[]) => show({ superset: writeMembers(chosen) });
  const openPlanned = (exercise: string, replaces?: string) => show({ exercise, replaces });
  const filter: PickerFilter = {
    search: view.search ?? '',
    group: muscleGroups.find((group) => group === view.group) ?? null,
  };

  return {
    exercise: view.exercise,
    filter,
    picking: Boolean(view.pick),
    replaces: view.replaces,
    open: (exercise: string, { search, group }: PickerFilter) =>
      show({ ...view, exercise, search, group: group ?? undefined }),
    /** From the list of the session. */
    openPlanned,
    members,
    /** Several at once. With only one, it is an exercise like any other. */
    openMembers: (chosen: Member[]) => {
      const [first, second] = chosen;
      if (first && !second) openPlanned(first.exerciseId, first.replaces);
      else openSuperset(chosen);
    },
    /** Chooses one to do together with these, or to take the place of one of them. */
    pickMember: (chosen: Member[], replaces?: string) =>
      show({ superset: writeMembers(chosen), pick: '1', replaces }),
    /** Chooses one to add, or to take the place of a planned one. */
    pick: (replaces?: string) => show({ pick: '1', replaces }),
    /** Leaves the picker without choosing. */
    stopPicking: () => {
      const [first, second] = members;
      if (second) openSuperset(members);
      else show({ exercise: first?.exerciseId ?? view.replaces });
    },
    /** Back to the picker, as it was left. */
    chooseAgain: () => show({ ...view, exercise: undefined, superset: undefined }),
    /** Back to the main screen, as at the start. */
    chooseNext: () => show({}),
  };
}

/** The same for the side panel, which is outside of the screen. */
export function useWorkoutViewFromPanel() {
  const router = useRouter();
  const { exercise, superset } = useGlobalSearchParams<View>();
  return {
    onMainScreen: !exercise && !superset,
    open: (id: string) => router.setParams({ exercise: id }),
    openSuperset: (members: Member[]) => router.setParams({ superset: writeMembers(members) }),
  };
}
