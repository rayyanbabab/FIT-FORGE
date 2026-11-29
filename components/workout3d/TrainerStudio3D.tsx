'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { Upload, Sparkles, ExternalLink, HelpCircle, X, AlertTriangle } from 'lucide-react';
import type { AnimationClipName, MuscleGroup } from '@/data/exerciseClipMap';

export type CameraPreset = 'front' | 'side' | 'back';
export type ModelChoice = 'avatar_human' | 'athlete' | 'procedural' | 'custom';

interface TrainerStudio3DProps {
  clip: AnimationClipName;
  biomechanicalVariant?: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  timeScale: number;
  isPaused: boolean;
  cameraPreset: CameraPreset;
  debugMuscleMask?: boolean;
}

const MUSCLE_ORDER: MuscleGroup[] = [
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

const DEBUG_COLORS: Record<MuscleGroup, number> = {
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

// Resting appearance: Natural muscular human skin for exposed areas, pro compression wear for legs/glutes
const RESTING_COLORS: Record<MuscleGroup, number> = {
  chest: 0xc89675,      // Warm athletic human skin
  back_lats: 0xc89675,  // Muscular upper back skin
  shoulders: 0xc89675,  // Deltoid skin
  biceps: 0xc89675,     // Arm skin
  triceps: 0xc89675,    // Arm skin
  forearms: 0xc89675,   // Forearm skin
  abs: 0xc89675,        // Six-pack core skin
  glutes: 0x18191f,     // Pro compression shorts fabric
  quads: 0x1c1e25,      // Compression tights/shorts fabric
  hamstrings: 0x1c1e25, // Compression tights/shorts fabric
  calves: 0xc89675,     // Athletic calf skin
};

/**
 * Creates a MeshStandardMaterial extended via `onBeforeCompile`:
 * - Resting state: Natural human athletic skin (#C89675) or pro compression apparel (#18191F)
 * - Primary active muscle: Athletic Crimson Red-Orange (#FF3B1F -> #F97316) pulsing with sin(uTime * 3.0), emissive #EB3814
 * - Secondary active muscle: Energetic Amber (#F59E0B), emissive #D97706
 */
function createMuscleShaderMaterial(muscleGroup: MuscleGroup) {
  const restingHex = RESTING_COLORS[muscleGroup];
  const isFabric = muscleGroup === 'glutes' || muscleGroup === 'quads' || muscleGroup === 'hamstrings';

  const uniforms = {
    uTime: { value: 0 },
    uPrimaryWeight: { value: 0 },
    uSecondaryWeight: { value: 0 },
    uDebugMode: { value: 0 },
    uDebugColor: { value: new THREE.Color(DEBUG_COLORS[muscleGroup]) },
  };

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(restingHex),
    roughness: isFabric ? 0.85 : 0.62,
    metalness: isFabric ? 0.08 : 0.04,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPrimaryWeight = uniforms.uPrimaryWeight;
    shader.uniforms.uSecondaryWeight = uniforms.uSecondaryWeight;
    shader.uniforms.uDebugMode = uniforms.uDebugMode;
    shader.uniforms.uDebugColor = uniforms.uDebugColor;

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uPrimaryWeight;
      uniform float uSecondaryWeight;
      uniform float uDebugMode;
      uniform vec3 uDebugColor;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      if (uDebugMode > 0.5) {
        diffuseColor.rgb = uDebugColor;
        totalEmissiveRadiance += uDebugColor * 0.35;
      } else {
        float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
        vec3 primaryCol = mix(vec3(1.0, 0.231, 0.122), vec3(0.976, 0.451, 0.086), pulse);
        vec3 secondaryCol = vec3(0.961, 0.620, 0.043);
        if (uPrimaryWeight > 0.01) {
          diffuseColor.rgb = mix(diffuseColor.rgb, primaryCol, uPrimaryWeight * 0.75);
          totalEmissiveRadiance += primaryCol * (0.85 + 0.35 * pulse) * uPrimaryWeight;
        } else if (uSecondaryWeight > 0.01) {
          diffuseColor.rgb = mix(diffuseColor.rgb, secondaryCol, uSecondaryWeight * 0.55);
          totalEmissiveRadiance += secondaryCol * 0.50 * uSecondaryWeight;
        }
      }
      `
    );
  };

  mat.userData.muscleUniforms = uniforms;
  return mat;
}

function getPresetCameraPosition(preset: CameraPreset, isFloor: boolean): THREE.Vector3 {
  if (isFloor) {
    if (preset === 'side') return new THREE.Vector3(2.4, 0.65, 0.05);
    if (preset === 'back') return new THREE.Vector3(-1.3, 0.75, -1.9);
    return new THREE.Vector3(1.35, 0.8, 1.95);
  }
  if (preset === 'side') return new THREE.Vector3(3.15, 1.18, 0.35);
  if (preset === 'back') return new THREE.Vector3(-1.35, 1.45, -2.85);
  return new THREE.Vector3(1.55, 1.45, 2.75);
}

export function TrainerStudio3D({
  clip,
  biomechanicalVariant = 'standard',
  primaryMuscles,
  secondaryMuscles,
  timeScale,
  isPaused,
  cameraPreset,
  debugMuscleMask = false,
}: TrainerStudio3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedModel, setSelectedModel] = useState<ModelChoice>('procedural');
  const [modelSource, setModelSource] = useState<'procedural' | 'glb'>('procedural');
  const [isStaticMesh, setIsStaticMesh] = useState(false);
  const [fpsWarning, setFpsWarning] = useState(false);
  const [customModelName, setCustomModelName] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // References to communicate with WebGL render loop without tearing down canvas
  const modelCommandRef = useRef<{
    action: 'load' | 'reset';
    url?: string;
    fileType?: 'glb' | 'fbx' | 'obj';
  } | null>(null);

  const propsRef = useRef({
    clip,
    biomechanicalVariant,
    primaryMuscles,
    secondaryMuscles,
    timeScale,
    isPaused,
    cameraPreset,
    debugMuscleMask,
  });

  useEffect(() => {
    propsRef.current = {
      clip,
      biomechanicalVariant,
      primaryMuscles,
      secondaryMuscles,
      timeScale,
      isPaused,
      cameraPreset,
      debugMuscleMask,
    };
  }, [
    clip,
    biomechanicalVariant,
    primaryMuscles,
    secondaryMuscles,
    timeScale,
    isPaused,
    cameraPreset,
    debugMuscleMask,
  ]);

  // Handle switching between built-in models
  const handleModelChoiceChange = (choice: ModelChoice) => {
    setSelectedModel(choice);
    if (choice === 'avatar_human') {
      modelCommandRef.current = { action: 'load', url: '/models/trainer.glb', fileType: 'glb' };
      setCustomModelName(null);
    } else if (choice === 'athlete') {
      modelCommandRef.current = { action: 'load', url: '/models/athlete.glb', fileType: 'glb' };
      setCustomModelName(null);
    } else if (choice === 'procedural') {
      modelCommandRef.current = { action: 'reset' };
      setCustomModelName(null);
      setModelSource('procedural');
      setIsStaticMesh(false);
    }
  };

  // Handle custom ArtStation / Sketchfab / local 3D model file upload (.glb, .gltf, .fbx, .obj)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    const fileType = ext === 'fbx' ? 'fbx' : ext === 'obj' ? 'obj' : 'glb';
    const url = URL.createObjectURL(file);
    modelCommandRef.current = { action: 'load', url, fileType };
    setSelectedModel('custom');
    setCustomModelName(file.name);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let frameId = 0;
    let disposed = false;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 600;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0c0e);
    scene.fog = new THREE.FogExp2(0x0c0c0e, 0.08);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const initialIsFloor = [
      'pushup',
      'diamond_pushup',
      'plank',
      'mountain_climber',
      'crunch',
      'glute_bridge',
    ].includes(propsRef.current.clip);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    const initialCamPos = getPresetCameraPosition(propsRef.current.cameraPreset, initialIsFloor);
    camera.position.copy(initialCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, initialIsFloor ? 0.28 : 0.78, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 6.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.update();

    let manualOrbitActive = false;
    let lastPresetWatched: CameraPreset = propsRef.current.cameraPreset;
    let lastClipWatched: AnimationClipName = propsRef.current.clip;

    controls.addEventListener('start', () => {
      manualOrbitActive = true;
    });

    // Balanced Lighting Rig: Warm Key + Cool Fill + Energetic Orange Accent
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x090a0f, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 2.2);
    keyLight.position.set(2.4, 4.2, 3.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      const d = 2.4;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xf97316, 3.2, 10, Math.PI / 3, 0.45, 1.2);
    rimLight.position.set(-2.0, 2.8, -2.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    fillLight.position.set(-2.2, 0.8, 1.8);
    scene.add(fillLight);

    // Ground Floor + Soft Contact Shadow + Concentric Scan Rings
    const floorGeo = new THREE.CircleGeometry(6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111215,
      roughness: 0.8,
      metalness: 0.2,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Procedural contact shadow canvas texture
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(0,0,0,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = 0.015;
    scene.add(contactShadowMesh);

    // Concentric Arena Rings
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.18, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.02;
    scene.add(ringMesh);

    const innerRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.58, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      })
    );
    innerRingMesh.rotation.x = -Math.PI / 2;
    innerRingMesh.position.y = 0.022;
    scene.add(innerRingMesh);

    // === REALISTIC HUMAN ATHLETE MATERIALS ===
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xc89675,
      roughness: 0.62,
      metalness: 0.04,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.92,
      metalness: 0.05,
    });

    const headbandMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      roughness: 0.5,
      metalness: 0.2,
    });

    const apparelMat = new THREE.MeshStandardMaterial({
      color: 0x18191f,
      roughness: 0.85,
      metalness: 0.08,
    });

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      roughness: 0.4,
      metalness: 0.3,
    });

    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.1,
    });

    const outsoleMat = new THREE.MeshStandardMaterial({
      color: 0x0f1013,
      roughness: 0.9,
      metalness: 0.1,
    });

    // Create per-muscle shader materials
    const muscleMaterials: Record<MuscleGroup, THREE.MeshStandardMaterial> = {} as Record<
      MuscleGroup,
      THREE.MeshStandardMaterial
    >;
    MUSCLE_ORDER.forEach((m) => {
      muscleMaterials[m] = createMuscleShaderMaterial(m);
    });

    // === SCULPTED REALISTIC HUMAN ATHLETE MODEL ===
    const rootPivot = new THREE.Group();
    scene.add(rootPivot);

    const hipsPivot = new THREE.Group();
    hipsPivot.position.set(0, 0.94, 0);
    rootPivot.add(hipsPivot);

    // Pelvis & Glutes
    const glutesMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.16, 20),
      muscleMaterials.glutes
    );
    glutesMesh.position.set(0, 0, -0.015);
    hipsPivot.add(glutesMesh);

    const waistband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.162, 0.162, 0.03, 20),
      apparelMat
    );
    waistband.position.set(0, 0.075, -0.015);
    hipsPivot.add(waistband);

    const waistStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.163, 0.163, 0.008, 20),
      stripeMat
    );
    waistStripe.position.set(0, 0.075, -0.015);
    hipsPivot.add(waistStripe);

    // Spine & Torso
    const spinePivot = new THREE.Group();
    spinePivot.position.set(0, 0.08, 0);
    hipsPivot.add(spinePivot);

    // Abs (Anterior Core) - Sculpted Human 6-Pack with Linea Alba & Serratus
    const absGroup = new THREE.Group();
    absGroup.position.set(0, 0.15, 0.025);
    spinePivot.add(absGroup);

    const absBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.24, 18),
      muscleMaterials.abs
    );
    absGroup.add(absBase);

    const sixPackGeo = new THREE.BoxGeometry(0.062, 0.048, 0.032);
    [-0.038, 0.038].forEach((xOff) => {
      [-0.065, 0.005, 0.075].forEach((yOff) => {
        const seg = new THREE.Mesh(sixPackGeo, muscleMaterials.abs);
        seg.position.set(xOff, yOff, 0.085);
        absGroup.add(seg);
      });
    });

    [-1, 1].forEach((side) => {
      const obliqueGeo = new THREE.CapsuleGeometry(0.02, 0.14, 4, 8);
      const oblique = new THREE.Mesh(obliqueGeo, muscleMaterials.abs);
      oblique.position.set(side * 0.11, -0.01, 0.04);
      oblique.rotation.z = side * 0.25;
      absGroup.add(oblique);
    });

    // Back Lats (Latissimus Dorsi) - Muscular V-Taper
    const backLatsMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.40, 18),
      muscleMaterials.back_lats
    );
    backLatsMesh.rotation.x = Math.PI;
    backLatsMesh.position.set(0, 0.28, -0.04);
    backLatsMesh.scale.set(1.2, 1.0, 0.58);
    spinePivot.add(backLatsMesh);

    const trapGeo = new THREE.CylinderGeometry(0.09, 0.22, 0.08, 18);
    const trapMesh = new THREE.Mesh(trapGeo, muscleMaterials.back_lats);
    trapMesh.position.set(0, 0.46, -0.015);
    spinePivot.add(trapMesh);

    // Chest (Pectoralis Major)
    const chestGroup = new THREE.Group();
    chestGroup.position.set(0, 0.38, 0.04);
    spinePivot.add(chestGroup);

    const pecGeo = new THREE.CapsuleGeometry(0.075, 0.11, 8, 16);
    const leftPec = new THREE.Mesh(pecGeo, muscleMaterials.chest);
    leftPec.rotation.z = 0.22;
    leftPec.rotation.y = 0.16;
    leftPec.position.set(-0.085, 0, 0.03);
    chestGroup.add(leftPec);

    const rightPec = new THREE.Mesh(pecGeo, muscleMaterials.chest);
    rightPec.rotation.z = -0.22;
    rightPec.rotation.y = -0.16;
    rightPec.position.set(0.085, 0, 0.03);
    chestGroup.add(rightPec);

    // Human Neck
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 16), skinMat);
    neckMesh.position.set(0, 0.54, 0);
    spinePivot.add(neckMesh);

    // Head Pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.65, 0.01);
    spinePivot.add(headPivot);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), skinMat);
    headMesh.scale.set(0.88, 1.15, 1.02);
    headPivot.add(headMesh);

    // Sculpted Athletic Jaw & Chin
    const chinGeo = new THREE.BoxGeometry(0.065, 0.045, 0.055);
    const chinMesh = new THREE.Mesh(chinGeo, skinMat);
    chinMesh.position.set(0, -0.065, 0.05);
    headPivot.add(chinMesh);

    // Human Nose Bridge
    const noseGeo = new THREE.ConeGeometry(0.014, 0.038, 8);
    const noseMesh = new THREE.Mesh(noseGeo, skinMat);
    noseMesh.rotation.x = Math.PI / 2 + 0.1;
    noseMesh.position.set(0, -0.01, 0.098);
    headPivot.add(noseMesh);

    // Left & Right Ears
    [-1, 1].forEach((side) => {
      const earGeo = new THREE.SphereGeometry(0.02, 12, 12);
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.4, 1.25, 0.85);
      ear.position.set(side * 0.088, 0.005, -0.01);
      headPivot.add(ear);
    });

    // Athletic Hair (Textured Crew Cut / Fade)
    const hairGeo = new THREE.SphereGeometry(0.098, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const hairMesh = new THREE.Mesh(hairGeo, hairMat);
    hairMesh.scale.set(0.90, 1.14, 1.04);
    hairMesh.position.set(0, 0.012, -0.005);
    headPivot.add(hairMesh);

    // Pro Athletic Headband
    const headbandGeo = new THREE.CylinderGeometry(0.097, 0.097, 0.032, 28, 1, true);
    const headbandMesh = new THREE.Mesh(headbandGeo, headbandMat);
    headbandMesh.position.set(0, 0.03, 0.008);
    headPivot.add(headbandMesh);

    // Brow Line
    const eyeBrowGeo = new THREE.BoxGeometry(0.082, 0.012, 0.018);
    const eyeBrowMesh = new THREE.Mesh(eyeBrowGeo, hairMat);
    eyeBrowMesh.position.set(0, 0.015, 0.092);
    headPivot.add(eyeBrowMesh);

    // Left & Right Arms
    function buildArm(side: -1 | 1) {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.23, 0.44, 0);
      spinePivot.add(shoulderPivot);

      const deltoid = new THREE.Mesh(
        new THREE.SphereGeometry(0.078, 18, 18),
        muscleMaterials.shoulders
      );
      deltoid.scale.set(0.95, 1.18, 0.95);
      shoulderPivot.add(deltoid);

      const bicep = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.046, 0.17, 8, 14),
        muscleMaterials.biceps
      );
      bicep.position.set(0, -0.13, 0.02);
      shoulderPivot.add(bicep);

      const tricep = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.046, 0.17, 8, 14),
        muscleMaterials.triceps
      );
      tricep.position.set(0, -0.13, -0.02);
      shoulderPivot.add(tricep);

      const elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, -0.26, 0);
      shoulderPivot.add(elbowPivot);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), skinMat);
      elbowPivot.add(elbowJoint);

      const forearm = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.042, 0.20, 8, 14),
        muscleMaterials.forearms
      );
      forearm.position.set(0, -0.12, 0);
      elbowPivot.add(forearm);

      // Wristband
      const wristbandGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.035, 16);
      const wristband = new THREE.Mesh(wristbandGeo, apparelMat);
      wristband.position.set(0, -0.21, 0);
      elbowPivot.add(wristband);

      const wristStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.008, 16), stripeMat);
      wristStripe.position.set(0, -0.21, 0);
      elbowPivot.add(wristStripe);

      // Hand with Palm, Thumb & Fingers
      const handPivot = new THREE.Group();
      handPivot.position.set(0, -0.24, 0);
      elbowPivot.add(handPivot);

      const palmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.028, 0.065), skinMat);
      palmMesh.position.set(0, -0.016, 0.015);
      handPivot.add(palmMesh);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.025, 6, 8), skinMat);
      thumb.position.set(-side * 0.032, -0.016, 0.02);
      thumb.rotation.z = -side * 0.45;
      handPivot.add(thumb);

      const fingerGeo = new THREE.CapsuleGeometry(0.009, 0.035, 6, 8);
      [-0.018, -0.006, 0.006, 0.018].forEach((xOff, fIdx) => {
        const finger = new THREE.Mesh(fingerGeo, skinMat);
        finger.position.set(xOff, -0.016, 0.055 + (fIdx === 1 || fIdx === 2 ? 0.004 : 0));
        finger.rotation.x = 0.2;
        handPivot.add(finger);
      });

      return { shoulderPivot, elbowPivot, handPivot };
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Left & Right Legs
    function buildLeg(side: -1 | 1) {
      const hipLegPivot = new THREE.Group();
      hipLegPivot.position.set(side * 0.11, -0.04, 0);
      hipsPivot.add(hipLegPivot);

      const quad = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.066, 0.28, 8, 14),
        muscleMaterials.quads
      );
      quad.position.set(0, -0.21, 0.025);
      hipLegPivot.add(quad);

      const shortsHem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.025, 18),
        apparelMat
      );
      shortsHem.position.set(0, -0.16, 0.025);
      hipLegPivot.add(shortsHem);

      const hemStripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0685, 0.0685, 0.008, 18),
        stripeMat
      );
      hemStripe.position.set(0, -0.16, 0.025);
      hipLegPivot.add(hemStripe);

      const hamstring = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.062, 0.28, 8, 14),
        muscleMaterials.hamstrings
      );
      hamstring.position.set(0, -0.21, -0.025);
      hipLegPivot.add(hamstring);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.44, 0);
      hipLegPivot.add(kneePivot);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 14), skinMat);
      kneeCap.position.set(0, 0, 0.012);
      kneePivot.add(kneeCap);

      const calf = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.054, 0.28, 8, 14),
        muscleMaterials.calves
      );
      calf.position.set(0, -0.21, -0.01);
      kneePivot.add(calf);

      const sockGeo = new THREE.CylinderGeometry(0.052, 0.054, 0.06, 16);
      const sockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      const sockMesh = new THREE.Mesh(sockGeo, sockMat);
      sockMesh.position.set(0, -0.34, 0.01);
      kneePivot.add(sockMesh);

      // Running Sneaker
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.38, 0.05);
      kneePivot.add(shoeGroup);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 8, 14), apparelMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(0.9, 1.1, 0.75);
      shoeGroup.add(upper);

      const shoeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.16), stripeMat);
      shoeStripe.position.set(0, 0.015, 0.02);
      shoeGroup.add(shoeStripe);

      const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.032, 0.23), soleMat);
      midsole.position.set(0, -0.026, 0.015);
      shoeGroup.add(midsole);

      const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.014, 0.24), outsoleMat);
      outsole.position.set(0, -0.046, 0.015);
      shoeGroup.add(outsole);

      return { hipLegPivot, kneePivot, shoeGroup };
    }

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    if (!isSoftwareGl) {
      rootPivot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      renderer.compile(scene, camera);
    }

    // Multi-Format 3D Model Loader (.glb, .fbx, .obj)
    let glbScene: THREE.Group | null = null;
    let glbMixer: THREE.AnimationMixer | null = null;
    const gltfLoader = new GLTFLoader();
    const fbxLoader = new FBXLoader();
    const objLoader = new OBJLoader();

    // Universal post-processing to grant high-end PBR skin & realistic shading to imported models (e.g. from ArtStation/Sketchfab)
    function setupImportedObject(importedObj: THREE.Object3D, animations: THREE.AnimationClip[] = []) {
      if (disposed) return;
      if (glbScene) {
        scene.remove(glbScene);
        glbScene = null;
      }
      if (glbMixer) {
        glbMixer.stopAllAction();
        glbMixer = null;
      }

      glbScene = importedObj as THREE.Group;
      rootPivot.visible = false;

      // Realistic athletic skin material fallback for raw base meshes (ArtStation / ZBrush base bodies)
      const realisticSkinMat = new THREE.MeshStandardMaterial({
        color: 0xc89675,
        roughness: 0.58,
        metalness: 0.04,
        side: THREE.FrontSide,
      });

      glbScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
          const mat = mesh.material as THREE.MeshStandardMaterial;

          // If material has no texture map (e.g. clay base mesh from ArtStation), apply calibrated skin
          if (!mat || !mat.map) {
            mesh.material = realisticSkinMat.clone();
          } else {
            mat.side = THREE.FrontSide;
            if (mat.map) {
              mat.map.colorSpace = THREE.SRGBColorSpace;
            }
            if (mat.normalMap) {
              mat.normalMap.colorSpace = THREE.NoColorSpace;
            }
            if (mat.roughnessMap) {
              mat.roughnessMap.colorSpace = THREE.NoColorSpace;
            }
            mat.roughness = Math.max(0.3, mat.roughness ?? 0.6);
            mat.needsUpdate = true;
          }
        }
      });

      scene.add(glbScene);

      // Center & ground model accurately to the arena floor (Y = 0)
      const bbox = new THREE.Box3().setFromObject(glbScene);
      const size = bbox.getSize(new THREE.Vector3());
      if (size.y > 0) {
        const targetHeight = 1.78;
        const scale = targetHeight / size.y;
        glbScene.scale.setScalar(scale);

        const reBbox = new THREE.Box3().setFromObject(glbScene);
        const center = reBbox.getCenter(new THREE.Vector3());
        glbScene.position.x = -center.x;
        glbScene.position.z = -center.z;
        glbScene.position.y = -reBbox.min.y; // Soles sit flat on floor
      }

      if (animations.length > 0) {
        glbMixer = new THREE.AnimationMixer(glbScene);
        const action = glbMixer.clipAction(animations[0]);
        action.play();
        setIsStaticMesh(false);
      } else {
        setIsStaticMesh(true);
      }
      setModelSource('glb');
    }

    function load3DModel(modelUrl: string, fileType: 'glb' | 'fbx' | 'obj' = 'glb') {
      if (fileType === 'fbx') {
        fbxLoader.load(
          modelUrl,
          (fbx) => setupImportedObject(fbx, fbx.animations || []),
          undefined,
          (err) => {
            console.warn('Gagal memuat FBX:', err);
            rootPivot.visible = true;
            setModelSource('procedural');
          }
        );
      } else if (fileType === 'obj') {
        objLoader.load(
          modelUrl,
          (obj) => setupImportedObject(obj),
          undefined,
          (err) => {
            console.warn('Gagal memuat OBJ:', err);
            rootPivot.visible = true;
            setModelSource('procedural');
          }
        );
      } else {
        gltfLoader.load(
          modelUrl,
          (gltf) => setupImportedObject(gltf.scene, gltf.animations || []),
          undefined,
          (err) => {
            console.warn('Gagal memuat GLB:', err);
            rootPivot.visible = true;
            setModelSource('procedural');
          }
        );
      }
    }

    // Start with fully articulated, realistic kinematic athlete by default
    rootPivot.visible = true;
    setModelSource('procedural');

    const clock = new THREE.Clock();
    let simTime = 0.55;
    let lowFpsFrames = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyProceduralKinematics(
      activeClip: AnimationClipName,
      variant: string,
      t: number
    ) {
      // Reset base transforms
      hipsPivot.position.set(0, 0.94, 0);
      hipsPivot.rotation.set(0, 0, 0);
      spinePivot.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      leftArm.shoulderPivot.rotation.set(0, 0, 0.12);
      rightArm.shoulderPivot.rotation.set(0, 0, -0.12);
      leftArm.elbowPivot.rotation.set(0, 0, 0);
      rightArm.elbowPivot.rotation.set(0, 0, 0);
      leftArm.handPivot.rotation.set(0, 0, 0);
      rightArm.handPivot.rotation.set(0, 0, 0);
      leftLeg.hipLegPivot.rotation.set(0, 0, 0);
      rightLeg.hipLegPivot.rotation.set(0, 0, 0);
      leftLeg.kneePivot.rotation.set(0, 0, 0);
      rightLeg.kneePivot.rotation.set(0, 0, 0);
      leftLeg.shoeGroup.rotation.set(0, 0, 0);
      rightLeg.shoeGroup.rotation.set(0, 0, 0);

      const phase = Math.sin(t * 3.2);
      // depth: 0 = top of pushup (arms extended), 1 = bottom of pushup (chest lowered to floor)
      const depth = 0.5 + 0.5 * Math.sin(t * 3.2);
      const halfPhase = depth;

      if (activeClip === 'pushup' || activeClip === 'diamond_pushup') {
        const isNarrow = activeClip === 'diamond_pushup' || variant === 'narrow_press';

        // Biomechanically accurate push-up plank posture
        // Top of pushup: hips at 0.36m, pitch 1.30 rad (spine angled slightly up from toes to head)
        // Bottom of pushup: hips lower to 0.18m, pitch 1.48 rad (spine nearly horizontal, chest 10cm from floor)
        const hipsY = THREE.MathUtils.lerp(0.36, 0.18, depth);
        const hipsZ = THREE.MathUtils.lerp(0.06, 0.00, depth);
        const plankPitch = THREE.MathUtils.lerp(1.30, 1.48, depth);

        hipsPivot.position.set(0, hipsY, hipsZ);
        hipsPivot.rotation.set(plankPitch, 0, 0);

        spinePivot.rotation.set(0, 0, 0);
        // Neutral athletic neck alignment, gaze angled naturally toward floor ahead of hands
        headPivot.rotation.set(-plankPitch + 1.42, 0, 0);

        // Legs: Strictly parallel, shoulder/hip width apart, NEVER crossed
        leftLeg.hipLegPivot.rotation.set(0, 0, 0);
        rightLeg.hipLegPivot.rotation.set(0, 0, 0);
        leftLeg.kneePivot.rotation.set(0, 0, 0);
        rightLeg.kneePivot.rotation.set(0, 0, 0);

        // Sneaker soles / toes planted firmly on the floor (Y = 0)
        const ankleDorsiflex = -plankPitch + Math.PI / 2;
        leftLeg.shoeGroup.rotation.set(ankleDorsiflex, 0, 0);
        rightLeg.shoeGroup.rotation.set(ankleDorsiflex, 0, 0);

        // Athletic Arm Mechanics:
        // Palms stay grounded on the floor at shoulder width (X ≈ ±0.32m)
        // Upper arms flare outwards & backwards at healthy 45° angle (never flared 90°, never folded into chest)
        const flare = isNarrow
          ? THREE.MathUtils.lerp(0.08, 0.22, depth)
          : THREE.MathUtils.lerp(0.18, 0.42, depth);
        const shoulderPitch = THREE.MathUtils.lerp(-1.40, -1.05, depth);
        const shoulderYaw = THREE.MathUtils.lerp(0.08, 0.22, depth);

        // Left arm: negative Z rotation flares outward to the left
        leftArm.shoulderPivot.rotation.set(shoulderPitch, shoulderYaw, -flare);
        // Right arm: positive Z rotation flares outward to the right
        rightArm.shoulderPivot.rotation.set(shoulderPitch, -shoulderYaw, flare);

        // Elbow flex: straight (~0.12 rad) at top, deep 90° bend (~1.50 rad) at bottom
        const elbowFlex = THREE.MathUtils.lerp(0.12, 1.50, depth);
        leftArm.elbowPivot.rotation.set(elbowFlex, 0, 0);
        rightArm.elbowPivot.rotation.set(elbowFlex, 0, 0);

        // Wrist pitch: keeps palms flat on the arena floor (Y = 0)
        const wristPitch = THREE.MathUtils.lerp(1.28, 0.68, depth);
        leftArm.handPivot.rotation.set(wristPitch, 0, isNarrow ? -0.32 : 0);
        rightArm.handPivot.rotation.set(wristPitch, 0, isNarrow ? 0.32 : 0);
      } else if (activeClip === 'squat') {
        const squatDepth = depth;
        if (variant === 'hinge') {
          hipsPivot.position.set(0, 0.94 - squatDepth * 0.10, -squatDepth * 0.18);
          spinePivot.rotation.x = squatDepth * 1.12;
          leftLeg.hipLegPivot.rotation.x = -squatDepth * 0.32;
          rightLeg.hipLegPivot.rotation.x = -squatDepth * 0.32;
          leftLeg.kneePivot.rotation.x = squatDepth * 0.35;
          rightLeg.kneePivot.rotation.x = squatDepth * 0.35;
          leftArm.shoulderPivot.rotation.x = -squatDepth * 0.85;
          rightArm.shoulderPivot.rotation.x = -squatDepth * 0.85;
        } else {
          hipsPivot.position.set(0, 0.94 - squatDepth * 0.38, -squatDepth * 0.14);
          spinePivot.rotation.x = squatDepth * 0.35;
          leftLeg.hipLegPivot.rotation.x = -squatDepth * 1.35;
          rightLeg.hipLegPivot.rotation.x = -squatDepth * 1.35;
          leftLeg.kneePivot.rotation.x = squatDepth * 1.62;
          rightLeg.kneePivot.rotation.x = squatDepth * 1.62;
          leftLeg.shoeGroup.rotation.x = -squatDepth * 0.28;
          rightLeg.shoeGroup.rotation.x = -squatDepth * 0.28;
          leftArm.shoulderPivot.rotation.x = -squatDepth * 1.25;
          rightArm.shoulderPivot.rotation.x = -squatDepth * 1.25;
        }
      } else if (activeClip === 'lunge') {
        const lungeDepth = depth;
        hipsPivot.position.set(0, 0.94 - lungeDepth * 0.28, 0);
        leftLeg.hipLegPivot.rotation.x = -0.55 * lungeDepth;
        leftLeg.kneePivot.rotation.x = 1.35 * lungeDepth;
        rightLeg.hipLegPivot.rotation.x = 0.45 * lungeDepth;
        rightLeg.kneePivot.rotation.x = 1.25 * lungeDepth;
        leftArm.shoulderPivot.rotation.x = 0.45;
        rightArm.shoulderPivot.rotation.x = -0.45;
        leftArm.elbowPivot.rotation.x = 0.85;
        rightArm.elbowPivot.rotation.x = 0.85;
      } else if (activeClip === 'plank') {
        hipsPivot.position.set(0, 0.26 + Math.sin(t * 2) * 0.005, 0.02);
        hipsPivot.rotation.x = 1.35;
        headPivot.rotation.x = -0.15;
        leftLeg.hipLegPivot.rotation.set(0, 0, 0);
        rightLeg.hipLegPivot.rotation.set(0, 0, 0);
        leftLeg.shoeGroup.rotation.x = -1.22;
        rightLeg.shoeGroup.rotation.x = -1.22;
        // Forearms grounded on floor parallel to each other
        leftArm.shoulderPivot.rotation.set(-1.35, 0.10, -0.16);
        rightArm.shoulderPivot.rotation.set(-1.35, -0.10, 0.16);
        leftArm.elbowPivot.rotation.x = 1.55;
        rightArm.elbowPivot.rotation.x = 1.55;
        leftArm.handPivot.rotation.x = 0.10;
        rightArm.handPivot.rotation.x = 0.10;
      } else if (activeClip === 'mountain_climber') {
        hipsPivot.position.set(0, 0.36, 0.02);
        hipsPivot.rotation.x = 1.28;
        // Hands planted firmly on floor
        leftArm.shoulderPivot.rotation.set(-1.36, 0.08, -0.18);
        rightArm.shoulderPivot.rotation.set(-1.36, -0.08, 0.18);
        leftArm.elbowPivot.rotation.x = 0.12;
        rightArm.elbowPivot.rotation.x = 0.12;
        leftArm.handPivot.rotation.x = 1.15;
        rightArm.handPivot.rotation.x = 1.15;

        const drive = Math.sin(t * 6.5);
        const lNorm = Math.max(0, drive);
        const rNorm = Math.max(0, -drive);
        leftLeg.hipLegPivot.rotation.set(-lNorm * 1.35, 0, 0);
        leftLeg.kneePivot.rotation.set(lNorm * 1.65, 0, 0);
        rightLeg.hipLegPivot.rotation.set(-rNorm * 1.35, 0, 0);
        rightLeg.kneePivot.rotation.set(rNorm * 1.65, 0, 0);
        leftLeg.shoeGroup.rotation.x = -1.18;
        rightLeg.shoeGroup.rotation.x = -1.18;
      } else if (activeClip === 'crunch') {
        hipsPivot.position.set(0, 0.18, 0);
        hipsPivot.rotation.x = -Math.PI / 2 + 0.15;
        spinePivot.rotation.x = halfPhase * 0.65;
        leftLeg.hipLegPivot.rotation.x = -0.85;
        rightLeg.hipLegPivot.rotation.x = -0.85;
        leftLeg.kneePivot.rotation.x = 1.45;
        rightLeg.kneePivot.rotation.x = 1.45;
        leftArm.shoulderPivot.rotation.set(-0.9, 0, 0.5);
        rightArm.shoulderPivot.rotation.set(-0.9, 0, -0.5);
        leftArm.elbowPivot.rotation.x = 1.5;
        rightArm.elbowPivot.rotation.x = 1.5;
      } else if (activeClip === 'glute_bridge') {
        const lift = halfPhase;
        hipsPivot.position.set(0, 0.16 + lift * 0.26, 0);
        hipsPivot.rotation.x = -Math.PI / 2 + lift * 0.35;
        spinePivot.rotation.x = -lift * 0.25;
        leftLeg.hipLegPivot.rotation.x = -0.65 + lift * 0.45;
        rightLeg.hipLegPivot.rotation.x = -0.65 + lift * 0.45;
        leftLeg.kneePivot.rotation.x = 1.65;
        rightLeg.kneePivot.rotation.x = 1.65;
      } else if (activeClip === 'burpee') {
        const cycle = (t * 0.7) % 1;
        if (cycle < 0.45) {
          hipsPivot.position.set(0, 0.32, 0.02);
          hipsPivot.rotation.x = 1.25;
          leftArm.shoulderPivot.rotation.set(-1.18, 0, 0.25);
          rightArm.shoulderPivot.rotation.set(-1.18, 0, -0.25);
          leftArm.elbowPivot.rotation.x = 0.2;
          rightArm.elbowPivot.rotation.x = 0.2;
          leftArm.handPivot.rotation.x = 0.72;
          rightArm.handPivot.rotation.x = 0.72;
          leftLeg.shoeGroup.rotation.x = -1.13;
          rightLeg.shoeGroup.rotation.x = -1.13;
        } else {
          const jump = Math.sin(((cycle - 0.45) / 0.55) * Math.PI);
          hipsPivot.position.set(0, 0.94 + jump * 0.32, 0);
          leftArm.shoulderPivot.rotation.set(-2.6 * jump, 0, 0.2);
          rightArm.shoulderPivot.rotation.set(-2.6 * jump, 0, -0.2);
        }
      } else if (activeClip === 'jog') {
        const runStride = Math.sin(t * 5.2);
        hipsPivot.position.y = 0.94 + Math.abs(runStride) * 0.05;
        spinePivot.rotation.x = 0.12;
        leftArm.shoulderPivot.rotation.x = runStride * 0.65;
        rightArm.shoulderPivot.rotation.x = -runStride * 0.65;
        leftArm.elbowPivot.rotation.x = 1.1;
        rightArm.elbowPivot.rotation.x = 1.1;
        leftLeg.hipLegPivot.rotation.x = -runStride * 0.65;
        rightLeg.hipLegPivot.rotation.x = runStride * 0.65;
        leftLeg.kneePivot.rotation.x = runStride < 0 ? -runStride * 1.1 : 0.2;
        rightLeg.kneePivot.rotation.x = runStride > 0 ? runStride * 1.1 : 0.2;
      } else if (activeClip === 'stretch_flow') {
        if (variant === 'curl') {
          leftArm.elbowPivot.rotation.x = 0.2 + halfPhase * 1.95;
          rightArm.elbowPivot.rotation.x = 0.2 + halfPhase * 1.95;
        } else if (variant === 'tricep_ext') {
          leftArm.shoulderPivot.rotation.x = -0.15;
          rightArm.shoulderPivot.rotation.x = -0.15;
          leftArm.elbowPivot.rotation.x = 1.65 * (1 - halfPhase);
          rightArm.elbowPivot.rotation.x = 1.65 * (1 - halfPhase);
        } else if (variant === 'overhead_push') {
          leftArm.shoulderPivot.rotation.set(-halfPhase * 2.5, 0, 0.45 + halfPhase * 0.5);
          rightArm.shoulderPivot.rotation.set(-halfPhase * 2.5, 0, -0.45 - halfPhase * 0.5);
          leftArm.elbowPivot.rotation.x = 1.1 * (1 - halfPhase);
          rightArm.elbowPivot.rotation.x = 1.1 * (1 - halfPhase);
        } else if (variant === 'row_pull') {
          spinePivot.rotation.x = 0.25;
          leftArm.shoulderPivot.rotation.set(-1.35 + halfPhase * 1.45, 0, 0.35);
          rightArm.shoulderPivot.rotation.set(-1.35 + halfPhase * 1.45, 0, -0.35);
          leftArm.elbowPivot.rotation.x = halfPhase * 1.55;
          rightArm.elbowPivot.rotation.x = halfPhase * 1.55;
        } else {
          spinePivot.rotation.z = phase * 0.22;
          leftArm.shoulderPivot.rotation.z = 0.4 + halfPhase * 1.4;
          rightArm.shoulderPivot.rotation.z = -0.4 - halfPhase * 1.4;
        }
      } else {
        const lift = halfPhase;
        hipsPivot.position.y = 0.94 + lift * 0.04;
        leftArm.shoulderPivot.rotation.z = 0.14 + Math.sin(t * 1.5) * 0.03;
        rightArm.shoulderPivot.rotation.z = -0.14 - Math.sin(t * 1.5) * 0.03;
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const currentProps = propsRef.current;

      // Handle Model Command changes (e.g. user toggled dropdown or uploaded model)
      if (modelCommandRef.current) {
        const cmd = modelCommandRef.current;
        modelCommandRef.current = null;
        if (cmd.action === 'load' && cmd.url) {
          load3DModel(cmd.url, cmd.fileType || 'glb');
        } else if (cmd.action === 'reset') {
          if (glbScene) {
            scene.remove(glbScene);
            glbScene = null;
          }
          if (glbMixer) {
            glbMixer.stopAllAction();
            glbMixer = null;
          }
          rootPivot.visible = true;
          setModelSource('procedural');
        }
      }

      // Performance guard (< 40 FPS)
      if (!isSoftwareGl && dt > 0.03) {
        lowFpsFrames += 1;
        if (lowFpsFrames > 45 && renderer.shadowMap.enabled) {
          renderer.shadowMap.enabled = false;
          setFpsWarning(true);
        }
      } else {
        lowFpsFrames = Math.max(0, lowFpsFrames - 1);
      }

      if (!currentProps.isPaused) {
        simTime += dt * currentProps.timeScale;
      }

      // Floor vs Standing Dynamic Camera Focus
      const isFloor = [
        'pushup',
        'diamond_pushup',
        'plank',
        'mountain_climber',
        'crunch',
        'glute_bridge',
      ].includes(currentProps.clip);
      const targetCenterY = isFloor ? 0.28 : 0.78;
      controls.target.y += (targetCenterY - controls.target.y) * THREE.MathUtils.clamp(dt * 4.0, 0, 1);

      // Smoothly transition camera preset if preset or clip changed
      if (
        currentProps.cameraPreset !== lastPresetWatched ||
        currentProps.clip !== lastClipWatched
      ) {
        lastPresetWatched = currentProps.cameraPreset;
        lastClipWatched = currentProps.clip;
        manualOrbitActive = false;
      }
      if (!manualOrbitActive) {
        const targetCam = getPresetCameraPosition(currentProps.cameraPreset, isFloor);
        const dampFactor = 1 - Math.exp(-6 * dt);
        camera.position.lerp(targetCam, dampFactor);
        if (camera.position.distanceTo(targetCam) < 0.03) {
          manualOrbitActive = true;
        }
      }

      controls.update();

      // Update muscle highlight shader uniforms and PBR materials
      const lerpAlpha = dt <= 0.001 ? 1.0 : 1 - Math.exp(-8 * dt);
      const pulse = 0.5 + 0.5 * Math.sin(simTime * 3.0);
      MUSCLE_ORDER.forEach((m) => {
        const mat = muscleMaterials[m];
        const u = mat.userData.muscleUniforms;
        if (!u) return;
        const isPrimary = currentProps.primaryMuscles.includes(m) ? 1.0 : 0.0;
        const isSecondary = currentProps.secondaryMuscles.includes(m) ? 1.0 : 0.0;
        u.uTime.value = simTime;
        u.uPrimaryWeight.value += (isPrimary - u.uPrimaryWeight.value) * lerpAlpha;
        u.uSecondaryWeight.value += (isSecondary - u.uSecondaryWeight.value) * lerpAlpha;
        u.uDebugMode.value = currentProps.debugMuscleMask ? 1.0 : 0.0;

        const restingHex = RESTING_COLORS[m];
        if (currentProps.debugMuscleMask) {
          mat.color.setHex(DEBUG_COLORS[m]);
          mat.emissive.setHex(DEBUG_COLORS[m]);
          mat.emissiveIntensity = 0.45;
        } else if (u.uPrimaryWeight.value > 0.05) {
          mat.color.setHex(0xff3b1f).lerp(new THREE.Color(0xf97316), pulse);
          mat.emissive.setHex(0xeb3814).lerp(new THREE.Color(0xf97316), pulse * 0.5);
          mat.emissiveIntensity = (0.75 + 0.35 * pulse) * u.uPrimaryWeight.value;
        } else if (u.uSecondaryWeight.value > 0.05) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xd97706);
          mat.emissiveIntensity = 0.45 * u.uSecondaryWeight.value;
        } else {
          mat.color.setHex(restingHex);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });

      if (glbMixer && !currentProps.isPaused) {
        glbMixer.update(dt * currentProps.timeScale);
      } else {
        applyProceduralKinematics(
          currentProps.clip,
          currentProps.biomechanicalVariant || 'standard',
          simTime
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[480px] bg-[#0C0C0E] rounded-2xl overflow-hidden border border-[#262626]">
      {/* Dedicated empty canvas mount ref outside React HUD overlays */}
      <div
        ref={mountRef}
        data-testid="workout-3d-canvas"
        className="w-full h-full min-h-[480px]"
        aria-label="Viewport Studio Latihan 3D FitForge"
      />

      {/* Top Bar: Model Selector, File Uploader, and ArtStation/Sketchfab Guide */}
      <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-2 z-20 pointer-events-auto">
        {/* Model Selector Dropdown */}
        <div className="relative inline-flex items-center">
          <select
            value={selectedModel}
            onChange={(e) => handleModelChoiceChange(e.target.value as ModelChoice)}
            aria-label="Pilih Model Karakter 3D"
            className="appearance-none pl-8 pr-7 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#202020] border border-[#2e2e2e] text-[11px] font-semibold text-neutral-200 cursor-pointer shadow-sm transition focus:outline-none focus:border-primary"
          >
            <option value="procedural">⚡ Atlet Kinematik Realistis (FitForge)</option>
            <option value="athlete">💪 Atlet Gym Pro Rig (.glb)</option>
            {customModelName && <option value="custom">📁 {customModelName}</option>}
          </select>
          <Sparkles className="w-3.5 h-3.5 text-[#EA580C] absolute left-2.5 pointer-events-none" />
        </div>

        {/* Upload ArtStation / Sketchfab / Custom Model Button (.glb, .fbx, .obj) */}
        <label
          htmlFor="model-upload-input"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#222] border border-[#2e2e2e] text-[11px] font-medium text-neutral-200 cursor-pointer transition shadow-sm hover:border-[#444]"
          title="Unggah model 3D format .glb, .fbx, atau .obj dari ArtStation, Sketchfab, atau Mixamo"
        >
          <Upload className="w-3.5 h-3.5 text-[#ff3b1f]" />
          <span>Unggah Model (.glb/.fbx/.obj)</span>
          <input
            id="model-upload-input"
            type="file"
            accept=".glb,.gltf,.fbx,.obj"
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>

        {/* ArtStation & Sketchfab 3D Models Guide Button */}
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#222] border border-[#2e2e2e] text-[11px] font-medium text-neutral-300 transition"
          title="Panduan Memasang Model ArtStation & Sketchfab"
        >
          <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
          <span>Panduan ArtStation / 3D</span>
        </button>

        {fpsWarning && (
          <span className="px-2 py-1.5 rounded-xl bg-[#FEF3C7] text-[#B45309] text-[10px] font-semibold">
            Mode Hemat GPU
          </span>
        )}
      </div>

      {/* Notice for static 3D mesh uploads without skeletal animations (e.g. ArtStation clay bases) */}
      {isStaticMesh && (
        <div className="absolute top-14 right-3 max-w-sm p-3 rounded-xl bg-black/85 backdrop-blur-md border border-[#F59E0B]/40 text-xs text-neutral-200 z-20 shadow-xl">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">
                Model 3D Statis (Tanpa Data Gerak / Skeletal Rig)
              </p>
              <p className="text-[11px] text-neutral-300 mt-1 leading-relaxed">
                Model ini berhasil dimuat dengan material kulit PBR. Untuk melihat gerakan push-up & latihan bergerak penuh, beralih ke <strong>Atlet Kinematik Realistis (FitForge)</strong> di menu atas.
              </p>
              <button
                type="button"
                onClick={() => handleModelChoiceChange('procedural')}
                className="mt-2 px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[10px] font-bold transition cursor-pointer"
              >
                Gunakan Atlet Kinematik →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ArtStation & Sketchfab Guide Modal */}
      {showGuideModal && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#18181B] border border-[#2e2e2e] rounded-2xl p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20">
                3D
              </span>
              <div>
                <h3 className="text-base font-bold text-white">Panduan Model 3D ArtStation & Sketchfab</h3>
                <p className="text-xs text-neutral-400">Gunakan model karakter anatomi manusia pilihan Anda</p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-neutral-300 mt-4">
              <div className="p-3 rounded-xl bg-black/40 border border-[#2c2c2e]">
                <div className="font-semibold text-white flex items-center gap-1.5 mb-1">
                  <span>1. Dari ArtStation (FREE Male Body)</span>
                  <a
                    href="https://www.artstation.com/marketplace/p/WrvL7/free-male-body"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-0.5 ml-1 text-[11px]"
                  >
                    Buka Link <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </div>
                <p className="text-neutral-400 leading-relaxed">
                  Login ke ArtStation, klik <strong>&quot;Free Download&quot;</strong> ($0.00). Ekstrak file zip, lalu unggah file <code className="text-amber-400 font-mono text-[11px]">.fbx</code> atau <code className="text-amber-400 font-mono text-[11px]">.obj</code> di dalamnya. Engine FitForge secara otomatis mengaplikasikan material kulit atletis PBR dan menyeimbangkan proporsi tubuh ke lantai.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-[#2c2c2e]">
                <div className="font-semibold text-white flex items-center gap-1.5 mb-1">
                  <span>2. Dari Sketchfab (Free 3D Models)</span>
                  <a
                    href="https://sketchfab.com/features/free-3d-models"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-0.5 ml-1 text-[11px]"
                  >
                    Buka Link <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </div>
                <p className="text-neutral-400 leading-relaxed">
                  Cari <code className="text-amber-400 font-mono text-[11px]">male athlete</code>, pilih model berlabel Downloadable, lalu unduh format <code className="text-emerald-400 font-mono text-[11px]">glTF (.glb)</code>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-[#2c2c2e]">
                <div className="font-semibold text-white mb-1">3. Cara Pasang ke FitForge:</div>
                <ul className="list-disc list-inside space-y-1 text-neutral-400">
                  <li><strong>Opsi Cepat:</strong> Klik tombol <strong>&quot;Unggah Model (.glb/.fbx/.obj)&quot;</strong> di bar kanan atas.</li>
                  <li><strong>Opsi Permanen:</strong> Letakkan file di folder proyek <code className="text-amber-400 font-mono text-[11px]">public/models/trainer.glb</code>.</li>
                </ul>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition"
              >
                Tutup & Mulai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
