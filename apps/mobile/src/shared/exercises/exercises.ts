import { type Language, languageCodes } from '@/shared/i18n/languages';
import type { Catalog, Exercise, MuscleGroup } from '@/shared/types/exercise';

/** An exercise ready to show, whether it comes with the app or the user created it. */
export type ListedExercise = {
  id: string;
  name: string;
  description?: string;
  muscleGroup?: MuscleGroup;
  link?: string;
  /** Usually done for a time instead of reps. */
  timed: boolean;
  /** Created by the user, so it can be edited. */
  own: boolean;
};

/** The same text without capitals, accents or extra spaces, to compare what people type. */
export function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function catalogExercises({ exercises }: Catalog, language: Language): ListedExercise[] {
  return exercises.map(({ _id, name, description, muscleGroup, link, timed }) => ({
    id: _id,
    name: name[language],
    description: description[language],
    muscleGroup,
    link,
    timed: timed ?? muscleGroup === 'cardio',
    own: false,
  }));
}

/** The exercises of the catalog in the given language and the user's own, by name. */
export function listExercises(
  catalog: Catalog,
  own: Exercise[],
  language: Language,
): ListedExercise[] {
  return [
    ...catalogExercises(catalog, language),
    ...own.map(({ _id, ...values }) => ({
      id: _id,
      ...values,
      timed: values.muscleGroup === 'cardio',
      own: true,
    })),
  ].sort((a, b) => a.name.localeCompare(b.name, language));
}

/** Those with every word of the search in their name, in any order. No group means all. */
export function searchExercises(
  exercises: ListedExercise[],
  search: string,
  group: MuscleGroup | null,
): ListedExercise[] {
  const words = simplify(search).split(' ');
  return exercises.filter(({ name, muscleGroup }) => {
    const simple = simplify(name);
    return (!group || muscleGroup === group) && words.every((word) => simple.includes(word));
  });
}

/**
 * The id of the exercise that already has this name, or null. The catalog is compared in every
 * language, so changing it never leaves two exercises with the same name.
 *
 * A new catalog can still bring a name the user already had. Both stay, each with its history, and
 * `id`, the exercise being edited, can keep its name.
 */
export function findByName(
  name: string,
  catalog: Catalog,
  own: Exercise[],
  id?: string,
): string | null {
  const wanted = simplify(name);
  const current = own.find(({ _id }) => _id === id);
  if (current && simplify(current.name) === wanted) return null;

  const all = [
    ...own.map(({ _id, name }) => ({ id: _id, name })),
    ...languageCodes.flatMap((language) => catalogExercises(catalog, language)),
  ];
  return all.find((other) => simplify(other.name) === wanted)?.id ?? null;
}

/**
 * Both catalogs together. The one with the higher version wins, and what only the other one has
 * stays, because a workout or a plan may point to it.
 */
export function mergeCatalogs(one: Catalog, other: Catalog): Catalog {
  const [older, newer] = one.version > other.version ? [other, one] : [one, other];
  const byId = new Map([...older.exercises, ...newer.exercises].map((each) => [each._id, each]));
  return { version: newer.version, exercises: [...byId.values()] };
}
