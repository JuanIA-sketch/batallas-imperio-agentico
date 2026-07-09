import { describe, it, expect } from 'vitest';
import { challengeAction } from '../src/Game/Logic/encounterInput.js';

/**
 * Decisión pura de las teclas de desafío sobre el aviso de proximidad.
 * REGRESIÓN (bug del cableado dual E/F, 6e037cc): World ejecutaba el
 * cuerpo del desafío en CADA frame — con un jefe en rango llamaba a
 * encounterBanner.hide() aunque no hubiera tecla, y el banner jamás se
 * veía. El contrato: si no hay flanco de tecla, la acción es null y
 * World no toca nada (ni banner ni batallas).
 */

const inRange = { bossId: 'umbral' };

describe('challengeAction', () => {
  it('REGRESIÓN: sin tecla pulsada y con jefe en rango → null (no esconder el banner)', () => {
    expect(
      challengeAction({
        eDown: false,
        fDown: false,
        prevE: false,
        prevF: false,
        ...inRange,
      }),
    ).toBeNull();
  });

  it('REGRESIÓN: tecla MANTENIDA (sin flanco de subida) → null en los frames siguientes', () => {
    expect(
      challengeAction({
        eDown: true,
        fDown: false,
        prevE: true,
        prevF: false,
        ...inRange,
      }),
    ).toBeNull();
    expect(
      challengeAction({
        eDown: false,
        fDown: true,
        prevE: false,
        prevF: true,
        ...inRange,
      }),
    ).toBeNull();
  });

  it('flanco de E con jefe en rango → batalla de preguntas', () => {
    expect(
      challengeAction({
        eDown: true,
        fDown: false,
        prevE: false,
        prevF: false,
        ...inRange,
      }),
    ).toEqual({ type: 'learn', bossId: 'umbral' });
  });

  it('flanco de F con jefe en rango → batalla libre', () => {
    expect(
      challengeAction({
        eDown: false,
        fDown: true,
        prevE: false,
        prevF: false,
        ...inRange,
      }),
    ).toEqual({ type: 'free', bossId: 'umbral' });
  });

  it('sin jefe en rango, ningún flanco hace nada', () => {
    expect(
      challengeAction({
        eDown: true,
        fDown: true,
        prevE: false,
        prevF: false,
        bossId: null,
      }),
    ).toBeNull();
  });

  it('flancos simultáneos: aprender tiene prioridad', () => {
    expect(
      challengeAction({
        eDown: true,
        fDown: true,
        prevE: false,
        prevF: false,
        ...inRange,
      }),
    ).toEqual({ type: 'learn', bossId: 'umbral' });
  });
});
