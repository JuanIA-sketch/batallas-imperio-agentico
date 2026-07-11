import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getProgress, saveProgress, PROGRESS_KEY } from '../src/Game/Utils/progressStore.js';
import {
  emptyProgress,
  markBossDefeated,
  recordTrainingKO,
} from '../src/Game/Logic/localProgress.js';

/**
 * Adaptador de persistencia (capa MIGRABLE): getProgress()/saveProgress()
 * hoy leen/escriben localStorage de ese navegador; cuando exista el login
 * real, esta misma interfaz apuntará a un backend sin rehacer la lógica
 * del juego (que solo conoce estas dos funciones).
 */

function fakeLocalStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

describe('progressStore sobre localStorage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sin nada guardado → progreso en blanco (primera vez)', () => {
    expect(getProgress()).toEqual(emptyProgress());
  });

  it('save → get recupera el registro completo', () => {
    let record = markBossDefeated(emptyProgress(), 'centinela');
    record = recordTrainingKO(record, 'herrero');
    saveProgress(record);
    expect(getProgress()).toEqual(record);
  });

  it('dato corrupto en el navegador → en blanco, sin romper', () => {
    localStorage.setItem(PROGRESS_KEY, '{{{no-json');
    expect(getProgress()).toEqual(emptyProgress());
  });

  it('sin localStorage (entorno raro) → en blanco y save silencioso', () => {
    vi.unstubAllGlobals();
    const original = globalThis.localStorage;
    // En node no existe localStorage: getProgress/saveProgress no revientan
    expect(original).toBeUndefined();
    expect(getProgress()).toEqual(emptyProgress());
    expect(() => saveProgress(emptyProgress())).not.toThrow();
  });
});
