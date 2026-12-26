import { Workbook, SpreadsheetFile, FileBlob } from "@oai/artifact-tool";
import fs from "node:fs/promises";
import model from "../app/finance.js";
const load = async (p) => JSON.parse(await fs.readFile(p, "utf8"));
const data = await load("reports/evidence.json"),
  input = await load("app/inputs.json");
const w = Workbook.create({ defaultFont: "Helvetica Neue" }),
  names = ["Summary", "Assumptions", "Economics", "Forecast", "Evidence"];
const [s, a, b, t, h] = names.map((k) => w.worksheets.add(k));
const cases = ["Conservative", "Expected", "Optimistic"],
  cols = "CDE";
const R = (sh, addr) => sh.getRange(addr),
  V = (sh, addr, x) => (R(sh, addr).values = [[x]]),
  F = (sh, addr, x) => (R(sh, addr).formulas = [["=" + x]]);
const N = '#,##0;(#,##0);"-"',
  P = "0.0%;(0.0%);0.0%",
  E = '"€"#,##0;("€"#,##0);"-"',
  D = '#,##0.0;(#,##0.0);"-"';
function band(sh, r, arr) {
  const z = sh.getRangeByIndexes(r - 1, 1, 1, arr.length);
  z.values = [arr];
  z.format.fill = "#E5EEF2";
  z.format.font.bold = true;
  z.format.horizontalAlignment = "center";
  V(sh, "A" + r, "x");
  R(sh, "A" + r).format.font.color = "#B4C6D0";
}
function edit(z) {
  z.format.font.color = "#114EB6";
  z.format.fill = "#FFF1CC";
}
const titles = [
  "Amendment prevention",
  "Pilot assumptions",
  "Financial comparison",
  "Annual cash flow",
  "Observed workload",
];
for (let [i, sh] of [s, a, b, t, h].entries()) {
  sh.showGridLines = false;
  let z = R(sh, "A1:J38");
  z.format.font = { name: "Helvetica Neue", size: 10, color: "#142939" };
  z.format.rowHeight = 18;
  z.format.verticalAlignment = "center";
  R(sh, "A1").format.columnWidth = 2;
  R(sh, "B1").format.columnWidth = 39;
  R(sh, "C1:J1").format.columnWidth = 17;
  R(sh, "C5:J38").format.horizontalAlignment = "right";
  V(sh, "B2", titles[i]);
  V(sh, "B3", names[i]);
  R(sh, "B2").format.font = {
    name: "Helvetica Neue",
    size: 14,
    bold: true,
    color: "#104855",
  };
  R(sh, "B2:J2").format.borders = {
    bottom: { style: "thin", color: "#78A3B0" },
  };
  R(sh, "B2").format.rowHeight = 26;
  if (i !== 4) {
    V(sh, "B5", "Case selected");
    if (i) F(sh, "C5", "Summary!C5");
    else V(sh, "C5", "Expected");
    R(sh, "C5").format.horizontalAlignment = "center";
    R(sh, "C5").format.font.color = "#047451";
  }
}
edit(R(s, "C5"));
R(s, "C5").dataValidation = { rule: { type: "list", values: cases } };
V(
  h,
  "B5",
  "B.F. van Dongen, BPI Challenge 2019, 4TU. CC BY 4.0. Derived item and event counts.",
);
F(
  h,
  "B6",
  'HYPERLINK("https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1","4TU dataset record")',
);
R(h, "B6").format.font.underline = "single";
for (let [r, k] of [
  [8, "route"],
  [17, "category"],
]) {
  band(h, r, [
    k === "route" ? "Matching route" : "Top groups by missed window",
    "Items",
    "Eligible",
    "Outside 90 d",
    "Changes",
    "Median days",
    "Amended",
  ]);
  const rows = data[k]
    .slice(0, k === "route" ? 4 : 10)
    .map((v) => [...v.slice(0, 5), v[5], v[7]]);
  h.getRangeByIndexes(r, 1, rows.length, 7).values = rows;
  R(h, "C" + (r + 1) + ":H" + (r + rows.length)).setNumberFormat(N);
  R(h, "G" + (r + 1) + ":G" + (r + rows.length)).setNumberFormat(D);
}
V(h, "B13", "All routes");
for (let c of "CDEFH") {
  F(h, c + 13, "SUM(" + c + "9:" + c + "12)");
  R(h, c + 13).setNumberFormat(N);
}
V(h, "B14", "Median days to first clear");
V(h, "C14", data.base[4]);
R(h, "C14").setNumberFormat(D);
V(
  h,
  "B29",
  "Eligible items were created in January to September 2018 and exclude consignment.",
);
V(
  h,
  "B30",
  "Changes count user price and quantity edits during 2018 after exact repeats are removed.",
);
V(
  h,
  "B31",
  "Median days use observed clears only. Blank cells have no eligible observation.",
);
V(
  h,
  "B32",
  "The model assumes that the observed change volume recurs annually.",
);
F(a, "D5", "MATCH(C5,C7:E7,0)");
band(a, 7, ["Illustrative inputs", ...cases, "Selected", "Minimum", "Maximum"]);
for (let [j, row] of input.entries()) {
  let r = 8 + j,
    pct = row[0].includes("%"),
    scale = pct ? 100 : 1;
  V(a, "B" + r, row[0].replace(" · ", " in ").replace(" in %", ""));
  R(a, "C" + r + ":E" + r).values = [row.slice(1, 4).map((x) => x / scale)];
  F(a, "F" + r, "CHOOSE($D$5,C" + r + ",D" + r + ",E" + r + ")");
  V(a, "G" + r, j === 15 ? 1 : 0);
  V(a, "H" + r, row[4] / scale);
  R(a, "C" + r + ":H" + r).setNumberFormat(pct ? P : N);
  a.dataValidations.add({
    range: "C" + r + ":E" + r,
    rule: {
      type: j === 13 || j === 15 ? "whole" : "decimal",
      operator: "between",
      formula1: j === 15 ? 1 : 0,
      formula2: row[4] / scale,
    },
  });
}
edit(R(a, "C8:E23"));
V(a, "B24", "Input check");
for (let c of cols) {
  const invalid = input
    .map((_, j) => {
      let r = j + 8;
      return c + r + "<$G" + r + "," + c + r + ">$H" + r;
    })
    .join(",");
  F(
    a,
    c + 24,
    "IF(OR(COUNT(" +
      c +
      "8:" +
      c +
      "23)<>16," +
      invalid +
      ",INT(" +
      c +
      "21)<>" +
      c +
      "21,INT(" +
      c +
      "23)<>" +
      c +
      '23),"Check inputs","Ready")',
  );
}
F(a, "F24", "CHOOSE($D$5,C24,D24,E24)");
R(a, "C24:F24").conditionalFormats.addCustom('=C24="Check inputs"', {
  fill: "#FEE2E2",
});
V(
  a,
  "B26",
  "These are scenario assumptions. Replace rates with time studies and costs with quotes.",
);
V(
  a,
  "B27",
  "Cash conversion measures the share of labor value that reduces actual expenditure.",
);
V(
  a,
  "B28",
  "Delivery confidence reduces gross benefit. Cycle reduction has no cash value in this model.",
);
band(b, 7, ["Annual economics", ...cases]);
const build = [
  ["User changes", N, "Evidence!$F$13"],
  [
    "Risk-adjusted avoided edits",
    D,
    "@8*Assumptions!@10*Assumptions!@11*Assumptions!@12*Assumptions!@13",
  ],
  ["Hours released", D, "@9*Assumptions!@9/60"],
  ["Labor value", E, "@10*Assumptions!@8"],
  ["Cash per full year", E, "@11*Assumptions!@14"],
  ["Initial cost", E, "SUM(Assumptions!@16:@17)"],
  ["Annual running cost", E, "SUM(Assumptions!@18:@20)"],
  ["Horizon in years", N, "Assumptions!@23"],
  ["Discount rate", P, "Assumptions!@22"],
  ["First-year benefit share", P, "1-Assumptions!@21/12"],
  ["Discounted years of cost", D, "IF(@16=0,@15,(1-(1+@16)^(-@15))/@16)"],
  ["Discounted years of benefit", D, "@18-(1-@17)/(1+@16)"],
  ["Total ownership cost", E, "@13+@14*@15"],
  ["Discounted cost", E, "@13+@14*@18"],
  ["Net cash", E, "@12*(@15-1+@17)-@20"],
  ["Cash NPV", E, "@12*@19-@21"],
  ["Cash ROI", P, 'IF(@20=0,"n.a.",@22/@20)'],
  ["Break-even cash conversion", P, 'IF(@11*@19=0,"n.a.",@21/(@11*@19))'],
  ["Scenario median days", D, "Evidence!$C$14*(1-Assumptions!@15)"],
  ["Full-year net cash", E, "@12-@14"],
];
for (let [j, [name, format, formula]] of build.entries()) {
  let r = j + 8;
  V(b, "B" + r, name);
  for (let c of cols) {
    let expr = formula.replaceAll("@", c);
    F(
      b,
      c + r,
      "IF(Assumptions!" + c + '$24="Ready",' + expr + ',"Input needed")',
    );
    if (expr.includes("!")) R(b, c + r).format.font.color = "#047451";
  }
  R(b, "C" + r + ":E" + r).setNumberFormat(format);
}
band(s, 7, ["Scenario comparison", ...cases]);
for (let [i, j] of [10, 11, 12, 27, 20, 23, 24, 25, 26].entries()) {
  let r = i + 8;
  V(s, "B" + r, build[j - 8][0]);
  for (let c of cols) F(s, c + r, "Economics!" + c + j);
  R(s, "C" + r + ":E" + r).setNumberFormat(build[j - 8][1]);
}
R(s, "B13:E13").format.fill = "#D7EFEB";
R(s, "B13:E13").format.font.bold = true;
band(s, 18, ["Cash sensitivity", "Conversion", "Annual cash", "Cash NPV"]);
for (let j = 0; j < 6; j++) {
  let r = j + 19;
  V(s, "B" + r, j === 0 ? "Selected assumption" : "Test " + j);
  if (!j) F(s, "C19", "Assumptions!F14");
  else V(s, "C" + r, (j - 1) / 4);
  F(
    s,
    "D" + r,
    'IF(Assumptions!F24="Ready",C' + r + '*Forecast!$C$8,"Input needed")',
  );
  F(
    s,
    "E" + r,
    'IF(Assumptions!F24="Ready",D' +
      r +
      '*Forecast!$C$9-Forecast!$C$10,"Input needed")',
  );
}
R(s, "C19:C24").setNumberFormat(P);
R(s, "D19:E24").setNumberFormat(E);
V(
  s,
  "B26",
  "The selected case drives sensitivity and annual cash flows. A conversion above 100% is infeasible.",
);
V(
  s,
  "B27",
  "The scenarios have different horizons. Compare them on equal terms before authorizing spending.",
);
V(
  s,
  "B28",
  "Independent case study by Harshad Agrawal. No savings have been realized.",
);
band(t, 7, ["Selected economics", "Value"]);
for (let [i, r] of [11, 19, 21, 13, 14, 12, 16, 17, 15].entries()) {
  V(t, "B" + (8 + i), build[r - 8][0]);
  F(
    t,
    "C" + (8 + i),
    "INDEX(Economics!C" + r + ":E" + r + ",1,Assumptions!$D$5)",
  );
  R(t, "C" + (8 + i)).setNumberFormat(build[r - 8][1]);
  R(t, "C" + (8 + i)).format.font.color = "#047451";
}
band(t, 18, [
  "Year",
  "Cash benefit",
  "Cost",
  "Net flow",
  "Cumulative",
  "Present value",
]);
for (let i = 0; i <= 10; i++) {
  let r = i + 19;
  V(t, "B" + r, i);
  let formulas = i
    ? [
        "$C$13*" + (i === 1 ? "$C$15" : "1"),
        "$C$12",
        "C" + r + "-D" + r,
        "F" + (r - 1) + "+E" + r,
        "E" + r + "/(1+$C$14)^B" + r,
      ]
    : ["0", "$C$11", "-D19", "E19", "E19"];
  for (let [j, c] of [..."CDEFG"].entries())
    F(
      t,
      c + r,
      'IF(Assumptions!$F$24="Ready",IF($B' +
        r +
        "<=$C$16," +
        formulas[j] +
        ',""),"Input needed")',
    );
}
R(t, "C19:G29").setNumberFormat(E);
V(t, "B31", "NPV difference vs. comparison");
F(
  t,
  "C31",
  'IF(Assumptions!F24="Ready",SUM(G19:G29)-INDEX(Summary!C13:E13,1,Assumptions!D5),"Input needed")',
);
R(t, "C31").setNumberFormat("0.00");
V(h, "B34", "Distinct edit groups");
V(h, "C34", data.workload[1]);
R(h, "C34").setNumberFormat(N);
V(
  h,
  "B35",
  "Group by document, UTC time, user and activity. One action per group is a sensitivity assumption.",
);
band(s, 30, [
  "Workload test",
  "Volume",
  "Hours",
  "Selected NPV",
  "NPV at 50%",
  "Break-even",
]);
for (const [r, name, ref] of [
  [31, "Individual edits", "F13"],
  [32, "One action per group", "C34"],
]) {
  V(s, "B" + r, name);
  F(s, "C" + r, "Evidence!" + ref);
  const value = "D" + r + "*Assumptions!F8*Forecast!C9";
  const formulas = [
    "C" + r + "*Assumptions!F9/60*PRODUCT(Assumptions!F10:F13)",
    value + "*C19-Forecast!C10",
    value + "*50%-Forecast!C10",
    "IF(" + value + '=0,"n.a.",Forecast!C10/(' + value + "))",
  ];
  for (const [j, c] of [..."DEFG"].entries())
    F(
      s,
      c + r,
      'IF(Assumptions!F24="Ready",' + formulas[j] + ',"Input needed")',
    );
}
R(s, "C31:D32").setNumberFormat(N);
R(s, "E31:F32").setNumberFormat(E);
R(s, "G31:G32").setNumberFormat(P);
V(
  s,
  "B34",
  "One action per group assumes simultaneous edits share the same effort. Validate with timed work samples.",
);
V(t, "B32", "Payback year (undiscounted)");
let recovery = '"Beyond term"';
for (let y = 10; y > 0; y--)
  recovery =
    "IF(AND(B" +
    (19 + y) +
    "<=C16,F" +
    (19 + y) +
    ">=0)," +
    (y === 1 ? "IF(C11=0,0,1)" : y) +
    "," +
    recovery +
    ")";
