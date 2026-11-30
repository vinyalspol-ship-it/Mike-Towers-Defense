// Genera el HTML de los dos documentos (héroes y zombis) a partir de los datos reales del juego.
import fs from 'fs';
const SRC = 'file:///C:/Users/Pol/Desktop/Zombies%20Must%20Come%20Down%20-%20TWD/src/';
const { TOWERS, TOWER_ORDER } = await import(SRC + 'data/towers.js');
const { ENEMIES } = await import(SRC + 'data/enemies.js');
const { LEVELS, waveGroups } = await import(SRC + 'data/levels.js');
const { DTYPES, HERO_DTYPE, isAntiAir, baseRes, resText, propsOf, LEVEL_PREDOM } = await import(SRC + 'data/damage.js');
const OUT = new URL('./out/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

// datos base de cada héroe (los del Códice)
const codex = fs.readFileSync('C:/Users/Pol/Desktop/Zombies Must Come Down - TWD/src/scenes/CodexScene.js', 'utf8');
const infoSrc = codex.slice(codex.indexOf('const INFO = {'), codex.indexOf('};', codex.indexOf('const INFO = {')) + 2);
const INFO = new Function(infoSrc.replace('const INFO =', 'return') )();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const table = (head, rows) =>
  `<table border="1" cellpadding="5" style="border-collapse:collapse"><tr>${head.map((h) => `<td><b>${esc(h)}</b></td>`).join('')}</tr>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
    .join('')}</table>`;
const firstLevel = (pred) => LEVELS.find((l) => pred(l));

// ---------------------------------------------------------------- HÉROES
let h = `<h1>Zombies Must Come Down: TWD, héroes y habilidades</h1>`;
h += `<p>Estado actual de los ${TOWER_ORDER.length} héroes del juego, sacado del código el 30/11/2026. Los costes son los que se pagan en partida, en suministros. Cada héroe tiene 3 caminos (A, B y C) de 4 niveles; el nivel 3 solo se puede comprar en 2 caminos y el nivel 4 solo en uno. El nivel 4 del camino B es la habilidad activa.</p>`;
h += `<p>Tipo de daño: normal, mágico, fuego, veneno, eléctrico, oscuridad, luz o natural. Antiaéreo: puede atacar a los zombis voladores. El Alquimista, el Bárbaro, el Maestro de asedio y el Ingeniero no lo son.</p>`;
h += `<h2>Resumen</h2>`;
h += table(
  ['Héroe', 'Construcción', 'Tipo de daño', 'Antiaéreo', 'Habilidad activa (recarga)', 'Papel'],
  TOWER_ORDER.map((id) => {
    const t = TOWERS[id];
    return [t.name, t.cost, DTYPES[HERO_DTYPE[id]].name, isAntiAir(id) ? 'Sí' : 'No', `${t.skill.name} (${t.skill.cooldown} s)`, t.desc];
  })
);
for (const id of TOWER_ORDER) {
  const t = TOWERS[id];
  const inf = INFO[id] || { stats: [], tip: '' };
  h += `<h2>${esc(t.name)}</h2>`;
  h += `<p>${esc(t.desc)} Construcción: ${t.cost} suministros. Daño ${esc(DTYPES[HERO_DTYPE[id]].name.toLowerCase())}. ${isAntiAir(id) ? 'Antiaéreo.' : 'No ataca a los voladores.'}</p>`;
  if (inf.stats.length) h += `<p><b>Datos base:</b> ${esc(inf.stats.join('. '))}.</p>`;
  if (inf.tip) h += `<p><b>Cómo usarlo:</b> ${esc(inf.tip)}</p>`;
  const rows = [];
  for (const P of ['A', 'B', 'C']) {
    const path = t.paths[P];
    path.tiers.forEach((u, i) => rows.push([`${P}: ${path.name}`, i + 1, u.name, u.cost, u.doc || u.desc]));
  }
  h += table(['Camino', 'Nivel', 'Mejora', 'Coste', 'Descripción'], rows);
}
fs.writeFileSync(new URL('doc_heroes.html', OUT), h);

// ---------------------------------------------------------------- ZOMBIS
const spd = (v) => (v < 32 ? 'Muy lenta' : v < 45 ? 'Lenta' : v < 56 ? 'Normal' : 'Rápida');
const kind = (d) => (d.boss ? 'Jefe' : d.mini ? 'Minijefe' : d.flying ? 'Volador' : 'Normal');
const appears = (k) => {
  const l = firstLevel((lv) => {
    for (let w = 1; w <= lv.waveCount; w++) if (waveGroups(lv, w).some((g) => g.type === k)) return true;
    for (const t of Object.values(ENEMIES)) if (t.summon && t.summon.some((s) => s.units.some(([u]) => u === k)) && waveGroups(lv, lv.waveCount).some((g) => ENEMIES[g.type] === t)) return true;
    return false;
  });
  return l ? `Nivel ${l.id}` : 'Invocado';
};
const keys = Object.keys(ENEMIES).filter((k) => !ENEMIES[k].master);
const masters = Object.keys(ENEMIES).filter((k) => ENEMIES[k].master);
let z = `<h1>Zombies Must Come Down: TWD, zombis</h1>`;
z += `<p>Estado actual de los ${keys.length} zombis del juego (más ${masters.length} versiones maestro), sacado del código el 30/11/2026. Para añadir un zombi nuevo, copia una fila de la tabla de resumen o rellena la plantilla del final.</p>`;
z += `<h2>Resumen</h2>`;
z += table(
  ['Zombi', 'Tipo', 'Vida base', 'Velocidad', 'Daño al castillo', 'Recompensa', 'Resistencias', 'Propiedades', 'Aparece desde'],
  keys.map((k) => {
    const d = ENEMIES[k];
    return [d.name, kind(d), d.hp, `${spd(d.speed)} (${d.speed})`, d.leak, Math.max(1, Math.round(d.reward * 0.75)), resText(baseRes(d)), propsOf(d).join(', ') || 'Ninguna', appears(k)];
  })
);
z += `<h2>Fichas</h2>`;
for (const k of keys) {
  const d = ENEMIES[k];
  z += `<h3>${esc(d.name)}</h3><p>${esc(d.desc)}</p>`;
  const extra = [];
  if (d.sprint) extra.push(`Sprint de ${d.sprintTime} s al salir (x${d.sprint} de velocidad) y luego se cansa (x${d.tired}).`);
  if (d.aura) extra.push(`Aura: los zombis a menos de ${d.aura.radius} px van un ${Math.round((d.aura.speed - 1) * 100)}% más rápido.`);
  if (d.summon) d.summon.forEach((s) => extra.push(`Invoca cada ${s.every} s${s.below ? ` (por debajo del ${s.below * 100}% de vida)` : ''}: ${s.units.map(([u, n]) => `${n} ${ENEMIES[u].name}`).join(', ')}.`));
  if (d.flying) extra.push('Volador: solo le hacen daño los héroes antiaéreos. Dibujo provisional.');
  if (extra.length) z += `<ul>${extra.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
}
z += `<h2>Enemigos maestro</h2><p>Salen en la oleada final de cada nivel. Cuentan como enemigos nuevos y tienen el doble de vida y el doble de cada resistencia (máximo 80%) que su versión normal. Recompensa x1,6 y una vida más de daño al castillo.</p>`;
z += table(['Zombi maestro', 'Vida base', 'Resistencias'], masters.map((k) => [ENEMIES[k].name, ENEMIES[k].hp, resText(baseRes(ENEMIES[k]))]));
z += `<h2>Reglas generales</h2><ul>`;
z += `<li>Todos los niveles, menos el tutorial, tienen 15 rondas. El modo infernal llega a la 25.</li>`;
z += `<li>La vida de los zombis crece en cada ronda. Desde el nivel 7 crece más rápido y también sube la cantidad de zombis.</li>`;
z += `<li>Todos los zombis ganan resistencia normal con las rondas y los niveles (como máximo un 30% extra).</li>`;
z += `<li>En cada nivel, entre un 25% y un 55% de los zombis (según la ronda) tienen una resistencia predominante del 50% a uno de los tipos del nivel. Jefes y minijefes ganan un 15% extra en esos tipos.</li>`;
z += `<li>Pesado: desde el nivel 5, un 35% de los zombis de tierra es pesado (solo se le puede empujar 3 veces).</li>`;
z += `<li>Ronda 10, oleada masiva: 5 grupos grandes seguidos, cada uno con más vida que el anterior. En el modo infernal también la ronda 20.</li>`;
z += `<li>Oleada final: un 30% más de zombis, con un 20% más de vida, y el 40% son maestros. Después llega el jefe si el nivel tiene.</li>`;
z += `<li>Voladores: salen en el tutorial desde la ronda 4. En los niveles, pocos cuervos hasta la ronda 5; luego más cuervos, buitres desde la ronda 6 (nivel 3 o más) y gárgolas desde la ronda 9 (nivel 5 o más). Desde el nivel 6 sale un zombi montado en buitre en las rondas de minijefes.</li>`;
z += `<li>Modo infernal: +35% de vida, primeras 8 rondas más rápidas y con menos suministros, +5% de resistencia normal, +15% en la predominante y una segunda predominante del 30%.</li></ul>`;
z += `<h2>Resistencias predominantes por nivel</h2><p>Provisional: pendiente de concretar.</p>`;
z += table(['Nivel', 'Resistencias predominantes'], Object.entries(LEVEL_PREDOM).map(([lv, list]) => [`${lv}: ${LEVELS[lv - 1].name}`, list.map((t) => DTYPES[t].name).join(', ')]));
z += `<h2>Plantilla para un zombi nuevo</h2>`;
z += table(['Campo', 'Valor'], [
  ['Nombre', ''], ['Descripción', ''], ['Tipo (normal, volador, minijefe, jefe)', ''], ['Vida base', ''], ['Velocidad (normal = 52)', ''],
  ['Daño al castillo', ''], ['Recompensa', ''], ['Resistencias (tipo y %)', ''], ['Propiedades e inmunidades', ''], ['Habilidad especial', ''], ['Desde qué nivel y ronda aparece', ''], ['Aspecto', ''],
]);
fs.writeFileSync(new URL('doc_zombis.html', OUT), z);
console.log('heroes', h.length, 'zombis', z.length);
