import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { DurationDraft } from '@/shared/dates/duration';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { Field } from './Field';
import { TextBox } from './TextBox';

type Props = {
  label: string;
  /** The label is only read aloud, with each box. */
  hideLabel?: boolean;
  value: DurationDraft;
  /** Shown in gray while nothing is written. */
  suggestion?: DurationDraft;
  onChange: (changes: Partial<DurationDraft>) => void;
  error?: string;
};

/** A time in minutes and seconds. */
export function DurationInput({ label, hideLabel, value, suggestion, onChange, error }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // Once a part of the time is written, the other one is no longer suggested.
  const empty = !value.minutes && !value.seconds;

  return (
    <Field label={label} hideLabel={hideLabel} error={error}>
      <View style={styles.pair}>
        {(['minutes', 'seconds'] as const).map((part) => (
          <View key={part} style={styles.half}>
            <TextBox
              accessibilityLabel={
                hideLabel
                  ? t('superset.box', { name: label, label: t(`workout.${part}`) })
                  : t(`workout.${part}`)
              }
              inputMode="numeric"
              value={value[part]}
              placeholder={empty ? suggestion?.[part] : undefined}
              onChangeText={(text) => onChange({ [part]: text })}
              invalid={Boolean(error)}
            />
            <Text style={[styles.small, { color: colors.textMuted }]}>{t(`workout.${part}`)}</Text>
          </View>
        ))}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, gap: spacing.xs },
  small: { fontSize: fontSizes.small },
});
