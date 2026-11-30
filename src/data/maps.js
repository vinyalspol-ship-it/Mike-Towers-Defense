// Mapas de los niveles 10 a 20: mismo tamaño que los demás (20 x 9 casillas), pero con varias entradas y salidas,
// bifurcaciones, curvas y diagonales, recorridos cortos y obstáculos. Las coordenadas son casillas (columna, fila) y
// pueden ser decimales; -1 y 20 (columnas) o -1 y 9 (filas) quedan fuera de la pantalla: por ahí entran y salen los zombis.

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
// Camino de tramos rectos (con diagonales si los hay)
export const line = (...pts) => pts;
// Une tramos (el último punto de uno y el primero del siguiente no se repiten)
export const chain = (...parts) => {
  const out = [];
  for (const p of parts) for (const pt of p) if (!out.length || out[out.length - 1][0] !== pt[0] || out[out.length - 1][1] !== pt[1]) out.push(pt);
  return out;
};

// ---- Nivel 10 · Trono del Rey: dos entradas, un cruce central y dos salidas (4 recorridos)
const hub10 = [9.5, 4];
const in10 = [curve([[-1, 2], [3, 2], [6.5, 3], hub10]), curve([[-1, 6], [3, 6], [6.5, 5], hub10])];
const out10 = [curve([hub10, [12.5, 2.8], [16, 1], [20, 1]]), curve([hub10, [12.5, 5.2], [16, 7], [20, 7]])];
export const MAP10 = { routes: in10.flatMap((a) => out10.map((b) => chain(a, b))), obst: [[8, 2], [11, 2], [8, 6], [11, 6], [9, 0], [10, 8], [5, 4], [14, 4]] };

// ---- Nivel 11 · Cumbres: una S larga que sube y baja, y un pasillo que la cruza desde arriba hasta abajo
export const MAP11 = {
  routes: [
    curve([[-1, 6], [3.5, 6], [6, 2.5], [10.5, 2], [13, 6], [17, 6.5], [20, 3.5]]),
    curve([[12.5, -1], [11.5, 2.2], [9, 4.5], [10, 7], [10.5, 9]]),
  ],
  obst: [[6, 5], [8, 3], [14, 2], [15, 4], [4, 3], [17, 4], [12, 7], [7, 7], [1, 3]],
};

// ---- Nivel 12 · Laberinto: dos caminos en diagonal que se cruzan en el centro
export const MAP12 = {
  routes: [
    curve([[-1, 2], [4, 2], [8, 5.5], [12, 5.5], [16, 2], [20, 2]]),
    curve([[-1, 6], [5, 6], [9, 3], [13, 3], [16.5, 6.5], [20, 6.5]]),
  ],
  obst: [[10, 4], [10, 2], [10, 7], [6, 4], [14, 4], [2, 4], [18, 4], [7, 0], [13, 8], [16, 4]],
};

// ---- Nivel 13 · Bifurcación: una entrada y tres salidas
export const MAP13 = {
  routes: [
    curve([[-1, 4], [5, 4], [8, 1.5], [13, 1.5], [16.5, 1], [20, 1]]),
    curve([[-1, 4], [6, 4], [10, 5], [14, 3], [20, 4]]),
    curve([[-1, 4], [5, 4], [8, 6.8], [13, 6.8], [16.5, 7], [20, 7]]),
  ],
  obst: [[8, 3], [8, 5], [11, 3], [12, 5], [16, 5], [16, 3], [3, 2], [3, 6], [18, 4]],
};

// ---- Nivel 14 · Tres pasillos: tres entradas por arriba que se cruzan y salen por abajo
export const MAP14 = {
  routes: [
    curve([[4, -1], [4, 2], [8, 4], [8.5, 9]]),
    curve([[10, -1], [10, 2.5], [6, 5], [4, 9]]),
    curve([[16, -1], [16, 3], [12.5, 5], [12.5, 9]]),
  ],
  obst: [[6, 2], [7, 6], [2, 4], [13, 2], [18, 5], [10, 6], [15, 7], [2, 7], [18, 1], [11, 4]],
};

