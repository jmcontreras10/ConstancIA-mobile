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

export function previousDay(day: LocalDay): LocalDay {
  const date = fromLocalDay(day);
  date.setDate(date.getDate() - 1);
  return toLocalDay(date);
}

export function formatLocalDay(day: LocalDay, language: string): string {
  return fromLocalDay(day).toLocaleDateString(language, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
