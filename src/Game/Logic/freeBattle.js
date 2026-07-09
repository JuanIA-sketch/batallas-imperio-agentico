/**
 * Modo Batalla Libre v2 — reducer arcade puro, inmutable, sin Three.js/DOM.
 *
 * Combate de movimiento + esquiva + contraataque (reemplaza al QTE v1):
 * - Ataque libre del jugador con cooldown corto, estando en rango.
 * - Ciclo del jefe: recover → telegraph (círculo de peligro en el suelo,
 *   TELEGRAPH_DELAY_MS después se resuelve POR POSICIÓN: dentro = golpe,
 *   fuera = esquiva) → opening tras esquiva (castigo con daño x2) →
 *   recover. Un solo patrón de ataque (círculo centrado en el jefe);
 *   conos/embestidas/patrones múltiples quedan para una iteración futura.
 *
 * Pureza: el tiempo (nowMs) y la posición (distance/inDanger) entran como
 * DATOS; los timers y la escena viven en FreeBattleSystem.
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

// Radio del círculo de peligro y alcance del ataque, en unidades de juego
// ANTES de escalar por el scaleFactor del jefe (lo hace el orquestador).
// REVERSIÓN consciente (playtest de Charly): antes eran iguales ("pegar
// exige exponerse"); ahora ATTACK_RANGE > DANGER_RADIUS para habilitar
// hit-and-run — golpear desde el borde y retroceder sin comerse cada
// telegraph. El riesgo lo repone la persecución + el telegraph de 650ms.
export const DANGER_RADIUS = 2.5;
export const ATTACK_RANGE = 3.5;

export const ATTACK_COOLDOWN_MS = 450; // anti-spam del ataque libre
// Playtest: con 1000ms se escapaba andando sin castigo posible; 650
// obliga a reaccionar de verdad cuando el jefe te atrapa.
export const TELEGRAPH_DELAY_MS = 650;
export const OPENING_MS = 600; // ventana de castigo tras esquivar
export const OPENING_DAMAGE = 2; // daño del golpe de castigo (normal: 1)

export const BOSS_RECOVERY_MIN_MS = 900;
export const BOSS_RECOVERY_MAX_MS = 1800;

// Persecución activa (ajuste de playtest): el jefe camina hacia el jugador
// mientras se recupera y solo telegrafía con la presa a tiro. Velocidad
// moderada A PROPÓSITO: entre andar (2.5) y correr (5) del jugador — andar
// no basta para escapar, correr sí. Distancias normalizadas por la escala
// del jefe en el orquestador, como todo lo demás.
export const BOSS_CHASE_SPEED = 3.2;
export const CHASE_STOP_RANGE = 1.5; // distancia personal: no se te sube encima
export const TELEGRAPH_RANGE = 2.0; // < DANGER_RADIUS: arrancas DENTRO del círculo

// Retroceso del jefe al recibir un golpe (feedback de impacto; se escala
// por el scaleFactor del jefe en el orquestador, como las distancias).
export const KNOCKBACK_DISTANCE = 0.5;

/**
 * Empuja una posición ALEJÁNDOLA de otra exactamente `dist`, en su línea.
 * Sin dirección definida (mismo punto) no mueve nada.
 */
export function pushBack(pos, awayFrom, dist) {
  const d = distanceXZ(pos, awayFrom);
  if (d === 0) return pos;
  return {
    x: pos.x + ((pos.x - awayFrom.x) / d) * dist,
    z: pos.z + ((pos.z - awayFrom.z) / d) * dist,
  };
}

/**
 * Un paso de persecución hacia el jugador: avanza speed·dt sin rebasar la
 * distancia personal (stopDistance) ni retroceder si ya está más cerca.
 */
export function chaseStep(bossPos, playerPos, { speed, dt, stopDistance }) {
  const d = distanceXZ(bossPos, playerPos);
  if (d <= stopDistance) return bossPos;
  const step = Math.min(speed * dt, d - stopDistance);
  return {
    x: bossPos.x + ((playerPos.x - bossPos.x) / d) * step,
    z: bossPos.z + ((playerPos.z - bossPos.z) / d) * step,
  };
}

/** Espera aleatoria del jefe entre ataques: que no haya ritmo memorizable. */
export function bossRecoveryDelay(rng) {
  return (
    BOSS_RECOVERY_MIN_MS +
    rng() * (BOSS_RECOVERY_MAX_MS - BOSS_RECOVERY_MIN_MS)
  );
}

/** Distancia en el plano del suelo (la Y no juega en este combate). */
export function distanceXZ(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** ¿La posición cae dentro del círculo de peligro? Borde incluido. */
export function isInsideZone(pos, center, radius) {
  return distanceXZ(pos, center) <= radius;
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
    bossPhase: null,
    lastAttackAt: -Infinity,
    lastEvent: null,
  };
}

export function beginFreeBattle(state) {
  if (state.phase !== 'intro') return state;
  return { ...state, phase: 'combat', bossPhase: 'recover' };
}

export function startTelegraph(state) {
  if (state.phase !== 'combat' || state.bossPhase !== 'recover') return state;
  return { ...state, bossPhase: 'telegraph' };
}

/** Vence el delay del telegraph: la posición del jugador decide. */
export function resolveTelegraph(state, inDanger) {
  if (state.phase !== 'combat' || state.bossPhase !== 'telegraph') {
    return state;
  }
  if (inDanger) {
    const playerHp = state.playerHp - 1;
    return {
      ...state,
      playerHp,
      phase: playerHp <= 0 ? 'playerDown' : 'combat',
      bossPhase: 'recover',
      lastEvent: { type: 'bossHit' },
    };
  }
  return { ...state, bossPhase: 'opening', lastEvent: { type: 'dodge' } };
}

/** La apertura caduca sin castigo: el jefe se recompone. */
export function closeOpening(state) {
  if (state.phase !== 'combat' || state.bossPhase !== 'opening') return state;
  return { ...state, bossPhase: 'recover' };
}

/** Ataque libre: en rango y sin cooldown pendiente. Castigo x2 en apertura. */
export function playerAttack(state, { nowMs, distance }) {
  if (state.phase !== 'combat') return state;
  if (distance > ATTACK_RANGE) return state;
  if (nowMs - state.lastAttackAt < ATTACK_COOLDOWN_MS) return state;

  const opening = state.bossPhase === 'opening';
  const damage = opening ? OPENING_DAMAGE : 1;
  const bossHp = Math.max(0, state.bossHp - damage);
  return {
    ...state,
    bossHp,
    phase: bossHp <= 0 ? 'bossDown' : 'combat',
    bossPhase: opening ? 'recover' : state.bossPhase, // castigo consume apertura
    lastAttackAt: nowMs,
    lastEvent: { type: 'playerHit', damage },
  };
}
