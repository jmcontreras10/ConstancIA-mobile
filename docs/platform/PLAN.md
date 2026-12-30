# Platform plan

ConstancIA grows from an app that lives only on the phone to an app with an optional account, a catalog that updates, and AI. The app stays fully usable offline.

| Phase | What | Status |
|---|---|---|
| 1 | Monorepo, local server and contracts | In review |
| 2 | Three pieces, at the same time | Waiting for the approval of phase 1 |
| 3 | Integration | To do |

Milestone 15 of the app is separate and stays open. See [the milestones](../milestones/README.md).

## Phase 2

It starts once the contracts are approved and phase 1 is merged. The first change updates `docs/SPEC.md` with what was approved. Each piece has its own agent, worktree, branch and pull request into `main`.

| | A. Accounts and sync | B. Catalog | C. AI |
|---|---|---|---|
| Branch | `platform-accounts-sync` | `platform-catalog` | `platform-ai` |
| Contract | auth.md, sync.md | catalog.md | ai.md |
| Server | `app/accounts`, `app/sync` | `app/catalog` | `app/ai`, `evals` |
| App | `features/account`, `shared/sync`, `shared/repositories` except `catalogRepo`, `features/onboarding`, `features/profile` | `shared/exercises`, `catalogRepo`, `types/exercise.ts` | `features/coach`, `features/train` |
| Translations | `account` | `catalog` | `ai` |
| Local port | 8001 | 8002 | 8003 |

**Only the lead changes:** `contracts/`, `app/core`, `app/documents`, `app/main.py`, `src/shared/api`, `src/app/_layout.tsx`, the dependencies, CI and `dev`. An agent that needs a change there asks for it and goes on with something else.

**What they need from each other**

- C needs `movement` and `equipment`, which B adds. Until then, C uses a small catalog of its own in its tests.
- B and C need no login screen. They put a session in the test database.
- B and C each export a function that the lead calls from `_layout.tsx` or from a screen, so they do not edit the same files as A.

**Each piece is done when**

- **A:** a phone without data logs in and gets everything back. Two phones edited offline end up the same, for every row of the merge table. Deleting the account leaves nothing in any collection. Every existing flow works logged out and in airplane mode.
- **B:** a new version on the server reaches the app without updating it. The user's exercises are the same before and after, even with a repeated name. Without a connection, the app uses the catalog it has.
- **C:** every alternative exists in the catalog. Many requests at the same time never pass a limit. With no key, no budget or a failing AI, the rule answers. The evals compare the AI with the rule.

**Working rules**

- Before a pull request, `./dev` passes. After the same failure 3 times, the agent stops and asks.
- The pull request has the steps to test it by hand. Nobody but the reviewer merges.

## Phase 3

The branches are joined one at a time in a local branch: B, then A, then C. Every test runs after each one. A fix goes to the branch it belongs to, so each pull request stays complete. Then the reviewer merges them in that order.

## New libraries

| Library | Where | For |
|---|---|---|
| expo-secure-store | App | Keeping the session token |
| anthropic | Server | Calling the AI |

The server already uses FastAPI, Uvicorn, PyMongo, Pydantic Settings, argon2-cffi and email-validator, with pytest, HTTPX, Ruff and mypy to check it.
