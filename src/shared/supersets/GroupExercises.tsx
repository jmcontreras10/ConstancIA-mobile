import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { useSupersetName } from './useSupersetName';

type Props<T> = Pick<ComponentProps<typeof Screen>, 'backTitle' | 'onBack'> & {
  exercises: T[];
  /** What is written below the name of each one. */
  describe: (exercise: T) => string;
  /** The ones chosen from the start. */
  start?: string[];
  onGroup: (exerciseIds: string[]) => void;
  /** When they could not be loaded. */
  onRetry?: () => void;
};

/** Chooses the exercises that are done together, in a plan or in a workout. */
export function GroupExercises<T extends { exerciseId: string; supersetId?: string }>(
  props: Props<T>,
) {
  const { exercises, describe, start = [], onGroup, onRetry, backTitle, onBack } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const supersetName = useSupersetName();
  const { exercises: listed } = useExercises();
  const [chosen, setChosen] = useState(start);

  const toggle = (exerciseId: string) =>
    setChosen((all) =>
      all.includes(exerciseId) ? all.filter((each) => each !== exerciseId) : [...all, exerciseId],
    );

  return (
    <Screen
      title={t('superset.group')}
      backTitle={backTitle}
      onBack={onBack}
      footer={
        chosen.length > 1 ? (
          <Button
            title={t('superset.confirm', { count: chosen.length })}
            onPress={() => onGroup(chosen)}
          />
        ) : null
      }
    >
      {onRetry ? <LoadError onRetry={onRetry} /> : null}
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('superset.choose')}</Text>
      <View style={[styles.list, { backgroundColor: colors.surface }]}>
        {exercises.map((exercise, index) => {
          const { exerciseId, supersetId } = exercise;
          const checked = chosen.includes(exerciseId);
          const name = listed.find((each) => each.id === exerciseId)?.name ?? '';
          const size = exercises.filter((each) => each.supersetId === supersetId).length;
          const details = [describe(exercise), supersetId && supersetName(size)]
            .filter(Boolean)
            .join(' · ');
          return (
            <Pressable
              key={exerciseId}
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              accessibilityValue={{ text: details }}
              accessibilityState={{ checked }}
              onPress={() => toggle(exerciseId)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={checked ? 'checkbox' : 'square-outline'}
                size={24}
                color={checked ? colors.accent : colors.textMuted}
              />
              <View style={styles.texts}>
                <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
