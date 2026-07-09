import { describe, it, expect } from 'vitest';
import {
  createFreeSession,
  sessionTakeHit,
  registerAttack,
  createDuel,
  duelStartTelegraph,
  duelResolveTelegraph,
  duelCloseOpening,
  duelReceiveAttack,
  pickAttackTarget,
  distanceXZ,
  isInsideZone,
  chaseStep,
  pushBack,
  bossRecoveryDelay,
  ARCADE_HP_BY_LEVEL,
  PLAYER_ARCADE_HP,
  DANGER_RADIUS,
  ATTACK_RANGE,
  ATTACK_COOLDOWN_MS,
  TELEGRAPH_DELAY_MS,
  OPENING_MS,
  OPENING_DAMAGE,
  BOSS_RECOVERY_MIN_MS,
  BOSS_RECOVERY_MAX_MS,
  BOSS_CHASE_SPEED,
  CHASE_STOP_RANGE,
  TELEGRAPH_RANGE,
  KNOCKBACK_DISTANCE,
  AGGRO_RANGE,
  LEASH_RANGE,
} from '../src/Game/Logic/freeBattle.js';

/**
 * Modo Batalla Libre v3 — AGRO MÚLTIPLE (mini-plan aprobado por Charly):
 * el estado se parte en SESIÓN (lo compartido: aguante del jugador y
 * cooldown del ataque — un solo brazo) y DUELOS (uno por jefe agroado,
 * cada uno con su HP y su ciclo recover→telegraph→opening independiente).
 * El agro se suma por proximidad automática (AGGRO_RANGE) y se libera por
 * KO arcade o leash individual (LEASH_RANGE); el caos de acumular
 * perseguidores es el punto central.
 *
 * Prioridad de objetivo (regla de Charly): un jefe en 'opening' dentro de
 * ATTACK_RANGE gana SIEMPRE sobre la distancia — la ventana de castigo
 * premia la esquiva y no se pierde porque otro esté más cerca.
 *
 * Reducer puro: posición/tiempo entran como datos. El aislamiento del
 * progreso lo vigila freeModeIsolation, intacto sea cual sea el nº de
 * jefes agroados.
 */

const MINION = { id: 'umbral', nombre: 'El Guardián del Umbral', nivel: 0 };
const MAGE = { id: 'oraculo', nombre: 'El Oráculo', nivel: 1 };
const WARRIOR = { id: 'orquestador', nombre: 'El Orquestador', nivel: 2 };

const telegraphing = (boss = MINION) => duelStartTelegraph(createDuel(boss));
const opened = (boss = MINION) =>
  duelResolveTelegraph(telegraphing(boss), false);

describe('createFreeSession / sessionTakeHit — lo compartido del jugador', () => {
  it('arranca en combat con el aguante lleno y sin ataques registrados', () => {
    const s = createFreeSession();
    expect(s.phase).toBe('combat');
    expect(s.playerHp).toBe(PLAYER_ARCADE_HP);
    expect(s.lastAttackAt).toBe(-Infinity);
  });

  it('cada golpe recibido resta 1; el tercero te tumba (playerDown)', () => {
    let s = createFreeSession();
    s = sessionTakeHit(s);
    s = sessionTakeHit(s);
    expect(s.phase).toBe('combat');
    expect(s.playerHp).toBe(1);
    s = sessionTakeHit(s);
    expect(s.phase).toBe('playerDown');
    expect(s.playerHp).toBe(0);
  });

  it('fuera de combat no hace nada (sin HP negativo)', () => {
    let s = createFreeSession();
    for (let i = 0; i < 5; i++) s = sessionTakeHit(s);
    expect(s.playerHp).toBe(0);
    expect(s.phase).toBe('playerDown');
  });

  it('no muta la sesión original (función pura)', () => {
    const s = createFreeSession();
    sessionTakeHit(s);
    expect(s.playerHp).toBe(PLAYER_ARCADE_HP);
  });
});

describe('registerAttack — cooldown del único brazo del jugador', () => {
  it('registra el momento del ataque', () => {
    const s = registerAttack(createFreeSession(), 5000);
    expect(s.lastAttackAt).toBe(5000);
  });

  it('en cooldown devuelve la MISMA sesión (no-op detectable por identidad)', () => {
    const first = registerAttack(createFreeSession(), 5000);
    expect(registerAttack(first, 5000 + ATTACK_COOLDOWN_MS - 1)).toBe(first);
    const second = registerAttack(first, 5000 + ATTACK_COOLDOWN_MS);
    expect(second.lastAttackAt).toBe(5000 + ATTACK_COOLDOWN_MS);
  });

  it('tumbado no se ataca', () => {
    let s = createFreeSession();
    for (let i = 0; i < 3; i++) s = sessionTakeHit(s);
    expect(registerAttack(s, 99999)).toBe(s);
  });
});

