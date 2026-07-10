/**
 * Colisión con props del mundo (árboles/rocas) — lógica pura, sin
 * Three.js. Los obstáculos son círculos {x, z, radius} en el plano XZ.
 *
 * Resolución por empuje radial: si la posición cae dentro de un círculo,
 * se proyecta a su borde manteniendo la dirección desde el centro. Al
 * caminar contra un obstáculo el empuje es casi perpendicular al avance,
 * así que el jugador RESBALA por el contorno en vez de frenar en seco —
 * mismo tacto que un character controller clásico, sin física.
 *
 * Secuencial a propósito: los props guardan separación mínima 5
 * (PROP_SPACING) y radios ≤ ~1.5, los solapes encadenados son raros y
 * un segundo pase no aporta nada perceptible.
 */

const EPSILON = 1e-9;

/**
 * Límite radial del mundo: si la posición sale del disco de radio
 * `maxRadius`, se reproyecta al borde conservando el ángulo. El risco
 * perimetral del terreno es la lectura visual; esto es la garantía.
 */
export function clampToRadius(pos, maxRadius) {
  const dist = Math.hypot(pos.x, pos.z);
  if (dist <= maxRadius) return { x: pos.x, z: pos.z };
  const factor = maxRadius / dist;
  return { x: pos.x * factor, z: pos.z * factor };
}

export function pushOutOfObstacles(pos, obstacles) {
  let x = pos.x;
  let z = pos.z;
  for (const ob of obstacles) {
    const dx = x - ob.x;
    const dz = z - ob.z;
    const dist = Math.hypot(dx, dz);
    if (dist >= ob.radius) continue;
    if (dist < EPSILON) {
      // Caso degenerado (centro exacto): empuje determinista hacia +X.
      x = ob.x + ob.radius;
      continue;
    }
    const factor = ob.radius / dist;
    x = ob.x + dx * factor;
    z = ob.z + dz * factor;
  }
  return { x, z };
}
