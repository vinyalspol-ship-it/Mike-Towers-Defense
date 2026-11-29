// Árbol de mejoras permanente, dibujado como una constelación que sale del nodo central.
// - Nodo central (root): desbloquea todas las ramas.
// - Economía: Víveres (60 monedas) -> Víveres 2 -> Mercader. De Mercader cuelga Gemas (1 cerebro) y se desbloquea el Rey Midas.
//   Las monedas ya no caen durante la partida: se dan al final, en proporción a los zombis abatidos (COINS_PER_KILL).
// - Murallas: +5 vidas del castillo cada una (se empieza con 10).
// - Personajes: Bárbaro y Elfo vienen desbloqueados; Alquimista y Mago se pagan.
//   De cada personaje salen sus 3 caminos (A, B, C), y cada camino tiene 4 nodos (nivel 1..4) que se compran EN ORDEN.
// Cada nodo: { name, desc, cost, cur, req:[ids], parent:id (para la línea), icon, x, y, kind, color }
import { TOWERS, TOWER_ORDER, PATH_KEYS } from './towers.js';
import { TREE_BLURB } from './blurbs.js';
import { iconKeyFor } from '../upgradeIcons.js';

export const NODES = {};
const rad = (d) => (d * Math.PI) / 180;
const at = (from, ang, dist) => ({ x: from.x + Math.cos(rad(ang)) * dist, y: from.y + Math.sin(rad(ang)) * dist });
const zig = (p, ang, i, amount = 16) => at(p, ang + 90, i % 2 ? amount : -amount); // pequeño zigzag de constelación

function add(id, node, pos) {
  NODES[id] = { cur: 'coins', req: [], kind: 'node', ...node, x: Math.round(pos.x), y: Math.round(pos.y) };
}

// ---- Nodo central
add('root', { name: 'Cuartel de Evelmore', desc: 'Primera mejora: desbloquea todas las ramas del árbol.', cost: 5, icon: '⭐', kind: 'root', color: 0xffd23f }, { x: 0, y: 0 });

// ---- Economía (hacia la izquierda): Víveres -> Víveres 2 -> Mercader. De Víveres 2 salen también Gemas y Excedente.
// Monedas por zombi abatido, que se dan al final de cada partida (ya no hay mejoras de botín)
export const COINS_PER_KILL = 0.6;
const RICH = [
  ['rich_1', 'Víveres', '+40 suministros al empezar cada nivel. Cuesta 60 monedas.', 60],
  ['rich_2', 'Víveres 2', 'Empiezas cada nivel con +60 suministros (en total; sustituye a Víveres). Cuesta 80 monedas.', 80],
  ['rich_3', 'Mercader', 'Vender un héroe devuelve el 85%. Desbloquea el Rey Midas.', 100],
];
RICH.forEach(([id, name, desc, cost, cur], i) => {
  const base = at({ x: 0, y: 0 }, 180, 150 + i * 115);
  add(id, { name, desc, cost, cur: cur || 'coins', icon: '🏗', req: [i ? RICH[i - 1][0] : 'root'], parent: i ? RICH[i - 1][0] : 'root', color: 0xe59866 }, zig(base, 180, i));
});

const GEMS = [
  ['br_gems', '💎 Gemas', 'Rama extra: algunos zombis cuentan como varios al repartir las monedas del final de la partida. Cuesta 40 monedas.', 40],
  ['gem_ruby', 'Rubí', 'Rubí: el 10% de los zombis cuentan como 2 al repartir las monedas finales.', 80],
  ['gem_emerald', 'Esmeralda', 'Esmeralda: el 5% de los zombis cuentan como 3.', 160],
  ['gem_diamond', 'Diamante', 'Diamante: el 2% de los zombis cuentan como 6.', 320],
  ['gem_double', 'Fortuna doble', 'Duplica la tasa de todas las gemas.', 640],
];
const gemStart = NODES.rich_2;
GEMS.forEach(([id, name, desc, cost, cur], i) => {
  const base = at(gemStart, 235, 125 * (i + 1));
  add(id, { name, desc, cost, cur: cur || 'coins', icon: '💎', req: [i ? GEMS[i - 1][0] : 'rich_2'], parent: i ? GEMS[i - 1][0] : 'rich_2', color: 0x5dade2 }, zig(base, 235, i));
});

