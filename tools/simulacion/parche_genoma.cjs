const fs = require('fs');
let s = fs.readFileSync('bot.js', 'utf8');
s = s.replace('function spendTree(stratName, verbose) {\n    const sv = M.STORE.load();\n    const bought = [];',
`function spendTree(stratName, wanted) {
    const sv = M.STORE.load();
    const bought = [];
    // lo que el jugador echó en falta en la última partida (mejoras que quería y estaban sin desbloquear): primero lo de menor nivel
    const wantList = Object.entries(wanted || {}).sort((x, y) => +x[0].slice(-1) - +y[0].slice(-1) || y[1] - x[1]).map((x) => x[0]);
    for (const id of wantList) {
      const m = id.split('_');
      for (let i = 1; i <= +id.slice(-1); i++) {
        const nid = m[0] + '_' + m[1][0] + i;
        if (sv.nodes[nid] || !M.TREE.NODES[nid]) continue;
        const why = M.TREE.whyNot(sv, nid);
        if (!why) { M.TREE.buy(sv, nid); bought.push(nid); } else if (why.startsWith('Te faltan')) break;
      }
    }`);
const gen = `
  // ---------------------------------------------------------------- genomas y búsqueda
  let seed = 12345;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function genomeOf(fam) {
    const F = STRATS[fam];
    const paths = {};
    const f = {};
    for (const h of F.heroes) {
      const letters = [];
      for (const st of PRIO[h]) if (!letters.includes(st[0])) letters.push(st[0]);
      for (const L of 'ABC') if (!letters.includes(L)) letters.push(L);
      paths[h] = letters;
      const t4 = PRIO[h].find((x) => x[1] === '4');
      f[h] = t4 ? t4[0] : letters[0];
    }
    return { tag: fam, heroes: F.heroes.slice(), copies: { ...F.copies }, paths, f, spread: 2, skillN: 5, tprio: {} };
  }
  function unlockedHeroes() {
    const sv = M.STORE.load();
    return Object.keys(M.TOWERS).filter((h) => M.TREE.towerUnlocked(sv, h));
  }
  function randomGenome(U, slots) {
    const k = Math.max(1, Math.min(slots, U.length));
    const n = Math.max(1, Math.min(k, 1 + Math.floor(rnd() * k)));
    const heroes = shuffle(U).slice(0, n);
    const paths = {};
    const f = {};
    const copies = {};
    const tprio = {};
    for (const h of Object.keys(M.TOWERS)) {
      paths[h] = shuffle(['A', 'B', 'C']);
      f[h] = pick(paths[h].slice(0, 2));
      copies[h] = 1 + Math.floor(rnd() * 4);
      tprio[h] = pick(['first', 'first', 'first', 'hp', 'armor']);
    }
    return { tag: 'azar', heroes, copies, paths, f, spread: Math.floor(rnd() * 4), skillN: pick([2, 4, 6, 9]), tprio };
  }
  function mutate(gen0, U, slots) {
    const gn = JSON.parse(JSON.stringify(gen0));
    gn.tag = gen0.tag.split('+')[0] + '+';
    for (const h of Object.keys(M.TOWERS)) { gn.paths[h] = gn.paths[h] || shuffle(['A', 'B', 'C']); gn.f[h] = gn.f[h] || gn.paths[h][0]; gn.copies[h] = gn.copies[h] || 2; }
    gn.tprio = gn.tprio || {};
    const nm = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < nm; i++) {
      const r = rnd();
      const h = pick(gn.heroes);
      if (r < 0.2) gn.copies[h] = Math.max(1, Math.min(5, gn.copies[h] + pick([-1, 1])));
      else if (r < 0.4) { const p = gn.paths[h]; const i1 = Math.floor(rnd() * 3); const i2 = Math.floor(rnd() * 3); [p[i1], p[i2]] = [p[i2], p[i1]]; gn.f[h] = pick(p.slice(0, 2)); }
      else if (r < 0.5) gn.f[h] = pick(gn.paths[h].slice(0, 2));
      else if (r < 0.6) gn.spread = Math.max(0, Math.min(4, gn.spread + pick([-1, 1])));
      else if (r < 0.68) gn.skillN = pick([2, 4, 6, 9]);
      else if (r < 0.78) gn.tprio[h] = pick(['first', 'hp', 'armor', 'last']);
      else if (r < 0.88) { const i1 = Math.floor(rnd() * gn.heroes.length); const i2 = Math.floor(rnd() * gn.heroes.length); [gn.heroes[i1], gn.heroes[i2]] = [gn.heroes[i2], gn.heroes[i1]]; }
      else if (r < 0.95) { const free = U.filter((x) => !gn.heroes.includes(x)); if (free.length && gn.heroes.length < slots) gn.heroes.push(pick(free)); }
      else if (gn.heroes.length > 1) gn.heroes.splice(gn.heroes.indexOf(h), 1);
    }
    return gn;
  }
  const scoreOf = (r) => (r.win ? 10000 - r.livesLost * 60 + r.supplies * 0.15 : r.wave * 100 + r.kills * 0.02 + r.lives * 2);
  async function evalGen(levelId, gen, reps) {
    const snap = snapshot();
    const out = [];
    for (let i = 0; i < reps; i++) {
      const r = await runLevel(levelId, gen);
      restore(snap);
      out.push(r);
    }
    const mean = (f) => out.reduce((a, r) => a + f(r), 0) / out.length;
    return { gen, runs: out.length, winRate: mean((r) => (r.win ? 1 : 0)), wave: mean((r) => r.wave), livesLost: mean((r) => r.livesLost), supplies: mean((r) => r.supplies), kills: mean((r) => r.kills), score: mean(scoreOf), sample: out[0], wanted: out[0].wanted };
  }
  // Busca la mejor forma de jugar un nivel con el árbol actual (como un jugador que va probando)
  async function search(levelId, budget, opts = {}) {
    const U = unlockedHeroes();
    const sv = M.STORE.load();
    const slots = M.TREE.maxSlots(sv);
    const fams = opts.fams || Object.keys(STRATS);
    const results = [];
    for (const fam of fams) results.push(await evalGen(levelId, genomeOf(fam), 1));
    const nRand = Math.round(budget * 0.4);
    for (let i = 0; i < nRand; i++) results.push(await evalGen(levelId, randomGenome(U, slots), 1));
    const nMut = budget - nRand;
    for (let i = 0; i < nMut; i++) {
      results.sort((x, y) => y.score - x.score);
      const base = results[Math.floor(Math.pow(rnd(), 2) * Math.min(4, results.length))];
      results.push(await evalGen(levelId, mutate(base.gen, U, slots), 1));
    }
    results.sort((x, y) => y.score - x.score);
    const top = results.slice(0, 3);
    const conf = [];
    for (const t of top) conf.push(await evalGen(levelId, t.gen, opts.reps || 3));
    conf.sort((x, y) => y.score - x.score);
    return { best: conf[0], conf, tried: results.length };
  }
`;
s = s.replace('  async function init() {', gen + '\n  async function init() {');
s = s.replace('window.BOT = { init, runLevel, spendTree,', 'window.BOT = { init, runLevel, search, evalGen, genomeOf, spendTree,');
fs.writeFileSync('bot.js', s);
console.log('parche aplicado', s.includes('genomeOf'));
