import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ChipSelector } from '@/shared/components/ChipSelector';
import { LoadError } from '@/shared/components/LoadError';
import { TextBox } from '@/shared/components/TextBox';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { exerciseLimits, type MuscleGroup, muscleGroups } from '@/shared/types/exercise';

import { type ListedExercise, searchExercises, simplify } from './exercises';
import { useExercises } from './useExercises';

type Props = {
  onPick: (exercise: ListedExercise) => void;
  /** What was searched and the chosen group, to start the new exercise with them. */
  onCreate: (name: string, group: MuscleGroup | null) => void;
};

/** The only way to find an exercise: by name, by muscle group, or creating it. */
export function ExercisePicker({ onPick, onCreate }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status, exercises, reload } = useExercises();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);

  const name = search.trim();
  const found = searchExercises(exercises, search, group);
  const exists = exercises.some((exercise) => simplify(exercise.name) === simplify(name));

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;

  return (
    <View style={styles.picker}>
      <View>
        <TextBox
          accessibilityLabel={t('exercises.search')}
          placeholder={t('exercises.search')}
          value={search}
          onChangeText={setSearch}
          maxLength={exerciseLimits.name}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          inset={spacing.md + iconSize + spacing.sm}
        />
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.icon}
        >
          <Ionicons name="search" size={iconSize} color={colors.textMuted} />
        </View>
      </View>
      <ChipSelector
        label={t('exercises.groupFilter')}
        options={muscleGroups}
        selected={group}
        onSelect={setGroup}
        names={t('exercises.groups', { returnObjects: true })}
        noneName={t('exercises.all')}
      />
      {found.length > 0 ? (
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          {found.map((exercise, index) => (
            <ExerciseRow
              key={exercise.id}
              exercise={exercise}
              first={index === 0}
              onPress={() => onPick(exercise)}
            />
          ))}
        </View>
      ) : (
        <Text style={[styles.message, { color: colors.textMuted }]}>
          {group
            ? t('exercises.noResultsInGroup', { group: t(`exercises.groups.${group}`) })
            : t('exercises.noResults')}
        </Text>
      )}
      {name && !exists ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('exercises.create', { name })}
          onPress={() => onCreate(name, group)}
          style={({ pressed }) => [styles.create, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={22} color={colors.accent} />
          <Text style={[styles.createName, { color: colors.accent }]}>
            {t('exercises.create', { name })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type RowProps = { exercise: ListedExercise; first: boolean; onPress: () => void };

function ExerciseRow({ exercise, first, onPress }: RowProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { name, muscleGroup, own } = exercise;
  const details = [
    muscleGroup && t(`exercises.groups.${muscleGroup}`),
    own && t('exercises.yours'),
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: details.join(' · ') }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !first && [styles.divider, { borderColor: colors.border }],
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.texts}>
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.details, { color: colors.textMuted }]}>{details.join(' · ')}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const iconSize = 20;

const styles = StyleSheet.create({
  picker: { gap: spacing.md },
  icon: { position: 'absolute', left: spacing.md, top: 0, bottom: 0, justifyContent: 'center' },
  create: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  createName: { flexShrink: 1, fontSize: fontSizes.body, fontWeight: '600' },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  details: { fontSize: fontSizes.small },
  message: { fontSize: fontSizes.body },
});
