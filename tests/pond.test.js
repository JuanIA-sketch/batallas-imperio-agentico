import { describe, it, expect } from 'vitest';
import { computePond } from '../src/Game/Logic/pond.js';
import { computeHousePlacements, housePads } from '../src/Game/Logic/housePlacement.js';
import { PLAZA_RADIUS } from '../src/Game/Logic/villageDressing.js';

/**
 * Estanque decorativo (pedido de Charly): plano de agua simple en el
 * anillo de exploración, sin física ni reflejos. Invariantes: vive en el
 * anillo, no pisa ni la meseta ni los cimientos de casas ni la placita
 * cercada, la vegetación acuática queda donde corresponde (nenúfares
 * DENTRO del agua, juncos y rocas al borde) y la colisión impide caminar
 * sobre el agua dejando tocar la orilla.
 */

describe('computePond', () => {
  const pond = computePond();
  const placements = computeHousePlacements();
  const well = placements.find((p) => p.assetId === 'kaykitWell');

  it('vive en el anillo de exploración, lejos de la meseta', () => {
    const r = Math.hypot(pond.x, pond.z);
    expect(r - pond.pad.radius).toBeGreaterThan(50); // ni el borde la toca
    expect(r + pond.pad.radius).toBeLessThan(95); // ni llega al risco
  });

  it('no se solapa con ningún cimiento de casa ni con la placita cercada', () => {
    for (const pad of housePads(placements)) {
      const dist = Math.hypot(pond.x - pad.x, pond.z - pad.z);
      expect(dist).toBeGreaterThan(pond.pad.radius + pad.radius + 1);
    }
    const toPlaza = Math.hypot(pond.x - well.x, pond.z - well.z);
    expect(toPlaza).toBeGreaterThan(pond.pad.radius + PLAZA_RADIUS + 1);
  });

  it('la colisión bloquea el agua pero deja pisar la orilla', () => {
    expect(pond.collisionRadius).toBeLessThan(pond.waterRadius);
    expect(pond.collisionRadius).toBeGreaterThan(pond.waterRadius - 1);
  });

  it('nenúfares DENTRO del agua; juncos y rocas en la orilla', () => {
    for (const item of pond.decor) {
      const dist = Math.hypot(item.x - pond.x, item.z - pond.z);
      if (item.onWater) {
        expect(dist).toBeLessThan(pond.waterRadius - 0.5);
      } else {
        expect(dist).toBeGreaterThan(pond.waterRadius - 0.3);
        expect(dist).toBeLessThan(pond.pad.radius + 1);
      }
      expect(typeof item.assetId).toBe('string');
      expect(item.scale).toBeGreaterThan(0);
    }
    expect(pond.decor.some((d) => d.onWater)).toBe(true);
    expect(pond.decor.some((d) => !d.onWater)).toBe(true);
  });

  it('determinista', () => {
    expect(computePond()).toEqual(pond);
  });
});
