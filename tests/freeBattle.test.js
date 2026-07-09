import { describe, it, expect } from 'vitest';
import {
  createFreeBattle,
  beginFreeBattle,
  startTelegraph,
  resolveTelegraph,
  closeOpening,
  playerAttack,
  distanceXZ,
  isInsideZone,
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
} from '../src/Game/Logic/freeBattle.js';

/**
 * Modo Batalla Libre v2 — combate de movimiento + esquiva + contraataque
 * (reemplaza al QTE de tecla/ventana, decisión de Charly):
 * - Ataque libre con cooldown corto, disponible estando en rango.
 * - El jefe telegrafía una zona de peligro (círculo en el suelo); al
 *   vencerse el delay se resuelve POR POSICIÓN: dentro = golpe, fuera =
 *   esquiva.
 * - Esquivar abre al jefe (~600ms): el siguiente ataque castiga con daño x2.
 * - Un solo patrón de ataque (círculo centrado en el jefe); conos,
 *   embestidas y patrones múltiples quedan para una iteración futura.
 *
 * Reducer puro: recibe posición/tiempo como datos, jamás lee el reloj ni
 * la escena. El aislamiento del progreso lo vigila freeModeIsolation.
 */

const MINION = { id: 'umbral', nombre: 'El Guardián del Umbral', nivel: 0 };
const MAGE = { id: 'oraculo', nombre: 'El Oráculo', nivel: 1 };
const WARRIOR = { id: 'orquestador', nombre: 'El Orquestador', nivel: 2 };

// Atajo: combate ya iniciado (jefe recuperándose, jugador libre)
const inCombat = (boss = MINION) => beginFreeBattle(createFreeBattle(boss));
// Atajo: zona de peligro ya encendida
const telegraphing = (boss = MINION) => startTelegraph(inCombat(boss));
// Atajo: ataque válido (en rango, sin cooldown pendiente)
const attack = (s, nowMs = 100000) =>
  playerAttack(s, { nowMs, distance: ATTACK_RANGE });

describe('createFreeBattle — HP arcade escala por nivel (sin cambios)', () => {
  it('arranca en intro con el HP del nivel del jefe y 3 de aguante', () => {
    const s = createFreeBattle(WARRIOR);
    expect(s.phase).toBe('intro');
    expect(s.bossId).toBe('orquestador');
    expect(s.bossHp).toBe(7);
    expect(s.bossMaxHp).toBe(7);
    expect(s.playerHp).toBe(3);
    expect(s.lastEvent).toBeNull();
  });

  it('la tabla de HP por nivel sigue siendo 3 / 5 / 7', () => {
    expect(ARCADE_HP_BY_LEVEL).toEqual({ 0: 3, 1: 5, 2: 7 });
    expect(createFreeBattle(MINION).bossHp).toBe(3);
    expect(createFreeBattle(MAGE).bossHp).toBe(5);
    expect(PLAYER_ARCADE_HP).toBe(3);
  });

  it('rechaza jefes con nivel fuera de la tabla', () => {
    expect(() => createFreeBattle({ id: 'x', nivel: 9 })).toThrow(/nivel/);
  });
});

describe('beginFreeBattle / startTelegraph — ciclo del jefe', () => {
  it('intro → combat con el jefe recuperándose', () => {
    const s = inCombat();
    expect(s.phase).toBe('combat');
    expect(s.bossPhase).toBe('recover');
  });

  it('recover → telegraph (la zona de peligro se enciende)', () => {
    const s = telegraphing();
    expect(s.bossPhase).toBe('telegraph');
  });

  it('fuera de su fase no hacen nada', () => {
    const intro = createFreeBattle(MINION);
    expect(startTelegraph(intro)).toEqual(intro);
    const tele = telegraphing();
    expect(beginFreeBattle(tele)).toEqual(tele);
    expect(startTelegraph(tele)).toEqual(tele); // ya telegrafiando
  });
});

