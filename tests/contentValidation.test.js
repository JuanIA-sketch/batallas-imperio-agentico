import { describe, it, expect } from 'vitest';
import {
  validateBosses,
  validateAvatars,
  KNOWN_MODELS,
} from '../src/Game/Logic/contentValidation.js';
import bosses from '../src/content/bosses.json';
import avatars from '../src/content/avatars.json';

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

describe('contenido real del repo', () => {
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
