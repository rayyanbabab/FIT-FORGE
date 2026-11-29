'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function HeroRunner3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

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
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.1);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 1.3, 4.3);
    camera.lookAt(0, 1.05, 0);

    // Cinematic Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x09090b, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 2.8);
    keyLight.position.set(3.5, 5.5, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff2d1a, 6.0, 12);
    rimLight.position.set(-2.5, 2.2, -2.2);
    scene.add(rimLight);

    const accentAmber = new THREE.PointLight(0xf59e0b, 4.2, 9);
    accentAmber.position.set(2.2, 1.2, 1.8);
    scene.add(accentAmber);

    // Premium High-End Athletic Materials
    const obsidianArmorMat = new THREE.MeshStandardMaterial({
      color: 0x141417,
      roughness: 0.22,
      metalness: 0.88,
    });

    const carbonFiberMat = new THREE.MeshStandardMaterial({
      color: 0x242429,
      roughness: 0.42,
      metalness: 0.6,
    });

    const glowingMuscleMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xff2d1a,
      emissiveIntensity: 0.95,
      roughness: 0.32,
      metalness: 0.45,
    });

    const secondaryAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.38,
      metalness: 0.4,
    });

    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.1,
    });

    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.2,
      metalness: 0.9,
    });

    // Master Group
    const runnerGroup = new THREE.Group();
    scene.add(runnerGroup);

    // 1. Sleek Athletic Platform / Ring
    const podiumGeo = new THREE.CylinderGeometry(1.3, 1.45, 0.08, 36);
    const podiumMesh = new THREE.Mesh(podiumGeo, obsidianArmorMat);
    podiumMesh.position.y = 0.04;
    runnerGroup.add(podiumMesh);

    const innerRingGeo = new THREE.TorusGeometry(1.22, 0.016, 12, 64);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, glowingMuscleMat);
    innerRingMesh.rotation.x = Math.PI / 2;
    innerRingMesh.position.y = 0.082;
    runnerGroup.add(innerRingMesh);

    // 2. Torso Group & Dynamic Forward Sprint Lean
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 1.15, 0);
    torsoPivot.rotation.x = 0.24;
    runnerGroup.add(torsoPivot);

    // Core spine column
    const spineGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.52, 16);
    const spineMesh = new THREE.Mesh(spineGeo, carbonFiberMat);
    spineMesh.position.y = 0.18;
    torsoPivot.add(spineMesh);

    // Sculpted Left & Right Pectorals (Anatomical Chest)
    const pecGeo = new THREE.CapsuleGeometry(0.11, 0.18, 8, 16);
    const leftPec = new THREE.Mesh(pecGeo, glowingMuscleMat);
    leftPec.rotation.z = 0.25;
    leftPec.rotation.y = 0.2;
    leftPec.position.set(-0.13, 0.32, 0.1);
    torsoPivot.add(leftPec);

    const rightPec = new THREE.Mesh(pecGeo, glowingMuscleMat);
    rightPec.rotation.z = -0.25;
    rightPec.rotation.y = -0.2;
    rightPec.position.set(0.13, 0.32, 0.1);
    torsoPivot.add(rightPec);

    // Sculpted 6-Pack Abdominal Core
    const absRowGeo = new THREE.BoxGeometry(0.11, 0.07, 0.06);
    [-0.06, 0.06].forEach((xOffset) => {
      [0.08, 0.17, 0.24].forEach((yOffset) => {
        const absBlock = new THREE.Mesh(absRowGeo, secondaryAmberMat);
        absBlock.position.set(xOffset, yOffset, 0.12 - (0.24 - yOffset) * 0.1);
        torsoPivot.add(absBlock);
      });
    });

    // V-Taper Lats (Back)
    const latGeo = new THREE.ConeGeometry(0.32, 0.42, 16);
    const latsMesh = new THREE.Mesh(latGeo, obsidianArmorMat);
    latsMesh.rotation.x = Math.PI;
    latsMesh.position.set(0, 0.28, -0.06);
    latsMesh.scale.set(1.2, 1.0, 0.6);
    torsoPivot.add(latsMesh);

    // Trapezius / Neck
    const neckGeo = new THREE.CylinderGeometry(0.065, 0.08, 0.12, 16);
    const neckMesh = new THREE.Mesh(neckGeo, jointMat);
    neckMesh.position.set(0, 0.48, 0.02);
    torsoPivot.add(neckMesh);

    // 3. Ergonomic Athletic Helmet with Curved Cyber Visor
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, 0.05);
    torsoPivot.add(headPivot);

    const helmetGeo = new THREE.SphereGeometry(0.145, 24, 24);
    const helmetMesh = new THREE.Mesh(helmetGeo, obsidianArmorMat);
    helmetMesh.scale.set(0.88, 1.14, 1.05);
    headPivot.add(helmetMesh);

    // Aerodynamic chin & jaw contour
    const jawGeo = new THREE.ConeGeometry(0.09, 0.12, 16);
    const jawMesh = new THREE.Mesh(jawGeo, carbonFiberMat);
    jawMesh.rotation.x = Math.PI * 0.9;
    jawMesh.position.set(0, -0.07, 0.04);
    headPivot.add(jawMesh);

    // Curved Wrap-around Athletic Visor
    const visorGeo = new THREE.CylinderGeometry(0.138, 0.138, 0.065, 24, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
    const visorMesh = new THREE.Mesh(visorGeo, glowingMuscleMat);
    visorMesh.position.set(0, 0.015, 0.02);
    headPivot.add(visorMesh);

    // 4. Left & Right Articulated Arms (Shoulders + Biceps/Triceps + Closed Sprinter Fist)
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.32, 0.42, 0);
    torsoPivot.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.32, 0.42, 0);
    torsoPivot.add(rightArmGroup);

    const deltoidGeo = new THREE.SphereGeometry(0.1, 16, 16);
    const upperArmGeo = new THREE.CapsuleGeometry(0.068, 0.24, 8, 16);
    const elbowGeo = new THREE.SphereGeometry(0.052, 12, 12);
    const forearmGeo = new THREE.CapsuleGeometry(0.056, 0.22, 8, 16);
    const fistGeo = new THREE.BoxGeometry(0.065, 0.08, 0.075);

    [
      { grp: leftArmGroup, side: -1 },
      { grp: rightArmGroup, side: 1 },
    ].forEach(({ grp }) => {
      // Deltoid
      const delt = new THREE.Mesh(deltoidGeo, glowingMuscleMat);
      grp.add(delt);

      // Upper arm
      const upper = new THREE.Mesh(upperArmGeo, obsidianArmorMat);
      upper.position.y = -0.16;
      grp.add(upper);

      // Elbow joint
      const elbow = new THREE.Mesh(elbowGeo, jointMat);
      elbow.position.y = -0.3;
      grp.add(elbow);

      // Forearm (bent dynamically)
      const fore = new THREE.Mesh(forearmGeo, secondaryAmberMat);
      fore.position.set(0, -0.42, 0.08);
      fore.rotation.x = -0.85;
      grp.add(fore);

      // Sprinter Fist
      const fist = new THREE.Mesh(fistGeo, jointMat);
      fist.position.set(0, -0.52, 0.18);
      fist.rotation.x = -0.85;
      grp.add(fist);
    });

    // 5. Left & Right Articulated Legs + High-End Running Shoes
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.98, 0);
    runnerGroup.add(hipsGroup);

    const pelvisGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.16, 16);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, carbonFiberMat);
    hipsGroup.add(pelvisMesh);

    const leftLegGroup = new THREE.Group();
    leftLegGroup.position.set(-0.16, 0, 0);
    hipsGroup.add(leftLegGroup);

    const rightLegGroup = new THREE.Group();
    rightLegGroup.position.set(0.16, 0, 0);
    hipsGroup.add(rightLegGroup);

    // Anatomical Quads & Calves
    const quadGeo = new THREE.CapsuleGeometry(0.098, 0.32, 8, 16);
    const kneeGeo = new THREE.SphereGeometry(0.068, 14, 14);
    const calfGeo = new THREE.CapsuleGeometry(0.075, 0.32, 8, 16);

    // Sculpted Athletic Running Shoes
    const shoeUpperGeo = new THREE.CapsuleGeometry(0.065, 0.16, 8, 14);
    const shoeMidsoleGeo = new THREE.BoxGeometry(0.11, 0.045, 0.28);
    const shoeOutsoleGeo = new THREE.BoxGeometry(0.115, 0.02, 0.29);

    [leftLegGroup, rightLegGroup].forEach((legGrp) => {
      // Thigh
      const thigh = new THREE.Mesh(quadGeo, glowingMuscleMat);
      thigh.position.y = -0.22;
      legGrp.add(thigh);

      // Knee Joint
      const knee = new THREE.Mesh(kneeGeo, jointMat);
      knee.position.y = -0.42;
      legGrp.add(knee);

      // Calf
      const calf = new THREE.Mesh(calfGeo, obsidianArmorMat);
      calf.position.set(0, -0.62, -0.04);
      legGrp.add(calf);

      // Running Shoe Assembly
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.82, 0.06);
      legGrp.add(shoeGroup);

      // Shoe Upper
      const upper = new THREE.Mesh(shoeUpperGeo, secondaryAmberMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(0.85, 1.2, 0.7);
      shoeGroup.add(upper);

      // White Midsole Cushion
      const midsole = new THREE.Mesh(shoeMidsoleGeo, soleMat);
      midsole.position.set(0, -0.035, 0.02);
      shoeGroup.add(midsole);

      // Dark Outsole Tread with Toe Rocker
      const outsole = new THREE.Mesh(shoeOutsoleGeo, obsidianArmorMat);
      outsole.position.set(0, -0.06, 0.02);
      shoeGroup.add(outsole);
    });

    // 6. Instanced Speed Stream Particles
    const particleCount = 42;
    const particleGeo = new THREE.OctahedronGeometry(0.026, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
    const particleInstanced = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    const dummyMat4 = new THREE.Matrix4();
    const dummyPos = new THREE.Vector3();
    const particleSeeds = Array.from({ length: particleCount }, (_, i) => ({
      angle: (i / particleCount) * Math.PI * 2,
      radius: 0.65 + (i % 6) * 0.16,
      yBase: 0.2 + (i % 10) * 0.22,
      speed: 0.45 + (i % 5) * 0.18,
    }));

    particleSeeds.forEach((p, i) => {
      dummyPos.set(Math.cos(p.angle) * p.radius, p.yBase, Math.sin(p.angle) * p.radius);
      dummyMat4.makeTranslation(dummyPos.x, dummyPos.y, dummyPos.z);
      particleInstanced.setMatrixAt(i, dummyMat4);
    });
    particleInstanced.instanceMatrix.needsUpdate = true;
    particleInstanced.computeBoundingSphere();
    scene.add(particleInstanced);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Interactivity (Subtle Parallax Orbit)
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.75;
      targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
    };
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
      const t = clock.getElapsedTime() + 0.85;

      const damp = dt <= 0.001 ? 1.0 : 1 - Math.exp(-5 * dt);
      currentMouseX += (targetMouseX - currentMouseX) * damp;
      currentMouseY += (targetMouseY - currentMouseY) * damp;

      runnerGroup.rotation.y = -0.48 + Math.sin(t * 0.4) * 0.22 + currentMouseX;
      runnerGroup.rotation.x = currentMouseY * 0.25;

      // Dynamic sprinting kinematics: natural counter-swing & vertical oscillation
      const strideFreq = 4.4;
      const stride = Math.sin(t * strideFreq);
      const cosStride = Math.cos(t * strideFreq);

      // Arm swing
      leftArmGroup.rotation.x = stride * 0.75;
      rightArmGroup.rotation.x = -stride * 0.75;

      // Leg swing & knee drive
      leftLegGroup.rotation.x = -stride * 0.62;
      rightLegGroup.rotation.x = stride * 0.62;

      // Pelvis counter-twist
      hipsGroup.rotation.y = -stride * 0.12;

      // Vertical bounce
      torsoPivot.position.y = 1.15 + Math.abs(stride) * 0.045;
      hipsGroup.position.y = 0.98 + Math.abs(stride) * 0.045;

      // Head stabilization
      headPivot.rotation.x = -cosStride * 0.05;

      // Emissive muscle fiber pulse
      glowingMuscleMat.emissiveIntensity = 0.85 + Math.sin(t * 3.2) * 0.35;
      secondaryAmberMat.emissiveIntensity = 0.55 + Math.cos(t * 2.8) * 0.25;

      // Orbit stream particles
      particleSeeds.forEach((p, i) => {
        const curAngle = p.angle + t * p.speed;
        const curY = p.yBase + Math.sin(t * 2 + i) * 0.12;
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
    <div
      ref={mountRef}
      data-testid="hero-3d-canvas"
      className="w-full h-[400px] sm:h-[460px] relative select-none"
      aria-label="Visualisasi 3D Siluet Pelari Berpijar FitForge"
    />
  );
}
