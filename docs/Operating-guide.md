# Operating design and acceptance

These requirements, owners, service levels and gates are proposed for an independent exercise. Stakeholder interviews, production deployment, live control validation and benefit sign-off remain unperformed.

## Traceability

|ID and objective|Functional behavior|Evidence and acceptance test|Accountable role|
|---|---|---|---|
|B1 Explain actual flow|F1 Load every trace and retain tied or repeated events. Compare four route models and exact variants.|Source controls, parser, route tests. U1 and U2.|Process owner|
|B2 Compare elapsed time|F2 Pin a dated selection, compare cohorts and inspect adjacent steps.|Independent replay and browser tests. U3.|Operations lead|
|B3 Manage exceptions|F3 Classify sequence and amount flags separately, show source events and export the selected rows.|Flags, trace and filter tests. U4 and U5.|Controller|
|B4 Evaluate investment|F4 Change eligibility, cost, timing and cash rates. Expose capacity separately.|Finance and workbook tests. U6 and U9.|CFO|
|B5 Protect reporting|F5 Reject invalid requests, keep a read-only local service and verify snapshots before replacement.|Invalid API, empty-result and integration tests. U7.|Technology lead|
|B6 Establish ownership|F6 Track override reasons and adjudication in a future ERP extension.|U8. Proposed design only, outside the read-only app.|Procurement chief|

**Nonfunctional targets.** Rebuild the pinned log in under two minutes excluding transfer on the benchmark laptop. Reconcile counts exactly, financial comparisons within €0.01, and log any rejected build. Tolerate a missing category and empty cohort. Aim for under two seconds for common solo-user queries on this hardware. Record cold and warm results separately. Prevent user input from choosing raw SQL. Require a private deployment, role-based access, retention review and load testing before real data. Browser use must support keyboard navigation and text equivalents for flow links. No accessibility certification is asserted.

## Using the application

