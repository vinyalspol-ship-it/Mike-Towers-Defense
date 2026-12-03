// Ficha de habilidades de todos los héroes: texto del juego + mecánica programada (sacada del código a 2026-11-28).
import fs from 'fs';
const SRC = 'file:///C:/Users/Pol/Desktop/Zombies%20Must%20Come%20Down%20-%20TWD/src/';
const { TOWERS, TOWER_ORDER } = await import(SRC + 'data/towers.js');
const { DTYPES, HERO_DTYPE, isAntiAir } = await import(SRC + 'data/damage.js');
const OUT = new URL('./out/fichas-habilidades.html', import.meta.url);
fs.mkdirSync(new URL('./out/', import.meta.url), { recursive: true });

// Datos base reales (stats sin mejoras)
const BASE = {
  barbaro: 'Daño 16 por golpe, 1 golpe por segundo, alcance 95 en un cono de 72 grados delante de él (golpea a todos los zombis del cono). Crítico: 5% de probabilidad, x2 de daño.',
  elfo: 'Daño 9 por flecha, una salva cada 0,8 s (1,25 por segundo), alcance 212. Las flechas son proyectiles que persiguen a su objetivo.',
  alquimista: 'Lanza una poción cada 2,4 s a un zombi a 161 de distancia como máximo. La poción deja una zona de radio 40 durante 3 s que hace 9 de daño por segundo (en dos golpes de 4,5 cada 0,5 s) a todos los zombis de dentro.',
  mago: 'Lanza un hechizo cada 1,6 s a un zombi a 115 de distancia como máximo. Al impactar explota en un radio de 50 y hace 18 de daño a todos los de la explosión.',
  lancero: 'Una estocada cada 3 s: la lanza sale en línea recta hacia su objetivo, llega a 135 de distancia y hace 80 de daño a TODOS los zombis de la línea (ancho 16).',
  monje: 'Un rayo de luz cada 1,1 s al zombi elegido por prioridad, a 170 de distancia como máximo: 7 de daño. Aura de 150 de radio para las mejoras del camino A.',
  ingeniero: 'Dispara un tornillo cada 1,3 s: 12 de daño a un zombi a 140 de distancia como máximo. Su fuerza está en las trampas, torretas y el golem de las mejoras.',
  asedio: 'Lanza una roca cada 2,8 s a un zombi entre 85 y 340 de distancia (no puede atacar lo que está a menos de 85). La roca tarda 0,9 s en caer y explota en un radio de 50 con 120 de daño.',
  midas: 'Rayo dorado cada 1,4 s: 5 de daño (ignora resistencias) a un zombi a 175 de distancia como máximo. Su papel es la economía.',
  nigromante: 'Una bola de sangre cada 3,2 s: sale despacio y acelera hasta impactar a un zombi a 190 de distancia como máximo. Hace 95 de daño de oscuridad.',
  druida: 'Una hoja cada 1,2 s: 11 de daño natural a un zombi a 170 de distancia como máximo.',
};

