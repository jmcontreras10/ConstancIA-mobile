import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { TextBox } from '@/shared/components/TextBox';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import type { RepsDraft } from './exerciseDraft';

type Props = {
  value: RepsDraft;
  onChange: (reps: RepsDraft) => void;
  /** For screen readers. */
  labels: Record<keyof RepsDraft, string>;
  toPlaceholder?: string;
  invalid?: boolean;
};

/** A number of reps, or a range when the second box is written too. */
export function RepsBoxes({ value, onChange, labels, toPlaceholder, invalid }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const box = (part: keyof RepsDraft) => (
    <TextBox
      grow
      accessibilityLabel={labels[part]}
      inputMode="numeric"
      value={value[part]}
      placeholder={part === 'to' ? toPlaceholder : undefined}
      onChangeText={(text) => onChange({ ...value, [part]: text })}
      invalid={invalid}
    />
  );

  return (
    <View style={styles.boxes}>
      {box('from')}
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('plan.repsTo')}</Text>
      {box('to')}
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { fontSize: fontSizes.body },
});
