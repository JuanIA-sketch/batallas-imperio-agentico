/**
 * Sets candidatos para el comparador de árboles (Fase 5.1, TEMPORAL).
 * Requisitos de Charly: copa redondeada/orgánica (no conos), tronco café
 * visible y verdes oliva/lima/esmeralda coherentes con la paleta Verano
 * dorado. Cada set tiene 3 kinds que ocupan las variantes 0-2 de los
 * huecos de árbol de Scenery.
 *
 * Hallazgo que motiva los re-tintes: el teal NO era la iluminación — todo
 * el Kenney Nature Kit trae el follaje #70e6d6 (menta) y el tronco #f2be9e
 * (salmón) horneados en el baseColorFactor del material. CC0 permite
 * modificarlos; `recolor` re-tiñe por nombre de material al clonar.
 *
 * Cuando Charly elija: mover el set ganador a Scenery como constante y
 * borrar esta carpeta (TreePreview incluida).
 */

// Verdes tomados de la familia de la pradera (#8cbb52) — más oscuros que
// el suelo para que las copas se recorten; troncos café cálido.
const KENNEY_DETAILED = {
  id: 'natureTreeDetailed',
  baseScale: 2.8,
  recolor: { leafsGreen: '#7aa03e', woodBark: '#7d5236' },
};
const KENNEY_FAT = {
  id: 'natureTreeFat',
  baseScale: 3.0,
  recolor: { leafsGreen: '#97c351', woodBark: '#8a5c3c' },
};
const KENNEY_OAK = {
  id: 'natureTreeOak',
  baseScale: 2.9,
  recolor: { leafsGreen: '#55a24b', woodBark: '#75503a' },
};

// Quaternius CommonTree: textura pintada oliva + corteza café de fábrica,
// sin re-tinte. Miden 7.3-9.4u de alto → baseScale ~0.5 los deja en los
// ~3.5-4u finales de los Kenney escalados.
const QUAT_1 = { id: 'quatCommonTree1', baseScale: 0.5 };
const QUAT_2 = { id: 'quatCommonTree2', baseScale: 0.48 };
const QUAT_3 = { id: 'quatCommonTree3', baseScale: 0.42 };

export const TREE_SETS = [
  {
    id: 'kenney-retenido',
    nombre: 'Kenney redondeado re-teñido',
    descripcion:
      'tree_detailed/fat/oak planos, follaje oliva-lima-esmeralda, tronco café',
    kinds: [KENNEY_DETAILED, KENNEY_FAT, KENNEY_OAK],
  },
  {
    id: 'quaternius-ghibli',
    nombre: 'Quaternius Ghibli',
    descripcion: 'CommonTree 1-3 con textura pintada (oliva natural, más denso)',
    kinds: [QUAT_1, QUAT_2, QUAT_3],
  },
  {
    id: 'bosque-mixto',
    nombre: 'Bosque mixto',
    descripcion: 'Quaternius + Kenney lima: máxima variedad de tono y silueta',
    kinds: [QUAT_1, KENNEY_FAT, QUAT_3],
  },
];
