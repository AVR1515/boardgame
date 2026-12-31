// Las fichas de los viajeros. Crea un personaje por jugador y lo anima mientras espera.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { VIAJEROS } from './viajeros/index.ts';
import { COLOR_JUGADOR } from './colores.ts';
import { texturaSombra } from './texturas.ts';
import { colocarFicha, mundo, type Ficha } from './mundo.ts';
import { Y_SUPERIOR } from './Tablero.tsx';
import { anima, salida } from '../director/tiempo.ts';
import { matLaton, matLacado } from './materiales.ts';

export function Fichas({ np, viajeros }: { np: number; viajeros?: number[] }) {
  const llave = (viajeros ?? []).slice(0, np).join(',');
  const raiz = useRef<THREE.Group>(null);
  const polvo = useRef<THREE.Mesh[]>([]);
  const t = useRef(0);

  useEffect(() => {
    const r = raiz.current!;
    const fichas: Ficha[] = [];
    const sombraMat = new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false });
    const sombraGeo = new THREE.PlaneGeometry(1.5, 1.5);
    // Cada figura se apoya en una peana lacada con un aro de latón, como una miniatura de mesa.
    const peanaGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.12, 40);
    const aroGeo = new THREE.TorusGeometry(0.66, 0.025, 8, 40);
    const aroMat = matLaton();
    const peanaMats: THREE.Material[] = [];
    for (let i = 0; i < np; i++) {
      const viajero = VIAJEROS[viajeros ? viajeros[i] : 0].crear(COLOR_JUGADOR[i]);
      const sombra = new THREE.Mesh(sombraGeo, sombraMat.clone());
      sombra.rotation.x = -Math.PI / 2; sombra.renderOrder = 3;
      const pm = matLacado(COLOR_JUGADOR[i]); peanaMats.push(pm);
      const peana = new THREE.Mesh(peanaGeo, pm); peana.position.y = -0.04; peana.castShadow = true; peana.receiveShadow = true;
      const aro = new THREE.Mesh(aroGeo, aroMat); aro.rotation.x = Math.PI / 2; aro.position.y = 0.02;
      viajero.grupo.add(peana, aro);
      r.add(viajero.grupo, sombra);
      fichas.push({ i, viajero, pos: 0, yaw: 0, sombra });
    }
    mundo.fichas = fichas;
    fichas.forEach((f) => colocarFicha(f, 0));

    // Nubes de polvo reutilizables
    const pm = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false });
    const pg = new THREE.SphereGeometry(0.16, 8, 6);
    polvo.current = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(pg, pm.clone()); m.visible = false; r.add(m); return m; });
    let sig = 0;
    mundo.polvo = (p) => {
      for (let k = 0; k < 5; k++) {
        const m = polvo.current[sig++ % polvo.current.length];
        const a = (k / 5) * Math.PI * 2 + Math.random() * 0.8;
        m.position.set(p.x, Y_SUPERIOR + 0.1, p.z); m.visible = true;
        (m.material as THREE.MeshBasicMaterial).opacity = 0.75;
        void anima(0.5, (u) => {
          const e = salida(u);
          m.position.set(p.x + Math.cos(a) * 0.55 * e, Y_SUPERIOR + 0.1 + 0.22 * e, p.z + Math.sin(a) * 0.55 * e);
          m.scale.setScalar(0.7 + 1.1 * e);
          (m.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - u);
          if (u >= 1) m.visible = false;
        });
      }
    };
    return () => {
      fichas.forEach((f) => { r.remove(f.viajero.grupo, f.sombra); f.viajero.liberar(); (f.sombra.material as THREE.Material).dispose(); });
      polvo.current.forEach((m) => { r.remove(m); (m.material as THREE.Material).dispose(); });
      mundo.fichas = []; mundo.polvo = () => {};
      sombraGeo.dispose(); sombraMat.dispose(); pg.dispose(); pm.dispose(); peanaGeo.dispose(); aroGeo.dispose(); aroMat.dispose(); peanaMats.forEach((m) => m.dispose());
    };
  }, [np, llave]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    t.current += dt;
    for (const f of mundo.fichas) {
      f.viajero.actualizar(dt, t.current + f.i * 0.7);
      const g = f.viajero.grupo.position;
      const alto = Math.max(0, g.y - Y_SUPERIOR);
      f.sombra.position.set(g.x, Y_SUPERIOR + 0.04, g.z);
      const e = 1 / (1 + alto * 0.7);
      f.sombra.scale.setScalar(e);
      (f.sombra.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.65 * e;
    }
  });

  return <group ref={raiz} />;
}
