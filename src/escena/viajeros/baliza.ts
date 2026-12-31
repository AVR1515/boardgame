// La baliza: la ficha de Rumbo. Plinto hexagonal, columna facetada, aro de latón y una gema que flota sobre la punta.
// Todo son caras planas (hexágono y octaedro), así que es fácil de modelar, tallar o imprimir en 3D.
// Implementa el contrato `Viajero`; un modelo .glb podría sustituirla sin tocar nada más.
import * as THREE from 'three';
import type { Emocion, Viajero } from '../viajero.ts';
import { matLacado, matLaton } from '../materiales.ts';

/** Tamaño respecto al modelo base (caben de a cuatro en una casilla). */
const K = 0.78;

const geoPlinto = new THREE.CylinderGeometry(0.62, 0.7, 0.16, 6);
const geoColumna = new THREE.CylinderGeometry(0.27, 0.4, 0.82, 6);
const geoAro = new THREE.CylinderGeometry(0.34, 0.34, 0.07, 6);
const geoGema = (() => { const g = new THREE.OctahedronGeometry(0.3, 0); g.scale(1, 1.55, 1); return g; })();

export function crearBaliza(color: string): Viajero {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);
  const laca = matLacado(color); laca.flatShading = true;
  const gemaMat = matLacado(color); gemaMat.flatShading = true; gemaMat.clearcoat = 1; gemaMat.roughness = 0.2;
  const laton = matLaton();
  const hex = Math.PI / 6; // una cara mira al frente
  const plinto = new THREE.Mesh(geoPlinto, laca); plinto.position.y = 0.08; plinto.rotation.y = hex;
  const columna = new THREE.Mesh(geoColumna, laca); columna.position.y = 0.16 + 0.41; columna.rotation.y = hex;
  const aro = new THREE.Mesh(geoAro, laton); aro.position.y = 0.16 + 0.62; aro.rotation.y = hex;
  const gema = new THREE.Mesh(geoGema, gemaMat); gema.position.y = 0.98 + 0.465;
  for (const m of [plinto, columna, aro, gema]) { m.castShadow = true; m.receiveShadow = true; }
  cuerpo.add(plinto, columna, aro, gema);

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
      gema.rotation.y = t * 0.9; // la gema gira despacio todo el tiempo
      if (emo === 'celebra') { aplicar(Math.abs(Math.sin(u * Math.PI * 3)) * 0.55, Math.sin(u * Math.PI * 6) * 0.08); gema.rotation.y += u * 18; }
      else if (emo === 'sorpresa') aplicar(Math.sin(Math.min(1, u * 2) * Math.PI) * 0.45, 0);
      else if (emo === 'triste') aplicar(0, Math.sin(Math.min(1, u * 1.5) * Math.PI) * 0.22);
      else aplicar(0.03 * Math.sin(t * 2), 0);
    },
    liberar() { laca.dispose(); gemaMat.dispose(); },
  };
}
