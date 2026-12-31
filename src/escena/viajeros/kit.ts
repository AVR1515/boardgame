// Piezas comunes de los viajeros: materiales, primitivas y un animador de emociones compartido.
import * as THREE from 'three';
import type { Emocion, Viajero } from '../viajero.ts';

export const TINTA = '#17233F';

export function kit() {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const mat = (color: string, rough = 0.55, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.3, clearcoatRoughness: 0.45, ...extra } as THREE.MeshPhysicalMaterialParameters); mats.push(m); return m; };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { geos.push(g); const x = new THREE.Mesh(g, m); x.castShadow = true; return x; };
  const esfera = (r: number, m: THREE.Material, sx = 1, sy = 1, sz = 1, seg = 18) => { const x = mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg >> 1)), m); x.scale.set(sx, sy, sz); return x; };
  const cilindro = (rt: number, rb: number, h: number, m: THREE.Material, seg = 10) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  const cono = (r: number, h: number, m: THREE.Material, seg = 10) => mesh(new THREE.ConeGeometry(r, h, seg), m);
  const caja = (w: number, h: number, d: number, m: THREE.Material) => mesh(new THREE.BoxGeometry(w, h, d), m);
  const liberar = () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); };
  return { mat, mesh, esfera, cilindro, cono, caja, liberar };
}
export type Kit = ReturnType<typeof kit>;

/** Ojos con brillo: devuelve el grupo de cada ojo para poder escalarlo (sorpresa, parpadeo). */
export function ojo(k: Kit, blanco: THREE.Material, tinta: THREE.Material, r = 0.1): THREE.Group {
  const o = new THREE.Group();
  const b = k.esfera(r, blanco), p = k.esfera(r * 0.55, tinta, 1, 1, 1, 12); p.position.z = r * 0.72;
  const br = k.esfera(r * 0.2, blanco, 1, 1, 1, 8); br.position.set(r * 0.22, r * 0.28, r * 1.18);
  o.add(b, p, br); return o;
}

/** Partes que el animador compartido sabe mover. */
export interface Partes {
  grupo: THREE.Group;
  cuerpo: THREE.Group; // pivote en los pies
  cabeza: THREE.Object3D;
  ojos: THREE.Object3D[];
  brazos: THREE.Object3D[]; // se levantan al celebrar (rotation.x)
  lagrima?: THREE.Object3D;
  /** Movimiento propio de cada animal (aleteo, cola, pinzas…) con la emoción activa. */
  extra?: (t: number, emo: Emocion, emoT: number) => void;
  liberar: () => void;
}

export function animar(p: Partes): Viajero {
  let aplaste = 0, emo: Emocion = 'espera', emoRestante = 0, emoT = 0, proxParpadeo = 1.5, parpadeo = 0;
  const base = p.cabeza.rotation.x;
  return {
    grupo: p.grupo,
    fijarAplaste(a) { aplaste = a; },
    emocion(e, seg = 1.4) { emo = e; emoRestante = seg; emoT = 0; },
    actualizar(dt, t) {
      if (emoRestante > 0) { emoRestante -= dt; emoT += dt; if (emoRestante <= 0) emo = 'espera'; }
      const respira = Math.sin(t * 2.4) * 0.018;
      let sq = aplaste, alto = 0, cab = 0, ojoEsc = 1, ojoAbre = 1, brazoRot = 0.1, giro = 0, gota = false;
      if (emo === 'celebra') {
        const k = emoT * 9; alto = Math.abs(Math.sin(k)) * 0.45; if (alto < 0.05) sq += 0.25;
        brazoRot = -2.5 + Math.sin(k * 2) * 0.35; ojoAbre = 0.6; giro = Math.sin(emoT * 5) * 0.35; cab = -0.12;
      } else if (emo === 'sorpresa') {
        const s = Math.min(1, emoT * 6); alto = Math.sin(Math.min(1, emoT * 4) * Math.PI) * 0.35; ojoEsc = 1 + 0.45 * s; brazoRot = -0.9 * s; cab = -0.18 * s;
      } else if (emo === 'triste') {
        const k = Math.min(1, emoT * 2.5); sq += 0.28 * k; cab = 0.35 * k; ojoAbre = 1 - 0.35 * k; brazoRot = 0.1 + 0.25 * k; gota = emoT > 0.35;
      }
      proxParpadeo -= dt;
      if (proxParpadeo <= 0) { parpadeo = 0.14; proxParpadeo = 2 + ((t * 7.7) % 2.4); }
      let cierra = 1;
      if (parpadeo > 0) { parpadeo -= dt; cierra = 0.12 + (Math.abs(parpadeo - 0.07) / 0.07) * 0.88; }
      const s = THREE.MathUtils.clamp(sq, -1, 1);
      const sx = s > 0 ? 1 + 0.38 * s : 1 - 0.22 * -s;
      const sy = s > 0 ? 1 - 0.42 * s : 1 + 0.55 * -s;
      p.cuerpo.scale.set(sx, sy + respira, sx); p.cuerpo.position.y = alto; p.cuerpo.rotation.z = giro;
      p.cabeza.rotation.x = base + cab;
      p.ojos.forEach((o) => o.scale.set(ojoEsc, ojoEsc * ojoAbre * cierra, ojoEsc));
      p.brazos.forEach((b, i) => { b.rotation.x = brazoRot; b.rotation.z = (i ? 1 : -1) * (emo === 'sorpresa' ? 0.25 : 0); });
      if (p.lagrima) { p.lagrima.visible = gota; if (gota) p.lagrima.position.y = -0.05 - ((emoT * 0.6) % 0.3); }
      p.extra?.(t, emo, emoT);
    },
    liberar: p.liberar,
  };
}
