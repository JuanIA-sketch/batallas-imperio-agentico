/**
 * Colocación de jefes en el mundo abierto — lógica pura, sin Three.js.
 *
 * Cada nivel de dificultad vive en un anillo alrededor del spawn (origen):
 * los básicos cerca y nítidos, los avanzados lejos, fundidos en la niebla
 * lineal Fog(15, 60) hasta que el jugador se acerca. Dentro de cada anillo
 * los jefes se reparten con separación angular uniforme, y cada anillo
 * arranca con un offset distinto para que no queden alineados radialmente.
 */

// Escala visual por nivel de dificultad — el único lugar donde se calibra.
// Los modelos KayKit tienen el origen en los pies: escalar no los despega
// del suelo. Nivel 0 (minions) tamaño normal; los pesados de la niebla,
// imponentes.
export const SCALE_BY_LEVEL = { 0: 1.0, 1: 1.35, 2: 1.8 };

export const DEFAULT_PLACEMENT = {
  // Radios elegidos contra la niebla Fog(near=15, far=60):
  // nivel 0 → 10 (0% fog, visibles desde el spawn)
  // nivel 1 → 25 (~22% fundidos, siluetas)
  // nivel 2 → 40 (~56% fundidos, emergen de la oscuridad)
  radiusByLevel: { 0: 10, 1: 25, 2: 40 },
  angleOffsetByLevel: { 0: 0, 1: Math.PI / 3, 2: Math.PI / 4 },
};

export function computeBossPositions(bosses, config = DEFAULT_PLACEMENT) {
  const positions = {};
  const levels = [...new Set(bosses.map((b) => b.nivel))];

  for (const nivel of levels) {
    // Orden alfabético por id: el resultado no depende del orden de entrada
    const ring = bosses
      .filter((b) => b.nivel === nivel)
      .sort((a, b) => a.id.localeCompare(b.id));

    const radius = config.radiusByLevel[nivel];
    const offset = config.angleOffsetByLevel[nivel] ?? 0;

    ring.forEach((boss, i) => {
      const angle = offset + (i / ring.length) * 2 * Math.PI;
      positions[boss.id] = {
        x: radius * Math.cos(angle),
        z: radius * Math.sin(angle),
      };
    });
  }

  return positions;
}
