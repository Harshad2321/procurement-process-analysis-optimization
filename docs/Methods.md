# Data contract and technical implementation

## Research and provenance

B.F. van Dongen, [BPI Challenge 2019](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), 4TU Centre for Research Data. [Catalog record](https://data.4tu.nl/v2/articles/35ed7122-966a-484e-a0e1-749b64e3366d) lists [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [conference download](https://icpmconference.org/2019/wp-content/uploads/sites/6/2019/01/log_IEEE.xes_.gz) expands to 728,558,522 bytes and matches the 4TU checksum 4eb909242351193a61e1c15b9c3cc814. The [benchmark](../reports/benchmark.json) captures the stronger SHA-256 digest. Credit the original author and license and identify modifications when sharing derivatives. This work parses, reorders for analysis, groups, screens and visualizes the log. No original data files, real client identifiers or synthetic transactions are included in Git.

The [organizers](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/) describe purchase items at a Netherlands-based coatings and paints multinational, a 2018 order population and anonymized values scaled around zero. The [TU/e record](https://research.tue.nl/p/en/datasets/bpi-challenge-2019) explains the matching flags. [Challenge submission 4, sections 2–5](https://icpmconference.org/wp-content/uploads/BPI-Challenge-Submission-4.pdf) explores scenario models, invoice matching and first-time-right analysis. That comparison motivated route-specific controls. This implementation independently derives all numbers, limits matched results to identifiable histories and uses explicit screen denominators. None of the published authors endorse this work.

## Architecture and lineage

~~~mermaid
flowchart LR
  A[Official gzip] --> B[Verify expanded checksum]
  B --> C[Stream XES traces]
  C --> D[Stage items and events]
  D --> E[DuckDB window functions]
  E --> F[Validated read-only snapshot]
  F --> G[Local JSON service]
  G --> H[Browser and CSV]
  F --> I[Evidence and uncertainty]
  I --> J[Workbook and presentation]
  C --> K[Independent Python replay]
  K --> L[Compare control totals]
  F --> L
  M[Scenario inputs] --> H
  M --> J
~~~

One immutable public release supports full refresh. Incremental merging could incorrectly change path ranks or split reversals. For a future change feed retain a source event key, update version and extraction watermark, reload whole affected item histories with a late-arrival overlap, compare changes and version published cohorts. No trustworthy event change key exists here.

Python and lxml release completed trace nodes as they stream. UTF-8 CSV preserves identifiers including leading zeros. DuckDB ingests with explicit timestamp and fixed-precision amount casts. UTC applies throughout. SQL partitions by item, computes lag features once, groups to one line and materializes the narrow analytical grain for interactive queries. Four model threads, a 3 GB engine memory target, sorted event storage, item and event indexes, per-request cursors and a bounded 96-entry result cache reduce repeat work. No database daemon, browser dependencies or remote analytics service are needed. The service is for local demonstration and trusted networks only. A managed gateway, audit logging, access segmentation, concurrency limits and approved secret management would precede production.

~~~mermaid
erDiagram
  DOCUMENT ||--|{ ITEMS : contains
  SUPPLIERS ||--o{ ITEMS : supplies
  ITEMS ||--|{ EVENTS : records
  ITEMS ||--|| CASES : summarizes
  VARIANTS ||--o{ CASES : classifies
  ITEMS {
    string id PK
    string doc
    string vendor
    string scenario
  }
  EVENTS {
    string id FK
    int seq
    timestamp ts
    string activity
    decimal amount
  }
  CASES {
    string id PK
    int variant FK
    date opened
    int hit
    string control
    string recon
  }
~~~

DOCUMENT is conceptual, represented by distinct doc. ITEMS is the line dimension, EVENTS the event fact with composite key (id, seq), CASES the item fact carrying denormalized source attributes. SUPPLIERS and VARIANTS are views. Never sum case amounts after a one-to-many event join. Aggregate events first or use a semi-join. Each event is a record, not necessarily a separate action.

### Source-to-target dictionary

All trace fields are nullable strings on landing except the required identifier. Unavailable classifications display as Unspecified. Empty source values remain null.

|XES trace key|Item column|Meaning|
|---|---|---|
|concept:name|id|Document plus underscore plus item. Case lookup key.|
|Purchasing Document, Item|doc, item|Order and line identifiers, kept as text.|
|Item Type, Item Category|kind, scenario|Line type and source matching classification.|
|GR-Based Inv. Verif., Goods Receipt|iv, gr|Text flags for GR-based invoice verification and required receipt.|
|Source, Purch. Doc. Category name|sys, family|Source system and document family.|
|Company, Document Type|company, dtype|Anonymized legal entity and document description.|
|Spend classification text, Spend area text, Sub spend area text|class, area, category|Spend hierarchy. Dashboard subcategory uses the last field.|
|Vendor, Name|vendor, alias|Anonymous ID and display name. Group on ID.|

|Event source or expression|Column and type|Meaning|
|---|---|---|
|Parent and enumeration|id text, seq integer|Item and one-based order in trace.|
|concept:name, time:timestamp|activity text, ts timestamptz|Activity and instant, including historical anomalies.|
|org:resource, User|actor, usr text|Anonymized resource and user. User prefix identifies batch or normal records. NONE is unavailable.|
|Cumulative net worth (EUR)|amount decimal(22,6)|Transformed event value, unsuitable for raw event summation.|
|Time lag in source order|prior_source timestamp|Detect backward steps before sorting.|
|Sort by ts then seq|prev, two_back text, prior_ts timestamp, gap double|One and two activities back, prior time and adjacent fractional days. First gaps are null.|
|Occurrence after first identical tuple|possible_copy boolean|Compares item, timestamp, activity, actor, user and amount.|
|Time and activity tests|suspect, amendment boolean|Outside 2017-01-01 through 2019-01-18 or price/quantity change respectively.|

|Case derivation|Fields|Type and interpretation|
|---|---|---|
|History|n, steps, path, variant|Counts of events and distinct activities. Ordered full sequence and dense lexical rank within this snapshot.|
|Quality|copies, inversions, unusual, ties, missing|Event counts for possible copies, backward time, extreme dates, adjacent equal timestamps and absent users.|
|Complexity|repeats, loops|Counts of AA and ABA event endings with A different from B.|
|Changes|edits, touches, cancels, deletions, adjustments, releases|Counts for price/quantity changes, qualifying user changes, any Cancel prefix, item deletion, subsequent invoice/debit memo/currency change and payment block removal.|
|Milestones|np, ng, ni, nc|Counts of item creation, GR, IR and clear.|
|First timestamps|created, goods, invoice, cleared|UTC minima of each milestone. Missing occurrences remain null.|
|Values|po, gv, ivalue|Maximum transformed creation, GR and IR amounts per case. Used for matching only with one relevant occurrence.|
|Segment|opened, cohort, route, intervention|Creation date and YYYY-MM, route name and disjoint amendment/cancellation group.|
|Duration|cycle_raw, days, mature, hit|Raw first-clear span, valid non-consignment span, fixed exposure eligibility and integer success flag outside of which hit is null.|
|Control|control, comparable, delta, recon|First sequence alert, simple-history eligibility, maximum absolute value difference and matching disposition.|
|Invoice time|ir_days, gr_ir|Simple IR to clearing and signed GR to IR elapsed days.|

See [SQL](../scripts/model.sql) for exact predicates, [multiple matching](../scripts/multiple.sql) for optional episode grain and [activity frequencies](../reports/evidence.json) for all source labels. The evidence JSON dimension tuples, except control, are label, items, eligible, misses, qualifying changes, median cycle, median simple IR duration, amended items and PO units. Up to 50 groups by missed count. Control tuples are label, items, cancelled, multiple IR, no GR. The web service pages through the full dimensions.

## KPI register and assumptions

|ID|Definition, denominator and exclusions|Use and owner|
|---|---|---|
|K1 Volume|Count cases, distinct documents or sum n. Always label the grain.|Procurement monthly|
|K2 Observed cycle|Continuous median and 90th percentile of nonnegative first clear minus creation in seconds / 86,400. Omit consignment and missing ends.|Operations by creation cohort|
|K3 Fixed clearance|100 × sum(hit) / count(hit). Jan–Sep 2018 non-consignment. Missing clear counts as a miss. Deletions remain. Undefined if no eligible items.|AP monthly after maturation|
|K4 Adjacent duration|Group screened event pairs by prev and activity. Count occurrences, unique items and tied steps, median, P90 and sum of gaps.|Process analyst weekly|
|K5 Amendment incidence|Items with edits > 0 / selected items. Reversal incidence uses cancels > 0 independently.|Buyer weekly|
|K6 Workload|Sum touches. Only 2018 event dates, user prefix, price or quantity edits, exact repeat rows after first omitted. Includes amendments on items later deleted. Date filters select creation cohorts.|Buyer and Finance before modeling|
|K7 Sequence|Flagged items / selected items with route rules. Priority is consignment billing, clear ahead of or lacking GR, clear ahead of or lacking IR, premature IR for GR-first, tied clear milestones. Equal times do not prove precedence.|Controller weekly|
|K8 Value coverage|Simple matches / selected items. Require positive creation, exact milestone counts and chronology. No edits, cancellations, deletions or listed adjustments.|Controller monthly|
|K9 Gap rate|Delta > 1 / comparable items. Delta is maximum pairwise difference. One transformed unit is a screen, not contractual tolerance.|Controller monthly|
|K10 Concentration|Sum creation once per item or count items per vendor divided by respective total.|Category owner quarterly|
|K11 Capacity and cash|[Financial register and formulas](../reports/Final-report.md#investment-appraisal). No conversion without a removable expense.|Finance quarterly|

**Quality register.** Source control totals are exact. There are 233,463 adjacent equal-time steps, zero backward source steps, 104 events outside the selected date screen, 399,090 unavailable user records, 3,289 items with missing subcategory and 132,748 possible copies. Of these, 120,846 are service entry events. Repeated activity can represent genuine partials. Retain every row for discovery and flag uncertainty. No fresh adjacency is invented across a screened outlier. 382 item creations occur outside 2018. Keep them in whole-log counts and exclude them from the fixed cohort. Preserve 8,839 items with deletion events, including reactivations. No empty user is silently counted as manual. The screen covers a plausible recording interval, not a guarantee every remaining timestamp is correct.

**Decision on prediction.** An early warning model needs a defined decision point and a target with an actionable cost. Here the observable endpoint blends planned terms, truncation and true delay. Complete variants, edits and reversals are downstream information. The data do not support a comparison of actual late-payment cost to intervention cost. Prefer transparent work queues. For a future study collect due dates, posting IDs and intervention outcomes, freeze features at order entry, split by time with a follow-up gap, compare to a term-aware baseline and test calibration and net avoided cost on unseen orders.

## Workload validation

The compressed conference mirror is pinned to SHA-256 `43edc7abe7b53c75f53f91b6720ba20878de8a3216b5202ae22a0442b92e9c9a`. The fetcher checks the expanded MD5 against the catalogue and ingestion separately verifies SHA-256. The [source audit](../tests/source_audit.py) uses ElementTree to compare 16 item fields, five event fields, IDs and positions against both CSVs. It reconstructs distinct paths as tuples and checks chronological ordering in this UTC release. The [replay](../tests/reconcile.py) independently derives the decision metrics from those CSVs.

The workload array in [evidence](../reports/evidence.json) stores qualifying rows, distinct document/time/user/activity groups, rows in groups spanning multiple items, and maximum distinct lines. [SQL](../scripts/workload.sql) counts groups after exact event repeat removal. The API recomputes groups within selected items. Group counts do not necessarily add across categories. A group can span more than one. The dashboard applies the same rates and time per unit to both workloads. Excel imports the full population as a static evidence snapshot. The UI recomputes filtered results.

## Operations

1. Fetch and verify the published version. Allow about 2 GB of free local scratch space plus headroom for database spill. Keep data outside version control and respect local sync policy.
2. Run ingestion, build, evidence and tests in the README order. Stop the server before rebuilding on Windows. A failed check prevents replacing the last mart. Resolve malformed data at the source and rebuild staging. A new release needs reviewed controls and case definitions.
3. Review the benchmark and compare replay with the dashboard. Confirm the current working directory and local port. Restart the server after replacement to drop cached results. If necessary restore the last known-good snapshot from an independently retained copy or rebuild the pinned release.
4. All GET endpoints return JSON under /api/. options lists dimensions, summary aggregates a selection, group requires group, edges lists transitions, cases returns items, workload returns signatures and shared edits, and trace requires case and returns UTC timestamps. Filters include route, company, vendor, category, control, recon, variant, doc, flag, q (ID substring), start and end. Group search uses term. Sort uses sort and dir, pagination uses offset with 50 rows plus a continuation row. Maximum 30 query fields and 4,096 query characters. Reject duplicate, blank and unsupported parameters. Use YYYY-MM-DD dates. No write operations. Errors use HTTP 400, 404 or 500.
5. To extract a complete queue using the DuckDB Python API, execute the following against data/mart.db in read-only mode with a local destination.

~~~sql
COPY (SELECT id, route, vendor, control, recon, delta
      FROM cases WHERE control <> 'No sequence flag' OR delta > 1
      ORDER BY id) TO 'data/review.csv' (HEADER);
~~~

[Build timings](../reports/benchmark.json) cover SHA-256, parsing, temporary CSV and stage load, then model execution and checks. Download, decompression, research, exports and validation are separate. Benchmark host was Windows 11, i7-13620H, 16 logical CPUs and 15.6 GiB RAM. [Query measurements](../reports/latency.json) use ten cache-cleared calls per query in one process plus 1,000 memoized lookups, excluding serialization, network and browser. OS pages may be warm. No concurrency SLA is claimed.
