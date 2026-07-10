import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import FreeBattleSystem from '../src/Game/Battle/FreeBattleSystem.class.js';
import { createTerrainHeight } from '../src/Game/Logic/terrain.js';

/**
 * REGRESIÓN (playtest de Charly, Expansión del mundo): los jefes en
 * persecución atravesaban el relieve — chaseStep solo escribe x/z y nadie
 * conectaba terrainHeight a la Y del jefe (solo a la del jugador). El
 * círculo de peligro tenía la Y clavada en 0.03 y quedaba enterrado en
 * ladera. FreeBattleSystem recibe ahora terrainHeight INYECTADO desde
 * World (mismo patrón que game/endScreen: el aislamiento del modo libre
 * no importa módulos de fuera).
 */

const BOSS = { id: 'a', nombre: 'Jefe A', nivel: 0 };

const terrainHeight = createTerrainHeight();

// Punto del anillo de exploración con colina de verdad (h > 1): barrido
// determinista sobre r=75 — la función es pura, el punto no cambia.
function findHillSpot() {
  for (let angle = 0; angle < Math.PI * 2; angle += 0.05) {
    const x = Math.cos(angle) * 75;
    const z = Math.sin(angle) * 75;
    if (terrainHeight(x, z) > 1) return { x, z };
  }
  throw new Error('no hay colina >1 en r=75: revisa TERRAIN_SEED');
}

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

describe('persecución sobre relieve — el jefe pisa el terreno', () => {
  let stubs;
  let system;

  const frames = (ms, step = 50) => {
    for (let t = 0; t < ms; t += step) {
      stubs.game.time.delta = step / 1000;
      vi.advanceTimersByTime(step);
      system.update();
    }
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
    const npc = makeNpc(BOSS, hill.x, hill.z);
    const player = {
      // El jugador está colina arriba, 4u más lejos del origen que el jefe
      player: {
        position: {
          x: hill.x * (79 / 75),
          y: terrainHeight(hill.x * (79 / 75), hill.z * (79 / 75)),
          z: hill.z * (79 / 75),
        },
      },
      faceTowards: vi.fn(),
      resetToIdle: vi.fn(),
      playBattleClip: vi.fn((name, opts = {}) => opts.onFinish?.()),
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
    stubs = { game, player, npc, ui, hill };
    system = new FreeBattleSystem({
      world: { game, player, bosses: [npc] },
      ui,
      endScreen: { show: vi.fn(), hide: vi.fn() },
      terrainHeight,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('al perseguir por una colina, la Y del jefe sigue al terreno (no lo atraviesa)', () => {
    system.start(BOSS, stubs.npc);
    frames(500);

    const pos = stubs.npc.model.position;
    const expected = terrainHeight(pos.x, pos.z);
    expect(expected).toBeGreaterThan(0.5); // el escenario es una colina real
    expect(pos.y).toBeCloseTo(expected, 6);
  });

  it('el círculo de peligro se asienta sobre el terreno, no en y=0', () => {
    system.start(BOSS, stubs.npc);
    frames(500);

    const entry = system.duels.get(BOSS.id);
    const pos = stubs.npc.model.position;
    expect(entry.zone.position.y).toBeCloseTo(
      terrainHeight(pos.x, pos.z) + 0.03,
      6,
    );
  });

  it('al liberarse por leash, vuelve a su puesto con la Y de su terreno', () => {
    system.start(BOSS, stubs.npc);
    frames(300);

    // El jugador huye lejísimos: leash individual → jefe a casa
    stubs.player.player.position.x = -80;
    stubs.player.player.position.z = -10;
    frames(100);

    expect(system.duels.size).toBe(0);
    const pos = stubs.npc.model.position;
    expect(pos.x).toBeCloseTo(stubs.hill.x, 6);
    expect(pos.z).toBeCloseTo(stubs.hill.z, 6);
    expect(pos.y).toBeCloseTo(terrainHeight(stubs.hill.x, stubs.hill.z), 6);
  });
});
