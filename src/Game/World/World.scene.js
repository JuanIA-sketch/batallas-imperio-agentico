import * as THREE from 'three';
import Game from '../Game.class';
import Floor from './Components/Floor/Floor.class';
import Lighting from './Components/Lighting/Lighting.class';
import Player from '../Entities/Player.class';
import BossNPC from '../Entities/BossNPC.class';
import GizmoHelper from '../Utils/GizmoHelper.class';
import EncounterBannerUI from '../UI/EncounterBannerUI.class';
import Hud from '../UI/Hud.class';
import SummaryUI from '../UI/SummaryUI.class';
import BattleSystem from '../Battle/BattleSystem.class';
import { computeBossPositions, SCALE_BY_LEVEL } from '../Logic/bossPlacement.js';
import {
  findNearestBossInRange,
  EncounterSensor,
  availableBosses,
} from '../Logic/proximity.js';
import { validateBosses } from '../Logic/contentValidation.js';
import BOSSES from '../../content/bosses.json';

export default class World {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    /**
     * Scene objects
     */
    // Niebla lineal: cero efecto bajo near=15 (el zoom máximo de la chase cam
    // es 10, así el personaje nunca se oscurece) y funde el horizonte del
    // piso hacia el negro entre 15 y 60. FogExp2 con densidad 0.125 (del
    // template) oscurecía al personaje hasta un 79% al alejar el zoom.
    this.scene.fog = new THREE.Fog(0x000000, 15, 60);
    this.floor = new Floor();
    this.player = new Player();
    this.setBosses();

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

    // HUD de vidas + resumen de aprendizaje + sistema de batalla
    this.hud = new Hud();
    this.hud.updateLives(this.game.progress.lives);
    this.summary = new SummaryUI(() => this.game.progress.defeated);
    this.battleSystem = new BattleSystem({
      world: this,
      hud: this.hud,
      summary: this.summary,
    });
    this._prevE = false;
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
      this.encounterBanner.show(boss);
    });
    this.game.events.on('encounterEnd', () => {
      this.encounterBanner.hide();
    });
  }

  updateEncounters() {
    if (this.game.battleActive) return;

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

    // Tecla E (flanco de subida) con un aviso activo → arranca la batalla
    const eDown = Boolean(this.game.keyboard.keys.e);
    if (eDown && !this._prevE && this.encounterSensor.currentBossId) {
      const bossId = this.encounterSensor.currentBossId;
      const boss = BOSSES.find((b) => b.id === bossId);
      const npc = this.bossNpcById[bossId];
      if (boss && npc) {
        this.encounterBanner.hide();
        this.battleSystem.start(boss, npc);
      }
    }
    this._prevE = eDown;
  }

  update() {
    this.player.update();
    for (const boss of this.bosses) {
      boss.update();
    }
    this.updateEncounters();

    // Tecla M (flanco de subida): resumen de aprendizaje, fuera de batalla
    const mDown = Boolean(this.game.keyboard.keys.m);
    if (mDown && !this._prevM && !this.game.battleActive) {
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
