/**
 * Variación aleatoria de SFX — lógica pura, sin Web Audio. Los golpes y
 * swings rotan entre variantes del pack para evitar la fatiga del sample
 * único; la regla clave es NO repetir la variante anterior (la
 * repetición inmediata es lo que el oído caza primero).
 */

/**
 * @param {string[]} variants  ids de asset disponibles
 * @param {() => number} rng  [0,1) inyectado
 * @param {number} lastIndex  índice sonado antes (−1 = ninguno)
 * @returns {{index: number, id: string}}
 */
export function pickVariant(variants, rng, lastIndex = -1) {
  if (variants.length === 1) {
    return { index: 0, id: variants[0] };
  }
  let index = Math.floor(rng() * variants.length) % variants.length;
  if (index === lastIndex) {
    index = (index + 1) % variants.length;
  }
  return { index, id: variants[index] };
}
