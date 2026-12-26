import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { toLocalDay } from '@/shared/dates/localDay';
import { useExercises } from '@/shared/exercises/useExercises';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { LockedPlan } from '@/shared/types/plan';

import { backToDraft, replacedOn } from './plan';
import { PlanStatusText } from './PlanStatusText';
import { usePlans } from './usePlan';
import { usePlanTexts } from './usePlanTexts';

type Props = { plan: LockedPlan; onBack: () => void };

/** A plan that can only be read. One that has not started can go back to being a draft. */
export function LockedPlanScreen({ plan, onBack }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const save = useSave();
  const texts = usePlanTexts();
  const { data: plans } = usePlans();
  const { status, exercises: listed, reload } = useExercises();

  const unlock = () =>
    save(() =>
      plansRepo.changeNext(plan._id, (latest) => backToDraft(latest, toLocalDay(new Date()))),
    );

  return (
    <Screen title={plan.name} backTitle={t('plan.plans')} onBack={onBack}>
      <View style={styles.texts}>
        <PlanStatusText status={plan.status} />
        {texts.dates(plan, replacedOn(plans ?? [])).map((line) => (
          <Text key={line} style={[styles.text, { color: colors.text }]}>
            {line}
          </Text>
        ))}
      </View>
      {plan.status === 'scheduled' ? (
        <View style={styles.section}>
          <Text style={[styles.small, { color: colors.textMuted }]}>{t('plan.scheduledNote')}</Text>
          <Button secondary title={t('plan.backToDraft')} onPress={() => void unlock()} />
        </View>
      ) : null}
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {status === 'ready'
        ? plan.sessions.map((session) => (
            <View key={session._id} style={styles.section}>
              <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
                {session.name}
              </Text>
              <View style={[styles.group, { backgroundColor: colors.surface }]}>
                {session.exercises.map((exercise, index) => (
                  <View
                    key={exercise.exerciseId}
                    style={[
                      styles.row,
                      index > 0 && [styles.divider, { borderColor: colors.border }],
                    ]}
                  >
                    <Text style={[styles.name, { color: colors.text }]}>
                      {listed.find(({ id }) => id === exercise.exerciseId)?.name}
                    </Text>
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {texts.exercise(exercise)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  texts: { gap: spacing.xs },
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  section: { gap: spacing.sm },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: { minHeight: 64, justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
