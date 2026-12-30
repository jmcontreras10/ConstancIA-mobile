# ConstancIA architecture

How ConstancIA is built. `SPEC.md` says what it does.

The repository has two parts. Sections 1 to 6 are about the app, and their paths start in `apps/mobile`. Section 8 is about the server.

```
apps/mobile/   the app
apps/api/      the server
contracts/     what both agree on
docs/          this documentation
dev            starts the server and checks everything
```

Decided on December 24, 2026, except where marked **pending**. A pending choice is not made in code: it is asked first, then written here.

## Base stack

| Tool | Used for |
|---|---|
| Expo SDK 58, with React Native | The base of the app. Move to SDK 59 once it is stable |
| TypeScript, strict | Finding type errors before opening the app |
| Expo Router | Navigation between screens |
| react-native-gesture-handler, react-native-reanimated and react-native-worklets | What the side panel of Expo Router needs for its gestures and animation. Use the versions of the Expo SDK, which are the ones in Expo Go |
| expo-sqlite | Local storage |
| Zod | Validating documents, with their types taken from the same definition |
| i18next, with react-i18next | English and Spanish, and updating the screens when the language changes |
| expo-crypto | UUIDs |
| expo-image-picker | Taking a photo or choosing one from the gallery |
| expo-file-system | Keeping the photos as files inside the app |
| @react-native-community/datetimepicker | The phone's own date picker |
| Ionicons, from @expo/vector-icons | Icons |
| react-native-gifted-charts | The charts in Progress. It needs react-native-svg and expo-linear-gradient. Stay on version 1.4.81: 1.4.82 and 1.4.83 need `tslib` and do not install it |
| Jest and Testing Library, with jest-expo | Tests |
| ESLint and Prettier, with eslint-config-expo | Code quality and format |
| npm | Installing packages |
| GitHub Actions | CI on every pull request |

Expo Router, the icons and the test tools also need a few companion packages, such as react-native-screens and react-native-safe-area-context. `react-dom` is only there to keep its version equal to React's: the app has no web version.

ESLint stays on version 9 until the plugins in eslint-config-expo support version 10.

## 1. Layers

The app has four light layers. Each one uses only the layers below it.

```mermaid
flowchart TD
  A[Screen + hook] --> B[Business functions]
  A --> C[Repositories]
  B --> D[Types]
  C --> D
  C --> E[(SQLite)]
```

| Layer | What it does | Like in Spring Boot | Example |
|---|---|---|---|
| Screen + hook | Shows data and reacts to the user. The hook connects the screen to the layers below | Controller | `useTodayLog()` |
| Business functions | Calculations and rules, as plain functions without React or SQLite | Service | `totalLoad(workout)` |
| Repositories | The only code that reads and writes SQLite. One per collection | Repository | `workoutsRepo.save()` |
| Types | The shape of each document | Entity | `Workout`, `Quantity` |

**Why.** Queries live in one place, calculations can be tested without a phone, and a storage change barely touches the screens.

**What it means in practice**

- A screen never contains SQL and never imports SQLite.
- Business functions receive data and return results. They do not load anything themselves.
- Each document has one Zod schema. Its TypeScript type is inferred from the schema, never written separately.
- A repository validates each document with its schema before saving it.
- Screens learn that data changed from SQLite's change notice: when a table changes, the hooks that show it read again.
- The database has a version. Each change to the shape of the data is a new step in `migrations.ts`, and every phone runs the ones it is missing. A published step is never edited.
- Only one workout can be in progress, only one plan can be active, and only one can be next. Indexes in the database make sure of it, not only the screens.
- A scheduled plan becomes active when the app opens on its day, or at midnight if it was open. The one that was active closes in the same step, as finished the day before.
- Progress photos are kept only inside the app, in its documents folder. Only `photosRepo` moves or deletes those files. The full path is built each time, because it can change when the app is updated.
- The starter exercises are data, not app text, so they live in `catalog.json` and not in the translation files. `catalogRepo.update()` receives a newer catalog. Nothing calls it yet: it is where a future server connects.
- The layers stay light: no extra classes or interfaces unless something needs them.

## 2. Folders

Code is grouped by feature, so each milestone touches mostly one folder.

```
src/
  features/
    home/        screens, hooks and logic used only by Home
    plan/
    train/
    progress/
  shared/        repositories, types, theme, translations and common components
```

- Onboarding and Profile follow the same rule, each with its own folder in `features/`.
- Code starts in the feature that uses it. It moves to `shared/` when a second feature needs it.
- A feature does not import from another feature.
- Repositories and document types always live in `shared/`, because several features read the same data.

## 3. Interface

