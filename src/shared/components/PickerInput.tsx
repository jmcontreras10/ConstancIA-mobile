import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { Button } from './Button';
import { Field } from './Field';

type Props = {
  label: string;
  mode: 'date' | 'time';
  /** What the box says. In gray while there is no value. */
  text: string;
  empty?: boolean;
  /** Where the picker starts. */
  value: Date;
  onChange: (date: Date) => void;
  min?: Date;
  max?: Date;
  /** For a day many years away, such as a date of birth: on Android it first asks for the year. */
  yearFirst?: boolean;
  error?: string;
  /** Next to the box. It receives how to close the wheels. */
  beside?: (close: () => void) => ReactNode;
};

/** A day or a time, with the phone's own picker: wheels below the field on iOS, a dialog on Android. */
export function PickerInput(props: Props) {
  const {
    label,
    mode,
    text,
    empty = false,
    value,
    onChange,
    min,
    max,
    yearFirst,
    error,
    beside,
  } = props;
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  const picker = {
    value,
    minimumDate: min,
    maximumDate: max,
    onValueChange: (_event: unknown, date: Date) => onChange(date),
  };

  function onPress() {
    Keyboard.dismiss();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ ...picker, mode, startOnYearSelection: empty && yearFirst });
    } else {
      setOpen(!open);
    }
  }

  function onDone() {
    // What the wheels show counts even if they were never moved.
    onChange(value);
    setOpen(false);
  }

  return (
    <Field label={label} error={error}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{ text }}
          onPress={onPress}
          style={[
            styles.box,
            {
              backgroundColor: colors.surface,
              borderColor: error ? colors.error : colors.border,
            },
          ]}
        >
          <Text style={[styles.text, { color: empty ? colors.textMuted : colors.text }]}>
            {text}
          </Text>
        </Pressable>
        {beside?.(() => setOpen(false))}
      </View>
      {open ? (
        <View>
          <DateTimePicker
            {...picker}
            mode={mode}
            display="spinner"
            locale={language}
            themeVariant={isDark ? 'dark' : 'light'}
          />
          <Button title={t('date.done')} onPress={onDone} />
        </View>
      ) : null}
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  box: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  text: { fontSize: fontSizes.body },
});