// ---- Murallas: +5 vidas del castillo cada una (se empieza con 10)
const WALL_ANGLE = -130;
const WALLS = [
  ['wall_1', '🛡 Empalizada', '+5 vidas del castillo al empezar cada nivel.', 25],
  ['wall_2', 'Muralla de madera', '+5 vidas del castillo.', 55],
  ['wall_3', 'Muralla de piedra', '+5 vidas del castillo.', 100],
  ['wall_4', 'Fortaleza', '+5 vidas del castillo.', 170],
];
WALLS.forEach(([id, name, desc, cost], i) => {
  const base = at({ x: 0, y: 0 }, WALL_ANGLE, 150 + i * 115);
  add(id, { name, desc, cost, icon: '🛡', req: [i ? WALLS[i - 1][0] : 'root'], parent: i ? WALLS[i - 1][0] : 'root', color: 0x95a5a6 }, zig(base, WALL_ANGLE, i));
});
export const START_LIVES = 10;

// ---- Personajes y sus 3 caminos
const CHAR_ANGLE = { barbaro: -90, elfo: -30, alquimista: 30, mago: 90 };
// Bárbaro y Elfo gratis; el Alquimista cuesta 500 monedas; el resto cuestan cerebros (1 cerebro por nivel superado por primera vez)
const CHAR_COST = { barbaro: 0, elfo: 0, alquimista: 500, mago: 1, lancero: 1, monje: 1, ingeniero: 1, asedio: 1, midas: 2, nigromante: 2, druida: 2 };
// Nodo que hay que tener antes de poder desbloquear la defensa (las que no aparecen cuelgan del nodo central)
const GATE = { lancero: ['elf_A4', 'elf_B4', 'elf_C4'], ingeniero: 'bar_C4', asedio: 'bar_A4', nigromante: 'mag_C4', druida: 'mag_A4', monje: 'alq_C4', midas: 'rich_3' };
const BEND = 9; // grados que se curva cada nivel hacia dentro (evita que se solapen los últimos nodos)
const TIER_COST = [8, 20, 45, 80];
const TIER1_COST = { barbaro: 6, elfo: 8, alquimista: 8, mago: 10, lancero: 10, monje: 12, ingeniero: 9, asedio: 13, midas: 16, nigromante: 15, druida: 12 }; // nivel 1
const COST_MULT = { barbaro: 1, elfo: 1.2, alquimista: 1.4, mago: 1.6, lancero: 1.5, monje: 1.6, ingeniero: 1.4, asedio: 1.8, midas: 2.0, nigromante: 2.0, druida: 1.7 };
const BASIC4 = ['barbaro', 'elfo', 'alquimista', 'mago'];
const RULE = { 3: ' (en partida, solo 2 de los 3 caminos llegan al nivel 3)', 4: ' (en partida, solo UNO de los 3 caminos llega al nivel 4)' };

// Posiciones de los 12 nodos de una defensa: pos[pi][n]
function layout(charPos, ang, spread, d0, step, bend) {
  return PATH_KEYS.map((P, pi) => {
    const pang = ang + (pi - 1) * spread;
    return [0, 1, 2, 3].map((n) => zig(at(charPos, pang + (1 - pi) * bend * n, d0 + step * n), pang, n, 12));
  });
}