describe('createDuel — un duelo por jefe agroado, HP por nivel', () => {
  it('arranca en recover con el HP de su nivel', () => {
    const d = createDuel(WARRIOR);
    expect(d.bossId).toBe('orquestador');
    expect(d.bossHp).toBe(7);
    expect(d.bossMaxHp).toBe(7);
    expect(d.bossPhase).toBe('recover');
    expect(d.lastEvent).toBeNull();
  });

  it('la tabla de HP por nivel sigue siendo 3 / 5 / 7', () => {
    expect(ARCADE_HP_BY_LEVEL).toEqual({ 0: 3, 1: 5, 2: 7 });
    expect(createDuel(MINION).bossHp).toBe(3);
    expect(createDuel(MAGE).bossHp).toBe(5);
  });

  it('rechaza jefes con nivel fuera de la tabla', () => {
    expect(() => createDuel({ id: 'x', nivel: 9 })).toThrow(/nivel/);
  });
});

describe('ciclo del duelo — telegraph, resolución por posición y apertura', () => {
  it('recover → telegraph; fuera de recover no hace nada', () => {
    const d = telegraphing();
    expect(d.bossPhase).toBe('telegraph');
    expect(duelStartTelegraph(d)).toEqual(d);
  });

  it('dentro del círculo: bossHit y vuelve a recover (el caller golpea a la sesión)', () => {
    const d = duelResolveTelegraph(telegraphing(), true);
    expect(d.bossPhase).toBe('recover');
    expect(d.lastEvent).toEqual({ type: 'bossHit' });
  });

  it('fuera del círculo: esquiva y queda ABIERTO', () => {
    const d = opened();
    expect(d.bossPhase).toBe('opening');
    expect(d.lastEvent).toEqual({ type: 'dodge' });
  });

  it('la apertura caduca sola: opening → recover', () => {
    const d = duelCloseOpening(opened());
    expect(d.bossPhase).toBe('recover');
    expect(duelCloseOpening(d)).toEqual(d); // no-op fuera de opening
  });

  it('fuera de telegraph la resolución no hace nada (pura, sin mutar)', () => {
    const d = createDuel(MINION);
    expect(duelResolveTelegraph(d, true)).toEqual(d);
    const t = telegraphing();
    duelResolveTelegraph(t, true);
    expect(t.bossPhase).toBe('telegraph');
  });
});

describe('duelReceiveAttack — daño por golpe y KO del duelo', () => {
  it('golpe normal: −1 HP', () => {
    const d = duelReceiveAttack(createDuel(WARRIOR));
    expect(d.bossHp).toBe(6);
    expect(d.lastEvent).toEqual({ type: 'playerHit', damage: 1 });
  });

  it('CASTIGO en apertura: daño x2 y la consume', () => {
    const d = duelReceiveAttack(opened(WARRIOR));
    expect(d.bossHp).toBe(7 - OPENING_DAMAGE);
    expect(d.lastEvent).toEqual({ type: 'playerHit', damage: OPENING_DAMAGE });
    expect(d.bossPhase).toBe('recover');
  });

  it('KO: al llegar a 0 el duelo queda down (sin HP negativo)', () => {
    let d = createDuel(MINION); // 3 HP
    d = duelReceiveAttack(d);
    d = duelReceiveAttack(d);
    d = duelReceiveAttack(d);
    expect(d.bossHp).toBe(0);
    expect(d.bossPhase).toBe('down');
  });

  it('castigo x2 sobre 1 HP no deja HP negativo', () => {
    let d = createDuel(MINION);
    d = duelReceiveAttack(d);
    d = duelReceiveAttack(d); // 1 HP restante
    d = duelReceiveAttack({ ...d, bossPhase: 'opening' }); // castigo x2
    expect(d.bossHp).toBe(0);
    expect(d.bossPhase).toBe('down');
  });

  it('un duelo down ya no recibe nada (no-op)', () => {
    let d = createDuel(MINION);
    d = duelReceiveAttack(d);
    d = duelReceiveAttack(d);
    d = duelReceiveAttack(d);
    expect(duelReceiveAttack(d)).toEqual(d);
  });
});

