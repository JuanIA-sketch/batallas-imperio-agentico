import * as THREE from 'three';
import Game from '../Game.class';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export default class Camera {
  // far 230 (antes 100): la niebla dinámica abre la vista a 150 en el
  // anillo de exploración — el far debe superar ese alcance con margen.
  constructor(fov = 35, near = 0.1, far = 230) {
    this.game = Game.getInstance();
    this.canvas = this.game.canvas;
    this.sizes = this.game.sizes;
    this.scene = this.game.scene;

    this.idealRatio = 16 / 9;
    this.ratioOverflow = 0;
    this.initialCameraPosition = new THREE.Vector3(0, 2.2, 4);
    this.baseMaxDistance = 10;

    // Chase cam: objeto a seguir y suavizado del target
    this.followTarget = null;
    this.followOffset = new THREE.Vector3(0, 1, 0);
    this.followLerp = 0.15;
    this._desiredTarget = new THREE.Vector3();
    this._targetShift = new THREE.Vector3();

    // Efectos de impacto (batalla): shake y punch-zoom. Se aplican como un
    // offset que se REVIERTE al inicio del siguiente frame, para que
    // OrbitControls nunca vea la posición alterada (cero drift acumulado).
    this._shake = null;
    this._zoom = null;
    this._effectOffset = new THREE.Vector3();

    // Muestreador de altura del terreno (lo inyecta World): la cámara
    // nunca se hunde bajo una colina al descender el jugador.
    this.terrainHeight = null;
    this.terrainClearance = 0.35;

    this.setPerspectiveCameraInstance(fov, near, far);
    this.setOrbitControls();
  }

  /**
   * Activa el modo chase cam: el target de los OrbitControls sigue al
   * objeto (con offset vertical) y la cámara conserva su offset relativo,
   * así el mouse sigue orbitando y el zoom sigue funcionando.
   */
  setFollowTarget(object3D, offset = new THREE.Vector3(0, 1, 0)) {
    this.followTarget = object3D;
    this.followOffset.copy(offset);
    this.controls.enablePan = false;
  }

  setTerrainHeight(heightFn) {
    this.terrainHeight = heightFn;
  }

  /** Sacudida breve de cámara (impacto de golpe). */
  shake(intensity = 0.12, duration = 0.25) {
    this._shake = { intensity, duration, remaining: duration };
  }

  /**
   * Acercamiento momentáneo y regreso (curva seno): factor < 1 acerca.
   * Para el golpe normal un toque sutil; para el fatality, marcado.
   */
  punchZoom(factor = 0.88, duration = 0.3) {
    this._zoom = { factor, duration, remaining: duration };
  }

  setPerspectiveCameraInstance(fov, near, far) {
    const aspectRatio = this.sizes.width / this.sizes.height;
    this.cameraInstance = new THREE.PerspectiveCamera(
      fov,
      aspectRatio,
      near,
      far
    );
    this.cameraInstance.position.copy(this.initialCameraPosition);
    this.scene.add(this.cameraInstance);
  }

  setOrbitControls() {
    this.controls = new OrbitControls(this.cameraInstance, this.canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.maxDistance = this.baseMaxDistance;
    this.controls.maxPolarAngle = Math.PI / 2.3;
  }

  updateCameraForAspectRatio() {
    const currentRatio = this.sizes.width / this.sizes.height;
    this.ratioOverflow = Math.max(1, this.idealRatio / currentRatio) - 1;

    const baseDistance = this.initialCameraPosition.length();
    const additionalDistance = baseDistance * this.ratioOverflow * 0.27;
    const newDistance = baseDistance + additionalDistance;

    // Reposicionar relativo al target actual (no al origen del mundo),
    // para que un resize no arranque la cámara de encima del player.
    const direction = this.cameraInstance.position
      .clone()
      .sub(this.controls.target)
      .normalize();
    const adjustedPosition = this.controls.target
      .clone()
      .add(direction.multiplyScalar(newDistance));

    this.cameraInstance.position.copy(adjustedPosition);
    this.controls.maxDistance = Math.max(this.baseMaxDistance, newDistance);
  }

  resize() {
    const aspectRatio = this.sizes.width / this.sizes.height;
    this.cameraInstance.aspect = aspectRatio;
    this.cameraInstance.updateProjectionMatrix();
    this.updateCameraForAspectRatio();
  }

  update() {
    // Revertir el offset de efectos del frame anterior ANTES de que
    // OrbitControls lea la posición (los efectos nunca contaminan su estado)
    this.cameraInstance.position.sub(this._effectOffset);
    this._effectOffset.set(0, 0, 0);

    if (this.followTarget) {
      this._desiredTarget
        .copy(this.followTarget.position)
        .add(this.followOffset);

      // Mover target y cámara por el mismo delta conserva el offset de
      // órbita/zoom que el usuario haya elegido con el mouse.
      this._targetShift.copy(this.controls.target);
      this.controls.target.lerp(this._desiredTarget, this.followLerp);
      this._targetShift.subVectors(this.controls.target, this._targetShift);
      this.cameraInstance.position.add(this._targetShift);
    }

    this.controls.update();

    // Clamp contra el terreno DESPUÉS de OrbitControls y ANTES de los
    // efectos (que se revierten solos al frame siguiente): la cámara
    // nunca queda bajo el suelo al orbitar/bajar colinas.
    if (this.terrainHeight) {
      const pos = this.cameraInstance.position;
      const floorY = this.terrainHeight(pos.x, pos.z) + this.terrainClearance;
      if (pos.y < floorY) pos.y = floorY;
    }

    this.applyImpactEffects();
  }

  applyImpactEffects() {
    const delta = this.game.time?.delta ?? 0;

    if (this._zoom) {
      this._zoom.remaining -= delta;
      if (this._zoom.remaining <= 0) {
        this._zoom = null;
      } else {
        const t = 1 - this._zoom.remaining / this._zoom.duration;
        // seno: entra, toca el factor máximo a mitad, y regresa suave
        const k = 1 - (1 - this._zoom.factor) * Math.sin(Math.PI * t);
        const toCamera = this.cameraInstance.position
          .clone()
          .sub(this.controls.target);
        this._effectOffset.add(toCamera.multiplyScalar(k - 1));
      }
    }

    if (this._shake) {
      this._shake.remaining -= delta;
      if (this._shake.remaining <= 0) {
        this._shake = null;
      } else {
        const k =
          (this._shake.remaining / this._shake.duration) *
          this._shake.intensity;
        this._effectOffset.add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 2 * k,
            (Math.random() - 0.5) * 2 * k,
            (Math.random() - 0.5) * 2 * k,
          ),
        );
      }
    }

    this.cameraInstance.position.add(this._effectOffset);
  }
}
