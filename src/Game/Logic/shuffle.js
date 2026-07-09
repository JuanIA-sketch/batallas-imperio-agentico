/**
 * Barajado de opciones de respuesta — lógica pura.
 *
 * El orden visual de las opciones cambia en cada presentación (reintentos
 * incluidos) para que memorizar posiciones no sirva: hay que saber la
 * respuesta. Solo se permuta la vista; `correcta` se remapea para seguir
 * apuntando al mismo texto, así battleMachine no se entera de nada.
 */

/** Permutación Fisher-Yates de [0..n-1]. rng inyectable para tests. */
export function shuffleIndices(n, rng = Math.random) {
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return perm;
}

/**
 * Copia de la pregunta con opciones barajadas y `correcta` remapeada.
 * No muta la original (el JSON queda limpio para el próximo rebarajado).
 */
export function shuffleQuestionOptions(question, rng = Math.random) {
  const perm = shuffleIndices(question.opciones.length, rng);
  return {
    ...question,
    opciones: perm.map((oldIndex) => question.opciones[oldIndex]),
    correcta: perm.indexOf(question.correcta),
  };
}
