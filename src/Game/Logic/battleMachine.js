/**
 * Máquina de estados de batalla — lógica pura, inmutable, sin Three.js/DOM.
 *
 * Fases: intro → question ⇄ resolving → (victory | retreat | defeat)
 *
 * Mecánica (confirmada con Charly):
 * - 3 preguntas fijas por batalla. Acierto = jefe −1 HP; fallo = jugador −1 vida.
 * - El jefe solo cae con los 3 aciertos (HP 3→0). Con cualquier fallo
 *   sobrevive (retreat) y el próximo intento arranca con HP completo:
 *   createBattle no recibe memoria de intentos anteriores.
 * - Quedarse sin vidas corta la batalla al instante (defeat, prioridad
 *   sobre retreat/victory).
 *
 * Las transiciones inválidas devuelven el estado tal cual (fáciles de
 * cablear desde la UI sin ifs defensivos).
 */

export const QUESTIONS_PER_BATTLE = 3;

export function createBattle(bossData, questions, playerLives) {
  if (!Array.isArray(questions) || questions.length !== QUESTIONS_PER_BATTLE) {
    throw new Error(
      `battleMachine: se esperan exactamente ${QUESTIONS_PER_BATTLE} preguntas (hay ${questions?.length})`,
    );
  }
  return {
    phase: 'intro',
    bossId: bossData.id,
    bossHp: bossData.hp,
    playerLives,
    questionIndex: 0,
    questions,
    lastAnswer: null,
  };
}

export function beginBattle(state) {
  if (state.phase !== 'intro') return state;
  return { ...state, phase: 'question' };
}

export function answerQuestion(state, chosenIndex) {
  if (state.phase !== 'question') return state;

  const question = state.questions[state.questionIndex];
  const correct = chosenIndex === question.correcta;

  return {
    ...state,
    phase: 'resolving',
    bossHp: correct ? state.bossHp - 1 : state.bossHp,
    playerLives: correct ? state.playerLives : state.playerLives - 1,
    lastAnswer: {
      correct,
      chosenIndex,
      correctIndex: question.correcta,
      explicacion: question.explicacion,
    },
  };
}

export function advance(state) {
  if (state.phase !== 'resolving') return state;

  // Sin vidas se acabó el juego: prioridad absoluta
  if (state.playerLives <= 0) {
    return { ...state, phase: 'defeat' };
  }
  if (state.bossHp <= 0) {
    return { ...state, phase: 'victory' };
  }
  // ¿Era la última pregunta? El jefe sobrevivió (le faltó al menos un acierto)
  if (state.questionIndex >= QUESTIONS_PER_BATTLE - 1) {
    return { ...state, phase: 'retreat' };
  }
  return {
    ...state,
    phase: 'question',
    questionIndex: state.questionIndex + 1,
    lastAnswer: null,
  };
}
