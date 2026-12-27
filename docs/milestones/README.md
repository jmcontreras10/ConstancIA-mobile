# ConstancIA milestones

The app is built one milestone at a time. Each one ends with something that works on the phone and can be reviewed before the next one starts.

## How each milestone goes

1. Read the milestone file, the spec sections it names and [ARCHITECTURE.md](../ARCHITECTURE.md). If it has a "To settle first" section, get those answers before building.
2. Create a branch for the milestone, such as `milestone-01-app-shell`, and build only what the file lists.
3. Check every "done when" item, tick the ones that pass, and set the status to **In review**.
4. Open one pull request into `main`. Say how to open the app and what to try, then **stop**.
5. Fix what the review finds in the same pull request. Only the reviewer merges it, and merging means the milestone is approved. The next branch starts by setting it to **Approved**.

Every screen is reviewed in light and dark. Technical choices that are still pending are listed in section 7 of ARCHITECTURE.md, with the milestone each one blocks.

## Milestones

| # | Milestone | Spec | Needs | Status |
|---|---|---|---|---|
| 1 | [App shell and languages](01-app-shell-and-languages.md) | 2, 4, 11 | – | Approved |
| 2 | [Onboarding and Profile](02-onboarding-and-profile.md) | 3, 9, 10, 11 | 1 | Approved |
| 3 | [Home: today](03-home-today.md) | 5.1, 12.1, 12.3 | 2 | Approved |
| 4 | [Home: summary](04-home-summary.md) | 5.3 | 3 | Approved |
| 5 | [Exercises and the picker](05-exercises.md) | 6.3, 12.1 | 2 | Approved |
| 6 | [Free workout: logging](06-free-workout-logging.md) | 7.1, 7.2 | 5 | Approved |
| 7 | [Workout summary and history](07-workout-summary-and-history.md) | 7.3, 7.4, 12.1 | 6 | Approved |
| 8 | [Create a plan](08-create-a-plan.md) | 6.1, 6.2, 6.3, 6.4 | 5 | Approved |
| 9 | [Plan goals and changes](09-plan-goals-and-changes.md) | 6.1, 6.5, 12.2 | 4, 8 | Approved |
| 10 | [Planned workout](10-planned-workout.md) | 7 | 7, 9 | Approved |
| 10b | [Supersets](10b-supersets.md) | 6.4, 7.2, 7.4, 9.4 | 10 | Approved |
| 11 | [Body measurements](11-measurements.md) | 5.2, 13 | 3 | Approved |
| 12 | [Progress photos](12-progress-photos.md) | 5.2, 9.4 | 11 | Approved |
| 13 | [Progress: body and habits](13-progress-body-and-habits.md) | 8.1, 8.3 | 4, 9, 12 | Approved |
| 14 | [Progress: training](14-progress-training.md) | 7.3, 8.2 | 10, 13 | Approved |
| 15 | [Final check](15-final-check.md) | All | 1 to 14 | In review |

Status is one of: To do, In progress, In review, Approved.

Every "done when" item in the spec belongs to exactly one milestone. If the spec changes, update the milestone that holds the item.
