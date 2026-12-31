// Arte de las cartas, dibujado con canvas: papel con grano, marco impreso, índices en las esquinas y emblemas con volumen.
// La interfaz usa la imagen resultante (`urlCara`, `urlDorso`) y las huellas 3D usan el mismo lienzo como textura.
import * as THREE from 'three';
import type { Carta, Giro, Palo } from '../motor/index.ts';
import { NOMBRE_GIRO, NOMBRE_PALO, esGiro } from '../motor/index.ts';
import { COLOR_PALO, LATON, PAPEL, TINTA } from './colores.ts';

export const W = 360, H = 504;
const SERIF = "Fraunces, Georgia, 'Times New Roman', serif";
const urls = new Map<string, string>();
const texturas = new Map<string, THREE.CanvasTexture>();

let sem = 777;
const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
const mezcla = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

function nuevo(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  return [c, c.getContext('2d')!];
}

/** Fondo de papel: color liso con fibras, motas y una luz suave en una esquina. */
function papel(x: CanvasRenderingContext2D, color: string): void {
  x.fillStyle = color; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1500; i++) {
    x.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(60,40,10,0.07)'; x.lineWidth = 0.6;
    const px = rnd() * W, py = rnd() * H, a = rnd() * Math.PI, l = 2 + rnd() * 6;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  const g = x.createRadialGradient(W * 0.25, H * 0.15, 20, W * 0.5, H * 0.5, H * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(60,30,0,0.12)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

function trazo(x: CanvasRenderingContext2D, ancho = 3, color = TINTA) { x.strokeStyle = color; x.lineWidth = ancho; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); }
function degradado(x: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c0: string, c1: string) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }

