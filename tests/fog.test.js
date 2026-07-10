import { describe, it, expect } from 'vitest';
import {
  fogFarForPlayerRadius,
  FOG_NEAR,
  FOG_FAR_COMBATE,
  FOG_FAR_EXPLORACION,
} from '../src/Game/Logic/fog.js';

/**
 * Niebla dinámica (pedido de Charly): el mundo agrandado se sentía ciego
 * con far=60 fijo. DENTRO de la meseta de combate el far queda EXACTO en
 * 60 — la revelación progresiva de jefes (nítidos→siluetas→emergen,
 * anillos 10/25/40 de Fase 2) depende de ese valor y no se toca. Al
 * salir, la vista se abre hasta 150 para ver aldea/molino/colinas.
 */

describe('fogFarForPlayerRadius', () => {
  it('en TODA la meseta de combate el far es EXACTAMENTE el calibrado (60)', () => {
    expect(fogFarForPlayerRadius(0)).toBe(FOG_FAR_COMBATE); // spawn
    expect(fogFarForPlayerRadius(10)).toBe(FOG_FAR_COMBATE); // anillo 0
    expect(fogFarForPlayerRadius(25)).toBe(FOG_FAR_COMBATE); // anillo 1
    expect(fogFarForPlayerRadius(40)).toBe(FOG_FAR_COMBATE); // anillo 2
    expect(fogFarForPlayerRadius(49)).toBe(FOG_FAR_COMBATE); // leash máximo
    expect(fogFarForPlayerRadius(50)).toBe(FOG_FAR_COMBATE);
  });

  it('en el anillo de exploración la vista se abre del todo (150)', () => {
    expect(fogFarForPlayerRadius(62)).toBe(FOG_FAR_EXPLORACION);
    expect(fogFarForPlayerRadius(76)).toBe(FOG_FAR_EXPLORACION); // aldea
    expect(fogFarForPlayerRadius(97)).toBe(FOG_FAR_EXPLORACION); // borde
  });

  it('la transición es continua y monótona (sin saltos al cruzar el borde)', () => {
    let prev = fogFarForPlayerRadius(49);
    for (let r = 49; r <= 63; r += 0.1) {
      const far = fogFarForPlayerRadius(r);
      expect(far).toBeGreaterThanOrEqual(prev - 1e-9); // nunca retrocede
      expect(far - prev).toBeLessThan(2); // paso de 0.1u → cambio suave
      prev = far;
    }
  });

  it('las constantes conservan la relación near < far combate < far exploración', () => {
    expect(FOG_NEAR).toBe(15); // el zoom máximo de la chase cam es 10
    expect(FOG_FAR_COMBATE).toBe(60); // calibrado Fase 2 — inamovible
    expect(FOG_FAR_EXPLORACION).toBeGreaterThan(FOG_FAR_COMBATE * 2);
  });
});
