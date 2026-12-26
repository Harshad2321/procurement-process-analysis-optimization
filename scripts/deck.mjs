import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";
import model from "../app/finance.js";
const skill = process.env.SLIDES_SKILL;
const helper = (f) =>
  import(pathToFileURL(path.join(skill, "container_tools", f + ".mjs")).href);
const {
  makeSpeakerNotesParagraphs,
  finalizePresentation,
  applyPresentationChartFont,
} = await helper("artifact_tool_utils");
const { defineLayoutSlot, fillLayoutSlot, addSlideNumber } = await helper(
  "native_layout_slots",
);
const d = JSON.parse(await fs.readFile("reports/evidence.json")),
  drivers = JSON.parse(await fs.readFile("app/inputs.json"));
const m = [1, 2, 3].map((i) =>
  model(
    d.base[3],
    d.base[4],
    drivers.map((r) => r[i]),
  ),
);
const fmt = (n) => Math.round(n).toLocaleString("en-US"),
  money = (n) => (n < 0 ? "−" : "") + "€" + fmt(Math.abs(n));
const p = Presentation.create({ slideSize: { width: 1280, height: 720 } });
const fontFamily = "Arial",
  fontPolicy = { basis: "design", families: [fontFamily] },
  ink = "#122E49",
  teal = "#006E69",
  muted = "#425F73";
const style = (size, bold = false, color = ink) => ({
  typeface: fontFamily,
  fontSize: size + "pt",
  bold,
  color,
  verticalAlignment: "middle",
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
});
const pos = (left, top, width, height) => ({ left, top, width, height });
const master = p.masters.add("Analysis"),
  layout = p.layouts.add("Decision and evidence");
layout.setParentLayoutId(master.id);
const slot = (name, type, index, position, style) =>
  defineLayoutSlot(layout, { name, type, index, position, style });
const title = slot("Title", "title", 0, pos(64, 48, 1152, 66), style(31, true));
const sub = slot("Subtitle", "body", 1, pos(64, 123, 1152, 67), {
  ...style(18, false, muted),
  verticalAlignment: "top",
});
addSlideNumber(master, {
  position: pos(1170, 658, 46, 24),
  style: style(11, false, muted),
});
const source =
  "B.F. van Dongen, BPI Challenge 2019, 4TU Centre for Research Data, CC BY 4.0";
const doi = "https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1";
const challenge =
  "https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/";
const workbooks = [];
const tables = [],
  charts = [],
  chartSources = {};
