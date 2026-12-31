// Materiales físicos hechos con código: papel, cartón, madera y latón. Sin archivos de imagen.
// Cada textura es procedural (ruido y vetas dibujados en canvas) y se guarda para reutilizarla.
import * as THREE from 'three';
import { CARTON, LATON, NOGAL, PAPEL, ROBLE } from './colores.ts';

const cache = new Map<string, THREE.Texture>();
let semilla = 12345;
const rnd = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
function textura(c: HTMLCanvasElement, srgb: boolean, rep?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.repeat.set(rep[0], rep[1]);
  return t;
}
const unica = <T extends THREE.Texture>(k: string, f: () => T): T => { let t = cache.get(k) as T | undefined; if (!t) { t = f(); cache.set(k, t); } return t; };

/** Grano de papel: fibras cortas y motas. Sirve de relieve y de rugosidad. */
export function granoPapel(): THREE.CanvasTexture {
  return unica('grano', () => {
    const [c, x] = lienzo(512, 512);
    x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const g = 90 + rnd() * 100; x.strokeStyle = `rgba(${g},${g},${g},0.35)`; x.lineWidth = 0.5 + rnd();
      const px = rnd() * 512, py = rnd() * 512, a = rnd() * Math.PI, l = 2 + rnd() * 7;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    for (let i = 0; i < 2600; i++) { const g = 60 + rnd() * 140; x.fillStyle = `rgba(${g},${g},${g},0.25)`; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
    return textura(c, false, [3, 3]);
  });
}

/** Papel impreso de color: color base con ligeras manchas y fibras (se usa como `map`). */
export function papelColor(color: string): THREE.CanvasTexture {
  return unica('papel-' + color, () => {
    const [c, x] = lienzo(512, 512);
    x.fillStyle = color; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) { const r = 30 + rnd() * 90; const px = rnd() * 512, py = rnd() * 512; const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); }
    for (let i = 0; i < 3000; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1); }
    return textura(c, true, [2, 2]);
  });
}

/** Madera con vetas largas, nudos y juntas de tablas. `tablas`: número de tablas a lo ancho. */
export function maderaColor(base: string, tablas = 1): { map: THREE.CanvasTexture; relieve: THREE.CanvasTexture } {
  const k = 'madera-' + base + tablas;
  const mapa = unica(k + '-m', () => {
    const [c, x] = lienzo(1024, 1024);
    const [cb, xb] = lienzo(1024, 1024);
    x.fillStyle = base; x.fillRect(0, 0, 1024, 1024); xb.fillStyle = '#808080'; xb.fillRect(0, 0, 1024, 1024);
    const ancho = 1024 / tablas;
    for (let t = 0; t < tablas; t++) {
      const x0 = t * ancho, tono = (rnd() - 0.5) * 0.14;
      x.fillStyle = tono > 0 ? `rgba(255,235,200,${tono})` : `rgba(20,8,0,${-tono})`; x.fillRect(x0, 0, ancho, 1024);
      for (let i = 0; i < 90; i++) {
        const px = x0 + rnd() * ancho, amp = 2 + rnd() * 6, fr = 0.004 + rnd() * 0.01, f0 = rnd() * 6, osc = rnd() > 0.5;
        const oscuro = rnd() > 0.35;
        x.strokeStyle = oscuro ? `rgba(30,12,0,${0.05 + rnd() * 0.16})` : `rgba(255,225,170,${0.04 + rnd() * 0.1})`;
        x.lineWidth = 0.6 + rnd() * 2.4;
        xb.strokeStyle = oscuro ? 'rgba(40,40,40,0.35)' : 'rgba(200,200,200,0.25)'; xb.lineWidth = x.lineWidth;
        for (const ctx of [x, xb]) { ctx.beginPath(); for (let y = 0; y <= 1024; y += 16) { const dx = Math.sin(y * fr + f0) * amp * (osc ? 1 : 0.4); y === 0 ? ctx.moveTo(px + dx, y) : ctx.lineTo(px + dx, y); } ctx.stroke(); }
      }
      // un nudo por tabla, a veces
      if (rnd() > 0.45) {
        const nx = x0 + ancho * (0.25 + rnd() * 0.5), ny = rnd() * 1024;
        for (let r = 22; r > 3; r -= 4) { x.strokeStyle = `rgba(35,15,2,${0.12 + (22 - r) * 0.01})`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(nx, ny, r * 0.6, r * 1.6, 0, 0, 7); x.stroke(); }
        xb.fillStyle = 'rgba(60,60,60,0.5)'; xb.beginPath(); xb.ellipse(nx, ny, 6, 14, 0, 0, 7); xb.fill();
      }
      if (t > 0) { x.fillStyle = 'rgba(15,6,0,0.55)'; x.fillRect(x0 - 1.5, 0, 3, 1024); xb.fillStyle = 'rgba(20,20,20,0.9)'; xb.fillRect(x0 - 1.5, 0, 3, 1024); }
    }
    cache.set(k + '-b', textura(cb, false));
    return textura(c, true);
  });
  return { map: mapa, relieve: cache.get(k + '-b') as THREE.CanvasTexture };
}

// ── Materiales listos ──
const lista: THREE.Material[] = [];
const registra = <M extends THREE.Material>(m: M): M => { lista.push(m); return m; };

/** Cartón impreso (casillas y tablero): mate, con grano. */
export const matImpreso = (color: string, rugoso = 0.85): THREE.MeshStandardMaterial =>
  registra(new THREE.MeshStandardMaterial({ color: '#ffffff', map: papelColor(color), bumpMap: granoPapel(), bumpScale: 0.35, roughness: rugoso, roughnessMap: granoPapel(), metalness: 0 }));
/** Canto de cartón sin imprimir. */
export const matCanto = (): THREE.MeshStandardMaterial =>
  registra(new THREE.MeshStandardMaterial({ color: '#ffffff', map: papelColor(CARTON), bumpMap: granoPapel(), bumpScale: 0.8, roughness: 0.95 }));
export const matMadera = (base: string, tablas = 1, rep: [number, number] = [1, 1]): THREE.MeshStandardMaterial => {
  const { map, relieve } = maderaColor(base, tablas);
  const m = registra(new THREE.MeshStandardMaterial({ color: '#ffffff', map: map.clone(), bumpMap: relieve.clone(), bumpScale: 1.2, roughness: 0.55 }));
  for (const t of [m.map!, m.bumpMap!]) { t.repeat.set(rep[0], rep[1]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
  return m;
};
export const matLaton = (): THREE.MeshStandardMaterial => registra(new THREE.MeshStandardMaterial({ color: LATON, metalness: 0.95, roughness: 0.28 }));
/** Pintura lacada (puntas de la rosa, figuras): brillo suave. */
export const matLacado = (color: string): THREE.MeshPhysicalMaterial => registra(new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.25 }));
/** Plástico/madera pintada de las figuras. */
export const matFigura = (color: string): THREE.MeshPhysicalMaterial => registra(new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 }));
export const matMesa = (): THREE.MeshStandardMaterial => matMadera(ROBLE, 6, [5, 5]);
export const matMarco = (): THREE.MeshStandardMaterial => matMadera(NOGAL, 1, [3, 1]);
