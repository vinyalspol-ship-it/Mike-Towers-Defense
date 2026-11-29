// Rayo de almas con Tormenta de almas: daño del rayo según el número de almas (+10% por alma desde la 5ª).
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true }, stars: {}, team: ['nigromante'] })); }));
await p.reload({ waitUntil: 'load' }); await w(4500);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 8 }); });
await w(1500);
const res = await p.evaluate(async () => {
  const g = __game.scene.getScene('Game');
  g.tut = null; g.supplies = 1e6; g.lives = 1e6; g.maxLives = 1e6;
  // el Nigromante se coloca junto al camino
  let spot; for (let x = 100; x < g.WW - 60 && !spot; x += 40) for (let y = 100; y < g.WH && !spot; y += 40) if (g.canPlaceAt(x, y) && g.pts.some((q) => Math.hypot(q.x - x, q.y - y) < 80)) spot = [x, y];
  g.placeAt('nigromante', spot[0], spot[1]);
  const t = g.towers[g.towers.length - 1];
  t.ups = { A: 0, B: 0, C: 4 };
  const dmg = [];
  const orig = g.damage.bind(g);
  g.damage = (e, a, o) => { if (o && o.src === t && o.dtype === 'oscuridad' && !o.dot) dmg.push([t.souls, Math.round(a)]); e.hp = Math.max(e.hp, 1e9); return orig(e, a, o); };
  g.callWave();
  const seen = {};
  for (let i = 0; i < 1500; i++) {
    t.souls = [5, 10, 20][Math.floor(i / 500) % 3];
    g.update(0, 50);
  }
  return dmg.slice(0, 400).reduce((acc, [souls, a]) => { acc[souls] = a; return acc; }, {});
});
console.log(JSON.stringify(res));
console.log('errores', JSON.stringify(errors));
await b.close();
