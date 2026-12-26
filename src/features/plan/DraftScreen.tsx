import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { DateInput } from '@/shared/components/DateInput';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { RemovableRow } from '@/shared/components/RemovableRow';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import { addDays } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { planDays, type PlanDraft, planLimits, type PlanSession } from '@/shared/types/plan';

import { GoalList } from './GoalList';
import { addSession, endsBeforeStart, removeSession, usedSessions } from './plan';
import { useEditDraft } from './usePlan';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { useStartPlan } from './useStartPlan';

/** Where the end date starts when it is chosen for the first time. */
const usualDays = 12 * 7;

type Props = { plan: PlanDraft; onBack: () => void };

/** The whole plan while it is created. Every change is saved at once. */
export function DraftScreen({ plan, onBack }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = usePlanTexts();
  const today = useToday();
  const askToStart = useStartPlan(plan._id);
  const edit = useEditDraft(plan._id);
  // What is on the screen, which never waits for the database.
  const [name, setName] = useState(plan.name ?? '');
  const [startDate, setStartDate] = useState(plan.startDate);
  const [endDate, setEndDate] = useState(plan.estimatedEndDate);

  const start = startDate ?? today;
  const sessions = usedSessions(plan);

  const openSession = (session: string) =>
    router.navigate({ pathname: '/plans/[id]/session', params: { id: plan._id, session } });

  async function onAddSession() {
    let sessionId = '';
    const saved = await edit((latest) => {
      const added = addSession(latest, randomUUID());
      sessionId = added.sessionId;
      return added.plan;
    });
    if (saved) openSession(sessionId);
  }

  const askToRemove = (session: PlanSession) =>
    Alert.alert(
      t('workout.removeTitle', { name: session.name ?? t('plan.untitledSession') }),
      t('plan.removeSession'),
      [
        { text: t('train.cancel'), style: 'cancel' },
        {
          text: t('workout.remove'),
          style: 'destructive',
          onPress: () => void edit((latest) => removeSession(latest, session._id)),
        },
      ],
    );

  const askToDiscard = () =>
    Alert.alert(t('plan.discard'), t('plan.discardMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('plan.discard'), style: 'destructive', onPress: () => void edit(() => null) },
    ]);

  return (
    <Screen
      title={t('plan.new')}
      backTitle={t('plan.plans')}
      onBack={onBack}
      footer={<Button title={t('plan.startPlan')} onPress={() => void askToStart()} />}
    >
      <Field label={t('plan.name')}>
        <TextBox
          accessibilityLabel={t('plan.name')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            void edit((latest) => ({ ...latest, name: text.trim() || undefined }));
          }}
          maxLength={planLimits.name}
          returnKeyType="done"
        />
      </Field>
      <DateInput
        label={t('plan.start')}
        value={start}
        onChange={(day) => {
          setStartDate(day);
          void edit((latest) => ({ ...latest, startDate: day }));
        }}
        min={planDays.min}
        max={planDays.max}
        startOn={start}
      />
      <DateInput
        label={t('plan.estimatedEnd')}
        value={endDate ?? null}
        onChange={(day) => {
          setEndDate(day);
          void edit((latest) => ({ ...latest, estimatedEndDate: day }));
        }}
        // Any day can be chosen, so changing the start later always says what is wrong.
        min={planDays.min}
        max={planDays.max}
        startOn={addDays(start, usualDays)}
        error={endsBeforeStart(start, endDate) ? t('plan.missing.dates') : undefined}
      />

      <GoalList
        goals={plan.goals}
        onOpen={(goal) =>
          router.navigate({ pathname: '/plans/[id]/goal', params: { id: plan._id, goal } })
        }
      />

      <View style={styles.sessions}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          {t('plan.sessions')}
        </Text>
        {sessions.length > 0 ? (
          <View style={[styles.group, { backgroundColor: colors.surface }]}>
            {sessions.map((session, index) => {
              const title = session.name ?? t('plan.untitledSession');
              return (
                <RemovableRow
                  key={session._id}
                  divider={index > 0}
                  name={title}
                  details={texts.exerciseCount(session)}
                  onOpen={() => openSession(session._id)}
                  removeLabel={t('workout.removeNamed', { name: title })}
                  onRemove={() => askToRemove(session)}
                />
              );
            })}
          </View>
        ) : (
          <Text style={[styles.text, { color: colors.textMuted }]}>{t('plan.noSessions')}</Text>
        )}
        <LinkButton icon="add" title={t('plan.addSession')} onPress={() => void onAddSession()} />
      </View>

      <View style={styles.discard}>
        <LinkButton destructive title={t('plan.discard')} onPress={askToDiscard} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  sessions: { gap: spacing.sm },
  group: { borderRadius: radii.md, paddingLeft: spacing.md },
  discard: { alignItems: 'center' },
});
