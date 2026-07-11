import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import FreeBattleSystem from '../src/Game/Battle/FreeBattleSystem.class.js';
import {
  duelStartTelegraph,
  duelResolveTelegraph,
  ATTACK_COOLDOWN_MS,
  OPENING_DAMAGE,
} from '../src/Game/Logic/freeBattle.js';

/**
 * "Playtest headless" del AGRO MÚLTIPLE con 3 jefes stub: timers falsos,
 * frames simulados (update() + reloj) y UI inyectada. Escenario completo
 * pedido por Charly: agro automático por proximidad, KO de uno mientras
 * otros siguen, leash individual, prioridad de objetivo con opening
 * activo, y flags liberados en todos los finales.
 *
 * Mapa: A en (0,0) · B en (6,0) · C en (60,0). Jugador parte junto a A.
 */

const BOSS_A = { id: 'a', nombre: 'Jefe A', nivel: 0 }; // 3 HP
const BOSS_B = { id: 'b', nombre: 'Jefe B', nivel: 0 }; // 3 HP
const BOSS_C = { id: 'c', nombre: 'Jefe C', nivel: 2 }; // 7 HP

function makeNpc(data, x, z) {
  return {
    data,
    scaleFactor: 1,
    model: { position: { x, y: 0, z } },
    faceTowards: vi.fn(),
    setMoving: vi.fn(),
    playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
  };
}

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
    resetToIdle: vi.fn(),
    playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
  };
  const endScreen = { show: vi.fn(), hide: vi.fn() };
  const npcA = makeNpc(BOSS_A, 0, 0);
  const npcB = makeNpc(BOSS_B, 6, 0);
  const npcC = makeNpc(BOSS_C, 60, 0);
  const ui = {
    open: vi.fn(),
    close: vi.fn(),
    updatePlayer: vi.fn(),
    addDuelRow: vi.fn(),
    updateDuelRow: vi.fn(),
    removeDuelRow: vi.fn(),
    showRecover: vi.fn(),
    showTelegraph: vi.fn(),
    showOpening: vi.fn(),
    showEvent: vi.fn(),
    showOutcome: vi.fn(),
  };
  const world = { game, player, bosses: [npcA, npcB, npcC] };
  return { game, player, npcA, npcB, npcC, ui, endScreen, world };
}

