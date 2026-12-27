import { z } from 'zod';

import { toLocalDay } from '@/shared/dates/localDay';

import { oldestLogDay } from './dailyLog';

export const poses = ['front', 'side', 'back'] as const;

export type Pose = (typeof poses)[number];

export const photoSchema = z.object({
  _id: z.uuid(),
  date: z.iso.date().refine((day) => day >= oldestLogDay && day <= toLocalDay(new Date())),
  pose: z.enum(poses),
  /** Only the name, never the folder: its path can change when the app is updated. */
  fileName: z.string().regex(/^[\w-]+\.\w+$/),
});

export type Photo = z.infer<typeof photoSchema>;
