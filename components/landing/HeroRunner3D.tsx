'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildHumanoidRig,
  applyHumanoidRigPose,
  updateReactiveMuscleMaterials,
  applyThemeToReactiveMaterials,
  type CharacterSkinTheme,
  type HumanoidRig,
} from '@/lib/characterRig';
import type { MuscleGroup } from '@/data/exerciseClipMap';

const SPRINT_PRIMARY: MuscleGroup[] = ['quads', 'glutes', 'calves', 'abs'];
const SPRINT_SECONDARY: MuscleGroup[] = ['hamstrings', 'shoulders', 'chest', 'forearms'];

export function HeroRunner3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [skinTheme, setSkinTheme] = useState<CharacterSkinTheme>('athletic_warm');
  const [rigLoaded, setRigLoaded] = useState(false);
  const themeRef = useRef<CharacterSkinTheme>('athletic_warm');

  useEffect(() => {
    themeRef.current = skinTheme;
  }, [skinTheme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let frameId = 0;
    let disposed = false;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      window.setTimeout(() => setWebglFailed(true), 0);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0.35, 1.16, 3.35);
    camera.lookAt(0, 0.94, 0);

    // Studio 3-Point Athletic Lighting
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x09090b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
    keyLight.position.set(3.2, 5.0, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff3b1f, 5.5, 12);
    rimLight.position.set(-2.4, 2.3, -2.2);
    scene.add(rimLight);

    const coolFill = new THREE.DirectionalLight(0x38bdf8, 0.72);
    coolFill.position.set(-2.5, 1.2, 2.2);
    scene.add(coolFill);

    // Stage Root Group
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Sleek Biometric Track Podium & Dynamic Speed Lanes
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x121318,
      roughness: 0.28,
      metalness: 0.78,
    });
    const podiumMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.26, 0.06, 48), podiumMat);
    podiumMesh.position.y = -0.03;
    podiumMesh.receiveShadow = !isSoftwareGl;
    stageGroup.add(podiumMesh);

    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      emissive: 0xea580c,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
    });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.014, 12, 72), outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.004;
    stageGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.60, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.005;
    stageGroup.add(innerRing);

    // Animated treadmill speed-chevrons on podium
    const trackStrips: THREE.Mesh[] = [];
    const stripGeo = new THREE.BoxGeometry(0.46, 0.004, 0.055);
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.28,
    });
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(0, 0.003, -0.75 + i * 0.3);
      stageGroup.add(strip);
      trackStrips.push(strip);
    }

    // Soft contact shadow under sprinter
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const g = sCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
      g.addColorStop(0, 'rgba(0,0,0,0.68)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 1.35),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.006;
    stageGroup.add(contactShadow);

    // Lightweight articulated fallback sprinter (visible only during ~100ms GLB fetch)
    const fallbackGroup = new THREE.Group();
    stageGroup.add(fallbackGroup);
    const fbSkin = new THREE.MeshStandardMaterial({ color: 0xc99270, roughness: 0.52 });
    const fbGlow = new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      emissive: 0xea580c,
      emissiveIntensity: 0.75,
      roughness: 0.38,
    });
    const fbShorts = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.8 });

    const fbTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 8, 16), fbSkin);
    fbTorso.position.set(0, 1.2, 0);
    fbTorso.rotation.x = 0.2;
    fallbackGroup.add(fbTorso);

    const fbHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 18), fbSkin);
    fbHead.position.set(0, 1.58, 0.07);
    fallbackGroup.add(fbHead);

    const fbPelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.16, 16), fbShorts);
    fbPelvis.position.set(0, 0.94, 0);
    fallbackGroup.add(fbPelvis);

    const fbLegL = new THREE.Group();
    fbLegL.position.set(0.11, 0.9, 0);
    const fbLegR = new THREE.Group();
    fbLegR.position.set(-0.11, 0.9, 0);
    [fbLegL, fbLegR].forEach((lg) => {
      const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 12), fbGlow);
      th.position.y = -0.22;
      lg.add(th);
      const cf = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 8, 12), fbSkin);
      cf.position.set(0, -0.58, -0.06);
      lg.add(cf);
      fallbackGroup.add(lg);
    });

    // Load Real 53-Bone Anatomical Athlete Rig (/models/athlete.glb)
    let activeRig: HumanoidRig | null = null;
    let lastAppliedTheme: CharacterSkinTheme = themeRef.current;

    const loader = new GLTFLoader();
    loader.load(
      '/models/athlete.glb',
      (gltf) => {
        if (disposed) return;
        const rig = buildHumanoidRig(gltf.scene, {
          theme: themeRef.current,
          castShadow: !isSoftwareGl,
          attachProps: false,
          targetHeight: 1.76,
        });
        if (rig) {
          activeRig = rig;
          stageGroup.add(rig.modelRoot);
          fallbackGroup.visible = false;
          setRigLoaded(true);
        }
      },
      undefined,
      () => {
        // Keep sleek procedural fallback if network fails
      }
    );

    // Aerodynamic Speed Particles
    const particleCount = 36;
    const particleGeo = new THREE.OctahedronGeometry(0.02, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xff451a });
    const particleInstanced = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    const dummyMat4 = new THREE.Matrix4();
    const dummyPos = new THREE.Vector3();
    const particleSeeds = Array.from({ length: particleCount }, (_, i) => ({
      angle: (i / particleCount) * Math.PI * 2,
      radius: 0.62 + (i % 6) * 0.14,
      yBase: 0.16 + (i % 9) * 0.19,
      speed: 0.55 + (i % 5) * 0.2,
    }));
    particleInstanced.frustumCulled = false;
    scene.add(particleInstanced);

    // Interactive Drag & Pointer Parallax
    let targetYaw = -0.52;
    let currentYaw = -0.52;
    let targetPitch = 0;
    let currentPitch = 0;
    let isDragging = false;
    let lastPointerX = 0;
    let dragYawOffset = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        lastPointerX = e.clientX;
        dragYawOffset += dx * 0.01;
      }
      const normX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const normY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      targetYaw = -0.52 + dragYawOffset + normX * 0.45;
      targetPitch = normY * 0.16;
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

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
      const t = clock.getElapsedTime() + 0.65;

      const damp = dt <= 0.001 ? 1.0 : 1 - Math.exp(-6 * dt);
      const autoOsc = isDragging ? 0 : Math.sin(t * 0.38) * 0.18;
      currentYaw += (targetYaw + autoOsc - currentYaw) * damp;
      currentPitch += (targetPitch - currentPitch) * damp;

      stageGroup.rotation.y = currentYaw;
      stageGroup.rotation.x = currentPitch;

      // Animate treadmill speed strips backward (-Z)
      trackStrips.forEach((strip, idx) => {
        const flow = ((idx * 0.3 - t * 1.45) % 1.8 + 1.8) % 1.8;
        strip.position.z = -0.9 + flow;
      });

      if (activeRig) {
        if (themeRef.current !== lastAppliedTheme) {
          lastAppliedTheme = themeRef.current;
          applyThemeToReactiveMaterials(activeRig.reactiveMaterials, lastAppliedTheme);
        }

        const poseRes = applyHumanoidRigPose(activeRig, {
          clip: 'jog',
          time: t,
          sprintMode: true,
        });

        updateReactiveMuscleMaterials(activeRig.reactiveMaterials, {
          dt,
          simTime: t,
          contraction: poseRes.contraction,
          primaryMuscles: SPRINT_PRIMARY,
          secondaryMuscles: SPRINT_SECONDARY,
          theme: themeRef.current,
        });
      } else if (fallbackGroup.visible) {
        const s = Math.sin(t * 5.2);
        fbLegL.rotation.x = -s * 0.65;
        fbLegR.rotation.x = s * 0.65;
        fallbackGroup.position.y = Math.abs(s) * 0.04;
      }

      // Stream aerodynamic particles backward & upward around sprinter
      particleSeeds.forEach((p, i) => {
        const curAngle = p.angle + t * p.speed;
        const curY = p.yBase + Math.sin(t * 2.2 + i) * 0.1;
        dummyPos.set(Math.cos(curAngle) * p.radius, curY, Math.sin(curAngle) * p.radius);
        dummyMat4.makeTranslation(dummyPos.x, dummyPos.y, dummyPos.z);
        particleInstanced.setMatrixAt(i, dummyMat4);
      });
      particleInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-[420px] rounded-2xl bg-[#161616] border border-[#262626] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 rounded-full bg-[#EA580C] opacity-80 mb-4" />
        <p className="text-sm font-semibold text-white">Siluet Biomekanik 3D FitForge</p>
        <p className="text-xs text-neutral-400 mt-1">Mode pratinjau hemat daya aktif</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[400px] sm:h-[460px] select-none group">
      <div
        ref={mountRef}
        data-testid="hero-3d-canvas"
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Visualisasi 3D Atlet Pelari Anatomi FitForge"
      />

      {/* Subtle Interactive HUD Controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-xl bg-black/55 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-neutral-200 z-10">
        <button
          type="button"
          onClick={() =>
            setSkinTheme((prev) =>
              prev === 'athletic_warm' ? 'cyber_obsidian' : 'athletic_warm'
            )
          }
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-[#EA580C] hover:text-white transition cursor-pointer"
          title="Ganti Mode Visual Karakter 3D"
        >
          {skinTheme === 'athletic_warm' ? 'Mode: Anatomi Atlet' : 'Mode: Cyber Obsidian'}
        </button>
        {rigLoaded && (
          <span className="text-neutral-400 hidden sm:inline px-1">· Geser untuk putar 360°</span>
        )}
      </div>
    </div>
  );
}
