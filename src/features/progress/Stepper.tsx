import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

type Props = {
  text: string;
  previousLabel: string;
  nextLabel: string;
  /** Left out at each end. */
  onPrevious?: () => void;
  onNext?: () => void;
};

/** A date between two arrows. */
export function Stepper({ text, previousLabel, nextLabel, onPrevious, onNext }: Props) {
  const { colors } = useTheme();

  const arrow = (icon: 'chevron-back' | 'chevron-forward', label: string, onPress?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={styles.arrow}
    >
      <Ionicons name={icon} size={24} color={onPress ? colors.accent : colors.border} />
    </Pressable>
  );

  return (
    <View style={styles.stepper}>
      {arrow('chevron-back', previousLabel, onPrevious)}
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
      {arrow('chevron-forward', nextLabel, onNext)}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, textAlign: 'center', fontSize: fontSizes.body, fontWeight: '600' },
});
