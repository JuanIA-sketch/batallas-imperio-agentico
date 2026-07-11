import * as THREE from 'three';
import Game from '../Game.class';
import BattleUI from '../UI/BattleUI.class';
import {
  createBattle,
  beginBattle,
  answerQuestion,
  advance,
} from '../Logic/battleMachine.js';
import {
  loseLife,
  defeatBoss,
  respawn,
  isGameComplete,
} from '../Logic/gameProgress.js';
import { getProgress, saveProgress } from '../Utils/progressStore.js';
import {
  recordAnswer,
  markBossDefeated,
  resetEducational,
} from '../Logic/localProgress.js';
import { shuffleQuestionOptions } from '../Logic/shuffle.js';
import QUESTION_BANK from '../../content/question-bank.json';

// Clips de combate por nombre + fallback (los packs difieren en el set).
// El ataque desarmado existe en aventureros Y esqueletos: nadie necesita arma.
const CLIPS = {
  attack: {
    name: 'Unarmed_Melee_Attack_Punch_A',
    fallbackName: '1H_Melee_Attack_Slice_Diagonal',
  },
  hit: { name: 'Hit_A', fallbackName: 'Hit_B' },
  taunt: { name: 'Taunt', fallbackName: 'Cheer' },
  playerDeath: { name: 'Death_A', fallbackName: 'Death_B' },
};

/**
 * Orquestador de la batalla: conecta la máquina de estados pura
 * (battleMachine) con la UI, las animaciones de Player/BossNPC y el
 * progreso global (gameProgress + sessionStorage). Se dispara desde World
 * al pulsar E sobre el aviso de proximidad.
 */
export default class BattleSystem {
  constructor({ world, hud, summary = null }) {
    this.game = Game.getInstance();
    this.world = world;
    this.hud = hud;
    this.summary = summary;
    this.ui = new BattleUI({
      onAnswer: (i) => this.handleAnswer(i),
      onContinue: () => this.handleContinue(),
    });
    this.state = null;
    this.bossData = null;
    this.npc = null;
  }

  questionsFor(bossId) {
    // Orden visual de opciones barajado en cada batalla (reintentos
    // incluidos): memorizar posiciones no sirve, hay que saber la respuesta.
    return QUESTION_BANK.find((entry) => entry.jefe === bossId).preguntas.map(
      (q) => shuffleQuestionOptions(q),
    );
  }

