import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  buildHumanoidRig,
  applyHumanoidRigPose,
  resolveMuscleGroupFromMaterialName,
  updateReactiveMuscleMaterials,
} from './characterRig.ts';
import type { AnimationClipName } from '../data/exerciseClipMap.ts';

function loadGlbSceneGraph(relPath: string): THREE.Group {
  const fullPath = path.resolve(process.cwd(), relPath);
  const buf = fs.readFileSync(fullPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

  const materials = (gltf.materials || []).map((m: { name?: string }) => {
    const mat = new THREE.MeshStandardMaterial();
    mat.name = m.name || '';
    return mat;
  });

  const nodes: THREE.Object3D[] = (gltf.nodes || []).map(
    (n: {
      name?: string;
      mesh?: number;
      matrix?: number[];
      translation?: number[];
      rotation?: number[];
      scale?: number[];
    }) => {
      let obj: THREE.Object3D;
      if (n.mesh !== undefined && gltf.meshes?.[n.mesh]) {
        const meshDef = gltf.meshes[n.mesh];
        const geo = new THREE.BufferGeometry();
        const primMats = (meshDef.primitives || []).map(
          (p: { material?: number }) => materials[p.material ?? 0] || new THREE.MeshStandardMaterial()
        );
        const mesh = new THREE.Mesh(geo, primMats.length > 1 ? primMats : primMats[0]);
        mesh.name = n.name || meshDef.name || 'Mesh';
        obj = mesh;
      } else {
        obj = new THREE.Object3D();
        obj.name = n.name || '';
      }

      if (n.matrix) {
        obj.matrix.fromArray(n.matrix);
        obj.matrix.decompose(obj.position, obj.quaternion, obj.scale);
      } else {
        if (n.translation) obj.position.fromArray(n.translation);
        if (n.rotation) obj.quaternion.fromArray(n.rotation);
        if (n.scale) obj.scale.fromArray(n.scale);
      }
      return obj;
    }
  );

  const hasParent = new Set<number>();
  (gltf.nodes || []).forEach((n: { children?: number[] }, idx: number) => {
    (n.children || []).forEach((childIdx: number) => {
      nodes[idx].add(nodes[childIdx]);
      hasParent.add(childIdx);
    });
  });

  const root = new THREE.Group();
  nodes.forEach((n, idx) => {
    if (!hasParent.has(idx)) root.add(n);
  });
  root.updateMatrixWorld(true);
  return root;
}

test('athlete.glb and trainer.glb calibrate to ~1.78m height with all core bones & reactive muscle materials', () => {
  const athleteScene = loadGlbSceneGraph('public/models/athlete.glb');
  const athleteRig = buildHumanoidRig(athleteScene);
  assert.ok(athleteRig, 'athlete.glb should produce a calibrated HumanoidRig');
  assert.ok(
    athleteRig.metrics.standingHipsY > 0.85 && athleteRig.metrics.standingHipsY < 1.12,
    `standingHipsY out of range: ${athleteRig.metrics.standingHipsY}`
  );
  assert.ok(
    athleteRig.reactiveMaterials.length >= 15,
    `expected anatomical sub-materials on athlete.glb, got ${athleteRig.reactiveMaterials.length}`
  );

  // Verify shorts vs muscle classification
  assert.deepEqual(resolveMuscleGroupFromMaterialName('M_Muscle_chest'), {
    muscle: 'chest',
    isShorts: false,
    isSkin: true,
  });
  assert.deepEqual(resolveMuscleGroupFromMaterialName('M_Shorts_quads'), {
    muscle: 'quads',
    isShorts: true,
    isSkin: false,
  });

  // Update reactive materials for chest primary + triceps secondary
  updateReactiveMuscleMaterials(athleteRig.reactiveMaterials, {
    dt: 1.0,
    simTime: 1.2,
    contraction: 0.9,
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
  });
  const chestEntry = athleteRig.reactiveMaterials.find((e) => e.muscle === 'chest');
  const shortsEntry = athleteRig.reactiveMaterials.find((e) => e.isShorts && !e.muscle);
  assert.ok(chestEntry && chestEntry.uniforms.uPrimaryWeight.value > 0.95);
  assert.ok(shortsEntry && shortsEntry.material.emissiveIntensity === 0);

  const trainerScene = loadGlbSceneGraph('public/models/trainer.glb');
  const trainerRig = buildHumanoidRig(trainerScene);
  assert.ok(trainerRig, 'trainer.glb should produce a calibrated HumanoidRig');
  assert.ok(
    trainerRig.metrics.standingHipsY > 0.80 && trainerRig.metrics.standingHipsY < 1.15,
    `trainer standingHipsY out of range: ${trainerRig.metrics.standingHipsY}`
  );
});

test('all 12 biomechanical clips produce grounded, finite, anatomically sound poses on both rigs', () => {
  const clips: AnimationClipName[] = [
    'idle',
    'pushup',
    'diamond_pushup',
    'squat',
    'lunge',
    'plank',
    'burpee',
    'mountain_climber',
    'crunch',
    'glute_bridge',
    'stretch_flow',
    'jog',
  ];

  for (const modelFile of ['public/models/athlete.glb', 'public/models/trainer.glb']) {
    const rig = buildHumanoidRig(loadGlbSceneGraph(modelFile))!;

    for (const clip of clips) {
      for (const t of [0.0, 0.5, 1.1]) {
        const res = applyHumanoidRigPose(rig, { clip, time: t, sprintMode: clip === 'jog' });
        assert.ok(Number.isFinite(res.contraction));

        const headPos = rig.bones.head!.obj.getWorldPosition(new THREE.Vector3());
        const handL = rig.bones.handL!.obj.getWorldPosition(new THREE.Vector3());
        const handR = rig.bones.handR!.obj.getWorldPosition(new THREE.Vector3());
        const footL = rig.bones.footL!.obj.getWorldPosition(new THREE.Vector3());
        const footR = rig.bones.footR!.obj.getWorldPosition(new THREE.Vector3());

        for (const v of [headPos, handL, handR, footL, footR]) {
          assert.ok(
            Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z),
            `NaN bone world pos in ${modelFile} clip=${clip}`
          );
        }
      }
    }

    // Specific biomechanical check 1: Push-up keeps hands & feet grounded, head forward (+Z), feet uncrossed
    applyHumanoidRigPose(rig, { clip: 'pushup', time: 0.5 }); // near bottom of pushup
    const pushHead = rig.bones.head!.obj.getWorldPosition(new THREE.Vector3());
    const pushHips = rig.bones.hips!.obj.getWorldPosition(new THREE.Vector3());
    const pushKneeL = rig.bones.calfL!.obj.getWorldPosition(new THREE.Vector3());
    const pushKneeR = rig.bones.calfR!.obj.getWorldPosition(new THREE.Vector3());
    const pushHandL = rig.bones.handL!.obj.getWorldPosition(new THREE.Vector3());
    const pushFootL = rig.bones.footL!.obj.getWorldPosition(new THREE.Vector3());
    const pushFootR = rig.bones.footR!.obj.getWorldPosition(new THREE.Vector3());

    assert.ok(pushHead.z > pushHips.z + 0.35, `[${modelFile}] pushup head should be forward (+Z) of hips: head.z=${pushHead.z}, hips.z=${pushHips.z}`);
    assert.ok(pushHandL.y < 0.12 && pushHandL.y > -0.02, `[${modelFile}] pushup handL should be grounded: y=${pushHandL.y}`);
    assert.ok(pushKneeL.y > 0.12 && pushKneeR.y > 0.12, `[${modelFile}] pushup knees must stay strictly off floor (rigid plank): kneeL.y=${pushKneeL.y}, kneeR.y=${pushKneeR.y}`);
    assert.ok(pushFootL.x > pushFootR.x + 0.1, `[${modelFile}] pushup feet must not cross: L.x=${pushFootL.x}, R.x=${pushFootR.x}`);

    // Specific biomechanical check 2: Squat keeps feet planted while lowering hips > 0.30m
    applyHumanoidRigPose(rig, { clip: 'squat', time: -Math.PI / (2 * 3.1) }); // depth = 0 (top)
    const squatTopHipsY = rig.bones.hips!.obj.getWorldPosition(new THREE.Vector3()).y;
    applyHumanoidRigPose(rig, { clip: 'squat', time: Math.PI / (2 * 3.1) }); // depth = 1 (bottom)
    const squatBotHipsY = rig.bones.hips!.obj.getWorldPosition(new THREE.Vector3()).y;
    const squatFootY = rig.bones.footL!.obj.getWorldPosition(new THREE.Vector3()).y;

    assert.ok(squatTopHipsY - squatBotHipsY > 0.30, `squat depth insufficient: top=${squatTopHipsY}, bot=${squatBotHipsY}`);
    assert.ok(squatFootY < 0.16 && squatFootY > 0.02, `squat foot should remain planted: y=${squatFootY}`);
  }
});
