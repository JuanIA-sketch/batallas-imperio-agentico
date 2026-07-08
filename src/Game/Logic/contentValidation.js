/**
 * Validación del contenido del juego (bosses.json, avatars.json).
 * Lógica pura — falla ruidosamente al cargar si el contenido está mal,
 * en vez de romper en silencio a mitad de partida.
 */

export const KNOWN_MODELS = [
  // Aventureros (avatares del jugador)
  'knightModel',
  'barbarianModel',
  'mageModel',
  'rogueModel',
  // Esqueletos (jefes — pack KayKit Skeletons, CC0)
  'skeletonWarriorModel',
  'skeletonMageModel',
  'skeletonRogueModel',
  'skeletonMinionModel',
];

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// El mundo abierto del brief: 3 jefes básicos, 3 intermedios, 4 de agentes.
const EXPECTED_LEVEL_COUNTS = { 0: 3, 1: 3, 2: 4 };

function assertUniqueIds(items, what) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) {
      throw new Error(`${what}: id duplicado "${item.id}"`);
    }
    seen.add(item.id);
  }
}

export function validateBosses(bosses) {
  if (!Array.isArray(bosses) || bosses.length !== 10) {
    throw new Error(`bosses: deben ser exactamente 10 jefes (hay ${bosses?.length})`);
  }
  assertUniqueIds(bosses, 'bosses');

  const countByLevel = { 0: 0, 1: 0, 2: 0 };
  for (const boss of bosses) {
    if (!boss.id) throw new Error('bosses: falta id');
    if (!boss.nombre) throw new Error(`bosses[${boss.id}]: falta nombre`);
    if (!boss.concepto) throw new Error(`bosses[${boss.id}]: falta concepto`);
    if (![0, 1, 2].includes(boss.nivel)) {
      throw new Error(`bosses[${boss.id}]: nivel inválido "${boss.nivel}"`);
    }
    if (!Number.isInteger(boss.hp) || boss.hp < 1) {
      throw new Error(`bosses[${boss.id}]: hp inválido "${boss.hp}"`);
    }
    if (!KNOWN_MODELS.includes(boss.model)) {
      throw new Error(`bosses[${boss.id}]: model desconocido "${boss.model}"`);
    }
    if (!HEX_COLOR.test(boss.tint)) {
      throw new Error(`bosses[${boss.id}]: tint inválido "${boss.tint}" (esperado #rrggbb)`);
    }
    countByLevel[boss.nivel]++;
  }

  for (const [nivel, expected] of Object.entries(EXPECTED_LEVEL_COUNTS)) {
    if (countByLevel[nivel] !== expected) {
      throw new Error(
        `bosses: distribución por nivel inválida — nivel ${nivel} tiene ${countByLevel[nivel]}, esperado ${expected}`,
      );
    }
  }

  return true;
}

export function validateAvatars(avatars) {
  if (!Array.isArray(avatars) || avatars.length < 3 || avatars.length > 4) {
    throw new Error(`avatars: deben ser 3-4 avatares (hay ${avatars?.length})`);
  }
  assertUniqueIds(avatars, 'avatars');

  for (const avatar of avatars) {
    if (!avatar.id) throw new Error('avatars: falta id');
    if (!avatar.nombre) throw new Error(`avatars[${avatar.id}]: falta nombre`);
    if (!KNOWN_MODELS.includes(avatar.model)) {
      throw new Error(`avatars[${avatar.id}]: model desconocido "${avatar.model}"`);
    }
    if (!avatar.thumbnail) {
      throw new Error(`avatars[${avatar.id}]: falta thumbnail`);
    }
  }

  return true;
}
