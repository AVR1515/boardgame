// Símbolos de los palos y de las casillas, dibujados con canvas 2D (sin archivos de imagen).
import * as THREE from 'three';
import type { Carta, TipoCasilla } from '../motor/index.ts';
import { COLOR_PALO, ESPECIAL, TINTA } from './colores.ts';

const T = 256;
const cache = new Map<string, THREE.CanvasTexture>();

function lienzo(fn: (c: CanvasRenderingContext2D) => void, nombre: string, fondo?: string): THREE.CanvasTexture {
  const hit = cache.get(nombre); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = T;
  const c = cv.getContext('2d')!;
  if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, T, T); }
  c.translate(T / 2, T / 2); fn(c);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  cache.set(nombre, tex); return tex;
}

export function dibujarSol(c: CanvasRenderingContext2D, fondo = COLOR_PALO.sol, tinta = TINTA, k = 1) {
  c.fillStyle = tinta; c.beginPath();
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = (i % 2 ? 60 : 92) * k; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill();
  c.fillStyle = fondo; c.beginPath(); c.arc(0, 0, 36 * k, 0, 7); c.fill();
}
export function dibujarMar(c: CanvasRenderingContext2D, color = '#fff', k = 1) {
  c.strokeStyle = color; c.lineWidth = 17 * k; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const dy of [-54, 0, 54]) { c.beginPath(); for (let x = -82; x <= 82; x += 4) { const y = dy * k + Math.sin((x / 82) * Math.PI * 2) * 15 * k; x === -82 ? c.moveTo(x * k, y) : c.lineTo(x * k, y); } c.stroke(); }
}
export function dibujarMonte(c: CanvasRenderingContext2D, tinta = TINTA, k = 1) {
  c.fillStyle = tinta; c.beginPath(); c.moveTo(-90 * k, 72 * k); c.lineTo(-18 * k, -78 * k); c.lineTo(46 * k, 40 * k); c.lineTo(62 * k, 8 * k); c.lineTo(96 * k, 72 * k); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-18 * k, -78 * k); c.lineTo(-44 * k, -26 * k); c.lineTo(-26 * k, -34 * k); c.lineTo(-16 * k, -20 * k); c.lineTo(0, -38 * k); c.closePath(); c.fill();
}
export function dibujarFlor(c: CanvasRenderingContext2D, centro = COLOR_PALO.flor, k = 1) {
  c.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * 52 * k, Math.sin(a) * 52 * k, 44 * k, 0, 7); c.fill(); }
  c.beginPath(); c.arc(0, 0, 50 * k, 0, 7); c.fill();
  c.fillStyle = centro; c.beginPath(); c.arc(0, 0, 24 * k, 0, 7); c.fill();
}

