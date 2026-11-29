// Comprueba Estacas, Refuerzos, Excedente 4, coste del Alquimista y el Rayo de almas con Tormenta de almas. Captura el árbol.
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await w(800);
await p.evaluate(() => localStorage.setItem('zmcd_save_v4', JSON.stringify({ coins: 5000, brains: 3, ingots: 0, nodes: { root: true, char_bar: true, char_elf: true, stakes_1: true, stakes_2: true, reinf_1: true, reinf_2: true, excess_1: true, excess_2: true, excess_3: true, excess_4: true }, cleared: { 1: true, 2: true }, stars: {}, team: ['barbaro', 'elfo'] })));
await p.reload({ waitUntil: 'load' });
await w(4000);
const T = await p.evaluate(() => import('/src/data/tree.js').then((m) => ({ alq: [m.NODES.char_alq.cost, m.NODES.char_alq.cur], ex4: [m.NODES.excess_4.cost, m.NODES.excess_4.cur], bonus: m.excessBonus({ nodes: { excess_1: 1, excess_2: 1, excess_3: 1, excess_4: 1 } }), stakes: m.stakeLives({ nodes: { stakes_1: 1, stakes_2: 1, stakes_3: 1 } }) })));
console.log('árbol', JSON.stringify(T));
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 2 }); });
await w(2000);
console.log(await p.evaluate(() => {
  const g = __game.scene.getScene('Game');
  const lv0 = g.lives;
  const fake = (n) => ({ x: g.WW - 100, y: 200, dead: false, def: { leak: n }, views: [] });
  g.leak(fake(3)); const a = [g.stakes, g.lives];
  g.leak(fake(3)); const b2 = [g.stakes, g.lives];
  g.leak(fake(3)); const c = [g.stakes, g.lives];
  return JSON.stringify({ libres: g.freeHeroes, vidasIni: lv0, tras3: a, tras6: b2, tras9: c, cartas: (g.freeCardObjs || []).length });
}));
await p.screenshot({ path: 'estacas_partida.png' });
// Nigromante: rayo con almas
console.log(await p.evaluate(() => {
  const g = __game.scene.getScene('Game');
  return typeof g.ntLine;
}));
// captura del árbol
await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Tree'); });
await w(1500);
await p.screenshot({ path: 'arbol_estacas.png' });
console.log('errores', JSON.stringify(errors));
await b.close();
