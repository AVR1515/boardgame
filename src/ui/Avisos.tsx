// Avisos de la app instalable: versión nueva, instalar y cómo añadirla a la pantalla de inicio en iPhone.
// Solo se muestran en el inicio y en la pausa, para no interrumpir una partida.
import { useState } from 'react';
import { esIosSinInstalar, usePwa } from '../pwa.ts';

const CLAVE_IOS = 'rumbo-aviso-ios';

export function Avisos() {
  const { nuevaVersion, puedeInstalar, listaSinInternet, actualizar, instalar } = usePwa();
  const [ios, setIos] = useState(() => { try { return esIosSinInstalar() && localStorage.getItem(CLAVE_IOS) === null; } catch { return false; } });
  const cerrarIos = () => { setIos(false); try { localStorage.setItem(CLAVE_IOS, '1'); } catch { /* sin almacenamiento */ } };
  if (!nuevaVersion && !puedeInstalar && !ios && !listaSinInternet) return null;
  return (
    <div className="avisos" role="region" aria-label="Avisos de la aplicación">
      {nuevaVersion && (
        <div className="aviso" role="status">
          <span>Hay una versión nueva de Rumbo.</span>
          <button className="op prim" onClick={actualizar}>Actualizar</button>
        </div>
      )}
      {puedeInstalar && (
        <div className="aviso">
          <span>Instala Rumbo para jugar a pantalla completa.</span>
          <button className="op" onClick={() => void instalar()}>Instalar</button>
        </div>
      )}
      {ios && (
        <div className="aviso ios">
          <span>Para instalarla en tu iPhone: toca <b>Compartir</b> <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11v9h12v-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> y luego <b>Añadir a pantalla de inicio</b>.</span>
          <button className="op" onClick={cerrarIos}>Entendido</button>
        </div>
      )}
      {listaSinInternet && !nuevaVersion && <p className="nota">Ya puedes jugar sin internet.</p>}
    </div>
  );
}
