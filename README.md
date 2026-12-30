# ConstancIA
ConstancIA: a mobile app to track your workouts, follow your plans and build a consistent training habit, one session at a time.

## What it does

- **Training:** follow a plan or do a free workout, and log every set.
- **Daily log:** body weight, sleep, calories, protein and steps.
- **Measurements and photos:** choose what to measure and compare progress over time.
- **Progress:** charts, records and consistency.

The app runs entirely on the phone, with no login and no server, in English and Spanish. An optional account, a catalog that updates and AI features are being designed. The app will stay fully usable offline.

## What is inside

| Folder | What | Built with |
|---|---|---|
| `apps/mobile` | The app | React Native, Expo and TypeScript, with SQLite |
| `apps/api` | The server | Python, FastAPI and MongoDB |
| `contracts` | What both agree on | OpenAPI and shared examples |

## Run the app

You need Node 22.13 or newer (CI uses 24) and the Expo Go app on your phone.

1. `cd apps/mobile`
2. `npm install`
3. `npm start`
4. With the phone on the same Wi-Fi, scan the QR code: with the Camera app on iOS, or from Expo Go on Android.

## Run the server and check everything

You need Docker running, and Node for the checks of the app.

```bash
./dev
```

It starts the API and its database, and runs the types, lint and tests of both parts. The API is at http://localhost:8000/docs. `./dev help` lists the rest, and `API_PORT=8001 ./dev` uses another port.

## Status

The specification is approved, and the app is being built one milestone at a time.

- [Specification](docs/SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Milestones](docs/milestones/README.md)
- [Platform plan](docs/platform/PLAN.md)
- [Contracts](contracts/README.md)

## Copyright

Copyright © 2026 Mateo Contreras. All rights reserved.
