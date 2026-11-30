// Comprueba los cambios de la ficha del 29/11 (tarde): flechas laterales del Elfo, Doble frasco, bolas del Mago y armadura del maldito.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(9)].map((_, i) => [i + 1, true])), stars: {}, team: ['elfo', 'alquimista', 'mago', 'nigromante'] })); }));
await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 }); await w(1500);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 8 }); });
await w(1500);
const res = await p.evaluate(async () => {
  const g = __game.scene.getScene('Game');
  g.tut = null; g.supplies = 1e6; g.lives = 1e6; g.maxLives = 1e6;
  const out = {};
  // sitios cerca del camino
  const mid = g.pts[Math.floor(g.pts.length / 2)];
  const spots = [];
  for (let x = 40; x < g.WW - 40; x += 20) for (let y = 80; y < g.WH; y += 20) if (g.canPlaceAt(x, y)) spots.push([x, y, Math.hypot(x - mid.x, y - mid.y)]);
  spots.sort((a, b) => a[2] - b[2]);
  const place = (type, k, ups) => { let q = null; for (const sp of spots) if (g.canPlaceAt(sp[0], sp[1])) { q = sp; break; } g.placeAt(type, q[0], q[1]); const t = g.towers[g.towers.length - 1]; t.ups = ups; return t; };
  const elf = place('elfo', 0, { A: 0, B: 3, C: 0 });
  const alq = place('alquimista', 9, { A: 0, B: 3, C: 0 });
  const mag = place('mago', 18, { A: 0, B: 3, C: 3 });
  const nec = place('nigromante', 27, { A: 0, B: 1, C: 0 });
  out.elfo = g.stats(elf).sideArrows;
  out.alq = { interval: g.stats(alq).interval, potions: g.stats(alq).potions };
  out.mago = { dmg: g.stats(mag).dmg, orbs: mag.ups.C >= 3 ? 6 : 3 };
  // cuenta proyectiles: flechas libres lanzadas por el elfo, pociones del alquimista
  let arrowsFree = 0, potions = 0;
  const seen = new Set();
  g.callWave();
  let armor = null; let cursed = 0; let necHits = 0;
  for (let i = 0; i < 1200; i++) {
    g.update(0, 50);
    if (i === 200) { const z = g.enemies.find((q) => !q.dead && q.res && q.res.normal > 0); if (z) { g.ntCurse(z, nec); armor = { e: z, start: z.res.normal, t: g.now }; } }
    cursed = Math.max(cursed, g.enemies.filter((z) => !z.dead && z.curseUntil > g.now).length);
    for (const q of g.projectiles) if (!seen.has(q)) { seen.add(q); if (q.kind === 'arrow' && q.src === elf && q.free && q.freeLeft > 0 && !q.target) arrowsFree++; if (q.kind === 'potion' && q.src === alq && !q.boost) potions++; }
    if (false) { const e = g.enemies.find((z) => !z.dead && z.curseUntil > g.now && z.res && z.res.normal > 0); if (e) armor = { e, start: e.res.normal, t: g.now }; }
  }
  if (armor) out.armadura = { inicio: +armor.start.toFixed(3), ahora: +armor.e.res.normal.toFixed(3), segundos: +(g.now - armor.t).toFixed(1) };
  out.malditosMax = cursed; out.necDmg = Math.round(nec.dmgDealt); out.laterales = arrowsFree; out.pociones = potions;
  return out;
});
console.log(JSON.stringify(res));
console.log('errores', JSON.stringify(errors));
await b.close();
