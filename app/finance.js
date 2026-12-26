function model(volume, median, x) {
  const [w, t, e, a, r, p, c, d, i, h, l, b, m, lag, k, y] = x;
  const avoided = (volume * e * a * r * p) / 1e8,
    hours = (avoided * t) / 60,
    value = hours * w,
    cash = (value * c) / 100,
    start = i + h,
    run = l + b + m,
    tco = start + run * y;
  let npv = -start,
    net = -start,
    pay = null,
    factor = 0,
    pvc = start,
    flows = [];
  for (let year = 1; year <= y; year++) {
    const live = year === 1 ? 1 - lag / 12 : 1,
      disc = (1 + k / 100) ** -year,
      flow = cash * live - run;
    factor += live * disc;
    pvc += run * disc;
    net += flow;
    npv += flow * disc;
    if (pay === null && net >= 0) pay = !start && year === 1 ? 0 : year;
    flows.push({ year, live, flow, net, pv: flow * disc });
  }
  return {
    avoided,
    hours,
    value,
    cash,
    start,
    run,
    tco,
    npv,
    net,
    roi: tco ? (100 * net) / tco : null,
    pay,
    breakEven: factor * value ? (100 * pvc) / (factor * value) : null,
    unit: (w * t) / 60,
    cycle: median == null ? null : median * (1 - d / 100),
    flows,
  };
}
if (typeof module !== "undefined") module.exports = model;
