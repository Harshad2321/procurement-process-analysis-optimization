# Procurement Process Analysis & Optimization
## Steering committee report

**Harshad Agrawal · Independent case study · BPI Challenge 2019**

### Decision requested

Authorize a limited investigation and design an amendment prevention pilot. Defer the software purchase. The middle scenario releases about 796 hours a year at the assumed 75% adoption, yet loses €18,096 in present value over four years. Start with two different operational questions.

1. **Are long clearing intervals intentional?** Labels account for 34,150 of 84,176 items outside a 90-day observation window. Accounts payable (AP) needs due dates and payment terms to distinguish scheduling from delay.
2. **Which changes could a buyer prevent?** Trading products account for 7,633 of 32,911 user price or quantity changes in 2018. Validate changes against catalog and pack definitions before adding prompts.

The controller should examine reversals in parallel. No finding establishes misconduct, loss, contractual lateness or a realized benefit. This analysis uses a public anonymized extract. The sponsor roles, requirements and implementation proposals are hypothetical.

### Charter and boundaries

A multinational needs to understand variation across purchase orders and decide whether an intervention warrants funding. The engagement covers item creation, amendments, recorded goods receipts (GR), invoice receipts (IR), block releases and invoice clearing. It includes upstream events in path discovery. It cannot evaluate approval completeness, time spent working, employee productivity, contractual payment dates or supplier fault. The four company identifiers do not establish department or purchasing organization.

The work follows a DMAIC sequence. Define the decision at item level. Measure the full history and reconcile the grain. Analyze separate queues for elapsed time, avoidable effort and control risk. Improve through limited trials. Control through an owner, a comparison population and explicit stop rules. Only the first three stages use observed evidence.

|Stakeholder|Business requirement and decision test|
|---|---|
|CFO|Distinguish gross capacity from removable expense. Require positive NPV under measured adoption and verified costs.|
|COO|Compare like periods. Maintain service and preserve legitimate exceptions.|
|Procurement chief|Locate amendment concentration, establish causes and retain ownership of buyer decisions.|
|Controller and AP|Route review by matching requirement and inspect the full event trail before escalation.|
|Technology lead|Rebuild the log reproducibly, surface gaps, limit access and provide rollback. |

Analytical acceptance requires exact source counts, item-level traceability, reproducible metrics and a financial cross-check. Live acceptance requires separate owner testing. No stakeholder has signed off.

### Process boundary and current state

|Supplier of inputs|Input|Process|Output|Recipient|
|---|---|---|---|---|
|Buyer and supplier|Item, quantity and commercial detail|Create and amend order|Ordered item|Receiving and AP|
|Receiving or service team|Delivery or service evidence|Post receipt and any reversal|Receipt history|Buyer and AP|
|Supplier and AP|Invoice and match evidence|Record invoice, resolve blocks, clear|Clearing record or unresolved history|Finance and control|

The [challenge brief](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/) asks for a family of models, linked invoice timing and unusual documents. The controls below follow the described business logic. They do not represent verified company policy.

|Route|Items|Most frequent observed path|Interpretation|
|---|---:|---|---|
|Flexible GR|221,010|47,959 follow creation, supplier invoice creation, GR, IR, clearing|IR may precede GR. Check GR at clearing.|
|GR first|15,182|2,327 follow the same path|Supplier invoice creation differs from AP recording it. The latter follows GR.|
|Two way|1,044|226 show only creation and a change to approval|No GR required. This frequent trace does not show settlement. Partial invoicing may be valid.|
|Consignment|14,498|8,776 show creation and GR|Invoice settlement sits outside the item process.|

A common complete path covers 50,286 items across routes, about one fifth of the population. The full extract contains 11,973 sequences. Of eligible items on that path, 36,448 of 48,792 cleared within 90 days. On the similar path with GR before supplier invoice creation, 15,239 of 29,139 did. These completed sequences describe the past. Using their future events to predict risk at creation would leak the outcome.

### Elapsed time and operating variation

Among 183,677 items with observed nonnegative creation-to-first-clear spans, the median was 77.0 days and the 90th percentile 126.2 days. That measure excludes 53,559 non-consignment items with no clear and all consignment items. It favors cases with observable ends.

For comparison, fix eligibility to non-consignment items created January through September 2018, leaving at least 90 days before the main January 2019 cutoff. Of 182,690 eligible items, 98,514 cleared within 90 days, 67,137 cleared later and 17,039 had no observed clear. The 84,176 outside include 6,485 with deletions, which may be planned terminations. Month-of-creation rates ranged from 51.1% in March to 58.3% in February. Nine cohorts and changing mix offer insufficient evidence of drift or seasonality.

