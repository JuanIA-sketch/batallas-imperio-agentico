import { describe, it, expect } from 'vitest';
import {
  validateBosses,
  validateAvatars,
  validateQuestionBank,
  KNOWN_MODELS,
} from '../src/Game/Logic/contentValidation.js';
import bosses from '../src/content/bosses.json';
import avatars from '../src/content/avatars.json';
import questionBank from '../src/content/question-bank.json';

const validBoss = (over = {}) => ({
  id: 'umbral',
  nombre: 'El Guardián del Umbral',
  concepto: '¿Qué es la IA?',
  nivel: 0,
  hp: 3,
  model: 'knightModel',
  tint: '#8844ff',
  ...over,
});

describe('validateBosses', () => {
  const tenValid = () => {
    const niveles = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2];
    return niveles.map((nivel, i) =>
      validBoss({ id: `jefe${i}`, nivel }),
    );
  };

  it('acepta un set válido de 10 jefes (3/3/4 por nivel)', () => {
    expect(() => validateBosses(tenValid())).not.toThrow();
  });

  it('rechaza ids duplicados', () => {
    const data = tenValid();
    data[1].id = data[0].id;
    expect(() => validateBosses(data)).toThrow(/duplicado/i);
  });

  it('rechaza si no son exactamente 10 jefes', () => {
    expect(() => validateBosses(tenValid().slice(0, 9))).toThrow(/10/);
  });

  it('rechaza distribución de niveles distinta de 3/3/4', () => {
    const data = tenValid();
    data[0].nivel = 2; // 2/3/5
    expect(() => validateBosses(data)).toThrow(/nivel/i);
  });

  it('rechaza nivel fuera de {0,1,2}', () => {
    const data = tenValid();
    data[3].nivel = 7;
    expect(() => validateBosses(data)).toThrow(/nivel/i);
  });

  it('rechaza modelos desconocidos', () => {
    const data = tenValid();
    data[0].model = 'dragonModel';
    expect(() => validateBosses(data)).toThrow(/model/i);
  });

  it('rechaza tints que no sean hex #rrggbb', () => {
    const data = tenValid();
    data[0].tint = 'rojo';
    expect(() => validateBosses(data)).toThrow(/tint/i);
  });

  it('rechaza campos obligatorios vacíos (nombre, concepto, hp)', () => {
    expect(() =>
      validateBosses(tenValid().map((b, i) => (i === 0 ? { ...b, nombre: '' } : b))),
    ).toThrow(/nombre/i);
    expect(() =>
      validateBosses(tenValid().map((b, i) => (i === 0 ? { ...b, hp: 0 } : b))),
    ).toThrow(/hp/i);
  });
});

describe('validateAvatars', () => {
  const fourValid = () =>
    ['knight', 'barbarian', 'mage', 'rogue'].map((id) => ({
      id,
      nombre: id,
      model: `${id}Model`,
      thumbnail: `/assets/img/avatars/${id}.png`,
    }));

  it('acepta 4 avatares válidos', () => {
    expect(() => validateAvatars(fourValid())).not.toThrow();
  });

  it('rechaza ids duplicados', () => {
    const data = fourValid();
    data[1].id = data[0].id;
    expect(() => validateAvatars(data)).toThrow(/duplicado/i);
  });

  it('rechaza modelos desconocidos', () => {
    const data = fourValid();
    data[0].model = 'aiModel';
    expect(() => validateAvatars(data)).toThrow(/model/i);
  });

  it('rechaza menos de 3 avatares (el brief pide 3-4)', () => {
    expect(() => validateAvatars(fourValid().slice(0, 2))).toThrow(/avatar/i);
  });
});