// Mecánica detallada de cada mejora (lo que hace el código)
const M = {
  barbaro: {
    A: [
      'Divide el tiempo entre golpes entre 1,3 (ataca un 30% más rápido): de 1 golpe por segundo a 1,3.',
      'Alcance x1,25: de 95 a unos 119.',
      'El cono de 72 grados pasa a ser un círculo completo: golpea a todos los zombis a su alcance, también los de detrás.',
      'Cuando un golpe del Bárbaro mata a un zombi, durante los 5 s siguientes sus críticos hacen x5 en lugar de x2 (o x3). Se ve con partículas rojas. Cada baja reinicia los 5 s.',
    ],
    B: [
      'Daño x1,25: de 16 a 20 por golpe.',
      'Alcance, daño y velocidad de ataque x1,2 cada uno (se suma a las otras mejoras).',
      'El objetivo principal del golpe retrocede 15,4 píxeles en el camino. Solo un zombi por golpe. No afecta a jefes, minijefes ni inmunes al empuje, y a los pesados como mucho 3 veces.',
      'Habilidad activa, recarga 26 s. Durante 6 s todos los héroes atacan un 30% más rápido (tiempo entre ataques / 1,3) y los Bárbaros hacen x2 de daño.',
    ],
    C: [
      'Probabilidad de crítico +20%: del 5% al 25%.',
      'Los críticos multiplican el daño x3 en lugar de x2.',
      'Cuenta los golpes normales: después de 3 golpes normales, el siguiente es triple (tres golpes seguidos, a los 0, 0,13 y 0,26 s), y el contador vuelve a empezar.',
      'x4 de daño contra jefes y minijefes (se multiplica con el crítico).',
    ],
  },
  elfo: {
    A: [
      'Tiempo entre salvas / 1,35: de 0,8 s a unos 0,59 s.',
      'Cuenta los zombis que hay dentro de su alcance al disparar: +5% de daño por cada uno, hasta x2 como máximo (20 zombis).',
      'Las flechas pasan a hacer daño de oscuridad en vez de normal (x1,5 contra los que resisten la luz; ya no ignoran resistencias). +1 de penetración. x2 de daño a jefes y minijefes.',
      'x3 de daño a los zombis que tienen menos del 35% de su vida máxima.',
    ],
    B: [
      'Alcance +20% (se suma con Ojo de halcón: +60% en total).',
      'Cada salva dispara 2 flechas en lugar de 1; la segunda va al siguiente zombi de su lista de prioridad.',
      'Alcance +40% más y 30% de probabilidad de crítico (x2 de daño). Sin esta mejora el Elfo no hace críticos.',
      'Habilidad activa, recarga 17 s. Cae una flecha del cielo sobre cada zombi del mapa: a los 0,42 s le hace 2,5 veces el daño del Elfo ignorando resistencias. Además, durante 5 s todos los Elfos disparan el doble de rápido.',
    ],
    C: [
      '+1 de penetración: al impactar, si hay otro zombi alineado (a menos de 230 y casi en la misma dirección), la flecha sigue hacia él. Si no hay ninguno, sigue recta hasta salir del mapa y puede dar a lo que se cruce.',
      'Cada flecha ralentiza un 25% durante 1,5 s (no afecta a los inmunes a ralentizar).',
      'Al atravesar, la flecha busca el zombi más cercano por delante (hasta 260 de distancia y 80 grados de desvío) y gira hacia él en curva. Necesita penetración para funcionar.',
      '+3 de penetración: cada flecha puede atravesar 3 zombis más.',
    ],
  },
  alquimista: {
    A: [
      'Radio de la zona x1,3: de 40 a 52.',
      'La zona dura 3 s más: de 3 a 6 s.',
      'Tiempo entre pociones / 1,3: de 2,4 s a unos 1,85 s.',
      'Al caer, la poción explota en un radio de 70 con 3 veces el daño por segundo de la zona (golpe único), además de dejar la zona.',
    ],
    B: [
      'Daño de la zona x1,3: de 9 a 11,7 por segundo.',
      'Cuenta las pociones: cada 3ª poción es dorada. Los zombis que pasan por su zona se vuelven dorados 6 s (+30% de suministros al morir, no acumulable).',
      'Lanza 2 pociones a la vez: la segunda va al siguiente zombi de la lista de prioridad.',
      'Habilidad activa, recarga 25 s. Lanza una poción enorme al punto con más zombis juntos: zona de radio 280 durante 4 s con la mitad de su daño por segundo. Los zombis de dentro quedan dorados 15 s y su resistencia normal (armadura) se reduce a la mitad durante esos 15 s.',
    ],
    C: [
      'Alcance de lanzamiento x1,2: de 161 a unos 193.',
      'Los zombis dentro de la zona reciben +20% de daño de todos los héroes durante 3 s (se renueva mientras sigan dentro).',
      'La zona envenena: 6 de daño de veneno por segundo durante 7 s. No se acumula: un zombi ya envenenado no se vuelve a envenenar hasta que se le pasa. Los inmunes al veneno no lo sufren.',
      'El veneno hace x5: 30 de daño por segundo durante 7 s.',
    ],
  },
  mago: {
    A: [
      'Radio de explosión x1,25: de 50 a 62,5.',
      'Tiempo entre hechizos / 1,2: de 1,6 s a unos 1,33 s.',
      'Al impactar, el hechizo suelta 4 fragmentos en abanico hacia delante (en la dirección en que iba). Cada fragmento recorre 170 píxeles, atraviesa a todos los zombis que toca y les hace la mitad del daño del hechizo.',
      'Cada 5º hechizo lleva un aura de luz: mientras vuela, daña a los zombis a menos de 60 (5,4 veces su daño por segundo) y al impactar deja una zona de luz 2,5 s (2,88 veces su daño por segundo). Daño de luz.',
    ],
    B: [
      'Daño x1,25: de 18 a 22,5 por hechizo.',
      'Cada 3er hechizo es un disparo volcánico: x2 de daño, radio x1,3 y prende fuego 3 s (quemadura de 6 de daño de fuego por segundo). Daño de fuego.',
      'Los zombis que mueren mientras arden explotan en un radio de 55 con el 60% del daño del disparo que los prendió.',
      'Habilidad activa, recarga 15 s. Carga una bola sobre su cabeza durante 5 s y luego se divide en 3 orbes que van en curva hacia los 3 zombis con más vida (uno detrás de otro, 1 s de diferencia). Cada orbe hace 15 veces el daño de un hechizo (el primero, 30 veces), daño de luz, y congela 6 s a su zombi, también a jefes y minijefes.',
    ],
    C: [
      'Cada impacto ralentiza un 25% durante 8 s a los zombis de la explosión. No se acumula.',
      'Alcance x1,3: de 115 a unos 150.',
      'Tras cada hechizo, a los 0,25 s lanza un segundo hechizo (con el mismo efecto gélido) al primer zombi de su lista.',
      'Cada 4 s, si tiene zombis a su alcance, lanza un rayo eléctrico que salta casi al instante (cada 0,06 s) entre hasta 14 zombis, buscando cada vez el más cercano a menos de 235. Cada salto hace 3,6 veces el daño de un hechizo, daño eléctrico.',
    ],
  },
  lancero: {
    A: [
      'Alcance x1,2: de 135 a 162.',
      'La estocada ancla al primer zombi que atraviesa: lo inmoviliza 3 s (jefes 1 s; minijefes e inmunes, no). Como mucho 4 veces por zombi.',
      'Los zombis anclados quedan marcados 4 s: reciben x1,4 de daño de todos los héroes.',
      'Cada 10 s clava picas en el camino delante de su objetivo: zona de radio 44 durante 6 s que ralentiza un 40% y hace daño (0,8 veces el suyo por segundo).',
    ],
    B: [
      'La lanza llega el doble de lejos (270) aunque solo elige objetivos a su alcance normal.',
      'La lanza vuelve a su mano y golpea otra vez, con el 80% del daño, a los zombis de la línea.',
      'Cada 4º lanzamiento son 5 lanzas en abanico (separadas unos 14 grados).',
      'Habilidad activa, recarga 28 s. 6 lanzas fantasma salen en abanico hacia el zombi más adelantado, vuelan durante 9 s y rebotan hasta 5 veces en los bordes del mapa. Cada una hace 2,5 veces su daño a cada zombi que toca (como mucho una vez cada 0,5 s al mismo zombi).',
    ],
    C: [
      'El zombi más adelantado de la línea recibe x1,4 de daño.',
      'El zombi con más vida a su alcance recibe x1,5 de daño si está en la línea de la estocada.',
      'Cada baja suma 1 de combo (máximo 3). El siguiente ataque con combo hace x3 de daño y llega un 20% más lejos por cada punto, y el combo vuelve a 0.',
      'x3 de daño a los zombis con armadura propia, a los jefes y a los minijefes.',
    ],
  },
  monje: {
    A: [
      'Los héroes a menos de 150 del Monje atacan un 10% más rápido. No se acumula con otros Monjes.',
      'El aura también da +10% de daño a esos héroes.',
      'Los zombis dentro del aura (150) van un 15% más lentos.',
      'Automático cada 30 s (si hay zombis): marca con una columna de luz a los 5 zombis con más vida y, 2 s después, les hace 20 veces su daño (luz) y los deja marcados 10 s (x1,25 de daño recibido).',
    ],
    B: [
      'x1,5 de daño a los zombis que ya han perdido algo de vida.',
      'Al empezar cada oleada da 10 suministros por cada héroe colocado en el mapa (el Monje incluido).',
      'Si una oleada termina sin que ningún zombi llegue al castillo, +2 vidas.',
      'Habilidad activa, recarga 50 s. El héroe más cercano al Monje asciende 10 s: x2 de daño y ataca el doble de rápido. Se ve un 10% más grande, con halo dorado y partículas de luz.',
    ],
    C: [
      'Cada 4 s aturde 0,5 s a un zombi a su alcance (según su prioridad). No afecta a minijefes, jefes (como mucho 1 s) ni inmunes al aturdimiento.',
      'El aturdimiento pasa a durar 2 s.',
      'Cada 0,25 s, los zombis a su alcance con menos del 15% de vida (no jefes ni minijefes) mueren al instante y explotan en luz: 40 de daño en un radio de 60.',
      'Cada vez que aturde a un zombi, aturde también (el mismo tiempo) a los 3 zombis más cercanos a él, a menos de 110.',
    ],
  },
  ingeniero: {
    A: [
      'Coloca un cepo cada 10 s en un punto del camino a menos de 190 del Ingeniero, hasta 3. El primer zombi de tierra que lo pisa queda aturdido 3 s y el cepo desaparece.',
      'Coloca 3 minas en el camino cerca de él. Al pisarlas un zombi de tierra, explotan en un radio de 62 (45 de daño, más con las mejoras de nivel 3 y 4) y 6 s después se colocan de nuevo en otro punto.',
      'Hasta 6 cepos, y ya no desaparecen: se rearman solos 10 s después de activarse.',
      'Cada mina, al explotar, lanza 4 explosiones más en cruz (a 55 píxeles, radio 40) con x1,5 de daño.',
    ],
    B: [
      'Monta 1 torreta de ballesta debajo del Ingeniero: 9 de daño cada 1,1 s a un zombi a menos de 215.',
      '2 torretas más, a los lados (3 en total). Cada una apunta a un zombi distinto si puede.',
      'Cada torreta gana un efecto: la de abajo dispara 3 virotes (al 80% del daño); la izquierda lanza un cepo que aturde 5 s (dispara cada 3 s); la derecha prende fuego 4 s (8 de daño de fuego por segundo).',
      'Habilidad activa, recarga 24 s. Durante 8 s todo lo del Ingeniero (él, torretas, minas y golem) dispara x3 más rápido o hace x3.',
    ],
    C: [
      'Aparece el botón «Mover héroe» en su panel: pausa la partida y deja recolocar a cualquier héroe en otro sitio válido. Una vez por oleada.',
      'El Ingeniero y los héroes a menos de 200 de él tienen +15% de alcance. No se acumula.',
      'Cada zombi que muere dentro de su alcance da +1 suministro. Si hay dos Ingenieros con Chatarrero que lo cubren, +2 (máximo).',
      'Cada 40 s (el primero a los 22 s) durante una oleada aparece un golem en el punto del camino más cercano al Ingeniero. Dura 30 s, se mueve por el camino hacia el zombi más cercano y cada 1,2 s le lanza un trozo de chatarra (18 de daño, más con las mejoras) a menos de 161. No ataca a voladores.',
    ],
  },
  asedio: {
    A: [
      'Daño x1,4: de 120 a 168 por roca.',
      'Tras caer, la roca rebota hacia el zombi más cercano al impacto (fuera de la explosión y a menos de 150) y 0,35 s después explota allí con el 70% del daño y el 80% del radio. Si no hay ninguno cerca, no rebota.',
      'Cada 4ª roca, al explotar, lanza 8 explosiones pequeñas en anillo alrededor (a 75 píxeles, radio 30, 50% del daño).',
      'Cada disparo lanza además 2 rocas más, con el mismo daño, a zombis al azar de su alcance.',
    ],
    B: [
      'Las rocas prenden fuego 8 s a los zombis de la explosión: quemadura de 6 de daño de fuego por segundo.',
      'Cada 3er disparo es un barril: radio de explosión x2.',
      'Los zombis que están ardiendo reciben +50% de daño de sus rocas.',
      'Habilidad activa, recarga 30 s. Lanza 12 rocas rápidas (una cada 0,42 s, unos 5 s) sobre los 4 zombis más adelantados, cada una con x1,5 de daño.',
    ],
    C: [
      'Alcance x1,25: de 340 a 425.',
      'Apunta a donde estará el zombi cuando caiga la roca (según su velocidad), así que no falla contra los rápidos.',
      'Sus rocas ignoran el 50% de la resistencia normal (armadura) de los zombis.',
      'Cada 8 s, además de sus disparos, lanza un obús con x10 de daño al zombi con más vida de su alcance, que queda aturdido 5 s (jefes y minijefes, 1 s).',
    ],
  },
  midas: {
    A: [
      'Cada 5 s vuelve dorado a un zombi de su alcance que no lo sea (no minijefes). Dorado: da +30% de suministros al morir; dura 10 minutos (en la práctica, el resto de la partida).',
      'Los zombis dorados reciben +20% de daño de todos los héroes.',
      'El Toque también funciona con minijefes, y al dorarlos los aturde 5 s.',
      'Cuando muere un zombi dorado, vuelve dorados a los zombis a menos de 90 de él.',
    ],
    B: [
      'Las mejoras de los héroes a menos de 150 del Rey Midas cuestan un 10% menos. No se acumula con otro Rey Midas.',
      'Cada zombi que muere en su alcance guarda 1 suministro en su inventario. Hay que recogerlo con el botón «Recaudar» de su panel.',
      'Al terminar cada oleada, el inventario sin recoger crece un 10% (como mucho +100 por oleada).',
      'Habilidad activa, recarga 40 s. Durante 8 s todos los zombis que mueren dan x2 suministros.',
    ],
    C: [
      'Su ataque pasa a ser una moneda lanzada en línea (14 de daño, cada 1,5 s, hasta 1,1 veces su alcance) que atraviesa a todos los de la línea y vuelve a él 0,4 s después haciendo el 60% del daño.',
      'Lanza dos monedas a la vez, ligeramente separadas.',
      'Suma lo que se ha gastado en mejoras de los héroes a menos de 150: +10% de daño para esos héroes por cada 100 suministros, hasta +200%.',
      'Cuando muere el último zombi de cada oleada, da un cofre de 10 suministros por número de oleada (oleada 8 = 80).',
    ],
  },
  nigromante: {
    A: [
      'Cada zombi que muere a menos de su alcance + 40 tiene un 20% de probabilidad de levantarse como esbirro aliado 10 s: persigue a los zombis a menos de 170 y les hace 12 de daño cada 0,8 s. Máximo 5 esbirros a la vez por Nigromante.',
      'Los esbirros duran 5 s más (15 s) y al acabar explotan en un radio de 60 con 300 de daño.',
      'Hasta 10 esbirros a la vez.',
      'Si muere un jefe o un minijefe cerca, se levanta como gigante aliado durante 12 s: cada 3 s golpea a un zombi cercano con 200 de daño.',
    ],
    B: [
      'Cada nigromante cuenta sus ataques a cada zombi: al 3er ataque lo maldice durante 8 s (se renueva con cada ataque). El maldito recibe +10% de daño de todos los héroes.',
      'Cuando muere un maldito, la maldición salta a otro zombi al azar del mapa que no esté maldito.',
      'Cada vez que un nigromante ataca a un zombi ya maldito, este pierde además el 3% de su vida máxima (ignora resistencias).',
      'Habilidad activa, recarga 35 s. Todos los zombis malditos explotan a la vez: cada explosión hace el 30% de la vida máxima del maldito a todos los zombis a menos de 70 (ignora resistencias). Solo se puede usar si hay algún maldito.',
    ],
    C: [
      'Cada zombi que muere a menos de su alcance + 40 le da 1 alma (máximo 10; 20 con Tormenta de almas). Se ve un contador encima. Además, cada Nigromante con esta mejora suma 1 alma global (máximo 40), que usa Poder de las almas.',
      'Los nigromantes con esta mejora (y sus esbirros) hacen +10% de daño por cada alma global.',
      'Mientras tenga 5 almas o más, su ataque es un rayo de energía oscura en línea (alcance + 60, ancho 16) que golpea a todos los de la línea con x3 de daño. No gasta almas.',
      'Con 5 o más almas el Rayo de almas gana +10% de daño por cada alma a partir de la 5ª (5 almas = +10%, 20 = +160%) y crece en longitud (+5 por alma) y grosor. No gasta almas; el contador de almas se ve encima del Nigromante. Máximo 20 almas.',
    ],
  },
  druida: {
    A: [
      'Cada 6 s inmoviliza 2 s a los 3 zombis más adelantados a menos de su alcance + 20 (jefes 1 s; minijefes e inmunes, no).',
      'Los zombis inmovilizados por las raíces reciben 10 de daño por segundo mientras dura (más con las mejoras de nivel 3 y 4).',
      'Cada raíz deja un arbusto durante 8 s en el sitio: los zombis a menos de 40 van un 25% más lentos.',
      'Durante cada oleada planta un ent en el punto del camino más cercano: cada 0,9 s golpea a todos los zombis a menos de 105 con 20 de daño. Desaparece al acabar la oleada.',
    ],
    B: [
      'Cada 16 s, si no tiene lobo, suelta un lobo durante 8 s: corre hacia el zombi más cercano (velocidad 175) y lo muerde cada 0,5 s (15 de daño).',
      'Suelta 2 lobos a la vez.',
      'Mientras haya lobos suyos en el mapa, los héroes a menos de 200 atacan un 15% más rápido.',
      'Habilidad activa, recarga 28 s. 8 polillas vuelan 12 s en espirales hacia los zombis más cercanos y les hacen 11 de daño cada 0,35 s.',
    ],
    C: [
      'Cada 3er disparo es una astilla afilada con x2 de daño.',
      'Las astillas tienen un 50% de probabilidad de crítico (x2 más).',
      'Todos sus disparos son astillas afiladas.',
      'Si hay un minijefe a su alcance, le dispara a él con 4 proyectiles en vez de 1.',
    ],
  },
};

