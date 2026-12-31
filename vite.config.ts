import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

// La versión sale de package.json (un solo lugar) y se escribe en la app al compilar.
const version = (JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }).version;

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    VitePWA({
      // «prompt»: la versión nueva espera a que el jugador la acepte (nunca interrumpe una partida).
      registerType: 'prompt',
      includeAssets: ['icono.svg', 'iconos/apple-touch-icon.png', 'viajeros/*.png'],
      manifest: {
        name: 'Rumbo',
        short_name: 'Rumbo',
        description: 'Carrera de cartas en 3D para 2 a 6 jugadores.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#2A1D15',
        theme_color: '#2A1D15',
        categories: ['games'],
        icons: [
          { src: 'iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
});
