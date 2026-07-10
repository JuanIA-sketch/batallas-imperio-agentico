/**
 * Niebla dinámica por posición del jugador — lógica pura, sin Three.js.
 *
 * El far de 60 de Fase 1-2 está calibrado contra los anillos de jefes
 * (10/25/40: nítidos→siluetas→emergen) y es parte del diseño de la
 * meseta de combate: NO se toca mientras el jugador esté dentro
 * (r ≤ 50, que además cubre el leash máximo de la Batalla Libre).
 *
 * Fuera de la meseta el mundo agrandado pedía ver lejos (aldea, molino,
 * colinas): el far se abre suavemente hasta 150 entre r=50 y r=62 —
 * World lo aplica a scene.fog.far cada frame. El near (15) nunca cambia:
 * sigue garantizando cero niebla dentro del zoom máximo de la cámara.
 */

import { PLATEAU_RADIUS } from './terrain.js';

export const FOG_NEAR = 15;
export const FOG_FAR_COMBATE = 60; // calibrado Fase 2 — inamovible
export const FOG_FAR_EXPLORACION = 150;

const TRANSITION_END = 62; // fin del blend, dentro de la zona 50→60+2

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function fogFarForPlayerRadius(radius) {
  const t = smoothstep(PLATEAU_RADIUS, TRANSITION_END, radius);
  return FOG_FAR_COMBATE + (FOG_FAR_EXPLORACION - FOG_FAR_COMBATE) * t;
}
