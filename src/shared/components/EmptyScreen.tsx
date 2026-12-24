import { StyleSheet, Text } from 'react-native';

import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { Screen } from './Screen';

type Props = { title: string; message: string };

/** A tab that has nothing to show yet. */
export function EmptyScreen({ title, message }: Props) {
  const { colors } = useTheme();

  return (
    <Screen title={title}>
      <Text style={[styles.message, { color: colors.textMuted }]}>{message}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: fontSizes.body },
});
