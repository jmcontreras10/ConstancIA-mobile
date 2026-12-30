import type { LocalDay } from '@/shared/dates/localDay';
import { type Photo, type Pose, poses } from '@/shared/types/photo';

/** The photos of each day, from the newest day to the oldest, with the poses in their order. */
export function byDay(photos: Photo[]): { day: LocalDay; photos: Photo[] }[] {
  const days = [...new Set(photos.map(({ date }) => date))].sort().reverse();
  return days.map((day) => ({
    day,
    photos: poses.flatMap((pose) =>
      photos.filter((photo) => photo.date === day && photo.pose === pose),
    ),
  }));
}

/** The first pose that can be compared, or the first one when none can. */
export const poseToCompare = (photos: Photo[]): Pose =>
  poses.find((pose) => photos.filter((photo) => photo.pose === pose).length > 1) ?? poses[0];
