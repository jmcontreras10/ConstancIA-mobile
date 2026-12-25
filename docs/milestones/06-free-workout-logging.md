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

## Settled

- **What the weight box shows when a set starts (16):** the last weight in gray, accepted by saving the set.
- **Reps or time:** cardio and planks start with time, the rest with reps, or as it was the last time. It can be changed until the first set is saved.
- **Weight:** optional in every exercise.
- **Screen:** the exercise picker is the main one. Each exercise opens from it and goes back to it. From the picker, a side panel lists what was done, to go back to any exercise, remove one or finish. The progress bar is for planned workouts, in milestone 10.
- **Changing your mind:** an exercise joins the workout with its first saved set, so before that it can be changed with nothing to undo.
- **An unfinished workout** can be finished as it is while starting another one, in one tap.

## Not in this milestone

- The final summary, the workout history and the History drawer come in milestone 7.

## Review on the phone

1. In the picker, search "row", filter by Cardio, and create and edit an exercise. Repeat in Spanish.
2. Log a short workout with one set in kg and another in lb.
3. Add a plank with and without weight.
4. Choose an exercise, change your mind before saving a set, and choose another one.
5. Finish the exercise, open the list from the picker, go back to an earlier exercise, and remove one with its trash button.
6. Force-close the app halfway, reopen it and continue.

## Done when

From the spec:

- [x] A free workout can be done and saved without any plan.
- [x] In a free workout, typing "row" in the exercise picker finds "Dumbbell row", and it can be added.
- [x] A plank set can be saved as 45 seconds with 10 kg, or as 45 seconds with no weight.
- [x] Tapping the info icon explains Per side without leaving the workout.
- [x] If the app is closed mid-workout, the logged sets are kept.
- [x] In the same workout I can do one set in kg and another in lb.

Also:

- [x] Only one workout can be in progress at a time.

Then stop and wait for the review. Do not start the next milestone.
