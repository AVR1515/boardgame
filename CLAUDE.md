# Rumbo — juego de mesa 3D (PWA)

Toda la interfaz va en español. El encargo completo está en `PROMPT.md`; el diseño visual aprobado y las reglas de referencia, en `referencia/`.

## Reglas del proyecto
- **Reglas vigentes: «Rumbo por turnos» (v0.10.0 turnos, v0.11.0 fichas de vida; aprobado por el usuario), en `src/motor`.** `referencia/motor.js` y `src/motor-clasico` son las reglas ORIGINALES (todos a la vez); quedan como respaldo y para `?lab`. No cambiar reglas sin preguntar; si algo no funciona, proponerlo.
- Trabajo por fases (sección 12 del PROMPT). **Al terminar cada fase: dejar algo abrible, mostrar capturas y esperar aprobación.** No pasar a la siguiente sin ella.
- Mirar capturas en un navegador real (teléfono y computadora) antes de decir que algo está listo.
- Tono alegre; sin violencia, apuestas ni compras. No copiar la identidad de otros juegos.
- Solo recursos propios o de licencia libre para uso comercial; anotarlos en `CREDITOS.md`.

## Arquitectura (separación obligatoria)
1. `src/motor` — TypeScript puro: sin React, sin Three.js, sin tiempos, sin `Math.random`. `aplicar(estado, accion) → { estado, eventos }`. El estado es JSON (se guarda a mitad de partida); el azar usa semilla (mulberry32 guardada en el estado).
2. `src/director` (fase 2+) — convierte eventos en fila de animaciones, cámara y sonido. Nunca decide reglas.
3. `src/escena` (3D) y `src/ui` (React) — solo muestran.
- Los rivales automáticos (`bots.ts`) reciben solo `vistaPara(estado, i)` + la pregunta: nunca cartas ocultas ajenas (hay prueba que lo vigila).
- El texto del historial vive en `motor/frases.ts` (describe eventos; no decide).

## Fase 2 (prueba de sensación) — cómo está armado
- `src/escena`: `geometria.ts` (ruta: radio 440+46·cos4θ, 32 casillas de igual arco; mundo 1 u = 40 de mesa, Norte = −Z), `Tablero`, `Rosa` (+ halos de zona), `Fichas`, `Camara`, `Escena`. `viajero.ts` es el contrato de un personaje (un `.glb` futuro lo implementa); `viajeros/baliza.ts` es la ficha (plinto hexagonal, columna facetada, aro de latón y gema flotante) que usa el juego.
- `src/escena/mundo.ts`: puente donde la escena registra sus piezas y el director las usa. La escena no sabe de reglas.
- `src/director`: `tiempo.ts` (reloj con velocidad normal/rápida/saltar; todo animado pasa por `anima()`), `sonido.ts` (Web Audio sintetizado; nada suena antes del primer toque), `director.ts` (evento → animación; saltos casilla por casilla, Relevo, Rosa, retroceso, celebración).
- Alturas: el bisel de la casilla suma 0.05; `Y_SUPERIOR` = 0.8 es donde pisan los personajes.
- Sitio de cada jugador en la casilla: hasta 3 en fila; 4–6 en dos columnas (`posicionMundo`).
- La cámara automática se pausa 2 s mientras el jugador la gira/acerca. Con `prefers-reduced-motion` la cámara corta en vez de volar.
- La app arranca en la prueba 3D; el laboratorio de reglas está en `?lab`.
- Prueba en navegador sin GPU: `chromium` con `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` (≈14 cuadros/s; las animaciones avanzan con `dt` limitado a 0.05 s, así que corren más lentas que en un teléfono real).

