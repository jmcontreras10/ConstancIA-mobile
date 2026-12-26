import { useTranslation } from 'react-i18next';

import { Field } from '@/shared/components/Field';
import { TextBox } from '@/shared/components/TextBox';
import { workoutTextLimits } from '@/shared/types/workout';

export type WorkoutLabels = { name: string; note: string };

type Props = { value: WorkoutLabels; onChange: (value: WorkoutLabels) => void };

/** The two optional texts of a workout. */
export function NameAndNote({ value, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <>
      <Field label={t('workout.name')}>
        <TextBox
          accessibilityLabel={t('workout.name')}
          value={value.name}
          onChangeText={(name) => onChange({ ...value, name })}
          maxLength={workoutTextLimits.name}
        />
      </Field>
      <Field label={t('workout.note')}>
        <TextBox
          multiline
          accessibilityLabel={t('workout.note')}
          value={value.note}
          onChangeText={(note) => onChange({ ...value, note })}
          maxLength={workoutTextLimits.note}
        />
      </Field>
    </>
  );
}
