# Herramientas

Scripts de Node para probar el juego y generar documentos. Necesitan el servidor de desarrollo en marcha (`npm run dev -- --port 5199 --strictPort`) y usan Microsoft Edge en modo invisible a través de `puppeteer-core` (ya instalado como dependencia de desarrollo).

Ejecutar cada script desde su carpeta: `cd tools/pruebas` y `node <script>.mjs`. Las capturas y los resultados se guardan en esa misma carpeta (están en `.gitignore`).

## pruebas/
| Script | Qué comprueba |
|---|---|
| `partidas-completas.mjs` | Simula el nivel 10 entero (15 rondas) y el 4 en modo infernal (25 rondas) con un equipo mejorado. Busca errores. Con `NIVELES=10,13,20` simula esos niveles. |
| `tutorial.mjs` | Recorre todos los pasos del tutorial y sus bloqueos. |
| `toques-movil.mjs [nivel]` | Coloca héroes, selecciona, usa botones y toca el mapa con toques táctiles. Detecta paneles atascados o héroes que no se pueden colocar. |
| `ruleta.mjs` | Regalo cada 4 h, tiradas de la ruleta, inventario de tiquets y su uso en partida. |
| `estacas.mjs`, `estacas-vis.mjs` | Estacas (absorben vidas), Refuerzos (cartas gratis), Excedente 4, coste del Alquimista y capturas del árbol. |
| `seleccion.mjs` | Coloca héroes (arrastre, clic, cartas gratis) y los pincha en pies, centro y cabeza: detecta si no se selecciona. |
| `cambios-fichas.mjs` | Flechas laterales del Elfo, Doble frasco, 6 bolas del Mago y pérdida de armadura del maldito. |
| `mapas.mjs [niveles]` | Capturas de los mapas 10-20 (`mapa_N.png`) y recuento de sitios libres para héroes. |
| `oleada-auto.mjs` | La siguiente oleada sale sola 10 s tras el último zombi (niveles 10-20) y no en los demás. |
| `humo-menu.mjs` | Minimapa de un nivel nuevo y Códice del nivel. |
| `regalo.mjs` | Regalo único de 2 lingotes y su aviso (el resto de pruebas llevan `giftIngots: true` para que el aviso no tape el menú). |
| `nigromante-rayo.mjs` | Daño del Rayo de almas según las almas (Tormenta de almas). |
| `estudio-dano.mjs <héroes> <salida.json>` | Daño por segundo de cada héroe en sus 6 combinaciones máximas (horda y jefe, sin resistencias). Ejemplo: `node estudio-dano.mjs elfo,mago estudio.json`. |

## documentos/
| Script | Qué genera (en `documentos/out/`) |
|---|---|
| `fichas-habilidades.mjs` | HTML de la ficha de habilidades: textos y costes salen del código; la «mecánica programada» está escrita a mano dentro del script (hay que actualizarla si cambia una mecánica). |
| `heroes-y-zombis.mjs` | HTML de las fichas de héroes y de zombis, sacadas del código. |

El HTML se sube a Google Drive como documento de Google (conversión automática de HTML).

## antiguos/
Generadores del 23/11 (documento de diseño, rentabilidad, resumen de torres). Están desfasados; se guardan como referencia.
