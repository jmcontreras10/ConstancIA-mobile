# Milestone 1: App shell and languages

**Spec sections:** 2, 4, 11 · **Needs milestones:** –

## What will be visible

The app opens on the phone with its five tabs, and a selector in Profile switches it between English and Spanish.

## Build

- Create the Expo project with the base stack in [ARCHITECTURE.md](../ARCHITECTURE.md), in TypeScript with strict checks, keeping the files already in the repository.
- Set up the folders and the theme file, with light and dark colors that follow the phone.
- Set up automated tests and the `typecheck`, `lint` and `test` scripts that CI runs.
- Add the custom bottom bar: Home, Plan, Train, Progress and Profile, with Train larger and in the center.
- Give each tab a simple empty screen, with neutral colors until the main color is chosen.
- Add the English and Spanish translation files, with English as the default.
- Add the language selector to Profile.

## Not in this milestone

- Remembering the language after closing the app comes in milestone 2, with local storage.

## Review on the phone

1. Open the app and visit all five tabs.
2. Switch to Spanish in Profile, then visit the tabs again.
3. Switch the phone between light and dark, and see the app follow it.

## Done when

- [x] All five tabs open, and Train is larger and in the center.
- [x] Switching the language changes every visible text without restarting.
- [x] The app follows the phone's light or dark setting, and every tab is readable in both.
- [x] CI runs on the pull request, and types, lint and tests pass.

Then stop and wait for the review. Do not start the next milestone.
