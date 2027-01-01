// Paisajes de la isla: cada zona (Norte, Este, Sur, Oeste) se inspira en el palo con que empieza la partida.
// Playa y sol · muelle y olas · montes con nieve · jardín de flores. Todo es decoración fija: no sabe de reglas.
import { useMemo } from 'react';
import * as THREE from 'three';
import { ANCHO_RUTA, EXT, casillasDeZona } from './geometria.ts';
import { COLOR_PALO } from './colores.ts';
import { granoPapel } from './materiales.ts';

const PISO = 0.62; // altura aproximada de la hierba de la isla

/** Punto de la zona z: u (0–1) a lo largo, d metros hacia afuera del borde de la ruta. */
function sitio(z: number, u: number, d: number) {
  const { primera, cuenta } = casillasDeZona(0, z);
  const p = EXT.puntoEn(EXT.sInicio(primera) + u * cuenta * EXT.largoCasilla);
  const o = ANCHO_RUTA / 2 + d;
  return { x: p.x + p.nx * o, z: p.z + p.nz * o, yaw: Math.atan2(p.nx, p.nz) };
}
const azar = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function Palmera({ x, z, h = 1.9, giro = 0 }: { x: number; z: number; h?: number; giro?: number }) {
  return (
    <group position={[x, PISO, z]} rotation={[0, giro, 0]}>
      <mesh position={[0.12, h / 2, 0]} rotation={[0, 0, -0.14]} castShadow><cylinderGeometry args={[0.07, 0.11, h, 7]} /><meshStandardMaterial color="#B57A3F" roughness={0.8} /></mesh>
      <group position={[0.27, h - 0.02, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0, 0]} rotation={[0, (i / 5) * Math.PI * 2, 0.9]} castShadow>
            <coneGeometry args={[0.13, 0.9, 4]} /><meshStandardMaterial color="#4B8A5A" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, -0.08, 0.1]} castShadow><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#8A5A2B" /></mesh>
      </group>
    </group>
  );
}
function Sombrilla({ x, z, giro = 0 }: { x: number; z: number; giro?: number }) {
  return (
    <group position={[x, PISO, z]} rotation={[0, giro, 0.12]}>
      <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 1.1, 6]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[0, 1.08, 0]} castShadow><coneGeometry args={[0.62, 0.3, 12]} /><meshStandardMaterial color={COLOR_PALO.flor} roughness={0.6} /></mesh>
      <mesh position={[0, 1.1, 0]} rotation={[0, Math.PI / 12, 0]}><coneGeometry args={[0.625, 0.3, 12, 1, true, 0, Math.PI / 3]} /><meshStandardMaterial color="#fff" side={THREE.DoubleSide} /></mesh>
      <mesh position={[0.5, 0.1, 0.1]} castShadow><boxGeometry args={[0.5, 0.06, 0.28]} /><meshStandardMaterial color={COLOR_PALO.mar} /></mesh>
    </group>
  );
}
function Concha({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return <mesh position={[x, PISO + 0.03, z]} scale={s} rotation={[-0.5, azar(x), 0]} castShadow><sphereGeometry args={[0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#E5B4BD" roughness={0.4} /></mesh>;
}

function Muelle({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const largo = 2.6;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.66, largo / 2 - 0.2]} castShadow receiveShadow><boxGeometry args={[0.9, 0.09, largo]} /><meshStandardMaterial color="#C98B4B" roughness={0.8} /></mesh>
      {[0.2, 0.8, 1.4, 2.0].map((d) => [-1, 1].map((s) => (
        <mesh key={d + '' + s} position={[s * 0.4, 0.3, d]} castShadow><cylinderGeometry args={[0.06, 0.07, 0.9, 6]} /><meshStandardMaterial color="#8A5A2B" roughness={0.9} /></mesh>
      )))}
      {[0.5, 1.2, 1.9].map((d) => <mesh key={d} position={[0, 0.72, d]}><boxGeometry args={[0.92, 0.015, 0.03]} /><meshStandardMaterial color="#8A5A2B" /></mesh>)}
      <mesh position={[0.4, 1.0, 2.2]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.55, 8]} /><meshStandardMaterial color="#8A5A2B" /></mesh>
      <mesh position={[0.4, 1.3, 2.2]} castShadow><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={COLOR_PALO.sol} emissive={COLOR_PALO.sol} emissiveIntensity={0.3} /></mesh>
    </group>
  );
}
function Barquito({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  return (
    <group position={[x, 0.02, z]} rotation={[0, yaw, 0.05]}>
      <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[0.55, 0.22, 1.1]} /><meshStandardMaterial color="#fff" roughness={0.5} /></mesh>
      <mesh position={[0, 0.12, 0.62]} rotation={[0, Math.PI / 4, 0]} castShadow><boxGeometry args={[0.39, 0.22, 0.39]} /><meshStandardMaterial color="#fff" roughness={0.5} /></mesh>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.57, 0.05, 1.12]} /><meshStandardMaterial color={COLOR_PALO.flor} /></mesh>
      <mesh position={[0, 0.75, -0.05]} castShadow><cylinderGeometry args={[0.025, 0.025, 1.2, 6]} /><meshStandardMaterial color="#8A5A2B" /></mesh>
      <mesh position={[0.02, 0.85, 0.14]} rotation={[0, Math.PI / 2, 0]} castShadow><coneGeometry args={[0.42, 0.95, 3]} /><meshStandardMaterial color={COLOR_PALO.sol} side={THREE.DoubleSide} roughness={0.6} /></mesh>
    </group>
  );
}
function Boya({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.02, z]}>
      <mesh position={[0, 0.12, 0]} castShadow><sphereGeometry args={[0.18, 10, 8]} /><meshStandardMaterial color={COLOR_PALO.flor} /></mesh>
      <mesh position={[0, 0.13, 0]}><torusGeometry args={[0.18, 0.04, 6, 14]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>
  );
}

