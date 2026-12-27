# Delivery ledger

Independent case study by Harshad Agrawal. Last full local verification on 27 December 2026. The project root is the working Git repository (`Harshad2321/procurement-process-analysis-optimization`, kept **public** per owner confirmation).

## Final verification on 27 December 2026

The original checkout and public GitHub main branch both contained `cb26e26` before the final documentation pass. The additional working folder had no Git metadata. File comparison preserved its request validation, readiness checks, portable runner, tests and reviewer instructions. The checked-in exhibits use the rebuilt snapshot. The second folder was left intact.

- Ran `python scripts/review.py verify --replay --browser` in the isolated Python 3.12 environment against the rebuilt mart. Exit code 0. The source audit, 11 replay measures, 17 tests, Node finance checks and Edge journeys passed. Reviewed desktop and mobile renders of all 13 workspaces. CSV tests parsed the exported files and checked selection context, ledger IDs and scenario rows.
- A clean Windows installation originally failed to serialize trace timestamps. The API now formats UTC directly. The mobile finance tables originally widened the page. They now scroll inside their containers. Regression checks covered trace retrieval, both workload assumptions, a 390 px viewport and retry after an interrupted request.
- Rebuilt the image and checked the restricted container on loopback. Docker reported healthy, read-only and user 65534:65534. Liveness, readiness, summary, workload, item trace and UI script all returned HTTP 200. Stopped the temporary container. The native loopback dashboard returned HTTP 200 and the expected readiness totals.
- Ruff and Python compilation passed. The [reviewer runbook](docs/Reviewer-runbook.md) covers startup, troubleshooting and recovery. The full rebuild reused the checksum-verified archive. This final run did not test a fresh network download or a hosted Linux workflow.

## Implemented

- Reviewed the original challenge, official record, source semantics and prior analysis. Verified the pinned compressed archive (SHA-256) and expanded XES (MD5) against the catalog. Kept raw source data, staging, virtual environment, Node packages and local logs outside Git.
- Loaded all 251,734 traces and 1,595,923 events. Built the DuckDB model, process variants, transition analysis, rule screens, repeated-invoice segmentation, concentration, window sensitivity and document-clustered comparisons.
- Added an independent XML source audit (`tests/source_audit.py`), simultaneous-edit workload grouping (`scripts/workload.sql`, `/api/workload`), UTC timestamp handling on trace responses, bounded request/health probes (`/healthz`, `/readyz`), portable orchestration (`scripts/review.py`), `docs/Reviewer-runbook.md` and mobile layout fixes for financial tables.
- Delivered 13 local workspaces, an interactive financial model, screenshots, two editable BPMN route diagrams, a steering report, implementation and operating guidance, data and KPI definitions, and portfolio/interview materials.
- Produced a 19-slide editable presentation with speaker notes and three native chart workbooks, plus a five-sheet formula workbook including grouped-edit sensitivity and payback (`Summary` rows 30–32, `Forecast`). Files and reproducibility instructions are linked from README.
- Pushed reviewed changes to the existing public GitHub repository (`main`). Provided a hardened non-root, read-only Docker build and a manually dispatched CI workflow definition (`.github/workflows/verify.yml`). No automatic hosted runs, paid deployment or client rollout.

## Verified on this workstation

