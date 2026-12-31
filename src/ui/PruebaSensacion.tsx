// Fase 2 — Prueba de sensación: tablero 3D, personajes que saltan casilla por casilla,
// cámara que sigue la acción y la rosa girando. Los botones son solo para probar; el juego completo llega en la fase 3.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Escena } from '../escena/Escena.tsx';
import { director, NOMBRES } from '../director/director.ts';
import { activarAudio, ajustesSonido } from '../director/sonido.ts';
import { reloj } from '../director/tiempo.ts';
import { useAjustes } from '../ajustes.ts';
import { aplicar, crearPartida, decidir, vistaPara, crearAzar } from '../motor/index.ts';
import type { Estado, Evento } from '../motor/index.ts';
import { mundo } from '../escena/mundo.ts';
import './prueba.css';

function rondaAutomatica(e: Estado, azar: () => number): { estado: Estado; eventos: Evento[] } {
  const ronda = e.ronda;
  const eventos: Evento[] = [];
  while (e.gana === null && e.ronda === ronda) {
    const q = e.pendientes[0];
    const r = aplicar(e, { tipo: 'responder', jugador: q.jugador, valor: decidir(vistaPara(e, q.jugador), q, azar, 0.15) });
    e = r.estado; eventos.push(...r.eventos);
  }
  return { estado: e, eventos };
}

export function PruebaSensacion() {
  const { velocidad, sonido, ocupado, leyenda, auto, np, fijar } = useAjustes();
  const partida = useRef<{ estado: Estado; azar: () => number } | null>(null);
  const [ronda, setRonda] = useState(0);
  const [fin, setFin] = useState(false);

  const nueva = useCallback((n = np) => {
    const semilla = Math.floor(Math.random() * 2 ** 31);
    partida.current = { estado: crearPartida({ np: n, semilla }).estado, azar: crearAzar(semilla ^ 0x9e3779b1) };
    setRonda(1); setFin(false);
  }, [np]);

  useEffect(() => { nueva(); }, [nueva]);
  useEffect(() => { reloj.velocidad = velocidad === 'rapida' ? 2.2 : 1; }, [velocidad]);
  useEffect(() => { ajustesSonido.activo = sonido; }, [sonido]);

  // Primer toque: se activa el sonido (los navegadores lo exigen).
  useEffect(() => {
    const f = () => activarAudio();
    window.addEventListener('pointerdown', f, { once: true });
    window.addEventListener('keydown', f, { once: true });
    return () => { window.removeEventListener('pointerdown', f); window.removeEventListener('keydown', f); };
  }, []);

  const jugarRonda = useCallback(async () => {
    const p = partida.current; if (!p || p.estado.gana !== null) return;
    const r = rondaAutomatica(p.estado, p.azar);
    p.estado = r.estado;
    setRonda(r.estado.ronda); setFin(r.estado.gana !== null);
    await director.reproducir(r.eventos);
  }, []);

  // Modo automático: encadena rondas hasta que alguien gane.
  useEffect(() => {
    if (!auto || ocupado || fin) return;
    const t = setTimeout(() => { void jugarRonda(); }, 250);
    return () => clearTimeout(t);
  }, [auto, ocupado, fin, jugarRonda]);

  useEffect(() => { (window as unknown as Record<string, unknown>).__rumbo = { director, mundo, reloj, partida }; }, []);

  const reiniciar = () => { fijar({ auto: false }); director.reiniciar(); nueva(); };
  const e = partida.current?.estado;

  return (
    <div className="prueba">
      <Escena np={np} />
      <div className="leyenda" role="status" aria-live="polite">{leyenda || (e ? `Ronda ${ronda}` : '')}</div>
      {ocupado && <button className="saltar" onClick={() => director.saltarAnimacion()} aria-label="Saltar la animación">Saltar ⏭</button>}
      <div className="barra">
        <div className="fila">
          <button className="prim" disabled={ocupado || fin} onClick={() => void jugarRonda()}>Jugar una ronda</button>
          <button className={auto ? 'on' : ''} aria-pressed={auto} onClick={() => fijar({ auto: !auto })}>Auto</button>
          <button className={velocidad === 'rapida' ? 'on' : ''} aria-pressed={velocidad === 'rapida'} onClick={() => fijar({ velocidad: velocidad === 'rapida' ? 'normal' : 'rapida' })}>Rápida</button>
          <button className={sonido ? 'on' : ''} aria-pressed={sonido} onClick={() => { activarAudio(); fijar({ sonido: !sonido }); }}>Sonido</button>
        </div>
        <details className="mas">
          <summary>Más pruebas</summary>
          <div className="fila">
            <button disabled={ocupado} onClick={() => void director.demoSaltar(0, 1)}>Saltar 1</button>
            <button disabled={ocupado} onClick={() => void director.demoSaltar(0, 3)}>Saltar 3</button>
            <button disabled={ocupado} onClick={() => void director.demoSaltar(0, 5)}>Saltar 5</button>
            <button disabled={ocupado} onClick={() => void director.demoRosa(((mundo.rosa?.actual() ?? 0) + 1) % 4)}>Girar la rosa</button>
          </div>
          <div className="fila">
            <button className="sec" disabled={ocupado} onClick={() => director.demoEmocion(0, 'celebra')}>Celebra</button>
            <button className="sec" disabled={ocupado} onClick={() => director.demoEmocion(0, 'sorpresa')}>Sorpresa</button>
            <button className="sec" disabled={ocupado} onClick={() => director.demoEmocion(0, 'triste')}>Tristeza</button>
            <button className="sec" onClick={reiniciar}>Reiniciar</button>
          </div>
        </details>
        {e && fin && <div className="info">¡Terminó! Ganó {NOMBRES[e.gana!]}. Pulsa «Reiniciar» en «Más pruebas».</div>}
      </div>
    </div>
  );
}
