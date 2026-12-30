import { useRouter } from 'expo-router';
import { Fragment, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { DateInput } from '@/shared/components/DateInput';
import { Screen } from '@/shared/components/Screen';
import { addDays, formatLocalDay, type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { oldestLogDay } from '@/shared/types/dailyLog';

type Props = {
  title: string;
  /** Draws the form of a day. It calls `onSaved` once it is saved, or emptied. */
  children: (day: LocalDay, onSaved: (removed: boolean) => void) => ReactNode;
};

/** A form opened from Home, for today or for the day the user chooses. */
export function DayScreen({ title, children }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const router = useRouter();
  const today = useToday();
  // It stays on the day it was opened, even after midnight.
  const [day, setDay] = useState(() => toLocalDay(new Date()));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  function onSaved(removed: boolean) {
    if (day !== toLocalDay(new Date())) {
      const date = formatLocalDay(day, language);
      Alert.alert(title, t(removed ? 'log.removedDay' : 'log.savedDay', { date }));
    }
    close();
  }

  return (
    <Screen title={title} onBack={close}>
      <DateInput
        label={t('log.date')}
        value={day}
        onChange={setDay}
        min={oldestLogDay}
        max={today}
        startOn={today}
        shortcut={{ title: t('log.yesterday'), day: addDays(today, -1) }}
      />
      {/* Each day has its own form, so nothing typed for one ends up in another. */}
      <Fragment key={day}>{children(day, onSaved)}</Fragment>
    </Screen>
  );
}
