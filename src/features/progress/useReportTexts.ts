import { useTranslation } from 'react-i18next';

import { formatAmount } from '@/shared/dailyLogs/amounts';
import { formatDuration } from '@/shared/dates/duration';
import { formatLocalDay, formatShortDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { convert, formatNumber, formatQuantity, formatWhole } from '@/shared/quantity/quantity';
import type { Length, Quantity, Unit, Weight } from '@/shared/types/quantity';

import type { BarMetric, ChartGoal, Slot } from './reports';
import type { Best, Total } from './training';

/** How the reports are written, in the active language. */
export function useReportTexts() {
  const { t } = useTranslation();
  const language = useLanguage();

  const names: Record<BarMetric | 'weight' | 'measurements' | Total, string> = {
    weight: t('log.weight.name'),
    kcal: t('summary.kcal'),
    proteinG: t('summary.proteinG'),
    sleepMinutes: t('log.sleep.name'),
    steps: t('log.steps.name'),
    measurements: t('measurements.name'),
    load: t('progress.load'),
    workouts: t('progress.workouts'),
  };

  /** What was typed is shown as it is. What is converted or averaged has one decimal. */
  const saved = (quantity: Quantity, unit: Unit) =>
    quantity.unit === unit
      ? formatQuantity(quantity, language)
      : `${formatNumber(inUnit(quantity, unit), language, 1)} ${unit}`;

  const amount = (metric: BarMetric, value: number) => formatAmount(metric, value, language);

  /** A total load, with no decimals. */
  const load = (value: number, unit: Unit) => `${formatWhole(value, language)} ${unit}`;

  /** The best set of an exercise. A time has no unit, so it ignores it. */
  function best(set: Best, unit: Weight['unit']) {
    if ('seconds' in set) return formatDuration(set.seconds);
    const weight = saved(set.weight, unit);
    return set.perSide ? t('workout.done.perSide', { weight }) : weight;
  }

  return {
    names,
    best,
    /** The best set with its reps, such as 60 kg × 8. */
    bestSet: (set: Best, unit: Weight['unit']) =>
      'seconds' in set
        ? best(set, unit)
        : t('workout.done.weightReps', { weight: best(set, unit), reps: set.reps }),
    load,
    /** What the workouts of a week add up to. */
    total: (metric: Total, value: number, unit: Unit) =>
      metric === 'load' ? load(value, unit) : formatNumber(value, language, 1),
    whole: (value: number) => formatWhole(value, language),
    amount,
    saved,
    calculated: (value: number, unit: Unit) => `${formatNumber(value, language, 1)} ${unit}`,
    /** The numbers of an axis. */
    tick: (value: number) => formatNumber(value, language, 1),
    barTick: (metric: BarMetric, value: number) =>
      metric === 'sleepMinutes' ? `${value / 60} h` : formatWhole(value, language),
    date: ({ from, to }: Slot) =>
      from === to
        ? formatLocalDay(from, language)
        : t('progress.week', {
            from: formatShortDay(from, language),
            to: formatLocalDay(to, language),
          }),
    /** The days of a bar that adds up instead of averaging. */
    days: ({ from, to }: Slot) =>
      from === to
        ? formatLocalDay(from, language)
        : t('progress.days', {
            from: formatShortDay(from, language),
            to: formatLocalDay(to, language),
          }),
    barGoal({ min, max }: ChartGoal, metric: BarMetric) {
      const value = (end: number) => amount(metric, end);
      if (min === undefined) return t('plan.goals.atMost', { value: value(max ?? 0) });
      if (max === undefined) return t('plan.goals.atLeast', { value: value(min) });
      return `${value(min)} – ${value(max)}`;
    },
  };
}

/** The size or weight in the unit of the chart. Both units are always of the same kind. */
export const inUnit = (quantity: Quantity, unit: Unit): number =>
  quantity.unit === 'kg' || quantity.unit === 'lb'
    ? convert(quantity as Weight, unit as Weight['unit']).value
    : convert(quantity as Length, unit as Length['unit']).value;
