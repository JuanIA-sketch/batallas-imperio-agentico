/**
 * UI del Modo Batalla Libre (agro múltiple) — puramente presentacional:
 * pinta la sesión (aguante del jugador) y una LISTA APILADA de filas, una
 * por jefe agroado, con su HP y su fase (rojo telegrafiando, verde
 * abierto). Escala de 1 a 10 perseguidores sin rediseño.
 *
 * Sin imports a propósito (regla de aislamiento del modo libre, vigilada
 * por tests/freeModeIsolation): los máximos de HP llegan en los estados,
 * no de constantes de otros módulos.
 */
export default class FreeBattleUI {
  constructor() {
    this.panel = document.getElementById('free-battle-ui');
    this.playerHp = document.getElementById('fb-player-hp');
    this.duelsList = document.getElementById('fb-duels');
    this.qte = document.getElementById('fb-qte');
    this.qteText = document.getElementById('fb-qte-text');
    this.outcome = document.getElementById('fb-outcome');
    this.rows = new Map(); // bossId → { row, hearts, maxHp }
  }

  open(session) {
    this.playerMaxHp = session.playerHp; // arranca con el aguante lleno
    this.rows.clear();
    this.duelsList.innerHTML = '';
    this.updatePlayer(session);
    this.outcome.classList.add('hidden');
    this.setHint('idle', 'El duelo llama a los guardianes cercanos…');
    this.panel.classList.remove('hidden');
  }

  close() {
    this.panel.classList.add('hidden');
  }

  updatePlayer(session) {
    this.playerHp.textContent =
      '🛡️'.repeat(session.playerHp) +
      '🖤'.repeat(Math.max(0, this.playerMaxHp - session.playerHp));
  }

  /** Un jefe se suma a la cacería: fila propia en la pila. */
  addDuelRow(bossData, duel) {
    const row = document.createElement('div');
    row.className = 'fb-duel-row';
    const name = document.createElement('span');
    name.className = 'fb-duel-name';
    name.textContent = `☠️ ${bossData.nombre}`;
    const hearts = document.createElement('span');
    hearts.className = 'battle-hearts';
    row.append(name, hearts);
    this.duelsList.appendChild(row);
    this.rows.set(duel.bossId, { row, hearts, maxHp: duel.bossMaxHp });
    this.updateDuelRow(duel);
  }

  /** Refresca HP y fase (el color de la fila) de un jefe agroado. */
  updateDuelRow(duel) {
    const entry = this.rows.get(duel.bossId);
    if (!entry) return;
    entry.hearts.textContent =
      '💜'.repeat(duel.bossHp) +
      '🖤'.repeat(Math.max(0, entry.maxHp - duel.bossHp));
    entry.row.className = `fb-duel-row is-${duel.bossPhase}`;
  }

  /** KO o leash: la fila de ese jefe desaparece; los demás siguen. */
  removeDuelRow(bossId) {
    this.rows.get(bossId)?.row.remove();
    this.rows.delete(bossId);
  }

  /** El ciclo sigue: recordatorio de los controles. */
  showRecover() {
    this.setHint('idle', '🥊 Muévete (WASD) y pega con ESPACIO cuerpo a cuerpo');
  }

  /** Alguna zona de peligro encendida: hay que salir del círculo. */
  showTelegraph() {
    this.setHint('telegraph', '⚠️ ¡Sal del círculo rojo!');
  }

  /** Esquiva lograda: ventana de castigo abierta en el círculo verde. */
  showOpening() {
    this.setHint('opening', '✨ ¡Apertura! Castiga al del círculo verde (x2)');
  }

  /** Desenlace de un golpe (tuyo o de un jefe), según su lastEvent. */
  showEvent(duel) {
    const event = duel.lastEvent;
    if (event.type === 'playerHit') {
      this.setHint(
        'hit',
        event.damage > 1 ? '💥 ¡CASTIGO x2!' : '💥 ¡Golpe conectado!',
      );
    } else if (event.type === 'bossHit') {
      this.setHint('fail', '🛡️ Te alcanzó — la próxima, sal de la zona roja');
    }
  }

  /** Fin de la cacería: nadie muere de verdad y el progreso no se toca. */
  showOutcome(kind) {
    this.setHint('idle', '');
    this.outcome.textContent =
      kind === 'cleared'
        ? '🏆 ¡Cacería limpiada! Los guardianes se recomponen… derrótalos aprendiendo [E] para que cuente.'
        : '💫 Te han tumbado. Sin consecuencias: tus vidas siguen intactas. ¡Reintenta cuando quieras!';
    this.outcome.classList.remove('hidden');
  }

  setHint(stateName, text) {
    this.qte.className = `qte-${stateName}`;
    this.qteText.textContent = text;
  }
}
