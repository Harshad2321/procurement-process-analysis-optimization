const assert = require("node:assert/strict"),
  model = require("../app/finance"),
  inputs = require("../app/inputs");
const eq = (x, y) => assert.ok(Math.abs(x - y) < 0.0001);
for (let i = 1; i <= 3; i++) {
  let x = inputs.map((v) => v[i]),
    r = model(32911, 76.96944, x);
  eq(r.npv, [-53219.228316, -18096.387647, 255788.662977][i - 1]);
  eq(r.net, r.cash * (x[15] - x[13] / 12) - r.tco);
  eq(
    r.npv,
    r.flows.reduce((v, f) => v + f.pv, -r.start),
  );
  assert.equal(r.pay, i === 3 ? 1 : null);
  x[6] = r.breakEven;
  eq(model(32911, null, x).npv, 0);
}
let x = inputs.map((v) => v[2]);
let r = model(0, null, x);
assert.equal(r.cash, 0);
assert.equal(r.breakEven, null);
assert.equal(r.cycle, null);
x[14] = 0;
x[13] = 12;
r = model(32911, 70, x);
eq(r.net, r.npv);
eq(r.flows[0].flow, -r.run);
x.fill(0, 8, 13);
assert.equal(model(32911, 70, x).roi, null);
x = inputs.map(v=>v[2]);
eq(model(23383,null,x).npv,-23574.692358);
x[6]=50;
eq(model(23383,null,x).npv,-10130.192038);
x[8]=x[9]=0;
assert.equal(model(0,null,x).pay,null);
x=inputs.map(v=>v[4]);
assert.ok(Number.isFinite(model(32911,null,x).npv));
assert.equal(model(32911,null,x).flows.length,10);
console.log("Finance scenarios, break-even, launch and zero cases passed");
