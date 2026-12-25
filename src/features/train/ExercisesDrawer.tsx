import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Drawer } from '@/shared/components/Drawer';
import { LinkButton } from '@/shared/components/LinkButton';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';

/** Every exercise of the workout, to jump to any of them. */
export function ExercisesDrawer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = useWorkoutTexts();
  const { exercise: current } = useLocalSearchParams<{ exercise?: string }>();
  const { data: workout } = useWorkout();
  const { exercises } = useExercises();

  return (
    <Drawer title={t('workout.exercises')}>
      <View>
        {workout?.exercises.map(({ exerciseId, sets }, index) => {
          const isCurrent = exerciseId === current;
          const name = exercises.find(({ id }) => id === exerciseId)?.name ?? '';
          return (
            <Pressable
              key={exerciseId}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityValue={{ text: texts.sets(sets.length) }}
              accessibilityState={{ selected: isCurrent }}
              onPress={() =>
                router.dismissTo({ pathname: '/workout', params: { exercise: exerciseId } })
              }
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={sets.length > 0 ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={sets.length > 0 ? colors.success : colors.textMuted}
              />
              <Text style={[styles.name, { color: isCurrent ? colors.accent : colors.text }]}>
                {name}
              </Text>
              <Text style={[styles.sets, { color: colors.textMuted }]}>
                {texts.sets(sets.length)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <LinkButton
        icon="add"
        title={t('workout.add')}
        onPress={() => router.replace('/workout/add')}
      />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontSize: fontSizes.body, fontWeight: '600' },
  sets: { fontSize: fontSizes.small },
});