|Direct transition|Occurrences|Median elapsed days|Aggregate elapsed days|
|---|---:|---:|---:|
|IR to clearing|134,955|36.1|5,900,502|
|GR to IR|112,182|12.8|2,427,208|
|Remove payment block to clearing|49,424|25.1|1,795,627|
|IR to block removal|37,621|8.0|803,112|

These are distinct adjacent transitions, not sequential steps for a typical case. Do not add their medians. Terms, batch calendars and timing of data entry can explain long spans. Recording an event supplies no labor duration. Block removal on 55,839 items justifies asking for reason codes, particularly whether release follows receipt or a planned batch.

**Matching test.** For 151,332 simple three-way items the median signed GR-to-IR interval was 8.36 days. IR preceded GR on 12,240. The median IR-to-clear interval was 42.04 days. This allows intervening activities and differs from the 36.1-day direct transition. A further 289 simple two-way histories qualify for value comparison. For multiple invoices, [the episode query](../scripts/multiple.sql) splits the timeline after each clear and requires exactly one GR and IR per segment, strict temporal separation and no amendments or reversals. Only 44 of 737 equal-count candidate items survive. Their 122 candidate segments have medians of 3.47 signed days and 14.51 days respectively. Do not extrapolate. Item 2000000014_00001 repeatedly shows the same 17,414 transformed value. Summing such snapshots as fresh invoices risks massive overstatement.

**Concentration.** The ten largest suppliers by line count contribute 74,732 items (29.7%) but only 83,284,637 of 996,818,747 transformed creation units (8.4%). Volume and value prioritization lead to different lists. Trading products lead creation value at 83,445,993 units followed by Road Packed at 81,832,986. The source label mentions EUR, but anonymization prevents actual spend reporting. Company 0000 contributes 250,686 items. Company 0003 contributes 1,044 and the other two contribute two each. Differences cannot support an enterprise subsidiary ranking.

**Supplier review.** IDs 0136, 0120 and 0182 contribute 11,457, 9,204 and 5,275 items outside 90 days respectively. Their eligible counts are 11,523, 10,915 and 5,279. Labels is the modal subcategory for all three. In the mature cohort among simple matches, median IR-to-clear was 90.1 days in Labels versus 23.8 in Products for Resale. Terms could drive both vendor selection and timing.

### Testing the hypotheses

|Contrast|Within 90 days|Difference and approximate 95% interval|
|---|---|---|
|Labels vs other known subcategories, flexible GR|7,959/41,117 vs 84,287/127,974|−46.5 points [−48.5, −44.5]|
|Amendment vs no amendment, flexible GR without cancellations|6,893/17,472 vs 82,553/146,873|−16.8 points [−19.0, −14.5]|
|Same amendment comparison within trading products|1,076/3,988 vs 8,149/11,999|−40.9 points [−47.9, −33.9]|

The [analysis](../scripts/evidence.py) sums each order’s residual contributions to the two rates, preserving within-order covariance. A normal approximation uses a finite cluster correction. These are exploratory intervals under independent orders, not sampling error in the observed census. Shared suppliers or terms may introduce additional dependence. Longer histories also create more opportunity for edits. No causal claim follows.

Robustness check on January to August creations across routes excluding consignment and unknown subcategory. At 60, 90 and 120 days Labels clears 8.6%, 21.0% and 63.5%, against 34.2%, 65.0% and 81.9% elsewhere. The narrowing at 120 days makes terms especially important. An automatic 90-day escalation could overwhelm AP.

### Root causes to test

The observed symptom is repeated commercial changes. Of 26,489 amended items, some may reflect deliberate renegotiation. Of 8,357 with cancellations, some may reflect legitimate returns. A further 19,376 show an immediate repetition or a short return loop. These populations overlap. The workload model includes only recorded user changes.

|Question in the diagnostic sequence|Possible explanation|Discriminating evidence|
|---|---|---|
|Why did the quantity change?|Buyer corrected an order or demand changed.|Compare request revision with edit reason.|
|Why could a correction be necessary?|Order unit differed from supplier pack size.|Compare catalog unit, minimum lot and confirmation.|
|Why did entry permit a mismatch?|Validation may ignore the conversion factor.|Replay the same input in a test tenant.|
|Why might the conversion be stale?|Catalog change and supplier effective dates differ.|Inspect master-data version history.|
|Why could that persist?|Ownership of updates may be unclear.|Check update assignment and aging against agreed targets.|

This is a testable chain, not an established cause. If demand revisions dominate, switch from entry prompts to planning handoff analysis. If one bulk action creates many change records, estimate minutes per action and revise addressable volume. Document 4507007248 has 240 qualifying changes across 76 items. It is a useful starting point for this test.

### Risk and control matrix

