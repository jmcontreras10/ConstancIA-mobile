import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ChipSelector } from '@/shared/components/ChipSelector';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { TextBox } from '@/shared/components/TextBox';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { exerciseLimits, type MuscleGroup, muscleGroups } from '@/shared/types/exercise';

import { type ListedExercise, searchExercises, simplify } from './exercises';
import { useExercises } from './useExercises';

/** What the list was narrowed to. */
export type PickerFilter = { search: string; group: MuscleGroup | null };

type Props = {
  /** To open it as it was left. */
  start?: PickerFilter;
  /** A text for the exercises that are already done, by id. They get a check too. */
  marks?: Record<string, string>;
  /** The ids of the only ones to list. Without it, all of them. */
  only?: string[];
  onPick: (exercise: ListedExercise, filter: PickerFilter) => void;
  /** What was searched and the chosen group, to start the new exercise with them. Without it, none can be created. */
  onCreate?: (name: string, group: MuscleGroup | null) => void;
  /** Opens what the exercise is, without choosing it. */
  onDetails: (exercise: ListedExercise) => void;
};

/** The only way to find an exercise: by name, by muscle group, or creating it. */
export function ExercisePicker({ start, marks, only, onPick, onCreate, onDetails }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status, exercises: all, reload } = useExercises();
  const exercises = useMemo(
    () => (only ? all.filter(({ id }) => only.includes(id)) : all),
    [all, only],
  );
  const [search, setSearch] = useState(start?.search ?? '');
  const [group, setGroup] = useState(start?.group ?? null);
  // The list waits for the text, so drawing it never makes the box lose letters typed fast.
  const listed = useDeferredValue(search);

  const name = search.trim();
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
      <Results
        exercises={exercises}
        search={listed}
        group={group}
        marks={marks}
        onPick={onPick}
        onDetails={onDetails}
      />
      {onCreate && name && !exists ? (
        <LinkButton
          icon="add"
          title={t('exercises.create', { name })}
          onPress={() => onCreate(name, group)}
        />
      ) : null}
    </View>
  );
}

type ResultsProps = Pick<Props, 'marks' | 'onPick' | 'onDetails'> & {
  exercises: ListedExercise[];
  search: string;
  group: MuscleGroup | null;
};

const Results = memo(function Results(props: ResultsProps) {
  const { exercises, search, group, marks, onPick, onDetails } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const found = searchExercises(exercises, search, group);

  if (found.length === 0) {
    return (
      <Text style={[styles.message, { color: colors.textMuted }]}>
        {group
          ? t('exercises.noResultsInGroup', { group: t(`exercises.groups.${group}`) })
          : t('exercises.noResults')}
      </Text>
    );
  }
  return (
    <View style={[styles.group, { backgroundColor: colors.surface }]}>
      {found.map((exercise, index) => (
        <ExerciseRow
          key={exercise.id}
          exercise={exercise}
          first={index === 0}
          mark={marks?.[exercise.id]}
          onPress={() => onPick(exercise, { search, group })}
          onDetails={() => onDetails(exercise)}
        />
      ))}
    </View>
  );
});

type RowProps = {
  exercise: ListedExercise;
  first: boolean;
  mark?: string;
  onPress: () => void;
  onDetails: () => void;
};

function ExerciseRow({ exercise, first, mark, onPress, onDetails }: RowProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { name, muscleGroup, own } = exercise;
  const details = [
    muscleGroup && t(`exercises.groups.${muscleGroup}`),
    own && t('exercises.yours'),
  ].filter(Boolean);

  return (
    <View style={[styles.row, !first && [styles.divider, { borderColor: colors.border }]]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityValue={{ text: [...details, mark].filter(Boolean).join(' · ') }}
        onPress={onPress}
        style={({ pressed }) => [styles.texts, pressed && styles.pressed]}
      >
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.details, { color: colors.textMuted }]}>
          {details.join(' · ')}
          {mark ? <Text style={{ color: colors.success }}>{` · ${mark}`}</Text> : null}
        </Text>
      </Pressable>
      {mark ? (
        <Ionicons
          name="checkmark"
          size={22}
          color={colors.success}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('exercises.details', { name })}
        hitSlop={spacing.sm}
        onPress={onDetails}
        style={({ pressed }) => [styles.info, pressed && styles.pressed]}
      >
        <Ionicons name="information-circle-outline" size={24} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const iconSize = 20;

const styles = StyleSheet.create({
  picker: { gap: spacing.md },
  icon: { position: 'absolute', left: spacing.md, top: 0, bottom: 0, justifyContent: 'center' },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, minHeight: 64, justifyContent: 'center', paddingVertical: spacing.sm },
  info: { minHeight: 44, justifyContent: 'center' },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  details: { fontSize: fontSizes.small },
  message: { fontSize: fontSizes.body },
});
