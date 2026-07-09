/**
 * Modo Batalla Libre v3 — reducer arcade puro, inmutable, sin Three.js/DOM.
 *
 * AGRO MÚLTIPLE (mini-plan aprobado por Charly): el estado se parte en
 * - SESIÓN: lo compartido del jugador — aguante y cooldown del ataque
 *   (un solo brazo: cada swing golpea a UN jefe).
 * - DUELOS: uno por jefe agroado, cada uno con su HP y su ciclo
 *   recover → telegraph (círculo de peligro; TELEGRAPH_DELAY_MS después
 *   se resuelve POR POSICIÓN) → opening tras esquiva (castigo x2) →
 *   recover, o 'down' al agotar su HP (KO arcade individual).
 * El agro se suma por proximidad (AGGRO_RANGE) sin tope y se libera por
 * KO o por leash individual (LEASH_RANGE). Un solo patrón de ataque
 * (círculo centrado en el jefe); conos/embestidas/patrones múltiples
 * quedan para una iteración futura.
 *
 * Prioridad de objetivo (regla de Charly): un duelo en 'opening' dentro
 * de ATTACK_RANGE gana SIEMPRE sobre la distancia (pickAttackTarget).
 *
 * Pureza: el tiempo (nowMs) y la posición (distance/inDanger) entran como
 * DATOS; los timers y la escena viven en FreeBattleSystem.
 *
 * AISLAMIENTO (regla del mini-plan, vigilada por tests/freeModeIsolation):
 * este módulo NO importa gameProgress, battleMachine ni sessionState — el
 * modo arcade jamás toca vidas globales, jefes derrotados ni persistencia,
 * sea cual sea el número de jefes agroados.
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

// Playtest: 900-1800 hacía el ritmo lento (el telegraph a 650 no era el
// cuello); con varios jefes turnándose el combate pide agresividad.
export const BOSS_RECOVERY_MIN_MS = 500;
export const BOSS_RECOVERY_MAX_MS = 1000;

// Agro múltiple (normalizado por escala, como todo): un jefe en su estado
// normal se suma a la cacería al acercarte a AGGRO_RANGE (algo mayor que
// el trigger del banner, 2.5: el agro salta antes de "tocarlo") y se
// libera si TU distancia a ESE jefe supera LEASH_RANGE (>> rearm de 4).
export const AGGRO_RANGE = 3.5;
export const LEASH_RANGE = 9.0;

// Calma post-KO (bug de playtest): tras el Awaken el jugador suele seguir
// al lado y el recién tumbado se re-enganchaba al instante. Durante esta
// ventana el jefe no es elegible para agro (F directo sí: es deliberado).
export const POST_KO_COOLDOWN_MS = 3000;

/** ¿Ya puede volver a agroarse? Sin registro de KO, siempre. */
export function canReaggro(nowMs, blockedUntilMs) {
  return blockedUntilMs === undefined || nowMs >= blockedUntilMs;
}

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

// ─── Sesión: lo compartido del jugador ───────────────────────────────

export function createFreeSession() {
  return {
    phase: 'combat',
    playerHp: PLAYER_ARCADE_HP,
    lastAttackAt: -Infinity,
  };
}

/** Un golpe de CUALQUIER jefe agroado: el aguante es uno solo. */
export function sessionTakeHit(session) {
  if (session.phase !== 'combat') return session;
  const playerHp = session.playerHp - 1;
  return {
    ...session,
    playerHp,
    phase: playerHp <= 0 ? 'playerDown' : 'combat',
  };
}

/**
 * Registra un swing si el cooldown lo permite. Devuelve la MISMA sesión
 * (identidad) como no-op: el caller no golpea a nadie en ese caso.
 */
export function registerAttack(session, nowMs) {
  if (session.phase !== 'combat') return session;
  if (nowMs - session.lastAttackAt < ATTACK_COOLDOWN_MS) return session;
  return { ...session, lastAttackAt: nowMs };
}

// ─── Duelos: un ciclo independiente por jefe agroado ─────────────────

export function createDuel(bossData) {
  const hp = ARCADE_HP_BY_LEVEL[bossData.nivel];
  if (hp === undefined) {
    throw new Error(
      `freeBattle: nivel de jefe fuera de la tabla arcade (${bossData.nivel})`,
    );
  }
  return {
    bossId: bossData.id,
    bossHp: hp,
    bossMaxHp: hp,
    bossPhase: 'recover',
    lastEvent: null,
  };
}

export function duelStartTelegraph(duel) {
  if (duel.bossPhase !== 'recover') return duel;
  return { ...duel, bossPhase: 'telegraph' };
}

/**
 * Vence el delay del telegraph de ESTE jefe: la posición decide. Si
 * conecta (bossHit), el caller aplica sessionTakeHit — el duelo no
 * conoce el aguante del jugador.
 */
export function duelResolveTelegraph(duel, inDanger) {
  if (duel.bossPhase !== 'telegraph') return duel;
  if (inDanger) {
    return { ...duel, bossPhase: 'recover', lastEvent: { type: 'bossHit' } };
  }
  return { ...duel, bossPhase: 'opening', lastEvent: { type: 'dodge' } };
}

/** La apertura caduca sin castigo: ese jefe se recompone. */
export function duelCloseOpening(duel) {
  if (duel.bossPhase !== 'opening') return duel;
  return { ...duel, bossPhase: 'recover' };
}

/**
 * ESTE jefe recibe el swing (el objetivo lo eligió pickAttackTarget y el
 * cooldown lo validó registerAttack). Castigo x2 consume la apertura;
 * a 0 HP el duelo queda 'down' (KO arcade individual).
 */
export function duelReceiveAttack(duel) {
  if (duel.bossPhase === 'down') return duel;
  const opening = duel.bossPhase === 'opening';
  const damage = opening ? OPENING_DAMAGE : 1;
  const bossHp = Math.max(0, duel.bossHp - damage);
  return {
    ...duel,
    bossHp,
    bossPhase: bossHp <= 0 ? 'down' : opening ? 'recover' : duel.bossPhase,
    lastEvent: { type: 'playerHit', damage },
  };
}

/**
 * Objetivo del swing entre varios agroados. Regla de Charly: un duelo en
 * 'opening' dentro de rango tiene prioridad ABSOLUTA sobre la distancia
 * (la ventana de castigo premia la esquiva); entre varios abiertos, el
 * más cercano de ellos. Sin aperturas: el más cercano en rango.
 * `distancesById` llega normalizado por la escala de cada jefe.
 */
export function pickAttackTarget(duels, distancesById) {
  let best = null;
  let bestOpening = null;
  for (const duel of duels) {
    if (duel.bossPhase === 'down') continue;
    const distance = distancesById[duel.bossId];
    if (distance === undefined || distance > ATTACK_RANGE) continue;
    if (duel.bossPhase === 'opening') {
      if (!bestOpening || distance < bestOpening.distance) {
        bestOpening = { id: duel.bossId, distance };
      }
    }
    if (!best || distance < best.distance) {
      best = { id: duel.bossId, distance };
    }
  }
  return (bestOpening ?? best)?.id ?? null;
}
