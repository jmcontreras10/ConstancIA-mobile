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
  const { onMainScreen } = useWorkoutViewFromPanel();

  return (
    <Drawer
      // Following a plan, the list of the session takes the place of the panel.
      drawerContent={({ navigation }) => (
        <WorkoutPanel
          workout={workout?.planId ? null : (workout ?? null)}
          onClose={() => navigation.closeDrawer()}
        />
      )}
      screenOptions={{
        headerShown: false,
        drawerPosition: 'right',
        drawerType: 'front',
        overlayAccessibilityLabel: t('workout.close'),
        drawerStyle: { backgroundColor: colors.background, width: '82%' },
        // Only from the picker of a free workout, and once there is something to list.
        swipeEnabled: onMainScreen && !workout?.planId && Boolean(workout?.exercises.length),
      }}
    >
      <Drawer.Screen name="index" />
    </Drawer>
  );
}
