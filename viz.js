// 3D view of one simulated run. Pieces are placed from the model's numbers (true scale, true volume);
// they are not collision-simulated.
// ponytail: scripted placement, pieces can overlap slightly. Swap in Rapier if real contact physics matters.
const PHONE = matchMedia('(pointer: coarse)').matches; // phone GPUs: fewer, simpler pieces, no antialiasing, lower pixel ratio
const MAX_PIECES = PHONE ? 4000 : 12000; // above this only the visible outer layer is drawn, around a solid core
const FILL_S = 4, DROP = 0.08, TEAR_S = 1.8;
const ROWS = 44, COLS = 56, HOLE_ROWS = 3;

// Flat width (cm) of a bag holding `cm3`, from the "paper bag problem" approximation. Height = 1.15 × width.
const BAG_ASPECT = 1.15;
function flatWidth(cm3) {
  return Math.cbrt(cm3 / (BAG_ASPECT / Math.PI - 0.142 * (1 - 10 ** -BAG_ASPECT)));
}

async function createStage(el) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');

  const renderer = new THREE.WebGLRenderer({ antialias: !PHONE, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, PHONE ? 1.5 : 2));
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false; // keep page scrolling; zoom is on the buttons
  controls.maxPolarAngle = Math.PI * 0.55;
  renderer.domElement.style.touchAction = 'pan-y'; // swipe up/down scrolls the page, sideways drag rotates

  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b8f86, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(1, 2, 1.5);
  scene.add(sun);

  const pieceGeo = new THREE.CapsuleGeometry(0.4, 1.1, PHONE ? 2 : 3, PHONE ? 6 : 8).scale(1, 1, 0.5 / 0.8);
  const pieces = new THREE.InstancedMesh(pieceGeo, new THREE.MeshStandardMaterial({ roughness: 0.35 }), MAX_PIECES);
  pieces.frustumCulled = false;
  const palette = [0xffffff, 0xffffff, 0xffffff, 0xff9a3d, 0x7ed957].map(c => new THREE.Color(c));
  for (let i = 0; i < MAX_PIECES; i++) pieces.setColorAt(i, palette[(Math.random() * palette.length) | 0]);

  const surface = (rows, material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((rows + 1) * COLS * 3), 3));
    const idx = [];
    for (let j = rows - 1; j >= 0; j--) // top row first, so drawRange can cut the bottom out
      for (let i = 0; i < COLS; i++) {
        const a = j * COLS + i, b = j * COLS + ((i + 1) % COLS);
        idx.push(a, a + COLS, b, b, a + COLS, b + COLS);
      }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, material);
    mesh.frustumCulled = false;
    return mesh;
  };
  const bag = surface(ROWS, new THREE.MeshStandardMaterial({
    color: 0xbfe6ff, transparent: true, opacity: 0.3, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false,
  }));
  const core = surface(ROWS, new THREE.MeshStandardMaterial({ color: 0xcfd8cf, roughness: 1, side: THREE.DoubleSide }));
  const rim = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe6f4ff }));
  rim.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COLS * 3), 3));
  rim.frustumCulled = false;
  // Soft contact shadow on the counter
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const ink = shade.getContext('2d'), fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(0,0,0,.42)'); fade.addColorStop(0.55, 'rgba(0,0,0,.28)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  ink.fillStyle = fade; ink.fillRect(0, 0, 128, 128);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false }));
  const heap = new THREE.Mesh(new THREE.ConeGeometry(1, 0.5, 48).translate(0, 0.25, 0), core.material);
  scene.add(pieces, core, heap, bag, rim, floor);

  // --- bag shape: elliptical slices of constant perimeter, pinched flat at the sealed bottom seam ---
  let W, H, scale; // flat width, height, and display scale that makes drawn volume equal modelled capacity
  const roundness = (t, open) => open * Math.sqrt(1 - (1 - Math.min(t / 0.45, 1)) ** 2);
  const slice = (t, open) => {
    const e = roundness(t, open);
    const a = (2 * W * scale) / (Math.PI * (3 * (1 + e) - Math.sqrt((3 + e) * (1 + 3 * e))));
    return [a, a * e];
  };
  const SLICES = 240, cum = new Float64Array(SLICES + 1);
  function measure(open, spread) { // cumulative volume by height
    for (let j = 1; j <= SLICES; j++) {
      const [a, b] = slice((j - 0.5) / SLICES, open);
      cum[j] = cum[j - 1] + (Math.PI * a * b * spread * H * scale) / SLICES;
    }
  }
  function levelOf(v) {
    if (v >= cum[SLICES]) return 1;
    let lo = 0, hi = SLICES;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] > v) hi = m; else lo = m; }
    return (lo + (v - cum[lo]) / (cum[hi] - cum[lo])) / SLICES;
  }
  // The loaded bottom sags in the middle.
  const sag = (x, t, load) => -0.09 * H * scale * load * (1 - (x / (W * scale / 2)) ** 2) * (1 - t) ** 4;

  let run, drawn, shell, P, raf, onTick, startedAt, floorY;

  function writeSurface(mesh, rows, tOf, radius, open, load, jag) {
    const p = mesh.geometry.attributes.position.array;
    for (let j = 0, k = 0; j <= rows; j++) {
      const t = tOf(j), [a, b] = slice(t, open), r = radius(j);
      for (let i = 0; i < COLS; i++, k += 3) {
        const th = (i / COLS) * 2 * Math.PI;
        p[k] = a * r * Math.cos(th);
        p[k + 1] = t * H * scale + sag(p[k], t, load) + (jag && j === HOLE_ROWS ? jag * Math.sin(i * 12.9898) : 0);
        p[k + 2] = b * r * Math.sin(th);
      }
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  // fill: 0..1 of this run's tic-tacs poured. spill: seconds since tearing, or -1.
  function pose(fill, spill) {
    const load = run.contentCm3 * fill, full = load / run.capacityCm3;
    const spread = 0.35 + 0.65 * Math.min(1, full) ** 0.3; // small loads gather mid-seam
    const open = 0.15 + 0.85 * Math.min(1, full) ** 0.4;
    const weight = Math.min(1, (run.loadG * fill) / run.strengthG);
    scale = P.scale * (1 + run.strain * fill) / (1 + run.strain);
    measure(open, spread);
    const landed = run.contentCm3 * Math.max(0, fill * (1 + DROP) - DROP); // excludes pieces still falling
    const top = H * scale, level = levelOf(landed);

    const m = pieces.instanceMatrix.array;
    for (let i = 0; i < drawn; i++) {
      const age = (fill * (1 + DROP) - (i / drawn)) / DROP, at = i * 16 + 12;
      if (age <= 0) { m[at + 1] = -1e6; continue; }
      const t = shell && i % 6 === 0 ? level : levelOf(((i + 0.5) / drawn) * run.contentCm3);
      const [a, b] = slice(t, open);
      let x = Math.max(0, a * spread - 0.6) * P.rho[i] * P.cos[i];
      let z = Math.max(0, b - 0.4) * P.rho[i] * P.sin[i];
      let y = t * top + sag(x, t, weight) + 0.3;
      if (age < 1) { // falling in through the mouth
        const s = age * age, y0 = top * 1.25;
        y = y0 + (y - y0) * s;
        x *= s; z *= s;
      }
      if (spill >= 0) {
        const s = Math.min(1, Math.max(0, spill - (i / drawn) * 0.9) / 0.7);
        const r = P.heapR * P.heapRho[i];
        const heapY = floorY + 0.3 + P.heapR * 0.5 * (1 - P.heapRho[i]) * (shell ? 1 : P.heapH[i]);
        x += (r * P.cos[i] - x) * s; z += (r * P.sin[i] - z) * s;
        y += (heapY - y) * s * s;
      }
      m[at] = x; m[at + 1] = y; m[at + 2] = z;
    }
    pieces.instanceMatrix.needsUpdate = true;

    writeSurface(bag, ROWS, j => j / ROWS, () => 1, open, weight, spill >= 0 ? H * 0.02 : 0);
    bag.geometry.setDrawRange(0, (ROWS - (spill >= 0 ? HOLE_ROWS : 0)) * COLS * 6);
    const bp = bag.geometry.attributes.position.array;
    rim.geometry.attributes.position.array.set(bp.subarray(ROWS * COLS * 3));
    rim.geometry.attributes.position.needsUpdate = true;

    heap.visible = shell && spill > 0.4;
    heap.position.y = floorY;
    heap.scale.setScalar(P.heapR * 0.96 * Math.min(1, Math.max(0, spill - 0.4)));

    const coreLeft = spill >= 0 ? Math.max(0, 1 - spill / 0.9) : 1;
    core.visible = shell && coreLeft > 0 && landed > 0;
    if (core.visible) {
      const ct = levelOf(landed * coreLeft) * 0.985;
      writeSurface(core, ROWS, j => Math.min(1, j / (ROWS - 1)) * ct, j => (j === ROWS ? 0 : 0.95 * spread), open, weight, 0);
    }
  }

  function render() { renderer.render(scene, camera); }
  controls.addEventListener('change', render);

  function frame(now) {
    const s = (now - startedAt) / 1000, fill = Math.min(1, s / FILL_S);
    const spill = run.tore && s > FILL_S + 0.3 ? s - FILL_S - 0.3 : -1;
    const done = fill === 1 && (!run.tore || spill >= TEAR_S);
    pose(fill, spill);
    onTick(fill, spill >= 0, done);
    render();
    raf = done ? 0 : requestAnimationFrame(frame);
  }

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }

  function play(nextRun, ratedCm3, tick, instant) {
    cancelAnimationFrame(raf);
    run = nextRun; onTick = tick;
    W = flatWidth(ratedCm3); H = W * BAG_ASPECT; scale = 1;
    measure(1, 1);
    P = { scale: Math.cbrt(run.capacityCm3 / cum[SLICES]) };
    scale = P.scale;
    shell = run.count > MAX_PIECES;
    drawn = Math.min(run.count, MAX_PIECES);
    pieces.count = drawn;

    const arr = () => new Float32Array(drawn);
    Object.assign(P, { rho: arr(), cos: arr(), sin: arr(), heapRho: arr(), heapH: arr(),
      heapR: Math.max(4, Math.cbrt((6 * run.contentCm3) / Math.PI)) });
    const o = new THREE.Object3D();
    for (let i = 0; i < drawn; i++) {
      const th = Math.random() * 2 * Math.PI, lid = i % 6 === 0;
      P.cos[i] = Math.cos(th); P.sin[i] = Math.sin(th);
      P.rho[i] = shell && !lid ? 0.95 + 0.05 * Math.random() : Math.sqrt(Math.random());
      P.heapRho[i] = Math.sqrt(Math.random()); P.heapH[i] = Math.random();
      o.rotation.set(Math.random() * 6.3, Math.random() * 6.3, Math.PI / 2 + (Math.random() - 0.5) * 1.6);
      o.updateMatrix();
      o.matrix.toArray(pieces.instanceMatrix.array, i * 16);
    }

    const top = H * scale;
    floorY = (run.tore ? -0.35 : -0.12) * top; // a torn bag needs room to spill; a full one hangs just above the counter
    floor.position.y = floorY;
    floor.scale.setScalar(run.tore ? Math.max(W * 0.6, P.heapR * 1.5) : W * 0.75);
    resize();
    // Frame the bag and the floor pile, with headroom for the counter.
    const low = floorY - (run.tore ? P.heapR * 0.4 : W * 0.15);
    const reserve = camera.aspect < 1 ? 100 : 40; // px kept clear for the counter, which sits over the bag on narrow stages
    const high = low + (top - low) / (1 - reserve / Math.max(el.clientHeight, 2 * reserve)), tan = Math.tan((camera.fov * Math.PI) / 360);
    const halfW = Math.max((W * scale) / 2, run.tore ? P.heapR : 0) * 1.1;
    const dist = Math.max((high - low) / 2 / tan, halfW / (tan * camera.aspect)) + halfW / 2;
    controls.target.set(0, (low + high) / 2, 0);
    camera.far = dist * 10; camera.near = dist / 100;
    camera.position.set(0.36, 0.28, 0.89).setLength(dist).add(controls.target);
    camera.updateProjectionMatrix();
    controls.update();

    if (instant) { pose(1, run.tore ? TEAR_S : -1); onTick(1, run.tore, true); render(); return; }
    startedAt = performance.now();
    raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(resize).observe(el);
  const zoom = k => { // k < 1 moves closer
    const d = camera.position.clone().sub(controls.target);
    d.setLength(Math.min(H * 6, Math.max(H * 0.25, d.length() * k)));
    camera.position.copy(controls.target).add(d);
    controls.update(); render();
  };
  return { play, zoom };
}
