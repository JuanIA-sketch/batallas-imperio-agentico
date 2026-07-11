/**
 * Progreso local persistente — lógica pura, inmutable, sin DOM/Three.js.
 *
 * Un registro versionado con DOS espacios que jamás se mezclan (el
 * aislamiento educativo/arcade de Fase 3 llega hasta la persistencia):
 *
 * - `educational`: por jefe, si está derrotado + preguntas respondidas y
 *   acertadas acumuladas (todas las batallas contra él, retreats incluidos)
 *   — el % de aciertos vive derivado en answerStats, no guardado.
 * - `training`: por jefe, KOs en Batalla Libre. Entrenamiento: no marca
 *   derrotados ni toca el progreso real.
 *
 * El parse es TOLERANTE: dato corrupto, versión desconocida o entrada
 * inválida → se descarta (en blanco) en vez de romper el arranque. La
 * migración de versiones futuras será explícita, nunca adivinada.
 *
 * Quién persiste esto y dónde es asunto del adaptador
 * (Utils/progressStore.js) — hoy localStorage, mañana un backend con la
 * misma interfaz.
 */

export const PROGRESS_VERSION = 1;

export function emptyProgress() {
  return { version: PROGRESS_VERSION, educational: {}, training: {} };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0;
}

function sanitizeEducationalEntry(entry) {
  if (!isPlainObject(entry)) return null;
  const { defeated, answered, correct } = entry;
  if (typeof defeated !== 'boolean') return null;
  if (!isCount(answered) || !isCount(correct) || correct > answered) {
    return null;
  }
  return { defeated, answered, correct };
}

function sanitizeTrainingEntry(entry) {
  if (!isPlainObject(entry) || !isCount(entry.kos)) return null;
  return { kos: entry.kos };
}

function sanitizeSpace(space, sanitizeEntry) {
  const clean = {};
  for (const [bossId, entry] of Object.entries(space)) {
    const sane = sanitizeEntry(entry);
    if (sane) clean[bossId] = sane;
  }
  return clean;
}

/** JSON crudo (o null) → registro válido. Cualquier problema → en blanco. */
export function parseProgress(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }
  if (
    !isPlainObject(data) ||
    data.version !== PROGRESS_VERSION ||
    !isPlainObject(data.educational) ||
    !isPlainObject(data.training)
  ) {
    return emptyProgress();
  }
  return {
    version: PROGRESS_VERSION,
    educational: sanitizeSpace(data.educational, sanitizeEducationalEntry),
    training: sanitizeSpace(data.training, sanitizeTrainingEntry),
  };
}

export function serializeProgress(record) {
  return JSON.stringify(record);
}

function educationalEntry(record, bossId) {
  return (
    record.educational[bossId] ?? { defeated: false, answered: 0, correct: 0 }
  );
}

/** Una respuesta del reto educativo: acumula respondidas y aciertos. */
export function recordAnswer(record, bossId, correct) {
  const entry = educationalEntry(record, bossId);
  return {
    ...record,
    educational: {
      ...record.educational,
      [bossId]: {
        ...entry,
        answered: entry.answered + 1,
        correct: entry.correct + (correct ? 1 : 0),
      },
    },
  };
}

/** Victoria educativa: el jefe queda derrotado (idempotente). */
export function markBossDefeated(record, bossId) {
  const entry = educationalEntry(record, bossId);
  return {
    ...record,
    educational: {
      ...record.educational,
      [bossId]: { ...entry, defeated: true },
    },
  };
}

/** KO en Batalla Libre: cuenta de entrenamiento, espacio aparte. */
export function recordTrainingKO(record, bossId) {
  const entry = record.training[bossId] ?? { kos: 0 };
  return {
    ...record,
    training: { ...record.training, [bossId]: { kos: entry.kos + 1 } },
  };
}

/** Ids de jefes derrotados en el modo educativo (para hidratar el arranque). */
export function defeatedBossIds(record) {
  return Object.entries(record.educational)
    .filter(([, entry]) => entry.defeated)
    .map(([bossId]) => bossId);
}

/** Ids de jefes DISTINTOS con al menos un KO de entrenamiento. */
export function trainedBossIds(record) {
  return Object.entries(record.training)
    .filter(([, entry]) => entry.kos > 0)
    .map(([bossId]) => bossId);
}

/** KOs de entrenamiento acumulados contra un jefe (0 sin datos). */
export function trainingKOs(record, bossId) {
  return record.training[bossId]?.kos ?? 0;
}

/** Estadísticas de respuestas de un jefe; percent null sin datos (no un 0). */
export function answerStats(record, bossId) {
  const { answered, correct } = educationalEntry(record, bossId);
  return {
    answered,
    correct,
    percent: answered === 0 ? null : Math.round((correct / answered) * 100),
  };
}

/** "Jugar de nuevo" tras el Maestro: educativo en blanco, training intacto. */
export function resetEducational(record) {
  return { ...record, educational: {} };
}
