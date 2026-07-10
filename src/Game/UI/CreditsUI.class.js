import CREDITS from '../../content/credits.json';
import { validateCredits } from '../Logic/creditsValidation.js';

/**
 * Pantalla de créditos y licencias (#credits-screen): pinta credits.json
 * (la fuente única de verdad, validada al cargar — regla de oro: solo CC0
 * más el Apache-2.0 del template). Accesible desde la pantalla de inicio
 * y desde el panel de ajustes (tras F5 con avatar persistido el overlay
 * de inicio no vuelve a aparecer).
 */
export default class CreditsUI {
  constructor() {
    validateCredits(CREDITS); // falla ruidosamente si el contenido está mal

    this.screen = document.getElementById('credits-screen');
    const list = document.getElementById('credits-list');
    for (const credit of CREDITS) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = credit.fuente;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = credit.nombre;

      const header = document.createElement('strong');
      header.appendChild(link);
      header.append(` — ${credit.autor} · ${credit.licencia}`);

      const usage = document.createElement('span');
      usage.textContent = credit.uso;

      item.appendChild(header);
      item.appendChild(usage);
      list.appendChild(item);
    }

    for (const id of ['credits-open-start', 'credits-open-settings']) {
      document.getElementById(id)?.addEventListener('click', () => this.open());
    }
    document
      .getElementById('credits-close')
      .addEventListener('click', () => this.close());
  }

  open() {
    this.screen.classList.remove('hidden');
  }

  close() {
    this.screen.classList.add('hidden');
  }
}
