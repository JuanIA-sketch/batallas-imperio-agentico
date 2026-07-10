import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as THREE from 'three';

/**
 * REGRESIÓN BLOQUEANTE (playtest de Charly, Fase 5): al perder las 3 vidas
 * arcade en el MODO EDUCATIVO no aparecía la pantalla "Has caído" y el
 * personaje quedaba congelado sin control (battleActive nunca se apaga).
 *
 * Causa raíz (verificada con el mixer REAL de three.js, misma primitiva que
 * el bug de Batalla Libre en 843b4b8 pero con OTRO disparador — aquí el
 * movimiento ya está congelado y WASD no puede cancelar nada):
 *
 * El fallo fatal reproduce el flinch Hit_A del jugador; al pulsar
 * "Continuar", onDefeat() lanza Death_A con crossfade (0.25s) desde él.
 * Si el click llega dentro de los ÚLTIMOS 0.25s de Hit_A, el flinch alcanza
 * su final DURANTE el fade y su 'finished' sí llega — pero su onFinish
 * (returnToIdle) veía `current === 'oneShot'` (¡que ahora es Death_A!) y
 * hacía resetToIdle(): Death_A quedaba desvanecido por crossfade y three.js
 * JAMÁS dispara 'finished' en una acción desvanecida (fadeOut →
 * enabled=false) → el onFinish que muestra la pantalla no llega nunca.
 *
 * En Batalla Libre el mismo par Hit_A→Death_A se lanza en el MISMO tick
 * (gap 0): el flinch se desvanece antes de alcanzar su final y su handler
 * nunca dispara — por eso allí no se ve. El gap del modo educativo lo pone
 * el click humano y puede caer donde sea.
 *
 * EL FIX: el onFinish envuelto solo vuelve al Idle si la acción que termina
 * SIGUE siendo la acción activa — un one-shot superado por otro posterior
 * termina en segundo plano sin pisar a su sucesor. Aplica igual a BossNPC
 * (mismo wrapper): sin el guard, el die() del fatality educativo sufría la
 * misma carrera (cámara clavada en el jefe, endBattle nunca llega).
 *
 * Estos tests usan el Player/BossNPC REALES con AnimationMixer real y clips
 * sintéticos: los stubs de playBattleClip de otros tests no pueden cazar
 * esta carrera (vive dentro del mixer).
 */

const FADE = 0.25; // ANIMATION_FADE de Player/animator
const HIT_DUR = 1.0;
const DEATH_DUR = 2.0;
const STEP = 1 / 60;

function makeClip(name, dur) {
  const track = new THREE.VectorKeyframeTrack(
    '.position',
    [0, dur],
    [0, 0, 0, 0, 0, 0],
  );
  return new THREE.AnimationClip(name, dur, [track]);
}

function makeClips() {
  return [
    makeClip('Idle', 1.067),
    makeClip('Walking_A', 1.067),
    makeClip('Running_B', 1.067),
    makeClip('Hit_A', HIT_DUR),
    makeClip('Death_A', DEATH_DUR),
    makeClip('Death_C_Skeletons', DEATH_DUR),
  ];
}

// Game.getInstance() mockeado: el stub se rellena en cada beforeEach
const stubGame = {};
vi.mock('../src/Game/Game.class', () => ({
  default: { getInstance: () => stubGame },
}));

const { default: Player } = await import('../src/Game/Entities/Player.class.js');
const { default: BossNPC } = await import('../src/Game/Entities/BossNPC.class.js');
const { default: AVATARS } = await import('../src/content/avatars.json');

function fillStubGame() {
  const clips = makeClips();
  const items = {};
  // El Player carga el avatar elegido (fallback AVATARS[0]) y BossNPC su
  // modelo por id: todos apuntan al mismo recurso sintético.
  items[AVATARS[0].model] = { scene: new THREE.Object3D(), animations: clips };
  items['boss-model'] = { scene: new THREE.Object3D(), animations: clips };

  Object.keys(stubGame).forEach((k) => delete stubGame[k]);
  Object.assign(stubGame, {
    selectedAvatarId: null,
    // Modo educativo: movimiento congelado, mixer vivo (rama frozen de update)
    battleActive: true,
    freeBattleActive: false,
    scene: { add: vi.fn(), remove: vi.fn() },
    resources: { items },
    time: { delta: STEP },
    camera: {
      setFollowTarget: vi.fn(),
      controls: { getAzimuthalAngle: () => 0 },
    },
    keyboard: { keys: {} },
  });
}

/** Avanza el juego frame a frame (solo animación: batalla educativa). */
function runSeconds(entity, seconds) {
  for (let t = 0; t < seconds; t += STEP) {
    stubGame.time.delta = STEP;
    entity.update();
  }
}

describe('derrota educativa — la pantalla "Has caído" SIEMPRE llega', () => {
  beforeEach(() => {
    fillStubGame();
  });

  // El gap = lo que tarda el jugador en pulsar "Continuar" tras el flinch
  // del fallo fatal. El caso letal es el click dentro del último fade de
  // Hit_A; los otros dos vigilan que el fix no rompa los timings que ya
  // funcionaban.
  const gaps = [
    ['click rápido (flinch aún a medias)', 0.3],
    ['click dentro del último fade del flinch — LA CARRERA', HIT_DUR - 0.15],
    ['click lento (flinch terminado hace rato)', 3.0],
  ];

  for (const [label, gap] of gaps) {
    it(`onFinish de Death_A llega con ${label}`, () => {
      const player = new Player();
      const showEndScreen = vi.fn();

      // Secuencia EXACTA de BattleSystem: handleAnswer (fallo) → flinch
      player.playBattleClip('Hit_A', { fallbackName: 'Hit_B' });
      runSeconds(player, gap);
      // "Continuar" → onDefeat(): Death_A con la pantalla colgada del final
      player.playBattleClip('Death_A', {
        fallbackName: 'Death_B',
        returnToIdle: false,
        onFinish: showEndScreen,
      });
      runSeconds(player, DEATH_DUR + 3);

      expect(showEndScreen).toHaveBeenCalledTimes(1);
    });
  }

  it('el Death_A no vuelve solo al Idle: el caído queda clavado hasta el botón', () => {
    const player = new Player();
    player.playBattleClip('Death_A', { returnToIdle: false, onFinish: vi.fn() });
    runSeconds(player, DEATH_DUR + 3);
    expect(player.animation.current).toBe('oneShot');
  });
});

describe('victoria educativa — el die() del fatality sufre la misma carrera', () => {
  beforeEach(() => {
    fillStubGame();
    // BossNPC pinta su etiqueta en un canvas: stub mínimo (entorno node)
    const ctx = {
      scale: vi.fn(),
      strokeText: vi.fn(),
      fillText: vi.fn(),
    };
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
    });
  });

  it('onFinish de die() llega aunque el flinch del jefe termine durante su fade', () => {
    const boss = new BossNPC(
      { id: 'b1', nombre: 'Jefe', nivel: 0, model: 'boss-model', tint: '#fff' },
      { x: 10, z: 0 },
    );
    const fatality = vi.fn();

    // Respuesta correcta fatal: el jefe encaja Hit_A; "Continuar" llega
    // dentro del último fade del flinch y onVictory lanza die()
    boss.playBattleClip('Hit_A', { fallbackName: 'Hit_B' });
    runSeconds(boss, HIT_DUR - 0.15);
    boss.die(fatality);
    runSeconds(boss, DEATH_DUR + 3);

    expect(fatality).toHaveBeenCalledTimes(1);
  });
});
