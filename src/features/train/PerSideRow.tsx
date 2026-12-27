import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { LinkButton } from '@/shared/components/LinkButton';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = { exerciseId: string; perSide: boolean; onToggle: () => void };

/** The Per side checkbox of an exercise, what it means, and its history. */
export function PerSideRow({ exerciseId, perSide, onToggle }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t('workout.perSide')}
        accessibilityState={{ checked: perSide }}
        onPress={onToggle}
        style={styles.checkbox}
      >
        <Ionicons
          name={perSide ? 'checkbox' : 'square-outline'}
          size={24}
          color={perSide ? colors.accent : colors.textMuted}
        />
        <Text style={[styles.text, { color: colors.text }]}>{t('workout.perSide')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('workout.perSideInfo')}
        hitSlop={spacing.sm}
        onPress={() => {
          Keyboard.dismiss();
          router.navigate('/workout/per-side');
        }}
        style={styles.checkbox}
      >
        <Ionicons name="information-circle-outline" size={24} color={colors.accent} />
      </Pressable>
      <View style={styles.history}>
        <LinkButton
          icon="time-outline"
          title={t('workout.history')}
          onPress={() => {
            Keyboard.dismiss();
            router.navigate({
              pathname: '/workout/exercise-history',
              params: { exercise: exerciseId },
            });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  text: { fontSize: fontSizes.body },
  history: { flex: 1, alignItems: 'flex-end' },
});