/** Íconos de las casillas de acción (blancos sobre el color de la casilla). */
function dibujarAccion(c: CanvasRenderingContext2D, t: TipoCasilla): void {
  c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
  if (t === 'brisa') {
    c.lineWidth = 15;
    for (const [y, l] of [[-52, 150], [0, 176], [52, 130]] as const) {
      c.beginPath(); c.moveTo(-88, y); c.lineTo(-88 + l * 0.55, y); c.bezierCurveTo(-88 + l, y, -88 + l, y - 40, -88 + l - 24, y - 40); c.bezierCurveTo(-88 + l - 50, y - 40, -88 + l - 50, y - 8, -88 + l - 26, y - 8); c.stroke();
    }
  } else if (t === 'fuente') {
    c.beginPath(); c.moveTo(0, -94); c.bezierCurveTo(78, -6, 78, 84, 0, 84); c.bezierCurveTo(-78, 84, -78, -6, 0, -94); c.fill();
    c.fillStyle = '#7FB8E6'; c.beginPath(); c.ellipse(-26, 28, 13, 24, 0.4, 0, 7); c.fill();
  } else if (t === 'mercado') {
    c.beginPath(); c.moveTo(-86, -6); c.lineTo(86, -6); c.lineTo(62, 78); c.lineTo(-62, 78); c.closePath(); c.fill();
    c.lineWidth = 16; c.beginPath(); c.arc(0, -6, 56, Math.PI, 0); c.stroke();
    c.strokeStyle = '#E08A3C'; c.lineWidth = 9; for (const x of [-30, 0, 30]) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x * 0.8, 64); c.stroke(); }
  } else if (t === 'faro') {
    c.beginPath(); c.moveTo(-34, 92); c.lineTo(34, 92); c.lineTo(20, -36); c.lineTo(-20, -36); c.closePath(); c.fill();
    c.fillRect(-28, -62, 56, 26); c.beginPath(); c.moveTo(-34, -62); c.lineTo(0, -92); c.lineTo(34, -62); c.closePath(); c.fill();
    c.lineWidth = 12; for (const [x, y] of [[-78, -52], [-86, -18], [78, -52], [86, -18]] as const) { c.beginPath(); c.moveTo(x * 0.62, y * 0.9 - 8); c.lineTo(x, y); c.stroke(); }
    c.fillStyle = '#F2D16B'; c.fillRect(-14, -58, 28, 18);
  } else if (t === 'tormenta') {
    for (const [x, y, r] of [[-46, 0, 40], [0, -20, 54], [46, 4, 38]] as const) { c.beginPath(); c.arc(x, y - 22, r, 0, 7); c.fill(); }
    c.fillRect(-84, -22, 168, 40);
    c.fillStyle = '#FFD23F'; c.beginPath(); c.moveTo(10, 14); c.lineTo(-30, 14); c.lineTo(-8, 52); c.lineTo(-28, 52); c.lineTo(-2, 100); c.lineTo(40, 40); c.lineTo(16, 40); c.closePath(); c.fill();
  } else if (t === 'niebla') {
    c.lineWidth = 17;
    for (const [y, a] of [[-54, 50], [-8, 78], [38, 62], [80, 40]] as const) { c.beginPath(); c.moveTo(-a - 30, y); c.bezierCurveTo(-a * 0.4, y - 16, a * 0.4, y + 16, a + 30, y); c.stroke(); }
  } else if (t === 'peaje') {
    c.fillRect(-92, -16, 184, 44);
    c.fillStyle = '#8A6A4A'; for (let x = -76; x < 86; x += 48) { c.beginPath(); c.moveTo(x, -16); c.lineTo(x + 22, -16); c.lineTo(x + 6, 28); c.lineTo(x - 16, 28); c.closePath(); c.fill(); }
    c.fillStyle = '#fff'; c.fillRect(-82, 28, 22, 66); c.fillRect(60, 28, 22, 66);
  } else if (t === 'suerte') {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 44 : 100; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 6); } c.closePath(); c.fill();
  }
}

/** Letrero para los arcos (fondo de color con texto grande). */
export function texturaLetrero(texto: string, fondo = TINTA, tinta = '#fff'): THREE.CanvasTexture {
  const clave = 'letrero-' + texto + fondo;
  const hit = cache.get(clave); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
  const c = cv.getContext('2d')!;
  c.fillStyle = fondo; c.beginPath(); c.roundRect(0, 0, 512, 160, 30); c.fill();
  c.strokeStyle = '#C9A24A'; c.lineWidth = 8; c.beginPath(); c.roundRect(10, 10, 492, 140, 22); c.stroke();
  c.fillStyle = tinta; c.font = '800 78px Fraunces Variable, Fraunces, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(texto, 256, 86);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  cache.set(clave, tex); return tex;
}

/** Símbolo de una casilla (fondo transparente; el color de la casilla viene del material). */
export function texturaCasilla(t: TipoCasilla): THREE.CanvasTexture {
  return lienzo((c) => {
    if (t === 'sol') dibujarSol(c);
    else if (t === 'mar') dibujarMar(c);
    else if (t === 'monte') dibujarMonte(c);
    else if (t === 'flor') dibujarFlor(c);
    else if (t === 'atajo') {
      c.strokeStyle = '#fff'; c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const dx of [-34, 34]) { c.beginPath(); c.moveTo(dx - 36, -70); c.lineTo(dx + 30, 0); c.lineTo(dx - 36, 70); c.stroke(); }
    } else if (t === 'duelo') {
      c.fillStyle = '#fff';
      for (const [dx, rot] of [[-28, -0.25], [28, 0.2]] as const) { c.save(); c.translate(dx, 0); c.rotate(rot); c.beginPath(); c.roundRect(-40, -62, 80, 124, 14); c.fill(); c.restore(); }
    } else if (t === 'adivina') {
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-96, 0); c.quadraticCurveTo(0, -92, 96, 0); c.quadraticCurveTo(0, 92, -96, 0); c.fill();
      c.fillStyle = ESPECIAL; c.beginPath(); c.arc(0, 0, 36, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(10, -10, 10, 0, 7); c.fill();
    } else dibujarAccion(c, t);
  }, 'cas-' + t);
}

/** Cuadros de salida y meta, a toda la casilla. */
export function texturaSalida(): THREE.CanvasTexture {
  return lienzo((c) => {
    const n = 6, s = T / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : TINTA; c.fillRect(-T / 2 + i * s, -T / 2 + j * s, s + 0.5, s + 0.5); }
  }, 'salida');
}

