# Milestone 8: Create a plan

**Spec sections:** 6.1, 6.2, 6.3, 6.4 · **Needs milestones:** 5

## What will be visible

The Plan tab lists the plans, and the user can create one with its sessions and exercises, then start it.

## Build

- Build the plan list and its cards.
- Build plan creation: name, dates, sessions and exercises.
- Support the Classic, Custom and Time methods, with ranges and drops.
- Lock the plan once it starts.

## To settle first

What happens to a half-created plan if the app closes (17). See section 7 of [ARCHITECTURE.md](../ARCHITECTURE.md).

## Not in this milestone

- Goals, closing a plan and replacing it come in milestone 9.
- Training with the plan comes in milestone 10.

## Review on the phone

1. Create a plan with two sessions and all three methods.
2. Change and remove an exercise before starting.
3. Start the plan and check that it can no longer be edited.

## Done when

From the spec:

- [ ] An end date earlier than the start date is rejected.
- [ ] A plan can have several sessions, and the same exercise can be in more than one.
- [ ] An exercise that uses the Time method asks for duration, not reps.
- [ ] An exercise created by the user is available for other sessions and other plans.
- [ ] A free workout does not change the active plan.
- [ ] An active plan has no way to edit its sessions, exercises, sets, goals or dates in place.
- [ ] While creating a plan, I can change or remove any exercise or set before starting it.

Then stop and wait for the review. Do not start the next milestone.
