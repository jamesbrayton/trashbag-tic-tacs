// Monte Carlo model. Internal units: cm, cm³, grams. Plain script so it runs from file://, GitHub Pages and Node.
const G_PER = { kg: 1000, lb: 453.59237 };
const CM3_PER = { L: 1000, gal: 3785.411784 }; // US liquid gallon

const TICTAC = { length: 1.9, width: 0.8, thick: 0.5 };
const TICTAC_G = 0.49;
// "Oblong" = capsule (cylinder + round ends) squashed to the given thickness.
const TICTAC_CM3 = (() => {
  const { length, width, thick } = TICTAC, a = width / 2, b = thick / 2;
  return Math.PI * a * b * (length - width) + (4 / 3) * Math.PI * a * a * b;
})();

// Run-to-run spread (standard deviations). Estimates, not measurements: tune these if you test real bags.
const SPREAD = {
  volume: 0.03,   // bag size, relative to rated
  strength: 0.08, // breaking load, relative to rated
  packing: 0.015, // packing fraction, absolute
  stretch: 0.15,  // stretch, relative
};

// mulberry32: seeded, so a shared link reproduces the same runs.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Normal sample, clipped to ±3 SD so nothing goes negative.
function normal(rand, mean, sd) {
  const z = Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  return mean + sd * Math.max(-3, Math.min(3, z));
}

// p: { bagCm3, strengthG, packing (0-1), stretch (0-1, linear, at breaking load) }
function simulateRun(p, rand) {
  const bagCm3 = p.bagCm3 * normal(rand, 1, SPREAD.volume);
  const strengthG = p.strengthG * normal(rand, 1, SPREAD.strength);
  const packing = Math.min(0.9, normal(rand, p.packing, SPREAD.packing));
  const stretch = p.stretch * normal(rand, 1, SPREAD.stretch);

  const maxByWeight = strengthG / TICTAC_G;
  // Plastic stretches with load, which makes room for more, which adds load.
  // Iterating up from an empty bag converges on the first count that fills it.
  let n = 0;
  for (let i = 0; i < 100; i++) {
    const strain = stretch * (n / maxByWeight);
    n = Math.min(maxByWeight, (packing * bagCm3 * (1 + strain) ** 3) / TICTAC_CM3);
  }
  const tore = n >= maxByWeight;
  const count = Math.floor(n + 1e-9);
  const strain = stretch * Math.min(1, n / maxByWeight);
  const capacityCm3 = bagCm3 * (1 + strain) ** 3;
  return {
    count, tore, strain, capacityCm3, packing, strengthG,
    loadG: count * TICTAC_G,
    contentCm3: (count * TICTAC_CM3) / packing,
  };
}

function simulate(p, runs, seed) {
  const rand = rng(seed);
  return Array.from({ length: runs }, () => simulateRun(p, rand));
}

// With a wide spread nearly every count is unique, so the mode is taken from the tallest histogram bin.
function summarize(counts, targetBins = 30) {
  const s = [...counts].sort((a, b) => a - b), n = s.length;
  const raw = (s[n - 1] - s[0] + 1) / targetBins;
  const mag = 10 ** Math.floor(Math.log10(Math.max(1, raw)));
  const width = raw <= 1 ? 1 : [1, 2, 5, 10].map(m => m * mag).find(w => w >= raw);
  const start = Math.floor(s[0] / width) * width;
  const bins = Array.from({ length: Math.floor((s[n - 1] - start) / width) + 1 },
    (_, i) => ({ lo: start + i * width, hi: start + (i + 1) * width - 1, n: 0 }));
  for (const c of s) bins[Math.floor((c - start) / width)].n++;
  return {
    mean: s.reduce((a, b) => a + b, 0) / n,
    median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2,
    mode: bins.reduce((a, b) => (b.n > a.n ? b : a)), // lo === hi means an exact value
    min: s[0], max: s[n - 1], bins,
  };
}

// Cost of one full bag: the tic-tacs it holds plus the bag itself. Each price is { price, count } for a package.
// Tax is not included.
function bagCost(held, tictac, bag) {
  const tictacs = (held * tictac.price) / tictac.count, bagOnly = bag.price / bag.count;
  return { tictacs, bag: bagOnly, total: tictacs + bagOnly };
}

if (typeof module !== 'undefined') {
  module.exports = { G_PER, CM3_PER, TICTAC_CM3, TICTAC_G, simulate, summarize, bagCost };
}
