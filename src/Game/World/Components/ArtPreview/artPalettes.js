/**
 * Paletas candidatas para la corrección de dirección de arte (Fase 5.1).
 * Las tres son DIURNAS, cálidas y saturadas (referencia del brief: A Short
 * Hike) — la paleta crepuscular original quedó descartada en playtest.
 *
 * Cada paleta es solo DATOS: cielo (cénit/horizonte — el horizonte es
 * también el color de la niebla), suelo (base + manchas del canvas
 * procedural) y las tres direccionales de Lighting. Cuando Charly elija
 * una, sus valores se hornean en Sky/Floor/Lighting y este fichero +
 * ArtPreview se eliminan.
 */

export const ART_PALETTES = [
  {
    id: 'mediodia',
    nombre: 'Mediodía de pradera',
    descripcion: 'azul cielo clásico + césped vivo + sol blanco cálido',
    sky: { top: 0x2f7fd6, horizon: 0xaee2f7 },
    floor: {
      base: '#67b04a',
      blotches: ['#5da443', '#74bd53', '#6db64e', '#7fc75c', '#61aa46'],
    },
    lights: {
      // Sol alto de mediodía: blanco apenas cálido, sombras con contraste
      key: { color: 0xfff3d9, intensity: 11, position: [3, 5, -2] },
      // Relleno azulado = rebote del cielo (evita sombras negras muertas)
      fill: { color: 0xcfe6ff, intensity: 0.9 },
      back: { color: 0xffeacc, intensity: 1.0 },
    },
  },
  {
    id: 'dorado',
    nombre: 'Verano dorado',
    descripcion: 'horizonte cremoso + hierba oliva-lima + sol ámbar',
    sky: { top: 0x3f8ccc, horizon: 0xffe9b3 },
    floor: {
      base: '#8cbb52',
      blotches: ['#7fae45', '#98c75e', '#90bf54', '#a3d06a', '#84b34c'],
    },
    lights: {
      // Sol algo más bajo y ámbar: todo el mundo se tiñe cálido
      key: { color: 0xffe0a3, intensity: 12, position: [3, 3.5, -2] },
      fill: { color: 0xd9e8ff, intensity: 0.7 },
      back: { color: 0xffd28f, intensity: 1.2 },
    },
  },
  {
    id: 'vibrante',
    nombre: 'Cartoon vibrante',
    descripcion: 'azul intenso + esmeralda saturado + luz cenital neutra',
    sky: { top: 0x2e7ff2, horizon: 0x9fd9ff },
    floor: {
      base: '#4fb548',
      blotches: ['#45ab3e', '#5cc253', '#54bb4b', '#68cf5e', '#4aae42'],
    },
    lights: {
      // Cenital casi neutro a plena intensidad: los colores mandan
      key: { color: 0xfff7e8, intensity: 12, position: [2, 6, -1] },
      fill: { color: 0xbfe0ff, intensity: 0.9 },
      back: { color: 0xfff0d0, intensity: 1.0 },
    },
  },
];
