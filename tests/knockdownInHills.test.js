import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import FreeBattleSystem from '../src/Game/Battle/FreeBattleSystem.class.js';
import { createTerrainHeight } from '../src/Game/Logic/terrain.js';

/**
 * REGRESIÓN BLOQUEANTE (playtest de Charly, Expansión del mundo): al
 * agotarse el aguante en el anillo de exploración no aparecía la pantalla
 * de derrota — jugador atascado con el mensaje pasivo del panel y sin
 * botón.
 *
 * Causa raíz REAL (no era la Y del terreno): la pantalla cuelga del
 * onFinish del clip de caída (Death_A, ~2s), y three.js NUNCA dispara
 * 'finished' para una acción desvanecida por crossfade (el fadeOut la
 * deja `enabled=false`). Si el jugador mantenía una tecla de movimiento
 * al caer — lo normal huyendo por las colinas — Player.setAnimationState
 * cancelaba el clip y el onFinish jamás llegaba. En la meseta de Fase 3
 * el golpe fatal se recibía quieto y por eso nunca se vio; el test
 * headless tampoco lo cazó porque su stub llamaba onFinish al instante.
 *
 * EL FIX: al caer se apaga freeBattleActive (battleActive sigue true) →
 * Player.update entra en la rama congelada y NUNCA puede cancelar el
 * clip: el flujo pantalla-espera-botón queda garantizado. Caído tampoco
 * deberías poder correr — congelar es lo correcto además de lo robusto.
 * Este test simula el clip con duración real (onFinish diferido 1500ms).
 */

const BOSS = { id: 'a', nombre: 'Jefe A', nivel: 0 }; // 3 golpes y cae
const KNOCKDOWN_CLIP_MS = 1500;

const terrainHeight = createTerrainHeight();

function findHillSpot() {
  for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
    const x = Math.cos(angle) * 75;
    const z = Math.sin(angle) * 75;
    if (terrainHeight(x, z) > 1) return { x, z };
  }
  throw new Error('no hay colina >1 en r=75: revisa TERRAIN_SEED');
}

describe('derrota en el anillo de exploración — la pantalla SIEMPRE llega', () => {
  let stubs;
  let system;

  const framesUntil = (cond, maxMs = 60000, step = 50) => {
    for (let t = 0; t < maxMs; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
      if (cond()) return true;
    }
    return false;
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const hill = findHillSpot();
    const game = {
      battleActive: false,
      freeBattleActive: false,
      scene: { add: vi.fn(), remove: vi.fn() },
      camera: { shake: vi.fn(), punchZoom: vi.fn() },
      time: { delta: 1 / 60 },
    };
    const npc = {
      data: BOSS,
      scaleFactor: 1,
      model: { position: { x: hill.x, y: terrainHeight(hill.x, hill.z), z: hill.z } },
      faceTowards: vi.fn(),
      setMoving: vi.fn(),
      playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
    };
    const player = {
      // Escenario EXACTO del reporte: fuera de r=50, pisando una colina
      player: {
        position: { x: hill.x, y: terrainHeight(hill.x, hill.z), z: hill.z },
      },
      faceTowards: vi.fn(),
      resetToIdle: vi.fn(),
      // Clip con duración REAL: el onFinish llega tarde, no al instante
      playBattleClip: vi.fn((name, opts = {}) => {
        if (opts.onFinish) setTimeout(opts.onFinish, KNOCKDOWN_CLIP_MS);
      }),
    };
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
    const endScreen = { show: vi.fn(), hide: vi.fn() };
    stubs = { game, player, npc, ui, endScreen };
    system = new FreeBattleSystem({
      world: { game, player, bosses: [npc] },
      ui,
      endScreen,
      terrainHeight,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const knockPlayerDown = () => {
    system.start(BOSS, stubs.npc);
    // El jugador se queda dentro del círculo: cada telegraph conecta
    const down = framesUntil(() => system.session?.phase === 'playerDown');
    expect(down).toBe(true);
  };

  it('al caer se CONGELA el movimiento: el clip de caída ya no puede ser cancelado', () => {
    knockPlayerDown();
    // El fix: sin esto, seguir moviéndose desvanecía Death_A y three.js
    // nunca dispara 'finished' en acciones desvanecidas → sin pantalla.
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(stubs.game.battleActive).toBe(true); // el mundo sigue en pausa
  });

  it('la pantalla de derrota llega tras el clip, también sobre terreno elevado', () => {
    knockPlayerDown();
    expect(stubs.endScreen.show).not.toHaveBeenCalled(); // aún cayendo

    vi.advanceTimersByTime(KNOCKDOWN_CLIP_MS + 50);
    expect(stubs.endScreen.show).toHaveBeenCalledTimes(1);
    const options = stubs.endScreen.show.mock.calls[0][0];
    expect(options.buttonText).toBeTruthy();
    expect(typeof options.onAction).toBe('function');
  });

  it('el botón levanta al jugador y devuelve TODO el control', () => {
    knockPlayerDown();
    vi.advanceTimersByTime(KNOCKDOWN_CLIP_MS + 50);

    stubs.endScreen.show.mock.calls[0][0].onAction();
    expect(stubs.endScreen.hide).toHaveBeenCalled();
    expect(stubs.player.resetToIdle).toHaveBeenCalled();
    expect(stubs.game.battleActive).toBe(false);
    expect(stubs.game.freeBattleActive).toBe(false);
    expect(system.session).toBeNull();
  });

  it('caído, ESPACIO no revive la sesión ni rompe nada', () => {
    knockPlayerDown();
    expect(() => system.handleAttack()).not.toThrow();
    expect(system.session.phase).toBe('playerDown');
  });
});
