/**
 * Pantalla final reutilizable (#end-screen): título + mensaje + botón de
 * acción y secundario opcional. Extraída de Hud para compartirla entre el
 * modo educativo (game over / Maestro del Imperio, vía Hud) y la derrota
 * de la Batalla Libre — UNA sola instancia, creada por World e inyectada.
 *
 * Sin imports a propósito: presentacional pura, apta para el modo libre
 * (aislamiento vigilado por tests/freeModeIsolation vía inyección).
 */
export default class EndScreenUI {
  constructor() {
    this.screen = document.getElementById('end-screen');
    this.title = document.getElementById('end-title');
    this.message = document.getElementById('end-message');
    this.action = document.getElementById('end-action');
    this.secondary = document.getElementById('end-secondary');
    this._onAction = null;
    this._onSecondary = null;

    this.action.addEventListener('click', () => this._onAction?.());
    this.secondary.addEventListener('click', () => this._onSecondary?.());
  }

  show({
    title,
    message,
    buttonText,
    onAction,
    secondaryText = null,
    onSecondary = null,
  }) {
    this.title.textContent = title;
    this.message.textContent = message;
    this.action.textContent = buttonText;
    this._onAction = onAction;
    this._onSecondary = onSecondary;
    if (secondaryText) {
      this.secondary.textContent = secondaryText;
      this.secondary.classList.remove('hidden');
    } else {
      this.secondary.classList.add('hidden');
    }
    this.screen.classList.remove('hidden');
  }

  hide() {
    this.screen.classList.add('hidden');
    this._onAction = null;
    this._onSecondary = null;
  }
}
