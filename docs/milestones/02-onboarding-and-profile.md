# Milestone 2: Onboarding and Profile

**Spec sections:** 3, 9, 10, 11 · **Needs milestones:** 1

## What will be visible

A new install shows onboarding once. Profile shows the saved data and lets the user edit it.

## Build

- Build local storage: one table per collection, validation with Zod before saving, UUIDs, and a way to change the data shape in an update without losing data.
- Build the `Quantity` type with its converter, formatter, validation rule and input with a unit selector. Height is its first use.
- Build onboarding: language, name, date of birth, height and description.
- Build Profile with the same fields, plus the preferred units.

## To settle first

How screens learn that data changed (11), the visual character (13) and the main color (14). See section 7 of [ARCHITECTURE.md](../ARCHITECTURE.md).

## Not in this milestone

- The setting for chosen measurements comes in milestone 11.

## Review on the phone

1. Try to continue with an empty name.
2. Finish onboarding with the height in inches, force-close the app and open it again.
3. Change each field in Profile, then reopen the app.

## Done when

From the spec:

- [ ] Without a name, date of birth or height the user cannot continue, and the app says what is missing.
- [ ] A date of birth in the future is rejected.
- [ ] After closing and reopening the app, onboarding does not appear again.
- [ ] Every onboarding field can be changed in Profile, and the new value is still there after reopening the app.
- [ ] On a new install, onboarding opens in English even if the phone is set to Spanish.
- [ ] Choosing Spanish in onboarding shows the rest of the app in Spanish.
- [ ] Changing the language in Profile updates every screen and changes no saved entry.

Also:

- [ ] After onboarding with the height in inches, the preferred length unit is inches.

Then stop and wait for the review. Do not start the next milestone.
