import { SOUND_MAP } from '../../Config/soundMap.js';
import { pickVariant } from '../Logic/soundVariants.js';

/**
 * Punto único de reproducción de sonidos por EVENTO: los sistemas llaman
 * `game.sounds.play('playerHit')` y aquí se resuelve variante (rotación
 * anti-fatiga con memoria por clave, pickVariant puro TDD), categoría y
 * volumen del SOUND_MAP. Nadie más conoce nombres de fichero.
 */
export default class SoundBoard {
  constructor(audioManager, rng = Math.random) {
    this.audioManager = audioManager;
    this.rng = rng;
    this.lastIndexByKey = {};
  }

  play(key) {
    const sound = SOUND_MAP[key];
    if (!sound) {
      console.warn(`SoundBoard: evento de sonido desconocido "${key}"`);
      return;
    }
    const { index, id } = pickVariant(
      sound.variants,
      this.rng,
      this.lastIndexByKey[key] ?? -1,
    );
    this.lastIndexByKey[key] = index;
    this.audioManager.play(id, sound.category, { volume: sound.volume });
  }
}
