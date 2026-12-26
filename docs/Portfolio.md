# Harshad Agrawal | Procurement Process Analysis & Optimization

## Recruiter description

Independent purchase-to-pay consulting study using 1.60 million real, anonymized events. I built an item-level process explorer, screened transaction histories and linked an automation proposal to a cash model. The key decision was to defer rollout until a pilot demonstrated actual expense reductions.

## Case study

**Problem.** A global procurement function needs to understand why clearing takes so long and whether automation can pay for itself. The public event log has no contractual deadlines and a purchase order can contain many items.

**Approach.** I reconstructed four matching routes, measured time using cohorts with comparable follow-up and traced aggregates to item histories. I used order-level uncertainty estimates and a second implementation of the main business rules. The business case separates time available for other work from spend that Finance can remove.

**Finding.** Labels contributed 40.6% of items outside the 90-day comparison window. Trading products had the most qualifying commercial changes. Cancellations appeared on 585 of 655 goods-receipt sequence alerts. Each finding calls for a different investigation.

**Recommendation.** Check terms, link reversals and pilot nonblocking buyer prompts. Under illustrative expected assumptions, a four-year deployment has negative €18,096 NPV. No change was implemented.

## Résumé options

- Reconstructed 11,973 procurement paths across 251,734 order items by building a Python and DuckDB pipeline that reconciled all 1,595,923 BPI Challenge events.
- Identified a review population of 214 amount discrepancies across 151,621 simple matches by applying route-specific rules and independently replaying item histories.
- Quantified a 48.9% break-even cash conversion threshold in an illustrative four-year automation case by linking 32,911 observed change events to an Excel model and testing three scenarios.

Use the independent projects section. Keep the simulation qualifier and separate this project from employment.

## Interview preparation

**How does this complement your background?** My B.Tech studies at Symbiosis Institute of Technology, Pune, focus on AI and machine learning. At Akiyam Solutions I contributed to backend development, APIs, messaging and testing. Research work at the Symbiosis Centre for Applied AI informs how I question evidence. Here I used those skills to frame an investment decision, write requirements and design a controlled rollout. No employer sponsored this case.

**What would you demonstrate in three minutes?** Start at Overview. Pin the baseline and select Labels. Show how a large absolute count differs from the rate among eligible items. Reset and inspect Controls. Show one item and distinguish missing postings from confirmed exceptions. Open Business case, raise expected conversion from 25% to 50%, then ask Finance which budget would fall.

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
