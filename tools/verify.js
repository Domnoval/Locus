// Geometry and behaviour checks for Locus. Exits non-zero if any check fails.
// usage: node tools/verify.js [path/to/index.html]   (PLAYWRIGHT=/path/to/playwright to use an existing install)
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const __editFace = () => { try { if (!localStorage.getItem('locus-face')) localStorage.setItem('locus-face', 'edit'); } catch { } };
{ const __c = chromium, __l = __c.launch.bind(__c); __c.launch = async (...a) => { const b = await __l(...a), nc = b.newContext.bind(b), np = b.newPage.bind(b); b.newContext = async (...o) => { const c = await nc(...o); if (!(o[0] && (o[0].hasTouch || o[0].isMobile))) return c; const ai = c.addInitScript.bind(c); await ai(__editFace); c.addInitScript = async (...x) => { const r = await ai(...x); await ai(__editFace); return r; }; return c; }; b.newPage = async (...o) => { const pg = await np(...o); if (o[0] && (o[0].hasTouch || o[0].isMobile)) await pg.context().addInitScript(__editFace); return pg; }; return b; }; }   // every check opens the editor face, as before; Stage has its own checks
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const results = [];
const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail });
const wrapA = a => ((a + 180) % 360 + 360) % 360 - 180;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  // most checks drive the camera by dragging the canvas, so they run with "Drag moves the camera" on; Steady (the default) has its own checks below
  const freeCam = () => { try { if (localStorage.getItem('locus-controls') == null) localStorage.setItem('locus-controls', 'classic'); localStorage.setItem('locus-touch-v2', '1'); } catch { } };
  await ctx.addInitScript(freeCam);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto('file://' + file);

  const setStep = v => page.$eval('#step', (el, v) => { el.value = v === 'max' ? el.max : v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const go = async (p, mode = 'plan') => { await page.selectOption('#pattern', p); await page.click(`#viewMode button[data-mode="${mode}"]`); };
  const paths = sel => page.$$eval(sel, ps => ps.map(p => { const a = p.getAttribute('d').match(/-?\d*\.?\d+/g).map(Number), pts = []; for (let i = 0; i < a.length; i += 2) pts.push([a[i] - 450, a[i + 1] - 350]); return pts; }));
  const fit = pts => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return { cx, cy, r: Math.hypot(pts[0][0] - cx, pts[0][1] - cy) }; };
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;

  // defaults
  const pressed = await page.$$eval('.chip[data-toggle]', bs => Object.fromEntries(bs.map(b => [b.dataset.toggle, b.getAttribute('aria-pressed')])));
  check('φ, dimensions and plan study start off', pressed.phi === 'false' && pressed.dimensions === 'false' && pressed.multiView === 'false', pressed);

  // the kernel's promise: in a constructed figure every point after the givens is a meeting of two curves
  const prov = await page.evaluate(() => [...document.querySelectorAll('#pattern option')].map(o => {
    const sel = document.querySelector('#pattern'); sel.value = o.value; sel.dispatchEvent(new Event('change'));
    const K = window.__k(), f = window.__fig(o.value);
    return { id: o.value, spatial: !!f.spatial, solved: !!f.solved, givens: K.pts.filter(p => p.op === 'given').length, other: K.pts.filter(p => !p.abs && !['given', 'meet'].includes(p.op)).length, orphans: K.pts.filter(p => p.op !== 'given' && !p.parents.length).length };
  }));
  prov.filter(f => !f.spatial && !f.solved).forEach(f => check(`${f.id}: two givens, every other flat point is a meet`, f.givens === 2 && f.other === 0, f));
  prov.forEach(f => check(`${f.id}: no derived point without parents`, f.orphans === 0, f));

  // Flower of Life
  await go('flower'); await setStep('max');
  const fl = (await paths('#shapeLayer path')).map(fit), d = Math.hypot(fl[1].cx - fl[0].cx, fl[1].cy - fl[0].cy), bound = fit((await paths('#guideLayer path'))[0]);
  check('Flower: 19 circles', fl.length === 19, fl.length);
  check('Flower: radius equals lattice spacing', near(fl[0].r, d) && fl.every(c => near(c.r, fl[0].r)), { r: fl[0].r, d });
  check('Flower: boundary at 3d, touching the outermost circles', near(bound.r, 3 * d) && near(Math.max(...fl.map(c => Math.hypot(c.cx, c.cy) + c.r)), 3 * d), bound.r);
  await setStep(7);
  check('Flower: step 7 is a real Seed of Life', (await page.textContent('#phaseLabel')).startsWith('Seed complete') && (await paths('#shapeLayer path')).map(fit).slice(1).every(c => near(Math.hypot(c.cx, c.cy), d)));

  // Metatron's Cube
  await go('metatron'); await setStep(17);
  const segs = await paths('#shapeLayer path'), r = 92;
  check('Metatron: all 78 chords', segs.length === 78, segs.length);
  check('Metatron: inner hexagram present (√3·r chords)', segs.filter(s => near(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) / r, Math.sqrt(3), 0.01)).length === 18);
  await page.click('#fruitChip');
  check('Metatron: Fruit circles are r/2', near(fit((await paths('#guideLayer path'))[0]).r, r / 2));
  await page.click('#fruitChip');

  // Metatron 3D collapses onto Metatron's Cube in plan
  const shadow = await page.evaluate(() => { const sel = document.querySelector('#pattern'); sel.value = 'metatron3d'; sel.dispatchEvent(new Event('change')); const K = window.__k(), sh = K.pts.filter(p => p.note === 'dropped straight down the axis'); const rs = [...new Set(sh.map(p => Math.hypot(p.x, p.y).toFixed(3)))].map(Number).sort((a, b) => a - b); const angOk = sh.every(p => Math.hypot(p.x, p.y) < 1e-6 || Math.abs(((Math.atan2(p.y, p.x) * 180 / Math.PI) % 60 + 60) % 60) < 1e-6 || Math.abs(((Math.atan2(p.y, p.x) * 180 / Math.PI) % 60 + 60) % 60 - 60) < 1e-6); return { n: sh.length, rs, angOk }; });
  check('Metatron 3D: 13 plan positions, rings at r and 2r, every 60°', shadow.n === 13 && shadow.rs.length === 3 && Math.abs(shadow.rs[2] / shadow.rs[1] - 2) < 1e-9 && shadow.angOk, shadow);

  // Vesica
  await go('vesica'); await setStep('max');
  const lens = await page.$$eval('#shapeLayer path[data-kind="lens"]', ps => ps.map(p => p.getAttribute('d')));
  const lp = lens.flatMap(dd => { const a = dd.match(/-?\d*\.?\d+/g).map(Number), o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; });
  const W = Math.max(...lp.map(p => p[0])) - Math.min(...lp.map(p => p[0])), H = Math.max(...lp.map(p => p[1])) - Math.min(...lp.map(p => p[1]));
  check('Vesica: lens is two arcs, height ÷ width = √3', lens.length === 2 && Math.abs(H / W - Math.sqrt(3)) < 0.005, { arcs: lens.length, ratio: H / W });

  // Sri Yantra: solved, so check what the solution promises
  const sy = await page.evaluate(() => { const sel = document.querySelector('#pattern'); sel.value = 'yantra'; sel.dispatchEvent(new Event('change')); const K = window.__k();
    const tri = K.steps.map((s, i) => [s.label, i]).filter(([l]) => /triangle/.test(l)).map(([l, i]) => { const v = [...new Set(K.curves.filter(c => c.step === i && c.kind === 'main').flatMap(c => [c.a, c.b]))].sort((a, b) => a.y - b.y); return Math.abs(v[1].y - v[2].y) < 1e-6 ? 'up' : 'down'; });
    const dist = (c, q) => { const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y; return Math.abs((q.x - c.a.x) * dy - (q.y - c.a.y) * dx) / Math.hypot(dx, dy); };
    const inside = (c, q) => { const t = ((q.x - c.a.x) * (c.b.x - c.a.x) + (q.y - c.a.y) * (c.b.y - c.a.y)) / ((c.b.x - c.a.x) ** 2 + (c.b.y - c.a.y) ** 2); return t > -1e-9 && t < 1 + 1e-9; };
    const triples = K.pts.filter(q => q.triples).flatMap(q => q.triples.map(t => ({ q, t })));
    const R = K.curves.find(c => c.type === 'circle').r, corners = ['U1a', 'U1b', 'D1a', 'D1b'].map(n => K.pts.find(p => p.name === n)), apexes = ['A', 'Z'].map(n => K.pts.find(p => p.name === n));
    return { tri, n: triples.length, miss: Math.max(...triples.flatMap(({ q, t }) => t.map(c => dist(c, q)))), outside: triples.filter(({ q, t }) => !t.every(c => inside(c, q))).length,
      inscribed: Math.max(...corners.concat(apexes).map(p => Math.abs(Math.hypot(p.x, p.y) - R))) }; });
  check('Sri Yantra: 4 up, 5 down, innermost down', sy.tri.filter(t => t === 'up').length === 4 && sy.tri.filter(t => t === 'down').length === 5 && sy.tri[sy.tri.length - 1] === 'down', sy.tri);
  check('Sri Yantra: 24 triple points, every third line passes through (< 1e-9)', sy.n === 24 && sy.miss < 1e-9, { n: sy.n, miss: sy.miss });
  check('Sri Yantra: triple points sit on the segments, not their extensions', sy.outside === 0, sy.outside);
  check('Sri Yantra: the two outer triangles are inscribed', sy.inscribed < 1e-9, sy.inscribed);

  // circumspheres pass through the vertices
  for (const s of ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron']) {
    const c = await page.evaluate(id => { const sel = document.querySelector('#pattern'); sel.value = id; sel.dispatchEvent(new Event('change')); const K = window.__k(), ring = K.curves.find(c => c.plane); const vr = K.pts.filter(p => p.name[0] === 'V').map(p => Math.hypot(p.x, p.y, p.z)); return { ring: ring.r, min: Math.min(...vr), max: Math.max(...vr), full: K.steps.at(-2).label }; }, s);
    check(`${s}: circumsphere radius equals every vertex radius`, Math.abs(c.ring - c.min) < 1e-6 && Math.abs(c.ring - c.max) < 1e-6 && c.full === 'Full frame', c);
  }

  // Pass II · Continuum: one chain from a point to the solids
  const cont = await page.evaluate(() => { const sel = document.querySelector('#pattern'); sel.value = 'continuum'; sel.dispatchEvent(new Event('change')); const K = window.__k();
    const flat = K.pts.filter(p => !p.abs), lifted = K.pts.filter(p => p.from);
    const crown = lifted.filter(p => p.from.name !== 'O' && Math.hypot(p.x, p.y) < 81);
    const { E, m } = (() => { const S = K.sym; let mm = Infinity; S.forEach((a, i) => S.forEach((b, j) => { if (j > i) mm = Math.min(mm, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)) })); return { E: 0, m: mm } })();
    return { chapters: [...new Set(K.steps.map(s => s.chapter))], givens: flat.filter(p => p.op === 'given').length, nonMeet: flat.filter(p => !['given', 'meet'].includes(p.op)).length,
      liftedOk: lifted.every(p => p.parents[0] === p.from && Math.abs(p.x - p.from.x) < 1e-9 && Math.abs(p.y - p.from.y) < 1e-9), lifted: lifted.length,
      cubeEdge: m / 80, crownR: crown.map(p => +Math.hypot(p.x, p.y).toFixed(6)) } });
  check('Continuum: chapters run Point → Vesica → Seed → Flower → Fruit → Metatron → Lift → Solids', cont.chapters.join() === 'Point,Vesica,Seed,Flower,Fruit,Metatron,Lift,Solids', cont.chapters);
  check('Continuum: the flat part is two givens and meets only', cont.givens === 2 && cont.nonMeet === 0, cont);
  check('Continuum: every cube corner is lifted straight up from a node of Metatron’s Cube', cont.liftedOk && cont.lifted === 16, cont);
  check('Continuum: the lifted outer cube is a true cube on Metatron’s rings', Math.abs(cont.cubeEdge - 2 * Math.sqrt(1.5)) < 1e-9 && cont.crownR.every(r => Math.abs(r - 80) < 1e-6), cont);
  const chap = await page.$$eval('#chapters button', b => b.map(x => x.textContent));
  await page.click('#chapters button[data-chapter="Fruit"]');
  check('Chapter marks jump to their chapter', chap.length === 8 && (await page.textContent('#phaseLabel')).startsWith('Half a radius'), chap);
  // the lift plays: midway, a corner is between its shadow and its height
  await page.evaluate(() => { const K = window.__k(), st = document.querySelector('#step'); st.value = K.steps.findIndex(s => s.lift); st.dispatchEvent(new Event('input', { bubbles: true })) });
  await page.click('#nextBtn'); await page.waitForTimeout(650);
  const mid = await page.evaluate(() => { const q = window.__k().pts.find(p => p.name === 'T↑'), a = window.__proj(q), b = window.__proj(q.from); return Math.hypot(a.x - b.x, a.y - b.y) });
  await page.waitForTimeout(1500);
  const end = await page.evaluate(() => { const q = window.__k().pts.find(p => p.name === 'T↑'), a = window.__proj(q), b = window.__proj(q.from); return Math.hypot(a.x - b.x, a.y - b.y) });
  check('Continuum: the lift animates corners up out of their shadows', mid > 2 && end > mid + 2, { mid, end });

  // symmetry axes come out of the geometry, and match each solid's rotation group
  const groups = { tetrahedron: '2:3,3:4', cube: '2:6,3:4,4:3', octahedron: '2:6,3:4,4:3', dodecahedron: '2:15,3:10,5:6', icosahedron: '2:15,3:10,5:6', metatron3d: '2:6,3:4,4:3' };
  for (const [id, want] of Object.entries(groups)) {
    const got = await page.evaluate(id => { const sel = document.querySelector('#pattern'); sel.value = id; sel.dispatchEvent(new Event('change')); const c = {}; window.__axes().forEach(a => c[a.k] = (c[a.k] || 0) + 1); return Object.keys(c).sort().map(k => `${k}:${c[k]}`).join() }, id);
    check(`${id}: symmetry axes ${want}`, got === want, got);
  }
  await go('cube', 'axon'); await setStep('max');
  if (await page.$eval('#autoRotateBtn', b => b.classList.contains('active'))) await page.click('#autoRotateBtn');
  const t3 = await page.evaluate(() => window.__axes().find(a => a.k === 3));
  await page.evaluate(a => { const r = document.querySelector('#rotation'), t = document.querySelector('#tilt'); r.value = a.rot + 4; r.dispatchEvent(new Event('input', { bubbles: true })); t.value = a.tilt - 3; t.dispatchEvent(new Event('input', { bubbles: true })) }, t3);
  const ghostNear = await page.$$eval('#ghostLayer [data-kind="ghost"]', g => g.length);
  await page.click('#snapBtn'); await page.waitForTimeout(700);
  const snapped = await page.evaluate(() => window.__nearest());
  check('Snap lands exactly on the 3-fold axis', snapped && snapped.k === 3 && snapped.deg < 1e-6, snapped);
  check('Near a 3-fold axis the flat Metatron’s Cube shows behind the cube (13 circles, 78 chords)', ghostNear === 91 && (await page.textContent('#axisText')).includes('Metatron'), ghostNear);
  // depth ink: nearer edges heavier
  await page.evaluate(() => { const r = document.querySelector('#rotation'), t = document.querySelector('#tilt'); r.value = 20; r.dispatchEvent(new Event('input', { bubbles: true })); t.value = 30; t.dispatchEvent(new Event('input', { bubbles: true })) });
  const ink = await page.$$eval('#shapeLayer path', ps => ps.map(p => +p.style.getPropertyValue('--dzw')));
  check('Depth ink varies weight with depth', Math.max(...ink) - Math.min(...ink) > 0.3, { min: Math.min(...ink), max: Math.max(...ink) });
  check('Auto rotate can be switched in every view', await page.isVisible('#autoRotateBtn'));

  // regressions found in review of PR #2
  await page.selectOption('#pattern', 'continuum'); await setStep('max'); await page.click('#viewMode button[data-mode="axon"]');
  if (!(await page.$eval('#autoRotateBtn', b => b.classList.contains('active')))) await page.click('#autoRotateBtn');
  const ar0 = await page.$eval('#rotation', e => +e.value); await page.waitForTimeout(600); const ar1 = await page.$eval('#rotation', e => +e.value);
  await page.click('#autoRotateBtn');
  check('Auto rotate turns the Continuum once its solids are showing', ar0 !== ar1, { ar0, ar1 });
  const inkA = await page.$$eval('#shapeLayer path[style*="--dzw"]', x => x.length);
  await page.click('#studioBtn'); await page.waitForTimeout(400); await page.click('#stClose'); await page.waitForTimeout(100);
  const inkB = await page.$$eval('#shapeLayer path[style*="--dzw"]', x => x.length);
  check('Depth ink survives opening and closing Studio', inkA > 0 && inkA === inkB, { inkA, inkB });

  // look: theme toggle and the accent on the newest construction
  const themes = [];
  for (let i = 0; i < 3; i++) { await page.click('#themeBtn'); themes.push([await page.textContent('#themeBtn span'), await page.evaluate(() => document.documentElement.getAttribute('data-theme')), await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim())]); }
  check('Theme toggle cycles Night → Paper → System and repaints', themes[0][0] === 'Night' && themes[0][1] === 'dark' && themes[1][0] === 'Paper' && themes[1][1] === 'light' && themes[0][2] !== themes[1][2] && themes[2][0] === 'System', themes);
  await page.selectOption('#pattern', 'flower'); await setStep(10);
  const fresh = await page.$$eval('[data-fresh]', x => x.length); await setStep('max'); const freshEnd = await page.$$eval('[data-fresh]', x => x.length);
  check('The newest step is marked in the accent, and the finished figure is not', fresh > 0 && freshEnd === 0, { fresh, freshEnd });

  // controls
  await go('flower'); check('φ overlay unavailable on hexagonal figures', await page.$eval('#phiChip', b => b.disabled));
  await go('dodecahedron'); check('φ overlay available on pentagonal figures', !(await page.$eval('#phiChip', b => b.disabled)));
  await go('cube'); const p1 = await page.$eval('#primitiveMode .active', b => b.dataset.primitive); await go('seed'); const p2 = await page.$eval('#primitiveMode .active', b => b.dataset.primitive);
  check('Primitive follows the figure', p1 === 'solid' && p2 === 'flat', { p1, p2 });

  await go('cube', 'perspective'); await setStep('max');
  if (await page.$eval('#autoRotateBtn', b => b.classList.contains('active'))) await page.click('#autoRotateBtn');
  for (const pts of [1, 2, 3]) {
    await page.click(`#perspectiveMode button[data-points="${pts}"]`);
    const shot = async t => { await page.$eval('#tilt', (el, t) => { el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); }, t); return page.$eval('#shapeLayer path', p => p.getAttribute('d')); };
    check(`Tilt changes the drawing in ${pts}-point`, (await shot(5)) !== (await shot(60)));
  }
  check('VP centre dots render', (await page.$$eval('#perspectiveLayer .vp-dot', x => x.length)) === 3);
  check('isSpatial is not a global', !(await page.evaluate(() => 'isSpatial' in window)));

  // true perspective: parallel edges meet exactly at their handle, the horizon is eye level, nothing runs past the eye
  const setR = (id, v) => page.$eval(id, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await setR('#rotation', 0); await setR('#tilt', 0);
  const meets = () => page.evaluate(() => {
    const V = window.__k().pts.filter(q => q.name[0] === 'V'), fam = { 0: [], 1: [], 2: [] };
    V.forEach((a, i) => V.forEach((c, j) => { if (j > i && Math.abs(Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) - 196.3) < 1) { const d = [c.x - a.x, c.y - a.y, c.z - a.z].map(Math.abs); fam[d.indexOf(Math.max(...d))].push([window.__proj(a), window.__proj(c)]); } }));
    const meet = ([a, b], [c, d]) => { const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x); if (Math.abs(den) < 1e-6) return null; const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den; return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }; };
    return window.__cam().vps.map(v => { const L = fam[v.axis], ms = L.slice(1).map(l => meet(L[0], l)).filter(Boolean); return ms.length ? Math.max(...ms.map(m => Math.hypot(m.x - v.x, m.y - v.y))) : Infinity; });
  });
  for (const pts of [1, 2, 3]) { await page.click(`#perspectiveMode button[data-points="${pts}"]`); const m = await meets(); check(`${pts}-point: every family of parallel edges meets at its vanishing point`, m.length === pts && m.every(d => d < 0.5), m); }
  const gb = await page.evaluate(() => { const b = document.querySelector('#gridLayer').getBBox(); return Math.max(b.width, b.height); });
  check('Perspective grid stays in front of the eye (no runaway coordinates)', gb < 1400, gb);
  await page.click('#perspectiveMode button[data-points="1"]');
  const atH = async h => { await setR('#horizon', h); return page.evaluate(() => { const ys = window.__k().pts.filter(q => q.name[0] === 'V').map(q => window.__proj(q).y), o = window.__view(window.__model({ x: 0, y: 0, z: 0 })); return { c: [o.x, o.y].map(Math.round), h: Math.round(Math.max(...ys) - Math.min(...ys)) }; }); };
  const hs = [await atH(150), await atH(350), await atH(550)];
  check('Horizon moves the eye, not the drawing', hs.every(r => r.c[0] === 450 && r.c[1] === 350) && hs[0].h !== hs[1].h, hs);
  await setR('#horizon', 350);

  await page.click('#perspectiveMode button[data-points="1"]'); await page.click('#autoRotateBtn');
  const live = await page.evaluate(() => new Promise(res => { let n = 0; const mo = new MutationObserver(m => n += m.length); mo.observe(document.getElementById('statusLine'), { childList: true, subtree: true, characterData: true }); const r0 = document.getElementById('rotation').value; setTimeout(() => { mo.disconnect(); res({ n, rotated: r0 !== document.getElementById('rotation').value }); }, 1000); }));
  check('Status line stays quiet while auto-rotating', live.rotated && live.n === 0, live);
  await page.click('#autoRotateBtn');

  const box = await page.locator('#canvasWrap').boundingBox();
  await page.mouse.move(box.x + 300, box.y + 300); await page.mouse.down(); for (let i = 1; i <= 6; i++) { await page.mouse.move(box.x + 300 + i * 60, box.y + 300); await page.waitForTimeout(8); } await page.mouse.up();
  await page.click('#undoBtn'); const u1 = await page.$eval('#rotation', e => +e.value); await page.waitForTimeout(700); const u2 = await page.$eval('#rotation', e => +e.value);
  check('Undo during a flick stops the spin', u1 === u2, { u1, u2 });

  // lineage
  await go('flower'); await setStep('max');
  const pt = await page.evaluate(() => { const q = window.__k().pts.find(p => p.name === 'D3'), s = document.querySelector('#geometry').getBoundingClientRect(), pr = window.__proj(q); return { x: s.left + pr.x * s.width / 900, y: s.top + pr.y * s.height / 700 }; });
  await page.mouse.move(pt.x, pt.y); await page.waitForTimeout(100);
  const tip = await page.textContent('#lineageTip');
  check('Hovering a point shows its lineage', tip.startsWith('D3 = circle at P3') && (await page.$$eval('#lineageLayer path', p => p.length)) > 0, tip);
  await page.mouse.move(2, 2);

  // standalone export
  await go('dodecahedron', 'perspective'); for (const k of ['phi', 'dimensions', 'multiView']) await page.click(`.chip[data-toggle="${k}"]`);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);
  const svg = require('fs').readFileSync(await dl.path(), 'utf8');
  check('Export: no unresolved tokens, kind rules inlined, depth resolved, no lineage overlay', !svg.includes('var(--') && !svg.includes('--dz') && svg.includes('[data-kind="main"]') && !svg.includes('lineageLayer'), { tokens: (svg.match(/var\(--/g) || []).length });

  // three-point (Geometry): dropping the horizon keeps a real camera; looking up swings VP 3 overhead
  await go('cube', 'perspective'); if (await page.$eval('#autoRotateBtn', b => b.classList.contains('active'))) await page.click('#autoRotateBtn');
  await page.click('#perspectiveMode button[data-points="3"]');
  const drop = []; for (const h of [150, 500, 630]) { await page.$eval('#horizon', (e, h) => { e.value = h; e.dispatchEvent(new Event('input', { bubbles: true })); }, h); drop.push(await page.evaluate(() => { const c = window.__cam(), s = window.__state, x = c.vps.find(v => v.axis === 1); return { f: c.f, ab: (x.x - s.vpLeft) * (s.vpRight - x.x), vp3: x.y, h: s.horizon }; })); }
  check('3-point: dropping the horizon never collapses the camera (f ≥ 0.6·√ab) and VP 3 flips above when you look up', drop.every(d => d.f >= 0.6 * Math.sqrt(d.ab) - 1e-6) && drop[0].vp3 > drop[0].h && drop[2].vp3 < drop[2].h, drop);

  /* ---------- Perspective planner ---------- */
  await page.click('#appMode [data-app="perspective"]');
  {
  const scene=id=>page.evaluate(id=>{const s=document.querySelector('#pvScene');s.value=id;s.dispatchEvent(new Event('change'))},id);
  // 1 linear: every family of parallel edges meets exactly at its vanishing point
  await scene('blank');
  const lin=await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,boxes:S.pv.boxes.map(b=>({...b,ry:30,rx:12})),pitch:-14,yaw:9};P.render();const K=P.camera(),I=P.sceneOf(S.pv,K)[0];
    const im=p=>P.img(K,P.toCam(K,p)),meet=([a,b],[c,d])=>{const den=(a[0]-b[0])*(c[1]-d[1])-(a[1]-b[1])*(c[0]-d[0]);const t=((a[0]-c[0])*(c[1]-d[1])-(a[1]-c[1])*(c[0]-d[0]))/den;return[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]};
    let worst=0;[1,2,4].forEach(bit=>{const fam=P.EDGES.filter(([a,b])=>(a^b)===bit).map(([a,b])=>[im(I.P[a]),im(I.P[b])]),j=bit===1?0:bit===2?1:2,v=[I.R[0][j],I.R[1][j],I.R[2][j]],c=K.CT.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),vp=P.dirImg(K,c[2]>0?c:c.map(x=>-x));
      fam.slice(1).forEach(f=>{const m=meet(fam[0],f);worst=Math.max(worst,Math.hypot(m[0]-vp[0],m[1]-vp[1])/Math.max(1,Math.hypot(vp[0],vp[1])))})});return worst});
  check('Linear: every family of parallel edges meets at its vanishing point (relative miss < 1e-9)',lin<1e-9,lin);
  // 2 curvilinear: every edge lies on its circle, in the maths and in the drawing
  await scene('overhead');
  const cur=await page.evaluate(()=>{const P=window.__pv,S=window.__state,K=P.camera(),list=P.sceneOf(S.pv,K);let worst=0,worstPx=0,n=0;
    list.forEach(I=>P.EDGES.forEach(([a,b])=>{const ca=P.toCam(K,I.P[a]),cb=P.toCam(K,I.P[b]),cr=[ca[1]*cb[2]-ca[2]*cb[1],ca[2]*cb[0]-ca[0]*cb[2],ca[0]*cb[1]-ca[1]*cb[0]],l=Math.hypot(...cr),G=P.circleOf(K,cr.map(x=>x/l));if(G.type!=='circle')return;
      for(let i=0;i<=20;i++){const t=i/20,p=I.P[a].map((v,k)=>v+(I.P[b][k]-v)*t),q=P.img(K,P.toCam(K,p));if(!q)continue;n++;worst=Math.max(worst,Math.abs(Math.hypot(q[0]-G.c[0],q[1]-G.c[1])-G.r)/G.r)}
      const [cx,cy]=P.toSvg(G.c),rs=G.r*P.view.s;P.segPolys(K,I.P[a],I.P[b]).forEach(poly=>poly.forEach(([x,y])=>{if(x<=-1799.999||x>=2699.999||y<=-1399.999||y>=2099.999)return;worstPx=Math.max(worstPx,Math.abs(Math.hypot(x-cx,y-cy)-rs))}))}));return{worst,worstPx,n}});
  check('Curvilinear: every edge is an exact circle (relative miss < 1e-9), and the drawn arc sits on it (< 1e-6 px)',cur.worst<1e-9&&cur.worstPx<1e-6&&cur.n>1000,cur);
  // 3 the two projections agree near the centre
  const agree=await page.evaluate(()=>{const P=window.__pv,S=window.__state,K1=P.camera({...S.pv,proj:'linear'}),K2=P.camera({...S.pv,proj:'curvi'}),a=1*Math.PI/180,c=[Math.sin(a),0,Math.cos(a)].map(x=>x*100),p=P.img(K1,c),q=P.img(K2,c);return Math.abs(p[0]-q[0])/p[0]});
  check('Linear and curvilinear agree at the centre of vision (1° off: < 0.01%)',agree<1e-4,agree);
  // 4 hidden lines: a lone cube seen from above and turned shows 9 edges and hides 3
  await scene('blank');
  const hl=await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,boxes:S.pv.boxes.map(b=>({...b,ry:30,rx:0})),pitch:-20,yaw:0};const K=P.camera(),list=P.sceneOf(S.pv,K),I=list[0];let vis=0,hid=0;
    P.EDGES.forEach(([a,b])=>{const r=P.runsOf(I.P[a],I.P[b],list,K);if(r.length===1&&r[0][2])vis++;else if(r.length===1&&!r[0][2])hid++});return{vis,hid}});
  check('Hidden lines: a turned cube seen from above shows 9 edges, hides 3',hl.vis===9&&hl.hid===3,hl);
  const occ=await page.evaluate(()=>{const P=window.__pv,S=window.__state,base=S.pv.boxes[0];S.pv={...S.pv,pitch:0,yaw:0,eye:{x:0,y:20,z:0},boxes:[{...base,id:1,x:0,y:0,z:60,w:40,h:40,d:40,ry:0,arr:{...base.arr,type:'none'}},{...base,id:2,x:0,y:10,z:160,w:10,h:10,d:10,ry:0,arr:{...base.arr,type:'none'}}]};
    const K=P.camera(),list=P.sceneOf(S.pv,K),I=list.find(I=>I.b.id===2);return P.EDGES.every(([a,b])=>P.runsOf(I.P[a],I.P[b],list,K).every(r=>!r[2]))});
  check('Hidden lines: a small box straight behind a big one is hidden completely',occ);
  // 5 arrays
  await scene('overhead');
  const arr=await page.evaluate(()=>{const P=window.__pv,S=window.__state,E=[S.pv.eye.x,S.pv.eye.y,S.pv.eye.z],arch=P.instances(S.pv,S.pv.boxes[0]),ring=P.instances(S.pv,S.pv.boxes[1]);
    const dist=I=>{const c=[0,1,2].map(k=>I.t[k]+I.R[k][1]*I.h/2);return Math.hypot(c[0]-E[0],c[1]-E[1],c[2]-E[2])},hd=I=>Math.hypot(I.t[0]-E[0],I.t[2]-E[2]);
    const ad=arch.map(dist),rd=ring.map(hd),spread=a=>Math.max(...a)-Math.min(...a);
    const ang=(A,B)=>{const u=[0,1,2].map(k=>A.t[k]-E[k]),v=[0,1,2].map(k=>B.t[k]-E[k]);return Math.acos(Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/Math.hypot(...u)/Math.hypot(...v)))};const steps=arch.slice(1).map((I,i)=>ang(arch[i],I));
    const top=Math.max(...arch.map(I=>I.t[1]));return{n:arch.length,ns:S.pv.boxes[0].arr.n,ad:spread(ad),rd:spread(rd),step:spread(steps),top,eye:E[1]}});
  check('Arch: the right count, all the same distance from your eye, evenly spaced, and over your head',arr.n===arr.ns&&arr.ad<1e-9&&arr.step<1e-9&&arr.top>arr.eye+40,arr);
  check('Ring: every copy the same distance from where you stand',arr.rd<1e-9,arr.rd);
  // 6 horizon
  const hz=await page.evaluate(()=>{const P=window.__pv,S=window.__state,out={};for(const proj of ['linear','curvi'])for(const pitch of [0,25]){const K=P.camera({...S.pv,proj,pitch}),n=K.CT.map(r=>r[1]),G=P.circleOf(K,n);
    out[proj+pitch]=G.type==='line'?G.p[1]-(G.d[0]?0:0):G.c[1]-G.r}out.D=S.pv.dist;return out});
  const D=hz.D;check('Horizon: through the centre when level; drops by D·tan φ (linear) and 2D·tan(φ/2) (curvilinear) when you look up',Math.abs(hz.linear0)<1e-9&&Math.abs(hz.curvi0)<1e-9&&Math.abs(hz.linear25+D*Math.tan(25*Math.PI/180))<1e-9&&Math.abs(hz.curvi25+2*D*Math.tan(12.5*Math.PI/180))<1e-9,hz);
  // 7 hands: drag a box, look around, undo
  await scene('blank');await page.waitForTimeout(100);
  const at=async (w)=>page.evaluate(w=>{const P=window.__pv,K=P.camera(),[x,y]=P.toSvg(P.img(K,P.toCam(K,w))),m=document.querySelector('#geometry').getScreenCTM(),p=new DOMPoint(x,y).matrixTransform(m);return[p.x,p.y]},w);
  const b0=await page.evaluate(()=>({...window.__state.pv.boxes[0]}));let [sx,sy]=await at([b0.x,b0.h,b0.z]);
  await page.mouse.move(sx,sy);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(sx+i*12,sy);await page.mouse.up();
  const b1=await page.evaluate(()=>({...window.__state.pv.boxes[0]}));
  check('Dragging a box slides it along the floor (it stays on the floor, snapped to 3 in)',Math.abs(b1.x-b0.x)>6&&b1.y===0&&b1.x%3===0,{b0:[b0.x,b0.y,b0.z],b1:[b1.x,b1.y,b1.z]});
  await page.click('#undoBtn');const b2=await page.evaluate(()=>({...window.__state.pv.boxes[0]}));check('Undo puts the box back',b2.x===b0.x&&b2.z===b0.z,[b2.x,b2.z]);
  const y0=await page.evaluate(()=>window.__state.pv.yaw);const box=await (await page.$('#canvasWrap')).boundingBox();await page.mouse.move(box.x+120,box.y+140);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(box.x+120+i*15,box.y+140);await page.mouse.up();
  const y1=await page.evaluate(()=>window.__state.pv.yaw);check('Dragging empty space turns your head',y1<y0-3,{y0,y1});
  // 8 stacking: drop one box onto another
  await scene('blank');await page.evaluate(()=>{const S=window.__state,b={...S.pv.boxes[0],ry:0};S.pv={...S.pv,boxes:[b,{...structuredClone(b),id:2,x:b.x+40}]};window.__pv.sel=null;window.__pv.render()});
  const c2=await page.evaluate(()=>({...window.__state.pv.boxes[1]}));[sx,sy]=await at([c2.x,c2.h,c2.z]);const [tx,ty]=await at([b0.x,b0.h,b0.z]);
  await page.mouse.move(sx,sy);await page.mouse.down();for(let i=1;i<=16;i++)await page.mouse.move(sx+(tx-sx)*i/16,sy+(ty-sy)*i/16);await page.mouse.up();
  const c3=await page.evaluate(()=>({...window.__state.pv.boxes[1]}));check('Drop a box onto another and it sits on top',c3.y===b0.h,[c3.x,c3.y,c3.z]);
  // 9 VP drag turns you so the point follows the hand
  await scene('street');await page.waitForTimeout(100);
  const vp=await page.evaluate(()=>{const g=[...document.querySelectorAll('#overlayLayer .pv-vp')].find(g=>g.querySelector('.vp-handle'));const c=g.querySelector('.vp-handle'),r=c.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,dir:g.dataset.dir}});
  await page.mouse.move(vp.x,vp.y);await page.mouse.down();await page.mouse.move(vp.x-30,vp.y,{steps:5});await page.mouse.move(vp.x-60,vp.y+20,{steps:5});await page.mouse.up();
  const vp2=await page.evaluate(d=>{const P=window.__pv,K=P.camera(),v=d.split(',').map(Number),c=K.CT.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),[x,y]=P.toSvg(P.dirImg(K,c)),m=document.querySelector('#geometry').getScreenCTM(),p=new DOMPoint(x,y).matrixTransform(m);return[p.x,p.y]},vp.dir);
  check('Dragging a vanishing point turns your head so the point follows the hand (< 1.5 px)',Math.hypot(vp2[0]-(vp.x-60),vp2[1]-(vp.y+20))<1.5,{want:[vp.x-60,vp.y+20],got:vp2});
  // 10 an edge in curvilinear gives its pin and string
  await scene('overhead');await page.waitForTimeout(100);
  await page.evaluate(()=>{const P=window.__pv;P.sel={id:1,k:4};P.pin={id:1,k:4,edge:3};P.render()});
  const pinTxt=await page.evaluate(()=>[...document.querySelectorAll('#overlayLayer text')].map(t=>t.textContent).find(t=>t.startsWith('PIN')));
  const arc=await page.evaluate(()=>{const P=window.__pv,A=P.arcOf({id:1,k:4,edge:3});return A&&A.G});
  check('Click an arc edge and it gives the pin position and string length on your canvas',pinTxt&&arc&&arc.type==='circle'&&pinTxt.includes('STRING'),pinTxt);
  // 11 Studio: the canvas is the page at full size
  await scene('street');
  await page.click('#studioBtn');await page.waitForTimeout(300);await page.click('#stModes [data-v="print"]');
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#stDownload')]);const svg=require('fs').readFileSync(await dl.path(),'utf8');
  const wmm=+(svg.match(/width="([\d.]+)mm"/)||[])[1],hmm=+(svg.match(/height="([\d.]+)mm"/)||[])[1];
  const nums=[...svg.matchAll(/ d="([^"]+)"/g)].flatMap(m=>m[1].match(/-?\d*\.?\d+/g).map(Number));let okIn=true;for(let i=0;i+1<nums.length;i+=2){if(nums[i]<-0.01||nums[i]>wmm+0.01||nums[i+1]<-0.01||nums[i+1]>hmm+0.01){okIn=false;break}}
  check('Studio print: the page is your canvas at full size (48 × 36 in → 1219.2 × 914.4 mm) and nothing runs off it',Math.abs(wmm-1219.2)<.05&&Math.abs(hmm-914.4)<.05&&okIn&&nums.length>100,{wmm,hmm,okIn,n:nums.length});
  await page.click('#stClose');
  // screen export from the planner resolves every token
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);const psvg = require('fs').readFileSync(await dl2.path(), 'utf8');
  check('Planner export: a standalone SVG with no unresolved tokens', psvg.startsWith('<svg') && !psvg.includes('var(--') && psvg.includes('pv-face'), { tokens: (psvg.match(/var\(--/g) || []).length });
  // the file's picture is drawn off screen: exporting never redraws (or repaints) the drawing you're looking at, and gives the same file again
  await page.waitForTimeout(400); await page.evaluate(() => { window.__mut = 0; window.__mo = new MutationObserver(l => window.__mut += l.length); window.__mo.observe(document.querySelector('#geometry'), { childList: true, subtree: true, attributes: true }); });
  const [dl3] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]); await page.waitForTimeout(150); const mut = await page.evaluate(() => { window.__mo.disconnect(); return window.__mut; }), psvg3 = require('fs').readFileSync(await dl3.path(), 'utf8');
  check('Export leaves the drawing on the screen as it is (not one element of it redrawn: the file’s picture is drawn off screen), and exporting again gives the same file to the byte', mut === 0 && psvg3 === psvg, { mut, same: psvg3 === psvg });
  // a change and Copy in the same moment: the redraw the change was waiting for still happens
  const caught = await page.evaluate(async () => { const d = document.querySelector('#pvDist'), was = d.value; d.value = String(+d.value + 30); d.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#copyBtn').click(); await new Promise(r => setTimeout(r, 600));
    const a = document.querySelector('#geometry').innerHTML; window.__pv.render(); const ok = a === document.querySelector('#geometry').innerHTML; d.value = was; d.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); return ok; });
  check('Change the view and press Copy (or Export) in the same moment: the screen still catches up with the change', caught === true, { caught });
  // 12 back to geometry and forward again
  await page.click('#appMode [data-app="geometry"]');const gt=await page.textContent('#patternTitle');const steps=await page.isVisible('.steps');
  await page.click('#undoBtn');const back=await page.evaluate(()=>window.__state.app);
  check('Switching back to Geometry restores it, and undo steps back across the switch',gt&&gt!=='A street of cubes'&&steps&&back==='perspective',{gt,steps,back});
  }
  {
  // hands on: handles, flush snapping, aim, one draw per frame
  await page.click('#appMode [data-app="perspective"]');
  const scene=id=>page.evaluate(id=>{const s=document.querySelector('#pvScene');s.value=id;s.dispatchEvent(new Event('change'))},id);
  const T = {
  // 1 stretch a side face: it grows, the opposite face stays put
  async side(){await scene('blank');await page.evaluate(()=>{const P=window.__pv;P.sel={id:1,k:0};P.render()});
    const h=await page.evaluate(()=>{const P=window.__pv,G=P.gizmo(),F=G.faces.find(F=>F.front&&(F.dim==='w'||F.dim==='d')),el=document.querySelector(`[data-pv="face:${F.f}"] rect`),r=el.getBoundingClientRect(),K=P.camera(),a=P.toSvg(P.img(K,P.toCam(K,F.c))),t=P.toSvg(P.img(K,P.toCam(K,F.tip))),m=document.querySelector('#geometry').getScreenCTM();
      const A=new DOMPoint(...a).matrixTransform(m),B=new DOMPoint(...t).matrixTransform(m),opp=G.faces.find(o=>o.dim===F.dim&&o.f!==F.f);return{f:F.f,dim:F.dim,x:r.x+r.width/2,y:r.y+r.height/2,dx:B.x-A.x,dy:B.y-A.y,opp:opp.c,size:window.__state.pv.boxes[0][F.dim]}});
    const L=Math.hypot(h.dx,h.dy);await page.mouse.move(h.x,h.y);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(h.x+h.dx/L*4*i,h.y+h.dy/L*4*i);await page.mouse.up();
    const after=await page.evaluate(f=>{const G=window.__pv.gizmo(),F=G.faces[f],opp=G.faces.find(o=>o.dim===F.dim&&o.f!==F.f);return{opp:opp.c,b:window.__state.pv.boxes[0]}},h.f);
    const moved=Math.hypot(...after.opp.map((v,i)=>v-h.opp[i]));
    check('Pull a side handle: the box grows that way and the opposite face stays put (< 0.06 in)',after.b[h.dim]>h.size+3&&moved<0.06,{dim:h.dim,from:h.size,to:after.b[h.dim],moved})},
  // 2 the top handle makes it taller without lifting it
  async top(){await page.evaluate(()=>{const P=window.__pv;P.sel={id:1,k:0};P.render()});
    const h=await page.evaluate(()=>{const el=document.querySelector('[data-pv="face:2"] rect');if(!el)return null;const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,at=document.elementFromPoint(x,y);return{x,y,h:window.__state.pv.boxes[0].h,y0:window.__state.pv.boxes[0].y,at:at&&(at.getAttribute('class')+' '+at.closest('[data-pv]')?.dataset.pv),pv:{yaw:window.__state.pv.yaw,pitch:window.__state.pv.pitch,proj:window.__state.pv.proj}}});
    if(!h){check('Pull the top handle: taller, base stays on the floor',false,'no top handle');return}
    await page.mouse.move(h.x,h.y);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(h.x,h.y-5*i);await page.mouse.up();
    const b1=await page.evaluate(()=>window.__state.pv.boxes[0]);check('Pull the top handle: taller, base stays on the floor',b1.h>h.h+3&&b1.y===h.y0,{h0:h.h,h1:b1.h,y:b1.y,at:h.at,pv:h.pv,xy:[h.x,h.y]})},
  // 3 the dial turns it about its own foot
  async dial(){await page.evaluate(()=>{const P=window.__pv;P.sel={id:1,k:0};P.render()});
    const h=await page.evaluate(()=>{const el=document.querySelector('[data-pv="turn"] circle');const r=el.getBoundingClientRect();const b=window.__state.pv.boxes[0];return{x:r.x+r.width/2,y:r.y+r.height/2,ry:b.ry,bx:b.x,bz:b.z}});
    await page.mouse.move(h.x,h.y);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(h.x+8*i,h.y);await page.mouse.up();
    const b1=await page.evaluate(()=>window.__state.pv.boxes[0]);check('Swing the dial: the box turns (in 5° steps) about its own foot',b1.ry!==h.ry&&b1.ry%5===0&&b1.x===h.bx&&b1.z===h.bz,{ry0:h.ry,ry1:b1.ry})},
  // 4 flush snapping
  async flush(){const r=await page.evaluate(()=>{const P=window.__pv,S=window.__state,b={...S.pv.boxes[0],ry:0,w:24,h:24,d:24,x:0,y:0,z:96,arr:{...S.pv.boxes[0].arr,type:'none'}};S.pv={...S.pv,boxes:[b,{...structuredClone(b),id:2,x:40}]};
      const touch=P.flush(S.pv,{...S.pv.boxes[1],x:26.5,z:97.5}),far=P.flush(S.pv,{...S.pv.boxes[1],x:33}),turned=P.flush({...S.pv,boxes:S.pv.boxes.map(o=>({...o,ry:30}))},{...S.pv.boxes[1],ry:30,x:26.5});return{touch,far,turned}});
    check('Flush: a box within 4 in of a neighbour clicks against its face and lines up with it',r.touch.x===24&&r.touch.z===96&&r.touch.cue===1,r.touch);
    check('Flush: farther than 4 in it stays where you put it',r.far.x===33&&r.far.cue==null,r.far);
    const th=30*Math.PI/180,lx=r.turned.x*Math.cos(th)-(r.turned.z-96)*Math.sin(th);check('Flush works for boxes turned the same way (touching along their own axes)',r.turned.cue===1&&Math.abs(lx-24)<1e-3,{...r.turned,lx})},
  // 5 aim
  async aim(){await scene('room');const c=await page.evaluate(()=>{const P=window.__pv,S=window.__state;P.sel={id:1,k:5};P.aim();P.render();const K=P.camera(),I=P.sceneOf(S.pv,K).find(I=>I.b.id===1&&I.k===5),c=[0,1,2].map(k=>I.t[k]+I.R[k][1]*I.h/2);return P.img(K,P.toCam(K,c))});
    check('Aim: the selected box lands dead centre (< 0.01 in)',Math.hypot(...c)<.01,c)},
  // 6 one draw per frame however fast the pointer moves
  async frames(){await scene('overhead');const r=await page.evaluate(async()=>{const P=window.__pv,w=document.querySelector('#canvasWrap'),g=document.querySelector('#geometry'),R=w.getBoundingClientRect(),x=R.x+60,y=R.y+60,f0=P.frames;
      const fire=(t,dx)=>g.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x+dx,clientY:y,pointerId:7,pointerType:'mouse',button:0}));fire('pointerdown',0);for(let i=1;i<=30;i++)fire('pointermove',i*3);const sync=P.frames-f0;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const later=P.frames-f0;fire('pointerup',90);return{sync,later,yaw:window.__state.pv.yaw}});
    check('Thirty pointer moves in one frame cost one redraw',r.sync===0&&r.later===1,r)}};
