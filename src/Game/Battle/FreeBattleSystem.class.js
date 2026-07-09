import FreeBattleUI from '../UI/FreeBattleUI.class';
import {
  createFreeBattle,
  beginFreeBattle,
  openQteWindow,
  pressQte,
  timeoutQte,
  advanceFreeBattle,
  qteTelegraphDelay,
  QTE_WINDOW_MS,
} from '../Logic/freeBattle.js';

// Clips de combate (mismos nombres neutrales que la batalla educativa; se
// duplican aquí porque importar BattleSystem arrastraría gameProgress).
const CLIPS = {
  attack: {
    name: 'Unarmed_Melee_Attack_Punch_A',
    fallbackName: '1H_Melee_Attack_Slice_Diagonal',
  },
  hit: { name: 'Hit_A', fallbackName: 'Hit_B' },
  taunt: { name: 'Taunt', fallbackName: 'Cheer' },
  bossDeath: { name: 'Death_C_Skeletons', fallbackName: 'Death_A' },
  // El jefe arcade NUNCA muere de verdad: se levanta y sigue custodiando
  bossAwaken: {
    name: 'Skeletons_Awaken_Standing',
    fallbackName: 'Skeletons_Awaken_Floor',
  },
  playerKnockdown: { name: 'Death_A', fallbackName: 'Death_B' },
};

const RESOLVE_BEAT_MS = 900; // pausa para que el golpe se lea en pantalla
const BOSS_DOWN_POSE_MS = 700; // el jefe queda tendido un instante antes de alzarse
const OUTCOME_MS = 2600; // lectura del mensaje final antes de cerrar

/**
 * Orquestador del Modo Batalla Libre: duelo arcade de QTE contra cualquier
 * jefe, SIN tocar el progreso educativo. Conecta el reducer puro
 * (freeBattle) con FreeBattleUI, las animaciones de Player/BossNPC y los
 * efectos de cámara. Se dispara desde World al pulsar F sobre el aviso.
 *
 * AISLAMIENTO (mini-plan, vigilado por tests/freeModeIsolation): aquí no
 * entran gameProgress, battleMachine ni sessionState — ni siquiera
 * Game.class (que carga sessionState): `game` llega inyectado desde World.
 * Jamás se llama a defeatBoss/saveDefeated/loseLife.
 */
export default class FreeBattleSystem {
  constructor({ world }) {
    this.world = world;
    this.game = world.game;
    this.ui = new FreeBattleUI();
    this.state = null;
    this.npc = null;
    this.telegraphTimer = null;
    this.windowTimer = null;
    this._onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      this.handlePress();
    };
  }

  start(bossData, npc) {
    if (this.game.battleActive) return;
    this.game.battleActive = true; // congela movimiento y encuentros
    this.npc = npc;

    const player = this.world.player;
    player.setAnimationState('idle');
    player.faceTowards(npc.model.position.x, npc.model.position.z);
    npc.faceTowards(player.player.position.x, player.player.position.z);

    this.state = createFreeBattle(bossData);
    this.ui.open(bossData, this.state);
    window.addEventListener('keydown', this._onKeyDown);

    npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
      onFinish: () => {
        if (!this.state) return; // por si algo cerró la batalla entre medias
        this.state = beginFreeBattle(this.state);
        this.scheduleTelegraph();
      },
    });
  }

  /** Aviso "prepárate": tras una espera aleatoria se abre la ventana. */
  scheduleTelegraph() {
    this.ui.showTelegraph(this.state);
    this.telegraphTimer = setTimeout(
      () => this.openWindow(),
      qteTelegraphDelay(Math.random),
    );
  }

  openWindow() {
    this.state = openQteWindow(this.state);
    this.ui.showWindow();
    this.windowTimer = setTimeout(() => this.handleTimeout(), QTE_WINDOW_MS);
  }

  handlePress() {
    if (!this.state) return;
    const prev = this.state;
    this.state = pressQte(prev);
    if (this.state === prev) return; // fuera de fase: el reducer lo ignora
    this.clearTimers();
    this.resolveRound();
  }

  handleTimeout() {
    const prev = this.state;
    this.state = timeoutQte(prev);
    if (this.state === prev) return;
    this.resolveRound();
  }

  resolveRound() {
    const { result } = this.state.lastRound;
    const player = this.world.player;
    const camera = this.game.camera;

    if (result === 'hit') {
      player.playBattleClip(CLIPS.attack.name, {
        fallbackName: CLIPS.attack.fallbackName,
      });
      this.npc.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      const fatal = this.state.bossHp <= 0;
      camera.punchZoom(fatal ? 0.82 : 0.92, fatal ? 0.45 : 0.25);
      camera.shake(fatal ? 0.14 : 0.07, fatal ? 0.4 : 0.22);
    } else {
      // early o late: el jefe te golpea (aguante arcade, no vidas globales)
      this.npc.playBattleClip(CLIPS.attack.name, {
        fallbackName: CLIPS.attack.fallbackName,
      });
      player.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      camera.shake(0.18, 0.35);
    }

    this.ui.showResult(this.state);
    setTimeout(() => this.advanceRound(), RESOLVE_BEAT_MS);
  }

  advanceRound() {
    if (!this.state) return;
    this.state = advanceFreeBattle(this.state);
    switch (this.state.phase) {
      case 'telegraph':
        this.scheduleTelegraph();
        break;
      case 'bossDown':
        this.onBossDown();
        break;
      case 'playerDown':
        this.onPlayerDown();
        break;
    }
  }

  /** El jefe "cae"… y se levanta: en arcade nadie queda derrotado. */
  onBossDown() {
    this.ui.showOutcome(this.state);
    this.game.camera.punchZoom(0.7, 0.8);
    this.npc.playBattleClip(CLIPS.bossDeath.name, {
      fallbackName: CLIPS.bossDeath.fallbackName,
      returnToIdle: false,
      onFinish: () => {
        setTimeout(() => {
          this.npc.playBattleClip(CLIPS.bossAwaken.name, {
            fallbackName: CLIPS.bossAwaken.fallbackName,
            onFinish: () => this.endBattle(),
          });
        }, BOSS_DOWN_POSE_MS);
      },
    });
  }

  /** El jugador cae… sin perder vidas globales: se reincorpora y listo. */
  onPlayerDown() {
    this.ui.showOutcome(this.state);
    this.npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
    });
    this.world.player.playBattleClip(CLIPS.playerKnockdown.name, {
      fallbackName: CLIPS.playerKnockdown.fallbackName,
    });
    setTimeout(() => this.endBattle(), OUTCOME_MS);
  }

  clearTimers() {
    clearTimeout(this.telegraphTimer);
    clearTimeout(this.windowTimer);
    this.telegraphTimer = null;
    this.windowTimer = null;
  }

  endBattle() {
    this.clearTimers();
    window.removeEventListener('keydown', this._onKeyDown);
    this.ui.close();
    this.game.battleActive = false;
    this.state = null;
    this.npc = null;
  }
}
