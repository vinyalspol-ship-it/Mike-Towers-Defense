// Captura los mapas de los niveles 10 a 20 (o los que se pasen como argumentos) y cuenta los sitios libres para colocar héroes.
import puppeteer from 'puppeteer-core';
const levels = process.argv.slice(2).map(Number);
const list = levels.length ? levels : [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(20)].map((_, i) => [i + 1, true])), stars: {}, team: ['barbaro', 'elfo', 'mago', 'monje'] })); }));
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 });
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await w(1000);
for (const lv of list) {
  await p.evaluate((l) => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: l }); }, lv);
  await w(1500);
  const info = await p.evaluate(() => {
    const g = __game.scene.getScene('Game');
    g.tut = null;
    let free = 0;
    for (let x = 30; x < g.WW - 30; x += 16) for (let y = 30; y < g.worldBottom - 30; y += 16) if (g.canPlaceAt(x, y)) free++;
    return { routes: g.routes.length, len: g.routes.map((r) => Math.round(r.len)), libres: free, bloq: g.blocked.size };
  });
  console.log('nivel', lv, JSON.stringify(info));
  await p.screenshot({ path: `mapa_${lv}.png`, clip: { x: 0, y: 0, width: 1280, height: 560 } });
}
console.log('errores', JSON.stringify(errors));
await b.close();
