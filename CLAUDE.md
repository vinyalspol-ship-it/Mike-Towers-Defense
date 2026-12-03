# Zombies Must Come Down: TWD

Tower defense 2D de zombis para navegador y móvil, hecho con Phaser 4.2 y Vite en JavaScript. El usuario (Pol) diseña y decide; Claude programa, prueba y documenta. Toda la comunicación es en español.

## Normas del usuario
- **No subir a GitHub ni publicar nada sin que lo pida.** Cuando lo pida: commit en `main` y `git push`; el flujo de GitHub Pages publica solo. Los mensajes de commit terminan con la línea de coautoría que indique el sistema.
- **Si hay dudas, avanzar con todo lo demás y preguntarlas al final**, explicando qué se interpretó.
- **Al acabar, informe en español** con los cambios hechos, las pruebas y los problemas o dudas.
- **Documentos de Drive del juego:** título con fecha delante (`AAAA-MM-DD · Título`) y guardados en su subcarpeta de «TWR DEF» (ver abajo). Al sustituir una ficha, la antigua va a «4. Archivo». Drive no deja mover ni renombrar los documentos que creó el usuario a mano: decírselo para que lo haga él.
- Los héroes se llaman «héroes» en todos los textos del juego (no «defensas»).
- **Tras aplicar cualquier cambio en los personajes, actualizar siempre y de forma automática el documento de Drive de las fichas de héroes** (regenerar con `tools/documentos/fichas-habilidades.mjs`, subir la nueva ficha y archivar la anterior), para que los datos del juego y los del documento siempre concuerden. Sin esperar a que se pida.

## Pendiente
- Subido el 29/11: regalo único de 2 lingotes (`giftIngots` en el guardado, aviso en el menú), Estacas/Refuerzos, Excedente 4, Alquimista por 500 de oro, Rayo de almas con Tormenta de almas, Midas/Alquimista. Después: Refuerzos 1 y 2 cuestan 1 y 2 lingotes de oro (el árbol admite ya nodos de lingotes), Estacas se desbloquea con Lanzamiento automático, estacas más separadas del castillo y arreglo del toque en la cabeza de los héroes (zona de toque = dibujo entero).
- Subido el 3/12: cambios de héroes del usuario (Conquistador x4 a armadura >40%, Cazador +15%, Mago con costes nuevos y Orbe arcano de 12 s y bolas que queman 7 s, Fuego orbital, fantasmas del Lancero x7 y combo x6, Diezmo +10 por héroe, Toque dorado con cada ataque de Midas, Inversión +20%/+600%, almas máximas del Nigromante +10 por cada nigromante con Vínculo). Prueba: `tools/pruebas/cambios-3-12.mjs`.
- Subido el 2/12: Monje con Diezmo de caridad de +6 por héroe y Bendición celestial como descuento del 50% en una mejora disponible de un héroe al azar (prueba: `tools/pruebas/monje.mjs`).
- Subido el 30/11 noche: tocar la parte de abajo de la partida ya no quita la selección del héroe (GameScene.onMapTap) y `index.html` bloquea el gesto de tirar para atrás/recargar en el móvil (overscroll-behavior y touch-action). Prueba: `tools/pruebas/panel-abajo.mjs`.
- Subido el 30/11 tarde (junto con el update de balance de héroes del usuario): caminos de los niveles 10-20 más largos (1.600-2.500 px, zigzags que se cruzan, helpers zz/zv en maps.js; obstáculos automáticos junto al camino) y un 20% menos de zombis en la oleada masiva y en la final de esos niveles (lessZombies en levels.js). Junto con el botón DEV x5 (no subir).
- Subido el 30/11 (junto con los cambios de héroes del usuario: Elfo con salvas de 2 s y Triple flecha en B3, Mago, Druida): niveles 10 a 20 rehechos (mismo tamaño, varias entradas/salidas, curvas y diagonales, obstáculos; datos en `src/data/maps.js`; camino pintado con trazos en vez de casillas), oleada automática a los 10 s (`autoWave`), enemigos nuevos (zombis espectral y pétreo; minijefes Verdugo, Hechicero, Abominación; jefes Carcelero en la ronda 10 y Señor de la plaga en la 15) y variedad extra en las rondas 10 y 15 (`roundBoost` en `levels.js`). Ficha de zombis de Drive regenerada. Sigue SIN subir el botón DEV x5 (cambio local aparte: `devX5` en GameScene y `tools/pruebas/dev-x5.mjs`) salvo que el usuario lo pida.
- Cambios locales SIN subir (29/11 tarde, YA SUBIDOS en el commit 359a41b): segunda tanda de la ficha (Elfo, Alquimista, Mago, Nigromante) aplicada al juego y a Drive; falta que el usuario confirme las dudas (ultracrítico de Magia oscura 5%, Punta de acero +4, veneno x5 = 55/s, armadura del maldito = 3 puntos de resistencia normal por segundo).
- Notas Midas/Alquimista aplicadas y confirmadas por el usuario el 29/11.
- La Apocalipsis del Nigromante hace un 30% de la vida máxima sin tope (contra el Emperador, 21.000): propuesto ponerle tope; el usuario no ha decidido.
- Nitidez: el juego se dibuja a 1280x720 y se estira. Arreglo previsto más adelante (dibujar a la resolución de la pantalla). Ya hay textos a resolución x2-3 en `main.js`.
- Arte del usuario en LibreSprite: archivos `.ase` en `art/` (no se suben a GitHub); se convierten con `"C:\Program Files\LibreSprite\libresprite.exe" -b "art/X.ase" --save-as public/assets/game/tiles/x.png`. Paleta en `art/paleta/`. Pendiente: caminos curvos con texturas del usuario.

