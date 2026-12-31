// Instalación y actualización de la app (PWA). Todo es opcional: sin service worker el juego funciona igual.
import { create } from 'zustand';
import { registerSW } from 'virtual:pwa-register';

interface EventoInstalar extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

interface EstadoPwa {
  /** Hay una versión nueva ya descargada, esperando a que el jugador la acepte. */
  nuevaVersion: boolean;
  /** Ya se puede usar sin internet. */
  listaSinInternet: boolean;
  /** El navegador permite instalar con un botón (Android y computadora). */
  puedeInstalar: boolean;
  actualizar: () => void;
  instalar: () => Promise<void>;
}

let aplicar: ((recargar?: boolean) => Promise<void>) | null = null;
let eventoInstalar: EventoInstalar | null = null;

export const usePwa = create<EstadoPwa>(() => ({
  nuevaVersion: false, listaSinInternet: false, puedeInstalar: false,
  actualizar: () => { void aplicar?.(true); },
  instalar: async () => {
    if (!eventoInstalar) return;
    await eventoInstalar.prompt();
    await eventoInstalar.userChoice;
    eventoInstalar = null;
    usePwa.setState({ puedeInstalar: false });
  },
}));

export function iniciarPwa(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); eventoInstalar = e as EventoInstalar; usePwa.setState({ puedeInstalar: true }); });
  window.addEventListener('appinstalled', () => { eventoInstalar = null; usePwa.setState({ puedeInstalar: false }); });
  if (!('serviceWorker' in navigator)) return;
  aplicar = registerSW({
    onNeedRefresh() { usePwa.setState({ nuevaVersion: true }); },
    onOfflineReady() { usePwa.setState({ listaSinInternet: true }); },
  });
}

/** iPhone o iPad con Safari y todavía sin instalar: ahí no hay botón, hay que enseñar el gesto. */
export function esIosSinInstalar(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalada = (navigator as unknown as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  return ios && !instalada;
}

export function webglDisponible(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}
