/**
 * Estanque decorativo — lógica pura, sin Three.js (pedido de Charly:
 * agua simple, sin física ni reflejos). Vive en el anillo de exploración
 * entre la aldea (∠0.9) y el molino (∠3.6), sobre su propio pad de
 * terreno (el cimiento plano lo aporta terrain.js, como las casas).
 *
 * El agua es un disco; la colisión es un círculo APENAS menor que el
 * agua: no se puede caminar sobre ella pero sí mojar los pies en la
 * orilla. La vegetación (nenúfares sobre el agua, juncos y rocas en el
 * borde) es puro vestido con offsets autorados.
 */

const POND_ANGLE = 2.2; // entre aldea y molino
const POND_DISTANCE = 70;

export function computePond() {
  const x = Math.cos(POND_ANGLE) * POND_DISTANCE;
  const z = Math.sin(POND_ANGLE) * POND_DISTANCE;
  const waterRadius = 5.6;

  // Vestido: nenúfares flotando (onWater: la Y del render es la lámina
  // de agua) y juncos/rocas del inventario CC0 existente en la orilla.
  const edge = (angle, dist, item) => ({
    ...item,
    x: x + Math.cos(angle) * dist,
    z: z + Math.sin(angle) * dist,
  });
  const decor = [
    edge(0.6, 2.1, { assetId: 'kaykitWaterlily', scale: 4, rotation: 0.8, onWater: true }),
    edge(2.9, 3.2, { assetId: 'kaykitWaterlily', scale: 4, rotation: 2.4, onWater: true }),
    edge(4.4, 1.4, { assetId: 'kaykitWaterlily', scale: 3.4, rotation: 4.1, onWater: true }),
    edge(1.4, 5.9, { assetId: 'kaykitWaterplant', scale: 4, rotation: 1.1, onWater: false }),
    edge(3.6, 6.1, { assetId: 'kaykitWaterplant', scale: 4, rotation: 3.0, onWater: false }),
    edge(5.5, 6.0, { assetId: 'kaykitWaterplant', scale: 3.6, rotation: 5.2, onWater: false }),
    edge(0.2, 6.2, { assetId: 'natureRockA', scale: 1.4, rotation: 2.2, onWater: false }),
    edge(2.4, 6.0, { assetId: 'natureRockC', scale: 1.2, rotation: 0.5, onWater: false }),
  ];

  return {
    x,
    z,
    waterRadius,
    collisionRadius: waterRadius - 0.4, // la orilla se pisa, el agua no
    pad: { x, z, radius: waterRadius + 1.9 },
    decor,
  };
}
