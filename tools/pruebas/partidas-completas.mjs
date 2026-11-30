import puppeteer from 'puppeteer-core';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await w(800);
const ALL = ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas', 'nigromante', 'druida'];
const N = { root: true, char_bar: true, char_elf: true, char_mag: true, char_alq: true, char_sie: true, char_mon: true, char_lan: true, char_ing: true, char_mid: true, char_nec: true, char_dru: true, slot_4: true, slot_5: true, slot_6: true };
await p.evaluate((n) => localStorage.setItem('zmcd_save_v4', JSON.stringify({ coins: 5, brains: 0, ingots: 0, nodes: n, cleared: Object.fromEntries([...Array(12)].map((_, i) => [i + 1, true])), stars: {}, team: ['mago', 'alquimista', 'monje', 'barbaro', 'elfo', 'druida'] })), N);
await p.reload({ waitUntil: 'load' });
await w(5000);
async function run(data, label) {
  await p.evaluate((d) => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', d); }, data);
  await w(1500);
  await p.evaluate((ALL) => {
    const g = __game.scene.getScene('Game');
    g.uiFloat = () => {}; g.tut = null; g.supplies = 1e6; g.lives = 1e6; g.maxLives = 1e6; g.autoplay = true; g.autoSkills = true;
    // héroes del equipo, todos muy mejorados, por todo el mapa (sin trampas para el árbol: la prueba usa ups directamente)
    const spots = [];
    for (let x = 60; x < g.WW - 60; x += 70) for (let y = 70; y < g.WH - 40; y += 70) if (g.canPlaceAt(x, y)) spots.push([x, y]);
    const team = g.team;
    let k = 0;
    for (const s of spots) {
      if (k >= 18) break;
      const type = team[k % team.length];
      if (g.placeAt(type, s[0], s[1])) {
        const t = g.towers[g.towers.length - 1];
        t.ups = [{ A: 0, B: 4, C: 3 }, { A: 3, B: 0, C: 4 }, { A: 4, B: 3, C: 0 }][k % 3];
        k++;
      }
    }
    g.selection = null;
  }, ALL);
  let last = -1;
  for (let step = 0; step < 900; step++) {
    const st = await p.evaluate(() => {
      const g = __game.scene.getScene('Game');
      for (let i = 0; i < 300; i++) {
        if (g.ended) break;
        g.simulate(1 / 20);
        g.updateAuras && g.updateAuras(1 / 20);
        if (!g.waveRunning && !g.queue.length && g.waveCooldown() <= 0 && g.waveNo < g.level.waveCount && !g.enemies.length) g.startWave(true);
      }
      return { wave: g.waveNo, of: g.level.waveCount, ended: g.ended, enemies: g.enemies.length, flying: g.enemies.filter((e) => e.def.flying).length };
    });
    if (st.wave !== last) { last = st.wave; }
    if (st.ended || step === 899) { console.log(label, JSON.stringify(st)); break; }
  }
  await p.evaluate(() => __game.scene.getScene('Game').draw());
  await p.screenshot({ path: `run3_${label}.png` });
}
for (const lv of (process.env.NIVELES || '10').split(',').map(Number)) await run({ level: lv }, 'nivel' + lv);
if (!process.env.NIVELES) await run({ level: 4, infernal: true }, 'infernal4');
console.log('errores:', errors.length ? [...new Set(errors)].slice(0, 8).join('\n') : 'ninguno');
await b.close();
