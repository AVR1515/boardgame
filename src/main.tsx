import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { iniciarPwa } from './pwa.ts';
import './fuentes.css';

const raiz = document.getElementById('raiz')!;
const q = new URLSearchParams(location.search);

if (q.has('cartas')) {
  // Las letras deben estar listas antes de dibujar las cartas.
  void Promise.all([document.fonts.load('700 40px Fraunces'), document.fonts.load('600 20px Fraunces')]).catch(() => {}).then(() => import('./ui/GaleriaCartas.tsx')).then(({ GaleriaCartas }) => createRoot(raiz).render(<StrictMode><GaleriaCartas /></StrictMode>));
} else if (q.has('lab')) {
  void import('./lab/main.tsx'); // laboratorio de reglas (fase 1)
} else if (q.has('viajeros')) {
  void import('./ui/Galeria.tsx').then(({ Galeria }) => createRoot(raiz).render(<StrictMode><Galeria /></StrictMode>)); // galería de personajes (fase 4)
} else if (q.has('prueba')) {
  void import('./ui/PruebaSensacion.tsx').then(({ PruebaSensacion }) => createRoot(raiz).render(<StrictMode><PruebaSensacion /></StrictMode>)); // prueba de sensación (fase 2)
} else {
  iniciarPwa();
  // Las letras deben estar listas antes de dibujar las cartas (si tardan, se sigue sin ellas).
  const letras = Promise.race([Promise.all([document.fonts.load('700 40px Fraunces'), document.fonts.load('600 20px Fraunces'), document.fonts.load('700 16px Figtree')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  void letras.then(() => import('./ui/App.tsx')).then(({ App }) => createRoot(raiz).render(<StrictMode><App /></StrictMode>));
}
