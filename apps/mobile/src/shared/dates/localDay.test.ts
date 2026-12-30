import { addDays, daysBetween, formatLocalDay, fromLocalDay, toLocalDay } from './localDay';

test('uses the local day, even just before midnight', () => {
  expect(toLocalDay(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
  expect(toLocalDay(new Date(2026, 11, 3, 0, 1))).toBe('2026-12-03');
});

test('a day stays the same after reading and writing it', () => {
  for (const day of ['1900-01-01', '2000-02-29', '2026-03-29', '2026-12-31']) {
    expect(toLocalDay(fromLocalDay(day))).toBe(day);
  }
});

test('is written in the language', () => {
  expect(formatLocalDay('1990-05-21', 'en')).toBe('May 21, 1990');
  expect(formatLocalDay('1990-05-21', 'es')).toBe('21 de mayo de 1990');
});

test('adds and counts days across months, leap years and clock changes', () => {
  expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2026-12-24', -364)).toBe('2025-12-25');
  expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
  expect(daysBetween('2026-10-15', '2026-11-15')).toBe(31);
});
