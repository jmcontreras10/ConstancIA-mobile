import { languageCodes } from '@/shared/i18n/languages';
import { type Catalog, catalogSchema, type Exercise } from '@/shared/types/exercise';

import bundled from './catalog.json';
import { findByName, listExercises, mergeCatalogs, searchExercises, simplify } from './exercises';

const catalog = catalogSchema.parse(bundled);
const mine: Exercise = { _id: 'mine', name: 'Zottman curl', muscleGroup: 'biceps' };
const names = (search: string, group: Parameters<typeof searchExercises>[2] = null) =>
  searchExercises(listExercises(catalog, [mine], 'en'), search, group).map(({ name }) => name);

test('every exercise of the included catalog has an id and a name of its own', () => {
  const { exercises } = catalog;
  expect(new Set(exercises.map(({ _id }) => _id)).size).toBe(exercises.length);
  for (const language of languageCodes) {
    const all = exercises.map(({ name }) => simplify(name[language]));
    expect(new Set(all).size).toBe(exercises.length);
  }
});

test('"row" finds "Dumbbell row"', () => {
  expect(names('row')).toContain('Dumbbell row');
  expect(names(' ROW  dumbbell ')).toEqual(['Dumbbell row']);
  expect(names('zzz')).toEqual([]);
});

test('the filter keeps one muscle group, together with the search', () => {
  expect(names('', 'cardio')).toHaveLength(8);
  expect(names('row', 'cardio')).toEqual(['Rowing machine']);
  expect(names('', 'biceps')).toContain('Zottman curl');
});

test('the search ignores accents, and uses the active language', () => {
  const spanish = searchExercises(listExercises(catalog, [mine], 'es'), 'jalon', null);
  expect(spanish.map(({ id }) => id).sort()).toEqual(['face-pull', 'lat-pulldown']);
});

test('the list goes by name, with the catalog translated and the own ones as typed', () => {
  const spanish = listExercises(catalog, [mine], 'es').map(({ name }) => name);
  expect(spanish[0]).toBe('Abdominales');
  expect(spanish.at(-1)).toBe('Zottman curl');
  expect(spanish).toContain('Remo con mancuerna');
});

test('a name is found in any language, without capitals, accents or extra spaces', () => {
  expect(findByName('bench PRESS', catalog, [mine])).toBe('bench-press');
  expect(findByName(' press  de banca', catalog, [mine])).toBe('bench-press');
  expect(findByName('Natacion', catalog, [mine])).toBe('swimming');
  expect(findByName('zottman Curl', catalog, [mine])).toBe('mine');
  expect(findByName('Bench', catalog, [mine])).toBeNull();
});

test('an exercise keeps its own name when a new catalog brings the same one', () => {
  const own = [{ _id: 'mine', name: 'Squat' }];
  expect(findByName('squat', catalog, own, 'mine')).toBeNull();
  expect(findByName('Bench press', catalog, own, 'mine')).toBe('bench-press');
  expect(findByName('Squat', catalog, own)).not.toBeNull();
});

test('the newer catalog corrects and adds, and nothing is lost', () => {
  const [bench, incline] = catalog.exercises;
  const renamed = { ...bench, name: { en: 'Flat bench press', es: 'Press plano' } };
  const older: Catalog = { version: 1, exercises: [bench, incline] };
  const newer: Catalog = { version: 2, exercises: [renamed, { ...bench, _id: 'new-one' }] };

  for (const merged of [mergeCatalogs(older, newer), mergeCatalogs(newer, older)]) {
    expect(merged.version).toBe(2);
    expect(merged.exercises.map(({ _id }) => _id)).toEqual([bench._id, incline._id, 'new-one']);
    expect(merged.exercises[0].name.en).toBe('Flat bench press');
  }
});
