// Tortuga, colibrí, cangrejo, cabra y zorro. Cada uno tiene una silueta distinta y un accesorio de explorador.
import * as THREE from 'three';
import type { Viajero } from '../viajero.ts';
import { animar, kit, ojo, TINTA } from './kit.ts';

const clarear = (c: string, k: number) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();
const oscurecer = (c: string, k: number) => '#' + new THREE.Color(c).lerp(new THREE.Color('#17233F'), k).getHexString();

function base() {
  const k = kit();
  const blanco = k.mat('#ffffff', 0.3), tinta = k.mat(TINTA, 0.4), cuero = k.mat('#A8581C', 0.8), paja = k.mat('#E8B04A', 0.8);
  const lagrima = k.esfera(0.045, k.mat('#7FC4FF', 0.2, { transparent: true, opacity: 0.9 }), 0.8, 1.2, 0.8, 8); lagrima.visible = false;
  const grupo = new THREE.Group(), cuerpo = new THREE.Group(); grupo.add(cuerpo);
  return { k, blanco, tinta, cuero, paja, lagrima, grupo, cuerpo };
}

// ── Tortuga: caparazón grande y redondo, cuello largo, mochila de mapa encima ──
export function crearTortuga(color: string): Viajero {
  const { k, blanco, tinta, cuero, lagrima, grupo, cuerpo } = base();
  const piel = k.mat(clarear(color, 0.25)), caparazon = k.mat(color, 0.45), placa = k.mat(oscurecer(color, 0.3), 0.5), panza = k.mat(clarear(color, 0.7));
  const domo = k.mesh(new THREE.SphereGeometry(0.62, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), caparazon); domo.position.y = 0.24; domo.scale.set(1.05, 0.95, 1.2);
  const base_ = k.esfera(0.6, panza, 1.05, 0.28, 1.2); base_.position.y = 0.24;
  const marron = k.mat(oscurecer(color, 0.6), 0.5);
  const up = new THREE.Vector3(0, 1, 0);
  const sitios: [number, number, number][] = [[0, 1, 0], ...Array.from({ length: 6 }, (_, i): [number, number, number] => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * 0.82, 0.62, Math.sin(a) * 0.82]; })];
  for (const [dx, dy, dz] of sitios) {
    const d = new THREE.Vector3(dx, dy, dz).normalize();
    const h = k.esfera(0.17, marron, 1, 0.22, 1, 10); h.position.set(d.x * 0.63 * 1.05, 0.24 + d.y * 0.63 * 0.95, d.z * 0.63 * 1.2); h.quaternion.setFromUnitVectors(up, d); h.scale.set(1, 0.3, 1);
    cuerpo.add(h);
  }
  const borde = k.mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), marron); borde.rotation.x = Math.PI / 2; borde.position.y = 0.3; borde.scale.set(1.05, 1.2, 1);
  cuerpo.add(borde);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.62, 0.78);
  const cuello = k.cilindro(0.13, 0.17, 0.46, piel); cuello.rotation.x = 0.55; cuello.position.set(0, -0.14, -0.1);
  const craneo = k.esfera(0.26, piel, 1, 0.92, 1.1); craneo.position.set(0, 0.07, 0.12); cabeza.add(cuello, craneo);
  const ojos = [-1, 1].map((s) => { const o = ojo(k, blanco, tinta, 0.085); o.position.set(s * 0.14, 0.12, 0.3); cabeza.add(o); return o; });
  const sonrisa = k.esfera(0.05, tinta, 1.5, 0.4, 0.4, 8); sonrisa.position.set(0, -0.02, 0.35); cabeza.add(sonrisa);
  lagrima.position.set(0.18, -0.05, 0.3); cabeza.add(lagrima);
  // Sombrero pequeño de explorador
  const ala = k.cilindro(0.26, 0.26, 0.025, k.mat('#E8B04A', 0.8), 20), cop = k.mesh(new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), k.mat('#E8B04A', 0.8)); cop.position.y = 0.01;
  const sombrero = new THREE.Group(); sombrero.add(ala, cop); sombrero.position.set(0, 0.26, 0.1); sombrero.rotation.x = -0.25; cabeza.add(sombrero);
  const patas: THREE.Object3D[] = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) { const p = k.esfera(0.17, piel, 1, 0.9, 1.2, 12); p.position.set(sx * 0.5, 0.17, sz * 0.4); cuerpo.add(p); patas.push(p); }
  const cola = k.cono(0.08, 0.28, piel); cola.rotation.x = -Math.PI / 2 - 0.3; cola.position.set(0, 0.2, -0.78);
  // Mochila-mapa sobre el caparazón
  const rollo = k.cilindro(0.09, 0.09, 0.62, k.mat('#F3E2AE', 0.7)); rollo.rotation.z = Math.PI / 2; rollo.position.set(0, 0.95, -0.28);
  const correa = k.caja(0.7, 0.05, 0.1, cuero); correa.position.set(0, 0.82, -0.28); correa.rotation.x = 0.2;
  cuerpo.add(domo, base_, cabeza, cola, rollo, correa);
  grupo.scale.setScalar(0.72);
  return animar({
    grupo, cuerpo, cabeza, ojos, brazos: [], lagrima, liberar: k.liberar,
    extra: (t, emo, et) => {
      // Se asoma y se esconde un poco: respira con el cuello.
      const m = emo === 'sorpresa' ? 0.15 * Math.min(1, et * 6) : emo === 'triste' ? -0.1 : 0;
      cabeza.position.z = 0.78 + Math.sin(t * 1.8) * 0.02 + m;
      patas.forEach((p, i) => { p.position.y = 0.17 + (emo === 'celebra' ? Math.abs(Math.sin(et * 9 + i)) * 0.08 : 0); });
    },
  });
}

