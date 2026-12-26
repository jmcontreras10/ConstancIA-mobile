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
- When a new plan is started while another is active, ask what to do with the current one and confirm it, as in section 12.2.

## Not in this milestone

- Goals, Change plan and closing a plan without starting another one come in milestone 9.
- Training with the plan comes in milestone 10.

## Review on the phone

1. Create a plan with two sessions and all three methods.
2. Change and remove an exercise before starting.
3. Leave halfway, close the app and continue the draft.
4. Start it with a future date. It is scheduled, and it can go back to being a draft.
5. Start it today and check that it can no longer be edited.
6. Start another plan on a day before the current one ends. Try finishing the current one earlier, canceling it and going back.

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
- [x] Starting a plan that overlaps the active one asks what to do with it, and changes nothing until it is confirmed.
- [x] A current plan that finishes earlier stays active until the day before the new one starts.
- [x] If the new plan goes back to being a draft, the current one keeps its original end date.

Then stop and wait for the review. Do not start the next milestone.
