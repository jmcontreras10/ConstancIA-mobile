# ConstancIA-mobile
ConstancIA: a mobile app to track your workouts, follow your plans and build a consistent training habit, one session at a time.

## What it does

- **Training:** follow a plan or do a free workout, and log every set.
- **Daily log:** body weight, sleep, calories, protein and steps.
- **Measurements and photos:** choose what to measure and compare progress over time.
- **Progress:** charts, records and consistency.

The first version will run entirely on the phone, with no login and no server, in English and Spanish.

## Built with

React Native, Expo and TypeScript, with SQLite for local storage.

## Run it

You need Node 22.13 or newer (CI uses 24) and the Expo Go app on your phone.

1. `npm install`
2. `npm start`
3. With the phone on the same Wi-Fi, scan the QR code: with the Camera app on iOS, or from Expo Go on Android.

`npm run typecheck`, `npm run lint` and `npm test` run the same checks as CI.

## Status

The specification is approved, and the app is being built one milestone at a time.

- [Specification](docs/SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Milestones](docs/milestones/README.md)

## Copyright

Copyright © 2026 Mateo Contreras. All rights reserved.
