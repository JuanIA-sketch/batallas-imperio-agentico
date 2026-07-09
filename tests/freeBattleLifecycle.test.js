import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import FreeBattleSystem from '../src/Game/Battle/FreeBattleSystem.class.js';
import {
  ATTACK_COOLDOWN_MS,
  TELEGRAPH_DELAY_MS,
  BOSS_RECOVERY_MAX_MS,
  OPENING_MS,
} from '../src/Game/Logic/freeBattle.js';

/**
 * "Playtest headless" del ciclo de vida completo del Modo Batalla Libre:
 * timers falsos + stubs de mundo/jefe/UI (los clips "terminan" al instante).
 *
 * REGRESIÓN (bug reportado por Charly): tras terminar una batalla libre
 * (victoria O derrota), el banner de encuentro no volvía a aparecer para
 * ningún jefe. La sospecha: game.battleActive / game.freeBattleActive se
 * quedan en true al terminar — updateEncounters queda muerto para siempre.
 * Estos tests juegan duelos completos y exigen que TODOS los flags y
 * recursos queden liberados al final, gane quien gane.
 */

const MINION = { id: 'umbral', nombre: 'El Guardián del Umbral', nivel: 0 };

function makeStubs() {
  const game = {
    battleActive: false,
    freeBattleActive: false,
    scene: { add: vi.fn(), remove: vi.fn() },
    camera: { shake: vi.fn(), punchZoom: vi.fn() },
    time: { delta: 1 / 60 },
  };
  const player = {
    player: { position: { x: 0, y: 0, z: 2 } },
    faceTowards: vi.fn(),
    playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
  };
  const npc = {
    data: MINION,
    scaleFactor: 1,
    model: { position: { x: 0, y: 0, z: 0 } },
    faceTowards: vi.fn(),
    playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
  };
  const ui = {
    open: vi.fn(),
    close: vi.fn(),
    showRecover: vi.fn(),
    showTelegraph: vi.fn(),
    showOpening: vi.fn(),
    showEvent: vi.fn(),
    showOutcome: vi.fn(),
  };
  const world = { game, player };
  return { game, player, npc, ui, world };
}

/** Deja pasar la recuperación del jefe y su telegraph completo. */
function bossFullSwing() {
  vi.advanceTimersByTime(BOSS_RECOVERY_MAX_MS + TELEGRAPH_DELAY_MS);
}

describe('ciclo de vida del Modo Batalla Libre (headless)', () => {
  let stubs;
  let system;

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'performance'],
    });
    vi.stubGlobal('window', {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    stubs = makeStubs();
    system = new FreeBattleSystem({ world: stubs.world, ui: stubs.ui });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('al arrancar activa ambos flags y abre la UI', () => {
    system.start(MINION, stubs.npc);
    expect(stubs.game.battleActive).toBe(true);
    expect(stubs.game.freeBattleActive).toBe(true);
    expect(stubs.ui.open).toHaveBeenCalled();
  });

  it('REGRESIÓN victoria: al tumbar al jefe TODO queda liberado (banner listo)', () => {
    system.start(MINION, stubs.npc);
    // Minion: 3 HP. El jugador pega 3 veces junto al jefe, respetando cooldown.
    for (let i = 0; i < 3; i++) {
      system.handleAttack();
      vi.advanceTimersByTime(ATTACK_COOLDOWN_MS + 50);
    }
    expect(system.state?.phase ?? 'ended').toMatch(/bossDown|ended/);
    // Muerte + pausa tendido + levantarse (los clips stub terminan solos)
    vi.advanceTimersByTime(10000);

    expect(stubs.game.battleActive).toBe(false);
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(system.state).toBeNull();
    expect(stubs.ui.close).toHaveBeenCalled();
    expect(window.removeEventListener).toHaveBeenCalledWith(
      'keydown',
      system._onKeyDown,
    );
    expect(stubs.game.scene.remove).toHaveBeenCalled(); // círculo retirado
  });

  it('REGRESIÓN derrota: al caer el jugador TODO queda liberado (banner listo)', () => {
    system.start(MINION, stubs.npc);
    // El jugador se queda quieto pegado al jefe: 3 golpes = playerDown
    for (let i = 0; i < 3; i++) {
      bossFullSwing();
    }
    // Mensaje final + cierre diferido
    vi.advanceTimersByTime(10000);

    expect(stubs.game.battleActive).toBe(false);
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(system.state).toBeNull();
    expect(stubs.ui.close).toHaveBeenCalled();
  });

  it('tras terminar, se puede empezar OTRA batalla libre con normalidad', () => {
    system.start(MINION, stubs.npc);
    for (let i = 0; i < 3; i++) {
      system.handleAttack();
      vi.advanceTimersByTime(ATTACK_COOLDOWN_MS + 50);
    }
    vi.advanceTimersByTime(10000);

    system.start(MINION, stubs.npc);
    expect(stubs.game.battleActive).toBe(true);
    expect(system.state.phase).toBe('combat');
  });

  it('esquivar deja al jefe abierto y la apertura caduca sola sin romper el ciclo', () => {
    system.start(MINION, stubs.npc);
    stubs.player.player.position.z = 50; // lejos del círculo
    bossFullSwing();
    expect(system.state.bossPhase).toBe('opening');
    vi.advanceTimersByTime(OPENING_MS + 10);
    expect(system.state.bossPhase).toBe('recover');
    expect(stubs.game.battleActive).toBe(true); // el duelo sigue vivo
  });
});
