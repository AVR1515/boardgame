# Rumbo — juego de mesa 3D (PWA)

Toda la interfaz va en español. El encargo completo está en `PROMPT.md`; el diseño visual aprobado y las reglas de referencia, en `referencia/`.

## Reglas del proyecto
- **`referencia/motor.js` es la fuente de verdad de las reglas.** No cambiar reglas sin preguntar; si algo no funciona, proponerlo.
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

## Cómo funciona el motor
- `crearPartida({np, semilla})` y `aplicar(estado, {tipo:'responder', jugador, valor})`.
- Decisiones pendientes en `estado.pendientes` (varias a la vez al escoger carta y en el Duelo). `valor` es un índice de mano, un palo (índice en `PALOS`) o un id de jugador; ver `Pregunta.opciones`. Huella: −1 = no cambiar.
- Etapas: inicio_ronda → cartas → giros → espejos → resolver → casillas → fin_ronda.
- Eventos con `para` son privados de ese jugador (preparado para el modo en línea).
- Cada carta física tiene `id` fijo (0–47) para animarla.

## Comandos
`npm run dev` (laboratorio del motor) · `npm test` · `npm run tipos` · `npm run simular [-- n]` · `npm run build`

## Decisiones tomadas
- TypeScript 7, Vite 8, React 19, Vitest 5 (versiones actuales). three/R3F/drei/zustand/vite-plugin-pwa se instalan en la fase 2/6.
- Dificultad de rivales = probabilidad de escoger carta al azar: fácil 50 %, normal 20 %, difícil 0 % (la difícil es el bot de referencia). *Pendiente de confirmar.*
- Duelo: las dos cartas se piden a la vez (no importa el orden; mismo resultado que el original).

## Dudas abiertas sobre las reglas
- **Desempate final:** `motor.js` mide la carta más fuerte con la rosa ya girada y las posiciones finales, no las de la comparación. Se portó igual (fiel); se propone medirla al comparar.
- Caso extremo sin cartas para reponer (mazo y descarte vacíos): el motor lo tolera (mano con menos de 4), pero no ocurre en 10,000+ partidas simuladas.