for (const id of TOWER_ORDER) {
  const t = TOWERS[id];
  let ang = CHAR_ANGLE[id];
  let charPos;
  let pos;
  if (ang !== undefined) {
    charPos = at({ x: 0, y: 0 }, ang, 215);
    pos = layout(charPos, ang, 42, 140, 105, BEND);
  } else {
    // defensas nuevas: se busca un hueco libre donde su constelación no toque a ninguna otra.
    // Si tienen nodo de desbloqueo (GATE), se coloca lo más cerca posible de él, hacia fuera.
    const others = Object.values(NODES);
    const test = (cp, a) => {
      const ps = layout(cp, a, 40, 130, 95, 7);
      const pts = [cp, ...ps.flat()];
      const ok =
        pts.every((p) => others.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= 90)) &&
        pts.every((p, i) => pts.every((q, j) => i >= j || Math.hypot(p.x - q.x, p.y - q.y) >= 70));
      return ok ? { a, cp, ps } : null;
    };
    let best = null;
    if (GATE[id]) {
      const gp = NODES[Array.isArray(GATE[id]) ? GATE[id][0] : GATE[id]];
      const out = (Math.atan2(gp.y, gp.x) * 180) / Math.PI;
      gsearch: for (let R = 110; R <= 520; R += 20) {
        for (const dl of [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 130, -130, 160, 180]) {
          best = test(at(gp, out + dl, R), out + dl);
          if (best) break gsearch;
        }
      }
    }
    if (!best) {
      search: for (let R = 800; R <= 2200; R += 40) {
        for (let k = 0; k < 72; k++) {
          const a = -180 + k * 5;
          best = test(at({ x: 0, y: 0 }, a, R), a);
          if (best) break search;
        }
      }
    }
    ang = best.a;
    charPos = best.cp;
    pos = best.ps;
  }
  const charId = 'char_' + t.short;
  // línea de unión: con el nodo más cercano (para las defensas nuevas, que están lejos del centro)
  let parent = 'root';
  if (GATE[id]) parent = Array.isArray(GATE[id]) ? GATE[id][0] : GATE[id];
  else if (CHAR_ANGLE[id] === undefined) {
    let bd = 1e9;
    for (const [nid, n] of Object.entries(NODES)) {
      const d = Math.hypot(n.x - charPos.x, n.y - charPos.y);
      if (d < bd) {
        bd = d;
        parent = nid;
      }
    }
  }
  add(charId, {
    name: t.name,
    desc: TREE_BLURB[id] || t.desc,
    cost: CHAR_COST[id],
    cur: CHAR_COST[id] && id !== 'alquimista' ? 'brains' : 'coins',
    icon: t.emoji,
    kind: 'char',
    req: GATE[id] && !Array.isArray(GATE[id]) ? ['root', GATE[id]] : ['root'],
    reqAny: Array.isArray(GATE[id]) ? GATE[id] : undefined, // basta con tener UNO de estos nodos
    parent,
    color: t.color,
    tower: id,
  }, charPos);

  PATH_KEYS.forEach((P, pi) => {
    const path = t.paths[P];
    path.tiers.forEach((upg, n) => {
      const prev = n === 0 ? charId : `${t.short}_${P}${n}`;
      add(`${t.short}_${P}${n + 1}`, {
        name: upg.name,
        desc: `${t.name} · camino ${P} (${path.name}) · nivel ${n + 1}: ${upg.name}. ${upg.desc}.`,
        // los héroes que no son los 4 básicos cuestan más oro en sus mejoras permanentes (x4,5, rebajado un 30%: x3,15)
        cost: Math.round((n === 0 ? TIER1_COST[id] : TIER_COST[n] * COST_MULT[id]) * (BASIC4.includes(id) ? 1 : 4.5 * 0.7)),
        icon: String(n + 1),
        img: iconKeyFor(upg.name, upg.desc), // icono de la mejora
        kind: n === 3 ? 'big' : 'path',
        req: n === 0 ? [charId, 'root'] : [prev],
        parent: prev,
        color: t.color,
        tower: id,
        path: P,
        tier: n + 1,
      }, pos[pi][n]);
    });
  });
}
// ---- Lanzamiento automático (1 cerebro) y, colgando de él en línea, los espacios de equipo extra: se empieza con
// 3 defensas distintas por batalla y se pueden desbloquear 3 más (1, 2 y 3 cerebros).
// La cadena Centro -> Auto -> Espacio 4 -> 5 -> 6 sale por el rayo más despejado del árbol, con 150 px entre nodos.
export const BASE_SLOTS = 3;
function bestChainAngle(n, r0, step) {
  const others = Object.values(NODES);
  let best = null;
  for (let a = 0; a < 360; a += 3) {
    const pts = Array.from({ length: n }, (_, k) => at({ x: 0, y: 0 }, a, r0 + step * k));
    let clear = 1e9;
    for (const p of pts) for (const o of others) clear = Math.min(clear, Math.hypot(p.x - o.x, p.y - o.y));
    // los tramos de la cadena tampoco pueden rozar otros nodos, y ninguna línea existente puede cruzar los nodos o sus etiquetas
    for (let s = 0; s <= 1; s += 0.02) {
      const q = at({ x: 0, y: 0 }, a, r0 + step * (n - 1) * s);
      for (const o of others) clear = Math.min(clear, Math.hypot(q.x - o.x, q.y - o.y) + 35);
    }
    const crossed = pts.some((p) =>
      others.some((o) => {
        const q = o.parent && NODES[o.parent];
        if (!q) return false;
        for (let s = 0; s <= 1; s += 0.05) {
          const lx = o.x + (q.x - o.x) * s;
          const ly = o.y + (q.y - o.y) * s;
          if (lx > p.x - 75 && lx < p.x + 75 && ly > p.y - 36 && ly < p.y + 64) return true;
        }
        return false;
      })
    );
    if (crossed || clear < 105) continue;
    if (!best || clear > best.clear) best = { a, clear };
  }
  return best ? best.a : 0;
}
const CHAIN = [
  ['auto_skills', 'Lanzamiento automático', 'Cuesta 50 monedas. Aparece un botón AUTO en la partida: las habilidades activas se lanzan solas en cuanto están listas y hay zombis en el mapa.', 50, '⚡', 0xaf7ac5, 'coins'],
  // espacio 4: 1 cerebro · espacio 5: 1000 de oro · espacio 6: 2 cerebros
  ...[[400, 'coins'], [1000, 'coins'], [2, 'brains']].map(([cost, cur], i) => [
    'slot_' + (i + 4),
    `Equipo: espacio ${i + 4}`,
    `Cuesta ${cost} ${cur === 'brains' ? (cost > 1 ? 'cerebros' : 'cerebro') : 'monedas'}. Podrás llevar ${i + 4} héroes distintos a cada batalla (se eligen en Equipo, en el menú principal).`,
    cost,
    '🎒',
    0x80cbc4,
    cur,
  ]),
];
// la Ruleta de la fortuna va entre Equipo: espacio 4 y Equipo: espacio 5
CHAIN.splice(2, 0, ['wheel', 'Ruleta de la fortuna', 'Aparece la ruleta en la pantalla principal: gasta lingotes de oro para ganar cerebros, oro, lingotes o tiquets (héroes gratis o +100 suministros en la próxima partida). Cuesta 800 monedas.', 800, '🎡', 0xffca28, 'coins']);
const CHAIN_ANGLE = bestChainAngle(CHAIN.length, 140, 150);
CHAIN.forEach(([id, name, desc, cost, icon, color, cur], k) => {
  const prev = k ? CHAIN[k - 1][0] : 'root';
  add(id, { name, desc, cost, cur, icon, req: [prev], parent: prev, color }, at({ x: 0, y: 0 }, CHAIN_ANGLE, 140 + 150 * k));
});