// ---- Cambios del 2026-11-29 (documento del usuario + ajustes del estudio de daño)
Object.assign(BASE, {
  lancero: 'Una estocada cada 2,4 s: la lanza sale en línea recta hacia su objetivo, llega a 135 de distancia y hace 80 de daño a TODOS los zombis de la línea (ancho 16).',
  ingeniero: 'Dispara un tornillo cada 1,1 s: 20 de daño a un zombi a 140 de distancia como máximo. Su fuerza está en las trampas, torretas y el golem de las mejoras.',
  nigromante: 'Una bola de sangre cada 2,4 s: sale despacio, acelera hacia un zombi a 190 de distancia como máximo y explota en un radio de 50, con 95 de daño de oscuridad a todos los de la explosión.',
  druida: 'Una hoja cada 1 s: 24 de daño natural a un zombi a 170 de distancia como máximo.',
});
const set = (id, P, i, txt) => (M[id][P][i] = txt);
set('barbaro', 'A', 3, 'Con cada ataque lanza un tajo (del tamaño del héroe, unos 60 píxeles de ancho) que sale en la dirección en la que golpea y recorre toda la pantalla a 720 píxeles por segundo. Hace 200 de daño a cada zombi que atraviesa (una vez por zombi) y también alcanza a los voladores.');
set('barbaro', 'B', 3, 'Habilidad activa, recarga 26 s. Durante 6 s todos los héroes hacen +50% de daño, y los Bárbaros x2 (en lugar de +50%). No cambia la velocidad de ataque.');
set('elfo', 'A', 2, 'Las flechas pasan a hacer daño de oscuridad en vez de normal (x1,5 contra los que resisten la luz). +1 de penetración. Cada flecha tiene un 10% de probabilidad de ultracrítico: x10 de daño (sale el texto ULTRA). Si no hay ultracrítico, aún puede hacer crítico normal.');
set('elfo', 'B', 3, 'Habilidad activa, recarga 17 s. Cae una flecha del cielo sobre cada zombi del mapa: a los 0,42 s le hace 2,5 veces el daño del Elfo ignorando resistencias. Además, durante 6 s todos los Elfos tienen +40% de probabilidad de ultracrítico (x10 de daño), que se suma al 10% de Magia oscura.');
set('elfo', 'C', 0, '+2 de penetración: al impactar, si hay otro zombi alineado (a menos de 230 y casi en la misma dirección), la flecha sigue hacia él, hasta 2 veces más. Si no hay ninguno, sigue recta hasta salir del mapa y puede dar a lo que se cruce.');
set('elfo', 'C', 2, 'Al atravesar, la flecha busca el zombi más cercano por delante (hasta 270 de distancia y 110 grados de desvío) y gira hacia él en curva. Necesita penetración para funcionar.');
set('elfo', 'C', 3, '+5 de penetración: cada flecha puede atravesar 5 zombis más.');
set('alquimista', 'A', 3, 'Cuenta sus lanzamientos: tras 6 ataques, la 7ª poción no va a los zombis, sino al héroe más cercano a su alcance, y le duplica el daño durante 8 s (con partículas rojas). No se acumula: si ya la tiene, solo renueva los 8 s. Si no hay ningún héroe cerca, lanza una poción normal.');
set('alquimista', 'B', 1, 'Cuenta las pociones: cada 4ª poción (tras 3 ataques) es dorada. Los zombis que pasan por su zona se vuelven dorados 6 s (+50% de suministros al morir, no acumulable).');
set('alquimista', 'C', 0, 'Alcance de lanzamiento x1,2 (de 161 a unos 193) y daño de la zona x1,2.');
set('alquimista', 'C', 1, 'Los zombis dentro de la zona reciben +25% de daño de todos los héroes durante 3 s (se renueva mientras sigan dentro).');
set('alquimista', 'C', 2, 'La zona envenena: 6 de daño de veneno por segundo durante 10 s. No se acumula: un zombi ya envenenado no se vuelve a envenenar hasta que se le pasa. Los inmunes al veneno no lo sufren.');
set('alquimista', 'C', 3, 'El veneno hace x5: 30 de daño por segundo durante 10 s.');
set('mago', 'A', 3, 'Cada 5º hechizo lleva un aura de luz: mientras vuela, daña a los zombis a menos de 60 (5,4 veces su daño por segundo) y al impactar deja una zona de luz durante 4 s que hace 8 veces su daño por segundo. Daño de luz.');
set('mago', 'B', 2, 'Tres bolas de fuego giran sin parar alrededor del Mago, a 62 píxeles de él. Cada zombi que toca una bola (también voladores) recibe 120 de daño de fuego por segundo mientras la toque.');
set('mago', 'B', 3, 'Habilidad activa, recarga 15 s. Carga una bola sobre su cabeza durante 5 s y luego se divide en 3 orbes que van en curva hacia los 3 zombis con más vida (uno detrás de otro, 1 s de diferencia). Cada orbe hace 20 veces el daño de un hechizo (el primero, 60 veces), daño de luz, y congela 6 s a su zombi, también a jefes y minijefes. El segundo y el tercer orbe hacen además ese daño a todos los zombis a menos de 70.');
set('lancero', 'A', 0, 'Alcance x1,3 (de 135 a unos 176) y un 15% de probabilidad de crítico (x2 de daño) en cada zombi que atraviesa.');
set('lancero', 'B', 2, 'Cada 3er lanzamiento son 5 lanzas en abanico (separadas unos 14 grados).');
set('lancero', 'C', 3, 'Sus estocadas ignoran el 50% de cualquier resistencia de los zombis (de todos los tipos).');
set('monje', 'A', 1, 'El aura también da +20% de daño a esos héroes.');
set('monje', 'A', 2, 'Los zombis dentro del aura van un 15% más lentos, y el aura es un 15% más grande (de 150 a unos 172).');
set('monje', 'A', 3, 'Automático cada 15 s (si hay zombis): marca con una columna de luz a los 5 zombis con más vida y, 2 s después, les hace 60 veces su daño (luz) y los deja marcados 10 s (x1,25 de daño recibido).');
set('monje', 'B', 0, 'Si una oleada termina sin que ningún zombi llegue al castillo, +2 vidas.');
set('monje', 'B', 1, 'Al empezar cada oleada da 15 suministros por cada héroe colocado en el mapa (el Monje incluido).');
set('monje', 'B', 2, 'Si una oleada termina sin que ningún zombi llegue al castillo, da 1 héroe gratis al azar entre los del equipo del nivel. Aparece una carta abajo a la izquierda, encima del panel de comprar héroes, con su icono, el texto GRATIS y un círculo rojo con cuántos quedan de ese tipo. Se coloca arrastrando o tocando la carta, sin gastar suministros, y se queda ahí hasta usarla. Si se vende, solo devuelve lo invertido en sus mejoras.');
set('monje', 'B', 3, 'Habilidad activa, recarga 50 s. El héroe más cercano al Monje asciende 15 s: x2 de daño y ataca el doble de rápido. Se ve un 10% más grande, con halo dorado y partículas de luz.');
set('monje', 'C', 0, 'Cada 2 s aturde 0,5 s a un zombi a su alcance (según su prioridad). No afecta a minijefes, jefes (como mucho 1 s) ni inmunes al aturdimiento.');
set('ingeniero', 'A', 1, 'Coloca 3 minas en el camino cerca de él. Al pisarlas un zombi de tierra, explotan en un radio de 62 (120 de daño, más con las mejoras de nivel 3 y 4) y 4 s después se colocan de nuevo en otro punto.');
set('ingeniero', 'B', 0, 'Monta 1 torreta de ballesta debajo del Ingeniero: 22 de daño cada 1,1 s a un zombi a menos de 215.');
set('ingeniero', 'C', 3, 'Cada 30 s (el primero a los 22 s) durante una oleada aparece un golem en el punto del camino más cercano al Ingeniero. Dura 30 s (así casi siempre hay uno), se mueve por el camino hacia el zombi más cercano y cada 1,2 s le lanza un trozo de chatarra (45 de daño, más con las mejoras) a menos de 161. No ataca a voladores.');
set('midas', 'A', 3, 'Los zombis dorados dan un 20% más de oro y suministros al morir (se suma al +50% del dorado). Cada Rey Midas con esta mejora añade otro +20%, hasta 3 acumulaciones (+60%).');
set('midas', 'B', 2, 'Al terminar cada oleada, el inventario sin recoger crece un 20% (como mucho +100 por oleada).');
set('midas', 'C', 3, 'Cuando muere el último zombi de cada oleada, da un cofre de 15 suministros por número de oleada (oleada 8 = 120).');
set('midas', 'A', 0,'Cada 5 s vuelve dorado a un zombi de su alcance que no lo sea (no minijefes). Dorado: da +50% de suministros al morir; dura 10 minutos (en la práctica, el resto de la partida).');
set('nigromante', 'A', 0, 'Cada zombi que muere a menos de su alcance + 40 tiene un 35% de probabilidad de levantarse como esbirro aliado 10 s: persigue a los zombis a menos de 170 y les hace 30 de daño cada 0,8 s. Máximo 5 esbirros a la vez por Nigromante.');
set('nigromante', 'B', 0, 'Cada nigromante cuenta sus ataques a cada zombi: al 2º ataque lo maldice durante 8 s (se renueva con cada ataque). El maldito recibe +10% de daño de todos los héroes.');
set('nigromante', 'B', 2, 'Cada vez que un nigromante ataca a un zombi ya maldito, este pierde además el 3% de su vida máxima (ignora resistencias). Contra jefes y minijefes, como mucho 300 por ataque.');
set('druida', 'A', 1, 'Los zombis inmovilizados por las raíces reciben 30 de daño por segundo mientras dura (más con las mejoras de nivel 3 y 4).');
set('druida', 'A', 3, 'Durante cada oleada planta un ent en el punto del camino más cercano: cada 0,9 s golpea a todos los zombis a menos de 105 con 50 de daño. Desaparece al acabar la oleada.');
set('druida', 'B', 0, 'Cada 14 s, si no tiene lobo, suelta un lobo durante 12 s: corre hacia el zombi más cercano (velocidad 175) y lo muerde cada 0,5 s (30 de daño).');
set('druida', 'C', 0, 'Cada 3er disparo es una astilla afilada con x3 de daño.');

