import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

/** Closes the screens of a workout that is no longer there. */
export function BackTo({ href }: { href: Href & string }) {
  const router = useRouter();
  useFocusEffect(useCallback(() => router.dismissTo(href), [router, href]));
  return null;
}
