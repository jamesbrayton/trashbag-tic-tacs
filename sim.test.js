// Run: node sim.test.js
const assert = require('node:assert');
const { G_PER, CM3_PER, TICTAC_CM3, TICTAC_G, simulate, summarize, bagCost } = require('./sim.js');

const base = { bagCm3: 13 * CM3_PER.gal, strengthG: 30 * G_PER.lb, packing: 0.66, stretch: 0.05 };
const mean = (p) => summarize(simulate(p, 2000, 1).map(r => r.count)).mean;
const near = (a, b, tol) => assert(Math.abs(a / b - 1) < tol, `${a} not within ${tol} of ${b}`);

near(TICTAC_CM3, 0.5131, 0.001);
near(13 * CM3_PER.gal, 49.21 * CM3_PER.L, 0.001);

assert.strictEqual(TICTAC_G, 0.49);

// 13 gal bag rated 30 lb: weight decides, at 13608 g / 0.49 g.
assert(simulate(base, 500, 1).every(r => r.tore));
near(mean(base), (30 * 453.59237) / 0.49, 0.01);

// Very strong bag: volume decides, stretch is negligible.
const roomy = { ...base, strengthG: 1e9 };
assert(simulate(roomy, 500, 1).every(r => !r.tore));
near(mean(roomy), (0.66 * base.bagCm3) / TICTAC_CM3, 0.01);

// Invariants across the range: never overloaded, never overfilled, stretch only helps.
for (const strengthG of [0.1, 1, 5e3, 2e4, 3e4, 3.5e4, 1e5]) {
  const p = { ...base, strengthG };
  for (const r of simulate(p, 300, 7)) {
    assert(r.loadG <= r.strengthG + 1e-6);
    assert(r.contentCm3 <= r.capacityCm3 * (1 + 1e-6));
  }
  assert(mean({ ...p, stretch: 0.15 }) >= mean({ ...p, stretch: 0 }));
}

assert.deepStrictEqual(simulate(base, 50, 42), simulate(base, 50, 42)); // same seed, same runs

const s = summarize([1, 2, 2, 3, 10]);
assert.deepStrictEqual([s.mean, s.median, s.mode.lo, s.mode.hi], [3.6, 2, 2, 2]);
const wide = summarize(Array.from({ length: 1000 }, (_, i) => 60000 + i * 7));
assert.strictEqual(wide.bins.reduce((a, b) => a + b.n, 0), 1000);
assert.strictEqual(summarize([0, 0]).mode.lo, 0);
// Cost: $2.99 per 100 tic-tacs, $19.79 per 100 bags. 1000 tic-tacs cost $29.90, plus one bag at $0.1979.
const { PRICES } = require('./prices.js');
const c = bagCost(1000, PRICES.tictac, PRICES.bag);
near(c.tictacs, 29.9, 1e-9); near(c.bag, 0.1979, 1e-9); near(c.total, 30.0979, 1e-9);
assert.deepStrictEqual(bagCost(0, { price: 5, count: 1 }, { price: 3, count: 3 }), { tictacs: 0, bag: 1, total: 1 });
assert.strictEqual(bagCost(10, { price: 0.1, count: 1 }, { price: 0, count: 1 }).total, 1); // price per single tic-tac
for (const d of Object.values(PRICES)) {
  assert(d.price >= 0 && Number.isInteger(d.count) && d.count >= 1 && /^https:\/\//.test(d.url) && /^\d{4}-\d\d-\d\d$/.test(d.retrieved));
}
console.log('ok');
