import { createTerrainHeight } from '../../../Logic/terrain.js';

/**
 * Checkpoint estético del terreno (Expansión del mundo paso 2, TEMPORAL):
 * alterna EN VIVO entre colinas suaves (tecla 1) y terrazas escalonadas
 * estilo A Short Hike (tecla 2). Mismo método de los checkpoints de
 * paleta y árboles que ya eligió Charly.
 *
 * Cada modo reconstruye la malla Y re-inyecta la función de altura en
 * Player y cámara: geometría y pisada nunca se desincronizan.
 * Al elegir: hornear el modo ganador en World y borrar esta carpeta.
 */
const STYLES = [
  {
    nombre: 'Colinas suaves',
    descripcion: 'relieve low-poly continuo, pendientes fluidas',
    options: { terraced: false },
  },
  {
    nombre: 'Terrazas escalonadas',
    descripcion: 'niveles cuantizados estilo A Short Hike',
    options: { terraced: true },
  },
];

export default class TerrainPreview {
  constructor({ game, terrain, player }) {
    this.game = game;
    this.terrain = terrain;
    this.player = player;
    this.heightFns = STYLES.map((s) => createTerrainHeight(s.options));
    this.index = 0;
    this.prevKeys = {};

    this.buildOverlay();
    this.apply(0);
  }

  buildOverlay() {
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = [
      'position: fixed',
      'bottom: 12px',
      'left: 12px',
      'padding: 8px 14px',
      'background: rgba(0, 0, 0, 0.55)',
      'color: #fff',
      'font-family: sans-serif',
      'font-size: 13px',
      'line-height: 1.5',
      'border-radius: 8px',
      'pointer-events: none',
      'z-index: 40',
    ].join(';');
    document.body.appendChild(this.overlay);
  }

  apply(index) {
    this.index = index;
    const heightFn = this.heightFns[index];
    this.terrain.setHeightFunction(heightFn);
    this.player.setTerrainHeight(heightFn);
    this.game.camera.setTerrainHeight(heightFn);

    const style = STYLES[index];
    this.overlay.innerHTML =
      `<strong>⛰️ Relieve ${index + 1}/${STYLES.length}: ` +
      `${style.nombre}</strong><br>` +
      `${style.descripcion}<br>` +
      `<span style="opacity:0.7">Pulsa 1 / 2 para comparar ` +
      `(el relieve vive fuera de la pradera de combate)</span>`;
  }

  update() {
    if (this.game.battleActive || this.game.freeBattleActive) return;
    const keys = this.game.keyboard.keys;
    for (let i = 0; i < STYLES.length; i++) {
      const key = String(i + 1);
      const down = Boolean(keys[key]);
      if (down && !this.prevKeys[key] && i !== this.index) {
        this.apply(i);
      }
      this.prevKeys[key] = down;
    }
  }
}
