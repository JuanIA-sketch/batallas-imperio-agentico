import { describe, it, expect } from 'vitest';
import {
  createBattle,
  beginBattle,
  answerQuestion,
  advance,
  QUESTIONS_PER_BATTLE,
} from '../src/Game/Logic/battleMachine.js';

/**
 * Mecánica confirmada: 3 preguntas fijas por batalla. Acierto = jefe −1 HP;
 * fallo = jugador −1 vida. Solo cae con los 3 aciertos (HP 3→0). Si fallas
 * alguna, el jefe sobrevive (retreat) y el próximo intento arranca de cero.
 */

const BOSS = { id: 'orquestador', nombre: 'El Orquestador', hp: 3 };

const QUESTIONS = [
  {
    nivel: 'facil',
    pregunta: '¿Qué hace un Orquestador?',
    opciones: ['Genera imágenes', 'Coordina agentes', 'Guarda archivos'],
    correcta: 1,
    explicacion: 'Como un director de orquesta.',
  },
  {
    nivel: 'media',
    pregunta: '¿Pregunta media?',
    opciones: ['A', 'B', 'C'],
    correcta: 0,
    explicacion: 'Explicación media.',
  },
  {
    nivel: 'aplicacion',
    pregunta: '¿Pregunta de aplicación?',
    opciones: ['A', 'B', 'C'],
    correcta: 2,
    explicacion: 'Explicación de aplicación.',
  },
];

// Atajo: batalla ya iniciada en la primera pregunta
const started = (lives = 3) => beginBattle(createBattle(BOSS, QUESTIONS, lives));

// Atajo: responder bien/mal la pregunta actual y avanzar
const answerRight = (s) => answerQuestion(s, s.questions[s.questionIndex].correcta);
const answerWrong = (s) =>
  answerQuestion(s, (s.questions[s.questionIndex].correcta + 1) % 3);

describe('createBattle', () => {
  it('arranca en fase intro con el HP completo del jefe y las vidas globales', () => {
    const s = createBattle(BOSS, QUESTIONS, 2);
    expect(s.phase).toBe('intro');
    expect(s.bossId).toBe('orquestador');
    expect(s.bossHp).toBe(3);
    expect(s.playerLives).toBe(2);
    expect(s.questionIndex).toBe(0);
  });

  it('SIEMPRE parte del HP completo del jefe: sin memoria de intentos anteriores', () => {
    // Un intento previo que dañó al jefe no afecta al nuevo createBattle
    let prev = started();
    prev = advance(answerRight(prev)); // jefe 3→2
    const fresh = createBattle(BOSS, QUESTIONS, prev.playerLives);
    expect(fresh.bossHp).toBe(3);
  });

  it('exige exactamente 3 preguntas', () => {
    expect(() => createBattle(BOSS, QUESTIONS.slice(0, 2), 3)).toThrow(/3/);
    expect(QUESTIONS_PER_BATTLE).toBe(3);
  });
});

describe('beginBattle', () => {
  it('pasa de intro a question (primera pregunta)', () => {
    const s = started();
    expect(s.phase).toBe('question');
    expect(s.questionIndex).toBe(0);
  });

  it('fuera de intro no hace nada', () => {
    const s = started();
    expect(beginBattle(s)).toEqual(s);
  });
});

describe('answerQuestion', () => {
  it('acierto: el jefe pierde 1 HP y pasa a resolving', () => {
    const s = answerRight(started());
    expect(s.phase).toBe('resolving');
    expect(s.bossHp).toBe(2);
    expect(s.playerLives).toBe(3);
    expect(s.lastAnswer.correct).toBe(true);
  });

  it('fallo: el jugador pierde 1 vida y pasa a resolving', () => {
    const s = answerWrong(started());
    expect(s.phase).toBe('resolving');
    expect(s.bossHp).toBe(3);
    expect(s.playerLives).toBe(2);
    expect(s.lastAnswer.correct).toBe(false);
  });

  it('lastAnswer trae todo lo que la UI necesita: elegida, correcta y explicación', () => {
    const s = answerWrong(started());
    expect(s.lastAnswer.chosenIndex).toBe(2);
    expect(s.lastAnswer.correctIndex).toBe(1);
    expect(s.lastAnswer.explicacion).toBe('Como un director de orquesta.');
  });

  it('la explicación se guarda también al acertar (micro-momento de aprendizaje)', () => {
    const s = answerRight(started());
    expect(s.lastAnswer.explicacion).toBe('Como un director de orquesta.');
  });

  it('fuera de la fase question no hace nada', () => {
    const intro = createBattle(BOSS, QUESTIONS, 3);
    expect(answerQuestion(intro, 0)).toEqual(intro);
    const resolving = answerRight(started());
    expect(answerQuestion(resolving, 0)).toEqual(resolving);
  });

  it('no muta el estado original (función pura)', () => {
    const s = started();
    answerRight(s);
    expect(s.phase).toBe('question');
    expect(s.bossHp).toBe(3);
  });
});