// ── Colibrí: cuerpo menudo, pico largo, alas que aletean ──
export function crearColibri(color: string): Viajero {
  const { k, blanco, tinta, lagrima, grupo, cuerpo } = base();
  const plumas = k.mat(color, 0.5), pecho = k.mat(clarear(color, 0.65)), ala_m = k.mat(oscurecer(color, 0.2), 0.45), pico_m = k.mat('#2B2B33', 0.4), roja = k.mat('#FF4F6D', 0.4);
  const torso = k.esfera(0.34, plumas, 0.9, 1.05, 1.1); torso.position.set(0, 0.62, 0);
  const panza = k.esfera(0.28, pecho, 0.85, 0.95, 0.9); panza.position.set(0, 0.56, 0.1);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.02, 0.12);
  const craneo = k.esfera(0.26, plumas, 1, 1, 1); cabeza.add(craneo);
  const garg = k.esfera(0.12, roja, 1, 0.8, 0.8, 10); garg.position.set(0, -0.1, 0.17); cabeza.add(garg);
  const pico = k.cono(0.04, 0.55, pico_m, 8); pico.rotation.x = Math.PI / 2 + 0.2; pico.position.set(0, -0.02, 0.5); cabeza.add(pico);
  const ojos = [-1, 1].map((s) => { const o = ojo(k, blanco, tinta, 0.085); o.position.set(s * 0.15, 0.07, 0.17); cabeza.add(o); return o; });
  lagrima.position.set(0.2, -0.02, 0.2); cabeza.add(lagrima);
  // Cresta de plumas
  for (const [x, r] of [[-0.05, -0.2], [0.05, 0.2], [0, 0]] as const) { const c = k.cono(0.05, 0.22, ala_m, 6); c.position.set(x, 0.28, -0.02); c.rotation.z = r; cabeza.add(c); }
  // Pañuelo de explorador
  const panuelo = k.mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 18), k.mat('#FFC42E', 0.6)); panuelo.rotation.x = Math.PI / 2; panuelo.position.set(0, -0.2, 0.02); cabeza.add(panuelo);
  const alas = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.28, 0.78, -0.05); const m = k.esfera(0.2, ala_m, 0.12, 1.7, 0.8); m.position.set(s * 0.1, 0.08, -0.1); m.rotation.z = -s * 0.5; a.add(m); cuerpo.add(a); return a; });
  const cola = k.cono(0.14, 0.5, ala_m, 8); cola.rotation.x = -Math.PI / 2 + 0.5; cola.position.set(0, 0.45, -0.42); cola.scale.set(1.4, 1, 0.5);
  const patas = [-1, 1].map((s) => { const p = k.cilindro(0.025, 0.025, 0.3, pico_m, 5); p.position.set(s * 0.1, 0.18, 0.02); cuerpo.add(p); return p; });
  const pies = [-1, 1].map((s) => { const p = k.esfera(0.06, pico_m, 1.2, 0.5, 1.8, 6); p.position.set(s * 0.1, 0.03, 0.06); cuerpo.add(p); return p; });
  // Bolsito de explorador
  const bolso = k.caja(0.24, 0.2, 0.12, k.mat('#A8581C', 0.8)); bolso.position.set(0.3, 0.45, -0.05); bolso.rotation.z = -0.3;
  cuerpo.add(torso, panza, cabeza, cola, bolso);
  void patas; void pies;
  grupo.scale.setScalar(0.74);
  return animar({
    grupo, cuerpo, cabeza, ojos, brazos: [], lagrima, liberar: k.liberar,
    extra: (t, emo, et) => {
      const frec = emo === 'celebra' ? 40 : emo === 'sorpresa' ? 32 : 4.2;
      const amp = emo === 'celebra' ? 1.0 : emo === 'sorpresa' ? 0.9 : emo === 'triste' ? 0.08 : 0.22;
      alas.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(t * frec) * amp); });
      void et;
    },
  });
}

