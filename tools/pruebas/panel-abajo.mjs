// Tocar la parte de abajo de la pantalla (panel) no debe quitar la selección de un héroe.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 5, brains: 0, ingots: 0, nodes: { root: true, char_bar: true, char_elf: true }, cleared: { 1: true }, stars: {}, team: ['barbaro', 'elfo'] })));
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).length, { timeout: 30000 });
await w(1000);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 2 }); });
await w(1500);
const r = await p.evaluate(() => {
  const g = __game.scene.getScene('Game'); g.tut = null; g.supplies = 1e5;
  for (let x = 100; x < 1100; x += 40) for (let y = 100; y < 480; y += 40) if (g.canPlaceAt(x, y)) { g.placeAt('barbaro', x, y); const t = g.towers[0]; g.selection = { kind: 'tower', tower: t }; g.panelDirty = true; return [x, y]; }
});
await w(300);
const out = {};
for (const [x, y] of [[640, 700], [8, 715], [1270, 640], [400, 590]]) {
  await p.evaluate(() => { const g = __game.scene.getScene('Game'); g.selection = { kind: 'tower', tower: g.towers[0] }; g.panelDirty = true; });
  await w(150);
  await p.mouse.click(x, y); await w(200);
  out[`${x},${y}`] = await p.evaluate(() => !!__game.scene.getScene('Game').selection);
}
// y tocar un sitio vacío del mapa sí quita la selección
await p.evaluate(() => { const g = __game.scene.getScene('Game'); g.selection = { kind: 'tower', tower: g.towers[0] }; });
await p.mouse.click(r[0] + 300, r[1]); await w(200);
out.mapaVacio = await p.evaluate(() => !!__game.scene.getScene('Game').selection);
console.log('selección tras tocar abajo (true = se mantiene):', JSON.stringify(out));
console.log('errores', JSON.stringify(errors));
await b.close();
