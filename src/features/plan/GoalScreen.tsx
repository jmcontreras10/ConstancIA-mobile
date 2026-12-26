import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { BackTo } from '@/shared/components/BackTo';
import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { NumberField } from '@/shared/components/NumberField';
import { QuantityInput } from '@/shared/components/QuantityInput';
import { Screen } from '@/shared/components/Screen';
import { useLanguage } from '@/shared/i18n';
import { useProfile } from '@/shared/profile/useProfile';
import { limitTexts } from '@/shared/quantity/limits';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanGoals } from '@/shared/types/plan';

import {
  checkGoal,
  type GoalDraft,
  type GoalErrors,
  type GoalKind,
  goalKinds,
  needsMin,
  putGoal,
  type SideDraft,
  toGoalDraft,
} from './goals';
import { useGoalTexts } from './useGoals';
import { useEditDraft, usePlan } from './usePlan';

/** One goal of a draft, to set it or remove it. */
export function GoalScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const language = useLanguage();
  const texts = useGoalTexts();
  const params = useLocalSearchParams<{ id: string; goal: string }>();
  const { id } = params;
  const kind = goalKinds.find((each) => each === params.goal);
  const plan = usePlan(id);
  const profile = useProfile();
  const last = useLiveData(dailyLogsRepo.table, dailyLogsRepo.lastWeight);
  const edit = useEditDraft(id);

  const planHref = `/plans/${id}` as const;
  if (!kind || (plan.status === 'ready' && plan.data?.status !== 'draft'))
    return <BackTo href={planHref} />;

  const all = [plan, profile, last];

  async function save(goal: PlanGoals) {
    const saved = await edit((latest) => putGoal(latest, goal));
    if (saved) router.dismissTo(planHref);
    return saved;
  }

  return (
    <Screen
      title={texts.names[kind]}
      backTitle={t('plan.backToPlan')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace(planHref))}
    >
      {all.some(({ status }) => status === 'error') ? (
        <LoadError onRetry={() => void Promise.all(all.map(({ reload }) => reload()))} />
      ) : null}
      {plan.status === 'ready' && last.status === 'ready' && profile.data ? (
        <GoalForm
          kind={kind}
          initial={toGoalDraft(
            kind,
            plan.data?.goals,
            last.data,
            profile.data.preferredUnits.weight,
            language,
          )}
          isSet={Boolean(plan.data?.goals?.[kind])}
          onSave={save}
        />
      ) : null}
    </Screen>
  );
}

type FormProps = {
  kind: GoalKind;
  initial: GoalDraft;
  isSet: boolean;
  onSave: (goal: PlanGoals) => Promise<boolean>;
};

function GoalForm({ kind, initial, isSet, onSave }: FormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [draft, setDraft] = useState(initial);
  // It does not change while it closes.
  const [canRemove] = useState(isSet);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const checked = checkGoal(kind, draft);
  const errors: GoalErrors = (showErrors && checked.errors) || {};

  async function submit(goal: PlanGoals | null) {
    if (saving) return;
    setShowErrors(true);
    if (!goal) return;
    Keyboard.dismiss();
    setSaving(true);
    if (!(await onSave(goal))) setSaving(false);
  }

  const side = (end: 'from' | 'to') => (
    <GoalSide
      kind={kind}
      end={end}
      value={draft[end]}
      onChange={(changes) => setDraft((all) => ({ ...all, [end]: { ...all[end], ...changes } }))}
      invalid={Boolean(errors[end])}
    />
  );
  const group = kind === 'weight' ? 'weight' : 'range';

  return (
    <>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        {t(`plan.goals.hints.${kind}`)}
      </Text>
      {side('from')}
      {side('to')}
      {errors.together || errors.empty ? (
        <Text accessibilityRole="alert" style={[styles.hint, { color: colors.error }]}>
          {t(errors.empty ? 'plan.goals.empty' : `plan.goals.together.${group}`)}
        </Text>
      ) : null}
      <Button title={t('plan.goals.save')} onPress={() => void submit(checked.goal)} />
      {canRemove ? (
        <View style={styles.remove}>
          <LinkButton
            destructive
            title={t('plan.goals.remove')}
            onPress={() => void submit({ [kind]: undefined })}
          />
        </View>
      ) : null}
    </>
  );
}

type SideProps = {
  kind: GoalKind;
  end: 'from' | 'to';
  value: SideDraft;
  onChange: (changes: Partial<SideDraft>) => void;
  invalid: boolean;
};

/** The start or the target of the weight, or one end of a range. */
function GoalSide({ kind, end, value, onChange, invalid }: SideProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const onChangeText = (text: string) => onChange({ text });
  const field = kind === 'sleepMinutes' ? 'sleep' : kind;
  const error = invalid
    ? t(`log.errors.${field}`, limitTexts(field, value.unit, language))
    : undefined;

  if (kind === 'weight') {
    return (
      <QuantityInput
        kind="weight"
        label={t(end === 'from' ? 'plan.goals.start' : 'plan.goals.target')}
        text={value.text}
        unit={value.unit}
        onChangeText={onChangeText}
        onChangeUnit={(unit) => onChange({ unit })}
        error={error}
      />
    );
  }

  const label = t(end === 'from' ? 'plan.goals.min' : 'plan.goals.max');
  const optional = end === 'to' || !needsMin(kind);
  if (kind !== 'sleepMinutes') {
    return (
      <NumberField
        label={`${label} (${kind === 'kcal' ? 'kcal' : 'g'})`}
        optional={optional}
        text={value.text}
        onChangeText={onChangeText}
        error={error}
      />
    );
  }
  return (
    <Field label={label} optional={optional} error={error}>
      <View style={styles.pair}>
        <View style={styles.half}>
          <NumberField
            label={t('log.fields.hours')}
            spoken={`${label}: ${t('log.fields.hours')}`}
            text={value.text}
            onChangeText={onChangeText}
            invalid={invalid}
          />
        </View>
        <View style={styles.half}>
          <NumberField
            label={t('log.fields.minutes')}
            spoken={`${label}: ${t('log.fields.minutes')}`}
            text={value.minutes}
            onChangeText={(minutes) => onChange({ minutes })}
            invalid={invalid}
          />
        </View>
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSizes.small },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  remove: { alignItems: 'center' },
});
