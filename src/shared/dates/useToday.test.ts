import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { useToday } from './useToday';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('changes at midnight, night after night', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 3, 23, 58) });
  const { result } = await renderHook(() => useToday());
  expect(result.current).toBe('2026-12-03');

  await act(async () => jest.advanceTimersByTime(3 * 60 * 1000));
  expect(result.current).toBe('2026-12-04');

  await act(async () => jest.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(result.current).toBe('2026-12-05');
});

test('is right when the app comes back on another day', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 3, 20, 0) });
  const listen = jest.spyOn(AppState, 'addEventListener');
  const { result } = await renderHook(() => useToday());

  jest.setSystemTime(new Date(2026, 11, 5, 8, 0));
  await act(async () => listen.mock.calls.forEach(([, onChange]) => onChange('active')));

  expect(result.current).toBe('2026-12-05');
});
