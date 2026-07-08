/**
 * Proximidad y disparo de encuentros — lógica pura, sin Three.js.
 */

export function distanceXZ(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Jefe más cercano al jugador dentro de `range`, excluyendo ids indicados
 * (p. ej. jefes ya derrotados). Devuelve { id, distance } o null.
 *
 * `scaleById` (opcional): escala visual por jefe. Un jefe con escala s entra
 * en rango a `range·s` y su `distance` devuelta viene normalizada (cruda/s),
 * así los umbrales del EncounterSensor valen para todos los tamaños.
 */
export function findNearestBossInRange(
  playerPos,
  bossPositions,
  range,
  excludeIds = [],
  scaleById = {},
) {
  let nearest = null;
  for (const [id, pos] of Object.entries(bossPositions)) {
    if (excludeIds.includes(id)) continue;
    const scale = scaleById[id] ?? 1;
    const distance = distanceXZ(playerPos, pos) / scale;
    if (distance <= range && (!nearest || distance < nearest.distance)) {
      nearest = { id, distance };
    }
  }
  return nearest;
}

/**
 * Mundo abierto: todos los jefes están disponibles salvo los derrotados.
 */
export function availableBosses(bosses, defeatedIds = []) {
  return bosses.filter((b) => !defeatedIds.includes(b.id));
}

/**
 * Sensor de encuentro con histéresis: dispara 'enter' UNA vez al entrar en
 * triggerRadius y no vuelve a disparar hasta que el jugador salga de
 * rearmRadius (> triggerRadius), se aleje de todos los jefes, o el jefe más
 * cercano cambie. Evita el spam de encuentros al bordear el radio.
 */
export class EncounterSensor {
  constructor({ triggerRadius = 2.5, rearmRadius = 4 } = {}) {
    this.triggerRadius = triggerRadius;
    this.rearmRadius = rearmRadius;
    this.armed = true;
    this.currentBossId = null;
  }

  /**
   * @param {{id: string, distance: number} | null} nearest
   * @returns {'enter' | null}
   */
  update(nearest) {
    if (!nearest) {
      this.armed = true;
      return null;
    }

    if (nearest.id !== this.currentBossId) {
      this.armed = true;
    }

    if (this.armed && nearest.distance <= this.triggerRadius) {
      this.armed = false;
      this.currentBossId = nearest.id;
      return 'enter';
    }

    if (!this.armed && nearest.distance > this.rearmRadius) {
      this.armed = true;
    }

    return null;
  }
}
