# Sync

The phone saves in SQLite first, as always. Then it sends what changed and receives what changed elsewhere. Restoring on a new phone is the same as receiving everything from 0.

## What travels

`profile`, `exercises`, `plans`, `dailyLogs`, `measurements` and `workouts`, each document as the app stores it.

- **A workout in progress stays on the phone** until it is finished. So two phones never fight over it, but it is not on a new phone.
- **The catalog** has its own way: [catalog.md](catalog.md).
- **Progress photos stay on the phone,** neither the files nor their documents. The app says so before logging in and after restoring.

## Order

- Each account has a counter, `seq`. Every saved change takes the next number, in the same transaction that saves the document. So a phone that has received up to 40 never misses a change with a lower number.
- **Receiving:** `GET /v1/sync/changes?after=<cursor>`, until `hasMore` is false. Each document comes once, in its latest version. The app applies all the pages in one SQLite transaction, because a workout can arrive before the exercise it points to. Only then does it store the cursor.
- **Sending:** `POST /v1/sync/changes`, up to 100 changes, processed in order and saved in one transaction. The order is profile, exercises, plans (the ones being closed first), daily logs, measurements and workouts.
- A sync first receives, then merges, then sends. If something conflicts, it starts again.
- **When:** on opening the app, on coming back to it, a few seconds after saving, and from a button. After a failure it waits longer each time, from 5 seconds to 5 minutes.

## What the phone keeps

For each document: the last `seq` it saw, whether it has something to send, when it was edited, and the version it had before that edit. A change is marked in the same transaction that saves the document, so closing the app never loses it. What arrives from the server is not marked as a change.

## What the server answers to each change

| Result | When | What the phone does |
|---|---|---|
| `applied` | `baseSeq` is the current version, or the content is already the same | Stores the new `seq` |
| `conflict` | Someone changed it since, or another document has its place | Merges with `current` and sends the result |
| `rejected` | It will never be valid | Keeps it on the phone, stops sending it, and shows that it is not saved in the account |

Sending the same change twice is safe: the second time the content is already the same.

**One in each place.** The server allows one `profile`, one `dailyLogs` and one `measurements` per date, one active plan, and one plan that is a draft or scheduled. If another document has that place, the result is `conflict` with that one, whose id is different.

**Rejected** has three reasons: `invalid_document`; `cannot_delete`, for a profile, an exercise or a plan that started; and `plan_locked`, for a change to a plan that started other than closing it.

## Merging

It happens on the phone, with plain functions. "Before" is the version both sides started from.

| Document | Rule |
|---|---|
| `dailyLogs`, `measurements`, `profile`, `exercises` | Value by value. If only one side changed a value since before, it stays. If both did, or there is no "before", the latest edit wins. A value only one side has stays. Calories and protein are separate values, and so is each measurement with its side |
| `workouts` | The latest edit wins, whole |
| The same plan | The most advanced one wins: closed, then active, then scheduled or draft. If both are at the same point, the latest edit wins |
| Two active plans | The one that starts later stays active. The other finishes the day before, or on its own first day if that is earlier. If they start the same day, the one on the server stays |
| Two next plans | The latest edit stays and the other is deleted. The app says which one |

- **Different ids, same place** (`profile`, `dailyLogs`, `measurements`): the result keeps the id of the server. Nothing points to these ids.
- **A deletion against an edit:** the edit wins, so nothing is lost by accident. The deletion can be repeated.
- **The latest edit** is the one with the later `editedAt`, the phone's clock in UTC. The server changes a time in the future to its own. A phone with a slow clock can lose a tie, and that is accepted.

## Deletions

A deleted document stays on the server as a mark with its id, `seq` and no content. The marks are kept while the account exists, so a phone that was off for a year still finds out. A mark does not take a place: that day can be logged again with another id.

## Storage

`documents` has `_id` (`accountId:collection:id`), `accountId`, `collection`, `id`, `seq`, `editedAt`, `doc` (null if deleted) and `place`, such as `date:2026-12-01` or `active`. Unique: `accountId + collection + place`, when there is a place. Also indexed by `accountId + seq`.

## Versions

`documentsVersion` is the shape of the documents, now 1. If a phone sends a lower one than the server needs, the answer is `app_outdated`: sync stops, the app asks to update, and everything else works.
