// Cámara: muestra el tablero completo, se acerca a la acción y sigue al personaje que salta.
// El jugador puede girarla y acercarla con los dedos o el ratón; mientras lo hace, la cámara automática espera.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import { mundo } from './mundo.ts';
import { reloj } from '../director/tiempo.ts';

type Modo =
  | { t: 'general' }
  | { t: 'seguir'; obj: THREE.Object3D }
  | { t: 'rosa' }
  | { t: 'enfocar'; p: THREE.Vector3; d: number; polar: number };

/** Espacio que tapan los controles: en pantallas bajas la mano va en una columna a la derecha y el HUD arriba. */
function reserva(w: number, h: number): { der: number; arriba: number; corta: boolean } {
  if (h > 540) return { der: 0, arriba: 0, corta: false };
  return { der: Math.min(260, Math.max(190, w * 0.26)), arriba: 90, corta: true };
}

export function Camara() {
  const controles = useRef<OrbitImpl>(null);
  const modo = useRef<Modo>({ t: 'general' });
  const usuario = useRef(false);
  const ultimo = useRef(-99);
  const solto = useRef(false);
  const { camera, size } = useThree();
  const tmp = useRef({ v: new THREE.Vector3(), s: new THREE.Spherical(), des: new THREE.Vector3() });

  // El tablero se sube un poco para dejar sitio a los controles de abajo (más en pantallas verticales).
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const r = reserva(size.width, size.height);
    // Se desplaza la vista para centrar el tablero en el espacio que dejan los controles.
    cam.setViewOffset(size.width, size.height, Math.round(r.der / 2), Math.round(size.height * (size.height >= 700 ? 0.13 : 0.07) + (r.corta ? -r.arriba / 2 - size.height * 0.07 : 0)), size.width, size.height);
    cam.updateProjectionMatrix();
    return () => { cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  }, [camera, size.width, size.height]);

  useEffect(() => {
    mundo.camara = {
      general() { modo.current = { t: 'general' }; },
      seguir(obj) { modo.current = { t: 'seguir', obj }; },
      rosa() { modo.current = { t: 'rosa' }; },
      enfocar(p, d, polar = 0.95) { modo.current = { t: 'enfocar', p: p.clone(), d, polar }; },
    };
    return () => { mundo.camara = null; };
  }, []);

  /** Distancia a la que cabe todo el tablero según la forma de la pantalla. */
  const distanciaGeneral = () => {
    const cam = camera as THREE.PerspectiveCamera;
    const r = reserva(size.width, size.height);
    const aspecto = (size.width - r.der) / size.height;
    const tg = Math.tan((cam.fov * Math.PI) / 360);
    // En pantallas bajas (computadora, tablet horizontal) los controles ocupan buena parte del alto: el tablero debe caber en lo que queda.
    const libre = THREE.MathUtils.clamp((size.height - (r.corta ? r.arriba : 300)) / size.height, 0.5, 1);
    return Math.max(14.8 / (tg * aspecto), 13.2 / (tg * libre)) * 1.04;
  };

  useFrame((state, dt) => {
    const c = controles.current; if (!c) return;
    const ahora = state.clock.elapsedTime;
    if (solto.current) { solto.current = false; ultimo.current = ahora; }
    if (usuario.current || ahora - ultimo.current < 2.0) { return; }
    const m = modo.current;
    const { v, s, des } = tmp.current;
    let dist = 30, polar = 0.9;
    if (m.t === 'general') { des.set(0, 0.4, 0); dist = distanciaGeneral(); polar = 0.74; }
    else if (m.t === 'rosa') { des.set(0, 0.6, 0); dist = distanciaGeneral() * 0.92; polar = 0.7; }
    else if (m.t === 'enfocar') { des.copy(m.p); dist = m.d; polar = m.polar; }
    else {
      m.obj.getWorldPosition(des); des.y += 0.4; dist = 10.5; polar = 0.95; // el ángulo lo elige el jugador
    }
    const vel = reloj.saltar ? 12 : Math.max(reloj.velocidad, 0.0001);
    const k = reloj.reducirMovimiento ? 1 : 1 - Math.exp(-dt * 2.6 * vel);
    v.copy(camera.position).sub(c.target);
    s.setFromVector3(v);
    c.target.lerp(des, m.t === 'seguir' && !reloj.reducirMovimiento ? 1 - Math.exp(-dt * 7 * vel) : k);
    s.radius = THREE.MathUtils.lerp(s.radius, dist, k);
    s.phi = THREE.MathUtils.lerp(s.phi, polar, k);
    s.makeSafe();
    v.setFromSpherical(s);
    camera.position.copy(c.target).add(v);
    camera.lookAt(c.target);
    c.update();
  });

  return (
    <OrbitControls
      ref={controles}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.12}
      minDistance={7}
      maxDistance={120}
      maxPolarAngle={1.38}
      minPolarAngle={0.25}
      onStart={() => { usuario.current = true; }}
      onEnd={() => { usuario.current = false; solto.current = true; }}
    />
  );
}
