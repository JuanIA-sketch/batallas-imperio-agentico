import * as THREE from 'three';
import Game from '../../../Game.class';

export default class Lighting {
  constructor({ helperEnabled = false } = {}) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.resources = this.game.resources;
    this.helperEnabled = helperEnabled;

    this.setThreeDirectionalLights();
    this.setEnvironmentMapInstance();
  }

  setThreeDirectionalLights() {
    // Paleta "Verano dorado" (elección de Charly, Fase 5.1): sol ámbar
    // algo bajo que tiñe todo cálido, relleno azulado (rebote de cielo,
    // evita sombras negras muertas) y rim dorado.
    // Key light: el sol — primaria, cálida, proyecta las sombras.
    // Intensidad 6.5 (no 12): con la exposición corregida del renderer,
    // 12 sobreexponía la escena entera y lavaba el color.
    this.keyLight = new THREE.DirectionalLight(0xffe0a3, 6.5, 0, 2);
    this.keyLight.position.set(3, 3.5, -2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(512, 512);
    this.keyLight.shadow.radius = 2;
    const d = 3;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 100;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;

    this.scene.add(this.keyLight);

    // Fill light: rebote azulado del cielo, suaviza las sombras
    this.fillLight = new THREE.DirectionalLight(0xd9e8ff, 0.5, 0, 2);
    this.fillLight.position.set(0, 1.0, 2);
    this.scene.add(this.fillLight);

    // Back (rim) light: contraluz dorado, recorta las siluetas
    this.backLight = new THREE.DirectionalLight(0xffd28f, 0.85, 0, 2);
    this.backLight.position.set(-2, 2, -2);
    this.scene.add(this.backLight);

    if (this.helperEnabled) {
      this.scene.add(new THREE.DirectionalLightHelper(this.keyLight, 0.5));
      this.scene.add(new THREE.DirectionalLightHelper(this.fillLight, 0.5));
      this.scene.add(new THREE.DirectionalLightHelper(this.backLight, 0.5));
    }
  }

  setEnvironmentMapInstance() {
    this.environmentMap = {
      // 2.0 (template) añadía un baño ambiental que aplanaba el contraste
      intensity: 1.2,
      texture: this.resources.items.environmentMapTexture,
      updateMaterials: () => {
        this.scene.traverse((child) => {
          if (
            child instanceof THREE.Mesh &&
            child.material instanceof THREE.MeshStandardMaterial
          ) {
            child.material.envMap = this.environmentMap.texture;
            child.material.envMapIntensity = this.environmentMap.intensity;
            child.material.needsUpdate = true;
          }
        });
      },
    };

    // Ensure correct color space
    this.environmentMap.texture.colorSpace = THREE.SRGBColorSpace;
    this.environmentMap.updateMaterials();
    this.scene.environment = this.environmentMap.texture;
  }
}
