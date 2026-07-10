import Game from './Game/Game.class';
import ResourceLoader from './Game/Utils/ResourceLoader.class';
import ASSETS from './Config/assets.js';
import CharacterSelectUI from './Game/UI/CharacterSelectUI.class';
import CreditsUI from './Game/UI/CreditsUI.class';
import { validateAvatars } from './Game/Logic/contentValidation.js';
import { loadAvatarId, saveAvatarId } from './Game/Utils/sessionState.js';
import AVATARS from './content/avatars.json';

const urlParams = new URLSearchParams(window.location.search);
const isDebugMode =
  typeof window !== 'undefined' && urlParams.get('mode') === 'debug';
const environmentMode = urlParams.get('env') || 'game'; // 'game' or 'dev'

const progressBar = document.getElementById('bar');
const progress = document.getElementById('progress');

// Créditos y licencias: disponible desde el primer frame (pantalla de
// inicio) y siempre vía el panel de ajustes. Valida credits.json al cargar.
new CreditsUI();

const resources = new ResourceLoader(ASSETS);

resources.on('progress', ({ id, itemsLoaded, itemsTotal, percent }) => {
  progressBar.style.width = `${percent.toFixed(1)}%`;
  if (isDebugMode) {
    console.log(
      `Loaded asset: "${id}" (${itemsLoaded}/${itemsTotal} — ${percent.toFixed(
        1,
      )}%)`,
    );
  }
});

resources.on('error', ({ id, url, itemsLoaded, itemsTotal }) => {
  console.error(
    `❌ Failed to load item named "${id}" at "${url}" (${itemsLoaded}/${itemsTotal} so far)`,
  );
});

resources.on('loaded', async () => {
  if (isDebugMode) {
    if (Object.keys(resources.items).length) {
      console.log('✅ All assets are loaded. Initializing game…!');
    } else {
      console.log('☑️ No asset to load. Initializing game…!');
    }
  }

  // Hide progress bar
  progressBar.style.display = 'none';
  progress.style.display = 'none';

  // Show environment indicator
  const envIndicator = document.getElementById('env-indicator');
  if (environmentMode === 'dev') {
    envIndicator.textContent = '</> DEV ENVIRONMENT';
    envIndicator.style.display = 'block';
    console.log('💡 Tip: Remove ?env=dev from URL to switch to game mode');
  }

  // Selección de avatar antes de crear el juego (el dev env no la necesita).
  // Persistido en sessionStorage: un F5 no obliga a re-elegir. El click en
  // la card es la interacción que desbloquea el AudioContext.
  let avatarId = null;
  if (environmentMode !== 'dev') {
    validateAvatars(AVATARS);
    const stored = loadAvatarId();
    avatarId = AVATARS.some((a) => a.id === stored) ? stored : null;
    if (!avatarId) {
      avatarId = await new CharacterSelectUI(AVATARS).choose();
      saveAvatarId(avatarId);
    }
  }

  // Initialize game but don't start audio yet
  const game = new Game(
    document.getElementById('three'),
    resources,
    isDebugMode,
    environmentMode,
    avatarId,
  );

  // Confirmación sonora del avatar: suena al nacer el juego porque el
  // click en la card ocurre ANTES de que exista el AudioManager (ese
  // mismo click desbloqueó el AudioContext).
  if (environmentMode !== 'dev') {
    game.sounds?.play('avatarSelect');
  }

  // Handle start button click
  const audioButton = document.getElementById('settings-btn');

  audioButton.addEventListener('click', () => {
    // Start audio after user interaction
    game.audioManager.startBGM();
  });
});
