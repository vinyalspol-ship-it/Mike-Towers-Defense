// Mapas de los niveles 10 a 20: mismo tamaño que los demás (20 x 9 casillas), pero con varias entradas y salidas,
// bifurcaciones, curvas y diagonales, recorridos largos con vueltas que se entrecruzan y obstáculos.
// Las coordenadas son casillas (columna, fila) y pueden ser decimales; -1 y 20 (columnas) o -1 y 9 (filas) quedan fuera
// de la pantalla: por ahí entran y salen los zombis.

// Curva suave (Catmull-Rom) que pasa por los puntos de control; devuelve muchos puntos pequeños (tramos de ~0,3 casillas).
export function curve(ctrl, step = 0.3) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([+f(p0[0], p1[0], p2[0], p3[0]).toFixed(3), +f(p0[1], p1[1], p2[1], p3[1]).toFixed(3)]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}
// Zigzag horizontal: n tramos entre las columnas a y b, alternando entre las filas hi y lo (first = 'hi' o 'lo': por dónde empieza)
const zz = (a, b, n, hi, lo, first = 'hi') =>
  Array.from({ length: n + 1 }, (_, i) => [+(a + ((b - a) * i) / n).toFixed(2), (i % 2 === 0) === (first === 'hi') ? hi : lo]);
// Zigzag vertical: n tramos entre las filas y0 e y1, alternando entre las columnas c1 y c2 (first = 'c1' o 'c2')
const zv = (c1, c2, y0, y1, n, first = 'c1') =>
  Array.from({ length: n + 1 }, (_, i) => [(i % 2 === 0) === (first === 'c1') ? c1 : c2, +(y0 + ((y1 - y0) * i) / n).toFixed(2)]);
// Une tramos (el último punto de uno y el primero del siguiente no se repiten)
export const chain = (...parts) => {
  const out = [];
  for (const p of parts) for (const pt of p) if (!out.length || out[out.length - 1][0] !== pt[0] || out[out.length - 1][1] !== pt[1]) out.push(pt);
  return out;
};
const HI = 1.8;
const LO = 6.2;

// ---- Nivel 10 · Trono del Rey: dos entradas, un cruce central y dos salidas (4 recorridos). Los tramos de cada lado se cruzan.
const in10 = [
  curve([[-1, HI], [2, HI], [4.5, LO], [6.5, HI], [8.2, 4], [9.5, 4]]),
  curve([[-1, LO], [2, LO], [4.5, HI], [6.5, LO], [8.2, 4], [9.5, 4]]),
];
const out10 = [
  curve([[9.5, 4], [10.8, 4], [12.5, LO], [14.5, HI], [17, LO], [20, LO]]),
  curve([[9.5, 4], [10.8, 4], [12.5, HI], [14.5, LO], [17, HI], [20, HI]]),
];
export const MAP10 = { routes: in10.flatMap((a) => out10.map((b) => chain(a, b))), obst: [[8, 2], [11, 2], [8, 6], [11, 6], [9, 0], [10, 8]] };

// ---- Nivel 11 · Cumbres: una serpiente de cuatro vueltas y un pasillo que la cruza de arriba abajo en zigzag
export const MAP11 = {
  routes: [
    curve([[-1, 6], [1, 6], ...zz(3, 16, 4, 1.8, 6.2, 'lo'), [20, 3.5]]),
    curve([[13, -1], [13, 0.9], [7, 2.3], [14, 4.5], [7, 6.5], [10.5, 7.8], [10.5, 9]]),
  ],
  obst: [[9, 4], [15, 2], [4, 3], [17, 7], [8, 0], [14, 8]],
};

// ---- Nivel 12 · Laberinto: dos serpientes en zigzag con fases opuestas que se cruzan cinco veces
export const MAP12 = {
  routes: [
    curve([[-1, 2], [1, 2], ...zz(3, 16, 5, 2, 6, 'hi'), [20, 6]]),
    curve([[-1, 6], [1, 6], ...zz(3, 16, 5, 2, 6, 'lo'), [20, 2]]),
  ],
  obst: [[2, 4], [9, 0], [10, 8], [18, 4], [6, 0], [13, 8]],
};

// ---- Nivel 13 · Bifurcación: una entrada que se abre en tres zigzags de distinta altura, con tres salidas
export const MAP13 = {
  routes: [
    curve([[-1, 4], [1.5, 4], ...zz(4, 16, 4, 0.9, 4.6, 'hi'), [18.5, 1.5], [20, 1.2]]),
    curve([[-1, 4], [1.5, 4], ...zz(4, 16, 4, 2.6, 5.6, 'lo'), [18.5, 4], [20, 4]]),
    curve([[-1, 4], [1.5, 4], ...zz(4, 16, 4, 3.6, 7.2, 'lo'), [18.5, 6.5], [20, 7]]),
  ],
  obst: [[2, 2], [2, 6], [10, 0], [10, 8], [18, 1], [18, 7]],
};

