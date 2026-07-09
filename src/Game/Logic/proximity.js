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
 * Sensor de encuentro como aviso de proximidad: dispara 'enter' UNA vez al
 * entrar en triggerRadius y 'exit' UNA vez al alejarse más de rearmRadius
 * (> triggerRadius, histéresis: el aviso no parpadea al bordear el radio),
 * al quedarse sin jefe en rango, o al cambiar de jefe. `currentBossId` es el
 * jefe con aviso activo (null si no hay ninguno).
 */
export class EncounterSensor {
  constructor({ triggerRadius = 2.5, rearmRadius = 4 } = {}) {
    this.triggerRadius = triggerRadius;
    this.rearmRadius = rearmRadius;
    this.currentBossId = null;
  }

  /**
   * Desarma el sensor sin emitir nada. Para el fin de una batalla: el
   * sensor estuvo suspendido (sin updates) y nunca emitió 'exit'; si el
   * jugador sigue junto al jefe, sin rearm no habría transición 'enter'
   * posible y el aviso no volvería a aparecer jamás.
   */
  rearm() {
    this.currentBossId = null;
  }

  /**
   * @param {{id: string, distance: number} | null} nearest
   * @returns {'enter' | 'exit' | null}
   */
  update(nearest) {
    // Sin aviso activo: solo puede pasar a 'enter'
    if (this.currentBossId === null) {
      if (nearest && nearest.distance <= this.triggerRadius) {
        this.currentBossId = nearest.id;
        return 'enter';
      }
      return null;
    }

    // Aviso activo: puede mantenerse, cambiar de jefe, o salir
    if (!nearest) {
      this.currentBossId = null;
      return 'exit';
    }

    if (nearest.id === this.currentBossId) {
      if (nearest.distance > this.rearmRadius) {
        this.currentBossId = null;
        return 'exit';
      }
      return null;
    }

    // Cambió el jefe más cercano
    if (nearest.distance <= this.triggerRadius) {
      this.currentBossId = nearest.id;
      return 'enter'; // el aviso cambia directo al nuevo jefe
    }
    this.currentBossId = null;
    return 'exit';
  }
}
