// Coquí: rana pequeña de ojos grandes, con sombrero de explorador y mochila. Geometría propia.
import * as THREE from 'three';
import type { Emocion, Viajero } from '../viajero.ts';

const TINTA = '#17233F';

export function crearCoqui(color: string): Viajero {
  const piel = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color, roughness: 0.55 });
  const vientre = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.55), roughness: 0.6 });
  const blanco = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: '#ffffff', roughness: 0.3 });
  const tinta = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: TINTA, roughness: 0.4 });
  const paja = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: '#E8B04A', roughness: 0.8 });
  const cuero = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: '#A8581C', roughness: 0.8 });
  const lagrima = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.45, color: '#7FC4FF', roughness: 0.2, transparent: true, opacity: 0.9 });
  const geos: THREE.BufferGeometry[] = [];
  const mats = [piel, vientre, blanco, tinta, paja, cuero, lagrima];

  const esfera = (r: number, m: THREE.Material, sx = 1, sy = 1, sz = 1, seg = 20) => {
    const g = new THREE.SphereGeometry(r, seg, Math.max(8, seg >> 1)); geos.push(g);
    const me = new THREE.Mesh(g, m); me.scale.set(sx, sy, sz); me.castShadow = true; return me;
  };

  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group(); // pivote en los pies para aplastar y estirar
  grupo.add(cuerpo);

  const torso = esfera(0.4, piel, 1, 0.85, 1.2); torso.position.set(0, 0.42, -0.05);
  const panza = esfera(0.34, vientre, 0.95, 0.7, 1.05); panza.position.set(0, 0.34, 0.06);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.7, 0.32);
  const craneo = esfera(0.34, piel, 1.15, 0.85, 1.05); cabeza.add(craneo);
  const nariz = esfera(0.05, tinta, 1, 0.6, 1, 8); nariz.position.set(0.05, 0.0, 0.33); const nariz2 = nariz.clone(); nariz2.position.x = -0.05; cabeza.add(nariz, nariz2);

  const ojos: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(sx * 0.2, 0.2, 0.12);
    const b = esfera(0.14, blanco); const p = esfera(0.075, tinta, 1, 1, 1, 12); p.position.set(0, 0, 0.1);
    const br = esfera(0.026, blanco, 1, 1, 1, 8); br.position.set(0.03, 0.035, 0.165);
    o.add(b, p, br); cabeza.add(o); ojos.push(o);
  }
  const garganta = esfera(0.1, vientre, 1, 1, 1, 12); garganta.position.set(0, -0.13, 0.28); cabeza.add(garganta);

  // Lágrima (solo en tristeza)
  const gota = esfera(0.045, lagrima, 0.8, 1.2, 0.8, 8); gota.position.set(0.24, 0.05, 0.3); gota.visible = false; cabeza.add(gota);

  // Sombrero de explorador
  const sombrero = new THREE.Group(); sombrero.position.set(0, 0.3, -0.1); sombrero.rotation.x = -0.3;
  const alaG = new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24); geos.push(alaG); const ala = new THREE.Mesh(alaG, paja); ala.castShadow = true;
  const domoG = new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); geos.push(domoG); const domo = new THREE.Mesh(domoG, paja); domo.position.y = 0.015; domo.castShadow = true;
  const bandaG = new THREE.CylinderGeometry(0.205, 0.205, 0.05, 18); geos.push(bandaG); const banda = new THREE.Mesh(bandaG, tinta); banda.position.y = 0.05;
  sombrero.add(ala, domo, banda); cabeza.add(sombrero);

  // Patas traseras (grandes) y delanteras (brazos)
  const traseras: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const pata = new THREE.Group(); pata.position.set(sx * 0.36, 0.26, -0.18);
    const muslo = esfera(0.2, piel, 0.75, 1, 1.35); muslo.position.set(sx * 0.05, 0, 0);
    const pie = esfera(0.15, piel, 1.1, 0.35, 2.0, 12); pie.position.set(sx * 0.1, -0.2, 0.2); pie.rotation.y = sx * 0.35;
    for (const k of [-1, 0, 1]) { const d = esfera(0.045, vientre, 1, 0.8, 1, 8); d.position.set(sx * 0.1 + k * 0.08 + sx * 0.05, -0.2, 0.46); pata.add(d); }
    pata.add(muslo, pie); cuerpo.add(pata); traseras.push(pata);
  }
  const brazos: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const brazo = new THREE.Group(); brazo.position.set(sx * 0.27, 0.42, 0.28);
    const cG = new THREE.CylinderGeometry(0.06, 0.05, 0.32, 8); geos.push(cG);
    const c = new THREE.Mesh(cG, piel); c.position.set(0, -0.16, 0); c.castShadow = true;
    const mano = esfera(0.075, vientre, 1.3, 0.6, 1.3, 10); mano.position.set(0, -0.32, 0.03);
    brazo.add(c, mano); cuerpo.add(brazo); brazos.push(brazo);
  }

  // Mochila
  const mochila = new THREE.Group(); mochila.position.set(0, 0.52, -0.46);
  const mbG = new THREE.BoxGeometry(0.34, 0.3, 0.16); geos.push(mbG); const mb = new THREE.Mesh(mbG, cuero); mb.castShadow = true;
  const rolloG = new THREE.CylinderGeometry(0.07, 0.07, 0.36, 10); geos.push(rolloG); const rollo = new THREE.Mesh(rolloG, vientre); rollo.rotation.z = Math.PI / 2; rollo.position.set(0, 0.2, 0);
  mochila.add(mb, rollo);

  cuerpo.add(torso, panza, cabeza, mochila);
  grupo.scale.setScalar(0.72);

  // ── Animación ──
  let aplaste = 0;
  let emo: Emocion = 'espera';
  let emoRestante = 0;
  let emoT = 0;
  let proxParpadeo = 1.5;
  let parpadeo = 0;

  const v: Viajero = {
    grupo,
    fijarAplaste(a) { aplaste = a; },
    emocion(e, seg = 1.4) { emo = e; emoRestante = seg; emoT = 0; },
    actualizar(dt, t) {
      if (emoRestante > 0) { emoRestante -= dt; emoT += dt; if (emoRestante <= 0) emo = 'espera'; }
      const respira = Math.sin(t * 2.4) * 0.018;
      let sq = aplaste;
      let alto = 0, cabInclina = 0, ojoEsc = 1, ojoAbre = 1, brazoRot = 0.15, gotaVis = false, patasAbre = 0, giro = 0;
      if (emo === 'celebra') {
        const k = emoT * 9;
        alto = Math.abs(Math.sin(k)) * 0.45; sq += Math.max(0, -Math.sin(k)) * 0.0 + (alto < 0.05 ? 0.25 : 0);
        brazoRot = -2.6 + Math.sin(k * 2) * 0.35; ojoAbre = 0.6; giro = Math.sin(emoT * 5) * 0.35; cabInclina = -0.12;
      } else if (emo === 'sorpresa') {
        const sal = Math.min(1, emoT * 6);
        alto = Math.sin(Math.min(1, emoT * 4) * Math.PI) * 0.35; ojoEsc = 1 + 0.45 * sal; brazoRot = -0.9 * sal; patasAbre = 0.3 * sal; cabInclina = -0.18 * sal;
      } else if (emo === 'triste') {
        const k = Math.min(1, emoT * 2.5);
        sq += 0.28 * k; cabInclina = 0.35 * k; ojoAbre = 1 - 0.35 * k; brazoRot = 0.15 + 0.25 * k; gotaVis = emoT > 0.35;
      }
      // Parpadeo
      proxParpadeo -= dt;
      if (proxParpadeo <= 0) { parpadeo = 0.14; proxParpadeo = 2 + ((t * 7.7) % 2.4); }
      let cierra = 1;
      if (parpadeo > 0) { parpadeo -= dt; cierra = 0.12 + Math.abs(parpadeo - 0.07) / 0.07 * 0.88; }
      const s = THREE.MathUtils.clamp(sq, -1, 1);
      const sx = s > 0 ? 1 + 0.38 * s : 1 - 0.22 * -s;
      const sy = s > 0 ? 1 - 0.42 * s : 1 + 0.55 * -s;
      cuerpo.scale.set(sx, sy + respira, sx);
      cuerpo.position.y = alto;
      cuerpo.rotation.z = giro;
      cabeza.rotation.x = cabInclina;
      ojos.forEach((o) => o.scale.set(ojoEsc, ojoEsc * ojoAbre * cierra, ojoEsc));
      brazos.forEach((b, i) => { b.rotation.x = brazoRot; b.rotation.z = (i ? 1 : -1) * patasAbre; });
      traseras.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * patasAbre * 0.6; p.rotation.x = s < 0 ? s * 0.5 : 0; });
      garganta.scale.setScalar(1 + (Math.sin(t * 3.1) > 0.7 ? 0.35 : 0) + (emo === 'celebra' ? 0.3 * Math.abs(Math.sin(emoT * 9)) : 0));
      gota.visible = gotaVis;
      if (gotaVis) gota.position.y = 0.05 - ((emoT * 0.6) % 0.3);
    },
    liberar() { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); },
  };
  return v;
}
