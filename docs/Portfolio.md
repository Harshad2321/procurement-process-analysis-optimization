# Harshad Agrawal | Procurement Process Analysis & Optimization

## Recruiter description

Independent purchase-to-pay consulting study using 1.60 million real, anonymized events. I built an item-level process explorer, screened transaction histories and linked an automation proposal to a cash model. The key decision was to defer rollout until a pilot demonstrated actual expense reductions.

## Case study

**Problem.** A global procurement function needs to understand why clearing takes so long and whether automation can pay for itself. The public event log has no contractual deadlines and a purchase order can contain many items.

**Approach.** I reconstructed four matching routes, measured time using cohorts with comparable follow-up and traced aggregates to item histories. I used order-level uncertainty estimates and a second implementation of the main business rules. The business case separates time available for other work from spend that Finance can remove.

**Finding.** Labels contributed 40.6% of items outside the 90-day comparison window. Trading products had the most qualifying commercial changes. Cancellations appeared on 585 of 655 goods-receipt sequence alerts. Each finding calls for a different investigation.

**Recommendation.** Check terms, link reversals and pilot nonblocking buyer prompts. Under illustrative expected assumptions, a four-year deployment has negative €18,096 NPV. No change was implemented.

**Commercial challenge.** At 50% cash conversion a narrow positive case disappears if simultaneous line edits are one action. I grouped 32,911 events into 23,383 potential actions, moving four-year modeled NPV from +€826 to −€10,130. That makes observing bulk updates a prerequisite for pricing the pilot.

**Delivery evidence.** The [report](../reports/Final-report.md) links decisions to controls. The [operating guide](Operating-guide.md) maps requirements to acceptance tests. The [deck](../reports/Steering-committee.pptx) and [model](../reports/Business-case.xlsx) let a reviewer challenge the decision. The [test record](../PROGRESS.md) covers a full XES comparison, independent transaction replay, 17 Python tests, financial checks, Edge journeys and Docker. Live performance, buyer adoption and savings remain unmeasured.

## Résumé options

Choose one or two bullets for an independent projects section.

|Target role|Suggested bullet|
|---|---|
|Associate Consultant|Evaluated a procurement automation proposal with a three-scenario cash model and recommended a controlled pilot after finding a projected €18,096 four-year NPV shortfall.|
|Technology Consultant|Designed a phased ERP warning pilot for 7,633 historical edits by comparing training, native controls and external workflow software against cost, audit and rollback requirements.|
|Business Analyst|Mapped six procurement objectives to functional requirements and nine proposed acceptance scenarios using current and future BPMN models, control owners and traceable test criteria.|
|Data Analyst|Identified 34,150 of 84,176 items outside a 90-day clearing window in one subcategory by reconstructing 11,973 paths and comparing mature cohorts in SQL.|
|Associate Software Engineer|Built a read-only Python and DuckDB application with seven analytical endpoints and tested all 13 workspaces with Playwright on desktop and mobile layouts.|
|Software Development Engineer|Verified extraction of 1,595,923 events using an independent XML parser and transaction replay, then tested the analytical service in a resource-limited, non-root Docker container.|

## Four-minute demonstration

|Time|Action and talk track|
|---|---|
|0:00–0:35|Open Overview and reset. “Should we buy automation? I used a public purchase-to-pay log. Each order can contain several items with different matching rules, so I measured 251,734 lines separately.”|
|0:35–1:15|Pin the baseline and select Labels. “This one subcategory accounts for 40.6% of the misses. That is a share of volume. The comparison row shows its own clearance rate. I would ask AP for due dates before calling any payment late.”|
|1:15–1:55|Reset, open Process explorer and select a transition. Open a ledger item. “Source position resolves ties for replay. It cannot tell us which team caused a wait. Receipts and invoice postings can legitimately arrive in either order under the flexible route.”|
|1:55–2:30|Reset, open Controls and select the GR queue. “585 of these 655 lines also show cancellations. I would start with the 70 others and sample reversal chains before proposing a block.”|
|2:30–3:30|Reset, open Business case and change cash conversion from 25 to 50. “796 hours is modeled capacity. The expected case loses €18,096. Doubling conversion gets us barely above zero. If one action changes several lines, we are back to a €10,130 shortfall.”|
|3:30–4:00|Open Roadmap. “I would ask for read-only discovery, timed work samples and a comparison team. Finance must name the expense that falls. I would stop on serious control harm and wait for mature outcomes before scaling.”|

For an offline interview, use slides 7, 12, 16 and 19 and change Summary C5 in Excel.

## Interview preparation

**How does this complement your background?** My B.Tech studies at Symbiosis Institute of Technology, Pune, focus on AI and machine learning. At Akiyam Solutions I contributed to backend development, APIs, messaging and testing. Research work at the Symbiosis Centre for Applied AI informs how I question evidence. Here I used those skills to frame an investment decision, write requirements and design a controlled rollout. No employer sponsored this case.

**Why does 50% conversion fail under grouping?** At eight minutes per unit the difference between 32,911 edits and 23,383 groups removes about 231 modeled hours a year after applying the same eligibility, adoption, avoidance and confidence rates. Fixed costs stay the same. I would sample actual changes, identify the action that generated each group and measure setup time separately from incremental line time.

**How would you know whether training alone worked?** Give both arms the same training and introduce prompts to one arm. Compare changes in preventable edits per 100 items across arms, preserving original assignments and clustering by team. That estimates the incremental contribution of prompts. To isolate training itself I would need an additional comparison, such as teams scheduled for later training.

