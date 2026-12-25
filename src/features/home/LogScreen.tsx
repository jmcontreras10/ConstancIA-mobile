import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { DateInput } from '@/shared/components/DateInput';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay, type LocalDay, previousDay, toLocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { oldestLogDay } from '@/shared/types/dailyLog';

import { type LogItem, logItems } from './dailyLog';
import { LogForm } from './LogForm';
import { useLogFormData } from './useDayLog';

export function LogScreen() {
  const { item } = useLocalSearchParams<{ item: string }>();
  const known = logItems.find((name) => name === item);

  return known ? <LogDay item={known} /> : <Redirect href="/" />;
}

function LogDay({ item }: { item: LogItem }) {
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
      Alert.alert(t(`log.${item}.name`), t(removed ? 'log.removedDay' : 'log.savedDay', { date }));
    }
    close();
  }

  return (
    <Screen title={t(`log.${item}.name`)} onBack={close}>
      <DateInput
        label={t('log.date')}
        value={day}
        onChange={setDay}
        min={oldestLogDay}
        max={today}
        startOn={today}
        shortcut={{ title: t('log.yesterday'), day: previousDay(today) }}
      />
      {/* Each day has its own form, so nothing typed for one ends up in another. */}
      <DayEntry key={day} item={item} day={day} onSaved={onSaved} />
    </Screen>
  );
}

type DayEntryProps = { item: LogItem; day: LocalDay; onSaved: (removed: boolean) => void };

function DayEntry({ item, day, onSaved }: DayEntryProps) {
  const { status, data, reload } = useLogFormData(day);

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;
  return <LogForm item={item} day={day} log={data.log} unit={data.unit} onSaved={onSaved} />;
}
