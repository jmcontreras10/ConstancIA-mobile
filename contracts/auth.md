# Accounts

An account is optional. It exists to keep a copy of the data and to use the AI.

## Logging in

- **Email and password.** The email is kept in lowercase. A new password has 10 to 128 characters, with no other rules.
- The server stores only an Argon2id hash of the password.
- Logging in with an email that does not exist takes as long as with a wrong password, and answers the same.
- After 10 failed logins for an email, or 30 from an address, in 15 minutes, the answer is `too_many_attempts`.

## Sessions

- The token is 32 random bytes. The server stores only its SHA-256 hash, so a copy of the database opens no account.
- A session ends after 90 days without use. Using it extends it, at most once a day.
- The app keeps the token in the phone's secure storage, never in SQLite. On iOS that storage outlives the app, so a token found with an empty database is deleted.
- **Collections:** `accounts` has `_id`, `email` (unique), `passwordHash`, `createdAt` and `seq`. `sessions` has `_id` (the hash), `accountId`, `createdAt` and `expiresAt`, which also deletes it.

`get_current_session` in `apps/api/app/core/auth.py` is already built. Every area uses it.

## On the phone

| Action | The data on the phone | The data on the server |
|---|---|---|
| Create an account | Stays, and is sent | Starts as a copy of the phone |
| Log in with nothing on the phone | Is restored, and onboarding is skipped | Stays |
| Log in with data not linked to any account | Is merged. See [sync.md](sync.md) | Is merged |
| Log in to another account | The app asks first: replace it, or go back. Two accounts are never merged | Stays |
| Log out | Stays, and is still linked to that account | Stays |
| The session ends | Stays. The app asks to log in again, and works as always | Stays |
| Delete the account | Stays, and is no longer linked | Is deleted |

Before replacing data that was not sent yet, the app says that it will be lost.

## Deleting the account

It asks for the password again. In one transaction, it deletes the account, its sessions, documents, deletion marks and AI usage. It cannot be undone. The total AI spending of the day stays, because it names nobody.

Any new collection with an `accountId` must be added to this deletion. A test looks for the account in every collection of the database.
