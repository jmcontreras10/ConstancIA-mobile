import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { RemovableRow } from '@/shared/components/RemovableRow';
import { useExercises } from '@/shared/exercises/useExercises';
import { plannedSets } from '@/shared/plans/plannedSets';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { ExerciseBlocks } from '@/shared/supersets/ExerciseBlocks';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanExercise } from '@/shared/types/plan';
import type { WorkoutExercise } from '@/shared/types/workout';

import type { SessionItem } from './session';
import { useAskToRemove } from './useAskToRemove';
import { useWorkoutTexts } from './useWorkoutTexts';

type Props = {
  items: SessionItem[];
  onOpen: (exerciseId: string) => void;
  /** Called once the user confirms. */
  onRemove: (exerciseId: string) => void;
};

/** What the plan asked for next to what was done, set by set. */
export function PlannedExercises({ items, onOpen, onRemove }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { exercises } = useExercises();
  const planTexts = usePlanTexts();
  const askToRemove = useAskToRemove(onRemove);
  const nameOf = (id: string) => exercises.find((each) => each.id === id)?.name ?? '';
  const missed = items.filter(({ done }) => !done);

  return (
    <>
      <ExerciseBlocks
        items={items.filter(({ done }) => done)}
        idOf={({ planned }) => planned?.supersetId}
        dividers={false}
        gap={spacing.md}
        render={({ exerciseId, planned, done }) => {
          if (!done) return null;
          const name = nameOf(exerciseId);
          const { replacesExerciseId } = done;
          return (
            <View key={exerciseId} style={[styles.card, { backgroundColor: colors.surface }]}>
              <RemovableRow
                name={name}
                details={
                  replacesExerciseId
                    ? t('workout.insteadOf', { name: nameOf(replacesExerciseId) })
                    : planned
                      ? undefined
                      : t('history.added')
                }
                comment={done.comment}
                onOpen={() => onOpen(exerciseId)}
                removeLabel={t('workout.removeNamed', { name })}
                onRemove={() => askToRemove(exerciseId, name)}
              />
              <SetTable planned={planned} done={done} />
            </View>
          );
        }}
      />
      {missed.length > 0 ? (
        <View style={styles.missed}>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
            {t('history.notDone')}
          </Text>
          {missed.map(({ exerciseId, planned }) => (
            <Text key={exerciseId} style={[styles.text, { color: colors.textMuted }]}>
              {[nameOf(exerciseId), planned && planTexts.exercise(planned)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ))}
        </View>
      ) : null}
    </>
  );
}

type TableProps = { planned: PlanExercise | undefined; done: WorkoutExercise };

/** A row for each set, planned or done. One that was not done, or not planned, has a dash. */
function SetTable({ planned, done }: TableProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useWorkoutTexts();
  const planTexts = usePlanTexts();
  const asked = planned ? plannedSets(planned) : [];
  const count = Math.max(asked.length, done.sets.length);

  const row = (key: string, cells: [string, string, string], header = false) => (
    <View
      key={key}
      accessible
      accessibilityLabel={
        header
          ? cells.join(', ')
          : [
              t('workout.set', { number: cells[0] }),
              `${t('history.planned')}: ${cells[1]}`,
              `${t('history.done')}: ${cells[2]}`,
            ].join('. ')
      }
      style={[styles.tableRow, !header && [styles.divider, { borderColor: colors.border }]]}
    >
      {cells.map((cell, index) => (
        <Text
          key={index}
          style={[
            [styles.number, styles.planned, styles.done][index],
            header ? styles.small : styles.text,
            { color: header || index < 2 ? colors.textMuted : colors.text },
          ]}
        >
          {cell}
        </Text>
      ))}
    </View>
  );

  return (
    <View>
      {row('header', [t('history.set'), t('history.planned'), t('history.done')], true)}
      {Array.from({ length: count }, (_, index) => {
        const ask = asked[index];
        const set = done.sets[index];
        return row(String(index), [
          String(index + 1),
          ask ? planTexts.set(ask) : '–',
          set ? texts.set(set, done.perSide) : '–',
        ]);
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingLeft: spacing.md, paddingBottom: spacing.sm, borderRadius: radii.md },
  tableRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginRight: spacing.md,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  number: { width: 40 },
  planned: { flex: 2 },
  done: { flex: 3 },
  missed: { gap: spacing.sm },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
});
