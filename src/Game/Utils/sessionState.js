/**
 * Persistencia ligera en sessionStorage (sobrevive a F5, muere al cerrar la
 * pestaña): SOLO el avatar elegido. Los jefes derrotados ya no viven aquí —
 * pasaron al progreso local persistente (Utils/progressStore.js sobre
 * localStorage), que sobrevive a cerrar el navegador.
 */

const AVATAR_KEY = 'bia.avatarId';

export function loadAvatarId() {
  return sessionStorage.getItem(AVATAR_KEY);
}

export function saveAvatarId(id) {
  sessionStorage.setItem(AVATAR_KEY, id);
}
