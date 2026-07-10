import * as THREE from 'three';
import Game from '../../../Game.class';

/**
 * Terreno del mundo (sustituye al Floor plano de Fases 1-5.1): malla
 * 210×210 desplazada por la MISMA función pura de altura que muestrean
 * Player y cámara (Logic/terrain.js) — geometría y lógica no pueden
 * desincronizarse. La meseta r≤50 es idéntica al plano y=0 original:
 * movimiento, batallas y props existentes no notan nada.
 *
 * Textura procedural de pradera "Verano dorado" (paleta de Charly,
 * Fase 5.1) heredada del Floor: canvas al vuelo, cero assets externos.
 */

const TERRAIN_SIZE = 210; // cubre hasta el risco (r=105)
const SEGMENTS = 210; // ~1 vértice/unidad: colinas suaves, un draw call
const TEXTURE_SIZE = 256;
const TEXTURE_REPEAT = 25; // misma densidad visual que el 12/100 del Floor

const BASE_COLOR = '#8cbb52';
const BLOTCH_COLORS = ['#7fae45', '#98c75e', '#90bf54', '#a3d06a', '#84b34c'];

function makeGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = BASE_COLOR;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // Manchas orgánicas translúcidas; se dibujan también desplazadas ±size
  // para que el tile repita sin costuras visibles.
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * TEXTURE_SIZE;
    const y = Math.random() * TEXTURE_SIZE;
    const r = 4 + Math.random() * 18;
    ctx.fillStyle = BLOTCH_COLORS[i % BLOTCH_COLORS.length];
    // Alpha 0.35-0.7 (antes 0.25-0.55): las manchas deben LEERSE contra
    // la base — a plena luz diurna el rango tímido desaparecía
    ctx.globalAlpha = 0.35 + Math.random() * 0.35;
    for (const dx of [-TEXTURE_SIZE, 0, TEXTURE_SIZE]) {
      for (const dy of [-TEXTURE_SIZE, 0, TEXTURE_SIZE]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(TEXTURE_REPEAT, TEXTURE_REPEAT);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default class Terrain {
  /** @param {(x: number, z: number) => number} heightFn de createTerrainHeight */
  constructor(heightFn) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.material = new THREE.MeshStandardMaterial({
      map: makeGroundTexture(),
      roughness: 0.95,
      metalness: 0.05,
    });
    this.mesh = new THREE.Mesh(this.buildGeometry(heightFn), this.material);
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
  }

  buildGeometry(heightFn) {
    const geometry = new THREE.PlaneGeometry(
      TERRAIN_SIZE,
      TERRAIN_SIZE,
      SEGMENTS,
      SEGMENTS,
    );
    geometry.rotateX(-Math.PI / 2); // horneado: los vértices quedan en XZ
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, heightFn(positions.getX(i), positions.getZ(i)));
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  /** Reconstruye el relieve con otra función de altura (toggle estético). */
  setHeightFunction(heightFn) {
    const old = this.mesh.geometry;
    this.mesh.geometry = this.buildGeometry(heightFn);
    old.dispose();
  }
}
