# Milestone 5: Exercises and the picker

**Spec sections:** 6.3, 12.1 · **Needs milestones:** 2

## What will be visible

Nothing new in the app yet. The picker has no section of its own: it is first opened in milestone 6, from a free workout. Until then its tests show that it searches, filters and creates.

## Build

- Write the starter list in both languages, including cardio.
- Build the picker as one reusable component: search, muscle group filter and create.
- Allow editing the exercises the user created. Starter exercises cannot be edited.
- Keep the starter list as a catalog with a version, which a future server can add to and correct.

## Settled

The exercises have no section (15). They are reached only through the picker, while logging a free workout or creating a plan. See 6.3 of the spec.

## Not in this milestone

- Using the picker in a workout comes in milestone 6, and in a plan in milestone 8.

## Review

1. Check that Plan has no Exercises button.
2. Read the starter exercises in `src/shared/exercises/catalog.json`.
3. The picker is reviewed on the phone in milestone 6.

## Done when

- [x] Searching "row" finds "Dumbbell row".
- [x] An exercise with a name that already exists is rejected.
- [x] A created exercise is still there after reopening the app.
- [x] Starter exercises have no way to be edited.
- [x] A newer catalog adds and corrects exercises, and touches none the user created.

Then stop and wait for the review. Do not start the next milestone.
