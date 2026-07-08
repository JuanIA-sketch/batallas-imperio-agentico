import { describe, it, expect } from 'vitest';
import {
  distanceXZ,
  findNearestBossInRange,
  availableBosses,
  EncounterSensor,
} from '../src/Game/Logic/proximity.js';

describe('distanceXZ', () => {
  it('calcula distancia euclidiana en el plano XZ', () => {
    expect(distanceXZ({ x: 0, z: 0 }, { x: 3, z: 4 })).toBeCloseTo(5);
    expect(distanceXZ({ x: -1, z: -1 }, { x: -1, z: -1 })).toBe(0);
  });
});

describe('findNearestBossInRange', () => {
  const positions = {
    cerca: { x: 2, z: 0 },
    media: { x: 0, z: 5 },
    lejos: { x: 30, z: 0 },
  };

  it('devuelve el jefe más cercano dentro del rango', () => {
    const hit = findNearestBossInRange({ x: 0, z: 0 }, positions, 10);
    expect(hit.id).toBe('cerca');
    expect(hit.distance).toBeCloseTo(2);
  });

  it('devuelve null si ninguno está en rango', () => {
    expect(findNearestBossInRange({ x: 0, z: 0 }, positions, 1)).toBeNull();
  });

  it('excluye a los jefes indicados (p. ej. derrotados)', () => {
    const hit = findNearestBossInRange({ x: 0, z: 0 }, positions, 10, [
      'cerca',
    ]);
    expect(hit.id).toBe('media');
  });

  it('con mapa vacío devuelve null', () => {
    expect(findNearestBossInRange({ x: 0, z: 0 }, {}, 10)).toBeNull();
  });

  describe('con escala por jefe (jefes grandes disparan más lejos)', () => {
    it('un jefe con escala 2 entra en rango a distancia range×2 y reporta distancia normalizada', () => {
      const positions = { grande: { x: 4, z: 0 } };
      const scaleById = { grande: 2 };
      // range 2.5 → alcance efectivo 5; distancia cruda 4 → normalizada 2
      const hit = findNearestBossInRange(
        { x: 0, z: 0 },
        positions,
        2.5,
        [],
        scaleById,
      );
      expect(hit.id).toBe('grande');
      expect(hit.distance).toBeCloseTo(2);
    });

    it('sin entrada en scaleById, el jefe usa escala 1 (comportamiento actual)', () => {
      const positions = { normal: { x: 4, z: 0 } };
      expect(
        findNearestBossInRange({ x: 0, z: 0 }, positions, 2.5, [], {}),
      ).toBeNull();
    });

    it('el más cercano se decide por distancia normalizada, no cruda', () => {
      const positions = {
        chico: { x: 2, z: 0 }, // escala 1 → normalizada 2
        grande: { x: 3, z: 0 }, // escala 2 → normalizada 1.5
      };
      const hit = findNearestBossInRange(
        { x: 0, z: 0 },
        positions,
        10,
        [],
        { grande: 2 },
      );
      expect(hit.id).toBe('grande');
      expect(hit.distance).toBeCloseTo(1.5);
    });
  });
});

describe('availableBosses', () => {
  const bosses = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('mundo abierto: sin derrotados, todos disponibles', () => {
    expect(availableBosses(bosses, [])).toEqual(bosses);
  });

  it('excluye a los derrotados', () => {
    expect(availableBosses(bosses, ['b']).map((b) => b.id)).toEqual([
      'a',
      'c',
    ]);
  });

  it('no muta el array original', () => {
    availableBosses(bosses, ['a']);
    expect(bosses).toHaveLength(3);
  });
});

describe('EncounterSensor (histéresis)', () => {
  const near = (d) => ({ id: 'jefe1', distance: d });

  it('dispara "enter" UNA sola vez al entrar en triggerRadius', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    expect(s.update(near(5))).toBeNull(); // fuera
    expect(s.update(near(2))).toBe('enter'); // entra → dispara
    expect(s.update(near(1))).toBeNull(); // sigue dentro → no repite
    expect(s.update(near(2.4))).toBeNull();
  });

  it('NO se re-arma en la zona intermedia (entre trigger y rearm)', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    s.update(near(2)); // dispara
    expect(s.update(near(3.5))).toBeNull(); // salió del trigger pero no del rearm
    expect(s.update(near(2))).toBeNull(); // vuelve a entrar → sigue desarmado
  });

  it('se re-arma al salir del rearmRadius y vuelve a disparar al entrar', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    s.update(near(2)); // dispara
    expect(s.update(near(5))).toBeNull(); // sale → re-arma
    expect(s.update(near(2))).toBe('enter'); // dispara de nuevo
  });

  it('sin jefe cerca (null) re-arma el sensor', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    s.update(near(2)); // dispara
    expect(s.update(null)).toBeNull(); // nadie en rango → re-arma
    expect(s.update(near(2))).toBe('enter');
  });

  it('cambiar de jefe re-arma: puede disparar por el nuevo', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    expect(s.update({ id: 'jefe1', distance: 2 })).toBe('enter');
    expect(s.update({ id: 'jefe2', distance: 2 })).toBe('enter');
  });

  it('expone el id del jefe que disparó', () => {
    const s = new EncounterSensor({ triggerRadius: 2.5, rearmRadius: 4 });
    s.update(near(2));
    expect(s.currentBossId).toBe('jefe1');
  });
});
