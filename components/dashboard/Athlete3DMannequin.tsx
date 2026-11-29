'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Maximize2, RotateCcw, Activity, ShieldCheck, Flame, User } from 'lucide-react';
import { MuscleGroup } from '@/data/exerciseClipMap';

interface Athlete3DMannequinProps {
  dayName: string;
  splitTitle: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  readinessScore?: number;
}

const MUSCLE_NAMES_ID: Record<string, string> = {
  chest: 'Dada (Pectoralis)',
  back_lats: 'Punggung (Latissimus)',
  shoulders: 'Bahu (Deltoideus)',
  biceps: 'Lengan Depan (Biceps)',
  triceps: 'Lengan Belakang (Triceps)',
  forearms: 'Lengan Bawah',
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
  const [hoveredMuscle, setHoveredMuscle] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(true);

  // References to communicate with three.js render loop
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const materialsRef = useRef<Record<string, THREE.MeshStandardMaterial>>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let frameId = 0;
    let disposed = false;

    // Detect software rendering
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
    const height = container.clientHeight || 420;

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

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.95, 2.75);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.78, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.4;
    controls.maxDistance = 4.5;
    controls.maxPolarAngle = Math.PI / 2 + 0.1;
    controls.minPolarAngle = Math.PI / 6;
    controlsRef.current = controls;

    let isUserInteracting = false;
    controls.addEventListener('start', () => {
      isUserInteracting = true;
    });
    controls.addEventListener('end', () => {
      isUserInteracting = false;
    });

    // Lights: Balanced 3-point setup to prevent blowing out orange into pale yellow
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x090a0f, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 1.4);
    keyLight.position.set(2.0, 3.2, 2.4);
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xf97316, 2.8, 10, Math.PI / 3, 0.45, 1.2);
    rimLight.position.set(-2, 2.5, -2);
    scene.add(rimLight);

    const blueFill = new THREE.DirectionalLight(0x38bdf8, 0.55);
    blueFill.position.set(-2, 0.5, 1.8);
    scene.add(blueFill);

    // Root Group
    const athleteGroup = new THREE.Group();
    scene.add(athleteGroup);

    // Ground Holographic Concentric Scan Ring Pedestal
    const ringGeo = new THREE.RingGeometry(0.36, 0.44, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(0, 0, 0);
    athleteGroup.add(floorRing);

    const innerRingGeo = new THREE.RingGeometry(0.18, 0.22, 36);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.set(0, 0.002, 0);
    athleteGroup.add(innerRing);

    // === REALISTIC HUMAN ATHLETE MATERIALS ===
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xc89675, // Warm athletic human skin tone
      roughness: 0.62,
      metalness: 0.04,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917, // Natural black/dark espresso hair
      roughness: 0.92,
      metalness: 0.05,
    });

    const headbandMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1f, // Energetic crimson/orange athletic headband
      roughness: 0.5,
      metalness: 0.2,
    });

    const apparelMat = new THREE.MeshStandardMaterial({
      color: 0x18191f, // Pro athletic compression fabric
      roughness: 0.85,
      metalness: 0.08,
    });

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xff4500, // Neon athletic piping/accent
      roughness: 0.4,
      metalness: 0.3,
    });

    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc, // High-performance foam midsole
      roughness: 0.35,
      metalness: 0.1,
    });

    const outsoleMat = new THREE.MeshStandardMaterial({
      color: 0x0f1013, // Durable rubber grip outsole
      roughness: 0.9,
      metalness: 0.1,
    });

    const activeMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xc2410c,
      emissiveIntensity: 0.35,
      roughness: 0.40,
      metalness: 0.15,
    });

    const secondaryMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      roughness: 0.45,
      metalness: 0.15,
    });

    // Helper to pick material based on focus
    const getMatForGroup = (key: string): THREE.MeshStandardMaterial => {
      if (primaryMuscles.includes(key as MuscleGroup)) return activeMat;
      if (secondaryMuscles.includes(key as MuscleGroup)) return secondaryMat;
      if (key === 'glutes' || key === 'quads' || key === 'hamstrings') return apparelMat;
      return skinMat;
    };

    materialsRef.current = {
      chest: getMatForGroup('chest'),
      back_lats: getMatForGroup('back_lats'),
      abs: getMatForGroup('abs'),
      shoulders: getMatForGroup('shoulders'),
      biceps: getMatForGroup('biceps'),
      triceps: getMatForGroup('triceps'),
      forearms: getMatForGroup('forearms'),
      quads: getMatForGroup('quads'),
      hamstrings: getMatForGroup('hamstrings'),
      calves: getMatForGroup('calves'),
      glutes: getMatForGroup('glutes'),
    };

    // === BUILD SCULPTED HUMAN ATHLETE ===
    // Pelvis & Glutes (wearing compression shorts)
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.14, 18),
      materialsRef.current.glutes
    );
    pelvis.position.set(0, 0.72, 0);
    athleteGroup.add(pelvis);

    const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.025, 18), apparelMat);
    waistband.position.set(0, 0.785, 0);
    athleteGroup.add(waistband);

    const waistStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.143, 0.143, 0.007, 18), stripeMat);
    waistStripe.position.set(0, 0.785, 0);
    athleteGroup.add(waistStripe);

    // Spine & Abdominals
    const absGroup = new THREE.Group();
    absGroup.position.set(0, 0.85, 0);
    athleteGroup.add(absGroup);

    const abBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 16), materialsRef.current.abs);
    absGroup.add(abBase);

    // Contoured 6-pack
    const abSegGeo = new THREE.BoxGeometry(0.058, 0.046, 0.032);
    [-0.036, 0.036].forEach((xOff) => {
      [-0.06, 0.005, 0.07].forEach((yOff) => {
        const seg = new THREE.Mesh(abSegGeo, materialsRef.current.abs);
        seg.position.set(xOff, yOff, 0.082);
        absGroup.add(seg);
      });
    });

    // External Obliques
    [-1, 1].forEach((side) => {
      const obliqueGeo = new THREE.CapsuleGeometry(0.018, 0.12, 4, 8);
      const oblique = new THREE.Mesh(obliqueGeo, materialsRef.current.abs);
      oblique.position.set(side * 0.10, -0.01, 0.035);
      oblique.rotation.z = side * 0.25;
      absGroup.add(oblique);
    });

    // V-Taper Back Lats
    const lats = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.38, 18),
      materialsRef.current.back_lats
    );
    lats.rotation.x = Math.PI;
    lats.position.set(0, 1.05, -0.04);
    lats.scale.set(1.2, 1.0, 0.58);
    athleteGroup.add(lats);

    // Trapezius Collar
    const trapGeo = new THREE.CylinderGeometry(0.08, 0.20, 0.07, 18);
    const trap = new THREE.Mesh(trapGeo, materialsRef.current.back_lats);
    trap.position.set(0, 1.20, -0.015);
    athleteGroup.add(trap);

    // Chest Pectorals
    const chestGroup = new THREE.Group();
    chestGroup.position.set(0, 1.06, 0.04);
    athleteGroup.add(chestGroup);

    const pecGeo = new THREE.CapsuleGeometry(0.072, 0.11, 8, 16);
    const leftPec = new THREE.Mesh(pecGeo, materialsRef.current.chest);
    leftPec.rotation.z = 0.22;
    leftPec.rotation.y = 0.16;
    leftPec.position.set(-0.082, 0, 0.03);
    chestGroup.add(leftPec);

    const rightPec = new THREE.Mesh(pecGeo, materialsRef.current.chest);
    rightPec.rotation.z = -0.22;
    rightPec.rotation.y = -0.16;
    rightPec.position.set(0.082, 0, 0.03);
    chestGroup.add(rightPec);

    // Human Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.085, 16), skinMat);
    neck.position.set(0, 1.25, 0);
    athleteGroup.add(neck);

    // Human Head, Face, Hair, and Headband
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.34, 0.01);
    athleteGroup.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), skinMat);
    head.scale.set(0.88, 1.15, 1.02);
    headGroup.add(head);

    // Jaw & Chin
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.042, 0.052), skinMat);
    chin.position.set(0, -0.062, 0.048);
    headGroup.add(chin);

    // Nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.036, 8), skinMat);
    nose.rotation.x = Math.PI / 2 + 0.1;
    nose.position.set(0, -0.008, 0.096);
    headGroup.add(nose);

    // Ears
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), skinMat);
      ear.scale.set(0.4, 1.25, 0.85);
      ear.position.set(side * 0.086, 0.005, -0.01);
      headGroup.add(ear);
    });

    // Hair Fade
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.097, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.scale.set(0.90, 1.14, 1.04);
    hair.position.set(0, 0.012, -0.005);
    headGroup.add(hair);

    // Athletic Headband
    const headband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.096, 0.096, 0.03, 26, 1, true),
      headbandMat
    );
    headband.position.set(0, 0.028, 0.008);
    headGroup.add(headband);

    // Brow line
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.016), hairMat);
    brow.position.set(0, 0.014, 0.091);
    headGroup.add(brow);

    // Arms & Articulated Hands
    function createArm(side: -1 | 1) {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.23, 1.12, 0);
      athleteGroup.add(armGroup);

      const delt = new THREE.Mesh(new THREE.SphereGeometry(0.076, 18, 18), materialsRef.current.shoulders);
      delt.scale.set(0.95, 1.18, 0.95);
      armGroup.add(delt);

      const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 8, 14), materialsRef.current.biceps);
      bicep.position.set(0, -0.13, 0.02);
      armGroup.add(bicep);

      const tricep = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 8, 14), materialsRef.current.triceps);
      tricep.position.set(0, -0.13, -0.02);
      armGroup.add(tricep);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.25, 0);
      armGroup.add(elbow);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), skinMat);
      elbow.add(elbowJoint);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 8, 14), materialsRef.current.forearms);
      forearm.position.set(0, -0.11, 0);
      elbow.add(forearm);

      // Wristband
      const wristband = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 16), apparelMat);
      wristband.position.set(0, -0.19, 0);
      elbow.add(wristband);

      const wristStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0425, 0.007, 16), stripeMat);
      wristStripe.position.set(0, -0.19, 0);
      elbow.add(wristStripe);

      // Hand with Palm, Thumb & Fingers
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.22, 0);
      elbow.add(handGroup);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.026, 0.06), skinMat);
      palm.position.set(0, -0.015, 0.015);
      handGroup.add(palm);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.022, 6, 8), skinMat);
      thumb.position.set(-side * 0.03, -0.015, 0.02);
      thumb.rotation.z = -side * 0.45;
      handGroup.add(thumb);

      const fingerGeo = new THREE.CapsuleGeometry(0.008, 0.032, 6, 8);
      [-0.016, -0.005, 0.005, 0.016].forEach((xOff, fIdx) => {
        const finger = new THREE.Mesh(fingerGeo, skinMat);
        finger.position.set(xOff, -0.015, 0.05 + (fIdx === 1 || fIdx === 2 ? 0.004 : 0));
        finger.rotation.x = 0.2;
        handGroup.add(finger);
      });
    }
    createArm(-1);
    createArm(1);

    // Legs & Running Shoes
    function createLeg(side: -1 | 1) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.1, 0.68, 0);
      athleteGroup.add(legGroup);

      const quad = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.26, 8, 14), materialsRef.current.quads);
      quad.position.set(0, -0.19, 0.02);
      legGroup.add(quad);

      // Shorts Hem
      const shortsHem = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.022, 16), apparelMat);
      shortsHem.position.set(0, -0.15, 0.02);
      legGroup.add(shortsHem);

      const ham = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 8, 14), materialsRef.current.hamstrings);
      ham.position.set(0, -0.19, -0.02);
      legGroup.add(ham);

      // Patella
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), skinMat);
      knee.position.set(0, -0.38, 0.012);
      legGroup.add(knee);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 8, 14), materialsRef.current.calves);
      calf.position.set(0, -0.56, -0.01);
      legGroup.add(calf);

      // Socks
      const sockMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.052, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
      );
      sockMesh.position.set(0, -0.67, 0.005);
      legGroup.add(sockMesh);

      // High-End Running Sneaker
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.71, 0.05);
      legGroup.add(shoeGroup);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.13, 8, 14), apparelMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(0.88, 1.1, 0.72);
      shoeGroup.add(upper);

      const shoeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.01, 0.15), stripeMat);
      shoeStripe.position.set(0, 0.014, 0.02);
      shoeGroup.add(shoeStripe);

      const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.028, 0.22), soleMat);
      midsole.position.set(0, -0.024, 0.015);
      shoeGroup.add(midsole);

      const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.091, 0.014, 0.23), outsoleMat);
      outsole.position.set(0, -0.042, 0.015);
      shoeGroup.add(outsole);
    }
    createLeg(-1);
    createLeg(1);

    // Subtle breathing & idle oscillation
    let clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Gentle chest rise & fall
      chestGroup.scale.set(1 + Math.sin(elapsed * 2.2) * 0.02, 1 + Math.sin(elapsed * 2.2) * 0.015, 1);

      // Auto rotation if enabled
      if (isRotating && !isUserInteracting) {
        athleteGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.35;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [primaryMuscles, secondaryMuscles, isRotating]);

  // Set camera angle preset
  const setViewPreset = (view: 'front' | 'back' | 'side') => {
    setActiveView(view);
    setIsRotating(false);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (view === 'front') {
      camera.position.set(0, 0.95, 2.75);
    } else if (view === 'back') {
      camera.position.set(0, 0.95, -2.75);
    } else if (view === 'side') {
      camera.position.set(2.65, 0.95, 0);
    }
    controls.target.set(0, 0.78, 0);
    controls.update();
  };

  return (
    <div className="relative rounded-2xl bg-white dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#27272A] p-5 shadow-card overflow-hidden flex flex-col justify-between">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3 z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
              Kesiapan Biomekanik 3D
            </span>
          </div>
          <h3 className="text-base font-bold text-[#111111] dark:text-white mt-1">
            {dayName} · {splitTitle}
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
            Target aktivasi: {primaryMuscles.map((m) => MUSCLE_NAMES_ID[m]?.split(' ')[0] || m).join(', ')}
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

        {/* Controls Overlay (View Angle Buttons) */}
        <div className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 dark:bg-black/60 backdrop-blur-md p-1 rounded-xl border border-neutral-200 dark:border-white/10 z-10 shadow-xs">
          {(['front', 'back', 'side'] as const).map((view) => (
            <button
              key={view}
              onClick={() => setViewPreset(view)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg capitalize transition-colors ${
                activeView === view
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-neutral-600 dark:text-white/70 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10'
              }`}
            >
              {view === 'front' ? 'Depan' : view === 'back' ? 'Belakang' : 'Samping'}
            </button>
          ))}
          <button
            onClick={() => setIsRotating(!isRotating)}
            title="Toggle Rotasi Otomatis"
            className={`p-1.5 text-xs rounded-lg transition-colors ${
              isRotating ? 'text-[#EA580C]' : 'text-neutral-500 dark:text-white/60 hover:text-black dark:hover:text-white'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Floating Indicator */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 dark:bg-black/60 backdrop-blur-md border border-neutral-200 dark:border-white/10 text-[11px] text-neutral-700 dark:text-white/90 pointer-events-none shadow-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-[#EA580C] animate-pulse" />
          <span>Sorotan Oranye = Otot Primer Hari Ini</span>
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
