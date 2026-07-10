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

// Audio CC0 de Kenney (Fase 5, paso 2 — ver public/assets/audio/LICENSE.md).
// El id ES el nombre del fichero: soundMap.js referencia estos ids y el
// ajuste fino post-escucha se hace allí, no aquí.
const AUDIO_FILES = [
  // Impact Sounds — golpes
  'impactPunch_medium_000',
  'impactPunch_medium_001',
  'impactPunch_medium_002',
  'impactPunch_medium_003',
  'impactPunch_medium_004',
  'impactPunch_heavy_000',
  'impactPunch_heavy_001',
  'impactPunch_heavy_002',
  'impactSoft_heavy_000',
  'impactSoft_heavy_001',
  'impactSoft_heavy_002',
  'impactSoft_heavy_003',
  'impactPlank_medium_000',
  'impactPlank_medium_001',
  'impactPlank_medium_002',
  // Interface Sounds — UI
  'question_001',
  'click_001',
  'click_002',
  'confirmation_001',
  'confirmation_002',
  'error_004',
  'toggle_001',
  // RPG Audio — carácter medieval
  'knifeSlice',
  'knifeSlice2',
  'drawKnife1',
  'drawKnife2',
  'drawKnife3',
  'creak1',
  'creak2',
  'creak3',
  // Music Jingles — puntuación emocional
  'jingles_PIZZI01',
  'jingles_PIZZI03',
  'jingles_PIZZI07',
  'jingles_SAX03',
  'jingles_SAX05',
  'jingles_SAX16',
  // ── TEMPORAL: candidatos del comparador de sonidos (SoundComparePreview).
  // Tras la elección de Charly: hornear el ganador en soundMap.js y borrar
  // de aquí y de disco los perdedores (mismo método que paletas/árboles).
  'impactMetal_heavy_000',
  'impactMetal_heavy_001',
  'impactMetal_heavy_002',
  'impactMetal_heavy_003',
  'impactMetal_heavy_004',
  'impactPlate_heavy_000',
  'impactPlate_heavy_001',
  'impactPlate_heavy_002',
  'impactPlate_heavy_003',
  'impactPlate_heavy_004',
  'impactBell_heavy_000',
  'jingles_STEEL00',
  'jingles_STEEL13',
];
for (const name of AUDIO_FILES) {
  ASSETS.push({ id: name, type: 'audio', path: `/assets/audio/${name}.ogg` });
}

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
