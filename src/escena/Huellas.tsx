// Las huellas son cartas físicas que se quedan sobre la casilla donde ganó alguien.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Carta } from '../motor/index.ts';
import { mundo } from './mundo.ts';
import { texturaCartaArte } from './cartaArte.ts';
import { centroCasilla } from './geometria.ts';
import { Y_SUPERIOR } from './Tablero.tsx';
import { anima, entrada, mezcla, salida } from '../director/tiempo.ts';
import { sonidos } from '../director/sonido.ts';

const ANCHO = 0.8, ALTO = 1.12;

function crearCarta(carta: Carta): THREE.Mesh {
  const lado = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const cara = new THREE.MeshStandardMaterial({ map: texturaCartaArte(carta), roughness: 0.7 });
  const g = new THREE.BoxGeometry(ANCHO, 0.05, ALTO);
  const m = new THREE.Mesh(g, [lado, lado, cara, lado, lado, lado]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const liberar = (m: THREE.Mesh) => { m.geometry.dispose(); (m.material as THREE.Material[]).forEach((x) => x.dispose()); m.removeFromParent(); };

export function Huellas() {
  const raiz = useRef<THREE.Group>(null);
  useEffect(() => {
    const r = raiz.current!;
    const cartas = new Map<number, THREE.Mesh>();
    const sitio = (casilla: number) => {
      const c = centroCasilla(casilla);
      return { x: c.x, z: c.z, rot: Math.atan2(c.tx, c.tz) + 0.12 };
    };
    mundo.huellas = {
      async dejar(casilla, carta) {
        const viejo = cartas.get(casilla);
        if (viejo) { cartas.delete(casilla); void anima(0.3, (u) => { viejo.position.y += 0.05; viejo.scale.setScalar(1 - u); if (u >= 1) liberar(viejo); }); }
        const m = crearCarta(carta);
        const s = sitio(casilla);
        const y0 = Y_SUPERIOR + 0.04;
        m.position.set(s.x, y0 + 3, s.z);
        m.rotation.set(0.5, s.rot, 0.3);
        r.add(m); cartas.set(casilla, m);
        await anima(0.5, (u) => {
          const e = entrada(u);
          m.position.y = mezcla(y0 + 3, y0, e);
          m.rotation.x = mezcla(0.5, 0, suaveFin(u)); m.rotation.z = mezcla(0.3, 0, suaveFin(u));
        });
        mundo.polvo(new THREE.Vector3(s.x, 0, s.z));
        sonidos.aterriza();
        await anima(0.15, (u) => { m.scale.set(1 + 0.1 * Math.sin(u * Math.PI), 1, 1 + 0.1 * Math.sin(u * Math.PI)); });
      },
      async recoger(casilla) {
        const m = cartas.get(casilla); if (!m) return;
        cartas.delete(casilla);
        const p0 = m.position.clone();
        await anima(0.55, (u) => {
          const e = salida(u);
          m.position.set(p0.x, p0.y + 3.2 * e, p0.z + 1.2 * e);
          m.rotation.set(-1.0 * e, m.rotation.y + 0.25, 0);
          m.scale.setScalar(1 - 0.5 * u);
        });
        liberar(m);
      },
      limpiar() { cartas.forEach(liberar); cartas.clear(); },
    };
    return () => { mundo.huellas?.limpiar(); mundo.huellas = null; };
  }, []);
  return <group ref={raiz} />;
}
const suaveFin = (u: number) => u * u * (3 - 2 * u);
