import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await w(800);
await p.evaluate(() => localStorage.setItem('zmcd_save_v4', JSON.stringify({ coins: 5000, brains: 3, ingots: 0, nodes: { root: true, char_bar: true, char_elf: true, auto_skills: true, stakes_1: true, stakes_2: true }, cleared: { 1: true, 2: true }, stars: {}, team: ['barbaro', 'elfo'] })));
await p.reload({ waitUntil: 'load' });
await w(4000);
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 2 }); });
await w(2000);
await p.screenshot({ path: 'estacas_partida.png', clip: { x: 900, y: 300, width: 380, height: 260 } });
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Tree'); });
await w(1500);
await p.evaluate(() => { const s = __game.scene.getScene('Tree'); s.centerOn({ x: -420, y: 280 }); });
await w(500);
await p.screenshot({ path: 'arbol_estacas.png' });

await b.close();
