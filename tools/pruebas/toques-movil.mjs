// Busca estados atascados: tras distintas acciones, ¿tocar el mapa quita el panel? ¿se puede colocar?
import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720, hasTouch: true, isMobile: true } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ giftIngots: true, coins: 0, brains: 0, ingots: 0, nodes, cleared: Object.fromEntries([...Array(15)].map((_, i) => [i + 1, true])), stars: {}, team: ['ingeniero', 'elfo', 'barbaro', 'mago', 'monje', 'druida'] })); }));
await p.reload({ waitUntil: 'load' });
await w(5000);
const LV = +(process.argv[2] || 5);
await p.evaluate((lv) => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: lv }); }, LV);
await w(1800);
const info = await p.evaluate(() => {
  const g = __game.scene.getScene('Game');
  g.supplies = 1e6; g.tut = null;
  // sitios libres en pantalla (coordenadas de pantalla)
  const cam = g.cameras.main;
  const free = [];
  for (let sx = 60; sx < 1180; sx += 40) for (let sy = 70; sy < 540; sy += 40) { const wpt = g.wp({ x: sx, y: sy }); if (g.canPlaceAt(wpt.x, wpt.y)) free.push([sx, sy]); }
  return { team: g.team, free: free.slice(0, 400), zoom: g.zoom };
});
console.log('equipo en partida', info.team.join(','), 'zoom', info.zoom);
const cdp = await p.target().createCDPSession();
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await w(40); await touch('touchEnd', []); await w(40); };
const drag = async (x0, y0, x1, y1) => { await touch('touchStart', [[x0, y0]]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[x0 + ((x1 - x0) * k) / 8, y0 + ((y1 - y0) * k) / 8]]); await w(16); } await touch('touchEnd', []); await w(40); };
const state = () => p.evaluate(() => { const g = __game.scene.getScene('Game'); return { sel: !!g.selection, placing: !!g.placing, paused: g.paused, move: !!g.moveMode, towers: g.towers.length }; });
const slotX = (i) => 10 + i * 104 + 50;
const SLOT_Y = 560 + 14 + 60;
let fi = 0;
const nextFree = async () => p.evaluate((k) => { const g = __game.scene.getScene('Game'); const c = []; for (let sx = 60; sx < 1180; sx += 30) for (let sy = 70; sy < 540; sy += 30) { const q = g.wp({ x: sx, y: sy }); if (g.canPlaceAt(q.x, q.y) && g.towers.every((t) => Math.hypot(t.x - q.x, t.y - q.y) > 90)) c.push([sx, sy]); } return c[(k * 7) % c.length]; }, ++fi);
const problems = [];
async function placeVia(i, how) {
  const before = (await state()).towers;
  const [x, y] = await nextFree();
  if (how === 'drag') {
    await drag(slotX(i), SLOT_Y, x, y);
  } else {
    await tap(slotX(i), SLOT_Y); await w(80); await tap(x, y);
  }
  await w(150);
  const s = await state();
  return s.towers > before;
}
async function emptyTapClears(label) {
  // toca un sitio vacío del mapa y comprueba que se quita la selección
  for (let k = 0; k < 3; k++) {
    const [x, y] = await nextFree();
    await tap(x, y); await w(120);
    const s = await state();
    if (!s.sel && !s.placing) return true;
  }
  const s = await state();
  problems.push(`${label}: el panel no se quita ${JSON.stringify(s)}`);
  return false;
}
// colocar cada héroe del equipo, por arrastre y por clic
for (let i = 0; i < info.team.length; i++) {
  const ok1 = await placeVia(i, 'drag');
  if (!ok1) problems.push(`no se pudo colocar (arrastrando) ${info.team[i]}`);
  await emptyTapClears('tras colocar ' + info.team[i]);
  const ok2 = await placeVia(i, 'click');
  if (!ok2) problems.push(`no se pudo colocar (clic) ${info.team[i]}`);
  await emptyTapClears('tras colocar con clic ' + info.team[i]);
}
// seleccionar un héroe y tocar botones del panel
const towers = await p.evaluate(() => { const g = __game.scene.getScene('Game'); const cam = g.cameras.main; return g.towers.map((t) => ({ type: t.type, sx: (t.x - cam.worldView.x) * cam.zoom, sy: (t.y - cam.worldView.y) * cam.zoom + 0 })); });
for (const t of towers.slice(0, 6)) {
  await tap(t.sx, t.sy); await w(150);
  let s = await state();
  if (!s.sel) { problems.push('no se selecciona ' + t.type); continue; }
  // tarjeta de mejora (1er toque = confirmar)
  await tap(430, 640); await w(150);
  await emptyTapClears('tras tocar una mejora de ' + t.type);
  await tap(t.sx, t.sy); await w(150);
  await tap(430, 640); await w(100); await tap(430, 640); await w(150); // comprar
  await emptyTapClears('tras comprar mejora de ' + t.type);
  await tap(t.sx, t.sy); await w(150);
  await tap(985, 620); await w(150); // vender (1er toque)
  await emptyTapClears('tras armar vender ' + t.type);
}
// pausa y continuar
await tap(1230, 50); await w(200); await tap(640, 300); await w(200);
console.log('tras pausa', JSON.stringify(await state()));
await emptyTapClears('tras pausa');
const okAfter = await placeVia(1, 'drag');
if (!okAfter) problems.push('tras pausa no se puede colocar');
// libro de enemigos abierto y cerrado
await tap(1236, 516); await w(200); await tap(1236, 516); await w(150);
await emptyTapClears('tras el libro');
// toques con la oleada en marcha
await p.evaluate(() => { const g = __game.scene.getScene('Game'); g.startWave(true); for (let i = 0; i < 120; i++) g.simulate(1 / 30); });
for (const t of towers.slice(0, 3)) {
  await tap(t.sx, t.sy); await w(120);
  await emptyTapClears('oleada en marcha ' + t.type);
}
console.log('estado final', JSON.stringify(await state()));
console.log('PROBLEMAS:\n' + (problems.join('\n') || 'ninguno'));
console.log('errores', [...new Set(errors)].join(' | ') || 'ninguno');
await p.screenshot({ path: 'stuck.png' });
await b.close();
