// Carrera completa: nivel 1 -> 20. Antes de cada intento el jugador "aprende" (búsqueda de la mejor forma de jugar con lo que
// tiene desbloqueado), gasta las monedas en el árbol (primero lo que echó en falta) y juega. Si pierde, es una muerte.
// Reanudable: guarda el estado en out/estado_<fam>.json y el informe en out/carrera_<fam>.json.
// Uso: node carrera.mjs <familia> [maxMuertes] [presupuesto] [--resume]
import { launch, newGamePage } from './lib.mjs';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
const fam = process.argv[2] || 'equilibrado';
const maxDeaths = +(process.argv[3] || 12);
const budget = +(process.argv[4] || 28);
const resume = process.argv.includes('--resume');
mkdirSync('out', { recursive: true });
const repFile = `out/carrera_${fam}.json`;
const stFile = `out/estado_${fam}.json`;
let report = { fam, budget, levels: [] };
let startLevel = 1;
let snap = null;
if (resume && existsSync(stFile)) {
  const st = JSON.parse(readFileSync(stFile, 'utf8'));
  startLevel = st.level;
  snap = st.snap;
  if (existsSync(repFile)) {
    report = JSON.parse(readFileSync(repFile, 'utf8'));
    report.levels = report.levels.filter((l) => l.level < startLevel);
  }
}
let b = null;
let p = null;
async function boot() {
  if (b) { try { await b.close(); } catch (e) { /* ya cerrado */ } }
  b = await launch();
  p = await newGamePage(b, snap);
}
await boot();
let wanted = {};
const t0 = Date.now();
const brief = (c) => ({ tag: c.gen.tag, heroes: c.gen.heroes, copies: c.gen.copies, paths: c.gen.paths, f: c.gen.f, spread: c.gen.spread, skillN: c.gen.skillN, tprio: c.gen.tprio, winRate: c.winRate, wave: c.wave, livesLost: c.livesLost, supplies: c.supplies, score: c.score, heroesEnd: c.sample.heroes });
for (let L = startLevel; L <= 20; L++) {
  const lv = { level: L, deaths: 0, attempts: [], cleared: false };
  let fails = 0;
  for (let a = 0; a < maxDeaths + 1; ) {
    try {
      const sp = await p.evaluate((s, w) => BOT.spendTree(s, w), fam, wanted);
      const pre = await p.evaluate(() => BOT.snapshot());
      const st = await p.evaluate(() => BOT.state());
      const se = await p.evaluate((L, n) => BOT.search(L, n), L, budget);
      const r = await p.evaluate((L, g) => BOT.runLevel(L, g), L, se.best.gen);
      const after = await p.evaluate(() => BOT.state());
      wanted = {};
      for (const c of se.conf) for (const [k, v] of Object.entries(c.wanted || {})) wanted[k] = (wanted[k] || 0) + v;
      lv.attempts.push({ bought: sp.bought, before: st, pre, win: r.win, wave: r.wave, of: r.of, lives: r.lives, maxLives: r.maxLives, supplies: r.supplies, invested: r.invested, kills: r.kills, coins: r.coins, time: r.time, heroes: r.heroes, team: r.team, log: r.log, leaks: r.leaks, search: se.conf.map(brief), after });
      const mins = ((Date.now() - t0) / 60000).toFixed(1);
      console.log(`[${fam} ${mins}min] N${L} intento ${a + 1}: ${r.win ? 'VICTORIA' : 'derrota'} ola ${r.wave}/${r.of} vidas ${r.lives}/${r.maxLives} sobra ${r.supplies} +${r.coins}mon equipo ${r.team.join(',')} (busq: win ${se.best.winRate.toFixed(2)} ${se.best.gen.tag})`);
      // guardado intermedio (también tras derrotas): estado actual del jugador
      snap = await p.evaluate(() => BOT.snapshot());
      writeFileSync(stFile, JSON.stringify({ level: L, snap }));
      writeFileSync(repFile, JSON.stringify({ ...report, levels: [...report.levels, lv] }));
      a++;
      if (r.win) { lv.cleared = true; break; }
      lv.deaths++;
    } catch (e) {
      // navegador caído: se relanza con el último estado guardado y se repite el intento
      console.log(`[${fam}] fallo (${String(e.message).slice(0, 80)}), reiniciando navegador`);
      if (++fails > 6) throw e;
      await boot();
    }
  }
  report.levels.push(lv);
  writeFileSync(repFile, JSON.stringify(report));
  writeFileSync(stFile, JSON.stringify({ level: L + 1, snap }));
  if (!lv.cleared) { console.log(`[${fam}] ATASCADO en el nivel ${L}`); break; }
  await boot(); // navegador limpio entre niveles (evita acumular memoria)
}
console.log('errores', p.errors.slice(0, 5));
await b.close();
