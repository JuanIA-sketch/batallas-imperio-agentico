import { describe, it, expect } from 'vitest';
import {
  computeMoveVector,
  computeFacingAngle,
  integratePosition,
  isMoving,
  isSprinting,
  resolveMovementState,
} from '../src/Game/Logic/movement.js';

/**
 * Convención de coordenadas (la de Three.js + OrbitControls):
 * - cameraYaw es el ángulo azimutal de la cámara (controls.getAzimuthalAngle()):
 *   0 = cámara parada en +Z mirando hacia −Z.
 * - "Adelante" (W) siempre significa alejarse de la cámara.
 * - El vector devuelto es {x, z} normalizado (o cero).
 */

const keys = (...pressed) =>
  Object.fromEntries(pressed.map((k) => [k, true]));

describe('computeMoveVector', () => {
  it('sin teclas devuelve vector cero', () => {
    expect(computeMoveVector({}, 0)).toEqual({ x: 0, z: 0 });
  });

  it('W con cámara en el azimut 0 mueve hacia −Z (alejarse de la cámara)', () => {
    const v = computeMoveVector(keys('w'), 0);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(-1);
  });

  it('S retrocede hacia la cámara (+Z con azimut 0)', () => {
    const v = computeMoveVector(keys('s'), 0);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(1);
  });

  it('D mueve a la derecha de la cámara (+X con azimut 0)', () => {
    const v = computeMoveVector(keys('d'), 0);
    expect(v.x).toBeCloseTo(1);
    expect(v.z).toBeCloseTo(0);
  });

  it('A mueve a la izquierda de la cámara (−X con azimut 0)', () => {
    const v = computeMoveVector(keys('a'), 0);
    expect(v.x).toBeCloseTo(-1);
    expect(v.z).toBeCloseTo(0);
  });

  it('las flechas funcionan igual que WASD', () => {
    expect(computeMoveVector(keys('arrowup'), 0)).toEqual(
      computeMoveVector(keys('w'), 0),
    );
    expect(computeMoveVector(keys('arrowdown'), 0)).toEqual(
      computeMoveVector(keys('s'), 0),
    );
    expect(computeMoveVector(keys('arrowleft'), 0)).toEqual(
      computeMoveVector(keys('a'), 0),
    );
    expect(computeMoveVector(keys('arrowright'), 0)).toEqual(
      computeMoveVector(keys('d'), 0),
    );
  });

  it('la diagonal W+D está normalizada (|v| = 1)', () => {
    const v = computeMoveVector(keys('w', 'd'), 0);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(1);
    expect(v.x).toBeCloseTo(Math.SQRT1_2);
    expect(v.z).toBeCloseTo(-Math.SQRT1_2);
  });

  it('teclas opuestas se cancelan', () => {
    expect(computeMoveVector(keys('w', 's'), 0)).toEqual({ x: 0, z: 0 });
    expect(computeMoveVector(keys('a', 'd'), 0)).toEqual({ x: 0, z: 0 });
  });

  it('el movimiento es relativo a la cámara: con azimut π/2 (cámara en +X), W mueve hacia −X', () => {
    const v = computeMoveVector(keys('w'), Math.PI / 2);
    expect(v.x).toBeCloseTo(-1);
    expect(v.z).toBeCloseTo(0);
  });

  it('con azimut π/2, D mueve hacia −Z', () => {
    const v = computeMoveVector(keys('d'), Math.PI / 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(-1);
  });

  it('teclas ajenas al movimiento se ignoran', () => {
    expect(computeMoveVector(keys('q', 'e', ' '), 0)).toEqual({ x: 0, z: 0 });
  });
});

describe('computeFacingAngle', () => {
  it('mirando hacia +Z el ángulo es 0 (convención GLTF: el modelo nace mirando +Z)', () => {
    expect(computeFacingAngle({ x: 0, z: 1 })).toBeCloseTo(0);
  });

  it('mirando hacia +X el ángulo es π/2', () => {
    expect(computeFacingAngle({ x: 1, z: 0 })).toBeCloseTo(Math.PI / 2);
  });

  it('mirando hacia −Z el ángulo es ±π', () => {
    expect(Math.abs(computeFacingAngle({ x: 0, z: -1 }))).toBeCloseTo(Math.PI);
  });

  it('mirando hacia −X el ángulo es −π/2', () => {
    expect(computeFacingAngle({ x: -1, z: 0 })).toBeCloseTo(-Math.PI / 2);
  });

  it('la diagonal +X+Z da π/4', () => {
    expect(
      computeFacingAngle({ x: Math.SQRT1_2, z: Math.SQRT1_2 }),
    ).toBeCloseTo(Math.PI / 4);
  });
});

describe('integratePosition', () => {
  it('avanza posición = pos + dir · speed · delta', () => {
    const next = integratePosition({ x: 1, z: 2 }, { x: 0, z: -1 }, 2.5, 0.1);
    expect(next.x).toBeCloseTo(1);
    expect(next.z).toBeCloseTo(2 - 0.25);
  });

  it('con delta 0 no se mueve', () => {
    expect(integratePosition({ x: 5, z: 5 }, { x: 1, z: 0 }, 3, 0)).toEqual({
      x: 5,
      z: 5,
    });
  });

  it('con dirección cero no se mueve', () => {
    expect(integratePosition({ x: 5, z: 5 }, { x: 0, z: 0 }, 3, 0.5)).toEqual({
      x: 5,
      z: 5,
    });
  });

  it('no muta la posición original (función pura)', () => {
    const pos = { x: 1, z: 1 };
    integratePosition(pos, { x: 1, z: 0 }, 2, 0.5);
    expect(pos).toEqual({ x: 1, z: 1 });
  });
});

describe('isSprinting', () => {
  it('shift presionado → true', () => {
    expect(isSprinting(keys('shift'))).toBe(true);
  });

  it('sin shift → false', () => {
    expect(isSprinting({})).toBe(false);
    expect(isSprinting(keys('w', 'd'))).toBe(false);
  });

  it('shift soltado (false explícito en el mapa de teclas) → false', () => {
    expect(isSprinting({ shift: false, w: true })).toBe(false);
  });
});

describe('resolveMovementState', () => {
  const still = { x: 0, z: 0 };
  const walking = { x: 0, z: -1 };

  it('sin movimiento → idle, aunque shift esté presionado', () => {
    expect(resolveMovementState(still, false)).toBe('idle');
    expect(resolveMovementState(still, true)).toBe('idle');
  });

  it('moviéndose sin sprint → walk', () => {
    expect(resolveMovementState(walking, false)).toBe('walk');
  });

  it('moviéndose con sprint → run', () => {
    expect(resolveMovementState(walking, true)).toBe('run');
  });

  it('ruido numérico diminuto cuenta como quieto → idle', () => {
    expect(resolveMovementState({ x: 1e-12, z: 0 }, true)).toBe('idle');
  });
});

describe('isMoving', () => {
  it('vector cero → false', () => {
    expect(isMoving({ x: 0, z: 0 })).toBe(false);
  });

  it('vector normalizado → true', () => {
    expect(isMoving({ x: 0, z: -1 })).toBe(true);
    expect(isMoving({ x: Math.SQRT1_2, z: Math.SQRT1_2 })).toBe(true);
  });

  it('ruido numérico diminuto → false', () => {
    expect(isMoving({ x: 1e-12, z: -1e-12 })).toBe(false);
  });
});
