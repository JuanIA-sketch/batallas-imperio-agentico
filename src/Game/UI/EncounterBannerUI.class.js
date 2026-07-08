/**
 * Banner de encuentro — punto de enganche visual hasta la Fase 3.
 * La Fase 3 sustituirá esto por el BattleSystem suscribiéndose al mismo
 * evento 'encounter' de game.events.
 */
export default class EncounterBannerUI {
  constructor() {
    this.banner = document.getElementById('encounter-banner');
    this.title = document.getElementById('encounter-title');
    this.concept = document.getElementById('encounter-concept');

    this.banner.addEventListener('click', () => this.hide());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.hide();
    });
  }

  show(boss) {
    this.title.textContent = `⚔️ ${boss.nombre} te desafía`;
    this.concept.textContent = boss.concepto;
    this.banner.classList.remove('hidden');
  }

  hide() {
    this.banner.classList.add('hidden');
  }
}
