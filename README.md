# Procurement Process Analysis & Optimization

**Harshad Agrawal · Independent consulting case study · Python, SQL, DuckDB, Excel and PowerPoint**

Should a procurement team automate amendments or investigate long invoice clearing intervals first? I reconstructed **1,595,923 events across 251,734 items** and found different concentrations of long clearing intervals and commercial changes. The proposed decision is to verify terms and run a narrow pilot. The illustrative expected case loses €18,096 in present value over four years.

[Steering committee deck](reports/Steering-committee.pptx) · [Financial model](reports/Business-case.xlsx) · [Final report](reports/Final-report.md) · [Portfolio and interview guide](docs/Portfolio.md) · [Progress and tests](PROGRESS.md) · [Reviewer runbook](docs/Reviewer-runbook.md)

![Executive overview showing clearance, amendment and control measures](docs/view0.png)

### What the evidence supports

|Finding|Decision|
|---|---|
|98,514 of 182,690 eligible lines cleared within 90 days. Labels account for 34,150 of 84,176 outside the window.|Join due dates before interpreting a delay.|
|26,489 lines show price or quantity changes. Trading products account for 7,633 qualifying changes in 2018.|Test catalog and pack-size prompts with buyers. Verify whether a single action creates many events.|
|585 of 655 GR sequence alerts also involve cancellation events.|Reconstruct reversals before proposing a hard stop.|
|214 of 151,621 simple matches show a difference above one transformed unit.|Inspect original documents. There is no basis to infer financial loss.|
|At 25% cash conversion, modeled capacity of 796 hours yields €6,969 gross cash a year. Break-even requires 48.9%.|Require a removable expense and a positive business case before rollout.|

**The decision changes with the unit of work.** At 50% cash conversion, the four-year NPV is +€826 if each edit takes separate effort. Grouping simultaneous edits by document, user and activity gives 23,383 potential actions and −€10,130 NPV. Time a sample of bulk changes before committing funds. [See the workload test](reports/Final-report.md#how-many-actions-do-the-edits-represent).

The observation threshold is analytical. The historical extract cannot prove late payment, employee effort or supplier fault. No company commissioned this work. All interventions and monetary projections are hypothetical.

### Run locally

Use Python 3.12 from this directory. The prepared local workspace only needs the last command if dependencies and data/mart.db are already present. A fresh clone needs internet access for public dependencies and the 17 MB compressed log. Reserve about 2 GB scratch space plus headroom.

~~~sh
python -m venv .venv
# Windows PowerShell
.venv/Scripts/Activate.ps1
# macOS or Linux instead
# source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/review.py prepare
python scripts/review.py serve
~~~

Open [the local application](http://127.0.0.1:8079). Stop with Ctrl+C before rebuilding. The dashboard works without a cloud account. To run without activating a Windows environment, replace python with .venv/Scripts/python.exe after creating it.

### Follow the investigation

Pin a cohort and select a subcategory. Explore the flow, click an edge, then open an item. Reset before switching questions. Review workload, exceptions and value screens separately. In Business case, compare 25% and 50% cash conversion. CSV export follows the active table page. [Operating guide, requirements, RACI, UAT and change plan](docs/Operating-guide.md).

![Interactive directly-following graph and modal variant](docs/view2.png)

~~~mermaid
flowchart LR
  PO[Order item] --> R{Route}
  R -->|GR first| G[Goods receipt]
  G --> I[Invoice receipt]
  R -->|Flexible| F[Both receipts in either order]
  R -->|Two way| T[Invoice against order]
  R -->|Consignment| C[Goods and separate settlement]
  I --> M[Review match]
  F --> M
  T --> M
  M --> X[Clear invoice]
~~~

[Editable current BPMN](docs/current.bpmn) · [Proposed BPMN](docs/future.bpmn). Simplified reference flows omit exceptions and do not claim every trace finishes. The application exposes empirical paths, repeated events and transition volumes.

### Engineering approach

~~~mermaid
flowchart LR
  A[XES] --> B[Streaming parser]
  B --> C[DuckDB items and events]
  C --> D[Case facts and variant dimension]
  D --> E[Read-only API and dashboard]
  D --> F[Statistical exhibits and Office files]
  B --> G[Independent replay]
~~~

The event fact uses item plus source sequence. The line fact aggregates before comparisons. The [technical handbook](docs/Methods.md) documents lineage, dictionary, KPIs and quality rules. [SQL transformations](scripts/model.sql) use ordered windows, explicit matching routes and precise event timestamps. [Evidence](reports/evidence.json) includes order-clustered uncertainty and threshold checks. The repository contains the published exhibits and reproducible analytics. The Office builders additionally use the Codex primary runtime and presentation helpers. They are optional for running or testing the product.

![Interactive financial scenario editor](docs/view10.png)

### Verification

~~~sh
python -m pip install playwright==1.66.1
python scripts/review.py verify --replay --browser
python -m scripts.perf
python scripts/process.py
~~~

The browser test uses installed Microsoft Edge. Omit `--browser` to skip it. On Linux install Chromium with python -m playwright install --with-deps chromium and run `CHANNEL='' python scripts/review.py verify --replay --browser`. Tests start their own loopback server. Node 22+ is only needed for the standalone financial test. See [execution record](PROGRESS.md), [performance](reports/benchmark.json), [query timings](reports/latency.json) and [independent replay](reports/replay.json).

### Deployment

Build after creating the mart. No source log or credentials are needed inside the container.

~~~sh
docker build -t procurement-review:local .
docker run --rm --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /tmp --memory 2g --cpus 2 -p 127.0.0.1:8079:8079 procurement-review:local
~~~

GET /healthz exposes liveness. GET /readyz checks the expected item and event counts and is used by the Docker health check. See the [reviewer runbook](docs/Reviewer-runbook.md) for the demo and operational checks. Use local hosting and the static exhibits for interviews to avoid cloud spend. A small internal pilot could use a single existing private VM with a read-only volume and an authenticated reverse proxy. Rebuild offline and switch snapshots between restarts. Do not expose the development HTTP server directly to the internet. See [deployment limitations](PROGRESS.md). Future extensions need a governed invoice bridge, due dates, current labor measurements and auditable reviewer feedback. No paid hosting is configured.

### Attribution

B.F. van Dongen, [Dataset BPI Challenge 2019](https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1), 4TU Centre for Research Data, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Derived aggregates, screenshots, screens and case analysis by Harshad Agrawal. [Original challenge and process semantics](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/).
