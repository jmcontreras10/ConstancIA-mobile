import dailyLogs from '../../../../../contracts/documents/dailyLogs.json';
import exercises from '../../../../../contracts/documents/exercises.json';
import measurements from '../../../../../contracts/documents/measurements.json';
import plans from '../../../../../contracts/documents/plans.json';
import profile from '../../../../../contracts/documents/profile.json';
import workouts from '../../../../../contracts/documents/workouts.json';

import { dailyLogSchema } from './dailyLog';
import { exerciseSchema } from './exercise';
import { measurementDaySchema } from './measurement';
import { planSchema } from './plan';
import { profileSchema } from './profile';
import { workoutSchema } from './workout';

type Example = { why: string; doc: unknown };

// The server runs the same examples, so both accept and refuse the same documents.
describe.each([
  { name: 'dailyLogs', schema: dailyLogSchema, examples: dailyLogs },
  { name: 'exercises', schema: exerciseSchema, examples: exercises },
  { name: 'measurements', schema: measurementDaySchema, examples: measurements },
  { name: 'plans', schema: planSchema, examples: plans },
  { name: 'profile', schema: profileSchema, examples: profile },
  { name: 'workouts', schema: workoutSchema, examples: workouts },
])('$name', ({ schema, examples }) => {
  test.each<Example>(examples.valid)('accepts $why', ({ doc }) => {
    expect(schema.parse(doc)).toEqual(doc);
  });

  test.each<Example>(examples.invalid)('refuses $why', ({ doc }) => {
    expect(schema.safeParse(doc).success).toBe(false);
  });
});
