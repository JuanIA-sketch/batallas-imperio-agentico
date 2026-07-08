import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import Game from '../Game.class';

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
    this.animation = {
      mixer: new THREE.AnimationMixer(this.model),
    };
    const clip = THREE.AnimationClip.findByName(
      this.modelResource.animations,
      'Idle',
    );
    const action = this.animation.mixer.clipAction(clip);
    action.play();
    // Desfase determinista por índice: que los 10 no respiren sincronizados
    action.time = (index * 0.37) % clip.duration;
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
    this.label.scale.set(2.4, 0.6, 1);
    // Altura dinámica: por encima de la cabeza del modelo que sea (el casco
    // del Knight llega a 2.32; una altura fija quedaba tapada por la malla).
    const top = new THREE.Box3().setFromObject(this.model).max.y;
    this.label.position.y = top + LABEL_MARGIN;
    this.model.add(this.label);
  }

  update() {
    this.animation.mixer.update(this.time.delta);
  }
}
