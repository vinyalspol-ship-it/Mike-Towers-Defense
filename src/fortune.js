// Ruleta de la fortuna (nodo del árbol «Ruleta de la fortuna»), tiquets y regalo de lingotes cada 4 horas.
// Todo vive en el guardado: sv.tickets (tiquets guardados), sv.activeTickets (los que se usarán en la próxima
// partida, uno de cada tipo como máximo) y sv.giftAt (desde cuándo se cuenta el regalo).
import { W, H, FONT, EMOJI_FONT, COL } from './config.js';
import { makeButton, title, woodPanel } from './ui.js';
import { save } from './storage.js';
import { towerUnlocked } from './data/tree.js';

export const SPIN_COST = 1; // lingotes de oro por tirada
export const GIFT_EVERY = 4 * 3600 * 1000; // un regalo cada 4 horas reales
export const GIFT_MAX = 3; // se acumulan como mucho 3 sin reclamar

// Tiquets: los de héroe dan ese héroe gratis en la próxima partida; el de suministros, +100 al empezar
export const TICKETS = {
  barbaro: { name: 'Tiquet de Bárbaro gratis', short: 'Bárbaro gratis', hero: 'barbaro' },
  elfo: { name: 'Tiquet de Elfo gratis', short: 'Elfo gratis', hero: 'elfo' },
  mago: { name: 'Tiquet de Mago gratis', short: 'Mago gratis', hero: 'mago' },
  supplies: { name: 'Tiquet de +100 suministros', short: '+100 suministros' },
};

// Color de cada premio en la ruleta (cada premio distinto tiene su color)
export const PRIZE_COLOR = {
  '1 cerebro': 0xec407a,
  '2 cerebros': 0xd50000,
  '500 oro': 0xfbc02d,
  '1.500 oro': 0xff6f00,
  '2 lingotes': 0x00acc1,
  'Tiquet Bárbaro': 0x1e88e5,
  'Tiquet Elfo': 0x43a047,
  'Tiquet Mago': 0x5e35b1,
  '+100 suministros': 0xc0ca33,
};
// 14 casillas iguales: los premios comunes salen 2 veces y los raros 1 (menos probabilidad)
export const WHEEL = [
  { label: '1 cerebro', short: '1\ncerebro', give: { brains: 1 } },
  { label: '500 oro', short: '500\noro', give: { coins: 500 } },
  { label: 'Tiquet Bárbaro', short: 'Tiquet\nBárbaro', give: { ticket: 'barbaro' } },
  { label: '2 lingotes', short: '2\nlingotes', give: { ingots: 2 } },
  { label: 'Tiquet Elfo', short: 'Tiquet\nElfo', give: { ticket: 'elfo' } },
  { label: '2 cerebros', short: '2\ncerebros', give: { brains: 2 }, rare: true },
  { label: '1 cerebro', short: '1\ncerebro', give: { brains: 1 } },
  { label: '500 oro', short: '500\noro', give: { coins: 500 } },
  { label: 'Tiquet Mago', short: 'Tiquet\nMago', give: { ticket: 'mago' }, rare: true },
  { label: 'Tiquet Bárbaro', short: 'Tiquet\nBárbaro', give: { ticket: 'barbaro' } },
  { label: '2 lingotes', short: '2\nlingotes', give: { ingots: 2 } },
  { label: '1.500 oro', short: '1.500\noro', give: { coins: 1500 }, rare: true },
  { label: 'Tiquet Elfo', short: 'Tiquet\nElfo', give: { ticket: 'elfo' } },
  { label: '+100 suministros', short: '+100\nsumin.', give: { ticket: 'supplies' }, rare: true },
];

const prep = (sv) => {
  sv.tickets = sv.tickets || {};
  sv.activeTickets = sv.activeTickets || {};
  if (!sv.giftAt) sv.giftAt = Date.now();
};

