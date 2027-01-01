# Historial de versiones de Rumbo

Formato `vMAYOR.MENOR.PARCHE`. La versión actual se ve en la app (pantalla de inicio y Ajustes) y vive en `package.json`.

- **MAYOR** (v1.0.0, v2.0.0…): cambios grandes. `v1.0.0` será la versión que apruebe el dueño del juego como final.
- **MENOR** (v0.8.0, v0.9.0…): funciones o mejoras visibles nuevas, o un cambio de reglas aprobado.
- **PARCHE** (v0.7.1, v0.7.2…): correcciones y ajustes pequeños.

## v0.12.0 — Dos anillos y casillas de acción (versión actual)
- **Tablero de dos anillos:** posiciones 0–39 = anillo exterior de 40 casillas (vuelta 1), 40–71 = anillo interior de 32 casillas (vuelta 2), 72 = meta. Las zonas (Norte/Este/Sur/Oeste) valen en los dos anillos. La barra superior dice «Vuelta 1/2».
- **Casillas de acción nuevas:** Brisa (+2), Fuente (+1 ficha), Mercado (cambias una carta), Faro (ves la mano de un rival), Tormenta (−3 casillas; del anillo interior no se sale), Niebla (pierdes el próximo turno), Peaje (dejas tu carta más alta) y Suerte (11 tarjetas, buenas y malas). Se suman a Atajo, Duelo y Adivina.
- Motor, bots, frases y pruebas listos (77 pruebas). Con 40 + 32 casillas las partidas duran ≈8 rondas (con 32 + 24 eran ≈6). Pendiente: dibujar los dos anillos en 3D, animaciones de las casillas nuevas, reglas y tutorial.
- **Tablero 3D de dos anillos:** anillo exterior (40) y anillo interior (32, un escalón más alto), rampa de madera con arco «VUELTA 2», tarima de meta con bandera junto a la rosa, arcos «SALIDA» legibles por los dos lados, un objeto pequeño y un ícono por cada casilla de acción, halos de zona en ambos anillos, cámara y sombras para el tablero más grande. Reglas actualizadas con las casillas nuevas. Partida completa de 4 jugadores probada en el navegador sin errores.

## v0.11.0 — Fichas de vida
- **Cambio de reglas aprobado:** cada jugador empieza con **5 fichas** (con 3, las partidas de 2 jugadores duraban solo 4 rondas). Sin fichas, quedas fuera.
- Al final de cada ronda, **quien va más atrás pierde una ficha** (empate en el último lugar: nadie). **Duelo:** quien gana se lleva una ficha del otro (ya no avanza 3). **Adivina:** si aciertas, el rival te da una ficha (ya no retrocede).
- Gana quien llega primero a la meta o el **último con fichas**. La meta baja a **2 vueltas (64 pasos)**: en físico, un anillo en la ficha marca la primera vuelta.
- Quién empieza la primera ronda se sortea (antes el asiento 0 salía perdiendo: 19,5 % frente a 30,8 % del asiento 3 en 4 jugadores; ahora 22–27 %).
- Interfaz: las fichas de cada jugador se ven en la barra de arriba; el eliminado sale del tablero; reglas y tutorial actualizados. Las partidas guardadas con el diseño anterior ya no se pueden continuar.
- Simulación (600 partidas): 6–7 rondas por partida, ≈0,4 eliminados por partida con 4 jugadores; jugar siempre la carta más alta pierde (23 % frente a 77 % en 2 jugadores).

## v0.10.1 — Aviso de versión nueva
- El aviso «Hay una versión nueva» flota como tarjeta abajo del inicio, en una línea y con botón grande; ya no estrecha los botones.

