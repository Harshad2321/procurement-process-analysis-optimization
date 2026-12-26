"use strict";
const $ = (s) => document.querySelector(s),
  out = $("#result"),
  names = [
    "Executive overview",
    "Performance",
    "Process explorer",
    "Variants",
    "Bottlenecks",
    "Suppliers",
    "Rework",
    "Reconciliation",
    "Controls",
    "Case ledger",
    "Business case",
    "Roadmap",
    "Data quality",
  ];
const fields = {
  route: "Matching route",
  company: "Company",
  category: "Subcategory",
  vendor: "Supplier",
  start: "Created from",
  end: "Through",
  flag: "Investigate",
};
const labels = {
  label: "Segment",
  items: "Items",
  events: "Events",
  cleared: "Cleared",
  p50: "Median d",
  p90: "P90 d",
  eligible: "Eligible",
  rate: "≤90d %",
  misses: "Outside 90d",
  amended: "Amended",
  touches: "Changes¹",
  reversals: "Cancelled²",
  flags: "Sequence",
  gaps: "Value flags",
  units: "PO units",
  ir: "IR to clear d",
  tested: "Tested",
  days: "Days",
  hit: "≤90d",
  id: "Item ID",
  opened: "Created",
  variant: "Variant",
  edits: "Edits",
  cancels: "Cancels",
  delta: "Max gap",
  n: "Events",
  occurrences: "Transitions",
  total: "Total days",
  ties: "Ties",
};
const esc = (s) =>
  String(s ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const fmt = (n, d = 0) =>
  n == null
    ? "—"
    : typeof n === "number"
      ? n.toLocaleString("en-US", { maximumFractionDigits: d })
      : esc(n);
let page = 0,
  f = {},
  sort = "",
  dir = "desc",
  offset = 0,
  term = "",
  dimension = "cohort",
  ticket = 0,
  rows = [],
  download = [],
  opts,
  inputs,
  drivers,
  scenario = 2,
  current = null,
  prior = null;
const options = (a, v) =>
  a
    .map(
      (k) =>
        "<option " + (v === k ? "selected" : "") + ">" + esc(k) + "</option>",
    )
    .join("");
const box = (h, p, b) =>
  '<section class="box"><h2>' + h + "</h2><p>" + p + "</p>" + b + "</section>";
const cards = (a) =>
  '<div class="kpis">' +
  a
    .map(
      ([k, v, n]) =>
        "<div>" + k + "<strong>" + v + "</strong><span>" + n + "</span></div>",
    )
    .join("") +
  "</div>";
const call = (s) => '<div class="call">' + s + "</div>";
const api = async (e, p = {}) => {
  const r = await fetch(
    "/api/" +
      e +
      "?" +
      new URLSearchParams(Object.entries(p).filter(([, v]) => v !== "")),
  );
  if (!r.ok)
    throw Error(
      r.status === 400
        ? "Check dates and filters."
        : "Service unavailable. Retry or check readiness.",
    );
  return r.json();
};
function bars(data, key, dim) {
  let max = Math.max(1, ...data.map((r) => r[key]));
  return data
    .map(
      (r) =>
        '<button class="bar" data-key="' +
        dim +
        '" data-val="' +
        esc(r.label) +
        '" title="' +
        esc(r.label) +
        '"><span>' +
        esc(r.label) +
        '</span><i><em style="width:' +
        (100 * r[key]) / max +
        '%"></em></i><b>' +
        fmt(r[key]) +
        "</b></button>",
    )
    .join("");
}
const path = (s) =>
  '<div class="path">' +
  s
    .split(" → ")
    .map((x) => "<span>" + esc(x) + "</span>")
    .join(" → ") +
  "</div>";
function table(a, cols, click = "", sortable = []) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    cols
      .map(
        (k) =>
          "<th>" +
          (sortable.includes(k)
            ? '<button data-sort="' +
              k +
              '">' +
              (labels[k] || k) +
              (sort === k ? (dir === "asc" ? " ↑" : " ↓") : " ↕") +
              "</button>"
            : labels[k] || esc(k)) +
          "</th>",
      )
      .join("") +
    "</tr></thead><tbody>" +
    a
      .map(
        (r, i) =>
          "<tr " +
          (click ? 'data-i="' + i + '"' : "") +
          ">" +
          cols
            .map(
              (k, j) =>
                (k === "rate" && r[k] != null
                  ? '<td class="rate" style="--rate:' + r[k] + '%">'
                  : "<td>") +
                (!j && click
                  ? '<button title="' +
                    esc(r.path || r[k]) +
                    '">' +
                    fmt(r[k]) +
                    "</button>" +
                    (r.path
                      ? '<small class="steps">' +
                        r.path.split(" → ").length +
                        " steps</small>"
                      : "")
                  : fmt(r[k], 2)) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
const standard =
  "label items eligible rate misses p50 p90 amended touches ir".split(" ");
const explain =
  "90-day measure · Jan–Sep 2018 creations excluding consignment. Outside includes items with no observed clear. Days run from item creation to first clear where observed.";
const groups = [
  "",
  "",
  "",
  "variant",
  "",
  "vendor",
  "intervention",
  "recon",
  "control",
];
function go(i) {
  page = i;
  offset = 0;
  term = "";
  sort = "";
  dir = "desc";
  render();
}
function apply(k, v) {
  if (v) f[k] = v;
  else delete f[k];
  go(page);
}
function choice(k, v) {
  f[k] = v;
  go(9);
}
async function render() {
  const stamp = ++ticket;
  $("nav").innerHTML = names
    .map(
      (n, i) =>
        '<button data-nav="' +
        i +
        '" class="' +
        (i === page ? "active" : "") +
        '"><span>' +
        String(i + 1).padStart(2, "0") +
        "</span>" +
        n +
        "</button>",
    )
    .join("");
  $("nav .active").setAttribute("aria-current", "page");
  $("#workspace").innerHTML = options(names, names[page]);
  $("h1").textContent = names[page];
  $("#crumb").textContent =
    "PURCHASE TO PAY   /   " + (page === 10 ? "SCENARIO LAB" : "BPI 2019");
  $("#filters").innerHTML = Object.entries(fields)
    .map(
      ([k, l]) =>
        "<label>" +
        l +
        (opts[k]
          ? '<select data-f="' +
            k +
            '"><option value="">All</option>' +
            options(opts[k], f[k]) +
            "</select>"
          : '<input type="date" data-f="' +
            k +
            '" value="' +
            (f[k] || "") +
            '">') +
        "</label>",
    )
    .join("");
  $("#chips").innerHTML =
    Object.keys(f)
      .map(
        (k) =>
          '<button data-remove="' +
          k +
          '">' +
          esc(k) +
          " · " +
          esc(f[k]) +
          " ×</button>",
      )
      .join("") +
    (prior ? '<button data-prior="clear">Remove comparison ×</button>' : "");
  $("#export").disabled = true;
  download = [];
  current = null;
  out.innerHTML = "<p>Reading items…</p>";
  try {
    const dim = page === 1 ? dimension : groups[page],
      edge = [2, 4].includes(page);
    const key =
      sort ||
      (dim === "cohort"
        ? "label"
        : dim === "vendor"
          ? "misses"
          : dim
            ? "items"
            : "id");
    const group = (group, sort) => api("group", { ...f, group, sort });
    const [s, a, b] = await Promise.all([
      api("summary", f),
      page === 0
        ? group("category", "misses")
        : edge
          ? api("edges", f)
          : dim || page === 9
            ? api(dim ? "group" : "cases", {
                ...f,
                group: dim || "",
                sort: key,
                dir: sort
                  ? dir
                  : ["label", "id"].includes(key)
                    ? "asc"
                    : "desc",
                offset,
                term,
              })
            : [],
      page === 0
        ? group("route", "items")
        : page === 10
          ? api("workload", f)
          : [],
    ]);
    if (ticket !== stamp) return;
    if (!s.items) {
      out.innerHTML = call(
        "No items match. Remove a filter or reset the selection.",
      );
      return;
    }
    current = s;
    download = [s];
    let html = cards([
      ["Order items", fmt(s.items), fmt(s.docs) + " documents"],
      [
        "Median to clear",
        fmt(s.p50, 1) + (s.p50 == null ? "" : " d"),
        fmt(s.cleared) + " observed",
      ],
      [
        "Within 90 days",
        s.rate == null ? "—" : fmt(s.rate, 1) + "%",
        fmt(s.eligible) + " eligible",
      ],
      ["Amended", fmt(s.amended), "Price or quantity"],
      ["Sequence flags", fmt(s.flags), "Review required"],
    ]);
    if (page === 0 || page === 1) {
      html +=
        '<div class="line"><p>' +
        explain +
        '</p><button data-prior="pin">Pin selection to compare</button></div>';
      if (prior)
        html += box(
          "Pinned comparison",
          esc(prior.name),
          table(
            [prior.s, s].map((r, i) => ({
              ...r,
              label: i ? "Current" : "Pinned",
            })),
            standard,
          ),
        );
    }
    if (page === 0) {
      let top = a[0];
      html += s.misses
        ? call(
            "The <b>" +
              esc(top.label) +
              "</b> group accounts for " +
              fmt((100 * top.misses) / s.misses, 1) +
              "% of the " +
              fmt(s.misses) +
              " items outside 90 days. Check payment terms before classifying delays.",
          )
        : "";
      html +=
        '<div class="grid">' +
        box(
          "Which groups have the most misses?",
          "Items outside 90 days by subcategory · select a bar to filter",
          s.misses
            ? bars(a.slice(0, 7), "misses", "category")
            : "<p>No misses in this selection. Check the eligible count.</p>",
        ) +
        box(
          "Which routes carry the volume?",
          "Order items · select a route to filter",
          bars(b, "items", "route") +
            "<hr><p>" +
            fmt(s.absent) +
            " non-consignment items have no recorded clear. The 90th percentile among observed cycles is " +
            fmt(s.p90, 1) +
            ' days.</p><button data-nav="2">Explore transitions →</button>',
        ) +
        "</div>" +
        box(
          "Matching routes",
          "¹ User price or quantity changes in 2018 after removing exact repeats. Select a row for items.",
          table(b, standard, "route"),
        );
      rows = b;
      download = b;
    } else if (edge) {
      rows = a.map((r) => ({ ...r, link: r.prev + " → " + r.activity }));
      download = rows;
      if (page === 2) {
        let best = await api("group", {
          ...f,
          group: "variant",
          sort: "items",
        });
        if (stamp !== ticket) return;
        html += box(
          "Most frequent full path",
          fmt(best[0].items) + " items · original sequence resolves time ties",
          path(best[0].path) +
            '<button data-key="variant" data-val="' +
            best[0].label +
            '">Inspect variant ' +
            best[0].label +
            "</button>",
        );
        rows.sort((x, y) => y.occurrences - x.occurrences);
        html += box(
          "Frequent transitions",
          "Top ten by occurrence · select a link to see items · thickness follows the square root of volume",
          graph(rows),
        );
      }
      html += box(
        page === 2
          ? "Directly following activities"
          : "Where does elapsed time accumulate?",
        "Select a transition to inspect its items. Only adjacent events within 2017 through 18 Jan 2019. Totals are elapsed days across occurrences, including payment terms.",
        table(
          rows,
          ["link", "occurrences", "items", "p50", "p90", "total", "ties"],
          "edge",
        ),
      );
    } else if (dim || page === 9) {
      rows = a.slice(0, 50);
      download = rows;
      const info = {
        1: explain,
        3: "Exact activity sequences. Select a variant to see its full path and constituent items.",
        5: "Ranked by items outside 90 days. Compare within subcategory and route before drawing conclusions.",
        6: "Amendment means a price or quantity change. Multiple receipts can be legitimate. ² Items with cancellation events.",
        7: "One creation, one invoice receipt, one clear and required GR only. Excludes changes, deletions, cancellations and adjustments. Gap = largest pairwise difference in anonymized units.",
        8: "First applicable rule per item. GR means goods receipt and IR means invoice receipt. Check source documents and timestamps before escalation.",
        9: "Select an ID to inspect all recorded events. Search any part of a document or item ID.",
      };
      if (page === 9 && f.variant && rows.length) {
        let detail = await api("group", { ...f, group: "variant" });
        if (stamp !== ticket) return;
        html += box(
          "Variant " + esc(f.variant),
          "Chronological sequence",
          path(detail[0].path),
        );
      }
      let cols =
        page === 9
          ? "id opened route vendor variant n days edits cancels delta".split(
              " ",
            )
          : page === 7 || page === 8
            ? "label items tested gaps flags cleared units ir".split(" ")
            : page === 6
              ? "label items eligible rate p50 amended touches reversals".split(
                  " ",
                )
              : page === 5
                ? [...standard, "units"]
                : standard;
      let controls =
        '<div class="line">' +
        (page === 1
          ? '<label>Group by<select id="dimension">' +
            options(
              ["cohort", "company", "category", "area", "kind", "route", "doc"],
              dim,
            ) +
            "</select></label>"
          : "") +
        '<form id="search"><input aria-label="Search" placeholder="Search ' +
        (dim || "ID") +
        '" value="' +
        esc(dim ? term : f.q || "") +
        '"> <button>Search</button></form><div class="pager">' +
        fmt(a[0]?.records || 0) +
        " rows · " +
        (rows.length
          ? fmt(offset + 1) + "–" + fmt(offset + rows.length)
          : "0") +
        ' <button data-move="-50" ' +
        (!offset ? "disabled" : "") +
        '>Previous</button> <button data-move="50" ' +
        (a.length <= 50 ? "disabled" : "") +
        ">Next</button></div></div>";
      html += box(
        dim ? "Compare by " + dim : "Order items",
        info[page] +
          (cols.includes("touches")
            ? " ¹ User edits in 2018, excluding exact repeats."
            : "") +
          (dim ? " Search narrows table rows only." : ""),
        controls +
          (rows.length
            ? table(
                rows,
                cols,
                "row",
                dim
                  ? cols
                  : cols.filter(
                      (k) => !["vendor", "variant", "route"].includes(k),
                    ),
              )
            : "<p>No search results.</p>"),
      );
      if (page === 6)
        html += call(
          fmt(s.looping) +
            " items with consecutive repetitions or A → B → A returns. " +
            fmt(s.releases) +
            " with block removal. " +
            fmt(s.multi) +
            " with repeated invoice receipts.",
        );
      if (page === 7)
        html += call(
          "Median signed GR to IR · " +
            fmt(s.grir, 1) +
            " days. Median IR to clear · " +
            fmt(s.ir, 1) +
            " days. Simple cases only. PO units are transformed creation values.",
        );
    } else if (page === 10) {
      html =
        call(
          fmt(s.touches) +
            " qualifying user changes in 2018 for this selection. The model assumes this volume recurs each year, even for a filtered subset. All other inputs are illustrative.",
        ) +
        box(
          "Annual change prevention",
          "Edit assumptions or load a preset. Annual costs start in year one. No working capital benefit is credited.",
          '<div id="presets"></div><div class="inputs"></div><div id="cash"></div>',
        );
    } else if (page === 11) {
      download = [
        { work: "Terms review", items: s.misses },
        { work: "Amendment pilot", events: s.touches },
        { work: "Control review", sequence: s.flags, value: s.gaps },
      ];
      html += box(
        "Pilot before committing capital",
        "Proposed relative schedule · counts follow filters",
        [
          [
            "Weeks 1–2 · Finance and AP",
            fmt(s.misses) + " outside 90 days",
            "Obtain terms, due dates and block history. Separate scheduled settlement from overdue items.",
          ],
          [
            "Weeks 1–4 · Controller",
            fmt(s.flags) +
              " sequence flags and " +
              fmt(s.gaps) +
              " value flags",
            "Check matched documents, currencies, reversals and posting times. Record disposition separately for each rule.",
          ],
          [
            "Weeks 3–8 · Procurement",
            fmt(s.touches) + " user changes",
            "Test price validity and pack size prompts in shadow mode. Retain buyer overrides and sample rejected alerts.",
          ],
          [
            "Months 3–6 · Technology and finance",
            "Conditional rollout",
            "Wait for 90-day follow-up. Require positive measured cash NPV and no serious control incidents. Retrain users and review each month.",
          ],
        ]
          .map(
            ([a, b, c]) => "<h3>" + a + "</h3><b>" + b + "</b><p>" + c + "</p>",
          )
          .join(""),
      );
    } else {
      html +=
        box(
          "Reliability of the event history",
          fmt(s.events) +
            " events · " +
            fmt(s.paths) +
            " exact paths · " +
            fmt(s.vendors) +
            " suppliers",
          table(
            [
              [
                "Possible duplicate events",
                s.copies,
                "Preserved except in change workload",
              ],
              ["Adjacent timestamp ties", s.ties, "Ordered by source position"],
              [
                "Dates outside screen",
                s.unusual,
                "Excluded from both ends of transition ranking",
              ],
              [
                "Backward source steps",
                s.inversions,
                "Sort by UTC then position",
              ],
              [
                "Missing user events",
                s.missing,
                "Excluded from human workload",
              ],
              ["Deleted items", s.deleted, "Retained in gross cohort"],
              [
                "Multiple invoice receipts",
                s.multi,
                "Excluded from simple matching",
              ],
            ].map(([issue, count, handling]) => ({ issue, count, handling })),
            ["issue", "count", "handling"],
          ),
        ) +
        call(
          explain +
            " The log cannot establish payment dates, contractual lateness, labor hours or approved deviations. Route comparisons use the source flags and consignment classification.",
        );
    }
    out.innerHTML = html;
    if (page !== 10)
      out.innerHTML +=
        "<details><summary>How to read these measures</summary><p>" +
        explain +
        " Median and P90 use elapsed days. A dash indicates no observation or denominator. Sequence flags screen first postings. Value flags require a simple match and a gap above one anonymized unit. Neither flag establishes a loss. CSV includes the displayed page or underlying chart rows and selection.</p></details>";
    if (page === 10) finance(s, b);
    $("#export").disabled = !download.length;
  } catch (err) {
    if (stamp === ticket) {
      out.innerHTML = call(
        "Unable to load. " +
          esc(err.message) +
          ' <button id="retry">Retry</button>',
      );
      $("#retry").onclick = render;
    }
  }
}
function finance(s, b) {
  $("#presets").innerHTML = ["Conservative", "Expected", "Optimistic"]
    .map(
      (n, i) =>
        '<button data-preset="' +
        (i + 1) +
        '" class="' +
        (scenario === i + 1 ? "primary" : "") +
        '">' +
        n +
        "</button>",
    )
    .join(" ");
  $(".inputs").innerHTML = inputs
    .map(
      ([name, , , , max], i) =>
        "<label>" +
        name +
        '<input required type="number" min="' +
        (i === 15 ? 1 : 0) +
        '" max="' +
        max +
        '" step="' +
        (i === 13 || i === 15 ? 1 : "any") +
        '" value="' +
        drivers[i] +
        '"></label>',
    )
    .join("");
  function calc() {
    if ($(".inputs input:invalid")) {
      $("#cash").textContent =
        "Enter values in range. Horizon must be 1–10 whole years.";
      $("#export").disabled = true;
      return;
    }
    drivers = Array.from(
      document.querySelectorAll(".inputs input"),
      (i) => +i.value,
    );
    const run = (x) => model(s.touches, s.p50, x),
      m = run(drivers),
      grouped = model(b.signatures, s.p50, drivers),
      e = (x) => "€" + fmt(x);
    const sensitivity = [0, 25, 50, 75, 100].map((p) => {
      let x = [...drivers];
      x[6] = p;
      let r = run(x);
      return {
        "Conversion %": p,
        "Annual cash €": r.cash,
        "NPV €": r.npv,
        "Grouped NPV €": model(b.signatures, s.p50, x).npv,
      };
    });
    download = m.flows.map((r) => ({
      ...r,
      ...Object.fromEntries(inputs.map(([k], i) => [k, drivers[i]])),
      volume: s.touches,
      groups: b.signatures,
      grouped_hours: grouped.hours,
      grouped_npv: grouped.npv,
      payback_year: m.pay,
      break_even_pct: m.breakEven,
      npv: m.npv,
      roi: m.roi,
    }));
    $("#export").disabled = false;
    $("#cash").innerHTML =
      cards([
        ["Modeled hours", fmt(m.hours), "Annual capacity"],
        ["Gross cash", e(m.cash), "Per full year"],
        ["Cash NPV", e(m.npv), "Discounted"],
        ["Cash ROI", m.roi == null ? "—" : fmt(m.roi, 1) + "%", "Full horizon"],
      ]) +
      call(
        "Capacity value " +
          e(m.value) +
          " per year at " +
          "€" +
          fmt(m.unit, 2) +
          " per change. Ownership cost " +
          e(m.tco) +
          ". Payback " +
          (m.pay == null ? "outside horizon" : "by year " + m.pay) +
          ". Break-even conversion " +
          (m.breakEven == null ? "undefined" : fmt(m.breakEven, 1) + "%") +
          ".",
      ) +
      '<div class="stress"><strong>What if a single action updates several lines?</strong> ' +
      fmt(b.shared) +
      " edits share a document, timestamp, user and activity across lines. Counting one action per group gives " +
      fmt(b.signatures) +
      " actions, " +
      fmt(grouped.hours) +
      " hours and <b>" +
      e(grouped.npv) +
      " NPV</b>. Validate effort by observation.</div>" +
      "<p>Median cycle assumption · " +
      fmt(s.p50, 1) +
      " → " +
      fmt(m.cycle, 1) +
      ' days. This independent scenario has no cash effect.</p><div class="grid"><div><h3>Cash flows in euros · initial outlay ' +
      e(m.start) +
      "</h3>" +
      table(m.flows, ["year", "live", "flow", "net", "pv"]) +
      "</div><div><h3>Cash conversion sensitivity</h3>" +
      table(sensitivity, Object.keys(sensitivity[0])) +
      "</div></div><p>Hours = changes × eligibility × adoption × avoidance × confidence × minutes / 60. Cash = hours × wage × conversion. Year-end net flows deduct annual costs and prorate first-year benefits. NPV discounts flows and subtracts initial outlay. ROI divides cumulative net by ownership cost.</p>";
  }
  $(".inputs").oninput = () => {
    scenario = 0;
    $("#presets .primary")?.classList.remove("primary");
    calc();
  };
  calc();
}
document.onchange = (e) => {
  let t = e.target;
  if (t.id === "workspace") go(t.selectedIndex);
  if (t.dataset.f) apply(t.dataset.f, t.value);
  if (t.id === "dimension") {
    dimension = t.value;
    go(1);
  }
};
document.onsubmit = (e) => {
  e.preventDefault();
  let v = e.target.querySelector("input").value.trim();
  if (page === 9) apply("q", v);
  else {
    term = v;
    offset = 0;
    render();
  }
};
document.onclick = async (e) => {
  let el = e.target.closest(
    "button[data-nav],button[data-key],button[data-preset],button[data-move],button[data-sort],button[data-remove],button[data-prior],tr[data-i],button[id]",
  );
  if (!el || !inputs) return;
  let d = el.dataset;
  if (d.nav) go(+d.nav);
  if (d.remove) apply(d.remove, "");
  if (d.key) page === 2 ? choice(d.key, d.val) : apply(d.key, d.val);
  if (d.move) {
    offset += +d.move;
    render();
  }
  if (d.sort) {
    dir = sort === d.sort && dir === "desc" ? "asc" : "desc";
    sort = d.sort;
    offset = 0;
    render();
  }
  if (d.preset) {
    scenario = +d.preset;
    drivers = inputs.map((x) => x[scenario]);
    render();
  }
  if (d.prior && current) {
    let t = ticket;
    let snapshot = {
      name:
        Object.entries(f)
          .map(([k, v]) => (fields[k] || k) + " · " + v)
          .join(" / ") || "All items",
      s: current,
    };
    if (t === ticket) {
      prior = d.prior === "clear" ? null : snapshot;
      render();
    }
  }
  if (d.i != null) {
    let r = rows[+d.i];
    if (page === 9) {
      $("article").innerHTML =
        "<h2>" +
        esc(r.id) +
        "</h2><p>" +
        [r.category, r.control, r.recon].map(esc).join(" · ") +
        "</p><p>Creation / GR / IR units (maximum per activity) · " +
        [r.po, r.gv, r.ivalue].map((v) => fmt(v, 2)).join(" / ") +
        "</p>";
      $("dialog").showModal();
      try {
        let a = await api("trace", { case: r.id });
        if ($("article h2").textContent === r.id)
          $("article").innerHTML += table(a, [
            "seq",
            "ts",
            "activity",
            "usr",
            "amount",
            "gap",
            "possible_copy",
            "suspect",
          ]);
      } catch {
        $("article").innerHTML += "Trace unavailable";
      }
    } else if ([2, 4].includes(page)) choice("edge", r.prev + "|" + r.activity);
    else
      choice(
        page === 0 ? "route" : page === 1 ? dimension : groups[page],
        r.label,
      );
  }
  if (el.id === "close") $("dialog").close();
  if (el.id === "reset") {
    f = {};
    prior = null;
    dimension = "cohort";
    scenario = 2;
    drivers = inputs.map((x) => x[2]);
    go(page);
  }
  if (el.id === "print") window.print();
  if (el.id === "export" && download.length) {
    const exported = download.map((row) => ({
      ...row,
      selection: JSON.stringify(f),
      table_search: term,
    }));
    let keys = [...new Set(exported.flatMap(Object.keys))];
    const quote = (v) =>
      '"' +
      (typeof v === "string" && /^[=+@-]/.test(v) ? "'" : "") +
      String(v ?? "").replaceAll('"', '""') +
      '"';
    let csv = [keys, ...exported.map((r) => keys.map((k) => r[k]))]
      .map((x) => x.map(quote).join(","))
      .join("\r\n");
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv" }),
    );
    a.download = names[page] + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
};
Promise.all([api("options"), fetch("/inputs.json").then((r) => r.json())])
  .then(([o, i]) => {
    opts = o;
    inputs = i;
    drivers = i.map((x) => x[2]);
    render();
  })
  .catch(() => (out.textContent = "Start the analytics server and refresh."));
