'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Maximize2, RotateCcw, Activity, Sparkles } from 'lucide-react';
import type { MuscleGroup } from '@/data/exerciseClipMap';
import {
  buildHumanoidRig,
  applyHumanoidRigPose,
  updateReactiveMuscleMaterials,
  applyThemeToReactiveMaterials,
  type CharacterSkinTheme,
  type HumanoidRig,
} from '@/lib/characterRig';

interface Athlete3DMannequinProps {
  dayName: string;
  splitTitle: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  readinessScore?: number;
}

const MUSCLE_NAMES_ID: Record<MuscleGroup, string> = {
  chest: 'Dada (Pectoralis)',
  back_lats: 'Punggung (Latissimus)',
  shoulders: 'Bahu (Deltoideus)',
  biceps: 'Bisep (Biceps Brachii)',
  triceps: 'Trisep (Triceps Brachii)',
  forearms: 'Lengan Bawah (Forearms)',
  quads: 'Paha Depan (Quadriceps)',
  hamstrings: 'Paha Belakang (Hamstrings)',
  glutes: 'Bokong (Gluteus)',
  calves: 'Betis (Gastrocnemius)',
  abs: 'Otot Inti (Abdominals)',
};

export function Athlete3DMannequin({
  dayName,
  splitTitle,
  primaryMuscles,
  secondaryMuscles = [],
  readinessScore = 92,
}: Athlete3DMannequinProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeView, setActiveView] = useState<'front' | 'back' | 'side'>('front');
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);
  const [isRotating, setIsRotating] = useState(true);
  const [skinTheme, setSkinTheme] = useState<CharacterSkinTheme>('athletic_warm');

  const propsRef = useRef({
    primaryMuscles,
    secondaryMuscles,
    isRotating,
    activeView,
    skinTheme,
    hoveredMuscle,
  });

  useEffect(() => {
    propsRef.current = {
      primaryMuscles,
      secondaryMuscles,
      isRotating,
      activeView,
      skinTheme,
      hoveredMuscle,
    };
  }, [primaryMuscles, secondaryMuscles, isRotating, activeView, skinTheme, hoveredMuscle]);

  const targetCameraPosRef = useRef<THREE.Vector3 | null>(null);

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

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 1.05, 2.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.92, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 4.4;
    controls.maxPolarAngle = Math.PI / 2 + 0.06;
    controls.minPolarAngle = Math.PI / 6;
    controls.update();

    let isUserInteracting = false;
    controls.addEventListener('start', () => {
      isUserInteracting = true;
      targetCameraPosRef.current = null;
    });
    controls.addEventListener('end', () => {
      isUserInteracting = false;
    });

    // Balanced 3-Point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x090a0f, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 1.85);
    keyLight.position.set(2.2, 3.6, 2.6);
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xf97316, 3.0, 10, Math.PI / 3, 0.45, 1.2);
    rimLight.position.set(-2.0, 2.5, -2.0);
    scene.add(rimLight);

    const blueFill = new THREE.DirectionalLight(0x38bdf8, 0.6);
    blueFill.position.set(-2.2, 0.7, 1.8);
    scene.add(blueFill);

    // Stage Root
    const athleteStage = new THREE.Group();
    scene.add(athleteStage);

    // Holographic Biometric Scan Rings
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.52, 48),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    floorRing.rotation.x = -Math.PI / 2;
    athleteStage.add(floorRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.27, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.002;
    athleteStage.add(innerRing);

    // Soft radial contact shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const g = sCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
      g.addColorStop(0, 'rgba(0,0,0,0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.003;
    athleteStage.add(shadowPlane);

    // Load Real 53-Bone Anatomical Athlete Rig (/models/athlete.glb)
    let activeRig: HumanoidRig | null = null;
    let lastTheme: CharacterSkinTheme = propsRef.current.skinTheme;

    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      '/models/athlete.glb',
      (gltf) => {
        if (disposed) return;
        const rig = buildHumanoidRig(gltf.scene, {
          theme: propsRef.current.skinTheme,
          castShadow: false,
          attachProps: false,
          targetHeight: 1.76,
        });
        if (rig) {
          activeRig = rig;
          athleteStage.add(rig.modelRoot);
        }
      },
      undefined,
      () => {}
    );

    // Interactive Raycasting for 3D Anatomical Muscle Hover Inspection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    let pointerDirty = false;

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
    let raycastFrameSkip = 0;

    const animate = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const cur = propsRef.current;

      // Smooth damped camera preset transitions
      if (targetCameraPosRef.current && !isUserInteracting) {
        camera.position.lerp(targetCameraPosRef.current, 1 - Math.exp(-7 * dt));
        if (camera.position.distanceTo(targetCameraPosRef.current) < 0.02) {
          targetCameraPosRef.current = null;
        }
      }

      if (cur.isRotating && !isUserInteracting && !targetCameraPosRef.current) {
        athleteStage.rotation.y = Math.sin(elapsed * 0.55) * 0.42;
      } else if (!cur.isRotating) {
        athleteStage.rotation.y += (0 - athleteStage.rotation.y) * (1 - Math.exp(-7 * dt));
      }

      if (activeRig) {
        if (cur.skinTheme !== lastTheme) {
          lastTheme = cur.skinTheme;
          applyThemeToReactiveMaterials(activeRig.reactiveMaterials, lastTheme);
        }

        const poseRes = applyHumanoidRigPose(activeRig, {
          clip: 'idle',
          time: elapsed * 0.55,
        });

        // Throttled raycast for smooth 60fps muscle hover detection
        raycastFrameSkip = (raycastFrameSkip + 1) % 3;
        if (pointerDirty && raycastFrameSkip === 0) {
          pointerDirty = false;
          raycaster.setFromCamera(pointerNdc, camera);
          const meshes = Array.from(activeRig.meshMaterialMuscles.keys());
          const hits = raycaster.intersectObjects(meshes, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const slots = activeRig.meshMaterialMuscles.get(hit.object as THREE.Mesh);
            const matIdx = hit.face?.materialIndex ?? 0;
            const foundMuscle = slots?.[matIdx] ?? null;
            setHoveredMuscle((prev) => (prev === foundMuscle ? prev : foundMuscle));
          } else {
            setHoveredMuscle((prev) => (prev === null ? prev : null));
          }
        }

        updateReactiveMuscleMaterials(activeRig.reactiveMaterials, {
          dt,
          simTime: elapsed,
          contraction: poseRes.contraction,
          primaryMuscles: cur.primaryMuscles,
          secondaryMuscles: cur.secondaryMuscles,
          hoveredMuscle: cur.hoveredMuscle,
          theme: cur.skinTheme,
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const setViewPreset = (view: 'front' | 'back' | 'side') => {
    setActiveView(view);
    setIsRotating(false);
    if (view === 'front') {
      targetCameraPosRef.current = new THREE.Vector3(0, 1.05, 2.85);
    } else if (view === 'back') {
      targetCameraPosRef.current = new THREE.Vector3(0, 1.05, -2.85);
    } else {
      targetCameraPosRef.current = new THREE.Vector3(2.75, 1.05, 0.15);
    }
  };

  const hoveredRole = hoveredMuscle
    ? primaryMuscles.includes(hoveredMuscle)
      ? 'Otot Primer Hari Ini'
      : secondaryMuscles.includes(hoveredMuscle)
        ? 'Otot Sekunder / Stabilisator'
        : 'Fase Pemulihan'
    : null;

  return (
    <div className="relative rounded-2xl bg-white dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#27272A] p-5 shadow-card overflow-hidden flex flex-col justify-between">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3 z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
              Kesiapan Biomekanik 3D (53-Bone Rig)
            </span>
          </div>
          <h3 className="text-base font-bold text-[#111111] dark:text-white mt-1">
            {dayName} · {splitTitle}
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
            Target aktivasi:{' '}
            {primaryMuscles.map((m) => MUSCLE_NAMES_ID[m]?.split(' ')[0] || m).join(', ')}
          </p>
        </div>

        {/* Readiness Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-[#202024] border border-neutral-200 dark:border-[#2d2d32]">
          <Activity className="w-4 h-4 text-[#EA580C]" />
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400 block leading-none">
              Readiness
            </span>
            <span className="text-xs font-bold text-[#111111] dark:text-white">
              {readinessScore}%
            </span>
          </div>
        </div>
      </div>

      {/* 3D Athlete Canvas Mount */}
      <div className="relative my-2 w-full h-[320px] flex items-center justify-center">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* View Angle & Skin Theme Controls */}
        <div className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 dark:bg-black/60 backdrop-blur-md p-1 rounded-xl border border-neutral-200 dark:border-white/10 z-10 shadow-xs">
          {(['front', 'back', 'side'] as const).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setViewPreset(view)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                activeView === view
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-neutral-600 dark:text-white/70 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10'
              }`}
            >
              {view === 'front' ? 'Depan' : view === 'back' ? 'Belakang' : 'Samping'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsRotating(!isRotating)}
            title="Toggle Rotasi Otomatis"
            className={`p-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
              isRotating
                ? 'text-[#EA580C]'
                : 'text-neutral-500 dark:text-white/60 hover:text-black dark:hover:text-white'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setSkinTheme((prev) =>
                prev === 'athletic_warm' ? 'cyber_obsidian' : 'athletic_warm'
              )
            }
            title="Ganti Tema Kulit / Cyber Anatomi"
            className="p-1.5 text-xs rounded-lg text-neutral-500 dark:text-white/70 hover:text-[#EA580C] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Live Interactive Muscle Hover Inspector OR Default Legend */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-black/65 backdrop-blur-md border border-neutral-200 dark:border-white/10 text-[11px] text-neutral-700 dark:text-white/90 pointer-events-none shadow-xs font-medium">
          <span
            className={`w-2 h-2 rounded-full ${
              hoveredMuscle ? 'bg-amber-400' : 'bg-[#EA580C] animate-pulse'
            }`}
          />
          {hoveredMuscle ? (
            <span>
              <strong>{MUSCLE_NAMES_ID[hoveredMuscle]}</strong> · {hoveredRole}
            </span>
          ) : (
            <span>Arahkan kursor ke otot 3D · Oranye = Otot Primer</span>
          )}
        </div>
      </div>

      {/* Muscle Focus Pill Badges (Bottom) */}
      <div className="pt-2 border-t border-neutral-100 dark:border-[#27272A] flex items-center justify-between gap-2 z-10">
        <div className="flex flex-wrap items-center gap-1.5">
          {primaryMuscles.map((m) => (
            <span
              key={m}
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#EA580C]/10 text-[#EA580C] border border-[#EA580C]/25"
            >
              {MUSCLE_NAMES_ID[m]?.split(' ')[0] || m}
            </span>
          ))}
          {secondaryMuscles.slice(0, 2).map((m) => (
            <span
              key={m}
              className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25"
            >
              {MUSCLE_NAMES_ID[m]?.split(' ')[0] || m} (Sekunder)
            </span>
          ))}
        </div>

        <Link
          href="/workout"
          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#EA580C] dark:hover:text-[#F97316] transition-colors py-1 px-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-[#202024]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Buka Studio 3D</span>
        </Link>
      </div>
    </div>
  );
}
