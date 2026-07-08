/**
 * Persistencia ligera en sessionStorage (sobrevive a F5, muere al cerrar la
 * pestaña): el avatar elegido y los jefes derrotados. El respawn NO recarga
 * la página, pero esto protege el progreso ante una recarga manual.
 */

const AVATAR_KEY = 'bia.avatarId';
const DEFEATED_KEY = 'bia.defeated';

export function loadAvatarId() {
  return sessionStorage.getItem(AVATAR_KEY);
}

export function saveAvatarId(id) {
  sessionStorage.setItem(AVATAR_KEY, id);
}

export function loadDefeated() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(DEFEATED_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function saveDefeated(defeatedIds) {
  sessionStorage.setItem(DEFEATED_KEY, JSON.stringify(defeatedIds));
}