## v0.10.0 — Rumbo por turnos
- **Cambio de reglas aprobado:** ahora cada jugador tiene **un turno**. En tu turno juegas una carta y tu ficha avanza tantas casillas como su número; tú decides cuándo usar cada carta.
- Bonos: carta del palo de tu zona **+3** («en casa»), del palo del rumbo **+2**. Casillas, atajos, Duelo (por turnos) y Adivina (¿tiene ese palo en la mano?) se mantienen.
- **Descansar:** cambias toda tu mano y avanzas 1.
- Cartas de giro como acción del turno (avanzan 1 además de su efecto): Gira la rosa, Mano amiga, Relevo y Espejo (repite la última carta con número jugada).
- Compañeros: mismo número que el jugador anterior → los dos avanzan 2 más. Huellas: tu carta «en casa» queda en la casilla de donde saliste; quien caiga ahí puede cambiarla.
- La rosa gira un cuarto al terminar cada ronda (todos jugaron una vez). Meta: **96 pasos** (tres vueltas); ≈10 rondas por partida. Quien llega primero cierra la ronda y gana el que llegó más lejos.
- Simulación (1,000 partidas): jugar siempre la carta más alta pierde contra un rival astuto (22 % frente a 78 % en 2 jugadores); asientos parejos; jugar al azar casi nunca gana.
- Interfaz: indicador de turno, cada carta de la mano muestra cuánto avanza, botón Descansar, reglas y tutorial reescritos. El motor anterior (todos a la vez) queda en `src/motor-clasico` (y `?lab`).

## v0.9.0 — Ficha propia: la baliza
- El peón clásico se cambió por la **baliza**: plinto hexagonal, columna facetada, aro de latón y una gema que gira sobre la punta. Solo cambia el color; es fácil de fabricar y no se parece a ninguna ficha conocida.

## v0.8.1 — Decisiones en teléfono horizontal
- Rival, palo, Espejo y cambio de huella aparecen flotando sobre el tablero, para que la mano siga completa en la columna.

## v0.8.0 — Solo horizontal, sin desplazarse
- Tablet y teléfono: el juego se ve solo en horizontal. En vertical aparece «Gira el dispositivo» y la partida queda en pausa (Android instalado bloquea la orientación; iOS no lo permite).
- Pantallas rediseñadas para aprovechar el ancho y no necesitar desplazarse: inicio, preparar partida (dos columnas, botones arriba), pausa y ajustes, resultados.
- Teléfono horizontal: la mano va en una columna a la derecha y el tablero ocupa el resto; la cámara encuadra en el espacio libre.
- Respeta las zonas seguras laterales (muesca) en iPhone y iPad.
- Texto «dispositivo» en lugar de «teléfono».

## v0.7.0 — Rediseño realista
- Mesa de madera, tablero de cartón impreso con marco de nogal, rosa de latón, puertas de madera, luz cálida y reflejos suaves.
- Cartas nuevas con arte detallado (papel con grano, marco, índices en las esquinas, emblemas con volumen, dorso ornamental).
- Fichas convertidas en peones de mesa que solo cambian de color (violeta, marfil, naranja, azul, rosa, turquesa).
- Interfaz en tonos de papel y madera; el panel inferior cubre el borde del iPad/iPhone; barra de estado translúcida en iOS.
- Encuadre de cámara para iPhone, iPad (vertical y horizontal) y computadora.
- Paisajes con superficie granulada; el historial se conserva al retomar una partida guardada.
- Sistema de versiones (este archivo).

## v0.6.0 — PWA y publicación (fase 6)
- Instalable y sin internet, pantalla de carga, aviso si falta WebGL, calidad gráfica automática, accesibilidad revisada con axe-core, publicación en GitHub Pages.

## v0.5.0 — Tutorial y ajustes (fase 5)
- Tutorial, varias personas en un teléfono, ajustes (sonido, música, vibración, velocidad, calidad), reglas dentro del juego y guardado automático.

## v0.4.0 — Personajes y efectos (fase 4)
- Seis personajes, paisajes por zona, lazo de compañeros, podio y confeti, sonido sintetizado. (Los personajes se cambiaron después por peones.)

## v0.3.0 — Partida completa (fase 3)
- Partida contra rivales automáticos con interfaz completa: mano, mesa, duelo, adivina, historial.

## v0.2.0 — Prueba de sensación (fase 2)
- Tablero 3D, ficha que salta casilla por casilla, cámara que sigue, rosa giratoria.

## v0.1.0 — Motor de reglas (fase 1)
- Motor en TypeScript, pruebas, simulación de partidas y laboratorio. Después se amplió a 2–6 jugadores.
