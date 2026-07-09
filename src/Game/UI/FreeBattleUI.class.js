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
    this.setHint('idle', 'El jefe acepta el duelo…');
    this.panel.classList.remove('hidden');
  }

  close() {
    this.panel.classList.add('hidden');
  }

  /** El jefe se recupera: recordatorio de los controles. */
  showRecover() {
    this.setHint('idle', '🥊 Muévete (WASD) y pega con ESPACIO cuerpo a cuerpo');
  }

  /** Zona de peligro encendida: hay que salir del círculo. */
  showTelegraph() {
    this.setHint('telegraph', '⚠️ ¡Sal del círculo rojo!');
  }

  /** Esquiva lograda: ventana de castigo abierta. */
  showOpening() {
    this.setHint('opening', '✨ ¡Apertura! Castígalo con ESPACIO (daño x2)');
  }

  /** Desenlace de un golpe (tuyo o del jefe), según lastEvent. */
  showEvent(state) {
    this.updateCounters(state);
    const event = state.lastEvent;
    if (event.type === 'playerHit') {
      this.setHint(
        'hit',
        event.damage > 1 ? '💥 ¡CASTIGO x2!' : '💥 ¡Golpe conectado!',
      );
    } else if (event.type === 'bossHit') {
      this.setHint('fail', '🛡️ Te alcanzó — la próxima, sal de la zona roja');
    }
  }

  /** Fin del duelo: nadie muere de verdad y el progreso no se toca. */
  showOutcome(state) {
    this.setHint('idle', '');
    this.outcome.textContent =
      state.phase === 'bossDown'
        ? '🏆 ¡Duelo ganado! El jefe se recompone… derrótalo aprendiendo [E] para que cuente.'
        : '💫 Te ha tumbado. Sin consecuencias: tus vidas siguen intactas. ¡Reintenta cuando quieras!';
    this.outcome.classList.remove('hidden');
  }

  setHint(stateName, text) {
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
