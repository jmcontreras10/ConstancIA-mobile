import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { planLimits } from '@/shared/types/plan';

import { type CustomSetDraft, emptySet, removeSet } from './exerciseDraft';
import { RepsBoxes } from './RepsBoxes';

type Props = {
  sets: CustomSetDraft[];
  onChange: (sets: CustomSetDraft[]) => void;
  /** The position of the sets that are wrong. */
  invalid: number[];
};

/** The reps of each set, one by one. */
export function CustomSets({ sets, onChange, invalid }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const edit = (index: number, changes: Partial<CustomSetDraft>) =>
    onChange(sets.map((set, other) => (other === index ? { ...set, ...changes } : set)));

  return (
    <Field label={t('plan.reps')} error={invalid.length > 0 ? t('plan.errors.reps') : undefined}>
      {sets.map((set, index) => {
        const number = index + 1;
        return (
          <View key={index} style={styles.row}>
            <Text style={[styles.number, { color: colors.textMuted }]}>{number}</Text>
            <View style={styles.reps}>
              <RepsBoxes
                value={set}
                onChange={(reps) => edit(index, reps)}
                labels={{ from: t('plan.setReps', { number }), to: t('plan.setUpTo', { number }) }}
                invalid={invalid.includes(index)}
              />
            </View>
            {/* Nothing comes before the first set, so it cannot be a drop. */}
            {index > 0 ? (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={t('plan.setDrop', { number })}
                accessibilityState={{ checked: set.drop }}
                onPress={() => edit(index, { drop: !set.drop })}
                style={styles.drop}
              >
                <Ionicons
                  name={set.drop ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={set.drop ? colors.accent : colors.textMuted}
                />
                <Text style={[styles.small, { color: colors.text }]}>{t('plan.drop')}</Text>
              </Pressable>
            ) : (
              <View style={styles.drop} />
            )}
            {sets.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('plan.removeSet', { number })}
                onPress={() => onChange(removeSet(sets, index))}
                style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={22} color={colors.error} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {sets.length < planLimits.sets ? (
        <LinkButton
          icon="add"
          title={t('plan.addSet')}
          onPress={() => onChange([...sets, emptySet])}
        />
      ) : null}
      <Text style={[styles.small, { color: colors.textMuted }]}>
        {`${t('plan.rangeHint')} ${t('plan.dropHint')}`}
      </Text>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  number: { minWidth: 16, fontSize: fontSizes.body },
  reps: { flex: 1 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, width: 64, minHeight: 44 },
  remove: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  small: { fontSize: fontSizes.small },
});
