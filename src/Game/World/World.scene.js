import * as THREE from 'three';
import Game from '../Game.class';
import Terrain from './Components/Terrain/Terrain.class';
import Houses from './Components/Houses/Houses.class';
import VillageDressing from './Components/Houses/VillageDressing.class';
import Pond from './Components/Pond/Pond.class';
import { PLAZA_RADIUS } from '../Logic/villageDressing.js';
import { computePond } from '../Logic/pond.js';
import Sky, { SKY_HORIZON_COLOR } from './Components/Sky/Sky.class';
import { createTerrainHeight, PAD_BLEND } from '../Logic/terrain.js';
import { fogFarForPlayerRadius, FOG_NEAR } from '../Logic/fog.js';
import { computeHousePlacements, housePads } from '../Logic/housePlacement.js';
import Scenery from './Components/Scenery/Scenery.class';
import Lighting from './Components/Lighting/Lighting.class';
import Player from '../Entities/Player.class';
import BossNPC from '../Entities/BossNPC.class';
import GizmoHelper from '../Utils/GizmoHelper.class';
import EncounterBannerUI from '../UI/EncounterBannerUI.class';
import Hud from '../UI/Hud.class';
import EndScreenUI from '../UI/EndScreenUI.class';
import SummaryUI from '../UI/SummaryUI.class';
import BattleSystem from '../Battle/BattleSystem.class';
import FreeBattleSystem from '../Battle/FreeBattleSystem.class';
import { computeBossPositions, SCALE_BY_LEVEL } from '../Logic/bossPlacement.js';
import {
  findNearestBossInRange,
  EncounterSensor,
  availableBosses,
} from '../Logic/proximity.js';
import { validateBosses } from '../Logic/contentValidation.js';
import { challengeAction } from '../Logic/encounterInput.js';
import { getProgress, saveProgress } from '../Utils/progressStore.js';
import {
  recordTrainingKO,
  answerStats,
  trainedBossIds,
  trainingKOs,
} from '../Logic/localProgress.js';
import BOSSES from '../../content/bosses.json';

export default class World {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    /**
     * Scene objects
     */
    // Niebla lineal DINÁMICA (Logic/fog.js): near=15 fijo (cero niebla
    // dentro del zoom máximo 10 de la chase cam) y far por posición del
    // jugador — 60 EXACTO en la meseta (revelación de jefes 10/25/40 de
    // Fase 2 intacta) abriéndose a 150 en el anillo de exploración para
    // ver aldea/molino/colinas. update() lo refresca cada frame. El
    // COLOR es el del horizonte: el suelo lejano se funde sin costura.
    this.scene.fog = new THREE.Fog(
      SKY_HORIZON_COLOR,
      FOG_NEAR,
      fogFarForPlayerRadius(0),
    );
    this.sky = new Sky();
    // Terreno con elevación (Expansión del mundo): meseta y=0 hasta r=50
    // — los anillos de combate 10/25/40 + leash viven en plano, igual que
    // siempre. El relieve empieza fuera. Estilo COLINAS SUAVES (elección
    // de Charly en el checkpoint del paso 2, sobre terrazas escalonadas).
    // Los pads de las casas se integran en la MISMA función pura que
    // muestrean malla, Player y cámara: los cimientos son planos de
    // verdad, no casas hundidas en la ladera.
    this.housePlacements = computeHousePlacements();
    this.pond = computePond(); // su pad aplana el terreno como una casa
    this.terrainHeight = createTerrainHeight({
      pads: [...housePads(this.housePlacements), this.pond.pad],
    });
    this.terrain = new Terrain(this.terrainHeight);
    this.player = new Player();
    this.player.setTerrainHeight(this.terrainHeight);
    this.game.camera.setTerrainHeight(this.terrainHeight);
    this.setBosses();
    // Escenografía tras setBosses: necesita las posiciones/escala de los
    // jefes para despejar sus áreas de batalla (y antes de Lighting, que
    // aplica el envMap a todo lo que ya esté en escena).
    // Los árboles del anillo esquivan los cimientos (pad + su blend) y
    // la placita cercada completa (que ningún árbol nazca entre cercas)
    const well = this.housePlacements.find((p) => p.assetId === 'kaykitWell');
    this.scenery = new Scenery(
      this.bossPositions,
      this.bossScaleById,
      this.terrainHeight,
      [
        ...housePads(this.housePlacements).map((pad) => ({
          ...pad,
          radius: pad.radius + PAD_BLEND,
        })),
        { x: well.x, z: well.z, radius: PLAZA_RADIUS + 1.5 },
        { ...this.pond.pad, radius: this.pond.pad.radius + PAD_BLEND },
      ],
    );
    this.houses = new Houses(this.terrainHeight);
    this.dressing = new VillageDressing(this.terrainHeight);
    this.pondScene = new Pond(this.terrainHeight);
    // Árboles, rocas, casas, cercas, faroles y el agua del estanque son
    // sólidos: el Player resuelve todos estos círculos
    this.player.setObstacles([
      ...this.scenery.obstacles,
      ...this.houses.obstacles,
      ...this.dressing.obstacles,
      ...this.pondScene.obstacles,
    ]);

