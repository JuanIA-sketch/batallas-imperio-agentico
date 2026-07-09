import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import FreeBattleSystem from '../src/Game/Battle/FreeBattleSystem.class.js';
import {
  ATTACK_COOLDOWN_MS,
  CHASE_STOP_RANGE,
  TELEGRAPH_RANGE,
} from '../src/Game/Logic/freeBattle.js';

/**
 * "Playtest headless" del ciclo de vida completo del Modo Batalla Libre:
 * timers falsos + stubs de mundo/jefe/UI (los clips "terminan" al instante)
 * y frames simulados (update() + avance de reloj), como el bucle real.
 *
 * Cubre las REGRESIONES del playtest de Charly:
 * - flags liberados al terminar (victoria Y derrota) → el banner puede
 *   volver (el rearm del sensor se testea en proximity.test.js);
 * - el jefe PERSIGUE al jugador y solo telegrafía con la presa a tiro;
 * - al terminar, el jefe vuelve a su puesto de guardia.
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
    setMoving: vi.fn(),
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

describe('ciclo de vida del Modo Batalla Libre (headless)', () => {
  let stubs;
  let system;

  const bossPlayerDistance = () => {
    const b = stubs.npc.model.position;
    const p = stubs.player.player.position;
    return Math.hypot(b.x - p.x, b.z - p.z);
  };

  /** Simula frames reales: reloj + update() por paso. */
  const frames = (ms, step = 50) => {
    for (let t = 0; t < ms; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
    }
  };

  /** Corre frames hasta cumplir la condición (o revienta el presupuesto). */
  const framesUntil = (cond, maxMs = 40000, step = 50) => {
    for (let t = 0; t < maxMs; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
      if (cond()) return true;
    }
    return false;
  };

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

  it('PERSECUCIÓN: el jefe acorta distancia frame a frame y camina (setMoving)', () => {
    stubs.player.player.position.z = 10;
    system.start(MINION, stubs.npc);
    frames(1000);
    const d1 = bossPlayerDistance();
    expect(d1).toBeLessThan(10); // ya avanzó hacia el jugador
    expect(stubs.npc.setMoving).toHaveBeenCalledWith(true);
    frames(600);
    expect(bossPlayerDistance()).toBeLessThan(d1); // y sigue avanzando
  });

  it('PERSECUCIÓN: solo telegrafía con la presa a tiro (TELEGRAPH_RANGE)', () => {
    stubs.player.player.position.z = 12;
    system.start(MINION, stubs.npc);
    const ignited = framesUntil(
      () => system.state?.bossPhase === 'telegraph',
      15000,
    );
    expect(ignited).toBe(true);
    // En el frame del encendido, el jefe está a rango de telegraph
    expect(bossPlayerDistance()).toBeLessThanOrEqual(TELEGRAPH_RANGE + 0.2);
    expect(bossPlayerDistance()).toBeGreaterThanOrEqual(CHASE_STOP_RANGE);
  });

  it('REGRESIÓN victoria: al tumbar al jefe TODO queda liberado (banner listo)', () => {
    system.start(MINION, stubs.npc);
    // Minion: 3 HP. El jugador pega 3 veces junto al jefe, respetando cooldown.
    for (let i = 0; i < 3; i++) {
      // El knockback aleja al jefe: el jugador lo persigue entre golpes
      const b = stubs.npc.model.position;
      stubs.player.player.position.x = b.x;
      stubs.player.player.position.z = b.z + 1;
      system.handleAttack();
      vi.advanceTimersByTime(ATTACK_COOLDOWN_MS + 50);
    }
    expect(system.state?.phase ?? 'ended').toMatch(/bossDown|ended/);
    frames(10000); // muerte + pausa tendido + levantarse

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

  it('REGRESIÓN derrota: quedarse quieto = 3 golpes y TODO queda liberado', () => {
    system.start(MINION, stubs.npc);
    // El jugador no se mueve ni ataca: el jefe lo caza y lo tumba solo
    const ended = framesUntil(() => stubs.game.battleActive === false);
    expect(ended).toBe(true);
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(system.state).toBeNull();
    expect(stubs.ui.close).toHaveBeenCalled();
  });

  it('al terminar, el jefe vuelve a su puesto de guardia original', () => {
    stubs.player.player.position.z = 8;
    system.start(MINION, stubs.npc); // puesto: (0, 0)
    frames(1500); // la persecución ya lo movió
    expect(stubs.npc.model.position.z).not.toBe(0);
    framesUntil(() => stubs.game.battleActive === false);
    expect(stubs.npc.model.position.x).toBe(0);
    expect(stubs.npc.model.position.z).toBe(0);
  });

  it('FEEDBACK: al conectar un golpe hay flinch, retroceso y golpe de cámara', () => {
    system.start(MINION, stubs.npc); // jefe en (0,0), jugador en (0,2)
    system.handleAttack();
    // El jefe retrocede alejándose del jugador (knockback: z se hace negativo)
    expect(stubs.npc.model.position.z).toBeLessThan(0);
    expect(stubs.npc.playBattleClip).toHaveBeenCalledWith(
      'Hit_A',
      expect.objectContaining({ fallbackName: 'Hit_B' }),
    );
    expect(stubs.game.camera.shake).toHaveBeenCalled();
    expect(stubs.game.camera.punchZoom).toHaveBeenCalled();
  });

  it('esquivar deja al jefe abierto y la apertura caduca sin romper el ciclo', () => {
    system.start(MINION, stubs.npc);
    framesUntil(() => system.state?.bossPhase === 'telegraph', 15000);
    stubs.player.player.position.z = 50; // sal del círculo antes del golpe
    framesUntil(() => system.state?.bossPhase === 'opening', 2000);
    expect(system.state.bossPhase).toBe('opening');
    framesUntil(() => system.state?.bossPhase === 'recover', 2000);
    expect(system.state.bossPhase).toBe('recover');
    expect(stubs.game.battleActive).toBe(true); // el duelo sigue vivo
  });

  it('tras terminar, se puede empezar OTRA batalla libre con normalidad', () => {
    system.start(MINION, stubs.npc);
    for (let i = 0; i < 3; i++) {
      // El knockback aleja al jefe: el jugador lo persigue entre golpes
      const b = stubs.npc.model.position;
      stubs.player.player.position.x = b.x;
      stubs.player.player.position.z = b.z + 1;
      system.handleAttack();
      vi.advanceTimersByTime(ATTACK_COOLDOWN_MS + 50);
    }
    frames(10000);

    system.start(MINION, stubs.npc);
    expect(stubs.game.battleActive).toBe(true);
    expect(system.state.phase).toBe('combat');
  });
});
