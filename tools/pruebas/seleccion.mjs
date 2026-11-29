// Coloca héroes (arrastre, clic en casilla, carta gratis) y pincha en ellos en distintos puntos del sprite.
// Detecta si alguna vez no se selecciona el héroe recién colocado.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes, cleared: { 1: true, 2: true, 3: true }, stars: {}, team: ['barbaro', 'elfo', 'mago', 'monje'] })); }));
await p.reload({ waitUntil: 'load' }); await w(4500);
const fails = [];
const modes = ['drag', 'click', 'card-drag', 'card-click'];
for (let trial = 0; trial < 16; trial++) {
  const mode = modes[trial % 4];
  await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 2 }); });
  await w(1200);
  await p.evaluate(() => { const g = __game.scene.getScene('Game'); g.tut = null; g.supplies = 1e5; g.freeHeroes = { barbaro: 1, elfo: 1 }; g.buildFreeCards(); });
  for (let k = 0; k < 3; k++) {
    const pos = await p.evaluate((seed) => { const g = __game.scene.getScene('Game'); const c = []; for (let sx = 60; sx < 1180; sx += 20) for (let sy = 70; sy < 440; sy += 20) { const q = g.wp({ x: sx, y: sy }); if (g.canPlaceAt(q.x, q.y)) c.push([sx, sy]); } return c[(seed * 37) % c.length]; }, trial * 3 + k);
    const [x, y] = pos;
    const before = await p.evaluate(() => __game.scene.getScene('Game').towers.length);
    const sx = mode.startsWith('card') ? 50 + k * 88 : 60 + k * 104, sy = mode.startsWith('card') ? 500 : 620;
    if (mode.endsWith('drag')) {
      await p.mouse.move(sx, sy); await p.mouse.down();
      for (let s = 1; s <= 6; s++) { await p.mouse.move(sx + ((x - sx) * s) / 6, sy + ((y - sy) * s) / 6); await w(15); }
      await p.mouse.up();
    } else {
      await p.mouse.click(sx, sy); await w(120); await p.mouse.move(x, y); await w(60); await p.mouse.click(x, y);
    }
    await w(250);
    const after = await p.evaluate(() => __game.scene.getScene('Game').towers.length);
    if (after === before) continue; // no se colocó (casilla sin dinero, carta agotada...)
    // pincha en el héroe: centro y cabeza
    for (const [dx, dy, lab] of [[0, 0, 'pie'], [0, -22, 'centro'], [0, -38, 'cabeza']]) {
      await p.evaluate(() => { const g = __game.scene.getScene('Game'); g.selection = null; g.panelDirty = true; });
      await p.mouse.move(x + dx, y + dy); await p.mouse.click(x + dx, y + dy); await w(150);
      const st = await p.evaluate(() => { const g = __game.scene.getScene('Game'); return { sel: !!g.selection, placing: !!g.placing, paused: g.paused }; });
      if (!st.sel) fails.push(`${mode} #${k} ${lab} (${x},${y}) ${JSON.stringify(st)}`);
    }
  }
}
console.log('fallos', fails.length); fails.forEach((f) => console.log(f));
console.log('errores', JSON.stringify(errors));
await b.close();
