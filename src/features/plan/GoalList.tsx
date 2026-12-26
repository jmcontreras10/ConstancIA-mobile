import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanGoals } from '@/shared/types/plan';

import { type GoalKind, goalKinds } from './goals';
import { useGoalTexts } from './useGoals';

type Props = { goals: PlanGoals | undefined; onOpen: (kind: GoalKind) => void };

/** Every goal of a draft, set or not. Tapping one opens it. */
export function GoalList({ goals, onOpen }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useGoalTexts();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {t('plan.goals.optional')}
      </Text>
      <View style={[styles.group, { backgroundColor: colors.surface }]}>
        {goalKinds.map((kind, index) => {
          const text = texts.goal(kind, goals) ?? t('plan.goals.none');
          return (
            <Pressable
              key={kind}
              accessibilityRole="button"
              accessibilityLabel={texts.names[kind]}
              accessibilityValue={{ text }}
              onPress={() => onOpen(kind)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.texts}>
                <Text style={[styles.name, { color: colors.text }]}>{texts.names[kind]}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>{text}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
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
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
});
