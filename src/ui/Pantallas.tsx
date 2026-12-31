import { useState } from 'react';
import type { Dificultad } from '../motor/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
import { NOMBRES } from '../director/director.ts';
import { hayGuardado, poner, useJuego } from '../partida/almacen.ts';
import { continuarPartida, nuevaPartida, volverAlInicio } from '../partida/controlador.ts';
import { activarAudio } from '../director/sonido.ts';
import { useAjustes } from '../ajustes.ts';
import { reloj } from '../director/tiempo.ts';
import { VERSION } from '../version.ts';
import { VIAJEROS } from '../escena/viajeros/index.ts';
import { Reglas } from './Reglas.tsx';
import { Avisos } from './Avisos.tsx';

export function Inicio() {
  const [guardada] = useState(hayGuardado);
  return (
    <main className="pantalla inicio">
      <div className="rayos" aria-hidden="true" />
      <div className="portada">
        <h1 className="logo">RUMBO</h1>
        <p className="lema">Juega tu carta. Toma la delantera.</p>
        <p className="pie">2 a 6 jugadores · sin dados</p>
        <p className="version" aria-label={`Versión ${VERSION}`}>{VERSION}</p>
      </div>
      <div className="acciones col">
        {guardada && <button className="gran prim" onClick={() => { activarAudio(); void continuarPartida(); }}>Continuar partida</button>}
        <button className={`gran ${guardada ? 'sec' : 'prim'}`} onClick={() => { activarAudio(); poner({ pantalla: 'preparar' }); }}>{guardada ? 'Partida nueva' : 'Jugar'}</button>
        <button className="gran sec" onClick={() => { activarAudio(); void nuevaPartida(2, 'facil', 0, { tutorial: true }); }}>Aprender a jugar</button>
        <div className="fila-chica">
          <button className="gran sec" onClick={() => poner({ panel: 'reglas' })}>Reglas</button>
          <button className="gran sec" onClick={() => poner({ panel: 'ajustes' })}>Ajustes</button>
        </div>
      </div>
      <Avisos />
    </main>
  );
}

export function Preparar() {
  const cfg = useJuego((s) => s.config);
  const [np, setNp] = useState(cfg.np);
  const [dif, setDif] = useState<Dificultad>(cfg.dificultad);
  const [yo, setYo] = useState(cfg.miViajero);
  const [humanos, setHumanos] = useState(1);
  const hum = Math.min(humanos, np);
  const dificultades: [Dificultad, string, string][] = [['facil', 'Fácil', 'Los rivales se equivocan a menudo'], ['normal', 'Normal', 'Una partida pareja'], ['dificil', 'Difícil', 'Rivales que casi no fallan']];
  return (
    <main className="pantalla preparar">
      <header className="prep-cab">
        <h2>Preparar la partida</h2>
        <div className="acciones">
          <button className="gran sec" onClick={() => poner({ pantalla: 'inicio' })}>Atrás</button>
          <button className="gran prim" onClick={() => { activarAudio(); void nuevaPartida(np, dif, yo, { humanos: hum }); }}>Empezar</button>
        </div>
      </header>
      <div className="prep-cols">
        <div className="prep-col">
          <fieldset>
            <legend>¿Cuántos jugadores?</legend>
            <div className="seg">{[2, 3, 4, 5, 6].map((n) => <button key={n} className={np === n ? 'on' : ''} aria-pressed={np === n} onClick={() => setNp(n)}>{n}</button>)}</div>
            <p className="nota">{hum === np ? 'Todas son personas.' : hum === 1 ? (np === 2 ? 'Tú y un rival automático.' : `Tú y ${np - 1} rivales automáticos.`) : `${hum} personas y ${np - hum} automático${np - hum > 1 ? 's' : ''}.`}</p>
          </fieldset>
          <fieldset>
            <legend>Personas en este dispositivo</legend>
            <div className="seg">{Array.from({ length: np }, (_, i) => i + 1).map((n) => <button key={n} className={hum === n ? 'on' : ''} aria-pressed={hum === n} onClick={() => setHumanos(n)}>{n}</button>)}</div>
            {hum > 1 && <p className="nota">Se pasan el dispositivo: cada quien verá sus cartas en secreto.</p>}
          </fieldset>
          <fieldset>
            <legend>Dificultad</legend>
            <div className="dif">{dificultades.map(([d, t, s]) => <button key={d} className={dif === d ? 'on' : ''} aria-pressed={dif === d} onClick={() => setDif(d)}><b>{t}</b><small>{s}</small></button>)}</div>
          </fieldset>
        </div>
        <div className="prep-col">
          <fieldset>
            <legend>{hum > 1 ? 'Ficha de la primera persona' : 'Tu ficha'}</legend>
            <div className="elige-viajero">{VIAJEROS.map((v, i) => (
              <button key={v.id} className={yo === i ? 'on' : ''} aria-pressed={yo === i} onClick={() => setYo(i)}>
                <PeonSvg color={v.color} />
                <span>{v.nombre}</span>
              </button>))}
            </div>
          </fieldset>
        </div>
      </div>
    </main>
  );
}