// ---------------------------------------------------------------- regalo cada 4 horas
export function giftInfo(sv) {
  prep(sv);
  const el = Date.now() - sv.giftAt;
  const ready = Math.min(GIFT_MAX, Math.floor(el / GIFT_EVERY));
  const next = ready >= GIFT_MAX ? 0 : GIFT_EVERY - (el % GIFT_EVERY);
  return { ready, next };
}

export function claimGift(sv) {
  const { ready } = giftInfo(sv);
  if (!ready) return 0;
  sv.ingots += ready;
  const el = Date.now() - sv.giftAt;
  // si estaba al máximo, el contador vuelve a empezar ahora; si no, se conserva el tiempo ya acumulado hacia el siguiente
  sv.giftAt = ready >= GIFT_MAX ? Date.now() : Date.now() - (el % GIFT_EVERY);
  save();
  return ready;
}

export const fmtLeft = (ms) => {
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};

// ---------------------------------------------------------------- iconos dibujados (ruleta y tiquet)
export function ensureIcons(scene) {
  if (!scene.textures.exists('ic_wheel')) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const cols = [0xe53935, 0xfdd835, 0x43a047, 0x1e88e5, 0x8e24aa, 0xfb8c00];
    for (let i = 0; i < 12; i++) {
      g.fillStyle(cols[i % cols.length], 1);
      g.slice(32, 32, 28, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6, false);
      g.fillPath();
    }
    g.lineStyle(3, 0x3e2723, 1);
    g.strokeCircle(32, 32, 28);
    g.fillStyle(0xffd54f, 1);
    g.fillCircle(32, 32, 6);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(26, 0, 38, 0, 32, 11);
    g.generateTexture('ic_wheel', 64, 64);
    g.destroy();
  }
  if (!scene.textures.exists('ic_ticket')) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffca28, 1);
    g.fillRoundedRect(4, 16, 56, 32, 5);
    g.fillStyle(0x5b4636, 1);
    g.fillCircle(4, 32, 6);
    g.fillCircle(60, 32, 6);
    g.lineStyle(2, 0x8d6e63, 1);
    for (let y = 19; y < 46; y += 5) g.lineBetween(42, y, 42, y + 2);
    g.fillStyle(0xd84315, 1);
    g.fillCircle(24, 32, 7);
    g.generateTexture('ic_ticket', 64, 64);
    g.destroy();
  }
}

function applyPrize(sv, give) {
  prep(sv);
  if (give.brains) sv.brains += give.brains;
  if (give.coins) sv.coins += give.coins;
  if (give.ingots) sv.ingots += give.ingots;
  if (give.ticket) sv.tickets[give.ticket] = (sv.tickets[give.ticket] || 0) + 1;
  save();
}