// ---- Segunda tanda de cambios del usuario (29/11/2026, tarde): Elfo, Alquimista, Mago y Nigromante
BASE.elfo = BASE.elfo.replace('Daño 9 por flecha', 'Daño 8 por flecha');
BASE.alquimista = BASE.alquimista.replace('cada 2,4 s', 'cada 2 s');
set('elfo', 'A', 2, 'Las flechas pasan a hacer daño de oscuridad en vez de normal (x1,5 contra los que resisten la luz). +1 de penetración. Cada flecha tiene un 5% de probabilidad de ultracrítico: x10 de daño (sale el texto ULTRA). Si no hay ultracrítico, aún puede hacer crítico normal.');
set('elfo', 'B', 0, 'Alcance +25% (se suma con Ojo de halcón: +65% en total).');
set('elfo', 'B', 1, 'Cada salva dispara 3 flechas en lugar de 1; las dos nuevas salen con un ángulo de 10 grados respecto a la central (una a cada lado), vuelan en línea recta y golpean a lo que se cruce.');
set('elfo', 'B', 3, 'Habilidad activa, recarga 17 s. Cae una flecha del cielo sobre cada zombi del mapa: a los 0,42 s le hace 5 veces el daño del Elfo ignorando resistencias. Además, durante 6 s todos los Elfos tienen +15% de probabilidad de ultracrítico (x10 de daño), que se suma al 5% de Magia oscura.');
set('elfo', 'C', 2, 'Al atravesar, la flecha busca el zombi más cercano por delante (hasta 280 de distancia y 140 grados de desvío) y gira hacia él en curva. Necesita penetración para funcionar.');
set('elfo', 'C', 3, '+4 de penetración: cada flecha puede atravesar 4 zombis más.');
set('alquimista', 'A', 1, 'La zona dura 3 s más (de 3 a 6 s) y hace el doble de daño.');
set('alquimista', 'A', 2, 'Tiempo entre pociones / 1,3: de 2 s a unos 1,54 s.');
set('alquimista', 'B', 2, 'Lanza 2 pociones: la segunda sale 0,3 s después de la primera y va al último zombi dentro del alcance.');
set('alquimista', 'C', 2, 'La zona envenena: 11 de daño de veneno por segundo durante 10 s. No se acumula: un zombi ya envenenado no se vuelve a envenenar hasta que se le pasa. Los inmunes al veneno no lo sufren.');
set('alquimista', 'C', 3, 'El veneno hace x5: 55 de daño por segundo durante 10 s.');
set('mago', 'A', 3, 'Cada 4º hechizo lleva un aura de luz: mientras vuela, daña a los zombis a menos de 60 (5,4 veces su daño por segundo) y al impactar deja una zona de luz durante 4 s que hace 8 veces su daño por segundo. Daño de luz.');
set('mago', 'B', 0, 'Daño x1,3: de 18 a 23,4 por hechizo.');
set('mago', 'B', 2, 'Tres bolas de fuego giran sin parar alrededor del Mago, a 62 píxeles de él. Cada zombi que toca una bola (también voladores) recibe 250 de daño de fuego por segundo mientras la toque.');
set('mago', 'C', 2, 'Tras cada hechizo, a los 0,25 s lanza un segundo hechizo (con el mismo efecto gélido) al primer zombi de su lista. Junto con la habilidad de Fuego orbital, añade 3 bolas al anillo (6 en total).');
set('mago', 'C', 3, 'Cada 4 s, si tiene zombis a su alcance, lanza un rayo eléctrico que salta casi al instante (cada 0,06 s) entre hasta 14 zombis, buscando cada vez el más cercano a menos de 235. Cada salto hace 5 veces el daño de un hechizo, daño eléctrico.');
set('nigromante', 'B', 0, 'Cada nigromante cuenta sus ataques a cada zombi: al 2º ataque lo maldice durante 8 s (se renueva con cada ataque). El maldito pierde 3 puntos de armadura (resistencia normal) cada segundo, hasta llegar a 0.');

