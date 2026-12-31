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

export function Escena({ np, viajeros, calidad = 'alta' }: { np: number; viajeros?: number[]; calidad?: Calidad }) {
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
