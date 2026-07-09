/**
 * Decisión pura de las teclas de desafío ([E] aprender / [F] batalla libre)
 * sobre el aviso de proximidad. Devuelve la acción a ejecutar o null.
 *
 * REGLA (regresión 6e037cc): null significa "no tocar NADA" — ni esconder
 * el banner ni arrancar batallas. World solo actúa cuando hay acción; si
 * el hide() se ejecuta fuera de este contrato, el banner muere cada frame.
 */
export function challengeAction({ eDown, fDown, prevE, prevF, bossId }) {
  if (!bossId) return null;
  if (eDown && !prevE) return { type: 'learn', bossId };
  if (fDown && !prevF) return { type: 'free', bossId };
  return null;
}
