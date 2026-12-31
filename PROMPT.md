# Construye Rumbo: juego de mesa en 3D, como app web instalable (PWA)

Vas a construir **Rumbo**, un juego de mesa original de carrera con cartas. Las reglas ya están diseñadas y probadas con miles de partidas simuladas. Tu trabajo es convertirlo en un juego 3D inmersivo, con personajes que se mueven por el tablero, para teléfono y computadora.

Toda la interfaz va en español. Háblame en español.

## 1. La experiencia que quiero

Quiero la sensación de los juegos de mesa 3D premium de teléfono, como la versión de paga de Monopoly: un tablero que se siente físico, muñecos que caminan casilla por casilla, una cámara que sigue la acción y animaciones que hacen emocionante cada turno.

Toma de ahí **solo el nivel de calidad y de inmersión**. No copies su tablero cuadrado, sus fichas, su mascota, sus colores, sus textos ni su interfaz. Rumbo tiene su propia identidad, y nadie debe poder decir que está basado en otro juego.

El tono es alegre y positivo. Nada de violencia, crimen, apuestas ni compras dentro del juego.

## 2. Archivos de referencia

Están en `referencia/`. Míralos todos antes de escribir código.

- `motor.js`: las reglas completas en JavaScript, con rivales automáticos. **Es la fuente de verdad de las reglas.** Si algo de este documento lo contradice, avísame.
- `tablero.png`, `cartas.png`, `reglas.png`, `caja.png`: el diseño visual aprobado.
- `partida-2d.png`: el prototipo 2D jugable. Sirve para ver qué información necesita el jugador, no como diseño final.

## 3. Reglas

**Meta:** ser el primero en dar dos vueltas a una ruta de 32 casillas (64 pasos). De 2 a 6 jugadores (ampliado desde 3–6). No hay dados.

**Cartas**
- Mazo principal, 48 cartas: 36 con número (del 1 al 9 en cuatro palos: Sol, Mar, Monte y Flor) y 12 giros (tres de cada uno).
- Mazo de rumbo, 12 cartas: tres por palo.
- Cada jugador tiene siempre cuatro cartas. Cuando se acaba un mazo, se baraja su descarte.

**Cada ronda**
1. Se vira una carta de rumbo. Ese palo manda: le gana a cualquier otro.
2. Todos escogen una carta en secreto, a la vez.
3. Se revelan juntas y cada mano se repone a cuatro.
4. Se cumplen los giros, en orden de turno. El jugador que empieza cambia cada ronda. Los Espejos se cumplen al final.
5. Se comparan las cartas con número. Primero ganan las del palo que manda y después el valor más alto. En un empate gana quien va más atrás.
6. Avanzan: el primero 5 pasos, el segundo 3 y los demás 1. Quien jugó un giro también avanza 1; quien jugó Espejo compite con la carta copiada.
7. Se resuelven las predicciones de Adivina de la ronda anterior.
8. Se cumple la casilla donde cayó cada uno, según el orden de la ronda. Solo se cumple una casilla por jugador: moverse por su efecto no activa otra.
9. Si el jugador quedó sobre una huella, puede cambiarla por una carta de su mano.
10. La rosa gira un cuarto hacia la derecha.

**La rosa gira.** El tablero tiene cuatro zonas de ocho casillas: Norte (29 a 4), Este (5 a 12), Sur (13 a 20) y Oeste (21 a 28). La rosa del centro le apunta un palo a cada zona. Al empezar: Sol al Norte, Mar al Este, Monte al Sur y Flor al Oeste. Si juegas el palo de la zona donde estás, tu carta vale 3 más.

**Compañeros de viaje.** Los jugadores que revelan el mismo número impreso avanzan 2 pasos más cada uno. La carta copiada con Espejo también cuenta.

**Huellas.** Quien gana la ronda deja su carta boca arriba en la casilla de donde salió, excepto en la salida o si ganó con un Espejo. Si ya había una huella ahí, la vieja va al descarte.

**Giros**
- **Gira la rosa:** escoges qué palo apunta a tu zona.
- **Mano amiga:** escoges a un jugador y los dos avanzan 2.
- **Espejo:** copias una carta con número que jugó otro.
- **Relevo:** cambias de lugar con quien va justo delante de ti.

**Casillas**
- **De palo:** si es el palo que manda, avanzas 1 más.
- **Atajo:** avanzas 3 más.
- **Duelo:** retas a un rival. Cada uno juega una carta de su mano y el número más alto avanza 3. Un giro vale 0. En empate no pasa nada. Los dos reponen.
- **Adivina:** nombras el palo que otro jugador va a jugar en la próxima ronda. Si aciertas, avanzas 2 y él retrocede 2.

**Final:** si varios completan 64 pasos en la misma ronda, gana quien llegó más lejos. Si siguen empatados, gana la carta más fuerte de esa ronda.

