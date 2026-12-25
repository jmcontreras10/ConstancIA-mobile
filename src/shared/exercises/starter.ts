import type { MuscleGroup } from '@/shared/types/exercise';

/**
 * The exercises that come with the app, by muscle group. Each one is its fixed id, which is also
 * the key of its texts in the `exercises.*.json` translation files. Workouts and plans point to
 * these ids, so a published one is never changed or removed.
 */
export const starterIds = {
  chest: [
    'bench-press',
    'incline-dumbbell-press',
    'dumbbell-fly',
    'push-up',
    'chest-press-machine',
    'cable-crossover',
  ],
  back: ['pull-up', 'lat-pulldown', 'barbell-row', 'dumbbell-row', 'seated-cable-row', 'deadlift'],
  shoulders: [
    'overhead-press',
    'dumbbell-shoulder-press',
    'lateral-raise',
    'front-raise',
    'reverse-fly',
    'face-pull',
  ],
  biceps: ['barbell-curl', 'dumbbell-curl', 'hammer-curl', 'preacher-curl', 'cable-curl'],
  triceps: [
    'triceps-pushdown',
    'overhead-triceps-extension',
    'skull-crusher',
    'close-grip-bench-press',
    'bench-dip',
  ],
  quads: ['squat', 'front-squat', 'leg-press', 'leg-extension', 'lunge', 'bulgarian-split-squat'],
  hamstrings: [
    'romanian-deadlift',
    'lying-leg-curl',
    'seated-leg-curl',
    'good-morning',
    'nordic-curl',
  ],
  glutes: ['hip-thrust', 'glute-bridge', 'cable-kickback', 'hip-abduction-machine', 'step-up'],
  calves: [
    'standing-calf-raise',
    'seated-calf-raise',
    'leg-press-calf-raise',
    'single-leg-calf-raise',
    'donkey-calf-raise',
  ],
  abs: ['crunch', 'plank', 'side-plank', 'hanging-leg-raise', 'russian-twist', 'cable-crunch'],
  cardio: [
    'running',
    'walking',
    'cycling',
    'swimming',
    'rowing-machine',
    'elliptical',
    'jump-rope',
    'stair-climber',
  ],
} as const satisfies Record<MuscleGroup, readonly string[]>;
