import { describe, it, expect } from 'vitest';
import {
  createFreeBattle,
  beginFreeBattle,
  openQteWindow,
  pressQte,
  timeoutQte,
  advanceFreeBattle,
  ARCADE_HP_BY_LEVEL,
  PLAYER_ARCADE_HP,
  QTE_WINDOW_MS,
  QTE_TELEGRAPH_MIN_MS,
  QTE_TELEGRAPH_MAX_MS,
  qteTelegraphDelay,
} from '../src/Game/Logic/freeBattle.js';

/**
 * Modo Batalla Libre (arcade, sin preguntas): QTE por rondas.
 * telegraph (aviso, duración aleatoria) → window (pulsar a tiempo) →
 * resolving → (siguiente telegraph | bossDown | playerDown).
 *
 * Reglas confirmadas con Charly:
 * - HP del jefe escala por nivel (decisión consciente, tabla propia).
 * - El jugador aguanta 3 golpes ARCADE — jamás toca las vidas globales.
 * - Pulsar antes de la ventana (early) o dejarla pasar (late) = te golpean.
 * - Nada de este módulo importa gameProgress/battleMachine/sessionState
 *   (lo vigila el test de arquitectura aparte).
 */

const MINION = { id: 'umbral', nombre: 'El Guardián del Umbral', nivel: 0 };
const MAGE = { id: 'oraculo', nombre: 'El Oráculo', nivel: 1 };
const WARRIOR = { id: 'orquestador', nombre: 'El Orquestador', nivel: 2 };

// Atajo: batalla arcade ya en la primera ventana abierta
const inWindow = (boss = MINION) =>
  openQteWindow(beginFreeBattle(createFreeBattle(boss)));

// Atajo: resolver una ronda completa (acierto o fallo por lento) y avanzar
const hitRound = (s) => advanceFreeBattle(pressQte(openQteWindow(s)));
const missRound = (s) => advanceFreeBattle(timeoutQte(openQteWindow(s)));

describe('createFreeBattle — HP arcade escala por nivel', () => {
  it('arranca en intro con el HP del nivel del jefe y 3 golpes del jugador', () => {
    const s = createFreeBattle(WARRIOR);
    expect(s.phase).toBe('intro');
    expect(s.bossId).toBe('orquestador');
    expect(s.bossHp).toBe(7);
    expect(s.bossMaxHp).toBe(7);
    expect(s.playerHp).toBe(3);
    expect(s.round).toBe(0);
    expect(s.lastRound).toBeNull();
  });

  it('la tabla de HP por nivel es una decisión consciente: 3 / 5 / 7', () => {
    expect(ARCADE_HP_BY_LEVEL).toEqual({ 0: 3, 1: 5, 2: 7 });
    expect(createFreeBattle(MINION).bossHp).toBe(3);
    expect(createFreeBattle(MAGE).bossHp).toBe(5);
    expect(PLAYER_ARCADE_HP).toBe(3);
  });

  it('rechaza jefes con nivel fuera de la tabla', () => {
    expect(() => createFreeBattle({ id: 'x', nivel: 9 })).toThrow(/nivel/);
  });
});

describe('beginFreeBattle / openQteWindow — arranque de ronda', () => {
  it('intro → telegraph y arranca la ronda 1', () => {
    const s = beginFreeBattle(createFreeBattle(MINION));
    expect(s.phase).toBe('telegraph');
    expect(s.round).toBe(1);
  });

  it('telegraph → window (la ventana de pulsación se abre)', () => {
    const s = openQteWindow(beginFreeBattle(createFreeBattle(MINION)));
    expect(s.phase).toBe('window');
  });

  it('fuera de su fase no hacen nada', () => {
    const intro = createFreeBattle(MINION);
    expect(openQteWindow(intro)).toEqual(intro);
    const win = inWindow();
    expect(beginFreeBattle(win)).toEqual(win);
  });
});

describe('pressQte — pulsar la tecla', () => {
  it('dentro de la ventana: golpeas al jefe (−1 HP)', () => {
    const s = pressQte(inWindow());
    expect(s.phase).toBe('resolving');
    expect(s.bossHp).toBe(2);
    expect(s.playerHp).toBe(3);
    expect(s.lastRound).toEqual({ result: 'hit' });
  });

  it('durante el telegraph (ansioso): te golpean a ti', () => {
    const s = pressQte(beginFreeBattle(createFreeBattle(MINION)));
    expect(s.phase).toBe('resolving');
    expect(s.bossHp).toBe(3);
    expect(s.playerHp).toBe(2);
    expect(s.lastRound).toEqual({ result: 'early' });
  });

  it('fuera de telegraph/window no hace nada', () => {
    const intro = createFreeBattle(MINION);
    expect(pressQte(intro)).toEqual(intro);
    const resolving = pressQte(inWindow());
    expect(pressQte(resolving)).toEqual(resolving);
  });

  it('no muta el estado original (función pura)', () => {
    const s = inWindow();
    pressQte(s);
    expect(s.phase).toBe('window');
    expect(s.bossHp).toBe(3);
  });
});

