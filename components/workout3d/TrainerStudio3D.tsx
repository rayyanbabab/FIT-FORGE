'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import {
  Upload,
  Sparkles,
  ExternalLink,
  HelpCircle,
  X,
  AlertTriangle,
  Dumbbell,
  Palette,
} from 'lucide-react';
import {
  MUSCLE_LABELS_ID,
  type AnimationClipName,
  type MuscleGroup,
} from '@/data/exerciseClipMap';
import {
  MUSCLE_ORDER,
  SKIN_THEME_PALETTES,
  buildHumanoidRig,
  applyHumanoidRigPose,
  createReactiveAnatomicalMaterial,
  createGymDumbbellProp,
  updateReactiveMuscleMaterials,
  applyThemeToReactiveMaterials,
  type CharacterSkinTheme,
  type HumanoidRig,
  type ReactiveMuscleMaterialEntry,
} from '@/lib/characterRig';

export type CameraPreset = 'front' | 'side' | 'back';
export type ModelChoice = 'athlete' | 'avatar_human' | 'procedural' | 'custom';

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

function getPresetCameraPosition(preset: CameraPreset, isFloor: boolean): THREE.Vector3 {
  if (isFloor) {
    if (preset === 'side') return new THREE.Vector3(2.35, 0.72, 0.08);
    if (preset === 'back') return new THREE.Vector3(-1.25, 0.82, -1.95);
    return new THREE.Vector3(1.38, 0.84, 1.98);
  }
  if (preset === 'side') return new THREE.Vector3(3.05, 1.18, 0.32);
  if (preset === 'back') return new THREE.Vector3(-1.3, 1.42, -2.8);
  return new THREE.Vector3(1.48, 1.42, 2.72);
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
  const [selectedModel, setSelectedModel] = useState<ModelChoice>('athlete');
  const [skinTheme, setSkinTheme] = useState<CharacterSkinTheme>('athletic_warm');
  const [showEquipment, setShowEquipment] = useState(true);
  const [isStaticMesh, setIsStaticMesh] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(true);
  const [fpsWarning, setFpsWarning] = useState(false);
  const [customModelName, setCustomModelName] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);

  const modelCommandRef = useRef<{
    action: 'load' | 'reset';
    url?: string;
    fileType?: 'glb' | 'fbx' | 'obj';
  } | null>(null);
  const selectedModelRef = useRef<ModelChoice>('athlete');

  const propsRef = useRef({
    clip,
    biomechanicalVariant,
    primaryMuscles,
    secondaryMuscles,
    timeScale,
    isPaused,
    cameraPreset,
    debugMuscleMask,
    skinTheme,
    showEquipment,
    hoveredMuscle,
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
      skinTheme,
      showEquipment,
      hoveredMuscle,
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
    skinTheme,
    showEquipment,
    hoveredMuscle,
  ]);

  const handleModelChoiceChange = (choice: ModelChoice) => {
    setSelectedModel(choice);
    selectedModelRef.current = choice;
    setHoveredMuscle(null);
    if (choice === 'athlete') {
      setIsLoadingModel(true);
      modelCommandRef.current = { action: 'load', url: '/models/athlete.glb', fileType: 'glb' };
      setCustomModelName(null);
    } else if (choice === 'avatar_human') {
      setIsLoadingModel(true);
      modelCommandRef.current = { action: 'load', url: '/models/trainer.glb', fileType: 'glb' };
      setCustomModelName(null);
    } else if (choice === 'procedural') {
      setIsLoadingModel(false);
      modelCommandRef.current = { action: 'reset' };
      setCustomModelName(null);
      setIsStaticMesh(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    const fileType = ext === 'fbx' ? 'fbx' : ext === 'obj' ? 'obj' : 'glb';
    const url = URL.createObjectURL(file);
    setIsLoadingModel(true);
    selectedModelRef.current = 'custom';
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
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0c0e);
    scene.fog = new THREE.FogExp2(0x0c0c0e, 0.075);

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

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.copy(getPresetCameraPosition(propsRef.current.cameraPreset, initialIsFloor));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, initialIsFloor ? 0.30 : 0.86, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 6.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.015;
    controls.update();

    let manualOrbitActive = false;
    let lastPresetWatched: CameraPreset = propsRef.current.cameraPreset;
    let lastClipWatched: AnimationClipName = propsRef.current.clip;

    controls.addEventListener('start', () => {
      manualOrbitActive = true;
    });

    // Studio 3-Point Athletic Lighting Rig (calibrated to preserve 3D muscle depth without blowing out highlights)
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x090a0f, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    keyLight.position.set(2.5, 4.4, 3.1);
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

    const rimLight = new THREE.SpotLight(0xf97316, 3.4, 11, Math.PI / 3, 0.45, 1.2);
    rimLight.position.set(-2.1, 2.9, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.68);
    fillLight.position.set(-2.3, 0.9, 1.9);
    scene.add(fillLight);

    // Studio Arena Floor + Subtle Polar Grid + Dynamic Contact Shadow
    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(6, 56),
      new THREE.MeshStandardMaterial({
        color: 0x101115,
        roughness: 0.78,
        metalness: 0.22,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const polarGrid = new THREE.PolarGridHelper(2.2, 12, 5, 64, 0x27272a, 0x1c1c20);
    polarGrid.position.y = 0.004;
    scene.add(polarGrid);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(0,0,0,0.68)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = 0.008;
    scene.add(contactShadowMesh);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.21, 72),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.01;
    scene.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.605, 56),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.012;
    scene.add(innerRing);

    // =========================================================================
    // PROCEDURAL FALLBACK MANNEQUIN (Built with standard rig bone names so
    // the exact same HumanoidRig IK & Muscle Shader engine drives it!)
    // =========================================================================
    const procRoot = new THREE.Group();
    procRoot.name = 'ProceduralAthleteScene';

    const procMatEntries: ReactiveMuscleMaterialEntry[] = [];
    const makeProcMat = (muscle: MuscleGroup | null, isShorts = false) => {
      const entry = createReactiveAnatomicalMaterial(muscle, isShorts, propsRef.current.skinTheme);
      entry.material.name = muscle ? `M_Muscle_${muscle}` : isShorts ? 'M_Shorts' : 'M_Skin';
      procMatEntries.push(entry);
      return entry.material;
    };

    const pSkin = makeProcMat(null, false);
    const pShorts = makeProcMat(null, true);
    const pMuscles: Record<MuscleGroup, THREE.MeshStandardMaterial> = {} as Record<
      MuscleGroup,
      THREE.MeshStandardMaterial
    >;
    MUSCLE_ORDER.forEach((m) => {
      const isShortsZone = m === 'glutes' || m === 'quads' || m === 'hamstrings';
      pMuscles[m] = makeProcMat(m, isShortsZone);
    });

    const pHairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
    const pAccentMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      emissive: 0xea580c,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    const pSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    // Build named skeleton hierarchy compatible with buildHumanoidRig()
    const pelvis = new THREE.Group();
    pelvis.name = 'pelvis';
    pelvis.position.set(0, 0.96, 0);
    procRoot.add(pelvis);

    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.16, 20), pMuscles.glutes);
    pelvis.add(pelvisMesh);

    const spine1 = new THREE.Group();
    spine1.name = 'spine_01';
    spine1.position.set(0, 0.09, 0);
    pelvis.add(spine1);

    const absMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.2, 20), pMuscles.abs);
    absMesh.position.set(0, 0.09, 0.015);
    spine1.add(absMesh);

    const spine2 = new THREE.Group();
    spine2.name = 'spine_02';
    spine2.position.set(0, 0.16, 0);
    spine1.add(spine2);

    const latsMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.14, 0.26, 20),
      pMuscles.back_lats
    );
    latsMesh.scale.set(1.12, 1.0, 0.68);
    latsMesh.position.set(0, 0.08, -0.015);
    spine2.add(latsMesh);

    const spine3 = new THREE.Group();
    spine3.name = 'spine_03';
    spine3.position.set(0, 0.1, 0);
    spine2.add(spine3);

    [-1, 1].forEach((s) => {
      const pec = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.11, 10, 16), pMuscles.chest);
      pec.rotation.z = -s * 0.24;
      pec.rotation.y = -s * 0.16;
      pec.position.set(s * 0.085, 0.08, 0.065);
      spine3.add(pec);
    });

    const neck = new THREE.Group();
    neck.name = 'neck_01';
    neck.position.set(0, 0.2, 0);
    spine3.add(neck);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 16), pSkin);
    neckMesh.position.y = 0.04;
    neck.add(neckMesh);

    const head = new THREE.Group();
    head.name = 'head';
    head.position.set(0, 0.1, 0.01);
    neck.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.098, 24, 24), pSkin);
    skull.scale.set(0.88, 1.14, 1.02);
    skull.position.y = 0.04;
    head.add(skull);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.54),
      pHairMat
    );
    hair.scale.set(0.9, 1.14, 1.04);
    hair.position.set(0, 0.052, -0.004);
    head.add(hair);

    const headband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.028, 28, 1, true),
      pAccentMat
    );
    headband.position.set(0, 0.065, 0.005);
    head.add(headband);

    // Procedural Arms
    (['l', 'r'] as const).forEach((sideKey) => {
      const s = sideKey === 'l' ? 1 : -1;
      const clav = new THREE.Group();
      clav.name = `clavicle_${sideKey}`;
      clav.position.set(s * 0.05, 0.16, 0);
      spine3.add(clav);

      const upper = new THREE.Group();
      upper.name = `upperarm_${sideKey}`;
      upper.position.set(s * 0.16, 0, 0);
      clav.add(upper);

      const delt = new THREE.Mesh(new THREE.SphereGeometry(0.076, 18, 18), pMuscles.shoulders);
      delt.scale.set(0.95, 1.15, 0.95);
      upper.add(delt);

      const bic = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.17, 8, 14), pMuscles.biceps);
      bic.position.set(0, -0.13, 0.02);
      upper.add(bic);

      const tric = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.17, 8, 14), pMuscles.triceps);
      tric.position.set(0, -0.13, -0.02);
      upper.add(tric);

      const lower = new THREE.Group();
      lower.name = `lowerarm_${sideKey}`;
      lower.position.set(0, -0.265, 0);
      upper.add(lower);

      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.19, 8, 14), pMuscles.forearms);
      fore.position.set(0, -0.125, 0);
      lower.add(fore);

      const hand = new THREE.Group();
      hand.name = `hand_${sideKey}`;
      hand.position.set(0, -0.255, 0);
      lower.add(hand);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.028), pSkin);
      palm.position.set(0, -0.035, 0);
      hand.add(palm);
    });

    // Procedural Legs
    (['l', 'r'] as const).forEach((sideKey) => {
      const s = sideKey === 'l' ? 1 : -1;
      const thigh = new THREE.Group();
      thigh.name = `thigh_${sideKey}`;
      thigh.position.set(s * 0.11, -0.02, 0);
      pelvis.add(thigh);

      const quad = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.28, 8, 14), pMuscles.quads);
      quad.position.set(0, -0.22, 0.022);
      thigh.add(quad);

      const ham = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.062, 0.28, 8, 14),
        pMuscles.hamstrings
      );
      ham.position.set(0, -0.22, -0.022);
      thigh.add(ham);

      const calf = new THREE.Group();
      calf.name = `calf_${sideKey}`;
      calf.position.set(0, -0.45, 0);
      thigh.add(calf);

      const kneecap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 14), pSkin);
      kneecap.position.set(0, 0, 0.015);
      calf.add(kneecap);

      const calfMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.053, 0.28, 8, 14),
        pMuscles.calves
      );
      calfMesh.position.set(0, -0.22, -0.01);
      calf.add(calfMesh);

      const foot = new THREE.Group();
      foot.name = `foot_${sideKey}`;
      foot.position.set(0, -0.44, 0);
      calf.add(foot);

      const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 8, 14), pShorts);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.scale.set(0.92, 1.1, 0.75);
      shoeUpper.position.set(0, -0.02, 0.05);
      foot.add(shoeUpper);

      const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.03, 0.23), pSoleMat);
      midsole.position.set(0, -0.048, 0.055);
      foot.add(midsole);

      const ball = new THREE.Group();
      ball.name = `ball_${sideKey}`;
      ball.position.set(0, -0.06, 0.14);
      foot.add(ball);
    });

    const proceduralRig = buildHumanoidRig(procRoot, {
      theme: propsRef.current.skinTheme,
      castShadow: !isSoftwareGl,
      attachProps: true,
      targetHeight: 1.78,
    })!;
    // Hide stylized fallback while loading real 33k-vertex athlete.glb rig on startup!
    proceduralRig.modelRoot.visible = selectedModelRef.current === 'procedural';
    scene.add(proceduralRig.modelRoot);

    // =========================================================================
    // EXTERNAL 3D RIGGED / STATIC MODEL MANAGEMENT (.glb, .fbx, .obj)
    // =========================================================================
    let importedRig: HumanoidRig | null = null;
    let importedStaticGroup: THREE.Group | null = null;
    let importedMixer: THREE.AnimationMixer | null = null;

    const gltfLoader = new GLTFLoader();
    const fbxLoader = new FBXLoader();
    const objLoader = new OBJLoader();

    function clearImported() {
      if (importedRig) {
        scene.remove(importedRig.modelRoot);
        importedRig = null;
      }
      if (importedStaticGroup) {
        scene.remove(importedStaticGroup);
        importedStaticGroup = null;
      }
      if (importedMixer) {
        importedMixer.stopAllAction();
        importedMixer = null;
      }
    }

    function setupImportedCharacter(
      rawObj: THREE.Object3D,
      animations: THREE.AnimationClip[] = []
    ) {
      if (disposed) return;
      clearImported();

      // First try building a calibrated HumanoidRig (drives 53-bone athlete.glb, 84-bone trainer.glb, Mixamo FBX/GLB!)
      const rig = buildHumanoidRig(rawObj, {
        theme: propsRef.current.skinTheme,
        castShadow: !isSoftwareGl,
        attachProps: true,
        targetHeight: 1.78,
      });

      if (rig) {
        importedRig = rig;
        scene.add(rig.modelRoot);
        proceduralRig.modelRoot.visible = false;
        setIsStaticMesh(false);
        setIsLoadingModel(false);
        return;
      }

      // Fallback for non-rigged static meshes (e.g. raw ZBrush/ArtStation .obj sculpts or embedded clip GLBs)
      const group = new THREE.Group();
      group.add(rawObj);
      const skinEntry = createReactiveAnatomicalMaterial(null, false, propsRef.current.skinTheme);
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
          const m = mesh.material as THREE.MeshStandardMaterial;
          if (!m || !m.map) {
            mesh.material = skinEntry.material;
          }
        }
      });

      const bbox = new THREE.Box3().setFromObject(group);
      const size = bbox.getSize(new THREE.Vector3());
      if (size.y > 0.001) {
        group.scale.setScalar(1.78 / size.y);
        const reBox = new THREE.Box3().setFromObject(group);
        const c = reBox.getCenter(new THREE.Vector3());
        group.position.set(-c.x, -reBox.min.y, -c.z);
      }

      importedStaticGroup = group;
      scene.add(group);
      proceduralRig.modelRoot.visible = false;

      if (animations.length > 0) {
        importedMixer = new THREE.AnimationMixer(group);
        importedMixer.clipAction(animations[0]).play();
        setIsStaticMesh(false);
      } else {
        setIsStaticMesh(true);
      }
      setIsLoadingModel(false);
    }

    function load3DModel(modelUrl: string, fileType: 'glb' | 'fbx' | 'obj' = 'glb') {
      const onError = () => {
        if (disposed) return;
        clearImported();
        proceduralRig.modelRoot.visible = true;
        setIsStaticMesh(false);
        setIsLoadingModel(false);
      };

      if (fileType === 'fbx') {
        fbxLoader.load(
          modelUrl,
          (fbx) => setupImportedCharacter(fbx, fbx.animations || []),
          undefined,
          onError
        );
      } else if (fileType === 'obj') {
        objLoader.load(modelUrl, (obj) => setupImportedCharacter(obj), undefined, onError);
      } else {
        gltfLoader.load(
          modelUrl,
          (gltf) => setupImportedCharacter(gltf.scene, gltf.animations || []),
          undefined,
          onError
        );
      }
    }

    // React StrictMode-safe initial model load: runs cleanly on mount (and remount) without consuming a one-shot ref!
    if (selectedModelRef.current === 'athlete') {
      load3DModel('/models/athlete.glb', 'glb');
    } else if (selectedModelRef.current === 'avatar_human') {
      load3DModel('/models/trainer.glb', 'glb');
    } else {
      setIsLoadingModel(false);
    }

    // Raycaster for live 3D muscle hover inspection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    let pointerDirty = false;
    let raycastSkip = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      pointerDirty = true;
    };
    const onPointerLeave = () => {
      pointerDirty = false;
      setHoveredMuscle(null);
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const clock = new THREE.Clock();
    let simTime = 0.45;
    let lowFpsFrames = 0;
    let lastAppliedTheme: CharacterSkinTheme = propsRef.current.skinTheme;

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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const currentProps = propsRef.current;

      // Process queued model load / reset commands
      if (modelCommandRef.current) {
        const cmd = modelCommandRef.current;
        modelCommandRef.current = null;
        if (cmd.action === 'load' && cmd.url) {
          load3DModel(cmd.url, cmd.fileType || 'glb');
        } else if (cmd.action === 'reset') {
          clearImported();
          proceduralRig.modelRoot.visible = true;
          setIsStaticMesh(false);
          setIsLoadingModel(false);
        }
      }

      // GPU performance guard (< 40 FPS)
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

      const isFloor = [
        'pushup',
        'diamond_pushup',
        'plank',
        'mountain_climber',
        'crunch',
        'glute_bridge',
      ].includes(currentProps.clip);
      const targetCenterY = isFloor ? 0.30 : 0.86;
      controls.target.y +=
        (targetCenterY - controls.target.y) * THREE.MathUtils.clamp(dt * 4.2, 0, 1);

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

      const activeRig = importedRig || (proceduralRig.modelRoot.visible ? proceduralRig : null);

      if (activeRig) {
        if (currentProps.skinTheme !== lastAppliedTheme) {
          lastAppliedTheme = currentProps.skinTheme;
          applyThemeToReactiveMaterials(activeRig.reactiveMaterials, lastAppliedTheme);
        }

        const poseRes = applyHumanoidRigPose(activeRig, {
          clip: currentProps.clip,
          variant: currentProps.biomechanicalVariant || 'standard',
          time: simTime,
        });

        // Respect user's 3D dumbbell prop toggle
        if (activeRig.dumbbellL && activeRig.dumbbellR) {
          const showDb = currentProps.showEquipment && poseRes.usesWeights;
          activeRig.dumbbellL.visible = showDb;
          activeRig.dumbbellR.visible = showDb;
        }

        // Dynamic contact shadow tracking pelvis projection
        if (activeRig.bones.hips) {
          const hp = activeRig.bones.hips.obj.getWorldPosition(new THREE.Vector3());
          contactShadowMesh.position.x = hp.x;
          contactShadowMesh.position.z = hp.z;
          const shadowScale = isFloor ? 1.25 : THREE.MathUtils.clamp(1.15 - (hp.y - 0.95) * 0.4, 0.7, 1.2);
          contactShadowMesh.scale.setScalar(shadowScale);
        }

        // Throttled raycast for 3D muscle hover tooltip
        raycastSkip = (raycastSkip + 1) % 3;
        if (pointerDirty && raycastSkip === 0) {
          pointerDirty = false;
          raycaster.setFromCamera(pointerNdc, camera);
          const meshes = Array.from(activeRig.meshMaterialMuscles.keys());
          const hits = raycaster.intersectObjects(meshes, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const slots = activeRig.meshMaterialMuscles.get(hit.object as THREE.Mesh);
            const matIdx = hit.face?.materialIndex ?? 0;
            const found = slots?.[matIdx] ?? null;
            setHoveredMuscle((prev) => (prev === found ? prev : found));
          } else {
            setHoveredMuscle((prev) => (prev === null ? prev : null));
          }
        }

        updateReactiveMuscleMaterials(activeRig.reactiveMaterials, {
          dt,
          simTime,
          contraction: poseRes.contraction,
          primaryMuscles: currentProps.primaryMuscles,
          secondaryMuscles: currentProps.secondaryMuscles,
          hoveredMuscle: currentProps.hoveredMuscle,
          debugMuscleMask: currentProps.debugMuscleMask,
          theme: currentProps.skinTheme,
        });
      } else if (importedMixer && !currentProps.isPaused) {
        importedMixer.update(dt * currentProps.timeScale);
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const hoveredMuscleBadge = hoveredMuscle
    ? `${MUSCLE_LABELS_ID[hoveredMuscle]} · ${
        primaryMuscles.includes(hoveredMuscle)
          ? 'Otot Primer'
          : secondaryMuscles.includes(hoveredMuscle)
            ? 'Otot Sekunder'
            : 'Stabilisator'
      }`
    : null;

  return (
    <div className="relative w-full h-full min-h-[480px] bg-[#0C0C0E] rounded-2xl overflow-hidden border border-[#262626]">
      <div
        ref={mountRef}
        data-testid="workout-3d-canvas"
        className="w-full h-full min-h-[480px] cursor-grab active:cursor-grabbing"
        aria-label="Viewport Studio Latihan 3D FitForge"
      />

      {/* Live 3D Muscle Hover Tooltip */}
      {hoveredMuscleBadge && (
        <div className="absolute top-16 left-3 z-20 px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-[#F97316]/40 text-[11px] font-semibold text-white pointer-events-none flex items-center gap-2 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-[#F97316] animate-ping" />
          <span>{hoveredMuscleBadge}</span>
        </div>
      )}

      {/* Top Bar: Model Selector, Skin Theme, Equipment Toggle, Uploader & Guide */}
      <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-2 z-20 pointer-events-auto">
        {isLoadingModel && (
          <span className="px-2.5 py-1.5 rounded-xl bg-[#161616]/95 border border-[#2e2e2e] text-[11px] font-semibold text-amber-400 animate-pulse">
            Memuat Rig 3D...
          </span>
        )}

        {/* Character Rig Selector */}
        <div className="relative inline-flex items-center">
          <select
            value={selectedModel}
            onChange={(e) => handleModelChoiceChange(e.target.value as ModelChoice)}
            aria-label="Pilih Model Karakter 3D"
            className="appearance-none pl-8 pr-7 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#202020] border border-[#2e2e2e] text-[11px] font-semibold text-neutral-200 cursor-pointer shadow-sm transition focus:outline-none focus:border-primary"
          >
            <option value="athlete">💪 Atlet Anatomi Pro (53-Bone IK Rig)</option>
            <option value="avatar_human">🧑 Trainer Manusia HD (84-Bone Rig)</option>
            <option value="procedural">⚡ Manekin Biomekanik Stylized</option>
            {customModelName && <option value="custom">📁 {customModelName}</option>}
          </select>
          <Sparkles className="w-3.5 h-3.5 text-[#EA580C] absolute left-2.5 pointer-events-none" />
        </div>

        {/* Skin / Visual Theme Selector */}
        <div className="relative inline-flex items-center">
          <select
            value={skinTheme}
            onChange={(e) => setSkinTheme(e.target.value as CharacterSkinTheme)}
            aria-label="Pilih Tema Visual Karakter 3D"
            className="appearance-none pl-7 pr-6 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#202020] border border-[#2e2e2e] text-[11px] font-medium text-neutral-200 cursor-pointer shadow-sm transition focus:outline-none focus:border-primary"
          >
            {(Object.keys(SKIN_THEME_PALETTES) as CharacterSkinTheme[]).map((k) => (
              <option key={k} value={k}>
                {SKIN_THEME_PALETTES[k].label}
              </option>
            ))}
          </select>
          <Palette className="w-3.5 h-3.5 text-[#F59E0B] absolute left-2.5 pointer-events-none" />
        </div>

        {/* 3D Dumbbell Prop Toggle */}
        <button
          type="button"
          onClick={() => setShowEquipment((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition cursor-pointer ${
            showEquipment
              ? 'bg-[#EA580C]/20 border-[#EA580C]/50 text-[#F97316]'
              : 'bg-[#161616]/95 border-[#2e2e2e] text-neutral-400 hover:text-white'
          }`}
          title="Tampilkan / Sembunyikan Alat Beban 3D (Dumbbell)"
        >
          <Dumbbell className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Alat 3D</span>
        </button>

        {/* Custom Model Upload (.glb, .fbx, .obj) */}
        <label
          htmlFor="model-upload-input"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#222] border border-[#2e2e2e] text-[11px] font-medium text-neutral-200 cursor-pointer transition shadow-sm hover:border-[#444]"
          title="Unggah model 3D format .glb, .fbx, atau .obj (otomatis mendeteksi rig Mixamo / Unreal)"
        >
          <Upload className="w-3.5 h-3.5 text-[#ff3b1f]" />
          <span className="hidden md:inline">Unggah (.glb/.fbx/.obj)</span>
          <input
            id="model-upload-input"
            type="file"
            accept=".glb,.gltf,.fbx,.obj"
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>

        {/* Guide Modal Trigger */}
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#161616]/95 hover:bg-[#222] border border-[#2e2e2e] text-[11px] font-medium text-neutral-300 transition cursor-pointer"
          title="Panduan Memasang Model ArtStation, Mixamo & Sketchfab"
        >
          <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
          <span className="hidden lg:inline">Panduan 3D</span>
        </button>

        {fpsWarning && (
          <span className="px-2 py-1.5 rounded-xl bg-[#FEF3C7] text-[#B45309] text-[10px] font-semibold">
            Mode Hemat GPU
          </span>
        )}
      </div>

      {/* Notice only when user uploads a raw unrigged sculpt (e.g. static .obj without bones) */}
      {isStaticMesh && (
        <div className="absolute top-14 right-3 max-w-sm p-3 rounded-xl bg-black/85 backdrop-blur-md border border-[#F59E0B]/40 text-xs text-neutral-200 z-20 shadow-xl">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white text-[11px]">
                Mesh Statis (Tanpa Skeletal Bone Hierarchy)
              </p>
              <p className="text-[11px] text-neutral-300 mt-1 leading-relaxed">
                File kustom ini dimuat dengan material PBR. Untuk animasi IK & sorotan otot penuh, gunakan{' '}
                <strong>Atlet Anatomi Pro (53-Bone IK Rig)</strong> atau unggah model ber-rig Mixamo/Unreal.
              </p>
              <button
                type="button"
                onClick={() => handleModelChoiceChange('athlete')}
                className="mt-2 px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[10px] font-bold transition cursor-pointer"
              >
                Kembali ke Atlet Anatomi Pro →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ArtStation, Mixamo & Sketchfab 3D Guide Modal */}
      {showGuideModal && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#18181B] border border-[#2e2e2e] rounded-2xl p-6 shadow-2xl relative text-left">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20">
                3D
              </span>
              <div>
                <h3 className="text-base font-bold text-white">
                  Engine Karakter 3D & Skeletal IK FitForge
                </h3>
                <p className="text-xs text-neutral-400">
                  Mendukung otomatis rig Unreal (53-bone), Mixamo/HumanIK (84-bone), dan model kustom
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-neutral-300 mt-4">
              <div className="p-3 rounded-xl bg-black/40 border border-[#2c2c2e]">
                <div className="font-semibold text-white mb-1">
                  1. Karakter Bawaan (Siap Pakai & Terkalibrasi IK)
                </div>
                <p className="text-neutral-400 leading-relaxed">
                  <strong>Atlet Anatomi Pro (53-Bone Rig)</strong> memetakan 25 sub-material otot anatomi secara langsung dengan pendaran sinkron kontraksi & Analytical 2-Bone IK.{' '}
                  <strong>Trainer Manusia HD (84-Bone Rig)</strong> menyediakan tekstur manusia beresolusi tinggi dengan gerakan penuh.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-[#2c2c2e]">
                <div className="font-semibold text-white flex items-center gap-1.5 mb-1">
                  <span>2. Unggah Model Mixamo / Sketchfab / ArtStation</span>
                  <a
                    href="https://sketchfab.com/features/free-3d-models"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-0.5 ml-1 text-[11px]"
                  >
                    Sketchfab <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </div>
                <p className="text-neutral-400 leading-relaxed">
                  Unggah file <code className="text-emerald-400 font-mono text-[11px]">.glb</code> atau{' '}
                  <code className="text-amber-400 font-mono text-[11px]">.fbx</code> ber-skeleton humanoid (Mixamo / Unreal). Engine FitForge otomatis mengenali sendi dan menjalankan seluruh 12 gerakan latihan secara real-time.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition cursor-pointer"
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
