import { describe, it, expect } from 'vitest';
import { computeHousePlacements, housePads } from '../src/Game/Logic/housePlacement.js';

/**
 * Colocación de casas (Expansión, paso 5): layout AUTORADO en polares
 * (aldea de 4 + 2 hitos sueltos), validado por estas invariantes en vez
 * de confiar en el ojo: todo en el anillo de exploración, pads sin
 * solaparse (cada pad aplana el terreno a SU altura: dos pads encimados
 * crearían una costura) y determinismo total.
 */

const RING_INNER = 60;
const RING_OUTER = 90;

describe('computeHousePlacements', () => {
  const placements = computeHousePlacements();

  it('hay aldea + hitos: al menos 5 estructuras, cada una con asset y escala', () => {
    expect(placements.length).toBeGreaterThanOrEqual(5);
    for (const p of placements) {
      expect(typeof p.assetId).toBe('string');
      expect(p.scale).toBeGreaterThan(0);
      expect(p.padRadius).toBeGreaterThan(0);
      expect(p.collisionRadius).toBeGreaterThan(0);
    }
  });

  it('todas dentro del anillo de exploración', () => {
    for (const p of placements) {
      const r = Math.hypot(p.x, p.z);
      expect(r).toBeGreaterThanOrEqual(RING_INNER);
      expect(r).toBeLessThanOrEqual(RING_OUTER);
    }
  });

  it('los pads no se solapan (separación ≥ suma de radios + 1)', () => {
    for (let i = 0; i < placements.length; i++) {
      for (let j = i + 1; j < placements.length; j++) {
        const a = placements[i];
        const b = placements[j];
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        expect(dist).toBeGreaterThanOrEqual(a.padRadius + b.padRadius + 1);
      }
    }
  });

  it('determinista: dos llamadas devuelven lo mismo', () => {
    expect(computeHousePlacements()).toEqual(placements);
  });
});

describe('housePads', () => {
  it('deriva un pad por casa con su radio', () => {
    const placements = computeHousePlacements();
    const pads = housePads(placements);
    expect(pads).toHaveLength(placements.length);
    pads.forEach((pad, i) => {
      expect(pad).toEqual({
        x: placements[i].x,
        z: placements[i].z,
        radius: placements[i].padRadius,
      });
    });
  });
});
