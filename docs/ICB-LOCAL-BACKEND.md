# ICB runs entirely on this PC (2026-12-22)

The AWS service was retired on 2026-12-20. ICB now runs the same backend code on this PC with a
built-in database (PostgreSQL compiled to WebAssembly, "PGlite") that stores its files in
`data/icb-db`. There is nothing to install besides Node.js, and nothing leaves the PC.

```text
Meld / browser -> local ICB server 127.0.0.1:8790 -> local backend 127.0.0.1:8795 -> data/icb-db
```

## Everyday use

- `start-icb-clean.bat` starts the backend, then ICB. The first start installs a few packages
  (`npm ci` in `cloud-server/`, internet needed once) and asks you to choose an ICB sign-in name and
  password. Sign in on the page that opens; the session is remembered for 14 days.
- `stop-icb-clean.bat` stops ICB and asks the backend to close the database cleanly.
- Back up by copying `data/icb-db` while ICB is stopped. Never commit it; `data/` is ignored.
- Forgot the password: with ICB stopped run `node cloud-server/tools/local-setup.js --rotate`.

## How it works

- `ICB_LOCAL_DB=pglite` selects `cloud-server/src/activity/local-db.js`. It gives the backend one
  database connection with exclusive turns, and returns results in the shape the AWS driver did.
  The tables come from the repo's own SQL (`database/`), built by `tools/local-setup.js`.
- The backend listens on 127.0.0.1:8795 only. The local server may use plain http for loopback
  addresses only; everything else still needs https.
- Tracker definitions are read straight from `local-server/config/`, so a new card or `valueBox`
  needs only a restart, not a cloud release.

## Limits

- Old tracker counts, giveaway data and settings that lived only in AWS are gone unless a copy
  exists on this PC. Set start numbers again on the Tracker Command Center.
- The scheduled worker is not run locally: no Steam achievement syncing and no automatic giveaway
  recovery snapshots.
- One program at a time may open `data/icb-db`; do not run setup while ICB is running.
