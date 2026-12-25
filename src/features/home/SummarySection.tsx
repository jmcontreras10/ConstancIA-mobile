import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import type { LocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { useProfile } from '@/shared/profile/useProfile';
import { formatChange, formatNumber, formatWhole } from '@/shared/quantity/quantity';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Weight } from '@/shared/types/quantity';

import { formatSleep } from './dailyLog';
import { type Period, periods, summarize, type WeightSummary } from './summary';
import { usePeriodLogs } from './useDayLog';

/** The averages of the period that ends today. */
export function SummarySection({ today }: { today: LocalDay }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const [period, setPeriod] = useState<Period>('week');
  const { status, data: logs, reload } = usePeriodLogs(period, today);
  const { data: profile } = useProfile();

  const whole = (value: number | null, unit = '') =>
    value === null ? null : `${formatWhole(value, language)} ${unit}`.trim();

  function tiles() {
    if (status !== 'ready' || !profile) return null;
    const unit = profile.preferredUnits.weight;
    const { weight, kcal, proteinG, sleepMinutes, steps } = summarize(logs, unit);

    return (
      <>
        <WeightTile weight={weight} unit={unit} />
        <View style={styles.row}>
          <Tile name={t('summary.kcal')} value={whole(kcal, 'kcal')} />
          <Tile name={t('summary.proteinG')} value={whole(proteinG, 'g')} />
        </View>
        <View style={styles.row}>
          <Tile
            name={t('log.sleep.name')}
            value={sleepMinutes === null ? null : formatSleep(Math.round(sleepMinutes))}
          />
          <Tile name={t('log.steps.name')} value={whole(steps)} />
        </View>
        <Text style={[styles.small, { color: colors.textMuted }]}>{t('summary.note')}</Text>
      </>
    );
  }

  return (
    <View style={styles.summary}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {t('summary.title')}
      </Text>
      <OptionSelector
        label={t('summary.period')}
        options={periods}
        selected={period}
        onSelect={setPeriod}
        names={{
          week: t('summary.week'),
          month: t('summary.month'),
          quarter: t('summary.quarter'),
          year: t('summary.year'),
        }}
      />
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : tiles()}
    </View>
  );
}

/** One metric. Without data it says so, instead of showing 0. */
function Tile({ name, value }: { name: string; value: string | null }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View accessible style={[styles.tile, styles.half, { backgroundColor: colors.surface }]}>
      <Text style={[styles.small, { color: colors.textMuted }]}>{name}</Text>
      <Value text={value ?? t('summary.noData')} empty={value === null} />
    </View>
  );
}

function WeightTile({ weight, unit }: { weight: WeightSummary | null; unit: Weight['unit'] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const number = (value: number) => formatNumber(value, language, 1);

  return (
    <View accessible style={[styles.tile, styles.weight, { backgroundColor: colors.surface }]}>
      <View>
        <Text style={[styles.small, { color: colors.textMuted }]}>{t('log.weight.name')}</Text>
        <Value
          text={weight ? `${number(weight.average)} ${unit}` : t('summary.noData')}
          empty={!weight}
        />
      </View>
      {weight ? (
        <View style={styles.details}>
          <Text style={[styles.small, styles.right, { color: colors.textMuted }]}>
            {t('summary.range', {
              lowest: number(weight.lowest),
              highest: number(weight.highest),
              unit,
            })}
          </Text>
          <Text style={[styles.small, styles.right, { color: colors.textMuted }]}>
            {weight.perWeek === null
              ? t('summary.noTrend')
              : t('summary.perWeek', { change: formatChange(weight.perWeek, language, 1), unit })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Value({ text, empty }: { text: string; empty: boolean }) {
  const { colors } = useTheme();

  return (
    <Text
      style={[
        styles.value,
        empty ? [styles.empty, { color: colors.textMuted }] : { color: colors.text },
      ]}
    >
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.md },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.md },
  tile: { padding: spacing.md, gap: spacing.xs, borderRadius: radii.md },
  half: { flex: 1 },
  weight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  details: { flex: 1, gap: spacing.xs },
  right: { textAlign: 'right' },
  small: { fontSize: fontSizes.small },
  value: { fontSize: fontSizes.heading, fontWeight: '600' },
  empty: { fontSize: fontSizes.body, fontWeight: '400' },
});
