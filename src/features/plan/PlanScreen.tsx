import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { LockedPlan, Plan } from '@/shared/types/plan';

import { isOverdue, replacedOn, sortPlans } from './plan';
import { PlanStatusText } from './PlanStatusText';
import { usePlans } from './usePlan';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { useReplacePlan } from './useReplacePlan';

export function PlanScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const today = useToday();
  const { status, data, reload } = usePlans();
  const plans = sortPlans(data ?? []);
  const hasNext = plans.some((plan) => plan.status === 'draft' || plan.status === 'scheduled');

  const open = (id: string) => router.navigate({ pathname: '/plans/[id]', params: { id } });
  const replacing = useReplacePlan(open);
  const create = () => save(async () => open(await plansRepo.draft()));

  return (
    <Screen title={t('tabs.plan')}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {status === 'ready' && plans.length === 0 ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{t('plan.empty')}</Text>
      ) : null}
      {plans.map((plan) =>
        plan.status === 'active' && isOverdue(plan, plans, today) ? (
          <EndedNotice
            key={`ended-${plan._id}`}
            plan={plan}
            onFinish={() => replacing.askToFinish(plan)}
            onContinue={() => void replacing.change(plan)}
          />
        ) : null,
      )}
      {plans.map((plan) => (
        <PlanCard
          key={plan._id}
          plan={plan}
          replaced={replacedOn(plans)}
          onPress={() => open(plan._id)}
        />
      ))}
      {status === 'ready' && !hasNext ? (
        <Button
          icon="add"
          secondary={plans.length > 0}
          title={t('plan.create')}
          onPress={() => void create()}
        />
      ) : null}
    </Screen>
  );
}

type NoticeProps = { plan: LockedPlan; onFinish: () => void; onContinue: () => void };

/** Asks what to do with a plan that passed its estimated end. It stays until the user decides. */
function EndedNotice({ plan, onFinish, onContinue }: NoticeProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const language = useLanguage();

  return (
    <View style={[styles.notice, { borderColor: colors.accent }]}>
      <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
        {t('plan.endedTitle', { name: plan.name })}
      </Text>
      <Text style={[styles.text, { color: colors.textMuted }]}>
        {t('plan.endedMessage', { date: formatLocalDay(plan.estimatedEndDate, language) })}
      </Text>
      <Button title={t('plan.finish')} onPress={onFinish} />
      <Button secondary title={t('plan.continue')} onPress={onContinue} />
    </View>
  );
}

type CardProps = { plan: Plan; replaced: LocalDay | undefined; onPress: () => void };

function PlanCard({ plan, replaced, onPress }: CardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = usePlanTexts();
  const name = plan.name ?? t('plan.untitled');
  const dates = texts.dates(plan, replaced);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityValue={{ text: [t(`plan.status.${plan.status}`), ...dates].join('. ') }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.texts}>
        <PlanStatusText status={plan.status} />
        <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
        {dates.map((line) => (
          <Text key={line} style={[styles.small, { color: colors.textMuted }]}>
            {line}
          </Text>
        ))}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  notice: { gap: spacing.md, padding: spacing.md, borderWidth: 1, borderRadius: radii.md },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.heading, fontWeight: '700' },
  small: { fontSize: fontSizes.small },
});
