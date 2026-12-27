/** Exercises done together share a `supersetId`. These functions work for plans and workouts. */

/** An exercise that was left alone in its superset is no longer in one. */
export function ungroupSingles<T extends { supersetId?: string }>(exercises: T[]): T[] {
  const count = (id: string) => exercises.filter(({ supersetId }) => supersetId === id).length;
  return exercises.map((each) =>
    each.supersetId && count(each.supersetId) < 2 ? { ...each, supersetId: undefined } : each,
  );
}

type Grouped = { exerciseId: string; supersetId?: string };

/** Groups exercises to do them together. They move to the place of the first one. */
export function groupTogether<T extends Grouped>(
  exercises: T[],
  exerciseIds: string[],
  supersetId: string,
): T[] {
  const isChosen = ({ exerciseId }: T) => exerciseIds.includes(exerciseId);
  const chosen = exercises.filter(isChosen).map((exercise) => ({ ...exercise, supersetId }));
  const grouped = exercises.flatMap((exercise) =>
    exercise.exerciseId === chosen[0]?.exerciseId ? chosen : isChosen(exercise) ? [] : [exercise],
  );
  return ungroupSingles(grouped);
}

export const separate = <T extends Grouped>(exercises: T[], supersetId: string): T[] =>
  exercises.map((each) =>
    each.supersetId === supersetId ? { ...each, supersetId: undefined } : each,
  );

/** Exercises next to each other in a superset, or a single one without an id. */
export type Block<T> = { supersetId?: string; items: T[] };

/** Splits a list into its supersets and the exercises that are not in one, in the same order. */
export function toBlocks<T>(items: T[], idOf: (item: T) => string | undefined): Block<T>[] {
  const blocks: Block<T>[] = [];
  for (const item of items) {
    const supersetId = idOf(item);
    const last = blocks.at(-1);
    if (last && supersetId && last.supersetId === supersetId) last.items.push(item);
    else blocks.push({ supersetId, items: [item] });
  }
  return blocks.map((block) => (block.items.length > 1 ? block : { items: block.items }));
}
