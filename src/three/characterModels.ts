import * as THREE from 'three';
import { EnemyArchetype } from '../game/types';
import { createContactShadowTexture } from './textures';

export interface ActorRig {
  root: THREE.Group;
  visualGroup: THREE.Group;
  headAnchor: THREE.Object3D;
  hitBox: THREE.Mesh;
  ringMesh: THREE.Mesh;
  shieldDome?: THREE.Mesh;
  floatingParts: THREE.Object3D[];
  dispose: () => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createContactShadowTexture();
  }
  return sharedShadowTex;
}

function addBaseElements(
  root: THREE.Group,
  radius: number,
  height: number,
  ringColor: number,
  disposables: { dispose: () => void }[],
) {
  const shadowGeo = new THREE.PlaneGeometry(radius * 2.4, radius * 2.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);
  disposables.push(shadowGeo, shadowMat);

  const ringGeo = new THREE.RingGeometry(radius * 0.92, radius * 1.06, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.025;
  root.add(ringMesh);
  disposables.push(ringGeo, ringMat);

  // Invisible simplified collision box on layer 1 for fast raycasting
  const hitGeo = new THREE.BoxGeometry(radius * 1.9, height, radius * 1.9);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(hitGeo, hitMat);
  hitBox.position.y = height * 0.5;
  hitBox.layers.set(1);
  root.add(hitBox);
  disposables.push(hitGeo, hitMat);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, height + 0.45, 0);
  root.add(headAnchor);

  return { ringMesh, hitBox, headAnchor };
}

