import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';

import { formatShortDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { type Axis, type ChartGoal, closest, type Slot, ticksOf } from './reports';

/** One value per slot. Null leaves it blank. */
export type Series = {
  values: (number | null)[];
  look: 'bars' | 'dots' | 'line' | 'dashedLine';
  /** Smoothed, for the weight. */
  curved?: boolean;
  /** Marks each value on the line. */
  marked?: boolean;
};

type DrawingProps = {
  /** Either one series of bars, or any number of the others. */
  series: Series[];
  axis: Axis;
  goal?: ChartGoal;
  width: number;
  height: number;
  /** Writes the numbers of the axis. Without it, only the data is drawn. */
  tickText?: (value: number) => string;
};

const axisWidth = 52;
const goalLine = 2;
const dotRadius = 4;

/** The only code that uses the chart library. */
function Drawing({ series, axis, goal, width, height, tickText }: DrawingProps) {
  const { colors } = useTheme();
  const { bottom, top } = axis;
  const plain = !tickText;
  const labelWidth = plain ? 0 : axisWidth;
  const slot = (width - labelWidth) / series[0].values.length;
  const isBand = goal?.min !== undefined && goal.max !== undefined;

  const common = {
    height,
    width: width - labelWidth,
    // Nothing moves when it opens.
    animationDuration: 0,
    disableScroll: true,
    endSpacing: 0,
    maxValue: top - bottom,
    noOfSections: ticksOf(axis).length - 1,
    yAxisOffset: bottom,
    yAxisLabelWidth: labelWidth,
    yAxisLabelTexts: plain ? undefined : ticksOf(axis).map(tickText),
    yAxisTextStyle: { color: colors.textMuted, fontSize: fontSizes.caption },
    yAxisLabelContainerStyle: styles.tick,
    yAxisThickness: 0,
    yAxisExtraHeight: 0,
    hideYAxisText: plain,
    hideRules: plain,
    rulesColor: colors.border,
    rulesType: 'solid',
    rulesThickness: 1,
    xAxisColor: colors.border,
    xAxisThickness: plain ? 0 : 1,
    xAxisLabelsHeight: 0,
    showReferenceLine1: Boolean(goal),
    referenceLine1Position: goal?.min ?? goal?.max,
    referenceLine1Config: isBand
      ? {
          color: colors.goal,
          thickness: ((goal.max! - goal.min!) / (top - bottom)) * height,
          type: 'solid',
          zIndex: -1,
        }
      : { color: colors.faint, thickness: goalLine, type: 'dashed', dashWidth: 6, dashGap: 4 },
  };

  if (series[0].look === 'bars') {
    const barWidth = slot * 0.7;
    return (
      <BarChart
        {...common}
        data={series[0].values.map((value) => ({ value: value ?? 0 }))}
        barWidth={barWidth}
        spacing={slot - barWidth}
        initialSpacing={(slot - barWidth) / 2}
        barBorderTopLeftRadius={Math.min(3, barWidth / 2)}
        barBorderTopRightRadius={Math.min(3, barWidth / 2)}
        frontColor={colors.accent}
        disablePress
      />
    );
  }
  // In a card the days are so narrow that a dot on the last one would be cut.
  const side = plain ? dotRadius : 0;
  const step = slot - (2 * side) / series[0].values.length;
  return (
    <LineChart
      {...common}
      animateTogether
      spacing={step}
      initialSpacing={side + step / 2}
      endSpacing={side}
      extrapolateMissingValues={false}
      dataSet={series.map(({ values, look, curved, marked }) => {
        // A single value has no line, so it needs its dot to be seen.
        const alone = values.filter((value) => value !== null).length === 1;
        return {
          data: values.map((value) => (value === null ? {} : { value })),
          curved,
          thickness: look === 'dots' ? 0 : plain ? 2 : 3,
          color: look === 'dots' ? 'transparent' : colors[look === 'line' ? 'accent' : 'textMuted'],
          strokeDashArray: look === 'dashedLine' ? [6, 4] : undefined,
          hideDataPoints: !(look === 'dots' || marked || alone),
          // Smaller when there are many, so they do not hide the curve.
          dataPointsRadius: look !== 'dots' ? dotRadius : values.length > 31 ? 1.5 : 2.5,
          dataPointsColor:
            colors[look === 'dots' ? 'faint' : look === 'line' ? 'accent' : 'textMuted'],
        };
      })}
    />
  );
}

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
  pointerEvents: 'none',
} as const;

