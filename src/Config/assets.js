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
  // Props de ambiente, set "Bosque mixto" (Fase 5.1): Kenney Nature Kit +
  // Quaternius Stylized Nature MegaKit, ambos CC0 — ver LICENSE.md de
  // models/nature/ y models/quaternius/.
  {
    id: 'natureTreeFat',
    type: 'gltfModel',
    path: '/assets/models/nature/tree_fat.glb',
  },
  {
    id: 'quatCommonTree1',
    type: 'gltfModel',
    path: '/assets/models/quaternius/CommonTree_1.glb',
  },
  {
    id: 'quatCommonTree3',
    type: 'gltfModel',
    path: '/assets/models/quaternius/CommonTree_3.glb',
  },
  // Casas del anillo de exploración (KayKit Medieval Hexagon FREE, CC0 —
  // ver models/kaykit-town/LICENSE.md)
  {
    id: 'kaykitHomeA',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/building_home_A_red.glb',
  },
  {
    id: 'kaykitHomeB',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/building_home_B_red.glb',
  },
  {
    id: 'kaykitTavern',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/building_tavern_red.glb',
  },
  {
    id: 'kaykitWell',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/building_well_red.glb',
  },
  {
    id: 'kaykitWindmill',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/building_windmill_red.glb',
  },
  // Vestido de la aldea: props KayKit hexagon (mismo LICENSE.md de
  // kaykit-town) + cercas/farol/carreta del Kenney Fantasy Town Kit
  // (CC0 — ver models/fantasy-town/LICENSE.md)
  {
    id: 'kaykitBarrel',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/barrel.glb',
  },
  {
    id: 'kaykitCrateBig',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/crate_A_big.glb',
  },
  {
    id: 'kaykitCrateOpen',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/crate_open.glb',
  },
  {
    id: 'kaykitSack',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/sack.glb',
  },
  {
    id: 'kaykitLumber',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/resource_lumber.glb',
  },
  {
    id: 'kaykitWheelbarrow',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/wheelbarrow.glb',
  },
  // Estanque decorativo (KayKit hexagon, mismo LICENSE.md)
  {
    id: 'kaykitWaterlily',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/waterlily_A.glb',
  },
  {
    id: 'kaykitWaterplant',
    type: 'gltfModel',
    path: '/assets/models/kaykit-town/waterplant_A.glb',
  },
  {
    id: 'ftFence',
    type: 'gltfModel',
    path: '/assets/models/fantasy-town/fence.glb',
  },
  {
    id: 'ftLantern',
    type: 'gltfModel',
    path: '/assets/models/fantasy-town/lantern.glb',
  },
  {
    id: 'ftCart',
    type: 'gltfModel',
    path: '/assets/models/fantasy-town/cart.glb',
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
