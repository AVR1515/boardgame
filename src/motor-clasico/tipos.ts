// Tipos del motor de reglas de Rumbo. TypeScript puro: sin React, sin Three.js, sin tiempos.
// Todo el estado es JSON (se puede guardar a mitad de partida).

export type Palo = 'sol' | 'mar' | 'monte' | 'flor';
export type Giro = 'rosa' | 'amiga' | 'espejo' | 'relevo';
export type TipoCasilla = 'salida' | Palo | 'atajo' | 'duelo' | 'adivina';

/** Cada carta física tiene un id fijo (0–47) para poder seguirla en las animaciones. */
export type CartaNumero = { id: number; k: Palo; n: number };
export type CartaGiro = { id: number; g: Giro };
export type Carta = CartaNumero | CartaGiro;

export interface Estadisticas {
  casa: number;
  comp: number;
  huella: number;
  adivina: number;
  rondas: number;
}

// ─── Preguntas (decisiones pendientes) y acciones ──────────────────────────

export type TipoPregunta =
  | 'carta' // escoger carta de la mano (valor = índice en la mano)
  | 'rosa' // Gira la rosa: escoger palo (valor = índice en PALOS)
  | 'amiga' // Mano amiga: escoger jugador (valor = id de jugador)
  | 'espejo' // Espejo: escoger jugador cuya carta copias (valor = id de jugador)
  | 'rival' // Duelo / Adivina: escoger rival (valor = id de jugador)
  | 'palo' // Adivina: palo predicho (valor = índice en PALOS)
  | 'duelo' // Duelo: carta de la mano (valor = índice en la mano)
  | 'cambio'; // Huella: carta de la mano a cambio (valor = índice) o −1 para no cambiar

export interface Pregunta {
  jugador: number;
  tipo: TipoPregunta;
  /** Valores válidos para responder. */
  opciones: number[];
  /** Espejo: las cartas con número que se pueden copiar (públicas, ya reveladas). */
  cartas?: { jugador: number; carta: Carta }[];
  /** Palo (Adivina): de quién se adivina. */
  de?: number;
  /** Duelo: contra quién. */
  contra?: number;
  /** Cambio (huella): la huella que se encontró y su casilla. */
  huella?: Carta;
  casilla?: number;
}

export type Accion = { tipo: 'responder'; jugador: number; valor: number };

// ─── Estado ────────────────────────────────────────────────────────────────

export type Etapa = 'inicio_ronda' | 'cartas' | 'giros' | 'espejos' | 'resolver' | 'casillas' | 'fin_ronda' | 'terminada';

export interface CtxRonda {
  /** Orden de turno de la ronda (el que empieza cambia cada ronda). */
  orden: number[];
  /** Cursor de la etapa en curso. */
  k: number;
  sub: string;
  /** Respuestas recibidas y aún no consumidas, por jugador. */
  resp: Record<number, { tipo: TipoPregunta; valor: number }>;
  /** Cartas jugadas tal cual (antes de Espejo). null = ya fue a una huella o al descarte. */
  originales: (Carta | null)[];
  copia: boolean[];
  /** Jugadores con carta numérica, de mejor a peor (tras resolver). */
  nums: number[];
  ordenCasillas: number[];
  rival: number;
}

export interface Estado {
  version: 1;
  np: number;
  semilla: number;
  /** Estado del generador pseudoaleatorio (mulberry32). */
  rng: number;
  etapa: Etapa;
  ronda: number;
  pos: number[];
  mano: Carta[][];
  mazo: Carta[];
  descarte: Carta[];
  mazoRumbo: Palo[];
  /** Cuartos de giro a la derecha (0–3); ver reglas.paloDeZona. */
  rosa: number;
  rumbo: Palo | null;
  huellas: Record<number, Carta>;
  adivinanzas: { i: number; de: number; k: Palo }[];
  /** Cartas efectivas de la ronda (con la copia del Espejo ya aplicada). */
  jugadas: Carta[];
  pendientes: Pregunta[];
  ctx: CtxRonda;
  gana: number | null;
  stats: Estadisticas;
}

export interface Config {
  np: number;
  semilla: number;
}

// ─── Eventos ───────────────────────────────────────────────────────────────

export type MotivoAvance =
  | 'ronda' // premio de la ronda (5 / 3 / 1, giro y compañeros ya sumados)
  | 'amiga'
  | 'palo' // casilla de palo
  | 'atajo'
  | 'duelo'
  | 'adivina';

/**
 * Eventos ordenados que produce el motor. Los que llevan `para` son privados de ese jugador
 * (para el modo en línea o el de varios en un teléfono); el resto son públicos.
 */
export type Evento =
  | { t: 'partida_creada'; np: number; semilla: number }
  | { t: 'carta_robada'; jugador: number; indice: number; carta: Carta; para: number }
  | { t: 'mazo_barajado'; mazo: 'principal' | 'rumbo'; cantidad: number }
  | { t: 'ronda_inicio'; ronda: number; rumbo: Palo; inicia: number; orden: number[] }
  | { t: 'carta_jugada'; jugador: number } // la carta vuela a la mesa boca abajo
  | { t: 'cartas_reveladas'; jugadas: { jugador: number; carta: Carta }[] }
  | { t: 'giro_rosa'; jugador: number; palo: Palo; zona: number; rosa: number }
  | { t: 'mano_amiga'; jugador: number; con: number }
  | { t: 'relevo'; jugador: number; con: number; desde: number; hasta: number }
  | { t: 'relevo_sin_efecto'; jugador: number }
  | { t: 'espejo'; jugador: number; de: number; carta: Carta }
  | { t: 'espejo_sin_carta'; jugador: number }
  | { t: 'en_casa'; jugador: number; base: number; valor: number }
  | { t: 'clasificacion'; orden: { jugador: number; valor: number }[]; pasos: number[] }
  | { t: 'companeros'; jugadores: number[]; numero: number }
  | { t: 'ronda_ganada'; jugador: number }
  | { t: 'huella_dejada'; jugador: number; casilla: number; carta: Carta; reemplaza: Carta | null }
  | { t: 'avance'; jugador: number; desde: number; hasta: number; motivo: MotivoAvance }
  | { t: 'retroceso'; jugador: number; desde: number; hasta: number; motivo: 'adivina' }
  | { t: 'adivina_resultado'; jugador: number; de: number; palo: Palo; acierto: boolean }
  | { t: 'casilla'; jugador: number; casilla: number; tipo: TipoCasilla }
  | { t: 'duelo'; retador: number; rival: number; cartaRetador: Carta; cartaRival: Carta; ganador: number | null }
  | { t: 'adivina_prediccion'; jugador: number; de: number; palo: Palo }
  | { t: 'huella_recogida'; jugador: number; casilla: number; recogida: Carta; dejada: Carta }
  | { t: 'rosa_cuarto'; rosa: number }
  | { t: 'ronda_fin'; ronda: number }
  | { t: 'partida_terminada'; ganador: number; ranking: number[]; ronda: number };

export interface Resultado {
  estado: Estado;
  eventos: Evento[];
}

/** Lo que un jugador (o un rival automático) puede ver. Nunca incluye manos ajenas ni jugadas ocultas. */
export interface Vista {
  yo: number;
  np: number;
  ronda: number;
  pos: number[];
  mano: Carta[];
  cartasEnMano: number[];
  rumbo: Palo | null;
  rosa: number;
  huellas: Record<number, Carta>;
  /** Cartas ya reveladas esta ronda (vacío mientras se escoge). */
  reveladas: Carta[];
  /** Mis predicciones de Adivina pendientes. */
  misAdivinanzas: { de: number; k: Palo }[];
}
