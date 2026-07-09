/**
 * Modo Batalla Libre — reducer arcade puro, inmutable, sin Three.js/DOM.
 *
 * Rondas de QTE: intro → telegraph → window → resolving → (telegraph… |
 * bossDown | playerDown). Pulsar dentro de la ventana golpea al jefe;
 * pulsar durante el telegraph (ansioso) o dejar pasar la ventana (lento)
 * hace que el jefe te golpee a ti.
 *
 * AISLAMIENTO (regla del mini-plan, vigilada por tests/freeModeIsolation):
 * este módulo NO importa gameProgress, battleMachine ni sessionState — el
 * modo arcade jamás toca vidas globales, jefes derrotados ni persistencia.
 *
 * Dificultad (decisión consciente de Charly): el HP arcade del jefe escala
 * con su nivel — tabla propia, independiente de la escala visual
 * (SCALE_BY_LEVEL) y del hp educativo de bosses.json.
 */

export const ARCADE_HP_BY_LEVEL = { 0: 3, 1: 5, 2: 7 };
export const PLAYER_ARCADE_HP = 3;

export const QTE_WINDOW_MS = 750;
export const QTE_TELEGRAPH_MIN_MS = 600;
export const QTE_TELEGRAPH_MAX_MS = 1600;

/** Duración aleatoria del telegraph: que no se pueda pulsar de memoria. */
export function qteTelegraphDelay(rng) {
  return (
    QTE_TELEGRAPH_MIN_MS +
    rng() * (QTE_TELEGRAPH_MAX_MS - QTE_TELEGRAPH_MIN_MS)
  );
}

export function createFreeBattle(bossData) {
  const hp = ARCADE_HP_BY_LEVEL[bossData.nivel];
  if (hp === undefined) {
    throw new Error(
      `freeBattle: nivel de jefe fuera de la tabla arcade (${bossData.nivel})`,
    );
  }
  return {
    phase: 'intro',
    bossId: bossData.id,
    bossHp: hp,
    bossMaxHp: hp,
    playerHp: PLAYER_ARCADE_HP,
    round: 0,
    lastRound: null,
  };
}

export function beginFreeBattle(state) {
  if (state.phase !== 'intro') return state;
  return { ...state, phase: 'telegraph', round: 1 };
}

export function openQteWindow(state) {
  if (state.phase !== 'telegraph') return state;
  return { ...state, phase: 'window' };
}

export function pressQte(state) {
  if (state.phase === 'window') {
    return {
      ...state,
      phase: 'resolving',
      bossHp: state.bossHp - 1,
      lastRound: { result: 'hit' },
    };
  }
  if (state.phase === 'telegraph') {
    return {
      ...state,
      phase: 'resolving',
      playerHp: state.playerHp - 1,
      lastRound: { result: 'early' },
    };
  }
  return state;
}

export function timeoutQte(state) {
  if (state.phase !== 'window') return state;
  return {
    ...state,
    phase: 'resolving',
    playerHp: state.playerHp - 1,
    lastRound: { result: 'late' },
  };
}

export function advanceFreeBattle(state) {
  if (state.phase !== 'resolving') return state;

  if (state.playerHp <= 0) {
    return { ...state, phase: 'playerDown' };
  }
  if (state.bossHp <= 0) {
    return { ...state, phase: 'bossDown' };
  }
  return {
    ...state,
    phase: 'telegraph',
    round: state.round + 1,
    lastRound: null,
  };
}
