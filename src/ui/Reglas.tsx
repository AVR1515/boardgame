// Reglas resumidas, en lenguaje sencillo. La fuente de verdad es el motor (referencia/motor.js); aquí solo se explican.
import { SimboloGiro, SimboloPalo } from './Simbolos.tsx';

export function Reglas() {
  return (
    <div className="reglas">
      <h3>La meta</h3>
      <p>Ser el primero en dar <b>dos vueltas</b>: primero por el anillo de afuera (40 casillas) y, por la rampa, por el de adentro (32 casillas) hasta la tarima de la meta (72 pasos en total). O ser el <b>último que conserve fichas</b>. No hay dados: avanzas con las cartas que tú escoges.</p>
      <h3>Tus fichas</h3>
      <p>Cada jugador empieza con <b>5 fichas</b>. Al terminar cada ronda, <b>quien va más atrás pierde una</b> (si hay empate en el último lugar, nadie). Si te quedas sin fichas, quedas fuera. Para recordar la vuelta, pon un anillo en tu ficha al terminar la primera.</p>
      <h3>Tu mano</h3>
      <p>Siempre tienes <b>cuatro cartas</b>. Hay cartas con número (1 al 9) en cuatro palos y cartas de giro.</p>
      <p className="palos"><SimboloPalo palo="sol" caja /> Sol <SimboloPalo palo="mar" caja /> Mar <SimboloPalo palo="monte" caja /> Monte <SimboloPalo palo="flor" caja /> Flor</p>
      <h3>Tu turno</h3>
      <ol>
        <li>Cada ronda se vira un <b>rumbo</b> y cada jugador tiene <b>un turno</b>, uno tras otro (cada ronda empieza uno distinto).</li>
        <li>En tu turno juegas <b>una carta</b> boca arriba y tu ficha avanza <b>tantas casillas como su número</b>. Tú decides cuándo usar cada carta.</li>
        <li><b>En casa:</b> si la carta es del palo de tu zona, avanza <b>3 más</b>. <b>Manda:</b> si es del palo del rumbo, avanza <b>2 más</b>.</li>
        <li>Se cumple la casilla donde caes, repones tu mano a cuatro y pasa el turno.</li>
        <li>Cuando todos jugaron, la <b>rosa gira</b> un cuarto de vuelta y empieza otra ronda.</li>
      </ol>
      <h3>Descansar</h3>
      <p>Si tu mano no te gusta, en vez de jugar una carta puedes <b>descansar</b>: cambias las cuatro cartas por otras nuevas y avanzas 1.</p>
      <h3>La rosa y las zonas</h3>
      <p>La isla tiene cuatro zonas (diez casillas afuera y ocho adentro): Norte, Este, Sur y Oeste. La rosa del centro le asigna un palo a cada zona. Si juegas una carta del palo de la zona donde estás, avanza <b>3 más</b> («en casa»). Al empezar: Sol al Norte, Mar al Este, Monte al Sur y Flor al Oeste. Como la rosa gira cada ronda, el palo de tu zona va cambiando.</p>
      <h3>Compañeros de viaje</h3>
      <p>Si juegas el <b>mismo número</b> que el jugador anterior, tú y él avanzan <b>2 pasos más</b>.</p>
      <h3>Cartas de giro</h3>
      <ul className="giros">
        <li><SimboloGiro giro="rosa" className="gs" /><span><b>Gira la rosa:</b> escoges qué palo apunta a tu zona (y avanzas 1).</span></li>
        <li><SimboloGiro giro="amiga" className="gs" /><span><b>Mano amiga:</b> escoges a un jugador y los dos avanzan 2.</span></li>
        <li><SimboloGiro giro="espejo" className="gs" /><span><b>Espejo:</b> repites la última carta con número que jugó otro jugador (con sus bonos). Estas cartas avanzan 1 si no hay nada que mover.</span></li>
        <li><SimboloGiro giro="relevo" className="gs" /><span><b>Relevo:</b> cambias de lugar con quien va justo delante de ti y avanzas 1.</span></li>
      </ul>
      <h3>Casillas</h3>
      <ul>
        <li><b>De palo:</b> si es el palo que manda, avanzas 1 más.</li>
        <li><b>Atajo:</b> avanzas 3 más.</li>
        <li><b>Duelo:</b> retas a un rival. Cada uno juega una carta de su mano y el número más alto <b>gana una ficha del otro</b>. Un giro vale 0. En empate no pasa nada. Los dos reponen.</li>
        <li><b>Adivina:</b> escoges a un rival y nombras un palo. Si tiene en la mano alguna carta con número de ese palo, <b>te da una ficha</b>.</li>
      
        <li><b>Brisa:</b> te empuja 2 casillas hacia adelante.</li>
        <li><b>Fuente:</b> ganas una ficha (sin pasar de las que empezaste).</li>
        <li><b>Mercado:</b> puedes cambiar una carta de tu mano por otra nueva, o quedarte como estás y retroceder 1.</li>
        <li><b>Faro:</b> escoges a un rival y, solo tú, ves un vistazo de su mano.</li>
        <li><b>Tormenta:</b> retrocedes 3 casillas (en el anillo de adentro no sales de él).</li>
        <li><b>Niebla:</b> pierdes tu próximo turno.</li>
        <li><b>Peaje:</b> pagas tu carta con número más alta y repones otra.</li>
        <li><b>Suerte:</b> sacas una tarjeta sorpresa: puede darte o quitarte una ficha, avanzar, retroceder, cambiarte la mano o hacerte perder un turno.</li>
      </ul>
      <h3>Huellas</h3>
      <p>Si juegas «en casa», tu carta se queda boca arriba en la casilla de donde saliste (no en la salida). Quien caiga después sobre ella puede cambiarla por una carta de su mano.</p>
      <h3>El final</h3>
      <p>Cuando alguien llega a la meta, los demás juegan su turno de esa ronda y gana quien llegó más lejos (si empatan, quien llegó primero). También gana quien se quede como único jugador con fichas.</p>
      <h3>Cómo se maneja</h3>
      <p>Toca una carta para levantarla (verás cuánto avanza) y tócala otra vez para jugarla. También sirven las teclas <b>1 a 4</b> y <b>Enter</b>. Las cartas marcadas «Manda» son del palo que manda y las marcadas «+3» valen más en tu zona.</p>
    </div>
  );
}