**Orden de las casillas**
`0 salida, 1 sol, 2 mar, 3 monte, 4 flor, 5 adivina, 6 sol, 7 mar`  
`8 monte, 9 atajo, 10 flor, 11 sol, 12 mar, 13 duelo, 14 monte, 15 flor`  
`16 adivina, 17 sol, 18 mar, 19 monte, 20 flor, 21 sol, 22 atajo, 23 mar`  
`24 monte, 25 flor, 26 sol, 27 adivina, 28 mar, 29 duelo, 30 monte, 31 flor`  

## 4. Identidad visual

- **Colores:** Sol `#FFC42E`, Mar `#1D4FC4`, Monte `#37B679`, Flor `#D43B4C`, tinta `#17233F`, fondo menta `#BFE6E0`, centro `#E4F5F1`, casillas especiales `#34466F`.
- **Letras:** Unbounded (títulos y números) y Figtree (texto). Guárdalas dentro de la app para que funcionen sin internet.
- **Símbolos:** sol con rayos, tres olas, monte con nieve y flor de cinco pétalos. Cada palo se reconoce por su símbolo y no solo por su color. Subraya el 6 y el 9.
- **Forma del tablero:** es una ruta cerrada con cuatro lóbulos, como una rosa de los vientos. En una mesa de 1200 × 1200 con centro en (600, 600), el radio es `440 + 46 · cos(4θ)`, con θ = 0 en el Norte y avanzando hacia la derecha. Las 32 casillas miden lo mismo a lo largo de la curva y la ruta tiene 90 de ancho. Cuatro puertas separan las zonas.

## 5. El mundo en 3D

- El tablero es una isla en miniatura sobre un mar tranquilo. Cada zona tiene su propio paisaje inspirado en los palos: playa y sol, muelle y olas, montes con nieve, y jardín de flores.
- La ruta tiene relieve: casillas con borde biselado, puertas de verdad y objetos especiales en Atajo, Duelo y Adivina.
- La rosa de los vientos es una pieza grande y mecánica en el centro. Cuando gira, se debe sentir su peso. La zona cuyo palo cambió se ilumina con su nuevo color.
- Las huellas son cartas físicas que se quedan sobre la casilla.
- Estilo: juguete de alta calidad, con materiales suaves, luz cálida, sombras de contacto y colores vivos. No busques realismo fotográfico.

**Personajes.** Seis viajeros originales que se puedan distinguir por su silueta: coquí, tortuga, colibrí, cangrejo, cabra y zorro. Cada uno con su color y un accesorio de explorador. Hazlos tú con geometría propia, estilizados y con partes que se puedan animar. Cada uno necesita: espera, salto entre casillas, celebración, sorpresa y tristeza leve. Si más adelante uso modelos `.glb`, deben poder reemplazarse sin tocar la lógica.

## 6. Cámara y animación

- La cámara muestra el tablero completo mientras escojo carta. Luego se acerca a la revelación, sigue al personaje que se mueve y vuelve. También la puedo girar y acercar con los dedos o el ratón.
- Los personajes saltan **casilla por casilla**, con anticipación, arco, estiramiento al caer, polvo y sonido. Nunca se deslizan ni aparecen de golpe, salvo en el Relevo.
- Las cartas se reparten, se levantan al tocarlas, vuelan a la mesa boca abajo y se viran juntas con una pausa de suspenso.
- Cada función nueva tiene su propio momento visual:
  - Rosa: gira con inercia y la zona se enciende.
  - Compañeros: los personajes se saludan y un lazo de luz los une.
  - Huella: la carta cae sobre la casilla; al recogerla vuela a la mano.
  - Relevo: los dos personajes cruzan por el aire.
  - Espejo: la carta se transforma en la copiada.
  - Duelo: cámara cercana, los dos frente a frente.
  - Adivina: una nube de pensamiento con el palo predicho.
- La victoria tiene una celebración completa, con podio y confeti.
- Todo se puede acelerar: velocidad normal, rápida y tocar para saltar. Una ronda sin decisiones extra debe tomar unos 10 segundos a velocidad normal.
- Si el sistema pide menos movimiento, usa cortes suaves en vez de vuelos de cámara.

## 7. Interfaz

- Diseña primero para teléfono en vertical, y adapta a horizontal y a computadora.
- Siempre visible: palo que manda, palo de mi zona, mis cuatro cartas, y posición y vuelta de cada jugador.
- En cada carta de mi mano, marca si es del palo que manda y si vale 3 más en mi zona.
- Explica cada resultado con una frase corta junto a la acción, no con un párrafo. Guarda un historial de la ronda que se pueda abrir.
- Pantallas: inicio, preparar partida (cantidad de jugadores, personaje, dificultad), partida, pausa, resultados, reglas y ajustes (sonido, música, velocidad, calidad gráfica).
- Un tutorial jugable de unas tres rondas que enseñe una cosa a la vez.
- Botones de 44 px o más, buen contraste, uso con teclado y textos para lectores de pantalla en los controles.

## 8. Modos de juego

