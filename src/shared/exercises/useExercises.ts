import { useMemo } from 'react';

import { useLanguage } from '@/shared/i18n';
import { catalogRepo } from '@/shared/repositories/catalogRepo';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';

import { listExercises } from './exercises';

/** Every exercise, always up to date and in the active language. */
export function useExercises() {
  const language = useLanguage();
  const catalog = useLiveData(catalogRepo.table, catalogRepo.get);
  const own = useLiveData(exercisesRepo.table, exercisesRepo.all);

  const exercises = useMemo(
    () => (catalog.data && own.data ? listExercises(catalog.data, own.data, language) : []),
    [catalog.data, own.data, language],
  );
  const failed = catalog.status === 'error' || own.status === 'error';
  const ready = catalog.status === 'ready' && own.status === 'ready';

  return {
    status: failed ? 'error' : ready ? 'ready' : 'loading',
    catalog: catalog.data,
    own: own.data ?? [],
    exercises,
    reload: () => Promise.all([catalog.reload(), own.reload()]),
  };
}
