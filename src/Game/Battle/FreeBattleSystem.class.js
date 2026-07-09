import * as THREE from 'three';
import FreeBattleUI from '../UI/FreeBattleUI.class';
import {
  createFreeBattle,
  beginFreeBattle,
  startTelegraph,
  resolveTelegraph,
  closeOpening,
  playerAttack,
  distanceXZ,
  isInsideZone,
  bossRecoveryDelay,
  chaseStep,
  pushBack,
  KNOCKBACK_DISTANCE,
  DANGER_RADIUS,
  TELEGRAPH_DELAY_MS,
  OPENING_MS,
  BOSS_CHASE_SPEED,
  CHASE_STOP_RANGE,
  TELEGRAPH_RANGE,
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

const BOSS_DOWN_POSE_MS = 700; // el jefe queda tendido un instante antes de alzarse
const OUTCOME_MS = 2600; // lectura del mensaje final antes de cerrar

// Colores del círculo de peligro: amenaza (telegraph) y apertura (castigo)
const ZONE_DANGER_COLOR = 0xff3030;
const ZONE_OPENING_COLOR = 0x46e07a;

/**
 * Orquestador del Modo Batalla Libre v2: duelo de movimiento + esquiva +
 * contraataque contra cualquier jefe, SIN tocar el progreso educativo.
 * Conecta el reducer puro (freeBattle) con FreeBattleUI, el círculo de
 * peligro en el suelo, las animaciones y la cámara. El jugador se mueve
 * con normalidad (game.freeBattleActive) y ataca con ESPACIO; los timers
 * (recuperación → telegraph → resolución por posición → apertura) viven
 * aquí, la semántica en el reducer.
 *
 * AISLAMIENTO (mini-plan, vigilado por tests/freeModeIsolation): aquí no
 * entran gameProgress, battleMachine ni sessionState — ni siquiera
 * Game.class (que carga sessionState): `game` llega inyectado desde World.
 * Jamás se llama a defeatBoss/saveDefeated/loseLife.
 */
export default class FreeBattleSystem {
  constructor({ world, ui = null }) {
    this.world = world;
    this.game = world.game;
    // ui inyectable: el test de ciclo de vida corre headless (sin DOM)
    this.ui = ui ?? new FreeBattleUI();
    this.state = null;
    this.npc = null;
    this.zone = null;
    this.recoveryTimer = null;
    this.telegraphTimer = null;
    this.openingTimer = null;
    this.endTimer = null;
    this._onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      this.handleAttack();
    };
  }

  start(bossData, npc) {
    if (this.game.battleActive) return;
    this.game.battleActive = true; // congela encuentros (no el movimiento…)
    this.game.freeBattleActive = true; // …porque este flag lo mantiene vivo
    this.npc = npc;
    // Puesto de guardia: la persecución lo mueve, al terminar vuelve aquí
    // (las distancias de encuentro usan las posiciones originales).
    this.homePos = { x: npc.model.position.x, z: npc.model.position.z };
    this.readyToStrike = false;

    const player = this.world.player;
    player.faceTowards(npc.model.position.x, npc.model.position.z);
    npc.faceTowards(player.player.position.x, player.player.position.z);

    this.state = createFreeBattle(bossData);
    this.ui.open(bossData, this.state);
    this.setZone(npc);
    window.addEventListener('keydown', this._onKeyDown);

    npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
      onFinish: () => {
        if (!this.state) return; // por si algo cerró la batalla entre medias
        this.state = beginFreeBattle(this.state);
        this.ui.showRecover();
        this.scheduleBossAttack();
      },
    });
  }

  /** Círculo de peligro en el suelo, centrado en el jefe (patrón único v1;
   *  conos/embestidas/patrones múltiples: iteración futura). */
  setZone(npc) {
    const geometry = new THREE.CircleGeometry(DANGER_RADIUS, 48);
    const material = new THREE.MeshBasicMaterial({
      color: ZONE_DANGER_COLOR,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.zone = new THREE.Mesh(geometry, material);
    this.zone.rotation.x = -Math.PI / 2;
    // El radio efectivo escala con el jefe: los grandes pegan más lejos
    this.zone.scale.setScalar(npc.scaleFactor);
    this.zone.position.set(npc.model.position.x, 0.03, npc.model.position.z);
    this.zone.visible = false;
    this.game.scene.add(this.zone);
  }

  /**
   * El jefe se recupera un tiempo aleatorio; al cumplirse queda LISTO para
   * atacar, pero el telegraph no se enciende hasta que la persecución lo
   * planta a TELEGRAPH_RANGE del jugador (lo decide update(), cada frame).
   */
  scheduleBossAttack() {
    this.readyToStrike = false;
    this.recoveryTimer = setTimeout(() => {
      this.readyToStrike = true;
    }, bossRecoveryDelay(Math.random));
  }

  igniteTelegraph() {
    const prev = this.state;
    this.state = startTelegraph(prev);
    if (this.state === prev) return;
    this.zone.material.color.setHex(ZONE_DANGER_COLOR);
    this.zone.visible = true;
    this.ui.showTelegraph();
    this.telegraphTimer = setTimeout(
      () => this.resolveBossStrike(),
      TELEGRAPH_DELAY_MS,
    );
  }

  /** Vence el delay: la posición del jugador decide (dentro/fuera). */
  resolveBossStrike() {
    if (!this.state) return;
    const player = this.world.player;
    const inDanger = isInsideZone(
      player.player.position,
      this.npc.model.position,
      DANGER_RADIUS * this.npc.scaleFactor,
    );

    const prev = this.state;
    this.state = resolveTelegraph(prev, inDanger);
    if (this.state === prev) return;

    this.npc.playBattleClip(CLIPS.attack.name, {
      fallbackName: CLIPS.attack.fallbackName,
    });

    if (inDanger) {
      this.zone.visible = false;
      player.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      this.game.camera.shake(0.18, 0.35);
      this.ui.showEvent(this.state);
      if (this.state.phase === 'playerDown') {
        this.onPlayerDown();
      } else {
        this.scheduleBossAttack();
      }
    } else {
      // Esquiva: el círculo se vuelve verde — ventana de castigo abierta
      this.zone.material.color.setHex(ZONE_OPENING_COLOR);
      this.ui.showOpening();
      this.openingTimer = setTimeout(() => this.expireOpening(), OPENING_MS);
    }
  }

  /** La apertura caduca sin castigo: el jefe se recompone. */
  expireOpening() {
    const prev = this.state;
    this.state = closeOpening(prev);
    if (this.state === prev) return;
    this.zone.visible = false;
    this.ui.showRecover();
    this.scheduleBossAttack();
  }

  /** ESPACIO: ataque libre — el reducer aplica rango y cooldown. */
  handleAttack() {
    if (!this.state) return;
    const player = this.world.player;
    const prev = this.state;
    this.state = playerAttack(prev, {
      nowMs: performance.now(),
      // Distancia normalizada por la escala del jefe (como el sensor de
      // encuentros): a un Warrior de 1.8 se le alcanza desde más lejos.
      distance:
        distanceXZ(player.player.position, this.npc.model.position) /
        this.npc.scaleFactor,
    });
    if (this.state === prev) return; // fuera de rango o en cooldown

    const { damage } = this.state.lastEvent;
    const consumedOpening = prev.bossPhase === 'opening';
    player.faceTowards(this.npc.model.position.x, this.npc.model.position.z);
    player.playBattleClip(CLIPS.attack.name, {
      fallbackName: CLIPS.attack.fallbackName,
    });
    // Impacto que se lee: flinch + retroceso físico del jefe (el círculo
    // lo sigue vía update); shake/punchZoom rematan abajo.
    this.npc.playBattleClip(CLIPS.hit.name, {
      fallbackName: CLIPS.hit.fallbackName,
    });
    const pushed = pushBack(
      this.npc.model.position,
      player.player.position,
      KNOCKBACK_DISTANCE * this.npc.scaleFactor,
    );
    this.npc.model.position.x = pushed.x;
    this.npc.model.position.z = pushed.z;
    const fatal = this.state.phase === 'bossDown';
    const strong = fatal || damage > 1;
    this.game.camera.punchZoom(strong ? 0.82 : 0.92, strong ? 0.45 : 0.25);
    this.game.camera.shake(strong ? 0.14 : 0.07, strong ? 0.4 : 0.22);
    this.ui.showEvent(this.state);

    if (fatal) {
      this.clearTimers();
      this.zone.visible = false;
      this.onBossDown();
      return;
    }
    if (consumedOpening) {
      // El castigo cierra la apertura: se reanuda el ciclo del jefe
      clearTimeout(this.openingTimer);
      this.zone.visible = false;
      this.scheduleBossAttack();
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
        this.endTimer = setTimeout(() => {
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
    this.clearTimers();
    this.zone.visible = false;
    this.ui.showOutcome(this.state);
    this.npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
    });
    this.world.player.playBattleClip(CLIPS.playerKnockdown.name, {
      fallbackName: CLIPS.playerKnockdown.fallbackName,
    });
    this.endTimer = setTimeout(() => this.endBattle(), OUTCOME_MS);
  }

  /**
   * Cada frame (desde World): el jefe encara al jugador, lo PERSIGUE
   * mientras se recupera (la amenaza la impone él, no el jugador), el
   * círculo lo acompaña, y con la presa a tiro enciende el telegraph.
   */
  update() {
    if (!this.state || !this.npc) return;
    if (this.state.phase !== 'combat') return;
    const npc = this.npc;
    const playerPos = this.world.player.player.position;
    npc.faceTowards(playerPos.x, playerPos.z);

    const scale = npc.scaleFactor;
    if (this.state.bossPhase === 'recover') {
      const next = chaseStep(npc.model.position, playerPos, {
        speed: BOSS_CHASE_SPEED,
        dt: this.game.time.delta,
        stopDistance: CHASE_STOP_RANGE * scale,
      });
      const moving =
        next.x !== npc.model.position.x || next.z !== npc.model.position.z;
      npc.model.position.x = next.x;
      npc.model.position.z = next.z;
      npc.setMoving(moving);

      const normalized =
        distanceXZ(npc.model.position, playerPos) / scale;
      if (this.readyToStrike && normalized <= TELEGRAPH_RANGE) {
        this.readyToStrike = false;
        npc.setMoving(false);
        this.igniteTelegraph();
      }
    } else {
      npc.setMoving(false); // telegrafiando o abierto: plantado
    }

    // El círculo de peligro viaja con el jefe (persecución y knockback)
    this.zone.position.set(npc.model.position.x, 0.03, npc.model.position.z);
  }

  clearTimers() {
    clearTimeout(this.recoveryTimer);
    clearTimeout(this.telegraphTimer);
    clearTimeout(this.openingTimer);
    clearTimeout(this.endTimer);
  }

  endBattle() {
    this.clearTimers();
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.npc && this.homePos) {
      // El guardián vuelve a su puesto (coherente con bossPlacement y el
      // sensor de encuentros; el esqueleto "recomponiéndose" lo justifica)
      this.npc.setMoving(false);
      this.npc.model.position.x = this.homePos.x;
      this.npc.model.position.z = this.homePos.z;
    }
    if (this.zone) {
      this.game.scene.remove(this.zone);
      this.zone.geometry.dispose();
      this.zone.material.dispose();
      this.zone = null;
    }
    this.ui.close();
    this.game.battleActive = false;
    this.game.freeBattleActive = false;
    this.state = null;
    this.npc = null;
  }
}
