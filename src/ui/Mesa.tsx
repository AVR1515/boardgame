// La mesa: las cartas jugadas llegan boca abajo, se viran juntas y se explica cada resultado con una frase corta.
// También el duelo, la nube de Adivina y la carta del rumbo.
import { NOMBRE_PALO } from '../motor/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
import { NOMBRES } from '../director/director.ts';
import { useJuego } from '../partida/almacen.ts';
import { CartaUI, nombreCartaCompleto } from './CartaUI.tsx';
import { SimboloPalo } from './Simbolos.tsx';

export function Mesa() {
  const mesa = useJuego((s) => s.mesa);
  const rumbo = useJuego((s) => s.visual.rumbo);
  if (!mesa) return null;
  return (
    <div className="mesa" role="region" aria-label="Cartas jugadas en la ronda" style={{ ['--n' as string]: mesa.length }}>
      {mesa.map((c, i) => (
        <div key={c.jugador} className={`mc ${c.ganadora ? 'gana' : ''} ${c.companero ? 'comp' : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
          <div className={`volteo ${c.volteada ? 'volteada' : ''}`}>
            <div className="cara frente"><CartaUI carta={null} pequena /></div>
            <div className="cara reverso" key={c.version ?? 0}>
              <CartaUI carta={c.carta} pequena manda={'k' in c.carta && c.carta.k === rumbo} />
            </div>
          </div>
          <div className="quien"><span className="punto" style={{ background: COLOR_JUGADOR[c.jugador] }} />{NOMBRES[c.jugador]}</div>
          <div className="notas" aria-label={c.volteada ? `${NOMBRES[c.jugador]}: ${nombreCartaCompleto(c.carta)}` : undefined}>
            {c.puesto !== undefined && <span className={`n puesto p${c.puesto}`}>{c.puesto}.º</span>}
            {c.pasos !== undefined && c.volteada && <span className="n pasos">+{c.pasos}</span>}
            {c.casa && <span className="n casa-n">en casa +3</span>}
            {c.copiaDe !== undefined && <span className="n esp">copia a {NOMBRES[c.copiaDe]}</span>}
            {c.companero && <span className="n comp-n">compañeros</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Superposiciones() {
  const duelo = useJuego((s) => s.duelo);
  const nube = useJuego((s) => s.nube);
  const popup = useJuego((s) => s.rumboPopup);
  const solo = useJuego((s) => s.config.humanos === 1);
  return (
    <>
      {popup && (
        <div className="popup-rumbo" aria-hidden="true">
          <div className={`rumbo-carta ${popup}`}>
            <SimboloPalo palo={popup} className="rc-s" />
            <b>{NOMBRE_PALO[popup]}</b>
            <span>manda esta ronda</span>
          </div>
        </div>
      )}
      {duelo && (
        <div className="duelo" role="group" aria-label={`Duelo entre ${NOMBRES[duelo.retador]} y ${NOMBRES[duelo.rival]}`}>
          <div className="lado"><b>{NOMBRES[duelo.retador]}</b><div className={`dc ${duelo.revelado ? 'rev' : ''} ${duelo.revelado && duelo.ganador === duelo.retador ? 'gana' : ''}`}><div className="cara frente"><CartaUI carta={null} /></div><div className="cara reverso"><CartaUI carta={duelo.cartaRetador} /></div></div></div>
          <span className="vs">VS</span>
          <div className="lado"><b>{NOMBRES[duelo.rival]}</b><div className={`dc ${duelo.revelado ? 'rev' : ''} ${duelo.revelado && duelo.ganador === duelo.rival ? 'gana' : ''}`}><div className="cara frente"><CartaUI carta={null} /></div><div className="cara reverso"><CartaUI carta={duelo.cartaRival} /></div></div></div>
        </div>
      )}
      {nube && (
        <div className="nube" role="status">
          <span className="nube-t">{solo && nube.jugador === 0 ? 'Crees' : `${NOMBRES[nube.jugador]} cree`} que {solo && nube.de === 0 ? 'jugarás' : `${NOMBRES[nube.de]} jugará`}</span>
          <SimboloPalo palo={nube.palo} className="nube-s" caja />
        </div>
      )}
    </>
  );
}
