import { useState } from 'react';
import type { Dificultad } from '../motor/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
import { NOMBRES } from '../director/director.ts';
import { poner, useJuego } from '../partida/almacen.ts';
import { nuevaPartida, volverAlInicio } from '../partida/controlador.ts';
import { activarAudio } from '../director/sonido.ts';
import { useAjustes } from '../ajustes.ts';
import { reloj } from '../director/tiempo.ts';
import { VIAJEROS } from '../escena/viajeros/index.ts';

export function Inicio() {
  return (
    <main className="pantalla inicio">
      <div className="rayos" aria-hidden="true" />
      <h1 className="logo">RUMBO</h1>
      <p className="lema">Juega tu carta. Toma la delantera.</p>
      <div className="acciones">
        <button className="gran prim" onClick={() => { activarAudio(); poner({ pantalla: 'preparar' }); }}>Jugar</button>
      </div>
      <p className="pie">2 a 6 jugadores · sin dados</p>
    </main>
  );
}

export function Preparar() {
  const cfg = useJuego((s) => s.config);
  const [np, setNp] = useState(cfg.np);
  const [dif, setDif] = useState<Dificultad>(cfg.dificultad);
  const [yo, setYo] = useState(cfg.miViajero);
  const dificultades: [Dificultad, string, string][] = [['facil', 'Fácil', 'Los rivales se equivocan a menudo'], ['normal', 'Normal', 'Una partida pareja'], ['dificil', 'Difícil', 'Rivales que casi no fallan']];
  return (
    <main className="pantalla preparar">
      <h2>Preparar la partida</h2>
      <fieldset>
        <legend>¿Cuántos jugadores?</legend>
        <div className="seg">{[2, 3, 4, 5, 6].map((n) => <button key={n} className={np === n ? 'on' : ''} aria-pressed={np === n} onClick={() => setNp(n)}>{n}</button>)}</div>
        <p className="nota">{np === 2 ? "Tú y un rival automático." : `Tú y ${np - 1} rivales automáticos.`}</p>
      </fieldset>
      <fieldset>
        <legend>Tu viajero</legend>
        <div className="elige-viajero">{VIAJEROS.map((v, i) => (
          <button key={v.id} className={yo === i ? 'on' : ''} aria-pressed={yo === i} onClick={() => setYo(i)}>
            <span className="retrato" aria-hidden="true" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}viajeros/${v.id}.png)` }} />
            <span>{v.nombre}</span>
          </button>))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Dificultad</legend>
        <div className="dif">{dificultades.map(([d, t, s]) => <button key={d} className={dif === d ? 'on' : ''} aria-pressed={dif === d} onClick={() => setDif(d)}><b>{t}</b><small>{s}</small></button>)}</div>
      </fieldset>
      <div className="acciones">
        <button className="gran prim" onClick={() => { activarAudio(); void nuevaPartida(np, dif, yo); }}>Empezar</button>
        <button className="gran sec" onClick={() => poner({ pantalla: 'inicio' })}>Atrás</button>
      </div>
    </main>
  );
}

export function Pausa() {
  const velocidad = useAjustes((s) => s.velocidad);
  const sonido = useAjustes((s) => s.sonido);
  const fijar = useAjustes((s) => s.fijar);
  const continuar = () => { reloj.pausado = false; poner({ pausa: false }); };
  return (
    <div className="velo" role="dialog" aria-modal="true" aria-label="Pausa">
      <div className="hoja">
        <h2>Pausa</h2>
        <button className="gran prim" autoFocus onClick={continuar}>Seguir jugando</button>
        <div className="fila-op">
          <button className={velocidad === 'rapida' ? 'on' : ''} aria-pressed={velocidad === 'rapida'} onClick={() => fijar({ velocidad: velocidad === 'rapida' ? 'normal' : 'rapida' })}>Velocidad rápida</button>
          <button className={sonido ? 'on' : ''} aria-pressed={sonido} onClick={() => fijar({ sonido: !sonido })}>Sonido</button>
        </div>
        <button className="gran sec" onClick={() => { reloj.pausado = false; volverAlInicio(); }}>Salir al inicio</button>
      </div>
    </div>
  );
}

export function Resultados() {
  const r = useJuego((s) => s.resultado);
  const cfg = useJuego((s) => s.config);
  const estado = useJuego((s) => s.estado);
  if (!r) return null;
  return (
    <div className="velo resultados" role="dialog" aria-modal="true" aria-label="Resultados">
      <div className="hoja">
        <h2>{r.ganador === 0 ? '¡Ganaste!' : `Gana ${NOMBRES[r.ganador]}`}</h2>
        <p className="nota">en {r.ronda} rondas</p>
        <ol className="ranking">
          {r.ranking.map((j, i) => (
            <li key={j} className={i === 0 ? 'primero' : ''}>
              <span className="pos">{i + 1}.º</span>
              <span className="punto" style={{ background: COLOR_JUGADOR[j] }} />
              <b>{NOMBRES[j]}</b>
              <small>{estado ? `${Math.min(estado.pos[j], 64)} de 64 pasos` : ''}</small>
            </li>
          ))}
        </ol>
        <button className="gran prim" autoFocus onClick={() => void nuevaPartida(cfg.np, cfg.dificultad, cfg.miViajero)}>Jugar otra</button>
        <button className="gran sec" onClick={volverAlInicio}>Inicio</button>
      </div>
    </div>
  );
}
