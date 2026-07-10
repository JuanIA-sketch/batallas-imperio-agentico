import Game from '../Game.class';
import { SOUND_MAP } from '../../Config/soundMap.js';

/**
 * ⚠️ TEMPORAL — comparador en vivo de sonidos (Fase 5, pendiente #2).
 * Mismo método que validó paletas y árboles: candidatos conmutables por
 * tecla EN el momento exacto del evento. Muta SOUND_MAP en caliente (el
 * SoundBoard lo relee en cada play, nadie más se entera) y suena una
 * preview instantánea al elegir. Tras la elección de Charly: hornear los
 * ganadores en soundMap.js y BORRAR esta clase, su instancia en World,
 * los assets perdedores de assets.js y sus .ogg del disco.
 *
 * Teclas 1-4: golpe del jugador al conectar (playerHit).
 * Teclas 7-0: banner de encuentro (banner).
 */

const GROUPS = [
  {
    mapKey: 'playerHit',
    label: '🗡️ Golpe',
    options: [
      {
        key: '1',
        name: 'actual — puño medio',
        variants: [
          'impactPunch_medium_000',
          'impactPunch_medium_001',
          'impactPunch_medium_002',
          'impactPunch_medium_003',
          'impactPunch_medium_004',
        ],
        volume: 0.9,
      },
      {
        key: '2',
        name: 'metal pesado (clang de espada)',
        variants: [
          'impactMetal_heavy_000',
          'impactMetal_heavy_001',
          'impactMetal_heavy_002',
          'impactMetal_heavy_003',
          'impactMetal_heavy_004',
        ],
        volume: 1.0,
      },
      {
        key: '3',
        name: 'placa pesada (armadura)',
        variants: [
          'impactPlate_heavy_000',
          'impactPlate_heavy_001',
          'impactPlate_heavy_002',
          'impactPlate_heavy_003',
          'impactPlate_heavy_004',
        ],
        volume: 1.0,
      },
      {
        key: '4',
        name: 'puño pesado (hoy solo el fatal)',
        variants: [
          'impactPunch_heavy_000',
          'impactPunch_heavy_001',
          'impactPunch_heavy_002',
        ],
        volume: 1.0,
      },
    ],
  },
  {
    mapKey: 'banner',
    label: '⚔️ Banner',
    options: [
      {
        key: '7',
        name: 'actual — question UI',
        variants: ['question_001'],
        volume: 0.55,
      },
      {
        key: '8',
        name: 'sting de acero A (STEEL00)',
        variants: ['jingles_STEEL00'],
        volume: 0.7,
      },
      {
        key: '9',
        name: 'sting de acero B (STEEL13)',
        variants: ['jingles_STEEL13'],
        volume: 0.7,
      },
      {
        key: '0',
        name: 'campana de guerra (bell heavy)',
        variants: ['impactBell_heavy_000'],
        volume: 0.6,
      },
    ],
  },
];

export default class SoundComparePreview {
  constructor() {
    this.game = Game.getInstance();
    this.selected = {}; // mapKey → índice de opción
    for (const group of GROUPS) this.selected[group.mapKey] = 0;

    this.buildPanel();
    this.onKeyDown = (e) => this.handleKey(e.key);
    window.addEventListener('keydown', this.onKeyDown);
  }

  handleKey(key) {
    for (const group of GROUPS) {
      const index = group.options.findIndex((o) => o.key === key);
      if (index === -1) continue;
      this.selected[group.mapKey] = index;
      const option = group.options[index];
      // Mutación en caliente: SoundBoard lee SOUND_MAP en cada play
      SOUND_MAP[group.mapKey].variants = option.variants;
      SOUND_MAP[group.mapKey].volume = option.volume;
      this.game.sounds?.play(group.mapKey); // preview instantánea
      this.render();
      return;
    }
  }

  buildPanel() {
    this.panel = document.createElement('div');
    Object.assign(this.panel.style, {
      position: 'fixed',
      left: '12px',
      bottom: '12px',
      zIndex: 40,
      padding: '10px 12px',
      background: 'rgba(10, 14, 22, 0.82)',
      border: '1px solid rgba(255, 255, 255, 0.25)',
      borderRadius: '8px',
      color: '#eee',
      font: '12px/1.5 monospace',
      pointerEvents: 'none',
      whiteSpace: 'pre',
    });
    document.body.appendChild(this.panel);
    this.render();
  }

  render() {
    const lines = ['🎧 COMPARADOR DE SONIDOS (temporal)'];
    for (const group of GROUPS) {
      lines.push('', group.label + ':');
      group.options.forEach((option, i) => {
        const mark = this.selected[group.mapKey] === i ? '▶' : ' ';
        lines.push(` ${mark} [${option.key}] ${option.name}`);
      });
    }
    lines.push('', 'La tecla suena al instante y queda', 'activa en el juego (pega/acércate).');
    this.panel.textContent = lines.join('\n');
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    this.panel.remove();
  }
}
