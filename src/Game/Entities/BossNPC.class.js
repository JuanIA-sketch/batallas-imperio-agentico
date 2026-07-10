import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import Game from '../Game.class';
import { SCALE_BY_LEVEL } from '../Logic/bossPlacement.js';
import { playOneShot, crossFadeToLoop } from '../Utils/animator.js';

const LABEL_MARGIN = 0.45; // separación del centro de la etiqueta sobre la cabeza

export default class BossNPC {
  /**
   * @param {object} data  entrada de bosses.json (id, nombre, nivel, model, tint…)
   * @param {{x: number, z: number}} position  del cálculo de bossPlacement
   * @param {number} index  índice estable, para desfasar la animación Idle
   */
  constructor(data, position, index = 0) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.time = this.game.time;
    this.data = data;

    this.setModelInstance(position);
    this.setAnimation(index);
    this.setLabel();
  }

  setModelInstance(position) {
    const resource = this.resources.items[this.data.model];
    this.modelResource = resource;

    // Los jefes comparten 4 GLBs: SkeletonUtils.clone es obligatorio para
    // clonar SkinnedMesh (un .clone() normal deja los huesos compartidos).
    this.model = cloneSkinned(resource.scene);
    // Origen del modelo en los pies: la escala crece hacia arriba y el jefe
    // queda plantado en el suelo sin flotar ni enterrarse.
    this.scaleFactor = SCALE_BY_LEVEL[this.data.nivel];
    this.model.scale.setScalar(this.scaleFactor);
    this.model.position.set(position.x, 0, position.z);
    // Mirando hacia el spawn (origen), que es de donde llega el jugador
    this.model.rotation.y = Math.atan2(-position.x, -position.z);

    this.model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // Clonar el material antes de teñir: si no, el tint contaminaría
        // a los demás jefes (y al jugador) que comparten el mismo modelo.
        child.material = child.material.clone();
        child.material.color = new THREE.Color(this.data.tint);
      }
    });

    this.scene.add(this.model);
  }

  setAnimation(index) {
    const mixer = new THREE.AnimationMixer(this.model);
    const clip = THREE.AnimationClip.findByName(
      this.modelResource.animations,
      'Idle',
    );
    const idleAction = mixer.clipAction(clip);
    idleAction.play();
    // Desfase determinista por índice: que los 10 no respiren sincronizados
    idleAction.time = (index * 0.37) % clip.duration;

    this.animation = { mixer, idleAction, activeAction: idleAction };
  }

  /**
   * Clip de combate una sola vez (Taunt, ataque, Hit, Death) por nombre +
   * fallback. Con returnToIdle vuelve solo al Idle al terminar.
   */
  playBattleClip(name, { fallbackName, onFinish, returnToIdle = true } = {}) {
    const action = playOneShot({
      mixer: this.animation.mixer,
      clips: this.modelResource.animations,
      name,
      fallbackName,
      fromAction: this.animation.activeAction,
      onFinish: (finishedAction) => {
        // Mismo guard que Player: un one-shot superado por otro (el flinch
        // terminando durante el crossfade hacia Death_C del fatality) no
        // debe desvanecer a su sucesor — el die() se quedaría sin
        // 'finished' y la batalla nunca cerraría.
        if (returnToIdle && this.animation.activeAction === finishedAction) {
          this.animation.activeAction = crossFadeToLoop(
            this.animation.idleAction,
            this.animation.activeAction,
          );
        }
        onFinish?.();
      },
    });
    if (action) this.animation.activeAction = action;
  }

  /** Muerte: el esqueleto cae y se queda en el suelo (clamp, sin volver a Idle). */
  die(onFinish) {
    this.playBattleClip('Death_C_Skeletons', {
      fallbackName: 'Death_A',
      returnToIdle: false,
      onFinish,
    });
  }

  /**
   * Alterna entre Idle y el andar de esqueleto (persecución en batalla
   * libre). Si un one-shot (ataque/hit/muerte) está al mando, no interfiere:
   * su onFinish devuelve a Idle y el siguiente frame retoma el andar.
   */
  setMoving(moving) {
    const anim = this.animation;
    if (moving && !anim.walkAction) {
      const clip =
        THREE.AnimationClip.findByName(
          this.modelResource.animations,
          'Walking_D_Skeletons',
        ) ??
        THREE.AnimationClip.findByName(this.modelResource.animations, 'Walking_A');
      if (!clip) return;
      anim.walkAction = anim.mixer.clipAction(clip);
    }
    const target = moving ? anim.walkAction : anim.idleAction;
    const from = anim.activeAction;
    if (from !== anim.idleAction && from !== anim.walkAction) return;
    if (!target || from === target) return;
    anim.activeAction = crossFadeToLoop(target, from);
  }

  /** Gira el jefe para encarar un punto del plano XZ (al jugador en batalla). */
  faceTowards(x, z) {
    this.model.rotation.y = Math.atan2(
      x - this.model.position.x,
      z - this.model.position.z,
    );
  }

  setLabel() {
    const dpr = 2;
    const canvas = document.createElement('canvas');
    canvas.width = 512 * dpr;
    canvas.height = 128 * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(this.data.nombre, 256, 44);
    ctx.fillStyle = this.data.tint;
    ctx.fillText(this.data.nombre, 256, 44);

    ctx.font = '28px Arial, sans-serif';
    ctx.lineWidth = 6;
    const nivelText = `Nv. ${this.data.nivel}`;
    ctx.strokeText(nivelText, 256, 96);
    ctx.fillStyle = '#dddddd';
    ctx.fillText(nivelText, 256, 96);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    this.label = new THREE.Sprite(material);
    // La etiqueta es hija del modelo escalado: se compensa con 1/escala para
    // que su tamaño y margen queden constantes en unidades de mundo.
    const s = this.scaleFactor;
    this.label.scale.set(2.4 / s, 0.6 / s, 1);
    // Altura dinámica: por encima de la cabeza del modelo que sea (el casco
    // del Knight llega a 2.32; una altura fija quedaba tapada por la malla).
    // Box3 se mide en mundo (ya escalado); se divide por s al volver a local.
    const top = new THREE.Box3().setFromObject(this.model).max.y;
    this.label.position.y = (top + LABEL_MARGIN) / s;
    this.model.add(this.label);
  }

  update() {
    this.animation.mixer.update(this.time.delta);
  }
}
