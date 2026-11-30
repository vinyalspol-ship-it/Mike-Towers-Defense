// Mundo 1: Praderas de Evelmore (10 niveles).
// path: casillas (col,fila) por las que pasa el camino (mapa de 20x8); -1 y 20 quedan fuera de pantalla.
// routes (opcional): lista de caminos completos, para niveles con bifurcación. Todos empiezan en la misma
// entrada y terminan en el mismo castillo; cada zombi elige uno de ellos al salir.
// Las oleadas se generan con waveGroups(): cada oleada trae más zombis, más vida y más
// zombis "en paralelo" (abreast) repartidos en los carriles del camino.
//
// Campos de dificultad de los niveles 4 a 10:
//   countMul: multiplica la cantidad de zombis.   hpScale: multiplica la vida.
//   armoredFrom: oleada desde la que salen zombis blindados.
//   minis: [{ wave, n, types }] oleadas con minijefes (se reparten entre los tipos indicados).
//   boss / bossType: jefe en la última oleada.

import { MAP10, MAP11, MAP12, MAP13, MAP14, MAP15, MAP16, MAP17, MAP18, MAP19, MAP20 } from './maps.js';
import { ENEMIES } from './enemies.js';

// Piezas para construir las bifurcaciones (el tramo común + varias alternativas + el tramo final)
const join = (...parts) => parts.flat();

// Nivel 6: UNA bifurcación (el camino se abre en dos y se vuelve a unir)
const L6_A = join([[-1, 3], [3, 3]], [[3, 1], [9, 1], [9, 3]], [[15, 3], [15, 6], [20, 6]]);
const L6_B = join([[-1, 3], [3, 3]], [[3, 5], [9, 5], [9, 3]], [[15, 3], [15, 6], [20, 6]]);

// Nivel 9: DOS bifurcaciones seguidas (4 recorridos posibles)
const l9 = (a, b) =>
  join(
    [[-1, 4], [3, 4]],
    a === 'N' ? [[3, 2], [7, 2], [7, 4]] : [[3, 6], [7, 6], [7, 4]],
    [[11, 4]],
    b === 'N' ? [[11, 1], [16, 1], [16, 4]] : [[11, 7], [16, 7], [16, 4]],
    [[20, 4]]
  );