## Fase 3 (partida completa) — cómo está armado
- `src/partida/almacen.ts` (Zustand): pantalla, estado del motor y lo «visual» (`visual.rumbo/rosa/pos`, `mesa`, `duelo`, `nube`, `historial`). El motor puede ir una ronda por delante de lo que el director ya mostró; la interfaz lee `visual` para el HUD y el estado para la mano y las decisiones.
- `src/partida/controlador.ts`: `nuevaPartida`, `responder` (humano = asiento 0), los rivales contestan con `vistaPara`. Tras cada acción se llama a `director.reproducir(eventos)`.
- La interfaz solo muestra la siguiente decisión cuando el director está libre (`useAjustes.ocupado`, que se pone en el mismo instante en que se encola).
- El director actualiza `visual` y la mesa (revelación: cartas llegan boca abajo → suspenso → se viran juntas; Espejo transforma la carta; clasificación, en casa, compañeros). Las huellas son cartas 3D (`escena/Huellas.tsx`).
- Interfaz: `src/ui` — `App` (pantallas), `Hud`, `Mano` (tocar levanta, tocar de nuevo o el botón juega; teclas 1–4 y Enter), `Mesa` (+ duelo, nube de Adivina, carta del rumbo), `Historial`, `Pantallas` (inicio, preparar, pausa, resultados), `Simbolos`/`CartaUI`. Estilos en `ui/juego.css` (las duraciones CSS usan `--vel`).
- Rutas de prueba: `?prueba` (fase 2) y `?lab` (fase 1).
- Pendiente para fases 4–5: efectos pulidos (lazo de compañeros, nube 3D, podio y confeti), reglas, ajustes, tutorial, varios jugadores en un teléfono y guardado automático.

## Fase 4 (personajes, paisajes, efectos y sonido) — cómo está armado
- Fichas: `escena/viajeros/` — `baliza.ts` (baliza hexagonal con gema, solo cambia el color; animaciones de espera/celebra/sorpresa/triste), `index.ts` (`VIAJEROS`: 6 colores; un `.glb` se registra aquí implementando `Viajero`). El jugador escoge su color en «Preparar»; los rivales reciben los demás en orden. `NOMBRES` y `COLOR_JUGADOR` se rellenan al empezar según la ficha de cada asiento. (Antes eran animales; se cambiaron por peones para que sea fácil fabricarlos.)
- `escena/Paisaje.tsx`: paisaje fijo por zona (Norte playa/sol, Este muelle/mar, Sur montes/nieve, Oeste jardín/flor). Decoración; no sabe de reglas.
- `escena/Efectos.tsx` (`mundo.efectos`): `lazo` (Compañeros), `podio` + `confeti` (final). La cámara `enfocar(p, dist, polar)`.
- Sonido: `sonidos.companeros()`, `sonidos.fanfarria()` nuevos (todo sintetizado).

## Rumbo por turnos (v0.10.0) — motor actual (`src/motor`)
- Cada ronda: se vira un rumbo; cada jugador juega **un turno** (el que empieza rota). En su turno juega UNA carta (`carta_jugada`, pública) o `DESCANSAR` (=10; cambia la mano y avanza 1). Número: avanza `n` (+3 si es el palo de su zona, +2 si es el palo del rumbo; `desglose`). Giros: avanzan 1 además de su efecto (rosa, amiga, relevo, espejo = repite `estado.ultima`). Compañeros: mismo número que la última carta con número de otro → los dos +2. Huella: carta «en casa» queda en la casilla de salida del movimiento; caer sobre una permite cambiarla. Casillas: palo del rumbo +1, atajo +3, duelo (cada uno una carta; el mayor se lleva una ficha del otro), adivina (¿tiene ese palo en la mano? → te da una ficha). **Fichas de vida (v0.11.0):** 5 por jugador (`FICHAS_INICIALES`); al terminar cada ronda quien va último pierde una (empate: nadie); sin fichas = fuera (`fuera`, `ordenFuera`); gana el último con fichas o, si alguien llega a META = 64 (dos vueltas; anillo en la ficha en físico), quien llegó más lejos al cerrar la ronda. La primera ronda la empieza un jugador sorteado (`inicial`). Eventos `ficha`, `eliminado`. Simulación: `npm run simular` (también con 5 fichas y 3 fichas: parámetro `fichas`).
- Estado `version: 2`; `ctx = {orden, t, sub, resp, carta, …}`; preguntas: carta, rosa, amiga, rival, palo, duelo (simultáneo), cambio. `npm run simular` (motor actual) y `npm run simular:clasico`.
- Director: eventos `turno`, `carta_jugada`, `valor_carta`, `descanso` (nuevos); `visual.turno` marca de quién es el turno.

