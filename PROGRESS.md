# Delivery ledger

Independent case study by Harshad Agrawal. Last full local review on 26 December 2026. The project root is the working Git repository.

## Implemented

- Reviewed the original challenge, official record, source semantics and prior analysis. Verified expanded XES against the catalog. Kept source, staging and local tools outside Git.
- Loaded all 251,734 traces and 1,595,923 events. Built the DuckDB model, process variants, transition analysis, rule screens, repeated-invoice segmentation, concentration, window sensitivity and document-clustered comparisons.
- Delivered 13 local workspaces, an interactive financial model, screenshots, two editable BPMN route diagrams, a steering report, implementation and operating guidance, data and KPI definitions, and interview materials.
- Produced a 19-slide editable presentation with speaker notes and three native chart workbooks and a five-sheet formula workbook. Files and reproducibility instructions are linked from README.
- Pushed the reviewed project to the private GitHub repository. Provided a Docker build and a manual CI workflow definition. No automatic hosted runs, paid deployment or client rollout.

## Verified on this workstation

|Evidence|Result|
|---|---|
|Full rebuild|Reference 30.21 s extraction plus 5.30 s SQL. Repeat 19.94 s plus 4.50 s. Same SHA-256, counts and mart byte size. See reports/reference-build.json and benchmark.json.|
|Independent event replay|Python, no SQL transformation reuse. Matched all 12 measures in reports/replay.json including cycle median and review populations.|
|Unit, integration, API and Office structure|12 tests passed under unittest. Invalid dates, unsupported options, missing cases and empty cohorts included.|
|Financial validation|Node scenario, zero, break-even and timing assertions passed. Workbook reopened in memory under all three cases. Blank or out-of-range conversion flagged. Zero remained valid.|
|Excel desktop|Read-only full recalculation reproduced −€53,219.23, −€18,096.39 and +€255,788.66. Expected NPV difference between discounted flows and annuity calculation below €0.01.|
|PowerPoint desktop|Opened read-only and rendered 19 slides. Reviewed slide images, chart labels and titles. Native tables, notes, embedded workbooks and XML verified. No live chart edit or master propagation trial.|
|Edge smoke|13 pages and CSV downloads passed. Tested selection pinning, two month comparison, category drill, item search, sorting, pagination, graph keyboard navigation, variants, exceptions, 50% conversion, invalid inputs, empty date range and 390 px layout.|
|Performance|Ten cache-cleared trials per query on a single host. Median full graph 274 ms. Warm OS cache possible. See reports/latency.json.|
|Static checks|Ruff passed. Diagram generator checked node references and shape counts. BPMN is descriptive, not engine-certified.|

## Decisions and remaining work

- A fixed source supports complete refresh. Start at the README to rebuild. The app is read-only and intended for local use. The custom app and spreadsheet cover the analytical and scenario tasks without duplicating them in a PBIX. No prediction model was trained because a defensible late-payment target is absent.
- Docker Desktop recovered after an initial startup timeout. Built procurement-review:local and tested the HTTP service in a temporary read-only container. Root page, graph script and summary returned HTTP 200. Totals were 251,734 items, 84,176 outside 90 days and 214 value flags. Remote CI remains unexecuted by design.
- For a new source version, review activity semantics, identifiers, censoring, route flags and amount logic. Update the checksum and regression fixtures deliberately. Regenerate the exhibits and review all editorial claims before distribution.
- Future pilot work requires authorized current data, reasons, linked invoices and reversal IDs, terms and actual costs. Business UAT, authorization, adoption and realized benefits have not occurred. See docs/Operating-guide.md.

## Review conclusions

**Partner.** The expected case does not support capital approval. Lead with what could change that decision.

**Technical reviewer.** Repeated event rows and order-level dependence required separate tests. The replay reuses the CSV landing layer, so verify XML parsing against the source and challenge controls on refresh.

**Procurement manager.** Changes may reflect valid demand revisions. A small sample of bulk actions could materially change the estimated effort.

**Enterprise owner.** Do not enforce alerts until source records and tolerances are available. Add authenticated access, operational monitoring, retention rules and recovery tests before internal deployment.
