# Milestone 6: Free workout: logging

**Spec sections:** 7.1, 7.2 · **Needs milestones:** 5

## What will be visible

From Train, the user starts a free workout, adds exercises, logs every set and saves it.

## Build

- Start a free workout, for today or an earlier day.
- Open the exercise picker of milestone 5 to add an exercise, create one, or edit one the user created. This is the first place where it can be seen.
- Log each set in its own row: weight and reps, or time and optional weight.
- Add Per side with its info icon, and the comment for each exercise.
- Add the optional name and note.
- Save each set as it is logged, and resume an unfinished workout.
- Add a simple Finish that saves the workout and returns to Train.

## To settle first

What the weight box shows when a set starts (16). See section 7 of [ARCHITECTURE.md](../ARCHITECTURE.md).

## Not in this milestone

- The final summary, the workout history and the History drawer come in milestone 7.

## Review on the phone

1. In the picker, search "row", filter by Cardio, and create and edit an exercise. Repeat in Spanish.
2. Log a short workout with one set in kg and another in lb.
3. Add a plank with and without weight.
4. Force-close the app halfway, reopen it and continue.

## Done when

From the spec:

- [ ] A free workout can be done and saved without any plan.
- [ ] In a free workout, typing "row" in the exercise picker finds "Dumbbell row", and it can be added.
- [ ] A plank set can be saved as 45 seconds with 10 kg, or as 45 seconds with no weight.
- [ ] Tapping the info icon explains Per side without leaving the workout.
- [ ] If the app is closed mid-workout, the logged sets are kept.
- [ ] In the same workout I can do one set in kg and another in lb.

Also:

- [ ] Only one workout can be in progress at a time.

Then stop and wait for the review. Do not start the next milestone.
