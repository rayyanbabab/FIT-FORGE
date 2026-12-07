import * as THREE from 'three';
import type { AnimationClipName, MuscleGroup } from '@/data/exerciseClipMap';

export type CharacterSkinTheme = 'athletic_warm' | 'pro_bronze' | 'cyber_obsidian';

export interface RigPoseInput {
  clip: AnimationClipName;
  variant?: string;
  time: number;
  sprintMode?: boolean;
}

export interface RigPoseMetrics {
  contraction: number; // 0..1 peak muscular effort for synchronized shader glow
  usesWeights: boolean;
}

export const MUSCLE_ORDER: MuscleGroup[] = [
  'chest',
  'back_lats',
  'shoulders',
  'biceps',
  'triceps',
  'abs',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
  'forearms',
];

export const DEBUG_MUSCLE_COLORS: Record<MuscleGroup, number> = {
  chest: 0xef4444,
  back_lats: 0x22c55e,
  shoulders: 0x3b82f6,
  biceps: 0xa855f7,
  triceps: 0xec4899,
  abs: 0xf59e0b,
  glutes: 0x14b8a6,
  quads: 0xf97316,
  hamstrings: 0x06b6d4,
  calves: 0x84cc16,
  forearms: 0x6366f1,
};

export const SKIN_THEME_PALETTES: Record<
  CharacterSkinTheme,
  {
    label: string;
    skinHex: number;
    skinRoughness: number;
    skinMetalness: number;
    shortsHex: number;
    shortsRoughness: number;
    shortsMetalness: number;
  }
> = {
  athletic_warm: {
    label: 'Kulit Atletis Natural',
    skinHex: 0xc48a68,
    skinRoughness: 0.50,
    skinMetalness: 0.03,
    shortsHex: 0x14161f,
    shortsRoughness: 0.82,
    shortsMetalness: 0.08,
  },
  pro_bronze: {
    label: 'Perunggu Kompetisi Pro',
    skinHex: 0x9e6342,
    skinRoughness: 0.44,
    skinMetalness: 0.06,
    shortsHex: 0x101218,
    shortsRoughness: 0.78,
    shortsMetalness: 0.1,
  },
  cyber_obsidian: {
    label: 'Cyber-Anatomy Obsidian',
    skinHex: 0x222631,
    skinRoughness: 0.34,
    skinMetalness: 0.58,
    shortsHex: 0x0d0f14,
    shortsRoughness: 0.5,
    shortsMetalness: 0.35,
  },
};

/**
 * Maps sub-material names embedded in athlete.glb (and custom anatomical meshes)
 * to FitForge's canonical MuscleGroup identifiers.
 */
export function resolveMuscleGroupFromMaterialName(matName: string): {
  muscle: MuscleGroup | null;
  isShorts: boolean;
  isSkin: boolean;
} {
  const n = (matName || '').toLowerCase();
  const isShorts = n.includes('shorts') || n.includes('apparel') || n.includes('pants');

  if (n.includes('chest') || n.includes('pec')) return { muscle: 'chest', isShorts, isSkin: !isShorts };
  if (
    n.includes('lat') ||
    n.includes('upperback') ||
    n.includes('lowerback') ||
    n.includes('trap') ||
    n.includes('back')
  ) {
    return { muscle: 'back_lats', isShorts, isSkin: !isShorts };
  }
  if (n.includes('delt') || n.includes('shoulder')) return { muscle: 'shoulders', isShorts, isSkin: !isShorts };
  if (n.includes('bicep')) return { muscle: 'biceps', isShorts, isSkin: !isShorts };
  if (n.includes('tricep')) return { muscle: 'triceps', isShorts, isSkin: !isShorts };
  if (n.includes('forearm') || n.includes('brach')) return { muscle: 'forearms', isShorts, isSkin: !isShorts };
  if (n.includes('abs') || n.includes('oblique') || n.includes('core')) {
    return { muscle: 'abs', isShorts, isSkin: !isShorts };
  }
  if (n.includes('glute') || n.includes('abductor')) return { muscle: 'glutes', isShorts, isSkin: !isShorts };
  if (n.includes('quad') || n.includes('adductor')) return { muscle: 'quads', isShorts, isSkin: !isShorts };
  if (n.includes('ham')) return { muscle: 'hamstrings', isShorts, isSkin: !isShorts };
  if (n.includes('calf') || n.includes('calves') || n.includes('gastroc')) {
    return { muscle: 'calves', isShorts, isSkin: !isShorts };
  }
  if (isShorts) return { muscle: null, isShorts: true, isSkin: false };
  if (n.includes('skin') || n === '_body') return { muscle: null, isShorts: false, isSkin: true };
  return { muscle: null, isShorts: false, isSkin: false };
}

export interface ReactiveMuscleMaterialEntry {
  material: THREE.MeshStandardMaterial;
  muscle: MuscleGroup | null;
  isShorts: boolean;
  isSkin: boolean;
  uniforms: {
    uTime: { value: number };
    uContraction: { value: number };
    uPrimaryWeight: { value: number };
    uSecondaryWeight: { value: number };
    uHoverWeight: { value: number };
    uDebugMode: { value: number };
    uDebugColor: { value: THREE.Color };
    uPrimaryLow: { value: THREE.Color };
    uPrimaryHigh: { value: THREE.Color };
    uSecondaryCol: { value: THREE.Color };
  };
}

/**
 * Builds a calibrated Linear-sRGB PBR MeshStandardMaterial with anatomical shading
 * preservation and rich crimson-red / amber muscle activation (never washed-out yellow).
 */
