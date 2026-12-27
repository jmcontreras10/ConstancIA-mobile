import { useTranslation } from 'react-i18next';

import { formatLocalDay, fromLocalDay, type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';

import { Button } from './Button';
import { PickerInput } from './PickerInput';

type Props = {
  label: string;
  value: LocalDay | null;
  onChange: (day: LocalDay) => void;
  min: LocalDay;
  max: LocalDay;
  /** The day the picker starts on when there is no value yet. */
  startOn: LocalDay;
  /** A day that takes one tap, shown next to the field until it is the chosen one. */
  shortcut?: { title: string; day: LocalDay };
  /** For a day many years away, such as a date of birth. */
  yearFirst?: boolean;
  error?: string;
};

/** A day in local time. */
export function DateInput(props: Props) {
  const { label, value, onChange, min, max, startOn, shortcut, yearFirst, error } = props;
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <PickerInput
      mode="date"
      label={label}
      text={value ? formatLocalDay(value, language) : t('date.choose')}
      empty={!value}
      value={fromLocalDay(value ?? startOn)}
      onChange={(date) => onChange(toLocalDay(date))}
      min={fromLocalDay(min)}
      max={fromLocalDay(max)}
      yearFirst={yearFirst}
      error={error}
      beside={(close) =>
        shortcut && shortcut.day !== value ? (
          <Button
            secondary
            title={shortcut.title}
            onPress={() => {
              onChange(shortcut.day);
              close();
            }}
          />
        ) : null
      }
    />
  );
}
