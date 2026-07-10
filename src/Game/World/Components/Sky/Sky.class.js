import * as THREE from 'three';
import Game from '../../../Game.class';

/**
 * Cielo procedural: skydome con gradiente vertical (cénit índigo →
 * horizonte púrpura crepuscular). Cero assets externos = cero riesgo de
 * licencia, y coherente con el low-poly plano del juego.
 *
 * El COLOR del horizonte debe coincidir con el color de la niebla (lo
 * fija World): así el suelo lejano se funde en el cielo sin costura.
 * El radio (90) queda bajo el far de la cámara (100), con fog:false y
 * depthWrite:false para que la niebla no lo coma ni tape nada.
 */

export const SKY_TOP_COLOR = 0x1c1a2e; // índigo profundo (cénit)
export const SKY_HORIZON_COLOR = 0x4a3d6b; // púrpura crepuscular (= niebla)

const SKY_RADIUS = 90;

const VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz - cameraPosition;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  uniform float exponent;
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    float t = max(pow(max(h, 0.0), exponent), 0.0);
    gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
  }
`;

export default class Sky {
  constructor() {
    this.game = Game.getInstance();

    const geometry = new THREE.SphereGeometry(SKY_RADIUS, 24, 12);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(SKY_TOP_COLOR) },
        bottomColor: { value: new THREE.Color(SKY_HORIZON_COLOR) },
        exponent: { value: 0.7 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.dome = new THREE.Mesh(geometry, material);
    // Se dibuja primero y nunca tapa: el resto de la escena va encima
    this.dome.renderOrder = -1;
    this.game.scene.add(this.dome);
  }

  /**
   * Recolorea el gradiente en vivo (preview de dirección de arte, Fase 5).
   * Quien llame debe recolorear también la niebla con `horizon` para
   * conservar la fusión suelo-cielo sin costura.
   */
  setPalette({ top, horizon }) {
    const uniforms = this.dome.material.uniforms;
    uniforms.topColor.value.set(top);
    uniforms.bottomColor.value.set(horizon);
  }

  /** El domo sigue a la cámara: nadie llega jamás al "borde del cielo". */
  update() {
    const cam = this.game.camera.cameraInstance.position;
    this.dome.position.set(cam.x, 0, cam.z);
  }
}
