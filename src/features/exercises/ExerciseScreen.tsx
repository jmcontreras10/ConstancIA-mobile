import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, StyleSheet, Text } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

/** One exercise. Only those the user created have a way to be edited. */
export function ExerciseScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, exercises, reload } = useExercises();
  const exercise = exercises.find((one) => one.id === id);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/exercises'));
  const openLink = (link: string) =>
    Linking.openURL(link).catch(() => Alert.alert(t('exercises.linkFailed')));

  if (status === 'ready' && !exercise) return <Redirect href="/exercises" />;

  const { name = '', muscleGroup, description, link, own } = exercise ?? {};
  return (
    <Screen title={name} onBack={close}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {muscleGroup ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {t(`exercises.groups.${muscleGroup}`)}
        </Text>
      ) : null}
      {description ? (
        <Text style={[styles.text, { color: colors.text }]}>{description}</Text>
      ) : null}
      {link ? (
        <Button title={t('exercises.openLink')} secondary onPress={() => void openLink(link)} />
      ) : null}
      {own ? (
        <Button
          title={t('exercises.edit')}
          onPress={() => router.navigate({ pathname: '/exercises/form', params: { id } })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
});
