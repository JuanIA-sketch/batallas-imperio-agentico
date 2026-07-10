import Game from '../../../Game.class';
import { scatterProps } from '../../../Logic/scatter.js';

/**
 * Escenografía: árboles y rocas CC0 dispersos por la pradera vía
 * scatterProps (lógica pura testeada). Rng SEMBRADO: el mundo se ve
 * idéntico en cada carga — el layout es diseño, no lotería.
 *
 * Las ROCAS son fijas (Kenney Nature Kit). Los ÁRBOLES son intercambiables
 * por "set" (setTreeSet): cada hueco de árbol guarda posición y variante
 * 0-2, y el set activo decide qué modelo (y qué re-tinte de material)
 * ocupa cada variante — así el comparador de Fase 5.1 alterna modelos
 * sin mover ni un prop del suelo.
 *
 * Los props son decorativos (el juego no tiene colisiones de mundo):
 * lo importante es despejar el spawn y el área de batalla de cada jefe
 * (radio escalado por su tamaño) para que la persecución y los círculos
 * de peligro de la Batalla Libre se lean sin estorbos.
 */

const ROCK_KINDS = [
  { id: 'natureRockA', baseScale: 1.7 },
  { id: 'natureRockC', baseScale: 1.7 },
  { id: 'natureStoneB', baseScale: 1.7 },
];

const PROP_COUNT = 36;
const WORLD_RADIUS = 46; // el suelo es 100×100: margen antes del borde
const SPAWN_CLEARANCE = 8;
const PROP_SPACING = 5;
const BOSS_CLEARANCE = 5; // × escala del jefe: área de batalla despejada

// mulberry32: rng determinista pequeño (mismo que en los tests de scatter)
function seededRng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default class Scenery {
  /**
   * @param {{[id]: {x, z}}} bossPositions  de computeBossPositions
   * @param {{[id]: number}} bossScaleById  escala visual por jefe
   * @param {{kinds: Array}} treeSet  set de árboles inicial (ver treeSets)
   */
  constructor(bossPositions, bossScaleById, treeSet) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;

    const rng = seededRng(20260709);
    const avoidPoints = Object.entries(bossPositions).map(([id, pos]) => ({
      x: pos.x,
      z: pos.z,
      radius: BOSS_CLEARANCE * (bossScaleById[id] ?? 1),
    }));

    const spots = scatterProps({
      count: PROP_COUNT,
      worldRadius: WORLD_RADIUS,
      minDistOrigin: SPAWN_CLEARANCE,
      minDistBetween: PROP_SPACING,
      avoidPoints,
      rng,
    });

    // Un rng() por spot, EXACTAMENTE como el layout original: 0-2 = hueco
    // de árbol (la variante la resuelve el set activo), 3-5 = roca fija.
    this.treeSpots = [];
    for (const spot of spots) {
      const roll = Math.floor(rng() * 6);
      if (roll < ROCK_KINDS.length) {
        this.treeSpots.push({ ...spot, variant: roll });
      } else {
        const kind = ROCK_KINDS[roll - ROCK_KINDS.length];
        this.addProp(
          this.resources.items[kind.id].scene.clone(),
          spot,
          kind.baseScale,
        );
      }
    }

    this.treeModels = [];
    this.clonedMaterials = [];
    this.setTreeSet(treeSet);
  }

  addProp(model, spot, baseScale) {
    model.position.set(spot.x, 0, spot.z);
    model.rotation.y = spot.rotation;
    model.scale.setScalar(baseScale * spot.scale);
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.scene.add(model);
    return model;
  }

  /**
   * Puebla los huecos de árbol con el set dado, reemplazando el anterior.
   * `kind.recolor` re-tiñe materiales POR NOMBRE clonándolos primero (los
   * clones de escena comparten material: sin clonar, teñiríamos el modelo
   * fuente y todas sus copias de una vez).
   */
  setTreeSet(treeSet) {
    for (const model of this.treeModels) this.scene.remove(model);
    for (const material of this.clonedMaterials) material.dispose();
    this.clonedMaterials = [];

    this.treeModels = this.treeSpots.map((spot) => {
      const kind = treeSet.kinds[spot.variant % treeSet.kinds.length];
      const model = this.resources.items[kind.id].scene.clone();
      if (kind.recolor) {
        model.traverse((child) => {
          const name = child.isMesh && child.material && child.material.name;
          if (name && kind.recolor[name]) {
            child.material = child.material.clone();
            child.material.color.set(kind.recolor[name]);
            this.clonedMaterials.push(child.material);
          }
        });
      }
      return this.addProp(model, spot, kind.baseScale);
    });
  }
}