|Evidence|Result|
|---|---|
|Full rebuild|Reference 30.21 s extraction plus 5.30 s SQL. Latest repeat 21.63 s plus 4.35 s. Same SHA-256 (`af63bc687fc4152f2123b05c3af7772b37ef3fce2d3f67f812666c9e356baae7`), 251,734 items, 1,595,923 events and 160,706,560-byte mart. See `reports/reference-build.json` and `reports/benchmark.json`.|
|Independent XML source audit|`tests/source_audit.py` matched 251,734 items, 76,349 documents, 1,595,923 events, 11,973 variants, 233,463 ties and 23,383 `(doc, ts, usr, activity)` edit groups directly against `data/source.xes`. See `reports/source-audit.json`.|
|Independent event replay|`tests/reconcile.py` (Python, no SQL transformation reuse) matched all 11 measures in `reports/replay.json`, including 76.97-day cycle median, 84,176 misses, 679 sequence flags and 214 value gaps.|
|Unit, integration, API and Office structure|17 tests passed under `unittest` in 1.834 s, covering invalid/duplicate parameters, empty cohorts, `/healthz`, `/readyz`, `/api/workload`, UTC trace timestamps, episode boundaries and Office structure.|
|Financial validation|`node tests/finance.js` passed scenario, zero, break-even and timing checks. Cross-check of edit-level vs grouped workloads confirmed expected NPV −€18,096.39 (25% conversion) / +€826.42 (50%, payback year 4) vs grouped −€23,574.69 / −€10,130.19 (no payback). Trading products pilot: 7,633 edits (184.72 hrs, €1,616.29 gross cash/yr at 25%) vs 4,434 groups (107.30 hrs, €938.90/yr).|
|Excel desktop|`scripts/office-check.ps1` read-only full recalculation reproduced Conservative −€53,219.23 (grouped −€53,219.23, `Beyond term`), Expected −€18,096.39 (grouped −€23,574.69, `Beyond term`) and Optimistic +€255,788.66 (grouped +€173,058.98, payback `1`). Forecast reconciliation check passed within 0.0001.|
|PowerPoint desktop|`scripts/office-check.ps1` opened `reports/Steering-committee.pptx` read-only and exported all 19 slides (`data/page1.png`–`page19.png`) with zero `BoundHeight` text-overflow warnings. No live chart edit or master propagation trial.|
|Edge smoke|`tests/browser.py` passed across all 13 workspaces (0–12), including desktop and 390 px mobile layout, CSV downloads and request-failure recovery.|
|Docker read-only smoke|Ran `procurement-review:local` with `--read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /tmp --memory 2g --cpus 2` as `uid=65534(nobody)`. `/healthz` returned `alive`, `/readyz` returned `ready` (`251734` items, `1595923` events), `/api/summary` returned `84176` misses / `214` gaps / `679` flags / `32911` touches, and `/api/workload` returned `23383` signatures / `12434` shared.|
|Performance|Ten cache-cleared trials per query on a single host (`reports/latency.json`): summary median 56.1 ms, workload median 29.1 ms, vendor group median 29.4 ms, variant group median 51.9 ms, full graph edges median 142.4 ms (max 184.3 ms), missed cases median 28.4 ms, single trace median 1.5 ms. Warm OS cache possible.|
|Static checks|`ruff check .` passed (`All checks passed!`) and `py_compile` passed across `app/`, `scripts/` and `tests/`. BPMN diagrams are descriptive, not engine-certified.|

## Decisions and remaining work

- Repository visibility remains **public** as explicitly authorized. The fixed public source supports complete rebuilds starting from `README.md`. The app is read-only and intended for local use; custom UI and Excel cover analytical and scenario tasks without duplicating them in a PBIX. No prediction model was trained because a defensible late-payment target is absent.
- Simultaneous edits sharing `(doc, ts, usr, activity)` materially affect the economics: 12,434 of 32,911 qualifying 2018 user edits occur in multi-line groups (max 159 lines). Treating each group as one action lowers modeled volume to 23,383 (and Trading products from 7,633 to 4,434), pushing the 50% cash-conversion expected case from +€826 to −€10,130. Time real buyer actions before pricing any pilot.
- Remote GitHub Actions CI remains manual-only (`workflow_dispatch`) and unexecuted. No paid cloud infrastructure or public deployment is configured.
- For a new source version, review activity semantics, identifiers, censoring, route flags and amount logic. Update the checksum and regression fixtures deliberately, regenerate exhibits and review all editorial claims before distribution.
- Future pilot work requires authorized current data, edit reasons, linked invoices and reversal IDs, contractual payment terms and actual costs. Business UAT, stakeholder authorization, live adoption and realized benefits have not occurred. See `docs/Operating-guide.md` and `docs/Reviewer-runbook.md`.

## Review conclusions

|Review perspective|Decision and evidence|
|---|---|
|Management consultant|Separate terms review, amendment prevention and control checks. Each has a different owner, denominator and decision.|
|Engagement partner|Ask for discovery and a costed trial. Require a decision on funding after the trial.|
|Procurement specialist|Check receipt postings and reversal links before applying a rule. Sample both flagged and unflagged transactions.|
|CFO|Challenge whether time saved removes a budgeted expense. Grouping raises modeled break-even conversion from 48.9% to 68.8%.|
|Software engineer|Retain one read-only service. Bound requests and readers, test health and keep the demo on loopback.|
|Data engineer|Verify the raw XML independently of the landing parser and preserve ties and source positions.|
|Business analyst|Link six objectives to requirements, accountable owners and nine proposed acceptance scenarios. ERP overrides remain a design proposal.|
|QA engineer|Reproduce failures on a clean environment, then test recovery, exports and mobile navigation in a browser.|
|Recruiter|Lead with a four-minute decision demonstration. Separate tested deliverables from projected benefits and employment.|


**Partner.** The expected case does not support capital approval, and the grouped-workload test reinforces starting with low-cost discovery rather than purchasing automation. Lead with what could change that decision.

**Technical reviewer.** Both independent XML auditing (`tests/source_audit.py`) and independent Python replay (`tests/reconcile.py`) now pass against the source release. Repeated event rows, tied timestamps and order-level dependence remain covered by explicit checks.

**Procurement manager.** Changes may reflect valid demand revisions or bulk updates across many lines. Time a sample of single-line and bulk actions in the pilot category before finalizing effort estimates.

**Enterprise owner.** Do not enforce alerts until source records and tolerances are available. Add authenticated TLS access, rate limiting, operational monitoring, retention rules and recovery tests before any internal deployment.