## Dos anillos (v0.12.0, motor y escena 3D listos)
- Posición absoluta `pos`: 0–39 anillo exterior (`CASILLAS`, `N = 40`), 40–71 interior (`CASILLAS_INT`, `N_INT = 32`), `META = 72`. `tipoCasilla(pos)`, `vuelta(pos)`, `zona(pos)` (absoluta; exterior: 4 zonas de 10, interior: 4 de 8). Las huellas y eventos con `casilla` usan `pos` absoluta.
- Casillas nuevas: brisa, fuente, mercado (pregunta `mercado`), faro (evento privado `faro` con `para`), tormenta (`retroceso`), niebla (`salta` → `turno_perdido`), peaje (descarta la carta más alta), suerte (`SUERTES`, `mazoSuerte`). Estado `version: 3`; guardado `v: 4`.
- Medición (500 partidas): ≈8 rondas por partida (2 jugadores ≈7, casi siempre ganan por fichas).

## Cómo funcionaba el motor clásico (`src/motor-clasico`)
- `crearPartida({np, semilla})` y `aplicar(estado, {tipo:'responder', jugador, valor})`.
- Decisiones pendientes en `estado.pendientes` (varias a la vez al escoger carta y en el Duelo). `valor` es un índice de mano, un palo (índice en `PALOS`) o un id de jugador; ver `Pregunta.opciones`. Huella: −1 = no cambiar.
- Etapas: inicio_ronda → cartas → giros → espejos → resolver → casillas → fin_ronda.
- Eventos con `para` son privados de ese jugador (preparado para el modo en línea).
- Cada carta física tiene `id` fijo (0–47) para animarla.

## Comandos
Versión: se cambia en `package.json` (formato `0.7.0`; la app la muestra como `v0.7.0`) y se anota en `CHANGELOG.md`. **Cada mejora sube la versión y se anota ahí.**

`npm run dev` (prueba 3D; laboratorio del motor en `?lab`) · `npm test` · `npm run tipos` · `npm run simular [-- n]` · `npm run build`

## Decisiones tomadas
- TypeScript 7, Vite 8, React 19, Vitest 5 (versiones actuales). three 0.188, R3F 9, drei 10 y Zustand 5 instalados en la fase 2; vite-plugin-pwa en la fase 6.
- Dificultad de rivales = probabilidad de escoger carta al azar: fácil 50 %, normal 20 %, difícil 0 % (la difícil es el bot de referencia). *Pendiente de confirmar.*
- Duelo: las dos cartas se piden a la vez (no importa el orden; mismo resultado que el original).

## Fase 5 (tutorial, varios jugadores, ajustes, guardado) — cómo está armado
- `src/ajustes.ts`: preferencias persistentes en `localStorage` (`rumbo-ajustes`): sonido, música, vibración, velocidad, calidad gráfica (`Escena` ajusta dpr y sombras). `sonido.ts`: `musica()` (fondo generado), `vibrar()`.
- Guardado: `almacen.ts` guarda `{estado, config}` en `rumbo-partida` tras cada cambio del estado (se borra al terminar; el tutorial no guarda). `controlador.continuarPartida()` lo retoma y `director.restaurar()` coloca fichas, rosa y huellas sin animar. Se guarda justo cuando una persona tiene una decisión pendiente (los rivales ya contestaron).
- Varias personas en un teléfono: `config.humanos` (asientos 0…humanos−1; el resto son rivales automáticos). `humanoActivo()` da a quién le toca; `Mano` muestra «Pásale el teléfono a…» y no pinta cartas hasta que esa persona confirma (`listo`). Con >1 humanos la historia usa `frase(…, null)` (nadie es «Tú»).
- Tutorial: `ui/Tutor.tsx`; partida real de 2 contra un rival fácil, 5 avisos cortos (uno a la vez) controlados por `useJuego.tutorial`. Reglas: `ui/Reglas.tsx` (texto fiel a PROMPT §3). Pantallas emergentes `panel: 'reglas'|'ajustes'` (`Panel`).

