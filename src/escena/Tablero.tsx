// El tablero: isla en miniatura con dos anillos de casillas biseladas (vuelta 1 afuera, vuelta 2 adentro, un escalón más alto),
// una rampa que sube de uno al otro, arcos con letrero, puertas entre zonas, la tarima de la meta y un objeto por cada casilla de acción.
import { useMemo } from 'react';
import * as THREE from 'three';
import { CASILLAS, CASILLAS_INT, N, N_INT } from '../motor/index.ts';
import type { TipoCasilla } from '../motor/index.ts';
import { ANCHO_RUTA, EXT, INT, NIVEL_INT, PUERTAS_EXT, PUERTAS_INT, TARIMA, TARIMA_RADIO, type Anillo } from './geometria.ts';
import { COLOR_CASILLA, CENTRO, PAPEL, ROBLE, TINTA } from './colores.ts';
import { texturaCasilla, texturaLetrero, texturaSalida } from './texturas.ts';
import { granoPapel, matCanto, matImpreso, matLaton, matMadera, matMarco } from './materiales.ts';

export const ALTO_BASE = 0.45; // altura de la isla
export const ALTO_CASILLA = 0.3;
// El bisel añade 0.05 por encima y por debajo de la casilla.
export const Y_SUPERIOR = ALTO_BASE + ALTO_CASILLA + 0.05; // dónde pisan los personajes en el anillo exterior
export const Y_CENTRO = 0.7; // suelo del centro de la isla

const GAP = 0.045;

function formaCasilla(a: Anillo, i: number): THREE.Shape {
  const s0 = a.sInicio(i) + GAP, s1 = a.sInicio(i + 1) - GAP, h = ANCHO_RUTA / 2 - GAP;
  const K = 6, pts: THREE.Vector2[] = [];
  for (let k = 0; k <= K; k++) { const p = a.puntoEn(s0 + ((s1 - s0) * k) / K); pts.push(new THREE.Vector2(p.x + p.nx * h, -(p.z + p.nz * h))); }
  for (let k = K; k >= 0; k--) { const p = a.puntoEn(s0 + ((s1 - s0) * k) / K); pts.push(new THREE.Vector2(p.x - p.nx * h, -(p.z - p.nz * h))); }
  return new THREE.Shape(pts);
}

function extruir(shape: THREE.Shape, alto: number, bisel: number): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth: alto, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function puntosContorno(a: Anillo, d: number, n = 192): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k < n; k++) { const p = a.puntoEn((k / n) * a.largo); pts.push(new THREE.Vector2(p.x + p.nx * d, -(p.z + p.nz * d))); }
  return pts;
}
const contorno = (a: Anillo, d: number): THREE.Shape => new THREE.Shape(puntosContorno(a, d));

/** Anillo de terreno (con hueco) para la terraza interior. */
function terraza(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape(puntosContorno(INT, ANCHO_RUTA / 2 + 1.4));
  s.holes.push(new THREE.Path(puntosContorno(INT, -ANCHO_RUTA / 2 + 0.0).reverse()));
  return extruir(s, NIVEL_INT, 0.08);
}

function Puerta({ anillo, casilla, escala }: { anillo: Anillo; casilla: number; escala: number }) {
  const p = anillo.puntoEn(anillo.sInicio(casilla));
  const mitad = ANCHO_RUTA / 2 + 0.22;
  const madera = useMemo(() => matMadera(ROBLE, 1, [0.2, 1]), []);
  const laton = useMemo(() => matLaton(), []);
  return (
    // El eje X local de la puerta apunta hacia afuera de la isla, así que la barra cruza la ruta.
    <group position={[p.x, Y_SUPERIOR + anillo.nivel, p.z]} rotation={[0, Math.atan2(-p.nz, p.nx), 0]} scale={escala}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * mitad, 0.7, 0]} castShadow material={madera}><cylinderGeometry args={[0.13, 0.16, 1.4, 16]} /></mesh>
      ))}
      <mesh position={[0, 1.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={madera}><capsuleGeometry args={[0.13, mitad * 2, 6, 16]} /></mesh>
      {[-1, 1].map((s) => (<mesh key={'b' + s} position={[s * mitad, 1.46, 0]} castShadow material={laton}><sphereGeometry args={[0.19, 20, 14]} /></mesh>))}
      {[-1, 1].map((s) => (<mesh key={'a' + s} position={[s * mitad, 0.12, 0]} material={laton}><cylinderGeometry args={[0.2, 0.2, 0.08, 20]} /></mesh>))}
    </group>
  );
}