// ---- Excedente: suministros extra al pasar a la siguiente oleada (los niveles se suman: 15 + 20 + 25 = 60)
const EXCESS = [
  ['excess_1', 'Excedente', '+15 suministros al pasar a la siguiente oleada. Cuesta 250 monedas.', 250, 'coins', 15],
  ['excess_2', 'Excedente 2', '+20 suministros más al pasar a la siguiente oleada (se suma a Excedente: +35 en total). Cuesta 650 monedas.', 650, 'coins', 20],
  ['excess_3', 'Excedente 3', '+25 suministros más al pasar a la siguiente oleada (+60 en total). Cuesta 1 cerebro.', 1, 'brains', 25],
  ['excess_4', 'Excedente 4', '+20 suministros más al pasar a la siguiente oleada (+80 en total). Cuesta 1000 monedas.', 1000, 'coins', 20],
];
const EXCESS_ANGLE = 118; // sale de Víveres 2
EXCESS.forEach(([id, name, desc, cost, cur], k) => {
  const prev = k ? EXCESS[k - 1][0] : 'rich_2';
  add(id, { name, desc, cost, cur, icon: '📦', req: [prev], parent: prev, color: 0xf0b27a }, zig(at(NODES.rich_2, EXCESS_ANGLE, 125 * (k + 1)), EXCESS_ANGLE, k));
});
// ---- Estacas: defienden el final del camino. Cada nivel absorbe 4 vidas más de las que se pierden al llegar los zombis.
// El nivel 2 desbloquea además Refuerzos (Bárbaro gratis al empezar) y el nivel 3, Refuerzos 2 (Elfo gratis al empezar).
const STAKES = [
  ['stakes_1', 'Estacas', 'Defienden el final del camino: absorben hasta 4 vidas antes de que los zombis dañen el castillo. Se desbloquea con Lanzamiento automático. Cuesta 60 monedas.', 60],
  ['stakes_2', 'Estacas 2', 'Las estacas aguantan +4 vidas (8 en total). Desbloquea Refuerzos. Cuesta 120 monedas.', 120],
  ['stakes_3', 'Estacas 3', 'Las estacas aguantan +4 vidas (12 en total). Desbloquea Refuerzos 2. Cuesta 200 monedas.', 200],
  ['stakes_4', 'Estacas 4', 'Las estacas aguantan +4 vidas (16 en total). Cuesta 400 monedas.', 400],
];
const REINF = [
  ['reinf_1', 'Refuerzos', 'Empiezas todas las partidas con un Bárbaro gratis. Cuesta 1 lingote de oro.', 1, 'stakes_2'],
  ['reinf_2', 'Refuerzos 2', 'Empiezas todas las partidas con un Elfo gratis. Cuesta 2 lingotes de oro.', 2, 'stakes_3'],
];
{
  // Estacas se desbloquea con Lanzamiento automático: la cadena se coloca en el hueco libre más cercano a ese nodo, hacia fuera,
  // donde quepa con sus dos ramas de refuerzos
  const others = Object.values(NODES);
  const gate = NODES.auto_skills;
  const out = (Math.atan2(gate.y, gate.x) * 180) / Math.PI;
  const shape = (p0, a) => {
    const chain = STAKES.map((_, k) => at(p0, a, 125 * k));
    return { chain, refs: [at(chain[1], a + 90, 115), at(chain[2], a - 90, 115)] };
  };
  // se elige el hueco cuya línea de unión con el nodo de desbloqueo pase más lejos de otros nodos (y sea corta)
  let best = null;
  for (let R = 125; R <= 1100; R += 25) {
    for (let dl = -180; dl < 180; dl += 10) {
      const p0 = at(gate, out + dl, R);
      for (const a of [out + dl, out + dl + 180]) {
        const { chain, refs } = shape(p0, a);
        const pts = [...chain, ...refs];
        const ok =
          pts.every((p) => others.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= 82)) &&
          pts.every((p, i) => pts.every((q, j) => i >= j || Math.hypot(p.x - q.x, p.y - q.y) >= 82));
        if (!ok) continue;
        let line = 1e9;
        for (let q = 0.1; q < 1; q += 0.05) {
          const lx = gate.x + (chain[0].x - gate.x) * q;
          const ly = gate.y + (chain[0].y - gate.y) * q;
          for (const o of others) if (o !== gate) line = Math.min(line, Math.hypot(lx - o.x, ly - o.y));
        }
        const score = Math.min(line, 70) - R * 0.04;
        if (!best || score > best.score) best = { chain, refs, score };
      }
    }
  }
  const { chain, refs } = best;
  STAKES.forEach(([id, name, desc, cost], k) => {
    const prev = k ? STAKES[k - 1][0] : 'auto_skills';
    add(id, { name, desc, cost, icon: '🪵', req: [prev], parent: prev, color: 0xa1887f }, chain[k]);
  });
  REINF.forEach(([id, name, desc, cost, prev], k) => {
    add(id, { name, desc, cost, cur: 'ingots', icon: '🎖', req: [prev], parent: prev, color: 0x8d6e63 }, refs[k]);
  });
}
// vidas que absorben las estacas al empezar la partida (4 por nivel)
export const stakeLives = (s) => STAKES.reduce((n, [id]) => n + (s.nodes[id] ? 4 : 0), 0);