## Comandos
- Servidor de desarrollo: `npm run dev -- --port 5199 --strictPort` (con `?dev` en la dirección salen botones de prueba: saltar nivel, +100 de oro, +2 cerebros, SAVE).
- Compilar: `npm run build`.
- Pruebas automáticas y generadores de documentos: ver `tools/README.md`.
- En PowerShell, git y gh necesitan `$env:Path+=';C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI'`. Repositorio: `vinyalspol-ship-it/Mike-Towers-Defense`; web: https://vinyalspol-ship-it.github.io/Mike-Towers-Defense/

## Código
- `src/main.js`: arranque de Phaser (`pixelArt: true`, 1280x720 con escalado FIT) y parche de `add.text` (resolución alta y filtro suave).
- `src/scenes/`: `TitleScene`, `MenuScene` (selector de niveles por etapas, ficha de nivel con pestaña infernal, ruleta, tiquets, regalo), `GameScene` (partida: unas 3.300 líneas), `TreeScene` (árbol de mejoras permanentes), `TeamScene` (equipo), `CodexScene` (héroes, enemigos, glosario).
- `src/newTowers.js`: lógica de los 7 héroes nuevos (Lancero, Monje, Ingeniero, Maestro de asedio, Rey Midas, Nigromante, Druida); se mezcla en `GameScene.prototype`.
- `src/data/`: `towers.js` (4 héroes básicos y todas las reglas de precios; al final, `FIXED_COST` con los precios fijados a mano), `towers2.js` (héroes nuevos), `enemies.js` (zombis, voladores y versiones `_m` maestro), `levels.js` (niveles y `waveGroups`: oleada masiva en la 10, final con maestros), `tree.js` (árbol), `damage.js` (tipos de daño, antiaéreos, resistencias predominantes por nivel, provisionales), `glossary.js`, `blurbs.js`.
- `src/fortune.js`: ruleta, tiquets y regalo cada 4 horas. `src/flyerArt.js`: dibujos provisionales de los voladores. `src/levelInfo.js`: etapas y equipo por nivel. `src/storage.js`: guardado en `localStorage`, clave `zmcd_save_v4` (subir la versión borra las partidas).
- Combate: `GameScene.stats()` (básicos) y `newStats()` (nuevos); daño en `damage()` con tipos (`dtype`), resistencias por tipo en `e.res` (`applyResists`), voladores (`canHit`, `NO_AIR`), empuje (`canPush`).
- Dos cámaras en la partida: los objetos con `depth >= 40` son interfaz; el resto, mundo (los niveles 11-20 usan zoom 2/3). Convertir punteros a mundo con `this.wp(p)`.

