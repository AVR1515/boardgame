# Cómo publicar Rumbo

Rumbo es una página estática: basta con servir la carpeta `dist/` por **HTTPS** (la app instalable y el modo sin internet lo exigen).

## Opción 1 · GitHub Pages (ya preparada)
1. En el repositorio: **Settings → Pages → Source: GitHub Actions** (una sola vez).
2. Al actualizar la rama `main`, el flujo `.github/workflows/publicar.yml` corre las pruebas, construye y publica.
3. La dirección queda como `https://<usuario>.github.io/<repositorio>/`. Todas las rutas son relativas, así que funciona en una subcarpeta.

## Opción 2 · Cualquier hosting estático (Netlify, Cloudflare Pages, Render, etc.)
- Comando de construcción: `npm run build` · carpeta a publicar: `dist`.

## Probar antes de publicar
`npm run build && npm run preview` y abrir la dirección que indica (http://localhost:4173).

## Instalar en el teléfono
- **Android / computadora (Chrome, Edge):** botón «Instalar» en el inicio del juego o el icono de instalar de la barra de direcciones.
- **iPhone / iPad (Safari):** Compartir → Añadir a pantalla de inicio (el juego lo explica en el inicio).

## Versiones nuevas
Al publicar, los jugadores que ya lo tienen instalado ven «Hay una versión nueva» en el inicio o en la pausa (nunca a mitad de una jugada) y la aceptan cuando quieren.
