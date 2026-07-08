import * as THREE from 'three';
import Game from '../Game.class';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export default class Camera {
  constructor(fov = 35, near = 0.1, far = 100) {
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
  }
}
