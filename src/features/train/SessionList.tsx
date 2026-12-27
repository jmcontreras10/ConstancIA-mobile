import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useExercises } from '@/shared/exercises/useExercises';
import { plannedSets } from '@/shared/plans/plannedSets';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { ExerciseBlocks } from '@/shared/supersets/ExerciseBlocks';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { progressOf, type SessionItem } from './session';
import { useAskToRemove } from './useAskToRemove';
import { useWorkoutTexts } from './useWorkoutTexts';

type Props = {
  items: SessionItem[];
  onOpen: (item: SessionItem) => void;
  /** Called once the user confirms. */
  onRemove: (exerciseId: string) => void;
};

/** The exercises of the session, with what the plan asks for and what is already done. */
export function SessionList({ items, onOpen, onRemove }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useWorkoutTexts();
  const planTexts = usePlanTexts();
  const { exercises } = useExercises();
  const askToRemove = useAskToRemove(onRemove);
  const nameOf = (id: string) => exercises.find((each) => each.id === id)?.name ?? '';
  const { done, total } = progressOf(items);

  function describe({ planned, done: saved, skipped }: SessionItem) {
    if (skipped) return [t('workout.skipped')];
    const count = saved?.sets.length;
    if (!planned) return [`${t('workout.addedToday')} · ${texts.sets(count ?? 0)}`];
    return [
      saved?.replacesExerciseId &&
        t('workout.insteadOf', { name: nameOf(saved.replacesExerciseId) }),
      count === undefined
        ? planTexts.exercise(planned)
        : `${planTexts.exercise(planned)} · ${t('workout.setsOf', { count, total: plannedSets(planned).length })}`,
    ].filter((line) => line !== undefined);
  }

  return (
    <>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('workout.progress')}
        accessibilityValue={{
          min: 0,
          max: total,
          now: done,
          text: t('workout.of', { done, total }),
        }}
        style={styles.progress}
      >
        <View style={[styles.track, { backgroundColor: colors.border }]}>
          <View style={{ flex: done, backgroundColor: colors.success }} />
          <View style={{ flex: total - done }} />
        </View>
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {t('workout.of', { done, total })}
        </Text>
      </View>

      <View style={[styles.list, { backgroundColor: colors.surface }]}>
        <ExerciseBlocks
          items={items}
          idOf={({ planned }) => planned?.supersetId}
          render={(item, divider) => {
            const { exerciseId, skipped } = item;
            const name = nameOf(exerciseId);
            const lines = describe(item);
            return (
              <View
                key={exerciseId}
                style={[styles.row, divider && [styles.divider, { borderColor: colors.border }]]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityValue={{ text: lines.join('. ') }}
                  onPress={() => onOpen(item)}
                  style={({ pressed }) => [styles.content, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={
                      item.done
                        ? 'checkmark-circle'
                        : skipped
                          ? 'remove-circle-outline'
                          : 'ellipse-outline'
                    }
                    size={24}
                    color={item.done ? colors.success : colors.textMuted}
                  />
                  <View style={styles.texts}>
                    <Text
                      style={[
                        styles.name,
                        { color: skipped ? colors.textMuted : colors.text },
                        skipped && styles.skipped,
                      ]}
                    >
                      {name}
                    </Text>
                    {lines.map((line) => (
                      <Text key={line} style={[styles.small, { color: colors.textMuted }]}>
                        {line}
                      </Text>
                    ))}
                  </View>
                  {item.done ? null : (
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  )}
                </Pressable>
                {item.done ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('workout.removeNamed', { name })}
                    onPress={() => askToRemove(exerciseId, name)}
                    style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
                  >
                    <Ionicons name="trash-outline" size={22} color={colors.error} />
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  track: {
    flex: 1,
    flexDirection: 'row',
    height: spacing.sm,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  list: { borderRadius: radii.md, paddingLeft: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  skipped: { textDecorationLine: 'line-through' },
  small: { fontSize: fontSizes.small },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
