// El peón de mesa: base redonda, cuerpo torneado y bola. Solo cambia de color, así que es fácil de fabricar.
// Implementa el contrato `Viajero`; un modelo .glb podría sustituirlo sin tocar nada más.
import * as THREE from 'three';
import type { Emocion, Viajero } from '../viajero.ts';
import { matLacado, matLaton } from '../materiales.ts';

/** Perfil del cuerpo (radio, altura) para el torno. Altura total ≈ 1.5 unidades; la base mide 0.56 de radio. */
const PERFIL: [number, number][] = [
  [0, 0], [0.56, 0], [0.58, 0.05], [0.56, 0.11], [0.44, 0.17], [0.3, 0.3], [0.2, 0.55], [0.16, 0.78], [0.2, 0.86], [0.26, 0.9], [0.2, 0.95], [0.14, 0.98], [0, 0.98],
];

const geoCuerpo = (() => { const g = new THREE.LatheGeometry(PERFIL.map(([r, y]) => new THREE.Vector2(r, y)), 48); g.computeVertexNormals(); return g; })();
const geoCabeza = new THREE.SphereGeometry(0.3, 40, 28);
const geoAro = new THREE.TorusGeometry(0.2, 0.035, 10, 40);

/** Tamaño del peón respecto al modelo base (cabe de a cuatro en una casilla). */
const K = 0.8;

export function crearPeon(color: string): Viajero {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);
  const laca = matLacado(color);
  const laton = matLaton();
  const base = new THREE.Mesh(geoCuerpo, laca); base.castShadow = true; base.receiveShadow = true;
  const cabeza = new THREE.Mesh(geoCabeza, laca); cabeza.position.y = 1.2; cabeza.castShadow = true;
  const aro = new THREE.Mesh(geoAro, laton); aro.rotation.x = Math.PI / 2; aro.position.y = 0.9; aro.castShadow = true;
  cuerpo.add(base, cabeza, aro);

  let aplaste = 0;
  let emo: Emocion = 'espera', resta = 0, t0 = 0;
  const aplicar = (extraY = 0, inclina = 0) => {
    cuerpo.scale.set(K * (1 + aplaste * 0.18), K * (1 - aplaste * 0.3), K * (1 + aplaste * 0.18));
    cuerpo.position.y = extraY * K; cuerpo.rotation.z = inclina;
  };
  return {
    grupo,
    fijarAplaste(v) { aplaste = v; aplicar(); },
    emocion(e, seg = 1.2) { emo = e; resta = seg; t0 = seg; },
    actualizar(dt, t) {
      if (resta > 0) resta -= dt; else emo = 'espera';
      const u = t0 > 0 ? 1 - Math.max(0, resta) / t0 : 0;
      if (emo === 'celebra') aplicar(Math.abs(Math.sin(u * Math.PI * 3)) * 0.55, Math.sin(u * Math.PI * 6) * 0.08);
      else if (emo === 'sorpresa') aplicar(Math.sin(Math.min(1, u * 2) * Math.PI) * 0.45, 0);
      else if (emo === 'triste') aplicar(0, Math.sin(Math.min(1, u * 1.5) * Math.PI) * 0.22);
      else aplicar(0.03 * Math.sin(t * 2), 0); // respiración suave
    },
    liberar() { laca.dispose(); },
  };
}
