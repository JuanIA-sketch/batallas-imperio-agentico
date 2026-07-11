/**
 * Progreso global del juego — lógica pura, inmutable, sin Three.js/DOM.
 *
 * Lo ÚNICO persistente entre batallas: las vidas arcade y el set de jefes
 * derrotados. El HP de un jefe NO persiste: cada batalla es autocontenida y
 * arranca con el jefe a HP completo (decisión de Charly).
 *
 * Game over → respawn (decisión de Charly): el jugador vuelve al spawn con
 * las vidas restauradas, pero los jefes derrotados SIGUEN derrotados — el
 * progreso educativo nunca se pierde. `defeated` se hidrata desde
 * sessionStorage al crear el progreso.
 */

export const STARTING_LIVES = 3;
export const TOTAL_BOSSES = 10;

export function createProgress({
  lives = STARTING_LIVES,
  defeated = [],
} = {}) {
  return { lives, defeated: [...defeated] };
}

export function respawn(progress) {
  return { ...progress, lives: STARTING_LIVES };
}

export function loseLife(progress) {
  return { ...progress, lives: Math.max(0, progress.lives - 1) };
}

export function defeatBoss(progress, bossId) {
  if (progress.defeated.includes(bossId)) return { ...progress };
  return { ...progress, defeated: [...progress.defeated, bossId] };
}

export function isGameOver(progress) {
  return progress.lives <= 0;
}

export function isGameComplete(progress) {
  return progress.defeated.length >= TOTAL_BOSSES;
}

/** Texto del indicador compacto del HUD: "3/10 🗡️" (derrotados / total). */
export function progressIndicatorText(progress) {
  return `${progress.defeated.length}/${TOTAL_BOSSES} 🗡️`;
}

/**
 * Texto del indicador de ENTRENAMIENTO: "6/10 🛡️" (jefes distintos con al
 * menos un KO en Batalla Libre / total). Escudo, no espada: es práctica,
 * no progreso real — que no se confundan a simple vista.
 */
export function trainingIndicatorText(trainedCount) {
  return `${trainedCount}/${TOTAL_BOSSES} 🛡️`;
}
