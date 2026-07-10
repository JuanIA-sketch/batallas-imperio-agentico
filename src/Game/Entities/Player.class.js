import * as THREE from 'three';
import Game from '../Game.class';
import {
  computeMoveVector,
  computeFacingAngle,
  integratePosition,
  isSprinting,
  resolveMovementState,
} from '../Logic/movement.js';
import { pushOutOfObstacles, clampToRadius } from '../Logic/collision.js';
import { WORLD_LIMIT_RADIUS } from '../Logic/terrain.js';
import AVATARS from '../../content/avatars.json';
import { playOneShot, crossFadeToLoop } from '../Utils/animator.js';

// Velocidades en unidades por segundo — el único lugar donde se ajustan.
// Subidas ~30% para el mundo agrandado (Expansión, pedido de Charly):
// andar 2.5→3.2 y correr 5→6.5. El jefe que persigue (BOSS_CHASE_SPEED
// 3.2) te alcanza justo al paso y sigue quedando atrás al correr — la
// relación de la Batalla Libre no cambia de signo.
const SPEEDS = {
  walk: 3.2,
  run: 6.5,
};
const ANIMATION_FADE = 0.25; // segundos de crossfade entre estados

export default class Player {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.time = this.game.time;

    // Modelo según el avatar elegido en la pantalla de selección
    // (Caballero como fallback si no hubo selección).
    const avatar =
      AVATARS.find((a) => a.id === this.game.selectedAvatarId) ?? AVATARS[0];
    this.modelResource = this.resources.items[avatar.model];
    this.setModelInstance();
    this.setAnimation();

    // Obstáculos sólidos del mundo (los inyecta World tras crear Scenery:
    // el Player nace antes que la escenografía).
    this.obstacles = [];
    // Función de altura del terreno (la inyecta World; null = plano y=0)
    this.terrainHeight = null;

    this.game.camera.setFollowTarget(this.player);
  }

  setObstacles(obstacles) {
    this.obstacles = obstacles;
  }

  setTerrainHeight(heightFn) {
    this.terrainHeight = heightFn;
  }

  setModelInstance() {
    this.player = this.modelResource.scene;
    this.player.position.set(0, 0, 0);

    this.player.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    this.scene.add(this.player);
  }

  setAnimation() {
    const mixer = new THREE.AnimationMixer(this.player);
    const clips = this.modelResource.animations;

    // Los clips se buscan por nombre, nunca por índice.
    this.animation = {
      mixer,
      actions: {
        idle: mixer.clipAction(THREE.AnimationClip.findByName(clips, 'Idle')),
        walk: mixer.clipAction(
          THREE.AnimationClip.findByName(clips, 'Walking_A'),
        ),
        // Running_B (trote): es el único clip de correr sin rebote del hueso
        // root y dura igual que Idle/Walking_A (1.067s), así los crossfades
        // no distorsionan la velocidad. Running_A bota el doble y se ve mal.
        run: mixer.clipAction(
          THREE.AnimationClip.findByName(clips, 'Running_B'),
        ),
      },
      current: 'idle',
      activeAction: null,
    };
    this.animation.actions.idle.play();
    this.animation.activeAction = this.animation.actions.idle;
  }

  setAnimationState(state) {
    if (state === this.animation.current) return;

    const next = this.animation.actions[state];
    next.reset();
    next.crossFadeFrom(this.animation.activeAction, ANIMATION_FADE, true);
    next.play();
    this.animation.current = state;
    this.animation.activeAction = next;
  }

  /**
   * Clip de combate una sola vez (ataque, hit, muerte) por nombre + fallback.
   * Con returnToIdle vuelve solo al Idle al terminar.
   */
  playBattleClip(name, { fallbackName, onFinish, returnToIdle = true } = {}) {
    const action = playOneShot({
      mixer: this.animation.mixer,
      clips: this.modelResource.animations,
      name,
      fallbackName,
      fromAction: this.animation.activeAction,
      onFinish: (finishedAction) => {
        // Solo vuelve al Idle si el clip que termina SIGUE siendo la acción
        // activa. Un one-shot superado (por movimiento en batalla libre, o
        // por otro one-shot posterior — el flinch Hit_A alcanzando su final
        // durante el crossfade hacia Death_A) termina en segundo plano y no
        // debe desvanecer a su sucesor: three.js jamás dispara 'finished'
        // en una acción desvanecida y la pantalla de derrota no llegaría.
        if (returnToIdle && this.animation.activeAction === finishedAction) {
          this.resetToIdle();
        }
        onFinish?.();
      },
    });
    if (action) {
      this.animation.current = 'oneShot';
      this.animation.activeAction = action;
    }
  }

  /** Vuelve al Idle desde cualquier acción (one-shot clavado incluido). */
  resetToIdle() {
    this.animation.activeAction = crossFadeToLoop(
      this.animation.actions.idle,
      this.animation.activeAction,
      ANIMATION_FADE,
    );
    this.animation.current = 'idle';
  }

  /** Gira el personaje para mirar hacia un punto del plano XZ. */
  faceTowards(x, z) {
    this.player.rotation.y = Math.atan2(
      x - this.player.position.x,
      z - this.player.position.z,
    );
  }

  /** Respawn: vuelve al punto de spawn, de pie y en Idle. */
  respawnAtOrigin() {
    this.player.position.set(0, 0, 0);
    this.player.rotation.y = 0;
    this.resetToIdle();
  }

  update() {
    const delta = this.time.delta;

    // La batalla educativa congela el movimiento; la batalla LIBRE no
    // (esquivar exige moverse). Las animaciones siguen vivas siempre.
    if (this.game.battleActive && !this.game.freeBattleActive) {
      this.animation.mixer.update(delta);
      return;
    }

    const keys = this.game.keyboard.keys;
    const cameraYaw = this.game.camera.controls.getAzimuthalAngle();
    const dir = computeMoveVector(keys, cameraYaw);
    const state = resolveMovementState(dir, isSprinting(keys));

    // Un one-shot de combate (ataque/hit) termina solo si estás quieto;
    // empezar a moverse lo cancela — la esquiva manda sobre la pose.
    if (this.animation.current === 'oneShot' && state === 'idle') {
      this.animation.mixer.update(delta);
      return;
    }

    if (state !== 'idle') {
      const next = integratePosition(
        { x: this.player.position.x, z: this.player.position.z },
        dir,
        SPEEDS[state],
        delta,
      );
      // Árboles y rocas son sólidos: el empuje radial hace resbalar por
      // el contorno en vez de frenar en seco.
      const resolved = clampToRadius(
        pushOutOfObstacles(next, this.obstacles),
        WORLD_LIMIT_RADIUS,
      );
      this.player.position.x = resolved.x;
      this.player.position.z = resolved.z;
      this.player.rotation.y = computeFacingAngle(dir);
    }
    // Pisar el terreno SIEMPRE (también quieto: el toggle estético del
    // relieve puede cambiar la altura bajo los pies).
    if (this.terrainHeight) {
      this.player.position.y = this.terrainHeight(
        this.player.position.x,
        this.player.position.z,
      );
    }
    this.setAnimationState(state);

    this.animation.mixer.update(delta);
  }
}