describe('agro múltiple — ciclo de vida headless con 3 jefes', () => {
  let stubs;
  let system;

  const frames = (ms, step = 50) => {
    for (let t = 0; t < ms; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
    }
  };

  const framesUntil = (cond, maxMs = 60000, step = 50) => {
    for (let t = 0; t < maxMs; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
      if (cond()) return true;
    }
    return false;
  };

  /** Golpea N veces al objetivo elegible, persiguiéndolo entre swings. */
  const swing = (npc, times = 1) => {
    for (let i = 0; i < times; i++) {
      const b = npc.model.position;
      stubs.player.player.position.x = b.x;
      stubs.player.player.position.z = b.z + 1;
      system.handleAttack();
      vi.advanceTimersByTime(ATTACK_COOLDOWN_MS + 50);
    }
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
    stubs.onTrainingKO = vi.fn();
    system = new FreeBattleSystem({
      world: stubs.world,
      ui: stubs.ui,
      endScreen: stubs.endScreen,
      // Registro de KOs de entrenamiento (persistencia local): INYECTADO —
      // el modo libre no conoce el store, solo avisa "tumbé a este".
      onTrainingKO: stubs.onTrainingKO,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('AGRO AUTOMÁTICO: acercarse a otro jefe lo suma sin F; el lejano queda intacto', () => {
    system.start(BOSS_A, stubs.npcA);
    expect(system.duels.size).toBe(1);

    // El jugador camina hasta B: un frame de update basta para el agro
    stubs.player.player.position.x = 6;
    stubs.player.player.position.z = 2;
    system.update();
    expect(system.duels.size).toBe(2);
    expect(system.duels.has('b')).toBe(true);
    expect(stubs.ui.addDuelRow).toHaveBeenCalledTimes(2);
    // C está a 54 unidades: sigue en su estado normal
    expect(system.duels.has('c')).toBe(false);
  });

  it('PERSECUCIÓN MÚLTIPLE: ambos agroados acortan distancia a la vez', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    system.update(); // agroa B
    stubs.player.player.position.x = 3; // punto medio
    frames(800);
    // Ambos se movieron hacia el jugador desde sus puestos
    expect(stubs.npcA.model.position.x).toBeGreaterThan(0);
    expect(stubs.npcB.model.position.x).toBeLessThan(6);
  });

  it('KO PARCIAL: tumbar a uno lo devuelve a su puesto; el otro sigue cazando', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    system.update(); // agroa B (queda a distancia 2: elegible)
    swing(stubs.npcB, 3); // B (3 HP) cae — A está fuera de rango de ataque

    expect(system.duels.get('b').state.bossPhase).toBe('down');
    vi.advanceTimersByTime(1000); // pose en el suelo + Awaken (stubs al instante)

    expect(system.duels.has('b')).toBe(false); // liberado…
    expect(stubs.npcB.model.position.x).toBe(6); // …y de vuelta en su puesto
    expect(stubs.ui.removeDuelRow).toHaveBeenCalledWith('b');
    expect(system.duels.has('a')).toBe(true); // A sigue en la cacería
    expect(stubs.game.battleActive).toBe(true);
  });

  it('KO DE ENTRENAMIENTO: cada caída avisa al callback inyectado con el id del jefe', () => {
    system.start(BOSS_A, stubs.npcA);
    swing(stubs.npcA, 3); // A (3 HP) cae

    expect(stubs.onTrainingKO).toHaveBeenCalledTimes(1);
    expect(stubs.onTrainingKO).toHaveBeenCalledWith('a');
  });

  it('KO DE ENTRENAMIENTO: el leash (huir) NO cuenta como jefe vencido', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 40; // fuera del LEASH_RANGE de A
    stubs.player.player.position.z = 40;
    framesUntil(() => !system.duels.has('a'));

    expect(stubs.onTrainingKO).not.toHaveBeenCalled();
  });

  it('LEASH INDIVIDUAL: alejarse de UN jefe lo libera; el pegado a ti sigue', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    system.update(); // agroa B
    frames(400); // A empieza a perseguir (se acerca al jugador)

    // Teleport lejos de B pero con A persiguiéndote cerca: sólo B suelta
    stubs.player.player.position.x = -5;
    stubs.player.player.position.z = 0;
    stubs.npcA.model.position.x = -4; // A venía pegado a ti
    stubs.npcA.model.position.z = 0;
    system.update();

    expect(system.duels.has('b')).toBe(false);
    expect(stubs.npcB.model.position.x).toBe(6); // B de vuelta a su puesto
    expect(system.duels.has('a')).toBe(true);
    expect(stubs.game.battleActive).toBe(true);
  });

  it('PRIORIDAD DE OBJETIVO: el opening en rango gana aunque otro esté más cerca', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    system.update(); // agroa B

    // Escena controlada: A abierto a distancia 3; B cerrado a distancia 1
    const a = system.duels.get('a');
    a.state = duelResolveTelegraph(duelStartTelegraph(a.state), false);
    expect(a.state.bossPhase).toBe('opening');
    stubs.player.player.position.x = 0;
    stubs.player.player.position.z = 0;
    stubs.npcA.model.position.x = 0;
    stubs.npcA.model.position.z = 3;
    stubs.npcB.model.position.x = 0;
    stubs.npcB.model.position.z = 1;

    system.handleAttack();

    expect(system.duels.get('a').state.bossHp).toBe(3 - OPENING_DAMAGE); // castigo x2
    expect(system.duels.get('b').state.bossHp).toBe(3); // el cercano, intacto
  });

  it('PLAYER DOWN: pantalla de derrota visible (reutilizada del modo educativo) que ESPERA tu botón', () => {
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    stubs.player.player.position.z = 1;
    system.update(); // agroa B; el jugador se queda quieto entre ambos

    // Los 3 golpes llegan y aparece la pantalla de derrota (no un cierre mudo)
    const shown = framesUntil(() => stubs.endScreen.show.mock.calls.length > 0);
    expect(shown).toBe(true);
    expect(system.session.phase).toBe('playerDown');
    const options = stubs.endScreen.show.mock.calls[0][0];
    expect(options.title).toBeTruthy();
    expect(options.buttonText).toBeTruthy();
    // La sesión NO se disuelve sola: espera la decisión del jugador
    frames(5000);
    expect(stubs.game.battleActive).toBe(true);

    // Botón de reinicio: levanta al jugador, libera todo y devuelve el control
    options.onAction();
    expect(stubs.endScreen.hide).toHaveBeenCalled();
    expect(stubs.player.resetToIdle).toHaveBeenCalled();
    expect(stubs.game.battleActive).toBe(false);
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(system.session).toBeNull();
    expect(system.duels.size).toBe(0);
    // Todos de vuelta en sus puestos de guardia
    expect(stubs.npcA.model.position.x).toBe(0);
    expect(stubs.npcB.model.position.x).toBe(6);
    expect(stubs.ui.close).toHaveBeenCalled();

    // Y la siguiente cacería arranca con el aguante restaurado a 3
    system.start(BOSS_A, stubs.npcA);
    expect(system.session.playerHp).toBe(3);
  });

  it('CACERÍA LIMPIADA: KO del último jefe cierra la sesión con su mensaje', () => {
    system.start(BOSS_A, stubs.npcA); // sólo A: nadie más cerca
    swing(stubs.npcA, 3);
    expect(system.duels.get('a').state.bossPhase).toBe('down');

    const ended = framesUntil(() => stubs.game.battleActive === false, 15000);
    expect(ended).toBe(true);
    expect(stubs.ui.showOutcome).toHaveBeenCalledWith('cleared');
    expect(system.session).toBeNull();
    expect(window.removeEventListener).toHaveBeenCalledWith(
      'keydown',
      system._onKeyDown,
    );
    expect(stubs.game.scene.remove).toHaveBeenCalled(); // círculos retirados
  });

  it('REGRESIÓN POST-KO: el tumbado no se re-agroa en la calma aunque sigas pegado; después sí', () => {
    // Recovery al máximo (1000ms): A no llega a tumbar al jugador durante
    // la ventana que queremos observar — timings deterministas.
    vi.spyOn(Math, 'random').mockReturnValue(1);
    system.start(BOSS_A, stubs.npcA);
    stubs.player.player.position.x = 6;
    stubs.player.player.position.z = 1;
    system.update(); // agroa B (la sesión la mantiene viva A)
    swing(stubs.npcB, 3); // KO a B; el jugador queda junto a su puesto
    frames(800); // muerte + pose + Awaken: B liberado, de vuelta en (6,0)

    expect(system.duels.has('b')).toBe(false); // ← el bug: se re-agroaba aquí
    frames(1500); // seguimos pegados a su puesto, dentro de la calma
    expect(system.duels.has('b')).toBe(false);
    frames(2000); // la calma (3000ms desde la liberación) ya expiró
    expect(system.duels.has('b')).toBe(true); // vuelve a ser elegible
    expect(stubs.game.battleActive).toBe(true); // la sesión seguía viva
  });

  it('FEEDBACK intacto: al conectar hay flinch, retroceso y golpe de cámara', () => {
    system.start(BOSS_A, stubs.npcA); // jefe en (0,0), jugador en (0,2)
    system.handleAttack();
    expect(stubs.npcA.model.position.z).toBeLessThan(0); // knockback
    expect(stubs.npcA.playBattleClip).toHaveBeenCalledWith(
      'Hit_A',
      expect.objectContaining({ fallbackName: 'Hit_B' }),
    );
    expect(stubs.game.camera.shake).toHaveBeenCalled();
    expect(stubs.game.camera.punchZoom).toHaveBeenCalled();
  });

  it('tras terminar, se puede empezar OTRA cacería con normalidad', () => {
    system.start(BOSS_A, stubs.npcA);
    swing(stubs.npcA, 3);
    framesUntil(() => stubs.game.battleActive === false, 15000);

    system.start(BOSS_A, stubs.npcA);
    expect(stubs.game.battleActive).toBe(true);
    expect(system.session.phase).toBe('combat');
    expect(system.duels.size).toBe(1);
  });
});
