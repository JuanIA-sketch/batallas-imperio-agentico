const ASSETS = [
  {
    id: 'environmentMapTexture',
    type: 'cubeMap',
    path: [
      '/assets/textures/environmentMap/px.png',
      '/assets/textures/environmentMap/nx.png',
      '/assets/textures/environmentMap/py.png',
      '/assets/textures/environmentMap/ny.png',
      '/assets/textures/environmentMap/pz.png',
      '/assets/textures/environmentMap/nz.png',
    ],
  },
  {
    id: 'knightModel',
    type: 'gltfModel',
    path: '/assets/models/knight.glb',
  },
  {
    id: 'barbarianModel',
    type: 'gltfModel',
    path: '/assets/models/barbarian.glb',
  },
  {
    id: 'mageModel',
    type: 'gltfModel',
    path: '/assets/models/mage.glb',
  },
  {
    id: 'rogueModel',
    type: 'gltfModel',
    path: '/assets/models/rogue.glb',
  },
  {
    id: 'skeletonWarriorModel',
    type: 'gltfModel',
    path: '/assets/models/skeleton_warrior.glb',
  },
  {
    id: 'skeletonMageModel',
    type: 'gltfModel',
    path: '/assets/models/skeleton_mage.glb',
  },
  {
    id: 'skeletonRogueModel',
    type: 'gltfModel',
    path: '/assets/models/skeleton_rogue.glb',
  },
  {
    id: 'skeletonMinionModel',
    type: 'gltfModel',
    path: '/assets/models/skeleton_minion.glb',
  },
  // Props de ambiente (Kenney Nature Kit, CC0 — ver models/nature/LICENSE.md)
  {
    id: 'natureTreeDefault',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_default.glb',
  },
  {
    id: 'natureTreePine',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_pineTallA.glb',
  },
  {
    id: 'natureTreeSimple',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_simple.glb',
  },
  // Candidatos de copa redondeada para el comparador de árboles (Fase 5.1)
  {
    id: 'natureTreeDetailed',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_detailed.glb',
  },
  {
    id: 'natureTreeFat',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_fat.glb',
  },
  {
    id: 'natureTreeOak',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_oak.glb',
  },
  // Árboles Quaternius Stylized Nature MegaKit (CC0 — ver
  // models/quaternius/LICENSE.md)
  {
    id: 'quatCommonTree1',
    type: 'gltfModel',
    path: '/assets/models/quaternius/CommonTree_1.glb',
  },
  {
    id: 'quatCommonTree2',
    type: 'gltfModel',
    path: '/assets/models/quaternius/CommonTree_2.glb',
  },
  {
    id: 'quatCommonTree3',
    type: 'gltfModel',
    path: '/assets/models/quaternius/CommonTree_3.glb',
  },
  {
    id: 'natureRockA',
    type: 'gltfModel',
    path: '/assets/models/nature/rock_largeA.glb',
  },
  {
    id: 'natureRockC',
    type: 'gltfModel',
    path: '/assets/models/nature/rock_largeC.glb',
  },
  {
    id: 'natureStoneB',
    type: 'gltfModel',
    path: '/assets/models/nature/stone_largeB.glb',
  },
];

export default ASSETS;

/**
 * Asset Type Reference:
 *
 * - 'texture'                      → Standard 2D textures (JPG, PNG) - diffuse maps, normal maps, AO maps, etc.
 * - 'cubeMap'                      → Environment maps (6 faces: px, nx, py, ny, pz, nz)
 * - 'HDRITexture'                  → High Dynamic Range images (.hdr, .exr) for realistic lighting
 * - 'gltfModel'                    → Uncompressed glTF/GLB 3D models
 * - 'gltfModelDracoCompressed'     → glTF/GLB with Draco geometry compression
 * - 'gltfModelKTX2Compressed'      → glTF/GLB with KTX2 texture compression
 * - 'gltfModelDracoKTX2Compressed' → glTF/GLB with Draco geometry + KTX2 texture compression
 * - 'font'                         → Three.js JSON fonts for 3D text
 * - 'audio'                        → Audio files (MP3, OGG, WAV) decoded via Web Audio API
 *
 * Note: All types are handled by ResourceLoader.class.js with THREE.LoadingManager
 */
