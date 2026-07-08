import { STARTING_LIVES } from '../Logic/gameProgress.js';

/**
 * UI de la batalla de preguntas — puramente presentacional: pinta el estado
 * que le pasa el BattleSystem y le devuelve los clicks (onAnswer/onContinue).
 * No conoce la máquina de estados ni Three.js.
 */
export default class BattleUI {
  constructor({ onAnswer, onContinue }) {
    this.onAnswer = onAnswer;

    this.panel = document.getElementById('battle-ui');
    this.bossName = document.getElementById('battle-boss-name');
    this.bossHp = document.getElementById('battle-boss-hp');
    this.playerLives = document.getElementById('battle-player-lives');
    this.question = document.getElementById('battle-question');
    this.options = document.getElementById('battle-options');
    this.feedback = document.getElementById('battle-feedback');
    this.feedbackResult = document.getElementById('battle-feedback-result');
    this.feedbackExplanation = document.getElementById(
      'battle-feedback-explanation',
    );

    document
      .getElementById('battle-continue')
      .addEventListener('click', () => onContinue());
  }

  open(bossData) {
    this.bossName.textContent = `☠️ ${bossData.nombre}`;
    this.question.textContent = '…';
    this.options.innerHTML = '';
    this.feedback.classList.add('hidden');
    this.panel.classList.remove('hidden');
  }

  close() {
    this.panel.classList.add('hidden');
  }

  renderQuestion(state) {
    this.updateCounters(state);
    this.feedback.classList.add('hidden');

    const q = state.questions[state.questionIndex];
    this.question.textContent = `${state.questionIndex + 1}/3 · ${q.pregunta}`;

    this.options.innerHTML = '';
    q.opciones.forEach((texto, i) => {
      const btn = document.createElement('button');
      btn.className = 'battle-option';
      btn.textContent = texto;
      btn.dataset.index = i;
      btn.addEventListener('click', () => this.onAnswer(i));
      this.options.appendChild(btn);
    });
  }

  /** Tras responder: bloquea opciones, marca elegida/correcta, muestra explicación. */
  showResolution(state) {
    this.updateCounters(state);

    const { correct, chosenIndex, correctIndex, explicacion } =
      state.lastAnswer;

    for (const btn of this.options.children) {
      btn.disabled = true;
      const i = Number(btn.dataset.index);
      if (i === correctIndex) btn.classList.add('correct');
      if (i === chosenIndex && !correct) btn.classList.add('wrong');
    }

    this.feedbackResult.textContent = correct
      ? '✅ ¡Acierto! Tu golpe conecta.'
      : '❌ Fallo… el jefe contraataca.';
    this.feedbackResult.className = correct ? 'good' : 'bad';
    this.feedbackExplanation.textContent = `💡 ${explicacion}`;
    this.feedback.classList.remove('hidden');
  }

  updateCounters(state) {
    this.bossHp.textContent =
      '💜'.repeat(state.bossHp) + '🖤'.repeat(Math.max(0, 3 - state.bossHp));
    this.playerLives.textContent =
      '❤️'.repeat(state.playerLives) +
      '🖤'.repeat(Math.max(0, STARTING_LIVES - state.playerLives));
  }
}