// ---- Tercera tanda de cambios del usuario (30/11/2026): Elfo (salvas lentas y Triple flecha), Mago y Druida
BASE.elfo = 'Daño 12 por flecha, una salva cada 2 s (0,5 por segundo), alcance 212. Las flechas son proyectiles que persiguen a su objetivo.';
set('elfo', 'A', 0, 'Tiempo entre salvas / 1,35: de 2 s a unos 1,48 s.');
set('elfo', 'B', 1, 'Alcance +40% más y 30% de probabilidad de crítico (x2 de daño). Sin esta mejora el Elfo no hace críticos.');
set('elfo', 'B', 2, 'Cada salva dispara 3 flechas en lugar de 1; las dos nuevas salen con un ángulo de 10 grados respecto a la central (una a cada lado), vuelan en línea recta y golpean a lo que se cruce.');
set('mago', 'A', 3, 'Cada 4º hechizo lleva un aura de luz: mientras vuela, daña a los zombis a menos de 60 (8 veces su daño por segundo) y al impactar deja una zona de luz durante 4 s que hace 8 veces su daño por segundo. Daño de luz.');
set('druida', 'A', 0, 'Cada 6 s inmoviliza 2 s a los 3 zombis más adelantados a menos de su alcance + 30 (jefes 1 s; minijefes e inmunes, no).');
set('druida', 'B', 0, 'Cada 14 s, si no tiene lobo, suelta un lobo durante 12 s: corre hacia el zombi más cercano (velocidad 165) y lo muerde cada 0,5 s (30 de daño).');
set('druida', 'B', 2, 'Mientras haya lobos suyos en el mapa, los héroes a menos de 150 atacan un 15% más rápido. El efecto no se acumula.');
set('druida', 'B', 3, 'Habilidad activa, recarga 28 s. 5 polillas vuelan 12 s en espirales hacia los zombis más cercanos y les hacen 22 de daño cada 0,35 s.');

