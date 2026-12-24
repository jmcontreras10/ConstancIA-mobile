# Milestone 3: Home: today

**Spec sections:** 5.1, 12.1, 12.3 · **Needs milestones:** 2

## What will be visible

Home shows the checklist with Weight, Sleep, Nutrition and Steps. Each row opens a full-screen form and turns green once logged.

## Build

- Build the checklist rows with their name, status and arrow.
- Build a full-screen form for each row, with the optional date and the yesterday shortcut.
- Format dates and numbers by language, and accept both 74.5 and 74,5.
- Handle the change of day at midnight.

## Not in this milestone

- The summary comes in milestone 4, and the monthly rows in milestones 11 and 12.

## Review on the phone

1. Log today's weight and see the row turn green.
2. Log yesterday's steps with the shortcut.
3. Correct the weight of an earlier day.

## Done when

From the spec:

- [ ] After saving a weight, its row turns from gray to green and shows the value.
- [ ] When a new day starts, all four rows go back to gray and earlier data is kept.
- [ ] If I save 165 lb, the database holds 165 and `lb`, and opening the entry shows 165 lb.
- [ ] I can enter my height in inches and my weight in kg, and choosing one never changes the other.
- [ ] Switching a preferred unit and switching it back changes no saved entry.
- [ ] Typing 74.5 or 74,5 saves the same weight in either language.
- [ ] If I logged the wrong weight on Monday, on Thursday I can choose Monday, see that weight and correct it.
- [ ] At 12:10 a.m., I can log yesterday's steps, and today's Steps row stays gray.
- [ ] A form opened at 11:58 p.m. and saved at 12:01 a.m. is saved for the day it was opened.

Then stop and wait for the review. Do not start the next milestone.
