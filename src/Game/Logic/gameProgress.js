/**
 * Progreso global del juego — lógica pura, inmutable, sin Three.js/DOM.
 *
 * Lo ÚNICO persistente entre batallas: las vidas arcade (bajan y no vuelven)
 * y el set de jefes derrotados. El HP de un jefe NO persiste: cada batalla
 * es autocontenida y arranca con el jefe a HP completo (decisión de Charly).
 */

export const STARTING_LIVES = 3;
export const TOTAL_BOSSES = 10;

export function createProgress({ lives = STARTING_LIVES } = {}) {
  return { lives, defeated: [] };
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