// ── Emblemas (centro en 0,0; radio ≈ r) ──
export function emblema(x: CanvasRenderingContext2D, palo: Palo, r: number): void {
  x.save(); x.scale(r / 100, r / 100);
  if (palo === 'sol') {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, larga = i % 2 === 0, r0 = 52, r1 = larga ? 104 : 80, w = larga ? 0.1 : 0.075;
      x.beginPath(); x.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); x.closePath();
      x.fillStyle = larga ? '#F2C14E' : '#E3A72B'; x.fill(); trazo(x, 2.2);
    }
    const g = x.createRadialGradient(-12, -14, 4, 0, 0, 56); g.addColorStop(0, '#FFE59A'); g.addColorStop(0.7, '#EBB236'); g.addColorStop(1, '#C98A14');
    x.beginPath(); x.arc(0, 0, 54, 0, 7); x.fillStyle = g; x.fill(); trazo(x, 3);
    x.beginPath(); x.arc(0, 0, 40, 0, 7); trazo(x, 1.6, 'rgba(31,35,48,0.55)');
    x.beginPath(); x.arc(-16, -18, 12, 0, 7); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fill();
  } else if (palo === 'mar') {
    x.beginPath(); x.arc(0, 0, 98, 0, 7); x.fillStyle = degradado(x, 0, -98, 0, 98, '#8DB5DA', '#2B5797'); x.fill(); trazo(x, 3);
    x.save(); x.beginPath(); x.arc(0, 0, 94, 0, 7); x.clip();
    for (let b = 0; b < 4; b++) {
      const y0 = -48 + b * 34; x.beginPath(); x.moveTo(-100, 100);
      for (let px = -100; px <= 100; px += 5) x.lineTo(px, y0 + Math.sin((px / 100) * Math.PI * 2 + b) * 10);
      x.lineTo(100, 100); x.closePath(); x.fillStyle = mezcla('#5B8FC8', '#1B3D73', b / 3); x.fill();
      x.beginPath(); for (let px = -100; px <= 100; px += 5) { const yy = y0 + Math.sin((px / 100) * Math.PI * 2 + b) * 10; px === -100 ? x.moveTo(px, yy) : x.lineTo(px, yy); } trazo(x, 2.4, 'rgba(255,255,255,0.85)');
    }
    x.restore();
    x.beginPath(); x.arc(0, 0, 98, 0, 7); trazo(x, 3);
  } else if (palo === 'monte') {
    x.beginPath(); x.arc(0, 0, 98, 0, 7); x.fillStyle = degradado(x, 0, -98, 0, 98, '#CFE0D2', '#9DBEA6'); x.fill(); trazo(x, 3);
    x.save(); x.beginPath(); x.arc(0, 0, 94, 0, 7); x.clip();
    const monte = (cx: number, base: number, cima: number, ancho: number, c1: string, c2: string, nieve: boolean) => {
      x.beginPath(); x.moveTo(cx - ancho, base); x.lineTo(cx, cima); x.lineTo(cx + ancho, base); x.closePath(); x.fillStyle = c1; x.fill();
      x.beginPath(); x.moveTo(cx, cima); x.lineTo(cx + ancho, base); x.lineTo(cx + ancho * 0.1, base); x.lineTo(cx + ancho * 0.18, cima + (base - cima) * 0.55); x.closePath(); x.fillStyle = c2; x.fill();
      x.beginPath(); x.moveTo(cx - ancho, base); x.lineTo(cx, cima); x.lineTo(cx + ancho, base); trazo(x, 2.6);
      if (nieve) { const t = 0.3; x.beginPath(); x.moveTo(cx, cima); x.lineTo(cx - ancho * t, cima + (base - cima) * t); x.lineTo(cx - ancho * t * 0.45, cima + (base - cima) * t * 0.78); x.lineTo(cx, cima + (base - cima) * t * 1.05); x.lineTo(cx + ancho * t * 0.5, cima + (base - cima) * t * 0.8); x.lineTo(cx + ancho * t, cima + (base - cima) * t); x.closePath(); x.fillStyle = '#FFFFFF'; x.fill(); trazo(x, 1.8); }
    };
    monte(-38, 70, -4, 62, '#7FA68A', '#5C8667', false);
    monte(30, 70, -70, 78, '#5C8D6C', '#3F6B4F', true);
    x.fillStyle = '#3F7F52'; x.fillRect(-100, 62, 200, 40);
    for (const px of [-60, -34, 58]) { x.beginPath(); x.moveTo(px, 66); x.lineTo(px - 9, 66); x.lineTo(px, 38); x.lineTo(px + 9, 66); x.closePath(); x.fillStyle = '#2E6040'; x.fill(); trazo(x, 1.6); }
    x.restore(); x.beginPath(); x.arc(0, 0, 98, 0, 7); trazo(x, 3);
  } else {
    x.beginPath(); x.arc(0, 0, 98, 0, 7); x.fillStyle = degradado(x, 0, -98, 0, 98, '#F4D7D4', '#E7B3B0'); x.fill(); trazo(x, 3);
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 90); x.quadraticCurveTo(s * 40, 60, s * 52, 46); x.quadraticCurveTo(s * 24, 40, 0, 70); x.closePath(); x.fillStyle = '#4C9A63'; x.fill(); trazo(x, 2.2); }
    x.beginPath(); x.moveTo(0, 28); x.lineTo(0, 92); trazo(x, 5, '#3A7D4F');
    for (let i = 0; i < 6; i++) {
      x.save(); x.rotate((i / 6) * Math.PI * 2); x.translate(0, -38);
      x.beginPath(); x.ellipse(0, 0, 25, 38, 0, 0, 7); x.fillStyle = degradado(x, 0, -38, 0, 38, '#E8636F', '#9E2634'); x.fill(); trazo(x, 2.4);
      x.beginPath(); x.moveTo(0, -30); x.lineTo(0, 14); trazo(x, 1.2, 'rgba(255,255,255,0.45)'); x.restore();
    }
    const g = x.createRadialGradient(-5, -5, 2, 0, 0, 24); g.addColorStop(0, '#FFE59A'); g.addColorStop(1, '#C98A14');
    x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fillStyle = g; x.fill(); trazo(x, 2.6);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 4 + (i % 3) * 5; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 1.8, 0, 7); x.fillStyle = '#7A4A0E'; x.fill(); }
  }
  x.restore();
}

