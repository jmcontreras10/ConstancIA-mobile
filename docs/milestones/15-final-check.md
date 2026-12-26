# Milestone 15: Final check

**Spec sections:** All · **Needs milestones:** 1 to 14

## What will be visible

The complete demo, ready for everyday use on iOS and Android.

## To settle first

How the app is installed on an Android phone. On iOS it is TestFlight. See section 7 of [ARCHITECTURE.md](../ARCHITECTURE.md).

## Build

- Install the app on a phone, so it works without the development server.
- Go through every "done when" item in the spec, on iOS and Android.
- Repeat it in airplane mode, in both languages, and after restarting the phone.
- Fix what fails.

## Not in this milestone

- New features. This milestone only checks and fixes.

## Review on the phone

1. Use the app for a full week.

## Done when

From the spec:

- [ ] After force-closing the app and opening it again, every saved entry, plan, workout and photo is still there.
- [ ] After restarting the phone, the data is still there.
- [ ] After reopening, the active plan, the language and the preferred units are the same as before.
- [ ] All of this works in airplane mode.
- [ ] Body weight, set weight, weight goal, height and body measurements all use `Quantity`.
- [ ] The conversion factors appear only once in the code.
- [ ] No screen shows mixed languages, except for text the user wrote.

Then stop and wait for the final review.
