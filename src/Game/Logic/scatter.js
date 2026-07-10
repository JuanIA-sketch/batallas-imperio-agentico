/**
 * Dispersión de props de ambiente (árboles/rocas) — lógica pura, sin
 * Three.js. Muestreo por rechazo con presupuesto de intentos: coloca
 * hasta `count` props dentro del anillo jugable, lejos del spawn, de las
 * zonas de batalla de los jefes (avoidPoints, radios ya escalados por el
 * caller) y de los demás props. Con rng inyectado es determinista y, si
 * no hay espacio, devuelve los que quepan — jamás se cuelga.
 */

const MAX_ATTEMPTS_PER_PROP = 40;

export function scatterProps({
  count,
  worldRadius,
  minDistOrigin,
  minDistBetween,
  avoidPoints = [],
  rng,
}) {
  const placed = [];
  const fits = (x, z) => {
    const fromOrigin = Math.hypot(x, z);
    if (fromOrigin > worldRadius || fromOrigin < minDistOrigin) return false;
    for (const avoid of avoidPoints) {
      if (Math.hypot(x - avoid.x, z - avoid.z) < avoid.radius) return false;
    }
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < minDistBetween) return false;
    }
    return true;
  };

  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_PROP; attempt++) {
      // Muestreo uniforme en el disco (sqrt evita apelmazar el centro)
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * worldRadius;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (!fits(x, z)) continue;
      placed.push({
        x,
        z,
        rotation: rng() * Math.PI * 2,
        scale: 0.8 + rng() * 0.5, // 0.8–1.3: variación sin gigantismos
      });
      break;
    }
  }
  return placed;
}
