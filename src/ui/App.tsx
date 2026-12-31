import { useEffect, useRef } from 'react';
import { Suspense, lazy } from 'react';
import { usePwa, webglDisponible } from '../pwa.ts';
const Escena = lazy(() => import('../escena/Escena.tsx').then((m) => ({ default: m.Escena })));
import { useJuego } from '../partida/almacen.ts';
import { useAjustes } from '../ajustes.ts';
import { director } from '../director/director.ts';
import { activarAudio, ajustesSonido, musica } from '../director/sonido.ts';
import { reloj } from '../director/tiempo.ts';
import { Inicio, Panel, Pausa, Preparar, Resultados } from './Pantallas.tsx';
import { Tutor } from './Tutor.tsx';
import { GiraPantalla, bloquearHorizontal, useVertical } from './GiraPantalla.tsx';
import { Hud } from './Hud.tsx';
import { Mano } from './Mano.tsx';
import { Mesa, Superposiciones } from './Mesa.tsx';
import { Historial } from './Historial.tsx';
import { mundo } from '../escena/mundo.ts';
import '../fuentes.css';
import './juego.css';

function Cargando() {
  return <div className="carga" role="status" aria-label="Cargando el tablero"><b>RUMBO</b><i /></div>;
}

function SinWebGL() {
  return (
    <main className="pantalla inicio">
      <h1 className="logo">RUMBO</h1>
      <div className="hoja">
        <h2>No se pueden mostrar los gráficos 3D</h2>
        <p className="nota">Este navegador o dispositivo no permite WebGL, que Rumbo necesita para dibujar el tablero. Prueba con otro navegador (Chrome, Safari o Firefox actualizados), activa la aceleración por hardware o abre el juego en otro dispositivo.</p>
        <button className="gran prim" onClick={() => location.reload()}>Reintentar</button>
      </div>
    </main>
  );
}

const hayWebGL = webglDisponible();

export function App() {
  const pantalla = useJuego((s) => s.pantalla);
  const pausa = useJuego((s) => s.pausa);
  const np = useJuego((s) => s.config.np);
  const viajeros = useJuego((s) => s.config.viajeros);
  const velocidad = useAjustes((s) => s.velocidad);
  const sonido = useAjustes((s) => s.sonido);
  const musicaOn = useAjustes((s) => s.musica);
  const vibrar = useAjustes((s) => s.vibrar);
  const calidad = useAjustes((s) => s.calidad);
  const calidadAuto = useAjustes((s) => s.calidadAuto);
  const bajarCalidad = () => { const c = useAjustes.getState().calidad; useAjustes.getState().fijar({ calidad: c === 'alta' ? 'media' : 'baja' }); };
  const ocupado = useAjustes((s) => s.ocupado);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const vertical = useVertical();

  useEffect(() => { reloj.velocidad = velocidad === 'rapida' ? 2.2 : 1; document.documentElement.style.setProperty('--vel', String(reloj.velocidad)); }, [velocidad]);
  useEffect(() => { ajustesSonido.activo = sonido; ajustesSonido.musica = musicaOn; ajustesSonido.vibrar = vibrar; musica(sonido && musicaOn); }, [sonido, musicaOn, vibrar]);
  useEffect(() => {
    const f = () => { activarAudio(); bloquearHorizontal(); };
    window.addEventListener('pointerdown', f, { once: true });
    window.addEventListener('keydown', f, { once: true });
    return () => { window.removeEventListener('pointerdown', f); window.removeEventListener('keydown', f); };
  }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && useJuego.getState().panel) { useJuego.setState({ panel: null }); return; }
      if (e.key === 'Escape' && useJuego.getState().pantalla === 'juego') { reloj.pausado = !useJuego.getState().pausa; useJuego.setState({ pausa: !useJuego.getState().pausa }); } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  useEffect(() => { (window as unknown as Record<string, unknown>).__rumbo = { director, mundo, reloj, useJuego, usePwa }; }, []);

  if (!hayWebGL) return <SinWebGL />;
  const enJuego = pantalla === 'juego' || pantalla === 'resultados';
  return (
    <div
      className="app"
      onPointerDown={(e) => { toque.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        // Tocar la escena (sin arrastrar) salta la animación en curso.
        const t = toque.current; toque.current = null;
        if (t && ocupado && (e.target as HTMLElement).tagName === 'CANVAS' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) director.saltarAnimacion();
      }}
    >
      <section className="escena" aria-label="Tablero 3D" aria-hidden={!enJuego}>
        <Suspense fallback={<Cargando />}><Escena np={np} viajeros={viajeros} calidad={calidad} medir={pantalla === 'juego' && !pausa} alLento={calidadAuto ? bajarCalidad : undefined} /></Suspense>
      </section>
      {pantalla === 'inicio' && <Inicio />}
      {pantalla === 'preparar' && <Preparar />}
      {enJuego && (
        <>
          <Hud />
          <Superposiciones />
          <div className="abajo"><Tutor /><Mesa /><Mano /></div>
          {ocupado && pantalla === 'juego' && <button className="saltar" onClick={() => director.saltarAnimacion()} aria-label="Saltar la animación">Saltar ⏭</button>}
          <Historial />
        </>
      )}
      {pausa && <Pausa />}
      <Panel />
      {pantalla === 'resultados' && <Resultados />}
      {vertical && <GiraPantalla />}
    </div>
  );
}
