import * as THREE from 'three';
import FreeBattleUI from '../UI/FreeBattleUI.class';
import {
  createFreeSession,
  sessionTakeHit,
  registerAttack,
  createDuel,
  duelStartTelegraph,
  duelResolveTelegraph,
  duelCloseOpening,
  duelReceiveAttack,
  pickAttackTarget,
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
  AGGRO_RANGE,
  LEASH_RANGE,
  POST_KO_COOLDOWN_MS,
  canReaggro,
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
 * Orquestador del Modo Batalla Libre v3 — AGRO MÚLTIPLE: una SESIÓN
 * (aguante + cooldown del jugador) y un Map de DUELOS independientes, cada
 * jefe con su ciclo (recover con persecución → telegraph → resolución por
 * posición → opening), su círculo de peligro y sus timers. El agro se suma
 * por proximidad automática (AGGRO_RANGE, sin F extra ni tope) y se libera
 * por KO arcade individual (Death → Awaken → vuelta a su puesto) o por
 * leash individual (LEASH_RANGE, HP restaurado — autocontenido). El caos
 * de acumular perseguidores es el punto central de la mecánica.
 *
 * AISLAMIENTO (mini-plan, vigilado por tests/freeModeIsolation): aquí no
 * entran gameProgress, battleMachine ni sessionState — ni siquiera
 * Game.class (que carga sessionState): `game` llega inyectado desde World.
 * Jamás se llama a defeatBoss/saveDefeated/loseLife, con 1 o con 10 jefes.
 */
export default class FreeBattleSystem {
  constructor({
    world,
    ui = null,
    endScreen = null,
    terrainHeight = null,
    onTrainingKO = null,
  }) {
    this.world = world;
    this.game = world.game;
    // Registro de KOs de ENTRENAMIENTO, inyectado desde World como los
    // demás colaboradores: este fichero ni siquiera conoce la persistencia
    // (el aislamiento educativo/arcade llega hasta el guardado local).
    this.onTrainingKO = onTrainingKO;
    // ui inyectable: el test de ciclo de vida corre headless (sin DOM)
    this.ui = ui ?? new FreeBattleUI();
    // Pantalla final COMPARTIDA con el modo educativo (EndScreenUI),
    // inyectada desde World — importar Hud arrastraría gameProgress.
    this.endScreen = endScreen;
    // Altura del terreno INYECTADA (Expansión del mundo): la persecución
    // puede salir de la meseta y el jefe debe pisar las colinas como el
    // jugador — chaseStep sigue siendo XZ puro, la Y se muestrea aquí.
    this.terrainHeight = terrainHeight ?? (() => 0);
    this.session = null;
    this.duels = new Map(); // bossId → { state, npc, zone, home, timers… }
    this.aggroBlockedUntil = new Map(); // bossId → fin de su calma post-KO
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

    this.session = createFreeSession();
    this.ui.open(this.session);
    window.addEventListener('keydown', this._onKeyDown);
    this.addDuel(bossData, npc);
  }

  /** Suma un jefe a la cacería (F inicial o agro automático por cercanía). */
  addDuel(bossData, npc) {
    const entry = {
      state: createDuel(bossData),
      npc,
      home: { x: npc.model.position.x, z: npc.model.position.z },
      zone: this.makeZone(npc),
      ready: false,
      recoveryTimer: null,
      telegraphTimer: null,
      openingTimer: null,
    };
    this.duels.set(bossData.id, entry);
    this.ui.addDuelRow(bossData, entry.state);

    // Crujido de huesos: un esqueleto más se suma a la cacería
    this.game.sounds?.play('aggro');
    // Provocación de entrada como sabor, sin bloquear su ciclo
    npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
    });
    this.scheduleBossAttack(entry);
  }

  /** Círculo de peligro propio de cada jefe (patrón único: círculo centrado;
   *  conos/embestidas/patrones múltiples: iteración futura). */
  makeZone(npc) {
    const geometry = new THREE.CircleGeometry(DANGER_RADIUS, 48);
    const material = new THREE.MeshBasicMaterial({
      color: ZONE_DANGER_COLOR,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const zone = new THREE.Mesh(geometry, material);
    zone.rotation.x = -Math.PI / 2;
    zone.scale.setScalar(npc.scaleFactor);
    zone.position.set(
      npc.model.position.x,
      this.terrainHeight(npc.model.position.x, npc.model.position.z) + 0.03,
      npc.model.position.z,
    );
    zone.visible = false;
    this.game.scene.add(zone);
    return zone;
  }

  /** Cooldown propio del jefe; al cumplirse queda LISTO y update() enciende
   *  su telegraph cuando su persecución lo planta a TELEGRAPH_RANGE. */
  scheduleBossAttack(entry) {
    entry.ready = false;
    entry.recoveryTimer = setTimeout(() => {
      entry.ready = true;
    }, bossRecoveryDelay(Math.random));
  }

  /**
   * Cada frame (desde World): agro automático por proximidad, y por duelo:
   * leash individual, persecución, círculo pegado al jefe y encendido del
   * telegraph con la presa a tiro.
   */
  update() {
    if (!this.session || this.session.phase !== 'combat') return;
    const playerPos = this.world.player.player.position;

    // Agro automático: cualquier jefe vivo en estado normal se suma al
    // acercarte — sin F extra y sin tope. El caos es la mecánica. Los
    // recién tumbados respetan su calma post-KO antes de re-engancharse.
    for (const npc of this.world.bosses) {
      if (this.duels.has(npc.data.id)) continue;
      if (
        !canReaggro(performance.now(), this.aggroBlockedUntil.get(npc.data.id))
      ) {
        continue;
      }
      const d = distanceXZ(playerPos, npc.model.position) / npc.scaleFactor;
      if (d <= AGGRO_RANGE) this.addDuel(npc.data, npc);
    }

    for (const entry of [...this.duels.values()]) {
      if (entry.state.bossPhase === 'down') continue; // su KO va por timers

      const npc = entry.npc;
      const scale = npc.scaleFactor;
      const normalized =
        distanceXZ(npc.model.position, playerPos) / scale;

      // Leash individual: te alejaste lo bastante de ESE jefe → se libera
      // (HP restaurado al descartar el duelo: batallas autocontenidas)
      if (normalized > LEASH_RANGE) {
        this.releaseDuel(entry);
        continue;
      }

      npc.faceTowards(playerPos.x, playerPos.z);

      if (entry.state.bossPhase === 'recover') {
        const next = chaseStep(npc.model.position, playerPos, {
          speed: BOSS_CHASE_SPEED,
          dt: this.game.time.delta,
          stopDistance: CHASE_STOP_RANGE * scale,
        });
        const moving =
          next.x !== npc.model.position.x || next.z !== npc.model.position.z;
        npc.model.position.x = next.x;
        npc.model.position.z = next.z;
        // El jefe pisa el relieve igual que el jugador (regresión: en las
        // colinas del anillo se quedaba a la altura de su puesto)
        npc.model.position.y = this.terrainHeight(next.x, next.z);
        npc.setMoving(moving);

        const dist = distanceXZ(npc.model.position, playerPos) / scale;
        if (entry.ready && dist <= TELEGRAPH_RANGE) {
          npc.setMoving(false);
          this.igniteTelegraph(entry);
        }
      } else {
        npc.setMoving(false); // telegrafiando o abierto: plantado
      }

      // El círculo de peligro viaja con su jefe (persecución y knockback)
      // y se asienta sobre el terreno: en ladera, clavado en y=0 quedaba
      // enterrado e ilegible.
      entry.zone.position.set(
        npc.model.position.x,
        this.terrainHeight(npc.model.position.x, npc.model.position.z) + 0.03,
        npc.model.position.z,
      );
    }

    // Todos liberados por leash: la cacería se disuelve sola (si ya hay
    // un cierre con mensaje en curso — endTimer — no se le adelanta)
    if (this.duels.size === 0 && !this.endTimer) this.endSession();
  }

  igniteTelegraph(entry) {
    const prev = entry.state;
    entry.state = duelStartTelegraph(prev);
    if (entry.state === prev) return;
    entry.ready = false;
    // Amenaza metálica corta = "muévete YA": refuerza la mecánica central
    this.game.sounds?.play('telegraph');
    entry.zone.material.color.setHex(ZONE_DANGER_COLOR);
    entry.zone.visible = true;
    this.ui.updateDuelRow(entry.state);
    this.ui.showTelegraph();
    entry.telegraphTimer = setTimeout(
      () => this.resolveBossStrike(entry),
      TELEGRAPH_DELAY_MS,
    );
  }

  /** Vence el delay de ESTE jefe: la posición del jugador decide. */
  resolveBossStrike(entry) {
    if (!this.session || !this.duels.has(entry.state.bossId)) return;
    const player = this.world.player;
    const inDanger = isInsideZone(
      player.player.position,
      entry.npc.model.position,
      DANGER_RADIUS * entry.npc.scaleFactor,
    );

    const prev = entry.state;
    entry.state = duelResolveTelegraph(prev, inDanger);
    if (entry.state === prev) return;

    entry.npc.playBattleClip(CLIPS.attack.name, {
      fallbackName: CLIPS.attack.fallbackName,
    });

    if (inDanger) {
      entry.zone.visible = false;
      this.game.sounds?.play('bossHit');
      this.session = sessionTakeHit(this.session);
      this.ui.updatePlayer(this.session);
      player.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      this.game.camera.shake(0.18, 0.35);
      this.ui.showEvent(entry.state);
      this.ui.updateDuelRow(entry.state);
      if (this.session.phase === 'playerDown') {
        this.onPlayerDown();
      } else {
        this.scheduleBossAttack(entry);
      }
    } else {
      // Esquiva: SU círculo se vuelve verde — ventana de castigo abierta
      entry.zone.material.color.setHex(ZONE_OPENING_COLOR);
      this.ui.showOpening();
      this.ui.updateDuelRow(entry.state);
      entry.openingTimer = setTimeout(
        () => this.expireOpening(entry),
        OPENING_MS,
      );
    }
  }

  /** La apertura de ESE jefe caduca sin castigo. */
  expireOpening(entry) {
    const prev = entry.state;
    entry.state = duelCloseOpening(prev);
    if (entry.state === prev) return;
    entry.zone.visible = false;
    this.ui.updateDuelRow(entry.state);
    this.ui.showRecover();
    this.scheduleBossAttack(entry);
  }

  /**
   * ESPACIO: swing único. El objetivo lo decide pickAttackTarget (regla de
   * Charly: opening en rango gana SIEMPRE); el cooldown, registerAttack.
   */
  handleAttack() {
    // Solo en combate: caído (playerDown) el Espacio no debe tocar nada
    if (!this.session || this.session.phase !== 'combat') return;
    const playerPos = this.world.player.player.position;

    const distancesById = {};
    for (const entry of this.duels.values()) {
      distancesById[entry.state.bossId] =
        distanceXZ(playerPos, entry.npc.model.position) /
        entry.npc.scaleFactor;
    }
    const targetId = pickAttackTarget(
      [...this.duels.values()].map((e) => e.state),
      distancesById,
    );
    if (!targetId) return; // nadie a tiro

    const afterSwing = registerAttack(this.session, performance.now());
    if (afterSwing === this.session) return; // cooldown pendiente
    this.session = afterSwing;
    // El swing SIEMPRE suena (corte de aire); el impacto se suma abajo
    this.game.sounds?.play('swing');

    const entry = this.duels.get(targetId);
    const prev = entry.state;
    entry.state = duelReceiveAttack(prev);
    const { damage } = entry.state.lastEvent;
    const consumedOpening = prev.bossPhase === 'opening';
    const npc = entry.npc;
    const player = this.world.player;

    player.faceTowards(npc.model.position.x, npc.model.position.z);
    player.playBattleClip(CLIPS.attack.name, {
      fallbackName: CLIPS.attack.fallbackName,
    });
    // Impacto que se lee: flinch + retroceso físico (su círculo lo sigue
    // vía update); shake/punchZoom rematan abajo.
    npc.playBattleClip(CLIPS.hit.name, {
      fallbackName: CLIPS.hit.fallbackName,
    });
    const pushed = pushBack(
      npc.model.position,
      playerPos,
      KNOCKBACK_DISTANCE * npc.scaleFactor,
    );
    npc.model.position.x = pushed.x;
    npc.model.position.z = pushed.z;

    const ko = entry.state.bossPhase === 'down';
    const strong = ko || damage > 1;
    this.game.sounds?.play(strong ? 'playerHitHeavy' : 'playerHit');
    this.game.camera.punchZoom(strong ? 0.82 : 0.92, strong ? 0.45 : 0.25);
    this.game.camera.shake(strong ? 0.14 : 0.07, strong ? 0.4 : 0.22);
    this.ui.showEvent(entry.state);
    this.ui.updateDuelRow(entry.state);

    if (ko) {
      this.onDuelKO(entry);
      return;
    }
    if (consumedOpening) {
      // El castigo cierra SU apertura: se reanuda el ciclo de ese jefe
      clearTimeout(entry.openingTimer);
      entry.zone.visible = false;
      this.scheduleBossAttack(entry);
    }
  }

  /**
   * KO arcade de UN jefe entre varios: cae, se levanta con Awaken y vuelve
   * a su puesto — los demás siguen persiguiendo sin interrupción.
   */
  onDuelKO(entry) {
    this.clearDuelTimers(entry);
    entry.zone.visible = false;
    // KO de entrenamiento contabilizado fuera (World lo persiste aparte
    // del progreso educativo — espacios separados, jamás se mezclan)
    this.onTrainingKO?.(entry.state.bossId);
    this.game.sounds?.play('bossKO'); // huesos secos contra el suelo
    this.game.camera.punchZoom(0.7, 0.8);
    entry.npc.playBattleClip(CLIPS.bossDeath.name, {
      fallbackName: CLIPS.bossDeath.fallbackName,
      returnToIdle: false,
      onFinish: () => {
        entry.koTimer = setTimeout(() => {
          this.game.sounds?.play('awaken'); // crujido: se está levantando
          entry.npc.playBattleClip(CLIPS.bossAwaken.name, {
            fallbackName: CLIPS.bossAwaken.fallbackName,
            onFinish: () => {
              // Calma post-KO: recién levantado no vuelve a engancharse
              this.aggroBlockedUntil.set(
                entry.state.bossId,
                performance.now() + POST_KO_COOLDOWN_MS,
              );
              this.releaseDuel(entry);
              if (this.duels.size === 0 && this.session) {
                // Jingle corto: llega tras el Awaken, lejos del impacto
                // del KO (~3s antes) — no se pisan (nota de Charly)
                this.game.sounds?.play('cleared');
                this.ui.showOutcome('cleared');
                this.endTimer = setTimeout(() => this.endSession(), OUTCOME_MS);
              }
            },
          });
        }, BOSS_DOWN_POSE_MS);
      },
    });
  }

  /**
   * El jugador cae… sin perder vidas globales: los jefes se burlan, el
   * jugador queda tendido y la pantalla de derrota (la misma del modo
   * educativo) ESPERA su botón — nada de cierres mudos.
   */
  onPlayerDown() {
    // CRÍTICO (regresión del playtest de Expansión): congelar el
    // movimiento YA. La pantalla de derrota cuelga del onFinish del clip
    // de caída, y three.js jamás dispara 'finished' en una acción
    // desvanecida por crossfade (fadeOut → enabled=false): si el jugador
    // seguía moviéndose al caer, Player.setAnimationState cancelaba el
    // clip y la pantalla no llegaba nunca. Con freeBattleActive=false
    // (y battleActive aún true) Player.update queda en su rama congelada:
    // el clip siempre termina. Además, caído no debes poder correr.
    this.game.freeBattleActive = false;
    for (const entry of this.duels.values()) {
      this.clearDuelTimers(entry);
      entry.zone.visible = false;
      entry.npc.playBattleClip(CLIPS.taunt.name, {
        fallbackName: CLIPS.taunt.fallbackName,
      });
    }
    this.ui.showOutcome('playerDown');
    this.world.player.playBattleClip(CLIPS.playerKnockdown.name, {
      fallbackName: CLIPS.playerKnockdown.fallbackName,
      returnToIdle: false, // tendido hasta que pulses el botón
      onFinish: () => {
        // Jingle de derrota CON la pantalla (el golpe sonó ~2s antes)
        this.game.sounds?.play('playerDown');
        this.endScreen?.show({
          title: '💫 Te han tumbado',
          message:
            'Los guardianes agotaron tu aguante… pero esto era entrenamiento: tus vidas siguen intactas y tu progreso no se toca. Se recomponen y vuelven a sus puestos.',
          buttonText: 'Levantarte y seguir',
          onAction: () => this.recoverFromKnockout(),
        });
      },
    });
  }

  /** Botón de la derrota: el jugador se levanta donde cayó, la cacería se
   *  disuelve (duelos liberados) y el control de movimiento vuelve. */
  recoverFromKnockout() {
    this.game.sounds?.play('uiClick');
    this.endScreen?.hide();
    this.world.player.resetToIdle();
    this.endSession();
  }

  /** Saca a un jefe de la cacería (KO o leash): vuelve a su puesto de
   *  guardia y su duelo se descarta — el HP no se recuerda. */
  releaseDuel(entry) {
    this.clearDuelTimers(entry);
    entry.npc.setMoving(false);
    entry.npc.model.position.x = entry.home.x;
    // La Y del puesto se recalcula del terreno (no se guarda): así vale
    // igual para puestos en meseta (0) que en ladera.
    entry.npc.model.position.y = this.terrainHeight(entry.home.x, entry.home.z);
    entry.npc.model.position.z = entry.home.z;
    this.disposeZone(entry);
    this.ui.removeDuelRow(entry.state.bossId);
    this.duels.delete(entry.state.bossId);
  }

  clearDuelTimers(entry) {
    clearTimeout(entry.recoveryTimer);
    clearTimeout(entry.telegraphTimer);
    clearTimeout(entry.openingTimer);
    clearTimeout(entry.koTimer);
  }

  disposeZone(entry) {
    if (!entry.zone) return;
    this.game.scene.remove(entry.zone);
    entry.zone.geometry.dispose();
    entry.zone.material.dispose();
    entry.zone = null;
  }

  endSession() {
    clearTimeout(this.endTimer);
    this.endTimer = null;
    window.removeEventListener('keydown', this._onKeyDown);
    for (const entry of [...this.duels.values()]) {
      this.releaseDuel(entry);
    }
    this.ui.close();
    this.game.battleActive = false;
    this.game.freeBattleActive = false;
    this.session = null;
  }
}