// ── Cangrejo: cuerpo ancho y bajo, dos pinzas grandes, ojos en tallos ──
export function crearCangrejo(color: string): Viajero {
  const { k, blanco, tinta, lagrima, grupo, cuerpo } = base();
  const caparazon = k.mat(color, 0.45), claro = k.mat(clarear(color, 0.55)), osc = k.mat(oscurecer(color, 0.25), 0.5);
  const torso = k.esfera(0.55, caparazon, 1.35, 0.55, 0.95); torso.position.set(0, 0.36, 0);
  const vientre = k.esfera(0.5, claro, 1.3, 0.3, 0.9); vientre.position.set(0, 0.24, 0.05);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.72, 0.28);
  const ojos: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const tallo = k.cilindro(0.04, 0.05, 0.3, claro, 6); tallo.position.set(s * 0.22, 0.1, 0); const o = ojo(k, blanco, tinta, 0.1); o.position.set(s * 0.22, 0.3, 0.02); cabeza.add(tallo, o); ojos.push(o); }
  const boca = k.esfera(0.08, tinta, 2, 0.35, 0.4, 8); boca.position.set(0, -0.08, 0.15); cabeza.add(boca);
  lagrima.position.set(0.3, 0.2, 0.1); cabeza.add(lagrima);
  // Casco de explorador
  const casco = k.mesh(new THREE.SphereGeometry(0.2, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2), k.mat('#F3E2AE', 0.8)); casco.position.set(0, 0.46, -0.05);
  const visera = k.cilindro(0.26, 0.26, 0.03, k.mat('#F3E2AE', 0.8), 18); visera.position.set(0, 0.45, -0.02); cabeza.add(casco, visera);
  const pinzas: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const brazo = new THREE.Group(); brazo.position.set(s * 0.62, 0.42, 0.3);
    const ant = k.cilindro(0.07, 0.08, 0.34, caparazon); ant.rotation.z = s * 0.9; ant.position.set(s * 0.14, 0.12, 0.1);
    const palma = k.esfera(0.2, osc, 1.1, 0.9, 1.3); palma.position.set(s * 0.3, 0.3, 0.22);
    const dedo1 = k.cono(0.08, 0.3, osc, 8); dedo1.rotation.x = Math.PI / 2; dedo1.position.set(s * 0.3 - 0.07, 0.3, 0.5);
    const dedo2 = dedo1.clone(); dedo2.position.x = s * 0.3 + 0.07;
    brazo.add(ant, palma, dedo1, dedo2); cuerpo.add(brazo); pinzas.push(brazo);
  }
  const patas: THREE.Object3D[] = [];
  for (const s of [-1, 1]) for (const z of [-0.2, 0.05, 0.28]) { const p = k.cilindro(0.04, 0.05, 0.42, claro, 6); p.position.set(s * (0.62 + z * 0.1), 0.2, z - 0.05); p.rotation.z = s * 1.0; cuerpo.add(p); patas.push(p); }
  const mochila = k.caja(0.4, 0.26, 0.14, k.mat('#A8581C', 0.8)); mochila.position.set(0, 0.62, -0.36);
  cuerpo.add(torso, vientre, cabeza, mochila);
  grupo.scale.setScalar(0.74);
  return animar({
    grupo, cuerpo, cabeza, ojos, brazos: [], lagrima, liberar: k.liberar,
    extra: (t, emo, et) => {
      const alza = emo === 'celebra' ? -2.2 + Math.sin(et * 18) * 0.3 : emo === 'sorpresa' ? -0.9 : emo === 'triste' ? 0.5 : Math.sin(t * 1.6) * 0.06;
      const cierra = emo === 'celebra' ? Math.sin(et * 20) * 0.2 : 0;
      pinzas.forEach((p, i) => { p.rotation.x = alza; p.rotation.z = (i ? 1 : -1) * (0.1 + cierra); });
      patas.forEach((p, i) => { p.rotation.x = Math.sin(t * 1.3 + i) * 0.04; });
    },
  });
}

