import { findByName } from '@/shared/exercises/exercises';
import {
  type Catalog,
  type Exercise,
  type ExerciseValues,
  linkSchema,
  type MuscleGroup,
  muscleGroups,
} from '@/shared/types/exercise';

/** What is typed in the form, as text. */
export type ExerciseDraft = {
  name: string;
  description: string;
  muscleGroup: MuscleGroup | null;
  link: string;
};

export type ExerciseErrors = {
  name?: 'empty' | { takenBy: string };
  link?: true;
};

/** The saved exercise, or a new one that starts with what was searched. */
export function toDraft(
  exercise: Exercise | undefined,
  start: { name?: string; group?: string },
): ExerciseDraft {
  return {
    name: exercise?.name ?? start.name ?? '',
    description: exercise?.description ?? '',
    muscleGroup:
      exercise?.muscleGroup ?? muscleGroups.find((group) => group === start.group) ?? null,
    link: exercise?.link ?? '',
  };
}

/** People rarely type the start of a web address, so it is added for them. */
function completeLink(text: string): string {
  const link = text.trim();
  return link === '' || /^[a-z][a-z\d+.-]*:/i.test(link) ? link : `https://${link}`;
}

/** The values to save and what is wrong with them. `id` is the exercise being edited. */
export function checkDraft(draft: ExerciseDraft, catalog: Catalog, own: Exercise[], id?: string) {
  const name = draft.name.trim().replace(/\s+/g, ' ');
  const link = completeLink(draft.link);
  const takenBy = findByName(name, catalog, own, id);

  const errors: ExerciseErrors = {};
  if (!name) errors.name = 'empty';
  else if (takenBy) errors.name = { takenBy };
  if (link && !linkSchema.safeParse(link).success) errors.link = true;

  const values: ExerciseValues = {
    name,
    description: draft.description.trim() || undefined,
    muscleGroup: draft.muscleGroup ?? undefined,
    link: link || undefined,
  };
  return { values, errors, valid: Object.keys(errors).length === 0 };
}
