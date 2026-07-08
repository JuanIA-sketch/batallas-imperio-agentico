import { STARTING_LIVES } from '../Logic/gameProgress.js';

/**
 * HUD persistente (vidas arcade en pantalla) + pantalla final reutilizable
 * para game over ("Has caído") y victoria total ("Maestro del Imperio
 * Agéntico"). Presentacional: el BattleSystem decide cuándo y con qué.
 */
export default class Hud {
  constructor() {
    this.lives = document.getElementById('hud-lives');
    this.endScreen = document.getElementById('end-screen');
    this.endTitle = document.getElementById('end-title');
    this.endMessage = document.getElementById('end-message');
    this.endAction = document.getElementById('end-action');
    this._onAction = null;

    this.endAction.addEventListener('click', () => this._onAction?.());
  }

  updateLives(lives) {
    this.lives.textContent =
      '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, STARTING_LIVES - lives));
  }

  showEndScreen({ title, message, buttonText, onAction }) {
    this.endTitle.textContent = title;
    this.endMessage.textContent = message;
    this.endAction.textContent = buttonText;
    this._onAction = onAction;
    this.endScreen.classList.remove('hidden');
  }

  hideEndScreen() {
    this.endScreen.classList.add('hidden');
    this._onAction = null;
  }
}
