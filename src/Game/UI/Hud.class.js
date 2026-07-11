import {
  STARTING_LIVES,
  progressIndicatorText,
  trainingIndicatorText,
} from '../Logic/gameProgress.js';
import EndScreenUI from './EndScreenUI.class';

/**
 * HUD persistente (vidas arcade + indicador compacto de progreso) +
 * fachada de la pantalla final reutilizable (EndScreenUI, compartida con
 * la Batalla Libre vía World). Presentacional: el BattleSystem decide
 * cuándo y con qué; el click del indicador es una SEGUNDA puerta al
 * resumen de aprendizaje ya existente (inyectada — misma pantalla que M,
 * cero lógica duplicada).
 */
export default class Hud {
  constructor({ endScreen = null, onProgressClick = null } = {}) {
    this.lives = document.getElementById('hud-lives');
    this.progressIndicator = document.getElementById('hud-progress');
    this.trainingIndicator = document.getElementById('hud-training');
    this.endScreen = endScreen ?? new EndScreenUI();
    if (onProgressClick) {
      // Ambos indicadores abren el MISMO resumen: dos puertas, una pantalla
      this.progressIndicator.addEventListener('click', onProgressClick);
      this.trainingIndicator.addEventListener('click', onProgressClick);
    }
  }

  updateLives(lives) {
    this.lives.textContent =
      '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, STARTING_LIVES - lives));
  }

  updateProgress(progress) {
    this.progressIndicator.textContent = progressIndicatorText(progress);
  }

  updateTraining(trainedCount) {
    this.trainingIndicator.textContent = trainingIndicatorText(trainedCount);
  }

  showEndScreen(options) {
    this.endScreen.show(options);
  }

  hideEndScreen() {
    this.endScreen.hide();
  }
}