  start(bossData, npc) {
    if (this.game.battleActive) return;
    this.game.battleActive = true; // congela movimiento y encuentros
    this.bossData = bossData;
    this.npc = npc;

    // Los contendientes se encaran
    const player = this.world.player;
    player.setAnimationState('idle');
    player.faceTowards(npc.model.position.x, npc.model.position.z);
    npc.faceTowards(player.player.position.x, player.player.position.z);

    // HP del jefe SIEMPRE completo: batalla autocontenida (sin memoria)
    this.state = createBattle(
      bossData,
      this.questionsFor(bossData.id),
      this.game.progress.lives,
    );
    this.ui.open(bossData);

    // Provocación de entrada, y arranca la primera pregunta
    npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
      onFinish: () => {
        this.state = beginBattle(this.state);
        this.ui.renderQuestion(this.state);
      },
    });
  }

  handleAnswer(chosenIndex) {
    const prev = this.state;
    this.state = answerQuestion(prev, chosenIndex);
    if (this.state === prev) return; // fuera de fase: la máquina lo ignora

    const { correct } = this.state.lastAnswer;
    // Progreso local persistente: cada respuesta acumula el % de aciertos
    // por jefe (todas las batallas, retreats incluidos) en este navegador.
    saveProgress(recordAnswer(getProgress(), this.bossData.id, correct));
    const player = this.world.player;
    const camera = this.game.camera;
    // Click de la opción elegida: capa corta bajo el ding/error inmediato
    this.game.sounds?.play('answerSelect');

    if (correct) {
      this.game.sounds?.play('answerCorrect');
      player.playBattleClip(CLIPS.attack.name, {
        fallbackName: CLIPS.attack.fallbackName,
      });
      this.npc.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      // Impacto: acercamiento seco + sacudida breve. El golpe que deja al
      // jefe en 0 pega más fuerte (preludio del fatality en Continuar).
      const fatal = this.state.bossHp <= 0;
      this.game.sounds?.play(fatal ? 'playerHitHeavy' : 'playerHit');
      camera.punchZoom(fatal ? 0.82 : 0.92, fatal ? 0.45 : 0.25);
      camera.shake(fatal ? 0.14 : 0.07, fatal ? 0.4 : 0.22);
    } else {
      this.game.sounds?.play('answerWrong');
      this.game.sounds?.play('bossHit');
      // La vida perdida se refleja de inmediato en el progreso global
      this.game.progress = loseLife(this.game.progress);
      this.hud.updateLives(this.game.progress.lives);

      this.npc.playBattleClip(CLIPS.attack.name, {
        fallbackName: CLIPS.attack.fallbackName,
      });
      player.playBattleClip(CLIPS.hit.name, {
        fallbackName: CLIPS.hit.fallbackName,
      });
      // Te golpean a ti: la sacudida es más violenta que el zoom
      camera.shake(0.18, 0.35);
    }

    this.ui.showResolution(this.state);
  }

  handleContinue() {
    const prev = this.state;
    this.state = advance(prev);
    if (this.state === prev) return;

    switch (this.state.phase) {
      case 'question':
        this.ui.renderQuestion(this.state);
        break;
      case 'victory':
        this.onVictory();
        break;
      case 'retreat':
        this.onRetreat();
        break;
      case 'defeat':
        this.onDefeat();
        break;
    }
  }

  onVictory() {
    this.ui.close();
    this.game.progress = defeatBoss(this.game.progress, this.bossData.id);
    // El derrotado queda en el progreso local persistente: al reabrir el
    // juego en este navegador se recupera solo (hidratación en Game).
    saveProgress(markBossDefeated(getProgress(), this.bossData.id));
    this.hud.updateProgress(this.game.progress);

    // FATALITY: la cámara deja al jugador y sigue la caída del jefe con
    // slow-motion breve y acercamiento; al terminar la muerte, todo vuelve.
    const camera = this.game.camera;
    const npc = this.npc;
    camera.setFollowTarget(npc.model, new THREE.Vector3(0, npc.scaleFactor, 0));
    camera.punchZoom(0.6, 1.1);
    this.game.time.timeScale = 0.35;
    // El slow-mo dura ~0.9s reales; la animación de muerte sigue a velocidad
    // normal después (setTimeout corre en tiempo real, no de juego).
    setTimeout(() => {
      this.game.time.timeScale = 1;
    }, 900);

    this.npc.die(() => {
      camera.setFollowTarget(this.world.player.player);
      // El jingle llega DESPUÉS del fatality: los golpes del combate ya
      // sonaron hace 2s+ — no compiten (preocupación explícita de Charly).
      // Jerarquía: el Maestro suena más grande que una victoria normal.
      this.game.sounds?.play(
        isGameComplete(this.game.progress) ? 'master' : 'victory',
      );
      if (isGameComplete(this.game.progress)) {
        this.hud.showEndScreen({
          title: '👑 Maestro del Imperio Agéntico',
          message:
            'Derrotaste a los 10 guardianes: desde "¿qué es la IA?" hasta orquestar agentes con memoria, herramientas y RAG. El imperio es tuyo.',
          buttonText: 'Jugar de nuevo',
          onAction: () => {
            // Empezar de cero: el progreso educativo persistente se vacía
            // (los KOs de entrenamiento de Batalla Libre se conservan).
            saveProgress(resetEducational(getProgress()));
            sessionStorage.clear();
            window.location.reload();
          },
          secondaryText: '📚 Ver resumen de aprendizaje',
          onSecondary: () => this.summary?.open(),
        });
      }
      this.endBattle();
    });
  }

  onRetreat() {
    this.ui.close();
    // Jingle corto neutro: "no pasa nada, vuelve" — sin humillar
    this.game.sounds?.play('retreat');
    // El jefe sobrevivió: se burla y vuelve a su Idle (reintentable)
    this.npc.playBattleClip(CLIPS.taunt.name, {
      fallbackName: CLIPS.taunt.fallbackName,
    });
    this.endBattle();
  }

  onDefeat() {
    this.ui.close();
    const bossName = this.bossData.nombre;
    this.world.player.playBattleClip(CLIPS.playerDeath.name, {
      fallbackName: CLIPS.playerDeath.fallbackName,
      returnToIdle: false,
      onFinish: () => {
        // Respawn (decisión de Charly): nada de recargar la página —
        // vidas restauradas, jefes derrotados intactos. El jingle de
        // derrota suena CON la pantalla (los SFX del golpe ya pasaron).
        this.game.sounds?.play('gameOver');
        this.hud.showEndScreen({
          title: '💀 Has caído',
          message: `${bossName} agotó tus vidas. Pero lo aprendido no se pierde: los jefes que ya derrotaste siguen derrotados.`,
          buttonText: 'Revivir en el spawn',
          onAction: () => this.respawnPlayer(),
        });
      },
    });
  }

  respawnPlayer() {
    this.game.sounds?.play('uiClick');
    this.game.progress = respawn(this.game.progress);
    this.hud.updateLives(this.game.progress.lives);
    this.world.player.respawnAtOrigin();
    this.hud.hideEndScreen();
    this.endBattle();
  }

  endBattle() {
    this.game.battleActive = false;
    this.state = null;
    this.bossData = null;
    this.npc = null;
  }
}
