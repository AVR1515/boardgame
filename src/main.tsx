import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const raiz = document.getElementById('raiz')!;
const lab = new URLSearchParams(location.search).has('lab');

if (lab) {
  void import('./lab/main.tsx');
} else {
  void import('./ui/PruebaSensacion.tsx').then(({ PruebaSensacion }) => {
    createRoot(raiz).render(<StrictMode><PruebaSensacion /></StrictMode>);
  });
}
