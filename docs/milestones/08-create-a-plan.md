# Milestone 8: Create a plan

**Spec sections:** 6.1, 6.2, 6.3, 6.4 · **Needs milestones:** 5

## What will be visible

The Plan tab lists the plans, and the user can create one with its sessions and exercises, then start it.

## Build

- Build the plan list and its cards.
- Build plan creation: name, dates, sessions and exercises.
- Support the Classic, Custom and Time methods, with ranges and drops.
- Keep the plan as a draft while it is created.
- Lock the plan once it starts, or schedule it when its start date is in the future.

## Not in this milestone

- Goals, closing a plan and replacing it come in milestone 9.
- Training with the plan comes in milestone 10.
- Until milestone 9, an active plan cannot be closed, so another one cannot start.

## Review on the phone

1. Create a plan with two sessions and all three methods.
2. Change and remove an exercise before starting.
3. Leave halfway, close the app and continue the draft.
4. Start it with a future date. It is scheduled, and it can go back to being a draft.
5. Start it today and check that it can no longer be edited.

## Done when

From the spec:

- [x] An end date earlier than the start date is rejected.
- [x] A plan can have several sessions, and the same exercise can be in more than one.
- [x] An exercise that uses the Time method asks for duration, not reps.
- [x] An exercise created by the user is available for other sessions and other plans.
- [x] A free workout does not change the active plan.
- [x] An active plan has no way to edit its sessions, exercises, sets, goals or dates in place.
- [x] While creating a plan, I can change or remove any exercise or set before starting it.

Also:

- [x] A half-created plan is still there after closing the app.
- [x] A plan with a future start date is scheduled, and becomes active on that day.

Then stop and wait for the review. Do not start the next milestone.
