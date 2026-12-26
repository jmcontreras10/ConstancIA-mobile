# Milestone 9: Plan goals and changes

**Spec sections:** 6.1, 6.5, 12.2 · **Needs milestones:** 4, 8

## What will be visible

A plan shows the progress of its goals, and the user can finish it, cancel it or replace it with a new one.

## Build

- Add the goals step to plan creation: weight, sleep, calories and protein.
- Calculate goal progress from the daily data.
- Allow closing a plan as Finished or Canceled.
- Add Change plan, which opens a new plan already filled in.
- Ask what to do when the estimated end date passes.
- When a new plan is started while another is active, ask what to do with the current one and confirm it, as in section 12.2.
- Close the current plan by itself the day before a scheduled one starts.

## Not in this milestone

- Goals on the charts come in milestone 13.

## Review on the phone

1. Set a sleep goal and compare it with the sleep logged in Home.
2. Use Change plan, leave halfway and check that nothing changed.
3. Use it again, start it today and check that the old plan is closed.
4. Start a new plan on a day before the current one ends. Try finishing the current one earlier, canceling it and going back.

## Done when

From the spec:

- [ ] There are never two active plans at once.
- [ ] If a plan estimated to end on March 30 is finished on March 15, its card shows March 15.
- [ ] With a goal of 7 to 8 hours and an average of 6 h 40 min, the sleep goal says "below".
- [ ] A goal that was not set does not appear, and one without data says so.
- [ ] Replacing a plan leaves the old one closed with its real end date and the new one as the only active plan.

Also:

- [ ] Leaving Change plan halfway changes nothing.
- [ ] Starting a plan that overlaps the active one asks what to do with it, and changes nothing until it is confirmed.
- [ ] A current plan that finishes earlier stays active until the day before the new one starts.
- [ ] If the new plan goes back to being a draft, the current one keeps its original end date.

Then stop and wait for the review. Do not start the next milestone.