/** Emblemas dorados de las cartas de giro. */
function emblemaGiro(x: CanvasRenderingContext2D, g: Giro, r: number): void {
  x.save(); x.scale(r / 100, r / 100);
  const oro = degradado(x, -80, -80, 80, 80, '#F6E3A1', '#B88A2A');
  const relleno = (c: string | CanvasGradient) => { x.fillStyle = c; x.fill(); trazo(x, 2.4, '#3a2a08'); };
  if (g === 'rosa') {
    x.beginPath(); x.arc(0, 0, 98, 0, 7); trazo(x, 3, LATON);
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, l = i % 4 === 0 ? 10 : 5; x.beginPath(); x.moveTo(Math.cos(a) * 98, Math.sin(a) * 98); x.lineTo(Math.cos(a) * (98 - l), Math.sin(a) * (98 - l)); trazo(x, 1.6, LATON); }
    const cols = [COLOR_PALO.sol, COLOR_PALO.mar, COLOR_PALO.monte, COLOR_PALO.flor];
    for (let i = 0; i < 4; i++) { x.save(); x.rotate((i * Math.PI) / 2); x.beginPath(); x.moveTo(0, -90); x.lineTo(-17, -17); x.lineTo(0, 0); x.closePath(); x.fillStyle = cols[i]; x.fill(); trazo(x, 1.8, '#F6E3A1'); x.beginPath(); x.moveTo(0, -90); x.lineTo(17, -17); x.lineTo(0, 0); x.closePath(); x.fillStyle = mezcla(cols[i], '#000000', 0.3); x.fill(); trazo(x, 1.8, '#F6E3A1'); x.restore(); }
    x.beginPath(); x.arc(0, 0, 11, 0, 7); relleno(oro);
  } else if (g === 'amiga') {
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.beginPath(); x.moveTo(8, 70); x.quadraticCurveTo(70, 52, 76, -20); x.quadraticCurveTo(52, -30, 40, -62); x.quadraticCurveTo(26, -30, 12, -14); x.quadraticCurveTo(10, 24, 8, 70); relleno(s < 0 ? oro : degradado(x, 0, 0, 80, 80, '#F2D27A', '#9A6D1A')); for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(14, 40 - k * 24); x.quadraticCurveTo(44, 34 - k * 24, 66, 4 - k * 18); trazo(x, 1.6, 'rgba(58,42,8,0.6)'); } x.restore(); }
  } else if (g === 'espejo') {
    x.beginPath(); x.ellipse(0, -4, 52, 74, 0, 0, 7); relleno(oro);
    x.beginPath(); x.ellipse(0, -4, 40, 62, 0, 0, 7); x.fillStyle = degradado(x, -30, -60, 30, 60, '#E9F4FA', '#7EA8C9'); x.fill(); trazo(x, 2, '#3a2a08');
    x.beginPath(); x.moveTo(-24, -34); x.lineTo(-4, -56); x.lineTo(2, -46); x.lineTo(-18, -22); x.closePath(); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fill();
    x.beginPath(); x.roundRect(-9, 66, 18, 34, 6); relleno(oro);
  } else {
    for (const [s, c0, c1] of [[1, '#F6E3A1', '#B88A2A'], [-1, '#E9D08A', '#A97A1E']] as const) {
      x.save(); x.scale(s, s); x.beginPath(); x.arc(0, 0, 66, -2.4, -0.1); x.lineWidth = 20; x.strokeStyle = degradado(x, -60, 0, 60, 0, c0, c1); x.stroke();
      x.beginPath(); x.moveTo(60, -22); x.lineTo(82, -6); x.lineTo(44, 4); x.closePath(); relleno(degradado(x, 44, -22, 82, 4, c0, c1)); x.restore();
    }
  }
  x.restore();
}