// suministros extra por oleada según el nivel de Excedente comprado
export const excessBonus = (s) => EXCESS.reduce((v, [id, , , , , bonus]) => v + (s.nodes[id] ? bonus : 0), 0);

export const FREE_NODES = ['char_bar', 'char_elf']; // vienen desbloqueados

export const has = (s, id) => !!s.nodes[id];

// ¿Se cumplen todos los requisitos del nodo? (req: todos; reqAny: al menos uno)
export const reqOk = (s, n) => n.req.every((r) => has(s, r)) && (!n.reqAny || n.reqAny.some((r) => has(s, r)));

// Defensas distintas que se pueden llevar a una batalla (3 + espacios del árbol)
export const maxSlots = (s) => BASE_SLOTS + [4, 5, 6].filter((n) => has(s, 'slot_' + n)).length;

// Vidas extra por murallas compradas
export const wallLives = (s) => WALLS.reduce((n, [id]) => n + (has(s, id) ? 5 : 0), 0);

export function gemRates(s) {
  const m = has(s, 'gem_double') ? 2 : 1;
  return {
    ruby: has(s, 'gem_ruby') ? 0.1 * m : 0,
    emerald: has(s, 'gem_emerald') ? 0.05 * m : 0,
    diamond: has(s, 'gem_diamond') ? 0.02 * m : 0,
  };
}

