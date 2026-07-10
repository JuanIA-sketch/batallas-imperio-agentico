import * as THREE from 'three';
import Game from '../../../Game.class';
import { computePond } from '../../../Logic/pond.js';

/**
 * Estanque decorativo (render): disco de agua translúcido sobre el pad
 * plano que terrain.js le reserva, nenúfares FLOTANDO en la lámina de
 * agua y juncos/rocas en la orilla anclados al terreno (Box3, como todo
 * el vestido). Sin física ni reflejos (alcance de Charly); la colisión
 * es un círculo apenas menor que el agua — la orilla se pisa, el agua no.
 */

const WATER_COLOR = 0x3d9bd6;
const WATER_LIFT = 0.06; // lámina sobre el pad: se lee agua, no charco-suelo

export default class Pond {
  /** @param {(x, z) => number} terrainHeight  función CON pads aplicados */
  constructor(terrainHeight) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;

    const pond = computePond();
    const waterY = terrainHeight(pond.x, pond.z) + WATER_LIFT;

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(pond.waterRadius, 40),
      new THREE.MeshStandardMaterial({
        color: WATER_COLOR,
        transparent: true,
        opacity: 0.82,
        roughness: 0.25,
        metalness: 0.1,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(pond.x, waterY, pond.z);
    water.receiveShadow = true;
    this.scene.add(water);

    for (const item of pond.decor) {
      const model = this.resources.items[item.assetId].scene.clone();
      model.rotation.y = item.rotation ?? 0;
      model.scale.setScalar(item.scale);
      const minY = new THREE.Box3().setFromObject(model).min.y;
      const baseY = item.onWater
        ? waterY + 0.01
        : terrainHeight(item.x, item.z);
      model.position.set(item.x, baseY - minY, item.z);
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.scene.add(model);
    }

    this.obstacles = [
      { x: pond.x, z: pond.z, radius: pond.collisionRadius },
    ];
  }
}
