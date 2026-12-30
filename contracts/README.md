# Contracts

What the app and the server agree on. **Status: proposed.** Nothing here is built yet except the shapes, the login check and the local setup. Every address answers `501 not_implemented`.

| File | What it says |
|---|---|
| [auth.md](auth.md) | Accounts, sessions and deleting an account |
| [sync.md](sync.md) | How data travels, and what happens with edits, deletions and conflicts |
| [catalog.md](catalog.md) | How the catalog of exercises is served and updated |
| [ai.md](ai.md) | What the AI does, what it receives, its limits and its evals |
| [openapi.json](openapi.json) | Every endpoint and its models. Written from the code with `./dev contracts` |
| [documents/](documents) | Examples of valid and invalid documents. The app and the server run the same ones |

The plan to build them is in [docs/platform/PLAN.md](../docs/platform/PLAN.md).

## Rules for all of them

- **The phone comes first.** Everything the app does today works with no account, no server and no connection. A failed request never blocks a screen or loses something already saved.
- **Address:** everything is under `/v1`, except `/health`. The app reads the server's address from `EXPO_PUBLIC_API_URL`. Without it, the app works only on the phone and hides what needs a server.
- **Format:** JSON in camelCase. A field that is not in the contract is refused.
- **Session:** `Authorization: Bearer <token>`. The server takes the account from the session, never from the body.
- **Errors:** always `{ "error": { "code", "message" } }`. The app chooses its text by the code, from its translation files. The message is for developers, and never repeats what was sent.
- **Logs:** no passwords, tokens, emails or documents.
- **Same rules on both sides:** Zod in the app and Pydantic in the server describe the same documents. A change to one changes the other and the examples, in the same pull request.

## Endpoints

| Endpoint | Session | For |
|---|---|---|
| `POST /v1/accounts` | No | Create an account and log in |
| `POST /v1/sessions` | No | Log in |
| `DELETE /v1/sessions/current` | Yes | Log out |
| `GET /v1/account` | Yes | See the account |
| `POST /v1/account/password` | Yes | Change the password |
| `POST /v1/account/deletion` | Yes | Delete the account and its data |
| `GET /v1/sync/changes` | Yes | Receive changes, or restore everything |
| `POST /v1/sync/changes` | Yes | Send changes |
| `GET /v1/catalog` | No | The catalog of exercises |
| `POST /v1/ai/exercise-alternatives` | Yes | Replace an exercise |
| `POST /v1/ai/coaching` | Yes | Analysis and suggestions |
| `GET /v1/ai/usage` | Yes | What was used today |

## Error codes

| Code | Status | Meaning |
|---|---|---|
| `invalid_request` | 422 | The request does not follow the contract |
| `unauthorized` | 401 | There is no session, or it ended |
| `wrong_credentials` | 401 | The email or the password is wrong, without saying which |
| `email_taken` | 409 | That email already has an account |
| `too_many_attempts` | 429 | Too many failed logins. `Retry-After` has the seconds to wait |
| `app_outdated` | 426 | The app must be updated before it can sync |
| `cursor_invalid` | 409 | The cursor is not from this server. The app starts again from 0 |
| `not_found` | 404 | There is nothing at this address |
| `not_implemented` | 501 | Not built yet |
| `server_error` | 500 | Something failed on the server |

A screen can also get `offline`, which the app sets when there was no answer.
