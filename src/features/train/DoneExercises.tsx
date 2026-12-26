import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { WorkoutExercise } from '@/shared/types/workout';

type Props = {
  exercises: WorkoutExercise[];
  /** What is written below the name of each one. */
  describe: (exercise: WorkoutExercise) => string;
  /** Shows the comment of each one too. */
  comments?: boolean;
  onOpen: (exerciseId: string) => void;
  /** Called once the user confirms. */
  onRemove: (exerciseId: string) => void;
};

/** The exercises of a workout, to open any of them or remove it. */
export function DoneExercises({ exercises, describe, comments = false, onOpen, onRemove }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { exercises: listed } = useExercises();

  const askToRemove = (id: string, name: string) =>
    Alert.alert(t('workout.removeTitle', { name }), t('workout.removeMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('workout.remove'), style: 'destructive', onPress: () => onRemove(id) },
    ]);

  return (
    <View>
      {exercises.map((exercise) => {
        const { exerciseId } = exercise;
        const comment = comments ? exercise.comment : undefined;
        const name = listed.find(({ id }) => id === exerciseId)?.name ?? '';
        const details = describe(exercise);
        return (
          <View key={exerciseId} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityValue={{ text: [details, comment].filter(Boolean).join('. ') }}
              onPress={() => onOpen(exerciseId)}
              style={({ pressed }) => [styles.exercise, pressed && styles.pressed]}
            >
              <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
              {comment ? (
                <Text style={[styles.small, styles.comment, { color: colors.textMuted }]}>
                  {comment}
                </Text>
              ) : null}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.removeNamed', { name })}
              onPress={() => askToRemove(exerciseId, name)}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={22} color={colors.error} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  exercise: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
  comment: { fontStyle: 'italic' },
  // Large enough to never open the exercise by mistake.
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