/** Arco con letrero que cruza una ruta: sirve para «Salida» y «Vuelta 2». Mira hacia afuera de la isla. */
function Arco({ x, z, y, yaw, ancho, texto, fondo }: { x: number; z: number; y: number; yaw: number; ancho: number; texto: string; fondo: string }) {
  const madera = useMemo(() => matMadera(ROBLE, 1, [0.2, 1]), []);
  const laton = useMemo(() => matLaton(), []);
  const tex = useMemo(() => texturaLetrero(texto, fondo), [texto, fondo]);
  const mitad = ancho / 2 + 0.16;
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * mitad, 0, 0]}>
          <mesh position={[0, 0.95, 0]} castShadow material={madera}><cylinderGeometry args={[0.11, 0.14, 1.9, 12]} /></mesh>
          <mesh position={[0, 1.95, 0]} castShadow material={laton}><sphereGeometry args={[0.15, 16, 12]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.78, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={madera}><capsuleGeometry args={[0.09, mitad * 2, 4, 12]} /></mesh>
      {/* Letrero con texto legible por los dos lados. */}
      {[0, Math.PI].map((giro) => (
        <mesh key={giro} position={[0, 2.38, giro ? -0.02 : 0.02]} rotation={[0, giro, 0]} castShadow>
          <planeGeometry args={[2.4, 0.75]} /><meshStandardMaterial map={tex} roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (<mesh key={'c' + s} position={[s * 0.9, 1.98, 0]} material={laton}><cylinderGeometry args={[0.02, 0.02, 0.4, 6]} /></mesh>))}
    </group>
  );
}

/** Rampa de madera de la última casilla de afuera a la primera de adentro. */
function Rampa() {
  const datos = useMemo(() => {
    const a = EXT.centro(N - 1), b = INT.centro(0);
    const h = ANCHO_RUTA / 2 - 0.05;
    const A = new THREE.Vector3(a.x - a.nx * h, Y_SUPERIOR, a.z - a.nz * h);
    const B = new THREE.Vector3(b.x + b.nx * h, Y_SUPERIOR + NIVEL_INT, b.z + b.nz * h);
    const d = B.clone().sub(A);
    const plano = Math.hypot(d.x, d.z);
    return { mid: A.clone().add(B).multiplyScalar(0.5), yaw: Math.atan2(d.x, d.z), pitch: -Math.atan2(d.y, plano), largo: Math.hypot(plano, d.y) + 0.12, A, a };
  }, []);
  const madera = useMemo(() => matMadera(ROBLE, 1, [0.4, 1]), []);
  const laton = useMemo(() => matLaton(), []);
  return (
    <>
      <group position={[datos.mid.x, datos.mid.y - 0.07, datos.mid.z]} rotation={new THREE.Euler(datos.pitch, datos.yaw, 0, 'YXZ')}>
        <mesh castShadow receiveShadow material={madera}><boxGeometry args={[1.6, 0.14, datos.largo]} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.85, 0.12, 0]} castShadow material={laton}><boxGeometry args={[0.07, 0.2, datos.largo]} /></mesh>
        ))}
        {Array.from({ length: 5 }, (_, k) => (
          <mesh key={k} position={[0, 0.075, (k - 2) * (datos.largo / 5.4)]}><boxGeometry args={[1.55, 0.012, 0.05]} /><meshStandardMaterial color="#5A3A1C" roughness={0.9} /></mesh>
        ))}
      </group>
      <Arco x={datos.A.x + (datos.mid.x - datos.A.x) * 0.2} z={datos.A.z + (datos.mid.z - datos.A.z) * 0.2} y={Y_SUPERIOR - 0.02} yaw={datos.yaw + Math.PI} ancho={1.6} texto="VUELTA 2" fondo="#3A4666" />
    </>
  );
}