describe('validateQuestionBank', () => {
  const NIVELES = ['facil', 'media', 'aplicacion'];
  const bossIds = ['a', 'b'];
  const someBosses = bossIds.map((id) => ({ id }));

  const validEntry = (jefe) => ({
    jefe,
    preguntas: NIVELES.map((nivel, i) => ({
      nivel,
      pregunta: `¿Pregunta ${nivel} de ${jefe}?`,
      opciones: ['Opción A', 'Opción B', 'Opción C'],
      correcta: i % 3,
      explicacion: `Explicación ${nivel}.`,
    })),
  });

  const validBank = () => bossIds.map(validEntry);

  it('acepta un banco válido con una entrada por jefe', () => {
    expect(() => validateQuestionBank(validBank(), someBosses)).not.toThrow();
  });

  it('rechaza si falta un jefe del roster', () => {
    expect(() =>
      validateQuestionBank([validEntry('a')], someBosses),
    ).toThrow(/falta/i);
  });

  it('rechaza jefes que no existen en bosses.json', () => {
    const bank = [...validBank(), validEntry('fantasma')];
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/fantasma/);
  });

  it('rechaza si un jefe no tiene exactamente 3 preguntas', () => {
    const bank = validBank();
    bank[0].preguntas.pop();
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/3/);
  });

  it('exige la curva fácil → media → aplicación en ese orden', () => {
    const bank = validBank();
    [bank[0].preguntas[0], bank[0].preguntas[1]] = [
      bank[0].preguntas[1],
      bank[0].preguntas[0],
    ];
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/orden|nivel/i);
  });

  it('rechaza "correcta" fuera del rango de opciones', () => {
    const bank = validBank();
    bank[0].preguntas[0].correcta = 7;
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/correcta/i);
  });

  it('rechaza preguntas con menos de 2 opciones', () => {
    const bank = validBank();
    bank[0].preguntas[0].opciones = ['Única'];
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/opciones/i);
  });

  it('rechaza explicaciones vacías (cada golpe enseña algo)', () => {
    const bank = validBank();
    bank[0].preguntas[2].explicacion = '';
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/explicacion/i);
  });

  it('rechaza texto de pregunta vacío', () => {
    const bank = validBank();
    bank[0].preguntas[1].pregunta = '';
    expect(() => validateQuestionBank(bank, someBosses)).toThrow(/pregunta/i);
  });
});

describe('contenido real del repo', () => {
  it('question-bank.json es válido y cubre los 10 jefes (30 preguntas)', () => {
    expect(() => validateQuestionBank(questionBank, bosses)).not.toThrow();
    const total = questionBank.reduce((n, e) => n + e.preguntas.length, 0);
    expect(total).toBe(30);
  });

  it('bosses.json es válido', () => {
    expect(() => validateBosses(bosses)).not.toThrow();
  });

  it('avatars.json es válido', () => {
    expect(() => validateAvatars(avatars)).not.toThrow();
  });

  it('los 10 jefes del brief están, con su currículo por nivel', () => {
    const nombres = bosses.map((b) => b.nombre);
    expect(nombres).toHaveLength(10);
    expect(nombres.join(' ')).toMatch(/Umbral/);
    expect(nombres.join(' ')).toMatch(/Orquestador/);
    expect(nombres.join(' ')).toMatch(/RAG|Bibliotecario/);
  });

  it('KNOWN_MODELS coincide con los 8 modelos cargados en assets.js (4 aventureros + 4 esqueletos)', () => {
    expect(KNOWN_MODELS.sort()).toEqual(
      [
        'knightModel',
        'barbarianModel',
        'mageModel',
        'rogueModel',
        'skeletonWarriorModel',
        'skeletonMageModel',
        'skeletonRogueModel',
        'skeletonMinionModel',
      ].sort(),
    );
  });

  it('los jefes usan SOLO modelos de esqueleto (los aventureros son para avatares)', () => {
    for (const boss of bosses) {
      expect(boss.model).toMatch(/^skeleton/);
    }
  });

  it('los avatares usan SOLO modelos de aventurero', () => {
    for (const avatar of avatars) {
      expect(avatar.model).not.toMatch(/^skeleton/);
    }
  });
});
