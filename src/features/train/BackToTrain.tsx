import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

/** Closes the screens of a workout that is no longer in progress. */
export function BackToTrain() {
  const router = useRouter();
  useFocusEffect(useCallback(() => router.dismissTo('/train'), [router]));
  return null;
}