/** The shape of the data, for a card. The numbers are next to it. */
export function MiniChart(props: Pick<DrawingProps, 'series' | 'axis'>) {
  return (
    <View {...hidden} style={styles.mini}>
      <Drawing {...props} width={miniSize.width} height={miniSize.height - 2 * miniMargin} />
    </View>
  );
}

type Props = Omit<DrawingProps, 'width' | 'height' | 'tickText'> & {
  label: string;
  slots: Slot[];
  tickText: (value: number) => string;
  /** What to say about a slot that has data. */
  describe: (index: number) => { value: string; date: string; detail?: string };
};

const chartHeight = 220;

/** A chart as wide as the screen. Tapping it shows the closest value and its date. */
export function Chart({ label, slots, describe, ...drawing }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const width = useWindowDimensions().width - 2 * spacing.lg;
  const [selected, setSelected] = useState<number | null>(null);

  const hasData = slots.map((_, index) =>
    drawing.series.some(({ values }) => values[index] !== null),
  );
  const slotWidth = (width - axisWidth) / slots.length;
  // What was selected can be deleted while the chart is open.
  const chosen = selected !== null && hasData[selected] ? describe(selected) : null;
  const spoken = chosen && [chosen.value, chosen.detail, chosen.date].filter(Boolean).join(', ');

  function move(by: 1 | -1) {
    const from = selected ?? (by === 1 ? -1 : slots.length);
    for (let index = from + by; index >= 0 && index < slots.length; index += by)
      if (hasData[index]) return setSelected(index);
  }

  return (
    <View style={styles.chart}>
      <View {...hidden} style={styles.readout}>
        {chosen ? (
          <>
            <Text style={[styles.value, { color: colors.text }]}>{chosen.value}</Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {[chosen.date, chosen.detail].filter(Boolean).join(' · ')}
            </Text>
          </>
        ) : (
          <Text style={[styles.small, { color: colors.textMuted }]}>{t('progress.hint')}</Text>
        )}
      </View>
      <View>
        <View {...hidden}>
          <Drawing {...drawing} width={width} height={chartHeight} />
        </View>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: spoken ?? t('progress.hint') }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) =>
            move(nativeEvent.actionName === 'increment' ? 1 : -1)
          }
          onPress={({ nativeEvent }) =>
            setSelected(closest(hasData, Math.floor(nativeEvent.locationX / slotWidth)))
          }
          style={styles.touch}
        >
          {chosen ? (
            <View
              pointerEvents="none"
              style={[
                styles.mark,
                { left: (selected! + 0.5) * slotWidth, backgroundColor: colors.textMuted },
              ]}
            />
          ) : null}
        </Pressable>
      </View>
      <View {...hidden} style={styles.dates}>
        {[slots[0].from, slots[Math.floor(slots.length / 2)].from, slots[slots.length - 1].to].map(
          (day) => (
            <Text key={day} style={[styles.date, { color: colors.textMuted }]}>
              {formatShortDay(day, language)}
            </Text>
          ),
        )}
      </View>
    </View>
  );
}

const miniSize = { width: 104, height: 40 };
/** So a line on the edge is not cut. */
const miniMargin = 4;

const styles = StyleSheet.create({
  mini: { ...miniSize, paddingTop: miniMargin, overflow: 'hidden' },
  tick: { justifyContent: 'flex-end', paddingRight: spacing.sm },
  chart: { gap: spacing.sm },
  readout: { minHeight: 48, justifyContent: 'flex-end', gap: spacing.xs, marginBottom: spacing.sm },
  value: { fontSize: fontSizes.heading, fontWeight: '700' },
  small: { fontSize: fontSizes.small },
  touch: { ...StyleSheet.absoluteFill, left: axisWidth },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 1 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: axisWidth },
  date: { fontSize: fontSizes.caption },
});
