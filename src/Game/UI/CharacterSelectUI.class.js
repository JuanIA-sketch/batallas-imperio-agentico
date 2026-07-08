/**
 * Pantalla de selección de avatar: pinta una card por avatar (miniatura CC0
 * del pack KayKit + nombre) sobre el overlay #start-overlay y resuelve con
 * el id elegido. El click de selección es además la primera interacción de
 * usuario, lo que desbloquea el AudioContext del navegador.
 */
export default class CharacterSelectUI {
  constructor(avatars) {
    this.avatars = avatars;
    this.overlay = document.getElementById('start-overlay');
    this.cardsContainer = document.getElementById('avatar-cards');
  }

  /** @returns {Promise<string>} id del avatar elegido */
  choose() {
    return new Promise((resolve) => {
      for (const avatar of this.avatars) {
        const card = document.createElement('div');
        card.className = 'avatar-card';
        card.innerHTML = `
          <img src="${avatar.thumbnail}" alt="${avatar.nombre}" />
          <div class="avatar-name">${avatar.nombre}</div>
        `;
        card.addEventListener('click', () => {
          this.hide();
          resolve(avatar.id);
        });
        this.cardsContainer.appendChild(card);
      }
      this.overlay.classList.add('visible');
    });
  }

  hide() {
    this.overlay.classList.remove('visible');
  }
}
