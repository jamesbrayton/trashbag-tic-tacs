// Run: node sim.test.js
const assert = require('node:assert');
const { G_PER, CM3_PER, TICTAC_CM3, simulate, summarize } = require('./sim.js');

const base = { bagCm3: 13 * CM3_PER.gal, strengthG: 30 * G_PER.lb, tictacG: 0.49 * G_PER.lb, packing: 0.66, stretch: 0.05 };
const mean = (p) => summarize(simulate(p, 2000, 1).map(r => r.count)).mean;
const near = (a, b, tol) => assert(Math.abs(a / b - 1) < tol, `${a} not within ${tol} of ${b}`);

near(TICTAC_CM3, 0.5131, 0.001);
near(13 * CM3_PER.gal, 49.21 * CM3_PER.L, 0.001);

// 0.49 lb each: weight decides. 30 / 0.49 = 61.2, less about half from rounding down.
assert(simulate(base, 500, 1).every(r => r.tore));
near(mean(base), 30 / 0.49 - 0.5, 0.01);

// 0.49 g each in a very strong bag: volume decides, stretch is negligible.
const roomy = { ...base, tictacG: 0.49, strengthG: 1e9 };
assert(simulate(roomy, 500, 1).every(r => !r.tore));
near(mean(roomy), (0.66 * base.bagCm3) / TICTAC_CM3, 0.01);

// Invariants across the range: never overloaded, never overfilled, stretch only helps.
for (const strengthG of [1, 5e3, 2e4, 3e4, 3.5e4, 1e5])
  for (const tictacG of [0.49, base.tictacG]) {
    const p = { ...base, strengthG, tictacG };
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
console.log('ok');
