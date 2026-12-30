import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import type { MuscleGroup } from '@/shared/types/exercise';

import type { ListedExercise } from './exercises';

/** What the picker opens besides choosing: the details of an exercise, and creating one. */
export function usePickerLinks() {
  const router = useRouter();

  return useMemo(
    () => ({
      onDetails: ({ id }: ListedExercise) =>
        router.navigate({ pathname: '/exercises/[id]', params: { id } }),
      onCreate: (name: string, group: MuscleGroup | null) =>
        router.navigate({ pathname: '/exercises/form', params: { name, ...(group && { group }) } }),
    }),
    [router],
  );
}