- **Bottom bar:** a custom one, with Train larger and in the center. Every tab shows an icon and its name.
- **Styles:** React Native's `StyleSheet`, with a theme file for colors, spacing and text sizes. Screens take these values from the theme and never write a color directly.
- **Character:** sober. Plain surfaces, plenty of space, and color only for what matters.
- **Color:** the Midnight palette, plain grays with a very dark blue as the main color: `#172554` in light and `#A9C1F5` in dark. Green only means "logged", or already added in the exercise picker, and red only means an error.
- **Saving in Profile:** the written fields share one Save button, which appears when something changed. The language and the preferred units are saved when tapped.
- **Exercises:** they have no section. The picker lives in `shared/exercises/`, and Train and Plan open it. Progress does too, only to choose between the ones already done.
- **Supersets:** what Train and Plan share, such as choosing, grouping and showing the exercises, lives in `shared/supersets/`. Logging them belongs to Train.
- **Suggested values:** shown in gray inside the empty box, and accepted by saving. The first case is a new set, which suggests the last weight and reps.
- **Drawers:** the ones that come from the bottom are the phone's own sheet (`formSheet`). The list of the workout is the side `Drawer` of Expo Router. Both open and close like in any other app.
- **Keyboards:** on iOS, numbers use the phone's keyboard of numbers and signs, because the number pads have no key to close them. A tall box keeps the return key for new lines and has a Done button in a solid bar above the keyboard. That bar is React Native's `InputAccessoryView`, which is deprecated: check it before each Expo SDK upgrade.
- **Charts:** only `features/progress/Chart.tsx` uses the chart library. The dates below a chart and what happens when it is tapped are ours, so a tap finds the nearest entry even when the bars are very thin.
- **Light and dark:** both exist from the first milestone and follow the phone's setting. Every screen is reviewed in both.
- **Spanish:** the app speaks to the user as "tú".
- **App icon:** a placeholder for now.

## 4. Running it on a phone

- **App ID:** `fit.constancia.app`, on both iOS and Android. It cannot change once the app is published in a store.
- **Links:** they start with `constancia://`.
- **Devices:** phones only, in portrait.
- **Platforms:** each milestone is checked on iOS first. Android is checked later.
- **Development:** Expo Go, which opens the app without installing it.
- **Everyday use on iOS:** the app installed from TestFlight, which works without the development server. Only internal testers, so there is no Apple review. Each build can be used for 90 days.
- **Everyday use on Android:** Expo Go for now. How to install it is still pending.
- **Test data does not move.** What was logged in Expo Go does not pass to the installed app.
- Each milestone is still reviewed in Expo Go, so use only libraries that work in it.

**A new version for TestFlight.** Expo builds the app on its servers, keeps the signing files and sends the build to Apple. It needs an Expo account and a paid Apple Developer account. From `apps/mobile`, in an updated `main`:

```bash
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

- `eas.json` has the configuration. Expo raises the build number by itself. The visible version is `version` in `app.json`.
- The app declares that it uses no encryption of its own, which Apple asks for in every build. Review it if that changes, for example when there is a server.
- Never commit signing files, Apple keys or an account name.

## 5. Tests

- **Calculations:** averages, trend, units, total load, records and goals. Every example with numbers in the spec becomes a test.
- **Main flows:** such as saving a weight or finishing a workout.
- **End-to-end tests** on a simulator are not included for now.

## 6. Delivery

- Each milestone has its own branch and one pull request into `main`.
- The reviewer tries it on the phone, reviews the pull request and merges it. Nobody else merges.
- **CI:** GitHub Actions checks types, lint and tests on every pull request. The configuration is in `.github/workflows/ci.yml`. It deploys nothing: a TestFlight build is started by hand. See section 4.
- CI only reads the code and uses no private values. It needs three scripts in `package.json`: `typecheck`, `lint` and `test`. Milestone 1 creates them.

## 7. Pending

| Choice | Blocks |
|---|---|
| The proposed contracts, in `contracts/` | Phase 2 of [the platform plan](platform/PLAN.md) |
| Recovering a forgotten password, which needs a service that sends email | Publishing the accounts |
| Where the server and its database run, with HTTPS and backups | Using the server outside this computer |

A new choice goes here, with what it blocks, until it is settled.

## 8. Server

Decided on December 30, 2026.

| Tool | Used for |
|---|---|
| Python 3.13 and FastAPI | The API, with its documentation written from the code |
| Pydantic | Validating what arrives, with the same rules as the Zod schemas of the app |
| MongoDB 8, with PyMongo | Storage, with the documents in the same shape as in the app |
| uv | Installing packages, with exact versions in `uv.lock` |
| pytest, Ruff and mypy | Tests, format and types |
| Docker | Running the server and the database with nothing else to install |

- **Folders:** by area in `apps/api/app`: `accounts`, `sync`, `catalog` and `ai`. `core` has the connection, the session check and the errors. `documents` has the shape of each document. An area does not import from another, except for the models of the catalog, which `ai` reads.
- **Transactions:** MongoDB runs as a replica set of one, because only a replica set has transactions.
- **Tests use a real MongoDB,** with a new database for each test.
- **Settings** come from the environment. The local ones need no private value.
- **The local server listens only to this computer.** `API_BIND=0.0.0.0 ./dev up` opens it to a phone on the same Wi-Fi.
