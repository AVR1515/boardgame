// Escena 3D completa: mar, isla, tablero, rosa, fichas, luces y cámara.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Tablero } from './Tablero.tsx';
import { Rosa, Zonas } from './Rosa.tsx';
import { Fichas } from './Fichas.tsx';
import { Huellas } from './Huellas.tsx';
import { Paisaje } from './Paisaje.tsx';
import { Efectos } from './Efectos.tsx';
import { Camara } from './Camara.tsx';
import { avanzar } from '../director/tiempo.ts';
import { MENTA } from './colores.ts';

function Reloj() {
  useFrame((_, dt) => avanzar(dt));
  return null;
}

/** Mar tranquilo: plano grande con ondas suaves que se expanden alrededor de la isla. */
function Mar() {
  const anillos = useRef<THREE.Mesh[]>([]);
  useFrame((s) => {
    anillos.current.forEach((m, i) => {
      const u = ((s.clock.elapsedTime * 0.07 + i / 3) % 1);
      m.scale.setScalar(1 + u * 0.55);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(u * Math.PI);
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><circleGeometry args={[900, 48]} /><meshStandardMaterial color="#58B6D2" roughness={0.35} /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { if (m) anillos.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
          <ringGeometry args={[15.2, 15.6, 96]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

import type { Calidad } from '../ajustes.ts';

/** Cuenta los cuadros por segundo; si van muy lentos durante un rato seguido, avisa para bajar la calidad. */
function Medidor({ activo, alLento }: { activo: boolean; alLento: () => void }) {
  const m = useRef({ t: 0, n: 0, malos: 0, calentar: 4 });
  useFrame((_, dt) => {
    const r = m.current;
    if (!activo || document.visibilityState !== 'visible' || dt > 0.5) { r.t = 0; r.n = 0; return; }
    r.t += dt; r.n++;
    if (r.t < 3) return;
    const fps = r.n / r.t;
    r.t = 0; r.n = 0;
    if (r.calentar > 0) { r.calentar -= 3; return; } // los primeros segundos incluyen la carga de piezas
    r.malos = fps < 28 ? r.malos + 1 : 0;
    if (r.malos >= 2) { r.malos = 0; r.calentar = 6; alLento(); }
  });
  return null;
}

export function Escena({ np, viajeros, calidad = 'alta', medir = false, alLento }: { np: number; viajeros?: number[]; calidad?: Calidad; medir?: boolean; alLento?: () => void }) {
  useEffect(() => { document.body.style.background = MENTA; }, []);
  return (
    <Canvas
      shadows={calidad === 'baja' ? false : 'soft'}
      flat
      dpr={calidad === 'baja' ? [1, 1] : calidad === 'media' ? [1, 1.5] : [1, 2]}
      camera={{ fov: 38, position: [0, 34, 40], near: 0.5, far: 900 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <color attach="background" args={[MENTA]} />
      <fog attach="fog" args={[MENTA, 110, 420]} />
      <hemisphereLight args={['#D8F0FF', '#F3E2AE', 1.35]} />
      <directionalLight
        position={[-14, 26, 16]}
        intensity={2.3}
        color="#FFE3B3"
        castShadow
        shadow-mapSize={calidad === 'alta' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18}
        shadow-camera-near={5} shadow-camera-far={80}
        shadow-bias={-0.0004} shadow-normalBias={0.03}
      />
      <Reloj />
      {alLento && <Medidor activo={medir} alLento={alLento} />}
      <Mar />
      <Tablero />
      <Rosa />
      <Zonas />
      <Paisaje />
      <Efectos />
      <Huellas />
      <Fichas np={np} viajeros={viajeros} />
      <Camara />
    </Canvas>
  );
}
