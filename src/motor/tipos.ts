// Tipos del motor de Rumbo por turnos. TypeScript puro: sin React, sin Three.js, sin tiempos.
// Todo el estado es JSON (se puede guardar a mitad de partida).

export type Palo = 'sol' | 'mar' | 'monte' | 'flor';
export type Giro = 'rosa' | 'amiga' | 'espejo' | 'relevo';
export type TipoCasilla = 'salida' | Palo | 'atajo' | 'duelo' | 'adivina' | 'brisa' | 'fuente' | 'mercado' | 'faro' | 'tormenta' | 'niebla' | 'peaje' | 'suerte';
export type SuerteTipo = 'ficha_mas' | 'avanza3' | 'cambia_primero' | 'mano_nueva' | 'retrocede2' | 'pierde_turno' | 'descarta_alta' | 'ficha_menos';

/** Cada carta física tiene un id fijo (0–47) para poder seguirla en las animaciones. */
export type CartaNumero = { id: number; k: Palo; n: number };
export type CartaGiro = { id: number; g: Giro };
export type Carta = CartaNumero | CartaGiro;

export interface Estadisticas {
  casa: number;
  rumbo: number;
  comp: number;
  huella: number;
  adivina: number;
  descansos: number;
  rondas: number;
  /** Jugadores que se quedaron sin fichas. */
  eliminados: number;
  /** 1 si la partida la ganó el último con fichas (no por llegar a la meta). */
  porFichas: number;
  /** Cuántas veces cayó alguien en cada tipo de casilla. */
  casillas: Record<string, number>;
}

// ─── Preguntas (decisiones pendientes) y acciones ──────────────────────────

/** Respuesta de «carta» que significa Descansar (cambiar toda la mano). Las demás son el índice de la carta. */
export const DESCANSAR = 10;

export type TipoPregunta =
  | 'carta' // tu turno: índice de la mano, o DESCANSAR
  | 'rosa' // Gira la rosa: escoger palo (valor = índice en PALOS)
  | 'amiga' // Mano amiga: escoger jugador (valor = id de jugador)
  | 'rival' // casilla de Duelo / Adivina / Faro: escoger rival (valor = id de jugador)
  | 'mercado' // casilla Mercado: índice de la carta que cambias, o −1 para no cambiar
  | 'palo' // Adivina: palo que crees que tiene (valor = índice en PALOS)
  | 'duelo' // Duelo: carta de la mano (valor = índice en la mano)
  | 'cambio'; // Huella: carta de la mano a cambio (valor = índice) o −1 para no cambiar

