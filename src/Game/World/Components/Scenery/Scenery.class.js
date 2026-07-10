import Game from '../../../Game.class';
import { scatterProps } from '../../../Logic/scatter.js';

/**
 * Escenografía: árboles y rocas del Kenney Nature Kit (CC0) dispersos por
 * la pradera vía scatterProps (lógica pura testeada). Rng SEMBRADO: el
 * mundo se ve idéntico en cada carga — el layout es diseño, no lotería.
 *
 * Los props son decorativos (el juego no tiene colisiones de mundo):
 * lo importante es despejar el spawn y el área de batalla de cada jefe
 * (radio escalado por su tamaño) para que la persecución y los círculos
 * de peligro de la Batalla Libre se lean sin estorbos.
 */

// Escala base por tipo: el Nature Kit está a escala de kit de mesa (~1u);
// junto a personajes KayKit (~2u) los árboles piden crecer. Dial visual.
const PROP_KINDS = [
  { id: 'natureTreeDefault', baseScale: 2.4 },
  { id: 'natureTreePine', baseScale: 2.6 },
  { id: 'natureTreeSimple', baseScale: 2.4 },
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
   */
  constructor(bossPositions, bossScaleById) {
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

    this.props = spots.map((spot, i) => {
      const kind = PROP_KINDS[Math.floor(rng() * PROP_KINDS.length)];
      const model = this.resources.items[kind.id].scene.clone();
      model.position.set(spot.x, 0, spot.z);
      model.rotation.y = spot.rotation;
      model.scale.setScalar(kind.baseScale * spot.scale);
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.scene.add(model);
      return model;
    });
  }
}
