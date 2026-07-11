/**
 * Mapa evento → sonido (Fase 5, paso 2). SOLO datos: el SoundBoard lo
 * reproduce. Mapeo aprobado por Charly; el ajuste fino post-escucha
 * (especialmente los jingles, elegidos sin audición previa) se hace
 * AQUÍ cambiando ids/volúmenes — sin tocar ningún sistema.
 *
 * Jerarquía sonora deliberada: arcade < victoria educativa < Maestro.
 * Jingles por la categoría 'narration' (volumen independiente de los
 * golpes 'sfx' en AudioSettingsUI). Sin BGM ni ambiente continuo.
 */

export const SOUND_MAP = {
  // ── Golpes (Impact Sounds) — con rotación anti-fatiga
  // Placa pesada (armadura): elegida por Charly en el comparador en vivo
  // sobre puño medio (el original), metal pesado y puño pesado.
  playerHit: {
    variants: [
      'impactPlate_heavy_000',
      'impactPlate_heavy_001',
      'impactPlate_heavy_002',
      'impactPlate_heavy_003',
      'impactPlate_heavy_004',
    ],
    category: 'sfx',
    volume: 1.0,
  },
  playerHitHeavy: {
    variants: [
      'impactPunch_heavy_000',
      'impactPunch_heavy_001',
      'impactPunch_heavy_002',
    ],
    category: 'sfx',
    volume: 1.0,
  },
  bossHit: {
    variants: [
      'impactSoft_heavy_000',
      'impactSoft_heavy_001',
      'impactSoft_heavy_002',
      'impactSoft_heavy_003',
    ],
    category: 'sfx',
    volume: 0.95,
  },
  bossKO: {
    variants: [
      'impactPlank_medium_000',
      'impactPlank_medium_001',
      'impactPlank_medium_002',
    ],
    category: 'sfx',
    volume: 1.0,
  },

  // ── Carácter medieval (RPG Audio)
  swing: {
    variants: ['knifeSlice', 'knifeSlice2'],
    category: 'sfx',
    volume: 0.6,
  },
  telegraph: {
    variants: ['drawKnife1', 'drawKnife2', 'drawKnife3'],
    category: 'sfx',
    volume: 0.8,
  },
  aggro: {
    variants: ['creak1', 'creak2', 'creak3'],
    category: 'sfx',
    volume: 0.7,
  },
  awaken: {
    variants: ['creak1', 'creak2', 'creak3'],
    category: 'sfx',
    volume: 0.55,
  },

  // ── UI (Interface Sounds; el banner viene de Impact Sounds)
  // Campana de guerra: elegida por Charly en el comparador en vivo sobre
  // el question de UI original y los stings de acero STEEL00/STEEL13.
  banner: { variants: ['impactBell_heavy_000'], category: 'sfx', volume: 0.6 },
  answerSelect: { variants: ['click_001'], category: 'sfx', volume: 0.7 },
  answerCorrect: { variants: ['confirmation_001'], category: 'sfx', volume: 0.85 },
  answerWrong: { variants: ['error_004'], category: 'sfx', volume: 0.7 },
  avatarSelect: { variants: ['confirmation_002'], category: 'sfx', volume: 0.85 },
  uiClick: { variants: ['click_002'], category: 'sfx', volume: 0.7 },
  uiToggle: { variants: ['toggle_001'], category: 'sfx', volume: 0.6 },

  // ── Jingles (Music Jingles) — puntuación emocional
  victory: { variants: ['jingles_PIZZI07'], category: 'narration', volume: 1.0 },
  master: { variants: ['jingles_SAX16'], category: 'narration', volume: 1.0 },
  retreat: { variants: ['jingles_PIZZI03'], category: 'narration', volume: 0.8 },
  gameOver: { variants: ['jingles_SAX05'], category: 'narration', volume: 1.0 },
  playerDown: { variants: ['jingles_SAX03'], category: 'narration', volume: 0.85 },
  cleared: { variants: ['jingles_PIZZI01'], category: 'narration', volume: 0.85 },
};