F(t, "C32", 'IF(Assumptions!F24="Ready",' + recovery + ',"Input needed")');
w.recalculate();
console.log(
  (
    await w.inspect({
      kind: "table",
      range: "Summary!B12:E15",
      include: "values,formulas",
      maxChars: 600,
    })
  ).ndjson,
);
console.log(
  (
    await w.inspect({
      kind: "match",
      searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME|#N/A|#NUM!",
      options: { useRegex: true, maxResults: 3 },
    })
  ).ndjson,
);
const file = "reports/Business-case.xlsx";
await (await SpreadsheetFile.exportXlsx(w)).save(file);
for (let sh of [s, a, b, t, h]) {
  const image = await w.render({
    sheetName: sh.name,
    range: "A1:H36",
    scale: 0.8,
    format: "png",
  });
  await fs.writeFile(
    "data/" + sh.name + ".png",
    new Uint8Array(await image.arrayBuffer()),
  );
}
let check = await SpreadsheetFile.importXlsx(await FileBlob.load(file));
let summary = check.worksheets.getItem("Summary"),
  ass = check.worksheets.getItem("Assumptions");
for (let [j, k] of cases.entries()) {
  V(summary, "C5", k);
  check.recalculate();
  const expected = model(
    data.base[3],
    data.base[4],
    input.map((x) => x[j + 1]),
  );
  const actual = R(summary, "E19").values[0][0];
  console.log(k, actual, expected.npv);
  const grouped = model(
    data.workload[1],
    null,
    input.map((x) => x[j + 1]),
  );
  if (!(Math.abs(R(summary, "E32").values[0][0] - grouped.npv) < 0.01))
    throw Error("Grouped mismatch");
  if (!(Math.abs(actual - expected.npv) < 0.01)) throw Error("Mismatch");
}
for (let val of [null, 0, 1.2]) {
  V(ass, "E14", val);
  check.recalculate();
  console.log(val, R(summary, "E13").values, R(summary, "D13").values);
}