export function PanelAjustes() {
  const a = useAjustes();
  const fila = (titulo: string, activo: boolean, f: (v: boolean) => void) => (
    <button className={activo ? 'on' : ''} role="switch" aria-checked={activo} onClick={() => f(!activo)}><span>{titulo}</span><b>{activo ? 'Sí' : 'No'}</b></button>
  );
  return (
    <div className="ajustes">
      {fila('Sonido', a.sonido, (v) => a.fijar({ sonido: v }))}
      {fila('Música', a.musica, (v) => a.fijar({ musica: v }))}
      {fila('Vibración', a.vibrar, (v) => a.fijar({ vibrar: v }))}
      {fila('Animaciones rápidas', a.velocidad === 'rapida', (v) => a.fijar({ velocidad: v ? 'rapida' : 'normal' }))}
      {fila('Ajustar la calidad sola', a.calidadAuto, (v) => a.fijar({ calidadAuto: v }))}
      <fieldset>
        <legend>Calidad gráfica</legend>
        <div className="seg ancha">{(['baja', 'media', 'alta'] as const).map((c) => <button key={c} className={a.calidad === c ? 'on' : ''} aria-pressed={a.calidad === c} onClick={() => a.fijar({ calidad: c })}>{c[0].toUpperCase() + c.slice(1)}</button>)}</div>
        <p className="nota">Con el ajuste automático, el juego baja la calidad solo si va lento.</p>
      </fieldset>
      <p className="version" aria-label={`Versión ${VERSION}`}>Rumbo {VERSION}</p>
    </div>
  );
}

export function Pausa() {
  const continuar = () => { reloj.pausado = false; poner({ pausa: false }); };
  return (
    <div className="velo" role="dialog" aria-modal="true" aria-label="Pausa">
      <div className="hoja pausa">
        <div className="pausa-izq">
          <h2>Pausa</h2>
          <button className="gran prim" autoFocus onClick={continuar}>Seguir jugando</button>
          <button className="gran sec" onClick={() => poner({ panel: 'reglas' })}>Reglas</button>
          <button className="gran sec" onClick={() => { reloj.pausado = false; volverAlInicio(); }}>Salir al inicio</button>
          <Avisos />
          <p className="nota">Tu partida se guarda sola: puedes continuarla desde el inicio.</p>
        </div>
        <PanelAjustes />
      </div>
    </div>
  );
}

export function Panel() {
  const panel = useJuego((s) => s.panel);
  if (!panel) return null;
  return (
    <div className="velo panel" role="dialog" aria-modal="true" aria-label={panel === 'reglas' ? 'Reglas' : 'Ajustes'}>
      <div className="hoja ancha">
        <h2>{panel === 'reglas' ? 'Cómo se juega' : 'Ajustes'}</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label={panel === 'reglas' ? 'Texto de las reglas' : 'Opciones'}>{panel === 'reglas' ? <Reglas /> : <PanelAjustes />}</div>
        <button className="gran prim" autoFocus onClick={() => poner({ panel: null })}>Cerrar</button>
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
        <div className="res-izq">
        <h2>{r.ganador === 0 && cfg.humanos === 1 ? '¡Ganaste!' : `Gana ${NOMBRES[r.ganador]}`}</h2>
        <p className="nota">en {r.ronda} rondas</p>
        <button className="gran prim" autoFocus onClick={() => void nuevaPartida(cfg.np, cfg.dificultad, cfg.miViajero, { humanos: cfg.humanos, tutorial: cfg.tutorial })}>Jugar otra</button>
        <button className="gran sec" onClick={volverAlInicio}>Inicio</button>
        </div>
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
      </div>
    </div>
  );
}

/** Dibujo del peón para escoger color. */
function PeonSvg({ color }: { color: string }) {
  return (
    <svg className="retrato" viewBox="0 0 60 72" aria-hidden="true">
      <ellipse cx="30" cy="64" rx="22" ry="5" fill="rgba(0,0,0,.18)" />
      <path d="M8 62 Q8 56 20 52 Q25 34 25 28 L35 28 Q35 34 40 52 Q52 56 52 62 Q52 66 30 66 Q8 66 8 62Z" fill={color} stroke="#1F2330" strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="30" cy="29" rx="9" ry="2.6" fill="#C9A24A" stroke="#1F2330" strokeWidth="1.6" />
      <circle cx="30" cy="16" r="12" fill={color} stroke="#1F2330" strokeWidth="2.4" />
      <ellipse cx="26" cy="11.5" rx="4" ry="3" fill="rgba(255,255,255,.5)" />
    </svg>
  );
}
