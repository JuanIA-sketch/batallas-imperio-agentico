import { TREE_SETS } from './treeSets.js';

/**
 * Comparador de árboles (Fase 5.1, TEMPORAL): alterna EN VIVO los sets
 * candidatos con las teclas 1/2/3 para que Charly los vea en movimiento
 * antes de elegir — mismo enfoque que el preview de paletas que eligió
 * la Verano dorado.
 *
 * Un cartel fijo abajo a la izquierda muestra el set activo. Las teclas
 * se ignoran durante cualquier batalla. Al elegir: hornear el set ganador
 * en Scenery y borrar esta carpeta.
 */
export default class TreePreview {
  constructor({ game, scenery }) {
    this.game = game;
    this.scenery = scenery;
    this.index = 0;
    this.prevKeys = {};

    this.buildOverlay();
    this.showCurrent();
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

  showCurrent() {
    const set = TREE_SETS[this.index];
    this.overlay.innerHTML =
      `<strong>🌳 Árboles ${this.index + 1}/${TREE_SETS.length}: ` +
      `${set.nombre}</strong><br>` +
      `${set.descripcion}<br>` +
      `<span style="opacity:0.7">Pulsa 1 / 2 / 3 para comparar</span>`;
  }

  update() {
    if (this.game.battleActive || this.game.freeBattleActive) return;
    const keys = this.game.keyboard.keys;
    for (let i = 0; i < TREE_SETS.length; i++) {
      const key = String(i + 1);
      const down = Boolean(keys[key]);
      if (down && !this.prevKeys[key] && i !== this.index) {
        this.index = i;
        this.scenery.setTreeSet(TREE_SETS[i]);
        this.showCurrent();
      }
      this.prevKeys[key] = down;
    }
  }
}
