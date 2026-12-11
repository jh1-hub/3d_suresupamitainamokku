import * as THREE from 'three';
import {
  createMagicCircleTexture,
  createPillarRuneTexture,
  createStoneBumpTexture,
  createStoneTileTexture,
} from './textures';

export interface ArenaFloatingNode {
  mesh: THREE.Object3D;
  baseY: number;
  phase: number;
  rotSpeed: number;
}

export interface ArenaFlameTongue {
  mesh: THREE.Mesh;
  baseScaleY: number;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  speed: number;
}

export interface ArenaRefs {
  group: THREE.Group;
  flameTongues: ArenaFlameTongue[];
  emberMesh: THREE.InstancedMesh;
  emberData: {
    x: number;
    y: number;
    z: number;
    minY: number;
    maxY: number;
    speed: number;
    phase: number;
  }[];
  floatingNodes: ArenaFloatingNode[];
  arcaneRing: THREE.Mesh;
  campfireGroup: THREE.Group;
  shrineGroup: THREE.Group;
  dispose: () => void;
}

function createFlameTongueGeometry(): THREE.LatheGeometry {
  // Smooth organic teardrop flame profile (zero low-poly cone sharp edges)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.05),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.15, 0.54),
    new THREE.Vector2(0.08, 0.74),
    new THREE.Vector2(0.025, 0.92),
    new THREE.Vector2(0.0, 1.0),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function createBrazierBowlGeometry(): THREE.LatheGeometry {
  // Lathe-turned forged iron cauldron bowl profile
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.32, 0.12),
    new THREE.Vector2(0.46, 0.28),
    new THREE.Vector2(0.56, 0.44),
    new THREE.Vector2(0.62, 0.50),
    new THREE.Vector2(0.54, 0.52),
    new THREE.Vector2(0.46, 0.38),
    new THREE.Vector2(0.0, 0.24),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

export function buildSpireArena(maxAnisotropy: number): ArenaRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const floatingNodes: ArenaFloatingNode[] = [];
  const flameTongues: ArenaFlameTongue[] = [];

  const floorTex = createStoneTileTexture(maxAnisotropy);
  const floorBumpTex = createStoneBumpTexture(maxAnisotropy);
  const pillarTex = createPillarRuneTexture(maxAnisotropy);
  const magicCircleTex = createMagicCircleTexture(maxAnisotropy);
  disposables.push(floorTex, floorBumpTex, pillarTex, magicCircleTex);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a202e,
    roughness: 0.78,
    metalness: 0.16,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x131722,
    roughness: 0.88,
    metalness: 0.1,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    bumpMap: floorBumpTex,
    bumpScale: 0.045,
    roughness: 0.68,
    metalness: 0.2,
  });
  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc2984e,
    roughness: 0.26,
    metalness: 0.86,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    map: pillarTex,
    roughness: 0.74,
    metalness: 0.18,
  });
  const abyssFloorMat = new THREE.MeshStandardMaterial({
    color: 0x090c14,
    roughness: 0.95,
    metalness: 0.05,
  });
  disposables.push(
    obsidianMat,
    darkSlateMat,
    floorMat,
    trimBrassMat,
    pillarMat,
    abyssFloorMat,
  );

  // Extended abyss plane fading smoothly into fog
  const abyssGeo = new THREE.CircleGeometry(54, 64);
  const abyssMesh = new THREE.Mesh(abyssGeo, abyssFloorMat);
  abyssMesh.rotation.x = -Math.PI / 2;
  abyssMesh.position.y = -2.1;
  abyssMesh.receiveShadow = true;
  group.add(abyssMesh);
  disposables.push(abyssGeo);

  // Smooth 48-segment stepped circular Sanctuary Dais & Beveled Stone Rim
  const subPlinthGeo = new THREE.CylinderGeometry(8.6, 9.6, 1.35, 48);
  const subPlinth = new THREE.Mesh(subPlinthGeo, darkSlateMat);
  subPlinth.position.y = -1.35;
  subPlinth.receiveShadow = true;
  group.add(subPlinth);

  const plinthGeo = new THREE.CylinderGeometry(7.6, 8.2, 0.7, 48);
  const plinthMesh = new THREE.Mesh(plinthGeo, obsidianMat);
  plinthMesh.position.y = -0.52;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  const daisGeo = new THREE.CylinderGeometry(7.05, 7.35, 0.36, 48);
  const daisMesh = new THREE.Mesh(daisGeo, floorMat);
  daisMesh.position.y = -0.18;
  daisMesh.receiveShadow = true;
  group.add(daisMesh);

  const rimMoldingGeo = new THREE.TorusGeometry(7.1, 0.14, 14, 64);
  const rimMolding = new THREE.Mesh(rimMoldingGeo, obsidianMat);
  rimMolding.rotation.x = Math.PI / 2;
  rimMolding.position.y = -0.04;
  rimMolding.receiveShadow = true;
  group.add(rimMolding);
  disposables.push(subPlinthGeo, plinthGeo, daisGeo, rimMoldingGeo);

  // Smooth 96-segment inlaid brass rings
  const innerRingGeo = new THREE.RingGeometry(4.62, 4.74, 96);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, trimBrassMat);
  innerRingMesh.rotation.x = -Math.PI / 2;
  innerRingMesh.position.y = 0.015;
  innerRingMesh.material.polygonOffset = true;
  innerRingMesh.material.polygonOffsetFactor = -1;
  innerRingMesh.material.polygonOffsetUnits = -1;
  group.add(innerRingMesh);

  const outerRingGeo = new THREE.RingGeometry(6.24, 6.38, 96);
  const outerRingMesh = new THREE.Mesh(outerRingGeo, trimBrassMat);
  outerRingMesh.rotation.x = -Math.PI / 2;
  outerRingMesh.position.y = 0.016;
  group.add(outerRingMesh);
  disposables.push(innerRingGeo, outerRingGeo);

  // Smooth high-resolution glowing Arcane Magic Circle (replaces low-poly 8-gon)
  const arcaneRingGeo = new THREE.CircleGeometry(5.8, 96);
  const arcaneRingMat = new THREE.MeshBasicMaterial({
    map: magicCircleTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const arcaneRing = new THREE.Mesh(arcaneRingGeo, arcaneRingMat);
  arcaneRing.rotation.x = -Math.PI / 2;
  arcaneRing.position.y = 0.024;
  group.add(arcaneRing);
  disposables.push(arcaneRingGeo, arcaneRingMat);

  // Radial stone bridge buttresses extending into the abyss
  const buttressGeo = new THREE.BoxGeometry(1.4, 0.65, 3.6);
  disposables.push(buttressGeo);

  const buttressAngles = [
    Math.PI * 1.05,
    Math.PI * 1.35,
    Math.PI * 1.65,
    Math.PI * 1.95,
  ];
  buttressAngles.forEach((angle) => {
    const bx = Math.cos(angle) * 8.4;
    const bz = Math.sin(angle) * 8.4;
    const bMesh = new THREE.Mesh(buttressGeo, darkSlateMat);
    bMesh.position.set(bx, -0.45, bz);
    bMesh.rotation.y = -angle + Math.PI / 2;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  });

  // Curved perimeter parapet blocks along rear edge
  const parapetGeo = new THREE.TorusGeometry(6.95, 0.2, 10, 24, Math.PI * 0.22);
  disposables.push(parapetGeo);
  for (let i = 0; i < 4; i += 1) {
    const parapet = new THREE.Mesh(parapetGeo, darkSlateMat);
    parapet.rotation.x = Math.PI / 2;
    parapet.rotation.z = Math.PI * (1.08 + i * 0.24);
    parapet.position.y = 0.1;
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    group.add(parapet);
  }

  // Five Monumental 24-segment Gothic Spire Pillars + Curved Stone Archways
  const pillarBaseGeo = new THREE.CylinderGeometry(0.74, 0.88, 0.48, 24);
  const collarGeo = new THREE.TorusGeometry(0.56, 0.055, 12, 24);
  const pillarShaftGeo = new THREE.CylinderGeometry(0.46, 0.56, 6.4, 24);
  const ribFinGeo = new THREE.BoxGeometry(0.14, 5.8, 0.2);
  const capGeo = new THREE.CylinderGeometry(0.76, 0.54, 0.45, 24);
  const crystalGeo = new THREE.OctahedronGeometry(0.28, 1);
  const crystalHaloGeo = new THREE.TorusGeometry(0.48, 0.022, 12, 36);
  const archSpanGeo = new THREE.TorusGeometry(2.35, 0.22, 12, 28, Math.PI);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 1.8,
    roughness: 0.15,
    metalness: 0.45,
  });
  disposables.push(
    pillarBaseGeo,
    collarGeo,
    pillarShaftGeo,
    ribFinGeo,
    capGeo,
    crystalGeo,
    crystalHaloGeo,
    archSpanGeo,
    crystalMat,
  );

  const pillarAngles = [
    Math.PI * 1.06,
    Math.PI * 1.28,
    Math.PI * 1.5,
    Math.PI * 1.72,
    Math.PI * 1.94,
  ];
  const pillarTops: THREE.Vector3[] = [];

  pillarAngles.forEach((angle, idx) => {
    const r = 7.55;
    const px = Math.cos(angle) * r;
    const pz = Math.sin(angle) * r;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, -0.25, pz);

    const base = new THREE.Mesh(pillarBaseGeo, darkSlateMat);
    base.position.y = 0.24;
    base.castShadow = true;
    base.receiveShadow = true;
    pGroup.add(base);

    const collar = new THREE.Mesh(collarGeo, trimBrassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.52;
    pGroup.add(collar);

    const shaft = new THREE.Mesh(pillarShaftGeo, pillarMat);
    shaft.position.y = 3.65;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    for (let f = 0; f < 4; f += 1) {
      const fa = (f / 4) * Math.PI * 2 + Math.PI / 4;
      const fin = new THREE.Mesh(ribFinGeo, obsidianMat);
      fin.position.set(Math.cos(fa) * 0.51, 3.45, Math.sin(fa) * 0.51);
      fin.rotation.y = -fa;
      pGroup.add(fin);
    }

    const topCollar = new THREE.Mesh(collarGeo, trimBrassMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = 6.72;
    pGroup.add(topCollar);

    const topCap = new THREE.Mesh(capGeo, darkSlateMat);
    topCap.position.y = 7.05;
    pGroup.add(topCap);

    // Floating Resonance Crystal + Brass Halo above every pillar
    const crystalGroup = new THREE.Group();
    const baseCrystalY = 7.85;
    crystalGroup.position.y = baseCrystalY;
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    const halo = new THREE.Mesh(crystalHaloGeo, trimBrassMat);
    halo.rotation.x = Math.PI / 2.6;
    crystalGroup.add(crystal, halo);
    pGroup.add(crystalGroup);
    floatingNodes.push({
      mesh: crystalGroup,
      baseY: baseCrystalY,
      phase: idx * 1.15,
      rotSpeed: 0.85,
    });

    pillarTops.push(new THREE.Vector3(px, 6.45, pz));
    group.add(pGroup);
  });

  // Curved Gothic Stone Arches spanning between adjacent rear pillars
  for (let i = 0; i < pillarTops.length - 1; i += 1) {
    const a = pillarTops[i];
    const b = pillarTops[i + 1];
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    const archGroup = new THREE.Group();
    archGroup.position.set(midX, 6.4, midZ);
    archGroup.lookAt(b.x, 6.4, b.z);
    const arch = new THREE.Mesh(archSpanGeo, darkSlateMat);
    arch.rotation.y = Math.PI / 2;
    archGroup.add(arch);
    group.add(archGroup);
  }

  // Distant 16-segment Spire Cathedral Towers & Levitating Monoliths
  const distantTowerGeo = new THREE.CylinderGeometry(1.1, 1.75, 16, 16);
  const distantSpireGeo = new THREE.ConeGeometry(1.25, 4.6, 16);
  const windowStripGeo = new THREE.BoxGeometry(0.16, 3.6, 0.16);
  const monolithGeo = new THREE.OctahedronGeometry(0.85, 0);
  const distantMat = new THREE.MeshStandardMaterial({
    color: 0x121726,
    roughness: 0.9,
    metalness: 0.12,
  });
  const slitGlowMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.45,
  });
  disposables.push(
    distantTowerGeo,
    distantSpireGeo,
    windowStripGeo,
    monolithGeo,
    distantMat,
    slitGlowMat,
  );

  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + 0.18;
    const dist = 17.5 + (i % 3) * 4.5;
    const tx = Math.cos(a) * dist;
    const tz = Math.sin(a) * dist;
    const towerGroup = new THREE.Group();
    const hOffset = (i % 4) * 1.4 - 2.0;
    towerGroup.position.set(tx, hOffset, tz);
    towerGroup.rotation.y = a;

    const body = new THREE.Mesh(distantTowerGeo, distantMat);
    body.position.y = 4.0;
    towerGroup.add(body);

    const spire = new THREE.Mesh(distantSpireGeo, distantMat);
    spire.position.y = 14.2;
    towerGroup.add(spire);

    if (tz < 6) {
      const slit = new THREE.Mesh(windowStripGeo, slitGlowMat);
      slit.position.set(-Math.cos(a) * 1.18, 6.2, -Math.sin(a) * 1.18);
      towerGroup.add(slit);
    }

    group.add(towerGroup);
  }

  // Levitating Obsidian Monoliths orbiting the deep background
  for (let i = 0; i < 7; i += 1) {
    const a = Math.PI * (0.98 + (i / 6) * 1.04);
    const dist = 12.2 + (i % 2) * 2.4;
    const baseY = 2.4 + (i % 3) * 1.25;
    const mono = new THREE.Mesh(monolithGeo, obsidianMat);
    mono.scale.set(0.55, 1.55, 0.55);
    mono.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
    group.add(mono);
    floatingNodes.push({
      mesh: mono,
      baseY,
      phase: i * 0.9,
      rotSpeed: 0.32,
    });
  }

  // Twin High-Detail Forged Braziers with Lathe Cauldrons, Coal Beds & 7 Organic Flame Tongues
  const bowlGeo = createBrazierBowlGeometry();
  const brassBandGeo = new THREE.TorusGeometry(0.57, 0.042, 12, 28);
  const legGeo = new THREE.CylinderGeometry(0.055, 0.09, 1.24, 12);
  const coalChunkGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const flameTongueGeo = createFlameTongueGeometry();

  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x2b1208,
    emissive: 0xff4500,
    emissiveIntensity: 2.2,
    roughness: 0.65,
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameMidMat = new THREE.MeshBasicMaterial({
    color: 0xff9a2e,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(
    bowlGeo,
    brassBandGeo,
    legGeo,
    coalChunkGeo,
    flameTongueGeo,
    coalMat,
    flameOuterMat,
    flameMidMat,
    flameCoreMat,
  );

  const spawnOrganicFlameCrown = (
    parent: THREE.Group,
    originY: number,
    scaleMult: number,
    tongueCount: number,
    phaseSeed: number,
  ) => {
    for (let t = 0; t < tongueCount; t += 1) {
      const isCore = t === 0;
      const isMid = t > 0 && t <= Math.floor(tongueCount / 2);
      const mat = isCore ? flameCoreMat : isMid ? flameMidMat : flameOuterMat;
      const tongue = new THREE.Mesh(flameTongueGeo, mat);

      const ringAngle = isCore ? 0 : ((t - 1) / (tongueCount - 1)) * Math.PI * 2;
      const radialOffset = isCore ? 0 : isMid ? 0.11 * scaleMult : 0.2 * scaleMult;
      const baseScaleY = (isCore ? 1.12 : isMid ? 0.88 : 0.72) * scaleMult;
      const xzScale = (isCore ? 0.78 : isMid ? 0.82 : 0.72) * scaleMult;
      const tilt = isCore ? 0 : isMid ? 0.14 : 0.24;

      tongue.position.set(
        Math.cos(ringAngle) * radialOffset,
        originY,
        Math.sin(ringAngle) * radialOffset,
      );
      tongue.scale.set(xzScale, baseScaleY, xzScale);
      const baseRotX = Math.sin(ringAngle) * tilt;
      const baseRotZ = -Math.cos(ringAngle) * tilt;
      tongue.rotation.set(baseRotX, ringAngle, baseRotZ);

      parent.add(tongue);
      flameTongues.push({
        mesh: tongue,
        baseScaleY,
        baseRotX,
        baseRotZ,
        phase: phaseSeed + t * 1.37,
        speed: isCore ? 9.5 : isMid ? 11.2 : 12.6,
      });
    }
  };

  const brazierCoords = [
    [-4.85, -3.55],
    [4.85, -3.55],
  ];
  brazierCoords.forEach(([bx, bz], bIdx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);

    for (let l = 0; l < 3; l += 1) {
      const la = (l / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(legGeo, obsidianMat);
      leg.position.set(Math.cos(la) * 0.24, 0.58, Math.sin(la) * 0.24);
      leg.rotation.z = Math.cos(la) * -0.15;
      leg.rotation.x = Math.sin(la) * 0.15;
      leg.castShadow = true;
      bGroup.add(leg);
    }

    const bowl = new THREE.Mesh(bowlGeo, darkSlateMat);
    bowl.position.y = 1.02;
    bowl.castShadow = true;
    bGroup.add(bowl);

    const band = new THREE.Mesh(brassBandGeo, trimBrassMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.48;
    bGroup.add(band);

    // Sculpted glowing coal chunks inside bowl
    for (let c = 0; c < 6; c += 1) {
      const ca = (c / 6) * Math.PI * 2;
      const cr = c === 0 ? 0 : 0.2;
      const coal = new THREE.Mesh(coalChunkGeo, coalMat);
      coal.position.set(Math.cos(ca) * cr, 1.42, Math.sin(ca) * cr);
      coal.rotation.set(c * 0.7, c * 1.1, 0.4);
      coal.scale.set(1.15, 0.72, 1.05);
      bGroup.add(coal);
    }

    spawnOrganicFlameCrown(bGroup, 1.4, 1.05, 7, bIdx * 2.4);
    group.add(bGroup);
  });

  // Rising embers + Ambient Spire Dust Motes (InstancedMesh - 96 instances)
  const emberCount = 96;
  const emberGeo = new THREE.OctahedronGeometry(0.044, 0);
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  emberMesh.frustumCulled = false;
  const emberData: ArenaRefs['emberData'] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < emberCount; i += 1) {
    if (i < 56) {
      const side = i % 2 === 0 ? -4.85 : 4.85;
      emberData.push({
        x: side + (Math.random() - 0.5) * 0.65,
        y: 1.55 + Math.random() * 3.0,
        z: -3.55 + (Math.random() - 0.5) * 0.65,
        minY: 1.55,
        maxY: 4.8,
        speed: 0.65 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
      tmpColor.setHex(i % 3 === 0 ? 0xfef08a : 0xff8c2b);
    } else {
      const a = Math.PI * (0.95 + Math.random() * 1.1);
      const r = 3.2 + Math.random() * 5.2;
      emberData.push({
        x: Math.cos(a) * r,
        y: 0.4 + Math.random() * 3.8,
        z: Math.sin(a) * r,
        minY: 0.35,
        maxY: 4.6,
        speed: 0.22 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
      tmpColor.setHex(i % 2 === 0 ? 0x93c5fd : 0xfcd34d);
    }
    emberMesh.setColorAt(i, tmpColor);
  }
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  group.add(emberMesh);
  disposables.push(emberGeo, emberMat);

  // Rest Site Campfire Prop (toggled visible during REST phase) with high-detail multi-tongue flames
  const campfireGroup = new THREE.Group();
  campfireGroup.position.set(0.3, 0, -0.3);
  campfireGroup.visible = false;

  const logGeo = new THREE.CylinderGeometry(0.11, 0.12, 1.35, 12);
  const logMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1c, roughness: 0.9 });
  disposables.push(logGeo, logMat);
  for (let i = 0; i < 4; i += 1) {
    const log = new THREE.Mesh(logGeo, logMat);
    log.position.y = 0.12;
    log.rotation.z = Math.PI / 2 - 0.25;
    log.rotation.y = (i / 4) * Math.PI;
    campfireGroup.add(log);
  }
  for (let c = 0; c < 5; c += 1) {
    const ca = (c / 5) * Math.PI * 2;
    const coal = new THREE.Mesh(coalChunkGeo, coalMat);
    coal.position.set(Math.cos(ca) * 0.18, 0.08, Math.sin(ca) * 0.18);
    campfireGroup.add(coal);
  }
  spawnOrganicFlameCrown(campfireGroup, 0.14, 1.28, 9, 5.1);
  group.add(campfireGroup);

  // Merchant / Treasure Shrine Prop (toggled visible during MERCHANT phase)
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(1.8, 0, -0.5);
  shrineGroup.visible = false;
  const pedGeo = new THREE.CylinderGeometry(0.55, 0.7, 0.95, 24);
  const orbGeo = new THREE.OctahedronGeometry(0.42, 2);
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
    flameTongues,
    emberMesh,
    emberData,
    floatingNodes,
    arcaneRing,
    campfireGroup,
    shrineGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
