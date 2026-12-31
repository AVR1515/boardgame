// El tablero: isla en miniatura con la ruta de 32 casillas biseladas, cuatro puertas y objetos especiales.
import { useMemo } from 'react';
import * as THREE from 'three';
import { CASILLAS } from '../motor/index.ts';
import { ANCHO_RUTA, LARGO_CASILLA, NUM_CASILLAS, PUERTAS, puntoEn, sCentroCasilla, sInicioCasilla } from './geometria.ts';
import { CENTRO, COLOR_CASILLA, TINTA } from './colores.ts';
import { texturaCasilla, texturaSalida } from './texturas.ts';

export const ALTO_BASE = 0.45; // altura de la isla
export const ALTO_CASILLA = 0.3;
// El bisel añade 0.05 por encima y por debajo de la casilla.
export const Y_SUPERIOR = ALTO_BASE + ALTO_CASILLA + 0.05; // dónde pisan los personajes
export const Y_CENTRO = 0.7; // suelo del centro de la isla

const GAP = 0.045;

function formaCasilla(i: number): THREE.Shape {
  const s0 = sInicioCasilla(i) + GAP, s1 = sInicioCasilla(i + 1) - GAP, h = ANCHO_RUTA / 2 - GAP;
  const K = 6, pts: THREE.Vector2[] = [];
  for (let k = 0; k <= K; k++) { const p = puntoEn(s0 + ((s1 - s0) * k) / K); pts.push(new THREE.Vector2(p.x + p.nx * h, -(p.z + p.nz * h))); }
  for (let k = K; k >= 0; k--) { const p = puntoEn(s0 + ((s1 - s0) * k) / K); pts.push(new THREE.Vector2(p.x - p.nx * h, -(p.z - p.nz * h))); }
  return new THREE.Shape(pts);
}

function extruir(shape: THREE.Shape, alto: number, bisel: number): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth: alto, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function contornoDesplazado(d: number, n = 192): THREE.Shape {
  const pts: THREE.Vector2[] = [];
  const L = NUM_CASILLAS * LARGO_CASILLA;
  for (let k = 0; k < n; k++) { const p = puntoEn((k / n) * L); pts.push(new THREE.Vector2(p.x + p.nx * d, -(p.z + p.nz * d))); }
  return new THREE.Shape(pts);
}

function Puerta({ casilla }: { casilla: number }) {
  const p = puntoEn(sInicioCasilla(casilla));
  const mitad = ANCHO_RUTA / 2 + 0.22;
  return (
    // El eje X local de la puerta apunta hacia afuera de la isla, así que la barra cruza la ruta.
    <group position={[p.x, Y_SUPERIOR, p.z]} rotation={[0, Math.atan2(-p.nz, p.nx), 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * mitad, 0.7, 0]} castShadow><cylinderGeometry args={[0.13, 0.16, 1.4, 12]} /><meshStandardMaterial color="#fff" roughness={0.4} /></mesh>
      ))}
      <mesh position={[0, 1.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.13, mitad * 2, 6, 12]} /><meshStandardMaterial color="#fff" roughness={0.4} /></mesh>
      {[-1, 1].map((s) => (<mesh key={'b' + s} position={[s * mitad, 1.42, 0]} castShadow><sphereGeometry args={[0.2, 14, 10]} /><meshStandardMaterial color={TINTA} roughness={0.4} /></mesh>))}
    </group>
  );
}

