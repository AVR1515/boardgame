import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { iniciarPwa } from './pwa.ts';

const raiz = document.getElementById('raiz')!;
const q = new URLSearchParams(location.search);

if (q.has('lab')) {
  void import('./lab/main.tsx'); // laboratorio de reglas (fase 1)
} else if (q.has('viajeros')) {
  void import('./ui/Galeria.tsx').then(({ Galeria }) => createRoot(raiz).render(<StrictMode><Galeria /></StrictMode>)); // galería de personajes (fase 4)
} else if (q.has('prueba')) {
  void import('./ui/PruebaSensacion.tsx').then(({ PruebaSensacion }) => createRoot(raiz).render(<StrictMode><PruebaSensacion /></StrictMode>)); // prueba de sensación (fase 2)
} else {
  iniciarPwa();
  void import('./ui/App.tsx').then(({ App }) => createRoot(raiz).render(<StrictMode><App /></StrictMode>));
}
