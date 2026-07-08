import * as THREE from 'three';
import Game from '../Game.class';
import DebugFloor from './Components/DebugFloor/DebugFloor.class';
import Lighting from './Components/Lighting/Lighting.class';
import GizmoHelper from '../Utils/GizmoHelper.class';

/**
 * DevEnvironment - A dedicated 3D playground for testing objects
 *
 * This environment provides a clean, grid-based space for developers
 * to add and test new 3D objects before integrating them into the game.
 *
 * Usage: Add ?env=dev to the URL to load this environment
 */
export default class DevEnvironment {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.testObjects = [];

    // Setup environment
    this.setupEnvironment();
    this.setupLighting();
    this.setupTestArea();
    this.setupKnightShowcase();
    this.setupGizmo();
  }

  setupEnvironment() {
    // Lighter fog for better visibility in dev mode
    this.scene.fog = new THREE.FogExp2(0x1a1a1a, 0.02);

    // Add grid floor
    this.debugFloor = new DebugFloor();
  }

  setupLighting() {
    // Enhanced lighting for better object visibility
    this.lighting = new Lighting({
      helperEnabled: this.game.isDebugEnabled,
    });

    // Add additional fill light for dev environment
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(-5, 5, -5);
    this.scene.add(fillLight);
  }

  setupTestArea() {
    // Add a reference cube at origin
    const refGeometry = new THREE.BoxGeometry(0.25, 0.25, 0.25);
    const refMaterial = new THREE.MeshNormalMaterial();
    this.referenceCube = new THREE.Mesh(refGeometry, refMaterial);
    this.referenceCube.position.set(0, 0.125, 0);
    this.scene.add(this.referenceCube);

    // Add grid helper for additional reference
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
    gridHelper.position.y = 0.01; // Slightly above floor to prevent z-fighting
    this.scene.add(gridHelper);
  }

  /**
   * Showcase del Knight (KayKit Adventurers, CC0) para verificar el rig:
   * cicla Idle → Walking_A → Running_A con crossfade cada 3 segundos.
   * Los clips se buscan por nombre, nunca por índice.
   */
  setupKnightShowcase() {
    const knightResource = this.game.resources.items.knightModel;
    if (!knightResource) {
      console.warn('knightModel no está cargado; showcase omitido');
      return;
    }

    this.knight = knightResource.scene;
    this.knight.position.set(1, 0, 0);
    this.knight.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    this.scene.add(this.knight);

    this.knightAnimation = {
      mixer: new THREE.AnimationMixer(this.knight),
      clipNames: ['Idle', 'Walking_A', 'Running_A'],
      currentIndex: 0,
      timer: 0,
      secondsPerClip: 3,
      fadeDuration: 0.4,
      currentAction: null,
      clips: knightResource.animations,
    };
    this.playKnightClip(this.knightAnimation.clipNames[0]);

    console.log(
      '🛡️ Knight cargado. Animaciones disponibles:',
      knightResource.animations.map((a) => a.name),
    );
  }

  playKnightClip(name) {
    const anim = this.knightAnimation;
    const clip = THREE.AnimationClip.findByName(anim.clips, name);
    if (!clip) {
      console.warn(`Animación "${name}" no encontrada en knight.glb`);
      return;
    }

    const newAction = anim.mixer.clipAction(clip);
    newAction.reset();
    if (anim.currentAction) {
      newAction.crossFadeFrom(anim.currentAction, anim.fadeDuration, true);
    }
    newAction.play();
    anim.currentAction = newAction;
  }

  updateKnightShowcase() {
    const anim = this.knightAnimation;
    if (!anim) return;

    anim.mixer.update(this.game.time.delta);

    anim.timer += this.game.time.delta;
    if (anim.timer >= anim.secondsPerClip) {
      anim.timer = 0;
      anim.currentIndex = (anim.currentIndex + 1) % anim.clipNames.length;
      this.playKnightClip(anim.clipNames[anim.currentIndex]);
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

  /**
   * Add your test objects here
   * Example:
   *
   * addTestObject(object, options = {}) {
   *   this.scene.add(object);
   *   this.testObjects.push({ mesh: object, ...options });
   * }
   */
  addTestObject(object, options = {}) {
    this.scene.add(object);
    this.testObjects.push({ mesh: object, ...options });
    return object;
  }

  /**
   * Remove a test object from the scene
   */
  removeTestObject(object) {
    const index = this.testObjects.findIndex((item) => item.mesh === object);
    if (index !== -1) {
      this.scene.remove(object);
      this.testObjects.splice(index, 1);

      // Cleanup
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((mat) => mat.dispose());
        } else {
          object.material.dispose();
        }
      }
    }
  }

  /**
   * Clear all test objects
   */
  clearTestObjects() {
    this.testObjects.forEach((item) => {
      this.scene.remove(item.mesh);
      if (item.mesh.geometry) item.mesh.geometry.dispose();
      if (item.mesh.material) {
        if (Array.isArray(item.mesh.material)) {
          item.mesh.material.forEach((mat) => mat.dispose());
        } else {
          item.mesh.material.dispose();
        }
      }
    });
    this.testObjects = [];
  }

  update() {
    this.updateKnightShowcase();

    // Update gizmo to match camera orientation
    if (this.gizmoHelper) {
      this.gizmoHelper.update();
    }
  }

  render() {
    // Render gizmo overlay
    if (this.gizmoHelper) {
      this.gizmoHelper.render(
        this.game.renderer.rendererInstance,
        this.game.renderer.canvas,
      );
    }
  }
}