function Pico({ x, z, h, r, nieve = 0.38 }: { x: number; z: number; h: number; r: number; nieve?: number }) {
  return (
    <group position={[x, PISO - 0.05, z]}>
      <mesh position={[0, h / 2, 0]} castShadow><coneGeometry args={[r, h, 6]} /><meshStandardMaterial color="#6C8678" roughness={0.85} flatShading /></mesh>
      <mesh position={[0, h * (1 - nieve / 2) + 0.005, 0]} castShadow><coneGeometry args={[r * nieve * 1.04, h * nieve, 6]} /><meshStandardMaterial color="#fff" roughness={0.6} flatShading /></mesh>
    </group>
  );
}
function Pino({ x, z, h = 0.9 }: { x: number; z: number; h?: number }) {
  return (
    <group position={[x, PISO, z]}>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.04, 0.05, 0.24, 6]} /><meshStandardMaterial color="#8A5A2B" /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.25 + i * h * 0.22, 0]} castShadow><coneGeometry args={[0.3 - i * 0.07, h * 0.4, 7]} /><meshStandardMaterial color="#3F7447" roughness={0.7} flatShading /></mesh>)}
      <mesh position={[0, 0.25 + 2 * h * 0.22 + h * 0.18, 0]}><coneGeometry args={[0.11, h * 0.18, 7]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>
  );
}
function Muneco({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, PISO, z]}>
      <mesh position={[0, 0.2, 0]} castShadow><sphereGeometry args={[0.22, 12, 8]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[0, 0.54, 0]} castShadow><sphereGeometry args={[0.15, 12, 8]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[0, 0.54, 0.13]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.03, 0.14, 6]} /><meshStandardMaterial color="#D9782A" /></mesh>
      <mesh position={[0, 0.42, 0]}><torusGeometry args={[0.12, 0.035, 6, 12]} /><meshStandardMaterial color={COLOR_PALO.flor} /></mesh>
    </group>
  );
}

function Flor({ x, z, c, h = 0.38 }: { x: number; z: number; c: string; h?: number }) {
  return (
    <group position={[x, PISO, z]}>
      <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.012, 0.016, h, 5]} /><meshStandardMaterial color="#3F7447" /></mesh>
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.075, h, Math.sin(a) * 0.075]}><sphereGeometry args={[0.062, 8, 6]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>; })}
      <mesh position={[0, h + 0.01, 0]}><sphereGeometry args={[0.045, 8, 6]} /><meshStandardMaterial color="#E6C877" /></mesh>
    </group>
  );
}
function Arbol({ x, z, c }: { x: number; z: number; c: string }) {
  return (
    <group position={[x, PISO, z]}>
      <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 0.8, 7]} /><meshStandardMaterial color="#8A5A2B" roughness={0.9} /></mesh>
      {[[0, 1.0, 0, 0.42], [0.25, 0.85, 0.1, 0.28], [-0.22, 0.88, -0.08, 0.3]].map(([a, b, d, r], i) => <mesh key={i} position={[a, b, d]} castShadow><sphereGeometry args={[r, 12, 9]} /><meshStandardMaterial color={c} roughness={0.7} /></mesh>)}
    </group>
  );
}
function Hongo({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, PISO, z]}>
      <mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.04, 0.05, 0.18, 6]} /><meshStandardMaterial color="#EFE3C6" /></mesh>
      <mesh position={[0, 0.18, 0]} castShadow><sphereGeometry args={[0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={COLOR_PALO.flor} /></mesh>
    </group>
  );
}

