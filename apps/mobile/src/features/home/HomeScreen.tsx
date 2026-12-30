import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { logItems } from '@/shared/dailyLogs/logItems';
import { formatLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { ChecklistRow } from './ChecklistRow';
import { MonthSection } from './MonthSection';
import { SummarySection } from './SummarySection';
import { useDayLog } from './useDayLog';

export function HomeScreen() {
  const { t } = useTranslation();
  const today = useToday();

  return (
    <Screen title={t('tabs.home')}>
      {/* A new day starts from scratch, so it never shows values of the day before. */}
      <Checklist key={today} day={today} />
      <MonthSection today={today} />
      <SummarySection today={today} />
    </Screen>
  );
}

function Checklist({ day }: { day: LocalDay }) {
  const language = useLanguage();
  const { colors } = useTheme();
  const { status, data: log, reload } = useDayLog(day);

  return (
    <View style={styles.list}>
      <Text style={[styles.day, { color: colors.textMuted }]}>{formatLocalDay(day, language)}</Text>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {status === 'ready' ? (
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          {logItems.map((item, index) => (
            <ChecklistRow key={item} item={item} log={log} first={index === 0} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  day: { fontSize: fontSizes.body },
});
