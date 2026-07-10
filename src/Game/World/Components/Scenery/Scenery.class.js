import Game from '../../../Game.class';
import { scatterProps } from '../../../Logic/scatter.js';

/**
 * Escenografía: árboles y rocas CC0 dispersos por la pradera vía
 * scatterProps (lógica pura testeada). Rng SEMBRADO: el mundo se ve
 * idéntico en cada carga — el layout es diseño, no lotería.
 *
 * Árboles = set "Bosque mixto" (elección de Charly en el comparador de
 * Fase 5.1): Quaternius CommonTree 1/3 (Stylized Nature MegaKit, textura
 * oliva de fábrica) intercalados con el Kenney tree_fat re-teñido lima
 * (el teal #70e6d6 viene HORNEADO en los materiales del Nature Kit — el
 * re-tinte clona el material y CC0 permite modificarlo).
 *
 * Los props son OBSTÁCULOS: cada uno publica un círculo de colisión en
 * `this.obstacles` ({x, z, radius}) que el Player resuelve con
 * pushOutOfObstacles. Radio por tipo (dial visual) × variación del spot.
 * Sigue siendo clave despejar el spawn y el área de batalla de cada jefe
 * (radio escalado por su tamaño) para que la persecución y los círculos
 * de peligro de la Batalla Libre se lean sin estorbos.
 */

// Set ganador. baseScale iguala alturas (~3.5-4u): los Quaternius miden
// 7-9u y los Kenney ~1.2u. collisionRadius = tronco/bulto a escala base.
const TREE_KINDS = [
  { id: 'quatCommonTree1', baseScale: 0.5, collisionRadius: 0.45 },
  {
    id: 'natureTreeFat',
    baseScale: 3.0,
    collisionRadius: 0.4,
    recolor: { leafsGreen: '#97c351', woodBark: '#8a5c3c' },
  },
  { id: 'quatCommonTree3', baseScale: 0.42, collisionRadius: 0.45 },
];

const ROCK_KINDS = [
  { id: 'natureRockA', baseScale: 1.7, collisionRadius: 0.9 },
  { id: 'natureRockC', baseScale: 1.7, collisionRadius: 0.9 },
  { id: 'natureStoneB', baseScale: 1.7, collisionRadius: 0.9 },
];

const PROP_COUNT = 36;
const WORLD_RADIUS = 46; // meseta de combate: margen antes del blend
const SPAWN_CLEARANCE = 8;
const PROP_SPACING = 5;
const BOSS_CLEARANCE = 5; // × escala del jefe: área de batalla despejada

// Anillo de exploración (Expansión, paso 4): colinas 55-92, menos denso
// que la meseta (aire para las casas del paso 5 y respiro visual).
const RING_PROP_COUNT = 40;
const RING_INNER = 55;
const RING_OUTER = 92;
// Los props del anillo se hunden un pelo: en ladera el modelo apoya por
// el centro y sin esto alguna base quedaría flotando visible.
const SLOPE_EMBED = 0.15;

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
   * @param {(x, z) => number} terrainHeight  altura del terreno (los props
   *   del anillo de exploración pisan colinas; la meseta es y=0)
   * @param {Array<{x, z, radius}>} ringAvoid  zonas vetadas en el anillo
   *   (pads de casas del paso 5)
   */
  constructor(bossPositions, bossScaleById, terrainHeight, ringAvoid = []) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.terrainHeight = terrainHeight;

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

    // Segundo pase: anillo de exploración sobre las colinas. Va DESPUÉS
    // de consumir el rng de la meseta — el layout interior no se mueve.
    const ringSpots = scatterProps({
      count: RING_PROP_COUNT,
      worldRadius: RING_OUTER,
      minDistOrigin: RING_INNER,
      minDistBetween: PROP_SPACING,
      avoidPoints: ringAvoid,
      rng,
    });

    // Un rng() por spot, EXACTAMENTE como el layout original de la fase:
    // 0-2 = árbol (variante del set), 3-5 = roca. Así el mundo no se
    // movió ni un prop entre el comparador y el set horneado.
    this.obstacles = [];
    this.props = [
      ...spots.map((spot) => this.buildProp(spot, rng, 0)),
      ...ringSpots.map((spot) =>
        this.buildProp(spot, rng, this.heightAt(spot) - SLOPE_EMBED),
      ),
    ];
  }

  heightAt(spot) {
    return this.terrainHeight ? this.terrainHeight(spot.x, spot.z) : 0;
  }

  buildProp(spot, rng, y) {
    const roll = Math.floor(rng() * 6);
    const kind =
      roll < TREE_KINDS.length
        ? TREE_KINDS[roll]
        : ROCK_KINDS[roll - TREE_KINDS.length];

    const model = this.resources.items[kind.id].scene.clone();
    if (kind.recolor) {
      model.traverse((child) => {
        const name = child.isMesh && child.material && child.material.name;
        if (name && kind.recolor[name]) {
          child.material = child.material.clone();
          child.material.color.set(kind.recolor[name]);
        }
      });
    }
    model.position.set(spot.x, y, spot.z);
    model.rotation.y = spot.rotation;
    model.scale.setScalar(kind.baseScale * spot.scale);
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.scene.add(model);

    this.obstacles.push({
      x: spot.x,
      z: spot.z,
      radius: kind.collisionRadius * spot.scale,
    });
    return model;
  }
}
