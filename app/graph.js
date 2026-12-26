// A bipartite rendering of the most frequent directly-following pairs.
// Each activity can appear on either side, including self-loops.
function graph(edges) {
  const a = edges.slice(0, 10);
  if (!a.length) return "<p>No transitions in the selected range.</p>";
  const left = [...new Set(a.map((e) => e.prev))],
    right = [...new Set(a.map((e) => e.activity))];
  const h = Math.max(left.length, right.length) * 55 + 50;
  const y = (arr, k) => 30 + ((arr.indexOf(k) + 0.5) * (h - 35)) / arr.length;
  const names = (arr, x, anchor) =>
    arr
      .map(
        (k) =>
          '<text x="' +
          x +
          '" y="' +
          (y(arr, k) + 5) +
          '" text-anchor="' +
          anchor +
          '">' +
          esc(k) +
          "</text>",
      )
      .join("");
  return (
    '<div class="scroll"><svg viewBox="0 0 1080 ' +
    h +
    '" aria-label="Direct transitions. Link thickness follows square root of frequency." style="min-width:810px;width:100%;fill:#183752;font-size:15px"><text x="280" y="20" text-anchor="end">FROM</text><text x="800" y="20">TO</text>' +
    a
      .map((e, i) => {
        let y1 = y(left, e.prev),
          y2 = y(right, e.activity),
          name = e.link + " · " + fmt(e.occurrences);
        return (
          '<path tabindex="0" role="button" data-edge="' +
          i +
          '" aria-label="' +
          esc(name) +
          '" d="M300 ' +
          y1 +
          " C500 " +
          y1 +
          " 580 " +
          y2 +
          " 780 " +
          y2 +
          '" fill="none" stroke="' +
          (i % 2 ? "#216390" : "#087a71") +
          '" stroke-opacity=".52" stroke-width="' +
          (3 + 21 * Math.sqrt(e.occurrences / a[0].occurrences)) +
          '"><title>' +
          esc(name) +
          "</title></path>"
        );
      })
      .join("") +
    names(left, 280, "end") +
    names(right, 800, "start") +
    "</svg></div>"
  );
}
document.addEventListener("keydown", (e) => {
  if (e.target.matches("[data-edge]") && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});
document.addEventListener("click", (e) => {
  if (e.target.matches("[data-edge]")) {
    let edge = rows[+e.target.dataset.edge];
    choice("edge", edge.prev + "|" + edge.activity);
  }
});
