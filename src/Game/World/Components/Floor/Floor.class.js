import * as THREE from 'three';
import Game from '../../../Game.class';

/**
 * Suelo del mundo: plano 100×100 en y=0 (el movimiento y las batallas lo
 * asumen — NO cambiar la geometría) con textura PROCEDURAL de pradera
 * nocturna: manchas suaves de tonos musgo sobre base oscura, generada en
 * un canvas al vuelo. Cero assets externos = cero riesgo de licencia, y
 * el tono oscuro conserva la legibilidad del UI blanco y las etiquetas.
 */

const GRID_SIZE = 100;
const TEXTURE_SIZE = 256;
const TEXTURE_REPEAT = 12;

// Paleta de pradera crepuscular: base + manchas (sutiles, mismo valor).
// Es el punto de partida; ArtPreview la sustituye en vivo vía setPalette.
const BASE_COLOR = '#26332a';
const BLOTCH_COLORS = ['#213028', '#2c3b2f', '#2a382c', '#31402f', '#243426'];

function makeGroundTexture(base = BASE_COLOR, blotches = BLOTCH_COLORS) {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // Manchas orgánicas translúcidas; se dibujan también desplazadas ±size
  // para que el tile repita sin costuras visibles.
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * TEXTURE_SIZE;
    const y = Math.random() * TEXTURE_SIZE;
    const r = 4 + Math.random() * 18;
    ctx.fillStyle = blotches[i % blotches.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.3;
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

export default class Floor {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;

    this.setFloorInstance();
  }

  setFloorInstance() {
    this.floorGeometry = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, 1, 1);
    this.floorMaterial = new THREE.MeshStandardMaterial({
      map: makeGroundTexture(),
      roughness: 0.95,
      metalness: 0.05,
    });

    this.floorMesh = new THREE.Mesh(this.floorGeometry, this.floorMaterial);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;

    this.scene.add(this.floorMesh);
  }

  /** Regenera la textura procedural con otra paleta (preview Fase 5). */
  setPalette({ base, blotches }) {
    const previous = this.floorMaterial.map;
    this.floorMaterial.map = makeGroundTexture(base, blotches);
    this.floorMaterial.needsUpdate = true;
    if (previous) previous.dispose();
  }
}