// ── Cabra: cuerpo alto, cuernos curvos, barbita y orejas largas ──
export function crearCabra(color: string): Viajero {
  const { k, blanco, tinta, cuero, lagrima, grupo, cuerpo } = base();
  const pelo = k.mat(color, 0.7), claro = k.mat(clarear(color, 0.6), 0.7), cuerno = k.mat('#E9D8B0', 0.5), pezu = k.mat(TINTA, 0.5);
  const torso = k.esfera(0.42, pelo, 0.9, 0.95, 1.3); torso.position.set(0, 0.7, -0.05);
  const panza = k.esfera(0.34, claro, 0.85, 0.7, 1.1); panza.position.set(0, 0.6, 0.08);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.12, 0.3);
  const craneo = k.esfera(0.25, pelo, 0.95, 1, 1.05); const hocico = k.esfera(0.17, claro, 0.9, 0.85, 1.2, 14); hocico.position.set(0, -0.08, 0.22);
  const nariz = k.esfera(0.04, tinta, 1, 0.8, 1, 8); nariz.position.set(0, -0.04, 0.4);
  const barba = k.cono(0.06, 0.24, claro, 8); barba.rotation.x = Math.PI; barba.position.set(0, -0.27, 0.22);
  cabeza.add(craneo, hocico, nariz, barba);
  const ojos = [-1, 1].map((s) => { const o = ojo(k, blanco, tinta, 0.075); o.position.set(s * 0.17, 0.06, 0.15); cabeza.add(o); return o; });
  lagrima.position.set(0.22, 0.0, 0.18); cabeza.add(lagrima);
  for (const s of [-1, 1]) {
    const cu = new THREE.Group(); cu.position.set(s * 0.12, 0.22, -0.02);
    const c1 = k.cono(0.075, 0.34, cuerno, 8); c1.position.set(s * 0.04, 0.14, -0.06); c1.rotation.set(-0.5, 0, -s * 0.35);
    const c2 = k.cono(0.045, 0.24, cuerno, 8); c2.position.set(s * 0.1, 0.34, -0.2); c2.rotation.set(-1.1, 0, -s * 0.5);
    cu.add(c1, c2);
    const oreja = k.esfera(0.1, claro, 1.8, 0.45, 0.8, 10); oreja.position.set(s * 0.3, 0.02, -0.04); oreja.rotation.z = -s * 0.5; cabeza.add(cu, oreja);
  }
  // Patas delanteras (se levantan al celebrar) y traseras
  const brazos: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(s * 0.24, 0.55, 0.28);
    const c = k.cilindro(0.075, 0.06, 0.42, pelo); c.position.y = -0.2; const pz = k.esfera(0.075, pezu, 1.1, 0.8, 1.3, 8); pz.position.set(0, -0.43, 0.02); b.add(c, pz); cuerpo.add(b); brazos.push(b);
    const t = new THREE.Group(); t.position.set(s * 0.24, 0.5, -0.3); const c2 = k.cilindro(0.09, 0.06, 0.45, pelo); c2.position.y = -0.2; const p2 = k.esfera(0.075, pezu, 1.1, 0.8, 1.3, 8); p2.position.set(0, -0.43, 0.02); t.add(c2, p2); cuerpo.add(t);
  }
  const cola = k.cono(0.07, 0.2, pelo); cola.rotation.x = -2.2; cola.position.set(0, 0.88, -0.52);
  // Manta enrollada de explorador
  const manta = k.cilindro(0.1, 0.1, 0.6, k.mat('#D43B4C', 0.7)); manta.rotation.z = Math.PI / 2; manta.position.set(0, 1.05, -0.2);
  const correa = k.caja(0.05, 0.5, 0.1, cuero); correa.position.set(0, 0.82, -0.2); correa.rotation.z = 0.3;
  cuerpo.add(torso, panza, cabeza, cola, manta, correa);
  grupo.scale.setScalar(0.7);
  return animar({
    grupo, cuerpo, cabeza, ojos, brazos, lagrima, liberar: k.liberar,
    extra: (t, emo, et) => { cola.rotation.z = Math.sin(t * (emo === 'celebra' ? 14 : 3)) * 0.4; cabeza.position.x = emo === 'espera' ? Math.sin(t * 0.9) * 0.04 : 0; void et; },
  });
}

