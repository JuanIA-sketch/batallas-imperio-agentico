import { describe, it, expect } from 'vitest';
import {
  computeBossPositions,
  DEFAULT_PLACEMENT,
  SCALE_BY_LEVEL,
} from '../src/Game/Logic/bossPlacement.js';

/**
 * Colocación en el mundo abierto: los jefes de nivel 0 aparecen cerca del
 * spawn (origen), los avanzados más lejos — la niebla lineal Fog(15, 60)
 * hace que los lejanos emerjan de la oscuridad al acercarse.
 */

const BOSSES = [
  { id: 'umbral', nivel: 0 },
  { id: 'centinela', nivel: 0 },
  { id: 'escriba', nivel: 0 },
  { id: 'oraculo', nivel: 1 },
  { id: 'contador', nivel: 1 },
  { id: 'alucinador', nivel: 1 },
  { id: 'orquestador', nivel: 2 },
  { id: 'memoria', nivel: 2 },
  { id: 'herrero', nivel: 2 },
  { id: 'bibliotecario', nivel: 2 },
];

const dist = (p) => Math.hypot(p.x, p.z);

describe('computeBossPositions', () => {
  const positions = computeBossPositions(BOSSES, DEFAULT_PLACEMENT);

  it('devuelve una posición {x, z} por cada jefe', () => {
    expect(Object.keys(positions).sort()).toEqual(
      BOSSES.map((b) => b.id).sort(),
    );
    for (const p of Object.values(positions)) {
      expect(typeof p.x).toBe('number');
      expect(typeof p.z).toBe('number');
    }
  });

  it('cada jefe queda exactamente en el radio de su nivel', () => {
    for (const boss of BOSSES) {
      const r = DEFAULT_PLACEMENT.radiusByLevel[boss.nivel];
      expect(dist(positions[boss.id])).toBeCloseTo(r, 5);
    }
  });

  it('los radios por defecto explotan la niebla Fog(15, 60): nivel 0 nítido (<15), nivel 2 fundido', () => {
    expect(DEFAULT_PLACEMENT.radiusByLevel[0]).toBeLessThan(15);
    expect(DEFAULT_PLACEMENT.radiusByLevel[2]).toBeGreaterThan(30);
    // y todos dentro del piso de 100×100 (half = 50)
    for (const r of Object.values(DEFAULT_PLACEMENT.radiusByLevel)) {
      expect(r).toBeLessThan(50);
    }
  });

  it('todo jefe de nivel superior está estrictamente más lejos que cualquiera de nivel inferior', () => {
    for (const a of BOSSES) {
      for (const b of BOSSES) {
        if (a.nivel < b.nivel) {
          expect(dist(positions[a.id])).toBeLessThan(dist(positions[b.id]));
        }
      }
    }
  });

  it('los jefes de un mismo nivel quedan repartidos con separación angular uniforme', () => {
    for (const nivel of [0, 1, 2]) {
      const ids = BOSSES.filter((b) => b.nivel === nivel).map((b) => b.id);
      const angles = ids
        .map((id) => Math.atan2(positions[id].z, positions[id].x))
        .sort((a, b) => a - b);
      const expected = (2 * Math.PI) / ids.length;
      for (let i = 1; i < angles.length; i++) {
        expect(angles[i] - angles[i - 1]).toBeCloseTo(expected, 5);
      }
    }
  });

  it('ningún par de jefes queda a menos de 8 unidades entre sí', () => {
    const ids = BOSSES.map((b) => b.id);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = positions[ids[i]];
        const b = positions[ids[j]];
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('la escala visual crece con el nivel: minions normales, pesados los más grandes', () => {
    expect(SCALE_BY_LEVEL[0]).toBeLessThan(SCALE_BY_LEVEL[1]);
    expect(SCALE_BY_LEVEL[1]).toBeLessThan(SCALE_BY_LEVEL[2]);
    // nivel 0 en tamaño normal (no encogidos)
    expect(SCALE_BY_LEVEL[0]).toBeGreaterThanOrEqual(1);
    // hay escala definida para cada nivel del juego
    expect(Object.keys(SCALE_BY_LEVEL).sort()).toEqual(['0', '1', '2']);
  });

  it('es determinista: misma entrada, mismas posiciones', () => {
    expect(computeBossPositions(BOSSES, DEFAULT_PLACEMENT)).toEqual(positions);
  });

  it('no depende del orden del array de entrada', () => {
    const shuffled = [...BOSSES].reverse();
    expect(computeBossPositions(shuffled, DEFAULT_PLACEMENT)).toEqual(
      positions,
    );
  });
});
