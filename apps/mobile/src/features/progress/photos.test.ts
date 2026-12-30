import type { Photo, Pose } from '@/shared/types/photo';

import { byDay, poseToCompare } from './photos';

const photo = (date: string, pose: Pose): Photo => ({
  _id: `${date} ${pose}`,
  date,
  pose,
  fileName: 'a.jpg',
});

test('the gallery goes from the newest day to the oldest, with the poses in order', () => {
  const photos = [
    photo('2026-11-03', 'front'),
    photo('2026-12-03', 'back'),
    photo('2026-12-03', 'front'),
  ];
  expect(byDay(photos).map(({ day, photos: each }) => [day, each.map(({ pose }) => pose)])).toEqual(
    [
      ['2026-12-03', ['front', 'back']],
      ['2026-11-03', ['front']],
    ],
  );
});

test('comparing starts on a pose that has two photos', () => {
  const photos = [
    photo('2026-11-03', 'front'),
    photo('2026-11-03', 'side'),
    photo('2026-12-03', 'side'),
  ];
  expect(poseToCompare(photos)).toBe('side');
  expect(poseToCompare([])).toBe('front');
});
