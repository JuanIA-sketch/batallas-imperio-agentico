/**
 * Vestido de la aldea — lógica pura, sin Three.js. Genera el layout de
 * cercas, faroles, clutter y caminos ALREDEDOR de las casas de
 * housePlacement.js: puramente visual (pedido de Charly: habitado sin
 * interiores ni interactividad).
 *
 * - Cerca perimetral de la placita: anillo de tramos tangentes alrededor
 *   del pozo con DOS entradas (hacia el exterior de la aldea y hacia la
 *   meseta de combate).
 * - Caminos: polilíneas de puntos (el render las convierte en cintas
 *   pegadas al terreno) del pozo a cada casa y bajando hacia la meseta.
 * - Faroles y clutter: autorados con offsets respecto a su casa ancla,
 *   siempre FUERA del círculo de colisión de la casa (invariante
 *   testeada — nada incrustado en muros).
 */

import { computeHousePlacements } from './housePlacement.js';

export const PLAZA_RADIUS = 14.5; // desde el pozo: encierra taberna y hogares
const FENCE_SEGMENT_LENGTH = 2.2; // fence.glb mide 1.0 de largo × escala 2.2
const PATH_SPACING = 1.5;

// Entradas de la cerca (ángulos desde el pozo): hacia afuera de la aldea
// (0.9 = la dirección radial de la aldea) y hacia la meseta (≈4.04 =
// mirando al origen del mundo desde el pozo).
const GAPS = [
  { angle: 0.9, halfWidth: 0.2 },
  { angle: 4.04, halfWidth: 0.25 },
];

function angularDistance(a, b) {
  let delta = Math.abs(a - b) % (Math.PI * 2);
  if (delta > Math.PI) delta = Math.PI * 2 - delta;
  return delta;
}

/** Punto a `dist` de `from` en dirección a `to`. */
function toward(from, to, dist) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dz);
  return { x: from.x + (dx / len) * dist, z: from.z + (dz / len) * dist };
}

/**
 * Anillo de tramos de cerca: centros sobre el círculo, rotación tangente
 * (rotation.y = −ángulo: el +Z local queda perpendicular al radio), y
 * los tramos que caen en un hueco simplemente no existen.
 */
export function computeFenceRing({ center, radius, segmentLength, gaps = [] }) {
  const count = Math.floor((Math.PI * 2 * radius) / segmentLength);
  const segments = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    if (gaps.some((gap) => angularDistance(angle, gap.angle) <= gap.halfWidth)) {
      continue;
    }
    segments.push({
      x: center.x + Math.cos(angle) * radius,
      z: center.z + Math.sin(angle) * radius,
      rotation: -angle,
    });
  }
  return segments;
}

/** Puntos de a → b, extremos incluidos, separados ≤ spacing. */
export function computePathPoints(a, b, spacing) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(1, Math.ceil(dist / spacing));
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
  }
  return points;
}

export function computeVillageDressing() {
  const placements = computeHousePlacements();
  const [tavern, homeA, homeB, well, windmill, homeFar] = placements;
  const center = { x: well.x, z: well.z };

  const fences = computeFenceRing({
    center,
    radius: PLAZA_RADIUS,
    segmentLength: FENCE_SEGMENT_LENGTH,
    gaps: GAPS,
  });

  // Faroles: uno en la placita, uno a la puerta de la taberna y uno en
  // cada hito suelto — el offset parte del borde de colisión de la casa.
  const lantern = (pos, rotation = 0) => ({
    assetId: 'ftLantern',
    scale: 2,
    collisionRadius: 0.35,
    rotation,
    ...pos,
  });
  const lanterns = [
    lantern({ x: well.x + 2.2, z: well.z + 1.5 }),
    lantern(toward(tavern, well, tavern.collisionRadius + 1.2)),
    lantern(toward(windmill, { x: 0, z: 0 }, windmill.collisionRadius + 1.5)),
    lantern(toward(homeFar, { x: 0, z: 0 }, homeFar.collisionRadius + 1.2)),
  ];

  // Clutter: mercancía a la puerta de la taberna, leña junto al hogar A,
  // carretilla y saco en el B, sacos en la placita y la carreta grande
  // aparcada junto a la entrada que baja a la meseta.
  // Marco de la puerta de la taberna: `dir` apunta HACIA la placita y
  // `perp` es su lateral — el clutter se abre en abanico frente a la
  // puerta, nunca de vuelta hacia el muro (invariante de colisión).
  const tavernDoor = toward(tavern, well, tavern.collisionRadius + 1.0);
  const doorLen = Math.hypot(well.x - tavern.x, well.z - tavern.z);
  const dir = {
    x: (well.x - tavern.x) / doorLen,
    z: (well.z - tavern.z) / doorLen,
  };
  const perp = { x: -dir.z, z: dir.x };
  const atDoor = (side, forward) => ({
    x: tavernDoor.x + perp.x * side + dir.x * forward,
    z: tavernDoor.z + perp.z * side + dir.z * forward,
  });
  const mesetaGate = {
    x: well.x + Math.cos(GAPS[1].angle) * (PLAZA_RADIUS - 2.5),
    z: well.z + Math.sin(GAPS[1].angle) * (PLAZA_RADIUS - 2.5),
  };
  const props = [
    { assetId: 'kaykitBarrel', scale: 4.5, collisionRadius: 0.5, rotation: 0.4, ...atDoor(1.2, 0.2) },
    { assetId: 'kaykitBarrel', scale: 4.5, collisionRadius: 0.5, rotation: 2.1, ...atDoor(2.0, 0.6) },
    { assetId: 'kaykitCrateBig', scale: 4.5, collisionRadius: 0.55, rotation: 0.9, ...atDoor(-1.4, 0.3) },
    { assetId: 'kaykitCrateOpen', scale: 4.5, collisionRadius: 0.55, rotation: 2.6, ...atDoor(-2.2, 0.7) },
    { assetId: 'kaykitLumber', scale: 4.5, collisionRadius: 0.9, rotation: 1.6, ...toward(homeA, well, homeA.collisionRadius + 1.4) },
    { assetId: 'kaykitWheelbarrow', scale: 4.5, collisionRadius: 0.6, rotation: 3.4, ...toward(homeB, well, homeB.collisionRadius + 1.3) },
    { assetId: 'kaykitSack', scale: 4.5, collisionRadius: 0, rotation: 0.2, x: well.x - 1.6, z: well.z - 2.0 },
    { assetId: 'kaykitSack', scale: 4.5, collisionRadius: 0, rotation: 1.9, x: well.x - 2.3, z: well.z - 1.3 },
    { assetId: 'ftCart', scale: 2.2, collisionRadius: 1.2, rotation: GAPS[1].angle + Math.PI / 2, ...mesetaGate },
  ];

  // Caminos: del pozo a cada casa (la cinta muere bajo el edificio) y
  // bajando hacia la meseta por la entrada sur (termina en r=51, ya en
  // el blend hacia la pradera plana).
  const wellRadius = Math.hypot(well.x, well.z);
  const mesetaEnd = {
    x: well.x * (51 / wellRadius),
    z: well.z * (51 / wellRadius),
  };
  const paths = [
    computePathPoints(center, { x: tavern.x, z: tavern.z }, PATH_SPACING),
    computePathPoints(center, { x: homeA.x, z: homeA.z }, PATH_SPACING),
    computePathPoints(center, { x: homeB.x, z: homeB.z }, PATH_SPACING),
    computePathPoints(center, mesetaEnd, PATH_SPACING),
  ];

  return { fences, lanterns, props, paths };
}
