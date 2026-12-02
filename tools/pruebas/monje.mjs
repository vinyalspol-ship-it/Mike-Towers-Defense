// Monje: Diezmo de caridad (+6 por héroe) y Bendición celestial (descuento del 50% en una mejora tras una oleada sin fugas).
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(8)].map((_, i) => [i + 1, true])), stars: {}, team: ['monje', 'barbaro', 'elfo'] })); }));
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 });
await w(1000);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 5 }); });
await w(1500);
const r = await p.evaluate(() => {
  const g = __game.scene.getScene('Game'); g.tut = null; g.supplies = 1e5; g.lives = 1e5; g.maxLives = 1e5;
  const spots = [];
  for (let x = 100; x < 1100; x += 40) for (let y = 100; y < 480; y += 40) if (g.canPlaceAt(x, y)) spots.push([x, y]);
  g.placeAt('monje', ...spots[0]); g.placeAt('barbaro', ...spots[40]); g.placeAt('elfo', ...spots[80]);
  g.towers[0].ups = { A: 0, B: 3, C: 0 };
  const out = {};
  const s0 = g.supplies;
  g.leakedWave = false;
  g.ntOnWaveStart();
  out.diezmo = Math.round(g.supplies - s0); // 3 héroes x 6 = 18
  // oleada sin fugas
  g.ntOnWaveEnd();
  const disc = g.towers.map((t) => t.discounts || []);
  out.descuentos = disc;
  const t = g.towers.find((q) => (q.discounts || []).length);
  if (t) {
    const name = t.discounts[0];
    const P = ['A', 'B', 'C'].find((q) => g.upgradeState(t, q).upg && g.upgradeState(t, q).upg.name === name);
    const st = g.upgradeState(t, P);
    out.precio = [st.upg.cost, g.upgCost(t, st.upg, st.tier)];
    g.buyUpgrade(t, P);
    out.trasComprar = t.discounts;
  }
  // con fuga no hay descuento
  g.towers.forEach((q) => (q.discounts = []));
  g.leakedWave = true; g.ntOnWaveEnd();
  out.conFuga = g.towers.map((q) => (q.discounts || []).length);
  return out;
});
console.log(JSON.stringify(r));
console.log('errores', JSON.stringify(errors));
await b.close();
