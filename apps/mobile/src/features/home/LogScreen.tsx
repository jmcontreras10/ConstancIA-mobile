import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { LoadError } from '@/shared/components/LoadError';
import { type LogItem, logItems } from '@/shared/dailyLogs/logItems';
import type { LocalDay } from '@/shared/dates/localDay';

import { DayScreen } from './DayScreen';
import { LogForm } from './LogForm';
import { useLogFormData } from './useDayLog';

export function LogScreen() {
  const { t } = useTranslation();
  const { item } = useLocalSearchParams<{ item: string }>();
  const known = logItems.find((name) => name === item);

  if (!known) return <Redirect href="/" />;
  return (
    <DayScreen title={t(`log.${known}.name`)}>
      {(day, onSaved) => <DayEntry item={known} day={day} onSaved={onSaved} />}
    </DayScreen>
  );
}

type DayEntryProps = { item: LogItem; day: LocalDay; onSaved: (removed: boolean) => void };

function DayEntry({ item, day, onSaved }: DayEntryProps) {
  const { status, data, reload } = useLogFormData(day);

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;
  return <LogForm item={item} day={day} log={data.log} unit={data.unit} onSaved={onSaved} />;
}
