/** A day in local time, written as YYYY-MM-DD. Two of them can be compared as text. */
export type LocalDay = string;

const pad = (number: number, length: number) => String(number).padStart(length, '0');

export function toLocalDay(date: Date): LocalDay {
  return [pad(date.getFullYear(), 4), pad(date.getMonth() + 1, 2), pad(date.getDate(), 2)].join(
    '-',
  );
}

/** Noon of that day, so a change of clock time never moves it to another day. */
export function fromLocalDay(day: LocalDay): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: LocalDay, days: number): LocalDay {
  const date = fromLocalDay(day);
  date.setDate(date.getDate() + days);
  return toLocalDay(date);
}

/** Rounded, because a day has 23 or 25 hours when the clock changes. */
export function daysBetween(from: LocalDay, to: LocalDay): number {
  const milliseconds = fromLocalDay(to).getTime() - fromLocalDay(from).getTime();
  return Math.round(milliseconds / (24 * 60 * 60 * 1000));
}

/** The time of day, such as 6:52 PM or 18:52. */
export function formatTime(date: Date, language: string): string {
  return date.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' });
}

export function formatLocalDay(day: LocalDay, language: string): string {
  return fromLocalDay(day).toLocaleDateString(language, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
