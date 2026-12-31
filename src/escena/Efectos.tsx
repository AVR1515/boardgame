// Efectos de escena: lazo de luz de los compañeros, podio y confeti. Solo muestran; el director decide cuándo.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { mundo } from './mundo.ts';
import { COLOR_JUGADOR, COLOR_PALO } from './colores.ts';
import { Y_CENTRO } from './Tablero.tsx';
import { anima, mezcla, rebote, reloj, salida } from '../director/tiempo.ts';
import { sonidos } from '../director/sonido.ts';

const N_CONFETI = 140;
const ALTURAS = [1.5, 1.05, 0.7]; // primero, segundo, tercero
const X_PODIO = [0, -1.5, 1.5];
const BASE = Y_CENTRO + 0.55; // sobre la rosa

export function Efectos() {
  const raiz = useRef<THREE.Group>(null);
  useEffect(() => {
    const r = raiz.current!;
    const liberables: { dispose(): void }[] = [];
    const geo = <T extends { dispose(): void }>(x: T): T => { liberables.push(x); return x; };

    // ── Lazo de luz ──
    const matLazo = geo(new THREE.MeshBasicMaterial({ color: '#FFE08A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    const geoLazo = geo(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true));
    const chispa = geo(new THREE.SphereGeometry(0.09, 8, 6));
    const matChispa = geo(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));

    // ── Confeti ──
    const piezaGeo = geo(new THREE.PlaneGeometry(0.22, 0.14));
    const piezaMat = geo(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const confeti = new THREE.InstancedMesh(piezaGeo, piezaMat, N_CONFETI);
    confeti.visible = false; confeti.frustumCulled = false; r.add(confeti);
    const colores = [COLOR_PALO.sol, COLOR_PALO.mar, COLOR_PALO.monte, COLOR_PALO.flor, '#FF5FA2', '#A98BFF', '#ffffff'];
    for (let i = 0; i < N_CONFETI; i++) confeti.setColorAt(i, new THREE.Color(colores[i % colores.length]));
    const fisica = Array.from({ length: N_CONFETI }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, vr: 0 }));
    const dummy = new THREE.Object3D();

    // ── Podio ──
    let podio: THREE.Group | null = null;
    const quitarPodio = () => { if (podio) { r.remove(podio); podio = null; } };
    const cajas: THREE.Mesh[] = [];

    mundo.efectos = {
      async lazo(jugadores, seg) {
        if (reloj.reducirMovimiento) { await anima(seg * 0.6, () => {}); return; }
        const pares = jugadores.map((j, i) => [j, jugadores[(i + 1) % jugadores.length]] as const).slice(0, jugadores.length === 2 ? 1 : jugadores.length);
        const tubos = pares.map(() => { const m = new THREE.Mesh(geoLazo, matLazo); r.add(m); return m; });
        const chispas = pares.map(() => { const m = new THREE.Mesh(chispa, matChispa); r.add(m); return m; });
        const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
        await anima(seg, (u) => {
          const fuerza = Math.sin(Math.min(1, u) * Math.PI);
          matLazo.opacity = 0.75 * fuerza; matChispa.opacity = fuerza;
          pares.forEach(([ja, jb], i) => {
            a.copy(mundo.fichas[ja].viajero.grupo.position); b.copy(mundo.fichas[jb].viajero.grupo.position);
            a.y += 0.75; b.y += 0.75 + Math.sin(u * 14) * 0.05;
            d.subVectors(b, a); const largo = d.length() || 0.01;
            const t = tubos[i]; t.position.copy(a).addScaledVector(d, 0.5); t.scale.set(0.07 + 0.04 * Math.sin(u * 20), largo, 0.07 + 0.04 * Math.sin(u * 20));
            t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
            const c = chispas[i]; c.position.copy(a).addScaledVector(d, (u * 3 + i * 0.3) % 1); c.scale.setScalar(0.8 + fuerza);
          });
        });
        tubos.forEach((m) => r.remove(m)); chispas.forEach((m) => r.remove(m));
        matLazo.opacity = 0; matChispa.opacity = 0;
      },

      confeti() {
        confeti.visible = true;
        fisica.forEach((p) => { p.x = (Math.random() - 0.5) * 9; p.z = (Math.random() - 0.5) * 7; p.y = 7 + Math.random() * 4; p.vx = (Math.random() - 0.5) * 1.2; p.vz = (Math.random() - 0.5) * 1.2; p.vy = -(1 + Math.random() * 1.5); p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.vr = 2 + Math.random() * 6; });
        void anima(reloj.reducirMovimiento ? 0.1 : 6, (u) => {
          const dt = 6 / 60; // paso fijo aproximado: el reloj de animación ya gobierna la velocidad
          fisica.forEach((p, i) => {
            p.x += (p.vx + Math.sin(u * 20 + i) * 0.4) * dt; p.z += p.vz * dt; p.y += p.vy * dt * (u < 1 ? 1 : 0); p.rx += p.vr * dt; p.ry += p.vr * 0.7 * dt;
            if (p.y < Y_CENTRO - 0.3) p.y = Y_CENTRO - 0.3;
            dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rx, p.ry, 0); dummy.scale.setScalar(u > 0.85 ? Math.max(0, (1 - u) / 0.15) : 1); dummy.updateMatrix(); confeti.setMatrixAt(i, dummy.matrix);
          });
          confeti.instanceMatrix.needsUpdate = true;
          if (u >= 1) confeti.visible = false;
        });
      },

      async podio(ranking) {
        quitarPodio(); cajas.length = 0;
        const g = new THREE.Group(); g.position.set(0, BASE, 0); podio = g; r.add(g);
        const mats = [['#C9A24A', 0.95, 0.3], ['#C9CDD3', 0.9, 0.32], ['#B5763B', 0.85, 0.38]].map(([c, m, r]) => geo(new THREE.MeshStandardMaterial({ color: c as string, metalness: m as number, roughness: r as number })));
        const cajaGeo = geo(new THREE.BoxGeometry(1.3, 1, 1.3));
        ALTURAS.forEach((h, i) => {
          const m = new THREE.Mesh(cajaGeo, mats[i]); m.castShadow = true; m.receiveShadow = true;
          m.position.set(X_PODIO[i], 0, 0); m.scale.set(1, 0.001, 1); g.add(m); cajas.push(m);
        });
        sonidos.salto(2);
        await anima(0.7, (u) => cajas.forEach((m, i) => { const e = rebote(Math.min(1, Math.max(0, u * 1.4 - i * 0.15))); m.scale.y = Math.max(0.001, ALTURAS[i] * e); m.position.y = (ALTURAS[i] * e) / 2; }));
        // Suben los tres primeros con un salto en arco; el ganador celebra.
        for (const puesto of [2, 1, 0]) {
          const j = ranking[puesto]; if (j === undefined) continue;
          const f = mundo.fichas[j]; const gr = f.viajero.grupo;
          const p0 = gr.position.clone(), p1 = new THREE.Vector3(X_PODIO[puesto], BASE + ALTURAS[puesto], 0);
          const yaw = gr.rotation.y, meta = puesto === 0 ? 0 : puesto === 1 ? 0.35 : -0.35;
          const dyaw = Math.atan2(Math.sin(meta - yaw), Math.cos(meta - yaw));
          f.viajero.fijarAplaste(0.5);
          await anima(0.35, (u) => f.viajero.fijarAplaste(0.5 * (1 - u)));
          sonidos.salto(puesto);
          await anima(0.8, (u) => {
            const e = salida(u);
            gr.position.set(mezcla(p0.x, p1.x, e), mezcla(p0.y, p1.y, e) + Math.sin(u * Math.PI) * 3.2, mezcla(p0.z, p1.z, e));
            gr.rotation.y = yaw + dyaw * e;
          });
          gr.position.copy(p1); f.viajero.fijarAplaste(0.4); mundo.polvo(new THREE.Vector3(p1.x, p1.y - 0.7, p1.z));
          sonidos.aterriza();
          await anima(0.25, (u) => f.viajero.fijarAplaste(0.4 * (1 - u)));
          f.viajero.emocion(puesto === 0 ? 'celebra' : 'sorpresa', puesto === 0 ? 6 : 1);
        }
      },
      limpiar() { quitarPodio(); cajas.length = 0; confeti.visible = false; },
    };
    return () => { mundo.efectos = null; r.remove(confeti); confeti.dispose(); liberables.forEach((x) => x.dispose()); quitarPodio(); };
  }, []);
  return <group ref={raiz} />;
}
