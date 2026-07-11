import BOSSES from '../../content/bosses.json';

/**
 * Resumen de aprendizaje: los 10 jefes con el concepto de IA que representa
 * cada uno, marcando los derrotados. Se abre con la tecla M en cualquier
 * momento (fuera de batalla) y desde la pantalla de "Maestro del Imperio".
 * Lee el set de derrotados al abrirse — siempre al día, cero estado propio.
 */
export default class SummaryUI {
  constructor(getDefeated, getStats = null, getTrainingKOs = null) {
    this.getDefeated = getDefeated;
    // Estadísticas acumuladas por jefe (progreso local persistente),
    // inyectadas como getters: presentacional puro, cero estado propio.
    // getTrainingKOs viene del espacio training (Batalla Libre) — se
    // muestra aparte y en su propio tono: práctica, no progreso real.
    this.getStats = getStats;
    this.getTrainingKOs = getTrainingKOs;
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
    // Cabecera: progreso real + (si hay) el entrenamiento, separado
    const trained = this.getTrainingKOs
      ? BOSSES.filter((boss) => this.getTrainingKOs(boss.id) > 0).length
      : 0;
    this.progress.textContent =
      `${defeated.length} de ${BOSSES.length} guardianes derrotados` +
      (trained > 0 ? ` · 🛡️ entrenamiento: ${trained}/${BOSSES.length}` : '');

    this.list.innerHTML = '';
    for (const boss of BOSSES) {
      const done = defeated.includes(boss.id);
      const li = document.createElement('li');
      li.className = done ? 'done' : 'pending';
      // % de aciertos acumulado (todas las batallas contra ese jefe en
      // este navegador) + KOs de entrenamiento; sin datos no se pinta
      // nada — cero ruido.
      const stats = this.getStats?.(boss.id);
      const kos = this.getTrainingKOs?.(boss.id) ?? 0;
      const parts = [];
      if (stats && stats.answered > 0) {
        parts.push(
          `${stats.correct}/${stats.answered} aciertos (${stats.percent}%)`,
        );
      }
      if (kos > 0) {
        parts.push(
          `<span class="s-training">🛡️ ${kos} KO${kos === 1 ? '' : 's'} de entrenamiento</span>`,
        );
      }
      const statsLine =
        parts.length > 0
          ? `<span class="s-stats">${parts.join(' · ')}</span>`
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