// ── Zorro: cuerpo esbelto, orejas puntudas, hocico fino y cola enorme con punta blanca ──
export function crearZorro(color: string): Viajero {
  const { k, blanco, tinta, cuero, lagrima, grupo, cuerpo } = base();
  const pelo = k.mat(color, 0.65), crema = k.mat('#FFF4E0', 0.7), oscuro = k.mat(oscurecer(color, 0.5), 0.6);
  const torso = k.esfera(0.38, pelo, 0.85, 0.95, 1.25); torso.position.set(0, 0.55, -0.02);
  const pecho = k.esfera(0.28, crema, 0.8, 0.8, 0.8); pecho.position.set(0, 0.52, 0.2);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.98, 0.26);
  const craneo = k.esfera(0.28, pelo, 1.1, 0.95, 1); const hocico = k.cono(0.14, 0.38, crema, 12); hocico.rotation.x = Math.PI / 2; hocico.position.set(0, -0.06, 0.32); hocico.scale.set(1, 1, 0.8);
  const nariz = k.esfera(0.05, tinta, 1, 0.8, 1, 8); nariz.position.set(0, -0.03, 0.52);
  const mejillas = [-1, 1].map((s) => { const m = k.esfera(0.13, crema, 1, 0.7, 0.9, 10); m.position.set(s * 0.2, -0.1, 0.12); return m; });
  cabeza.add(craneo, hocico, nariz, ...mejillas);
  const ojos = [-1, 1].map((s) => { const o = ojo(k, blanco, tinta, 0.075); o.position.set(s * 0.15, 0.08, 0.2); cabeza.add(o); return o; });
  lagrima.position.set(0.2, 0.0, 0.24); cabeza.add(lagrima);
  const orejas = [-1, 1].map((s) => { const o = k.cono(0.12, 0.38, pelo, 4); o.position.set(s * 0.18, 0.34, -0.04); o.rotation.z = -s * 0.25; const i = k.cono(0.06, 0.24, oscuro, 4); i.position.set(0, -0.02, 0.05); o.add(i); cabeza.add(o); return o; });
  // Pañuelo rojo de explorador
  const panuelo = k.mesh(new THREE.TorusGeometry(0.25, 0.06, 8, 18), k.mat('#D43B4C', 0.6)); panuelo.rotation.x = Math.PI / 2; panuelo.position.set(0, -0.22, 0.02); cabeza.add(panuelo);
  const brazos: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(s * 0.22, 0.52, 0.2);
    const c = k.cilindro(0.06, 0.05, 0.36, oscuro); c.position.y = -0.17; const m = k.esfera(0.07, crema, 1, 0.8, 1.2, 8); m.position.set(0, -0.36, 0.02); b.add(c, m); cuerpo.add(b); brazos.push(b);
    const p = k.cilindro(0.08, 0.06, 0.3, oscuro); p.position.set(s * 0.22, 0.2, -0.12); const pie = k.esfera(0.09, oscuro, 1, 0.5, 1.7, 8); pie.position.set(s * 0.22, 0.04, -0.04); cuerpo.add(p, pie);
  }
  const colaG = new THREE.Group(); colaG.position.set(0, 0.45, -0.4);
  const cola = k.esfera(0.26, pelo, 0.9, 0.9, 2.1, 14); cola.position.set(0, 0.12, -0.4); cola.rotation.x = -0.35;
  const punta = k.esfera(0.2, crema, 0.95, 0.95, 1.1, 12); punta.position.set(0, 0.32, -0.88);
  colaG.add(cola, punta);
  // Morral
  const morral = k.caja(0.3, 0.26, 0.14, cuero); morral.position.set(0.32, 0.45, -0.02); morral.rotation.z = -0.25;
  cuerpo.add(torso, pecho, cabeza, colaG, morral);
  grupo.scale.setScalar(0.72);
  return animar({
    grupo, cuerpo, cabeza, ojos, brazos, lagrima, liberar: k.liberar,
    extra: (t, emo, et) => {
      colaG.rotation.y = Math.sin(t * (emo === 'celebra' ? 12 : 1.8)) * (emo === 'celebra' ? 0.6 : 0.25);
      const pega = emo === 'triste' ? -0.6 : emo === 'sorpresa' ? 0.25 : 0;
      orejas.forEach((o, i) => { o.rotation.x = pega; o.rotation.z = (i ? 1 : -1) * (-0.25 + (emo === 'sorpresa' ? 0.2 : 0)) * (i ? -1 : -1) * -1; });
      void et;
    },
  });
}
