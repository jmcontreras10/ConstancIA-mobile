import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { OptionSelector } from '@/shared/components/OptionSelector';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Unit } from '@/shared/types/quantity';

/** Changes only what is shown here: not what is saved, nor the preferred unit. */
export function UnitSwitch<T extends Unit>(props: {
  options: readonly T[];
  selected: T;
  onSelect: (unit: T) => void;
}) {
  const { t } = useTranslation();

  return (
    <View style={styles.unit}>
      <OptionSelector label={t('progress.unit')} {...props} />
    </View>
  );
}

export function Empty({ toLog }: { toLog: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Text style={[styles.empty, { color: colors.textMuted }]}>
      {`${t('progress.empty')} ${toLog}`}
    </Text>
  );
}

export const Legend = ({ children }: { children: ReactNode }) => (
  <View style={styles.legend}>{children}</View>
);

/** What a mark of the chart means. */
export function Key({
  look,
  text,
}: {
  look: 'line' | 'dashedLine' | 'goal' | 'dot' | 'band';
  text: string;
}) {
  const { colors } = useTheme();
  const color = look === 'goal' ? colors.faint : colors.textMuted;

  return (
    <View style={styles.key}>
      {look === 'line' ? (
        <View style={[styles.line, { backgroundColor: colors.accent }]} />
      ) : look === 'dot' ? (
        <View style={[styles.dot, { backgroundColor: colors.faint }]} />
      ) : look === 'band' ? (
        <View style={[styles.band, { backgroundColor: colors.goal }]} />
      ) : (
        <View style={styles.dashes}>
          <View style={[styles.dash, { backgroundColor: color }]} />
          <View style={[styles.dash, { backgroundColor: color }]} />
        </View>
      )}
      <Text style={[styles.small, { color: colors.textMuted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  unit: { alignSelf: 'flex-end' },
  empty: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.sm },
  key: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { width: 18, height: 3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  band: { width: 18, height: 12 },
  dashes: { flexDirection: 'row', gap: 4 },
  dash: { width: 7, height: 2 },
});