Start from the repository root with the commands in the README. The service opens a read-only snapshot. Launch [the dashboard](http://127.0.0.1:8079/). Reset clears all selections and restores expected assumptions. Navigation retains cohort filters. A removable chip records each additional condition. Dates are inclusive UTC creation dates. Filters affect whole item histories, even events outside those dates.

1. Pin the baseline on Overview. Choose Labels on the bar chart. Read the current and pinned rows, then pin a different start and end period if needed. Pinning captures current filters and numbers, and persists only in this tab. Compare 90-day rates only within mature cohorts.
2. On Performance group by cohort, company, category, spend area, item type, route or purchase document. Search labels, sort a column, and open a row. Supplier rankings default to absolute numbers outside 90 days. Check eligible volume and IR duration. Small groups may be unstable.
3. In Process explorer inspect the leading full trace or use the ten most frequent directly-following links. Hover for counts or focus a link and press Enter. A matching table includes every screened pair. Bottlenecks ranks by summed elapsed days. Select any transition to find items containing that pair. Variants groups by exact sequence. Open a row for the path, then an ID for full event detail.
4. Reset before switching from one investigation to another. Rework separates changes from cancellations and shows their overlap. Reconciliation and Controls supply separate review queues. In Case ledger search 4508056684_00001 for a transformed value example. The detail shows event source sequence, UTC timestamps, user, values, elapsed gaps and quality flags. A maximum is descriptive when an activity repeats.
5. Business case uses qualifying changes from the current selection. Reset for workbook parity. Presets replace edits. Enter percentages as 0–100, years as 1–10 and whole launch months as 0–12. The cash table shows live fraction, annual net cash flow, cumulative balance and discounted net flow. Inspect payback and sensitivity before recommending expenditure. Roadmap and Data quality show the scope affected by the selection.
6. Export CSV saves the displayed group or ledger page (up to 50 rows), all ranked pairs in transition views, route rows on Overview, cash-flow rows with assumptions in the simulator, and summary or action counts elsewhere. Preserve identifiers as text on import. Print / PDF uses browser printing. For large outputs use CSV or the SQL query below. Very wide printed tables may need landscape scaling. No case data leaves the service through a write API.

## Standard operating procedure for a controlled pilot

The process analyst runs weekly exception extracts and records the as-of time, build checksum, cohort, rule version and exclusions. The AP reviewer assigns one case owner. For sequence flags obtain original posting times, reversal lineage and clearing links. For value gaps compare original document currency, units and tolerances. Confirm with receiving or the buyer. Assign a disposition of timing issue, legitimate partial, resolved reversal, data defect, suspected error or unresolved. Preserve supporting references. A different controller authorizes closure of suspected errors. Escalate unresolved high-risk cases immediately to the controller and review all other aging weekly. These proposed actions belong in a controlled register, outside the analytical database.

|Task|Responsible|Accountable|Consulted|Informed|
|---|---|---|---|---|
|Source quality and release|Data engineer|Technology lead|AP analyst|Process owner|
|Terms validation|AP analyst|Treasurer|Supplier manager|CFO|
|Receipt and value review|AP reviewer|Controller|Receiving and buyer|Treasurer|
|Prompt configuration|ERP specialist|Procurement chief|Catalog steward and control|Buyer teams|
|Training and adoption|Local champions|Operations lead|Buyer teams|Procurement chief|
|Benefits sign-off|Finance analyst|CFO|HR and controller|Steering group|

### Change and measurement

In week one the procurement sponsor explains why the review is happening and how buyer overrides will be protected. Hold a weekly buyer clinic, weekly AP exception review and monthly finance readout. Train buyers on catalog validity, pack conversions and the override reason list. Have AP reconstruct a reversal and a legitimate partial. Ask support staff to demonstrate disabling prompts and restoring the previous configuration. Require supervised practice before enabling a pilot group. Maintain a feedback log with issue, owner, due date and disposition. Restrict supplier discussions to verified issues.

Use an eight-week pre-period. Sample high and ordinary volumes by document, supplier and reason. Observe minutes per distinct action and estimate bulk factors. During weeks 3–4 replay proposed prompts without changing ERP data. For weeks 5–8 assign comparable buyer teams to prompts plus training versus training alone where feasible, preselect the assignment unit to limit spillovers and retain all assigned orders in evaluation. Compare the pre-to-post difference in changes per 100 created items across arms, clustered by assignment unit. Stratify by route and category. Size the trial from baseline variance and the minimum economically meaningful reduction before enrolling. If too few teams exist, use a staggered rollout and disclose residual confounding.

|Measure|Definition and cadence|Proposed gate and response|
|---|---|---|
|Preventable amendments|Adjudicated preventable edits per 100 pilot items, weekly|Target at least 15% relative reduction vs comparator. Reassess if uncertainty includes deterioration.|
|Prompt accuracy|Confirmed useful alerts / reviewed alerts, weekly|Target at least 80% with a random sample of passes. Revise rules below target.|
|Adoption|Eligible opportunities with prompt used / eligible opportunities, weekly|Target 75%. Interview nonusers before extending.|
|Service and safety|Order entry P90, disputed invoices, unauthorized releases, weekly|Pause for a serious incident or more than 10% deterioration in P90. Disable feature and restore prior version.|
|Settlement|Within-terms settlement and 90-day clearance by fully observed cohort, monthly|Retain treasury timing. Investigate any decline in within-terms performance.|
|Financial realization|Avoided paid hours or external invoices less recurring costs, monthly|Finance confirms budget delta. Exclude redeployed hours and unrelated volume changes. Recalculate NPV quarterly.|

Proposed gates are management choices. Do not count the same change under several initiatives. Assign a unique benefit ID, baseline, volume driver, action, cost center, owner, period, supporting invoice or payroll evidence and finance disposition. Compare actuals against a volume-adjusted baseline. Separate service improvements from budget release. Months 6–12 depend on positive measured economics, acceptable uncertainty, sponsor approval and successful rollback testing.

## UAT script and defect log

|ID|Exercise|Expected behavior|
|---|---|---|
|U1|Reset, inspect Overview and Data quality|251,734 items, 76,349 orders, 1,595,923 events and 11,973 paths.|
|U2|Select Consignment, then Flexible GR|No 90-day denominator on consignment. Flexible GR has 170,645 eligible items. IR before GR alone causes no alert here.|
|U3|Pin January, change to February 2018|Rates 55.3% and 58.3%. Pinned denominator stays 19,926.|
|U4|Open the GR sequence queue|655 items. Trace a cancellation before considering escalation.|
|U5|Reset, select Gap above 1, sort descending on max gap|214 items. First ID 4508056684_00001. CSV covers the current page.|
|U6|Expected, then set conversion to 50%, then negative|NPV moves from about −€18,096 to +€826. Invalid values suppress export.|
|U7|Choose 2025, reverse date order, reset|Empty selection, validation message, then full population.|
|U8|Pilot tenant only. Enter an outdated pack size and override with a reason.|Buyer retains decision, event recorded, controller can inspect reason. Pending implementation.|

**U9 · Workload sensitivity.** Reset the financial view. Verify 32,911 edits, 23,383 groups and grouped NPV of −€23,575. Change conversion to 50%. Expect +€826 for edits and −€10,130 for groups. Check the export and Summary row 32 in Excel. Filter Trading products (old structure) and expect 4,434 groups. Restore the baseline before reconciling to the full-population workbook.

These are proposed business acceptance tests. Engineering results are in [the ledger](../PROGRESS.md). Resolved during development were a reserved SQL alias, a null aggregate on groups with no eligible rows, an empty first window in multi-invoice segmentation and an unformatted embedded chart workbook. Regression coverage includes fixed counts, episode boundaries, Office structure and native rendering. No business acceptance is implied.
