import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { RemovableRow } from '@/shared/components/RemovableRow';
import { useExercises } from '@/shared/exercises/useExercises';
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
        const name = listed.find(({ id }) => id === exerciseId)?.name ?? '';
        return (
          <RemovableRow
            key={exerciseId}
            name={name}
            details={describe(exercise)}
            comment={comments ? exercise.comment : undefined}
            onOpen={() => onOpen(exerciseId)}
            removeLabel={t('workout.removeNamed', { name })}
            onRemove={() => askToRemove(exerciseId, name)}
          />
        );
      })}
    </View>
  );
}
