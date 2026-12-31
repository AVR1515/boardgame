// Reglas resumidas, en lenguaje sencillo. La fuente de verdad es el motor (referencia/motor.js); aquí solo se explican.
import { SimboloGiro, SimboloPalo } from './Simbolos.tsx';

export function Reglas() {
  return (
    <div className="reglas">
      <h3>La meta</h3>
      <p>Ser el primero en dar <b>dos vueltas</b> a la ruta de 32 casillas (64 pasos). No hay dados.</p>
      <h3>Tu mano</h3>
      <p>Siempre tienes <b>cuatro cartas</b>. Hay cartas con número (1 al 9) en cuatro palos y cartas de giro.</p>
      <p className="palos"><SimboloPalo palo="sol" caja /> Sol <SimboloPalo palo="mar" caja /> Mar <SimboloPalo palo="monte" caja /> Monte <SimboloPalo palo="flor" caja /> Flor</p>
      <h3>Cada ronda</h3>
      <ol>
        <li>Se vira una carta de <b>rumbo</b>: ese palo <b>manda</b> y le gana a cualquier otro.</li>
        <li>Todos escogen una carta en secreto, <b>a la vez</b>.</li>
        <li>Se revelan juntas y cada mano se repone a cuatro.</li>
        <li>Se cumplen los giros.</li>
        <li>Se comparan las cartas con número: primero las del palo que manda y después el valor más alto. En un empate gana quien va más atrás.</li>
        <li>Avanzan: el primero <b>5 pasos</b>, el segundo <b>3</b> y los demás <b>1</b>. Quien jugó un giro también avanza 1.</li>
        <li>Se cumple la casilla donde cayó cada uno.</li>
        <li>Si quedas sobre una huella, puedes cambiarla por una carta de tu mano.</li>
        <li>La <b>rosa gira</b> un cuarto de vuelta.</li>
      </ol>
      <h3>La rosa y las zonas</h3>
      <p>La isla tiene cuatro zonas de ocho casillas: Norte, Este, Sur y Oeste. La rosa del centro le asigna un palo a cada zona. Si juegas una carta del palo de la zona donde estás, vale <b>3 más</b> («en casa»). Al empezar: Sol al Norte, Mar al Este, Monte al Sur y Flor al Oeste.</p>
      <h3>Compañeros de viaje</h3>
      <p>Los jugadores que revelan el <b>mismo número</b> avanzan <b>2 pasos más</b> cada uno. La carta copiada con Espejo también cuenta.</p>
      <h3>Cartas de giro</h3>
      <ul className="giros">
        <li><SimboloGiro giro="rosa" className="gs" /><span><b>Gira la rosa:</b> escoges qué palo apunta a tu zona.</span></li>
        <li><SimboloGiro giro="amiga" className="gs" /><span><b>Mano amiga:</b> escoges a un jugador y los dos avanzan 2.</span></li>
        <li><SimboloGiro giro="espejo" className="gs" /><span><b>Espejo:</b> copias una carta con número que jugó otro.</span></li>
        <li><SimboloGiro giro="relevo" className="gs" /><span><b>Relevo:</b> cambias de lugar con quien va justo delante de ti.</span></li>
      </ul>
      <h3>Casillas</h3>
      <ul>
        <li><b>De palo:</b> si es el palo que manda, avanzas 1 más.</li>
        <li><b>Atajo:</b> avanzas 3 más.</li>
        <li><b>Duelo:</b> retas a un rival. Cada uno juega una carta de su mano y el número más alto avanza 3. Un giro vale 0. En empate no pasa nada. Los dos reponen.</li>
        <li><b>Adivina:</b> nombras el palo que otro jugador va a jugar en la próxima ronda. Si aciertas, avanzas 2 y él retrocede 2.</li>
      </ul>
      <h3>Huellas</h3>
      <p>Quien gana la ronda deja su carta boca arriba en la casilla de donde salió (no en la salida ni si ganó con un Espejo). Si ya había una huella, la vieja se descarta.</p>
      <h3>El final</h3>
      <p>Si varios completan 64 pasos en la misma ronda, gana quien llegó más lejos. Si siguen empatados, gana la carta más fuerte de esa ronda.</p>
      <h3>Cómo se maneja</h3>
      <p>Toca una carta para levantarla y tócala otra vez para jugarla. También sirven las teclas <b>1 a 4</b> y <b>Enter</b>. Las cartas marcadas «Manda» son del palo que manda y las marcadas «+3» valen más en tu zona.</p>
    </div>
  );
}