/** Disco central «RUMBO». */
export function texturaCentro(): THREE.CanvasTexture {
  return lienzo((c) => {
    c.fillStyle = TINTA; c.beginPath(); c.arc(0, 0, 124, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '800 54px Unbounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('RUMBO', 0, 4);
  }, 'centro');
}

/** Símbolo de un palo para las puntas de la rosa (fondo del color del palo, símbolo del palo). */
export function texturaPunta(k: keyof typeof COLOR_PALO): THREE.CanvasTexture {
  return lienzo((c) => {
    const kk = 0.62;
    if (k === 'sol') dibujarSol(c, COLOR_PALO.sol, TINTA, kk); else if (k === 'mar') dibujarMar(c, '#fff', kk);
    else if (k === 'monte') dibujarMonte(c, TINTA, kk); else dibujarFlor(c, COLOR_PALO.flor, kk);
  }, 'punta-' + k);
}

/** Sombra de contacto: mancha oscura con borde suave. */
export function texturaSombra(): THREE.CanvasTexture {
  const hit = cache.get('sombra'); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d')!; const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(23,35,63,0.55)'); g.addColorStop(0.6, 'rgba(23,35,63,0.25)'); g.addColorStop(1, 'rgba(23,35,63,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; cache.set('sombra', tex); return tex;
}

/** Cara de una carta (para las huellas sobre el tablero). */
export function texturaCarta(c: Carta): THREE.CanvasTexture {
  const clave = 'carta-' + ('g' in c ? c.g : c.k + c.n);
  const hit = cache.get(clave); if (hit) return hit;
  const W = 256, H = 360;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!;
  const rr = (fill: string) => { x.fillStyle = fill; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); };
  if ('g' in c) {
    rr(TINTA);
    x.save(); x.translate(W / 2, 170);
    x.fillStyle = '#fff';
    if (c.g === 'rosa') { const cols = [COLOR_PALO.sol, COLOR_PALO.mar, COLOR_PALO.monte, COLOR_PALO.flor]; cols.forEach((col, i) => { x.save(); x.rotate((i * Math.PI) / 2); x.fillStyle = col; x.beginPath(); x.moveTo(0, -78); x.lineTo(-24, -14); x.lineTo(24, -14); x.fill(); x.restore(); }); }
    else if (c.g === 'amiga') { x.fillStyle = '#FF8A00'; x.beginPath(); x.moveTo(-36, 50); x.lineTo(-62, -40); x.lineTo(-10, 10); x.fill(); x.fillStyle = '#A98BFF'; x.beginPath(); x.moveTo(36, 50); x.lineTo(62, -40); x.lineTo(10, 10); x.fill(); }
    else if (c.g === 'espejo') { x.fillStyle = COLOR_PALO.sol; x.beginPath(); x.roundRect(-70, -50, 50, 100, 8); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -70); x.lineTo(0, 70); x.stroke(); x.setLineDash([10, 8]); x.strokeStyle = COLOR_PALO.sol; x.strokeRect(20, -50, 50, 100); }
    else { x.fillStyle = '#5FD39A'; x.fillRect(-70, -38, 100, 22); x.beginPath(); x.moveTo(30, -58); x.lineTo(74, -27); x.lineTo(30, 4); x.fill(); x.fillStyle = '#FF8A99'; x.fillRect(-30, 16, 100, 22); x.beginPath(); x.moveTo(-30, -4); x.lineTo(-74, 27); x.lineTo(-30, 58); x.fill(); }
    x.restore();
    x.fillStyle = '#fff'; x.font = '800 34px Unbounded, system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText({ rosa: 'Gira la rosa', amiga: 'Mano amiga', espejo: 'Espejo', relevo: 'Relevo' }[c.g], W / 2, 314);
  } else {
    rr(COLOR_PALO[c.k]);
    x.save(); x.translate(W / 2 + 20, 222);
    if (c.k === 'sol') dibujarSol(x, COLOR_PALO.sol, TINTA, 0.95); else if (c.k === 'mar') dibujarMar(x, '#fff', 0.95);
    else if (c.k === 'monte') dibujarMonte(x, TINTA, 0.95); else dibujarFlor(x, COLOR_PALO.flor, 0.95);
    x.restore();
    x.font = '800 104px Unbounded, system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = TINTA; x.fillText(String(c.n), 26, 112);
    if (c.n === 6 || c.n === 9) { const w = x.measureText(String(c.n)).width; x.fillRect(26, 126, w, 8); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  cache.set(clave, tex); return tex;
}