// ---- Update de balance del usuario (30/11/2026, tarde)
BASE.elfo = BASE.elfo.replace('Daño 12 por flecha', 'Daño 14 por flecha');
BASE.lancero = BASE.lancero.replace('hace 80 de daño', 'hace 90 de daño');
BASE.ingeniero = BASE.ingeniero.replace('1,1 s: 20 de daño', '1,1 s: 25 de daño');
BASE.asedio = 'Lanza una roca cada 4 s a un zombi entre 85 y 340 de distancia (no puede atacar lo que está a menos de 85). La roca tarda 0,9 s en caer y explota en un radio de 40 con 400 de daño.';
BASE.midas = 'Rayo dorado cada 2 s: 35 de daño (ignora resistencias) a un zombi a 175 de distancia como máximo. Su papel es la economía.';
BASE.druida = BASE.druida.replace('24 de daño', '29 de daño');
set('elfo', 'A', 1, 'Cuenta los zombis que hay dentro de su alcance al disparar: +10% de daño por cada uno, hasta x3 como máximo (20 zombis).');
set('elfo', 'A', 3, 'x5 de daño a los zombis que tienen menos del 35% de su vida máxima.');
set('alquimista', 'B', 1, 'Cuenta las pociones: cada 3ª poción (tras 2 ataques) es dorada. Los zombis que pasan por su zona se vuelven dorados 6 s (+50% de suministros al morir, no acumulable).');
set('alquimista', 'C', 3, 'El veneno hace x5: 55 de daño por segundo durante 10 s. El veneno pasa a ralentizar un 15% (se acumula con otros efectos de ralentización).');
set('lancero', 'A', 1, 'La estocada ancla al primer zombi que atraviesa: lo inmoviliza 3 s (jefes 2 s; minijefes e inmunes, no). Como mucho 4 veces por zombi.');
set('lancero', 'A', 3, 'Los zombis anclados pasan el doble de tiempo inmovilizados: 6 s (jefes 4 s).');
set('lancero', 'B', 2, 'Cada 2º lanzamiento son 5 lanzas en abanico (separadas unos 14 grados).');
M.lancero.B[3] = M.lancero.B[3].replace('6 lanzas fantasma', '8 lanzas fantasma');
set('ingeniero', 'A', 0, 'Coloca un cepo cada 10 s en un punto del camino a menos de 190 del Ingeniero, hasta 3. El primer zombi de tierra que lo pisa queda aturdido 3 s (1 s si es un jefe o un minijefe) y el cepo desaparece.');
set('ingeniero', 'B', 2, 'Cada torreta gana un efecto: la de abajo dispara 3 virotes (al 80% del daño); la izquierda lanza un cepo que aturde 5 s (dispara cada 3 s); la derecha prende fuego 4 s (8 de daño de fuego por segundo). Duplica el daño de las torretas.');
M.ingeniero.C[3] = M.ingeniero.C[3].replace('(45 de daño', '(90 de daño');
set('asedio', 'A', 0, 'Radio de explosión x1,4: de 40 a unos 56.');
set('asedio', 'B', 3, 'Habilidad activa, recarga 30 s. Lanza 10 rocas rápidas (una cada 0,5 s, unos 5 s) sobre los 4 zombis más adelantados, cada una con x1,5 de daño.');
set('asedio', 'C', 1, 'Apunta a donde estará el zombi cuando caiga la roca (según su velocidad), así que no falla contra los rápidos. Además, +10% de probabilidad de crítico (x2 de daño).');
set('midas', 'A', 0, 'Cada 3 s vuelve dorado a un zombi de su alcance que no lo sea (no minijefes). Dorado: da +50% de suministros al morir; dura 10 minutos (en la práctica, el resto de la partida).');
set('midas', 'A', 1, 'Los zombis dorados reciben +30% de daño de todos los héroes.');
set('midas', 'B', 0, 'Las mejoras de los héroes a menos de 150 del Rey Midas cuestan un 15% menos. No se acumula con otro Rey Midas.');
set('druida', 'A', 1, 'Los zombis inmovilizados por las raíces reciben 50 de daño por segundo mientras dura (más con las mejoras de nivel 3 y 4).');
set('druida', 'A', 2, 'Cada raíz deja un arbusto durante 8 s en el sitio: los zombis a menos de 40 van un 30% más lentos.');
set('druida', 'B', 1, 'Suelta 3 lobos a la vez.');
set('druida', 'B', 3, 'Habilidad activa, recarga 28 s. 5 polillas vuelan 12 s en espirales hacia los zombis más cercanos y les hacen 30 de daño cada 0,35 s.');
set('druida', 'C', 1, 'Las astillas tienen un 50% de probabilidad de crítico (x2 más) y ignoran un 40% de la armadura (de la resistencia del zombi al daño de la astilla).');

