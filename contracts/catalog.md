# Catalog

The starter exercises live in the server's database. The app still includes a copy, so it works with no connection from the first day.

- **Shape:** the one the app already uses, plus two fields that Alternatives needs. `movement` is one of a fixed list, such as `horizontal-push`. `equipment` lists everything the exercise needs, and is empty when it needs nothing. Both are in every exercise the server sends. In the app they are optional, because an older catalog may be saved.
- **Version:** a whole number that goes up with every change. Ids never change, and an exercise is never removed.
- **Reading:** `GET /v1/catalog`, without logging in. The app sends the version it has in `If-None-Match`, and gets `304` if it is the latest.
- **When:** on opening the app or coming back to it, at most once a day. If it fails, nothing is shown and it tries the next time.
- **Saving:** through `catalogRepo.update()`, which already refuses an invalid catalog and ignores one that is not newer.
- **The user's exercises** are in another collection and have UUIDs, which a catalog id can never be. An update never reads or writes them. If it brings a name the user already had, both stay.
- **Publishing:** a catalog is a file in `apps/api`, loaded into the database when the server starts if its version is higher. There is no endpoint to change it. The server refuses a file that removes an exercise.
- **Collection:** `catalog`, one document per version. The latest is served, and publishing one is a single write.

Version 2 adds `movement` and `equipment` to the 63 exercises of version 1. The copy inside the app moves to version 2 too, and a test checks that both are the same.
