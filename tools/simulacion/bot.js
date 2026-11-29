// Bot jugador (se inyecta en la página del juego). Juega como una persona: coloca héroes donde más camino cubren,
// compra mejoras en un orden razonable, usa las habilidades activas y llama a la siguiente oleada al limpiar el mapa.
// Expone window.BOT con: init(), strategies, runLevel(levelId, stratName, opts), spendTree(stratName), snapshot()/restore().
(() => {
  // Vite añade ?t=... a los módulos del juego: hay que importar la MISMA dirección para compartir el estado
  const urlFor = (p) => {
    const hits = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.includes(p));
    return hits.find((n) => n.includes('?t=')) || hits[0] || p;
  };

  // Orden de mejoras que prefiere cada héroe (tramo = camino + nivel). Es la "forma de jugar" de cada héroe.
  const PRIO = {
    barbaro: ['B1', 'B2', 'A1', 'A2', 'C1', 'A3', 'B3', 'B4'],
    elfo: ['B1', 'B2', 'A1', 'C1', 'B3', 'A2', 'A3', 'B4'],
    mago: ['B1', 'B2', 'A1', 'A2', 'C1', 'C2', 'B3', 'A3', 'B4'],
    alquimista: ['C1', 'B1', 'C2', 'C3', 'A1', 'B2', 'B3', 'C4'],
    lancero: ['A1', 'B1', 'A2', 'B2', 'C1', 'A3', 'B3', 'B4'],
    monje: ['A1', 'A2', 'A3', 'A4'],
    ingeniero: ['B1', 'B2', 'A1', 'B3', 'B4'],
    asedio: ['A1', 'C1', 'A2', 'C2', 'A3', 'C3', 'C4'],
    midas: ['A1', 'B1', 'C1', 'C2'],
    nigromante: ['A1', 'A2', 'A3', 'C1', 'C2', 'C3', 'B4'],
    druida: ['B1', 'B2', 'A1', 'A2', 'C1', 'C2', 'B3', 'A3', 'B4'],
  };
  // Estrategias: heroes = orden en que se desbloquean; copies = cuántos de cada uno se construyen
  const STRATS = {
    equilibrado: { heroes: ['barbaro', 'elfo', 'mago', 'lancero', 'ingeniero', 'druida'], copies: { barbaro: 2, elfo: 2, mago: 2, lancero: 2, ingeniero: 1, druida: 1 } },
    arqueros: { heroes: ['elfo', 'mago', 'barbaro', 'lancero', 'druida', 'ingeniero'], copies: { elfo: 4, mago: 2, barbaro: 1, lancero: 2, druida: 2, ingeniero: 1 } },
    magos: { heroes: ['mago', 'elfo', 'barbaro', 'druida', 'lancero', 'ingeniero'], copies: { mago: 4, elfo: 2, barbaro: 1, druida: 2, lancero: 1, ingeniero: 1 } },
    cuerpo: { heroes: ['barbaro', 'mago', 'elfo', 'ingeniero', 'asedio', 'lancero'], copies: { barbaro: 4, mago: 2, elfo: 1, ingeniero: 1, asedio: 1, lancero: 1 } },
  };

  let M = {}; // módulos del juego
  const G = () => __game.scene.getScene('Game');
  const dist = (a, b, c, d) => Math.hypot(a - c, b - d);

  // ---------------------------------------------------------------- colocación
  function routeSamples(g) {
    const out = [];
    const nr = g.routes.length;
    for (const R of g.routes) {
      for (let i = 0; i < R.pts.length - 1; i++) {
        const a = R.pts[i];
        const b = R.pts[i + 1];
        const l = Math.hypot(b.x - a.x, b.y - a.y);
        for (let s = 0; s < l; s += 16) out.push({ x: a.x + ((b.x - a.x) * s) / l, y: a.y + ((b.y - a.y) * s) / l, w: 1 / nr });
      }
    }
    return out;
  }
  function rangeOf(g, type) {
    try {
      const t = { type, ups: { A: 0, B: 0, C: 0 }, blood: 0, x: 0, y: 0, cd: 0, charge: 0, shots: 0, throws: 0, volley: 0 };
      const r = g.stats(t).range;
      if (r > 0) return r;
    } catch (e) { /* sigue */ }
    return { barbaro: 95, elfo: 212, mago: 115, alquimista: 161 }[type] || 130;
  }
  function pickSpot(g, type) {
    const samples = g._samples || (g._samples = routeSamples(g));
    const R = rangeOf(g, type) * (['elfo', 'asedio', 'lancero'].includes(type) ? 0.95 : 0.9);
    const support = ['monje', 'midas'].includes(type);
    let best = null;
    for (let x = 40; x < g.WW - 30; x += 16) {
      for (let y = 40; y < g.worldBottom - 30; y += 16) {
        if (!g.canPlaceAt(x, y)) continue;
        let sc = 0;
        for (const s of samples) {
          const d = dist(x, y, s.x, s.y);
          if (d <= R) {
            let cover = 0;
            for (const t of g.towers) if (dist(t.x, t.y, s.x, s.y) <= (t.R || 120)) cover++;
            sc += s.w / (1 + 0.45 * cover);
          }
        }
        if (support) {
          const near = g.towers.filter((t) => !['monje', 'midas'].includes(t.type) && dist(t.x, t.y, x, y) <= 130).length;
          sc = near * 40 + sc * 0.05;
        }
        // al principio del camino hay menos tiempo para reaccionar; se prefieren las zonas con curvas (ya puntúan más)
        if (!best || sc > best.sc) best = { x, y, sc };
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- orden de compra en partida
  // Genoma = una "forma de jugar": héroes (en orden), copias, caminos preferidos de cada héroe, ritmo, prioridad de objetivo
  function stepsFor(paths, f) {
    const [p1, p2, p3] = paths;
    const raw = [p1 + 1, p1 + 2, p2 + 1, p2 + 2, p3 + 1, p1 + 3, p2 + 3, p3 + 2, f + 4];
    return raw;
  }
  function buildOrder(gen, team) {
    const order = [];
    const list = gen.heroes.filter((h) => team.includes(h));
    const inst = [];
    for (const h of list) for (let k = 1; k <= (gen.copies[h] || 1); k++) inst.push({ type: h, k, steps: stepsFor(gen.paths[h] || ['B', 'A', 'C'], (gen.f && gen.f[h]) || (gen.paths[h] || ['B'])[0]) });
    list.forEach((h) => order.push('P:' + h + '#1'));
    const spread = gen.spread == null ? 2 : gen.spread;
    for (let round = 0; round < 14; round++) {
      for (const ins of inst) {
        const delay = (ins.k - 1) * spread;
        if (round === delay && ins.k > 1) order.push('P:' + ins.type + '#' + ins.k);
        const si = round - delay;
        if (si >= 0 && si < ins.steps.length) order.push('U:' + ins.type + '#' + ins.k + ':' + ins.steps[si]);
      }
    }
    return order;
  }

  function parseStep(s) {
    const [kind, who, up] = s.split(':');
    const [type, k] = who.split('#');
    return { kind, type, k: +k, up };
  }
  function instances(g, type) {
    return g.towers.filter((t) => t.type === type);
  }

  // intenta ejecutar un paso: 'done' (hecho o imposible, pasar al siguiente), 'wait' (falta dinero), 'ok' (comprado)
  function doStep(g, step) {
    const p = parseStep(step);
    if (p.kind === 'P') {
      if (instances(g, p.type).length >= p.k) return 'done';
      const free = (g.freeHeroes[p.type] || 0) > 0;
      if (!M.TREE.towerUnlocked(g.sv, p.type)) return 'done';
      if (!free && g.supplies < M.TOWERS[p.type].cost) return 'wait';
      const spot = pickSpot(g, p.type);
      if (!spot) return 'done';
      if (!g.placeAt(p.type, spot.x, spot.y, free)) return 'done';
      const t = g.towers[g.towers.length - 1];
      t.R = rangeOf(g, p.type);
      if (g._tprio && g._tprio[p.type]) t.prio = g._tprio[p.type];
      return 'ok';
    }
    // mejora
    const ins = instances(g, p.type)[p.k - 1];
    if (!ins) return 'done'; // su paso de construcción ya pasó y no se pudo (héroe bloqueado o sin sitio)
    const P = p.up[0];
    const tier = +p.up[1];
    if (ins.ups[P] >= tier) return 'done';
    if (ins.ups[P] < tier - 1) return 'done'; // un paso anterior de este camino no se pudo comprar
    const st = g.upgradeState(ins, P);
    if (st.state === 'tree') { const id = M.TOWERS[p.type].short + '_' + P + tier; g._wanted[id] = (g._wanted[id] || 0) + 1; }
    if (st.state !== 'ok') return 'done'; // sin desbloquear en el árbol, o bloqueada por las reglas del nivel 3/4
    const cost = g.upgCost(ins, st.upg, st.tier);
    if (g.supplies < cost) return 'wait';
    g.buyUpgrade(ins, P);
    ins.R = rangeOf(g, p.type);
    return 'ok';
  }

  // cuando se acaba el orden: seguir gastando en lo más barato disponible (o en más héroes)
  function fallbackSpend(g, team, gen) {
    let bought = false;
    for (let guard = 0; guard < 6; guard++) {
      let best = null;
      for (const t of g.towers) {
        for (const P of ['A', 'B', 'C']) {
          const st = g.upgradeState(t, P);
          if (st.state !== 'ok') continue;
          const c = g.upgCost(t, st.upg, st.tier);
          if (c <= g.supplies && (!best || c < best.c)) best = { t, P, c };
        }
      }
      if (best) {
        g.buyUpgrade(best.t, best.P);
        bought = true;
        continue;
      }
      // más héroes del primer tipo (hasta 14 en total)
      if (g.towers.length < 14) {
        const h = gen.heroes.filter((x) => team.includes(x))[0];
        const cost = M.TOWERS[h].cost;
        if (g.supplies >= cost * 1.5) {
          const spot = pickSpot(g, h);
          if (spot && g.placeAt(h, spot.x, spot.y)) {
            g.towers[g.towers.length - 1].R = rangeOf(g, h);
            bought = true;
            continue;
          }
        }
      }
      break;
    }
    return bought;
  }

  function useSkills(g, thr) {
    const live = g.enemies.filter((e) => !e.dead);
    if (!live.length) return;
    const boss = live.some((e) => e.def.boss || e.def.mini);
    for (const t of g.towers) {
      if (!g.skillReady(t)) continue;
      // se usa con una horda a la vista (o un jefe)
      const n = live.filter((e) => e.dist > 40).length;
      if (n >= thr || boss) g.useSkill(t);
    }
  }

  // ---------------------------------------------------------------- partida completa
  function silence(g) {
    g.uiFloat = () => {};
    g.floatText = () => {};
    g.critText = () => {};
    g.addRing = () => {};
    g.notice = () => {};
    g.draw = () => {};
    g.refreshUi = () => {};
    g.speed = 0; // el bucle normal del juego no simula: lo hace el bot
    g.autoplay = false;
  }

  async function runLevel(levelId, gen, opts = {}) {
    const sv = M.STORE.load();
    // equipo: los héroes de la estrategia ya desbloqueados, hasta los espacios disponibles
    const max = M.TREE.maxSlots(sv);
    const team = gen.heroes.filter((h) => M.TREE.towerUnlocked(sv, h)).slice(0, max);
    sv.team = team;
    const cur = __game.scene.getScenes(true)[0];
    if (cur) __game.scene.stop(cur.scene.key);
    __game.scene.start('Game', { level: levelId, infernal: !!opts.infernal });
    await new Promise((r) => setTimeout(r, 400));
    const g = G();
    silence(g);
    if (g.tut) g.tut = { step: 'done', doneAt: 0 }; // tutorial: se mantiene su rebaja del Bárbaro pero sin bloqueos
    g.run.ingotRolled = true;
    g._samples = null;
    const leaks = {};
    const origLeak = g.leak.bind(g);
    g.leak = (e) => { const k = g.waveNo + ":" + e.type; leaks[k] = (leaks[k] || 0) + 1; origLeak(e); };
    g._wanted = {};
    if (gen.tprio) g._tprio = gen.tprio;
    const order = buildOrder(gen, g.team.length ? g.team : team);
    let oi = 0;
    const startSup = g.supplies;
    let tick = 0;
    const DT = 1 / 20;
    const maxSteps = 60 * 20 * 40; // 40 min de juego como mucho
    let lowLives = g.lives;
    const log = [];
    for (let step = 0; step < maxSteps && !g.ended; step++) {
      // decisiones cada 0,5 s
      if (step % 10 === 0) {
        while (oi < order.length) {
          const r = doStep(g, order[oi]);
          if (r === 'wait') break;
          oi++;
        }
        if (oi >= order.length) fallbackSpend(g, team, gen);
        useSkills(g, gen.skillN || 5);
        // Midas: recaudar
        for (const t of g.towers) if (t.type === 'midas' && t.vault > 0 && !g.waveRunning) g.ntCollect(t);
      }
      g.simulate(DT);
      if (g.ended) break;
      // llamar a la siguiente oleada en cuanto el mapa está limpio (tras gastar)
      if (!g.waveRunning && !g.queue.length && !g.enemies.length && g.waveNo < g.level.waveCount && g.waveCooldown() <= 0) {
        // último intento de comprar antes de llamar a la oleada
        while (oi < order.length) {
          const r = doStep(g, order[oi]);
          if (r === 'wait') break;
          oi++;
        }
        if (oi >= order.length) fallbackSpend(g, team, gen);
        log.push([g.waveNo, Math.round(g.supplies), g.lives, g.towers.length]);
        g.startWave(true);
      }
      lowLives = Math.min(lowLives, g.lives);
      if (step % 2000 === 1999) await new Promise((r) => setTimeout(r, 0));
    }
    // si se acabó el bucle sin terminar (no debería), se considera derrota
    const win = g.ended && g.lives > 0 && g.waveNo >= g.level.waveCount;
    const invested = g.towers.reduce((a, t) => a + t.invested, 0);
    const res = {
      level: levelId,
      gen,
      wanted: g._wanted,
      win,
      wave: g.waveNo,
      of: g.level.waveCount,
      lives: g.lives,
      maxLives: g.maxLives,
      livesLost: g.maxLives - g.lives,
      supplies: Math.round(g.supplies),
      invested: Math.round(invested),
      startSup: Math.round(startSup),
      kills: g.run.kills,
      coins: g.run.coins,
      time: Math.round(g.now),
      heroes: g.towers.map((t) => `${t.type}${t.ups.A}${t.ups.B}${t.ups.C}`),
      team,
      log,
      leaks,
      stakesLeft: g.stakes,
    };
    return res;
  }

  // ---------------------------------------------------------------- árbol
  // Orden de compra del árbol para una estrategia
  function treeOrder(stratName) {
    const S = STRATS[stratName];
    const TOWERS = M.TOWERS;
    const nodeOf = (h, step) => `${TOWERS[h].short}_${step}`;
    const tiers = (heroes, lo, hi) => {
      const out = [];
      for (const h of heroes) for (const s of PRIO[h]) if (+s[1] >= lo && +s[1] <= hi) out.push(nodeOf(h, s));
      return out;
    };
    // nodos de nivel 4 que hacen falta para desbloquear héroes nuevos
    const GATE = { lancero: 'elf_A4', ingeniero: 'bar_C4', asedio: 'bar_A4', nigromante: 'mag_C4', druida: 'mag_A4', monje: 'alq_C4' };
    const core = S.heroes.slice(0, 3);
    const later = S.heroes.slice(3);
    const chain = (node) => { const m = node.split('_'); return [1, 2, 3, 4].map((i) => m[0] + '_' + m[1][0] + i); }; // m = ['bar', 'C4'] // nodo de nivel 4 + los anteriores de su camino
    const order = ['root', 'rich_1', 'wall_1'];
    for (const h of core) order.push('char_' + TOWERS[h].short);
    order.push(...tiers(core, 1, 1), 'wall_2', ...tiers(core, 2, 2), 'rich_2', 'excess_1', 'wall_3', ...tiers(core, 3, 3));
    order.push('excess_2', 'auto_skills', 'stakes_1', ...tiers(core, 4, 4), 'wall_4', 'stakes_2');
    for (const h of later) {
      if (GATE[h]) order.push(...chain(GATE[h]));
      order.push('char_' + TOWERS[h].short, ...tiers([h], 1, 2));
    }
    order.push('excess_3', 'stakes_3', 'slot_4', 'excess_4', 'stakes_4', 'slot_5', 'slot_6');
    for (const h of later) order.push(...tiers([h], 3, 4));
    // al final se compra todo lo demás, de lo más barato a lo más caro
    const rest = Object.keys(M.TREE.NODES).filter((id) => !order.includes(id)).sort((x, y) => M.TREE.NODES[x].cost - M.TREE.NODES[y].cost);
    order.push(...rest);
    return order;
  }

  function spendTree(stratName, wanted) {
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
    }
    // héroes nuevos y otras compras en cerebros/lingotes: no bloquean
    const order = treeOrder(stratName);
    let progress = true;
    let guard = 0;
    while (progress && guard++ < 400) {
      progress = false;
      for (const id of order) {
        if (!M.TREE.NODES[id] || sv.nodes[id]) continue;
        const why = M.TREE.whyNot(sv, id);
        if (!why) {
          if (M.TREE.buy(sv, id)) {
            bought.push(id);
            progress = true;
          }
          continue;
        }
        const n = M.TREE.NODES[id];
        if (why.startsWith('Te faltan') && n.cur === 'coins') break; // se ahorra para este: no se adelantan otros (salvo los de otra moneda)
        // faltan cerebros/lingotes o requisitos: se sigue con el siguiente
      }
    }
    // cerebros/lingotes sobrantes: reinforcements y héroes que ya estén en el orden
    for (const id of ['reinf_1', 'reinf_2']) if (M.TREE.NODES[id] && !sv.nodes[id] && !M.TREE.whyNot(sv, id)) { M.TREE.buy(sv, id); bought.push(id); }
    M.STORE.save();
    return { bought, coins: sv.coins, brains: sv.brains, ingots: sv.ingots };
  }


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

  async function init() {
    const [T, TR, ST, LV] = await Promise.all([import(urlFor('/src/data/towers.js')), import(urlFor('/src/data/tree.js')), import(urlFor('/src/storage.js')), import(urlFor('/src/data/levels.js'))]);
    M = { TOWERS: T.TOWERS, TREE: TR, STORE: ST, LEVELS: LV.LEVELS };
    return true;
  }
  const snapshot = () => JSON.stringify(M.STORE.load());
  const restore = (s) => {
    const sv = M.STORE.load();
    for (const k of Object.keys(sv)) delete sv[k];
    Object.assign(sv, JSON.parse(s));
    M.STORE.save();
  };
  const state = () => {
    const sv = M.STORE.load();
    return { coins: sv.coins, brains: sv.brains, ingots: sv.ingots, nodes: Object.keys(sv.nodes).length, cleared: Object.keys(sv.cleared).length };
  };
  window.BOT = { init, runLevel, search, evalGen, genomeOf, spendTree, snapshot, restore, state, STRATS, treeOrder, get M() { return M; } };
})();
