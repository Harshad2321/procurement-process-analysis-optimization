# Reviewer runbook

This is an independent, read-only case study, built from the fixed BPI Challenge 2019 release. It is suitable for local demonstration and controlled technical evaluation. It has not been accepted by a client or deployed to a live procurement environment.

## Quick start

From a fresh clone, install Python 3.12, Node 22+ (for finance regression tests), and the Python dependencies in an isolated virtual environment. The source download is public. The build checks the release checksum before processing it.

```sh
python -m pip install -r requirements.txt
python scripts/review.py prepare
python scripts/review.py verify --replay
python scripts/review.py serve
```

Open http://127.0.0.1:8079. A prepared copy with data/mart.db can skip preparation. To test all 13 workspaces, install Playwright, ensure Edge or Chromium is available, then run python scripts/review.py verify --browser.

## Reviewer walkthrough

| Time | Show | Evidence and question |
|---|---|---|
| 0–1 min | Executive overview | 251,734 order items and 1,595,923 events. Explain the fixed 90-day follow-up cohort. |
| 1–2 min | Process explorer and variants | 11,973 paths. Compare matching routes and inspect a transition. |
| 2–3 min | Rework, controls and reconciliation | Open one transaction. Describe why flags require review and cannot prove a loss. |
| 3–4 min | Business case | Compare illustrative 25% and 50% cash conversions. Explain capacity versus removable spend. |
| 4–5 min | Roadmap and data quality | Present the controlled pilot, its dependencies and evidence required for a rollout. |

The [final consulting report](../reports/Final-report.md), [steering deck](../reports/Steering-committee.pptx) and [financial workbook](../reports/Business-case.xlsx) can be reviewed without the running application.

## Health and operational checks

| Check | Expected |
|---|---|
| GET /healthz | HTTP 200 and status alive |
| GET /readyz | HTTP 200, status ready, 251734 items and 1595923 events |
| GET /api/summary | 84176 misses, 214 value flags, 679 sequence flags |
| GET /api/workload | 23,383 groups and 12,434 edits in groups spanning multiple lines |
| Invalid or duplicate query parameter | HTTP 400, JSON error |
| Unknown endpoint | HTTP 404, JSON error |

Docker uses a non-root user and checks readiness every 30 seconds. Keep its port mapped to loopback for a demonstration. To use a different mart path set PROCUREMENT_MART before starting the Python server.

```sh
docker build -t procurement-review:local .
docker run --rm --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /tmp --memory 2g --cpus 2 -p 127.0.0.1:8079:8079 procurement-review:local
```

The service has no write API and does not accept arbitrary SQL. Query length, parameters and pagination are bounded. These controls do not provide authentication, rate limiting or transport encryption. A production deployment requires an authenticated TLS reverse proxy, workload controls, monitoring, authorization and approved data retention. Do not expose the development server directly to the internet.

## Troubleshooting and monitoring

- If the mirror is unavailable, place a verified copy of the original compressed archive at `data/log.gz` and retry preparation. Keep a mismatched download separate for diagnosis. Never bypass the digest check.
- On Windows a running reader may lock the database. Stop that instance before preparing. To change the port use `$env:PORT='8080'` in PowerShell or `PORT=8080 python scripts/review.py serve` on Linux.
- Check readiness after each restart. A 503 means the snapshot check failed. If even liveness is unavailable, inspect startup output, port and file permissions. Restore the last verified snapshot with the service stopped, restart, then compare the three API responses above. Readiness checks cardinality only. Replay is the release gate.
- For a supervised demo, review status codes on standard error. Request logs omit query strings. The server limits active handlers to eight, applies a 15-second socket timeout and caches 96 results. It has no persistent metrics store. For an internal pilot, assign operations to monitor failed probes, repeated 5xx responses, latency and memory, with access restricted to authorized staff.
- Replays require the CSV files and XES from preparation. The UI and container require only the mart. The manually dispatched workflow rebuilds, runs replays and Chromium, then checks a loopback Docker instance.

## Pilot approval criteria

Before committing funds, the sponsor should verify actual payment terms, linked invoice and reversal identifiers, processing times, and distinct buyer actions. Define a comparison cohort and specify the review capacity, tolerances, data owner, and budget that can actually be reduced. The scenario model must be refreshed using approved estimates, with measured pilot benefits and costs tracked separately. For a live rollout, obtain security and access review, stakeholder acceptance, rollback testing, and Finance sign-off.

The public historical log cannot prove supplier fault, contract lateness, fraud or the cash savings of any proposed intervention.