describe('resolveTelegraph — el golpe se resuelve POR POSICIÓN', () => {
  it('dentro del círculo: el jefe conecta (−1 aguante) y vuelve a recover', () => {
    const s = resolveTelegraph(telegraphing(), true);
    expect(s.phase).toBe('combat');
    expect(s.bossPhase).toBe('recover');
    expect(s.playerHp).toBe(2);
    expect(s.lastEvent).toEqual({ type: 'bossHit' });
  });

  it('fuera del círculo: esquiva y el jefe queda ABIERTO', () => {
    const s = resolveTelegraph(telegraphing(), false);
    expect(s.playerHp).toBe(3);
    expect(s.bossPhase).toBe('opening');
    expect(s.lastEvent).toEqual({ type: 'dodge' });
  });

  it('PLAYER DOWN: el tercer golpe recibido termina el duelo', () => {
    let s = telegraphing(WARRIOR);
    s = startTelegraph(resolveTelegraph(s, true));
    s = startTelegraph(resolveTelegraph(s, true));
    s = resolveTelegraph(s, true);
    expect(s.phase).toBe('playerDown');
    expect(s.playerHp).toBe(0);
  });

  it('fuera de telegraph no hace nada', () => {
    const s = inCombat();
    expect(resolveTelegraph(s, true)).toEqual(s);
  });

  it('no muta el estado original (función pura)', () => {
    const s = telegraphing();
    resolveTelegraph(s, true);
    expect(s.playerHp).toBe(3);
    expect(s.bossPhase).toBe('telegraph');
  });
});

describe('closeOpening — la apertura caduca sola', () => {
  it('opening → recover si el jugador no la aprovechó', () => {
    const s = closeOpening(resolveTelegraph(telegraphing(), false));
    expect(s.bossPhase).toBe('recover');
  });

  it('fuera de opening no hace nada', () => {
    const s = telegraphing();
    expect(closeOpening(s)).toEqual(s);
  });
});

describe('playerAttack — ataque libre con cooldown y rango', () => {
  it('golpe normal: jefe −1 HP y registra el momento del ataque', () => {
    const s = attack(inCombat(), 5000);
    expect(s.bossHp).toBe(2);
    expect(s.lastEvent).toEqual({ type: 'playerHit', damage: 1 });
    expect(s.lastAttackAt).toBe(5000);
  });

  it('cooldown: un segundo ataque antes de ATTACK_COOLDOWN_MS es no-op', () => {
    const first = attack(inCombat(), 5000);
    const spam = playerAttack(first, {
      nowMs: 5000 + ATTACK_COOLDOWN_MS - 1,
      distance: 0,
    });
    expect(spam).toEqual(first);
    const second = playerAttack(first, {
      nowMs: 5000 + ATTACK_COOLDOWN_MS,
      distance: 0,
    });
    expect(second.bossHp).toBe(1);
  });

  it('fuera de rango es no-op (hay que acercarse al jefe)', () => {
    const s = inCombat();
    expect(
      playerAttack(s, { nowMs: 5000, distance: ATTACK_RANGE + 0.01 }),
    ).toEqual(s);
  });

  it('atacar durante el telegraph está permitido: el riesgo es quedarse dentro', () => {
    const s = attack(telegraphing(), 5000);
    expect(s.bossHp).toBe(2);
    expect(s.bossPhase).toBe('telegraph'); // la amenaza sigue en pie
  });

  it('CASTIGO: atacar durante la apertura hace daño x2 y la consume', () => {
    const open = resolveTelegraph(telegraphing(WARRIOR), false);
    const s = attack(open, 5000);
    expect(s.bossHp).toBe(7 - OPENING_DAMAGE);
    expect(s.lastEvent).toEqual({ type: 'playerHit', damage: OPENING_DAMAGE });
    expect(s.bossPhase).toBe('recover'); // apertura consumida
  });

  it('BOSS DOWN: agotar el HP del jefe termina el duelo (sin HP negativo)', () => {
    let s = inCombat(MINION); // 3 HP
    s = attack(s, 1000);
    s = attack(s, 2000);
    const open = resolveTelegraph(startTelegraph(s), false);
    s = attack(open, 3000); // castigo x2 sobre 1 HP restante
    expect(s.phase).toBe('bossDown');
    expect(s.bossHp).toBe(0);
  });

  it('fuera de combate (intro/terminales) es no-op', () => {
    const intro = createFreeBattle(MINION);
    expect(attack(intro)).toEqual(intro);
    let down = inCombat(MINION);
    down = attack(down, 1000);
    down = attack(down, 2000);
    down = attack(down, 3000);
    expect(down.phase).toBe('bossDown');
    expect(attack(down, 4000)).toEqual(down);
  });
});

