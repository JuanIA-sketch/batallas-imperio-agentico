/**
 * Terreno con elevación real — lógica pura, sin Three.js (Expansión del
 * mundo, paso 1). Una sola función altura(x, z) que muestrean por igual
 * la malla del terreno (una vez por vértice) y el Player/cámara (cada
 * frame): siempre coinciden, sin raycasting.
 *
 * Zonas radiales:
 * - r ≤ PLATEAU_RADIUS: EXACTAMENTE 0. Es la meseta de combate — cubre
 *   los anillos de jefes 10/25/40 (Fase 2) MÁS el arrastre del leash de
 *   batalla libre (40 + LEASH_RANGE 9 = 49). Todo el sistema de batalla
 *   asume y=0: esta zona es intocable.
 * - PLATEAU→BLEND: smoothstep hacia las colinas (sin costura ni salto).
 * - BLEND→RIM_START: colinas de ruido sembrado, amplitud caminable.
 * - RIM_START→RIM_END: risco perimetral (sube fuerte): el muro natural
 *   del mundo. El clamp radial de movimiento (paso 3) es la garantía;
 *   esto es la lectura visual.
 *
 * `terraced: true` cuantiza las colinas en escalones (TERRACE_STEP):
 * la variante estética "A Short Hike" del checkpoint de Charly.
 * (Elegida: suave. El flag queda por si el arte pivota.)
 *
 * `pads`: círculos {x, z, radius} que se APLANAN a la altura base de su
 * centro (cimientos de las casas del paso 5), con un anillo de blend
 * (PAD_BLEND) para fundirse en la colina sin escalón.
 */

export const PLATEAU_RADIUS = 50;
export const BLEND_RADIUS = 60;
export const HILL_AMPLITUDE = 7;
export const RIM_START = 95;
export const RIM_END = 105;
export const RIM_HEIGHT = 30;
// Hasta dónde puede CAMINAR el jugador: la base del risco (a r=97 el
// muro apenas levanta ~0.3u — se pisa el arranque, nunca la pared).
export const WORLD_LIMIT_RADIUS = 97;
export const TERRACE_STEP = 1.4;

export const TERRAIN_SEED = 20260709; // misma familia que scatter
export const PAD_BLEND = 4; // ancho del anillo de fundido de cada pad

// Frecuencias del ruido: una onda ancha (forma de las lomas) + un detalle
// suave. Períodos largos = pendientes caminables sin mecánica de salto.
const OCTAVES = [
  { period: 28, weight: 0.65 },
  { period: 9, weight: 0.35 },
];

/** Hash entero determinista de celda → [0, 1). */
function hash2d(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smootherstep(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * (3 - 2 * t) * t; // t²(3−2t)
}

/** Value noise 2D con interpolación suave entre esquinas de celda. */
function valueNoise(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smootherstep(x - ix);
  const fz = smootherstep(z - iz);
  const a = hash2d(ix, iz, seed);
  const b = hash2d(ix + 1, iz, seed);
  const c = hash2d(ix, iz + 1, seed);
  const d = hash2d(ix + 1, iz + 1, seed);
  const top = a + (b - a) * fx;
  const bottom = c + (d - c) * fx;
  return top + (bottom - top) * fz; // [0, 1)
}

/**
 * Fábrica de la función de altura. Cerrada sobre semilla y modo para que
 * el muestreo por frame sea una llamada directa sin opciones.
 */
export function createTerrainHeight({
  seed = TERRAIN_SEED,
  terraced = false,
  pads = [],
} = {}) {
  const baseHeight = (x, z) => {
    const r = Math.hypot(x, z);
    if (r <= PLATEAU_RADIUS) return 0;

    // Colinas: fbm en [0,1) × amplitud, fundido desde el borde de la meseta
    let noise = 0;
    for (let i = 0; i < OCTAVES.length; i++) {
      const { period, weight } = OCTAVES[i];
      noise += weight * valueNoise(x / period, z / period, seed + i * 7919);
    }
    const blend = smoothstep(PLATEAU_RADIUS, BLEND_RADIUS, r);
    let hills = noise * HILL_AMPLITUDE * blend;

    if (terraced) {
      hills = Math.round(hills / TERRACE_STEP) * TERRACE_STEP;
    }

    // Risco perimetral: curva cuadrática para que arranque suave y
    // termine empinado — se lee muro, no colina más alta.
    let y = hills;
    if (r > RIM_START) {
      const t = smoothstep(RIM_START, RIM_END, r);
      y += RIM_HEIGHT * t * t;
    }
    return y;
  };

  if (pads.length === 0) return baseHeight;

  // La altura de cada pad se fija UNA vez (base en su centro): dentro es
  // plano exacto; el anillo de blend interpola hacia la colina.
  const padLevels = pads.map((pad) => ({
    ...pad,
    y: baseHeight(pad.x, pad.z),
  }));

  return (x, z) => {
    let y = baseHeight(x, z);
    for (const pad of padLevels) {
      const dist = Math.hypot(x - pad.x, z - pad.z);
      if (dist >= pad.radius + PAD_BLEND) continue;
      if (dist <= pad.radius) return pad.y;
      const t = smoothstep(pad.radius, pad.radius + PAD_BLEND, dist);
      y = pad.y + (y - pad.y) * t;
    }
    return y;
  };
}