export function createReactiveAnatomicalMaterial(
  muscle: MuscleGroup | null,
  isShorts: boolean,
  theme: CharacterSkinTheme = 'athletic_warm'
): ReactiveMuscleMaterialEntry {
  const palette = SKIN_THEME_PALETTES[theme];
  const baseHex = isShorts ? palette.shortsHex : palette.skinHex;

  // THREE.Color automatically converts hex from sRGB to Linear-sRGB when uploaded to WebGL uniforms!
  const uniforms = {
    uTime: { value: 0 },
    uContraction: { value: 0.5 },
    uPrimaryWeight: { value: 0 },
    uSecondaryWeight: { value: 0 },
    uHoverWeight: { value: 0 },
    uDebugMode: { value: 0 },
    uDebugColor: { value: new THREE.Color(muscle ? DEBUG_MUSCLE_COLORS[muscle] : 0x64748b) },
    uPrimaryLow: { value: new THREE.Color(0xdc2626) },   // Deep athletic crimson
    uPrimaryHigh: { value: new THREE.Color(0xea580c) },  // Rich fiery vermilion-orange
    uSecondaryCol: { value: new THREE.Color(0xd97706) }, // Warm stabilizer amber
  };

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseHex),
    roughness: isShorts ? palette.shortsRoughness : palette.skinRoughness,
    metalness: isShorts ? palette.shortsMetalness : palette.skinMetalness,
    polygonOffset: isShorts,
    polygonOffsetFactor: isShorts ? -1 : 0,
    polygonOffsetUnits: isShorts ? -1 : 0,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uContraction = uniforms.uContraction;
    shader.uniforms.uPrimaryWeight = uniforms.uPrimaryWeight;
    shader.uniforms.uSecondaryWeight = uniforms.uSecondaryWeight;
    shader.uniforms.uHoverWeight = uniforms.uHoverWeight;
    shader.uniforms.uDebugMode = uniforms.uDebugMode;
    shader.uniforms.uDebugColor = uniforms.uDebugColor;
    shader.uniforms.uPrimaryLow = uniforms.uPrimaryLow;
    shader.uniforms.uPrimaryHigh = uniforms.uPrimaryHigh;
    shader.uniforms.uSecondaryCol = uniforms.uSecondaryCol;

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uContraction;
      uniform float uPrimaryWeight;
      uniform float uSecondaryWeight;
      uniform float uHoverWeight;
      uniform float uDebugMode;
      uniform vec3 uDebugColor;
      uniform vec3 uPrimaryLow;
      uniform vec3 uPrimaryHigh;
      uniform vec3 uSecondaryCol;
      ` + shader.fragmentShader;

    // Tint diffuse BEFORE lighting so 3D anatomical muscle contours, valleys & shadows stay crisp!
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      if (uDebugMode > 0.5) {
        diffuseColor.rgb = uDebugColor;
      } else {
        float cPulse = 0.35 + 0.65 * uContraction;
        vec3 activePrimary = mix(uPrimaryLow, uPrimaryHigh, cPulse * 0.65);
        if (uPrimaryWeight > 0.01) {
          diffuseColor.rgb = mix(diffuseColor.rgb, activePrimary, uPrimaryWeight * 0.84);
        } else if (uSecondaryWeight > 0.01) {
          diffuseColor.rgb = mix(diffuseColor.rgb, uSecondaryCol, uSecondaryWeight * 0.68);
        }
      }
      `
    );

    // Add restrained Fresnel subsurface rim radiance so active muscles glow without ACES yellow blowout
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      vec3 viewDir = normalize(vViewPosition);
      float fresnel = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 2.3);

      if (uDebugMode > 0.5) {
        totalEmissiveRadiance += uDebugColor * (0.18 + 0.22 * fresnel);
      } else {
        float cPulse = 0.35 + 0.65 * uContraction;
        vec3 activePrimary = mix(uPrimaryLow, uPrimaryHigh, cPulse * 0.55);

        if (uPrimaryWeight > 0.01) {
          totalEmissiveRadiance += activePrimary * (0.14 + 0.18 * cPulse + 0.32 * fresnel) * uPrimaryWeight;
        } else if (uSecondaryWeight > 0.01) {
          totalEmissiveRadiance += uSecondaryCol * (0.09 + 0.20 * fresnel) * uSecondaryWeight;
        }

        if (uHoverWeight > 0.01) {
          totalEmissiveRadiance += uPrimaryHigh * (0.16 + 0.42 * fresnel) * uHoverWeight;
        }
      }
      `
    );
  };

  return {
    material,
    muscle,
    isShorts,
    isSkin: !isShorts,
    uniforms,
  };
}

export function applyThemeToReactiveMaterials(
  entries: ReactiveMuscleMaterialEntry[],
  theme: CharacterSkinTheme
) {
  const palette = SKIN_THEME_PALETTES[theme];
  for (const entry of entries) {
    if (entry.isShorts) {
      entry.material.color.setHex(palette.shortsHex);
      entry.material.roughness = palette.shortsRoughness;
      entry.material.metalness = palette.shortsMetalness;
    } else if (entry.isSkin) {
      entry.material.color.setHex(palette.skinHex);
      entry.material.roughness = palette.skinRoughness;
      entry.material.metalness = palette.skinMetalness;
    }
  }
}

export function updateReactiveMuscleMaterials(
  entries: ReactiveMuscleMaterialEntry[],
  opts: {
    dt: number;
    simTime: number;
    contraction: number;
    primaryMuscles: MuscleGroup[];
    secondaryMuscles: MuscleGroup[];
    hoveredMuscle?: MuscleGroup | null;
    debugMuscleMask?: boolean;
    theme?: CharacterSkinTheme;
  }
) {
  const alpha = opts.dt <= 0.0005 ? 1.0 : 1 - Math.exp(-9 * opts.dt);
  const palette = SKIN_THEME_PALETTES[opts.theme || 'athletic_warm'];

  for (const entry of entries) {
    const u = entry.uniforms;
    u.uTime.value = opts.simTime;
    u.uContraction.value += (opts.contraction - u.uContraction.value) * alpha;
    u.uDebugMode.value = opts.debugMuscleMask ? 1.0 : 0.0;

    const m = entry.muscle;
    const targetPrimary = m && opts.primaryMuscles.includes(m) ? 1.0 : 0.0;
    const targetSecondary =
      m && !targetPrimary && opts.secondaryMuscles.includes(m) ? 1.0 : 0.0;
    const targetHover = m && opts.hoveredMuscle === m ? 1.0 : 0.0;

    u.uPrimaryWeight.value += (targetPrimary - u.uPrimaryWeight.value) * alpha;
    u.uSecondaryWeight.value += (targetSecondary - u.uSecondaryWeight.value) * alpha;
    u.uHoverWeight.value += (targetHover - u.uHoverWeight.value) * alpha;

    // Keep base material color synced to skin/shorts theme and emissiveIntensity at 0
    // so Three.js does NOT double-add emissive radiance on top of our GLSL shader!
    const baseHex = entry.isShorts ? palette.shortsHex : palette.skinHex;
    entry.material.color.setHex(baseHex);
    entry.material.emissive.setHex(0x000000);
    entry.material.emissiveIntensity = 0;
  }
}

// ============================================================================
// HUMANOID SKELETAL RIG & ANALYTICAL 2-BONE IK ENGINE
// ============================================================================

export type RigBoneSlot =
  | 'hips'
  | 'spine1'
  | 'spine2'
  | 'spine3'
  | 'neck'
  | 'head'
  | 'clavicleL'
  | 'upperArmL'
  | 'lowerArmL'
  | 'handL'
  | 'clavicleR'
  | 'upperArmR'
  | 'lowerArmR'
  | 'handR'
  | 'thighL'
  | 'calfL'
  | 'footL'
  | 'toeL'
  | 'thighR'
  | 'calfR'
  | 'footR'
  | 'toeR';

const BONE_ALIASES: Record<RigBoneSlot, string[]> = {
  hips: ['pelvis', 'hips', 'mixamorighips', 'bip01_pelvis', 'hip'],
  spine1: ['spine_01', 'spine', 'mixamorigspine', 'spine1_M'],
  spine2: ['spine_02', 'spine1', 'mixamorigspine1'],
  spine3: ['spine_03', 'spine2', 'mixamorigspine2', 'chest', 'upperchest'],
  neck: ['neck_01', 'neck', 'mixamorigneck'],
  head: ['head', 'mixamorighead'],
  clavicleL: ['clavicle_l', 'leftshoulder', 'mixamorigleftshoulder', 'shoulder_l'],
  upperArmL: ['upperarm_l', 'leftarm', 'mixamorigleftarm', 'arm_l'],
  lowerArmL: ['lowerarm_l', 'leftforearm', 'mixamorigleftforearm', 'forearm_l'],
  handL: ['hand_l', 'lefthand', 'mixamoriglefthand'],
  clavicleR: ['clavicle_r', 'rightshoulder', 'mixamorigrightshoulder', 'shoulder_r'],
  upperArmR: ['upperarm_r', 'rightarm', 'mixamorigrightarm', 'arm_r'],
  lowerArmR: ['lowerarm_r', 'rightforearm', 'mixamorigrightforearm', 'forearm_r'],
  handR: ['hand_r', 'righthand', 'mixamorigrighthand'],
  thighL: ['thigh_l', 'leftupleg', 'mixamorigleftupleg', 'upleg_l'],
  calfL: ['calf_l', 'leftleg', 'mixamorigleftleg', 'leg_l', 'shin_l'],
  footL: ['foot_l', 'leftfoot', 'mixamorigleftfoot'],
  toeL: ['ball_l', 'lefttoebase', 'mixamoriglefttoebase', 'toe_l'],
  thighR: ['thigh_r', 'rightupleg', 'mixamorigrightupleg', 'upleg_r'],
  calfR: ['calf_r', 'rightleg', 'mixamorigrightleg', 'leg_r', 'shin_r'],
  footR: ['foot_r', 'rightfoot', 'mixamorigrightfoot'],
  toeR: ['ball_r', 'righttoebase', 'mixamorigrighttoebase', 'toe_r'],
};

interface CalibratedBone {
  obj: THREE.Object3D;
  bindLocalPos: THREE.Vector3;
  bindLocalQuat: THREE.Quaternion;
  bindCharPos: THREE.Vector3;
  bindCharQuat: THREE.Quaternion;
  bindFrameQuat: THREE.Quaternion;
}

interface FingerBoneBind {
  obj: THREE.Object3D;
  bindLocalQuat: THREE.Quaternion;
  bindCharQuat: THREE.Quaternion;
  localCurlAxis: THREE.Vector3;
  side: -1 | 1;
  isThumb: boolean;
}

export interface HumanoidRig {
  modelRoot: THREE.Group;
  bones: Partial<Record<RigBoneSlot, CalibratedBone>>;
  fingers: FingerBoneBind[];
  reactiveMaterials: ReactiveMuscleMaterialEntry[];
  meshMaterialMuscles: Map<THREE.Mesh, Array<MuscleGroup | null>>;
  dumbbellL: THREE.Group | null;
  dumbbellR: THREE.Group | null;
  metrics: {
    standingHipsY: number;
    torsoLen: number;
    upperArmLen: number;
    lowerArmLen: number;
    thighLen: number;
    calfLen: number;
    ankleHeight: number;
    shoulderHalfWidth: number;
    hipHalfWidth: number;
  };
}

function makeOrthonormalFrameQuat(dir: THREE.Vector3, poleHint: THREE.Vector3): THREE.Quaternion {
  const u = dir.clone().normalize();
  let w = new THREE.Vector3().crossVectors(u, poleHint);
  if (w.lengthSq() < 1e-5) {
    const fallback = Math.abs(u.x) < 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    w = new THREE.Vector3().crossVectors(u, fallback);
  }
  w.normalize();
  // Right-handed SO(3) basis (det = +1): u = bone direction, n = poleHint orthogonalized to u, w = u x n
  const n = new THREE.Vector3().crossVectors(w, u).normalize();
  const mat = new THREE.Matrix4().makeBasis(u, n, w);
  return new THREE.Quaternion().setFromRotationMatrix(mat);
}

/**
 * Analytical 2-Bone IK solver using the Law of Cosines.
 * Returns the exact middle joint (elbow or knee) position in character space.
 */
export function solveTwoBoneIK(
  rootPos: THREE.Vector3,
  targetPos: THREE.Vector3,
  len1: number,
  len2: number,
  poleDir: THREE.Vector3
): THREE.Vector3 {
  const delta = targetPos.clone().sub(rootPos);
  const rawDist = delta.length();
  const minDist = Math.abs(len1 - len2) + 0.015;
  const maxDist = (len1 + len2) * 0.996;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  const dir = rawDist > 1e-5 ? delta.clone().divideScalar(rawDist) : new THREE.Vector3(0, -1, 0);

  let bendDir = poleDir.clone().addScaledVector(dir, -poleDir.dot(dir));
  if (bendDir.lengthSq() < 1e-5) {
    const fallback = Math.abs(dir.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    bendDir = fallback.addScaledVector(dir, -fallback.dot(dir));
  }
  bendDir.normalize();

  const cosA = THREE.MathUtils.clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  return rootPos
    .clone()
    .addScaledVector(dir, len1 * cosA)
    .addScaledVector(bendDir, len1 * sinA);
}

/**
 * Creates a sleek procedural 3D gym dumbbell prop for weighted exercise variants.
 */
export function createGymDumbbellProp(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'FitForge_DumbbellProp';

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.22,
    metalness: 0.92,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x14151a,
    roughness: 0.65,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.35,
    metalness: 0.3,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 14), chromeMat);
  shaft.rotation.z = Math.PI / 2;
  group.add(shaft);

  [-0.095, 0.095].forEach((xPos) => {
    const innerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.026, 8), plateMat);
    innerPlate.rotation.z = Math.PI / 2;
    innerPlate.position.x = xPos;
    group.add(innerPlate);

    const outerPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.018, 8),
      plateMat
    );
    outerPlate.rotation.z = Math.PI / 2;
    outerPlate.position.x = xPos + Math.sign(xPos) * 0.021;
    group.add(outerPlate);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.004, 8, 20), accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = xPos + Math.sign(xPos) * 0.031;
    group.add(ring);
  });

  group.visible = false;
  return group;
}

export function buildHumanoidRig(
  importedObject: THREE.Object3D,
  options: {
    theme?: CharacterSkinTheme;
    castShadow?: boolean;
    attachProps?: boolean;
    targetHeight?: number;
  } = {}
): HumanoidRig | null {
  const theme = options.theme ?? 'athletic_warm';
  const castShadow = options.castShadow ?? true;
  const targetHeight = options.targetHeight ?? 1.78;

  const wrapper = new THREE.Group();
  wrapper.name = 'FitForge_CharacterRoot';
  wrapper.add(importedObject);
  wrapper.updateMatrixWorld(true);

  const nodeByLower = new Map<string, THREE.Object3D>();
  const allNodes: THREE.Object3D[] = [];
  importedObject.traverse((obj) => {
    allNodes.push(obj);
    if (obj.name) {
      const clean = obj.name.toLowerCase().replace(/^.*:/, '');
      if (!nodeByLower.has(clean)) {
        nodeByLower.set(clean, obj);
      }
    }
  });

  const foundObjects: Partial<Record<RigBoneSlot, THREE.Object3D>> = {};
  (Object.keys(BONE_ALIASES) as RigBoneSlot[]).forEach((slot) => {
    for (const alias of BONE_ALIASES[slot]) {
      const hit = nodeByLower.get(alias.toLowerCase());
      if (hit) {
        foundObjects[slot] = hit;
        break;
      }
    }
  });

  const hasCoreRig = Boolean(
    foundObjects.hips &&
      foundObjects.upperArmL &&
      foundObjects.lowerArmL &&
      foundObjects.upperArmR &&
      foundObjects.lowerArmR &&
      foundObjects.thighL &&
      foundObjects.calfL &&
      foundObjects.thighR &&
      foundObjects.calfR
  );

  // Normalize height using true skeletal landmarks (immune to Z-up SkinnedMesh bbox distortion)
  if (hasCoreRig && foundObjects.head) {
    const headPos = foundObjects.head.getWorldPosition(new THREE.Vector3());
    const footCandidates = [
      foundObjects.toeL,
      foundObjects.toeR,
      foundObjects.footL,
      foundObjects.footR,
    ].filter(Boolean) as THREE.Object3D[];

    let minY = 0;
    if (footCandidates.length > 0) {
      minY = Math.min(...footCandidates.map((f) => f.getWorldPosition(new THREE.Vector3()).y));
      const hasToes = Boolean(foundObjects.toeL || foundObjects.toeR);
      minY -= hasToes ? 0.012 : 0.075;
    }

    const estTopY = headPos.y + 0.125;
    const rawHeight = Math.max(0.2, estTopY - minY);
    const scale = targetHeight / rawHeight;
    importedObject.scale.multiplyScalar(scale);
    wrapper.updateMatrixWorld(true);

    const hipsPos = foundObjects.hips!.getWorldPosition(new THREE.Vector3());
    const postMinY =
      footCandidates.length > 0
        ? Math.min(...footCandidates.map((f) => f.getWorldPosition(new THREE.Vector3()).y)) -
          (foundObjects.toeL || foundObjects.toeR ? 0.012 : 0.075)
        : 0;

    importedObject.position.x -= hipsPos.x;
    importedObject.position.z -= hipsPos.z;
    importedObject.position.y -= postMinY;
    wrapper.updateMatrixWorld(true);
  } else {
    const bbox = new THREE.Box3().setFromObject(importedObject);
    const size = bbox.getSize(new THREE.Vector3());
    if (size.y > 0.001) {
      importedObject.scale.multiplyScalar(targetHeight / size.y);
      wrapper.updateMatrixWorld(true);
      const reBox = new THREE.Box3().setFromObject(importedObject);
      const center = reBox.getCenter(new THREE.Vector3());
      importedObject.position.set(-center.x, -reBox.min.y, -center.z);
      wrapper.updateMatrixWorld(true);
    }
  }

  // Upgrade & bind multi-primitive anatomical sub-materials
  const reactiveMaterials: ReactiveMuscleMaterialEntry[] = [];
  const matCache = new Map<string, ReactiveMuscleMaterialEntry>();
  const meshMaterialMuscles = new Map<THREE.Mesh, Array<MuscleGroup | null>>();

  importedObject.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    mesh.frustumCulled = false;

    const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const muscleSlots: Array<MuscleGroup | null> = [];

    const nextMats = rawMats.map((origMat) => {
      const stdMat = origMat as THREE.MeshStandardMaterial | undefined;
      if (stdMat && stdMat.map) {
        stdMat.map.colorSpace = THREE.SRGBColorSpace;
        if (stdMat.normalMap) stdMat.normalMap.colorSpace = THREE.NoColorSpace;
        if (stdMat.roughnessMap) stdMat.roughnessMap.colorSpace = THREE.NoColorSpace;
        stdMat.roughness = Math.max(0.42, stdMat.roughness ?? 0.55);
        stdMat.metalness = Math.min(0.08, stdMat.metalness ?? 0.02);
        stdMat.needsUpdate = true;
        muscleSlots.push(null);
        return stdMat;
      }

      const matName = stdMat?.name || mesh.name || 'M_Skin';
      const info = resolveMuscleGroupFromMaterialName(matName);
      const cacheKey = `${matName}::${info.muscle || 'none'}::${info.isShorts ? 'shorts' : 'skin'}`;
      let entry = matCache.get(cacheKey);
      if (!entry) {
        entry = createReactiveAnatomicalMaterial(info.muscle, info.isShorts, theme);
        entry.material.name = matName;
        matCache.set(cacheKey, entry);
        reactiveMaterials.push(entry);
      }
      muscleSlots.push(info.muscle);
      return entry.material;
    });

    mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
    meshMaterialMuscles.set(mesh, muscleSlots);
  });

  if (!hasCoreRig) {
    return null;
  }

  const bones: Partial<Record<RigBoneSlot, CalibratedBone>> = {};
  (Object.keys(foundObjects) as RigBoneSlot[]).forEach((slot) => {
    const obj = foundObjects[slot]!;
    bones[slot] = {
      obj,
      bindLocalPos: obj.position.clone(),
      bindLocalQuat: obj.quaternion.clone(),
      bindCharPos: obj.getWorldPosition(new THREE.Vector3()),
      bindCharQuat: obj.getWorldQuaternion(new THREE.Quaternion()),
      bindFrameQuat: new THREE.Quaternion(),
    };
  });

  const dirBetween = (a: RigBoneSlot, b: RigBoneSlot, fallback: THREE.Vector3) => {
    const ba = bones[a];
    const bb = bones[b];
    if (!ba || !bb) return fallback.clone().normalize();
    const v = bb.bindCharPos.clone().sub(ba.bindCharPos);
    return v.lengthSq() > 1e-6 ? v.normalize() : fallback.clone().normalize();
  };

  // Calibrate arm & hand frames (including exact dorsal back-of-hand normal from knuckles!)
  (['L', 'R'] as const).forEach((side) => {
    const uSlot = side === 'L' ? 'upperArmL' : 'upperArmR';
    const lSlot = side === 'L' ? 'lowerArmL' : 'lowerArmR';
    const hSlot = side === 'L' ? 'handL' : 'handR';
    const sign = side === 'L' ? 1 : -1;

    const uDir = dirBetween(uSlot, lSlot, new THREE.Vector3(sign, 0, 0));
    const lDir = dirBetween(lSlot, hSlot, uDir);

    const crossMag = new THREE.Vector3().crossVectors(uDir, lDir).length();
    const elbowBindPole =
      crossMag > 0.14
        ? uDir.clone().sub(lDir).normalize()
        : new THREE.Vector3(0, -0.15, -0.98).normalize();

    bones[uSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(uDir, elbowBindPole);
    bones[lSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(lDir, elbowBindPole);

    if (bones[hSlot]) {
      const midKnuckle =
        nodeByLower.get(side === 'L' ? 'middle_01_l' : 'middle_01_r') ||
        nodeByLower.get(side === 'L' ? 'lefthandmiddle1' : 'righthandmiddle1');
      const idxKnuckle =
        nodeByLower.get(side === 'L' ? 'index_01_l' : 'index_01_r') ||
        nodeByLower.get(side === 'L' ? 'lefthandindex1' : 'righthandindex1');
      const pnkKnuckle =
        nodeByLower.get(side === 'L' ? 'pinky_01_l' : 'pinky_01_r') ||
        nodeByLower.get(side === 'L' ? 'lefthandpinky1' : 'righthandpinky1');

      const hDir = midKnuckle
        ? midKnuckle.getWorldPosition(new THREE.Vector3()).sub(bones[hSlot]!.bindCharPos).normalize()
        : lDir.clone();

      let dorsalNormal = new THREE.Vector3(sign * 0.7, 0.7, 0).normalize();
      if (idxKnuckle && pnkKnuckle) {
        const radial = idxKnuckle
          .getWorldPosition(new THREE.Vector3())
          .sub(pnkKnuckle.getWorldPosition(new THREE.Vector3()))
          .normalize();
        // Dorsal (back-of-hand) normal: radial x hDir on Left hand, hDir x radial on Right hand
        const cross =
          side === 'L'
            ? new THREE.Vector3().crossVectors(radial, hDir)
            : new THREE.Vector3().crossVectors(hDir, radial);
        if (cross.lengthSq() > 1e-4) {
          dorsalNormal = cross.normalize();
        }
      }
      bones[hSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(hDir, dorsalNormal);
    }
  });

  // Calibrate leg & foot frames
  (['L', 'R'] as const).forEach((side) => {
    const tSlot = side === 'L' ? 'thighL' : 'thighR';
    const cSlot = side === 'L' ? 'calfL' : 'calfR';
    const fSlot = side === 'L' ? 'footL' : 'footR';
    const toeSlot = side === 'L' ? 'toeL' : 'toeR';

    const tDir = dirBetween(tSlot, cSlot, new THREE.Vector3(0, -1, 0));
    const cDir = dirBetween(cSlot, fSlot, new THREE.Vector3(0, -1, 0));
    const kneeBindPole = new THREE.Vector3(0, 0, 1);

    bones[tSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(tDir, kneeBindPole);
    bones[cSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(cDir, kneeBindPole);

    if (bones[fSlot]) {
      const fDir = bones[toeSlot]
        ? dirBetween(fSlot, toeSlot, new THREE.Vector3(0, -0.35, 0.94))
        : new THREE.Vector3(0, -0.35, 0.94).normalize();
      bones[fSlot]!.bindFrameQuat = makeOrthonormalFrameQuat(fDir, new THREE.Vector3(0, 1, 0));
    }
  });

  // Calibrate exact anatomical character-space finger curl axes from knuckle line
  const computeHandGripMetrics = (side: 'L' | 'R') => {
    const hBone = bones[side === 'L' ? 'handL' : 'handR'];
    const idxK =
      nodeByLower.get(side === 'L' ? 'index_01_l' : 'index_01_r') ||
      nodeByLower.get(side === 'L' ? 'lefthandindex1' : 'righthandindex1');
    const pnkK =
      nodeByLower.get(side === 'L' ? 'pinky_01_l' : 'pinky_01_r') ||
      nodeByLower.get(side === 'L' ? 'lefthandpinky1' : 'righthandpinky1');
    const midK =
      nodeByLower.get(side === 'L' ? 'middle_01_l' : 'middle_01_r') ||
      nodeByLower.get(side === 'L' ? 'lefthandmiddle1' : 'righthandmiddle1');

    if (hBone && idxK && pnkK && midK) {
      const idxPos = idxK.getWorldPosition(new THREE.Vector3());
      const pnkPos = pnkK.getWorldPosition(new THREE.Vector3());
      const midPos = midK.getWorldPosition(new THREE.Vector3());
      const wristPos = hBone.bindCharPos;

      const radial = idxPos.clone().sub(pnkPos).normalize(); // pinky -> index
      const hDir = midPos.clone().sub(wristPos).normalize();
      const palmNormal =
        side === 'L'
          ? new THREE.Vector3().crossVectors(hDir, radial).normalize()
          : new THREE.Vector3().crossVectors(radial, hDir).normalize();
      // Rotating +angle around curlAxisWorld curls finger u toward palmNormal!
      const curlAxisWorld = side === 'L' ? radial.clone().negate() : radial.clone();
      const gripCenterWorld = midPos
        .clone()
        .lerp(wristPos, 0.22)
        .addScaledVector(palmNormal, 0.024);
      return { curlAxisWorld, radial, palmNormal, gripCenterWorld };
    }
    return {
      curlAxisWorld: new THREE.Vector3(0, 0, side === 'L' ? -1 : 1),
      radial: new THREE.Vector3(0, 0, 1),
      palmNormal: new THREE.Vector3(side === 'L' ? -1 : 1, 0, 0),
      gripCenterWorld: hBone
        ? hBone.bindCharPos.clone().add(new THREE.Vector3(side === 'L' ? 0.05 : -0.05, -0.05, 0))
        : new THREE.Vector3(),
    };
  };

  const gripL = computeHandGripMetrics('L');
  const gripR = computeHandGripMetrics('R');

  const fingers: FingerBoneBind[] = [];
  const fingerPattern =
    /(index|middle|ring|pinky|thumb)_(01|02|03)_(l|r)|(lefthand|righthand)(index|middle|ring|pinky|thumb)(1|2|3)/i;
  for (const node of allNodes) {
    const clean = (node.name || '').toLowerCase().replace(/^.*:/, '');
    if (fingerPattern.test(clean) && !clean.endsWith('_end')) {
      const isLeft = clean.endsWith('_l') || clean.startsWith('lefthand');
      const isThumb = clean.includes('thumb');
      const bindCharQuat = node.getWorldQuaternion(new THREE.Quaternion());
      const grip = isLeft ? gripL : gripR;
      const worldAxis = isThumb
        ? grip.palmNormal.clone().addScaledVector(grip.curlAxisWorld, 0.6).normalize()
        : grip.curlAxisWorld;
      const localCurlAxis = worldAxis
        .clone()
        .applyQuaternion(bindCharQuat.clone().invert())
        .normalize();

      fingers.push({
        obj: node,
        bindLocalQuat: node.quaternion.clone(),
        bindCharQuat,
        localCurlAxis,
        side: isLeft ? 1 : -1,
        isThumb,
      });
    }
  }

  let dumbbellL: THREE.Group | null = null;
  let dumbbellR: THREE.Group | null = null;
  if (options.attachProps !== false && bones.handL && bones.handR) {
    dumbbellL = createGymDumbbellProp();
    dumbbellR = createGymDumbbellProp();

    const attachDumbbellToHand = (
      db: THREE.Group,
      handBone: CalibratedBone,
      grip: ReturnType<typeof computeHandGripMetrics>
    ) => {
      const handScale = handBone.obj.getWorldScale(new THREE.Vector3()).x || 1;
      db.scale.setScalar(1 / handScale);
      // Place dumbbell handle dead-center inside palm grip!
      const localGripPos = handBone.obj.worldToLocal(grip.gripCenterWorld.clone());
      db.position.copy(localGripPos);
      // Align dumbbell's local +X shaft along the hand's knuckle line (radial axis)
      const localShaftDir = grip.radial
        .clone()
        .applyQuaternion(handBone.bindCharQuat.clone().invert())
        .normalize();
      db.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), localShaftDir);
      handBone.obj.add(db);
    };

    attachDumbbellToHand(dumbbellL, bones.handL, gripL);
    attachDumbbellToHand(dumbbellR, bones.handR, gripR);
  }

  const upperArmLen = bones.upperArmL!.bindCharPos.distanceTo(bones.lowerArmL!.bindCharPos);
  const lowerArmLen = bones.lowerArmL!.bindCharPos.distanceTo(
    bones.handL
      ? bones.handL.bindCharPos
      : bones.lowerArmL!.bindCharPos.clone().add(new THREE.Vector3(0, -0.25, 0))
  );
  const thighLen = bones.thighL!.bindCharPos.distanceTo(bones.calfL!.bindCharPos);
  const calfLen = bones.calfL!.bindCharPos.distanceTo(
    bones.footL
      ? bones.footL.bindCharPos
      : bones.calfL!.bindCharPos.clone().add(new THREE.Vector3(0, -0.43, 0))
  );
  const ankleHeight = bones.footL ? Math.max(0.055, bones.footL.bindCharPos.y) : 0.08;
  const torsoLen = Math.max(
    0.42,
    bones.upperArmL!.bindCharPos.y - bones.hips!.bindCharPos.y
  );

  return {
    modelRoot: wrapper,
    bones,
    fingers,
    reactiveMaterials,
    meshMaterialMuscles,
    dumbbellL,
    dumbbellR,
    metrics: {
      standingHipsY: bones.hips!.bindCharPos.y,
      torsoLen,
      upperArmLen,
      lowerArmLen,
      thighLen,
      calfLen,
      ankleHeight,
      shoulderHalfWidth: Math.max(0.16, Math.abs(bones.upperArmL!.bindCharPos.x)),
      hipHalfWidth: Math.max(0.085, Math.abs(bones.thighL!.bindCharPos.x)),
    },
  };
}

// ============================================================================
// BIOMECHANICAL POSE & IK APPLICATION
// ============================================================================

const _rootWorldQuat = new THREE.Quaternion();
const _rootWorldQuatInv = new THREE.Quaternion();
const _parentWorldQuat = new THREE.Quaternion();
const _parentCharQuat = new THREE.Quaternion();
const _targetCharQuat = new THREE.Quaternion();
const _deltaQuat = new THREE.Quaternion();
const _worldTargetVec = new THREE.Vector3();

function getRootWorldQuat(rig: HumanoidRig) {
  rig.modelRoot.getWorldQuaternion(_rootWorldQuat);
  _rootWorldQuatInv.copy(_rootWorldQuat).invert();
}

function setBoneCharDeltaQuat(rig: HumanoidRig, slot: RigBoneSlot, charDelta: THREE.Quaternion) {
  const b = rig.bones[slot];
  if (!b || !b.obj.parent) return;
  b.obj.parent.updateWorldMatrix(true, false);

  if (slot === 'hips') {
    b.obj.parent.getWorldQuaternion(_parentWorldQuat);
    _parentCharQuat.copy(_rootWorldQuatInv).multiply(_parentWorldQuat);
    _targetCharQuat.copy(charDelta).multiply(b.bindCharQuat);
    b.obj.quaternion.copy(_parentCharQuat).invert().multiply(_targetCharQuat);
  } else {
    const parentBindWorld = b.bindCharQuat.clone().multiply(b.bindLocalQuat.clone().invert());
    b.obj.quaternion
      .copy(parentBindWorld)
      .invert()
      .multiply(charDelta)
      .multiply(b.bindCharQuat);
  }
  b.obj.updateMatrixWorld(false);
}

function setBoneCharEuler(rig: HumanoidRig, slot: RigBoneSlot, rx: number, ry: number, rz: number) {
  _deltaQuat.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  setBoneCharDeltaQuat(rig, slot, _deltaQuat);
}

function setHipsCharPosition(rig: HumanoidRig, x: number, y: number, z: number) {
  const hips = rig.bones.hips;
  if (!hips || !hips.obj.parent) return;
  hips.obj.parent.updateWorldMatrix(true, false);
  _worldTargetVec.set(x, y, z);
  rig.modelRoot.localToWorld(_worldTargetVec);
  hips.obj.parent.worldToLocal(_worldTargetVec);
  hips.obj.position.copy(_worldTargetVec);
  hips.obj.updateMatrixWorld(false);
}

function getBoneCharPosition(rig: HumanoidRig, slot: RigBoneSlot): THREE.Vector3 {
  const b = rig.bones[slot];
  if (!b) return new THREE.Vector3();
  b.obj.updateWorldMatrix(true, false);
  const wp = b.obj.getWorldPosition(new THREE.Vector3());
  return rig.modelRoot.worldToLocal(wp);
}

function aimLimbBone(
  rig: HumanoidRig,
  slot: RigBoneSlot,
  targetDir: THREE.Vector3,
  poleHint: THREE.Vector3
) {
  const b = rig.bones[slot];
  if (!b || !b.obj.parent) return;
  b.obj.parent.updateWorldMatrix(true, false);
  b.obj.parent.getWorldQuaternion(_parentWorldQuat);
  _parentCharQuat.copy(_rootWorldQuatInv).multiply(_parentWorldQuat);

  const targetFrame = makeOrthonormalFrameQuat(targetDir, poleHint);
  const invBindFrame = b.bindFrameQuat.clone().invert();
  _targetCharQuat.copy(targetFrame).multiply(invBindFrame).multiply(b.bindCharQuat);

  b.obj.quaternion.copy(_parentCharQuat).invert().multiply(_targetCharQuat);
  b.obj.updateMatrixWorld(false);
}

function solveArmIK(
  rig: HumanoidRig,
  side: 'L' | 'R',
  handTargetChar: THREE.Vector3,
  elbowPoleDir: THREE.Vector3,
  handForwardDir?: THREE.Vector3,
  dorsalNormalHint?: THREE.Vector3
) {
  const uSlot = side === 'L' ? 'upperArmL' : 'upperArmR';
  const lSlot = side === 'L' ? 'lowerArmL' : 'lowerArmR';
  const hSlot = side === 'L' ? 'handL' : 'handR';

  const shoulderPos = getBoneCharPosition(rig, uSlot);
  const elbowPos = solveTwoBoneIK(
    shoulderPos,
    handTargetChar,
    rig.metrics.upperArmLen,
    rig.metrics.lowerArmLen,
    elbowPoleDir
  );

  const upperDir = elbowPos.clone().sub(shoulderPos).normalize();
  const lowerDir = handTargetChar.clone().sub(elbowPos).normalize();

  aimLimbBone(rig, uSlot, upperDir, elbowPoleDir);
  aimLimbBone(rig, lSlot, lowerDir, elbowPoleDir);

  if (rig.bones[hSlot]) {
    const fDir = handForwardDir ? handForwardDir.clone().normalize() : lowerDir;
    const dorsalHint = dorsalNormalHint || new THREE.Vector3(0, 1, 0);
    aimLimbBone(rig, hSlot, fDir, dorsalHint);
  }
}

function solveLegIK(
  rig: HumanoidRig,
  side: 'L' | 'R',
  ankleTargetChar: THREE.Vector3,
  kneePoleDir: THREE.Vector3,
  footForwardDir?: THREE.Vector3
) {
  const tSlot = side === 'L' ? 'thighL' : 'thighR';
  const cSlot = side === 'L' ? 'calfL' : 'calfR';
  const fSlot = side === 'L' ? 'footL' : 'footR';

  const hipPos = getBoneCharPosition(rig, tSlot);
  const kneePos = solveTwoBoneIK(
    hipPos,
    ankleTargetChar,
    rig.metrics.thighLen,
    rig.metrics.calfLen,
    kneePoleDir
  );

  const thighDir = kneePos.clone().sub(hipPos).normalize();
  const calfDir = ankleTargetChar.clone().sub(kneePos).normalize();

  aimLimbBone(rig, tSlot, thighDir, kneePoleDir);
  aimLimbBone(rig, cSlot, calfDir, kneePoleDir);

  if (rig.bones[fSlot]) {
    const sign = side === 'L' ? 1 : -1;
    const fDir = footForwardDir || new THREE.Vector3(sign * 0.14, -0.32, 0.94).normalize();
    aimLimbBone(rig, fSlot, fDir, new THREE.Vector3(0, 1, 0));
  }
}

function setArmFK(
  rig: HumanoidRig,
  side: 'L' | 'R',
  upperDir: THREE.Vector3,
  elbowBendRad: number,
  elbowPoleDir: THREE.Vector3,
  handDir?: THREE.Vector3,
  handDorsal?: THREE.Vector3
) {
  const uSlot = side === 'L' ? 'upperArmL' : 'upperArmR';
  const lSlot = side === 'L' ? 'lowerArmL' : 'lowerArmR';
  const hSlot = side === 'L' ? 'handL' : 'handR';

  const u = upperDir.clone().normalize();
  let w = new THREE.Vector3().crossVectors(u, elbowPoleDir);
  if (w.lengthSq() < 1e-5) w = new THREE.Vector3(1, 0, 0);
  w.normalize();
  const n = new THREE.Vector3().crossVectors(w, u).normalize();

  const lowerDir = u
    .clone()
    .multiplyScalar(Math.cos(elbowBendRad))
    .addScaledVector(n, -Math.sin(elbowBendRad))
    .normalize();

  aimLimbBone(rig, uSlot, u, n);
  aimLimbBone(rig, lSlot, lowerDir, n);
  if (rig.bones[hSlot]) {
    const sign = side === 'L' ? 1 : -1;
    aimLimbBone(rig, hSlot, handDir || lowerDir, handDorsal || new THREE.Vector3(sign, 0.3, 0));
  }
}

function setLegFK(
  rig: HumanoidRig,
  side: 'L' | 'R',
  thighDir: THREE.Vector3,
  kneeBendRad: number,
  kneePoleDir: THREE.Vector3,
  footDir?: THREE.Vector3
) {
  const tSlot = side === 'L' ? 'thighL' : 'thighR';
  const cSlot = side === 'L' ? 'calfL' : 'calfR';
  const fSlot = side === 'L' ? 'footL' : 'footR';

  const u = thighDir.clone().normalize();
  let w = new THREE.Vector3().crossVectors(u, kneePoleDir);
  if (w.lengthSq() < 1e-5) w = new THREE.Vector3(1, 0, 0);
  w.normalize();
  const n = new THREE.Vector3().crossVectors(w, u).normalize();

  const calfDir = u
    .clone()
    .multiplyScalar(Math.cos(kneeBendRad))
    .addScaledVector(n, -Math.sin(kneeBendRad))
    .normalize();

  aimLimbBone(rig, tSlot, u, n);
  aimLimbBone(rig, cSlot, calfDir, n);
  if (rig.bones[fSlot]) {
    const defaultFoot = calfDir.clone().applyAxisAngle(w, 1.25).normalize();
    aimLimbBone(rig, fSlot, footDir || defaultFoot, new THREE.Vector3(0, 1, 0));
  }
}

function applyFingerCurl(rig: HumanoidRig, curlAmount: number) {
  for (const f of rig.fingers) {
    f.obj.quaternion.copy(f.bindLocalQuat);
    if (Math.abs(curlAmount) > 0.01) {
      const angle = f.isThumb ? curlAmount * 0.55 : curlAmount * 1.18;
      const qCurl = new THREE.Quaternion().setFromAxisAngle(f.localCurlAxis, angle);
      f.obj.quaternion.multiply(qCurl);
    }
  }
}

function resetRigToBind(rig: HumanoidRig) {
  (Object.keys(rig.bones) as RigBoneSlot[]).forEach((slot) => {
    const b = rig.bones[slot]!;
    b.obj.position.copy(b.bindLocalPos);
    b.obj.quaternion.copy(b.bindLocalQuat);
  });
  for (const f of rig.fingers) {
    f.obj.quaternion.copy(f.bindLocalQuat);
  }
  rig.modelRoot.updateMatrixWorld(true);
}

/**
 * Helper for straight-plank lower body (pushups, planks, burpee pushup phase):
 * Places pelvis along a rigid straight line pivoting from the grounded toes/ankles,
 * with locked straight knees (zero knee sag onto the floor!) and toes dorsiflexed on Y=0.
 */
function applyRigidPlankBody(
  rig: HumanoidRig,
  shoulderHeightAboveFloor: number,
  ankleZ = -0.80,
  ankleY = 0.14
) {
  const m = rig.metrics;
  const legLen = m.thighLen + m.calfLen; // ~0.89m
  const bodyLen = legLen + m.torsoLen;   // ~1.37m

  const sinAlpha = THREE.MathUtils.clamp(
    (shoulderHeightAboveFloor - ankleY) / bodyLen,
    0.08,
    0.65
  );
  const alpha = Math.asin(sinAlpha);
  const cosAlpha = Math.cos(alpha);

  // Target hip-socket height along the straight ankle -> shoulder line
  const hipSocketY = ankleY + legLen * sinAlpha;
  const hipSocketZ = ankleZ + legLen * cosAlpha;
  const plankPitch = Math.PI / 2 - alpha;

  // Compensate for bind-pose offset between pelvis/Hips origin and actual thigh socket (e.g. trainer.glb +0.07m Z)
  let offsetY = 0;
  let offsetZ = 0;
  if (rig.bones.hips && rig.bones.thighL) {
    const bindDelta = rig.bones.thighL.bindCharPos.clone().sub(rig.bones.hips.bindCharPos);
    bindDelta.x = 0;
    bindDelta.applyEuler(new THREE.Euler(plankPitch, 0, 0, 'YXZ'));
    offsetY = bindDelta.y;
    offsetZ = bindDelta.z;
  }

  const hipsY = hipSocketY - offsetY;
  const hipsZ = hipSocketZ - offsetZ;

  setHipsCharPosition(rig, 0, hipsY, hipsZ);
  setBoneCharEuler(rig, 'hips', plankPitch, 0, 0);
  setBoneCharEuler(rig, 'spine1', 0, 0, 0);
  setBoneCharEuler(rig, 'spine2', 0, 0, 0);
  setBoneCharEuler(rig, 'spine3', 0, 0, 0);

  const legDirL = new THREE.Vector3(0.03, -sinAlpha, -cosAlpha).normalize();
  const legDirR = new THREE.Vector3(-0.03, -sinAlpha, -cosAlpha).normalize();
  const kneeDownNormal = new THREE.Vector3(0, -cosAlpha, sinAlpha).normalize();
  const footPlantDir = new THREE.Vector3(0, -0.88, 0.48).normalize();

  setLegFK(rig, 'L', legDirL, 0.02, kneeDownNormal, footPlantDir);
  setLegFK(rig, 'R', legDirR, 0.02, kneeDownNormal, footPlantDir);

  return { alpha, hipsY, hipsZ, shoulderZ: hipSocketZ + m.torsoLen * cosAlpha };
}

export function applyHumanoidRigPose(rig: HumanoidRig, input: RigPoseInput): RigPoseMetrics {
  resetRigToBind(rig);
  getRootWorldQuat(rig);

  const { clip, time: t } = input;
  const variant = input.variant || 'standard';
  const m = rig.metrics;

  const wave = Math.sin(t * 3.1);
  const depth = 0.5 + 0.5 * wave; // 0 = top of rep, 1 = bottom of rep
  let contraction = depth;
  let usesWeights = false;
  let fingerCurl = 0.24;

  // -------------------------------------------------------------------------
  // 1. PUSH-UP / DIAMOND PUSH-UP / PIKE PUSH-UP / DIPS
  // -------------------------------------------------------------------------
  if (clip === 'pushup' || clip === 'diamond_pushup') {
    if (variant === 'tricep_ext') {
      contraction = 1 - depth;
      fingerCurl = 0.05;
      const dipY = THREE.MathUtils.lerp(0.56, 0.30, depth);
      setHipsCharPosition(rig, 0, dipY, 0.08);
      setBoneCharEuler(rig, 'hips', -0.15, 0, 0);
      setBoneCharEuler(rig, 'spine1', 0.1, 0, 0);
      setBoneCharEuler(rig, 'head', 0.08, 0, 0);

      solveLegIK(rig, 'L', new THREE.Vector3(0.15, m.ankleHeight, 0.68), new THREE.Vector3(0.08, 1, 0.4));
      solveLegIK(rig, 'R', new THREE.Vector3(-0.15, m.ankleHeight, 0.68), new THREE.Vector3(-0.08, 1, 0.4));
      solveArmIK(
        rig,
        'L',
        new THREE.Vector3(0.23, 0.24, -0.16),
        new THREE.Vector3(0.15, 0.25, -1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
      solveArmIK(
        rig,
        'R',
        new THREE.Vector3(-0.23, 0.24, -0.16),
        new THREE.Vector3(-0.15, 0.25, -1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
    } else if (variant === 'overhead_push') {
      contraction = depth;
      fingerCurl = 0.02;
      const hipsY = THREE.MathUtils.lerp(0.84, 0.72, depth);
      const hipsZ = THREE.MathUtils.lerp(-0.14, -0.04, depth);
      setHipsCharPosition(rig, 0, hipsY, hipsZ);
      setBoneCharEuler(rig, 'hips', 2.08 + depth * 0.14, 0, 0);
      setBoneCharEuler(rig, 'spine2', 0.12, 0, 0);
      setBoneCharEuler(rig, 'head', -0.55, 0, 0);

      solveLegIK(rig, 'L', new THREE.Vector3(0.16, 0.09, -0.58), new THREE.Vector3(0.05, 0.3, 1));
      solveLegIK(rig, 'R', new THREE.Vector3(-0.16, 0.09, -0.58), new THREE.Vector3(-0.05, 0.3, 1));
      solveArmIK(
        rig,
        'L',
        new THREE.Vector3(0.30, 0.04, 0.42),
        new THREE.Vector3(0.65, 0.25, -0.7),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
      solveArmIK(
        rig,
        'R',
        new THREE.Vector3(-0.30, 0.04, 0.42),
        new THREE.Vector3(-0.65, 0.25, -0.7),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
    } else {
      // STRICT STRAIGHT-PLANK PUSH-UP (Zero knee sag! Rigid line from ankle -> knee -> hip -> shoulder -> head!)
      const isNarrow = clip === 'diamond_pushup' || variant === 'narrow_press';
      const isWide = variant === 'wide_press';
      contraction = 0.35 + 0.65 * depth;
      fingerCurl = 0.0; // Open flat palms pressing floor

      const maxArmReach = (m.upperArmLen + m.lowerArmLen) * 0.95;
      const topShoulderY = Math.min(0.56, maxArmReach + 0.04);
      const botShoulderY = 0.28;
      const shoulderY = THREE.MathUtils.lerp(topShoulderY, botShoulderY, depth);

      const plank = applyRigidPlankBody(rig, shoulderY, -0.80, 0.14);
      // Neutral cervical spine looking slightly ahead of hands on floor
      setBoneCharEuler(rig, 'neck', -0.18, 0, 0);
      setBoneCharEuler(rig, 'head', -0.32, 0, 0);

      const handX = isNarrow ? 0.12 : isWide ? 0.43 : 0.31;
      const handZ = 0.52;
      const elbowOut = isNarrow ? 0.42 : isWide ? 0.95 : 0.68;

      solveArmIK(
        rig,
        'L',
        new THREE.Vector3(handX, 0.04, handZ),
        new THREE.Vector3(elbowOut, 0.35, -0.82),
        new THREE.Vector3(isNarrow ? -0.32 : 0.05, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
      solveArmIK(
        rig,
        'R',
        new THREE.Vector3(-handX, 0.04, handZ),
        new THREE.Vector3(-elbowOut, 0.35, -0.82),
        new THREE.Vector3(isNarrow ? 0.32 : -0.05, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
      void plank;
    }
  }

  // -------------------------------------------------------------------------
  // 2. SQUAT & ROMANIAN DEADLIFT HINGE
  // -------------------------------------------------------------------------
  else if (clip === 'squat') {
    if (variant === 'hinge') {
      usesWeights = true;
      fingerCurl = 0.85;
      contraction = depth;

      const hipY = m.standingHipsY - depth * 0.09;
      const hipZ = -depth * 0.20;
      const spineHinge = depth * 1.18;
      setHipsCharPosition(rig, 0, hipY, hipZ);
      setBoneCharEuler(rig, 'hips', spineHinge * 0.62, 0, 0);
      setBoneCharEuler(rig, 'spine1', spineHinge * 0.22, 0, 0);
      setBoneCharEuler(rig, 'spine2', spineHinge * 0.16, 0, 0);
      setBoneCharEuler(rig, 'head', -spineHinge * 0.45, 0, 0);

      solveLegIK(rig, 'L', new THREE.Vector3(0.15, m.ankleHeight, 0.02), new THREE.Vector3(0.08, 0.1, 1));
      solveLegIK(rig, 'R', new THREE.Vector3(-0.15, m.ankleHeight, 0.02), new THREE.Vector3(-0.08, 0.1, 1));

      setArmFK(rig, 'L', new THREE.Vector3(0.06, -1, 0.08), 0.12, new THREE.Vector3(0.25, 0, -1));
      setArmFK(rig, 'R', new THREE.Vector3(-0.06, -1, 0.08), 0.12, new THREE.Vector3(-0.25, 0, -1));
    } else {
      contraction = depth;
      fingerCurl = 0.45;

      const hipDrop = depth * 0.40;
      const hipBack = -depth * 0.16;
      const torsoLean = depth * 0.42;
      setHipsCharPosition(rig, 0, m.standingHipsY - hipDrop, hipBack);
      setBoneCharEuler(rig, 'hips', torsoLean * 0.55, 0, 0);
      setBoneCharEuler(rig, 'spine1', torsoLean * 0.25, 0, 0);
      setBoneCharEuler(rig, 'spine2', torsoLean * 0.20, 0, 0);
      setBoneCharEuler(rig, 'head', -torsoLean * 0.65, 0, 0);

      solveLegIK(
        rig,
        'L',
        new THREE.Vector3(0.19, m.ankleHeight, 0.02),
        new THREE.Vector3(0.26, 0.1, 1),
        new THREE.Vector3(0.22, -0.32, 0.92)
      );
      solveLegIK(
        rig,
        'R',
        new THREE.Vector3(-0.19, m.ankleHeight, 0.02),
        new THREE.Vector3(-0.26, 0.1, 1),
        new THREE.Vector3(-0.22, -0.32, 0.92)
      );

      const armReach = THREE.MathUtils.lerp(0.15, 1.15, depth);
      setArmFK(
        rig,
        'L',
        new THREE.Vector3(0.14, -Math.cos(armReach), Math.sin(armReach)),
        0.35 + depth * 0.55,
        new THREE.Vector3(0.5, -0.4, -0.8)
      );
      setArmFK(
        rig,
        'R',
        new THREE.Vector3(-0.14, -Math.cos(armReach), Math.sin(armReach)),
        0.35 + depth * 0.55,
        new THREE.Vector3(-0.5, -0.4, -0.8)
      );
    }
  }

  // -------------------------------------------------------------------------
  // 3. SPLIT LUNGE / BULGARIAN SPLIT SQUAT
  // -------------------------------------------------------------------------
  else if (clip === 'lunge') {
    usesWeights = true;
    fingerCurl = 0.85;
    contraction = depth;

    const hipY = m.standingHipsY - 0.06 - depth * 0.28;
    setHipsCharPosition(rig, 0, hipY, 0);
    setBoneCharEuler(rig, 'hips', 0.10 + depth * 0.08, 0, 0);
    setBoneCharEuler(rig, 'spine2', 0.06, 0, 0);
    setBoneCharEuler(rig, 'head', -0.10, 0, 0);

    solveLegIK(rig, 'L', new THREE.Vector3(0.14, m.ankleHeight, 0.42), new THREE.Vector3(0.08, 0.2, 1));
    solveLegIK(
      rig,
      'R',
      new THREE.Vector3(-0.14, m.ankleHeight + 0.04, -0.48),
      new THREE.Vector3(-0.08, -0.4, 1),
      new THREE.Vector3(0, -0.8, 0.6)
    );

    setArmFK(rig, 'L', new THREE.Vector3(0.14, -1, 0.03), 0.18, new THREE.Vector3(0.3, 0, -1));
    setArmFK(rig, 'R', new THREE.Vector3(-0.14, -1, 0.03), 0.18, new THREE.Vector3(-0.3, 0, -1));
  }

  // -------------------------------------------------------------------------
  // 4. FOREARM PLANK (+ SUPERMAN PULL & DOWNWARD DOG)
  // -------------------------------------------------------------------------
  else if (clip === 'plank') {
    if (variant === 'row_pull') {
      contraction = depth;
      fingerCurl = 0.2;
      setHipsCharPosition(rig, 0, 0.11, -0.05);
      setBoneCharEuler(rig, 'hips', Math.PI / 2 - 0.06, 0, 0);
      setBoneCharEuler(rig, 'spine1', -0.18 - depth * 0.24, 0, 0);
      setBoneCharEuler(rig, 'spine2', -0.12 - depth * 0.20, 0, 0);
      setBoneCharEuler(rig, 'head', -0.35, 0, 0);

      setLegFK(rig, 'L', new THREE.Vector3(0.12, -0.10 - depth * 0.18, -1), 0.05, new THREE.Vector3(0, -1, 0));
      setLegFK(rig, 'R', new THREE.Vector3(-0.12, -0.10 - depth * 0.18, -1), 0.05, new THREE.Vector3(0, -1, 0));

      const pullBack = THREE.MathUtils.lerp(0.85, -0.15, depth);
      setArmFK(rig, 'L', new THREE.Vector3(0.65, 0.22, pullBack), 0.35 + depth * 1.1, new THREE.Vector3(0.8, 0, -0.6));
      setArmFK(rig, 'R', new THREE.Vector3(-0.65, 0.22, pullBack), 0.35 + depth * 1.1, new THREE.Vector3(-0.8, 0, -0.6));
    } else if (variant === 'overhead_push') {
      const dogAmt = depth;
      contraction = 0.65 + 0.35 * dogAmt;
      fingerCurl = 0.05;
      const hipsY = THREE.MathUtils.lerp(0.32, 0.80, dogAmt);
      setHipsCharPosition(rig, 0, hipsY, -0.05);
      setBoneCharEuler(rig, 'hips', THREE.MathUtils.lerp(1.40, 2.02, dogAmt), 0, 0);
      setBoneCharEuler(rig, 'head', -0.35, 0, 0);

      solveLegIK(rig, 'L', new THREE.Vector3(0.14, 0.10, -0.78 + dogAmt * 0.18), new THREE.Vector3(0.04, 0.3, 1));
      solveLegIK(rig, 'R', new THREE.Vector3(-0.14, 0.10, -0.78 + dogAmt * 0.18), new THREE.Vector3(-0.04, 0.3, 1));
      solveArmIK(rig, 'L', new THREE.Vector3(0.26, 0.04, 0.50), new THREE.Vector3(0.35, 0.2, -0.8), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
      solveArmIK(rig, 'R', new THREE.Vector3(-0.26, 0.04, 0.50), new THREE.Vector3(-0.35, 0.2, -0.8), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
    } else {
      // Strict Rigid Forearm Plank (straight knees off floor, elbows & forearms grounded parallel!)
      contraction = 0.72 + 0.28 * Math.sin(t * 5.0);
      fingerCurl = 0.55;

      const shoulderY = 0.28 + Math.sin(t * 2.4) * 0.005;
      applyRigidPlankBody(rig, shoulderY, -0.80, 0.12);
      setBoneCharEuler(rig, 'neck', -0.15, 0, 0);
      setBoneCharEuler(rig, 'head', -0.25, 0, 0);

      // Upper arms drop straight down to elbows on mat, forearms point forward (+Z) flat on mat
      setArmFK(
        rig,
        'L',
        new THREE.Vector3(0.06, -0.99, -0.05),
        1.54,
        new THREE.Vector3(0.12, -0.1, -1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(1, 0.2, 0)
      );
      setArmFK(
        rig,
        'R',
        new THREE.Vector3(-0.06, -0.99, -0.05),
        1.54,
        new THREE.Vector3(-0.12, -0.1, -1),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(-1, 0.2, 0)
      );
    }
  }

  // -------------------------------------------------------------------------
  // 5. MOUNTAIN CLIMBER (Rigid High-Plank + Alternating High Knee Drives)
  // -------------------------------------------------------------------------
  else if (clip === 'mountain_climber') {
    const drive = Math.sin(t * 6.4);
    const lDrive = Math.max(0, drive);
    const rDrive = Math.max(0, -drive);
    contraction = Math.max(lDrive, rDrive);
    fingerCurl = 0.0;

    applyRigidPlankBody(rig, 0.52 + Math.abs(drive) * 0.02, -0.78, 0.12);
    setBoneCharEuler(rig, 'hips', 1.24, drive * 0.06, 0);
    setBoneCharEuler(rig, 'neck', -0.18, 0, 0);
    setBoneCharEuler(rig, 'head', -0.30, 0, 0);

    solveArmIK(
      rig,
      'L',
      new THREE.Vector3(0.30, 0.04, 0.52),
      new THREE.Vector3(0.55, 0.35, -0.8),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 1, 0)
    );
    solveArmIK(
      rig,
      'R',
      new THREE.Vector3(-0.30, 0.04, 0.52),
      new THREE.Vector3(-0.55, 0.35, -0.8),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 1, 0)
    );

    // Driving leg flexes hip forward & knee tightly while trailing leg stays straight!
    if (lDrive > 0.02) {
      const hipFlex = lDrive * 1.45;
      const dir = new THREE.Vector3(0.05, -0.32 - lDrive * 0.25, -0.95 + hipFlex).normalize();
      setLegFK(rig, 'L', dir, lDrive * 1.75, new THREE.Vector3(0.06, -0.8, 0.6));
    }
    if (rDrive > 0.02) {
      const hipFlex = rDrive * 1.45;
      const dir = new THREE.Vector3(-0.05, -0.32 - rDrive * 0.25, -0.95 + hipFlex).normalize();
      setLegFK(rig, 'R', dir, rDrive * 1.75, new THREE.Vector3(-0.06, -0.8, 0.6));
    }
  }

  // -------------------------------------------------------------------------
  // 6. SUPINE ABDOMINAL CRUNCH
  // -------------------------------------------------------------------------
  else if (clip === 'crunch') {
    contraction = depth;
    fingerCurl = 0.35;

    setHipsCharPosition(rig, 0, 0.12, -0.10);
    setBoneCharEuler(rig, 'hips', -Math.PI / 2 + 0.08, 0, 0);
    setBoneCharEuler(rig, 'spine1', 0.12 + depth * 0.32, 0, 0);
    setBoneCharEuler(rig, 'spine2', 0.10 + depth * 0.28, 0, 0);
    setBoneCharEuler(rig, 'spine3', depth * 0.18, 0, 0);
    setBoneCharEuler(rig, 'head', 0.22 + depth * 0.18, 0, 0);

    solveLegIK(
      rig,
      'L',
      new THREE.Vector3(0.14, m.ankleHeight, 0.48),
      new THREE.Vector3(0.05, 1, 0.15),
      new THREE.Vector3(0, -0.2, 1)
    );
    solveLegIK(
      rig,
      'R',
      new THREE.Vector3(-0.14, m.ankleHeight, 0.48),
      new THREE.Vector3(-0.05, 1, 0.15),
      new THREE.Vector3(0, -0.2, 1)
    );

    const headPos = getBoneCharPosition(rig, 'head');
    solveArmIK(rig, 'L', headPos.clone().add(new THREE.Vector3(0.13, 0.02, 0.02)), new THREE.Vector3(1, 0.35, 0.2));
    solveArmIK(rig, 'R', headPos.clone().add(new THREE.Vector3(-0.13, 0.02, 0.02)), new THREE.Vector3(-1, 0.35, 0.2));
  }

  // -------------------------------------------------------------------------
  // 7. GLUTE BRIDGE
  // -------------------------------------------------------------------------
  else if (clip === 'glute_bridge') {
    const bridgeLift = Math.pow(depth, 0.75);
    contraction = bridgeLift;
    fingerCurl = 0.05;

    const hipsY = THREE.MathUtils.lerp(0.12, 0.40, bridgeLift);
    const hipPitch = -Math.PI / 2 + bridgeLift * 0.38;
    setHipsCharPosition(rig, 0, hipsY, -0.05);
    setBoneCharEuler(rig, 'hips', hipPitch, 0, 0);
    setBoneCharEuler(rig, 'spine1', -bridgeLift * 0.18, 0, 0);
    setBoneCharEuler(rig, 'spine2', -bridgeLift * 0.20, 0, 0);
    setBoneCharEuler(rig, 'head', 0.24, 0, 0);

    solveLegIK(
      rig,
      'L',
      new THREE.Vector3(0.15, m.ankleHeight, 0.44),
      new THREE.Vector3(0.08, 1, 0.25),
      new THREE.Vector3(0, -0.2, 1)
    );
    solveLegIK(
      rig,
      'R',
      new THREE.Vector3(-0.15, m.ankleHeight, 0.44),
      new THREE.Vector3(-0.08, 1, 0.25),
      new THREE.Vector3(0, -0.2, 1)
    );

    solveArmIK(rig, 'L', new THREE.Vector3(0.32, 0.04, 0.02), new THREE.Vector3(0.6, 0.1, -0.6));
    solveArmIK(rig, 'R', new THREE.Vector3(-0.32, 0.04, 0.02), new THREE.Vector3(-0.6, 0.1, -0.6));
  }

  // -------------------------------------------------------------------------
  // 8. FULL-BODY EXPLOSIVE BURPEE
  // -------------------------------------------------------------------------
  else if (clip === 'burpee') {
    const cycle = ((t * 0.55) % 1 + 1) % 1;

    if (cycle < 0.50) {
      const pushSub = Math.sin((cycle / 0.50) * Math.PI);
      contraction = pushSub;
      fingerCurl = 0.0;

      const shoulderY = THREE.MathUtils.lerp(0.52, 0.24, pushSub);
      applyRigidPlankBody(rig, shoulderY, -0.80, 0.12);
      setBoneCharEuler(rig, 'neck', -0.18, 0, 0);
      setBoneCharEuler(rig, 'head', -0.30, 0, 0);

      solveArmIK(
        rig,
        'L',
        new THREE.Vector3(0.31, 0.04, 0.52),
        new THREE.Vector3(0.68, 0.35, -0.82),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
      solveArmIK(
        rig,
        'R',
        new THREE.Vector3(-0.31, 0.04, 0.52),
        new THREE.Vector3(-0.68, 0.35, -0.82),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0)
      );
    } else {
      const sub = (cycle - 0.50) / 0.50;
      const jumpArc = Math.sin(sub * Math.PI);
      contraction = jumpArc;
      fingerCurl = 0.15;

      const isAirborne = sub > 0.22 && sub < 0.78;
      const hipsY = isAirborne
        ? m.standingHipsY + Math.sin(((sub - 0.22) / 0.56) * Math.PI) * 0.28
        : THREE.MathUtils.lerp(0.58, m.standingHipsY, Math.sin(sub * Math.PI));

      setHipsCharPosition(rig, 0, hipsY, 0);
      const crouchLean = isAirborne ? -0.06 : 0.35;
      setBoneCharEuler(rig, 'hips', crouchLean, 0, 0);
      setBoneCharEuler(rig, 'head', -crouchLean * 0.5, 0, 0);

      if (isAirborne) {
        setLegFK(rig, 'L', new THREE.Vector3(0.08, -1, 0.05), 0.10, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -0.75, 0.65));
        setLegFK(rig, 'R', new THREE.Vector3(-0.08, -1, 0.05), 0.10, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -0.75, 0.65));
      } else {
        solveLegIK(rig, 'L', new THREE.Vector3(0.18, m.ankleHeight, 0.04), new THREE.Vector3(0.2, 0.2, 1));
        solveLegIK(rig, 'R', new THREE.Vector3(-0.18, m.ankleHeight, 0.04), new THREE.Vector3(-0.2, 0.2, 1));
      }

      const armUp = THREE.MathUtils.lerp(-0.8, 0.92, jumpArc);
      setArmFK(rig, 'L', new THREE.Vector3(0.28, armUp, 0.25), 0.22, new THREE.Vector3(0.6, -0.2, -0.8));
      setArmFK(rig, 'R', new THREE.Vector3(-0.28, armUp, 0.25), 0.22, new THREE.Vector3(-0.6, -0.2, -0.8));
    }
  }

  // -------------------------------------------------------------------------
  // 9. BIOMECHANICAL RUNNING / SPRINT GAIT CYCLE
  // -------------------------------------------------------------------------
  else if (clip === 'jog') {
    const isSprint = Boolean(input.sprintMode);
    const freq = isSprint ? 5.6 : 4.6;
    const phase = t * freq;
    const sinP = Math.sin(phase);
    const cosP = Math.cos(phase);

    contraction = 0.55 + 0.45 * Math.abs(sinP);
    fingerCurl = 0.85;

    const bounce = Math.abs(Math.sin(phase)) * (isSprint ? 0.055 : 0.038);
    const forwardLean = isSprint ? 0.22 : 0.13;
    const pelvisYaw = -sinP * (isSprint ? 0.14 : 0.09);
    const pelvisRoll = cosP * 0.04;

    setHipsCharPosition(rig, 0, m.standingHipsY - 0.03 + bounce, 0);
    setBoneCharEuler(rig, 'hips', forwardLean * 0.55, pelvisYaw, pelvisRoll);
    setBoneCharEuler(rig, 'spine1', forwardLean * 0.25, -pelvisYaw * 0.8, -pelvisRoll * 0.5);
    setBoneCharEuler(rig, 'spine2', forwardLean * 0.20, -pelvisYaw * 0.85, 0);
    setBoneCharEuler(rig, 'head', -forwardLean * 0.72, pelvisYaw * 0.25, 0);

    const applyRunLeg = (side: 'L' | 'R', p: number) => {
      const sign = side === 'L' ? 1 : -1;
      const hipSwing = Math.sin(p) * (isSprint ? 0.78 : 0.58);
      const swingRecovery = Math.max(0, Math.cos(p - 0.35));
      const stanceFlex = Math.max(0, -Math.cos(p)) * 0.22;
      const kneeBend = 0.16 + Math.pow(swingRecovery, 1.25) * (isSprint ? 1.58 : 1.22) + stanceFlex;

      const thighDir = new THREE.Vector3(
        sign * 0.04,
        -Math.cos(hipSwing),
        Math.sin(hipSwing)
      ).normalize();

      const ankleAngle = 1.25 - Math.sin(p - 0.5) * 0.35;
      const kneePole = new THREE.Vector3(sign * 0.06, 0.1, 1);

      const u = thighDir;
      const w = new THREE.Vector3().crossVectors(u, kneePole).normalize();
      const n = new THREE.Vector3().crossVectors(w, u).normalize();
      const calfDir = u
        .clone()
        .multiplyScalar(Math.cos(kneeBend))
        .addScaledVector(n, -Math.sin(kneeBend))
        .normalize();
      const footDir = calfDir.clone().applyAxisAngle(w, ankleAngle).normalize();

      setLegFK(rig, side, thighDir, kneeBend, kneePole, footDir);
    };

    applyRunLeg('L', phase);
    applyRunLeg('R', phase + Math.PI);

    const applyRunArm = (side: 'L' | 'R', p: number) => {
      const sign = side === 'L' ? 1 : -1;
      const armSwing = Math.sin(p + Math.PI) * (isSprint ? 0.82 : 0.62);
      const elbowFlex = (isSprint ? 1.52 : 1.35) + Math.sin(p + Math.PI) * 0.22;
      const upperDir = new THREE.Vector3(
        sign * 0.16,
        -Math.cos(armSwing),
        Math.sin(armSwing)
      ).normalize();
      const elbowPole = new THREE.Vector3(sign * 0.38, -0.25, -0.9).normalize();
      setArmFK(rig, side, upperDir, elbowFlex, elbowPole);
    };

    applyRunArm('L', phase);
    applyRunArm('R', phase + Math.PI);
  }

  // -------------------------------------------------------------------------
  // 10. UPPER-BODY GYM LIFTS & STRETCH FLOW (+ 3D DUMBBELL PROPS)
  // -------------------------------------------------------------------------
  else if (clip === 'stretch_flow') {
    const stanceBend = variant === 'row_pull' ? 0.58 : 0.04;
    setHipsCharPosition(
      rig,
      0,
      m.standingHipsY - (variant === 'row_pull' ? 0.08 : 0.015),
      variant === 'row_pull' ? -0.12 : 0
    );
    setBoneCharEuler(rig, 'hips', stanceBend * 0.55, 0, 0);
    setBoneCharEuler(rig, 'spine1', stanceBend * 0.25, 0, 0);
    setBoneCharEuler(rig, 'spine2', stanceBend * 0.20, 0, 0);
    setBoneCharEuler(rig, 'head', -stanceBend * 0.55, 0, 0);

    solveLegIK(rig, 'L', new THREE.Vector3(0.16, m.ankleHeight, 0.02), new THREE.Vector3(0.1, 0.1, 1));
    solveLegIK(rig, 'R', new THREE.Vector3(-0.16, m.ankleHeight, 0.02), new THREE.Vector3(-0.1, 0.1, 1));

    if (variant === 'curl') {
      usesWeights = true;
      fingerCurl = 0.88;
      contraction = depth;
      const curlFlex = THREE.MathUtils.lerp(0.22, 2.12, depth);
      setArmFK(
        rig,
        'L',
        new THREE.Vector3(0.12, -0.99, 0.08),
        curlFlex,
        new THREE.Vector3(0.22, -0.1, -1),
        undefined,
        new THREE.Vector3(0, -1, 0)
      );
      setArmFK(
        rig,
        'R',
        new THREE.Vector3(-0.12, -0.99, 0.08),
        curlFlex,
        new THREE.Vector3(-0.22, -0.1, -1),
        undefined,
        new THREE.Vector3(0, -1, 0)
      );
    } else if (variant === 'tricep_ext') {
      usesWeights = true;
      fingerCurl = 0.88;
      contraction = 1 - depth;
      const extFlex = THREE.MathUtils.lerp(0.12, 1.75, depth);
      setArmFK(rig, 'L', new THREE.Vector3(0.12, -0.98, 0.14), extFlex, new THREE.Vector3(0.22, -0.1, -1));
      setArmFK(rig, 'R', new THREE.Vector3(-0.12, -0.98, 0.14), extFlex, new THREE.Vector3(-0.22, -0.1, -1));
    } else if (variant === 'overhead_push') {
      usesWeights = true;
      fingerCurl = 0.88;
      contraction = depth;
      const armElev = THREE.MathUtils.lerp(-0.18, 0.92, depth);
      const armOut = THREE.MathUtils.lerp(0.95, 0.28, depth);
      const elbowBend = THREE.MathUtils.lerp(1.62, 0.18, depth);
      setArmFK(rig, 'L', new THREE.Vector3(armOut, armElev, 0.14), elbowBend, new THREE.Vector3(0.8, -0.5, -0.3));
      setArmFK(rig, 'R', new THREE.Vector3(-armOut, armElev, 0.14), elbowBend, new THREE.Vector3(-0.8, -0.5, -0.3));
    } else if (variant === 'row_pull') {
      usesWeights = true;
      fingerCurl = 0.88;
      contraction = depth;
      const pullZ = THREE.MathUtils.lerp(0.38, -0.38, depth);
      const pullY = THREE.MathUtils.lerp(-0.92, -0.35, depth);
      const elbowBend = THREE.MathUtils.lerp(0.15, 1.52, depth);
      setArmFK(rig, 'L', new THREE.Vector3(0.24, pullY, pullZ), elbowBend, new THREE.Vector3(0.45, 0.5, -0.8));
      setArmFK(rig, 'R', new THREE.Vector3(-0.24, pullY, pullZ), elbowBend, new THREE.Vector3(-0.45, 0.5, -0.8));
    } else if (variant === 'wide_press') {
      usesWeights = true;
      fingerCurl = 0.85;
      contraction = depth;
      const sweepZ = THREE.MathUtils.lerp(-0.10, 0.92, depth);
      const sweepX = THREE.MathUtils.lerp(0.96, 0.22, depth);
      setArmFK(rig, 'L', new THREE.Vector3(sweepX, -0.14, sweepZ), 0.36, new THREE.Vector3(0.6, -0.3, -0.8));
      setArmFK(rig, 'R', new THREE.Vector3(-sweepX, -0.14, sweepZ), 0.36, new THREE.Vector3(-0.6, -0.3, -0.8));
    } else {
      contraction = 0.4 + 0.4 * depth;
      fingerCurl = 0.12;
      setBoneCharEuler(rig, 'spine1', 0, wave * 0.12, wave * 0.14);
      setBoneCharEuler(rig, 'spine2', -depth * 0.08, wave * 0.10, wave * 0.10);
      setBoneCharEuler(rig, 'head', -depth * 0.08, wave * 0.08, 0);

      const sweepY = THREE.MathUtils.lerp(-0.65, 0.78, depth);
      const sweepX = THREE.MathUtils.lerp(0.55, 0.45, depth);
      setArmFK(rig, 'L', new THREE.Vector3(sweepX, sweepY, 0.18), 0.25, new THREE.Vector3(0.5, -0.3, -0.8));
      setArmFK(rig, 'R', new THREE.Vector3(-sweepX, sweepY, 0.18), 0.25, new THREE.Vector3(-0.5, -0.3, -0.8));
    }
  }

  // -------------------------------------------------------------------------
  // 11. ATHLETIC READY / BREATHING / CALF RAISE / SHRUG (Idle)
  // -------------------------------------------------------------------------
  else {
    const breath = Math.sin(t * 2.1);
    const isShrug = variant === 'row_pull';
    contraction = 0.38 + 0.25 * (0.5 + 0.5 * breath);
    fingerCurl = 0.32;

    const heelRaise = !isShrug && t > 0 ? Math.max(0, Math.sin(t * 2.6)) * 0.032 : 0;
    const swayX = Math.sin(t * 0.9) * 0.012;

    setHipsCharPosition(rig, swayX, m.standingHipsY - 0.012 + heelRaise, 0);
    setBoneCharEuler(rig, 'hips', 0, Math.sin(t * 0.9) * 0.03, -swayX * 0.8);
    setBoneCharEuler(rig, 'spine1', -breath * 0.018, 0, swayX * 0.5);
    setBoneCharEuler(rig, 'spine2', -0.025 - breath * 0.022, 0, 0);
    setBoneCharEuler(rig, 'head', breath * 0.02, Math.sin(t * 0.7) * 0.04, 0);

    if (isShrug) {
      usesWeights = true;
      fingerCurl = 0.88;
      contraction = depth;
      setBoneCharEuler(rig, 'clavicleL', 0, 0, depth * 0.26);
      setBoneCharEuler(rig, 'clavicleR', 0, 0, -depth * 0.26);
    }

    solveLegIK(
      rig,
      'L',
      new THREE.Vector3(0.145, m.ankleHeight + heelRaise, 0.01),
      new THREE.Vector3(0.12, 0.1, 1),
      new THREE.Vector3(0.12, -0.32 - heelRaise * 4, 0.94)
    );
    solveLegIK(
      rig,
      'R',
      new THREE.Vector3(-0.145, m.ankleHeight + heelRaise, 0.01),
      new THREE.Vector3(-0.12, 0.1, 1),
      new THREE.Vector3(-0.12, -0.32 - heelRaise * 4, 0.94)
    );

    const armOut = 0.24 + breath * 0.015;
    setArmFK(
      rig,
      'L',
      new THREE.Vector3(armOut, -0.97, 0.04),
      0.26 + breath * 0.03,
      new THREE.Vector3(0.35, -0.1, -0.94)
    );
    setArmFK(
      rig,
      'R',
      new THREE.Vector3(-armOut, -0.97, 0.04),
      0.26 + breath * 0.03,
      new THREE.Vector3(-0.35, -0.1, -0.94)
    );
  }

  applyFingerCurl(rig, fingerCurl);

  if (rig.dumbbellL && rig.dumbbellR) {
    rig.dumbbellL.visible = usesWeights;
    rig.dumbbellR.visible = usesWeights;
  }

  rig.modelRoot.updateMatrixWorld(true);
  return { contraction, usesWeights };
}
