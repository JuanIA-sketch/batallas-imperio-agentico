import { describe, it, expect } from 'vitest';
import { scatterProps } from '../src/Game/Logic/scatter.js';

/**
 * Dispersión de props de ambiente (árboles/rocas) — lógica pura, rng
 * inyectado. Restricciones del mundo real:
 * - dentro del radio jugable (el suelo es 100×100: radio útil ~45);
 * - lejos del spawn (el jugador aparece en el origen);
 * - lejos de cada jefe Y su zona de batalla (avoidPoints con radio propio,
 *   ya escalado por el caller — los jefes grandes despejan más);
 * - separación mínima entre props (nada de bosques apelmazados);
 * - determinista para un rng dado, y sin bucles infinitos si no hay
 *   espacio: devuelve los que quepan.
 */

// rng determinista simple (mulberry32) para los tests
function seededRng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const BASE = {
  count: 30,
  worldRadius: 45,
  minDistOrigin: 8,
  minDistBetween: 4,
  avoidPoints: [
    { x: 10, z: 0, radius: 7 },
    { x: -25, z: 5, radius: 9 },
    { x: 0, z: 40, radius: 12 },
  ],
};

describe('scatterProps', () => {
  it('genera la cantidad pedida cuando hay espacio de sobra', () => {
    const props = scatterProps({ ...BASE, rng: seededRng(7) });
    expect(props).toHaveLength(30);
  });

  it('todos dentro del radio del mundo y fuera del radio del spawn', () => {
    const props = scatterProps({ ...BASE, rng: seededRng(7) });
    for (const p of props) {
      const fromOrigin = Math.hypot(p.x, p.z);
      expect(fromOrigin).toBeLessThanOrEqual(BASE.worldRadius);
      expect(fromOrigin).toBeGreaterThanOrEqual(BASE.minDistOrigin);
    }
  });

  it('ningún prop invade la zona de un jefe (avoidPoints con su radio)', () => {
    const props = scatterProps({ ...BASE, rng: seededRng(7) });
    for (const p of props) {
      for (const avoid of BASE.avoidPoints) {
        expect(dist(p, avoid)).toBeGreaterThanOrEqual(avoid.radius);
      }
    }
  });

  it('respeta la separación mínima entre props', () => {
    const props = scatterProps({ ...BASE, rng: seededRng(7) });
    for (let i = 0; i < props.length; i++) {
      for (let j = i + 1; j < props.length; j++) {
        expect(dist(props[i], props[j])).toBeGreaterThanOrEqual(
          BASE.minDistBetween,
        );
      }
    }
  });

  it('cada prop trae rotación y escala de variación (mundo menos clonado)', () => {
    const props = scatterProps({ ...BASE, rng: seededRng(7) });
    for (const p of props) {
      expect(p.rotation).toBeGreaterThanOrEqual(0);
      expect(p.rotation).toBeLessThan(Math.PI * 2);
      expect(p.scale).toBeGreaterThanOrEqual(0.8);
      expect(p.scale).toBeLessThanOrEqual(1.3);
    }
  });

  it('es determinista: mismo rng, mismo resultado', () => {
    const a = scatterProps({ ...BASE, rng: seededRng(42) });
    const b = scatterProps({ ...BASE, rng: seededRng(42) });
    expect(a).toEqual(b);
  });

  it('sin espacio suficiente devuelve los que caben, sin colgarse', () => {
    // Mundo minúsculo: entre el radio del spawn y el del mundo casi no
    // queda anillo útil — imposible colocar 30 con separación 4
    const props = scatterProps({
      ...BASE,
      worldRadius: 12,
      minDistOrigin: 10,
      rng: seededRng(7),
    });
    expect(props.length).toBeLessThan(30);
    for (const p of props) {
      const fromOrigin = Math.hypot(p.x, p.z);
      expect(fromOrigin).toBeLessThanOrEqual(12);
      expect(fromOrigin).toBeGreaterThanOrEqual(10);
    }
  });
});