let slide;
function text(name, value, x, y, w, h, size, bold = false, color = ink) {
  const q = slide.shapes.add({
    geometry: "textbox",
    name,
    position: pos(x, y, w, h),
    fill: "none",
    line: { style: "solid", fill: "none", width: 0 },
  });
  q.text = value;
  q.text.style = style(size, bold, color);
}
function notes(cue, loc) {
  slide.speakerNotes.text = makeSpeakerNotesParagraphs({
    cues: [cue],
    sources: [source + " " + doi, loc],
  });
}
function page(head, desc, cue, loc, credit = source) {
  if (head.endsWith(".") || desc.endsWith(".")) throw Error(head);
  slide = p.slides.add({ layoutId: layout.id });
  slide.background.fill = "#FFFFFF";
  fillLayoutSlot(slide, title, head);
  fillLayoutSlot(slide, sub, desc);
  text("Source", credit, 64, 657, 1070, 24, 10, false, muted);
  notes(cue, loc);
}
function takeaway(s) {
  text("Interpretation", s, 64, 535, 1152, 92, 19, true, teal);
}
function table(values, widths, right = []) {
  tables.push(p.slides.items.length);
  const t = slide.tables.add({
    rows: values.length,
    columns: widths.length,
    left: 64,
    top: 218,
    width: 1152,
    height: 285,
    columnWidths: widths,
    values,
  });
  t.borders.assign({ style: "solid", fill: "#FFFFFF", width: 2 });
  values.forEach((row, i) => {
    t.rows[i].height = 284 / values.length;
    row.forEach((_, j) => {
      let c = t.getCell(i, j);
      c.fill = i === 0 ? ink : i % 2 ? "#EAF1F5" : "#F5F8FA";
      c.text.style = {
        ...style(16, i === 0 || j === 0, i ? ink : "#FFFFFF"),
        alignment: right.includes(j) ? "right" : "left",
      };
    });
  });
}
function chart(cats, vals, measure, loc) {
  workbooks.push({ cats, vals, measure, loc });
  charts.push(p.slides.items.length);
  chartSources["ppt/charts/chart" + charts.length + ".xml"] = loc;
  const ch = slide.charts.add("bar", {
    position: pos(65, 195, 1140, 326),
    categories: cats,
    series: [{ name: measure, values: vals, fill: teal }],
    hasLegend: false,
    dataLabels: {
      showValue: true,
      position: "outEnd",
      numberFormatCode: "#,##0",
      numberFormatSourceLinked: false,
      textStyle: { fontSize: "16pt", bold: true },
    },
    xAxis: { textStyle: { fontSize: "14pt" } },
    yAxis: {
      min: 0,
      numberFormatCode: "#,##0",
      textStyle: { fontSize: "12pt" },
      majorGridlines: { style: "solid", fill: "#D6E3EC", width: 1 },
    },
  });
  applyPresentationChartFont(ch, { fontFamily });
}
function points(list) {
  list.forEach(([a, b], i) => {
    let y = 211 + 132 * i;
    text("Panel heading", a, 64, y, 344, 90, 21, true, teal);
    text("Recommendation", b, 430, y, 775, 90, 18);
  });
}
slide = p.slides.add();
slide.background.fill = ink;
text(
  "Context",
  "INDEPENDENT CONSULTING CASE STUDY",
  76,
  102,
  1100,
  45,
  15,
  true,
  "#8CE0D2",
);
text(
  "Title",
  "Procurement Process Analysis\n& Optimization",
  72,
  200,
  1140,
  185,
  48,
  true,
  "#FFFFFF",
);
text(
  "Subtitle",
  "A review of purchase orders, invoice clearing and the case for automation",
  76,
  417,
  1120,
  65,
  20,
  false,
  "#D7E6EB",
);
text("Author", "Harshad Agrawal", 76, 590, 950, 55, 18, true, "#FFFFFF");
notes(
  "Which problems justify intervention, and what would it take for a pilot to pay for itself?",
  challenge,
);
page(
  "Test the causes before funding automation",
  "The proposed eight-week review would leave payment controls in place",
  "Ask Finance to identify a budget line that could fall if buyers spend less time on amendments.",
  "Business-case.xlsx, Summary B7:E24. Analysis in reports/evidence.json.",
);
points([
  [
    "Finance",
    "Check contractual due dates for Labels. This group accounts for 40.6% of items outside the 90-day window.",
  ],
  [
    "Procurement",
    "Test price and pack-size prompts on trading products. This group had 7,633 qualifying user edits.",
  ],
  [
    "Investment decision",
    "Defer a broad rollout. The expected scenario has a four-year cash NPV of −€18,096.",
  ],
]);
page(
  "The log follows items across 76,349 orders",
  "The review covers 1,595,923 events across 251,734 items in a multinational procurement operation",
  "An order can have several lines. Ask which identifier would tie an invoice to each shipment.",
  challenge,
);
table(
  [
    ["Question", "Evidence available", "What remains unknown"],
    [
      "How does work flow?",
      "42 activities and their timestamps",
      "Active handling time",
    ],
    [
      "When does an item clear?",
      "First recorded invoice clearing",
      "Bank payment and due date",
    ],
    [
      "Do amounts agree?",
      "Transformed event values",
      "Actual monetary exposure",
    ],
    [
      "Who performs the work?",
      "User and batch identifiers",
      "Department and approval rights",
    ],
  ],
  [342, 449, 361],
);
takeaway(
  "Use item histories to direct a source-document review. The log alone cannot establish a breach.",
);
page(
  "Four matching routes need different controls",
  "The goods receipt and verification flags distinguish the two three-way routes",
  "An invoice may arrive first on the flexible route. Consignment settlement sits outside the item history.",
  challenge,
);
table(
  [
    ["Route", "Order items", "Expected handling"],
    ...d.route.map((r, i) => [
      r[0],
      fmt(r[1]),
      [
        "Allow invoice entry first. Check goods before clearing.",
        "Check goods before recording the invoice.",
        "Match the invoice against the order.",
        "Follow the separate settlement process.",
      ][i],
    ]),
  ],
  [250, 185, 717],
  [1],
);
takeaway(
  "A single rule requiring every invoice to follow a goods receipt would misclassify valid work.",
);
page(
  "Two common paths show different clearance rates",
  "The log contains 11,973 exact activity sequences. The two paths below differ in event order",
  "Invoice creation by the supplier differs from invoice receipt in accounts payable. These completed paths include future information.",
  "Case variants 8032 and 5027, scripts/model.sql. Eligible items were created January to September 2018.",
);
table(
  [
    ["After item creation", "All items", "Eligible items", "Within 90 days"],
    ["Supplier creates invoice before GR posting", "50,286", "48,792", "74.7%"],
    ["GR posting precedes invoice creation", "30,798", "29,139", "52.3%"],
  ],
  [580, 162, 195, 215],
  [1, 2, 3],
);
takeaway(
  "Both paths end with invoice receipt and clearing. Contract mix could explain the difference.",
);
page(
  "Invoice receipt to clearing accounts for the most time",
  "Total elapsed days across adjacent events, in thousands, after screening extreme dates",
  "Intervals include contractual waits. Never convert the total to labor savings.",
  "reports/evidence.json, edges. Each pair is adjacent in one item history.",
);
chart(
  [
    "Invoice to clear",
    "Goods to invoice",
    "Unblock to clear",
    "Order to issue",
    "Issue to receipt",
  ],
  d.edges.slice(0, 5).map((r) => Math.round(r[4] / 1000)),
  "Thousands of elapsed days",
  "BPI 2019 derived transitions, evidence.json edges 1–5. Issue means supplier invoice creation.",
);
takeaway(
  "The median direct interval from invoice receipt to clearing is 36.1 days. Check due dates before trying to shorten it.",
);
page(
  "Just over half of eligible items clear in 90 days",
  "The comparison covers 182,690 items created from January through September 2018, excluding consignment",
  "Later cohorts have shorter follow-up. A missing end point can reflect deletion or incomplete observation.",
  "cases.hit, cases.nc and cases.mature in scripts/model.sql.",
);
table(
  [
    ["First observed clearing", "Items", "Share of eligible items"],
    ["Within 90 days", "98,514", "53.9%"],
    ["After 90 days", "67,137", "36.7%"],
    ["No clearing in the log", "17,039", "9.3%"],
  ],
  [555, 250, 347],
  [1, 2],
);
takeaway(
  "The 90-day window supports consistent comparison. Contractual deadlines may differ.",
);
page(
  "Labels account for 40.6% of items outside 90 days",
  "The five largest groups by item count outside the window, out of 84,176 across all groups",
  "Labels contributed 34,150 of 43,243 eligible items in that category. Ask which terms apply to those purchases.",
  "Business-case.xlsx, Evidence B17:F22.",
);
chart(
  [
    "Labels",
    "Trading products",
    "Metal containers",
    "Resale products",
    "Plastic containers",
  ],
  d.category.slice(0, 5).map((r) => r[3]),
  "Items outside 90 days",
  "Business-case.xlsx, Evidence B18:E22. Container labels refer to containers under 30 L.",
);
takeaway(
  "For simple matches in this cohort, the median from invoice receipt to clearing was 90.1 days for Labels and 23.8 days for resale products.",
);
page(
  "Supplier mix warrants a terms review",
  "The three suppliers with the most items outside 90 days all have Labels as their most frequent subcategory",
  "Supplier IDs are anonymous. Compare within the same category, route and terms before discussing supplier performance.",
  "reports/evidence.json, vendor. Ranking uses missed counts.",
);
table(
  [
    ["Supplier ID", "Eligible items", "Outside 90 days", "Within 90 days"],
    ...d.vendor
      .slice(0, 3)
      .map((r) => [
        r[0],
        fmt(r[2]),
        fmt(r[3]),
        (100 * (1 - r[3] / r[2])).toFixed(1) + "%",
      ]),
  ],
  [324, 274, 276, 278],
  [1, 2, 3],
);
takeaway(
  "Ask accounts payable to compare planned settlement dates and actual clearing for supplier 0136 first.",
);
page(
  "Amended items clear less often within 90 days",
  "Flexible three-way items created in January to September 2018, excluding items with cancellations",
  "The approximate 95% interval for the difference runs from −19.0 to −14.5 points with clustering by order. Longer cases also have more time to change.",
  "reports/evidence.json, amend. See scripts/evidence.py for document clustering.",
);
table(
  [
    ["Item history", "Eligible items", "Within 90 days", "Clearance rate"],
    ["Price or quantity change", "17,472", "6,893", "39.5%"],
    ["Neither change", "146,873", "82,553", "56.2%"],
  ],
  [410, 238, 257, 247],
  [1, 2, 3],
);
takeaway(
  "The 16.8 percentage point gap justifies sampling amendments. The comparison cannot show that edits caused the delay.",
);
page(
  "Trading products lead the amendment workload",
  "User price and quantity changes during 2018 after removing identical repeat events",
  "Inspect purchase document 4507007248 for a high-volume example. Check whether one bulk action generated many events.",
  "reports/evidence.json, category. The full population includes 32,911 qualifying changes.",
);
let top = [...d.category].sort((a, b) => b[4] - a[4]).slice(0, 5);
chart(
  [
    "Trading products",
    "Labels",
    "Resale products",
    "Metal containers",
    "Plastic containers",
  ],
  top.map((r) => r[4]),
  "Qualifying changes",
  "Business-case.xlsx, Evidence B18:F22. Ranked by user changes in 2018.",
);
takeaway(
  "Supplier 0197 accounts for 3,011 of the 7,633 trading product changes. Sample this combination first.",
);
page(
  "Cancellations complicate most receipt alerts",
  "The first applicable sequence rule flagged 679 items across the full log",
  "A later reversal can change the history available to the reviewer. Obtain the linked posting IDs before escalating.",
  "reports/evidence.json, control. Receipt timing uses first occurrences.",
);
table(
  [
    ["Sequence alert", "Items", "Also show cancellations"],
    ["Clearing before or without goods receipt", "655", "585"],
    ["Clearing before or without invoice receipt", "24", "3"],
  ],
  [624, 170, 358],
  [1, 2],
);
takeaway(
  "Review the reversal chain and posting dates. Keep these alerts advisory until the controller confirms their accuracy.",
);
page(
  "A narrow value test flags 214 items",
  "The screen compares order creation with a single invoice and any required goods receipt",
  "The largest gap is on item 4508056684_00001. Verify the interpretation of cumulative values and the unit of measure.",
  "reports/evidence.json, recon and sensitivity. The gap is the largest pairwise difference.",
);
table(
  [
    ["Disposition", "Items", "Next step"],
    [
      "Values agree within one unit",
      "151,407",
      "Sample for missed exceptions.",
    ],
    ["Gap above one unit", "214", "Check source amounts and currency."],
    [
      "Complex or insufficient history",
      "32,056",
      "Obtain receipt and invoice links.",
    ],
    [
      "No clear or separate settlement",
      "68,057",
      "Separate open items from consignment.",
    ],
  ],
  [432, 168, 552],
  [1],
);
takeaway(
  "The source transforms monetary values. No loss estimate enters the business case.",
);
const fin =
  "Harshad Agrawal, illustrative amendment prevention model using BPI Challenge 2019 volume";
