import {
  parseProgress,
  serializeProgress,
} from '../Logic/localProgress.js';

/**
 * Adaptador de persistencia del progreso — la capa MIGRABLE.
 *
 * El juego solo conoce getProgress()/saveProgress(). Hoy leen/escriben
 * localStorage (progreso por navegador/dispositivo, sin identidad de
 * usuario); cuando exista el login real (proyecto aparte, diferido),
 * esta MISMA interfaz apuntará a un backend sin rehacer la lógica del
 * juego. Sin localStorage (tests en node, navegadores capados) degrada
 * a "en blanco" sin romper.
 */

export const PROGRESS_KEY = 'bia.progress.v1';

function storage() {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function getProgress() {
  return parseProgress(storage()?.getItem(PROGRESS_KEY) ?? null);
}

export function saveProgress(record) {
  storage()?.setItem(PROGRESS_KEY, serializeProgress(record));
}
