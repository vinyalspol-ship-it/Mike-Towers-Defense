import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => {
  const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true;
  localStorage.setItem('zmcd_save_v4', JSON.stringify({ coins: 100, brains: 1, ingots: 3, giftIngots: true, nodes, cleared: { 1: true, 2: true, 3: true, 4: true }, stars: {}, team: ['barbaro', 'elfo', 'mago', 'monje'], tickets: { barbaro: 2, supplies: 1 }, giftAt: Date.now() - 9 * 3600 * 1000 }));
}));
await p.reload({ waitUntil: 'load' });
await w(5000);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Menu'); });
await w(1500);
await p.screenshot({ path: 'menu_ruleta.png' });
const sv = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('zmcd_save_v4')); return { coins: s.coins, brains: s.brains, ingots: s.ingots, tickets: s.tickets, active: s.activeTickets }; });
// regalo: 9 h -> 2 lingotes
await p.mouse.click(1047, 185); await w(1200);
console.log('tras reclamar regalo', JSON.stringify(await sv()));
await p.screenshot({ path: 'menu_regalo.png', clip: { x: 300, y: 150, width: 980, height: 70 } });
// ruleta: girar 2 veces
await p.mouse.click(1205, 541); await w(600);
await p.screenshot({ path: 'ruleta_abierta.png' });
for (let i = 0; i < 2; i++) {
  const before = await sv();
  await p.mouse.click(640 - 450 + 90, 360); await w(4600);
  const after = await sv();
  const msg = await p.evaluate(() => __game.scene.getScene('Menu').children.list.filter((o) => o.type === 'Text' && /Te ha tocado/.test(o.text)).map((o) => o.text.replace(/\n/g, ' ')).join(''));
  console.log('tirada', i + 1, msg, '| lingotes', before.ingots, '->', after.ingots, JSON.stringify(after));
}
await p.screenshot({ path: 'ruleta_premio.png' });
await p.mouse.click(640 - 450 + 90, 360 + 88); await w(1200); // cerrar
// tiquets: usar el de Bárbaro y el de suministros
await p.mouse.click(1160, 185); await w(600);
await p.screenshot({ path: 'tiquets.png' });
await p.mouse.click(640 + 230, 190 + 41); await w(300); // Usar Bárbaro (1ª fila)
await p.mouse.click(640 + 230, 190 + 92 * 3 + 41); await w(300); // Usar +100 suministros (4ª fila)
await p.screenshot({ path: 'tiquets_usados.png' });
console.log('tras usar', JSON.stringify(await sv()));
// partida: Bárbaro gratis y +100 suministros
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 4 }); });
await w(2500);
const g = await p.evaluate(() => { const g = __game.scene.getScene('Game'); return { supplies: g.supplies, free: g.freeHeroes, start: g.level.startSupplies }; });
console.log('partida', JSON.stringify(g), 'guardado', JSON.stringify(await sv()));
await p.screenshot({ path: 'partida_tiquet.png' });
console.log('errores', [...new Set(errors)].join(' | ') || 'ninguno');
await b.close();
