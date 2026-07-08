export default class KeyboardControls {
  constructor(audioManager) {
    this.audioManager = audioManager;
    this.keys = {};
    
    this.init();
  }

  init() {
    // Track key states
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  isKeyPressed(key) {
    return this.keys[key.toLowerCase()] || false;
  }

  destroy() {
    // Clean up event listeners if needed
  }
}