page(
  "The expected case releases 796 hours a year",
  "All rates and costs are assumptions. The model counts only prevented price and quantity changes",
  "Validate minutes per distinct human action. Bulk changes could reduce the opportunity substantially.",
  "Business-case.xlsx, Assumptions D8:D23 and Economics D8:D14.",
  fin,
);
table(
  [
    ["Step", "Expected assumption", "Annual result"],
    ["Select changes", "55% eligible and 75% adoption", "13,576 changes"],
    [
      "Apply prevention and delivery risk",
      "55% avoided and 80% confidence",
      "5,973 avoided",
    ],
    ["Value time", "8 minutes each at €35 per hour", "€27,876 of capacity"],
    ["Identify cash reductions", "25% of labor value", "€6,969 gross cash"],
  ],
  [427, 446, 279],
  [2],
);
takeaway(
  "Annual costs of €6,000 leave €969 per full year to recover an initial €18,000 outlay.",
);
page(
  "Only the optimistic case recovers the investment",
  "Scenarios vary in cost, uptake and horizon. They describe possible outcomes without assigning probabilities",
  "The optimistic case combines favorable assumptions. It should not anchor the budget.",
  "Business-case.xlsx, Summary B7:E16 and Forecast B18:G29.",
  fin,
);
table(
  [
    ["Scenario", "Horizon", "Ownership cost", "Cash NPV", "Cash ROI"],
    ...m.map((r, i) => [
      ["Conservative", "Expected", "Optimistic"][i],
      r.flows.length + " years",
      money(r.tco),
      money(r.npv),
      r.roi.toFixed(1) + "%",
    ]),
  ],
  [267, 172, 246, 260, 207],
  [1, 2, 3, 4],
);
takeaway(
  "At a 10% discount rate and a six-month launch delay, the expected case ends year four €17,609 short before discounting.",
);
page(
  "Break-even requires 48.9% cash conversion",
  "Expected assumptions held constant over four years, with a 10% discount rate",
  "Ask for an overtime line, external contract or funded vacancy that could actually be reduced.",
  "Business-case.xlsx, Summary B18:G32. Grouping 32,911 edits by purchase document, timestamp, user and activity yields 23,383 groups. One action per group is an assumption.",
  fin,
);
table(
  [
    [
      "Cash share of released capacity",
      "Annual gross cash",
      "Four-year cash NPV",
    ],
    ...[0, 25, 50, 75].map((v) => {
      let x = drivers.map((r) => r[2]);
      x[6] = v;
      let r = model(d.base[3], d.base[4], x);
      return [v + "%", money(r.cash), money(r.npv)];
    }),
  ],
  [503, 295, 354],
  [1, 2],
);
takeaway(
  "At 50% conversion, NPV falls from +€826 to −€10,130 if simultaneous line edits take one action. Time the work before investing.",
);
const proposal =
  "Harshad Agrawal, proposed operating model for the independent BPI Challenge 2019 case study";
