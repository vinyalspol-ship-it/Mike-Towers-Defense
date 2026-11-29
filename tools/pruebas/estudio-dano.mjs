// Estudio de daño de los héroes mejorados al máximo (sin resistencias). Resultado en study.json
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const HEROES = process.argv[2] ? process.argv[2].split(',') : ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas', 'nigromante', 'druida'];
const OUTF = process.argv[3] || 'study.json';
const errors = [];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'], defaultViewport: { width: 1280, height: 720 } });
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
const w = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
await p.evaluate(() => import('/src/data/tree.js').then((T) => { const nodes = {}; for (const k of Object.keys(T.NODES)) nodes[k] = true; localStorage.setItem('zmcd_save_v4', JSON.stringify({ coins: 0, brains: 0, ingots: 0, nodes, cleared: { 1: true, 2: true, 3: true }, stars: {}, team: ['barbaro', 'elfo', 'mago', 'alquimista'] })); }));
await p.reload({ waitUntil: 'load' });
await w(5000);
const builds = [];
for (const P4 of ['A', 'B', 'C']) for (const P3 of ['A', 'B', 'C']) if (P3 !== P4) { const u = { A: 2, B: 2, C: 2 }; u[P4] = 4; u[P3] = 3; builds.push(u); }
const out = fs.existsSync(OUTF) ? JSON.parse(fs.readFileSync(OUTF, 'utf8')) : {};
for (const hero of HEROES) {
  for (const ups of builds) {
    const key = `${hero}:${ups.A}${ups.B}${ups.C}`;
    const res = {};
    for (const sc of ['horda', 'jefe']) {
      await p.evaluate(() => { __game.scene.stop(__game.scene.getScenes(true)[0].scene.key); __game.scene.start('Game', { level: 2 }); });
      await w(900);
      res[sc] = await p.evaluate(({ hero, ups, sc }) => {
        const g = __game.scene.getScene('Game');
        g.uiFloat = () => {}; g.notice = () => {}; g.floatText = () => {};
        g.tut = null; g.supplies = 1e9; g.lives = 1e9; g.maxLives = 1e9; g.autoSkills = true; g.waveRunning = true; g.waveNo = 5;
        g.applyResists = (e) => { e.res = {}; }; // SIN resistencias
        g.startWave = () => {};
        // sitio fijo: el que más camino tiene a menos de 150 (a 50-70 del camino)
        const pts = [];
        for (let d = 0; d < g.routes[0].len; d += 8) pts.push(g.posAt(d, 0, 0));
        let best = null, bs = -1;
        for (let x = 60; x < g.WW - 60; x += 10) for (let y = 60; y < g.WH - 30; y += 10) {
          if (!g.canPlaceAt(x, y)) continue;
          const md = Math.min(...pts.map((q) => Math.hypot(q.x - x, q.y - y)));
          if (md < 50 || md > 70) continue;
          const cov = pts.filter((q) => Math.hypot(q.x - x, q.y - y) < 150).length;
          if (cov > bs) { bs = cov; best = [x, y]; }
        }
        g.placeAt(hero, best[0], best[1]);
        const t = g.towers[0];
        t.ups = { ...ups };
        g.selection = null;
        const dt = 1 / 30;
        const T = sc === 'horda' ? 60 : 40;
        if (sc === 'jefe') {
          // jefe quieto en el punto del camino más cercano al héroe: daño sostenido a un solo objetivo
          let bd = 1e9, bdist = 0;
          for (let d = 0; d < g.routes[0].len; d += 4) { const q = g.posAt(d, 0, 0); const dd = Math.hypot(q.x - t.x, q.y - t.y); if (dd < bd) { bd = dd; bdist = d; } }
          if (hero === 'asedio') { // el asedio no ataca a menos de 85: el jefe un poco más allá
            for (let d = bdist; d < g.routes[0].len; d += 4) { const q = g.posAt(d, 0, 0); if (Math.hypot(q.x - t.x, q.y - t.y) > 110) { bdist = d; break; } }
          }
          g.spawnEnemy('jefe', 0, 0, { dist: bdist });
          const e = g.enemies[0]; e.spMult = 0; e.hp = e.maxHp = 22000; e.hp = 1e9;
        }
        let acc = 0;
        for (let i = 0; i < T / dt; i++) {
          if (sc === 'horda') {
            acc += dt;
            while (acc >= 0.5) {
              acc -= 0.5;
              g.spawnEnemy('normal', [-1, 0, 1][Math.floor(Math.random() * 3)] * 12, 0, { dist: 0 });
              const e = g.enemies[g.enemies.length - 1]; e.hp = e.maxHp = 500;
            }
          }
          g.simulate(dt);
        }
        return { dps: t.dmgDealt / T, gold: t.goldEarned || 0, vault: t.vault || 0 };
      }, { hero, ups, sc });
    }
    const cost = await p.evaluate(({ hero, ups }) => import('/src/data/towers.js').then((m) => { const t = m.TOWERS[hero]; let c = t.cost; for (const P of ['A', 'B', 'C']) for (let i = 0; i < ups[P]; i++) c += t.paths[P].tiers[i].cost; return c; }), { hero, ups });
    out[key] = { hero, ups, cost, horda: res.horda.dps, jefe: res.jefe.dps, econ: res.horda.gold + res.horda.vault };
    console.log(key, cost, res.horda.dps.toFixed(1), res.jefe.dps.toFixed(1));
    fs.writeFileSync(OUTF, JSON.stringify(out, null, 1));
  }
}
console.log('errores', [...new Set(errors)].join(' | ') || 'ninguno');
await b.close();
