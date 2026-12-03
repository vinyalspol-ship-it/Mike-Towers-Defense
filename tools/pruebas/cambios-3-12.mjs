// Cambios del 3/12: Toque dorado con cada ataque (Midas), almas máximas del Nigromante, Conquistador del Bárbaro y Fuego orbital que quema.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(9)].map((_, i) => [i + 1, true])), stars: {}, team: ['midas', 'nigromante', 'barbaro', 'mago'] })); }));
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 });
await w(1000);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 7 }); });
await w(1500);
const r = await p.evaluate(() => {
  const g = __game.scene.getScene('Game'); g.tut = null; g.supplies = 1e6; g.lives = 1e6; g.maxLives = 1e6;
  const mid = g.pts[Math.floor(g.pts.length / 2)];
  const spots = [];
  for (let x = 40; x < g.WW - 40; x += 20) for (let y = 80; y < g.WH; y += 20) if (g.canPlaceAt(x, y)) spots.push([x, y, Math.hypot(x - mid.x, y - mid.y)]);
  spots.sort((a, b) => a[2] - b[2]);
  const place = (type, ups) => { const q = spots.find((sp) => g.canPlaceAt(sp[0], sp[1])); g.placeAt(type, q[0], q[1]); const t = g.towers[g.towers.length - 1]; t.ups = ups; return t; };
  const m = place('midas', { A: 3, B: 0, C: 0 });
  const n1 = place('nigromante', { A: 0, B: 0, C: 1 });
  const n2 = place('nigromante', { A: 0, B: 0, C: 1 });
  const bar = place('barbaro', { A: 0, B: 0, C: 4 });
  const mag = place('mago', { A: 0, B: 3, C: 0 });
  const out = { soulMax: g.stats(n1).soulMax, soulMaxUno: null, ruta: g.routes.length };
  g.callWave();
  let golden = 0, burning = 0;
  for (let i = 0; i < 1600; i++) {
    g.update(0, 50);
    golden = Math.max(golden, g.enemies.filter((e) => !e.dead && e.goldUntil > g.now).length);
    burning = Math.max(burning, g.enemies.filter((e) => !e.dead && e.burnUntil > g.now + 3).length);
  }
  out.dorados = golden; out.ardiendo = burning; out.dañoMidas = Math.round(m.dmgDealt);
  return out;
});
console.log(JSON.stringify(r));
console.log('errores', JSON.stringify(errors));
await b.close();