## Trucos aprendidos
- Para modificar archivos grandes, usar scripts de Node con reemplazos exactos (normalizando antes `\r\n` a `\n`) o la herramienta de edición; evitar meter JavaScript con comillas y saltos de línea dentro de comandos de PowerShell o Bash, porque se rompe.
- Phaser 4: `setTintFill` ya no existe (usar `setTint(c).setTintMode(Phaser.TintModes.FILL)`); `RenderTexture.draw` se aplica al llamar a `render()`, así que no destruir antes lo que se pinta.
- Textos girados: se dibujan recortados (al menos en las pruebas sin tarjeta gráfica). Pintarlos rectos dentro de una `RenderTexture` y girar la imagen (así se hizo la ruleta).
- `bestChainAngle` en `tree.js` devuelve 0 si no encuentra hueco: comprobar con una captura que una rama nueva no se pisa con otra.
- Las pruebas no deben sustituir `Math.random` global (rompe el canvas de Phaser).

## Documentos en Google Drive (carpeta «TWR DEF», id `1vUKV_8ittWUXTt0e4tXHgSFqUkuMTFNc`)
- Subcarpetas: «1. Diseño e ideas» (`1N5H1CQ7Xg48UN0iUmyCN4zJkbDVHFnXb`), «2. Actualizaciones y parches» (`1Q6pya2kEhfjRP8u-L7G1YhkxR6_cJPsr`), «3. Fichas y datos del juego» (`1HKbO1y5PGxlVaEy6Qqyn5vlmBltZhGOS`), «4. Archivo (versiones antiguas)» (`1Q4yZsRMJG2vXn0dvRs5ZuPpp2wS4o1Vt`).
- Ficha vigente de habilidades: «2026-12-03 · Fichas de habilidades de los héroes» (`1IIPXmmslLpNUr9Tcz0eUnCl3Qs6_0BPr81Nfc-JBfxY`, regenerada el 3/12 tras los cambios del usuario (Bárbaro C4, Elfo, Mago, Lancero, Monje, Midas, Nigromante); el 2/12 se cambió el Monje (Diezmo +6 por héroe; Bendición celestial = descuento del 50% en una mejora, `grantUpgradeDiscount`); antes, el update de balance del 30/11 (Elfo, Alquimista, Lancero, Ingeniero, Asedio, Midas, Druida); la anterior está en el Archivo). El usuario la edita a mano y pide aplicar sus cambios al juego; después se regenera con `tools/documentos/fichas-habilidades.mjs` y la anterior pasa al Archivo.
- Ficha de zombis: «2026-11-30 · Zombis» (`16t4KMhnjNzEOTrCSlim0KdCPB5tSaJPAbc6tV4gcglI`).
- Documentos del usuario (los escribe él; no se pueden mover ni renombrar desde aquí): «Actualización General» (`1hFRR9pPJdEw5fllhm1PP2-YakR91VxJiHMzrrUzVI54`, ya aplicada), «Patch_26/11» (aplicado), notas Midas/Alquimista (`1y8onprDCkW1jZwN6PZuc8wMytM7Z4oIsMOyO_smYg0w`, sin aplicar), «Niveles de mazmorra infinita» (`1LNlsP4t_28z_K7J8smPzpNQoToXVaJS451L2idakcs8`, idea futura), diseño original (`1PmlYIbGHkANhhPgoWIOBgQDrL423cNqOjaV-bO5kdUU`).