// ---------------------------------------------------------------- panel de la ruleta
export function openWheel(scene, sv, onClose) {
  prep(sv);
  const objs = [];
  const add = (o) => (objs.push(o), o);
  const close = () => {
    objs.forEach((o) => o.destroy && o.destroy());
    if (onClose) onClose();
  };
  const cx = W / 2;
  const cy = 360;
  const R = 200;
  add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.72).setOrigin(0, 0).setDepth(300).setInteractive());
  add(woodPanel(scene, cx - 470, 30, 940, 660, 301, 16));
  add(title(scene, cx, 70, 'Ruleta de la fortuna', 34).setDepth(302));
  const info = add(scene.add.text(cx, 100, '', { fontFamily: EMOJI_FONT, fontSize: '17px', color: COL.cream, stroke: '#2e1c0f', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(302));
  const paintInfo = () => info.setText(`Cada tirada cuesta ${SPIN_COST} lingote de oro · Tienes ${sv.ingots} 🥇`);
  paintInfo();
  // rueda: casillas y textos se pintan juntos en una sola imagen (RenderTexture) que es la que gira
  const SZ = R * 2 + 16;
  const O = SZ / 2;
  const g = scene.make.graphics({ x: 0, y: 0 }, false); // fuera de la pantalla: solo sirve para pintar la imagen
  const seg = (Math.PI * 2) / WHEEL.length;
  WHEEL.forEach((s, i) => {
    g.fillStyle(PRIZE_COLOR[s.label] ?? 0x8d6e63, 1);
    g.slice(O, O, R, i * seg, (i + 1) * seg, false);
    g.fillPath();
    g.lineStyle(2, 0x2e1c0f, 1);
    g.slice(O, O, R, i * seg, (i + 1) * seg, false);
    g.strokePath();
  });
  g.lineStyle(6, 0x2e1c0f, 1);
  g.strokeCircle(O, O, R);
  g.fillStyle(0xffd54f, 1);
  g.fillCircle(O, O, 22);
  g.lineStyle(3, 0x2e1c0f, 1);
  g.strokeCircle(O, O, 22);
  const wheel = add(scene.add.renderTexture(cx, cy, SZ, SZ).setDepth(303));
  wheel.draw(g);
  // textos de cada casilla (rectos, en dos líneas; al girar la rueda giran con ella)
  const temp = WHEEL.map((s, i) => {
    const a = (i + 0.5) * seg;
    const t = scene.make.text({ x: O + Math.cos(a) * R * 0.68, y: O + Math.sin(a) * R * 0.68, text: s.short || s.label, style: { fontFamily: FONT, fontSize: '13px', color: '#ffffff', fontStyle: 'bold', align: 'center', stroke: '#1b1209', strokeThickness: 4, lineSpacing: -2, resolution: 2 } }, false);
    t.setOrigin(0.5);
    wheel.draw(t);
    return t;
  });
  if (wheel.render) wheel.render(); // Phaser 4: aplica lo pintado (después ya se pueden borrar los auxiliares)
  scene.time.delayedCall(50, () => {
    temp.forEach((t) => t.destroy());
    g.destroy();
  });
  // flecha fija arriba
  const ptr = add(scene.add.graphics().setDepth(304));
  ptr.fillStyle(0xffffff, 1);
  ptr.fillTriangle(cx - 16, cy - R - 26, cx + 16, cy - R - 26, cx, cy - R + 8);
  ptr.lineStyle(3, 0x2e1c0f, 1);
  ptr.strokeTriangle(cx - 16, cy - R - 26, cx + 16, cy - R - 26, cx, cy - R + 8);
  // leyenda
  add(scene.add.text(cx + 250, 168, 'Probabilidades', { fontFamily: FONT, fontSize: '20px', color: '#ffe082', fontStyle: 'bold', stroke: '#2e1c0f', strokeThickness: 4 }).setDepth(302));
  const counts = {};
  WHEEL.forEach((s) => (counts[s.label] = (counts[s.label] || 0) + 1));
  Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([label, n], k) => {
      const ly = 206 + k * 34;
      add(scene.add.rectangle(cx + 252, ly, 22, 22, PRIZE_COLOR[label] ?? 0x8d6e63).setOrigin(0, 0.5).setStrokeStyle(2, 0x1b1209).setDepth(302));
      const pct = ((n / WHEEL.length) * 100).toFixed(1).replace('.', ',');
      add(scene.add.text(cx + 282, ly, `${label}: ${pct}%`, { fontFamily: FONT, fontSize: '16px', color: COL.cream, stroke: '#2e1c0f', strokeThickness: 3 }).setOrigin(0, 0.5).setDepth(302));
    });
  const msg = add(scene.add.text(cx, cy + R + 22, '', { fontFamily: EMOJI_FONT, fontSize: '22px', color: '#ffe082', fontStyle: 'bold', align: 'center', stroke: '#2e1c0f', strokeThickness: 5 }).setOrigin(0.5, 0).setDepth(305));
  let spinning = false;
  const spinBtn = add(
    makeButton(scene, cx - 450, cy - 40, 180, 80, `Girar\n(${SPIN_COST} 🥇)`, () => {
      if (spinning) return;
      if (sv.ingots < SPIN_COST) {
        msg.setText('No tienes lingotes de oro suficientes').setColor('#ff8a80');
        return;
      }
      spinning = true;
      sv.ingots -= SPIN_COST;
      save();
      paintInfo();
      msg.setText('');
      const k = Math.floor(Math.random() * WHEEL.length);
      const target = -Math.PI / 2 - (k + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6;
      const base = wheel.rotation - (wheel.rotation % (Math.PI * 2));
      scene.tweens.add({
        targets: wheel,
        rotation: base + Math.PI * 2 * 6 + target,
        duration: 3800,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          const prize = WHEEL[k];
          applyPrize(sv, prize.give);
          paintInfo();
          msg.setText(`¡Te ha tocado: ${prize.label}!${prize.give.ticket ? '\nLo tienes en tus tiquets' : ''}`).setColor('#ffe082');
          spinning = false;
        },
      });
    }, { fontSize: 22, fill: 0x2d6a4f, depth: 306 })
  );
  add(makeButton(scene, cx - 450, cy + 60, 180, 56, 'Cerrar', () => !spinning && close(), { fontSize: 20, fill: 0x5b4636, depth: 306 }));
  return spinBtn;
}

