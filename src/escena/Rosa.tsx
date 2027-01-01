// La rosa de los vientos del centro: pieza grande y mecánica. Gira con inercia y la zona cuyo palo cambió se ilumina.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PALOS } from '../motor/index.ts';
import type { Palo } from '../motor/index.ts';
import { Y_CENTRO } from './Tablero.tsx';
import { COLOR_PALO, TINTA } from './colores.ts';
import { texturaCentro, texturaPunta } from './texturas.ts';
import { matCanto, matImpreso, matLacado, matLaton, matMadera } from './materiales.ts';
import { PAPEL, ROBLE } from './colores.ts';
import { ANCHO_RUTA, EXT, INT, NIVEL_INT, casillasDeZona } from './geometria.ts';
import { anima, mezcla, rebote, suave } from '../director/tiempo.ts';
import { sonidos } from '../director/sonido.ts';
import { mundo } from './mundo.ts';

const LARGO_PUNTA = 6.5;

function formaPunta(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, LARGO_PUNTA); s.lineTo(-1.45, 1.5); s.lineTo(1.45, 1.5); s.closePath();
  return s;
}

export function Rosa() {
  const giro = useRef<THREE.Group>(null);
  const todo = useRef<THREE.Group>(null);
  const angulo = useRef(0);
  const cuartos = useRef(0);

  const mats = useMemo(() => ({ base: matMadera(ROBLE, 1, [1, 1]), papel: matImpreso(PAPEL), canto: matCanto(), laton: matLaton(), puntas: PALOS.map((k) => matLacado(COLOR_PALO[k])), cap: matLacado(TINTA) }), []);
  const geoPunta = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(formaPunta(), { depth: 0.4, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.08, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); return g;
  }, []);

  useEffect(() => {
    const aplicar = () => { if (giro.current) giro.current.rotation.y = angulo.current; };
    mundo.rosa = {
      actual: () => cuartos.current,
      fijar(r) { cuartos.current = r; angulo.current = -r * (Math.PI / 2); aplicar(); },
      async girarA(r) {
        // Siempre hacia la derecha: de 1 a 3 cuartos de vuelta.
        const n = (((r - cuartos.current) % 4) + 4) % 4 || 4;
        const a0 = angulo.current, a1 = a0 - n * (Math.PI / 2);
        const dur = 0.9 + 0.35 * n;
        sonidos.rosa();
        // Se agacha un poco (peso), toma impulso hacia atrás, gira con inercia, se pasa y asienta.
        await anima(dur, (u) => {
          const impulso = u < 0.12 ? -0.07 * Math.sin((u / 0.12) * Math.PI) : 0;
          const v = u < 0.12 ? 0 : (u - 0.12) / 0.88;
          angulo.current = mezcla(a0, a1, rebote(suave(Math.min(1, v)))) + impulso;
          aplicar();
          if (todo.current) todo.current.position.y = -0.12 * Math.sin(Math.min(1, u * 1.1) * Math.PI) ** 2 * (u > 0.85 ? 1 : 0.5);
        });
        angulo.current = a1; cuartos.current = r; aplicar();
        if (todo.current) todo.current.position.y = 0;
        // Asentamiento: pequeño golpe.
        await anima(0.25, (u) => { if (todo.current) todo.current.position.y = -0.07 * Math.sin(u * Math.PI); });
      },
    };
    return () => { mundo.rosa = null; };
  }, []);

  const y = Y_CENTRO;
  return (
    <group position={[0, y, 0]}>
      <mesh receiveShadow castShadow position={[0, 0.06, 0]} material={[mats.papel, mats.papel, mats.base]}><cylinderGeometry args={[7.1, 7.3, 0.12, 96]} /></mesh>
      <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.laton}><torusGeometry args={[6.1, 0.05, 8, 128]} /></mesh>
      <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.laton}><torusGeometry args={[7.0, 0.04, 8, 128]} /></mesh>
      <group ref={todo}>
        <group ref={giro} position={[0, 0.12, 0]}>
          {PALOS.map((k, i) => (
            <group key={k} rotation={[0, -i * (Math.PI / 2), 0]}>
              <mesh geometry={geoPunta} castShadow receiveShadow material={mats.puntas[i]} />
              <mesh position={[0, 0.5, 3.8]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.5, 1.5]} /><meshStandardMaterial map={texturaPunta(k)} transparent roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
              </mesh>
            </group>
          ))}
          {/* Marcas giratorias del borde (se ve el giro aunque las puntas sean simétricas) */}
          {Array.from({ length: 16 }, (_, k) => (
            <mesh key={k} position={[Math.sin((k / 16) * Math.PI * 2) * 6.1, 0.1, -Math.cos((k / 16) * Math.PI * 2) * 6.1]}><sphereGeometry args={[k % 4 === 0 ? 0.16 : 0.08, 8, 6]} /><meshStandardMaterial color={k % 4 === 0 ? '#C9A24A' : '#8A7A55'} metalness={0.8} roughness={0.35} /></mesh>
          ))}
        </group>
        <mesh position={[0, 0.65, 0]} castShadow material={mats.laton}><cylinderGeometry args={[2.1, 2.3, 0.8, 64]} /></mesh>
        <mesh position={[0, 1.04, 0]} castShadow material={mats.cap}><cylinderGeometry args={[1.85, 1.9, 0.06, 64]} /></mesh>
        <mesh position={[0, 1.075, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.85, 64]} /><meshStandardMaterial map={texturaCentro()} transparent roughness={0.45} metalness={0.2} /></mesh>
      </group>
    </group>
  );
}

/** Halos luminosos que marcan cada zona del tablero cuando su palo cambia. */
export function Zonas() {
  const mats = useRef<THREE.MeshBasicMaterial[]>([]);
  // Cada zona tiene un halo en cada anillo (10 casillas afuera, 8 adentro); el de adentro va un escalón más alto.
  const geos = useMemo(() => [0, 1, 2, 3].flatMap((z) => ([0, 1] as const).map((k) => {
    const a = k === 0 ? EXT : INT;
    const { primera, cuenta } = casillasDeZona(k, z);
    const s0 = a.sInicio(primera) + 0.1, s1 = a.sInicio(primera + cuenta) - 0.1;
    const K = 40, pts: THREE.Vector2[] = [];
    const d1 = ANCHO_RUTA / 2 + 0.12, d2 = ANCHO_RUTA / 2 + 0.75;
    for (let j = 0; j <= K; j++) { const p = a.puntoEn(s0 + ((s1 - s0) * j) / K); pts.push(new THREE.Vector2(p.x + p.nx * d2, -(p.z + p.nz * d2))); }
    for (let j = K; j >= 0; j--) { const p = a.puntoEn(s0 + ((s1 - s0) * j) / K); pts.push(new THREE.Vector2(p.x + p.nx * d1, -(p.z + p.nz * d1))); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.12, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, k * NIVEL_INT, 0); return g;
  })), []);

  useEffect(() => {
    mundo.zonas = {
      resplandor(z, palo) {
        for (const m of [mats.current[2 * z], mats.current[2 * z + 1]]) {
          if (!m) continue;
          m.color.set(COLOR_PALO[palo]);
          void anima(2.0, (u) => { m.opacity = u < 0.2 ? u / 0.2 : Math.max(0, 1 - (u - 0.2) / 0.8); });
        }
      },
    };
    return () => { mundo.zonas = null; };
  }, []);

  return (
    <group position={[0, 0.68, 0]}>
      {geos.map((g, z) => (
        <mesh key={z} geometry={g} renderOrder={2}>
          <meshBasicMaterial ref={(m) => { if (m) mats.current[z] = m; }} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
