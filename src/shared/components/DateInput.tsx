import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatLocalDay, fromLocalDay, type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { Button } from './Button';
import { Field } from './Field';

type Props = {
  label: string;
  value: LocalDay | null;
  onChange: (day: LocalDay) => void;
  min: LocalDay;
  max: LocalDay;
  /** The day the picker starts on when there is no value yet. */
  startOn: LocalDay;
  error?: string;
};

/** A day chosen with the phone's own picker: wheels below the field on iOS, a dialog on Android. */
export function DateInput({ label, value, onChange, min, max, startOn, error }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  const shownDay = value ?? startOn;
  const picker = {
    value: fromLocalDay(shownDay),
    minimumDate: fromLocalDay(min),
    maximumDate: fromLocalDay(max),
    onValueChange: (_event: unknown, date: Date) => onChange(toLocalDay(date)),
  };

  function onPress() {
    Keyboard.dismiss();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ ...picker, mode: 'date', startOnYearSelection: true });
    } else {
      setOpen(!open);
    }
  }

  function onDone() {
    // The day on the wheels counts even if they were never moved.
    onChange(shownDay);
    setOpen(false);
  }

  return (
    <Field label={label} error={error}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: value ? formatLocalDay(value, language) : t('date.choose') }}
        onPress={onPress}
        style={[
          styles.box,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : colors.border,
          },
        ]}
      >
        <Text style={[styles.text, { color: value ? colors.text : colors.textMuted }]}>
          {value ? formatLocalDay(value, language) : t('date.choose')}
        </Text>
      </Pressable>
      {open ? (
        <View>
          <DateTimePicker
            {...picker}
            mode="date"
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
  box: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  text: { fontSize: fontSizes.body },
});
