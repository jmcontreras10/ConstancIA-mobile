import { useColorScheme } from 'react-native';

import { colors } from './theme';

/** The colors that match the phone's light or dark setting. */
export function useTheme() {
  const isDark = useColorScheme() === 'dark';
  return { isDark, colors: isDark ? colors.dark : colors.light };
}