describe('advance — los caminos terminales', () => {
  it('VICTORIA: 3 aciertos seguidos → el jefe cae (HP 0)', () => {
    let s = started();
    s = advance(answerRight(s)); // Q2
    s = advance(answerRight(s)); // Q3
    s = advance(answerRight(s));
    expect(s.phase).toBe('victory');
    expect(s.bossHp).toBe(0);
  });

  it('RETREAT: un fallo basta para que el jefe sobreviva las 3 preguntas', () => {
    let s = started();
    s = advance(answerWrong(s)); // fallo → Q2
    s = advance(answerRight(s)); // Q3
    s = advance(answerRight(s));
    expect(s.phase).toBe('retreat');
    expect(s.bossHp).toBe(1); // sobrevive con HP restante
    expect(s.playerLives).toBe(2);
  });

  it('DEFEAT: quedarse sin vidas termina la batalla al instante', () => {
    let s = started(1); // última vida
    s = advance(answerWrong(s));
    expect(s.phase).toBe('defeat');
    expect(s.playerLives).toBe(0);
  });

  it('defeat tiene prioridad: sin vidas en la 3ª pregunta NO es retreat', () => {
    let s = started(1);
    s = advance(answerRight(s)); // Q2
    s = advance(answerRight(s)); // Q3
    s = advance(answerWrong(s)); // fallo con última vida en la última pregunta
    expect(s.phase).toBe('defeat');
  });

  it('progresión: tras resolver avanza a la siguiente pregunta en orden', () => {
    let s = started();
    expect(s.questions[s.questionIndex].nivel).toBe('facil');
    s = advance(answerRight(s));
    expect(s.phase).toBe('question');
    expect(s.questions[s.questionIndex].nivel).toBe('media');
    s = advance(answerWrong(s));
    expect(s.questions[s.questionIndex].nivel).toBe('aplicacion');
  });

  it('fuera de resolving no hace nada', () => {
    const s = started();
    expect(advance(s)).toEqual(s);
  });

  it('limpia lastAnswer al volver a question', () => {
    let s = started();
    s = advance(answerRight(s));
    expect(s.phase).toBe('question');
    expect(s.lastAnswer).toBeNull();
  });

  it('conserva lastAnswer en las fases terminales (la UI muestra la última explicación)', () => {
    let s = started(1);
    s = advance(answerWrong(s));
    expect(s.phase).toBe('defeat');
    expect(s.lastAnswer).not.toBeNull();
  });
});

describe('invariantes de la batalla completa', () => {
  it('todas las combinaciones de 3 respuestas terminan en fase terminal', () => {
    for (let mask = 0; mask < 8; mask++) {
      let s = started();
      for (let q = 0; q < 3; q++) {
        if (s.phase !== 'question') break; // defeat temprano corta
        s = advance(mask & (1 << q) ? answerRight(s) : answerWrong(s));
      }
      expect(['victory', 'retreat', 'defeat']).toContain(s.phase);
      // victoria si y solo si las 3 correctas; con 3 vidas, fallar las 3
      // agota las vidas exactas → defeat; cualquier otro mix → retreat
      const expected =
        mask === 0b111 ? 'victory' : mask === 0b000 ? 'defeat' : 'retreat';
      expect(s.phase).toBe(expected);
    }
  });
});