export function createHeroModel(): ActorRig {
  const root = new THREE.Group();
  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  const disposables: { dispose: () => void }[] = [];
  const floatingParts: THREE.Object3D[] = [];

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x3b4459,
    metalness: 0.84,
    roughness: 0.28,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    metalness: 0.2,
    roughness: 0.72,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    metalness: 0.9,
    roughness: 0.22,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xdce5f2,
    metalness: 0.95,
    roughness: 0.16,
  });
  disposables.push(armorMat, crimsonMat, goldTrimMat, visorGlowMat, bladeMat);

  // 1-2. Grounded armored boots
  const bootGeo = new THREE.BoxGeometry(0.24, 0.42, 0.34);
  disposables.push(bootGeo);
  [-0.22, 0.22].forEach((x) => {
    const boot = new THREE.Mesh(bootGeo, armorMat);
    boot.position.set(x, 0.21, 0.04);
    boot.castShadow = true;
    visualGroup.add(boot);
  });

  // 3. Cuirass / Torso
  const torsoGeo = new THREE.CylinderGeometry(0.38, 0.29, 0.78, 8);
  const torso = new THREE.Mesh(torsoGeo, armorMat);
  torso.position.y = 0.84;
  torso.castShadow = true;
  visualGroup.add(torso);
  disposables.push(torsoGeo);

  // 4. Crimson tabard / cape
  const capeGeo = new THREE.BoxGeometry(0.68, 0.95, 0.08);
  const cape = new THREE.Mesh(capeGeo, crimsonMat);
  cape.position.set(0, 0.74, -0.34);
  cape.rotation.x = 0.16;
  cape.castShadow = true;
  visualGroup.add(cape);
  disposables.push(capeGeo);

  // 5-6. Pauldrons (shoulders)
  const pauldronGeo = new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
  disposables.push(pauldronGeo);
  [-0.46, 0.46].forEach((x) => {
    const pauldron = new THREE.Mesh(pauldronGeo, goldTrimMat);
    pauldron.position.set(x, 1.18, 0);
    pauldron.castShadow = true;
    visualGroup.add(pauldron);
  });

  // 7. Helmet + visor + horns
  const helmGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.38, 8);
  const helm = new THREE.Mesh(helmGeo, armorMat);
  helm.position.y = 1.46;
  helm.castShadow = true;
  visualGroup.add(helm);
  disposables.push(helmGeo);

  const visorGeo = new THREE.BoxGeometry(0.34, 0.08, 0.16);
  const visor = new THREE.Mesh(visorGeo, visorGlowMat);
  visor.position.set(0, 1.46, 0.19);
  visualGroup.add(visor);
  disposables.push(visorGeo);

  const hornGeo = new THREE.ConeGeometry(0.06, 0.32, 6);
  disposables.push(hornGeo);
  [-0.22, 0.22].forEach((x, idx) => {
    const horn = new THREE.Mesh(hornGeo, goldTrimMat);
    horn.position.set(x, 1.66, 0);
    horn.rotation.z = idx === 0 ? 0.55 : -0.55;
    visualGroup.add(horn);
  });

  // 8. Broadsword (right hand)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.58, 0.88, 0.26);
  swordGroup.rotation.set(0.4, 0, -0.22);
  const guardGeo = new THREE.BoxGeometry(0.36, 0.08, 0.1);
  const bladeGeo = new THREE.BoxGeometry(0.11, 1.15, 0.04);
  const guard = new THREE.Mesh(guardGeo, goldTrimMat);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.y = 0.6;
  blade.castShadow = true;
  swordGroup.add(guard, blade);
  visualGroup.add(swordGroup);
  disposables.push(guardGeo, bladeGeo);

  // 9. Kite Shield (left hand)
  const shieldGeo = new THREE.BoxGeometry(0.12, 0.82, 0.58);
  const shieldBossGeo = new THREE.OctahedronGeometry(0.12, 0);
  const shield = new THREE.Mesh(shieldGeo, armorMat);
  shield.position.set(-0.56, 0.82, 0.22);
  shield.rotation.y = 0.32;
  shield.castShadow = true;
  const boss = new THREE.Mesh(shieldBossGeo, goldTrimMat);
  boss.position.set(-0.07, 0, 0);
  shield.add(boss);
  visualGroup.add(shield);
  disposables.push(shieldGeo, shieldBossGeo);

  // Dynamic translucent energy dome when Block > 0
  const domeGeo = new THREE.IcosahedronGeometry(1.22, 1);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.25,
    depthWrite: false,
  });
  const shieldDome = new THREE.Mesh(domeGeo, domeMat);
  shieldDome.position.y = 0.95;
  shieldDome.visible = false;
  const domeWireGeo = new THREE.EdgesGeometry(domeGeo);
  const domeWireMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.65,
  });
  shieldDome.add(new THREE.LineSegments(domeWireGeo, domeWireMat));
  root.add(shieldDome);
  disposables.push(domeGeo, domeMat, domeWireGeo, domeWireMat);

  const { ringMesh, hitBox, headAnchor } = addBaseElements(
    root,
    0.95,
    1.85,
    0xf59e0b,
    disposables,
  );

  return {
    root,
    visualGroup,
    headAnchor,
    hitBox,
    ringMesh,
    shieldDome,
    floatingParts,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function createEnemyModel(archetype: EnemyArchetype): ActorRig {
  const root = new THREE.Group();
  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  const disposables: { dispose: () => void }[] = [];
  const floatingParts: THREE.Object3D[] = [];

  let radius = 0.9;
  let height = 1.75;

  if (archetype === 'slime_small' || archetype === 'slime_king') {
    const isKing = archetype === 'slime_king';
    const scale = isKing ? 1.32 : 0.86;
    radius = 0.85 * scale;
    height = 1.3 * scale;

    const gelMat = new THREE.MeshPhysicalMaterial({
      color: isKing ? 0x10b981 : 0x34d399,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.9,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: isKing ? 0x065f46 : 0x047857,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      roughness: 0.4,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.5,
    });
    disposables.push(gelMat, coreMat, eyeMat);

    // Outer gel dome
    const domeGeo = new THREE.SphereGeometry(0.75 * scale, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const dome = new THREE.Mesh(domeGeo, gelMat);
    dome.scale.set(1.05, 0.95, 1.05);
    dome.position.y = 0.05;
    dome.renderOrder = 3;
    visualGroup.add(dome);
    disposables.push(domeGeo);

    // Inner glowing nucleus
    const coreGeo = new THREE.DodecahedronGeometry(0.36 * scale, 0);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.42 * scale;
    visualGroup.add(core);
    floatingParts.push(core);
    disposables.push(coreGeo);

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.11 * scale, 0.11 * scale, 0.08 * scale);
    disposables.push(eyeGeo);
    [-0.22 * scale, 0.22 * scale].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.48 * scale, 0.52 * scale);
      visualGroup.add(eye);
    });

    if (isKing) {
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.9,
        roughness: 0.22,
      });
      const crownGeo = new THREE.CylinderGeometry(0.34, 0.28, 0.26, 6);
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 0.98 * scale;
      crown.castShadow = true;
      visualGroup.add(crown);
      floatingParts.push(crown);
      disposables.push(crownMat, crownGeo);
    }
  } else if (archetype === 'cultist') {
    radius = 0.82;
    height = 1.9;

    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x311d4a,
      roughness: 0.84,
      metalness: 0.1,
    });
    const maskMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.45,
      metalness: 0.25,
    });
    const runeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 1.5,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.92,
      roughness: 0.2,
    });
    disposables.push(robeMat, maskMat, runeGlowMat, bladeMat);

    const robeGeo = new THREE.ConeGeometry(0.5, 1.35, 8);
    const robe = new THREE.Mesh(robeGeo, robeMat);
    robe.position.y = 0.67;
    robe.castShadow = true;
    visualGroup.add(robe);
    disposables.push(robeGeo);

    const hoodGeo = new THREE.ConeGeometry(0.3, 0.55, 7);
    const hood = new THREE.Mesh(hoodGeo, robeMat);
    hood.position.y = 1.48;
    hood.castShadow = true;
    visualGroup.add(hood);
    disposables.push(hoodGeo);

    const maskGeo = new THREE.BoxGeometry(0.28, 0.32, 0.16);
    const mask = new THREE.Mesh(maskGeo, maskMat);
    mask.position.set(0, 1.38, 0.16);
    visualGroup.add(mask);
    disposables.push(maskGeo);

    const eyeGeo = new THREE.BoxGeometry(0.06, 0.05, 0.06);
    disposables.push(eyeGeo);
    [-0.07, 0.07].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, runeGlowMat);
      eye.position.set(ex, 1.42, 0.23);
      visualGroup.add(eye);
    });

    // Ritual dagger
    const daggerGeo = new THREE.ConeGeometry(0.06, 0.52, 4);
    const dagger = new THREE.Mesh(daggerGeo, bladeMat);
    dagger.position.set(-0.44, 0.92, 0.28);
    dagger.rotation.set(1.2, 0, 0.35);
    dagger.castShadow = true;
    visualGroup.add(dagger);
    disposables.push(daggerGeo);

    // Floating obsidian grimoire
    const tomeGeo = new THREE.BoxGeometry(0.28, 0.36, 0.08);
    const tome = new THREE.Mesh(tomeGeo, runeGlowMat);
    tome.position.set(0.55, 1.15, 0.2);
    tome.rotation.set(0.3, -0.4, 0.2);
    visualGroup.add(tome);
    floatingParts.push(tome);
    disposables.push(tomeGeo);
  } else if (archetype === 'automaton' || archetype === 'sentinel') {
    const isElite = archetype === 'sentinel';
    const scale = isElite ? 1.25 : 1.0;
    radius = 0.98 * scale;
    height = 2.05 * scale;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0x1e293b : 0x334155,
      roughness: 0.72,
      metalness: 0.35,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc29345,
      metalness: 0.88,
      roughness: 0.25,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0xf43f5e : 0x38bdf8,
      emissive: isElite ? 0xe11d48 : 0x0284c7,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    });
    disposables.push(stoneMat, brassMat, coreMat);

    // Pedestal legs
    const legGeo = new THREE.BoxGeometry(0.26 * scale, 0.56 * scale, 0.3 * scale);
    disposables.push(legGeo);
    [-0.25 * scale, 0.25 * scale].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, stoneMat);
      leg.position.set(lx, 0.28 * scale, 0);
      leg.castShadow = true;
      visualGroup.add(leg);
    });

    // Armored chest
    const chestGeo = new THREE.BoxGeometry(0.84 * scale, 0.82 * scale, 0.56 * scale);
    const chest = new THREE.Mesh(chestGeo, stoneMat);
    chest.position.y = 0.98 * scale;
    chest.castShadow = true;
    visualGroup.add(chest);
    disposables.push(chestGeo);

    // Reactor core
    const coreGeo = new THREE.OctahedronGeometry(0.2 * scale, 0);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(0, 1.0 * scale, 0.3 * scale);
    visualGroup.add(core);
    floatingParts.push(core);
    disposables.push(coreGeo);

    // Crested head
    const headGeo = new THREE.CylinderGeometry(0.22 * scale, 0.26 * scale, 0.36 * scale, 6);
    const head = new THREE.Mesh(headGeo, brassMat);
    head.position.y = 1.62 * scale;
    head.castShadow = true;
    visualGroup.add(head);
    disposables.push(headGeo);

    // Orbiting shield plates
    const plateGeo = new THREE.BoxGeometry(0.12 * scale, 0.58 * scale, 0.34 * scale);
    disposables.push(plateGeo);
    [-0.72 * scale, 0.72 * scale].forEach((px) => {
      const plate = new THREE.Mesh(plateGeo, brassMat);
      plate.position.set(px, 1.05 * scale, 0.18 * scale);
      plate.castShadow = true;
      visualGroup.add(plate);
      floatingParts.push(plate);
    });
  } else {
    // dragon_warden (Boss)
    radius = 1.45;
    height = 2.65;

    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.62,
      metalness: 0.42,
    });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff5722,
      emissive: 0xea580c,
      emissiveIntensity: 1.7,
      roughness: 0.25,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.28,
    });
    disposables.push(scaleMat, magmaMat, hornMat);

    // Heavy dragon torso
    const bodyGeo = new THREE.CylinderGeometry(0.58, 0.72, 1.35, 8);
    const body = new THREE.Mesh(bodyGeo, scaleMat);
    body.position.y = 0.85;
    body.castShadow = true;
    visualGroup.add(body);
    disposables.push(bodyGeo);

    // Magma chest core
    const chestCoreGeo = new THREE.OctahedronGeometry(0.32, 0);
    const chestCore = new THREE.Mesh(chestCoreGeo, magmaMat);
    chestCore.position.set(0, 1.02, 0.56);
    visualGroup.add(chestCore);
    floatingParts.push(chestCore);
    disposables.push(chestCoreGeo);

    // Horned dragon skull
    const headGeo = new THREE.BoxGeometry(0.58, 0.48, 0.74);
    const head = new THREE.Mesh(headGeo, scaleMat);
    head.position.set(0, 1.85, 0.26);
    head.castShadow = true;
    visualGroup.add(head);
    disposables.push(headGeo);

    const eyeGeo = new THREE.BoxGeometry(0.11, 0.08, 0.1);
    disposables.push(eyeGeo);
    [-0.18, 0.18].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, magmaMat);
      eye.position.set(ex, 1.92, 0.62);
      visualGroup.add(eye);
    });

    const hornGeo = new THREE.ConeGeometry(0.1, 0.68, 6);
    disposables.push(hornGeo);
    [-0.26, 0.26].forEach((hx, i) => {
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(hx, 2.24, -0.05);
      horn.rotation.set(-0.45, 0, i === 0 ? 0.35 : -0.35);
      visualGroup.add(horn);
    });

    // Twin obsidian wings
    const wingGeo = new THREE.BoxGeometry(1.15, 0.85, 0.08);
    disposables.push(wingGeo);
    [-0.95, 0.95].forEach((wx, i) => {
      const wing = new THREE.Mesh(wingGeo, scaleMat);
      wing.position.set(wx, 1.48, -0.32);
      wing.rotation.set(0.2, i === 0 ? -0.35 : 0.35, i === 0 ? 0.25 : -0.25);
      wing.castShadow = true;
      visualGroup.add(wing);
      floatingParts.push(wing);
    });

    // Floating magma crown
    const crownGeo = new THREE.TorusGeometry(0.36, 0.05, 6, 12);
    const crown = new THREE.Mesh(crownGeo, magmaMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 2.46;
    visualGroup.add(crown);
    floatingParts.push(crown);
    disposables.push(crownGeo);
  }

  const eDomeGeo = new THREE.IcosahedronGeometry(Math.max(radius, height * 0.58), 1);
  const eDomeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const shieldDome = new THREE.Mesh(eDomeGeo, eDomeMat);
  shieldDome.position.y = height * 0.52;
  shieldDome.visible = false;
  const eWireGeo = new THREE.EdgesGeometry(eDomeGeo);
  const eWireMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
  });
  shieldDome.add(new THREE.LineSegments(eWireGeo, eWireMat));
  root.add(shieldDome);
  disposables.push(eDomeGeo, eDomeMat, eWireGeo, eWireMat);

  const { ringMesh, hitBox, headAnchor } = addBaseElements(
    root,
    radius,
    height,
    0xef4444,
    disposables,
  );

  return {
    root,
    visualGroup,
    headAnchor,
    hitBox,
    ringMesh,
    shieldDome,
    floatingParts,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
