# Server architecture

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

## Pending

| Choice | Blocks |
|---|---|
| The proposed contracts, in `contracts/` | Phase 2 of [the platform plan](PLAN.md) |
| Recovering a forgotten password, which needs a service that sends email | Publishing the accounts |
| Where the server and its database run, with HTTPS and backups | Using the server outside this computer |

A new choice goes here, with what it blocks, until it is settled.
