import { Drawer } from 'expo-router/drawer';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/shared/theme/useTheme';

import { useWorkout } from './useWorkout';
import { useWorkoutViewFromPanel } from './useWorkoutView';
import { WorkoutPanel } from './WorkoutPanel';

/** The workout, with its list of exercises in a panel that comes in from the right. */
export function WorkoutLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: workout } = useWorkout();
  const { exercise } = useWorkoutViewFromPanel();

  return (
    <Drawer
      drawerContent={({ navigation }) => (
        <WorkoutPanel workout={workout ?? null} onClose={() => navigation.closeDrawer()} />
      )}
      screenOptions={{
        headerShown: false,
        drawerPosition: 'right',
        drawerType: 'front',
        overlayAccessibilityLabel: t('workout.close'),
        drawerStyle: { backgroundColor: colors.background, width: '82%' },
        // Only from the picker, and once there is something to list.
        swipeEnabled: !exercise && Boolean(workout?.exercises.length),
      }}
    >
      <Drawer.Screen name="index" />
    </Drawer>
  );
}