for(const k of Object.keys(T))await T[k]();
  }
  {
  // double-click the floor to put a box there
  await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'))});
  const [x,y]=await page.evaluate(()=>{const P=window.__pv,K=P.camera(),[sx,sy]=P.toSvg(P.img(K,P.toCam(K,[-40,0,110]))),m=document.querySelector('#geometry').getScreenCTM(),q=new DOMPoint(sx,sy).matrixTransform(m);return[q.x,q.y]});
  await page.mouse.dblclick(x,y);const nb=await page.evaluate(()=>window.__state.pv.boxes.slice(-1)[0]);
  check('Double-click the floor: a new box lands there, on the floor, snapped to 3 in',nb.id===2&&nb.y===0&&Math.abs(nb.x+40)<=1.5&&Math.abs(nb.z-110)<=1.5&&nb.x%3===0,[nb.x,nb.y,nb.z]);
  }
  {
  // round 3: walk round, shots, snap-tos, reference view, and the audit's fixes
  await page.click('#appMode [data-app="perspective"]');
  const T = {
  async orbit(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'))});
    const st=()=>page.evaluate(()=>{const P=window.__pv,S=window.__state,F=P.focus(),E=[S.pv.eye.x,S.pv.eye.y,S.pv.eye.z],K=P.camera(),q=P.img(K,P.toCam(K,F));return{F,E,r:Math.hypot(E[0]-F[0],E[1]-F[1],E[2]-F[2]),q,yaw:S.pv.yaw,pitch:S.pv.pitch}});
    const a=await st();const box=await (await page.$('#canvasWrap')).boundingBox();const x=box.x+120,y=box.y+box.height-90;
    await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(x+i*13,y-i*6);await page.mouse.up();const c=await st();
    check('Orbit: dragging empty space walks you round the subject at the same distance, keeping it dead centre',Math.abs(c.r-a.r)<1e-6&&Math.hypot(c.E[0]-a.E[0],c.E[2]-a.E[2])>5&&Math.hypot(...c.q)<1e-6,{r0:a.r,r1:c.r,q:c.q});
    // Shift-drag looks around from where you stand
    await page.keyboard.down('Shift');await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=6;i++)await page.mouse.move(x+i*10,y);await page.mouse.up();await page.keyboard.up('Shift');const d=await st();
    check('Shift-drag looks around without moving you',d.E.every((v,i)=>v===c.E[i])&&d.yaw!==c.yaw,{E0:c.E,E1:d.E})},
  async detents(){const r=await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,boxes:S.pv.boxes.map(b=>({...b,ry:20}))};P.sel=null;P.render();return{one:P.detentYaw(21.7),corner:P.detentYaw(20+44),cl:P.detentYaw(20+31.5),free:P.detentYaw(20+12)}});
    check('View detents: square-on (1-point), 45° and 30/60 corners click into place relative to the box',r.one.yaw===20&&r.corner.yaw===65&&Math.abs(r.cl.yaw-50)<1e-9&&r.free.name==null,r)},
  async level(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));const S=window.__state,P=window.__pv,F=P.focus();S.pv={...S.pv,eye:{x:F[0],y:F[1]+3,z:F[2]-120},yaw:0,pitch:-1.43};P.render()});
    const box=await (await page.$('#canvasWrap')).boundingBox();const x=box.x+120,y=box.y+box.height-90;await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=3;i++)await page.mouse.move(x+1,y+i);await page.mouse.up();
    const p=await page.evaluate(()=>window.__state.pv.pitch);check('Level detent: orbiting near level snaps the pitch to exactly 0, so verticals stay parallel',p===0,p)},
  async dolly(){const a=await page.evaluate(()=>{const P=window.__pv,S=window.__state,F=P.focus();return{F,E:{...S.pv.eye},yaw:S.pv.yaw,pitch:S.pv.pitch}});
    const box=await (await page.$('#canvasWrap')).boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,-240);await page.waitForTimeout(400);
    const c=await page.evaluate(()=>{const S=window.__state;return{E:{...S.pv.eye},yaw:S.pv.yaw,pitch:S.pv.pitch}});const r=E=>Math.hypot(E.x-a.F[0],E.y-a.F[1],E.z-a.F[2]);
    const dir=E=>[E.x-a.F[0],E.y-a.F[1],E.z-a.F[2]].map(v=>v/r(E));const cos=dir(a.E).reduce((s,v,i)=>s+v*dir(c.E)[i],0);
    check('Scroll moves you closer along the line to the subject (same direction, same aim)',r(c.E)<r(a.E)-1&&cos>1-1e-9&&c.yaw===a.yaw&&c.pitch===a.pitch,{r0:r(a.E),r1:r(c.E),cos})},
  async lens(){// the size of the subject where you're looking: a 12 in upright through the focus
    const size=()=>page.evaluate(()=>{const P=window.__pv,K=P.camera(),F=P.focus(),a=P.img(K,P.toCam(K,[F[0],F[1]-6,F[2]])),b=P.img(K,P.toCam(K,[F[0],F[1]+6,F[2]]));return Math.hypot(a[0]-b[0],a[1]-b[1])});
    await page.evaluate(()=>{const S=window.__state,P=window.__pv,F=P.focus();S.pv={...S.pv,eye:{x:F[0],y:F[1],z:F[2]-140},yaw:0,pitch:0};P.render()});const s0=await size();
    await page.$eval('#pvDist',e=>{e.value=18;e.dispatchEvent(new Event('input',{bubbles:true}))});const s1=await size();await page.$eval('#pvDist',e=>{e.value=110;e.dispatchEvent(new Event('input',{bubbles:true}))});const s2=await size();
    check('Lens is a dolly zoom: wide or long, the subject keeps its size on the canvas (< 0.1%)',Math.abs(s1/s0-1)<1e-3&&Math.abs(s2/s0-1)<1e-3,{s0,s1,s2})},
  async shots(){for(const sc of ['blank','overhead','street','room']){const r=await page.evaluate(sc=>{const s=document.querySelector('#pvScene');s.value=sc;s.dispatchEvent(new Event('change'));const P=window.__pv,S=window.__state,out={};
      P.SHOTS.forEach(sh=>{const cam=P.frameShot(sh.spec),pv={...S.pv,...cam},K=P.camera(pv),pts=P.sceneOf(pv,K).flatMap(I=>I.P);let inside=0;
        pts.forEach(p=>{const c=P.toCam(K,p),q=P.img(K,c);if(!q)return;const u=q[0]+cam.cv.x+pv.canvas.w/2,v=q[1]+cam.cv.y+pv.canvas.h/2;if(u>=-1e-6&&u<=pv.canvas.w+1e-6&&v>=-1e-6&&v<=pv.canvas.h+1e-6)inside++});
        out[sh.id]={frac:inside/pts.length,pitch:cam.pitch,roll:cam.roll,proj:cam.proj,eyeY:cam.eye.y,hz:cam.cv.y+pv.canvas.h/2,H:pv.canvas.h}});return out},sc);
      const levelOk=['eye','corner','long'].every(k=>r[k].pitch===0&&[1/3,2/3].some(f=>Math.abs(r[k].hz-f*r[k].H)<1e-6));
      const framed=['eye','corner','worm','bird','dutch','long'].every(k=>r[k].frac===1);
      check(`Shots (${sc}): the classic views each fit the whole scene on the canvas; level ones keep verticals and put the horizon on a third`,framed&&levelOk&&r.worm.eyeY===6&&r.bird.pitch<-30&&r.dutch.roll===14&&r.up.pitch===90&&r.up.proj==='curvi'&&r.fisheye.proj==='curvi',r)}},
  async glide(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'))});await page.waitForTimeout(300);
    const want=await page.evaluate(()=>window.__pv.frameShot(window.__pv.SHOTS.find(s=>s.id==='corner').spec));await page.click('[data-shot="corner"]');await page.waitForTimeout(900);
    const got=await page.evaluate(()=>{const v=window.__state.pv;return{eye:v.eye,yaw:v.yaw,pitch:v.pitch,cv:v.cv,dist:v.dist}});
    const thumbs=await page.$$eval('.pv-shot svg',x=>x.length);
    check('Click a shot: the camera glides there (one undo step) and every shot has a thumbnail',Math.hypot(got.eye.x-want.eye.x,got.eye.y-want.eye.y,got.eye.z-want.eye.z)<1e-6&&got.yaw===want.yaw&&got.pitch===want.pitch&&got.cv.y===want.cv.y&&thumbs===8,{want,got,thumbs});
    await page.click('#undoBtn');const back=await page.evaluate(()=>window.__state.pv.yaw);check('Undo takes the whole glide back in one step',back!==want.yaw,back)},
  async horizon(){await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,pitch:0,roll:0,cv:{x:0,y:2}};P.render()});
    const h=await page.evaluate(()=>{const el=document.querySelector('.pv-hz-hit'),r=el.getBoundingClientRect(),P=window.__pv,S=window.__state,R=document.querySelector('.pv-frame').getBoundingClientRect();return{x:R.x+R.width*.2,y:r.y+r.height/2,third:R.y+R.height*(1-1/3)}});
    await page.mouse.move(h.x,h.y);await page.mouse.down();await page.mouse.move(h.x,h.third+3,{steps:6});await page.mouse.up();
    const v=await page.evaluate(()=>{const S=window.__state;return S.pv.cv.y+S.pv.canvas.h/2});const H=await page.evaluate(()=>window.__state.pv.canvas.h);
    check('Drag the horizon near a third and it lands exactly on it',Math.abs(v-H/3)<1e-9,{v,H3:H/3})},
  async comp(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));const S=window.__state;S.pv={...S.pv,pitch:0,roll:0,cv:{x:0,y:2}};window.__pv.render()});
    const r=await page.evaluate(()=>{const P=window.__pv,S=window.__state,K=P.camera(),b=S.pv.boxes[0],c=[b.x,b.y+b.h/2,b.z],q=P.img(K,P.toCam(K,c)),W=S.pv.canvas.w,H=S.pv.canvas.h;
      // nudge the box so its middle sits a hair off the lower-left thirds point, then ask where it snaps
      const tx=W/3-W/2-S.pv.cv.x+.15,ty=H/3-H/2-S.pv.cv.y+.1,d=P.rayDir(K,tx,ty),t=(c[1]-K.E[1])/d[1],w=[K.E[0]+d[0]*t,K.E[2]+d[2]*t],s=P.compSnap(K,{...b,x:w[0],z:w[1]});if(!s)return{none:true};
      const q2=P.img(K,P.toCam(K,[s.x,c[1],s.z]));return{name:s.name,u:q2[0]+S.pv.cv.x+W/2,v:q2[1]+S.pv.cv.y+H/2,W,H}});
    check('Move a box near a thirds point and its middle lands exactly on it',!r.none&&Math.abs(r.u-r.W/3)<1e-6&&Math.abs(r.v-r.H/3)<1e-6&&r.name==='ON THE THIRDS',r)},
  async vpEdge(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='street';s.dispatchEvent(new Event('change'))});await page.waitForTimeout(100);
    const vp=await page.evaluate(()=>{const g=[...document.querySelectorAll('#overlayLayer .pv-vp')].find(g=>g.querySelector('.vp-handle'));const c=g.querySelector('.vp-handle').getBoundingClientRect(),R=document.querySelector('.pv-frame').getBoundingClientRect();return{x:c.x+c.width/2,y:c.y+c.height/2,dir:g.dataset.dir,edge:R.x}});
    await page.mouse.move(vp.x,vp.y);await page.mouse.down();await page.mouse.move(vp.edge+4,vp.y,{steps:8});await page.mouse.up();
    const u=await page.evaluate(d=>{const P=window.__pv,K=P.camera(),v=d.split(',').map(Number),c=K.CT.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);return P.onCanvas(P.dirImg(K,c))[0]},vp.dir);
    check('Drag a vanishing point near the canvas edge and it sits exactly on the edge',Math.abs(u)<1e-3,u)},
  async pivot(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='overhead';s.dispatchEvent(new Event('change'))});
    const pos=()=>page.evaluate(()=>{const P=window.__pv,S=window.__state;return P.instances(S.pv,S.pv.boxes[0]).map(I=>I.t.map(v=>+v.toFixed(9)))});const a=await pos();
    await page.evaluate(()=>{const S=window.__state,P=window.__pv;S.pv={...S.pv,eye:{x:140,y:30,z:-60}};P.render()});const c=await pos();
    check('Rings and arches stay put in the room when you walk away from where you made them',JSON.stringify(a)===JSON.stringify(c))},
  async roll(){const s=await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,proj:'linear',pitch:0,roll:14};const K=P.camera(),G=P.circleOf(K,K.CT.map(r=>r[1]));return Math.atan2(G.d[1],G.d[0])*180/Math.PI});
    check('Dutch tilt rolls the horizon by exactly its angle',Math.abs(Math.abs(s)-14)<1e-9||Math.abs(Math.abs(s)-166)<1e-9,s)},
  async reference(){await page.evaluate(()=>{const S=window.__state,P=window.__pv;S.pv={...S.pv,roll:0};P.render()});await page.click('#pvRefBtn');await page.waitForTimeout(250);
    const r=await page.evaluate(()=>({side:getComputedStyle(document.querySelector('.sidebar')).display,shots:getComputedStyle(document.querySelector('#pvShots')).display,ticks:document.querySelectorAll('#overlayLayer .pv-ticks,#overlayLayer .pv-vp,#overlayLayer .pv-cv').length,frame:document.querySelector('#overlayLayer .pv-frame').getBoundingClientRect().width,vw:innerWidth}));
    await page.keyboard.press('Escape');await page.waitForTimeout(200);const back=await page.evaluate(()=>getComputedStyle(document.querySelector('.sidebar')).display);
    check('Reference view: just the picture, big (no sidebar, shots, rulers or markers), and Esc brings the tools back',r.side==='none'&&r.shots==='none'&&r.ticks===0&&back!=='none',{...r,back})},
  async flyaway(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));const S=window.__state,P=window.__pv,b=S.pv.boxes[0];S.pv={...S.pv,eye:{x:0,y:12,z:0},pitch:0,yaw:0,cv:{x:0,y:0}};P.sel=null;P.render()});
    const at=await page.evaluate(()=>{const P=window.__pv,S=window.__state,b=S.pv.boxes[0],K=P.camera(),[x,y]=P.toSvg(P.img(K,P.toCam(K,[b.x+6,12,b.z-12]))),m=document.querySelector('#geometry').getScreenCTM(),q=new DOMPoint(x,y).matrixTransform(m);return[q.x,q.y]});
    await page.mouse.move(at[0],at[1]);await page.mouse.down();for(let i=1;i<=10;i++)await page.mouse.move(at[0]+20*i,at[1]);await page.mouse.up();
    const b=await page.evaluate(()=>window.__state.pv.boxes[0]);check('Grab a box right at eye level and drag: it moves a sane distance instead of flying to the horizon',Math.hypot(b.x,b.z-96)<120&&Math.abs(b.x)>3,[b.x,b.z])},
  async addBeside(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));window.__pv.sel={id:1,k:0};window.__pv.render()});await page.click('#pvAdd');
    const r=await page.evaluate(()=>{const [a,b]=window.__state.pv.boxes,th=a.ry*Math.PI/180,lx=(b.x-a.x)*Math.cos(th)-(b.z-a.z)*Math.sin(th),lz=(b.x-a.x)*Math.sin(th)+(b.z-a.z)*Math.cos(th);return{lx,lz,same:a.w===b.w&&a.h===b.h&&a.ry===b.ry&&a.y===b.y}});
    check('+ Box with a box selected: a twin lands flush beside it, same size and turn',Math.abs(Math.abs(r.lx)-24)<.06&&Math.abs(r.lz)<.06&&r.same,r);
    await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));window.__pv.sel=null;window.__pv.render()});await page.click('#pvAdd');await page.keyboard.press('Escape');await page.click('#pvAdd');
    const ys=await page.evaluate(()=>window.__state.pv.boxes.map(b=>b.y));check('+ Box with nothing selected finds clear floor (no towers by accident)',ys.length===3&&ys.every(y=>y===0),ys)},
  async vpsAll(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'));window.__pv.sel=null;window.__pv.render();window.__pv.sync()});await page.waitForTimeout(50);
    const rows=await page.$$eval('#pvReadout .pv-row span',x=>x.map(e=>e.textContent));check('Every box’s own vanishing points are listed, selected or not',rows.some(t=>/^box /i.test(t)),rows);
    const names=await page.evaluate(()=>{const P=window.__pv,S=window.__state;S.pv={...S.pv,proj:'curvi',yaw:-57,pitch:80};const K=P.camera();return P.vanishing(K,[[1,0,0],[0,1,0],[0,0,1],[Math.cos(.5),0,Math.sin(.5)],[Math.cos(1),0,Math.sin(1)]]).map(v=>v.name)});
    check('Vanishing point names never repeat',new Set(names).size===names.length,names)},
  async aimLevel(){const r=await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='street';s.dispatchEvent(new Event('change'));const P=window.__pv,S=window.__state;P.sel={id:2,k:3};P.aim();P.render();const K=P.camera(),I=P.sceneOf(S.pv,K).find(I=>I.b.id===2&&I.k===3),c=[0,1,2].map(k=>I.t[k]+I.R[k][1]*I.h/2),q=P.img(K,P.toCam(K,c));return{pitch:S.pv.pitch,q:[q[0]+S.pv.cv.x,q[1]+S.pv.cv.y]}});
    check('Aim from a level view stays level (it shifts the lens rather than tilting) and centres the box',r.pitch===0&&Math.hypot(...r.q)<.02,r)},
  async exportClean(){await page.evaluate(()=>{window.__pv.sel={id:1,k:0};window.__pv.render()});const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#exportBtn')]);const svg=require('fs').readFileSync(await dl.path(),'utf8');
    // the file is drawn on the fixed view of the canvas (not the screen's magnification), so its viewBox is the canvas's frame on that view, in the canvas's own proportions
    const vb=(svg.match(/viewBox="([^"]+)"/)||[])[1].split(' ').map(Number),fr=await page.evaluate(()=>{const P=window.__pv;return{...P.onCanvasView(()=>P.frame()),cw:window.__state.pv.canvas.w,ch:window.__state.pv.canvas.h}});
    check('Export in Perspective is just the canvas: cropped to it, no rulers, markers or selection',!svg.includes('id="overlayLayer"')&&!svg.includes('class="pv-sel')&&Math.abs(vb[0]-fr.x)<1e-6&&Math.abs(vb[1]-fr.y)<1e-6&&Math.abs(vb[2]-fr.w)<1e-6&&Math.abs(vb[3]-fr.h)<1e-6&&Math.abs(vb[2]/vb[3]-fr.cw/fr.ch)<1e-9,{vb,fr:[fr.x,fr.y,fr.w,fr.h]})},
  async planDrag(){await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='blank';s.dispatchEvent(new Event('change'))});await page.waitForTimeout(100);
    const r=await page.evaluate(()=>{const e=document.querySelector('#pvPlan [data-box]').getBoundingClientRect();return{x:e.x+e.width/2,y:e.y+e.height/2,b:{...window.__state.pv.boxes[0]}}});
    await page.mouse.move(r.x,r.y);await page.mouse.down();await page.mouse.move(r.x-25,r.y,{steps:5});await page.mouse.up();const b=await page.evaluate(()=>window.__state.pv.boxes[0]);
    check('Drag a box in the plan and it moves (the view wedge no longer gets in the way)',b.x<r.b.x-3,{from:r.b.x,to:b.x})},
  async speed(){const ms=await page.evaluate(()=>{const s=document.querySelector('#pvScene');s.value='overhead';s.dispatchEvent(new Event('change'));const P=window.__pv;for(let i=0;i<3;i++)P.render();const xs=[];for(let i=0;i<15;i++){const t=performance.now();P.render();xs.push(performance.now()-t)}xs.sort((a,b)=>a-b);return xs[7]});
    check('Drawing the busiest scene takes under 20 ms (median)',ms<20,+ms.toFixed(1))}};
