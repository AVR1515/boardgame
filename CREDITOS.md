# Créditos y licencias

Fases 1–2 (motor, laboratorio y prueba de sensación): no usan recursos externos. Código, geometrías, símbolos (dibujados por código) y sonidos (sintetizados con Web Audio) son propios.

Dependencias (licencia MIT): React, Vite, Vitest, Three.js, React Three Fiber, drei, Zustand. TypeScript: Apache-2.0.

Las letras Unbounded y Figtree (SIL Open Font License) se añadirán en la fase 4 y se anotarán aquí.

## Fase 3
- **Unbounded** (títulos y números) y **Figtree** (texto): SIL Open Font License 1.1, uso comercial permitido. Se instalan con `@fontsource-variable/unbounded` y `@fontsource-variable/figtree` y se guarda solo el subconjunto latino dentro de la app (`src/fuentes.css`), para que funcionen sin internet.

## Fase 4
- Los seis viajeros (coquí, tortuga, colibrí, cangrejo, cabra, zorro), los paisajes, el podio y el confeti son geometría propia hecha con código (sin modelos ni texturas externas). Los retratos de `public/viajeros/` son capturas de esos mismos modelos.
- Sonidos: sintetizados con Web Audio, sin archivos.

## Fase 6
- Iconos de la app (`public/icono.svg`, `public/iconos/`): diseño propio (una rosa de los vientos).
- Herramientas de desarrollo: `vite-plugin-pwa` y `workbox` (MIT / Apache-2.0), `axe-core` (MPL-2.0, solo para pruebas; no va en el juego).