    this.lighting = new Lighting({ helperEnabled: false });

    // Setup gizmo if debug mode is enabled
    if (this.game.isDebugEnabled) {
      this.setupGizmo();
    }
  }

  setupGizmo() {
    // Create gizmo helper with custom colors and alignment
    this.gizmoHelper = new GizmoHelper({
      alignment: 'bottom-right',
      axisColors: ['#ff183b', '#96ff02', '#0066ff'],
      size: 200,
      margin: -2.5,
    });
    this.gizmoHelper.setMainCamera(this.game.camera.cameraInstance);
  }

  setBosses() {
    validateBosses(BOSSES); // falla ruidosamente si el contenido está mal
    this.bossPositions = computeBossPositions(BOSSES);
    // Los jefes ya derrotados (persistidos en sessionStorage) no reaparecen
    const alive = availableBosses(BOSSES, this.game.progress.defeated);
    this.bosses = alive.map(
      (data, index) => new BossNPC(data, this.bossPositions[data.id], index),
    );
    this.bossNpcById = Object.fromEntries(
      this.bosses.map((b) => [b.data.id, b]),
    );

    // HUD de vidas + resumen de aprendizaje + sistema de batalla.
    // La pantalla final es UNA sola instancia compartida: Hud (educativo)
    // y FreeBattleSystem (derrota arcade) la reciben inyectada.
    this.endScreen = new EndScreenUI();
    this.hud = new Hud({
      endScreen: this.endScreen,
      // El indicador de progreso abre el MISMO resumen que la tecla M,
      // con el mismo guard (nunca en plena batalla) y el mismo sonido.
      onProgressClick: () => {
        if (this.game.battleActive) return;
        this.game.sounds?.play('uiToggle');
        this.summary.toggle();
      },
    });
    this.hud.updateLives(this.game.progress.lives);
    this.hud.updateProgress(this.game.progress); // hidratado de localStorage
    this.hud.updateTraining(trainedBossIds(getProgress()).length);
    this.summary = new SummaryUI(
      () => this.game.progress.defeated,
      // % de aciertos acumulado por jefe (progreso local persistente)
      (bossId) => answerStats(getProgress(), bossId),
      // KOs de entrenamiento por jefe (espacio training, aparte)
      (bossId) => trainingKOs(getProgress(), bossId),
    );
    this.battleSystem = new BattleSystem({
      world: this,
      hud: this.hud,
      summary: this.summary,
    });
    // Modo Batalla Libre: duelo arcade aislado del progreso (tecla F).
    // terrainHeight inyectado: la persecución sale de la meseta y los
    // jefes deben pisar las colinas (regresión del playtest de Expansión).
    this.freeBattleSystem = new FreeBattleSystem({
      world: this,
      endScreen: this.endScreen,
      terrainHeight: this.terrainHeight,
      // KOs de ENTRENAMIENTO: se persisten en su espacio propio, aparte
      // del progreso educativo. Inyectado para que el modo libre no
      // conozca la persistencia (aislamiento vigilado por la suite).
      onTrainingKO: (bossId) => {
        saveProgress(recordTrainingKO(getProgress(), bossId));
        this.hud.updateTraining(trainedBossIds(getProgress()).length);
      },
    });
    this._prevE = false;
    this._prevF = false;
    this._prevM = false;

    // Trigger de encuentro por proximidad (distancias normalizadas por la
    // escala del jefe: los grandes disparan proporcionalmente más lejos).
    this.bossScaleById = Object.fromEntries(
      BOSSES.map((b) => [b.id, SCALE_BY_LEVEL[b.nivel]]),
    );
    this.encounterSensor = new EncounterSensor(); // trigger 2.5 / rearm 4
    this.encounterBanner = new EncounterBannerUI();

    // Punto de enganche de Fase 3: el BattleSystem reemplazará estos
    // listeners. OJO con el EventEmitter del template: los argumentos se
    // pasan SIN envolver en array — trigger('encounter', boss), no [boss].
    this.game.events.on('encounter', (boss) => {
      this.game.sounds?.play('banner'); // aviso suave: aparece a menudo
      this.encounterBanner.show(boss);
    });
    this.game.events.on('encounterEnd', () => {
      this.encounterBanner.hide();
    });
  }

  updateEncounters() {
    if (this.game.battleActive) {
      this._battleWasActive = true;
      return;
    }
    // Flanco de bajada de la batalla (educativa O libre): el sensor se
    // rearma para que el aviso reaparezca aunque el jugador haya quedado
    // dentro del radio de rearme del jefe retado (durante la batalla el
    // sensor está suspendido y nunca emite 'exit').
    if (this._battleWasActive) {
      this._battleWasActive = false;
      this.encounterSensor.rearm();
    }

    const playerPos = this.player.player.position;
    const nearest = findNearestBossInRange(
      playerPos,
      this.bossPositions,
      this.encounterSensor.rearmRadius,
      this.game.progress.defeated, // los caídos ya no desafían
      this.bossScaleById,
    );
    const signal = this.encounterSensor.update(nearest);
    if (signal === 'enter') {
      const boss = BOSSES.find((b) => b.id === nearest.id);
      this.game.events.trigger('encounter', boss);
    } else if (signal === 'exit') {
      this.game.events.trigger('encounterEnd');
    }

    // Con un aviso activo (flanco de subida): E = batalla de preguntas,
    // F = batalla libre arcade (mismo jefe, sin tocar el progreso).
    // challengeAction devuelve null si no hay flanco: en ese caso NO se
    // toca el banner (regresión 6e037cc: un hide() por frame lo mataba).
    const eDown = Boolean(this.game.keyboard.keys.e);
    const fDown = Boolean(this.game.keyboard.keys.f);
    const action = challengeAction({
      eDown,
      fDown,
      prevE: this._prevE,
      prevF: this._prevF,
      bossId: this.encounterSensor.currentBossId,
    });
    if (action) {
      const boss = BOSSES.find((b) => b.id === action.bossId);
      const npc = this.bossNpcById[action.bossId];
      if (boss && npc) {
        this.encounterBanner.hide();
        const system =
          action.type === 'learn' ? this.battleSystem : this.freeBattleSystem;
        system.start(boss, npc);
      }
    }
    this._prevE = eDown;
    this._prevF = fDown;
  }

  update() {
    this.sky.update(); // el domo sigue a la cámara
    this.player.update();
    // La niebla respira con la posición: meseta cerrada (revelación de
    // jefes), exploración abierta (se ve la aldea desde las colinas)
    const playerXZ = this.player.player.position;
    this.scene.fog.far = fogFarForPlayerRadius(
      Math.hypot(playerXZ.x, playerXZ.z),
    );
    for (const boss of this.bosses) {
      boss.update();
    }
    this.updateEncounters();
    this.freeBattleSystem.update(); // el jefe arcade encara al jugador móvil

    // Tecla M (flanco de subida): resumen de aprendizaje, fuera de batalla
    const mDown = Boolean(this.game.keyboard.keys.m);
    if (mDown && !this._prevM && !this.game.battleActive) {
      this.game.sounds?.play('uiToggle');
      this.summary.toggle();
    }
    this._prevM = mDown;

    // Update gizmo to match camera orientation
    if (this.gizmoHelper) {
      this.gizmoHelper.update();
    }
  }

  render() {
    // Render gizmo overlay if available
    if (this.gizmoHelper) {
      this.gizmoHelper.render(
        this.game.renderer.rendererInstance,
        this.game.renderer.canvas,
      );
    }
  }
}
