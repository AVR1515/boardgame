// Galería de viajeros (?viajeros): para revisar siluetas y emociones. Con ?solo=id muestra uno solo sobre fondo transparente.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { VIAJEROS } from '../escena/viajeros/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
import type { Emocion } from '../escena/viajero.ts';

const q = new URLSearchParams(location.search);
const solo = q.get('solo');
const emo = (q.get('emo') as Emocion | null) ?? 'espera';

function Fila() {
  const raiz = useRef<THREE.Group>(null);
  const lista = useRef<ReturnType<(typeof VIAJEROS)[number]['crear']>[]>([]);
  useEffect(() => {
    const r = raiz.current!;
    const items = VIAJEROS.map((v, i) => ({ v, i })).filter(({ v }) => !solo || v.id === solo);
    lista.current = items.map(({ v, i }, k) => {
      const x = v.crear(COLOR_JUGADOR[solo ? (i === 0 ? 0 : i) : i]);
      x.grupo.position.x = solo ? 0 : (k - (items.length - 1) / 2) * 1.9;
      x.grupo.rotation.y = solo ? -0.3 : -0.25;
      r.add(x.grupo); return x;
    });
    if (emo !== 'espera') lista.current.forEach((x) => x.emocion(emo, 999));
    return () => lista.current.forEach((x) => { r.remove(x.grupo); x.liberar(); });
  }, []);
  useFrame((s) => lista.current.forEach((x, i) => x.actualizar(0.016, s.clock.elapsedTime + i)));
  return <group ref={raiz} />;
}

export function Galeria() {
  return (
    <Canvas flat shadows camera={{ fov: solo ? 36 : 34, position: solo ? [0.5, 1.25, 4.0] : [0, 1.7, 6.4] }} gl={{ alpha: !!solo, preserveDrawingBuffer: true }} onCreated={({ camera }) => camera.lookAt(0, solo ? 0.42 : 0.6, 0)} style={{ position: 'fixed', inset: 0 }}>
      {!solo && <color attach="background" args={['#BFE6E0']} />}
      <hemisphereLight args={['#D8F0FF', '#F3E2AE', 1.4]} />
      <directionalLight position={[-4, 8, 6]} intensity={2.2} color="#FFE3B3" castShadow />
      <Fila />
      {!solo && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 20]} /><meshStandardMaterial color="#E4F5F1" /></mesh>}
    </Canvas>
  );
}