page(
  "Keep buyers responsible for exceptions",
  "Proposed process changes would preserve existing approval authority and settlement rules",
  "Start by replaying historical orders without changing production records.",
  "Final report, Future operating model.",
  proposal,
);
points([
  [
    "Before order entry",
    "Check price validity and pack size. A buyer reviews the suggestion and records a reason for any override.",
  ],
  [
    "During matching",
    "Apply the route rule. Accounts payable links partial receipts and reversals to the correct invoice before resolving a flag.",
  ],
  [
    "Before settlement",
    "Compare the planned date to the contract. Route unresolved differences to the controller and retain an audit trail.",
  ],
]);
page(
  "Eight weeks can test effort and adoption",
  "Proposed sequence for procurement, accounts payable and technology teams",
  "Read the 90-day outcome only after the last enrolled order has enough follow-up.",
  "Final report, Implementation and benefits.",
  proposal,
);
table(
  [
    ["Timing", "Lead", "Evidence required"],
    [
      "Weeks 1 and 2",
      "Controller",
      "Terms, receipt references and a time study",
    ],
    ["Weeks 3 and 4", "ERP lead", "Alert accuracy from a historical replay"],
    [
      "Weeks 5 to 8",
      "Category lead",
      "Edits per 100 items against a comparison group",
    ],
    [
      "Months 3 to 6",
      "Finance",
      "Verified expense reductions and mature outcomes",
    ],
  ],
  [247, 242, 663],
);
takeaway(
  "Stop if a serious control incident occurs. Expand only after measured costs and cash reductions yield positive NPV.",
);
page(
  "Decisions for the steering committee",
  "The immediate request covers discovery and pilot design only",
  "Ask each sponsor to nominate a decision owner. No approval or realized outcome is implied.",
  "Final report, decision rights and operating safeguards.",
  proposal,
);
points([
  [
    "CFO",
    "Assign a finance lead to verify the cash mechanism and set a spending ceiling before any purchase.",
  ],
  [
    "Procurement chief",
    "Nominate a trading products buyer and a comparison group. Agree how to classify legitimate amendments.",
  ],
  [
    "COO and technology lead",
    "Authorize read-only discovery subject to access review. Return with a costed pilot design and a rollback plan.",
  ],
]);
let root = process.cwd(),
  candidatePath = path.resolve("data/candidate.pptx"),
  finalPath = path.resolve("data/final/v-" + Date.now() + ".pptx");
