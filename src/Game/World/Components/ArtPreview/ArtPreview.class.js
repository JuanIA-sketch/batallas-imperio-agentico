import { ART_PALETTES } from './artPalettes.js';

/**
 * Preview de dirección de arte (Fase 5.1, TEMPORAL): aplica una de las
 * paletas diurnas candidatas y permite alternarlas EN VIVO con las teclas
 * 1/2/3 para que Charly compare caminando por el mundo antes de elegir.
 *
 * Un cartel fijo abajo a la izquierda muestra la paleta activa. Las teclas
 * se ignoran durante cualquier batalla (el modo educativo podría usar
 * dígitos y el arcade necesita el teclado limpio).
 *
 * Cuando haya paleta elegida: hornear sus valores en Sky/Floor/Lighting/
 * World y borrar esta carpeta entera.
 */
export default class ArtPreview {
  constructor({ game, sky, floor, lighting }) {
    this.game = game;
    this.sky = sky;
    this.floor = floor;
    this.lighting = lighting;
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
    const palette = ART_PALETTES[index];

    this.sky.setPalette(palette.sky);
    // La niebla SIEMPRE del color del horizonte: fusión suelo-cielo sin
    // costura. Solo el color — las distancias 15/60 no se tocan.
    this.game.scene.fog.color.set(palette.sky.horizon);
    this.floor.setPalette(palette.floor);
    this.lighting.setPalette(palette.lights);

    this.overlay.innerHTML =
      `<strong>🎨 Paleta ${index + 1}/${ART_PALETTES.length}: ` +
      `${palette.nombre}</strong><br>` +
      `${palette.descripcion}<br>` +
      `<span style="opacity:0.7">Pulsa 1 / 2 / 3 para comparar</span>`;
  }

  update() {
    if (this.game.battleActive || this.game.freeBattleActive) return;
    const keys = this.game.keyboard.keys;
    for (let i = 0; i < ART_PALETTES.length; i++) {
      const key = String(i + 1);
      const down = Boolean(keys[key]);
      if (down && !this.prevKeys[key] && i !== this.index) {
        this.apply(i);
      }
      this.prevKeys[key] = down;
    }
  }
}