// ---------------------------------------------------------------- inventario de tiquets
export function openTickets(scene, sv, onClose) {
  prep(sv);
  const objs = [];
  const add = (o) => (objs.push(o), o);
  const draw = () => {
    objs.forEach((o) => o.destroy && o.destroy());
    objs.length = 0;
    add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.72).setOrigin(0, 0).setDepth(300).setInteractive());
    add(woodPanel(scene, W / 2 - 330, 80, 660, 570, 301, 16));
    add(title(scene, W / 2, 122, 'Tus tiquets', 34).setDepth(302));
    add(scene.add.text(W / 2, 152, 'Pulsa «Usar» para activarlo en la próxima partida (uno de cada tipo por partida)', { fontFamily: FONT, fontSize: '15px', color: COL.cream, stroke: '#2e1c0f', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(302));
    let y = 190;
    for (const [id, tk] of Object.entries(TICKETS)) {
      const n = sv.tickets[id] || 0;
      const active = !!sv.activeTickets[id];
      add(scene.add.rectangle(W / 2 - 300, y, 600, 82, 0x2e1c0f, 0.55).setOrigin(0, 0).setStrokeStyle(2, active ? 0x66bb6a : 0xb08d57).setDepth(302));
      const ic = add(scene.add.image(W / 2 - 260, y + 41, 'ic_ticket').setDepth(303));
      ic.setScale(0.9);
      add(scene.add.text(W / 2 - 215, y + 14, tk.name, { fontFamily: FONT, fontSize: '20px', color: '#ffe082', fontStyle: 'bold', stroke: '#2e1c0f', strokeThickness: 3 }).setDepth(303));
      const locked = tk.hero && !towerUnlocked(sv, tk.hero);
      add(scene.add.text(W / 2 - 215, y + 46, `Tienes: ${n}${active ? '   ·   ✔ Activo para la próxima partida' : ''}${locked ? '   ·   🔒 desbloquea el héroe en el árbol' : ''}`, { fontFamily: EMOJI_FONT, fontSize: '15px', color: active ? '#a5d6a7' : COL.cream, stroke: '#2e1c0f', strokeThickness: 3 }).setDepth(303));
      const b = add(
        makeButton(scene, W / 2 + 175, y + 14, 110, 54, active ? 'En uso' : 'Usar', () => {
          if (active || n < 1 || locked) return;
          sv.tickets[id] = n - 1;
          sv.activeTickets[id] = true;
          save();
          draw();
        }, { fontSize: 20, fill: 0x2d6a4f, depth: 304 })
      );
      b.setEnabled(!active && n > 0 && !locked);
      y += 92;
    }
    add(makeButton(scene, W / 2 - 90, 572, 180, 50, 'Cerrar', () => {
      objs.forEach((o) => o.destroy && o.destroy());
      if (onClose) onClose();
    }, { fontSize: 20, fill: 0x5b4636, depth: 304 }));
  };
  draw();
}
