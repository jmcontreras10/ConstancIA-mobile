import Ionicons from '@expo/vector-icons/Ionicons';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackTo } from '@/shared/components/BackTo';
import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { useSupersetName } from '@/shared/supersets/useSupersetName';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { groupExercises } from './plan';
import { useDraftSession } from './usePlan';

/** Chooses the exercises of a session that are done together. */
export function GroupScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = usePlanTexts();
  const supersetName = useSupersetName();
  const { id, session: sessionId } = useLocalSearchParams<{ id: string; session: string }>();
  const { status, session, reload, edit } = useDraftSession(id, sessionId);
  const { exercises: listed } = useExercises();
  const [chosen, setChosen] = useState<string[]>([]);

  if (status === 'ready' && !session) return <BackTo href={`/plans/${id}`} />;

  const back = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(`/plans/${id}/session?session=${sessionId}`);
  const exercises = session?.exercises ?? [];

  const toggle = (exerciseId: string) =>
    setChosen((all) =>
      all.includes(exerciseId) ? all.filter((each) => each !== exerciseId) : [...all, exerciseId],
    );

  async function onGroup() {
    if (await edit((latest) => groupExercises(latest, sessionId, chosen, randomUUID()))) back();
  }

  return (
    <Screen
      title={t('superset.group')}
      backTitle={session?.name ?? t('plan.newSession')}
      onBack={back}
      footer={
        chosen.length > 1 ? (
          <Button
            title={t('superset.confirm', { count: chosen.length })}
            onPress={() => void onGroup()}
          />
        ) : null
      }
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('superset.choose')}</Text>
      <View style={[styles.list, { backgroundColor: colors.surface }]}>
        {exercises.map((exercise, index) => {
          const { exerciseId, supersetId } = exercise;
          const checked = chosen.includes(exerciseId);
          const name = listed.find((each) => each.id === exerciseId)?.name ?? '';
          const size = exercises.filter((each) => each.supersetId === supersetId).length;
          const details = [texts.exercise(exercise), supersetId && supersetName(size)]
            .filter(Boolean)
            .join(' · ');
          return (
            <Pressable
              key={exerciseId}
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              accessibilityValue={{ text: details }}
              accessibilityState={{ checked }}
              onPress={() => toggle(exerciseId)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={checked ? 'checkbox' : 'square-outline'}
                size={24}
                color={checked ? colors.accent : colors.textMuted}
              />
              <View style={styles.texts}>
                <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
