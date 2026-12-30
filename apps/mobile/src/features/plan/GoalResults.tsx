import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { useToday } from '@/shared/dates/useToday';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { LockedPlan } from '@/shared/types/plan';

import { goalKinds, goalProgress } from './goals';
import { useGoalLogs, useGoalTexts } from './useGoals';

/** The goals that were set, and how they are going. Nothing if there are none. */
export function GoalResults({ plan }: { plan: LockedPlan }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useGoalTexts();
  const today = useToday();
  const { status, data: logs, reload } = useGoalLogs(plan, today);
  const { data: profile } = useProfile();
  const kinds = goalKinds.filter((kind) => plan.goals?.[kind]);

  if (kinds.length === 0) return null;
  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready' || !profile) return null;

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {t('plan.goals.title')}
      </Text>
      <View style={[styles.group, { backgroundColor: colors.surface }]}>
        {kinds.map((kind, index) => {
          const progress = goalProgress(kind, plan, logs, today, profile.preferredUnits.weight);
          const result = progress && texts.progress(progress);
          return (
            <View
              key={kind}
              accessible
              style={[styles.row, index > 0 && [styles.divider, { borderColor: colors.border }]]}
            >
              <View style={styles.line}>
                <Text style={[styles.name, { color: colors.text }]}>{texts.names[kind]}</Text>
                {/* A plan that has not started has no results yet. */}
                {plan.status === 'scheduled' ? null : (
                  <Text
                    style={[
                      styles.result,
                      { color: result?.good ? colors.accent : colors.textMuted },
                    ]}
                  >
                    {result?.result ?? t('summary.noData')}
                  </Text>
                )}
              </View>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {texts.goal(kind, plan.goals)}
              </Text>
              {result && plan.status !== 'scheduled' ? (
                <Text style={[styles.small, { color: colors.textMuted }]}>{result.average}</Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: { gap: spacing.xs, paddingVertical: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  result: { flexShrink: 1, fontSize: fontSizes.body, fontWeight: '600', textAlign: 'right' },
  small: { fontSize: fontSizes.small },
});
