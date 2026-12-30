import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { DurationInput } from '@/shared/components/DurationInput';
import { Field } from '@/shared/components/Field';
import { QuantityInput } from '@/shared/components/QuantityInput';
import { TextBox } from '@/shared/components/TextBox';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import type { Method } from './setDraft';
import type { useSetDraft } from './useSetDraft';

type Props = {
  method: Method;
  boxes: ReturnType<typeof useSetDraft>;
  /** In a superset, whose boxes they are. It is read aloud, and the labels are not drawn. */
  exercise?: string;
};

/** The boxes of a set: its reps or its time, and an optional weight. */
export function SetBoxes({ method, boxes, exercise }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { draft, gray, edit, errorOf } = boxes;
  const hideLabel = exercise !== undefined;
  const labelOf = (label: string) =>
    exercise === undefined ? label : t('superset.box', { name: exercise, label });

  return (
    <>
      {method === 'time' ? (
        <DurationInput
          label={labelOf(t('workout.time'))}
          hideLabel={hideLabel}
          value={draft}
          suggestion={gray}
          onChange={edit}
          error={errorOf('time')}
        />
      ) : null}
      {/* Side by side, so the keyboard never covers the reps while the weight is written. */}
      <View style={styles.pair}>
        <View style={styles.half}>
          <QuantityInput
            kind="weight"
            label={labelOf(t('workout.weight'))}
            hideLabel={hideLabel}
            text={draft.weight}
            unit={draft.unit}
            // A suggestion only counts in its own unit.
            placeholder={(gray.unit === draft.unit && gray.weight) || t('workout.noWeight')}
            onChangeText={(weight) => edit({ weight })}
            onChangeUnit={(unit) => edit({ unit })}
            error={errorOf('weight')}
          />
        </View>
        {method === 'reps' ? (
          <View style={styles.reps}>
            <Field label={t('workout.reps')} hideLabel={hideLabel}>
              <TextBox
                accessibilityLabel={labelOf(t('workout.reps'))}
                inputMode="numeric"
                value={draft.reps}
                // Without its label, the empty box says what it is for.
                placeholder={gray.reps || (hideLabel ? t('workout.reps') : '')}
                onChangeText={(reps) => edit({ reps })}
                invalid={Boolean(errorOf('reps'))}
              />
            </Field>
          </View>
        ) : null}
      </View>
      {errorOf('reps') ? (
        <Text accessibilityRole="alert" style={[styles.small, { color: colors.error }]}>
          {errorOf('reps')}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  reps: { width: 84 },
  small: { fontSize: fontSizes.small },
});
