import { resources } from '@/shared/i18n';
import { type Language, languageCodes } from '@/shared/i18n/languages';
import { type Exercise, type MuscleGroup, muscleGroups } from '@/shared/types/exercise';

import { starterIds } from './starter';

/** An exercise ready to show, whether it comes with the app or the user created it. */
export type ListedExercise = {
  id: string;
  name: string;
  description?: string;
  muscleGroup?: MuscleGroup;
  link?: string;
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

function starterExercises(language: Language): ListedExercise[] {
  const texts = resources[language].exercises;
  return muscleGroups.flatMap((muscleGroup) =>
    starterIds[muscleGroup].map((id) => ({ id, ...texts[id], muscleGroup, own: false })),
  );
}

/** The starter exercises in the given language and the user's own, by name. */
export function listExercises(own: Exercise[], language: Language): ListedExercise[] {
  return [
    ...starterExercises(language),
    ...own.map(({ _id, ...values }) => ({ id: _id, ...values, own: true })),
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
 * The id of the exercise that already has this name, or null. The starter ones are compared in
 * every language, so changing it never leaves two exercises with the same name.
 */
export function findByName(name: string, own: Exercise[]): string | null {
  const wanted = simplify(name);
  const all = [
    ...own.map(({ _id, name }) => ({ id: _id, name })),
    ...languageCodes.flatMap(starterExercises),
  ];
  return all.find((other) => simplify(other.name) === wanted)?.id ?? null;
}
