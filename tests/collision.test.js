import { describe, it, expect } from 'vitest';
import {
  pushOutOfObstacles,
  clampToRadius,
} from '../src/Game/Logic/collision.js';

/**
 * Colisión con props (árboles/rocas): obstáculos circulares en XZ.
 * El resolutor empuja la posición fuera de cualquier círculo que la
 * contenga, radialmente hasta el borde — al moverse pegado al obstáculo
 * el empuje es casi perpendicular al avance, así que el jugador RESBALA
 * por el contorno en vez de frenar en seco.
 */

const rock = { x: 10, z: 0, radius: 2 };

describe('pushOutOfObstacles', () => {
  it('no toca la posición si está fuera de todos los obstáculos', () => {
    const pos = { x: 0, z: 0 };
    expect(pushOutOfObstacles(pos, [rock])).toEqual({ x: 0, z: 0 });
  });

  it('en el borde exacto no empuja (radio inclusive)', () => {
    expect(pushOutOfObstacles({ x: 8, z: 0 }, [rock])).toEqual({ x: 8, z: 0 });
  });

  it('empuja radialmente hasta el borde al invadir el círculo', () => {
    const out = pushOutOfObstacles({ x: 8.5, z: 0 }, [rock]);
    expect(out.x).toBeCloseTo(8, 6);
    expect(out.z).toBeCloseTo(0, 6);
  });

  it('conserva la dirección radial (entra en diagonal, sale en diagonal)', () => {
    const out = pushOutOfObstacles({ x: 9, z: 1 }, [rock]);
    const dist = Math.hypot(out.x - rock.x, out.z - rock.z);
    expect(dist).toBeCloseTo(rock.radius, 6);
    // Misma dirección desde el centro que la posición invasora
    const angleIn = Math.atan2(1 - 0, 9 - 10);
    const angleOut = Math.atan2(out.z - rock.z, out.x - rock.x);
    expect(angleOut).toBeCloseTo(angleIn, 6);
  });

  it('centro exacto (caso degenerado): empuja determinista a un borde', () => {
    const out = pushOutOfObstacles({ x: 10, z: 0 }, [rock]);
    expect(Math.hypot(out.x - rock.x, out.z - rock.z)).toBeCloseTo(rock.radius, 6);
  });

  it('resuelve varios obstáculos en secuencia', () => {
    const twin = { x: 14, z: 0, radius: 2 };
    // Dentro de rock; el empuje (hacia +x) lo mete en twin → segundo empuje
    const out = pushOutOfObstacles({ x: 11.9, z: 0 }, [rock, twin]);
    expect(out.x).toBeCloseTo(12, 6);
    expect(out.z).toBeCloseTo(0, 6);
  });

  it('lista vacía: identidad', () => {
    expect(pushOutOfObstacles({ x: 3, z: 4 }, [])).toEqual({ x: 3, z: 4 });
  });

  it('no muta la posición de entrada', () => {
    const pos = { x: 9, z: 0 };
    pushOutOfObstacles(pos, [rock]);
    expect(pos).toEqual({ x: 9, z: 0 });
  });
});

/**
 * Límite radial del mundo (Expansión, paso 3): el risco perimetral es la
 * lectura visual, este clamp es la garantía dura de que nadie sale del
 * mapa por muy empinado que camine.
 */
describe('clampToRadius', () => {
  it('dentro del radio: identidad', () => {
    expect(clampToRadius({ x: 30, z: -40 }, 97)).toEqual({ x: 30, z: -40 }); // r=50
    expect(clampToRadius({ x: 0, z: 0 }, 97)).toEqual({ x: 0, z: 0 });
  });

  it('en el borde exacto: identidad', () => {
    const out = clampToRadius({ x: 97, z: 0 }, 97);
    expect(out.x).toBeCloseTo(97, 9);
    expect(out.z).toBeCloseTo(0, 9);
  });

  it('fuera: reproyecta al borde conservando el ángulo', () => {
    const out = clampToRadius({ x: 60, z: 80 }, 97); // r=100, ángulo 53.13°
    expect(Math.hypot(out.x, out.z)).toBeCloseTo(97, 9);
    expect(out.z / out.x).toBeCloseTo(80 / 60, 9);
    expect(out.x).toBeGreaterThan(0); // mismo cuadrante, no el opuesto
  });

  it('no muta la posición de entrada', () => {
    const pos = { x: 120, z: 0 };
    clampToRadius(pos, 97);
    expect(pos).toEqual({ x: 120, z: 0 });
  });
});