// ---- Monje (02/12/2026)
set('monje', 'B', 1, 'Al empezar cada oleada da 6 suministros por cada héroe colocado en el mapa (el Monje incluido).');
set('monje', 'B', 2, 'Si una oleada termina sin que ningún zombi llegue al castillo, un héroe al azar recibe un 50% de descuento en una de sus mejoras disponibles (que se pueda comprar ahora). Aparece el texto «🎁 -50%» sobre el héroe y el precio de esa mejora baja a la mitad hasta que se compra (se suma al Tributo de Midas). Si no hay ninguna mejora disponible, no pasa nada.');

// ---- Cambios del usuario (03/12/2026)
set('barbaro', 'C', 3, 'x4 de daño contra los enemigos con más de un 40% de armadura (resistencia normal); se multiplica con el crítico.');
set('elfo', 'A', 1, 'Cuenta los zombis que hay dentro de su alcance al disparar: +15% de daño por cada uno, hasta x3 como máximo.');
M.mago.B[2] = 'Tres bolas de fuego giran sin parar alrededor del Mago, a 62 píxeles de él. Cada zombi que toca una bola (también voladores) recibe 250 de daño de fuego por segundo mientras la toque y además arde 7 s (6 de daño de fuego por segundo). Los inmunes a la quemadura no arden.';
M.mago.B[3] = M.mago.B[3].replace('recarga 15 s', 'recarga 12 s');
set('lancero', 'B', 3, 'Habilidad activa, recarga 28 s. 8 lanzas fantasma salen en abanico hacia el zombi más adelantado, vuelan durante 9 s y rebotan hasta 5 veces en los bordes del mapa. Cada una hace 7 veces su daño a cada zombi que toca (como mucho una vez cada 0,5 s al mismo zombi).');
set('lancero', 'C', 2, 'Cada baja suma 1 de combo (máximo 6). El siguiente ataque con combo hace x3 de daño y llega un 20% más lejos por cada punto, y el combo vuelve a 0.');
set('monje', 'B', 1, 'Al empezar cada oleada da 10 suministros por cada héroe colocado en el mapa (el Monje incluido).');
set('midas', 'A', 0, 'Los zombis que toca con su ataque (rayo o moneda) se vuelven dorados (no minijefes). Dorado: da +50% de suministros al morir; dura 10 minutos (en la práctica, el resto de la partida).');
set('midas', 'C', 2, 'Suma lo que se ha gastado en mejoras de los héroes a menos de 150: +20% de daño para esos héroes por cada 100 suministros, hasta +600%.');
set('nigromante', 'C', 0, 'Cada zombi que muere a menos de su alcance + 40 le da 1 alma. El máximo de almas es de 10 por cada Nigromante con esta mejora (hasta 40; con Tormenta de almas, 10 más). Se ve un contador encima.');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cell = (c, b) => `<td>${b ? '<b>' : ''}${esc(c)}${b ? '</b>' : ''}</td>`;
const table = (head, rows) => `<table border="1" cellpadding="5" style="border-collapse:collapse"><tr>${head.map((h) => cell(h, true)).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => cell(c)).join('')}</tr>`).join('')}</table>`;

let h = `<h1>Fichas de habilidades de los héroes</h1>`;
h += `<p>Estado del juego a 29/11/2026, sacado del código, con los cambios de la versión anterior de este documento ya aplicados. Para cada mejora hay dos textos: el que se ve en el juego y la mecánica tal como está programada. Puedes cambiar cualquier celda a mano (coste, texto o mecánica) y pedirme que lo aplique al juego.</p>`;
h += `<h2>Reglas comunes</h2><ul>`;
h += `<li>Cada héroe tiene 3 caminos (A, B y C) de 4 niveles que se compran en orden. Solo 2 caminos pueden llegar al nivel 3 y solo uno al nivel 4. El nivel 4 del camino B es la habilidad activa (botón en la partida, o automática con Lanzamiento automático).</li>`;
h += `<li>Los costes son en suministros, en partida. Antes, cada mejora se desbloquea en el árbol de mejoras permanentes con monedas.</li>`;
h += `<li>Cada camino que llega al nivel 3 da +25% de daño al héroe, y el que llega al nivel 4 da otro +15% (por ejemplo, niveles 3 y 4 en caminos distintos: +65%).</li>`;
h += `<li>Antiaéreo: puede dañar a los voladores. El Alquimista, el Bárbaro, el Maestro de asedio y el Ingeniero no lo son, y tampoco sus trampas, torretas, pociones o golem.</li>`;
h += `<li>Zombis dorados: dan +50% de suministros al morir (no se acumula; Midas verdadero añade +20% por Rey Midas, máx. 3).</li><li>Inmovilizar o aturdir: a los jefes les dura como mucho 1 s; los minijefes y los zombis inmunes no se ven afectados (salvo que la mejora diga lo contrario).</li></ul>`;
h += `<h2>Resumen</h2>`;
h += table(['Héroe', 'Construcción', 'Tipo de daño', 'Antiaéreo', 'Habilidad activa', 'Recarga'], TOWER_ORDER.map((id) => {
  const t = TOWERS[id];
  return [t.name, t.cost, DTYPES[HERO_DTYPE[id]].name, isAntiAir(id) ? 'Sí' : 'No', t.skill.name, `${t.skill.cooldown} s`];
}));
for (const id of TOWER_ORDER) {
  const t = TOWERS[id];
  h += `<h2>${esc(t.name)}</h2>`;
  h += `<p><b>Construcción:</b> ${t.cost} suministros. <b>Daño:</b> ${esc(DTYPES[HERO_DTYPE[id]].name.toLowerCase())}. <b>Antiaéreo:</b> ${isAntiAir(id) ? 'sí' : 'no'}. <b>Habilidad activa:</b> ${esc(t.skill.name)} (recarga ${t.skill.cooldown} s).</p>`;
  h += `<p><b>Ataque base:</b> ${esc(BASE[id])}</p>`;
  const rows = [];
  for (const P of ['A', 'B', 'C']) {
    const path = t.paths[P];
    path.tiers.forEach((u, i) => {
      const mech = M[id] && M[id][P] && M[id][P][i];
      if (!mech) throw new Error('falta mecánica ' + id + P + (i + 1));
      rows.push([`${P}${i + 1}`, path.name, u.name, u.cost, u.desc, mech]);
    });
  }
  h += table(['Nivel', 'Camino', 'Mejora', 'Coste', 'Texto en el juego', 'Mecánica programada'], rows);
}
fs.writeFileSync(OUT, h);
console.log('ok', h.length);