/** Tarima de la meta, junto a la rosa. */
function Tarima() {
  const laton = useMemo(() => matLaton(), []);
  const madera = useMemo(() => matMadera(ROBLE, 1, [1, 1]), []);
  const tex = useMemo(() => texturaSalida(), []);
  const bandera = useMemo(() => texturaLetrero('META', '#B8323E'), []);
  const y0 = 0.74, y1 = Y_SUPERIOR + NIVEL_INT - 0.02;
  const adentro = Math.atan2(-TARIMA.nx, -TARIMA.nz);
  return (
    <group position={[TARIMA.x, 0, TARIMA.z]}>
      <mesh position={[0, (y0 + y1) / 2, 0]} castShadow receiveShadow material={madera}><cylinderGeometry args={[TARIMA_RADIO + 0.05, TARIMA_RADIO + 0.2, y1 - y0, 40]} /></mesh>
      <mesh position={[0, y1 + 0.005, 0]} receiveShadow rotation={[0, 0, 0]}>
        <cylinderGeometry args={[TARIMA_RADIO, TARIMA_RADIO, 0.03, 40]} /><meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
      <mesh position={[0, y1 + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={laton}><torusGeometry args={[TARIMA_RADIO, 0.05, 8, 48]} /></mesh>
      <group position={[-TARIMA.nx * 0.95, y1, -TARIMA.nz * 0.95]} rotation={[0, adentro, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow material={laton}><cylinderGeometry args={[0.035, 0.045, 2.4, 8]} /></mesh>
        <mesh position={[0, 2.44, 0]} castShadow material={laton}><sphereGeometry args={[0.09, 12, 10]} /></mesh>
        <mesh position={[0.55, 2.0, 0]} castShadow><planeGeometry args={[1.05, 0.33]} /><meshStandardMaterial map={bandera} side={THREE.DoubleSide} roughness={0.7} /></mesh>
      </group>
    </group>
  );
}

const estrella = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.16 : 0.38; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  return s;
})();

const M = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => ({ color, roughness: 0.55, ...extra });

/** Un objeto pequeño junto a cada casilla de acción, para que se reconozca de un vistazo. */
function Objeto({ anillo, casilla, tipo, escala }: { anillo: Anillo; casilla: number; tipo: TipoCasilla; escala: number }) {
  const p = anillo.puntoEn(anillo.sCentro(casilla));
  const lado = ANCHO_RUTA / 2 - 0.05;
  const x = p.x + p.nx * lado, z = p.z + p.nz * lado;
  const yaw = Math.atan2(p.tx, p.tz);
  return (
    <group position={[x, Y_SUPERIOR + anillo.nivel, z]} rotation={[0, yaw, 0]} scale={escala}>
      {tipo === 'adivina' && (<>
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.28, 0.34, 0.24, 16]} /><meshStandardMaterial color="#C9A24A" metalness={0.95} roughness={0.3} /></mesh>
        <mesh position={[0, 0.58, 0]} castShadow><sphereGeometry args={[0.36, 32, 20]} /><meshPhysicalMaterial color="#7C6BD6" roughness={0.05} clearcoat={1} clearcoatRoughness={0.05} metalness={0.1} emissive="#3B2A8C" emissiveIntensity={0.3} /></mesh>
      </>)}
      {tipo === 'duelo' && (<>
        {[-1, 1].map((s) => (<mesh key={s} position={[s * 0.2, 0.5, 0]} rotation={[0, 0, -s * 0.28]} castShadow><boxGeometry args={[0.46, 0.7, 0.05]} /><meshStandardMaterial color={s < 0 ? '#fff' : '#FFC42E'} roughness={0.5} /></mesh>))}
      </>)}
      {tipo === 'atajo' && (<>
        {[-0.18, 0.18].map((o) => (<mesh key={o} position={[o, 0.55, 0]} rotation={[0, 0, -Math.PI / 4]} castShadow><boxGeometry args={[0.42, 0.1, 0.1]} /><meshStandardMaterial color="#fff" roughness={0.4} /></mesh>))}
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.1, 0.12, 0.24, 8]} /><meshStandardMaterial color={TINTA} roughness={0.5} /></mesh>
      </>)}
      {tipo === 'brisa' && (<>
        <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.025, 0.03, 1.0, 6]} /><meshStandardMaterial {...M('#fff')} /></mesh>
        <mesh position={[0.26, 0.88, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.13, 0.5, 3]} /><meshStandardMaterial {...M('#5FB7B0')} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0.26, 0.58, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.1, 0.4, 3]} /><meshStandardMaterial {...M('#fff')} side={THREE.DoubleSide} /></mesh>
      </>)}
      {tipo === 'fuente' && (<>
        <mesh position={[0, 0.1, 0]} castShadow><cylinderGeometry args={[0.36, 0.4, 0.2, 20]} /><meshStandardMaterial {...M('#EFE3C6')} /></mesh>
        <mesh position={[0, 0.21, 0]}><cylinderGeometry args={[0.31, 0.31, 0.03, 20]} /><meshStandardMaterial {...M('#7FB8E6', { roughness: 0.1, metalness: 0.2 })} /></mesh>
        <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.05, 0.07, 0.4, 8]} /><meshStandardMaterial {...M('#EFE3C6')} /></mesh>
        <mesh position={[0, 0.68, 0]} castShadow><sphereGeometry args={[0.13, 14, 10]} /><meshStandardMaterial {...M('#9CCBF0', { roughness: 0.1 })} /></mesh>
      </>)}
      {tipo === 'mercado' && (<>
        <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.8, 0.4, 0.42]} /><meshStandardMaterial {...M('#B9854E')} /></mesh>
        {[-0.3, 0, 0.3].map((o, k) => <mesh key={o} position={[o, 0.5, 0]} castShadow><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial {...M(['#D9782A', '#B8323E', '#E3A72B'][k])} /></mesh>)}
        <mesh position={[0, 0.92, 0]} rotation={[0.18, 0, 0]} castShadow><boxGeometry args={[0.95, 0.05, 0.6]} /><meshStandardMaterial {...M('#E08A3C')} /></mesh>
        {[-0.36, 0.36].map((o) => <mesh key={o} position={[o, 0.5, -0.2]}><cylinderGeometry args={[0.02, 0.02, 0.85, 6]} /><meshStandardMaterial {...M('#8A5A2B')} /></mesh>)}
      </>)}
      {tipo === 'faro' && (<>
        <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.13, 0.22, 1.0, 14]} /><meshStandardMaterial {...M('#fff')} /></mesh>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.165, 0.185, 0.18, 14]} /><meshStandardMaterial {...M('#B8323E')} /></mesh>
        <mesh position={[0, 1.08, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.16, 12]} /><meshStandardMaterial {...M('#F2D16B', { emissive: '#F2D16B', emissiveIntensity: 0.6 })} /></mesh>
        <mesh position={[0, 1.24, 0]} castShadow><coneGeometry args={[0.19, 0.2, 12]} /><meshStandardMaterial {...M('#B8323E')} /></mesh>
      </>)}
      {tipo === 'tormenta' && (<>
        {[[-0.2, 0.85, 0, 0.24], [0.05, 0.95, 0.02, 0.3], [0.3, 0.84, 0, 0.22]].map(([a, b, c, r], k) => <mesh key={k} position={[a, b, c]} castShadow><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial {...M('#6B5B8F')} /></mesh>)}
        <mesh position={[0.05, 0.42, 0.05]} rotation={[0, 0, 0.35]} castShadow><boxGeometry args={[0.1, 0.5, 0.06]} /><meshStandardMaterial {...M('#FFD23F', { emissive: '#FFD23F', emissiveIntensity: 0.7 })} /></mesh>
      </>)}
      {tipo === 'niebla' && (<>
        {[[-0.2, 0.5, 0, 0.26], [0.08, 0.6, 0.02, 0.32], [0.32, 0.48, 0, 0.24], [0.05, 0.35, 0.05, 0.22]].map(([a, b, c, r], k) => <mesh key={k} position={[a, b, c]}><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial {...M('#D5DBE0', { transparent: true, opacity: 0.85 })} /></mesh>)}
      </>)}
      {tipo === 'peaje' && (<>
        {[-0.38, 0.38].map((o) => <mesh key={o} position={[o, 0.32, 0]} castShadow><boxGeometry args={[0.1, 0.64, 0.1]} /><meshStandardMaterial {...M('#8A6A4A')} /></mesh>)}
        {[-0.24, -0.08, 0.08, 0.24].map((o, k) => <mesh key={o} position={[o, 0.58, 0]} castShadow><boxGeometry args={[0.14, 0.1, 0.07]} /><meshStandardMaterial {...M(k % 2 ? '#fff' : '#B8323E')} /></mesh>)}
      </>)}
      {tipo === 'suerte' && (<>
        <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.03, 0.04, 0.6, 6]} /><meshStandardMaterial {...M('#C9A24A', { metalness: 0.8 })} /></mesh>
        <mesh position={[0, 0.85, 0]} castShadow><extrudeGeometry args={[estrella, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }]} /><meshStandardMaterial {...M('#FFC42E', { metalness: 0.5, emissive: '#FFC42E', emissiveIntensity: 0.25 })} /></mesh>
      </>)}
    </group>
  );
}

