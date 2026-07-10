import * as THREE from 'three';
import Game from '../../../Game.class';
import { computeVillageDressing } from '../../../Logic/villageDressing.js';

/**
 * Vestido de la aldea (render): cercas, faroles, clutter y caminos que
 * dicta villageDressing.js (lógica pura testeada). Puramente visual —
 * sin interiores ni interactividad (alcance de Charly).
 *
 * Todo se ancla al terreno con la MISMA función de altura del mundo y
 * el mínimo real del modelo (Box3): nada flota ni se entierra, también
 * en ladera. Colisión: círculo por tramo de cerca, farol y bulto grande
 * (los sacos y el clutter bajo no bloquean). Los caminos son cintas que
 * siguen el relieve muestreando el terreno por vértice.
 */

const FENCE = { assetId: 'ftFence', scale: 2.2, collisionRadius: 0.9 };
const PATH_WIDTH = 1.4;
const PATH_LIFT = 0.05; // sobre el terreno: visible sin pelear el z-buffer
const PATH_COLOR = 0xb08d55; // tierra pisada, cálida contra el pasto lima

export default class VillageDressing {
  /** @param {(x, z) => number} terrainHeight  función CON pads aplicados */
  constructor(terrainHeight) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.obstacles = [];

    const { fences, lanterns, props, paths } = computeVillageDressing();
    for (const seg of fences) {
      this.place({ ...FENCE, ...seg }, terrainHeight);
    }
    for (const item of [...lanterns, ...props]) {
      this.place(item, terrainHeight);
    }

    this.pathMaterial = new THREE.MeshStandardMaterial({
      color: PATH_COLOR,
      roughness: 1,
      metalness: 0,
    });
    for (const points of paths) {
      this.buildRibbon(points, terrainHeight);
    }
  }

  place(item, terrainHeight) {
    const model = this.resources.items[item.assetId].scene.clone();
    model.rotation.y = item.rotation ?? 0;
    model.scale.setScalar(item.scale);
    // Mismo anclaje que Houses: el mínimo real del modelo escalado se
    // apoya sobre el terreno, valga lo que valga el pivote del GLB.
    const minY = new THREE.Box3().setFromObject(model).min.y;
    model.position.set(
      item.x,
      terrainHeight(item.x, item.z) - minY,
      item.z,
    );
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.scene.add(model);

    if (item.collisionRadius > 0) {
      this.obstacles.push({
        x: item.x,
        z: item.z,
        radius: item.collisionRadius,
      });
    }
  }

  /** Cinta de camino: un par de vértices izquierda/derecha por punto de
   *  la polilínea, cada uno a SU altura de terreno — la cinta sube y
   *  baja las lomas en vez de atravesarlas. */
  buildRibbon(points, terrainHeight) {
    const positions = [];
    const indices = [];
    const half = PATH_WIDTH / 2;

    points.forEach((point, i) => {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      const perpX = (-dz / len) * half;
      const perpZ = (dx / len) * half;

      for (const side of [1, -1]) {
        const x = point.x + perpX * side;
        const z = point.z + perpZ * side;
        positions.push(x, terrainHeight(x, z) + PATH_LIFT, z);
      }
      if (i > 0) {
        const b = i * 2;
        indices.push(b - 2, b - 1, b, b - 1, b + 1, b);
      }
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const mesh = new THREE.Mesh(geometry, this.pathMaterial);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }
}