**What if a buyer disputes a flag?** Preserve the original trace and ask for the posting, reversal and approval references. An AP reviewer records the explanation and a controller closes suspected errors. Repeated legitimate exceptions trigger a rule review and a replay on previously adjudicated cases before release.

**Why check the database after the server starts?** A process can respond while serving an incomplete snapshot. Readiness compares actual event and case counts with the pinned release and the case rollup. A bad transformation can preserve counts, so I also compare raw fields and independently replay the decision rules.

**What was the original research question?** The organizers wanted models covering the different routes, throughput with receipts matched to invoices and a way to find exceptional documents. The consulting question adds whether intervention is justified.

**Why the item grain?** Matching obligations can differ by line. Combining all events by order could connect one item’s receipt to another’s invoice. Group back to the order for escalation and uncertainty calculations.

**What distinguishes a supplier invoice from IR?** A supplier can create an invoice before the internal receipt posting. On a flexible three-way line, internal receipt can also precede the goods. Two-way lines can consume part of the order value without a goods message. Consignment has separate settlement.

**How can a frequent variant be incomplete?** The most common two-way trace ends after an approval change. Frequency reveals recording practice and censoring. A valid process model still needs the correct business milestones. A rare path is not automatically an exception.

**How would you handle partial receipts?** Start with document item and posting references. Build a bridge for quantity and amount allocations and net reversals using source transaction IDs. In this log those identifiers are absent. The strict episode screen rejects overlapping or tied milestones and never adds repeated cumulative values.

**Why two time measures?** A median over observed clears describes completed spans. It omits unresolved histories. A fixed cohort allows the same 90 days of follow-up. A miss includes a late clear or no clear, so it cannot measure overdue payment. For a future survival analysis define the censor date and treat deletion as a competing exit.

**How do you estimate a bottleneck?** For each adjacent pair sum elapsed seconds and inspect median, P90 and occurrence count. The same item may visit an edge repeatedly. IR to clear dominates aggregate elapsed time. Payment terms are an alternative explanation. Investigate due dates, posting queues and payment runs before changing process.

**Explain SQL at the whiteboard.** Window LAG over item ordered by timestamp and source position defines a predecessor. A second LAG detects ABA returns. ROW_NUMBER over an event signature identifies later copies. Filtered minima yield milestones. A sorted string aggregate defines a path. Dense rank creates a snapshot ID. Use a semi-join for event-qualified items to avoid multiplying case values.

**What would go wrong with DISTINCT?** Two legitimate postings can have identical visible attributes. Losing them may shorten paths and make a complex case appear simple. I preserve the rows and remove repeat signatures only from the workload estimate. A bulk transaction can still represent many lines.

**Why DuckDB?** This is a read-mostly fixed release. Column scans, embedded SQL and local files simplify deployment and audit. A system with concurrent adjudication writes would require a transactional store, access controls, backups and a governed analytical refresh. A workflow scheduler makes sense only with actual dependencies or recurring extracts.

**Why no Power BI file?** The custom application already combines trace drill-through, connected filters and live scenarios. The workbook enables finance review. For an organization using Power BI, import item and event facts separately with single-direction relationships from item. Use measures over the item grain. Verify totals against the replay before publishing.

**How would you test a dashboard number?** Select 4508056684_00001. Compare the transformed values with source events. Recompute max minus min. Confirm eligibility and verify the corresponding queue. Cross-check aggregate counts with the independent Python implementation and test zero-row selections.

**Why cluster by order?** Lines on the same document often share a workflow. Treating them as independent can exaggerate precision. Compute rate differences from item totals, then sum residual influence by order before squaring. Shared vendor terms can still correlate orders. The interval cannot establish cause.

**Would you use machine learning?** First obtain due dates and define a decision at creation. Establish a simple term-aware rule, use rolling out-of-time validation with enough outcome maturation, group related records and compare precision at review capacity, calibration and cost. False positives consume reviewer time and could delay valid settlement. False negatives may miss genuinely late cases.

**How did you use consulting frameworks?** SIPOC defines stakeholders and handoffs. DMAIC separates observed measurement from proposed changes. Pareto ranking chooses where to sample. Five Whys generates a chain of hypotheses with evidence that could refute each. The control matrix supplies ownership and monitoring.

**Which financial assumptions matter most?** Actual minutes, how many events represent distinct actions, and whether labor time can become expense savings. A zero cash conversion leaves discounted costs of about €37,019 in the expected case. At 50% conversion the margin is only about €826. No working capital benefit is included.

**Why does positive annual net cash still fail?** A full year yields about €969 net after recurring expenses. Initial costs are €18,000, the first year is only half live, and future benefits are discounted. The four-year project cannot recover the initial outlay.

**How do you prevent double counting?** Count a human price or quantity change once, then apply eligibility, adoption, conditional avoidance and delivery risk. Convert only a fraction of capacity to cash. Add neither elapsed days nor overlapping alert populations to the benefit pool.

**What if a sponsor insists on rollout?** Present the one-variable break-even test, request a named budget reduction and propose a low-cost comparison trial. If service improvement alone justifies funding, ask the sponsor to document that objective and track it independently of cash ROI.

**What is the first ERP design question?** Which keys connect order, receipt, reversal, invoice and settlement? Ask for posting and effective times, unit conversions, terms, status reasons, native values, batch definitions and authorization boundaries. Agree which role owns exceptions and how rollback works before automating decisions.

**What actually changed?** The analysis and software exist and were tested. No client implementation, acceptance, avoided cost or operational improvement occurred. The strongest deliverable is a defensible recommendation and a way to test it.
