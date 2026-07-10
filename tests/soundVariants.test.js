import { describe, it, expect } from 'vitest';
import { pickVariant } from '../src/Game/Logic/soundVariants.js';

/**
 * Variación aleatoria de SFX (golpes/swings): rotar entre variantes para
 * evitar la fatiga del sample único, SIN repetir jamás la misma variante
 * dos veces seguidas (la repetición inmediata es lo que más se nota).
 * rng inyectado = determinista y testeable.
 */

const VARIANTS = ['a', 'b', 'c', 'd'];

describe('pickVariant', () => {
  it('devuelve siempre una variante válida con su índice', () => {
    for (let i = 0; i < 50; i++) {
      const rng = () => (i % 10) / 10;
      const { index, id } = pickVariant(VARIANTS, rng, -1);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(VARIANTS.length);
      expect(id).toBe(VARIANTS[index]);
    }
  });

  it('NUNCA repite la variante anterior (si hay más de una)', () => {
    for (let last = 0; last < VARIANTS.length; last++) {
      for (let roll = 0; roll < 20; roll++) {
        const rng = () => roll / 20;
        const { index } = pickVariant(VARIANTS, rng, last);
        expect(index).not.toBe(last);
      }
    }
  });

  it('con una sola variante siempre la devuelve (aunque sea la anterior)', () => {
    const { index, id } = pickVariant(['solo'], () => 0.99, 0);
    expect(index).toBe(0);
    expect(id).toBe('solo');
  });

  it('determinista: mismo rng → misma elección', () => {
    const a = pickVariant(VARIANTS, () => 0.6, 1);
    const b = pickVariant(VARIANTS, () => 0.6, 1);
    expect(a).toEqual(b);
  });
});