/** Símbolo pequeño para los índices de las esquinas. */
function mini(x: CanvasRenderingContext2D, palo: Palo, cx: number, cy: number, r: number): void { x.save(); x.translate(cx, cy); emblema(x, palo, r); x.restore(); }

function marco(x: CanvasRenderingContext2D, color: string, interior = 'rgba(0,0,0,0)'): void {
  x.beginPath(); x.roundRect(16, 16, W - 32, H - 32, 20); trazo(x, 3.4, TINTA);
  x.beginPath(); x.roundRect(25, 25, W - 50, H - 50, 14); trazo(x, 1.3, color);
  x.beginPath(); x.roundRect(25, 25, W - 50, H - 50, 14); x.fillStyle = interior; x.fill();
}

function pintarNumero(x: CanvasRenderingContext2D, palo: Palo, n: number): void {
  const color = COLOR_PALO[palo];
  papel(x, PAPEL);
  // Campo central con un leve lavado del color del palo y rayado fino, como un grabado.
  x.save(); x.beginPath(); x.roundRect(25, 25, W - 50, H - 50, 14); x.clip();
  x.fillStyle = mezcla(PAPEL, color, 0.11); x.fillRect(0, 0, W, H);
  x.strokeStyle = mezcla(PAPEL, color, 0.2); x.lineWidth = 1;
  for (let i = -H; i < W + H; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); }
  const v = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, H * 0.62); v.addColorStop(0, 'rgba(255,248,230,0.55)'); v.addColorStop(1, 'rgba(255,248,230,0)');
  x.fillStyle = v; x.fillRect(0, 0, W, H); x.restore();
  marco(x, color);
  // Emblema central con sombra de contacto
  x.save(); x.translate(W / 2, H / 2 + 6); x.shadowColor = 'rgba(40,25,5,0.35)'; x.shadowBlur = 14; x.shadowOffsetY = 6; emblema(x, palo, 112); x.restore();
  // Índices en las esquinas (arriba a la izquierda y, girado, abajo a la derecha)
  const indice = () => {
    x.fillStyle = TINTA; x.font = `700 62px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillText(String(n), 0, 0);
    if (n === 6 || n === 9) { const w = x.measureText(String(n)).width; x.fillRect(-w / 2, 8, w, 4.5); }
    mini(x, palo, 0, 38, 19);
  };
  x.save(); x.translate(58, 84); indice(); x.restore();
  x.save(); x.translate(W - 58, H - 84); x.rotate(Math.PI); indice(); x.restore();
  // Nombre del palo, con adornos
  x.fillStyle = mezcla(TINTA, color, 0.35); x.font = `600 21px ${SERIF}`; x.textAlign = 'center';
  x.save(); x.translate(W / 2, H - 48); x.fillText(NOMBRE_PALO[palo].toUpperCase().split('').join(' '), 0, 0); x.restore();
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + s * 70, H - 54); x.lineTo(W / 2 + s * 118, H - 54); trazo(x, 1.2, color); }
}

function pintarGiro(x: CanvasRenderingContext2D, g: Giro): void {
  papel(x, '#262B3C');
  const v = x.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, H * 0.7); v.addColorStop(0, 'rgba(255,230,160,0.16)'); v.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  x.beginPath(); x.roundRect(16, 16, W - 32, H - 32, 20); trazo(x, 4, LATON);
  x.beginPath(); x.roundRect(26, 26, W - 52, H - 52, 14); trazo(x, 1.4, '#F6E3A1');
  // Rombos en las esquinas
  for (const [px, py] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]] as const) { x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillStyle = LATON; x.fillRect(-6, -6, 12, 12); x.restore(); }
  x.save(); x.translate(W / 2, H / 2 - 20); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 16; x.shadowOffsetY = 6; emblemaGiro(x, g, 112); x.restore();
  x.fillStyle = '#F6E3A1'; x.textAlign = 'center'; x.font = `700 30px ${SERIF}`; x.fillText(NOMBRE_GIRO[g], W / 2, H - 72);
  x.font = `600 15px ${SERIF}`; x.fillStyle = LATON; x.fillText('G I R O', W / 2, 78);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + s * 40, 72); x.lineTo(W / 2 + s * 110, 72); trazo(x, 1.2, LATON); }
}

function pintarDorso(x: CanvasRenderingContext2D): void {
  papel(x, PAPEL);
  x.save(); x.beginPath(); x.roundRect(16, 16, W - 32, H - 32, 20); x.clip();
  x.fillStyle = degradado(x, 0, 0, W, H, '#2D4B7A', '#1A2A48'); x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(224,190,100,0.35)'; x.lineWidth = 1.1;
  for (let i = -H; i < W + H; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
  for (let k = 1; k <= 7; k++) { x.beginPath(); x.arc(W / 2, H / 2, k * 28, 0, 7); x.strokeStyle = `rgba(246,227,161,${0.22 - k * 0.018})`; x.stroke(); }
  x.restore();
  x.beginPath(); x.roundRect(16, 16, W - 32, H - 32, 20); trazo(x, 4, LATON);
  x.beginPath(); x.roundRect(28, 28, W - 56, H - 56, 14); trazo(x, 1.4, '#F6E3A1');
  x.save(); x.translate(W / 2, H / 2); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 12; x.shadowOffsetY = 5;
  x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fillStyle = '#E9DDBF'; x.fill(); trazo(x, 4, LATON); x.shadowColor = 'transparent';
  const cols = [COLOR_PALO.sol, COLOR_PALO.mar, COLOR_PALO.monte, COLOR_PALO.flor];
  for (let i = 0; i < 4; i++) { x.save(); x.rotate((i * Math.PI) / 2); x.beginPath(); x.moveTo(0, -84); x.lineTo(-21, -21); x.lineTo(0, 0); x.closePath(); x.fillStyle = cols[i]; x.fill(); trazo(x, 1.6); x.beginPath(); x.moveTo(0, -84); x.lineTo(21, -21); x.lineTo(0, 0); x.closePath(); x.fillStyle = mezcla(cols[i], '#000000', 0.32); x.fill(); trazo(x, 1.6); x.restore(); }
  x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fillStyle = LATON; x.fill(); trazo(x, 2);
  x.restore();
  x.fillStyle = '#F6E3A1'; x.textAlign = 'center'; x.font = `700 30px ${SERIF}`; x.fillText('R U M B O', W / 2, H - 56);
}

const clave = (c: Carta) => (esGiro(c) ? 'g-' + c.g : c.k + c.n);

export function canvasCara(c: Carta): HTMLCanvasElement {
  const [cv, x] = nuevo();
  if (esGiro(c)) pintarGiro(x, c.g); else pintarNumero(x, c.k, c.n);
  return cv;
}
export function canvasDorso(): HTMLCanvasElement { const [cv, x] = nuevo(); pintarDorso(x); return cv; }

export function urlCara(c: Carta): string {
  const k = clave(c); let u = urls.get(k);
  if (!u) { u = canvasCara(c).toDataURL('image/jpeg', 0.9); urls.set(k, u); }
  return u;
}
export function urlDorso(): string {
  let u = urls.get('dorso');
  if (!u) { u = canvasDorso().toDataURL('image/jpeg', 0.9); urls.set('dorso', u); }
  return u;
}
export function texturaCartaArte(c: Carta): THREE.CanvasTexture {
  const k = clave(c); let t = texturas.get(k);
  if (!t) { t = new THREE.CanvasTexture(canvasCara(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texturas.set(k, t); }
  return t;
}
export { esGiro };