// ¿Está desbloqueado este personaje (se puede construir)?
export function towerUnlocked(s, towerId) {
  return has(s, 'char_' + TOWERS[towerId].short);
}

// ¿Está desbloqueado en el árbol el nivel `tier` (1-4) del camino P de esta defensa?
export function pathTierUnlocked(s, towerId, P, tier) {
  return has(s, `${TOWERS[towerId].short}_${P}${tier}`);
}

// Devuelve null si se puede comprar, o el motivo si no.
export function whyNot(s, id) {
  const n = NODES[id];
  if (has(s, id)) return 'Ya comprado';
  for (const r of n.req) if (!has(s, r)) return 'Antes necesitas: ' + NODES[r].name;
  if (n.reqAny && !n.reqAny.some((r) => has(s, r))) return 'Antes necesitas una mejora de nivel 4 del Elfo (la que sea)';
  if (n.excl && has(s, n.excl)) return 'Ya elegiste la otra rama extra';
  const have = n.cur === 'brains' ? s.brains : n.cur === 'ingots' ? s.ingots || 0 : s.coins;
  if (have < n.cost) return n.cur === 'brains' ? `Te faltan ${n.cost - have} 🧠` : n.cur === 'ingots' ? `Te faltan ${n.cost - have} 🥇` : `Te faltan ${n.cost - have} monedas`;
  return null;
}

export function buy(s, id) {
  if (whyNot(s, id)) return false;
  const n = NODES[id];
  if (n.cur === 'brains') s.brains -= n.cost;
  else if (n.cur === 'ingots') s.ingots -= n.cost;
  else s.coins -= n.cost;
  s.nodes[id] = true;
  return true;
}