/** Un material de cartón impreso por cada color de casilla (se reutiliza entre casillas del mismo color). */
function tinta(m: Map<string, THREE.MeshStandardMaterial>, color: string): THREE.MeshStandardMaterial {
  let x = m.get(color); if (!x) { x = matImpreso(color, 0.8); m.set(color, x); } return x;
}

const CON_OBJETO = new Set<TipoCasilla>(['atajo', 'duelo', 'adivina', 'brisa', 'fuente', 'mercado', 'faro', 'tormenta', 'niebla', 'peaje', 'suerte']);

interface DatoCasilla { clave: string; anillo: Anillo; i: number; t: TipoCasilla; geo: THREE.ExtrudeGeometry; yaw: number; x: number; z: number; tex: THREE.CanvasTexture | null }

export function Tablero() {
  const datos = useMemo(() => {
    const hacer = (a: Anillo, tipos: TipoCasilla[], pref: string): DatoCasilla[] => tipos.map((t, i) => {
      const p = a.puntoEn(a.sCentro(i));
      const tex = t === 'salida' ? texturaSalida() : t === 'sol' || t === 'mar' || t === 'monte' || t === 'flor' || CON_OBJETO.has(t) ? texturaCasilla(t) : null;
      return { clave: pref + i, anillo: a, i, t, geo: extruir(formaCasilla(a, i), ALTO_CASILLA, 0.05), yaw: Math.atan2(p.tx, p.tz), x: p.x, z: p.z, tex };
    });
    const casillas = [...hacer(EXT, CASILLAS, 'e'), ...hacer(INT, CASILLAS_INT, 'i')];
    const isla = extruir(contorno(EXT, ANCHO_RUTA / 2 + 1.5), ALTO_BASE, 0.18);
    const playa = extruir(contorno(EXT, ANCHO_RUTA / 2 + 2.15), 0.2, 0.2);
    const terr = terraza();
    const interior = extruir(contorno(INT, -ANCHO_RUTA / 2 - 0.08), Y_CENTRO - 0.08, 0.08);
    const mats = { tablero: matImpreso('#7E9F6E'), marco: matMarco(), centro: matImpreso(PAPEL), canto: matCanto(), terraza: matImpreso('#8FAE7C'), tiles: new Map<string, THREE.MeshStandardMaterial>() };
    return { casillas, isla, playa, terr, interior, mats };
  }, []);
  const salida = EXT.puntoEn(EXT.sCentro(0));

  return (
    <group>
      <mesh geometry={datos.playa} receiveShadow castShadow material={datos.mats.marco} />
      <mesh geometry={datos.isla} receiveShadow castShadow position={[0, 0.02, 0]} material={[datos.mats.tablero, datos.mats.canto]} />
      <mesh geometry={datos.terr} receiveShadow castShadow position={[0, 0.55, 0]} material={[datos.mats.terraza, datos.mats.canto]} />
      <mesh geometry={datos.interior} receiveShadow material={[datos.mats.centro, datos.mats.canto]} />
      {datos.casillas.map((c) => (
        <group key={c.clave}>
          <mesh geometry={c.geo} position={[0, ALTO_BASE + c.anillo.nivel, 0]} receiveShadow castShadow material={[tinta(datos.mats.tiles, COLOR_CASILLA(c.t)), datos.mats.canto]} />
          {c.tex && (
            <mesh position={[c.x, Y_SUPERIOR + c.anillo.nivel + 0.03, c.z]} rotation={[-Math.PI / 2, 0, -c.yaw + Math.PI]} renderOrder={1}>
              <planeGeometry args={[c.t === 'salida' ? ANCHO_RUTA - 0.2 : 1.75, c.t === 'salida' ? c.anillo.largoCasilla - 0.2 : 1.75]} />
              <meshStandardMaterial map={c.tex} transparent roughness={0.8} bumpMap={granoPapel()} bumpScale={0.25} polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          )}
        </group>
      ))}
      {PUERTAS_EXT.map((c) => <Puerta key={'pe' + c} anillo={EXT} casilla={c} escala={1} />)}
      {PUERTAS_INT.map((c) => <Puerta key={'pi' + c} anillo={INT} casilla={c} escala={0.8} />)}
      {datos.casillas.filter((c) => CON_OBJETO.has(c.t)).map((c) => <Objeto key={c.clave} anillo={c.anillo} casilla={c.i} tipo={c.t} escala={c.anillo === INT ? 0.85 : 1} />)}
      <Arco x={salida.x} z={salida.z} y={Y_SUPERIOR - 0.02} yaw={Math.atan2(salida.tx, salida.tz) + Math.PI / 2} ancho={ANCHO_RUTA} texto="SALIDA" fondo="#2A1D15" />
      <Rampa />
      <Tarima />
    </group>
  );
}
