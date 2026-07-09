import { describe, it, expect } from 'vitest';
import {
  shuffleIndices,
  shuffleQuestionOptions,
} from '../src/Game/Logic/shuffle.js';

// RNG determinista para tests (LCG simple)
const seededRng = (seed) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
};

const QUESTION = {
  nivel: 'facil',
  pregunta: '¿Qué hace un Orquestador?',
  opciones: ['Genera imágenes', 'Coordina agentes', 'Guarda archivos'],
  correcta: 1,
  explicacion: 'Como un director de orquesta.',
};

describe('shuffleIndices', () => {
  it('devuelve una permutación completa de [0..n-1]', () => {
    const perm = shuffleIndices(5, seededRng(42));
    expect([...perm].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('es determinista con el mismo rng', () => {
    expect(shuffleIndices(6, seededRng(7))).toEqual(
      shuffleIndices(6, seededRng(7)),
    );
  });

  it('rng distinto produce (en general) orden distinto', () => {
    const results = new Set();
    for (let seed = 1; seed <= 10; seed++) {
      results.add(shuffleIndices(4, seededRng(seed)).join(','));
    }
    expect(results.size).toBeGreaterThan(1);
  });
});

describe('shuffleQuestionOptions', () => {
  it('conserva exactamente las mismas opciones (como conjunto)', () => {
    const q = shuffleQuestionOptions(QUESTION, seededRng(3));
    expect([...q.opciones].sort()).toEqual([...QUESTION.opciones].sort());
  });

  it('remapea "correcta" para que siga apuntando al MISMO texto correcto', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = shuffleQuestionOptions(QUESTION, seededRng(seed));
      expect(q.opciones[q.correcta]).toBe('Coordina agentes');
    }
  });

  it('preserva pregunta, nivel y explicación intactos', () => {
    const q = shuffleQuestionOptions(QUESTION, seededRng(9));
    expect(q.pregunta).toBe(QUESTION.pregunta);
    expect(q.nivel).toBe(QUESTION.nivel);
    expect(q.explicacion).toBe(QUESTION.explicacion);
  });

  it('no muta la pregunta original (los reintentos rebarajan desde el JSON limpio)', () => {
    shuffleQuestionOptions(QUESTION, seededRng(5));
    expect(QUESTION.opciones).toEqual([
      'Genera imágenes',
      'Coordina agentes',
      'Guarda archivos',
    ]);
    expect(QUESTION.correcta).toBe(1);
  });

  it('dos barajadas con rng distinto pueden dar órdenes visuales distintos', () => {
    const orders = new Set();
    for (let seed = 1; seed <= 15; seed++) {
      orders.add(shuffleQuestionOptions(QUESTION, seededRng(seed)).opciones.join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});