// ---- Nivel 15 · Fortaleza: el camino rodea un bloque central (muralla) y vuelve a juntarse
const fort = (a) => curve([[-1, 4], [4, 4], [7, a ? 1.3 : 6.7], [13, a ? 1.3 : 6.7], [16, 4], [20, 4]]);
export const MAP15 = {
  routes: [fort(true), fort(false)],
  obst: [[8, 3], [9, 4], [10, 3], [11, 4], [12, 3], [8, 5], [10, 5], [12, 5], [6, 4], [14, 4], [18, 2], [18, 6]],
};

// ---- Nivel 16 · Rodeos: dos caminos diagonales que se cruzan
export const MAP16 = {
  routes: [
    curve([[-1, 2], [5, 2], [9, 3.5], [13, 3.5], [16, 7], [20, 7]]),
    curve([[-1, 6], [6, 6], [10, 4.5], [14, 4.5], [17, 0.8], [20, 0.8]]),
  ],
  obst: [[11, 4], [8, 5], [12, 2], [4, 3], [15, 5], [18, 4], [3, 5], [7, 1], [13, 6], [1, 4]],
};

// ---- Nivel 17 · Dragón: una serpiente con curvas cerradas y un pasillo que baja por la derecha
export const MAP17 = {
  routes: [
    curve([[-1, 6], [3, 6], [3, 2], [8, 2], [8, 6], [13, 6], [13, 2.5], [17, 2.5], [17, 5], [20, 5]]),
    curve([[16.5, -1], [16.5, 1], [15.5, 4], [15, 9]]),
  ],
  obst: [[5, 4], [10, 4], [15, 1], [6, 7], [11, 7], [1, 3], [19, 7], [10, 1], [5, 0], [17, 7]],
};

// ---- Nivel 18 · Gran muralla: tres entradas que confluyen en el centro y una sola salida
export const MAP18 = {
  routes: [
    curve([[-1, 2], [5, 2], [9, 3], [12, 4], [16, 4], [20, 4]]),
    curve([[-1, 6], [5, 6], [9, 5], [12, 4], [16, 4], [20, 4]]),
    curve([[14, -1], [14, 2], [16, 4], [20, 4]]),
  ],
  obst: [[8, 4], [11, 2], [11, 6], [3, 4], [6, 3], [6, 5], [14, 6], [17, 2], [17, 6], [2, 2]],
};

// ---- Nivel 19 · Cuatro caminos: dos entradas, dos salidas y los caminos se cruzan en el centro (4 recorridos)
const in19 = [curve([[-1, 2], [4, 2], [8, 3.5]]), curve([[-1, 6], [4, 6], [8, 5]])];
const out19 = [curve([[8, 4.2], [12, 2.5], [16, 1.2], [20, 1.2]]), curve([[8, 4.2], [12, 5.5], [16, 7], [20, 7]])];
export const MAP19 = {
  routes: in19.flatMap((a) => out19.map((b) => chain(a, b))),
  obst: [[6, 4], [10, 4], [13, 4], [4, 4], [10, 1], [10, 7], [17, 4], [2, 4], [6, 0], [14, 8]],
};

// ---- Nivel 20 · Trono del Emperador: tres entradas hacia el trono central y dos salidas
export const MAP20 = {
  routes: [
    curve([[-1, 2], [5, 2], [8, 4], [12, 4], [15, 2], [20, 2]]),
    curve([[-1, 6], [5, 6], [8, 4], [12, 4], [15, 6], [20, 6]]),
    curve([[10, -1], [10, 2], [12, 4], [15, 6], [20, 6]]),
  ],
  obst: [[10, 5], [10, 6], [6, 3], [6, 5], [13, 3], [14, 5], [3, 4], [17, 4], [8, 1], [8, 7], [16, 1]],
};
