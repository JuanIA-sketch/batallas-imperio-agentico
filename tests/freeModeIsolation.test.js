import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * Test de ARQUITECTURA (mini-plan del Modo Batalla Libre): el modo arcade
 * vive aislado del sistema de progreso educativo. Si alguien conecta la
 * Batalla Libre con vidas globales, jefes derrotados o persistencia,
 * esta suite se pone roja — la regla la vigila el código, no la disciplina.
 *
 * Cobertura (refuerzo pedido por Charly): no solo los imports directos de
 * los ficheros del modo libre, también los imports de PRIMER NIVEL de todo
 * lo que ellos importan dentro del proyecto. Por eso FreeBattleSystem no
 * importa Game.class (que carga sessionState): recibe `game` inyectado.
 */

const ROOT = resolve(__dirname, '..');

// Todo fichero nuevo del modo libre se registra aquí para quedar vigilado
const FREE_MODE_FILES = [
  'src/Game/Logic/freeBattle.js',
  'src/Game/Battle/FreeBattleSystem.class.js',
  'src/Game/UI/FreeBattleUI.class.js',
];

// Módulos del sistema de progreso: prohibidos en el modo libre (y viceversa)
const PROGRESS_FILES = [
  'src/Game/Logic/gameProgress.js',
  'src/Game/Logic/battleMachine.js',
  'src/Game/Utils/sessionState.js',
];
const FORBIDDEN_NAMES = ['gameProgress', 'battleMachine', 'sessionState'];
const FREE_MODE_NAMES = ['freeBattle', 'FreeBattleSystem', 'FreeBattleUI'];

/** Extrae los especificadores de import de un fichero fuente. */
function importSpecifiers(absPath) {
  const source = readFileSync(absPath, 'utf8');
  const specifiers = [];
  const pattern = /import\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

/** Resuelve un import relativo a una ruta absoluta de fichero del proyecto. */
function resolveRelative(fromAbsPath, specifier) {
  let target = resolve(dirname(fromAbsPath), specifier);
  if (!existsSync(target)) {
    if (existsSync(`${target}.js`)) return `${target}.js`;
    return null; // p. ej. paquetes de node_modules resueltos por Vite
  }
  return target;
}

describe('aislamiento del Modo Batalla Libre', () => {
  it.each(FREE_MODE_FILES)('%s existe', (file) => {
    expect(existsSync(resolve(ROOT, file))).toBe(true);
  });

  it.each(FREE_MODE_FILES)(
    '%s no importa módulos de progreso (directo)',
    (file) => {
      const absPath = resolve(ROOT, file);
      if (!existsSync(absPath)) return; // ya falla el test de existencia
      for (const spec of importSpecifiers(absPath)) {
        for (const forbidden of FORBIDDEN_NAMES) {
          expect(spec, `${file} importa ${spec}`).not.toContain(forbidden);
        }
      }
    },
  );

  it.each(FREE_MODE_FILES)(
    '%s no importa módulos de progreso ni por transición (primer nivel)',
    (file) => {
      const absPath = resolve(ROOT, file);
      if (!existsSync(absPath)) return;
      for (const spec of importSpecifiers(absPath)) {
        if (!spec.startsWith('.')) continue; // solo ficheros del proyecto
        const dep = resolveRelative(absPath, spec);
        if (!dep || !dep.endsWith('.js')) continue; // json no importa nada
        for (const depSpec of importSpecifiers(dep)) {
          for (const forbidden of FORBIDDEN_NAMES) {
            expect(
              depSpec,
              `${file} → ${spec} importa ${depSpec}`,
            ).not.toContain(forbidden);
          }
        }
      }
    },
  );

  it.each(PROGRESS_FILES)(
    'sentido inverso: %s no importa nada del modo libre',
    (file) => {
      for (const spec of importSpecifiers(resolve(ROOT, file))) {
        for (const freeName of FREE_MODE_NAMES) {
          expect(spec, `${file} importa ${spec}`).not.toContain(freeName);
        }
      }
    },
  );
});