/** Franja de suelo de la zona, un poco más alta que la hierba, con el color del paisaje. */
function Suelo({ z, d0, d1, color, alto = 0.05 }: { z: number; d0: number; d1: number; color: string; alto?: number }) {
  const geo = useMemo(() => {
    const K = 32, pts: THREE.Vector2[] = [];
    const a = (u: number, d: number) => { const p = sitio(z, u, d); return new THREE.Vector2(p.x, -p.z); };
    for (let k = 0; k <= K; k++) pts.push(a(k / K, d1));
    for (let k = K; k >= 0; k--) pts.push(a(k / K, d0));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: alto, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); return g;
  }, [z, d0, d1, alto]);
  return <mesh geometry={geo} position={[0, PISO - 0.01, 0]} receiveShadow><meshStandardMaterial color={color} roughness={0.95} bumpMap={granoPapel()} bumpScale={1.2} /></mesh>;
}

export function Paisaje() {
  const P = (z: number, u: number, d: number) => sitio(z, u, d);
  return (
    <group>
      {/* Norte · playa y sol */}
      <Suelo z={0} d0={0.1} d1={2.2} color="#D9C38A" />
      {[[0.1, 1.15, 1.9], [0.45, 1.5, 2.1], [0.85, 1.2, 1.8]].map(([u, d, h], i) => { const s = P(0, u, d); return <Palmera key={i} x={s.x} z={s.z} h={h} giro={s.yaw + i} />; })}
      {[0.28, 0.68].map((u, i) => { const s = P(0, u, 1.35); return <Sombrilla key={i} x={s.x} z={s.z} giro={i * 2} />; })}
      {[[0.15, 0.7], [0.38, 0.55], [0.58, 0.8], [0.78, 0.6], [0.95, 0.75]].map(([u, d], i) => { const s = P(0, u, d); return <Concha key={i} x={s.x} z={s.z} s={0.8 + azar(i) * 0.6} />; })}

      {/* Este · muelle y olas */}
      <Suelo z={1} d0={0.1} d1={1.0} color="#9DB88C" />
      {(() => { const s = P(1, 0.35, 0.8); return <Muelle x={s.x} z={s.z} yaw={s.yaw} />; })()}
      {(() => { const s = P(1, 0.7, 3.6); return <Barquito x={s.x} z={s.z} yaw={s.yaw + 1.3} />; })()}
      {(() => { const s = P(1, 0.12, 3.0); return <Boya x={s.x} z={s.z} />; })()}
      {(() => { const s = P(1, 0.95, 2.4); return <Boya x={s.x} z={s.z} />; })()}

      {/* Sur · montes con nieve */}
      <Suelo z={2} d0={0.1} d1={1.6} color="#8FB39A" />
      {[[0.15, 1.2, 1.9, 0.75], [0.55, 1.3, 2.4, 0.95], [0.88, 1.15, 1.6, 0.65]].map(([u, d, h, r], i) => { const s = P(2, u, d); return <Pico key={i} x={s.x} z={s.z} h={h} r={r} />; })}
      {[[0.33, 0.95], [0.72, 0.9], [0.42, 1.55], [0.98, 0.6]].map(([u, d], i) => { const s = P(2, u, d); return <Pino key={i} x={s.x} z={s.z} h={0.75 + azar(i + 3) * 0.3} />; })}
      {(() => { const s = P(2, 0.05, 0.75); return <Muneco x={s.x} z={s.z} />; })()}

      {/* Oeste · jardín de flores */}
      <Suelo z={3} d0={0.1} d1={2.0} color="#6B9E6F" />
      {(() => { const s = P(3, 0.5, 1.5); return <Arbol x={s.x} z={s.z} c="#D9879D" />; })()}
      {(() => { const s = P(3, 0.12, 1.4); return <Arbol x={s.x} z={s.z} c="#6FAE7B" />; })()}
      {Array.from({ length: 22 }, (_, i) => { const u = 0.04 + (i / 22) * 0.92 + azar(i) * 0.03; const d = 0.5 + azar(i + 9) * 1.2; const s = P(3, u, d); const c = [COLOR_PALO.flor, '#D9879D', COLOR_PALO.sol, '#F1E7CF', '#9A85C9'][i % 5]; return <Flor key={i} x={s.x} z={s.z} c={c} h={0.28 + azar(i + 4) * 0.2} />; })}
      {[0.3, 0.8].map((u, i) => { const s = P(3, u, 0.55); return <Hongo key={i} x={s.x} z={s.z} />; })}
    </group>
  );
}