- **Primera versión:** yo contra rivales automáticos, con tres dificultades. Nunca pueden mirar las cartas ocultas de otros.
- **También:** varias personas en el mismo teléfono, con una pantalla de "pásale el teléfono a…" para esconder las cartas.
- **Más adelante, no lo construyas todavía:** partidas en línea. Solo deja la lógica preparada.

## 9. Arquitectura

Usa TypeScript, Vite, React, Three.js con React Three Fiber y drei, Zustand para el estado, `vite-plugin-pwa` y Vitest. Consulta la documentación actual de cada una antes de configurarla. Si propones otra cosa, explícame por qué antes de cambiarla.

La separación más importante:

1. **Motor de reglas** (`src/motor`): TypeScript puro, sin React, sin Three.js y sin tiempos. Porta `referencia/motor.js` a una función que recibe un estado y una acción, y devuelve el estado nuevo y una **lista ordenada de eventos** (por ejemplo `carta_revelada`, `rosa_giro`, `paso`, `huella_dejada`). El estado se debe poder guardar como JSON. El azar usa una semilla, para poder repetir una partida.
2. **Director** (`src/director`): toma esos eventos y los convierte en una fila de animaciones, cámara y sonido. Las animaciones nunca deciden reglas.
3. **Escena** (`src/escena`) e **interfaz** (`src/ui`): solo muestran.

El `motor.js` original usa generadores, así que no se puede guardar a mitad de partida. Por eso hay que portarlo y no solo importarlo.

## 10. PWA y rendimiento

- Se puede instalar en Android, iPhone y computadora, con iconos, pantalla de inicio y pantalla completa. En iPhone, muestra cómo añadirla a la pantalla de inicio.
- Funciona completa sin internet después de la primera carga. Avisa cuando haya una versión nueva, sin interrumpir la partida.
- Guarda la partida automáticamente y la retoma al volver.
- Meta: 60 cuadros por segundo en un teléfono de gama media reciente y nunca menos de 30 en uno modesto. Usa instancias, texturas comprimidas y una calidad gráfica que se ajuste sola.
- Descarga inicial de menos de 5 MB. Lo pesado se carga después, con una pantalla de carga bonita.
- El sonido empieza solo después del primer toque. La vibración es opcional, porque no todos los navegadores la permiten.
- Si WebGL no está disponible, muestra un mensaje claro.

Usa solo recursos hechos por ti o con licencia libre para uso comercial. Anota cada recurso externo y su licencia en `CREDITOS.md`.

## 11. Pruebas

- Pruebas del motor para cada regla de la sección 3, incluidos los casos raros: todos juegan giros, Espejo sin carta que copiar, Relevo cuando vas primero, huella sobre huella y varios que llegan a la vez.
- En todo momento hay exactamente 48 cartas entre manos, mazo, descarte y huellas.
- Una simulación de 1,000 partidas de cuatro rivales automáticos. Deben terminar todas, con una mediana cercana a 15 rondas. Un jugador que escoge al azar debe ganar alrededor del 3%.
- Prueba la app en un navegador real, en tamaño de teléfono y de computadora. Toma capturas y míralas antes de decirme que algo está listo.

## 12. Cómo quiero que trabajes

Trabaja por fases. Al final de cada una, déjame algo que pueda abrir y probar, dime cómo verlo, enséñame capturas y **espera mi aprobación**.

1. **Motor:** reglas portadas, pruebas pasando y simulación.
2. **Prueba de sensación:** tablero 3D, un personaje que salta casilla por casilla, la cámara que lo sigue y la rosa girando. Esta fase decide si el juego se siente como quiero, así que cuídala.
3. **Partida completa** contra rivales automáticos, con interfaz funcional.
4. **Personajes, paisajes, efectos y sonido.**
5. **Tutorial, varios jugadores en un teléfono, ajustes y guardado.**
6. **PWA, rendimiento, accesibilidad y publicación.**
7. **Rediseño realista (fase futura, pedida por el usuario después de la fase 4):** que el juego se vea como un **tablero de mesa real**, fotografiable, pensando en que a futuro pueda existir una **versión física**. Referencia de sensación: las versiones de tableta/teléfono de los juegos de mesa clásicos (p. ej. Monopoly en iPhone/iPad): materiales creíbles (cartón, madera, papel, plástico, fieltro), iluminación y sombras realistas, cartas con mucho más detalle (ilustración, tipografía, bordes, textura de papel), piezas que parezcan miniaturas físicas y un entorno de mesa real. Se abandonan los colores planos «de juego digital» a favor de una paleta de producto impreso. Sin copiar la identidad (nombre, logos, diseño, personajes) de ningún juego existente: solo la idea de «tablero real». Hay que decidir antes con el usuario el alcance de los activos (texturas y modelos propios o de licencia libre) y el impacto en el peso de descarga y el rendimiento.

Empieza así: lee los archivos de referencia, crea un `CLAUDE.md` con las decisiones y las reglas del proyecto, y enséñame un plan corto de la fase 1 con cualquier duda que tengas. No cambies las reglas del juego sin preguntarme. Si ves una que no funciona bien, propónmela.
