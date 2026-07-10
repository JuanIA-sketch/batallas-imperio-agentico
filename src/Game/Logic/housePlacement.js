/**
 * Colocación de casas del anillo de exploración — lógica pura, sin
 * Three.js (Expansión, paso 5). El layout es AUTORADO (no aleatorio):
 * una aldea de 4 estructuras en la ladera noreste y 2 hitos sueltos que
 * dan rumbo al paseo. En polares para razonar en términos del anillo;
 * los tests validan las invariantes (anillo 60-90, pads sin solape,
 * determinismo) en vez de confiar en el ojo.
 *
 * Cada casa define:
 * - assetId/scale: modelo KayKit Medieval Hexagon (escala hex-tile ~1u
 *   → ×4-5 para el mundo).
 * - padRadius: cimiento plano que terrain.js integra como pad.
 * - collisionRadius: círculo sólido para pushOutOfObstacles (menor que
 *   el pad: se puede caminar el patio, no atravesar el muro).
 * - rotation: fachada hacia la plaza / hacia la meseta.
 */

// Aldea centrada en ∠0.9 rad (ladera NE, r≈70): taberna al fondo, dos
// hogares flanqueando y el pozo en medio como plaza.
const LAYOUT = [
  { assetId: 'kaykitTavern', angle: 0.9, r: 76, rotation: 0.9 + Math.PI, scale: 4.0, padRadius: 4.5, collisionRadius: 3.0 },
  { assetId: 'kaykitHomeA', angle: 0.78, r: 68, rotation: 0.78, scale: 4.5, padRadius: 3.5, collisionRadius: 2.2 },
  { assetId: 'kaykitHomeB', angle: 1.02, r: 68, rotation: 1.02, scale: 3.8, padRadius: 3.5, collisionRadius: 2.3 },
  { assetId: 'kaykitWell', angle: 0.9, r: 67, rotation: 0, scale: 3.5, padRadius: 2.5, collisionRadius: 1.4 },
  // Hitos sueltos: el molino corona una colina al oeste; un hogar
  // apartado al sur da destino al paseo largo.
  { assetId: 'kaykitWindmill', angle: 3.6, r: 82, rotation: 3.6 + Math.PI, scale: 5.0, padRadius: 4.5, collisionRadius: 2.8 },
  { assetId: 'kaykitHomeA', angle: 5.2, r: 74, rotation: 5.2 + Math.PI, scale: 4.5, padRadius: 3.5, collisionRadius: 2.2 },
];

export function computeHousePlacements() {
  return LAYOUT.map((spec) => ({
    assetId: spec.assetId,
    x: Math.cos(spec.angle) * spec.r,
    z: Math.sin(spec.angle) * spec.r,
    rotation: spec.rotation,
    scale: spec.scale,
    padRadius: spec.padRadius,
    collisionRadius: spec.collisionRadius,
  }));
}

/** Pads de cimiento para createTerrainHeight({ pads }). */
export function housePads(placements) {
  return placements.map((p) => ({ x: p.x, z: p.z, radius: p.padRadius }));
}
