import { resources } from '@/shared/i18n';
import type { Exercise } from '@/shared/types/exercise';

import { findByName, listExercises, searchExercises, simplify } from './exercises';
import { starterIds } from './starter';

const mine: Exercise = { _id: 'mine', name: 'Zottman curl', muscleGroup: 'biceps' };
const names = (search: string, group: Parameters<typeof searchExercises>[2] = null) =>
  searchExercises(listExercises([mine], 'en'), search, group).map(({ name }) => name);

test('every starter exercise has its texts and a name of its own in each language', () => {
  const ids = Object.values(starterIds).flat();
  for (const { exercises } of [resources.en, resources.es]) {
    expect(Object.keys(exercises).sort()).toEqual([...ids].sort());
    const all = Object.values(exercises).map(({ name }) => simplify(name));
    expect(new Set(all).size).toBe(ids.length);
  }
});

test('"row" finds "Dumbbell row"', () => {
  expect(names('row')).toContain('Dumbbell row');
  expect(names(' ROW  dumbbell ')).toEqual(['Dumbbell row']);
  expect(names('zzz')).toEqual([]);
});

test('the filter keeps one muscle group, together with the search', () => {
  expect(names('', 'cardio')).toHaveLength(starterIds.cardio.length);
  expect(names('row', 'cardio')).toEqual(['Rowing machine']);
  expect(names('', 'biceps')).toContain('Zottman curl');
});

test('the search ignores accents, and uses the active language', () => {
  const spanish = searchExercises(listExercises([mine], 'es'), 'jalon', null);
  expect(spanish.map(({ id }) => id).sort()).toEqual(['face-pull', 'lat-pulldown']);
});

test('the list goes by name, with the starter ones translated and the own ones as typed', () => {
  const spanish = listExercises([mine], 'es').map(({ name }) => name);
  expect(spanish[0]).toBe('Abdominales');
  expect(spanish.at(-1)).toBe('Zottman curl');
  expect(spanish).toContain('Remo con mancuerna');
});

test('a name is found in any language, without capitals, accents or extra spaces', () => {
  expect(findByName('bench PRESS', [mine])).toBe('bench-press');
  expect(findByName(' press  de banca', [mine])).toBe('bench-press');
  expect(findByName('Natacion', [mine])).toBe('swimming');
  expect(findByName('zottman Curl', [mine])).toBe('mine');
  expect(findByName('Bench', [mine])).toBeNull();
});