|Signal and population|Risk and evidence gap|Proposed control and owner|Monitoring and escalation|
|---|---|---|---|
|655 clear before or without GR|Receipt support may be missing. 585 show cancellations and 566 lack any recorded GR.|Controller traces original postings, reversal links and dates. Require independent review before blocking.|Weekly unresolved count and confirmed share. Escalate missing evidence to receiving.|
|24 clear before or without IR|Invoice link or posting chronology may be incomplete.|AP verifies invoice and clearing IDs, extracts and posting sequence.|Daily queue age. Controller reviews unresolved links.|
|214 gaps above one transformed unit among 151,621 simple items|Amount interpretation, partial fulfillment or a mismatch.|AP compares native currency, quantity, tax basis and unit before applying approved tolerance.|Monthly confirmed differences by cause and a random sample of passes.|
|32,056 complex or insufficient cleared histories|Forced matching could conceal partials or reversals.|ERP lead obtains item-to-invoice bridges and credit references.|Coverage and unmatched amounts in native currency only after validation.|
|32,911 qualifying changes|Manual effort or commercially necessary revisions.|Category owner pilots nonblocking validation with override reasons.|Changes per 100 items, false alerts, touch minutes and service guardrails.|

The largest screened difference, item 4508056684_00001, shows creation 1,140, GR 1,186,867 and IR 12,541 in transformed units. Inspect the source before any inference. A tolerance of 0, 1 or 10 flags 214 simple items, while 100 flags 204. The screen deliberately omits amended, reversed, deleted, adjusted and multi-receipt cases. Neither a pass nor absence from the test proves compliance. Do not accelerate payments without treasury approval. No working capital or recovery benefit is estimated.

### Priorities and future operating model

Use an ordered decision rule. Resolve high-consequence control uncertainty before automation. Prefer reversible, feasible investigations using existing data. Within comparable options prioritize affected volume aligned to the objective. Require a costed, positive cash case and safe pilot before committing capital. Cost and effort are relative planning judgments.

|Priority and owner|Scope and alternative|Impact and fit|Effort, cost and dependency|Decision risk and mitigation|
|---|---|---|---|---|
|1 Controller|Review 679 sequence and 214 value flags instead of adding automatic holds.|Protect match integrity. No recovery booked.|Medium effort, low incremental technology cost. AP analyst and receipt links required.|False positives could disrupt payments. Keep advisory and audit dispositions.|
|2 AP lead|Check Labels terms before asking suppliers to expedite.|Classify 34,150 cases outside the window. No financial credit.|Low effort, existing AP and treasury staff. Need contract and due-date join.|Overly early clearing affects liquidity. Preserve scheduled dates.|
|3 Procurement chief|Test trading product prompts against training alone.|Target 7,633 changes. Measure avoidable labor.|Medium effort. Buyer, master-data steward and ERP analyst. Require valid catalog versions.|Alert fatigue. Pilot in shadow mode and retain reasoned overrides.|
|4 CFO and technology lead|Defer enterprise automation. Compare a native ERP rule to a separate license.|Cross-category scale only after proof. Expected scenario NPV −€18,096.|Higher effort and cost. Need quotes, access review and support ownership.|Benefits may remain capacity. Require budget evidence and tested rollback.|

The [future process](../docs/future.bpmn) routes a validated order to the right matching rule. Receiving supplies the evidence, AP reviews incomplete matches and Treasury retains control of settlement timing. The [current process](../docs/current.bpmn) is a simplified route model. See the [operating guide](../docs/Operating-guide.md) for handoffs, testing and responsibilities.

### Which solution should enter the pilot?

|Option|What to test|Decision rule|
|---|---|---|
|Training and catalog correction|Category lead reviews outdated prices, pack sizes and effective dates. Log valid demand changes separately.|Use as the comparison arm. Stop here if prompts add too little incremental benefit to cover their cost.|
|Native ERP warning|ERP owner replays the order against effective master data. Allow a reasoned override, log rule version and measure response time.|Preferred experiment if existing permissions, audit logging and a tested disable switch are available. Keep approvals intact.|
|External workflow product|Obtain a bounded quote including integration, identity, support and exit. Demonstrate handling of partial receipts and reversals with test data.|Defer procurement unless a documented ERP gap remains and incremental cash benefits exceed incremental costs on the same horizon.|

Start the receipt review with the **70 of 655** flagged items without cancellation events. Separately sample the 585 with cancellations to check whether reversals explain the sequence. An absent cancellation does not confirm a breach. Record source reference, valid exception, unresolved evidence or confirmed issue, reviewer and closure date. Keep the 24 IR alerts in a separate queue.

### Investment appraisal

[Editable model](Business-case.xlsx) · [Driver register](../app/inputs.json) · [Calculation code](../app/finance.js)

