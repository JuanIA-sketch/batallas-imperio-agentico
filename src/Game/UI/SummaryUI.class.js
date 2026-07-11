import BOSSES from '../../content/bosses.json';

/**
 * Resumen de aprendizaje: los 10 jefes con el concepto de IA que representa
 * cada uno, marcando los derrotados. Se abre con la tecla M en cualquier
 * momento (fuera de batalla) y desde la pantalla de "Maestro del Imperio".
 * Lee el set de derrotados al abrirse — siempre al día, cero estado propio.
 */
export default class SummaryUI {
  constructor(getDefeated, getStats = null) {
    this.getDefeated = getDefeated;
    // Estadísticas acumuladas por jefe (progreso local persistente),
    // inyectadas como getter: presentacional puro, cero estado propio.
    this.getStats = getStats;
    this.screen = document.getElementById('summary-screen');
    this.progress = document.getElementById('summary-progress');
    this.list = document.getElementById('summary-list');

    document
      .getElementById('summary-close')
      .addEventListener('click', () => this.close());
  }

  get isOpen() {
    return !this.screen.classList.contains('hidden');
  }

  open() {
    const defeated = this.getDefeated();
    this.progress.textContent = `${defeated.length} de ${BOSSES.length} guardianes derrotados`;

    this.list.innerHTML = '';
    for (const boss of BOSSES) {
      const done = defeated.includes(boss.id);
      const li = document.createElement('li');
      li.className = done ? 'done' : 'pending';
      // % de aciertos acumulado (todas las batallas contra ese jefe en
      // este navegador); sin datos no se pinta nada — cero ruido.
      const stats = this.getStats?.(boss.id);
      const statsLine =
        stats && stats.answered > 0
          ? `<span class="s-stats">${stats.correct}/${stats.answered} aciertos (${stats.percent}%)</span>`
          : '';
      li.innerHTML = `
        <span class="s-state">${done ? '✅' : '🔒'}</span>
        <span class="s-name">${boss.nombre}</span>
        <span class="s-concept">${boss.concepto}${statsLine}</span>
      `;
      this.list.appendChild(li);
    }

    this.screen.classList.remove('hidden');
  }

  close() {
    this.screen.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }
}
