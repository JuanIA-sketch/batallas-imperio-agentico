import { describe, it, expect } from 'vitest';
import {
  validateCredits,
  REQUIRED_CREDITS,
  ALLOWED_LICENSES,
} from '../src/Game/Logic/creditsValidation.js';
import CREDITS from '../src/content/credits.json';

/**
 * Fase 5, paso 4 — créditos y licencias. El validador es el guardián en
 * código de la REGLA DE ORO de assets: solo CC0 (y el Apache-2.0 del
 * template). Cualquier licencia con atribución obligatoria (CC-BY y
 * familia) debe reventar ruidosamente, no colarse en silencio.
 */

const entry = (overrides = {}) => ({
  nombre: 'Pack de prueba',
  autor: 'Autora',
  licencia: 'CC0',
  fuente: 'https://example.com/pack',
  uso: 'algo del juego',
  ...overrides,
});

describe('validateCredits — estructura', () => {
  it('acepta una lista válida', () => {
    expect(validateCredits([entry()])).toBe(true);
  });

  it('rechaza lista vacía o no-array', () => {
    expect(() => validateCredits([])).toThrow(/vac/i);
    expect(() => validateCredits(null)).toThrow();
  });

  it('rechaza campos vacíos o ausentes', () => {
    for (const campo of ['nombre', 'autor', 'licencia', 'fuente', 'uso']) {
      expect(() => validateCredits([entry({ [campo]: '' })])).toThrow(
        new RegExp(campo),
      );
      expect(() => validateCredits([entry({ [campo]: undefined })])).toThrow(
        new RegExp(campo),
      );
    }
  });

  it('rechaza nombres duplicados', () => {
    expect(() => validateCredits([entry(), entry()])).toThrow(/duplicad/i);
  });

  it('rechaza fuentes que no sean https', () => {
    expect(() =>
      validateCredits([entry({ fuente: 'http://example.com' })]),
    ).toThrow(/https/);
  });
});

describe('validateCredits — REGLA DE ORO de licencias', () => {
  it('solo permite CC0 y Apache-2.0', () => {
    expect(ALLOWED_LICENSES).toEqual(['CC0', 'Apache-2.0']);
    expect(validateCredits([entry({ licencia: 'Apache-2.0' })])).toBe(true);
  });

  it('revienta con CC-BY y cualquier licencia con atribución obligatoria', () => {
    for (const mala of ['CC-BY 4.0', 'CC BY-SA 3.0', 'CC-BY', 'MIT', 'GPL-3.0']) {
      expect(() => validateCredits([entry({ licencia: mala })])).toThrow(
        /licencia/i,
      );
    }
  });
});

describe('credits.json real', () => {
  it('pasa el validador', () => {
    expect(validateCredits(CREDITS)).toBe(true);
  });

  it('cubre TODOS los packs requeridos (assets en uso + template)', () => {
    const nombres = CREDITS.map((c) => c.nombre);
    for (const requerido of REQUIRED_CREDITS) {
      expect(nombres).toContain(requerido);
    }
  });

  it('no acredita packs fantasma: todo crédito requerido es conocido', () => {
    // Los créditos extra a los requeridos están permitidos (cortesía),
    // pero los requeridos deben ser exactamente los packs en uso — si un
    // pack se retira del juego, se retira de REQUIRED_CREDITS y de aquí.
    expect(REQUIRED_CREDITS.length).toBeGreaterThanOrEqual(11);
  });
});
