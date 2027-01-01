// Escena 3D completa: mar, isla, tablero, rosa, fichas, luces y cámara.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { matMesa } from './materiales.ts';
import { Tablero } from './Tablero.tsx';
import { Rosa, Zonas } from './Rosa.tsx';
import { Fichas } from './Fichas.tsx';
import { Huellas } from './Huellas.tsx';
import { Paisaje } from './Paisaje.tsx';
import { Efectos } from './Efectos.tsx';
import { Camara } from './Camara.tsx';
import { avanzar } from '../director/tiempo.ts';
import { MENTA } from './colores.ts';
import type { Calidad } from '../ajustes.ts';

function Reloj() {
  useFrame((_, dt) => avanzar(dt));
  return null;
}

/** La mesa de madera sobre la que descansa el tablero. */
function MesaMadera() {
  const mat = useMemo(() => matMesa(), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat}><planeGeometry args={[260, 260]} /></mesh>
  );
}

/** Reflejos suaves de una habitación (sin descargar nada): da brillo creíble al latón y al barniz. */
function Ambiente() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env; scene.environmentIntensity = 0.55;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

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
      dpr={calidad === 'baja' ? [1, 1] : calidad === 'media' ? [1, 1.5] : [1, 2]}
      camera={{ fov: 38, position: [0, 34, 40], near: 0.5, far: 900 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <color attach="background" args={[MENTA]} />
      <fog attach="fog" args={[MENTA, 90, 230]} />
      <hemisphereLight args={['#FFF1DA', '#6B4A2B', 0.55]} />
      <Ambiente />
      <directionalLight
        position={[-14, 26, 16]}
        intensity={2.6}
        color="#FFE2B0"
        castShadow
        shadow-mapSize={calidad === 'alta' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24}
        shadow-camera-near={5} shadow-camera-far={80}
        shadow-bias={-0.0004} shadow-normalBias={0.03}
      />
      <Reloj />
      {alLento && <Medidor activo={medir} alLento={alLento} />}
      <MesaMadera />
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
