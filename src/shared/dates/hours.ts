import { parseWhole } from '@/shared/quantity/quantity';

/** A time asleep, such as 7 h 20 min. */
export function formatSleep(minutes: number): string {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** The minutes written in two boxes. One of them can be empty: 8 hours is 8 h 0 min. */
export function readHours(hours: string, minutes: string): number | null {
  const h = hours.trim() === '' ? 0 : parseWhole(hours);
  const m = minutes.trim() === '' ? 0 : parseWhole(minutes);
  return h === null || m === null || m > 59 ? null : h * 60 + m;
}
