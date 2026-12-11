import * as THREE from 'three';
import { createPillarRuneTexture, createStoneTileTexture } from './textures';

export interface ArenaRefs {
  group: THREE.Group;
  brazierFlames: THREE.Mesh[];
  emberMesh: THREE.InstancedMesh;
  emberData: { x: number; y: number; z: number; speed: number; phase: number }[];
  campfireGroup: THREE.Group;
  shrineGroup: THREE.Group;
  dispose: () => void;
}

export function buildSpireArena(maxAnisotropy: number): ArenaRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const floorTex = createStoneTileTexture(maxAnisotropy);
  const pillarTex = createPillarRuneTexture(maxAnisotropy);
  disposables.push(floorTex, pillarTex);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e2432,
    roughness: 0.78,
    metalness: 0.14,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.18,
  });
  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: 0x8a6d3b,
    roughness: 0.35,
    metalness: 0.82,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    map: pillarTex,
    roughness: 0.8,
    metalness: 0.15,
  });
  const abyssFloorMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    roughness: 0.95,
    metalness: 0.05,
  });
  disposables.push(obsidianMat, floorMat, trimBrassMat, pillarMat, abyssFloorMat);

  // Extended abyss plane so scene never looks like a floating rectangular box
  const abyssGeo = new THREE.CircleGeometry(46, 48);
  const abyssMesh = new THREE.Mesh(abyssGeo, abyssFloorMat);
  abyssMesh.rotation.x = -Math.PI / 2;
  abyssMesh.position.y = -1.6;
  abyssMesh.receiveShadow = true;
  group.add(abyssMesh);
  disposables.push(abyssGeo);

  // Lower stone plinth
  const plinthGeo = new THREE.CylinderGeometry(7.8, 8.6, 0.9, 8);
  const plinthMesh = new THREE.Mesh(plinthGeo, obsidianMat);
  plinthMesh.position.y = -0.7;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);
  disposables.push(plinthGeo);

  // Main combat dais top (y = 0)
  const daisGeo = new THREE.CylinderGeometry(6.9, 7.2, 0.35, 8);
  const daisMesh = new THREE.Mesh(daisGeo, floorMat);
  daisMesh.position.y = -0.175;
  daisMesh.receiveShadow = true;
  group.add(daisMesh);
  disposables.push(daisGeo);

  // Brass inlay ring on dais
  const ringGeo = new THREE.RingGeometry(4.6, 4.74, 48);
  const ringMesh = new THREE.Mesh(ringGeo, trimBrassMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.015;
  ringMesh.material.polygonOffset = true;
  ringMesh.material.polygonOffsetFactor = -1;
  ringMesh.material.polygonOffsetUnits = -1;
  group.add(ringMesh);
  disposables.push(ringGeo);

  // Six obsidian pillars framing the rear & flanks (leave front camera clear)
  const pillarGeo = new THREE.CylinderGeometry(0.46, 0.56, 6.2, 8);
  const capGeo = new THREE.BoxGeometry(1.25, 0.35, 1.25);
  const crystalGeo = new THREE.OctahedronGeometry(0.24, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.5,
  });
  disposables.push(pillarGeo, capGeo, crystalGeo, crystalMat);

  const pillarAngles = [
    Math.PI * 1.12,
    Math.PI * 1.32,
    Math.PI * 1.5,
    Math.PI * 1.68,
    Math.PI * 1.88,
  ];
  pillarAngles.forEach((angle, idx) => {
    const r = 7.4;
    const px = Math.cos(angle) * r;
    const pz = Math.sin(angle) * r;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, -0.25, pz);

    const base = new THREE.Mesh(capGeo, obsidianMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    pGroup.add(base);

    const shaft = new THREE.Mesh(pillarGeo, pillarMat);
    shaft.position.y = 3.1;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    const topCap = new THREE.Mesh(capGeo, obsidianMat);
    topCap.position.y = 6.2;
    pGroup.add(topCap);

    if (idx % 2 === 0) {
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.y = 6.75;
      pGroup.add(crystal);
    }

    group.add(pGroup);
  });

  // Distant Spire silhouette arches/ruins fading into fog
  const ruinGeo = new THREE.BoxGeometry(1.4, 9.5, 1.4);
  const ruinMat = new THREE.MeshStandardMaterial({
    color: 0x141824,
    roughness: 0.9,
    metalness: 0.1,
  });
  disposables.push(ruinGeo, ruinMat);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const dist = 16 + (i % 3) * 4;
    const m = new THREE.Mesh(ruinGeo, ruinMat);
    m.position.set(Math.cos(a) * dist, 2.2 + (i % 2) * 1.5, Math.sin(a) * dist);
    m.rotation.y = a;
    group.add(m);
  }

  // Twin Iron Braziers flanking the arena
  const brazierFlames: THREE.Mesh[] = [];
  const bowlGeo = new THREE.CylinderGeometry(0.45, 0.25, 0.42, 8);
  const standGeo = new THREE.CylinderGeometry(0.16, 0.28, 1.15, 6);
  const flameGeo = new THREE.ConeGeometry(0.28, 0.72, 7);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff8c2b,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(bowlGeo, standGeo, flameGeo, flameMat);

  const brazierCoords = [
    [-4.8, -3.6],
    [4.8, -3.6],
  ];
  brazierCoords.forEach(([bx, bz]) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);

    const stand = new THREE.Mesh(standGeo, trimBrassMat);
    stand.position.y = 0.57;
    stand.castShadow = true;
    bGroup.add(stand);

    const bowl = new THREE.Mesh(bowlGeo, obsidianMat);
    bowl.position.y = 1.25;
    bowl.castShadow = true;
    bGroup.add(bowl);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 1.65;
    bGroup.add(flame);
    brazierFlames.push(flame);

    group.add(bGroup);
  });

  // Rising ember particles (InstancedMesh)
  const emberCount = 36;
  const emberGeo = new THREE.OctahedronGeometry(0.045, 0);
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.85,
  });
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  emberMesh.frustumCulled = false;
  const emberData: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < emberCount; i += 1) {
    const side = i % 2 === 0 ? -4.8 : 4.8;
    emberData.push({
      x: side + (Math.random() - 0.5) * 0.6,
      y: 1.4 + Math.random() * 2.5,
      z: -3.6 + (Math.random() - 0.5) * 0.6,
      speed: 0.6 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(emberMesh);
  disposables.push(emberGeo, emberMat);

  // Rest Site Campfire Prop (toggled visible during REST phase)
  const campfireGroup = new THREE.Group();
  campfireGroup.position.set(0.3, 0, -0.3);
  campfireGroup.visible = false;

  const logGeo = new THREE.CylinderGeometry(0.11, 0.12, 1.3, 7);
  const logMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1c, roughness: 0.9 });
  disposables.push(logGeo, logMat);
  for (let i = 0; i < 4; i += 1) {
    const log = new THREE.Mesh(logGeo, logMat);
    log.position.y = 0.12;
    log.rotation.z = Math.PI / 2 - 0.25;
    log.rotation.y = (i / 4) * Math.PI;
    campfireGroup.add(log);
  }
  const campFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 1.05, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7b24, transparent: true, opacity: 0.92 }),
  );
  campFlame.position.y = 0.55;
  campfireGroup.add(campFlame);
  brazierFlames.push(campFlame);
  group.add(campfireGroup);

  // Merchant / Treasure Shrine Prop (toggled visible during MERCHANT phase)
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(1.8, 0, -0.5);
  shrineGroup.visible = false;
  const pedGeo = new THREE.CylinderGeometry(0.55, 0.7, 0.95, 8);
  const orbGeo = new THREE.OctahedronGeometry(0.42, 1);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.7,
    roughness: 0.15,
    metalness: 0.85,
  });
  const ped = new THREE.Mesh(pedGeo, obsidianMat);
  ped.position.y = 0.475;
  ped.castShadow = true;
  shrineGroup.add(ped);
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.y = 1.55;
  shrineGroup.add(orb);
  group.add(shrineGroup);
  disposables.push(pedGeo, orbGeo, orbMat);

  return {
    group,
    brazierFlames,
    emberMesh,
    emberData,
    campfireGroup,
    shrineGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