|Illustrative assumption|Conservative|Expected|Optimistic|
|---|---:|---:|---:|
|Hourly cost / minutes per change|€30 / 5|€35 / 8|€40 / 12|
|Eligible / adoption|30% / 50%|55% / 75%|75% / 90%|
|Prevention / confidence|30% / 60%|55% / 80%|75% / 95%|
|Cash conversion / cycle reduction|0% / 0%|25% / 5%|60% / 10%|
|Implementation / training|€22k / €6k|€14k / €4k|€11k / €3k|
|Annual license / infrastructure / maintenance|€5k / €1.5k / €4k|€3k / €1k / €2k|€2k / €0.5k / €1.5k|
|Delay / horizon / discount rate|9 mo / 3 yr / 12%|6 mo / 4 yr / 10%|3 mo / 5 yr / 8%|
|Annual hours / gross cash|74 / €0|796 / €6,969|3,166 / €75,975|
|Ownership cost / cash ROI|€59,500 / −100%|€42,000 / −41.9%|€34,000 / 961.4%|
|NPV / year-end payback|−€53,219 / none|−€18,096 / none|€255,789 / year 1|

These deliberately broad stress cases assume the 2018 volume repeats. They are neither quotations nor forecasts. The scenarios change several assumptions and horizons together. Compare alternatives using common horizons in the simulator. The optimistic result stacks favorable inputs and should not anchor a budget.

**Unit economics.** Minutes × wage / 60 gives expected labor cost of €4.67 per edit. Multiply annual events by eligibility, adoption, conditional prevention and delivery confidence once each. The expected result is 5,973 avoided changes. Multiply by minutes / 60 for hours and by wage for €27,876 in capacity. Only the fraction converted into lower expenses becomes cash. A modeled median change from 77.0 to 73.1 days has zero financial credit. These are separate levers.

**Cash schedule.** Pay implementation and training at inception. Year-one benefit share is (12 − launch delay) / 12. Later years use full gross cash. Deduct full recurring costs every year. Ownership cost is initial plus recurring costs over the horizon. ROI divides cumulative net cash by ownership cost. NPV discounts each net year-end flow at the selected rate and deducts inception cost. Payback is the first year end with nonnegative cumulative cash. No residual value, tax, inflation, growth or capital release. Cash break-even divides discounted costs by discounted gross capacity at 100% conversion. At 48.9% the expected case breaks even. At 50% NPV is just €826. With no conversion, NPV is −€37,019.

**Pilot scale matters.** The full scenario uses all 32,911 changes. At 7,633 trading changes and identical expected rates the opportunity is about 185 hours and €1,616 gross annual cash, below annual running costs alone. Use existing tools for discovery. Obtain current volume, measured touch time, actual staffing commitments and quotes before repricing any implementation.

### How many actions do the edits represent?

The [workload query](../scripts/workload.sql) finds **12,434 of 32,911 edits** sharing a document, UTC timestamp, user and activity across multiple lines. One group spans 159 lines. A single update could generate many events. Timestamp precision can also collapse separate actions. The log cannot distinguish these explanations.

|Assumed effort unit|Annual units|Modeled hours|NPV at 25% conversion|NPV at 50%|Break-even conversion|
|---|---:|---:|---:|---:|---:|
|One effort per edit|32,911|796|−€18,096|+€826|48.9%|
|One effort per group|23,383|566|−€23,575|−€10,130|68.8%|

All other expected assumptions stay fixed. The second row tests sensitivity and is neither an observed labor count nor a lower bound. In the proposed trading-products pilot alone, 7,633 edits form 4,434 groups. At the same rates this reduces modeled gross cash from €1,616 to €939 a year. Even before upfront cost, that falls short of €6,000 annual running cost.

Ask buyers to time both single-line and bulk changes, capturing action ID, active minutes, lines affected and preventability. Estimate the fixed time per action plus incremental time per line. Reconcile action counts to the ERP audit trail. Finance should replace the volume and time assumptions together and test the result against a named, removable expense. Use [Summary rows 30–32](Business-case.xlsx) to reproduce the sensitivity.

### Implementation and benefits

Weeks 1–2 establish the reason taxonomy, replay control flags and sample terms. Weeks 3–4 compare the current process to proposed prompts in read-only replay. Weeks 5–8 run a limited buyer trial only with authorization. Review leading indicators weekly. Allow 90 days of observation before comparing final clearance outcomes. Months 3–6 verify economics and safety. Months 6–12 consider a second category only after passing the gates in the operating guide. No implementation has occurred.

**Source and reuse.** B.F. van Dongen, [BPI Challenge 2019](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), 4TU Centre for Research Data, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Derived groupings, screens and business case by Harshad Agrawal. [Technical approach and limitations](../docs/Methods.md).
