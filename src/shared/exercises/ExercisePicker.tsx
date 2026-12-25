import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useDeferredValue, useState } from 'react';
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

type Props = {
  onPick: (exercise: ListedExercise) => void;
  /** What was searched and the chosen group, to start the new exercise with them. */
  onCreate: (name: string, group: MuscleGroup | null) => void;
  /** Opens what the exercise is, without choosing it. */
  onDetails: (exercise: ListedExercise) => void;
};

/** The only way to find an exercise: by name, by muscle group, or creating it. */
export function ExercisePicker({ onPick, onCreate, onDetails }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status, exercises, reload } = useExercises();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);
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
        onPick={onPick}
        onDetails={onDetails}
      />
      {name && !exists ? (
        <LinkButton
          icon="add"
          title={t('exercises.create', { name })}
          onPress={() => onCreate(name, group)}
        />
      ) : null}
    </View>
  );
}

type ResultsProps = Pick<Props, 'onPick' | 'onDetails'> & {
  exercises: ListedExercise[];
  search: string;
  group: MuscleGroup | null;
};

const Results = memo(function Results(props: ResultsProps) {
  const { exercises, search, group, onPick, onDetails } = props;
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
          onPress={() => onPick(exercise)}
          onDetails={() => onDetails(exercise)}
        />
      ))}
    </View>
  );
});

type RowProps = {
  exercise: ListedExercise;
  first: boolean;
  onPress: () => void;
  onDetails: () => void;
};

function ExerciseRow({ exercise, first, onPress, onDetails }: RowProps) {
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
        accessibilityValue={{ text: details.join(' · ') }}
        onPress={onPress}
        style={({ pressed }) => [styles.texts, pressed && styles.pressed]}
      >
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.details, { color: colors.textMuted }]}>{details.join(' · ')}</Text>
      </Pressable>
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
