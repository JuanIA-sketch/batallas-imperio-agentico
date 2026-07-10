import { describe, it, expect } from 'vitest';
import {
  createTerrainHeight,
  PLATEAU_RADIUS,
  BLEND_RADIUS,
  HILL_AMPLITUDE,
  RIM_START,
  TERRACE_STEP,
} from '../src/Game/Logic/terrain.js';

/**
 * Terreno con elevación (Expansión del mundo, paso 1).
 * Contrato clave: la meseta de combate (r ≤ 50) es EXACTAMENTE y=0 —
 * cubre los anillos de jefes 10/25/40 más el arrastre del leash (40+9).
 * Fuera: blend suave 50→60, colinas caminables 60→95 y risco perimetral
 * (muro natural del mundo). Modo `terraced`: escalones cuantizados.
 */

const height = createTerrainHeight({ seed: 123 });

describe('createTerrainHeight — meseta de combate', () => {
  it('y=0 EXACTO en spawn, anillos de jefes y borde de la meseta', () => {
    expect(height(0, 0)).toBe(0);
    expect(height(10, 0)).toBe(0); // anillo nivel 0
    expect(height(0, 25)).toBe(0); // anillo nivel 1
    expect(height(-40, 0)).toBe(0); // anillo nivel 2
    // leash máximo: jefe en r=40 arrastrado 9 → r=49 sigue plano
    expect(height(49 * Math.cos(1.1), 49 * Math.sin(1.1))).toBe(0);
    const edge = PLATEAU_RADIUS - 0.01;
    expect(height(edge, 0)).toBe(0);
  });
});

describe('createTerrainHeight — determinismo', () => {
  it('misma semilla → mismo terreno; semilla distinta → terreno distinto', () => {
    const a = createTerrainHeight({ seed: 7 });
    const b = createTerrainHeight({ seed: 7 });
    const c = createTerrainHeight({ seed: 8 });
    let differs = false;
    for (let i = 0; i < 50; i++) {
      const x = 55 + (i % 10) * 4;
      const z = -30 + i * 1.3;
      expect(a(x, z)).toBe(b(x, z));
      if (Math.abs(a(x, z) - c(x, z)) > 1e-9) differs = true;
    }
    expect(differs).toBe(true);
  });
});

describe('createTerrainHeight — colinas caminables (modo suave)', () => {
  it('sin salto en el borde de la meseta ni pendientes de risco', () => {
    // Línea radial muestreada fino: ningún escalón brusco antes del rim
    const angle = 0.7;
    let prev = height(49 * Math.cos(angle), 49 * Math.sin(angle));
    for (let r = 49; r <= RIM_START - 1; r += 0.05) {
      const y = height(r * Math.cos(angle), r * Math.sin(angle));
      expect(Math.abs(y - prev)).toBeLessThanOrEqual(0.5);
      prev = y;
    }
  });

  it('las colinas quedan acotadas en [0, HILL_AMPLITUDE] y tienen relieve real', () => {
    let max = 0;
    for (let i = 0; i < 400; i++) {
      const r = BLEND_RADIUS + 2 + (i % 20) * 1.6;
      const angle = (i / 400) * Math.PI * 2;
      const y = height(r * Math.cos(angle), r * Math.sin(angle));
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(HILL_AMPLITUDE + 1e-9);
      max = Math.max(max, y);
    }
    expect(max).toBeGreaterThan(2); // no es una llanura disfrazada
  });
});

describe('createTerrainHeight — risco perimetral', () => {
  it('el borde del mundo sube muy por encima de cualquier colina', () => {
    const yRim = height(103, 0);
    expect(yRim).toBeGreaterThan(HILL_AMPLITUDE * 2);
    // y sube al alejarse: muro, no montículo
    expect(height(104, 0)).toBeGreaterThan(height(97, 0));
  });
});

describe('createTerrainHeight — pads de casas', () => {
  const pad = { x: 47.2, z: 59.5, radius: 4.5 }; // en el anillo (r≈76)
  const padded = createTerrainHeight({ seed: 123, pads: [pad] });
  const padY = height(pad.x, pad.z); // altura base en el centro del pad

  it('dentro del pad la altura es EXACTAMENTE la del centro', () => {
    expect(padded(pad.x, pad.z)).toBe(padY);
    expect(padded(pad.x + 3, pad.z)).toBe(padY);
    expect(padded(pad.x - 2, pad.z + 3)).toBe(padY);
  });

  it('el blend del borde es continuo (sin escalón al salir del pad)', () => {
    let prev = padded(pad.x + pad.radius - 0.5, pad.z);
    for (let d = pad.radius - 0.5; d < pad.radius + 6; d += 0.05) {
      const y = padded(pad.x + d, pad.z);
      expect(Math.abs(y - prev)).toBeLessThanOrEqual(0.5);
      prev = y;
    }
  });

  it('lejos del pad el terreno es idéntico al de base', () => {
    expect(padded(70, -40)).toBe(height(70, -40));
    expect(padded(0, 0)).toBe(0);
  });
});

describe('createTerrainHeight — modo terrazas', () => {
  const terraced = createTerrainHeight({ seed: 123, terraced: true });

  it('la meseta sigue siendo EXACTAMENTE 0', () => {
    expect(terraced(0, 0)).toBe(0);
    expect(terraced(35, -20)).toBe(0);
  });

  it('en la zona de colinas toda altura es múltiplo del escalón', () => {
    const levels = new Set();
    for (let i = 0; i < 300; i++) {
      const r = BLEND_RADIUS + 2 + (i % 15) * 2;
      const angle = (i / 300) * Math.PI * 2;
      const y = terraced(r * Math.cos(angle), r * Math.sin(angle));
      const steps = y / TERRACE_STEP;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
      levels.add(Math.round(steps));
    }
    expect(levels.size).toBeGreaterThan(2); // varios niveles, no uno solo
  });
});
