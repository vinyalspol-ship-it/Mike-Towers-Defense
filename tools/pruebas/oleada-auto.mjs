// Niveles 10 a 20: la siguiente oleada sale sola 10 s después de que salga el último zombi; en los demás niveles no.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(20)].map((_, i) => [i + 1, true])), stars: {}, team: ['barbaro', 'elfo', 'mago', 'monje'] })); }));
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 });
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await w(1000);
for (const lv of [9, 12]) {
  await p.evaluate((l) => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: l }); }, lv);
  await w(1500);
  const r = await p.evaluate(() => {
    const g = __game.scene.getScene('Game');
    g.tut = null; g.lives = 1e6; g.maxLives = 1e6;
    const log = { sinEmpezar: null, vaciaEn: null, siguienteEn: null };
    // antes de la primera oleada no sale nada solo
    for (let i = 0; i < 400; i++) g.update(0, 50);
    log.sinEmpezar = g.waveNo;
    g.callWave();
    let queueEmptyAt = null;
    for (let i = 0; i < 4000; i++) {
      g.update(0, 50);
      if (queueEmptyAt === null && !g.queue.length && g.waveNo === 1) queueEmptyAt = g.now;
      if (g.waveNo === 2) { log.siguienteEn = +(g.now - queueEmptyAt).toFixed(1); break; }
    }
    log.oleada = g.waveNo;
    return log;
  });
  console.log('nivel', lv, JSON.stringify(r));
}
console.log('errores', JSON.stringify(errors));
await b.close();