describe('geometría pura — resolución por posición', () => {
  it('distanceXZ mide en el plano del suelo', () => {
    expect(distanceXZ({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(5);
  });

  it('isInsideZone: dentro en el borde exacto, fuera pasado el radio', () => {
    const center = { x: 10, z: -5 };
    expect(isInsideZone({ x: 10, z: -5 + DANGER_RADIUS }, center, DANGER_RADIUS)).toBe(true);
    expect(isInsideZone({ x: 10, z: -5 + DANGER_RADIUS + 0.01 }, center, DANGER_RADIUS)).toBe(false);
  });
});

describe('constantes de combate — decisiones conscientes y ajustables', () => {
  it('telegraph de 650ms: dejarse atrapar TIENE consecuencia (playtest: 1000 daba escape gratis andando)', () => {
    expect(TELEGRAPH_DELAY_MS).toBe(650);
  });

  it('REVERSIÓN de diseño (playtest): el rango de ataque SUPERA al círculo — hit-and-run posible', () => {
    // Antes: ATTACK_RANGE === DANGER_RADIUS ("pegar exige exponerse").
    // Charly lo revirtió a propósito: pegar desde fuera del peligro
    // habilita golpear-y-retroceder sin comerse cada telegraph.
    expect(DANGER_RADIUS).toBe(2.5);
    expect(ATTACK_RANGE).toBe(3.5);
    expect(ATTACK_RANGE).toBeGreaterThan(DANGER_RADIUS);
  });

  it('cooldown de ataque ~450ms y apertura de 600ms con daño x2', () => {
    expect(ATTACK_COOLDOWN_MS).toBe(450);
    expect(OPENING_MS).toBe(600);
    expect(OPENING_DAMAGE).toBe(2);
  });

  it('la recuperación del jefe es aleatoria entre 900 y 1800ms según el rng', () => {
    expect(BOSS_RECOVERY_MIN_MS).toBe(900);
    expect(BOSS_RECOVERY_MAX_MS).toBe(1800);
    expect(bossRecoveryDelay(() => 0)).toBe(900);
    expect(bossRecoveryDelay(() => 1)).toBe(1800);
    expect(bossRecoveryDelay(() => 0.5)).toBe(1350);
  });
});

describe('invariantes del duelo completo', () => {
  it('esquivar cada telegraph y castigar tumba a cualquier jefe', () => {
    for (const boss of [MINION, MAGE, WARRIOR]) {
      let s = inCombat(boss);
      let now = 0;
      let guard = 0;
      while (s.phase === 'combat' && guard++ < 50) {
        s = resolveTelegraph(startTelegraph(s), false); // esquiva
        now += 10000; // sin cooldown pendiente
        s = playerAttack(s, { nowMs: now, distance: 0 }); // castigo x2
      }
      expect(s.phase).toBe('bossDown');
      expect(s.playerHp).toBe(3); // intacto: esquivó todo
    }
  });

  it('quedarse quieto dentro del círculo pierde el duelo en 3 golpes', () => {
    let s = inCombat(WARRIOR);
    let guard = 0;
    while (s.phase === 'combat' && guard++ < 10) {
      s = resolveTelegraph(startTelegraph(s), true);
    }
    expect(s.phase).toBe('playerDown');
    expect(s.bossHp).toBe(7); // el jefe ni se despeinó
  });
});

describe('persecución activa — el jefe impone la amenaza (ajuste de playtest)', () => {
  it('constantes: velocidad moderada entre andar (2.5) y correr (5) del jugador', async () => {
    const m = await import('../src/Game/Logic/freeBattle.js');
    expect(m.BOSS_CHASE_SPEED).toBe(3.2);
    expect(m.CHASE_STOP_RANGE).toBe(1.5); // se planta a distancia personal
    expect(m.TELEGRAPH_RANGE).toBe(2.0); // telegrafía solo con presa a tiro
    expect(m.TELEGRAPH_RANGE).toBeLessThan(m.DANGER_RADIUS); // arranca DENTRO del círculo
  });

  it('chaseStep avanza hacia el jugador a speed·dt', async () => {
    const { chaseStep } = await import('../src/Game/Logic/freeBattle.js');
    const next = chaseStep(
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { speed: 3.2, dt: 0.5, stopDistance: 1.5 },
    );
    expect(next.x).toBeCloseTo(1.6);
    expect(next.z).toBeCloseTo(0);
  });

  it('chaseStep respeta la diagonal (normaliza la dirección)', async () => {
    const { chaseStep, distanceXZ } = await import(
      '../src/Game/Logic/freeBattle.js'
    );
    const from = { x: 0, z: 0 };
    const next = chaseStep(from, { x: 30, z: 40 }, {
      speed: 2,
      dt: 1,
      stopDistance: 1,
    });
    expect(distanceXZ(from, next)).toBeCloseTo(2);
    expect(next.x / next.z).toBeCloseTo(30 / 40); // misma dirección
  });

  it('chaseStep NO invade la distancia personal: frena en stopDistance', async () => {
    const { chaseStep } = await import('../src/Game/Logic/freeBattle.js');
    // A 2 unidades con paso de 3: se queda exactamente a stopDistance
    const next = chaseStep({ x: 0, z: 0 }, { x: 2, z: 0 }, {
      speed: 3,
      dt: 1,
      stopDistance: 1.5,
    });
    expect(next.x).toBeCloseTo(0.5);
  });

  it('chaseStep ya dentro de stopDistance no se mueve (ni retrocede)', async () => {
    const { chaseStep } = await import('../src/Game/Logic/freeBattle.js');
    const pos = { x: 0, z: 0 };
    expect(chaseStep(pos, { x: 1, z: 0 }, { speed: 3, dt: 1, stopDistance: 1.5 })).toEqual(pos);
    expect(chaseStep(pos, pos, { speed: 3, dt: 1, stopDistance: 1.5 })).toEqual(pos);
  });
});

describe('knockback — feedback de impacto al conectar (ajuste de playtest)', () => {
  it('constante de retroceso: medio paso, ajustable', async () => {
    const m = await import('../src/Game/Logic/freeBattle.js');
    expect(m.KNOCKBACK_DISTANCE).toBe(0.5);
  });

  it('pushBack aleja al jefe del jugador exactamente dist, en su línea', async () => {
    const { pushBack, distanceXZ } = await import(
      '../src/Game/Logic/freeBattle.js'
    );
    const boss = { x: 3, z: 0 };
    const player = { x: 0, z: 0 };
    const next = pushBack(boss, player, 0.5);
    expect(next.x).toBeCloseTo(3.5);
    expect(next.z).toBeCloseTo(0);
    expect(distanceXZ(player, next)).toBeCloseTo(3.5);
  });

  it('pushBack respeta la diagonal (dirección normalizada)', async () => {
    const { pushBack, distanceXZ } = await import(
      '../src/Game/Logic/freeBattle.js'
    );
    const boss = { x: 3, z: 4 }; // a 5 del origen
    const next = pushBack(boss, { x: 0, z: 0 }, 1);
    expect(distanceXZ({ x: 0, z: 0 }, next)).toBeCloseTo(6);
    expect(next.x / next.z).toBeCloseTo(3 / 4);
  });

  it('pushBack con ambos en el mismo punto no explota (sin dirección, no mueve)', async () => {
    const { pushBack } = await import('../src/Game/Logic/freeBattle.js');
    const pos = { x: 2, z: 2 };
    expect(pushBack(pos, { x: 2, z: 2 }, 0.5)).toEqual(pos);
  });
});
