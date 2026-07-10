import * as THREE from 'three';
import Game from '../../../Game.class';
import { computeHousePlacements } from '../../../Logic/housePlacement.js';

/**
 * Casas del anillo de exploración (Expansión, paso 5): estructuras
 * KayKit Medieval Hexagon (CC0, mismo autor que avatares y jefes)
 * colocadas por housePlacement.js (lógica pura testeada). EXTERIORES
 * decorativos — sin interiores, decisión de alcance de Charly.
 *
 * Cada casa se asienta en su pad: terrain.js aplana el cimiento a la
 * altura del centro (housePads → createTerrainHeight), así que basta
 * muestrear terrainHeight en el centro para apoyarla sin flotar.
 * Publica círculos de colisión como Scenery (patio caminable: el radio
 * sólido es menor que el pad).
 */
export default class Houses {
  /** @param {(x, z) => number} terrainHeight  función CON pads aplicados */
  constructor(terrainHeight) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;

    this.obstacles = [];
    this.buildings = computeHousePlacements().map((placement) => {
      const model = this.resources.items[placement.assetId].scene.clone();
      model.rotation.y = placement.rotation;
      model.scale.setScalar(placement.scale);
      // Anclaje por bounding box: el pivote de los GLB no siempre está en
      // la base (el molino de KayKit arranca en y=-0.5 → ×5 quedaba 2.5u
      // enterrado, playtest de Charly). Se apoya el MÍNIMO real del
      // modelo escalado sobre el pad.
      const minY = new THREE.Box3().setFromObject(model).min.y;
      model.position.set(
        placement.x,
        terrainHeight(placement.x, placement.z) - minY,
        placement.z,
      );
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.scene.add(model);

      this.obstacles.push({
        x: placement.x,
        z: placement.z,
        radius: placement.collisionRadius,
      });
      return model;
    });
  }
}
