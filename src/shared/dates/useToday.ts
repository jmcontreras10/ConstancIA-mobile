import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { type LocalDay, toLocalDay } from './localDay';

function untilMidnight() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime();
}

/** The current day. It changes at midnight, and when the app comes back on another day. */
export function useToday(): LocalDay {
  const [today, setToday] = useState(() => toLocalDay(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function check() {
      setToday(toLocalDay(new Date()));
      clearTimeout(timer);
      timer = setTimeout(check, untilMidnight());
    }

    check();
    // Timers stop while the app is in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
