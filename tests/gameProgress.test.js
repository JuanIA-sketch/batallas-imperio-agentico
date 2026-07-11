import { describe, it, expect } from 'vitest';
import {
  createProgress,
  loseLife,
  defeatBoss,
  respawn,
  isGameOver,
  isGameComplete,
  progressIndicatorText,
  trainingIndicatorText,
  TOTAL_BOSSES,
  STARTING_LIVES,
} from '../src/Game/Logic/gameProgress.js';

describe('createProgress', () => {
  it('arranca con las vidas arcade por defecto y sin jefes derrotados', () => {
    const p = createProgress();
    expect(p.lives).toBe(STARTING_LIVES);
    expect(p.defeated).toEqual([]);
  });

  it('acepta un número de vidas personalizado', () => {
    expect(createProgress({ lives: 5 }).lives).toBe(5);
  });

  it('acepta un set de derrotados inicial (hidratación desde sessionStorage)', () => {
    const p = createProgress({ defeated: ['umbral', 'escriba'] });
    expect(p.defeated).toEqual(['umbral', 'escriba']);
    expect(p.lives).toBe(STARTING_LIVES);
  });
});

describe('respawn (game over → volver al spawn, sin perder progreso)', () => {
  it('restaura las vidas completas', () => {
    let p = createProgress({ lives: 0 });
    p = respawn(p);
    expect(p.lives).toBe(STARTING_LIVES);
  });

  it('CONSERVA los jefes derrotados', () => {
    let p = createProgress();
    p = defeatBoss(p, 'umbral');
    p = defeatBoss(p, 'oraculo');
    p = loseLife(loseLife(loseLife(p))); // game over
    expect(isGameOver(p)).toBe(true);
    p = respawn(p);
    expect(p.defeated).toEqual(['umbral', 'oraculo']);
    expect(isGameOver(p)).toBe(false);
  });

  it('no muta el progreso original (función pura)', () => {
    const p = createProgress({ lives: 0 });
    respawn(p);
    expect(p.lives).toBe(0);
  });
});

describe('loseLife', () => {
  it('resta exactamente una vida', () => {
    expect(loseLife(createProgress()).lives).toBe(STARTING_LIVES - 1);
  });

  it('no baja de cero', () => {
    let p = createProgress({ lives: 1 });
    p = loseLife(p);
    p = loseLife(p);
    expect(p.lives).toBe(0);
  });

  it('no muta el progreso original (función pura)', () => {
    const p = createProgress();
    loseLife(p);
    expect(p.lives).toBe(STARTING_LIVES);
  });
});

describe('defeatBoss', () => {
  it('agrega el jefe al set de derrotados', () => {
    expect(defeatBoss(createProgress(), 'umbral').defeated).toEqual(['umbral']);
  });

  it('no duplica un jefe ya derrotado', () => {
    let p = createProgress();
    p = defeatBoss(p, 'umbral');
    p = defeatBoss(p, 'umbral');
    expect(p.defeated).toEqual(['umbral']);
  });

  it('acumula jefes distintos', () => {
    let p = createProgress();
    p = defeatBoss(p, 'umbral');
    p = defeatBoss(p, 'centinela');
    expect(p.defeated).toEqual(['umbral', 'centinela']);
  });

  it('no muta el progreso original (función pura)', () => {
    const p = createProgress();
    defeatBoss(p, 'umbral');
    expect(p.defeated).toEqual([]);
  });
});

describe('isGameOver', () => {
  it('es true solo cuando las vidas llegan a 0', () => {
    expect(isGameOver(createProgress())).toBe(false);
    expect(isGameOver(createProgress({ lives: 1 }))).toBe(false);
    expect(isGameOver(createProgress({ lives: 0 }))).toBe(true);
  });
});

describe('isGameComplete', () => {
  it('es true solo con los 10 jefes derrotados', () => {
    let p = createProgress();
    for (let i = 0; i < TOTAL_BOSSES - 1; i++) p = defeatBoss(p, `jefe${i}`);
    expect(isGameComplete(p)).toBe(false);
    p = defeatBoss(p, 'ultimo');
    expect(isGameComplete(p)).toBe(true);
  });

  it('TOTAL_BOSSES es 10 (currículo del brief)', () => {
    expect(TOTAL_BOSSES).toBe(10);
  });
});

describe('progressIndicatorText — indicador compacto del HUD', () => {
  it('sin derrotados: 0 sobre el total', () => {
    expect(progressIndicatorText(createProgress())).toBe(
      `0/${TOTAL_BOSSES} 🗡️`,
    );
  });

  it('refleja los derrotados acumulados', () => {
    let p = createProgress({ defeated: ['umbral', 'escriba'] });
    p = defeatBoss(p, 'centinela');
    expect(progressIndicatorText(p)).toBe(`3/${TOTAL_BOSSES} 🗡️`);
  });

  it('derrotar al mismo jefe dos veces no infla la cuenta', () => {
    let p = defeatBoss(createProgress(), 'umbral');
    p = defeatBoss(p, 'umbral');
    expect(progressIndicatorText(p)).toBe(`1/${TOTAL_BOSSES} 🗡️`);
  });
});

describe('trainingIndicatorText — indicador de entrenamiento (Batalla Libre)', () => {
  it('formatea el conteo sobre el total con 🛡️ (distinto del 🗡️ educativo)', () => {
    expect(trainingIndicatorText(0)).toBe(`0/${TOTAL_BOSSES} 🛡️`);
    expect(trainingIndicatorText(6)).toBe(`6/${TOTAL_BOSSES} 🛡️`);
  });
});