function Objeto({ casilla, tipo }: { casilla: number; tipo: 'atajo' | 'duelo' | 'adivina' }) {
  const p = puntoEn(sCentroCasilla(casilla));
  const lado = ANCHO_RUTA / 2 - 0.05;
  const x = p.x + p.nx * lado, z = p.z + p.nz * lado;
  const yaw = Math.atan2(p.tx, p.tz);
  return (
    <group position={[x, Y_SUPERIOR, z]} rotation={[0, yaw, 0]}>
      {tipo === 'adivina' && (<>
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.28, 0.34, 0.24, 16]} /><meshStandardMaterial color={TINTA} roughness={0.5} /></mesh>
        <mesh position={[0, 0.58, 0]} castShadow><sphereGeometry args={[0.36, 24, 16]} /><meshStandardMaterial color="#9D7BFF" roughness={0.12} metalness={0.1} emissive="#5A35C9" emissiveIntensity={0.35} /></mesh>
      </>)}
      {tipo === 'duelo' && (<>
        {[-1, 1].map((s) => (<mesh key={s} position={[s * 0.2, 0.5, 0]} rotation={[0, 0, -s * 0.28]} castShadow><boxGeometry args={[0.46, 0.7, 0.05]} /><meshStandardMaterial color={s < 0 ? '#fff' : '#FFC42E'} roughness={0.5} /></mesh>))}
      </>)}
      {tipo === 'atajo' && (<>
        {[-0.18, 0.18].map((o) => (<mesh key={o} position={[o, 0.55, 0]} rotation={[0, 0, -Math.PI / 4]} castShadow><boxGeometry args={[0.42, 0.1, 0.1]} /><meshStandardMaterial color="#fff" roughness={0.4} /></mesh>))}
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.1, 0.12, 0.24, 8]} /><meshStandardMaterial color={TINTA} roughness={0.5} /></mesh>
      </>)}
    </group>
  );
}

export function Tablero() {
  const datos = useMemo(() => {
    const casillas = Array.from({ length: NUM_CASILLAS }, (_, i) => {
      const t = CASILLAS[i];
      const p = puntoEn(sCentroCasilla(i));
      return { i, t, geo: extruir(formaCasilla(i), ALTO_CASILLA, 0.05), yaw: Math.atan2(p.tx, p.tz), x: p.x, z: p.z, tex: t === 'salida' ? texturaSalida() : t === 'sol' || t === 'mar' || t === 'monte' || t === 'flor' || t === 'atajo' || t === 'duelo' || t === 'adivina' ? texturaCasilla(t) : null };
    });
    const isla = extruir(contornoDesplazado(ANCHO_RUTA / 2 + 1.5), ALTO_BASE, 0.18);
    const playa = extruir(contornoDesplazado(ANCHO_RUTA / 2 + 2.15), 0.2, 0.2);
    const interior = extruir(contornoDesplazado(-ANCHO_RUTA / 2 + 0.02), Y_CENTRO - 0.08, 0.08);
    return { casillas, isla, playa, interior };
  }, []);

  return (
    <group>
      <mesh geometry={datos.playa} receiveShadow castShadow><meshStandardMaterial color="#F3E2AE" roughness={0.9} /></mesh>
      <mesh geometry={datos.isla} receiveShadow castShadow position={[0, 0.02, 0]}><meshStandardMaterial color="#8FD6A5" roughness={0.85} /></mesh>
      <mesh geometry={datos.interior} receiveShadow><meshStandardMaterial color={CENTRO} roughness={0.7} /></mesh>
      {datos.casillas.map((c) => (
        <group key={c.i}>
          <mesh geometry={c.geo} position={[0, ALTO_BASE, 0]} receiveShadow castShadow>
            <meshStandardMaterial color={COLOR_CASILLA(c.t)} roughness={0.5} />
          </mesh>
          {c.tex && (
            <mesh position={[c.x, Y_SUPERIOR + 0.03, c.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
              <planeGeometry args={[c.t === 'salida' ? ANCHO_RUTA - 0.2 : 1.75, c.t === 'salida' ? LARGO_CASILLA - 0.2 : 1.75]} />
              <meshStandardMaterial map={c.tex} transparent roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          )}
        </group>
      ))}
      {PUERTAS.map((c) => <Puerta key={c} casilla={c} />)}
      {datos.casillas.filter((c) => c.t === 'atajo' || c.t === 'duelo' || c.t === 'adivina').map((c) => <Objeto key={c.i} casilla={c.i} tipo={c.t as 'atajo' | 'duelo' | 'adivina'} />)}
    </group>
  );
}