describe('timeoutQte — la ventana se cierra sin pulsar', () => {
  it('en window: te golpean por lento', () => {
    const s = timeoutQte(inWindow());
    expect(s.phase).toBe('resolving');
    expect(s.playerHp).toBe(2);
    expect(s.bossHp).toBe(3);
    expect(s.lastRound).toEqual({ result: 'late' });
  });

  it('fuera de window no hace nada (p. ej. ya se resolvió por pulsación)', () => {
    const resolved = pressQte(inWindow());
    expect(timeoutQte(resolved)).toEqual(resolved);
    const telegraph = beginFreeBattle(createFreeBattle(MINION));
    expect(timeoutQte(telegraph)).toEqual(telegraph);
  });
});

describe('advanceFreeBattle — cierre de ronda y fases terminales', () => {
  it('con HP en ambos lados: nueva ronda en telegraph y limpia lastRound', () => {
    const s = advanceFreeBattle(pressQte(inWindow()));
    expect(s.phase).toBe('telegraph');
    expect(s.round).toBe(2);
    expect(s.lastRound).toBeNull();
  });

  it('BOSS DOWN: agotar el HP del jefe termina la batalla', () => {
    let s = beginFreeBattle(createFreeBattle(MINION)); // 3 HP
    s = hitRound(s);
    s = hitRound(s);
    s = advanceFreeBattle(pressQte(openQteWindow(s)));
    expect(s.phase).toBe('bossDown');
    expect(s.bossHp).toBe(0);
  });

  it('PLAYER DOWN: el tercer golpe recibido te tumba', () => {
    let s = beginFreeBattle(createFreeBattle(WARRIOR));
    s = missRound(s);
    s = missRound(s);
    s = advanceFreeBattle(timeoutQte(openQteWindow(s)));
    expect(s.phase).toBe('playerDown');
    expect(s.playerHp).toBe(0);
  });

  it('conserva lastRound en las fases terminales (la UI muestra el desenlace)', () => {
    let s = beginFreeBattle(createFreeBattle(MINION));
    s = hitRound(s);
    s = hitRound(s);
    s = advanceFreeBattle(pressQte(openQteWindow(s)));
    expect(s.phase).toBe('bossDown');
    expect(s.lastRound).toEqual({ result: 'hit' });
  });

  it('fuera de resolving no hace nada', () => {
    const s = inWindow();
    expect(advanceFreeBattle(s)).toEqual(s);
  });
});

describe('invariantes del modo arcade', () => {
  it('cualquier secuencia de rondas termina en bossDown o playerDown', () => {
    // 2^7 patrones de acierto/fallo bastan: el peor caso (Warrior, 7 HP)
    // termina en ≤ 9 rondas y el jugador cae al 3er fallo.
    for (let mask = 0; mask < 128; mask++) {
      let s = beginFreeBattle(createFreeBattle(WARRIOR));
      for (let round = 0; round < 16 && s.phase === 'telegraph'; round++) {
        s = mask & (1 << round % 7) ? hitRound(s) : missRound(s);
      }
      expect(['bossDown', 'playerDown']).toContain(s.phase);
    }
  });

  it('el HP nunca baja de 0 en ninguno de los dos lados', () => {
    let s = beginFreeBattle(createFreeBattle(MINION));
    s = missRound(s);
    s = missRound(s);
    s = advanceFreeBattle(timeoutQte(openQteWindow(s)));
    expect(s.playerHp).toBe(0);
    expect(s.bossHp).toBe(3);
  });
});

describe('timing del QTE — constantes y telegraph aleatorio', () => {
  it('la ventana de pulsación dura 750 ms', () => {
    expect(QTE_WINDOW_MS).toBe(750);
  });

  it('el telegraph dura entre 600 y 1600 ms según el rng inyectado', () => {
    expect(QTE_TELEGRAPH_MIN_MS).toBe(600);
    expect(QTE_TELEGRAPH_MAX_MS).toBe(1600);
    expect(qteTelegraphDelay(() => 0)).toBe(600);
    expect(qteTelegraphDelay(() => 1)).toBe(1600);
    expect(qteTelegraphDelay(() => 0.5)).toBe(1100);
  });

  it('con Math.random real siempre queda dentro del rango', () => {
    for (let i = 0; i < 50; i++) {
      const d = qteTelegraphDelay(Math.random);
      expect(d).toBeGreaterThanOrEqual(QTE_TELEGRAPH_MIN_MS);
      expect(d).toBeLessThanOrEqual(QTE_TELEGRAPH_MAX_MS);
    }
  });
});
