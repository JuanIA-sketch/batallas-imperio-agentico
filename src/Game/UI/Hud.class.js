import { STARTING_LIVES } from '../Logic/gameProgress.js';
import EndScreenUI from './EndScreenUI.class';

/**
 * HUD persistente (vidas arcade en pantalla) + fachada de la pantalla
 * final reutilizable (EndScreenUI, compartida con la Batalla Libre vía
 * World). Presentacional: el BattleSystem decide cuándo y con qué.
 */
export default class Hud {
  constructor({ endScreen = null } = {}) {
    this.lives = document.getElementById('hud-lives');
    this.endScreen = endScreen ?? new EndScreenUI();
  }

  updateLives(lives) {
    this.lives.textContent =
      '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, STARTING_LIVES - lives));
  }

  showEndScreen(options) {
    this.endScreen.show(options);
  }

  hideEndScreen() {
    this.endScreen.hide();
  }
}