describe('pickAttackTarget — prioridad ABSOLUTA del opening (regla de Charly)', () => {
  const duel = (bossId, bossPhase = 'recover') => ({
    bossId,
    bossHp: 3,
    bossMaxHp: 3,
    bossPhase,
    lastEvent: null,
  });

  it('sin duelos en rango → null', () => {
    expect(pickAttackTarget([duel('a')], { a: ATTACK_RANGE + 1 })).toBeNull();
    expect(pickAttackTarget([], {})).toBeNull();
  });

  it('sin openings: el más cercano dentro de rango', () => {
    const target = pickAttackTarget(
      [duel('lejos'), duel('cerca')],
      { lejos: 3.0, cerca: 1.0 },
    );
    expect(target).toBe('cerca');
  });

  it('PRIORIDAD: un opening en rango gana aunque otro esté MÁS CERCA', () => {
    const target = pickAttackTarget(
      [duel('pegado'), duel('abierto', 'opening')],
      { pegado: 0.5, abierto: ATTACK_RANGE }, // el abierto, justo al límite
    );
    expect(target).toBe('abierto');
  });

  it('entre varios openings en rango: el más cercano de ELLOS', () => {
    const target = pickAttackTarget(
      [duel('a', 'opening'), duel('b', 'opening'), duel('c')],
      { a: 3.0, b: 2.0, c: 0.5 },
    );
    expect(target).toBe('b');
  });

  it('un opening FUERA de rango no cuenta: cae al más cercano normal', () => {
    const target = pickAttackTarget(
      [duel('abiertoLejos', 'opening'), duel('normal')],
      { abiertoLejos: ATTACK_RANGE + 0.1, normal: 2.0 },
    );
    expect(target).toBe('normal');
  });

  it('los duelos down se ignoran aunque estén pegados', () => {
    const target = pickAttackTarget(
      [duel('ko', 'down'), duel('vivo')],
      { ko: 0.2, vivo: 2.0 },
    );
    expect(target).toBe('vivo');
  });
});