export interface Pregunta {
  jugador: number;
  tipo: TipoPregunta;
  /** Valores válidos para responder. */
  opciones: number[];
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

export type Etapa = 'inicio_ronda' | 'turno' | 'fin_ronda' | 'terminada';

export interface CtxRonda {
  /** Orden de turno de la ronda (el que empieza cambia cada ronda). */
  orden: number[];
  /** Índice en `orden` del turno en curso. */
  t: number;
  sub: string;
  /** Respuestas recibidas y aún no consumidas, por jugador. */
  resp: Record<number, { tipo: TipoPregunta; valor: number }>;
  /** Carta jugada en este turno (la de la mano) y la efectiva (con Espejo). */
  carta: Carta | null;
  efectiva: Carta | null;
  /** Se jugó «en casa» con una carta propia: deja huella. */
  deja: boolean;
  pasos: number;
  desde: number;
  /** Jugador que comparte el número y avanza 2 más (−1 = nadie). */
  companero: number;
  rival: number;
  avisada: boolean;
  /** Quiénes llegaron a la meta esta ronda, en orden. */
  llegada: number[];
}

export interface Estado {
  version: 3;
  np: number;
  semilla: number;
  /** Estado del generador pseudoaleatorio (mulberry32). */
  rng: number;
  etapa: Etapa;
  ronda: number;
  /** Quién empezó la primera ronda (sorteado). */
  inicial: number;
  pos: number[];
  mano: Carta[][];
  mazo: Carta[];
  descarte: Carta[];
  mazoRumbo: Palo[];
  /** Cuartos de giro a la derecha (0–3); ver reglas.paloDeZona. */
  rosa: number;
  rumbo: Palo | null;
  huellas: Record<number, Carta>;
  /** Última carta con número jugada (la que copia el Espejo y con la que se forma «compañeros»). */
  ultima: { jugador: number; carta: CartaNumero } | null;
  pendientes: Pregunta[];
  ctx: CtxRonda;
  /** Fichas de vida de cada jugador. Con 0 quedas fuera. */
  fichas: number[];
  /** Máximo de fichas (las de la salida). La Fuente y la Suerte no pasan de aquí. */
  fichasMax: number;
  /** Jugadores que pierden su próximo turno (Niebla). */
  salta: boolean[];
  /** Tarjetas de Suerte que quedan por salir (índices de SUERTES). */
  mazoSuerte: number[];
  fuera: boolean[];
  /** Orden en que se fue quedando fuera la gente. */
  ordenFuera: number[];
  gana: number | null;
  stats: Estadisticas;
}

export interface Config {
  np: number;
  semilla: number;
  /** Fichas de cada jugador al empezar (por omisión FICHAS_INICIALES). */
  fichas?: number;
}

// ─── Eventos ───────────────────────────────────────────────────────────────

export type MotivoAvance = 'carta' | 'descanso' | 'amiga' | 'companeros' | 'palo' | 'atajo' | 'brisa' | 'suerte';
export type MotivoFicha = 'ultimo' | 'duelo' | 'adivina' | 'suerte';

/**
 * Eventos ordenados que produce el motor. Los que llevan `para` son privados de ese jugador
 * (para el modo en línea o el de varios en un dispositivo); el resto son públicos.
 */
export type Evento =
  | { t: 'partida_creada'; np: number; semilla: number }
  | { t: 'carta_robada'; jugador: number; indice: number; carta: Carta; para: number }
  | { t: 'mazo_barajado'; mazo: 'principal' | 'rumbo' | 'suerte'; cantidad: number }
  | { t: 'ronda_inicio'; ronda: number; rumbo: Palo; inicia: number; orden: number[] }
  | { t: 'turno'; jugador: number; ronda: number }
  /** La carta se juega boca arriba: todos la ven. */
  | { t: 'carta_jugada'; jugador: number; carta: Carta }
  /** Cuánto avanza una carta con número y por qué (palo de tu zona, palo que manda). */
  | { t: 'valor_carta'; jugador: number; carta: CartaNumero; base: number; casa: boolean; manda: boolean; pasos: number }
  | { t: 'descanso'; jugador: number; cartas: Carta[] }
  | { t: 'giro_rosa'; jugador: number; palo: Palo; zona: number; rosa: number }
  | { t: 'mano_amiga'; jugador: number; con: number }
  | { t: 'relevo'; jugador: number; con: number; desde: number; hasta: number }
  | { t: 'relevo_sin_efecto'; jugador: number }
  | { t: 'espejo'; jugador: number; de: number; carta: CartaNumero }
  | { t: 'espejo_sin_carta'; jugador: number }
  | { t: 'companeros'; jugadores: number[]; numero: number }
  | { t: 'huella_dejada'; jugador: number; casilla: number; carta: Carta; reemplaza: Carta | null }
  | { t: 'avance'; jugador: number; desde: number; hasta: number; motivo: MotivoAvance }
  /** `jugador` pierde una ficha; `a` la recibe (null = se va al centro). `fichas` = cuántas tiene cada uno después. */
  | { t: 'ficha'; jugador: number; a: number | null; motivo: MotivoFicha; fichas: number[] }
  | { t: 'eliminado'; jugador: number }
  | { t: 'ficha_mas'; jugador: number; motivo: 'fuente' | 'suerte'; fichas: number[] }
  | { t: 'retroceso'; jugador: number; desde: number; hasta: number; motivo: 'tormenta' | 'suerte' }
  | { t: 'suerte'; jugador: number; tarjeta: SuerteTipo }
  | { t: 'niebla'; jugador: number }
  | { t: 'turno_perdido'; jugador: number }
  | { t: 'peaje'; jugador: number; carta: Carta }
  | { t: 'mercado'; jugador: number; vieja: Carta }
  | { t: 'mano_nueva'; jugador: number; cartas: Carta[] }
  /** Privado de `para`: la mano de otro jugador. */
  | { t: 'faro'; jugador: number; de: number; cartas: Carta[]; para: number }
  | { t: 'casilla'; jugador: number; casilla: number; tipo: TipoCasilla }
  | { t: 'duelo'; retador: number; rival: number; cartaRetador: Carta; cartaRival: Carta; ganador: number | null }
  | { t: 'adivina_prediccion'; jugador: number; de: number; palo: Palo }
  | { t: 'adivina_resultado'; jugador: number; de: number; palo: Palo; acierto: boolean }
  | { t: 'huella_recogida'; jugador: number; casilla: number; recogida: Carta; dejada: Carta }
  | { t: 'ultima_ronda'; jugador: number }
  | { t: 'rosa_cuarto'; rosa: number }
  | { t: 'ronda_fin'; ronda: number }
  | { t: 'partida_terminada'; ganador: number; ranking: number[]; ronda: number };

export interface Resultado {
  estado: Estado;
  eventos: Evento[];
}

/** Lo que un jugador (o un rival automático) puede ver. Nunca incluye manos ajenas. */
export interface Vista {
  yo: number;
  np: number;
  ronda: number;
  pos: number[];
  mano: Carta[];
  cartasEnMano: number[];
  fichas: number[];
  fuera: boolean[];
  rumbo: Palo | null;
  rosa: number;
  huellas: Record<number, Carta>;
  /** Última carta con número jugada (pública). */
  ultima: { jugador: number; carta: CartaNumero } | null;
}