// ---- Niveles 10 a 20: mismo tamaño que los demás, pero con varias entradas y salidas, curvas, diagonales y obstáculos (src/data/maps.js).
// A partir del nivel 10 la siguiente oleada sale sola 10 s después de que salga el último zombi de la anterior (autoWave).
const ALL10 = ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas', 'nigromante', 'druida'];
const BIG = { towers: ALL10, ramp: true, free: true, autoWave: true, allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido', 'espectral', 'petreo'] };
const SPEC = [['toxico', 3], ['ignifugo', 4], ['rigido', 5], ['espectral', 6], ['petreo', 7]];
const SPEC2 = [['toxico', 2], ['ignifugo', 3], ['rigido', 4], ['espectral', 5], ['petreo', 6]];
// Minijefes en todos los niveles 4-20: el primero en la oleada 10 (solo capitanes), luego en la 13, la 16 y la 20 (a, b, c, d = cuántos)
const M = (a, b, c, d) => [
  { wave: 10, n: a, types: ['capitan'] },
  ...[[13, b], [16, c], [20, d]].map(([wave, n]) => ({ wave, n, types: ['capitan', 'coloso'] })),
];
const mini = (a, b, c) => [{ wave: a[0], n: a[1], types: ['capitan', 'coloso'] }, { wave: b[0], n: b[1], types: ['capitan', 'coloso'] }, { wave: c[0], n: c[1], types: ['capitan', 'coloso'] }];
export const LEVELS = [
  {
    id: 1,
    name: 'Praderas · 1',
    subtitle: 'Tutorial. Héroes: Bárbaro y Elfo',
    path: [[-1, 1], [4, 1], [4, 6], [10, 6], [10, 2], [15, 2], [15, 6], [20, 6]],
    towers: ['barbaro', 'elfo'],
    startSupplies: 195,
    hpScale: 1.0,
    tutorial: true,
    waveCount: 6,
    allow: ['normal', 'velocista', 'gladiador'],
  },
  {
    id: 2,
    name: 'Praderas · 2',
    subtitle: 'Zigzag. Alquimista y Mago (se desbloquean en el árbol)',
    path: [[-1, 1], [17, 1], [17, 3], [2, 3], [2, 5], [17, 5], [17, 7], [20, 7]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago'],
    startSupplies: 300,
    hpScale: 1.2,
    waveCount: 15,
    allow: ['normal', 'velocista', 'gladiador', 'paladin'],
  },
  {
    id: 3,
    name: 'Praderas · 3 (Jefe)',
    subtitle: 'Camino largo. Zombi Jefe al final',
    path: [[-1, 6], [3, 6], [3, 1], [8, 1], [8, 5], [13, 5], [13, 1], [18, 1], [18, 6], [20, 6]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago'],
    startSupplies: 390,
    hpScale: 1.1,
    waveCount: 15,
    boss: true,
    allow: ['normal', 'velocista', 'gladiador', 'paladin'],
  },
  {
    id: 4,
    name: 'Pantano · 4',
    subtitle: 'Blindados desde la oleada 7 y primer minijefe en la 8. 15 oleadas',
    path: [[-1, 0], [3, 0], [3, 4], [8, 4], [8, 1], [12, 1], [12, 6], [17, 6], [17, 3], [20, 3]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero'],
    startSupplies: 340,
    hpScale: 1,
    ramp: true,
    countMul: 1,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(1, 1, 2, 2),
    specials: [['toxico', 5]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 5,
    name: 'Cañón · 5',
    subtitle: 'Recorrido largo, 15 oleadas, blindados y varios minijefes',
    path: [[-1, 6], [2, 6], [2, 2], [6, 2], [6, 6], [10, 6], [10, 1], [14, 1], [14, 5], [18, 5], [18, 2], [20, 2]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero'],
    startSupplies: 360,
    hpScale: 1.1,
    ramp: true,
    countMul: 1.05,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(1, 2, 2, 3),
    specials: [['toxico', 4], ['ignifugo', 7]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 6,
    name: 'Encrucijada · 6',
    subtitle: 'BIFURCACIÓN: el camino se abre en dos y se vuelve a unir',
    routes: [L6_A, L6_B],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio'],
    startSupplies: 380,
    hpScale: 1.25,
    ramp: true,
    countMul: 1.1,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(1, 2, 3, 3),
    specials: [['toxico', 4], ['ignifugo', 6], ['rigido', 8]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 7,
    name: 'Colinas · 7',
    subtitle: 'Zigzag vertical, 15 oleadas y varias rondas de minijefes',
    path: [[-1, 4], [2, 4], [2, 0], [6, 0], [6, 7], [10, 7], [10, 0], [14, 0], [14, 7], [17, 7], [17, 3], [20, 3]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas'],
    startSupplies: 400,
    hpScale: 1.4,
    ramp: true,
    countMul: 1.2,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(1, 2, 3, 4),
    specials: [['toxico', 3], ['ignifugo', 5], ['rigido', 7]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 8,
    name: 'Serpiente · 8',
    subtitle: 'Camino estrecho y denso, 15 oleadas',
    path: [[-1, 6], [14, 6], [14, 4], [5, 4], [5, 2], [14, 2], [14, 0], [20, 0]],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas', 'nigromante', 'druida'],
    startSupplies: 440,
    hpScale: 2.2,
    ramp: true,
    countMul: 1.8,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(2, 3, 4, 6),
    specials: [['toxico', 3], ['ignifugo', 4], ['rigido', 6]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 9,
    name: 'Doble encrucijada · 9',
    subtitle: 'DOS BIFURCACIONES seguidas: 4 recorridos posibles',
    routes: [l9('N', 'N'), l9('N', 'S'), l9('S', 'N'), l9('S', 'S')],
    towers: ['barbaro', 'elfo', 'alquimista', 'mago', 'lancero', 'monje', 'ingeniero', 'asedio', 'midas', 'nigromante', 'druida'],
    startSupplies: 500,
    hpScale: 1.9,
    ramp: true,
    countMul: 1.5,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(2, 3, 4, 6),
    specials: [['toxico', 3], ['ignifugo', 5], ['rigido', 7]],
    allow: ['normal', 'velocista', 'gladiador', 'paladin', 'blindado', 'toxico', 'ignifugo', 'rigido'],
  },
  {
    id: 10,
    name: 'Trono del Rey · 10 (Jefe)',
    subtitle: 'DOS ENTRADAS, un cruce central y DOS SALIDAS. El REY ZOMBI invoca refuerzos',
    routes: MAP10.routes,
    obst: MAP10.obst,
    startSupplies: 560,
    hpScale: 2.2,
    countMul: 1.6,
    waveCount: 15,
    armoredFrom: 7,
    minis: M(2, 3, 4, 4),
    boss: true,
    bossType: 'rey',
    specials: SPEC,
    ...BIG,
  },
  {
    id: 11, name: 'Cumbres · 11', subtitle: 'Una S larga con curvas y un pasillo que la cruza. Dos salidas',
    routes: MAP11.routes, obst: MAP11.obst,
    startSupplies: 600, hpScale: 2.4, countMul: 1.4, waveCount: 15, armoredFrom: 7, specials: SPEC,
    minis: M(2, 3, 4, 6), ...BIG,
  },
  {
    id: 12, name: 'Laberinto · 12', subtitle: 'Dos caminos en diagonal que se cruzan en el centro',
    routes: MAP12.routes, obst: MAP12.obst,
    startSupplies: 620, hpScale: 2.6, countMul: 1.5, waveCount: 15, armoredFrom: 7, specials: SPEC,
    minis: M(2, 4, 5, 7), ...BIG,
  },
  {
    id: 13, name: 'Bifurcación · 13', subtitle: 'Una entrada que se abre en TRES caminos con tres salidas distintas',
    routes: MAP13.routes, obst: MAP13.obst,
    startSupplies: 640, hpScale: 2.8, countMul: 1.55, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(2, 4, 6, 8), ...BIG,
  },
  {
    id: 14, name: 'Tres pasillos · 14', subtitle: 'Tres entradas por arriba que se cruzan y salen por abajo',
    routes: MAP14.routes, obst: MAP14.obst,
    startSupplies: 660, hpScale: 3.0, countMul: 1.6, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(3, 5, 6, 9), ...BIG,
  },
  {
    id: 15, name: 'Fortaleza · 15 (Jefe)', subtitle: 'El camino rodea la muralla central. Zombi Jefe gigante en la última oleada',
    routes: MAP15.routes, obst: MAP15.obst,
    startSupplies: 700, hpScale: 3.2, countMul: 1.7, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(3, 5, 7, 8), boss: true, bossType: 'jefe', bossScale: 12, ...BIG,
  },
  {
    id: 16, name: 'Rodeos · 16', subtitle: 'Dos caminos diagonales que se cruzan: entradas y salidas opuestas',
    routes: MAP16.routes, obst: MAP16.obst,
    startSupplies: 720, hpScale: 3.4, countMul: 1.75, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(3, 5, 7, 9), ...BIG,
  },
  {
    id: 17, name: 'Dragón · 17', subtitle: 'Serpiente de curvas cerradas y un pasillo que baja por la derecha',
    routes: MAP17.routes, obst: MAP17.obst,
    startSupplies: 740, hpScale: 3.6, countMul: 1.85, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(3, 6, 8, 10), ...BIG,
  },
  {
    id: 18, name: 'Gran muralla · 18', subtitle: 'Tres entradas que confluyen en el centro y una sola salida',
    routes: MAP18.routes, obst: MAP18.obst,
    startSupplies: 760, hpScale: 3.8, countMul: 1.9, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(4, 6, 9, 11), ...BIG,
  },
  {
    id: 19, name: 'Cuatro caminos · 19', subtitle: 'Dos entradas, dos salidas y CUATRO recorridos que se cruzan',
    routes: MAP19.routes, obst: MAP19.obst,
    startSupplies: 800, hpScale: 4.0, countMul: 2.0, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(4, 7, 10, 12), ...BIG,
  },
  {
    id: 20, name: 'Trono del Emperador · 20 (Jefe)', subtitle: 'Tres entradas hacia el trono central y dos salidas. El EMPERADOR invoca legiones',
    routes: MAP20.routes, obst: MAP20.obst,
    startSupplies: 900, hpScale: 4.3, countMul: 2.1, waveCount: 15, armoredFrom: 7, specials: SPEC2,
    minis: M(4, 8, 11, 14), boss: true, bossType: 'emperador', bossScale: 1.6, ...BIG,
  },
];

// Progreso dentro del nivel (0 en la primera oleada, 1 en la última). Solo en niveles con "ramp".
export function rampOf(level, w) {
  return level.ramp ? (w - 1) / Math.max(1, level.waveCount - 1) : 1;
}

// Oleadas masivas: la ronda 10 (y la 20 en el modo infernal)
export const isMassive = (level, w) => !level.tutorial && (w === 10 || (level.infernal && w === 20));

// Rondas 10 y 15 de los niveles 10 a 20: más variedad de zombis (con resistencias distintas), minijefes nuevos y jefes más fuertes.
const MINI_CYCLE = ['verdugo', 'hechicero', 'abominacion'];
function roundBoost(level, w) {
  const k = level.id - 10; // 0 en el nivel 10 ... 10 en el nivel 20
  const cm = Math.max(1, (level.countMul || 1) * 0.8);
  const groups = [];
  const bosses = [];
  const kinds = ['ignifugo', 'toxico', 'rigido', 'espectral', 'petreo', 'blindado'].filter((t) => level.allow.includes(t));
  kinds.forEach((type, i) => groups.push({ type, n: Math.max(2, Math.round((2 + 0.5 * k + (w === 15 ? 1 : 0)) * cm)), abreast: 2, gap: 1.2 + (i % 2) * 0.3, hpMul: 1.1 }));
  const nMini = w === 10 ? 1 + Math.floor(k / 3) : 1 + Math.floor(k / 2);
  for (let i = 0; i < nMini; i++) groups.push({ type: MINI_CYCLE[(k + i + (w === 15 ? 1 : 0)) % 3], n: 1, abreast: 1, gap: 3.5 });
  if (w === 10 && k >= 2) bosses.push({ type: 'carcelero', n: 1, abreast: 1, gap: 1 });
  if (w === 15 && k >= 2 && !level.boss) bosses.push({ type: 'plaga', n: 1, abreast: 1, gap: 1 });
  return { groups, bosses };
}

// Reduce la cantidad de zombis normales de una lista de grupos (no toca minijefes ni jefes)
function lessZombies(groups, k) {
  for (const q of groups) {
    const d = ENEMIES[q.type];
    if (d && !d.mini && !d.boss) q.n = Math.max(1, Math.round(q.n * k));
  }
}

// Grupos de zombis de la oleada w (1-based). La dificultad sube con cada oleada:
// más cantidad, más zombis a la vez (hasta 3 de lado), tipos más duros y más vida (en GameScene).
// level.waveCount es 15 (25 en el modo infernal, que se pasa con level.infernal = true).
export function waveGroups(level, w) {
  const k = w - 1;
  const N = level.waveCount;
  // OLEADA MASIVA: 5 grupos grandes (8-10 zombis), uno detrás de otro y cada uno más fuerte que el anterior
  if (isMassive(level, w)) {
    const pool = ['normal', 'velocista', 'gladiador', 'paladin', 'blindado'].filter((t) => level.allow.includes(t));
    const g = [];
    for (let i = 0; i < 5; i++) {
      const type = pool[Math.min(pool.length - 1, Math.floor((i * pool.length) / 5) + (i >= 3 ? 1 : 0))] || 'normal';
      // 8-10 por grupo como mínimo; en los niveles con más zombis los grupos crecen en proporción
      const half = level.id >= 2 && level.id <= 7 ? 0.5 : 1; // niveles 2 a 7: la mitad de zombis
      const size = Math.max(4, Math.round((8 + Math.min(2, i * 0.5)) * Math.max(1, (level.countMul || 1) * (1 + 0.05 * k)) * half));
      if (i === 4) {
        // el último grupo (el más fuerte) se divide en dos: el segundo llega 10 s más tarde
        const a = Math.ceil(size / 2);
        g.push({ type, n: a, abreast: 3, gap: 0.6, hpMul: 1.15 + 0.2 * i, massive: true });
        g.push({ type, n: size - a, abreast: 3, gap: 0.6, hpMul: 1.15 + 0.2 * i, massive: true, delay: 10 });
      } else g.push({ type, n: size, abreast: 3, gap: 0.6, hpMul: 1.15 + 0.2 * i, massive: true });
      if (i === 2 || i === 4) g.push({ type: i === 4 && level.id >= 5 ? 'buitre' : 'cuervo', n: Math.max(2, Math.round((4 + i) * Math.max(1, level.countMul || 1) * (level.id >= 2 && level.id <= 7 ? 0.5 : 1))), abreast: 2, gap: 0.6, hpMul: 1 + 0.15 * i, massive: true });
    }
    if (level.free) {
      const b = roundBoost(level, w);
      g.push(...b.groups.map((q) => ({ ...q, massive: true })));
      lessZombies(g, 0.8); // niveles 10-20: un 20% menos de zombis en la oleada masiva
      g.push(...b.bosses);
    }
    return g;
  }
  // niveles 4 a 10: la cantidad extra de zombis crece a lo largo del nivel (empieza como el nivel anterior)
  const mul = 1 + ((level.countMul || 1) - 1) * rampOf(level, w);
  const abreast = Math.min(3, 1 + Math.floor(k / 2.5));
  const hard = level.id >= 7 ? 1 + 0.035 * k : 1; // a partir del nivel 7 la cantidad crece más entre rondas
  const g = [{ type: 'normal', n: Math.round((5 + Math.min(level.id, 6) * 2 + 2.6 * k) * mul * hard), abreast, gap: 1.1 }];
  const ok = (t) => level.allow.includes(t);
  if (w >= 3 && ok('velocista')) g.push({ type: 'velocista', n: Math.round((2 + 1.6 * (w - 2)) * mul), abreast: Math.min(2, abreast), gap: 0.9 });
  if (w >= 4 && ok('gladiador')) g.push({ type: 'gladiador', n: Math.round((1 + 1.3 * (w - 3)) * mul), abreast: w >= 7 ? 2 : 1, gap: 1.8 });
  if (w >= 6 && ok('paladin')) g.push({ type: 'paladin', n: Math.round((1 + 1.0 * (w - 5)) * mul), abreast: w >= 9 ? 2 : 1, gap: 2.2 });
  const af = level.armoredFrom || 99;
  if (w >= af && ok('blindado')) g.push({ type: 'blindado', n: Math.round((1 + 0.8 * (w - af)) * mul), abreast: w >= af + 5 ? 2 : 1, gap: 2.4 });
  // zombis con inmunidades: specials = [[tipo, oleada desde la que salen], ...]
  for (const [type, from] of level.specials || []) {
    if (w >= from) g.push({ type, n: Math.max(1, Math.round((1 + 0.7 * (w - from)) * mul)), abreast: w >= from + 4 ? 2 : 1, gap: 2.0 });
  }
  // minijefes: se reparten entre los tipos indicados y salen entre el resto de la oleada
  const miniWave = (m) => Math.max(2, Math.round((m.wave * N) / 20));
  for (const m of level.minis || []) {
    if (miniWave(m) !== w) continue;
    if (level.id >= 6) g.push({ type: 'jinete', n: 1, abreast: 1, gap: 3.5 }); // minijefe volador
    m.types.forEach((type, i) => {
      const n = Math.floor(m.n / m.types.length) + (i < m.n % m.types.length ? 1 : 0);
      if (n > 0) g.push({ type, n, abreast: 1, gap: 3.5 });
    });
  }
  // VOLADORES: tras el tutorial salen siempre; pocos hasta la ronda 5, luego más y más fuertes
  if (level.tutorial) {
    if (w >= 4) g.push({ type: 'cuervo', n: w - 1, abreast: 1, gap: 1.4 });
  } else {
    if (w < 5) g.push({ type: 'cuervo', n: 1 + Math.floor(w / 3), abreast: 1, gap: 2 });
    else g.push({ type: 'cuervo', n: Math.round((2 + 0.8 * (w - 4)) * mul), abreast: 2, gap: 1.1 });
    if (w >= 6 && level.id >= 3) g.push({ type: 'buitre', n: Math.max(1, Math.round((1 + 0.5 * (w - 6)) * mul)), abreast: 1, gap: 1.8 });
    if (w >= 9 && level.id >= 5) g.push({ type: 'gargola', n: Math.max(1, Math.round((1 + 0.35 * (w - 9)) * mul)), abreast: 1, gap: 2.4 });
  }
  const boost15 = level.free && w === 15 && !level.tutorial ? roundBoost(level, 15) : null;
  if (boost15) g.push(...boost15.groups);
  // OLEADA FINAL: más zombis y más fuertes, con enemigos maestro (el doble de resistencia), antes del jefe
  if (!level.tutorial && w === N) {
    const out = [];
    for (const q of g) {
      const def = q.type;
      const n = Math.round(q.n * 1.3);
      const nm = !ENEMIES[def + '_m'] ? 0 : Math.max(1, Math.round(n * 0.4)); // minijefes y jefes no tienen versión maestro
      if (n - nm > 0) out.push({ ...q, n: n - nm, hpMul: 1.2 });
      if (nm > 0) out.push({ ...q, type: def + '_m', n: nm, abreast: Math.min(2, q.abreast), gap: q.gap * 1.2, hpMul: 1.2 });
    }
    g.length = 0;
    g.push(...out);
    if (level.free) lessZombies(g, 0.8); // niveles 10-20: un 20% menos de zombis en la oleada final
  }
  if (level.boss && w === N) g.push({ type: level.bossType || 'jefe', n: 1, abreast: 1, gap: 1 });
  if (boost15) g.push(...boost15.bosses);
  return g;
}




