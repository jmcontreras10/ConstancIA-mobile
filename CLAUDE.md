# ConstancIA

A mobile app for tracking gym progress, in `apps/mobile`, and its server, in `apps/api`. The app works fully on the phone. The account and everything that needs the server are optional.

## Start here

- `docs/SPEC.md` is the approved specification and the source of truth. Read the sections a milestone names before building it.
- `docs/milestones/README.md` lists the 15 milestones, in order, with their status. Each one has its own file.
- `docs/ARCHITECTURE.md` has the technical decisions. Section 7 lists the pending ones and the milestone each one blocks. Do not settle them on your own: ask, then write the answer there.
- `docs/platform/PLAN.md` has the phases of the server work, and `contracts/` what the app and the server agree on.
- If the code needs to differ from the spec, agree on the change and update the spec first.

## One milestone at a time

1. Work only on the first milestone that is not approved, in its own branch. If something it needs is still pending, ask before building. Build what its file lists and nothing from later ones.
2. Finish with something that works and can be seen on the phone. Check every "done when" item, and report any that fails or could not be checked.
3. Set its status to In review, open one pull request into `main`, say how to open the app and what to try, and **stop**.
4. Wait for the user's review. Passing tests or CI is not approval. Never merge the pull request: the user does it, and that approves the milestone. Only then start the next one.

## The platform phases

The server work follows `docs/platform/PLAN.md` instead of the milestones, and does not wait for milestone 15. The user approves each phase before the next one starts. Each piece has one pull request, with steps to test it by hand, and only the user merges. Contracts change only through the lead agent, on both sides at once.

## Stack

React Native with Expo SDK 58, strict TypeScript, Expo Router, SQLite, Zod, i18next, Jest, ESLint and Prettier. The full list is in `docs/ARCHITECTURE.md`. Ask before adding a library that is not there.

The server uses FastAPI, MongoDB and Docker. See `docs/platform/ARCHITECTURE.md`, which also lists the pending choices of the server.

`./dev` starts the server and runs every check of both parts, the same ones as CI. Run it before opening a pull request.

## Decisions to respect

Section numbers refer to `docs/SPEC.md`, and the paths of the app start in `apps/mobile`.

- **Layers:** screen + hook, business functions, repositories, types. Only repositories touch SQLite. Calculations are plain functions without React.
- **Folders:** by feature in `src/features/`, with common code in `src/shared/`. A feature does not import from another.
- **Styles:** `StyleSheet` with the theme file, in light and dark. Never write a color directly in a screen.
- **Tests:** cover the calculations and the main flows.
- **Storage (9):** one SQLite table per collection, holding JSON documents. Validate each document with its Zod schema before saving it, and infer its type from that schema.
- **References (9.4):** workouts store `planId`, `sessionId` and `exerciseId`, not copies. Plans and exercises are never deleted.
- **Calculated values (9.4):** averages, records, total load and duration are never stored.
- **Dates (9.4):** days are `YYYY-MM-DD` in local time. `startedAt` and `finishedAt` are UTC.
- **Units (10):** every weight and length uses the shared `Quantity` type. Store the number and unit exactly as entered, and convert only for calculations and display. Weight and length units are independent, so there is no metric or imperial mode.
- **Per side (7.2):** it is only a label. Never double the weight.
- **Plans (12.2):** a plan is locked once it starts. Changing it closes it and opens a new one. Only one plan is active at a time.
- **Languages (11):** English is the default and Spanish is available. All app text comes from translation files, never written directly in a screen.
- **Persistence (9.5):** save when the user confirms, and save each set as it is logged. Everything works in airplane mode.

## This repository is public

- Never write personal details in it: names, emails, accounts, local paths, or which computer or phone someone uses. The copyright line in the README is the only exception.
- Never commit private values, signing files, `.env` files, or real personal data such as weights and photos. Use invented data in tests, examples and screenshots.
- The same applies to commit messages, branch names and pull requests.
- Before opening a pull request, read the whole diff with this in mind. If something private was committed, stop and tell the user before pushing.

## Conventions

- Prefer reusable components and functions over repeated code. The exercise picker (6.3) and the `Quantity` input (10.1) are each built once.
- Write the documentation in English, in plain words.
- The repository has no open source license. Keep the copyright notice in the README, and do not add a license.
