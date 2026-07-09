/**
 * UI del Modo Batalla Libre — puramente presentacional: pinta el estado que
 * le pasa el FreeBattleSystem. Sin imports a propósito (regla de aislamiento
 * del modo libre, vigilada por tests/freeModeIsolation): los máximos de HP
 * llegan en el estado inicial, no de constantes de otros módulos.
 */
export default class FreeBattleUI {
  constructor() {
    this.panel = document.getElementById('free-battle-ui');
    this.bossName = document.getElementById('fb-boss-name');
    this.bossHp = document.getElementById('fb-boss-hp');
    this.playerHp = document.getElementById('fb-player-hp');
    this.qte = document.getElementById('fb-qte');
    this.qteText = document.getElementById('fb-qte-text');
    this.outcome = document.getElementById('fb-outcome');
  }

  open(bossData, initialState) {
    this.bossMaxHp = initialState.bossMaxHp;
    this.playerMaxHp = initialState.playerHp; // arranca con el aguante lleno
    this.bossName.textContent = `🥊 ${bossData.nombre}`;
    this.updateCounters(initialState);
    this.outcome.classList.add('hidden');
    this.setQte('idle', 'El jefe acepta el duelo…');
    this.panel.classList.remove('hidden');
  }

  close() {
    this.panel.classList.add('hidden');
  }

  showTelegraph(state) {
    this.updateCounters(state);
    this.setQte('telegraph', '👀 Prepárate…');
  }

  showWindow() {
    this.setQte('window', '⚡ ¡AHORA!');
  }

  /** Desenlace de la ronda: golpeaste, o fallaste por ansioso/lento. */
  showResult(state) {
    this.updateCounters(state);
    const messages = {
      hit: ['hit', '💥 ¡Golpe conectado!'],
      early: ['fail', '😬 Demasiado pronto: el jefe castiga tu ansia.'],
      late: ['fail', '🐌 Demasiado tarde: el jefe conecta el suyo.'],
    };
    const [tone, text] = messages[state.lastRound.result];
    this.setQte(tone, text);
  }

  /** Fin del duelo: nadie muere de verdad y el progreso no se toca. */
  showOutcome(state) {
    this.setQte('idle', '');
    this.outcome.textContent =
      state.phase === 'bossDown'
        ? '🏆 ¡Duelo ganado! El jefe se recompone… derrótalo aprendiendo [E] para que cuente.'
        : '💫 Te ha tumbado. Sin consecuencias: tus vidas siguen intactas. ¡Reintenta cuando quieras!';
    this.outcome.classList.remove('hidden');
  }

  setQte(stateName, text) {
    this.qte.className = `qte-${stateName}`;
    this.qteText.textContent = text;
  }

  updateCounters(state) {
    this.bossHp.textContent =
      '💜'.repeat(state.bossHp) +
      '🖤'.repeat(Math.max(0, this.bossMaxHp - state.bossHp));
    this.playerHp.textContent =
      '🛡️'.repeat(state.playerHp) +
      '🖤'.repeat(Math.max(0, this.playerMaxHp - state.playerHp));
  }
}
