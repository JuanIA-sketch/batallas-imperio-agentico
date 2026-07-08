import * as THREE from 'three';
import Game from '../Game.class';
import {
  computeMoveVector,
  computeFacingAngle,
  integratePosition,
  isMoving,
} from '../Logic/movement.js';

const WALK_SPEED = 2.5; // unidades por segundo
const ANIMATION_FADE = 0.25; // segundos de crossfade idle↔walk

export default class Player {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.time = this.game.time;

    this.modelResource = this.resources.items.knightModel;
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
    const cameraYaw = this.game.camera.controls.getAzimuthalAngle();
    const dir = computeMoveVector(this.game.keyboard.keys, cameraYaw);

    if (isMoving(dir)) {
      const next = integratePosition(
        { x: this.player.position.x, z: this.player.position.z },
        dir,
        WALK_SPEED,
        delta,
      );
      this.player.position.x = next.x;
      this.player.position.z = next.z;
      this.player.rotation.y = computeFacingAngle(dir);
      this.setAnimationState('walk');
    } else {
      this.setAnimationState('idle');
    }

    this.animation.mixer.update(delta);
  }
}
