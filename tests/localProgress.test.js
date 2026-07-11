import { describe, it, expect } from 'vitest';
import {
  PROGRESS_VERSION,
  emptyProgress,
  parseProgress,
  serializeProgress,
  recordAnswer,
  markBossDefeated,
  recordTrainingKO,
  defeatedBossIds,
  trainedBossIds,
  trainingKOs,
  answerStats,
  resetEducational,
} from '../src/Game/Logic/localProgress.js';

/**
 * Progreso local persistente (Fase 5, previo al deploy) — lógica pura.
 * Dos espacios SEPARADOS en el mismo registro: `educational` (jefes
 * derrotados + aciertos/respondidas por jefe, el progreso real) y
 * `training` (KOs de Batalla Libre — entrenamiento, jamás se mezcla).
 * El registro es versionado y el parse es tolerante: cualquier dato
 * corrupto/ajeno arranca en blanco en vez de romper el juego.
 */

describe('emptyProgress y roundtrip', () => {
  it('arranca en blanco con la versión actual', () => {
    expect(emptyProgress()).toEqual({
      version: PROGRESS_VERSION,
      educational: {},
      training: {},
    });
  });

  it('serialize → parse devuelve el mismo registro', () => {
    let record = emptyProgress();
    record = recordAnswer(record, 'centinela', true);
    record = markBossDefeated(record, 'centinela');
    record = recordTrainingKO(record, 'orquestador');
    expect(parseProgress(serializeProgress(record))).toEqual(record);
  });
});

describe('parseProgress — tolerancia a datos corruptos', () => {
  it('null / vacío / basura / no-objeto → en blanco', () => {
    for (const raw of [null, undefined, '', 'garbage{', '42', '"str"', '[]']) {
      expect(parseProgress(raw)).toEqual(emptyProgress());
    }
  });

  it('versión desconocida → en blanco (migración explícita, no adivinada)', () => {
    const alien = JSON.stringify({ version: 99, educational: {}, training: {} });
    expect(parseProgress(alien)).toEqual(emptyProgress());
  });

  it('espacios que no son objeto → en blanco', () => {
    const raw = JSON.stringify({
      version: PROGRESS_VERSION,
      educational: 'nope',
      training: {},
    });
    expect(parseProgress(raw)).toEqual(emptyProgress());
  });

  it('descarta entradas inválidas conservando las sanas', () => {
    const raw = JSON.stringify({
      version: PROGRESS_VERSION,
      educational: {
        sano: { defeated: true, answered: 3, correct: 3 },
        negativo: { defeated: false, answered: -1, correct: 0 },
        imposible: { defeated: false, answered: 2, correct: 5 },
        basura: 'x',
      },
      training: {
        sano: { kos: 2 },
        roto: { kos: 'muchos' },
      },
    });
    expect(parseProgress(raw)).toEqual({
      version: PROGRESS_VERSION,
      educational: { sano: { defeated: true, answered: 3, correct: 3 } },
      training: { sano: { kos: 2 } },
    });
  });
});

describe('recordAnswer — % de aciertos por jefe', () => {
  it('acumula respondidas y aciertos', () => {
    let record = emptyProgress();
    record = recordAnswer(record, 'memoria', true);
    record = recordAnswer(record, 'memoria', false);
    record = recordAnswer(record, 'memoria', true);
    expect(record.educational.memoria).toEqual({
      defeated: false,
      answered: 3,
      correct: 2,
    });
  });

  it('es inmutable: no toca el registro de entrada', () => {
    const before = emptyProgress();
    recordAnswer(before, 'memoria', true);
    expect(before).toEqual(emptyProgress());
  });

  it('cada jefe lleva su propia cuenta', () => {
    let record = recordAnswer(emptyProgress(), 'a', true);
    record = recordAnswer(record, 'b', false);
    expect(record.educational.a).toEqual({ defeated: false, answered: 1, correct: 1 });
    expect(record.educational.b).toEqual({ defeated: false, answered: 1, correct: 0 });
  });
});

describe('markBossDefeated y defeatedBossIds', () => {
  it('marca derrotado conservando las estadísticas', () => {
    let record = recordAnswer(emptyProgress(), 'contador', true);
    record = markBossDefeated(record, 'contador');
    expect(record.educational.contador).toEqual({
      defeated: true,
      answered: 1,
      correct: 1,
    });
  });

  it('es idempotente y funciona sin estadísticas previas', () => {
    let record = markBossDefeated(emptyProgress(), 'contador');
    record = markBossDefeated(record, 'contador');
    expect(record.educational.contador).toEqual({
      defeated: true,
      answered: 0,
      correct: 0,
    });
  });

  it('defeatedBossIds lista solo los derrotados', () => {
    let record = markBossDefeated(emptyProgress(), 'b');
    record = recordAnswer(record, 'a', false); // peleado pero no vencido
    record = markBossDefeated(record, 'c');
    expect(defeatedBossIds(record).sort()).toEqual(['b', 'c']);
  });
});

describe('training — Batalla Libre aparte, sin mezclarse', () => {
  it('cuenta KOs por jefe sin tocar el espacio educativo', () => {
    let record = recordTrainingKO(emptyProgress(), 'herrero');
    record = recordTrainingKO(record, 'herrero');
    expect(record.training.herrero).toEqual({ kos: 2 });
    expect(record.educational).toEqual({});
    expect(defeatedBossIds(record)).toEqual([]);
  });

  it('trainedBossIds: jefes DISTINTOS con al menos un KO (repetir no suma)', () => {
    let record = recordTrainingKO(emptyProgress(), 'herrero');
    record = recordTrainingKO(record, 'herrero');
    record = recordTrainingKO(record, 'memoria');
    expect(trainedBossIds(record).sort()).toEqual(['herrero', 'memoria']);
  });

  it('trainedBossIds ignora el espacio educativo (derrotado ≠ entrenado)', () => {
    const record = markBossDefeated(emptyProgress(), 'centinela');
    expect(trainedBossIds(record)).toEqual([]);
  });

  it('trainingKOs: cuenta por jefe, 0 sin datos', () => {
    const record = recordTrainingKO(emptyProgress(), 'herrero');
    expect(trainingKOs(record, 'herrero')).toBe(1);
    expect(trainingKOs(record, 'memoria')).toBe(0);
  });
});

describe('answerStats', () => {
  it('devuelve respondidas, aciertos y porcentaje redondeado', () => {
    let record = recordAnswer(emptyProgress(), 'x', true);
    record = recordAnswer(record, 'x', true);
    record = recordAnswer(record, 'x', false);
    expect(answerStats(record, 'x')).toEqual({
      answered: 3,
      correct: 2,
      percent: 67,
    });
  });

  it('sin respuestas → percent null (no un 0 engañoso)', () => {
    expect(answerStats(emptyProgress(), 'x')).toEqual({
      answered: 0,
      correct: 0,
      percent: null,
    });
  });
});

describe('resetEducational — "Jugar de nuevo" tras el Maestro', () => {
  it('borra lo educativo y CONSERVA el entrenamiento', () => {
    let record = markBossDefeated(emptyProgress(), 'a');
    record = recordAnswer(record, 'a', true);
    record = recordTrainingKO(record, 'b');
    const reset = resetEducational(record);
    expect(reset.educational).toEqual({});
    expect(reset.training).toEqual({ b: { kos: 1 } });
  });
});
