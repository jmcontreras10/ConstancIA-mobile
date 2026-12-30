import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme/theme';
import { units } from '@/shared/types/quantity';

import { Field } from './Field';
import { OptionSelector } from './OptionSelector';
import { TextBox } from './TextBox';

type Props<K extends keyof typeof units> = {
  kind: K;
  label: string;
  /** The label is only read aloud. */
  hideLabel?: boolean;
  text: string;
  unit: (typeof units)[K][number];
  onChangeText: (text: string) => void;
  /** Changing the unit never changes the number: it says what the number means. */
  onChangeUnit: (unit: (typeof units)[K][number]) => void;
  error?: string;
  placeholder?: string;
};

/** The only input for weights and lengths: a number with its unit next to it. */
export function QuantityInput<K extends keyof typeof units>(props: Props<K>) {
  const { kind, label, hideLabel, text, unit, onChangeText, onChangeUnit, error, placeholder } =
    props;
  const { t } = useTranslation();

  return (
    <Field label={label} hideLabel={hideLabel} error={error}>
      <View style={styles.row}>
        <TextBox
          grow
          accessibilityLabel={label}
          inputMode="decimal"
          value={text}
          placeholder={placeholder}
          onChangeText={onChangeText}
          invalid={Boolean(error)}
        />
        <OptionSelector
          label={t('units.of', { label })}
          options={units[kind] as readonly (typeof units)[K][number][]}
          selected={unit}
          onSelect={onChangeUnit}
        />
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
});
