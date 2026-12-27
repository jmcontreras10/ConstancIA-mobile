import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/shared/components/Button';
import { CheckboxList } from '@/shared/components/CheckboxList';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes } from '@/shared/theme/theme';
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
      <CheckboxList
        items={exercises.map((exercise) => {
          const { exerciseId, supersetId } = exercise;
          const size = exercises.filter((each) => each.supersetId === supersetId).length;
          return {
            id: exerciseId,
            name: listed.find((each) => each.id === exerciseId)?.name ?? '',
            details: [describe(exercise), supersetId && supersetName(size)]
              .filter(Boolean)
              .join(' · '),
          };
        })}
        chosen={chosen}
        onChange={setChosen}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ text: { fontSize: fontSizes.body } });