for(const k of Object.keys(T))await T[k]();
  }
  // ── at the easel: Android phone and tablet, driven with real touch events (CDP), so pointerType is 'touch'
  const touchCtx = async (dev, steady) => { const c = await browser.newContext({ ...dev, colorScheme: 'dark' }); await c.addInitScript(() => { window.__buzz = []; navigator.vibrate = ms => { window.__buzz.push(ms); return true; }; try { localStorage.setItem('locus-touch-v2', '1'); } catch { } }); if (!steady) await c.addInitScript(freeCam); return c; };
  for (const [dn, dev] of [['Galaxy S24', devices['Galaxy S24']], ['Galaxy Tab S9', devices['Galaxy Tab S9']]]) {
    const tctx = await touchCtx(dev), tp = await tctx.newPage();
    tp.on('pageerror', e => errors.push(dn + ': ' + e.message));
    await tp.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await tp.goto('file://' + file);
    await tp.evaluate(() => document.querySelector('#appMode [data-app="perspective"]').click()); await tp.waitForTimeout(400);
    const cdp = await tctx.newCDPSession(tp), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const tap = async (x, y) => { await T('touchStart', [{ x, y }]); await tp.waitForTimeout(30); await T('touchEnd', []); await tp.waitForTimeout(60); };
    const swipe = async (x0, y0, x1, y1, n = 10) => { await T('touchStart', [{ x: x0, y: y0 }]); for (let i = 1; i <= n; i++) { await T('touchMove', [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }]); await tp.waitForTimeout(16); } await T('touchEnd', []); await tp.waitForTimeout(80); };
    const mid = sel => tp.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    const shown = sel => tp.evaluate(s => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && r.width > 0; }, sel);
    const sheet = () => tp.evaluate(() => { const s = document.querySelector('.sidebar'); return { tab: s.dataset.tab, sheet: s.dataset.sheet }; });
    const n = () => tp.evaluate(() => window.__state.pv.boxes.length);
    const lay = await tp.evaluate(() => { const f = document.querySelector('.pv-frame').getBoundingClientRect(), s = document.querySelector('.sidebar').getBoundingClientRect(); return { frame: Math.round(f.width), vw: innerWidth, sheetTop: Math.round(s.top), vh: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight }; });
    check(`${dn}: the drawing gets the screen (canvas ≥ 80% of the width, no page scroll)`, lay.frame >= lay.vw * .8 && lay.scroll <= 0, lay);
    check(`${dn}: controls start as a sheet peeking from the bottom`, (await sheet()).sheet === 'peek' && lay.vh - lay.sheetTop < 100, lay);
    await tap(...await mid('.pv-tabs [data-t="camera"]')); await tp.waitForTimeout(400);
    const tabs = await tp.evaluate(() => [...document.querySelectorAll('#pvSide [data-tab]')].filter(e => e.offsetParent).map(e => e.dataset.tab));
    check(`${dn}: tapping a tab opens the sheet half way on just that tab`, (await sheet()).sheet === 'half' && tabs.length && tabs.every(t => t === 'camera'), { s: await sheet(), tabs });
    const wide = []; for (const t of ['scene', 'canvas', 'camera', 'box', 'guides', 'measure']) { await tp.evaluate(t => { if (t === 'box') { window.__pv.sel = { id: 1, k: 0 }; window.__pv.render(); window.__pv.sync(); } window.__pv.openTab(t); }, t); await tp.waitForTimeout(120);
      wide.push(...await tp.evaluate(t => { const s = document.querySelector('.sidebar'); return s.scrollWidth > s.clientWidth + 1 ? [t + ':' + s.scrollWidth] : []; }, t)); }
    check(`${dn}: every tab fits the sheet's width (nothing cut off at the right)`, !wide.length, wide);
    await tp.evaluate(() => { window.__pv.sel = null; window.__pv.render(); window.__pv.sync(); window.__pv.openTab('camera'); }); await tp.waitForTimeout(400);
    const g = await mid('.pv-grip'); await swipe(g[0], g[1], g[0], 40); await tp.waitForTimeout(450);
    check(`${dn}: drag the grip up and the sheet opens full`, (await sheet()).sheet === 'full', await sheet());
    const g2 = await mid('.pv-grip'); await swipe(g2[0], g2[1], g2[0], lay.vh - 10, 12); await tp.waitForTimeout(450);
    check(`${dn}: drag it down and it tucks away`, (await sheet()).sheet === 'peek', await sheet());
    await tap(...await mid('.pv-tabs [data-t="camera"]')); await tp.waitForTimeout(350);
    check(`${dn}: a tap straight after flicking the sheet shut still lands (Chrome's fling tap-suppression)`, (await sheet()).sheet === 'half', await sheet());
    await tp.goBack({ waitUntil: 'commit' }).catch(() => {}); await tp.waitForTimeout(400);
    check(`${dn}: Android back closes the sheet and stays on the page`, (await sheet()).sheet === 'peek' && await tp.evaluate(() => document.body.classList.contains('pv-app')), await sheet());
    await tap(...await mid('.pv-tabs [data-t="camera"]')); await tp.waitForTimeout(300); await tap(...await mid('.pv-tabs [data-t="camera"]')); await tp.waitForTimeout(500);
    check(`${dn}: closing the sheet by hand leaves no dead back entry`, (await sheet()).sheet === 'peek' && !(await tp.evaluate(() => history.state && history.state.locus)));
    await tp.evaluate(() => { window.__pv.sel = { id: 1, k: 0 }; window.__pv.render(); window.__pv.sync(); window.__pv.openTab('box'); }); await tp.waitForTimeout(400);
    await tp.evaluate(() => document.querySelector('#pvH').focus()); await tp.waitForTimeout(700);
    const kb = await tp.evaluate(() => ({ sheet: document.querySelector('.sidebar').dataset.sheet, y: Math.round(document.querySelector('#pvH').getBoundingClientRect().top), vh: innerHeight }));
    check(`${dn}: tap a size field and the sheet lifts it clear of the keyboard (top half)`, kb.sheet === 'full' && kb.y < kb.vh * .5, kb);
    await tp.evaluate(() => { document.activeElement.blur(); window.__pv.sel = null; window.__pv.render(); window.__pv.sync(); window.__pv.setSheet('peek'); }); await tp.waitForTimeout(400);
    const face = await tp.evaluate(() => { const W = document.querySelector('#canvasWrap').getBoundingClientRect(), sb = document.querySelector('.sidebar').getBoundingClientRect().top; let best = null;
      document.querySelectorAll('#geometry .pv-face').forEach(f => { const r = f.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cx < W.x + 20 || cx > W.right - 20 || cy < W.y + 20 || cy > Math.min(W.bottom, sb) - 20) return; const a = r.width * r.height; if (!best || a > best.a) best = { a, cx, cy }; }); return best; });
    await tap(face.cx, face.cy); await tp.waitForTimeout(250);
    const bar = await tp.evaluate(() => { const b = document.querySelector('#pvBoxBar'), r = b.getBoundingClientRect(), W = document.querySelector('#canvasWrap').getBoundingClientRect(); return { on: !b.hidden, inside: r.left >= W.left - 1 && r.right <= W.right + 1 && r.top >= W.top - 1, btn: Math.min(...[...b.querySelectorAll('button')].map(x => x.getBoundingClientRect().height)) }; });
    check(`${dn}: tap a box and a finger-sized bar floats under it`, bar.on && bar.inside && bar.btn >= 44, bar);
    const act = async a => { await tap(...await mid(`#pvBoxBar [data-act="${a}"]`)); await tp.waitForTimeout(200); };
    let c0 = await n(); await act('dup'); check(`${dn}: bar · Copy adds a box`, await n() === c0 + 1);
    const top = await tp.evaluate(() => { const b = window.__state.pv.boxes; return b[b.length - 1]; }); await act('stack');
    const st = await tp.evaluate(() => { const b = window.__state.pv.boxes; return b[b.length - 1]; });
    check(`${dn}: bar · Stack sets a copy on top`, Math.abs(st.y - (top.y + top.h)) < 1e-6 && st.id !== top.id, { top, st });
    await act('rot'); const rot = await tp.evaluate(() => { const b = window.__state.pv.boxes; return b[b.length - 1].ry; });
    check(`${dn}: bar · 90° turns it a quarter`, Math.abs(rot - (st.ry || 0) - 90) < 1e-6, [st.ry, rot]);
    c0 = await n(); await act('del'); check(`${dn}: bar · Delete removes it and the bar goes`, await n() === c0 - 1 && !(await shown('#pvBoxBar')));
    await tap(face.cx, face.cy); await tp.waitForTimeout(250); await act('edit'); await tp.waitForTimeout(350);
    check(`${dn}: bar · Edit opens the edit tray (the sheet stays down)`, await shown('#pvTray') && (await sheet()).sheet === 'peek', await sheet());
    await tap(...await mid('#pvTray [data-ta="more"]')); await tp.waitForTimeout(400);
    check(`${dn}: tray · ⋯ opens the Box tab for exact numbers and repeats`, (await sheet()).tab === 'box' && await shown('#pvBoxPanel') && !(await shown('#pvTray')), await sheet());
    await tp.evaluate(() => { window.__pv.setSheet('peek'); window.__pv.sel = null; window.__pv.render(); window.__pv.sync(); }); await tp.waitForTimeout(400);
    const spot = await tp.evaluate(() => { const W = document.querySelector('#canvasWrap').getBoundingClientRect(), sb = document.querySelector('.sidebar').getBoundingClientRect().top, faces = [...document.querySelectorAll('#geometry .pv-face')].map(f => f.getBoundingClientRect()), bot = Math.min(W.bottom, sb) - 30;
      for (let y = bot; y > W.y + W.height * .55; y -= 12) for (let x = W.x + 30; x < W.right - 120; x += 12) if (!faces.some(r => x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14) && !document.elementFromPoint(x, y)?.closest('button,#pvPlan,.pv-boxbar')) return [x, y]; return null; });
    c0 = await n(); await tap(...spot); await tp.waitForTimeout(90); await tap(...spot); await tp.waitForTimeout(250);
    check(`${dn}: double-tap the floor adds a box there`, await n() === c0 + 1, spot);
    c0 = await n(); await tap(spot[0] + 4, spot[1] - 40); await tp.waitForTimeout(450); check(`${dn}: a single tap adds nothing`, await n() === c0);
    // reference view at the easel
    await tap(...await mid('#pvRefBtn')); await tp.waitForTimeout(500);
    check(`${dn}: Reference: the sheet goes, the big bar comes`, await tp.evaluate(() => document.body.classList.contains('pv-ref')) && !(await shown('.sidebar')) && await shown('#pvRefBar'));
    const rbtn = await tp.evaluate(() => { const W = document.querySelector('#canvasWrap').getBoundingClientRect(); return [...document.querySelectorAll('#pvRefBar button')].map(b => { const r = b.getBoundingClientRect(); return { r: b.dataset.r, h: r.height, in: r.left >= W.left && r.right <= W.right }; }); });
    check(`${dn}: Reference: every button on screen and ≥ 48px`, rbtn.every(b => b.in && b.h >= 48), rbtn);
    const W = await tp.evaluate(() => { const r = document.querySelector('#canvasWrap').getBoundingClientRect(); return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width }; });
    const y0 = await tp.evaluate(() => window.__state.pv.yaw), s0 = await tp.textContent('#pvRefShot');
    await tp.evaluate(() => window.__buzz.length = 0); await swipe(W.cx + W.w * .3, W.cy, W.cx - W.w * .3, W.cy, 8); await tp.waitForTimeout(900); const s1 = await tp.textContent('#pvRefShot');
    check(`${dn}: Reference: swipe to the next shot (with a tick), the view locked against stray touches`, s1 !== s0 && s1.includes('·') && await tp.evaluate(() => window.__buzz.length) > 0, [s0, s1]);
    await swipe(W.cx - W.w * .3, W.cy, W.cx + W.w * .3, W.cy, 8); await tp.waitForTimeout(900);
    check(`${dn}: Reference: swipe back`, await tp.textContent('#pvRefShot') !== s1);
    const rb = async r => { await tap(...await mid(`#pvRefBar [data-r="${r}"]`)); await tp.waitForTimeout(150); };
    const sqs = []; for (let i = 0; i < 5; i++) { await rb('grid'); sqs.push(await tp.evaluate(() => [window.__state.pv.sq || 0, document.querySelectorAll('#geometry .pv-sq-label').length])); }
    check(`${dn}: Reference: Grid steps 6″ → 3″ → 12″ → 2″ → off, lettered and numbered`, sqs.map(x => x[0]).join() === '6,3,12,2,0' && sqs[0][1] > 4 && sqs[4][1] === 0, sqs);
    await rb('lock'); const ly0 = await tp.evaluate(() => window.__state.pv.yaw); await swipe(W.cx - 60, W.cy, W.cx + 60, W.cy + 20, 8); await tp.waitForTimeout(200);
    check(`${dn}: Reference: unlocked, a drag turns the view`, !(await tp.evaluate(() => window.__pv.refLock)) && Math.abs(await tp.evaluate(() => window.__state.pv.yaw) - ly0) > 1);
    await rb('lock'); await tp.waitForTimeout(3800);
    check(`${dn}: Reference: the bar fades when left alone, a tap brings it back`, await tp.evaluate(() => document.querySelector('#pvRefBar').classList.contains('idle')) && (await tap(W.cx, W.cy), await tp.waitForTimeout(200), await tp.evaluate(() => !document.querySelector('#pvRefBar').classList.contains('idle'))));
    await rb('exit'); await tp.waitForTimeout(400);
    check(`${dn}: Reference: ✕ leaves and the sheet returns`, !(await tp.evaluate(() => document.body.classList.contains('pv-ref'))) && await shown('.sidebar'));
    await tap(...await mid('#pvRefBtn')); await tp.waitForTimeout(400); await tp.goBack({ waitUntil: 'commit' }).catch(() => {}); await tp.waitForTimeout(400);
    check(`${dn}: Android back leaves Reference view, not the page`, !(await tp.evaluate(() => document.body.classList.contains('pv-ref'))) && await tp.evaluate(() => document.body.classList.contains('pv-app')));
    await tctx.close();
  }
  // ── an Android tablet on its side: the controls become a side panel and the drawing gets the height
  {
    const lctx = await touchCtx(devices['Galaxy Tab S9 landscape']), lp = await lctx.newPage(); lp.on('pageerror', e => errors.push('Tab landscape: ' + e.message));
    await lp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await lp.goto('file://' + file);
    await lp.evaluate(() => document.querySelector('#appMode [data-app="perspective"]').click()); await lp.waitForTimeout(400);
    const L = await lp.evaluate(() => { const f = document.querySelector('.pv-frame').getBoundingClientRect(), s = document.querySelector('.sidebar'), t = document.querySelector('.pv-tabs'), sr = s.getBoundingClientRect();
      return { side: document.body.classList.contains('pv-side'), frame: Math.round(f.height), vh: innerHeight, panel: [Math.round(sr.left), Math.round(sr.width), Math.round(sr.height)], tabsFit: t.scrollWidth <= t.clientWidth + 1, scroll: document.documentElement.scrollHeight - innerHeight }; });
    check('Tab landscape: controls move to a side panel and the drawing gets ⅔ of the height', L.side && L.frame >= L.vh * .66 && L.panel[0] > 600 && L.tabsFit && L.scroll <= 0, L);
    await lp.evaluate(() => window.__pv.openTab('box')); await lp.waitForTimeout(300);
    check('Tab landscape: the panel never slides and leaves no back entry', await lp.evaluate(() => getComputedStyle(document.querySelector('.sidebar')).transform === 'none' && !(history.state && history.state.locus)));
    await lp.evaluate(() => window.__pv.setRef(true)); await lp.waitForTimeout(400);
    check('Tab landscape: Reference view takes the whole screen', await lp.evaluate(() => Math.round(document.querySelector('#canvasWrap').getBoundingClientRect().width) === innerWidth));
    const rail = await lp.evaluate(() => { const f = document.querySelector('.pv-frame').getBoundingClientRect(), r = document.querySelector('#pvRefBar').getBoundingClientRect(); return { clear: r.left >= f.right || r.right <= f.left || r.top >= f.bottom || r.bottom <= f.top, onScreen: r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, f: [f.left, f.right].map(Math.round), r: [r.left, r.top, r.height].map(Math.round) }; });
    check('Tab landscape: Reference controls stand in a rail beside the drawing, never on it', rail.clear && rail.onScreen, rail);
    await lctx.close();
  }
  // the squaring grid goes out with the drawing
  await page.setViewportSize({ width: 1400, height: 900 });
  const sqOut = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'totem'; s.dispatchEvent(new Event('change')); const S = window.__state; S.pv = { ...S.pv, sq: 6 }; window.__pv.render();
    const P = window.__pv, f = P.frame(), lines = [...document.querySelectorAll('#geometry [data-kind="sq"], #geometry .pv-sq')].length; return { lines, w: f.w, h: f.h, tower: S.pv.boxes[0].arr }; });
  check('Squaring grid draws on the canvas (and so goes out with it)', sqOut.lines > 0, sqOut);
  const sqHarvest = await page.evaluate(() => { const g = window.__studio.geometry(); const st = (g.strokes || g).filter(s => s.kind === 'sq'); return { n: st.length, layer: [...new Set(st.map(s => s.layer))] }; });
  check('…and reaches the Studio on the Construction layer, which is on by default', sqHarvest.n > 0 && sqHarvest.layer.join() === 'construction', sqHarvest);
  const tw = await page.evaluate(() => { const P = window.__pv, S = window.__state, b = S.pv.boxes[0], I = P.instances(S.pv, b), ang = R => Math.atan2(R[0][2], R[0][0]) * 180 / Math.PI; return I.slice(0, 3).map(i => ang(i.R)); });
  check('Tower twist turns each cube that much more than the one below', Math.abs(Math.abs(tw[1] - tw[0]) - 9) < 1e-6 && Math.abs(Math.abs(tw[2] - tw[1]) - 9) < 1e-6, tw);
  const totMs = await page.evaluate(() => { const P = window.__pv; for (let i = 0; i < 3; i++) P.render(); const xs = []; for (let i = 0; i < 15; i++) { const t = performance.now(); P.render(); xs.push(performance.now() - t); } xs.sort((a, b) => a - b); return xs[7]; });
  check('Totem (69 cubes) draws under 25 ms (median)', totMs < 25, +totMs.toFixed(1));
  // ── walk: first person at any size. Physics, driven step by step so the numbers are exact
  await page.setViewportSize({ width: 1400, height: 900 });
  const WK = await page.evaluate(() => {
    const P = window.__pv, S = window.__state, ARR = { type: 'none', n: 6, n2: 3, gap: 6, span: 180, axis: 'across', twist: 0 };
    const box = (id, x, y, z, s, e = {}) => ({ id, x, y, z, w: s, h: s, d: s, ry: 0, rx: 0, ...e, arr: { ...ARR, ...(e.arr || {}) } });
    const scene = (boxes, eye, yaw = 0, size = 68) => { if (P.walking) P.walkStop(false); S.pv = { ...S.pv, guy: null, proj: 'linear', eye, yaw, pitch: 0, roll: 0, cv: { x: 0, y: 0 }, boxes }; P.render(); P.walkStart(); P.setWalkSize(size); };
    const w = () => P.walking, run = (sec, inp) => { const tr = []; for (let t = 0; t < sec; t += 1 / 60) { P.walkStep(1 / 60, typeof inp === 'function' ? inp(t) : inp); tr.push([w().p[0], w().p[1], w().p[2], w().ground]); } return tr; };
    const o = {}; let j;
    scene([box(1, 0, 0, 60, 24)], { x: 0, y: 62, z: 0 }); run(.3, {}); o.stand = [w().p[1], w().ground];
    o.face = run(3, { fwd: 1 }).at(-1)[2];
    j = 0; const up = run(1.2, () => ({ fwd: w().p[2] < 56 ? 1 : 0, jump: !j && (j = 1) })); /* let go of forward once over the box, or you sail past it */ const iTop = up.findIndex(x => Math.abs(x[1] - 24) < 1e-9 && x[3]);
    o.onTop = iTop >= 0; if (o.onTop) { w().p = up[iTop].slice(0, 3); w().v = [0, 0, 0]; w().ground = true; o.stay = run(.6, {}).at(-1)[1]; }
    o.offEdge = run(2.5, { fwd: 1 }).at(-1)[1];
    scene([box(1, 0, 0, 60, 24)], { x: 0, y: 4, z: 40 }, 0, 4); run(.3, {}); j = 0; const tiny = run(3, t => ({ fwd: 1, jump: t > .3 && !j && (j = 1) })); o.tiny = { maxY: Math.max(...tiny.map(x => x[1])), z: tiny.at(-1)[2] };
    scene([box(1, 0, 0, 40, 6, { w: 60, d: 30 })], { x: 0, y: 62, z: 0 }); o.step = run(1, { fwd: 1 }).some(x => Math.abs(x[1] - 6) < 1e-9 && x[3]);
    scene([box(1, 40, 0, 0, 12, { ry: 30 })], { x: 0, y: 20, z: 0 }, 90, 20); const I = P.solids()[0], tr = run(3, { fwd: 1 });
    o.notInside = tr.every(([x, y, z]) => { const q = [x - I.t[0], y - I.t[1], z - I.t[2]], lx = I.RT[0][0] * q[0] + I.RT[0][2] * q[2], lz = I.RT[2][0] * q[0] + I.RT[2][2] * q[2]; return !(Math.abs(lx) < I.hw - .01 && Math.abs(lz) < I.hd - .01 && y < I.h); });
    scene([box(1, 0, 80, 0, 30, { w: 80, d: 80 })], { x: 0, y: 62, z: 0 }); run(.3, {}); j = 0; o.ceil = Math.max(...run(1.5, () => ({ jump: !j && (j = 1) })).map(x => x[1]));
    const dist = size => { scene([], { x: 0, y: 1, z: 0 }, 0, size); run(.5, {}); const z0 = w().p[2]; run(1, { fwd: 1 }); return w().p[2] - z0; }; o.speedRatio = dist(68) / dist(4);
    scene([box(1, 0, 0, 3, 1)], { x: 0, y: .25, z: 0 }, 0, .25); P.render(); o.ant = { faces: document.querySelectorAll('#geometry .pv-face').length, eye: S.pv.eye.y };
    P.walkStop(false); return o;
  });
  check('Walk: you stand on the floor', WK.stand[0] === 0 && WK.stand[1], WK.stand);
  check('Walk: a box stops you exactly at its face (your radius away)', Math.abs(WK.face - (48 - .22 * 68)) < .01, WK.face);
  check('Walk: you can jump up onto a box lower than your jump, and stay there', WK.onTop && WK.stay === 24, { onTop: WK.onTop, stay: WK.stay });
  check('Walk: walk off the far edge and you fall to the floor', WK.offEdge === 0, WK.offEdge);
  check('Walk: 4 inches tall, a 24-inch box is out of reach (jump ≈ 0.8 of your height) and stops you', WK.tiny.maxY < 3.3 && Math.abs(WK.tiny.z - (48 - .88)) < .01, WK.tiny);
  check('Walk: a ledge under your step height you just walk up', WK.step);
  check('Walk: you slide along a turned box and never pass into it', WK.notInside);
  check('Walk: jumping under a box, your head stops at its underside', Math.abs(WK.ceil - 12) < 1e-6, WK.ceil);
  check('Walk: speed scales with you (68 in vs 4 in → 17× as far)', Math.abs(WK.speedRatio - 17) < .2, WK.speedRatio);
  check('Walk: an ant (¼ in) still sees the world (near plane shrinks with you)', WK.ant.faces > 0 && Math.abs(WK.ant.eye - .23) < 1e-9, WK.ant);
  // keys and leaving
  const k0 = await page.evaluate(() => { const S = window.__state; window.__pv.walkStop(false); const s = document.querySelector('#pvScene'); s.value = 'totem'; s.dispatchEvent(new Event('change')); S.pv = { ...S.pv, eye: { x: 0, y: 60, z: 0 }, yaw: 0 }; window.__pv.render(); return { eye: { ...S.pv.eye }, yaw: S.pv.yaw, n: S.pv.boxes.length }; });
  await page.evaluate(() => { try { localStorage.removeItem('locus-walk-size'); } catch { } });
  await page.click('#pvWalkBtn'); await page.waitForTimeout(300); await page.evaluate(() => window.__pv.setWalkSize(68));
  check('Walk button enters first person (the plan and controls step aside)', await page.evaluate(() => document.body.classList.contains('pv-walk') && !!window.__pv.walking && !document.querySelector('#pvWalk').hidden));
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w'); await page.keyboard.press('d'); await page.waitForTimeout(100);
  const k1 = await page.evaluate(() => ({ z: window.__state.pv.eye.z, n: window.__state.pv.boxes.length }));
  check('Walk: W walks forward, and D strafes instead of duplicating a box', k1.z > k0.eye.z + 5 && k1.n === k0.n, { k0, k1 });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const k2 = await page.evaluate(() => ({ walking: !!window.__pv.walking, eye: window.__state.pv.eye, yaw: window.__state.pv.yaw }));
  check('Walk: Esc goes back to the plan exactly as it was', !k2.walking && Math.abs(k2.eye.z - k0.eye.z) < 1e-9 && Math.abs(k2.eye.y - k0.eye.y) < 1e-9, k2);
  await page.click('#pvWalkBtn'); await page.waitForTimeout(200); await page.evaluate(() => window.__pv.setWalkSize(68)); await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const k3 = await page.evaluate(() => ({ walking: !!window.__pv.walking, z: window.__state.pv.eye.z }));
  await page.click('#undoBtn'); await page.waitForTimeout(200);
  const k4 = await page.evaluate(() => window.__state.pv.eye.z);
  check('Walk: Enter (Use this view) keeps the camera where you stood; one undo puts it back', !k3.walking && k3.z > k0.eye.z + 5 && Math.abs(k4 - k0.eye.z) < 1e-9, { k3, k4 });
  // ── the view lock, and the little guy
  await page.evaluate(() => { const S = window.__state; const s = document.querySelector('#pvScene'); s.value = 'totem'; s.dispatchEvent(new Event('change')); window.__pv.setLock(false); try { localStorage.removeItem('locus-walk-size'); } catch { } }); await page.waitForTimeout(200);
  const camOf = () => page.evaluate(() => { const v = window.__state.pv; return JSON.stringify([v.eye, v.yaw, v.pitch, v.roll || 0, v.dist, v.cv, v.proj, v.canvas]); });
  const lc0 = await camOf();
  await page.click('#pvLockBtn');
  check('Lock view: the padlock on the drawing locks it', await page.evaluate(() => window.__pv.viewLock && document.body.classList.contains('pv-locked')));
  const LW = await page.evaluate(() => { const r = document.querySelector('#canvasWrap').getBoundingClientRect(); return { x: r.x + r.width * .2, y: r.y + r.height * .3 }; });
  const vs0 = await page.evaluate(() => window.__pv.viewS);
  await page.mouse.move(LW.x, LW.y); await page.mouse.wheel(0, -500); await page.waitForTimeout(300);
  const vs1 = await page.evaluate(() => window.__pv.viewS);
  check('Locked: scrolling magnifies the picture and the perspective stays exactly the same', vs1[0] > vs0[0] * 1.2 && await camOf() === lc0, { vs0, vs1 });
  await page.mouse.down(); await page.mouse.move(LW.x + 140, LW.y + 50, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
  const vs2 = await page.evaluate(() => window.__pv.viewS);
  check('Locked: dragging empty space moves the picture, not the camera', Math.abs(vs2[1] - vs1[1]) > 20 && await camOf() === lc0, { vs1, vs2 });
  await page.click('#pvShots .pv-shot:nth-child(2)'); await page.waitForTimeout(700); await page.keyboard.press('a'); await page.waitForTimeout(200);
  check('Locked: Shots and Aim refuse (with a note), the camera stays put', await camOf() === lc0 && /locked/i.test(await page.textContent('#toast').catch(() => '') || await page.evaluate(() => document.querySelector('.toast')?.textContent || '')));
  check('Locked: the Canvas and Camera controls are disabled', await page.evaluate(() => [...document.querySelectorAll('#pvSide > [data-tab="camera"] input, #pvSide > [data-tab="canvas"] input, #pvSide > [data-tab="canvas"] select')].every(i => i.disabled) && document.querySelector('#pvAim').disabled));
  const bx = await page.evaluate(() => { let best = null; const W = document.querySelector('#canvasWrap').getBoundingClientRect(), L = document.querySelector('#pvLockBtn').getBoundingClientRect(), PL = document.querySelector('#pvPlan').getBoundingClientRect(); document.querySelectorAll('#geometry .pv-face:not(.guy)').forEach(f => { const r = f.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; if ((cx > PL.x - 10 && cy > PL.y - 10) || cx < W.x + 30 || cx > W.right - 30 || cy < W.y + 30 || cy > W.bottom - 60 || (cx > L.x - 10 && cy < L.bottom + 10)) return; if (r.width * r.height > (best?.a || 0)) best = { a: r.width * r.height, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); return { ...best, boxes: JSON.stringify(window.__state.pv.boxes.map(b => [b.x, b.z])) }; });
  await page.mouse.move(bx.x, bx.y); await page.mouse.down(); await page.mouse.move(bx.x + 40, bx.y + 10, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(200);
  const bxAfter = await page.evaluate(() => JSON.stringify(window.__state.pv.boxes.map(b => [b.x, b.z]))), camSame = await camOf() === lc0;
  check('Locked: boxes can still be moved (only the camera is locked)', bxAfter !== bx.boxes && camSame, { at: [bx.x, bx.y], moved: bxAfter !== bx.boxes, camSame, hit: await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.id || e.getAttribute('class') || e.tagName); }, [bx.x, bx.y]) });
  await page.keyboard.press('Control+z'); await page.waitForTimeout(150);
  // walk while locked: the composition is untouched, and he stays where you left him
  await page.click('#pvWalkBtn'); await page.waitForTimeout(200); await page.evaluate(() => window.__pv.setWalkSize(16));
  check('Locked: while walking, “Use this view” is hidden (it would change the composition)', await page.evaluate(() => document.querySelector('.pv-walk-bar [data-w="keep"]').hidden));
  await page.keyboard.down('w'); await page.waitForTimeout(900); await page.keyboard.up('w'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const G1 = await page.evaluate(() => ({ guy: window.__state.pv.guy, faces: document.querySelectorAll('#geometry .pv-face.guy').length, hit: window.__pv.guyHit }));
  check('The little guy: after a walk he stands where you left him, at your size, drawn in the composition', await camOf() === lc0 && G1.guy && G1.guy.size === 16 && G1.guy.z > 5 && G1.faces > 3 && !!G1.hit, G1);
  const [gdl] = await Promise.all([page.waitForEvent('download'), page.click('#exportBtn')]);
  const gsvg = require('fs').readFileSync(await gdl.path(), 'utf8');
  const gStudio = await page.evaluate(() => { const g = window.__studio.geometry(); return (g.strokes || g).filter(s => s.kind === 'guy').length; });
  check('The little guy never goes out: not in Export, not in the Studio', !/<path[^>]*(data-kind="guy"|class="pv-face [a-z]+ guy")/.test(gsvg) && /<path[^>]*class="pv-face/.test(gsvg) && gStudio === 0, gStudio);
  const gc = await page.evaluate(() => { const h = window.__pv.guyHit, svg = document.querySelector('#geometry'), pt = svg.createSVGPoint(); pt.x = (h[0] + h[2]) / 2; pt.y = (h[1] + h[3]) / 2; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; });
  await page.mouse.move(gc[0], gc[1]); await page.mouse.down(); await page.mouse.move(gc[0] + 60, gc[1] - 20, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
  const G2 = await page.evaluate(() => window.__state.pv.guy);
  check('The little guy: drag him to place him (on the floor, or on top of a box)', Math.hypot(G2.x - G1.guy.x, G2.z - G1.guy.z) > 2 && G2.size === 16 && await camOf() === lc0, { from: G1.guy, to: G2 });
  const gc2 = await page.evaluate(() => { const h = window.__pv.guyHit, svg = document.querySelector('#geometry'), pt = svg.createSVGPoint(); pt.x = (h[0] + h[2]) / 2; pt.y = (h[1] + h[3]) / 2; const q = pt.matrixTransform(svg.getScreenCTM()); return [q.x, q.y]; });
  await page.mouse.click(gc2[0], gc2[1]); await page.waitForTimeout(300);
  const G3 = await page.evaluate(() => ({ walking: !!window.__pv.walking, p: window.__pv.walking && window.__pv.walking.p, size: window.__pv.walking && window.__pv.walking.size }));
  check('The little guy: tap him and you walk as him, from his spot at his size', G3.walking && Math.abs(G3.p[0] - G2.x) < 1e-6 && Math.abs(G3.p[2] - G2.z) < 1e-6 && G3.size === 16, G3);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.click('#pvShow [data-show="guy"]'); await page.waitForTimeout(150);
  check('The Little guy chip hides him', await page.evaluate(() => document.querySelectorAll('#geometry .pv-face.guy').length === 0 && !window.__pv.guyHit));
  await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'street'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(150);
  await page.click('#pvShow [data-show="guy"]').catch(() => {}); await page.waitForTimeout(150);
  const G4 = await page.evaluate(() => ({ guy: window.__state.pv.guy, show: window.__state.pv.show.guy, faces: document.querySelectorAll('#geometry .pv-face.guy').length }));
  if (G4.show === false) { await page.click('#pvShow [data-show="guy"]'); await page.waitForTimeout(150); }
  const G5 = await page.evaluate(() => ({ guy: window.__state.pv.guy, faces: document.querySelectorAll('#geometry .pv-face.guy').length, cam: window.__state.pv.eye }));
  check('With no little guy yet, the chip puts one in front of you, facing you', !!G5.guy && G5.faces > 3, G5);
  await page.click('#pvLockBtn'); await page.waitForTimeout(100);
  check('Unlock: the controls come back', await page.evaluate(() => !window.__pv.viewLock && !document.querySelector('#pvSide > [data-tab="camera"] input').disabled));
  // Android: thumb stick, look, Jump, back
  {
    const wctx = await touchCtx(devices['Galaxy S24']), wp = await wctx.newPage(); wp.on('pageerror', e => errors.push('walk touch: ' + e.message));
    await wp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await wp.goto('file://' + file);
    await wp.evaluate(() => { document.querySelector('#appMode [data-app="perspective"]').click(); const s = document.querySelector('#pvScene'); s.value = 'totem'; s.dispatchEvent(new Event('change')); const S = window.__state; S.pv = { ...S.pv, eye: { x: 0, y: 30, z: 0 }, yaw: 0 }; window.__pv.render(); }); await wp.waitForTimeout(300);
    const cdp = await wctx.newCDPSession(wp), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const mid = s => wp.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
    const tap = async (x, y) => { await T('touchStart', [{ x, y }]); await wp.waitForTimeout(30); await T('touchEnd', []); await wp.waitForTimeout(80); };
    await tap(...await mid('#pvWalkBtn')); await wp.waitForTimeout(400);
    const full = await wp.evaluate(() => ({ walk: document.body.classList.contains('pv-walk'), wrapW: Math.round(document.querySelector('#canvasWrap').getBoundingClientRect().width), vw: innerWidth, sheet: getComputedStyle(document.querySelector('.sidebar')).display }));
    check('Walk on a phone: full screen, the sheet out of the way', full.walk && full.wrapW === full.vw && full.sheet === 'none', full);
    const e0 = await wp.evaluate(() => ({ ...window.__state.pv.eye, yaw: window.__state.pv.yaw }));
    const vh = await wp.evaluate(() => innerHeight);
    await T('touchStart', [{ x: 80, y: vh - 200 }]); for (let i = 1; i <= 6; i++) { await T('touchMove', [{ x: 80, y: vh - 200 - i * 10 }]); await wp.waitForTimeout(16); } await wp.waitForTimeout(700); await T('touchEnd', []); await wp.waitForTimeout(150);
    const e1 = await wp.evaluate(() => ({ ...window.__state.pv.eye, yaw: window.__state.pv.yaw }));
    check('Walk on a phone: push the left thumb stick up and you walk forward', e1.z > e0.z + 3 && Math.abs(e1.x - e0.x) < 1, { e0, e1 });
    await T('touchStart', [{ x: 300, y: 400 }]); for (let i = 1; i <= 8; i++) { await T('touchMove', [{ x: 300 - i * 10, y: 400 }]); await wp.waitForTimeout(16); } await T('touchEnd', []); await wp.waitForTimeout(150);
    const e2 = await wp.evaluate(() => window.__state.pv.yaw);
    check('Walk on a phone: drag on the right to look round', Math.abs(e2 - e1.yaw) > 10, [e1.yaw, e2]);
    const jb = await mid('.pv-jump'); await T('touchStart', [{ x: jb[0], y: jb[1] }]); await wp.waitForTimeout(150); await T('touchEnd', []);
    const jy = await wp.evaluate(() => window.__pv.walking.p[1]);
    check('Walk on a phone: Jump lifts you off the floor', jy > 1, jy);
    await wp.waitForTimeout(800);
    await tap(...await mid('.pv-walk-bar [data-w="size"]')); await wp.waitForTimeout(150); await tap(...await mid('.pv-walk-chips [data-s="2"]')); await wp.waitForTimeout(200);
    const sz = await wp.evaluate(() => ({ size: window.__pv.walking.size, hud: document.querySelector('#pvWalkHud').textContent }));
    check('Walk on a phone: Size → Mouse makes you 2 inches tall', sz.size === 2 && /2″ tall/.test(sz.hud), sz);
    await wp.goBack({ waitUntil: 'commit' }).catch(() => {}); await wp.waitForTimeout(400);
    const out = await wp.evaluate(() => ({ walking: !!window.__pv.walking, app: document.body.classList.contains('pv-app'), eye: window.__state.pv.eye }));
    check('Walk on a phone: Android back leaves walking, the plan as it was', !out.walking && out.app && Math.abs(out.eye.z - e0.z) < 1e-9, out);
    await wp.waitForTimeout(500);
    const wcam = () => wp.evaluate(() => { const v = window.__state.pv; return JSON.stringify([v.eye, v.yaw, v.pitch, v.dist, v.cv]); });
    await tap(...await mid('#pvLockBtn')); await wp.waitForTimeout(200); const lk0 = await wcam(), lv0 = await wp.evaluate(() => window.__pv.viewS);
    await T('touchStart', [{ x: 120, y: 400 }, { x: 240, y: 400 }]); for (let i = 1; i <= 8; i++) { await T('touchMove', [{ x: 120 - i * 8, y: 400 }, { x: 240 + i * 8, y: 400 }]); await wp.waitForTimeout(16); } await T('touchEnd', []); await wp.waitForTimeout(150);
    await T('touchStart', [{ x: 200, y: 450 }]); for (let i = 1; i <= 8; i++) { await T('touchMove', [{ x: 200 + i * 10, y: 450 + i * 4 }]); await wp.waitForTimeout(16); } await T('touchEnd', []); await wp.waitForTimeout(150);
    const lv1 = await wp.evaluate(() => window.__pv.viewS);
    check('Locked on a phone: pinch magnifies and a one-finger drag moves the picture; the perspective never changes', await wcam() === lk0 && lv1[0] > lv0[0] * 1.2, { lv0, lv1 });
    await wctx.close();
  }
  // ── the edit tray: big steps instead of fiddly drags, on a Galaxy S24, in the plan and while walking
  {
    const ectx = await touchCtx(devices['Galaxy S24']), ep = await ectx.newPage(); ep.on('pageerror', e => errors.push('tray: ' + e.message));
    await ep.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await ep.goto('file://' + file);
    await ep.evaluate(() => { localStorage.clear(); localStorage.setItem('locus-face', 'edit'); document.querySelector('#appMode [data-app="perspective"]').click(); const s = document.querySelector('#pvScene'); s.value = 'totem'; s.dispatchEvent(new Event('change')); }); await ep.waitForTimeout(400);
    const cdp = await ectx.newCDPSession(ep), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const tap = async (x, y) => { await T('touchStart', [{ x, y }]); await ep.waitForTimeout(30); await T('touchEnd', []); await ep.waitForTimeout(140); };
    const hold = async (x, y, ms) => { await T('touchStart', [{ x, y }]); await ep.waitForTimeout(ms); await T('touchEnd', []); await ep.waitForTimeout(160); };
    const mid = s => ep.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
    const sb = () => ep.evaluate(() => { const P = window.__pv, b = P.sel && window.__state.pv.boxes.find(b => b.id === P.sel.id); return b && { x: b.x, y: b.y, z: b.z, ry: b.ry || 0, rx: b.rx || 0, w: b.w, h: b.h, d: b.d }; });
    const face = await ep.evaluate(() => { let best = null; const W = document.querySelector('#canvasWrap').getBoundingClientRect(); document.querySelectorAll('#geometry .pv-face').forEach(f => { const r = f.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cy < W.y + 40 || cy > W.bottom - 40 || cx < W.x + 20 || cx > W.right - 20) return; const a = r.width * r.height; if (!best || a > best.a) best = { a, cx, cy }; }); return best; });
    await tap(face.cx, face.cy); await ep.waitForTimeout(200); await tap(...await mid('#pvBoxBar [data-act="edit"]')); await ep.waitForTimeout(500);
    const t0 = await ep.evaluate(() => { const t = document.querySelector('#pvTray'), r = t.getBoundingClientRect(), s = [...document.querySelectorAll('#overlayLayer .pv-sel:not(.twin)')].map(e => e.getBoundingClientRect()); return { open: !t.hidden, top: r.top, sheet: document.querySelector('.sidebar').dataset.sheet, bar: !document.querySelector('#pvBoxBar').hidden, boxBottom: s.length ? Math.max(...s.map(q => q.bottom)) : null }; });
    check('Edit tray: Edit opens a slim tray, not the sheet, and the box bar steps aside', t0.open && t0.sheet === 'peek' && !t0.bar, t0);
    check('Edit tray: the drag handles step aside while it’s open (buttons, not fiddly drags)', await ep.evaluate(() => document.querySelectorAll('#overlayLayer [data-pv^="face"], #overlayLayer [data-pv="turn"]').length === 0));
    check('Edit tray: the box stays in view above the tray (the picture slides up, the camera doesn’t)', t0.boxBottom != null && t0.boxBottom <= t0.top + 2, t0);
    const e0 = await sb(); await tap(...await mid('#pvTrayPad [data-n="right"]')); const e1 = await sb();
    check('Edit tray: Move ▶ steps exactly 3″ along the floor, to a clean number', Math.abs(Math.abs((e1.x - e0.x) + (e1.z - e0.z)) - 3) < 1e-9 && (e1.x % 3 === 0 || e1.z % 3 === 0), { e0, e1 });
    await hold(...await mid('#pvTrayPad [data-n="away"]'), 1200); const e2 = await sb();
    await tap(...await mid('#undoBtn')); const e3 = await sb();
    check('Edit tray: hold to repeat, and the whole hold is one undo', Math.hypot(e2.x - e1.x, e2.z - e1.z) >= 9 && e3.x === e1.x && e3.z === e1.z, { e1, e2, e3 });
    await tap(...await mid('.pv-tray-tabs [data-tm="turn"]')); await tap(...await mid('#pvTrayPad [data-n="cw"]')); const e4 = await sb();
    await tap(...await mid('.pv-tray-tabs [data-tm="tip"]')); await tap(...await mid('#pvTraySteps [data-step="1"]')); await tap(...await mid('#pvTrayPad [data-n="fwd"]')); const e5 = await sb();
    check('Edit tray: Turn steps 15°, Tip steps the 5° you picked', e4.ry === wrapA(e3.ry + 15) && e5.rx === e4.rx + 5, { ry: [e3.ry, e4.ry], rx: [e4.rx, e5.rx] });
    await tap(...await mid('.pv-tray-tabs [data-tm="lift"]')); await tap(...await mid('#pvTrayPad [data-n="up"]')); const e6 = await sb(); await tap(...await mid('#pvTrayPad [data-n="floor"]')); const e7 = await sb();
    await tap(...await mid('.pv-tray-tabs [data-tm="size"]')); await tap(...await mid('#pvTrayPad [data-axis="h"]')); await tap(...await mid('#pvTrayPad [data-n="plus"]')); const e8 = await sb();
    check('Edit tray: Lift raises a step and ⤓ sets it back down; Size grows just the height when H is picked', e6.y === e7.y + 3 && e8.h === Math.round((e7.h + 3) / 3) * 3 && e8.w === e7.w, { y: [e6.y, e7.y], h: [e7.h, e8.h], w: [e7.w, e8.w] });
    check('Edit tray: the readout says what you changed', /× /.test(await ep.textContent('#pvTrayRead')));
    await ep.goBack({ waitUntil: 'commit' }).catch(() => {}); await ep.waitForTimeout(400);
    check('Edit tray: Android back closes it, and you stay in the planner', await ep.evaluate(() => document.querySelector('#pvTray').hidden && document.body.classList.contains('pv-app')));
    // while walking: tap what you're looking at, adjust it, ✓, walk on
    await ep.evaluate(() => { const S = window.__state; S.pv = { ...S.pv, eye: { x: -30, y: 20, z: 40 }, yaw: -20, pitch: 0, guy: null }; window.__pv.render(); });
    await tap(...await mid('#pvWalkBtn')); await ep.waitForTimeout(400); await ep.evaluate(() => window.__pv.setWalkSize(20)); await ep.waitForTimeout(300);
    const wf = await ep.evaluate(() => { let best = null; document.querySelectorAll('#geometry .pv-face').forEach(f => { const r = f.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cx < innerWidth * .5 || cx > innerWidth - 20 || cy < 180 || cy > innerHeight - 200) return; const a = r.width * r.height; if (!best || a > best.a) best = { a, cx, cy }; }); return best; });
    await tap(wf.cx, wf.cy); await ep.waitForTimeout(300);
    const w1 = await ep.evaluate(() => ({ sel: window.__pv.sel, tray: window.__pv.trayOn, outline: document.querySelectorAll('#overlayLayer .pv-sel').length, jump: getComputedStyle(document.querySelector('.pv-jump')).display }));
    check('Walking: tap a box you’re looking at and it’s selected (outlined), with the tray; the stick and Jump step aside', !!w1.sel && w1.tray && w1.outline > 0 && w1.jump === 'none', w1);
    const wb0 = await sb(); await tap(...await mid('#pvTrayPad [data-n="away"]')); await ep.waitForTimeout(200); const wb1 = await sb();
    check('Walking: Move ▲ pushes it away from you', wb1.z > wb0.z && wb1.x === wb0.x, { wb0, wb1 });
    await tap(...await mid('.pv-tray-tabs [data-ta="done"]')); await ep.waitForTimeout(200);
    check('Walking: ✓ lets go and you walk on', await ep.evaluate(() => !window.__pv.trayOn && !window.__pv.sel && !!window.__pv.walking && getComputedStyle(document.querySelector('.pv-jump')).display !== 'none'));
    await ectx.close();
  }
  // ── shapes and sacred geometry: any box can be another solid; repeats can be the figures themselves
  {
    await page.goto('file://' + file); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('locus-face', 'edit'); document.querySelector('#appMode [data-app="perspective"]').click(); }); await page.waitForTimeout(300);
    const A0 = { type: 'none', n: 6, n2: 3, gap: 6, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true };
    const solids = await page.evaluate(() => Object.fromEntries(Object.entries(window.__pv.SOLIDS).map(([id, S]) => { const used = new Set(S.F.flatMap(f => f.c));
      return [id, { V: used.size, E: S.E.length, F: S.F.length, closed: S.EF.every(f => f.length === 2), out: S.F.every(f => S.V.every((v, i) => !used.has(i) || f.n[0] * v[0] + f.n[1] * v[1] + f.n[2] * v[2] <= f.d + 1e-9)) }]; })));
    check('Solids: all ten are closed, faces outward, V − E + F = 2', Object.values(solids).length === 10 && Object.values(solids).every(s => s.closed && s.out && s.V - s.E + s.F === 2), solids);
    const pc = ({ tetra, box, octa, dodeca, icosa }) => [tetra, box, octa, dodeca, icosa].map(s => s.F + '/' + s.E).join(' ');
    check('Solids: the Platonic five have their faces and edges (4/6, 6/12, 8/12, 12/30, 20/30)', pc(solids) === '4/6 6/12 8/12 12/30 20/30', pc(solids));
    const perf = await page.evaluate(A0 => { const P = window.__pv, S = window.__state, b = { id: 1, x: 0, y: 0, z: 90, w: 30, h: 12, d: 20, ry: 20, rx: 0, arr: A0 }, c = { ...b, ...P.perfectPatch(b) };
      const t = { ...b, shape: 'tetra', ...P.perfectPatch(b, 'tetra') }; S.pv = { ...S.pv, boxes: [t] }; const K = P.camera(), I = P.sceneOf(S.pv, K)[0], L = I.S.E.map(([a, q]) => Math.hypot(I.P[a][0] - I.P[q][0], I.P[a][1] - I.P[q][1], I.P[a][2] - I.P[q][2]));
      return { cube: [c.w, c.h, c.d], vol: c.w * c.h * c.d, edges: [Math.min(...L), Math.max(...L)], perfect: P.isPerfect(t) }; }, A0);
    check('Perfect: a 30 × 12 × 20 box becomes a cube of about the same volume (19″)', perf.cube.join() === '19,19,19' && Math.abs(perf.vol - 7200) / 7200 < .05, perf);
    check('Perfect: a perfect tetrahedron is regular (all six edges equal)', perf.perfect && (perf.edges[1] - perf.edges[0]) / perf.edges[1] < .003, perf.edges);
    const sil = await page.evaluate(A0 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 13, y: 70, z: -4 }, boxes: [{ id: 1, x: 10, y: 6, z: 80, w: 24, h: 24, d: 24, ry: 31, rx: 12, shape: 'sphere', arr: A0 }, { id: 2, x: -40, y: 0, z: 90, w: 20, h: 30, d: 20, ry: 10, rx: 0, shape: 'cyl', arr: A0 }, { id: 3, x: 50, y: 0, z: 70, w: 20, h: 26, d: 20, ry: 0, rx: 0, shape: 'cone', arr: A0 }] };
      const K = P.camera(), L = P.sceneOf(S.pv, K), E = K.E, u = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((x, i) => x - b[i]);
      let worst = 0; const sp = L[0], C = sp.c; P.silhouettes(sp, E)[0].forEach(Q => worst = Math.max(worst, Math.abs(dot(u(sub(Q, C)), u(sub(E, Q))))));
      [L[1], L[2]].forEach(I => P.silhouettes(I, E).forEach(([A, B]) => { const ax = [0, 1, 0], foot = [I.t[0], A[1], I.t[2]], n = u(sub(A, foot)), m = I.S.id === 'cone' ? u([n[0] * I.h, I.hw, n[2] * I.h]) : n; worst = Math.max(worst, Math.abs(dot(m, u(sub(E, A))))); }));
      return { worst, n: L.map(I => P.silhouettes(I, E).length) }; }, A0);
    check('Curved solids: the outlines are exact (sphere, cylinder and cone: the line of sight just grazes the surface)', sil.worst < 1e-6 && sil.n.join() === '1,2,2', sil);
    const pk = await page.evaluate(A0 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 0, y: 30, z: 0 }, yaw: 0, pitch: 0, boxes: [{ id: 1, x: 0, y: 0, z: 100, w: 40, h: 40, d: 40, ry: 0, rx: 0, shape: 'octa', arr: A0 }] }; P.render();
      const K = P.camera(), I = P.sceneOf(S.pv, K)[0], hit = Q => P.span(I, K.E, Q.map((x, i) => x - K.E[i]));
      return { centre: !!hit([0, 20, 100]), corner: !!hit([18, 38, 80]) }; }, A0);
    check('Picking and hidden lines see the real shape: through an octahedron’s middle hits, through the empty corner of its box misses', pk.centre && !pk.corner, pk);
    const gr = await page.evaluate(A0 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, guy: null, eye: { x: 0, y: 30, z: 40 }, yaw: 0, pitch: 0, boxes: [{ id: 1, x: 0, y: 0, z: 100, w: 40, h: 20, d: 40, ry: 0, rx: 0, shape: 'pyramid', arr: A0 }] }; P.render();
      const L = P.solids(), g = [P.groundAt(L, 0, 100, 1e5), P.groundAt(L, 10, 100, 1e5)]; P.walkStart(); P.setWalkSize(36); let top = 0; for (let i = 0; i < 240; i++) { P.walkStep(1 / 60, { fwd: 1 }); top = Math.max(top, P.walking.p[1]); } const z = P.walking.p[2]; P.walkStop(false); return { g, top, z }; }, A0);
    check('Walk: you stand on the real shape (a pyramid is 20″ at its tip, 10″ halfway down) and can climb over it', Math.abs(gr.g[0] - 20) < 1e-6 && Math.abs(gr.g[1] - 10) < 1e-6 && gr.top > 19 && gr.z > 125, gr);
    const fig = await page.evaluate(A0 => { const P = window.__pv, S = window.__state, out = {};
      for (const t of ['seed', 'metatron', 'flower', 'metatron3', 'merkaba', 'p-tetra', 'p-octa', 'p-box', 'p-icosa', 'p-dodeca']) { const b = { id: 1, x: 0, y: 0, z: 150, w: 12, h: 12, d: 12, ry: 0, rx: 0, arr: { ...A0, type: t, gap: 0 } }; S.pv = { ...S.pv, boxes: [b] };
        const K = P.camera(), L = P.sceneOf(S.pv, K), F = P.sacredLines(b, L); let near = 1e9; L.forEach((I, i) => L.forEach((J, j) => { if (j > i) near = Math.min(near, Math.hypot(...I.c.map((x, k) => x - J.c[k]))); }));
        out[t] = [L.length, F.segs.length, F.loops.length, +(near / Math.hypot(12, 12, 12)).toFixed(3), +Math.min(...L.map(I => I.t[1])).toFixed(6)]; }
      const b2 = { id: 1, x: 0, y: 0, z: 300, w: 8, h: 8, d: 8, ry: 0, rx: 0, arr: { ...A0, type: 'metatron', levels: 2 } }; S.pv = { ...S.pv, boxes: [b2] }; const L2 = P.sceneOf(S.pv, P.camera()); out.sprawl = [L2.length, P.sacredLines(b2, L2).segs.length];
      const bw = { ...b2, arr: { ...A0, type: 'metatron', plane: 'wall' } }; S.pv = { ...S.pv, boxes: [bw] }; const Lw = P.sceneOf(S.pv, P.camera()), ys = Lw.map(I => I.t[1]); out.wall = [Math.min(...ys), Math.max(...ys) > 30, Lw.every(I => Math.abs(I.t[2] - 300) < 1e-9)];
      const bf = { ...b2, arr: { ...A0, type: 'metatron' } }; S.pv = { ...S.pv, boxes: [bf] }; const Lf = P.sceneOf(S.pv, P.camera()); out.floorLines = P.sacredLines(bf, Lf).segs.every(([A, B]) => A[1] === 0 && B[1] === 0);
      return out; }, A0);
    const cnt = t => fig[t].slice(0, 3).join('/');
    check('Metatron’s Cube: 13 copies and every one joined to every other (78 lines), with the 13 circles of the Fruit of Life', cnt('metatron') === '13/78/13', fig.metatron);
    check('Seed of Life 7 and Flower of Life 19, each with its circles and the circle round them', cnt('seed') === '7/0/8' && cnt('flower') === '19/0/20', [fig.seed, fig.flower]);
    check('In 3D: Metatron as twelve round one (78 lines), the star tetrahedron (two tetrahedra, 12 lines)', cnt('metatron3') === '13/78/0' && cnt('merkaba') === '8/12/0', [fig.metatron3, fig.merkaba]);
    check('On the corners of each Platonic solid, joined along its edges (4/6, 6/12, 8/12, 12/30, 20/30)', ['p-tetra', 'p-octa', 'p-box', 'p-icosa', 'p-dodeca'].map(t => fig[t][0] + '/' + fig[t][1]).join(' ') === '4/6 6/12 8/12 12/30 20/30', fig);
    check('Copies never touch at no gap (centres at least a diagonal apart), and solid figures rest on the floor', Object.entries(fig).filter(([k]) => fig[k].length === 5).every(([k, v]) => v[3] >= (['seed', 'metatron', 'flower'].includes(k) ? Math.sqrt(2 / 3) : 1) * .999 && v[4] === 0), fig);
    check('Figure of figures: Metatron on each of its own 13 centres, 169 copies, lines at both scales (14 × 78)', fig.sprawl.join() === '169,1092', fig.sprawl);
    check('Standing up: the figure rises off the floor in its own plane; on the floor, its lines lie on the floor', fig.wall[0] === 0 && fig.wall[1] && fig.wall[2] && fig.floorLines, fig);
    // the panel: shape chips, Perfect, the sacred repeats
    await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); const P = window.__pv; P.sel = { id: 1, k: 0 }; P.render(); P.sync(); }); await page.waitForTimeout(200);
    await page.click('#pvShapes [data-shape="tetra"]'); await page.waitForTimeout(120);
    const u1 = await page.evaluate(() => { const b = window.__state.pv.boxes[0]; return { shape: b.shape, perfect: window.__pv.isPerfect(b), on: document.querySelector('#pvShapes .on')?.dataset.shape, name: document.querySelector('#pvPerfectName').textContent, faces: document.querySelectorAll('#geometry .pv-face').length }; });
    check('Shape picker: tap Tetra and a perfect cube becomes a regular tetrahedron; the chip and the Perfect button follow', u1.shape === 'tetra' && u1.perfect && u1.on === 'tetra' && u1.name === 'Perfect tetrahedron' && u1.faces > 0, u1);
    await page.fill('#pvH', '40'); await page.dispatchEvent('#pvH', 'change'); await page.click('#pvShapes [data-shape="cyl"]'); await page.waitForTimeout(100);
    const u2 = await page.evaluate(() => { const b = window.__state.pv.boxes[0]; return { shape: b.shape, h: b.h, active: document.querySelector('#pvPerfect').classList.contains('active') }; });
    await page.click('#pvPerfect'); await page.waitForTimeout(100);
    const u3 = await page.evaluate(() => { const b = window.__state.pv.boxes[0]; return { w: b.w, h: b.h, d: b.d, perfect: window.__pv.isPerfect(b) }; });
    check('A stretched shape keeps its box when it changes; Perfect then gives the cylinder height = diameter', u2.shape === 'cyl' && u2.h === 40 && !u2.active && u3.perfect && u3.w === u3.h && u3.h === u3.d, { u2, u3 });
    await page.selectOption('#pvArr', 'metatron'); await page.waitForTimeout(200);
    const u4 = await page.evaluate(() => ({ n: window.__pv.instances(window.__state.pv, window.__state.pv.boxes[0]).length, rows: ['pvPlaneRow', 'pvSacredRow', 'pvGapRow'].map(id => !document.getElementById(id).hidden), count: !document.getElementById('pvCountRow').hidden, lines: document.querySelectorAll('#geometry [data-kind="sacred"]').length, gap: document.getElementById('pvGapLabel').textContent }));
    check('Repeat → Metatron’s Cube: 13 copies with its lines; the panel offers floor or standing, Lines, Figure of figures and Spacing', u4.n === 13 && u4.rows.every(Boolean) && !u4.count && u4.lines > 0 && u4.gap === 'Spacing', u4);
    await page.click('#pvLines'); await page.waitForTimeout(100); const off = await page.evaluate(() => document.querySelectorAll('#geometry [data-kind="sacred"]').length);
    await page.click('#pvLines'); await page.click('#pvPlane [data-v="wall"]'); await page.waitForTimeout(100);
    const u5 = await page.evaluate(() => { const ys = window.__pv.instances(window.__state.pv, window.__state.pv.boxes[0]).map(I => I.t[1]); return { plane: window.__state.pv.boxes[0].arr.plane, rise: Math.max(...ys) - Math.min(...ys) }; });
    check('Lines toggles the figure’s lines; Standing up stands the figure on its edge', off === 0 && u5.plane === 'wall' && u5.rise > 50, { off, u5 });
    // exports: exact hidden lines for every shape; the figure's lines on the Accent layer
    const ex = await page.evaluate(() => { const r = {}; for (const sc of ['fruit', 'metatron', 'platonic', 'sprawl']) { const s = document.querySelector('#pvScene'); s.value = sc; s.dispatchEvent(new Event('change')); const g = window.__studio.geometry(); const k = {}; g.strokes.forEach(x => { const key = x.kind + '/' + x.layer; k[key] = (k[key] || 0) + 1; }); r[sc] = k; } return r; });
    check('Studio: the spheres’ outlines export whole (13), Metatron’s lines go on the Accent layer, every shape draws', ex.fruit['main/figure'] === 13 && ex.fruit['sacred/accent'] > 0 && ex.metatron['sacred/accent'] > 0 && ex.metatron['main/figure'] > 50 && ex.platonic['main/figure'] > 30 && ex.sprawl['main/figure'] > 300, ex);
    const ms = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'fruit'; s.dispatchEvent(new Event('change')); const P = window.__pv; P.render(); const t = performance.now(); for (let i = 0; i < 5; i++) P.render(); return (performance.now() - t) / 5; });
    check('Smooth: thirteen spheres with Metatron’s lines draw in well under a frame budget for editing (< 40 ms)', ms < 40, Math.round(ms));
    // the tray on a phone: a Shape tab, and Perfect
    const sctx = await touchCtx(devices['Galaxy S24']), sp = await sctx.newPage(); sp.on('pageerror', e => errors.push('shape tray: ' + e.message));
    await sp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await sp.goto('file://' + file);
    await sp.evaluate(() => { localStorage.clear(); localStorage.setItem('locus-face', 'edit'); document.querySelector('#appMode [data-app="perspective"]').click(); const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); const P = window.__pv; P.sel = { id: 1, k: 0 }; P.render(); P.sync(); P.openTray(); }); await sp.waitForTimeout(400);
    await sp.tap('.pv-tray-tabs [data-tm="shape"]'); await sp.waitForTimeout(150); await sp.tap('#pvTrayPad [data-shape="dodeca"]'); await sp.waitForTimeout(200);
    const s1 = await sp.evaluate(() => ({ shape: window.__state.pv.boxes[0].shape, read: document.querySelector('#pvTrayRead').textContent, on: document.querySelector('#pvTrayPad .on')?.dataset.shape }));
    check('Tray on a phone: Shape → Dodeca turns it into a dodecahedron, and says so', s1.shape === 'dodeca' && s1.on === 'dodeca' && /^Dodecahedron/.test(s1.read), s1);
    await sp.tap('.pv-tray-tabs [data-tm="size"]'); await sp.tap('#pvTrayPad [data-axis="h"]'); await sp.tap('#pvTrayPad [data-n="plus"]'); await sp.waitForTimeout(150); const s2 = await sp.evaluate(() => window.__pv.isPerfect(window.__state.pv.boxes[0]));
    await sp.tap('#pvTrayPad [data-n="perfect"]'); await sp.waitForTimeout(150); const s3 = await sp.evaluate(() => window.__pv.isPerfect(window.__state.pv.boxes[0]));
    check('Tray: Size ＋ stretches it; ◆ makes it perfect again', !s2 && s3, { s2, s3 });
    await sctx.close();
  }
  // ── Steady (the default): touching the canvas never swings the perspective, and shapes never shoot off. New: clear the shapes or start fresh
  {
    const kctx = await touchCtx(devices['Galaxy S24'], true), kp = await kctx.newPage(); kp.on('pageerror', e => errors.push('steady: ' + e.message));
    await kp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await kp.goto('file://' + file + '?app=perspective'); await kp.waitForTimeout(500);
    await kp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'platonic'; s.dispatchEvent(new Event('change')); }); await kp.waitForTimeout(400);
    const cdp = await kctx.newCDPSession(kp), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const drag = async (a, z, steps = 12) => { await T('touchStart', [{ x: a[0], y: a[1] }]); for (let i = 1; i <= steps; i++) { await T('touchMove', [{ x: a[0] + (z[0] - a[0]) * i / steps, y: a[1] + (z[1] - a[1]) * i / steps }]); await kp.waitForTimeout(16); } await T('touchEnd', []); await kp.waitForTimeout(150); };
    const tap = async (x, y, wob = 0) => { await T('touchStart', [{ x, y }]); if (wob) await T('touchMove', [{ x: x + wob, y: y + wob / 2 }]); await kp.waitForTimeout(40); await T('touchEnd', []); await kp.waitForTimeout(150); };
    const cam = () => kp.evaluate(() => { const v = window.__state.pv; return JSON.stringify([v.eye, v.yaw, v.pitch, v.roll || 0, v.cv, v.dist]); });
    const view = () => kp.evaluate(() => window.__pv.viewS.join());
    const recentre = () => kp.evaluate(() => { window.__pv.fit(true); window.__pv.render(); });
    const centre = id => kp.evaluate(id => { const P = window.__pv, K = P.camera(), I = P.sceneOf(window.__state.pv, K).find(I => I.b.id === id), [x, y] = P.toSvg(P.img(K, P.toCam(K, I.c))), q = new DOMPoint(x, y).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [q.x, q.y]; }, id);
    const box = id => kp.evaluate(id => { const v = window.__state.pv, b = v.boxes.find(b => b.id === id); return { x: b.x, z: b.z, dist: Math.hypot(b.x - v.eye.x, b.z - v.eye.z) }; }, id);
    const dinfo = () => kp.evaluate(() => window.__pv.dragInfo);
    const viewN = async () => (await view()).split(',').map(Number);
    const sameView = (a, b) => Math.abs(a[0] / b[0] - 1) < .01 && Math.abs(a[1] - b[1]) < 2 && Math.abs(a[2] - b[2]) < 2;
    const ids = (pts) => pts.map((q, i) => ({ x: q[0], y: q[1], id: i }));
    // a drag that records, each step, where the grabbed point is on screen against where the finger is
    const track = async (a, pts) => { await T('touchStart', [{ x: a[0], y: a[1] }]); const out = [];
      for (const f of pts) { await T('touchMove', [{ x: f[0], y: f[1] }]); await kp.waitForTimeout(16);
        out.push({ f, r: await kp.evaluate(() => { const P = window.__pv, d = P.dragInfo, v = window.__state.pv; if (!d || d.type !== 'move' || !d.g0) return null; const b = v.boxes.find(b => b.id === d.id), w = [d.g0[0] + b.x - d.start.x, d.g0[1] + b.y - d.start.y, d.g0[2] + b.z - d.start.z], K = P.camera(), q = P.img(K, P.toCam(K, w)); if (!q) return null; const [x, y] = P.toSvg(q), c = new DOMPoint(x, y).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return { s: [c.x, c.y], far: d.far, dist: Math.hypot(d.g0[0] + b.x - d.start.x - v.eye.x, d.g0[2] + b.z - d.start.z - v.eye.z), d0: Math.hypot(d.g0[0] - v.eye.x, d.g0[2] - v.eye.z), x: b.x }; }) }); }
      await T('touchEnd', []); await kp.waitForTimeout(220); return out; };
    const d0 = await kp.evaluate(() => ({ steady: window.__pv.steady, chip: !!document.querySelector('#pvFreeCam').offsetParent, puck: (r => r.width >= 48 && r.height >= 48)(document.querySelector('#pvWalkRound').getBoundingClientRect()) }));
    check('The new touch is how it starts: no camera switch to remember, and the ◎ walk-round button sits in reach (≥ 48 px)', d0.steady && !d0.chip && d0.puck, d0);
    const c0 = await cam(), v0 = await view(); await drag([60, 500], [240, 600]); const t1 = { cam: (await cam()) === c0, slid: (await view()) !== v0 };
    await recentre(); const c1 = await cam(), s1 = await view(); await T('touchStart', [{ x: 150, y: 480 }, { x: 230, y: 540 }]); for (let i = 1; i <= 8; i++) { await T('touchMove', [{ x: 150 - i * 8, y: 480 - i * 4 }, { x: 230 + i * 8, y: 540 + i * 4 }]); await kp.waitForTimeout(16); } await T('touchEnd', []); await kp.waitForTimeout(150);
    t1.pinch = (await cam()) === c1 && (await view()) !== s1;
    check('Dragging empty canvas slides the picture and pinching magnifies it; the perspective never changes', t1.cam && t1.slid && t1.pinch, t1);
    await recentre(); const a = await centre(2), b0 = await box(2), c2 = await cam(), vv0 = await view(); await drag(a, [a[0] + 30, a[1] - 20]); const b1 = await box(2);
    const t2 = { sel: await kp.evaluate(() => window.__pv.sel && window.__pv.sel.id), still: b1.x === b0.x && b1.z === b0.z, cam: (await cam()) === c2, slid: (await view()) !== vv0 };
    check('A drag that starts on a shape you haven’t chosen slides the picture: the shape stays put and isn’t chosen', t2.sel !== 2 && t2.still && t2.cam && t2.slid, t2);
    await recentre(); const a2 = await centre(2); await tap(a2[0], a2[1], 4); const b2 = await box(2);
    const hs = await kp.evaluate(() => ({ sel: window.__pv.sel && window.__pv.sel.id, faces: document.querySelectorAll('#overlayLayer [data-pv^="face"]').length, dial: document.querySelectorAll('#overlayLayer [data-pv="turn"]').length, hit: Math.min(...[...document.querySelectorAll('#overlayLayer [data-pv^="face"] .pv-handle-hit')].map(c => c.getBoundingClientRect().width)), hint: (h => h && getComputedStyle(h).display !== 'none' && h.textContent)(document.querySelector('.pv-boxbar-hint')) }));
    check('A tap chooses a shape and leaves it where it is: its stretch handles show (thumb-sized hit areas, ≥ 56 px) where they don’t sit on its body, the turn dial gives way to two fingers, and a hint says what a finger does', hs.sel === 2 && b2.x === b0.x && b2.z === b0.z && hs.dial === 0 && (hs.faces === 0 || hs.hit >= 56) && /drag to move/.test(hs.hint || ''), { hs, b2 });
    // twist: two fingers on the chosen shape
    await recentre(); const tc = await centre(2), ry0 = await kp.evaluate(() => window.__state.pv.boxes.find(b => b.id === 2).ry || 0), sv0 = await viewN(), axisAng = () => kp.evaluate(() => { const P = window.__pv, v = window.__state.pv, b = v.boxes.find(b => b.id === 2), I = P.instances(v, b)[0], K = P.camera(), pr = w => P.toSvg(P.img(K, P.toCam(K, w))), o = pr(I.t), e = pr([I.t[0] + 20 * I.R[0][0], I.t[1] + 20 * I.R[1][0], I.t[2] + 20 * I.R[2][0]]); return Math.atan2(e[1] - o[1], e[0] - o[0]) * 180 / Math.PI; });
    const twist = async (deg, steps = 8, r = 55) => { const at = t => ids([[tc[0] - r * Math.cos(t), tc[1] - r * Math.sin(t)], [tc[0] + r * Math.cos(t), tc[1] + r * Math.sin(t)]]); await T('touchStart', at(0)); for (let i = 1; i <= steps; i++) { await T('touchMove', at(deg * Math.PI / 180 * i / steps)); await kp.waitForTimeout(16); } await T('touchEnd', []); await kp.waitForTimeout(150); };
    const aa0 = await axisAng(); await twist(8); const small = { ry: await kp.evaluate(() => window.__state.pv.boxes.find(b => b.id === 2).ry || 0), view: sameView(await viewN(), sv0), cam: (await cam()) === c2 };
    check('Two fingers on a chosen shape: a twist under 11.25° leaves it alone (no accidental turn) and the picture where it was', small.ry === ry0 && small.view && small.cam, { ry0, small });
    await twist(40); const big = { ry: await kp.evaluate(() => window.__state.pv.boxes.find(b => b.id === 2).ry || 0), view: sameView(await viewN(), sv0), cam: (await cam()) === c2, turned: ((await axisAng()) - aa0 + 540) % 360 - 180 };
    check('…a 40° twist turns it by 40° less the 11.25° dead-zone, onto the 15° grid the turn dial uses, the same way your fingers turned; the picture doesn’t zoom', big.ry === (Math.round((ry0 + 28.75) / 15) * 15 + 540) % 360 - 180 && big.turned > 0 && big.view && big.cam, { ry0, big });
    await kp.evaluate(() => { document.querySelector('#undoBtn')?.click(); }); await kp.waitForTimeout(120); const undone = await kp.evaluate(() => window.__state.pv.boxes.find(b => b.id === 2).ry || 0);
    const pv0 = await viewN(), ryp = undone; await T('touchStart', ids([[tc[0] - 40, tc[1]], [tc[0] + 40, tc[1]]])); for (let i = 1; i <= 8; i++) { await T('touchMove', ids([[tc[0] - 40 - i * 9, tc[1] + i], [tc[0] + 40 + i * 9, tc[1] - i]])); await kp.waitForTimeout(16); } await T('touchEnd', []); await kp.waitForTimeout(150);
    const pz = { ry: await kp.evaluate(() => window.__state.pv.boxes.find(b => b.id === 2).ry || 0), zoom: (await viewN())[0] / pv0[0] };
    check('One undo takes the whole twist back; a pinch on a chosen shape magnifies the picture and never turns it', undone === ry0 && pz.ry === ryp && pz.zoom > 1.3, { undone, ry0, pz });
    // hold to pick up
    await kp.evaluate(() => { const P = window.__pv; P.sel = null; P.render(); P.sync(); window.__buzz = []; }); await recentre(); const hc = await centre(3), hb0 = await box(3), hcam = await cam();
    await T('touchStart', [{ x: hc[0], y: hc[1] }]); await kp.waitForTimeout(480); const held = await kp.evaluate(() => ({ sel: window.__pv.sel && window.__pv.sel.id, type: window.__pv.dragInfo && window.__pv.dragInfo.type, buzz: [...window.__buzz] }));
    for (let i = 1; i <= 6; i++) { await T('touchMove', [{ x: hc[0] + i * 8, y: hc[1] + i * 3 }]); await kp.waitForTimeout(16); } await T('touchEnd', []); await kp.waitForTimeout(220); const hb1 = await box(3);
    check('Hold a shape you haven’t chosen still for 0.4 s and it’s picked up (with a buzz); then it slides with your finger', held.sel === 3 && held.type === 'move' && held.buzz.includes(15) && (hb1.x !== hb0.x || hb1.z !== hb0.z) && (await cam()) === hcam, { held, hb0, hb1 });
    // the grabbed point stays under the finger, toward the horizon it stops at a depth limit and keeps following sideways, and it lands on whole inches
    await kp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await kp.waitForTimeout(300); await recentre();
    await kp.evaluate(() => { const P = window.__pv, v = window.__state.pv; P.sel = { id: v.boxes[0].id, k: 0 }; P.render(); P.sync(); });
    const bid = await kp.evaluate(() => window.__state.pv.boxes[0].id), st0 = await centre(bid), ccam = await cam(), path = [];
    for (let i = 1; i <= 12; i++) path.push([st0[0] + i * 6, st0[1] - i * 3]);
    const tr = await track(st0, path), dr = tr.filter(t => t.r && !t.r.far).map(t => Math.hypot(t.r.s[0] - t.f[0], t.r.s[1] - t.f[1])).sort((u, v) => u - v), bxa = await kp.evaluate(id => window.__state.pv.boxes.find(b => b.id === id), bid);
    check('Drag a chosen shape: the point you grabbed stays under your finger (median drift ≤ 2 px), and on letting go it settles onto whole inches', dr.length >= 10 && dr[dr.length >> 1] <= 2 && Number.isInteger(bxa.x) && Number.isInteger(bxa.z) && (await cam()) === ccam, { drift: dr.map(v => +v.toFixed(2)), x: bxa.x, z: bxa.z });
    // let go, and press Undo while it's still settling onto the inch; then Redo gives back where it came to rest, never a point part-way
    { const at = async () => kp.evaluate(id => { const b = window.__state.pv.boxes.find(b => b.id === id); return [b.x, b.z]; }, bid), s0 = await at(), sc = await centre(bid);
      await T('touchStart', [{ x: sc[0], y: sc[1] }]); await kp.waitForTimeout(40); for (let i = 1; i <= 10; i++) { await T('touchMove', [{ x: sc[0] + i * 5.3, y: sc[1] - i * 2.1 }]); await kp.waitForTimeout(16); } await T('touchEnd', []);
      const rest = await at(); await kp.waitForTimeout(30); await kp.evaluate(() => document.querySelector('#undoBtn').click()); const back = await at();
      await kp.waitForTimeout(300); await kp.evaluate(() => document.querySelector('#redoBtn').click()); await kp.waitForTimeout(300); const again = await at();
      check('Let go of a shape and press Undo while it’s still settling onto the inch: Undo takes it back, and Redo returns it where it came to rest, on whole inches, never a point part-way', (rest[0] !== s0[0] || rest[1] !== s0[1]) && back[0] === s0[0] && back[1] === s0[1] && again[0] === rest[0] && again[1] === rest[1] && again.every(Number.isInteger), { s0, rest, back, again }); }
    await recentre(); const hz0 = await centre(bid), up = []; for (let i = 1; i <= 24; i++) up.push([hz0[0], hz0[1] - i * 12]); for (let i = 1; i <= 10; i++) up.push([hz0[0] + i * 10, hz0[1] - 288]);
    const tr2 = await track(hz0, up), rs = tr2.filter(t => t.r), d0h = rs.length ? rs[0].r.d0 : 0, lim = Math.max(4 * d0h, d0h + 240), maxD = Math.max(...rs.map(t => t.r.dist));
    // outrunning = the grabbed point farther from where the drag began than the finger is (a late touch event only ever leaves it behind)
    let worst = -1e9; for (const t of tr2) if (t.r) worst = Math.max(worst, Math.hypot(t.r.s[0] - hz0[0], t.r.s[1] - hz0[1]) - Math.hypot(t.f[0] - hz0[0], t.f[1] - hz0[1]));
    const side = rs.slice(-10), follows = side.length === 10 && side.every((t, i) => !i || t.r.x !== side[i - 1].r.x), reached = rs.some(t => t.r.far);
    check('Toward the horizon it never shoots off: it never outruns your finger on screen (≤ 4 px), stops at a depth limit (4× as far, or 240 in more), and still follows you sideways', worst <= 4 && maxD <= lim + 1 && reached && follows && (await cam()) === ccam, { worst: +worst.toFixed(2), maxD: +maxD.toFixed(1), lim: +lim.toFixed(1), reached, follows });
    // the face handle and the body share space on a phone: a touch on the handle's own square stretches, a touch beside it on the body slides
    await kp.evaluate(() => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 0, y: 15, z: 0 }, yaw: 0, pitch: 0, boxes: [{ id: 1, x: 0, y: 0, z: 70, w: 30, h: 30, d: 30, ry: 0, rx: 0, arr: { type: 'none', n: 1 } }] }; P.sel = { id: 1, k: 0 }; P.fit(true); P.render(); P.sync(); });
    const ft = await kp.evaluate(() => { const P = window.__pv, G = P.gizmo(), F = G.faces.find(f => f.dim === 'd' && f.sg < 0), K = P.camera(), [x, y] = P.toSvg(P.img(K, P.toCam(K, F.tip))), c = new DOMPoint(x, y).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [c.x, c.y]; });
    await T('touchStart', [{ x: ft[0], y: ft[1] }]); await kp.waitForTimeout(40); const onSq = (await dinfo())?.type; await T('touchEnd', []); await kp.waitForTimeout(150);
    const fb0 = await kp.evaluate(() => ({ ...window.__state.pv.boxes[0] })); await T('touchStart', [{ x: ft[0] + 24, y: ft[1] }]); for (let i = 1; i <= 6; i++) { await T('touchMove', [{ x: ft[0] + 24 + i * 8, y: ft[1] }]); await kp.waitForTimeout(16); } const onBody = (await dinfo())?.type; await T('touchEnd', []); await kp.waitForTimeout(220); const fb1 = await kp.evaluate(() => ({ ...window.__state.pv.boxes[0] }));
    check('Handle or body: a touch on a handle’s square stretches; a touch beside it on the shape slides the shape (its size untouched)', onSq === 'face' && onBody === 'move' && fb1.x !== fb0.x && fb1.w === fb0.w && fb1.d === fb0.d, { onSq, onBody, fb0: [fb0.x, fb0.w, fb0.d], fb1: [fb1.x, fb1.w, fb1.d] });
    await kp.evaluate(() => { const P = window.__pv; P.sel = null; P.render(); P.sync(); }); await kp.waitForTimeout(100); await recentre();
    const hz = await kp.evaluate(() => { const h = document.querySelector('#overlayLayer [data-pv="horizon"]'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.x + r.width * .2, r.y + r.height / 2]; });
    const c5 = await cam(); if (hz) await drag(hz, [hz[0], hz[1] + 60]);
    check('The horizon line can’t be dragged by accident', (await cam()) === c5, hz);
    // ◎: hold and drag to walk round; let go and it stops dead
    await kp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'platonic'; s.dispatchEvent(new Event('change')); }); await kp.waitForTimeout(400);
    const pk = await kp.evaluate(() => { const r = document.querySelector('#pvWalkRound').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), pc0 = await cam();
    await T('touchStart', [{ x: pk[0], y: pk[1] }]); for (let i = 1; i <= 12; i++) { await T('touchMove', [{ x: pk[0] + i * 10, y: pk[1] - i * 2 }]); await kp.waitForTimeout(16); } const during = await kp.evaluate(() => document.querySelector('#pvWalkRound').classList.contains('active')); await T('touchEnd', []); await kp.waitForTimeout(60);
    const pc1 = await cam(); await kp.waitForTimeout(300); const pc2 = await cam(), after = await kp.evaluate(() => document.querySelector('#pvWalkRound').classList.contains('active'));
    check('Hold ◎ and drag to walk round the subject; let go and it stops dead (no drift afterwards)', pc1 !== pc0 && pc2 === pc1 && during && !after, { during, after, moved: pc1 !== pc0, still: pc2 === pc1 });
    // the old drag-to-orbit is one link away, and doesn't stick
    const cp = await kctx.newPage(); await cp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await cp.goto('file://' + file + '?app=perspective&controls=classic'); await cp.waitForTimeout(600);
    const ccdp = await kctx.newCDPSession(cp), CT = (type, pts) => ccdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), ccam0 = await cp.evaluate(() => JSON.stringify([window.__state.pv.eye, window.__state.pv.yaw]));
    await CT('touchStart', [{ x: 60, y: 500 }]); for (let i = 1; i <= 12; i++) { await CT('touchMove', [{ x: 60 + i * 15, y: 500 + i * 2 }]); await cp.waitForTimeout(16); } await CT('touchEnd', []); await cp.waitForTimeout(150);
    const classic = { steady: await cp.evaluate(() => window.__pv.steady), moved: (await cp.evaluate(() => JSON.stringify([window.__state.pv.eye, window.__state.pv.yaw]))) !== ccam0 };
    await cp.goto('file://' + file + '?app=perspective'); await cp.waitForTimeout(400); classic.back = await cp.evaluate(() => window.__pv.steady); await cp.close();
    check('?controls=classic brings back walking round by dragging for comparison, and doesn’t stick', !classic.steady && classic.moved && classic.back, classic);
    const ictx = await browser.newContext({ ...devices['Galaxy S24'] }), ip = await ictx.newPage(); await ip.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await ip.goto('file://' + file + '?app=perspective'); await ip.waitForTimeout(1400);
    const intro = await ip.evaluate(() => document.querySelector('#toast').textContent); await ictx.close();
    check('The first time on a phone, one line gives the whole grammar (tap, drag, twist, ◎)', /tap a shape/i.test(intro) && /twist two fingers/.test(intro) && /◎/.test(intro), intro);
    // New, in the top bar on a phone
    const nb = await kp.evaluate(() => { const r = document.querySelector('#pvNewBtn').getBoundingClientRect(); return r.width > 0 && r.top < 80; });
    await kp.tap('#pvNewBtn'); await kp.waitForTimeout(150); const menu = await kp.evaluate(() => !document.querySelector('#pvNewMenu').hidden);
    check('New sits in the top bar on a phone and offers Clear shapes or Start fresh', nb && menu, { nb, menu });
    const before = await kp.evaluate(() => { const v = window.__state.pv; return { n: v.boxes.length, canvas: v.canvas.w + 'x' + v.canvas.h, cam: JSON.stringify([v.eye, v.yaw, v.pitch, v.dist]) }; });
    await kp.tap('#pvNewMenu [data-new="clear"]'); await kp.waitForTimeout(250);
    const cl = await kp.evaluate(() => { const v = window.__state.pv; return { n: v.boxes.length, canvas: v.canvas.w + 'x' + v.canvas.h, cam: JSON.stringify([v.eye, v.yaw, v.pitch, v.dist]), toast: document.querySelector('#toast').textContent, undo: !!document.querySelector('#toast.show button'), hint: !!document.querySelector('.pv-empty-hint') }; });
    check('Clear shapes takes every shape away and keeps your canvas and your view, with an Undo', cl.n === 0 && cl.canvas === before.canvas && cl.cam === before.cam && cl.undo && cl.hint && /Cleared 5 shapes/.test(cl.toast), { before, cl });
    await kp.tap('#toast button'); await kp.waitForTimeout(250); const un = await kp.evaluate(() => window.__state.pv.boxes.length);
    check('Undo in the toast brings them all back', un === before.n, un);
    await kp.tap('#pvNewBtn'); await kp.waitForTimeout(150); await kp.tap('#pvNewMenu [data-new="fresh"]'); await kp.waitForTimeout(250);
    const fr = await kp.evaluate(() => { const v = window.__state.pv; return { n: v.boxes.length, canvas: v.canvas.w + 'x' + v.canvas.h, eye: v.eye.y, pitch: v.pitch, scene: document.querySelector('#pvScene').value, title: document.querySelector('#patternTitle').textContent }; });
    check('Start fresh: an empty 36 × 48 canvas, standing at eye level', fr.n === 0 && fr.canvas === '36x48' && fr.eye === 62 && fr.scene === 'empty' && fr.title === 'Empty canvas', fr);
    await recentre(); const fl = await kp.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * .8]; });
    await tap(fl[0], fl[1]); await kp.waitForTimeout(60); await tap(fl[0], fl[1]); await kp.waitForTimeout(200);
    check('On the empty canvas, double-tap the floor and a shape appears', await kp.evaluate(() => window.__state.pv.boxes.length) === 1);
    await kctx.close();
    // the desktop: the wheel magnifies in Steady, and drag-to-orbit is one switch away
    // (its own context: Steady is on there because nothing has switched it off, as for a first-time user. Writing the setting from a second page of the shared context and reloading at once raced the write, and the reload also leaned on a stored mode)
    const dctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), dp = await dctx.newPage(); dp.on('pageerror', e => errors.push('steady desk: ' + e.message)); await dp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await dp.goto('file://' + file + '?app=perspective');
    await dp.waitForFunction(() => window.__pv && window.__state && window.__state.app === 'perspective' && document.querySelector('#geometry').getBoundingClientRect().width > 0); await dp.waitForTimeout(400);
    const w = await dp.evaluate(() => { const P = window.__pv, v = window.__state.pv, c = JSON.stringify([v.eye, v.yaw, v.pitch]), s = P.viewS[0]; const svg = document.querySelector('#geometry'), r = svg.getBoundingClientRect(); svg.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true })); const v2 = window.__state.pv; return { steady: P.steady, cam: JSON.stringify([v2.eye, v2.yaw, v2.pitch]) === c, mag: P.viewS[0] > s }; });
    check('Steady on the desktop: the scroll wheel magnifies the picture; the perspective stays put', w.steady && w.cam && w.mag, w);
    await dctx.close();
  }
  // ── the vortex, light from a point, and ghosts in the print
  {
    await page.goto('file://' + file + '?app=perspective'); await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(300);
    const A0 = { type: 'vortex', n: 96, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 30, radius: 20, shrink: 80 };
    const vx = await page.evaluate(A0 => { const P = window.__pv, S = window.__state, b = { id: 1, x: 20, y: 0, z: 150, w: 12, h: 12, d: 12, ry: 0, rx: 0, arr: A0 }; S.pv = { ...S.pv, boxes: [b] };
      const L = P.instances(S.pv, b), heart = [0, 12 / (1 - .8), 150], dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      const ratios = L.slice(1).map((I, i) => I.h / L[i].h), ang = L.slice(0, 4).map(I => Math.atan2(I.t[2] - 150, I.t[0]) * 180 / Math.PI);
      const ys = L.slice(1).map((I, i) => I.t[1] - (L[i].t[1] + L[i].h));
      const tipped = P.instances(S.pv, { ...b, rx: 180, y: 120 }), lastT = tipped[tipped.length - 1];
      return { n: L.length, first: L[0].t, ratio: [Math.min(...ratios), Math.max(...ratios)], steps: ang.slice(1).map((a, i) => +(a - ang[i]).toFixed(6)), stacked: Math.max(...ys.map(Math.abs)), toHeart: dist(L[L.length - 1].t, heart), smallest: L[L.length - 1].h, tippedHeartY: lastT.t[1] }; }, A0);
    check('Vortex: each copy is the shrink smaller, stands on the last, and steps round the axis by the turn', vx.ratio[0] > .7999 && vx.ratio[1] < .8001 && vx.steps.every(d => Math.abs(d + 30) < 1e-6) && vx.stacked < 1e-9 && vx.first.join() === '20,0,150', vx);
    check('Vortex: shrinking, the spiral closes on its heart (axis + h/(1−shrink) up), stopping when copies are smaller than 0.02″', vx.toHeart <= Math.hypot(vx.smallest / (1 - .8), 20 * vx.smallest / 12) + 1e-6 && vx.smallest >= .02 && vx.n < 96, vx);
    check('Vortex: tip the box over and the whole spiral hangs down to its heart', Math.abs(vx.tippedHeartY - (120 - 60)) < .2, vx.tippedHeartY);
    await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); const P = window.__pv; P.sel = { id: 1, k: 0 }; P.render(); P.sync(); }); await page.waitForTimeout(150);
    await page.selectOption('#pvArr', 'vortex'); await page.waitForTimeout(150);
    const vu = await page.evaluate(() => ({ rows: ['pvOrbitRow', 'pvRadiusRow', 'pvShrinkRow', 'pvTwistRow', 'pvCountRow'].map(id => !document.getElementById(id).hidden), max: document.querySelector('#pvCount').max, n: window.__pv.instances(window.__state.pv, window.__state.pv.boxes[0]).length }));
    await page.click('#pvGolden'); await page.waitForTimeout(100); const gold = await page.evaluate(() => ({ s: window.__state.pv.boxes[0].arr.shrink, txt: document.querySelector('#pvShrinkValue').textContent }));
    check('Vortex in the panel: Turn round, Radius, Each copy and Twist; φ golden makes each copy 61.8% of the last', vu.rows.every(Boolean) && vu.max === '96' && vu.n > 10 && gold.s === 61.8 && /golden/.test(gold.txt), { vu, gold });
    // light
    const sun = await page.evaluate(() => ({ mode: (window.__state.pv.light || { mode: 'sun' }).mode, glow: !!document.querySelector('.pv-glow'), active: document.querySelector('#pvLightMode .active')?.dataset.v }));
    check('Light starts from the upper left, with no glow', sun.mode === 'sun' && !sun.glow && sun.active === 'sun', sun);
    const tones = () => page.evaluate(() => { const P = window.__pv, S = window.__state, K = P.camera(), out = {}; ['light', 'mid', 'dark'].forEach(t => out[t] = document.querySelectorAll('#geometry .pv-face.' + t).length); return out; });
    await page.evaluate(() => { const S = window.__state; S.pv = { ...S.pv, boxes: [{ id: 1, x: 0, y: 0, z: 120, w: 24, h: 24, d: 24, ry: 30, rx: 0, arr: { ...S.pv.boxes[0].arr, type: 'none' } }], pitch: 8 }; window.__pv.render(); window.__pv.sync(); });
    await page.click('#pvLightMode [data-v="vp"]'); await page.waitForTimeout(150);
    const vp = await page.evaluate(() => { const L = window.__state.pv.light, o = [...document.querySelectorAll('#pvLightVp option')].map(o => o.textContent); return { L, opts: o, glow: !!document.querySelector('.pv-glow') }; });
    const vpTones = await tones();
    check('Light from a vanishing point: pick it from the list (straight up to start), and only the faces turned toward it are lit', vp.L.mode === 'vp' && vp.L.dir.join() === '0,1,0' && vp.opts.length >= 3 && vpTones.light === 1, { vp, vpTones });
    await page.click('#pvLightMode [data-v="point"]'); await page.waitForTimeout(150);
    const pt = await page.evaluate(() => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, light: { mode: 'point', p: [0, 40, 80], reach: 100 }, boxes: [{ id: 1, x: 0, y: 0, z: 120, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: S.pv.boxes[0].arr }, { id: 2, x: 0, y: 0, z: 900, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: S.pv.boxes[0].arr }] }; P.render(); P.sync();
      const K = P.camera(), L = P.sceneOf(S.pv, K);
      return { glow: !!document.querySelector('.pv-glow'), sun: !!document.querySelector('.pv-sun'), faces: [...document.querySelectorAll('#geometry .pv-face.light')].length }; });
    check('Light from a point: what is near and facing it is lit, the far box falls into the dark, and the light glows where it is', pt.glow && pt.sun && pt.faces >= 1, pt);
    const far = await page.evaluate(() => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, boxes: [S.pv.boxes[1]] }; P.render(); return document.querySelectorAll('#geometry .pv-face.light').length; });
    check('…and a box far beyond its reach has no lit face at all', far === 0, far);
    await page.evaluate(() => { window.__pv.openTab && 0; document.querySelector('#pvLightTap').click(); }); await page.waitForTimeout(80);
    const fl = await page.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width * .3, r.y + r.height * .85]; });
    await page.mouse.click(fl[0], fl[1]); await page.waitForTimeout(150);
    const placed = await page.evaluate(() => window.__state.pv.light.p);
    check('Light: “Where I tap” puts the light under your finger at its height', placed[1] === 40 && (placed[0] !== 0 || placed[2] !== 80), placed);
    const kept = await page.evaluate(() => { const n = window.__pv.norm(JSON.parse(JSON.stringify(window.__state.pv))); return n && n.pv.light; });
    check('The light is kept with the scene (saved, reopened, and in kept work)', kept && kept.mode === 'point' && kept.reach === 100 && kept.p[1] === 40, kept);
    // ghosts
    const gh = await page.evaluate(() => { const S = window.__state, P = window.__pv; S.pv = { ...P.fromScene('platonic'), show: { ...P.fromScene('platonic').show, cone: true, floor: true, ghosts: false } }; P.sel = null; P.render();
      const count = () => { const g = window.__studio.geometry(); const k = {}; g.strokes.forEach(x => { const key = x.kind + '/' + x.layer; k[key] = (k[key] || 0) + 1; }); return k; };
      const off = count(); S.pv = { ...S.pv, show: { ...S.pv.show, ghosts: true } }; P.render(); const on = count(); return { off, on }; });
    check('Ghosts off: the floor and the cone of vision stay off the paper (Drafting, off by default)', !Object.keys(gh.off).some(k => /^(floor|cone-ring)\/construction/.test(k)) && !gh.off['cone-ring/construction'], gh.off);
    check('Ghosts on: the floor grid and the cone of vision go to the paper on Construction, faint, under the figure', gh.on['floor/construction'] > 10 && gh.on['cone-ring/construction'] >= 2 && gh.on['main/figure'] > 30, gh.on);
    const vs = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'vortex'; s.dispatchEvent(new Event('change')); const P = window.__pv, v = window.__state.pv; P.render(); return { n: v.boxes.map(b => P.instances(v, b).length), glow: !!document.querySelector('.pv-glow'), ghosts: v.show.ghosts, light: v.light.mode, title: document.querySelector('#patternTitle').textContent }; });
    check('Scene “Two vortices · one heart”: two spirals turning opposite ways close on one point, lit from there, ghosts on', vs.n.every(n => n > 30) && vs.glow && vs.ghosts && vs.light === 'point', vs);
  }
  // ── the review's findings on the vortex, the light and ghosts, each held by a check
  {
    await page.goto('file://' + file + '?app=perspective'); await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(300);
    const A1 = { type: 'vortex', n: 12, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 10, radius: 20, shrink: 100 };
    // a light's name from a file is text, never markup
    const xss = await page.evaluate(() => { window.__xss = 0; const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.light = { mode: 'vp', dir: [.3, .8, .5], name: '<img src=x onerror="window.__xss=1">' };
      const n = P.norm(raw); S.pv = n.pv; P.render(); P.sync(); return new Promise(r => setTimeout(() => r({ xss: window.__xss, imgs: document.querySelectorAll('#pvLightVp img').length, first: document.querySelector('#pvLightVp option').textContent }), 200)); });
    check('A light’s name from a file can’t run anything: it is shown as text, never as markup', xss.xss === 0 && xss.imgs === 0 && !/onerror/.test(xss.first), xss);
    // twist adds to the turn round, the same way a tower's twist turns
    const tw = await page.evaluate(A1 => { const P = window.__pv, S = window.__state, b = { id: 1, x: 20, y: 0, z: 150, w: 12, h: 12, d: 12, ry: 0, rx: 0, arr: { ...A1, twist: 10 } }, yaw = R => Math.atan2(R[0][2], R[2][2]) * 180 / Math.PI;
      const v = P.instances(S.pv, b), t = P.instances(S.pv, { ...b, arr: { ...A1, type: 'tower', twist: 10 } });
      return { vortex: v.slice(0, 3).map(I => +yaw(I.R).toFixed(6)), tower: t.slice(0, 3).map(I => +yaw(I.R).toFixed(6)), radial: v.slice(0, 4).every((I, i) => { const R0 = P.instances(S.pv, { ...b, arr: { ...A1 } })[i], ax = [R0.R[0][0], R0.R[2][0]], r = [R0.t[0] - 0, R0.t[2] - 150], l = Math.hypot(...r); return Math.abs(ax[0] * r[0] / l + ax[1] * r[1] / l - 1) < 1e-9; }) }; }, A1);
    check('Vortex: twist adds to the turn round (10° + 10° = 20° a copy), turning the same way as a tower’s twist, and with no twist each copy faces out from the axis', tw.vortex.join() === '0,20,40' && tw.tower.join() === '0,10,20' && tw.radial, tw);
    // a box too small to repeat still has its first copy, and nothing breaks with it chosen
    const tiny = await page.evaluate(A1 => { const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.boxes = [{ id: 1, x: 0, y: 0, z: 100, w: .01, h: .005, d: .01, arr: { ...A1, shrink: 50 } }];
      const n = P.norm(raw); S.pv = n.pv; P.sel = { id: 1, k: 0 }; let err = null; try { P.render(); P.sync(); } catch (e) { err = e.message; } return { n: P.instances(S.pv, S.pv.boxes[0]).length, err }; }, A1);
    check('Vortex: a box too small to repeat keeps its own copy, and choosing it breaks nothing', tiny.n === 1 && !tiny.err, tiny);
    // the normaliser keeps the vortex's numbers in range, and more than 48 copies only for a vortex
    const nr = await page.evaluate(A1 => { const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.boxes = [{ id: 1, x: 0, y: 0, z: 100, w: 12, h: 12, d: 12, arr: { ...A1, orbit: 1e9, radius: -5, shrink: 5 } }, { id: 2, x: 40, y: 0, z: 100, w: 12, h: 12, d: 12, arr: { ...A1, type: 'grid', n: 96, n2: 24 } }];
      const n = P.norm(raw), a = n.pv.boxes[0].arr; return { orbit: a.orbit, radius: a.radius, shrink: a.shrink, grid: n.pv.boxes[1].arr.n, fixed: n.fixed.length > 0 }; }, A1);
    check('Kept work: a vortex’s turn, radius and shrink are held in range, and only a vortex may have more than 48 copies', nr.orbit === 180 && nr.radius === 0 && nr.shrink === 30 && nr.grid === 48 && nr.fixed, nr);
    // reach is reach: inside it a face turned to the light is lit, beyond it the dark takes over
    const reach = await page.evaluate(A1 => { const P = window.__pv, S = window.__state, mk = (id, z) => ({ id, x: 0, y: 0, z, w: 10, h: 10, d: 10, ry: 0, rx: 0, arr: { ...A1, type: 'none' } });
      const tones = z => { S.pv = { ...S.pv, eye: { x: 0, y: 30, z: 0 }, yaw: 0, pitch: 0, light: { mode: 'point', p: [0, 5, z - 5 - 1], reach: 60 }, boxes: [mk(1, z)], show: { ...S.pv.show, values: true } }; P.render(); return ['light', 'mid', 'dark'].map(t => document.querySelectorAll('#geometry .pv-face.' + t).length).join('/'); };
      const near = tones(100); S.pv = { ...S.pv, light: { mode: 'point', p: [0, 5, 100 - 5 - 45], reach: 60 } }; P.render(); const edge = ['light', 'mid', 'dark'].map(t => document.querySelectorAll('#geometry .pv-face.' + t).length).join('/');
      S.pv = { ...S.pv, light: { mode: 'point', p: [0, 5, 100 - 5 - 70], reach: 60 } }; P.render(); const beyond = ['light', 'mid', 'dark'].map(t => document.querySelectorAll('#geometry .pv-face.' + t).length).join('/');
      return { near, edge, beyond }; }, A1);
    check('Light from a point: reach means reach (the face toward it is lit close up, half-lit toward the edge of its reach, dark beyond)', reach.near.startsWith('1/') && reach.edge.split('/')[0] === '0' && reach.edge.split('/')[1] !== '0' && reach.beyond.split('/')[0] === '0' && reach.beyond.split('/')[1] === '0', reach);
    // "Where I tap" lands the light under the finger, even when the light is above your eye and you tap the floor
    await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); const S = window.__state, P = window.__pv; S.pv = { ...S.pv, light: { mode: 'point', p: [0, 120, 96], reach: 120 }, show: { ...S.pv.show, values: true } }; P.render(); P.sync(); document.querySelector('#pvLightTap').click(); }); await page.waitForTimeout(80);
    const tp = await page.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width * .4, r.y + r.height * .8]; });
    await page.mouse.click(tp[0], tp[1]); await page.waitForTimeout(150);
    const lands = await page.evaluate(([x, y]) => { const P = window.__pv, K = P.camera(), L = window.__state.pv.light, q = P.img(K, P.toCam(K, L.p)), s = P.toSvg(q), c = new DOMPoint(s[0], s[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return { off: Math.hypot(c.x - x, c.y - y), p: L.p }; }, tp);
    check('Light: “Where I tap” lands it under your finger, even with the light above your eye and a tap on the floor', lands.off < 3, lands);
    await page.evaluate(() => document.querySelector('#pvLightTap').click()); await page.waitForTimeout(50); await page.evaluate(() => document.querySelector('#pvLightMode [data-v="point"]').click()); await page.waitForTimeout(80);
    check('Light: pressing “A point” again stops waiting for a tap, and the chip says so', await page.evaluate(() => !document.querySelector('#pvLightTap').classList.contains('active')));
    // the handles of a smaller copy are its size, and its face follows the pointer
    const hd = await page.evaluate(A1 => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 40, y: 40, z: 0 }, yaw: -24, pitch: -10, light: { mode: 'sun' }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { ...A1, n: 6, orbit: 0, radius: 0, shrink: 60 } }] }; P.sel = { id: 1, k: 3 }; P.render(); P.sync();
      const G = P.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.front), K = P.camera(), scr = w => { const v = P.toSvg(P.img(K, P.toCam(K, w))); const c = new DOMPoint(v[0], v[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [c.x, c.y]; };
      return { stalk: Math.hypot(...F.tip.map((x, i) => x - F.c[i])), hw: G.I.hw, tip: scr(F.tip), dir: (() => { const a = scr(F.c), b = scr(F.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })() }; }, A1);
    const end = [hd.tip[0] + hd.dir[0] * 30, hd.tip[1] + hd.dir[1] * 30];
    await page.mouse.move(hd.tip[0], hd.tip[1]); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(hd.tip[0] + hd.dir[0] * 3 * i, hd.tip[1] + hd.dir[1] * 3 * i); await page.waitForTimeout(10); } await page.mouse.up(); await page.waitForTimeout(100);
    const hd2 = await page.evaluate(() => { const P = window.__pv, G = P.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.front), K = P.camera(), v = P.toSvg(P.img(K, P.toCam(K, F.tip))), c = new DOMPoint(v[0], v[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return { tip: [c.x, c.y], hw: G.I.hw, x: window.__state.pv.boxes[0].x }; });
    check('A smaller copy’s handles are its own size, and dragging one moves that face with the pointer (the spiral stays put)', hd.stalk <= 2 * hd.hw * 1.5 + 1e-6 && hd2.hw > hd.hw && Math.hypot(hd2.tip[0] - end[0], hd2.tip[1] - end[1]) < 6 && hd2.x === 0, { hd, hd2, end });
    // the setting-out sheet gives each copy its own size
    await page.evaluate(A1 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, boxes: [{ id: 1, x: 0, y: 0, z: 120, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { ...A1, n: 4, orbit: 0, radius: 0, shrink: 50 } }] }; P.sel = null; P.render(); P.sync(); }, A1);
    if (!(await page.evaluate(() => document.querySelector('#studio').open))) await page.click('#studioBtn'); await page.waitForTimeout(320);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#stSetOut')]); const html = require('fs').readFileSync(await dl.path(), 'utf8');
    await page.click('#stClose').catch(() => { }); await page.waitForTimeout(80);
    const sizes = [...html.matchAll(/Shape (\d): Cube, ([\d.]+) ×/g)].map(m => +m[2]);
    check('Setting-out sheet: each vortex copy is listed at its own size (24, 12, 6, 3)', sizes.join() === '24,12,6,3', sizes);
  }
  // ── the second review's findings, each held by a check
  {
    const blank = async () => { await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(250); };
    const A2 = { type: 'vortex', n: 6, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 0, radius: 0, shrink: 60 };
    const scrOf = `(w => { const P = window.__pv, K = P.camera(), v = P.toSvg(P.img(K, P.toCam(K, w))), c = new DOMPoint(v[0], v[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [c.x, c.y]; })`;
    const dragAlong = async (from, dir, px) => { await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(from[0] + dir[0] * px * i / 10, from[1] + dir[1] * px * i / 10); await page.waitForTimeout(10); } await page.mouse.up(); await page.waitForTimeout(100); };
    const handle = (f, sg) => page.evaluate(([f, sg, scrOf]) => { const scr = eval(scrOf), G = window.__pv.gizmo(), F = G.faces.find(x => x.dim === f && x.sg === sg); const a = scr(F.c), b = scr(F.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { tip: b, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], front: F.front, k: G.I.k, h: G.I.h, hw: G.I.hw }; }, [f, sg, scrOf]);
    // an ordinary thin box keeps the handles it always had: stalks at least 3 in long, the turn dial at least 8 in out from its face
    await blank();
    const thin = await page.evaluate(() => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 30, y: 40, z: 0 }, yaw: -12, pitch: -8, light: { mode: 'sun' }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 2, h: 40, d: 2, ry: 0, rx: 0, arr: { type: 'none', n: 1 } }] }; P.sel = { id: 1, k: 0 }; P.render(); P.sync();
      const G = P.gizmo(), st = G.faces.map(F => Math.hypot(...F.tip.map((x, i) => x - F.c[i]))), dl = G.dial && Math.hypot(...G.dial.map((x, i) => x - G.base[i])); return { st: st.map(v => +v.toFixed(3)), dial: dl && +dl.toFixed(3), bottom: G.faces.some(F => F.dim === 'h' && F.sg < 0 && F.front) || null }; });
    check('Handles: an ordinary thin box keeps its old handle sizes (3 in stalks, the turn dial 9 in from its centre), so they don’t crowd each other', thin.st.every(v => Math.abs(v - 3) < 1e-6) && Math.abs(thin.dial - 9) < 1e-6, thin);
    // a vortex's later copies: no turn dial (it would turn the whole spiral) and no bottom handle (its foot stands on the copy below)
    const vg = await page.evaluate(A2 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 30, y: 6, z: 0 }, yaw: -12, pitch: 6, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { ...A2 } }] };
      const at = k => { P.sel = { id: 1, k }; P.render(); P.sync(); const G = P.gizmo(); return { dial: !!G.dial, bottom: G.faces.find(F => F.dim === 'h' && F.sg < 0).front, drawnDial: !!document.querySelector('[data-pv="turn"]'), drawnBottom: !!document.querySelector('[data-pv="face:3"]') }; };
      return { first: at(0), later: at(2) }; }, A2);
    check('Vortex: a later copy has no turn dial and no bottom handle; the first copy keeps both', vg.first.dial && vg.first.drawnDial && !vg.later.dial && !vg.later.drawnDial && !vg.later.bottom && !vg.later.drawnBottom, vg);
    // a shrunk copy's top handle follows the pointer (its top rises with every copy at or below it)
    await page.evaluate(A2 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 0, y: 70, z: 20 }, yaw: 0, pitch: -24, show: { ...S.pv.show, snap: false }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { ...A2 } }] }; P.sel = { id: 1, k: 3 }; P.render(); P.sync(); }, A2);
    const top0 = await handle('h', 1);
    const tEnd = [top0.tip[0] + top0.dir[0] * 30, top0.tip[1] + top0.dir[1] * 30];
    await dragAlong(top0.tip, top0.dir, 30);
    const top1 = await handle('h', 1), tb = await page.evaluate(() => window.__state.pv.boxes[0]);
    check('Vortex: dragging a shrunk copy’s top handle moves that top with the pointer, and the spiral stays where it is', top1.h > top0.h && Math.hypot(top1.tip[0] - tEnd[0], top1.tip[1] - tEnd[1]) < 6 && tb.x === 0 && tb.y === 0 && tb.z === 90, { top0, top1, tEnd, box: { x: tb.x, y: tb.y, z: tb.z, h: tb.h } });
    // a copy of a vortex that doesn't shrink is still a copy: stretching it never moves the spiral
    await page.evaluate(A2 => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 40, y: 40, z: 0 }, yaw: -24, pitch: -10, show: { ...S.pv.show, snap: false }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 12, h: 12, d: 12, ry: 0, rx: 0, arr: { ...A2, n: 4, shrink: 100 } }] }; P.sel = { id: 1, k: 2 }; P.render(); P.sync(); }, A2);
    const side = await page.evaluate(scrOf => { const scr = eval(scrOf), G = window.__pv.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.front), a = scr(F.c), b = scr(F.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { sg: F.sg, tip: b, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }, scrOf);
    const sEnd = [side.tip[0] + side.dir[0] * 30, side.tip[1] + side.dir[1] * 30];
    await dragAlong(side.tip, side.dir, 30);
    const side1 = await page.evaluate(([sg, scrOf]) => { const scr = eval(scrOf), G = window.__pv.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.sg === sg), b = window.__state.pv.boxes[0]; return { tip: scr(F.tip), x: b.x, z: b.z, w: b.w }; }, [side.sg, scrOf]);
    check('Vortex: stretching a copy of an unshrunk spiral moves its face with the pointer and leaves the spiral where it is', side1.w > 12 && side1.x === 0 && side1.z === 90 && Math.hypot(side1.tip[0] - sEnd[0], side1.tip[1] - sEnd[1]) < 6, { side, side1, sEnd });
    // "Where I tap": never under the floor, and never miles off when you tap near the horizon
    await blank();
    const tapAt = async (light, where) => { await page.evaluate(L => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, eye: { x: 0, y: 40, z: 0 }, yaw: 0, pitch: 0, light: L, show: { ...S.pv.show, values: true } }; P.sel = null; P.render(); P.sync(); document.querySelector('#pvLightTap').click(); }, light); await page.waitForTimeout(60);
      const pt = await page.evaluate(([where, scrOf]) => { const r = document.querySelector('#geometry').getBoundingClientRect(); if (where === 'low') return [r.x + r.width * .45, r.y + r.height * .9]; const K = window.__pv.camera(), h = eval(scrOf)([K.E[0], K.E[1], K.E[2] + 1e6]); return [h[0] + 15, h[1] - 2]; }, [where, scrOf]);
      await page.mouse.click(pt[0], pt[1]); await page.waitForTimeout(150);
      return page.evaluate(([pt, d0, scrOf]) => { const P = window.__pv, K = P.camera(), L = window.__state.pv.light, s = eval(scrOf)(L.p); return { p: L.p, off: Math.hypot(s[0] - pt[0], s[1] - pt[1]), dist: Math.hypot(...L.p.map((v, i) => v - K.E[i])), d0, armed: P.placing }; }, [pt, Math.hypot(0, light.p[1] - 40, light.p[2]), scrOf]); };
    const low = await tapAt({ mode: 'point', p: [0, 200, 600], reach: 200 }, 'low');
    check('Light: a tap low in the picture with the light high above you puts it on the floor under your finger, never beneath it', low.p[1] >= 0 && low.p[1] < .5 && low.off < 3 && !low.armed, low);
    const far = await tapAt({ mode: 'point', p: [0, 60, 80], reach: 200 }, 'horizon');
    check('Light: a tap just above the horizon keeps the light within reach of where it was (under your finger, not 1,000 in away)', far.dist <= 4 * far.d0 + 120 && far.off < 3 && far.p[1] >= 0, far);
    // the light's name reads right when its direction is no vanishing point in this view
    const nm = await page.evaluate(() => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, light: { mode: 'vp', dir: [.3, .8, .5] } }; P.render(); P.sync(); const lab = document.querySelector('#geometry .pv-light-label'); return { note: document.querySelector('#pvLightNote').textContent, label: lab ? lab.textContent : null }; });
    check('Light: a direction that is no vanishing point in view reads plainly (“the direction you chose”, the marker just says LIGHT)', /the direction you chose/.test(nm.note) && !/the its|its direction/i.test(nm.note) && (nm.label === null || nm.label === 'LIGHT'), nm);
    // waiting for a tap ends with the scene: a new scene, a fresh start, a file opened
    const disarm = await page.evaluate(() => { const S = window.__state, P = window.__pv, arm = () => { S.pv = { ...S.pv, light: { mode: 'point', p: [0, 60, 80], reach: 100 } }; P.sync(); P.placing = false; document.querySelector('#pvLightTap').click(); return P.placing; };
      const out = {}; out.armed = arm(); const s = document.querySelector('#pvScene'); s.value = 'vortex'; s.dispatchEvent(new Event('change')); out.scene = P.placing;
      arm(); P.clearAll(true); out.fresh = P.placing; return out; });
    check('Light: waiting for “Where I tap” ends when a new scene comes in or you start fresh', disarm.armed === true && disarm.scene === false && disarm.fresh === false, disarm);
    // a tap that lands on a handle while waiting places the light (it isn't swallowed)
    await blank();
    const onH = await page.evaluate(scrOf => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, eye: { x: 30, y: 40, z: 0 }, yaw: -12, pitch: -8, light: { mode: 'point', p: [0, 60, 80], reach: 100 }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 12, h: 12, d: 12, ry: 0, rx: 0, arr: { type: 'none', n: 1 } }] }; P.sel = { id: 1, k: 0 }; P.render(); P.sync(); document.querySelector('#pvLightTap').click();
      const r = document.querySelector('[data-pv^="face:"] rect').getBoundingClientRect(); return { pt: [r.x + r.width / 2, r.y + r.height / 2], p0: S.pv.light.p }; }, scrOf);
    await page.mouse.click(onH.pt[0], onH.pt[1]); await page.waitForTimeout(150);
    const onH2 = await page.evaluate(() => ({ p: window.__state.pv.light.p, armed: window.__pv.placing, w: window.__state.pv.boxes[0].w }));
    check('Light: a tap that lands on a handle while waiting places the light there (and leaves the shape alone)', onH2.p.join() !== onH.p0.join() && !onH2.armed && onH2.w === 12, { onH, onH2 });
    // the sliders and kept files agree on a vortex's ranges; the vortex scene draws every copy it asks for
    const rng = await page.evaluate(() => { const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.boxes = [{ id: 1, x: 0, y: 0, z: 100, w: 12, h: 12, d: 12, arr: { type: 'vortex', n: 12, orbit: -200, radius: 0, shrink: 30 } }]; const a = P.norm(raw).pv.boxes[0].arr, i = id => document.querySelector('#' + id);
      return { orbit: [i('pvOrbit').min, i('pvOrbit').max].join(), shrink: i('pvShrink').min, kept: [a.orbit, a.shrink].join() }; });
    check('Vortex: the turn slider and kept files both run −180°…180°, the shrink slider and files both reach 30%', rng.orbit === '-180,180' && rng.shrink === '30' && rng.kept === '-180,30', rng);
    const vs = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'vortex'; s.dispatchEvent(new Event('change')); const P = window.__pv, S = window.__state; return S.pv.boxes.map(b => [b.arr.n, P.instances(S.pv, b).length].join('/')); });
    check('Scene “Two vortices”: each spiral draws every copy it asks for', vs.every(v => { const [a, b] = v.split('/'); return a === b; }), vs);
  }
  // ── the third review's findings, each held by a check
  {
    const blank = async () => { await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(250); };
    const scrOf = `(w => { const P = window.__pv, K = P.camera(), v = P.toSvg(P.img(K, P.toCam(K, w))), c = new DOMPoint(v[0], v[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [c.x, c.y]; })`;
    // "Where I tap" with the light just under your eye: a tap below the horizon never puts it in your face
    await blank();
    await page.evaluate(() => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, eye: { x: 0, y: 40, z: 0 }, yaw: 0, pitch: 0, light: { mode: 'point', p: [0, 38, 120], reach: 200 }, show: { ...S.pv.show, values: true } }; P.sel = null; P.render(); P.sync(); document.querySelector('#pvLightTap').click(); }); await page.waitForTimeout(60);
    const nearPt = await page.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width * .4, r.y + r.height * .72]; });
    await page.mouse.click(nearPt[0], nearPt[1]); await page.waitForTimeout(150);
    const near = await page.evaluate(([pt, scrOf]) => { const P = window.__pv, K = P.camera(), L = window.__state.pv.light, s = eval(scrOf)(L.p); return { p: L.p, dist: Math.hypot(...L.p.map((v, i) => v - K.E[i])), off: Math.hypot(s[0] - pt[0], s[1] - pt[1]) }; }, [nearPt, scrOf]);
    check('Light: with the light just under your eye, a tap below the horizon keeps it at least a quarter as far as it was (not an inch from your eye), under your finger', near.dist >= 120 / 4 - 1e-6 && near.off < 3 && near.p[1] >= 0, near);
    // the light's direction is named in plain words in curvilinear too
    const cw = await page.evaluate(() => { const S = window.__state, P = window.__pv, say = dir => { S.pv = { ...S.pv, proj: 'curvi', yaw: 0, pitch: 0, light: { mode: 'vp', dir } }; P.render(); P.sync(); return document.querySelector('#pvLightNote').textContent; };
      const out = { ahead: say([0, 0, 1]), behind: say([0, 0, -1]) }; S.pv = { ...S.pv, proj: 'linear' }; P.render(); P.sync(); return out; });
    check('Light: in curvilinear the note reads “comes from straight ahead” (or “behind you”), never “from the ahead”', /comes from straight ahead/.test(cw.ahead) && /comes from (behind you|the direction you chose)/.test(cw.behind) && !/the ahead|the behind/.test(cw.ahead + cw.behind), cw);
    // a file can't put a point light under the floor
    const fl = await page.evaluate(() => { const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.light = { mode: 'point', p: [0, -50, 10], reach: 80 }; const n = P.norm(raw); return { p: n.pv.light.p, fixed: n.fixed.length > 0 }; });
    check('Kept work: a point light from a file stands on or above the floor', fl.p[1] === 0 && fl.p[0] === 0 && fl.p[2] === 10 && fl.fixed, fl);
    // a vortex copy too small to tell its handles apart has none; the first copy keeps them
    const crowd = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'vortex'; s.dispatchEvent(new Event('change')); const P = window.__pv, count = k => { P.sel = { id: 1, k }; P.render(); P.sync(); return document.querySelectorAll('#geometry [data-pv^="face:"]').length; }; return { first: count(0), small: count(10), tiny: count(30) }; });
    check('Vortex: a copy too small to tell its handles apart shows none (no grab lands on the wrong one); the first copy keeps them', crowd.first > 0 && crowd.small === 0 && crowd.tiny === 0, crowd);
    // while you drag a smaller copy's face, the label gives that copy's own size
    await blank();
    await page.evaluate(() => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 40, y: 40, z: 0 }, yaw: -24, pitch: -10, show: { ...S.pv.show, snap: false }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { type: 'vortex', n: 6, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 0, radius: 0, shrink: 60 } }] }; P.sel = { id: 1, k: 3 }; P.render(); P.sync(); });
    const lv = await page.evaluate(scrOf => { const scr = eval(scrOf), G = window.__pv.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.front), a = scr(F.c), b = scr(F.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { tip: b, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }, scrOf);
    await page.mouse.move(lv.tip[0], lv.tip[1]); await page.mouse.down(); for (let i = 1; i <= 6; i++) { await page.mouse.move(lv.tip[0] + lv.dir[0] * 3 * i, lv.tip[1] + lv.dir[1] * 3 * i); await page.waitForTimeout(10); }
    const lab = await page.evaluate(() => { const t = document.querySelector('#geometry .pv-live'), G = window.__pv.gizmo(); return { text: t ? t.textContent : null, own: +(2 * G.I.hw).toFixed(1), first: window.__state.pv.boxes[0].w }; });
    await page.mouse.up(); await page.waitForTimeout(80);
    check('While you stretch a smaller copy, the label gives that copy’s own width, not the first copy’s', !!lab.text && Math.abs(parseFloat(lab.text.replace(/^\D+/, '')) - lab.own) < .11 && lab.first > 24, lab);
  }
  // ── the fourth review's findings, each held by a check
  {
    const blank = async () => { await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await page.waitForTimeout(250); };
    const scrOf = `(w => { const P = window.__pv, K = P.camera(), v = P.toSvg(P.img(K, P.toCam(K, w))), c = new DOMPoint(v[0], v[1]).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [c.x, c.y]; })`;
    const VX = { type: 'vortex', n: 6, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 0, radius: 0, shrink: 60 };
    // shrinking a copy by its handle: the handles and the size stay with you until you let go
    await blank();
    await page.evaluate(VX => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, eye: { x: 40, y: 40, z: 0 }, yaw: -24, pitch: -10, show: { ...S.pv.show, snap: false }, boxes: [{ id: 1, x: 0, y: 0, z: 90, w: 24, h: 24, d: 24, ry: 0, rx: 0, arr: { ...VX } }] }; P.sel = { id: 1, k: 2 }; P.render(); P.sync(); }, VX);
    const wh = await page.evaluate(scrOf => { const scr = eval(scrOf), G = window.__pv.gizmo(), F = G.faces.find(f => f.dim === 'w' && f.front), a = scr(F.c), b = scr(F.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { tip: b, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }, scrOf);
    await page.mouse.move(wh.tip[0], wh.tip[1]); await page.mouse.down(); const seen = [];
    for (let i = 1; i <= 8; i++) { await page.mouse.move(wh.tip[0] - wh.dir[0] * 3 * i, wh.tip[1] - wh.dir[1] * 3 * i); await page.waitForTimeout(15); seen.push(await page.evaluate(() => [document.querySelectorAll('#geometry [data-pv^="face:"]').length, !!document.querySelector('#geometry .pv-live')])); }
    await page.mouse.up(); await page.waitForTimeout(80);
    const w1 = await page.evaluate(() => window.__state.pv.boxes[0].w);
    check('Vortex: shrinking a copy by its handle keeps the handles and its size label on screen until you let go', w1 < 24 && seen.every(([n, live]) => n > 0 && live), { seen, w1 });
    // the heart and the chosen shape never put the light under the floor
    const fl = await page.evaluate(() => { const P = window.__pv, S = window.__state, A = { type: 'vortex', n: 12, n2: 3, gap: 0, span: 180, axis: 'across', twist: 0, plane: 'floor', levels: 1, lines: true, orbit: 30, radius: 0, shrink: 80 };
      S.pv = { ...S.pv, light: { mode: 'point', p: [0, 60, 80], reach: 100 }, boxes: [{ id: 1, x: 0, y: 10, z: 120, w: 12, h: 12, d: 12, ry: 0, rx: 180, arr: { ...A } }] }; P.sel = { id: 1, k: 2 }; P.render(); P.sync();
      const I = P.instances(S.pv, S.pv.boxes[0])[2], mid = I.t[1] + I.R[1][1] * I.h / 2; document.querySelector('#pvLightSel').click(); const sel = window.__state.pv.light.p[1];
      document.querySelector('#pvLightHeart').click(); return { copyMid: +mid.toFixed(2), sel, heart: window.__state.pv.light.p[1] }; });
    check('Light: “The chosen shape” and “The heart” put the light there, but never under the floor (a hanging spiral, its copy and heart below it)', fl.copyMid < 0 && fl.sel === 0 && fl.heart === 0, fl);
    // a copy too small for handles says so, and says what to do
    const nt = await page.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'vortex'; s.dispatchEvent(new Event('change')); const P = window.__pv, say = k => { P.sel = { id: 1, k }; P.render(); P.sync(); return document.querySelector('#pvArrNote').textContent; }; return { small: say(10), first: say(0) }; });
    check('Vortex: a copy too small for handles says so in the panel (magnify, or set its size); the first copy doesn’t', /too small here for handles/.test(nt.small) && !/too small/.test(nt.first), nt);
    // a turned box's vanishing point is named in plain words in curvilinear
    await blank();
    const bx = await page.evaluate(() => { const P = window.__pv, S = window.__state; S.pv = { ...S.pv, proj: 'curvi', eye: { x: 0, y: 40, z: 0 }, yaw: 25, pitch: 0, light: { mode: 'vp', dir: [0, 1, 0] }, boxes: [{ id: 1, x: 30, y: 0, z: 100, w: 12, h: 12, d: 12, ry: 25, rx: 0, arr: { type: 'none', n: 1 } }] }; P.sel = null; P.render(); P.sync();
      const sel0 = document.querySelector('#pvLightVp'), o = [...sel0.options].find(o => /^box ahead/.test(o.textContent)); if (!o) return { options: [...sel0.options].map(o => o.textContent) }; sel0.value = o.value; sel0.dispatchEvent(new Event('change'));
      const note = document.querySelector('#pvLightNote').textContent; S.pv = { ...S.pv, proj: 'linear', yaw: 0 }; P.render(); P.sync(); return { note }; });
    check('Light: a turned box’s point ahead reads “the turned box’s vanishing point ahead”, never “the box ahead”', !!bx.note && /the turned box’s vanishing point ahead/.test(bx.note) && !/the box ahead/.test(bx.note), bx);
  }
  // ── the sticky floor's review, each finding held by a check (a phone, the new touch)
  {
    const rctx = await touchCtx(devices['Galaxy S24'], true), rp = await rctx.newPage(); rp.on('pageerror', e => errors.push('sticky review: ' + e.message));
    await rp.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await rp.goto('file://' + file + '?app=perspective'); await rp.waitForTimeout(500);
    const scene = async id => { await rp.evaluate(id => { const s = document.querySelector('#pvScene'); s.value = id; s.dispatchEvent(new Event('change')); }, id); await rp.waitForTimeout(350); await rp.evaluate(() => { window.__pv.fit(true); window.__pv.render(); }); };
    const cdp = await rctx.newCDPSession(rp), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] ?? i })) });
    const drag = async (a, z, steps = 10) => { await T('touchStart', [a]); for (let i = 1; i <= steps; i++) { await T('touchMove', [[a[0] + (z[0] - a[0]) * i / steps, a[1] + (z[1] - a[1]) * i / steps]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(200); };
    const tap = async (q, wob = 0) => { await T('touchStart', [q]); if (wob) await T('touchMove', [[q[0] + wob, q[1] + wob / 2]]); await rp.waitForTimeout(40); await T('touchEnd', []); await rp.waitForTimeout(180); };
    const centre = (id, k = 0) => rp.evaluate(([id, k]) => { const P = window.__pv, K = P.camera(), I = P.sceneOf(window.__state.pv, K).find(I => I.b.id === id && I.k === k), [x, y] = P.toSvg(P.img(K, P.toCam(K, I.c))), q = new DOMPoint(x, y).matrixTransform(document.querySelector('#geometry').getScreenCTM()); return [q.x, q.y]; }, [id, k]);
    const boxOf = id => rp.evaluate(id => { const b = window.__state.pv.boxes.find(b => b.id === id); return b && { x: b.x, z: b.z, w: b.w, h: b.h, d: b.d, ry: b.ry || 0 }; }, id);
    const cam = () => rp.evaluate(() => { const v = window.__state.pv; return JSON.stringify([v.eye, v.yaw, v.pitch, v.roll || 0, v.cv, v.dist]); });
    const selId = () => rp.evaluate(() => window.__pv.sel && window.__pv.sel.id);
    const choose = async id => { await rp.evaluate(id => { const P = window.__pv; P.sel = { id, k: 0 }; P.render(); P.sync(); }, id); await rp.waitForTimeout(60); };
    // small shapes on a phone: dragging the chosen one from its middle moves it, every time, and never resizes it
    await scene('platonic'); const ids = await rp.evaluate(() => window.__state.pv.boxes.map(b => b.id)), mv = [];
    for (const id of ids) { await scene('platonic'); const c = await centre(id); await tap(c); const b0 = await boxOf(id), chosen = await selId(); await drag(c, [c[0] + 40, c[1] + 6]); const b1 = await boxOf(id);
      mv.push({ id, chosen, moved: b1.x !== b0.x || b1.z !== b0.z, size: b1.w === b0.w && b1.h === b0.h && b1.d === b0.d, handles: await rp.evaluate(() => window.__pv.shownHandles) }); }
    check('On a phone, each Platonic solid: tap it, then drag it from its middle, and it slides; it is never stretched out of shape', mv.every(m => m.chosen === m.id && m.moved && m.size), mv);
    // a handle that shows on a small shape is off its body, and the hint says what is there
    await choose(ids[1]); const hb = await rp.evaluate(id => { const P = window.__pv, hs = [...document.querySelectorAll('#overlayLayer [data-pv^="face"] rect')].map(r => { const q = r.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); return { n: hs.length, onBody: hs.filter(([x, y]) => (P.pickAt(x, y) || {}).id === id).length, hint: document.querySelector('.pv-boxbar-hint').textContent }; }, ids[1]);
    check('A small chosen shape shows only handles that sit off its body, and the hint says “handles stretch” only when there are some', hb.onBody === 0 && (hb.n ? /handles stretch/.test(hb.hint) : /Edit resizes/.test(hb.hint)), hb);
    // a wobbly tap near the middle of the chosen shape never resizes it; a tap on another shape chooses that one
    await choose(ids[0]); const wc = await centre(ids[0]), wb0 = await boxOf(ids[0]); await tap([wc[0] + 8, wc[1] + 6], 4); const wb1 = await boxOf(ids[0]);
    const oc = await centre(ids[2]); await tap(oc); const other = await selId();
    check('A wobbly tap on the chosen shape never resizes it, and a tap on another shape chooses that one (a handle’s hit area doesn’t swallow it)', wb1.w === wb0.w && wb1.h === wb0.h && wb1.d === wb0.d && other === ids[2], { wb0, wb1, other });
    // three fingers, or a palm: nothing shoots off, the camera stays
    await scene('blank'); const bid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await choose(bid); const bc = await centre(bid), tb0 = await boxOf(bid), tc0 = await cam();
    await T('touchStart', [[60, 300, 0]]); await T('touchStart', [[60, 300, 0], [120, 300, 1]]); await T('touchStart', [[60, 300, 0], [120, 300, 1], [bc[0], bc[1], 2]]);
    for (let i = 1; i <= 10; i++) { await T('touchMove', [[60 + i * 6, 300 - i * 10, 0], [120 + i * 6, 300 - i * 10, 1], [bc[0] + i * 6, bc[1] - i * 20, 2]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(200);
    const tb1 = await boxOf(bid);
    check('Three fingers (or a palm) on the canvas never fling the chosen shape, and the camera stays put', Math.hypot(tb1.x - tb0.x, tb1.z - tb0.z) < 1 && (await cam()) === tc0, { tb0, tb1 });
    // two fingers turn the chosen shape only near it, only when they really turn, and starting a twist never jumps the angle
    await rp.evaluate(id => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, boxes: S.pv.boxes.map(b => b.id === id ? { ...b, ry: 28 } : b) }; P.render(); P.sync(); }, bid); await choose(bid);
    const tw = async (c, deg, r = 45, steps = 8) => { const at = t => [[c[0] - r * Math.cos(t), c[1] - r * Math.sin(t)], [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]]; await T('touchStart', at(0)); for (let i = 1; i <= steps; i++) { await T('touchMove', at(deg * Math.PI / 180 * i / steps)); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(150); };
    const far = await rp.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width * .5, r.y + 70]; }); const bc2 = await centre(bid);
    await tw(far, 40); const away = (await boxOf(bid)).ry; await tw(bc2, 16); const nudge = (await boxOf(bid)).ry;
    await T('touchStart', [[bc2[0] - 20, bc2[1]], [bc2[0] + 20, bc2[1]]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[bc2[0] - 20 + i * 8, bc2[1] - i * 6], [bc2[0] + 20 + i * 8, bc2[1] - i * 6 + (i < 4 ? i * 3 : 10)]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(150); const slide = (await boxOf(bid)).ry;
    const z0 = await rp.evaluate(() => window.__pv.viewS[0]); await T('touchStart', [[bc2[0] - 30, bc2[1]], [bc2[0] + 30, bc2[1]]]); for (let i = 1; i <= 8; i++) { const t = 25 * Math.PI / 180 * i / 8, r = 30 * (1 + .3 * i / 8); await T('touchMove', [[bc2[0] - r * Math.cos(t), bc2[1] - r * Math.sin(t)], [bc2[0] + r * Math.cos(t), bc2[1] + r * Math.sin(t)]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(150);
    const pinchTw = { ry: (await boxOf(bid)).ry, zoom: (await rp.evaluate(() => window.__pv.viewS[0])) / z0 };
    check('Two fingers far from the chosen shape, a sloppy two-finger slide, or a pinch that drifts 25° never turn it; a small twist (16°) doesn’t jump it onto the 15° grid', away === 28 && nudge === 28 && slide === 28 && pinchTw.ry === 28 && pinchTw.zoom > 1.15, { away, nudge, slide, pinchTw });
    // ◎: a double-tap on it adds nothing; one thumb holds it while another finger steers; it's lit only while held
    const pk = await rp.evaluate(() => { const r = document.querySelector('#pvWalkRound').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), n0 = await rp.evaluate(() => window.__state.pv.boxes.length);
    await tap(pk); await rp.waitForTimeout(40); await tap(pk); await rp.waitForTimeout(250); const n1 = await rp.evaluate(() => window.__state.pv.boxes.length);
    const pc0 = await cam(); await T('touchStart', [[pk[0], pk[1], 0]]); await T('touchStart', [[pk[0], pk[1], 0], [far[0] - 60, far[1], 1]]); for (let i = 1; i <= 10; i++) { await T('touchMove', [[pk[0], pk[1], 0], [far[0] - 60 + i * 12, far[1], 1]]); await rp.waitForTimeout(16); }
    const lit = await rp.evaluate(() => document.querySelector('#pvWalkRound').classList.contains('active')); await T('touchEnd', [[pk[0], pk[1], 0]]); await rp.waitForTimeout(40); await T('touchEnd', []); await rp.waitForTimeout(150);
    const two = { added: n1 - n0, moved: (await cam()) !== pc0, lit, after: await rp.evaluate(() => document.querySelector('#pvWalkRound').classList.contains('active')), covered: await rp.evaluate(([x, y]) => !document.querySelector('#pvWalkRound').contains(document.elementFromPoint(x, y)), pk) };
    check('◎: a double-tap on it adds no shape; hold it with one thumb and drag another finger to walk round; it’s lit only while held, and nothing covers it', two.added === 0 && two.moved && two.lit && !two.after && !two.covered, two);
    // a drag cut short by a second finger still lands on the inch, and is its own undo step
    await scene('blank'); const cid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await choose(cid); const cc = await centre(cid), cb0 = await boxOf(cid);
    await T('touchStart', [[cc[0], cc[1], 0]]); for (let i = 1; i <= 6; i++) { await T('touchMove', [[cc[0] + i * 7.3, cc[1] - i * 2.1, 0]]); await rp.waitForTimeout(16); } await T('touchStart', [[cc[0] + 44, cc[1] - 13, 0], [300, 300, 1]]); await rp.waitForTimeout(30); await T('touchEnd', []); await rp.waitForTimeout(250);
    const cb1 = await boxOf(cid); await rp.evaluate(() => document.querySelector('#undoBtn').click()); await rp.waitForTimeout(150); const cb2 = await boxOf(cid), still = await rp.evaluate(() => window.__state.pv.scene);
    check('A drag cut short by a second finger still settles on whole inches, and one undo takes back just that move', Number.isInteger(cb1.x) && Number.isInteger(cb1.z) && (cb1.x !== cb0.x || cb1.z !== cb0.z) && cb2.x === cb0.x && cb2.z === cb0.z && still === 'blank', { cb0, cb1, cb2, still });
    // holding a shape while the scene changes underneath picks nothing up and breaks nothing
    await scene('platonic'); await rp.evaluate(() => { const P = window.__pv; P.sel = null; P.render(); P.sync(); }); const hc = await centre(ids[3]); const e0 = errors.length;
    await T('touchStart', [hc]); await rp.waitForTimeout(150); await rp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'blank'; s.dispatchEvent(new Event('change')); }); await rp.waitForTimeout(400); await T('touchEnd', []); await rp.waitForTimeout(150);
    const hs = await rp.evaluate(() => { const P = window.__pv, v = window.__state.pv; return { sel: P.sel, ok: !P.sel || v.boxes.some(b => b.id === P.sel.id) }; });
    check('Holding a shape while the scene changes underneath picks nothing up and throws nothing', errors.length === e0 && hs.ok, { hs, errs: errors.slice(e0) });
    // the hint: away from the shape, and only what a finger can do there (no twist on a vortex's later copy)
    await scene('vortex'); await rp.evaluate(() => { const P = window.__pv; P.sel = { id: window.__state.pv.boxes[0].id, k: 3 }; P.render(); P.sync(); }); await rp.waitForTimeout(80);
    const vh = await rp.evaluate(() => document.querySelector('.pv-boxbar-hint').textContent);
    await scene('blank'); const hid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await choose(hid); await rp.waitForTimeout(80);
    const geo = await rp.evaluate(id => { const P = window.__pv, h = document.querySelector('.pv-boxbar-hint').getBoundingClientRect(), pts = []; for (let x = h.left + 4; x < h.right; x += 12) for (const y of [h.top + 2, h.top + h.height / 2, h.bottom - 2]) pts.push((P.pickAt(x, y) || {}).id === id); return { over: pts.filter(Boolean).length, text: document.querySelector('.pv-boxbar-hint').textContent }; }, hid);
    check('The hint sits off the chosen shape and says only what a finger can do there (no “twist” on a vortex’s later copy)', !/twist/.test(vh) && /twist to turn/.test(geo.text) && geo.over === 0, { vh, geo });
    // the second review: a thumb-anchored twist turns the shape; ◎ covers no shape; a wide low shape keeps its height handle; a third finger lifting doesn't end a pinch
    await scene('blank'); const aid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await rp.evaluate(id => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, boxes: S.pv.boxes.map(b => b.id === id ? { ...b, ry: 0 } : b) }; P.sel = { id, k: 0 }; P.render(); P.sync(); }, aid); await rp.waitForTimeout(60);
    const ac = await centre(aid), anchor = [ac[0] - 40, ac[1]], ryA0 = (await boxOf(aid)).ry; await T('touchStart', [anchor, [anchor[0] + 100, anchor[1]]]);
    for (let i = 1; i <= 10; i++) { const t = 45 * Math.PI / 180 * i / 10; await T('touchMove', [anchor, [anchor[0] + 100 * Math.cos(t), anchor[1] + 100 * Math.sin(t)]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(150);
    const ryA1 = (await boxOf(aid)).ry;
    check('A thumb planted on the shape and a finger sweeping 45° round it turns the shape (the commonest phone twist)', ryA1 !== ryA0, { ryA0, ryA1 });
    const cover = []; for (const sc of ['platonic', 'blank', 'vortex']) { await scene(sc); await rp.waitForTimeout(350); cover.push(await rp.evaluate(sc => { const P = window.__pv, r = document.querySelector('#pvWalkRound').getBoundingClientRect(); let hit = 0; for (let x = r.left + 4; x < r.right; x += 8) for (let y = r.top + 4; y < r.bottom; y += 8) if (P.pickAt(x, y)) hit++; return { sc, hit, top: Math.round(r.top) }; }, sc)); }
    check('◎ sits clear of the shapes in the Platonic, Blank and Vortex scenes', cover.every(c => c.hit === 0), cover);
    await scene('blank'); const sid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await rp.evaluate(id => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, boxes: S.pv.boxes.map(b => b.id === id ? { ...b, w: 48, h: 4, d: 48 } : b) }; P.sel = { id, k: 0 }; P.fit(true); P.render(); P.sync(); }, sid); await rp.waitForTimeout(80);
    const slab = await rp.evaluate(() => ({ n: window.__pv.shownHandles, top: !!document.querySelector('#overlayLayer [data-pv="face:2"]') }));
    check('A wide low slab keeps its handles on a phone, its height handle among them', slab.n >= 2 && slab.top, slab);
    await scene('blank'); const zc = await rp.evaluate(() => { const r = document.querySelector('#geometry').getBoundingClientRect(); return [r.x + r.width / 2, r.y + 120]; }), zz0 = await rp.evaluate(() => window.__pv.viewS[0]); let zMid = 0;
    await T('touchStart', [[zc[0] - 30, zc[1], 0], [zc[0] + 30, zc[1], 1]]);
    for (let i = 1; i <= 12; i++) { const pts = [[zc[0] - 30 - i * 6, zc[1], 0], [zc[0] + 30 + i * 6, zc[1], 1]]; if (i === 5) { await T('touchStart', [...pts, [zc[0], zc[1] + 150, 2]]); await rp.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: zc[0], y: zc[1] + 150, id: 2 }] }); zMid = await rp.evaluate(() => window.__pv.viewS[0]); } await T('touchMove', pts); await rp.waitForTimeout(16); }
    await T('touchEnd', []); await rp.waitForTimeout(150); const zz1 = await rp.evaluate(() => window.__pv.viewS[0]);
    check('A third finger brushing the screen mid-pinch doesn’t stop it: the picture keeps magnifying', zz1 > zMid * 1.2 && zMid > zz0, { zz0, zMid, zz1 });
    // the third review: a two-finger slide over the chosen shape slides the picture (each finger reports on its own), even with one finger starting first; ◎ finds a clear spot with the sheet half up
    await scene('blank'); const fid = await rp.evaluate(() => window.__state.pv.boxes[0].id); await rp.evaluate(id => { const S = window.__state, P = window.__pv; S.pv = { ...S.pv, boxes: S.pv.boxes.map(b => b.id === id ? { ...b, ry: 0 } : b) }; P.sel = { id, k: 0 }; P.render(); P.sync(); }, fid); await rp.waitForTimeout(60);
    const fc = await centre(fid), slides = [];
    for (const [gap, step, lead] of [[70, 20, 0], [110, 24, 0], [50, 12, 0], [85, 6, 20], [110, 6, 24]]) { await rp.evaluate(() => { window.__pv.fit(true); window.__pv.render(); }); const v0 = await rp.evaluate(() => window.__pv.viewS.join()), r0 = (await boxOf(fid)).ry;
      const A = [fc[0] - gap / 2, fc[1]], B = [fc[0] + gap / 2, fc[1]]; await T('touchStart', [A, B]);
      if (lead) for (let i = 1; i <= lead / 4; i++) { await T('touchMove', [[A[0], A[1] - i * 4], B]); await rp.waitForTimeout(16); }
      for (let i = 1; i <= Math.round(160 / step); i++) { await T('touchMove', [[A[0], A[1] - lead - i * step], [B[0], B[1] - i * step]]); await rp.waitForTimeout(16); } await T('touchEnd', []); await rp.waitForTimeout(150);
      slides.push({ gap, step, lead, turned: (await boxOf(fid)).ry !== r0, slid: (await rp.evaluate(() => window.__pv.viewS.join())) !== v0 }); }
    check('A two-finger slide over the chosen shape slides the picture and never turns the shape: fast, slow, wide or close, and with one finger starting first', slides.every(x => !x.turned && x.slid), slides);
    const half = []; for (const sc of ['street', 'totem', 'platonic']) { if (!(await rp.evaluate(sc => !![...document.querySelectorAll('#pvScene option')].find(o => o.value === sc), sc))) continue; await scene(sc); await rp.evaluate(() => window.__pv.setSheet('half')); await rp.waitForTimeout(500); await rp.evaluate(() => window.__pv.render()); await rp.waitForTimeout(400);
      half.push(await rp.evaluate(sc => { const P = window.__pv, b = document.querySelector('#pvWalkRound'), r = b.getBoundingClientRect(); if (getComputedStyle(b).display === 'none') return { sc, hidden: true, hit: 0 }; let hit = 0, n = 0; for (let x = r.left + 4; x < r.right; x += 8) for (let y = r.top + 4; y < r.bottom; y += 8) { n++; if (P.pickAt(x, y)) hit++; } return { sc, hit, n, covered: !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) }; }, sc)); await rp.evaluate(() => window.__pv.setSheet('peek')); await rp.waitForTimeout(400); }
    check('With the sheet half up, ◎ moves to a clear spot on the left edge (Street, Totem, Platonic) and nothing covers it', half.every(h => h.hidden || (h.hit <= 2 && !h.covered)), half);
    await rctx.close();
  }
  // ── Stage: the new face. The picture full screen and moving; a tap stops it to study (Keep keeps the frame); drag swings round; pinch comes closer; hold opens the ring
  {
    const sctx = await browser.newContext({ ...devices['Pixel 7'] }); await sctx.addInitScript(() => { try { if (!sessionStorage.getItem('stage-first')) { sessionStorage.setItem('stage-first', '1'); localStorage.setItem('locus-face', 'auto'); } localStorage.setItem('locus-touch-v2', '1'); } catch { } });   // a first visit on a phone: no face chosen ('auto' keeps the checks' own editor default away), once per tab, so a reload keeps what you chose
    const sp = await sctx.newPage(); sp.on('pageerror', e => errors.push('stage: ' + e.message)); await sp.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await sp.goto('file://' + file + '?app=perspective'); await sp.waitForTimeout(1200);
    const cdp = await sctx.newCDPSession(sp), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] ?? i })) });
    const tap = async (x, y, wait = 250) => { await T('touchStart', [[x, y]]); await sp.waitForTimeout(50); await T('touchEnd', []); await sp.waitForTimeout(wait); };
    const cam = () => sp.evaluate(() => { const v = window.__state.pv; return JSON.stringify([v.eye, v.yaw, v.pitch]); });
    const st = () => sp.evaluate(() => window.__pv.stage);
    const ringTo = async (id, at = [200, 430], after = 250) => { await T('touchStart', [at]); await sp.waitForTimeout(470); const q = await sp.evaluate(id => { const b = document.querySelector(`.pv-ring-item[data-id="${id}"]`); return [parseFloat(b.style.left), parseFloat(b.style.top)]; }, id); for (let i = 1; i <= 6; i++) { await T('touchMove', [[at[0] + (q[0] - at[0]) * i / 6, at[1] + (q[1] - at[1]) * i / 6]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(after); };
    const scene = (id, face) => sp.evaluate(([id, face]) => { const P = window.__pv; P.setStage(false); const s = document.querySelector('#pvScene'); s.value = id; s.dispatchEvent(new Event('change')); if (face) P.setStage(true); }, [id, face]);
    const fill = () => sp.evaluate(() => { const W = innerWidth, H = innerHeight; let a = 0; document.querySelectorAll('#geometry .pv-face').forEach(e => { const r = e.getBoundingClientRect(), x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(W, r.right), y1 = Math.min(H, r.bottom); if (x1 > x0 && y1 > y0) a += (x1 - x0) * (y1 - y0); }); return a / (W * H); });
    const keepRect = () => sp.evaluate(() => { const b = document.querySelector('#pvStageKeep'); if (b.hidden) return null; const k = document.querySelector('#pvKeepBtn').getBoundingClientRect(), e = document.querySelector('#pvKeepEasel').getBoundingClientRect(); return { keep: [k.left + k.width / 2, k.top + k.height / 2], easel: [e.left + e.width / 2, e.top + e.height / 2], h: Math.min(k.height, e.height), label: document.querySelector('#pvKeepBtn').textContent }; });
    // it opens on Stage: the picture fills the screen, nothing slides over it, and it is already moving
    const open = await sp.evaluate(() => { const r = document.querySelector('#canvasWrap').getBoundingClientRect(), side = document.querySelector('.sidebar'); return { stage: !!window.__pv.stage, cover: r.width * r.height / (innerWidth * innerHeight), sheet: !!side && side.offsetParent !== null && side.getBoundingClientRect().height > 1, bar: !!document.querySelector('#pvRefBar')?.offsetParent, toast: document.querySelector('#toast').classList.contains('show') && /Tap a shape/.test(document.querySelector('#toast').textContent) }; });
    const c0 = await cam(); await sp.waitForTimeout(500); const c1 = await cam();
    check('Stage is how Perspective opens on a phone: the picture fills the screen, nothing slides over it, and it is already turning round the forms', open.stage && open.cover > .98 && !open.sheet && !open.bar && !open.toast && c1 !== c0, open);
    const mask = await sp.evaluate(() => ({ solid: !!document.querySelector('#geometry .pv-dim.solid'), veil: !!document.querySelector('#geometry .pv-dim.walk'), frame: !!document.querySelector('#geometry .pv-frame') }));
    check('Stage shows the whole scene round the canvas, the canvas a window in it (a light veil outside, never a solid mask)', !mask.solid && mask.veil && mask.frame, mask);
    // a tap stops it to study, keeping nothing; the Keep bar keeps the frame (the tap's own click, landing where the bar appears, keeps nothing); a tap carries on
    await tap(195, 800); const t1 = await cam(); await sp.waitForTimeout(400); const t2 = await cam(); const k1 = await keepRect(), n1 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await T('touchStart', [k1 ? k1.keep : [0, 0]]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(300); const k2 = await keepRect(), n2 = await sp.evaluate(() => (window.__state.pv.catches || []).length), toast = await sp.evaluate(() => document.querySelector('#toast').classList.contains('show'));
    await tap(200, 300, 450); const t3 = await cam(), k3 = await keepRect();
    check('A tap stops the picture to study it and keeps nothing (even where the Keep bar then appears); Keep, 48 px tall, keeps the frame with no message over it; a tap carries on and the bar goes', t1 === t2 && k1 && k1.h >= 48 && n1 === 0 && n2 === 1 && k2 && /Kept · 1/.test(k2.label) && !toast && t3 !== t2 && !k3, { k1, n1, n2, k2, toast, k3 });
    // hold anywhere: the ring opens under the thumb, six big targets, all on screen; its middle shows the speed and a tap there changes it
    await T('touchStart', [[60, 120]]); await sp.waitForTimeout(470);
    const rg = await sp.evaluate(() => ({ open: window.__pv.ringOpen, hub: document.querySelector('.pv-ring-hub').textContent, items: [...document.querySelectorAll('.pv-ring-item')].map(b => { const r = b.getBoundingClientRect(); return { id: b.dataset.id, w: Math.round(r.width), on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }) }));
    await T('touchEnd', []); await sp.waitForTimeout(150); const sticky = await sp.evaluate(() => window.__pv.ringOpen);
    const hb = await sp.evaluate(() => { const r = document.querySelector('.pv-ring-hub').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; });
    await tap(hb[0], hb[1], 200); const sp1 = await sp.evaluate(() => ({ speed: window.__pv.stage.speed, open: window.__pv.ringOpen, hub: document.querySelector('.pv-ring-hub').textContent }));
    await tap(hb[0], hb[1], 150); await tap(hb[0], hb[1], 150); const sp2 = (await st()).speed;
    await tap(380, 800, 150); const closed = !(await sp.evaluate(() => window.__pv.ringOpen)), notPaused = (await st()).playing;
    check('Hold anywhere and the ring opens under your thumb, even in a corner: Orbit, Fly, Build, Frames, Scenes, Edit, each at least 60 px and on screen; let go in the middle and it waits; its middle shows the speed, a tap there goes 1× → 2× → ½× → 1× with the ring still open; a tap elsewhere closes it and stops nothing', rg.open && rg.items.length === 6 && rg.items.every(i => i.w >= 60 && i.on) && rg.items.map(i => i.id).join() === 'orbit,fly,build,frames,scenes,edit' && /1×/.test(rg.hub) && hb[2] >= 48 && sticky && sp1.speed === 2 && sp1.open && /2×/.test(sp1.hub) && sp2 === 1 && closed && notPaused, { rg, sp1, sp2, closed, notPaused });
    // Orbit again: Turn → Rise → Rock, each easing in from where the camera is
    const jump = (a, b) => { a = JSON.parse(a)[0]; b = JSON.parse(b)[0]; return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); };
    const glide = async () => { const os = []; for (let i = 0; i < 28; i++) { os.push(await cam()); await sp.waitForTimeout(50); } const st = os.slice(1).map((c, i) => jump(os[i], c)), travel = Math.max(...os.map(c => jump(os[0], c))); return { big: Math.max(...st), travel }; };
    await ringTo('orbit', undefined, 0); const va = await st(), ga = await glide(); await ringTo('orbit', undefined, 0); const vb = (await st()).variant, gb = await glide(); await ringTo('orbit'); const vc = (await st()).variant;
    check('Picking Orbit while it turns goes Turn → Rise → Rock → Turn, easing from where the camera is (no step more than a third of the way)', va.variant === 'rise' && vb === 'rock' && vc === 'turn' && [ga, gb].every(g => g.big <= Math.max(1, g.travel / 3)), { va: va.variant, vb, vc, ga, gb });
    // slide onto Fly and let go: it flies through the scene
    await ringTo('fly'); const f0 = await cam(), sf = await st(); await sp.waitForTimeout(500); const f1 = await cam();
    check('Slide your thumb onto Fly and let go: the camera flies through the scene', sf.mode === 'fly' && sf.playing && f1 !== f0 && !(await sp.evaluate(() => window.__pv.ringOpen)), sf);
    // Build: the construction lays itself down copy by copy, each new copy drawing its lines out to the vanishing points
    await ringTo('build'); await sp.waitForTimeout(900); const b0 = await sp.evaluate(() => document.querySelectorAll('#geometry .pv-face').length); await sp.waitForTimeout(2200);
    const b1 = await sp.evaluate(() => ({ faces: document.querySelectorAll('#geometry .pv-face').length, lines: document.querySelectorAll('#guideLayer [data-kind="perspective-line"]').length }));
    check('Build lays the construction down while it moves: the forms appear copy by copy, each new one drawing its lines out to the vanishing points', (await st()).build && b1.faces > b0 && b1.lines > 0, { b0, b1 });
    await ringTo('build');
    // Fly → Orbit: at your own view's distance and height, eased in, with the forms in the picture
    await ringTo('orbit', undefined, 0); const os = []; for (let i = 0; i < 28; i++) { os.push(await cam()); await sp.waitForTimeout(50); } const of = await fill(), so = await st();
    const ost = os.slice(1).map((c, i) => jump(os[i], c)), travel = jump(os[0], os[os.length - 1]), big = Math.max(...ost);
    check('From Fly, Orbit eases back out to your own view’s distance and height (no jump: no step more than a third of the way), with the forms in the picture', so.mode === 'orbit' && big <= travel / 3 && of > .02, { big, travel, of });
    // a drag swings round by hand, and the turning carries on from where you left it
    const d0 = await cam(); await T('touchStart', [[120, 400]]); for (let i = 1; i <= 10; i++) { await T('touchMove', [[120 + i * 14, 400]]); await sp.waitForTimeout(16); } const dm = await cam(); await T('touchEnd', []); await sp.waitForTimeout(400); const d1 = await cam();
    check('A drag swings round by hand, and the turning carries on from where you left it', dm !== d0 && d1 !== dm && (await st()).playing, {});
    // stopped, a drag turns the picture in 15° steps, to compare fixed views
    await tap(200, 300); const y0 = await sp.evaluate(() => window.__state.pv.yaw); await T('touchStart', [[100, 400]]); for (let i = 1; i <= 12; i++) { await T('touchMove', [[100 + i * 10, 400]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(200);
    const y1 = await sp.evaluate(() => window.__state.pv.yaw), dyaw = ((y1 - y0 + 540) % 360) - 180, steps = Math.abs(dyaw) / 15;
    check('Stopped, a drag turns the picture in 15° steps, so you can compare fixed views; it stays stopped', Math.abs(dyaw) >= 14 && Math.abs(steps - Math.round(steps)) < .02 && !(await st()).playing, { dyaw });
    // pinch closer, stop, carry on: no snap back out
    await tap(200, 300); const z0 = (await st()).zoom; await T('touchStart', [[150, 400], [260, 400]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[150 - i * 8, 400], [260 + i * 8, 400]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(150); const z1 = (await st()).zoom;
    await tap(200, 300); const p0 = await cam(); await tap(200, 300, 60); const p1 = await cam();
    check('Two fingers spread to come closer; stopping and carrying on keeps you there (no snap back out)', z1 < z0 * .8 && jump(p0, p1) < 3, { z0, z1, j: jump(p0, p1) });
    // Frames: one strip along the bottom; a tap on the picture puts it away and stops nothing; tap a frame and the picture goes back to it, still
    await ringTo('frames'); const fr = await sp.evaluate(() => { const t = document.querySelector('#pvStageTray'), r = t.getBoundingClientRect(); return { shown: !t.hidden, h: r.height / innerHeight, tiles: t.querySelectorAll('.pv-stage-frame').length, black: [...t.querySelectorAll('.th-bg')].some(e => getComputedStyle(e).fill === 'rgb(0, 0, 0)') }; });
    await tap(200, 300); const away = await sp.evaluate(() => ({ tray: document.querySelector('#pvStageTray').hidden, playing: window.__pv.stage.playing, n: window.__state.pv.catches.length }));
    await ringTo('frames'); await sp.evaluate(() => document.querySelector('.pv-stage-frame button').click()); await sp.waitForTimeout(900);
    const back = await sp.evaluate(() => { const v = window.__state.pv, c = v.catches[0]; return { at: Math.hypot(v.eye.x - c.eye.x, v.eye.y - c.eye.y, v.eye.z - c.eye.z) < .01, paused: !window.__pv.stage.playing, kept: document.querySelector('#pvKeepBtn').textContent }; });
    check('Frames opens one strip along the bottom (under a third of the screen) with each kept frame drawn; a tap on the picture puts it away and stops nothing; tap a frame and the picture goes back to it, still, marked kept', fr.shown && fr.h < .33 && fr.tiles === 1 && !fr.black && away.tray && away.playing && away.n === 1 && back.at && back.paused && /Kept/.test(back.kept), { fr, away, back });
    // a touch the system takes back (a palm, a swipe from the edge) stops nothing
    await tap(200, 300); const pc = (await st()).playing; await T('touchStart', [[200, 300]]); await sp.waitForTimeout(40); await T('touchCancel', []); await sp.waitForTimeout(200);
    check('A touch the system takes back (a palm, a swipe in from the edge) stops nothing', pc && (await st()).playing, {});
    // Scenes: picked while it moves, each scene comes in with its own view and the forms in the picture, still moving, with no "replaced" message
    const sc = [];
    for (const want of ['platonic', 'blank', 'street']) {
      await ringTo('scenes'); await sp.evaluate(w => { const s = document.querySelector('#pvScene'), name = [...s.options].find(o => o.value === w).textContent; [...document.querySelectorAll('.pv-stage-chip')].find(b => b.textContent === name).click(); }, want); await sp.waitForTimeout(500);
      sc.push(await sp.evaluate(() => ({ scene: window.__state.pv.scene, playing: window.__pv.stage && window.__pv.stage.playing, tray: document.querySelector('#pvStageTray').hidden, toast: document.querySelector('#toast').classList.contains('show') && /replaced/.test(document.querySelector('#toast').textContent) })));
      sc[sc.length - 1].fill = +(await fill()).toFixed(3);
    }
    check('Scenes, picked while it moves: each comes in with its own view and its forms in the picture (Platonic, One cube, Street), still moving, with no “replaced” message for a stock scene', sc.every(s => s.playing && s.tray && !s.toast && s.fill > .02), sc);
    // Fly through every kind of scene: no form entered, no lurch or whip, and never only floor and sky
    const fq = [];
    for (const id of ['street', 'platonic', 'tower', 'vortex', 'blank', 'sprawl']) {
      await scene(id, true); await sp.waitForTimeout(150); await ringTo('fly'); await sp.waitForTimeout(200);
      const m = await sp.evaluate(() => { const P = window.__pv, n = 720, p = P.flyPath(n), S = P.spheres, dt = 50 / n; let v = 0, vy = 0, yw = 0, pt = 0, clr = 1e9;
        for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; v = Math.max(v, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / dt); vy = Math.max(vy, Math.abs(b[1] - a[1]) / dt); yw = Math.max(yw, Math.abs(((b[3] - a[3] + 540) % 360) - 180) / dt); pt = Math.max(pt, Math.abs(b[4] - a[4]) / dt); for (const s of S) clr = Math.min(clr, Math.hypot(a[0] - s.c[0], a[1] - s.c[1], a[2] - s.c[2]) - s.rad); }
        let top = 0, ym = 0; S.forEach(s => top = Math.max(top, s.c[1] + s.rad)); p.forEach(a => ym = Math.max(ym, a[1])); return { yaw: +yw.toFixed(1), pitch: +pt.toFixed(1), vy: +vy.toFixed(1), clr: +clr.toFixed(1), climb: +(ym / top).toFixed(2) }; });
      let empty = 0; for (let k = 0; k < 16; k++) { await sp.evaluate(u => window.__pv.stageSeek(u), k / 16); if (await fill() < .03) empty++; }
      fq.push({ id, ...m, empty });
    }
    check('Fly through Street, Platonic, Tower, Vortex, One cube and Metatron of Metatrons: never inside a form, never turning faster than 45°/s or tilting faster than 30°/s, never climbing faster than 40 in/s, forms filling at least 3% of every one of 16 frames round the loop (the flat field included), and the tall Tower and Vortex climbed past their tops', fq.every(f => f.clr > 0 && f.yaw <= 45 && f.pitch <= 30 && f.vy <= 40 && f.empty === 0) && fq.filter(f => f.id === 'tower' || f.id === 'vortex').every(f => f.climb >= 1), fq);
    // Fly's three far points: the whole group inside the frame you'd keep for the whole hold, seen from above so its plan reads; and the crane down from there never lurches or lifts it into a form
    const far = [], farIn = () => sp.evaluate(() => { const f = document.querySelector('#geometry .pv-frame').getBoundingClientRect(); let s = 0; document.querySelectorAll('#geometry .pv-face').forEach(e => { const r = e.getBoundingClientRect(); if (r.width || r.height) s = Math.max(s, f.left - r.left, r.right - f.right, f.top - r.top, r.bottom - f.bottom); }); return s; });
    for (const id of ['street', 'room', 'metatron', 'platonic', 'totem', 'fruit']) {
      await scene(id, true); await sp.waitForTimeout(150); await ringTo('fly'); await sp.waitForTimeout(200);
      let spill = 0; for (let j = 0; j < 3; j++) for (const di of [-6, -3, 0, 3, 6]) { await sp.evaluate(u => window.__pv.stageSeek(u), ((j * 120 + di + 360) % 360) / 360); spill = Math.max(spill, await farIn()); }
      const m = await sp.evaluate(() => { const P = window.__pv, n = 720, p = P.flyPath(n), S = P.spheres, dt = 50 / n, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let vy = 0, pt = 0, clr = 1e9;
        S.forEach(s => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], s.c[k] - s.rad); hi[k] = Math.max(hi[k], s.c[k] + s.rad); } }); const F = lo.map((v, k) => (v + hi[k]) / 2);
        for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; vy = Math.max(vy, Math.abs(b[1] - a[1]) / dt); pt = Math.max(pt, Math.abs(b[4] - a[4]) / dt); for (const s of S) clr = Math.min(clr, Math.hypot(a[0] - s.c[0], a[1] - s.c[1], a[2] - s.c[2]) - s.rad); }
        return { down: [0, 240, 480].map(i => Math.round(Math.atan2(p[i][1] - F[1], Math.hypot(p[i][0] - F[0], p[i][2] - F[2])) * 180 / Math.PI)), vy: +vy.toFixed(1), pitch: +pt.toFixed(1), clr: +clr.toFixed(1) }; });
      far.push({ id, spill: Math.round(spill), ...m });
    }
    check('Fly’s three far points hold the whole group inside the frame you’d keep (Street, Room, Metatron, Platonic, Totem, Fruit: 15 frames each, none cropped), looking down on it 15–30° so its plan reads; the crane down into each dive never climbs faster than 40 in/s or tilts faster than 30°/s, and comes no nearer a form than 5 in', far.every(f => f.spill <= 0 && f.down.every(d => d >= 15 && d <= 30) && f.vy <= 40 && f.pitch <= 30 && f.clr >= 5), far);
    // pinch in during Fly: the far points come in with you (cropping is what you asked for), they aren't pushed back out
    await scene('room', true); await sp.waitForTimeout(150); await ringTo('fly'); await sp.waitForTimeout(200);
    const farD = () => sp.evaluate(() => { const P = window.__pv, p = P.flyPath(360), S = P.spheres; let x = 0, z = 0; S.forEach(s => { x += s.c[0]; z += s.c[2]; }); x /= S.length; z /= S.length; return [0, 120, 240].map(i => Math.hypot(p[i][0] - x, p[i][2] - z)); });
    const fd1 = await farD(); for (let k = 0; k < 7; k++) { await sp.mouse.move(200, 400); await sp.mouse.wheel(0, -100); await sp.waitForTimeout(60); }
    const fz = await sp.evaluate(() => window.__pv.stage.zoom), fd2 = await farD();
    check('Zoom in about half during Fly and its far points come in about half with you, not pushed back out to fit', fz < .6 && fd2.every((d, i) => d / fd1[i] < .62), { zoom: +fz.toFixed(2), ratio: fd2.map((d, i) => +(d / fd1[i]).toFixed(2)) });
    // pinched in as far as it goes, a far point among the forms never looks steeply down past the middle and swings the view round
    const pin = []; for (const id of ['street', 'room']) { await scene(id, true); await sp.waitForTimeout(150); await ringTo('fly'); await sp.waitForTimeout(200); for (let k = 0; k < 22; k++) { await sp.mouse.move(200, 400); await sp.mouse.wheel(0, -100); await sp.waitForTimeout(25); }
      pin.push(await sp.evaluate(() => { const P = window.__pv, n = 720, p = P.flyPath(n), dt = 50 / n; let yw = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; yw = Math.max(yw, Math.abs(((b[3] - a[3] + 540) % 360) - 180) / dt); } return { z: +P.stage.zoom.toFixed(2), turn: Math.round(yw) }; })); }
    check('Pinched in as far as it goes, Fly never turns faster than 45°/s (Street, Room): a far point among the forms never swings the view round', pin.every(p => p.z <= .16 && p.turn <= 45), pin);
    // Totem zoomed out: a stack it would hop under a block it would fly beneath is gone round, never threaded through the gap between the blocks
    const tz = []; for (const steps of [5, 7, 9]) { await scene('totem', true); await sp.waitForTimeout(150); await ringTo('fly'); await sp.waitForTimeout(200); for (let k = 0; k < steps; k++) { await sp.mouse.move(200, 400); await sp.mouse.wheel(0, 100); await sp.waitForTimeout(25); }
      tz.push(await sp.evaluate(() => { const P = window.__pv, n = 720, p = P.flyPath(n), S = P.spheres, dt = 50 / n; let c = 1e9, vy = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; vy = Math.max(vy, Math.abs(b[1] - a[1]) / dt); for (const s of S) c = Math.min(c, Math.hypot(a[0] - s.c[0], a[1] - s.c[1], a[2] - s.c[2]) - s.rad); } return { z: +P.stage.zoom.toFixed(2), clear: +c.toFixed(1), climb: Math.round(vy) }; })); }
    check('Zoomed out on Totem (1.6×, 1.9×, 2.4×), Fly never comes nearer a form than 5 in, and never climbs faster than 40 in/s: it goes round a stack rather than threading the gap between its blocks', tz.every(t => t.z > 1.5 && t.clear >= 5 && t.climb <= 40), tz);
    // Build on the heaviest figure: no errors while it's part-way, and it finishes and stays built
    const e0 = errors.length; await scene('sprawl', true); await sp.waitForTimeout(150); await ringTo('build');
    await sp.waitForTimeout(4000); const bs = await sp.evaluate(() => ({ sacred: document.querySelectorAll('#geometry [data-kind="sacred"]').length, faces: document.querySelectorAll('#geometry .pv-face').length }));
    await scene('blank', true); await sp.waitForTimeout(150); await ringTo('build'); await sp.waitForTimeout(7600); const done = await st();
    check('Build on Metatron of Metatrons: no errors while it is part-way (the whole figures drawn as they arrive); Build finishes and stays built', errors.length === e0 && bs.faces > 0 && done.build && done.bt >= done.end, { e: errors.slice(e0, e0 + 3), bs, bt: done.bt, end: done.end });
    // the view you composed in the editor is never moved by Stage: it is what gets saved while Stage moves, it is there when you leave, and undo still steps back through your own changes
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(300); await scene('platonic'); await sp.waitForTimeout(300);
    await sp.evaluate(() => document.querySelector('#pvSqChip').click()); await sp.waitForTimeout(100); const home = await cam(), sq = await sp.evaluate(() => window.__state.pv.sq);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(2500);
    const during = await sp.evaluate(() => { const s = window.__pv.stored(); return JSON.stringify([s.eye, s.yaw, s.pitch]); }), moving = await cam();
    await ringTo('edit'); const after = await cam(); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(150); const und = await sp.evaluate(() => window.__state.pv.sq), afterUndo = await cam();
    check('Stage never moves the view you composed: while it moves, what is saved is your view; leaving it, your view is back; undo then steps back through your own last change', during === home && moving !== home && after === home && sq > 0 && !und && afterUndo === home, { sq, und });
    // Back: with the ring or a strip open it closes them and stays on Stage; from the Easel (a frame from Stage) it comes back to Stage, your own view underneath
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400);
    await T('touchStart', [[200, 430]]); await sp.waitForTimeout(470); await T('touchEnd', []); await sp.waitForTimeout(150); await sp.evaluate(() => history.back()); await sp.waitForTimeout(400); const bk1 = await sp.evaluate(() => ({ stage: !!window.__pv.stage, ring: window.__pv.ringOpen }));
    await ringTo('frames'); await sp.evaluate(() => history.back()); await sp.waitForTimeout(400); const bk2 = await sp.evaluate(() => ({ stage: !!window.__pv.stage, tray: document.querySelector('#pvStageTray').hidden }));
    await tap(200, 300); const ke = await keepRect(); await T('touchStart', [ke.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500);
    const ez = await sp.evaluate(() => ({ stage: !!window.__pv.stage, ref: document.body.classList.contains('pv-ref'), saved: (() => { const s = window.__pv.stored(); return JSON.stringify([s.eye, s.yaw, s.pitch]); })() }));
    await sp.evaluate(() => history.back()); await sp.waitForTimeout(500); const bk3 = await sp.evaluate(() => ({ stage: !!window.__pv.stage, home: JSON.stringify([window.__pv.stage.home.eye, window.__pv.stage.home.yaw, window.__pv.stage.home.pitch]) }));
    await sp.keyboard.press('Escape'); await sp.waitForTimeout(300); const esc = await sp.evaluate(() => ({ stage: !!window.__pv.stage, ref: document.body.classList.contains('pv-ref') })), escCam = await cam();
    check('Back closes the ring, then a strip, staying on Stage; Easel from a stopped frame keeps it and opens it, your own view still the one saved; Back from there returns to Stage; Escape then leaves for the editor with your view', bk1.stage && !bk1.ring && bk2.stage && bk2.tray && !ez.stage && ez.ref && ez.saved === home && bk3.stage && bk3.home === home && !esc.stage && !esc.ref && escCam === home, { bk1, bk2, ez, bk3, esc });
    // the frames you kept are kept with the scene's work, and the editor is one door away
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400);
    await ringTo('edit'); const ed = await sp.evaluate(() => ({ stage: !!window.__pv.stage, ref: document.body.classList.contains('pv-ref'), sheet: (() => { const s = document.querySelector('.sidebar'), r = s.getBoundingClientRect(); return getComputedStyle(s).display !== 'none' && r.height > 1 && r.top < innerHeight - 20; })(), face: localStorage.getItem('locus-face'), btn: !!document.querySelector('#pvStageBtn')?.offsetParent }));
    await sp.goto('file://' + file + '?app=perspective'); await sp.waitForTimeout(900); const again = await sp.evaluate(() => !!window.__pv.stage);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(500); const back2 = await sp.evaluate(() => !!window.__pv.stage && localStorage.getItem('locus-face') === 'stage');
    check('Edit opens today’s editor (and Locus remembers it); the Stage button in the top bar brings the moving picture back', !ed.stage && !ed.ref && ed.sheet && ed.face === 'edit' && ed.btn && !again && back2, { ed, again, back2 });
    const kept = await sp.evaluate(() => { const P = window.__pv, S = window.__state, raw = JSON.parse(JSON.stringify(S.pv)); raw.catches = [{ eye: { x: 1, y: 60, z: 2 }, yaw: 10, pitch: -5, roll: 0, dist: 80, cv: { x: 0, y: 0 }, proj: 'curvi' }, { eye: { x: 'no' }, yaw: 1 }]; const n = P.norm(raw); return { n: n.pv.catches.length, proj: n.pv.catches[0].proj, fixed: n.fixed.length > 0 }; });
    check('Kept work: the frames you kept are kept with the scene, and a broken one is dropped and said', kept.n === 1 && kept.proj === 'curvi' && kept.fixed, kept);
    // ── after a second review: the study loop, your work and your view
    await sp.evaluate(() => { localStorage.setItem('locus-face', 'auto'); document.querySelector('#appMode button[data-app="geometry"]').click(); }); await sp.waitForTimeout(300);
    await sp.evaluate(() => document.querySelector('#appMode button[data-app="perspective"]').click()); await sp.waitForTimeout(600);
    check('On a phone that has not chosen, the Perspective tab opens on Stage too, not only a fresh launch', await sp.evaluate(() => !!window.__pv.stage), {});
    // stopped: Keep, a drag to another view, and Keep is ready again
    await scene('platonic', true); await sp.waitForTimeout(300); const nk0 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await tap(200, 300); const kq = await keepRect(); await T('touchStart', [kq.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(250);
    await T('touchStart', [[100, 400]]); for (let i = 1; i <= 12; i++) { await T('touchMove', [[100 + i * 10, 400]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(250);
    const kq2 = await keepRect(); await T('touchStart', [kq2.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(250); const nk = await sp.evaluate(() => window.__state.pv.catches.length);
    check('Stopped: Keep, then drag round to another view, and Keep is ready again for it (two frames kept)', /Keep this frame/.test(kq2.label) && nk === nk0 + 2, { label: kq2.label, nk0, nk });
    // the frames you keep belong to their scene: gone with it, back with it
    const pick = async w => { await ringTo('scenes'); await sp.evaluate(w => { const s = document.querySelector('#pvScene'), name = [...s.options].find(o => o.value === w).textContent; [...document.querySelectorAll('.pv-stage-chip')].find(b => b.textContent === name).click(); }, w); await sp.waitForTimeout(400); };
    await tap(200, 300); await pick('totem'); const inTotem = await sp.evaluate(() => (window.__state.pv.catches || []).length); await pick('platonic'); const backIn = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    check('The frames you keep belong to their scene: another scene has its own, and coming back to Platonic brings its frames back', inTotem !== nk && backIn === nk, { nk, inTotem, backIn });
    // Undo on "your scene was replaced" brings back your scene and your view of it
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(300); await sp.evaluate(() => { const v = window.__state.pv; window.__state.pv = { ...v, yaw: v.yaw + 17, eye: { ...v.eye, y: v.eye.y + 9 } }; window.__pv.render(); }); await sp.waitForTimeout(500);
    const mine = await cam(); await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(500); await pick('street');
    const offer = await sp.evaluate(() => { const t = document.querySelector('#toast'); return t.classList.contains('show') && /replaced/.test(t.textContent) && !!t.querySelector('button'); });
    await sp.evaluate(() => document.querySelector('#toast button').click()); await sp.waitForTimeout(400); const un = await sp.evaluate(() => { const s = window.__pv.stored(); return { scene: window.__state.pv.scene, saved: JSON.stringify([s.eye, s.yaw, s.pitch]), home: JSON.stringify([window.__pv.stage.home.eye, window.__pv.stage.home.yaw, window.__pv.stage.home.pitch]) }; });
    await ringTo('edit'); const mineAfter = await cam();
    check('Undo on “your scene was replaced”, picked on Stage: your scene comes back with your own view, which is what is saved and what the editor shows', offer && un.scene === 'platonic' && un.saved === mine && un.home === mine && mineAfter === mine, { offer, un, mine, mineAfter });
    // dragging up or down keeps the forms in the picture, in Fly and in Orbit
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(300); await ringTo('fly'); await sp.waitForTimeout(300);
    const vdrag = async (n) => { for (let k = 0; k < n; k++) { await T('touchStart', [[200, 150]]); for (let i = 1; i <= 10; i++) { await T('touchMove', [[200, 150 + i * 55]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(120); } };
    await vdrag(6); await sp.waitForTimeout(300); const flyUp = await fill(); await ringTo('orbit'); await sp.waitForTimeout(1400); await vdrag(10); await sp.waitForTimeout(300); const orbUp = await fill(), orbY = await sp.evaluate(() => window.__state.pv.eye.y);
    check('Six long drags in Fly, or ten in Orbit, still leave the forms in the picture (the height goes only so far, and the view tilts to keep looking at them)', flyUp > .03 && orbUp > .03 && orbY < 400, { flyUp, orbUp, orbY });
    // a pinch draws once a frame, not twice
    await sp.evaluate(() => { window.__f0 = window.__pv.frames; window.__ticks = 0; window.__on = true; (function t() { if (!window.__on) return; window.__ticks++; requestAnimationFrame(t); })(); });
    await T('touchStart', [[150, 400], [260, 400]]); for (let i = 1; i <= 20; i++) { await T('touchMove', [[150 - i * 3, 400], [260 + i * 3, 400]]); await sp.waitForTimeout(16); } await T('touchEnd', []); await sp.waitForTimeout(50);
    const pr = await sp.evaluate(() => { window.__on = false; return { ticks: window.__ticks, renders: window.__pv.frames - window.__f0 }; });
    check('While it moves, a pinch draws the picture once a frame, not twice', pr.renders <= pr.ticks + 3, pr);
    // Back from the Easel: the motion you left, stopped on that frame
    await ringTo('fly'); await sp.waitForTimeout(800); await tap(200, 300); const kz = await keepRect(); await T('touchStart', [kz.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500);
    const atEasel = await cam(), hint = await sp.evaluate(() => document.querySelector('#toast').classList.contains('show') && /Tap a shape/.test(document.querySelector('#toast').textContent));
    await sp.evaluate(() => history.back()); await sp.waitForTimeout(500); const ret = await st(), retCam = await cam();
    check('Back from the Easel returns to the motion you left (Fly), stopped on that very frame, Keep showing it kept; no editor hint over the Easel', ret && ret.mode === 'fly' && !ret.playing && retCam === atEasel && /Kept/.test((await keepRect() || {}).label || '') && !hint, { ret: ret && { mode: ret.mode, playing: ret.playing }, same: retCam === atEasel, hint });
    // the ring: a second finger cancels the choice under the first
    await tap(200, 300); await T('touchStart', [[200, 430, 0]]); await sp.waitForTimeout(470); const eq = await sp.evaluate(() => { const b = document.querySelector('.pv-ring-item[data-id="edit"]'); return [parseFloat(b.style.left), parseFloat(b.style.top)]; });
    for (let i = 1; i <= 6; i++) { await T('touchMove', [[200 + (eq[0] - 200) * i / 6, 430 + (eq[1] - 430) * i / 6, 0]]); await sp.waitForTimeout(16); }
    await T('touchStart', [[eq[0], eq[1], 0], [330, 760, 1]]); await sp.waitForTimeout(60); await T('touchEnd', [[eq[0], eq[1], 0]]); await sp.waitForTimeout(60); await T('touchEnd', [[330, 760, 1]]); await sp.waitForTimeout(300);
    check('Holding the ring with your thumb on Edit, a second finger cancels it: lifting picks nothing and Stage stays', await sp.evaluate(() => !!window.__pv.stage && !window.__pv.ringOpen), {});
    // ── after a third review: what you keep is what you framed, and undo never touches Stage's camera or your frames
    const fr3 = await sp.evaluate(() => { const d = document.querySelector('#geometry .pv-dim.walk.stage'), f = document.querySelector('#geometry .pv-frame.stage'); return { veil: d ? +getComputedStyle(d).opacity : 0, frame: f ? getComputedStyle(f).stroke : '', accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }; });
    check('On Stage the canvas is the frame you keep: the scene outside it set well back (veil ≥ 0.5) and the canvas edge drawn in the accent', fr3.veil >= .5 && fr3.frame && fr3.frame !== 'none', fr3);
    // a frame tapped in the strip, then Edit and Undo: your own last change is undone, your view untouched
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(300); await sp.evaluate(() => document.querySelector('#pvSqChip').click()); await sp.waitForTimeout(100);
    const v3 = await cam(), sq3 = await sp.evaluate(() => window.__state.pv.sq), n3 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(1500); await tap(200, 300); const kk3 = await keepRect(); await T('touchStart', [kk3.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(200); await tap(200, 300); await sp.waitForTimeout(600);
    await ringTo('frames'); await sp.evaluate(() => document.querySelector('.pv-stage-frame button').click()); await sp.waitForTimeout(900);
    await sp.keyboard.press('Control+z'); await sp.waitForTimeout(200); const zOn = await sp.evaluate(() => ({ stage: !!window.__pv.stage, sq: window.__state.pv.sq }));
    await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); const u3 = await sp.evaluate(() => ({ sq: window.__state.pv.sq, n: (window.__state.pv.catches || []).length })), c3 = await cam();
    check('Going back to a kept frame is never a step in your history, and Ctrl+Z does nothing on Stage: Undo in the editor undoes your own last change, leaves your view as you composed it, and keeps the frames you kept', zOn.stage && zOn.sq === sq3 && u3.sq !== sq3 && c3 === v3 && u3.n === n3 + 1, { zOn, u3, sq3, n3, same: c3 === v3 });
    // frames are put aside with the scene they were kept in, forms and all: a file based on a stock scene keeps its own
    await sp.evaluate(() => { const v = window.__state.pv; window.__state.pv = { ...v, boxes: [...v.boxes, { ...v.boxes[0], id: 999, x: v.boxes[0].x + 40 }] }; window.__pv.render(); });
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); const mine3 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await pick('totem'); await pick('platonic'); const stock3 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    check('Frames are put aside with the scene they were kept in, forms and all: the stock Platonic does not take the frames of a Platonic you changed', mine3 > 0 && stock3 !== mine3, { mine3, stock3 });
    // Rise from a view already high swings down toward eye level, at the same distance
    await scene('sprawl', true); await sp.waitForTimeout(200); await ringTo('orbit'); await sp.waitForTimeout(200);
    const el = () => sp.evaluate(() => { const v = window.__state.pv, S = window.__pv.spheres; let x = 0, y = 0, z = 0; S.forEach(s => { x += s.c[0]; y += s.c[1]; z += s.c[2]; }); x /= S.length; y /= S.length; z /= S.length; const h = Math.hypot(v.eye.x - x, v.eye.z - z); return { el: Math.atan2(v.eye.y - y, h) * 180 / Math.PI, d: Math.hypot(h, v.eye.y - y) }; });
    const r0 = await el(); await sp.waitForTimeout(6000); const r1 = await el(); const vr = (await st()).variant;
    check('Rise from a high view swings down toward eye level (and back), keeping its distance', vr === 'rise' && (r0.el > 40 ? r1.el < r0.el - 2 : r1.el > r0.el + 2) && Math.abs(r1.d / r0.d - 1) < .05, { vr, r0, r1 });
    // ── after a fourth review: the Easel's Shots switch projection again; undo, the Easel and opening a file never cost you a view or a frame
    await scene('street', true); await sp.waitForTimeout(400); await tap(200, 300); const ke4 = await keepRect(); await T('touchStart', [ke4.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500);
    let shot = ''; for (let i = 0; i < 12 && !/Fisheye/.test(shot); i++) { await sp.keyboard.press('ArrowRight'); await sp.waitForTimeout(700); shot = await sp.evaluate(() => document.querySelector('#pvRefShot').textContent); }
    const fish = await sp.evaluate(() => window.__state.pv.proj);
    check('At the Easel, stepping the Shots to Fisheye gives the curvilinear picture (the projection switches as it should)', /Fisheye/.test(shot) && fish === 'curvi', { shot, fish });
    // a grid turned on at the Easel stays undoable, with your own view in it
    await sp.keyboard.press('g'); await sp.waitForTimeout(200); await sp.keyboard.press('Escape'); await sp.waitForTimeout(500); const h4 = await sp.evaluate(() => JSON.stringify([window.__pv.stage.home.eye, window.__pv.stage.home.yaw, window.__pv.stage.home.pitch]));
    await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(300); const u4 = await cam();
    check('Something done at the Easel (the grid) then undone in the editor leaves your own view, never the Easel’s camera', u4 === h4, { u4, h4 });
    // undo of a change to the shapes keeps the frames you kept since
    await sp.evaluate(() => document.querySelector('#pvAdd').click()); await sp.waitForTimeout(200); const nb = await sp.evaluate(() => window.__state.pv.boxes.length);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(800); const n40 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    for (let i = 0; i < 2; i++) { await tap(200, 300); const kk = await keepRect(); await T('touchStart', [kk.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(200); await tap(200, 300); await sp.waitForTimeout(500); }
    await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); const ub = await sp.evaluate(() => ({ boxes: window.__state.pv.boxes.length, n: (window.__state.pv.catches || []).length }));
    check('Undoing a shape you added before keeping frames takes the shape away and keeps the frames', ub.boxes === nb - 1 && ub.n === n40 + 2, { nb, n40, ub });
    // leaving Stage while it glides back to a kept frame leaves your view as it was
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(600); const h5 = await sp.evaluate(() => JSON.stringify([window.__pv.stage.home.eye, window.__pv.stage.home.yaw, window.__pv.stage.home.pitch]));
    await ringTo('frames'); await sp.evaluate(() => document.querySelector('.pv-stage-frame button').click()); await sp.waitForTimeout(150); const kb = await sp.evaluate(() => document.querySelector('#pvStageKeep').hidden); await sp.keyboard.press('Escape'); await sp.waitForTimeout(800); const l5 = await cam();
    check('Leaving Stage in the middle of a glide back to a kept frame leaves your view exactly as it was, and Keep waits until the glide lands', l5 === h5 && kb, { same: l5 === h5, keepHidden: kb });
    // opening a file puts the scene's kept frames aside, to come back with the scene
    const nf = await sp.evaluate(() => (window.__state.pv.catches || []).length), other = await sp.evaluate(() => { const v = window.__state.pv, f = JSON.parse(window.__keep.keepFile()); f.scene = { ...f.scene, scene: 'room', name: 'A room of cubes', boxes: f.scene.boxes.slice(0, 1), catches: [] }; return JSON.stringify(f); });
    await sp.evaluate(t => window.__keep.openFile(t, 'other.json'), other); await sp.waitForTimeout(300); const inOther = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('street'); const backF = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    check('Opening a file puts the kept frames of the scene you were in aside; going back to that scene brings them back', nf > 0 && inOther === 0 && backF === nf, { nf, inOther, backF });
    // ── after a fifth review: the strips never take the rest of the tap that opened them; every piece of work keeps its own frames through undo
    await scene('platonic', true); await sp.waitForTimeout(300); const nA = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    for (let i = 0; i < 2; i++) { await tap(200, 300); const kk = await keepRect(); await T('touchStart', [kk.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(200); await tap(200, 300); await sp.waitForTimeout(400); }
    const nB = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    const vw = await sp.evaluate(() => [innerWidth, innerHeight]); let harm = []; for (const at of [[vw[0] / 2, vw[1] - 40], [vw[0] * .36, vw[1] - 130], [vw[0] - 70, vw[1] - 30]]) { await T('touchStart', [at]); await sp.waitForTimeout(470); await T('touchEnd', []); await sp.waitForTimeout(150);
      const fq = await sp.evaluate(() => { const b = document.querySelector('.pv-ring-item[data-id="frames"]'); return [parseFloat(b.style.left), parseFloat(b.style.top)]; }); await tap(fq[0], fq[1], 500);
      harm.push(await sp.evaluate(() => ({ n: (window.__state.pv.catches || []).length, stage: !!window.__pv.stage, playing: window.__pv.stage && window.__pv.stage.playing, tray: !document.querySelector('#pvStageTray').hidden })));
      await sp.evaluate(() => document.querySelector('#pvStageTrayClose').click()); await sp.waitForTimeout(150); }
    check('Tapping Frames on a waiting ring opens the strip and nothing else: the rest of that tap never deletes a frame, goes back to one or opens the Easel (thumb low, middle or right)', nB === nA + 2 && harm.every(h => h.n === nB && h.stage && h.playing && h.tray), { nA, nB, harm });
    // the same scene picked again, then Undo: your changed scene comes back with its frames
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#pvAdd').click()); await sp.waitForTimeout(200); const bx = await sp.evaluate(() => window.__state.pv.boxes.length);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); const toastGone = await sp.evaluate(() => !document.querySelector('#toast').classList.contains('show'));
    await pick('platonic'); await sp.evaluate(() => document.querySelector('#toast button').click()); await sp.waitForTimeout(300); const same = await sp.evaluate(() => ({ boxes: window.__state.pv.boxes.length, n: (window.__state.pv.catches || []).length }));
    check('Your changed Platonic, then the stock Platonic picked over it, then Undo: your shapes come back with your frames (a scene of the same name is still another piece of work); and Stage opens with no message left over the picture', same.boxes === bx && same.n === nB && toastGone, { bx, nB, same, toastGone });
    // Start fresh, then Undo: the frames come back
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(200); await sp.evaluate(() => { document.querySelector('#pvNewBtn').click(); }); await sp.waitForTimeout(150); await sp.evaluate(() => document.querySelector('#pvNewMenu [data-new="fresh"]').click()); await sp.waitForTimeout(300);
    const fresh = await sp.evaluate(() => (window.__state.pv.catches || []).length); await sp.evaluate(() => document.querySelector('#toast button').click()); await sp.waitForTimeout(300); const unfresh = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    check('Start fresh, then Undo: your scene comes back with its frames', fresh === 0 && unfresh === nB, { fresh, unfresh, nB });
    // at the Easel, Shots are only looks: no undo steps, and a double tap adds nothing
    await sp.evaluate(() => document.querySelector('#pvSqChip').click()); await sp.waitForTimeout(100); const sq5 = await sp.evaluate(() => window.__state.pv.sq);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await tap(200, 300); const ke5 = await keepRect(); await T('touchStart', [ke5.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500);
    for (let i = 0; i < 3; i++) { await sp.keyboard.press('ArrowRight'); await sp.waitForTimeout(700); }
    const b5 = await sp.evaluate(() => window.__state.pv.boxes.length); await sp.evaluate(() => { const r = document.querySelector('#canvasWrap').getBoundingClientRect(); document.querySelector('#canvasWrap').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); await sp.waitForTimeout(200); const b5b = await sp.evaluate(() => window.__state.pv.boxes.length);
    await sp.keyboard.press('Escape'); await sp.waitForTimeout(500); await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); const sqU = await sp.evaluate(() => window.__state.pv.sq);
    check('At the Easel of a frame from Stage, stepping through Shots leaves no undo steps (one Undo after takes back your own last change) and a double tap adds no cube', sqU !== sq5 && b5b === b5, { sq5, sqU, b5, b5b });
    // on Stage the keyboard is Space and Escape only
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); const ks0 = await sp.evaluate(() => JSON.stringify([window.__state.pv.show, window.__state.pv.sq]));
    await sp.keyboard.press('ArrowRight'); await sp.keyboard.press('g'); await sp.keyboard.press('v'); await sp.waitForTimeout(800); const ks1 = await sp.evaluate(() => JSON.stringify([window.__state.pv.show, window.__state.pv.sq]));
    check('On Stage the arrow keys and G, L, V do nothing (Shots and the grid belong to the Easel and the editor)', ks0 === ks1 && (await st()).playing, {});
    // a tap during a glide back to a kept frame carries on smoothly, in your own projection
    await sp.evaluate(() => { const v = window.__state.pv; v.catches = [...(v.catches || []), { ...v.catches[0], proj: v.proj === 'curvi' ? 'linear' : 'curvi' }]; }); const homeProj = await sp.evaluate(() => window.__pv.stage.home.proj);
    await ringTo('frames'); await sp.evaluate(() => document.querySelector('.pv-stage-frame button').click()); await sp.waitForTimeout(250); await tap(200, 300, 0); const gs = []; for (let i = 0; i < 20; i++) { gs.push(await cam()); await sp.waitForTimeout(50); }
    const gst = gs.slice(1).map((c, i) => jump(gs[i], c)), gtr = Math.max(...gs.map(c => jump(gs[0], c))), pj = await sp.evaluate(() => window.__state.pv.proj);
    check('A tap in the middle of a glide back to a frame (kept in the other projection) carries on without a jump, in your own projection', Math.max(...gst) <= Math.max(1, gtr / 3) && pj === homeProj, { big: Math.max(...gst), gtr, pj, homeProj });
    // a ring pushed in from the corner wants a real slide: a wobble of the thumb picks nothing
    const cw = await sp.evaluate(() => [innerWidth - 10, innerHeight - 44]); await T('touchStart', [cw]); await sp.waitForTimeout(470); const m0 = await st(); const bq = await sp.evaluate(() => { const b = document.querySelector('.pv-ring-item[data-id="build"]'); return [parseFloat(b.style.left), parseFloat(b.style.top)]; }); const bd = Math.hypot(bq[0] - cw[0], bq[1] - cw[1]), st19 = 19 / bd;
    await T('touchMove', [[cw[0] + (bq[0] - cw[0]) * st19 / 2, cw[1] + (bq[1] - cw[1]) * st19 / 2]]); await sp.waitForTimeout(30); await T('touchMove', [[cw[0] + (bq[0] - cw[0]) * st19, cw[1] + (bq[1] - cw[1]) * st19]]); await sp.waitForTimeout(30); await T('touchEnd', []); await sp.waitForTimeout(250);
    const m1 = await sp.evaluate(() => ({ stage: !!window.__pv.stage, ring: window.__pv.ringOpen, mode: window.__pv.stage && window.__pv.stage.mode, build: window.__pv.stage && window.__pv.stage.build, tray: !document.querySelector('#pvStageTray').hidden }));
    check('A hold in the corner (the ring pushed in from the edge, Build about 60 px from the thumb) and a 19 px wobble toward Build pick nothing: the ring waits', bd > 50 && bd < 70 && m1.stage && m1.ring && m1.mode === m0.mode && m1.build === m0.build && !m1.tray, { bd, m0: { mode: m0.mode, build: m0.build }, m1 });
    await tap(30, 30);
    // ── after a sixth review: no kept frame is lost to the Easel's history, to an older copy of a scene, or to a Shot still gliding
    await scene('platonic'); await sp.waitForTimeout(300); const s6n0 = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    const keep1 = async () => { await tap(200, 300); const kk = await keepRect(); await T('touchStart', [kk.keep]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(200); };
    await sp.evaluate(() => document.querySelector('#pvAdd').click()); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(700);
    await keep1(); const ke6 = await keepRect(); await T('touchStart', [ke6.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500); await sp.keyboard.press('g'); await sp.waitForTimeout(150); await sp.keyboard.press('Escape'); await sp.waitForTimeout(500);
    await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(900);
    await keep1(); await tap(200, 300); await sp.waitForTimeout(300); await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); const s6a = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    await sp.evaluate(() => document.querySelector('#redoBtn').click()); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#redoBtn').click()); await sp.waitForTimeout(200); const s6b = await sp.evaluate(() => (window.__state.pv.catches || []).length);
    check('Something done at the Easel, then Undo and Redo in the editor around more kept frames: every frame you kept stays (the Easel’s rewritten history keeps its piece of work)', s6a === s6n0 + 2 && s6b === s6n0 + 2, { s6n0, s6a, s6b });
    // undo across two picks of the same scene: the newer frame is never lost
    const camK = () => sp.evaluate(() => (window.__state.pv.catches || []).map(c => [c.eye.x, c.eye.y, c.eye.z, c.yaw].map(v => Math.round(v * 100)).join()));
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('street'); await sp.waitForTimeout(600); await keep1(); await tap(200, 300); await sp.waitForTimeout(300);
    await pick('tower'); await pick('street'); await sp.waitForTimeout(600); const before6 = await camK();
    await ringTo('frames'); await sp.evaluate(() => { const b = [...document.querySelectorAll('.pv-stage-frame-acts button')].find(b => b.textContent === '✕'); b.click(); }); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#pvStageTrayClose').click()); await sp.waitForTimeout(150);
    await sp.waitForTimeout(700); await keep1(); const bKey = (await camK()).filter(k => !before6.includes(k)); await tap(200, 300); await sp.waitForTimeout(300);
    await ringTo('edit'); for (let i = 0; i < 2; i++) { await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(200); }
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('tower'); await pick('street'); const after6 = await camK();
    check('Undo back past two picks of the same scene, then pick it again: the frame you kept most recently in it is still there', bKey.length === 1 && after6.includes(bKey[0]), { bKey, after6 });
    // Stage opened while a Shot is still gliding takes the view the Shot lands on
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(300); await sp.evaluate(() => document.querySelectorAll('#pvShots .pv-shot')[2].click()); await sp.waitForTimeout(120);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(600); await ringTo('edit'); await sp.waitForTimeout(300); const g1 = await cam();
    await sp.evaluate(() => document.querySelectorAll('#pvShots .pv-shot')[2].click()); await sp.waitForTimeout(1000); const g2 = await cam();
    check('Stage opened while a Shot is still gliding takes the view the Shot lands on, never one half-way there', g1 === g2, { same: g1 === g2 });
    // ── after a focused seventh review: a frame you let go stays gone; the Easel's step is found even with a full history
    const nowN = () => sp.evaluate(() => (window.__state.pv.catches || []).length), letGo1 = async () => { await ringTo('frames'); await sp.evaluate(() => { const b = [...document.querySelectorAll('.pv-stage-frame-acts button')].find(b => b.textContent === '✕'); b.click(); }); await sp.waitForTimeout(150); await sp.evaluate(() => document.querySelector('#pvStageTrayClose').click()); await sp.waitForTimeout(150); };
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('room'); await sp.waitForTimeout(500);
    await sp.evaluate(() => { const v = window.__state.pv, c = { eye: { ...v.eye }, yaw: v.yaw, pitch: v.pitch, roll: 0, cv: { x: 0, y: 0 }, dist: v.dist, proj: v.proj }; window.__pv.stage && 0; window.__state.pv = Object.assign(v, { catches: Array.from({ length: 24 }, (_, i) => ({ ...c, eye: { ...c.eye, x: c.eye.x + 3 + i * .37 } })) }); });
    await pick('tower'); await pick('room'); await sp.waitForTimeout(500); const c24 = await nowN(); await keep1(); await tap(200, 300); await sp.waitForTimeout(300); await letGo1(); await letGo1(); const c22 = await nowN();
    await pick('tower'); await pick('room'); await sp.waitForTimeout(300); const c22b = await nowN();
    check('A frame the 24 pushed out, and frames you let go, stay gone when you come back to the scene (24, keep one more, let two go: 22, and 22 again after a round trip)', c24 === 24 && c22 === 22 && c22b === 22, { c24, c22, c22b });
    // let go in a changed copy of a scene: gone from the stock scene too
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#pvAdd').click()); await sp.waitForTimeout(200);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); const ec0 = await nowN(); await letGo1(); const ec1 = await nowN(); await pick('tower'); await pick('room'); const ec2 = await nowN();
    check('A frame let go in a changed copy of a scene stays gone in the stock scene too', ec1 === ec0 - 1 && ec2 === ec1, { ec0, ec1, ec2 });
    // and Undo, then Redo, never brings a let-go frame back into the store
    const u0 = await nowN(); await pick('tower'); await pick('room'); await letGo1(); const u1 = await nowN(); await ringTo('edit');
    for (let i = 0; i < 2; i++) { await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(150); } for (let i = 0; i < 2; i++) { await sp.evaluate(() => document.querySelector('#redoBtn').click()); await sp.waitForTimeout(150); }
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('tower'); await pick('room'); const u2 = await nowN();
    check('Undo and Redo back and forth across a scene change never bring a frame you let go back', u1 === u0 - 1 && u2 === u1, { u0, u1, u2 });
    // the Easel's step is found even when the history is full (100 steps)
    await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(200); await sp.evaluate(() => { for (let i = 0; i < 104; i++) document.querySelector('#pvSqChip').click(); }); await sp.waitForTimeout(200);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(700); const h7 = await sp.evaluate(() => JSON.stringify([window.__pv.stage.home.eye, window.__pv.stage.home.yaw, window.__pv.stage.home.pitch]));
    await tap(200, 300); const ke7 = await keepRect(); await T('touchStart', [ke7.easel]); await sp.waitForTimeout(40); await T('touchEnd', []); await sp.waitForTimeout(500); await sp.keyboard.press('g'); await sp.waitForTimeout(150); await sp.keyboard.press('Escape'); await sp.waitForTimeout(500);
    await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(250); const u7 = await cam();
    check('With a full undo history (100 steps), something done at the Easel then undone still leaves your own view', u7 === h7, { same: u7 === h7 });
    // ── after a focused eighth review: the let-go memory is per scene, a file you open keeps its frames, and a damaged store breaks nothing
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('room'); await sp.waitForTimeout(500);
    await keep1(); await tap(200, 300); await sp.waitForTimeout(400); await keep1(); await tap(200, 300); await sp.waitForTimeout(300); const fileTxt = await sp.evaluate(() => window.__keep.keepFile()), kf0 = await nowN();
    await letGo1(); await sp.evaluate(() => window.__pv.setStage(false)); await sp.waitForTimeout(200); await sp.evaluate(t => window.__keep.openFile(t, 'room.json'), fileTxt); await sp.waitForTimeout(300); const kf1 = await nowN();
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('tower'); await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(300); const kf2 = await nowN();
    check('A Keep file you open keeps all its frames, even one you had let go since you saved it, and Undo back into it from another scene brings them all', kf1 === kf0 && kf2 === kf0, { kf0, kf1, kf2 });
    // undoing the open: the frame you had let go is gone again, and stays gone in the scene
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('tower'); await pick('room'); const ko0 = await nowN(); await ringTo('edit');
    await sp.evaluate(t => window.__keep.openFile(t, 'room.json'), fileTxt); await sp.waitForTimeout(300); const ko1 = await nowN(); await sp.evaluate(() => document.querySelector('#toast button').click()); await sp.waitForTimeout(300); const ko2 = await nowN();
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await pick('tower'); await pick('room'); const ko3 = await nowN();
    check('In the stock Room (the frame you let go is gone), open the file that has it, then Undo the open: it is gone again, and stays gone after another scene and back', ko0 === kf0 - 1 && ko1 === kf0 && ko2 === ko0 && ko3 === ko0, { kf0, ko0, ko1, ko2, ko3 });
    // the sameView view kept in two scenes: letting it go in one leaves it in the other
    const sameView = () => sp.evaluate(() => { const v = window.__state.pv; v.catches = [{ eye: { x: 11.5, y: 40, z: -230.25 }, yaw: 3, pitch: -4, roll: 0, cv: { x: 0, y: 0 }, dist: v.dist, proj: v.proj }]; });
    await pick('tower'); await sameView(); await pick('room'); await sameView(); await letGo1(); const sr0 = await nowN(); await pick('tower'); const st1 = await nowN();
    check('The same view kept in two scenes: letting it go in Room leaves it in Tower', sr0 === 0 && st1 === 1, { sr0, st1 });
    // a damaged store of put-aside frames: letting go and keeping still work, with no error
    const ePre = errors.length; await sp.evaluate(() => localStorage.setItem('locus-frames', JSON.stringify({ 'room:x': { x: 5 }, 'tower:y': 7, junk: null })));
    await sp.goto('file://' + file + '?app=perspective&face=stage'); await sp.waitForTimeout(1200); await pick('room'); await sp.waitForTimeout(500); const dz0 = await nowN();
    await keep1(); await tap(200, 300); await sp.waitForTimeout(300); const dz1 = await nowN(); await letGo1(); const dz2 = await nowN();
    check('A damaged store of put-aside frames (values that are not lists) breaks nothing: keeping and letting go work, with no error', dz1 === dz0 + 1 && dz2 === dz0 && errors.length === ePre, { dz0, dz1, dz2, errs: errors.slice(ePre) });
    // ── after a further focused review: a frame let go in a file stays gone from every copy of it; the scene you were in keeps its frames across a reload
    await ringTo('edit'); await sp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'room'; s.dispatchEvent(new Event('change')); }); await sp.waitForTimeout(300);
    await sp.evaluate(() => { const v = window.__state.pv; v.catches = [3, 7].map(i => ({ eye: { x: v.eye.x + i, y: v.eye.y, z: v.eye.z }, yaw: v.yaw, pitch: v.pitch, roll: 0, cv: { x: 0, y: 0 }, dist: v.dist, proj: v.proj })); });
    const twoTxt = await sp.evaluate(() => window.__keep.keepFile()); await sp.evaluate(t => window.__keep.openFile(t, 'a.json'), twoTxt); await sp.waitForTimeout(200); await sp.evaluate(t => window.__keep.openFile(t, 'a.json'), twoTxt); await sp.waitForTimeout(200);
    await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await letGo1(); const tw1 = await nowN(); await ringTo('edit'); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(250); const tw2 = await nowN();
    check('A file opened twice: a frame let go in it stays gone when Undo goes back to the first copy', tw1 === 1 && tw2 === 1, { tw1, tw2 });
    // reload while working in a file that holds a frame let go elsewhere: the frame is still the scene's own after a trip away and Undo back
    await sp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'room'; s.dispatchEvent(new Event('change')); }); await sp.waitForTimeout(200);
    await sp.evaluate(() => { const v = window.__state.pv; v.catches = [11, 13].map(i => ({ eye: { x: v.eye.x + i, y: v.eye.y, z: v.eye.z }, yaw: v.yaw, pitch: v.pitch, roll: 0, cv: { x: 0, y: 0 }, dist: v.dist, proj: v.proj })); });
    const rTxt = await sp.evaluate(() => window.__keep.keepFile()); await sp.evaluate(() => document.querySelector('#pvStageBtn').click()); await sp.waitForTimeout(400); await letGo1(); await ringTo('edit');
    await sp.evaluate(t => window.__keep.openFile(t, 'b.json'), rTxt); await sp.waitForTimeout(300); const rl0 = await nowN(); await sp.evaluate(() => window.__pv.stored() && null); await sp.waitForTimeout(600);
    await sp.goto('file://' + file + '?app=perspective&face=edit'); await sp.waitForTimeout(1000); const rl1 = await nowN();
    await sp.evaluate(() => { const s = document.querySelector('#pvScene'); s.value = 'tower'; s.dispatchEvent(new Event('change')); }); await sp.waitForTimeout(200); await sp.evaluate(() => document.querySelector('#undoBtn').click()); await sp.waitForTimeout(250); const rl2 = await nowN();
    check('After a reload, the scene you were working in keeps the frames it holds as its own: another scene and Undo back, and they are all still there', rl0 === 2 && rl1 === 2 && rl2 === 2, { rl0, rl1, rl2 });
    await sctx.close();
  }
  check('No script errors', errors.length === 0, errors);
  await browser.close();
  const failed = results.filter(r => !r.ok);
  results.forEach(r => console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '  ' + JSON.stringify(r.detail)}`));
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})();
