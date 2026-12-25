import { useMemo } from 'react';

import { useLanguage } from '@/shared/i18n';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

import { listExercises } from './exercises';

/** Every exercise, always up to date and in the active language. */
export function useExercises() {
  const language = useLanguage();
  const { status, data: own, reload } = useLiveData(exercisesRepo.table, exercisesRepo.all);
  const exercises = useMemo(() => (own ? listExercises(own, language) : []), [own, language]);

  return { status, own: own ?? [], exercises, reload };
}