describe('geometría pura — resolución por posición', () => {
  it('distanceXZ mide en el plano del suelo', () => {
    expect(distanceXZ({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(5);
  });

  it('isInsideZone: dentro en el borde exacto, fuera pasado el radio', () => {
    const center = { x: 10, z: -5 };
    expect(
      isInsideZone({ x: 10, z: -5 + DANGER_RADIUS }, center, DANGER_RADIUS),
    ).toBe(true);
    expect(
      isInsideZone(
        { x: 10, z: -5 + DANGER_RADIUS + 0.01 },
        center,
        DANGER_RADIUS,
      ),
    ).toBe(false);
  });
});

describe('constantes de combate — decisiones conscientes y ajustables', () => {
  it('telegraph de 650ms: dejarse atrapar TIENE consecuencia', () => {
    expect(TELEGRAPH_DELAY_MS).toBe(650);
  });

  it('REVERSIÓN de diseño (playtest): el rango de ataque SUPERA al círculo — hit-and-run', () => {
    expect(DANGER_RADIUS).toBe(2.5);
    expect(ATTACK_RANGE).toBe(3.5);
    expect(ATTACK_RANGE).toBeGreaterThan(DANGER_RADIUS);
  });

  it('cooldown de ataque ~450ms y apertura de 600ms con daño x2', () => {
    expect(ATTACK_COOLDOWN_MS).toBe(450);
    expect(OPENING_MS).toBe(600);
    expect(OPENING_DAMAGE).toBe(2);
  });

  it('AGRO MÚLTIPLE: agro automático a 3.5 y leash individual a 9.0', () => {
    expect(AGGRO_RANGE).toBe(3.5);
    expect(LEASH_RANGE).toBe(9.0);
    expect(LEASH_RANGE).toBeGreaterThan(AGGRO_RANGE); // histéresis sana
  });

  it('recovery agresivo 500-1000ms (playtest: 900-1800 hacía el ritmo lento, más con varios jefes)', () => {
    expect(BOSS_RECOVERY_MIN_MS).toBe(500);
    expect(BOSS_RECOVERY_MAX_MS).toBe(1000);
    expect(bossRecoveryDelay(() => 0)).toBe(500);
    expect(bossRecoveryDelay(() => 1)).toBe(1000);
    expect(bossRecoveryDelay(() => 0.5)).toBe(750);
  });
});

describe('persecución activa — helpers puros (sin cambios en v3)', () => {
  it('constantes: velocidad moderada entre andar (2.5) y correr (5) del jugador', () => {
    expect(BOSS_CHASE_SPEED).toBe(3.2);
    expect(CHASE_STOP_RANGE).toBe(1.5);
    expect(TELEGRAPH_RANGE).toBe(2.0);
    expect(TELEGRAPH_RANGE).toBeLessThan(DANGER_RADIUS);
  });

  it('chaseStep avanza hacia el jugador a speed·dt', () => {
    const next = chaseStep(
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { speed: 3.2, dt: 0.5, stopDistance: 1.5 },
    );
    expect(next.x).toBeCloseTo(1.6);
    expect(next.z).toBeCloseTo(0);
  });

  it('chaseStep respeta la diagonal (normaliza la dirección)', () => {
    const from = { x: 0, z: 0 };
    const next = chaseStep(from, { x: 30, z: 40 }, {
      speed: 2,
      dt: 1,
      stopDistance: 1,
    });
    expect(distanceXZ(from, next)).toBeCloseTo(2);
    expect(next.x / next.z).toBeCloseTo(30 / 40);
  });

  it('chaseStep frena en stopDistance y no retrocede si ya está más cerca', () => {
    const next = chaseStep({ x: 0, z: 0 }, { x: 2, z: 0 }, {
      speed: 3,
      dt: 1,
      stopDistance: 1.5,
    });
    expect(next.x).toBeCloseTo(0.5);
    const pos = { x: 0, z: 0 };
    expect(
      chaseStep(pos, { x: 1, z: 0 }, { speed: 3, dt: 1, stopDistance: 1.5 }),
    ).toEqual(pos);
    expect(
      chaseStep(pos, pos, { speed: 3, dt: 1, stopDistance: 1.5 }),
    ).toEqual(pos);
  });
});

describe('knockback — feedback de impacto (sin cambios en v3)', () => {
  it('constante de retroceso: medio paso, ajustable', () => {
    expect(KNOCKBACK_DISTANCE).toBe(0.5);
  });

  it('pushBack aleja exactamente dist en la línea jugador-jefe', () => {
    const next = pushBack({ x: 3, z: 0 }, { x: 0, z: 0 }, 0.5);
    expect(next.x).toBeCloseTo(3.5);
    expect(next.z).toBeCloseTo(0);
  });

  it('pushBack respeta la diagonal y el mismo punto no explota', () => {
    const next = pushBack({ x: 3, z: 4 }, { x: 0, z: 0 }, 1);
    expect(distanceXZ({ x: 0, z: 0 }, next)).toBeCloseTo(6);
    const pos = { x: 2, z: 2 };
    expect(pushBack(pos, { x: 2, z: 2 }, 0.5)).toEqual(pos);
  });
});

describe('invariante de sesión completa multi-agro', () => {
  it('esquivar y castigar tumba a los tres niveles sin perder aguante', () => {
    let session = createFreeSession();
    let now = 0;
    for (const boss of [MINION, MAGE, WARRIOR]) {
      let d = createDuel(boss);
      let guard = 0;
      while (d.bossPhase !== 'down' && guard++ < 20) {
        d = duelResolveTelegraph(duelStartTelegraph(d), false); // esquiva
        now += 10000;
        const s2 = registerAttack(session, now);
        expect(s2).not.toBe(session); // sin cooldown pendiente
        session = s2;
        d = duelReceiveAttack(d); // castigo x2
      }
      expect(d.bossPhase).toBe('down');
    }
    expect(session.playerHp).toBe(PLAYER_ARCADE_HP);
    expect(session.phase).toBe('combat');
  });

  it('tres golpes de CUALQUIER combinación de jefes tumban al jugador', () => {
    let session = createFreeSession();
    const duels = [createDuel(MINION), createDuel(MAGE), createDuel(WARRIOR)];
    for (const d of duels) {
      const hit = duelResolveTelegraph(duelStartTelegraph(d), true);
      expect(hit.lastEvent.type).toBe('bossHit');
      session = sessionTakeHit(session);
    }
    expect(session.phase).toBe('playerDown');
  });
});

describe('calma post-KO — el recién tumbado no se re-engancha (bug de playtest)', () => {
  it('POST_KO_COOLDOWN_MS = 3000 y canReaggro respeta la ventana', async () => {
    const { POST_KO_COOLDOWN_MS, canReaggro } = await import(
      '../src/Game/Logic/freeBattle.js'
    );
    expect(POST_KO_COOLDOWN_MS).toBe(3000);
    expect(canReaggro(1000, undefined)).toBe(true); // nunca fue tumbado
    expect(canReaggro(4999, 5000)).toBe(false); // dentro de la calma
    expect(canReaggro(5000, 5000)).toBe(true); // la calma expiró
  });
});