await (await PresentationFile.exportPptx(p)).save(candidatePath);
import { Workbook, SpreadsheetFile } from "@oai/artifact-tool";
import { execFileSync } from "node:child_process";
for (let [i, { cats, vals, measure, loc }] of workbooks.entries()) {
  let book = Workbook.create({ defaultFont: fontFamily }),
    sh = book.worksheets.add("Chart Data");
  sh.getRange("A1:B6").values = [
    ["Group", measure],
    ...cats.map((c, j) => [c, vals[j]]),
  ];
  sh.getRange("A8").values = [["Source: " + loc]];
  sh.getRange("A1:B8").format.font = { name: fontFamily, size: 11 };
  sh.getRange("A1:B1").format.font.bold = true;
  sh.getRange("A1:B1").format.columnWidth = 40;
  book.recalculate();
  await (
    await SpreadsheetFile.exportXlsx(book)
  ).save("data/package" + (i ? i + 1 : "") + ".xlsx");
}
execFileSync(process.env.RUNTIME_PYTHON, ["scripts/embed.py"]);
candidatePath = path.resolve("data/authored.pptx");
let ct = (f) => path.join(skill, "container_tools", f + ".py");
await finalizePresentation({
  workspaceDir: root,
  candidatePath,
  finalPath,
  pythonExecutable: process.env.RUNTIME_PYTHON,
  integrityValidatorPath: ct("inspect_presentation_package_integrity"),
  layoutValidatorPath: ct("inspect_presentation_layout_geometry"),
  layoutArgs: [
    "--expected-slide-size-emu",
    "12192000,6858000",
    "--validate-bullet-geometry",
    ...tables.flatMap((n) => ["--require-native-table-slide", String(n)]),
  ],
  requiredNativeTableOwnerSlides: tables,
  requiredNativeChartOwnerSlides: charts,
  materializeLiteralChartWorkbooks: true,
  maxTotalSlideCount: 25,
  fontPolicy,
  verifyArtifactToolImport: true,
  receiptPath: path.resolve("data/deck-validation-" + Date.now() + ".json"),
});
await fs.copyFile(finalPath, "reports/Steering-committee.pptx");
