import { addDatabaseChangeListener } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

type LiveData<T> = { status: 'loading' | 'error'; data: undefined } | { status: 'ready'; data: T };

/**
 * Reads from a repository, and reads again each time SQLite says its table changed.
 * `read` must be the same function on every render, such as `profileRepo.get`.
 */
export function useLiveData<T>(table: string, read: () => Promise<T>) {
  const [result, setResult] = useState<LiveData<T>>({ status: 'loading', data: undefined });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    // Only the newest read counts, even if an older one ends later.
    const current = ++latest.current;
    let next: LiveData<T>;
    try {
      next = { status: 'ready', data: await read() };
    } catch {
      next = { status: 'error', data: undefined };
    }
    if (current === latest.current) setResult(next);
  }, [read]);

  useEffect(() => {
    const subscription = addDatabaseChangeListener(({ tableName }) => {
      if (tableName === table) void reload();
    });
    void reload();
    return () => subscription.remove();
  }, [table, reload]);

  return { ...result, reload };
}