## Fase 6 (PWA, rendimiento, accesibilidad, publicación) — cómo está armado
- `vite-plugin-pwa` (en `vite.config.ts`, `registerType: 'prompt'`): precachea todo (≈1.5 MB; la app completa pesa 1.6 MB / 565 KB comprimida) y funciona sin internet. `src/pwa.ts`: registro del service worker, `usePwa` (versión nueva, instalar), `esIosSinInstalar`, `webglDisponible`. `ui/Avisos.tsx` muestra versión nueva / instalar / cómo añadir en iPhone **solo en inicio y pausa**.
- Iconos propios en `public/` (`icono.svg`, `iconos/*.png`, generados con Playwright desde el SVG). Pantalla de carga: HTML en `index.html` + `Cargando` (la escena 3D se carga perezosa con `lazy`).
- Sin WebGL: `SinWebGL` explica el problema. Calidad automática: `Medidor` en `Escena.tsx` baja alta→media→baja si hay <28 cuadros/s durante dos ventanas de 3 s (se puede apagar en Ajustes; nunca sube sola).
- Accesibilidad: `axe-core` (WCAG A/AA + buenas prácticas) sin violaciones en inicio, ajustes, reglas, preparar, partida, mesa y pausa.
- Publicación: `PUBLICAR.md` y `.github/workflows/publicar.yml` (GitHub Pages al actualizar `main`).

## Fase futura (pedida por el usuario): rediseño realista
- Después de la fase 6, rediseñar el aspecto: tablero que parezca **real** (materiales físicos, luz y sombras creíbles, cartas muy detalladas), con vistas a una **versión física** del juego. Referencia de sensación: Monopoly en tableta/iPhone, **sin copiar su identidad**. Dejar de usar colores planos «digitales». Detalle en `PROMPT.md` §12, fase 7. No empezar sin acordar el alcance.

## Jugadores
- El motor admite de **2 a 6** jugadores (cambio pedido por el usuario tras la fase 4; antes 3–6). Con 2 las reglas no cambian: el 1.º de la ronda gana 5 pasos y el 2.º 3. Simulación de 1,000 partidas con 2 jugadores: todas terminan, mediana 14 rondas, asientos 52.6 % / 47.4 %.

## Dudas abiertas sobre las reglas
- Duración: con anillos de 40 + 32 casillas ≈8 rondas. En 2 jugadores el que va atrás pierde una ficha por ronda y suele quedar fuera antes de la meta (80 % de las partidas).
- **Desempate final:** `motor.js` mide la carta más fuerte con la rosa ya girada y las posiciones finales, no las de la comparación. Se portó igual (fiel); se propone medirla al comparar.
- Caso extremo sin cartas para reponer (mazo y descarte vacíos): el motor lo tolera (mano con menos de 4), pero no ocurre en 10,000+ partidas simuladas.

- Escena de dos anillos: `escena/geometria.ts` (`EXT` 40 casillas y `INT` 32, `ubicar(pos)` → sitio en el anillo exterior/interior/tarima de meta, `casillasDeZona`, `TARIMA`); `mundo.posicionMundo(pos, carril, np)` devuelve también la altura (el interior está `NIVEL_INT` más alto; `Ficha.suelo` guarda el suelo bajo la ficha); `Tablero.tsx` dibuja anillos, rampa, arcos, tarima y un objeto por casilla de acción (`Objeto`); íconos en `texturas.ts` (`dibujarAccion`).