// ---- Nivel 14 · Tres pasillos: tres entradas por arriba que bajan en zigzag, se cruzan y salen por abajo
export const MAP14 = {
  routes: [
    curve([[4, -1], [4, 0.8], ...zv(1.5, 7.5, 1.6, 7.2, 4, 'c2'), [4, 9]]),
    curve([[10, -1], [10, 0.8], ...zv(7, 13, 1.6, 7.2, 4, 'c1'), [10, 9]]),
    curve([[16, -1], [16, 0.8], ...zv(12.5, 18, 1.6, 7.2, 4, 'c2'), [16, 9]]),
  ],
  obst: [[1, 1], [1, 7], [19, 7], [19, 1], [10, 4], [7, 8]],
};

// ---- Nivel 15 · Fortaleza: dos recorridos en zigzag que rodean los muros centrales y se cruzan, y una única salida
export const MAP15 = {
  routes: [
    curve([[-1, 4], [1.5, 4], ...zz(3.5, 15.5, 4, 0.9, 4.4, 'hi'), [18, 4], [20, 4]]),
    curve([[-1, 4], [1.5, 4], ...zz(3.5, 15.5, 4, 3.6, 7.3, 'lo'), [18, 4], [20, 4]]),
  ],
  obst: [[8, 4], [10, 4], [12, 4], [9, 2], [11, 6], [17, 2], [17, 6]],
};

// ---- Nivel 16 · Rodeos: dos caminos con grandes oscilaciones que se cruzan, con entradas y salidas opuestas
export const MAP16 = {
  routes: [
    curve([[-1, 2], [1, 2], ...zz(3, 17, 4, 1.2, 7, 'hi'), [20, 7]]),
    curve([[-1, 6], [1, 6], ...zz(3, 17, 4, 1.2, 7, 'lo'), [20, 1.2]]),
  ],
  obst: [[2, 4], [8, 4], [14, 4], [6, 0], [13, 8], [10, 0]],
};

// ---- Nivel 17 · Dragón: una serpiente de cuatro curvas y otra, más corta, que baja en zigzag por la derecha
export const MAP17 = {
  routes: [
    curve([[-1, 6], [1, 6], ...zz(3, 15, 4, 1.5, 6.5, 'lo'), [17.5, 4], [20, 5]]),
    curve([[16.5, -1], [16.5, 0.9], [12.5, 2.2], [18, 3.8], [12.5, 5.4], [18, 6.8], [15, 7.8], [15, 9]]),
  ],
  obst: [[9, 4], [5, 0], [11, 8], [1, 3], [19, 7], [8, 0]],
};

// ---- Nivel 18 · Gran muralla: tres entradas en zigzag que confluyen y una cola en zigzag hasta la única salida
const tail18 = [[12, 4], ...zz(13.5, 18, 2, 2.6, 5.4, 'hi'), [20, 5.4]];
export const MAP18 = {
  routes: [
    curve([[-1, 2], [1, 2], ...zz(2.5, 9, 3, 1.3, 4.3, 'hi'), ...tail18]),
    curve([[-1, 6], [1, 6], ...zz(2.5, 9, 3, 3.7, 6.7, 'lo'), ...tail18]),
    curve([[14, -1], [14, 0.8], ...zv(10.5, 15.5, 1.5, 5, 3, 'c2'), ...tail18]),
  ],
  obst: [[3, 4], [16, 0], [17, 8], [19, 4], [1, 4], [7, 4]],
};

// ---- Nivel 19 · Cuatro caminos: dos entradas, dos salidas y 4 recorridos con tramos que se cruzan en cada lado
const in19 = [
  curve([[-1, 2], [1, 2], ...zz(2.5, 8.5, 2, 1.5, 6.5, 'hi'), [9.5, 4]]),
  curve([[-1, 6], [1, 6], ...zz(2.5, 8.5, 2, 1.5, 6.5, 'lo'), [9.5, 4]]),
];
const out19 = [
  curve([[9.5, 4], ...zz(11, 17, 2, 1.5, 6.5, 'lo'), [20, 7]]),
  curve([[9.5, 4], ...zz(11, 17, 2, 1.5, 6.5, 'hi'), [20, 1.2]]),
];
export const MAP19 = {
  routes: in19.flatMap((a) => out19.map((b) => chain(a, b))),
  obst: [[9, 0], [10, 8], [4, 4], [15, 4], [2, 4], [18, 4]],
};

// ---- Nivel 20 · Trono del Emperador: tres entradas hacia el trono central y dos salidas
export const MAP20 = {
  routes: [
    curve([[-1, 2], [1, 2], [3, HI], [7, LO], [9, 4], [11, 4], [13, HI], [15.5, LO], [18, HI], [20, HI]]),
    curve([[-1, 6], [1, 6], [3, LO], [7, HI], [9, 4], [11, 4], [13, LO], [15.5, HI], [18, LO], [20, LO]]),
    curve([[10, -1], [10, 0.8], [7, 2.2], [11.5, 3.6], [13, LO], [15.5, HI], [18, LO], [20, LO]]),
  ],
  obst: [[10, 6], [10, 2], [3, 4], [17, 4], [8, 0], [8, 8]],
};
