import * as THREE from 'three';
import Game from '../Game.class';
import {
  computeMoveVector,
  computeFacingAngle,
  integratePosition,
  isSprinting,
  resolveMovementState,
} from '../Logic/movement.js';
import AVATARS from '../../content/avatars.json';

// Velocidades en unidades por segundo — el único lugar donde se ajustan.
const SPEEDS = {
  walk: 2.5,
  run: 5.0,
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

    this.game.camera.setFollowTarget(this.player);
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
    };
    this.animation.actions.idle.play();
  }

  setAnimationState(state) {
    if (state === this.animation.current) return;

    const next = this.animation.actions[state];
    const prev = this.animation.actions[this.animation.current];
    next.reset();
    next.crossFadeFrom(prev, ANIMATION_FADE, true);
    next.play();
    this.animation.current = state;
  }

  update() {
    const delta = this.time.delta;
    const keys = this.game.keyboard.keys;
    const cameraYaw = this.game.camera.controls.getAzimuthalAngle();
    const dir = computeMoveVector(keys, cameraYaw);
    const state = resolveMovementState(dir, isSprinting(keys));

    if (state !== 'idle') {
      const next = integratePosition(
        { x: this.player.position.x, z: this.player.position.z },
        dir,
        SPEEDS[state],
        delta,
      );
      this.player.position.x = next.x;
      this.player.position.z = next.z;
      this.player.rotation.y = computeFacingAngle(dir);
    }
    this.setAnimationState(state);

    this.animation.mixer.update(delta);
  }
}
