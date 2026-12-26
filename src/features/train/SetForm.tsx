import { type ReactNode, type Ref, useImperativeHandle, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { DurationInput } from '@/shared/components/DurationInput';
import { Field } from '@/shared/components/Field';
import { QuantityInput } from '@/shared/components/QuantityInput';
import { TextBox } from '@/shared/components/TextBox';
import { useLanguage } from '@/shared/i18n';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Weight } from '@/shared/types/quantity';
import type { WorkoutSet } from '@/shared/types/workout';

import {
  checkSet,
  type Method,
  type SetDraft,
  type SetField,
  toDraft,
  weightLimitText,
} from './setDraft';

/** To save what is written from outside of the form. */
export type SetFormHandle = {
  /** False when it is not valid or could not be saved. With nothing written, there is nothing to do. */
  saveWritten: () => Promise<boolean>;
};

type Props = {
  ref?: Ref<SetFormHandle>;
  title: string;
  /** What the plan asks for in this set. */
  planned?: string;
  saveTitle: string;
  method: Method;
  /** The unit a weight starts in. */
  unit: Weight['unit'];
  /** The set being corrected, or null for a new one. */
  set: WorkoutSet | null;
  /** Shown in gray, and saved when its box is left empty. */
  suggestion: WorkoutSet | null;
  onSave: (set: WorkoutSet) => Promise<boolean>;
  children?: ReactNode;
};

export function SetForm(props: Props) {
  const { ref, title, planned, saveTitle, method, unit, set, suggestion, onSave, children } = props;
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const [draft, setDraft] = useState(() => toDraft(set, unit, language));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const checked = checkSet(method, draft, suggestion);
  const gray = toDraft(suggestion, unit, language);
  const edit = (changes: Partial<SetDraft>) => setDraft((all) => ({ ...all, ...changes }));

  const errorOf = (field: SetField) =>
    showErrors && checked.errors?.includes(field)
      ? t(`workout.errors.${field}`, {
          max: weightLimitText(draft.unit, language),
          unit: draft.unit,
        })
      : undefined;

  async function submit() {
    if (saving) return false;
    if (!checked.set) {
      setShowErrors(true);
      return false;
    }
    Keyboard.dismiss();
    setSaving(true);
    // Once saved, another form takes its place, so a second tap never saves the set twice.
    const saved = await onSave(checked.set);
    if (!saved) setSaving(false);
    return saved;
  }

  useImperativeHandle(ref, () => ({
    async saveWritten() {
      const start = toDraft(set, unit, language);
      const fields = ['weight', 'reps', 'minutes', 'seconds'] as const;
      return fields.every((field) => draft[field] === start[field]) || submit();
    },
  }));

  return (
    <View style={styles.form}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {planned ? (
          <Text style={[styles.planned, { color: colors.textMuted }]}>{planned}</Text>
        ) : null}
      </View>
      {method === 'time' ? (
        <DurationInput
          label={t('workout.time')}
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
            label={t('workout.weight')}
            text={draft.weight}
            unit={draft.unit}
            // A suggestion only counts in its own unit.
            placeholder={(gray.unit === draft.unit && gray.weight) || t('workout.noWeight')}
            onChangeText={(weight) => edit({ weight })}
            onChangeUnit={(changed) => edit({ unit: changed })}
            error={errorOf('weight')}
          />
        </View>
        {method === 'reps' ? (
          <View style={styles.reps}>
            <Field label={t('workout.reps')}>
              <TextBox
                accessibilityLabel={t('workout.reps')}
                inputMode="numeric"
                value={draft.reps}
                placeholder={gray.reps}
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
      <Button title={saveTitle} onPress={() => void submit()} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.md,
  },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  planned: { fontSize: fontSizes.body },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  reps: { width: 84 },
  small: { fontSize: fontSizes.small },
});
