/**
 * Aviso de proximidad de encuentro: aparece al entrar en el radio del jefe
 * y desaparece solo al alejarse (lo gobierna el EncounterSensor vía los
 * eventos 'encounter' / 'encounterEnd' — sin click ni Esc).
 * La Fase 3 sustituirá esto por la pantalla real de batalla suscrita a los
 * mismos eventos.
 */
export default class EncounterBannerUI {
  constructor() {
    this.banner = document.getElementById('encounter-banner');
    this.title = document.getElementById('encounter-title');
    this.concept = document.getElementById('encounter-concept');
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
