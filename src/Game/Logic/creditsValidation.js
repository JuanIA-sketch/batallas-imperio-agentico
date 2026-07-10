/**
 * Validación de credits.json — lógica pura, guardián en código de la
 * REGLA DE ORO de assets: solo CC0 (más el Apache-2.0 del template base).
 * Cualquier licencia con atribución obligatoria (CC-BY y familia) revienta
 * ruidosamente al cargar, no se cuela en silencio en un release.
 */

export const ALLOWED_LICENSES = ['CC0', 'Apache-2.0'];

// Packs que DEBEN estar acreditados mientras sus assets sigan en el juego.
// Si un pack se retira del juego, se retira también de esta lista.
export const REQUIRED_CREDITS = [
  'Three.js Game Development Template',
  'KayKit Character Pack: Adventurers',
  'KayKit Character Pack: Skeletons',
  'KayKit Medieval Hexagon Pack',
  'Kenney Fantasy Town Kit',
  'Kenney Nature Kit',
  'Quaternius Stylized Nature MegaKit',
  'Kenney Impact Sounds',
  'Kenney Interface Sounds',
  'Kenney RPG Audio',
  'Kenney Music Jingles',
];

const FIELDS = ['nombre', 'autor', 'licencia', 'fuente', 'uso'];

export function validateCredits(credits) {
  if (!Array.isArray(credits) || credits.length === 0) {
    throw new Error('credits: la lista está vacía o no es un array');
  }

  const seen = new Set();
  for (const credit of credits) {
    for (const field of FIELDS) {
      if (typeof credit[field] !== 'string' || credit[field].trim() === '') {
        throw new Error(
          `credits[${credit.nombre ?? '?'}]: falta el campo "${field}"`,
        );
      }
    }
    if (seen.has(credit.nombre)) {
      throw new Error(`credits: nombre duplicado "${credit.nombre}"`);
    }
    seen.add(credit.nombre);

    if (!ALLOWED_LICENSES.includes(credit.licencia)) {
      throw new Error(
        `credits[${credit.nombre}]: licencia no permitida "${credit.licencia}" ` +
          `(solo ${ALLOWED_LICENSES.join(' y ')} — la atribución obligatoria ` +
          'está vetada por la regla de oro del proyecto)',
      );
    }
    if (!credit.fuente.startsWith('https://')) {
      throw new Error(
        `credits[${credit.nombre}]: la fuente debe ser https:// ("${credit.fuente}")`,
      );
    }
  }

  return true;
}
