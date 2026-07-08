/**
 * Lógica pura de movimiento del jugador — sin dependencias de Three.js.
 *
 * Convención de coordenadas (la misma de Three.js + OrbitControls):
 * - cameraYaw es el ángulo azimutal de la cámara (controls.getAzimuthalAngle()):
 *   0 = cámara parada en +Z mirando hacia −Z.
 * - "Adelante" (W/↑) siempre significa alejarse de la cámara.
 * - Los vectores de dirección son {x, z} normalizados (o cero).
 */

const EPSILON = 1e-6;

/**
 * Dirección de movimiento en el plano XZ a partir del estado del teclado,
 * relativa a la orientación de la cámara. Diagonales normalizadas.
 */
export function computeMoveVector(keys, cameraYaw) {
  const forwardAmount =
    (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  const rightAmount =
    (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);

  if (forwardAmount === 0 && rightAmount === 0) {
    return { x: 0, z: 0 };
  }

  // Adelante = de la cámara hacia su objetivo, proyectado en XZ.
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  // Derecha = forward × up (mano derecha del espectador).
  const rightX = -forwardZ;
  const rightZ = forwardX;

  const x = forwardX * forwardAmount + rightX * rightAmount;
  const z = forwardZ * forwardAmount + rightZ * rightAmount;

  const length = Math.hypot(x, z);
  if (length < EPSILON) {
    return { x: 0, z: 0 };
  }
  return { x: x / length, z: z / length };
}

/**
 * Rotación Y para que un modelo que nace mirando +Z (convención GLTF)
 * quede mirando en la dirección de movimiento.
 */
export function computeFacingAngle(dir) {
  return Math.atan2(dir.x, dir.z);
}

/**
 * Integra la posición: pos + dir · speed · delta. No muta `pos`.
 */
export function integratePosition(pos, dir, speed, delta) {
  return {
    x: pos.x + dir.x * speed * delta,
    z: pos.z + dir.z * speed * delta,
  };
}

/**
 * True si el vector de dirección representa movimiento real
 * (descarta ruido numérico).
 */
export function isMoving(dir) {
  return Math.hypot(dir.x, dir.z) > EPSILON;
}

/**
 * True mientras Shift esté presionado (el teclado guarda e.key en minúsculas).
 */
export function isSprinting(keys) {
  return Boolean(keys.shift);
}

/**
 * Estado de locomoción a partir de la dirección y el sprint:
 * 'idle' si no hay movimiento (el sprint no importa), 'run' si se mueve
 * con Shift, 'walk' si se mueve sin él. Decide velocidad y animación.
 */
export function resolveMovementState(dir, sprinting) {
  if (!isMoving(dir)) return 'idle';
  return sprinting ? 'run' : 'walk';
}
