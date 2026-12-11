import * as THREE from 'three';
import { EnemyArchetype } from '../game/types';
import {
  createArmorBumpTexture,
  createContactShadowTexture,
  createDragonScaleTexture,
  createShieldCrestTexture,
} from './textures';

export interface SwayPart {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  amp: number;
  speed: number;
  base: number;
  phase: number;
}

export interface ActorRig {
  root: THREE.Group;
  visualGroup: THREE.Group;
  headAnchor: THREE.Object3D;
  hitBox: THREE.Mesh;
  ringMesh: THREE.Mesh;
  shieldDome?: THREE.Mesh;
  upperBodyPivot?: THREE.Object3D;
  swordArmPivot?: THREE.Object3D;
  shieldArmPivot?: THREE.Object3D;
  floatingParts: THREE.Object3D[];
  swayParts: SwayPart[];
  dispose: () => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
let sharedArmorBumpTex: THREE.CanvasTexture | null = null;
let sharedShieldCrestTex: THREE.CanvasTexture | null = null;
let sharedDragonScaleTex: THREE.CanvasTexture | null = null;

function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

function getArmorBumpTex(): THREE.CanvasTexture {
  if (!sharedArmorBumpTex) sharedArmorBumpTex = createArmorBumpTexture();
  return sharedArmorBumpTex;
}

function getShieldCrestTex(): THREE.CanvasTexture {
  if (!sharedShieldCrestTex) sharedShieldCrestTex = createShieldCrestTexture();
  return sharedShieldCrestTex;
}

function getDragonScaleTex(): THREE.CanvasTexture {
  if (!sharedDragonScaleTex) sharedDragonScaleTex = createDragonScaleTexture();
  return sharedDragonScaleTex;
}

function normalizePlanarUVs(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  if (!box) return;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  const spanX = Math.max(0.0001, box.max.x - box.min.x);
  const spanY = Math.max(0.0001, box.max.y - box.min.y);
  for (let i = 0; i < pos.count; i += 1) {
    const u = (pos.getX(i) - box.min.x) / spanX;
    const v = (pos.getY(i) - box.min.y) / spanY;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function addBaseElements(
  root: THREE.Group,
  radius: number,
  height: number,
  ringColor: number,
  disposables: { dispose: () => void }[],
) {
  const shadowGeo = new THREE.PlaneGeometry(radius * 2.5, radius * 2.5);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);
  disposables.push(shadowGeo, shadowMat);

  const ringGeo = new THREE.RingGeometry(radius * 0.92, radius * 1.07, 48);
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

function buildShieldDome(
  root: THREE.Group,
  radius: number,
  height: number,
  disposables: { dispose: () => void }[],
): THREE.Mesh {
  const domeGeo = new THREE.IcosahedronGeometry(Math.max(radius, height * 0.58), 1);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.22,
    roughness: 0.1,
    metalness: 0.25,
    depthWrite: false,
  });
  const shieldDome = new THREE.Mesh(domeGeo, domeMat);
  shieldDome.position.y = height * 0.52;
  shieldDome.visible = false;
  const wireGeo = new THREE.EdgesGeometry(domeGeo);
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
  });
  shieldDome.add(new THREE.LineSegments(wireGeo, wireMat));
  root.add(shieldDome);
  disposables.push(domeGeo, domeMat, wireGeo, wireMat);
  return shieldDome;
}

export function createHeroModel(): ActorRig {
  const root = new THREE.Group();
  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  const disposables: { dispose: () => void }[] = [];
  const floatingParts: THREE.Object3D[] = [];
  const swayParts: SwayPart[] = [];

  const armorBump = getArmorBumpTex();
  const shieldTex = getShieldCrestTex();

  // Clean Heroic Warrior Material Palette (Burnished Steel + Crimson Cloth + Leather)
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0x98a4b8,
    bumpMap: armorBump,
    bumpScale: 0.008,
    metalness: 0.9,
    roughness: 0.22,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262d3c,
    metalness: 0.78,
    roughness: 0.46,
  });
  const brassTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99c4d,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.28,
  });
  const crimsonClothMat = new THREE.MeshPhysicalMaterial({
    color: 0xa61b22,
    metalness: 0.04,
    roughness: 0.84,
    sheen: 0.85,
    sheenRoughness: 0.54,
    sheenColor: new THREE.Color(0xf87171),
    side: THREE.DoubleSide,
  });
  const crimsonEnamelMat = new THREE.MeshPhysicalMaterial({
    color: 0x991b1b,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
  });
  const rubyGemMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.75,
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 0.9,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x452010,
    roughness: 0.85,
    metalness: 0.05,
  });
  const visorRecessMat = new THREE.MeshStandardMaterial({
    color: 0x090c12,
    roughness: 0.9,
    metalness: 0.15,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef4fa,
    metalness: 0.96,
    roughness: 0.1,
    clearcoat: 0.55,
  });
  const shieldFaceMat = new THREE.MeshStandardMaterial({
    map: shieldTex,
    bumpMap: armorBump,
    bumpScale: 0.01,
    metalness: 0.45,
    roughness: 0.36,
  });

  disposables.push(
    steelMat,
    darkSteelMat,
    brassTrimMat,
    crimsonClothMat,
    crimsonEnamelMat,
    rubyGemMat,
    leatherMat,
    visorRecessMat,
    bladeMat,
    shieldFaceMat,
  );

  // 1. Clean Grounded Warrior Legs (Balanced Combat Stance, y = 0)
  const greaveGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.084, 0.04),
      new THREE.Vector2(0.106, 0.22),
      new THREE.Vector2(0.12, 0.44),
      new THREE.Vector2(0.108, 0.54),
    ],
    20,
  );
  const thighGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.132, 0.18),
      new THREE.Vector2(0.142, 0.34),
    ],
    18,
  );
  const sabatonGeo = new THREE.CapsuleGeometry(0.082, 0.15, 6, 12);
  const kneeGeo = new THREE.SphereGeometry(0.106, 14, 12);
  const greaveBandGeo = new THREE.TorusGeometry(0.122, 0.014, 8, 18);
  disposables.push(greaveGeo, thighGeo, sabatonGeo, kneeGeo, greaveBandGeo);

  const legConfigs = [
    { x: -0.2, z: 0.09, yaw: 0.16, thighTilt: -0.1, shinTilt: 0.08 },
    { x: 0.21, z: -0.09, yaw: -0.22, thighTilt: 0.14, shinTilt: -0.08 },
  ];

  legConfigs.forEach((cfg) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(cfg.x, 0, cfg.z);
    legGroup.rotation.y = cfg.yaw;

    const sabaton = new THREE.Mesh(sabatonGeo, darkSteelMat);
    sabaton.rotation.x = Math.PI / 2;
    sabaton.position.set(0, 0.078, 0.06);
    sabaton.scale.set(1.12, 1.0, 0.8);
    sabaton.castShadow = true;

    const greave = new THREE.Mesh(greaveGeo, steelMat);
    greave.rotation.x = cfg.shinTilt;
    greave.castShadow = true;

    const greaveBand = new THREE.Mesh(greaveBandGeo, crimsonEnamelMat);
    greaveBand.rotation.x = Math.PI / 2 + cfg.shinTilt;
    greaveBand.position.set(0, 0.36, 0.02);

    const knee = new THREE.Mesh(kneeGeo, steelMat);
    knee.position.set(0, 0.48, 0.065);
    knee.scale.set(1.0, 0.9, 0.92);

    const thigh = new THREE.Mesh(thighGeo, darkSteelMat);
    thigh.position.set(0, 0.48, 0.0);
    thigh.rotation.x = cfg.thighTilt;
    thigh.castShadow = true;

    legGroup.add(sabaton, greave, greaveBand, knee, thigh);
    visualGroup.add(legGroup);
  });

  // Upper Body Assembly
  const upperBody = new THREE.Group();
  upperBody.rotation.y = -0.1;
  visualGroup.add(upperBody);

  // 2. Sculpted Sleek Steel Cuirass + Leather Baldric & Clean Crimson Surcoat
  const cuirassGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.225, 0.58),
      new THREE.Vector2(0.245, 0.72),
      new THREE.Vector2(0.34, 1.02),
      new THREE.Vector2(0.365, 1.18),
      new THREE.Vector2(0.25, 1.3),
      new THREE.Vector2(0.16, 1.35),
    ],
    26,
  );
  const cuirass = new THREE.Mesh(cuirassGeo, steelMat);
  cuirass.scale.set(1.06, 1.0, 0.84);
  cuirass.castShadow = true;
  upperBody.add(cuirass);
  disposables.push(cuirassGeo);

  // Crimson-enameled diamond chest heraldry + subtle brass border
  const chestFrameShape = new THREE.Shape();
  chestFrameShape.moveTo(0, 0.16);
  chestFrameShape.lineTo(0.12, 0);
  chestFrameShape.lineTo(0, -0.16);
  chestFrameShape.lineTo(-0.12, 0);
  chestFrameShape.closePath();
  const chestFrameGeo = new THREE.ExtrudeGeometry(chestFrameShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const chestFrame = new THREE.Mesh(chestFrameGeo, brassTrimMat);
  chestFrame.position.set(0, 1.01, 0.292);
  chestFrame.rotation.x = -0.12;
  upperBody.add(chestFrame);

  const chestInlay = new THREE.Mesh(chestFrameGeo, crimsonEnamelMat);
  chestInlay.position.set(0, 1.01, 0.305);
  chestInlay.rotation.x = -0.12;
  chestInlay.scale.set(0.76, 0.78, 1);
  upperBody.add(chestInlay);

  const chestRubyGeo = new THREE.OctahedronGeometry(0.036, 0);
  const chestRuby = new THREE.Mesh(chestRubyGeo, rubyGemMat);
  chestRuby.position.set(0, 1.01, 0.33);
  chestRuby.scale.set(0.85, 1.25, 0.55);
  upperBody.add(chestRuby);
  disposables.push(chestFrameGeo, chestRubyGeo);

  // Gorget (armored neck collar)
  const gorgetGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.18, 0.0),
      new THREE.Vector2(0.145, 0.09),
      new THREE.Vector2(0.135, 0.16),
    ],
    20,
  );
  const gorget = new THREE.Mesh(gorgetGeo, darkSteelMat);
  gorget.position.set(0, 1.29, 0.01);
  upperBody.add(gorget);
  disposables.push(gorgetGeo);

  // Diagonal Leather Baldric Strap across chest
  const baldricGeo = new THREE.TorusGeometry(0.32, 0.028, 8, 28);
  const baldric = new THREE.Mesh(baldricGeo, leatherMat);
  baldric.position.set(0, 1.0, 0.0);
  baldric.rotation.set(0.12, 0.05, 0.72);
  baldric.scale.set(1.06, 1.18, 0.86);
  upperBody.add(baldric);
  disposables.push(baldricGeo);

  // Waist Sword Belt + Clean Brass Buckle
  const beltGeo = new THREE.TorusGeometry(0.265, 0.042, 10, 26);
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.08, 0.88, 1);
  belt.position.y = 0.64;
  upperBody.add(belt);

  const buckleGeo = new THREE.BoxGeometry(0.11, 0.09, 0.04);
  const buckle = new THREE.Mesh(buckleGeo, brassTrimMat);
  buckle.position.set(0, 0.64, 0.255);
  upperBody.add(buckle);
  disposables.push(beltGeo, buckleGeo);

  // Clean Rounded Hip Tassets
  const tassetShape = new THREE.Shape();
  tassetShape.moveTo(-0.12, 0.11);
  tassetShape.lineTo(0.12, 0.11);
  tassetShape.lineTo(0.1, -0.15);
  tassetShape.quadraticCurveTo(0, -0.21, -0.1, -0.15);
  tassetShape.closePath();
  const tassetGeo = new THREE.ExtrudeGeometry(tassetShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  disposables.push(tassetGeo);
  [-0.25, 0.25].forEach((tx, idx) => {
    const tasset = new THREE.Mesh(tassetGeo, steelMat);
    tasset.position.set(tx, 0.54, 0.06);
    tasset.rotation.set(-0.18, idx === 0 ? -0.58 : 0.58, 0);
    tasset.castShadow = true;
    upperBody.add(tasset);
  });

  // Clean Crimson Knight Tabard
  const tabardShape = new THREE.Shape();
  tabardShape.moveTo(-0.13, 0.04);
  tabardShape.lineTo(0.13, 0.04);
  tabardShape.lineTo(0.16, -0.4);
  tabardShape.lineTo(0, -0.48);
  tabardShape.lineTo(-0.16, -0.4);
  tabardShape.closePath();
  const tabardGeo = new THREE.ExtrudeGeometry(tabardShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const tabard = new THREE.Mesh(tabardGeo, crimsonClothMat);
  tabard.position.set(0, 0.6, 0.23);
  tabard.rotation.x = -0.14;
  upperBody.add(tabard);
  disposables.push(tabardGeo);

  // 3. Clean Flowing Crimson Cloak (graceful curved hem, zero tatters)
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 1.3, -0.2);
  const cloakShape = new THREE.Shape();
  cloakShape.moveTo(-0.27, 0);
  cloakShape.lineTo(0.27, 0);
  cloakShape.quadraticCurveTo(0.38, -0.52, 0.44, -1.0);
  cloakShape.quadraticCurveTo(0, -1.08, -0.44, -1.0);
  cloakShape.quadraticCurveTo(-0.38, -0.52, -0.27, 0);
  const cloakGeo = new THREE.ExtrudeGeometry(cloakShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const cloak = new THREE.Mesh(cloakGeo, crimsonClothMat);
  cloak.rotation.x = 0.24;
  cloak.castShadow = true;
  cloakPivot.add(cloak);
  upperBody.add(cloakPivot);
  swayParts.push({
    obj: cloakPivot,
    axis: 'x',
    amp: 0.045,
    speed: 2.0,
    base: 0,
    phase: 0.4,
  });
  disposables.push(cloakGeo);

  // 4. Clean Symmetrical Layered Steel Pauldrons & Full Plate Arms (zero spikes)
  const pauldronTopGeo = new THREE.SphereGeometry(0.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const pauldronSubGeo = new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const pauldronTrimGeo = new THREE.TorusGeometry(0.21, 0.016, 8, 22);
  const upperArmGeo = new THREE.CylinderGeometry(0.082, 0.074, 0.25, 14);
  const elbowGeo = new THREE.SphereGeometry(0.086, 12, 10);
  const vambraceGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.066, 0.0),
      new THREE.Vector2(0.086, 0.13),
      new THREE.Vector2(0.094, 0.26),
    ],
    16,
  );
  const gauntletGeo = new THREE.SphereGeometry(0.082, 12, 10);
  disposables.push(
    pauldronTopGeo,
    pauldronSubGeo,
    pauldronTrimGeo,
    upperArmGeo,
    elbowGeo,
    vambraceGeo,
    gauntletGeo,
  );

  // Left Arm + Classic Heater Shield
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.42, 1.23, 0.03);
  leftShoulder.rotation.set(0.08, 0.15, 0.22);

  const lPauldron = new THREE.Mesh(pauldronTopGeo, steelMat);
  lPauldron.castShadow = true;
  const lSub = new THREE.Mesh(pauldronSubGeo, crimsonEnamelMat);
  lSub.position.set(-0.03, -0.07, 0);
  lSub.rotation.z = 0.2;
  const lTrim = new THREE.Mesh(pauldronTrimGeo, brassTrimMat);
  lTrim.rotation.x = Math.PI / 2;
  lTrim.position.y = 0.02;

  const claspGeo = new THREE.CylinderGeometry(0.048, 0.052, 0.024, 16);
  const lClasp = new THREE.Mesh(claspGeo, brassTrimMat);
  lClasp.position.set(0.15, 0.13, 0.14);
  lClasp.rotation.set(0.65, 0.2, -0.45);
  disposables.push(claspGeo);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.03, -0.06, 0.03);
  leftArmPivot.rotation.set(-0.44, 0.14, 0.12);

  const lUpperArm = new THREE.Mesh(upperArmGeo, darkSteelMat);
  lUpperArm.position.y = -0.12;
  lUpperArm.castShadow = true;

  const lElbow = new THREE.Mesh(elbowGeo, steelMat);
  lElbow.position.set(0, -0.24, 0.02);

  const lVambrace = new THREE.Mesh(vambraceGeo, steelMat);
  lVambrace.position.set(0, -0.44, 0.06);
  lVambrace.rotation.x = -0.42;
  lVambrace.castShadow = true;

  const lGauntlet = new THREE.Mesh(gauntletGeo, leatherMat);
  lGauntlet.position.set(0, -0.46, 0.16);

  leftArmPivot.add(lUpperArm, lElbow, lVambrace, lGauntlet);

  // Clean Beveled Knightly Heater Shield (no spikes)
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.11, -0.32, 0.18);
  shieldGroup.rotation.set(-0.04, -0.62, 0.1);

  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(-0.28, 0.34);
  kiteShape.lineTo(0.28, 0.34);
  kiteShape.lineTo(0.26, -0.05);
  kiteShape.lineTo(0, -0.48);
  kiteShape.lineTo(-0.26, -0.05);
  kiteShape.closePath();

  const shieldBodyGeo = new THREE.ExtrudeGeometry(kiteShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  const shieldBody = new THREE.Mesh(shieldBodyGeo, steelMat);
  shieldBody.castShadow = true;

  const shieldFaceGeo = new THREE.ExtrudeGeometry(kiteShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  normalizePlanarUVs(shieldFaceGeo);
  const shieldFace = new THREE.Mesh(shieldFaceGeo, shieldFaceMat);
  shieldFace.scale.set(0.88, 0.9, 1);
  shieldFace.position.z = 0.056;

  const umboGeo = new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const umbo = new THREE.Mesh(umboGeo, brassTrimMat);
  umbo.rotation.x = Math.PI / 2;
  umbo.position.set(0, 0.02, 0.072);

  const shieldRubyGeo = new THREE.OctahedronGeometry(0.036, 0);
  const shieldRuby = new THREE.Mesh(shieldRubyGeo, rubyGemMat);
  shieldRuby.position.set(0, 0.02, 0.142);
  shieldRuby.scale.set(0.95, 1.15, 0.65);

  shieldGroup.add(shieldBody, shieldFace, umbo, shieldRuby);
  leftArmPivot.add(shieldGroup);
  disposables.push(shieldBodyGeo, shieldFaceGeo, umboGeo, shieldRubyGeo);

  leftShoulder.add(lPauldron, lSub, lTrim, lClasp, leftArmPivot);
  upperBody.add(leftShoulder);
  swayParts.push({
    obj: leftArmPivot,
    axis: 'x',
    amp: 0.03,
    speed: 2.0,
    base: -0.44,
    phase: 0.7,
  });

  // Right Arm + Classic Knight Longsword
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.42, 1.23, -0.01);
  rightShoulder.rotation.set(-0.05, -0.1, -0.22);

  const rPauldron = new THREE.Mesh(pauldronTopGeo, steelMat);
  rPauldron.castShadow = true;
  const rSub = new THREE.Mesh(pauldronSubGeo, crimsonEnamelMat);
  rSub.position.set(0.03, -0.07, 0);
  rSub.rotation.z = -0.2;
  const rTrim = new THREE.Mesh(pauldronTrimGeo, brassTrimMat);
  rTrim.rotation.x = Math.PI / 2;
  rTrim.position.y = 0.02;

  const rClasp = new THREE.Mesh(claspGeo, brassTrimMat);
  rClasp.position.set(-0.15, 0.13, 0.14);
  rClasp.rotation.set(0.65, -0.2, 0.45);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.03, -0.06, 0.02);
  rightArmPivot.rotation.set(-0.34, -0.12, -0.14);

  const rUpperArm = new THREE.Mesh(upperArmGeo, darkSteelMat);
  rUpperArm.position.y = -0.12;
  rUpperArm.castShadow = true;

  const rElbow = new THREE.Mesh(elbowGeo, steelMat);
  rElbow.position.set(0, -0.24, 0.02);

  const rVambrace = new THREE.Mesh(vambraceGeo, steelMat);
  rVambrace.position.set(0, -0.44, 0.06);
  rVambrace.rotation.x = -0.48;
  rVambrace.castShadow = true;

  const rGauntlet = new THREE.Mesh(gauntletGeo, leatherMat);
  rGauntlet.position.set(0, -0.46, 0.16);

  rightArmPivot.add(rUpperArm, rElbow, rVambrace, rGauntlet);

  // Sleek Crimson Knight Longsword
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.02, -0.45, 0.18);
  swordGroup.rotation.set(0.84, 0.1, -0.1);

  const gripGeo = new THREE.CylinderGeometry(0.03, 0.034, 0.26, 12);
  const grip = new THREE.Mesh(gripGeo, leatherMat);
  const pommelGeo = new THREE.OctahedronGeometry(0.058, 0);
  const pommel = new THREE.Mesh(pommelGeo, brassTrimMat);
  pommel.position.y = -0.15;

  const pommelGemGeo = new THREE.OctahedronGeometry(0.028, 0);
  const pommelGem = new THREE.Mesh(pommelGemGeo, rubyGemMat);
  pommelGem.position.y = -0.2;

  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.23, 0.036);
  guardShape.lineTo(-0.1, 0.022);
  guardShape.lineTo(0.1, 0.022);
  guardShape.lineTo(0.23, 0.036);
  guardShape.lineTo(0.18, -0.032);
  guardShape.lineTo(-0.18, -0.032);
  guardShape.closePath();
  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const guard = new THREE.Mesh(guardGeo, brassTrimMat);
  guard.position.set(0, 0.13, -0.026);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.072, 0);
  bladeShape.lineTo(0.072, 0);
  bladeShape.lineTo(0.052, 0.96);
  bladeShape.lineTo(0, 1.18);
  bladeShape.lineTo(-0.052, 0.96);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0, 0.14, -0.01);
  blade.castShadow = true;

  // Crimson-burnished metallic fuller inlay
  const fullerGeo = new THREE.BoxGeometry(0.02, 0.74, 0.044);
  const fuller = new THREE.Mesh(fullerGeo, crimsonEnamelMat);
  fuller.position.set(0, 0.56, 0);

  swordGroup.add(grip, pommel, pommelGem, guard, blade, fuller);
  rightArmPivot.add(swordGroup);
  disposables.push(gripGeo, pommelGeo, pommelGemGeo, guardGeo, bladeGeo, fullerGeo);

  rightShoulder.add(rPauldron, rSub, rTrim, rClasp, rightArmPivot);
  upperBody.add(rightShoulder);
  swayParts.push({
    obj: rightArmPivot,
    axis: 'x',
    amp: 0.032,
    speed: 2.0,
    base: -0.34,
    phase: 2.1,
  });

  // 5. Sleek Full-Face Knight Helmet (Armet / Closed Helm — zero horns or spikes)
  const helmGroup = new THREE.Group();
  helmGroup.position.set(0, 1.54, 0.02);
  helmGroup.rotation.y = 0.1;

  // Smooth sculpted steel cranium + nape guard
  const helmDomeGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.175, -0.14),
      new THREE.Vector2(0.205, -0.04),
      new THREE.Vector2(0.215, 0.08),
      new THREE.Vector2(0.195, 0.19),
      new THREE.Vector2(0.12, 0.27),
      new THREE.Vector2(0.0, 0.3),
    ],
    28,
  );
  const helmDome = new THREE.Mesh(helmDomeGeo, steelMat);
  helmDome.scale.set(0.94, 1.0, 1.06);
  helmDome.castShadow = true;
  helmGroup.add(helmDome);

  // Subtle low-profile sagittal crown ridge
  const crownRidgeShape = new THREE.Shape();
  crownRidgeShape.moveTo(-0.08, 0.22);
  crownRidgeShape.quadraticCurveTo(0.06, 0.33, 0.16, 0.16);
  crownRidgeShape.lineTo(0.12, 0.14);
  crownRidgeShape.quadraticCurveTo(0.04, 0.28, -0.08, 0.18);
  crownRidgeShape.closePath();
  const crownRidgeGeo = new THREE.ExtrudeGeometry(crownRidgeShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const crownRidge = new THREE.Mesh(crownRidgeGeo, brassTrimMat);
  crownRidge.rotation.y = Math.PI / 2;
  crownRidge.position.set(-0.014, 0.02, 0);
  helmGroup.add(crownRidge);

  // Contoured Full-Face Hinged Visor + Curved Eye-Slit + Chin Bevor
  const visorUpperGeo = new THREE.CylinderGeometry(
    0.172,
    0.196,
    0.1,
    18,
    1,
    false,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  const visorUpper = new THREE.Mesh(visorUpperGeo, steelMat);
  visorUpper.position.set(0, 0.105, 0.045);
  visorUpper.scale.set(0.95, 1.0, 1.15);
  helmGroup.add(visorUpper);

  // Clean Narrow Curved Dark Eye-Slit
  const slitGeo = new THREE.CylinderGeometry(
    0.19,
    0.192,
    0.028,
    16,
    1,
    false,
    -Math.PI * 0.36,
    Math.PI * 0.72,
  );
  const slit = new THREE.Mesh(slitGeo, visorRecessMat);
  slit.position.set(0, 0.042, 0.045);
  slit.scale.set(0.95, 1.0, 1.15);
  helmGroup.add(slit);

  // Beveled Lower Faceplate / Bevor (full chin & mouth enclosure)
  const bevorGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.12, -0.15),
      new THREE.Vector2(0.188, -0.05),
      new THREE.Vector2(0.202, 0.028),
    ],
    22,
    -Math.PI * 0.44,
    Math.PI * 0.88,
  );
  const bevor = new THREE.Mesh(bevorGeo, steelMat);
  bevor.position.set(0, 0.0, 0.045);
  bevor.scale.set(0.95, 1.0, 1.16);
  helmGroup.add(bevor);

  // Clean vertical nasal / visor ridge line
  const nasalGeo = new THREE.BoxGeometry(0.022, 0.14, 0.04);
  const nasal = new THREE.Mesh(nasalGeo, brassTrimMat);
  nasal.position.set(0, -0.03, 0.258);
  nasal.rotation.x = -0.22;
  helmGroup.add(nasal);

  // Side visor hinge rivets + brow ruby crest + swept Crimson Knight plume
  const rivetGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.02, 12);
  [-0.195, 0.195].forEach((rx) => {
    const rivet = new THREE.Mesh(rivetGeo, brassTrimMat);
    rivet.rotation.z = Math.PI / 2;
    rivet.position.set(rx, 0.02, 0.02);
    helmGroup.add(rivet);
  });

  const browGemGeo = new THREE.OctahedronGeometry(0.028, 0);
  const browGem = new THREE.Mesh(browGemGeo, rubyGemMat);
  browGem.position.set(0, 0.16, 0.215);
  browGem.scale.set(0.85, 1.2, 0.65);
  helmGroup.add(browGem);

  // Flowing Crimson Knight Horsehair Plume (graceful swept arc behind the helm)
  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.29, -0.04),
    new THREE.Vector3(0, 0.34, -0.22),
    new THREE.Vector3(0, 0.18, -0.38),
    new THREE.Vector3(0, -0.02, -0.45),
  ]);
  const plumeGeo = new THREE.TubeGeometry(plumeCurve, 18, 0.046, 10, false);
  const plumeTipGeo = new THREE.ConeGeometry(0.046, 0.14, 10);
  const plumePivot = new THREE.Group();
  const plume = new THREE.Mesh(plumeGeo, crimsonClothMat);
  const plumeTip = new THREE.Mesh(plumeTipGeo, crimsonClothMat);
  plumeTip.position.set(0, -0.08, -0.47);
  plumeTip.rotation.x = -Math.PI * 0.85;
  plumePivot.add(plume, plumeTip);
  helmGroup.add(plumePivot);
  swayParts.push({
    obj: plumePivot,
    axis: 'x',
    amp: 0.06,
    speed: 2.6,
    base: 0,
    phase: 1.1,
  });

  disposables.push(
    helmDomeGeo,
    crownRidgeGeo,
    visorUpperGeo,
    slitGeo,
    bevorGeo,
    nasalGeo,
    rivetGeo,
    browGemGeo,
    plumeGeo,
    plumeTipGeo,
  );
  upperBody.add(helmGroup);

  const shieldDome = buildShieldDome(root, 0.95, 1.85, disposables);
  const { ringMesh, hitBox, headAnchor } = addBaseElements(
    root,
    0.95,
    1.88,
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
    upperBodyPivot: upperBody,
    swordArmPivot: rightArmPivot,
    shieldArmPivot: leftArmPivot,
    floatingParts,
    swayParts,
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
  const swayParts: SwayPart[] = [];

  let radius = 0.9;
  let height = 1.75;

  if (archetype === 'slime_small' || archetype === 'slime_king') {
    const isKing = archetype === 'slime_king';
    const scale = isKing ? 1.32 : 0.88;
    radius = 0.86 * scale;
    height = 1.34 * scale;

    const gelMat = new THREE.MeshPhysicalMaterial({
      color: isKing ? 0x10b981 : 0x34d399,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: isKing ? 0x065f46 : 0x047857,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x34d399,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
    });
    const socketMat = new THREE.MeshStandardMaterial({
      color: 0x022c22,
      roughness: 0.6,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    });
    disposables.push(gelMat, coreMat, bubbleMat, socketMat, eyeMat);

    // Smooth undulating Lathe gel dome
    const domeGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.02),
        new THREE.Vector2(0.84 * scale, 0.03),
        new THREE.Vector2(0.86 * scale, 0.18 * scale),
        new THREE.Vector2(0.76 * scale, 0.48 * scale),
        new THREE.Vector2(0.56 * scale, 0.78 * scale),
        new THREE.Vector2(0.28 * scale, 0.94 * scale),
        new THREE.Vector2(0.0, 0.98 * scale),
      ],
      28,
    );
    const dome = new THREE.Mesh(domeGeo, gelMat);
    dome.renderOrder = 3;
    visualGroup.add(dome);
    swayParts.push({
      obj: dome,
      axis: 'z',
      amp: 0.05,
      speed: 3.1,
      base: 0,
      phase: 0,
    });
    disposables.push(domeGeo);

    // Glowing suspended icosahedron nucleus + swirling internal acid bubbles
    const coreGeo = new THREE.IcosahedronGeometry(0.3 * scale, 0);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.44 * scale;
    visualGroup.add(core);
    floatingParts.push(core);
    disposables.push(coreGeo);

    const bubbleGeo = new THREE.SphereGeometry(0.075 * scale, 10, 8);
    disposables.push(bubbleGeo);
    const bubbleOrbit = new THREE.Group();
    const bubbleOffsets = [
      [-0.32, 0.34, 0.18, 1.0],
      [0.34, 0.5, -0.14, 0.85],
      [0.14, 0.68, 0.22, 0.7],
      [-0.2, 0.64, -0.2, 0.9],
      [0.28, 0.26, 0.28, 0.75],
    ];
    bubbleOffsets.forEach(([bx, by, bz, bs]) => {
      const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
      bubble.position.set(bx * scale, by * scale, bz * scale);
      bubble.scale.setScalar(bs);
      bubbleOrbit.add(bubble);
    });
    visualGroup.add(bubbleOrbit);
    floatingParts.push(bubbleOrbit);

    // Expressive eyes set into dark brows
    const eyeSocketGeo = new THREE.SphereGeometry(0.11 * scale, 12, 10);
    const eyeBallGeo = new THREE.SphereGeometry(0.075 * scale, 12, 10);
    disposables.push(eyeSocketGeo, eyeBallGeo);
    [-0.22 * scale, 0.22 * scale].forEach((ex, i) => {
      const socket = new THREE.Mesh(eyeSocketGeo, socketMat);
      socket.position.set(ex, 0.48 * scale, 0.56 * scale);
      socket.scale.set(1.15, 0.85, 0.65);

      const eye = new THREE.Mesh(eyeBallGeo, eyeMat);
      eye.position.set(ex, 0.47 * scale, 0.6 * scale);
      eye.rotation.z = i === 0 ? -0.25 : 0.25;
      visualGroup.add(socket, eye);
    });

    if (isKing) {
      const crownMat = new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        metalness: 0.92,
        roughness: 0.18,
        clearcoat: 0.4,
      });
      const rubyMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.4,
      });
      const crownGroup = new THREE.Group();
      crownGroup.position.y = 1.05 * scale;

      const bandGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.28, 0),
          new THREE.Vector2(0.32, 0.12),
          new THREE.Vector2(0.29, 0.16),
        ],
        20,
      );
      const band = new THREE.Mesh(bandGeo, crownMat);
      band.castShadow = true;
      crownGroup.add(band);

      const tineGeo = new THREE.ConeGeometry(0.06, 0.22, 8);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const tine = new THREE.Mesh(tineGeo, crownMat);
        tine.position.set(Math.cos(a) * 0.28, 0.22, Math.sin(a) * 0.28);
        crownGroup.add(tine);
      }

      const gemGeo = new THREE.OctahedronGeometry(0.08, 0);
      const gem = new THREE.Mesh(gemGeo, rubyMat);
      gem.position.set(0, 0.1, 0.32);
      crownGroup.add(gem);

      visualGroup.add(crownGroup);
      floatingParts.push(crownGroup);
      disposables.push(crownMat, rubyMat, bandGeo, tineGeo, gemGeo);
    }
  } else if (archetype === 'cultist') {
    radius = 0.84;
    height = 1.95;

    const robeMat = new THREE.MeshPhysicalMaterial({
      color: 0x311d4a,
      roughness: 0.82,
      metalness: 0.08,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xc084fc),
      sheenRoughness: 0.5,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9a74a,
      metalness: 0.88,
      roughness: 0.24,
    });
    const maskMat = new THREE.MeshStandardMaterial({
      color: 0xe7e5e4,
      roughness: 0.42,
      metalness: 0.12,
    });
    const runeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xc026d3,
      emissiveIntensity: 1.8,
      roughness: 0.18,
    });
    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.95,
      roughness: 0.16,
    });
    disposables.push(robeMat, trimMat, maskMat, runeGlowMat, bladeMat);

    // Flared Ceremonial Lathe Robe (28 segments)
    const robeGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.56, 0.0),
        new THREE.Vector2(0.46, 0.25),
        new THREE.Vector2(0.32, 0.72),
        new THREE.Vector2(0.28, 1.12),
        new THREE.Vector2(0.34, 1.24),
        new THREE.Vector2(0.18, 1.32),
      ],
      28,
    );
    const robe = new THREE.Mesh(robeGeo, robeMat);
    robe.castShadow = true;
    visualGroup.add(robe);
    disposables.push(robeGeo);

    // Golden Waist Sash & Shoulder Stole
    const sashGeo = new THREE.TorusGeometry(0.3, 0.035, 10, 24);
    const sash = new THREE.Mesh(sashGeo, trimMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.92;
    visualGroup.add(sash);
    disposables.push(sashGeo);

    const stoleGeo = new THREE.TorusGeometry(0.28, 0.06, 12, 24);
    const stole = new THREE.Mesh(stoleGeo, robeMat);
    stole.rotation.x = Math.PI / 2 + 0.18;
    stole.position.y = 1.24;
    visualGroup.add(stole);
    disposables.push(stoleGeo);

    // Draped Hood + Iconic Curved Beaked Mask
    const hoodGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.26, 1.22),
        new THREE.Vector2(0.29, 1.44),
        new THREE.Vector2(0.22, 1.66),
        new THREE.Vector2(0.08, 1.82),
        new THREE.Vector2(0.0, 1.88),
      ],
      24,
    );
    const hood = new THREE.Mesh(hoodGeo, robeMat);
    hood.position.z = -0.04;
    hood.castShadow = true;
    visualGroup.add(hood);
    disposables.push(hoodGeo);

    const skullGeo = new THREE.SphereGeometry(0.17, 16, 14);
    const skull = new THREE.Mesh(skullGeo, maskMat);
    skull.position.set(0, 1.44, 0.14);
    skull.scale.set(0.95, 1.12, 0.9);
    visualGroup.add(skull);
    disposables.push(skullGeo);

    // Curved Crow Beak
    const beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.43, 0.25),
      new THREE.Vector3(0, 1.38, 0.42),
      new THREE.Vector3(0, 1.29, 0.52),
    ]);
    const beakGeo = new THREE.TubeGeometry(beakCurve, 12, 0.042, 10, false);
    const beakTipGeo = new THREE.ConeGeometry(0.036, 0.12, 10);
    const beak = new THREE.Mesh(beakGeo, maskMat);
    const beakTip = new THREE.Mesh(beakTipGeo, maskMat);
    beakTip.position.set(0, 1.25, 0.55);
    beakTip.rotation.x = Math.PI * 0.68;
    visualGroup.add(beak, beakTip);
    disposables.push(beakGeo, beakTipGeo);

    // Glowing Magenta Eyes + Forehead Sigil
    const eyeGeo = new THREE.SphereGeometry(0.038, 10, 8);
    disposables.push(eyeGeo);
    [-0.075, 0.075].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, runeGlowMat);
      eye.position.set(ex, 1.47, 0.27);
      visualGroup.add(eye);
    });

    // Wavy Kris Dagger
    const krisCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.14, 0),
      new THREE.Vector3(-0.03, 0.28, 0),
      new THREE.Vector3(0.01, 0.44, 0),
    ]);
    const krisGeo = new THREE.TubeGeometry(krisCurve, 16, 0.022, 8, false);
    const krisGuardGeo = new THREE.BoxGeometry(0.18, 0.03, 0.04);
    const daggerGroup = new THREE.Group();
    daggerGroup.position.set(-0.44, 0.98, 0.28);
    daggerGroup.rotation.set(1.15, 0, 0.3);
    daggerGroup.add(
      new THREE.Mesh(krisGeo, bladeMat),
      new THREE.Mesh(krisGuardGeo, trimMat),
    );
    visualGroup.add(daggerGroup);
    swayParts.push({
      obj: daggerGroup,
      axis: 'x',
      amp: 0.09,
      speed: 2.5,
      base: 1.15,
      phase: 0.5,
    });
    disposables.push(krisGeo, krisGuardGeo);

    // Floating Open Arcane Grimoire + Halo
    const tomeGroup = new THREE.Group();
    tomeGroup.position.set(0.58, 1.22, 0.24);
    const pageGeo = new THREE.BoxGeometry(0.18, 0.3, 0.025);
    const pageL = new THREE.Mesh(pageGeo, maskMat);
    pageL.position.x = -0.08;
    pageL.rotation.y = 0.42;
    const pageR = new THREE.Mesh(pageGeo, maskMat);
    pageR.position.x = 0.08;
    pageR.rotation.y = -0.42;
    const haloGeo = new THREE.TorusGeometry(0.24, 0.016, 8, 28);
    const halo = new THREE.Mesh(haloGeo, runeGlowMat);
    tomeGroup.add(pageL, pageR, halo);
    visualGroup.add(tomeGroup);
    floatingParts.push(tomeGroup);
    disposables.push(pageGeo, haloGeo);
  } else if (archetype === 'automaton' || archetype === 'sentinel') {
    const isElite = archetype === 'sentinel';
    const scale = isElite ? 1.24 : 1.0;
    radius = 1.02 * scale;
    height = 2.15 * scale;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0x1a2234 : 0x334155,
      roughness: 0.58,
      metalness: 0.42,
      bumpMap: getArmorBumpTex(),
      bumpScale: 0.018,
    });
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4a44a,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.35,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0xfb7185 : 0x38bdf8,
      emissive: isElite ? 0xe11d48 : 0x0284c7,
      emissiveIntensity: 2.0,
      roughness: 0.14,
    });
    disposables.push(stoneMat, brassMat, coreMat);

    // Articulated Heavy Pillar Legs + Brass Knees
    const legGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.14 * scale, 0.0),
        new THREE.Vector2(0.16 * scale, 0.08 * scale),
        new THREE.Vector2(0.12 * scale, 0.32 * scale),
        new THREE.Vector2(0.15 * scale, 0.58 * scale),
      ],
      16,
    );
    const kneeGeo = new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.22 * scale, 16);
    disposables.push(legGeo, kneeGeo);
    [-0.27 * scale, 0.27 * scale].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, stoneMat);
      leg.position.set(lx, 0, 0);
      leg.castShadow = true;
      const knee = new THREE.Mesh(kneeGeo, brassMat);
      knee.rotation.z = Math.PI / 2;
      knee.position.set(lx, 0.34 * scale, 0.04 * scale);
      visualGroup.add(leg, knee);
    });

    // Beveled Octagonal Monolith Torso
    const chestShape = new THREE.Shape();
    const cw = 0.42 * scale;
    const ch = 0.46 * scale;
    chestShape.moveTo(-cw * 0.65, -ch);
    chestShape.lineTo(cw * 0.65, -ch);
    chestShape.lineTo(cw, -ch * 0.35);
    chestShape.lineTo(cw * 0.95, ch * 0.75);
    chestShape.lineTo(cw * 0.55, ch);
    chestShape.lineTo(-cw * 0.55, ch);
    chestShape.lineTo(-cw * 0.95, ch * 0.75);
    chestShape.lineTo(-cw, -ch * 0.35);
    chestShape.closePath();

    const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
      depth: 0.46 * scale,
      bevelEnabled: true,
      bevelThickness: 0.06 * scale,
      bevelSize: 0.05 * scale,
      bevelSegments: 2,
    });
    const chest = new THREE.Mesh(chestGeo, stoneMat);
    chest.position.set(0, 1.04 * scale, -0.23 * scale);
    chest.castShadow = true;
    visualGroup.add(chest);
    disposables.push(chestGeo);

    // Shoulder Bastions + Heavy Gauntlets
    const pauldronGeo = new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 0.36 * scale, 16);
    const armGeo = new THREE.CylinderGeometry(0.1 * scale, 0.13 * scale, 0.58 * scale, 14);
    disposables.push(pauldronGeo, armGeo);
    [-0.56 * scale, 0.56 * scale].forEach((ax, i) => {
      const shoulder = new THREE.Mesh(pauldronGeo, brassMat);
      shoulder.position.set(ax, 1.32 * scale, 0);
      shoulder.rotation.z = i === 0 ? 0.35 : -0.35;
      shoulder.castShadow = true;

      const arm = new THREE.Mesh(armGeo, stoneMat);
      arm.position.set(ax * 1.08, 0.92 * scale, 0.1 * scale);
      arm.rotation.x = -0.25;
      arm.castShadow = true;
      visualGroup.add(shoulder, arm);
    });

    // Gyroscopic Chest Reactor Core
    const reactorGroup = new THREE.Group();
    reactorGroup.position.set(0, 1.06 * scale, 0.3 * scale);
    const coreGeo = new THREE.IcosahedronGeometry(0.16 * scale, 0);
    const gimbalGeo = new THREE.TorusGeometry(0.24 * scale, 0.022 * scale, 10, 28);
    const core = new THREE.Mesh(coreGeo, coreMat);
    const gimbal1 = new THREE.Mesh(gimbalGeo, brassMat);
    const gimbal2 = new THREE.Mesh(gimbalGeo, brassMat);
    gimbal2.rotation.x = Math.PI / 2;
    reactorGroup.add(core, gimbal1, gimbal2);
    visualGroup.add(reactorGroup);
    floatingParts.push(reactorGroup);
    disposables.push(coreGeo, gimbalGeo);

    // Sculpted Crested Golem Helm
    const headGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.21 * scale, 0),
        new THREE.Vector2(0.24 * scale, 0.14 * scale),
        new THREE.Vector2(0.2 * scale, 0.3 * scale),
        new THREE.Vector2(0.08 * scale, 0.38 * scale),
        new THREE.Vector2(0, 0.4 * scale),
      ],
      20,
    );
    const head = new THREE.Mesh(headGeo, brassMat);
    head.position.y = 1.54 * scale;
    head.castShadow = true;
    const eyeSlitGeo = new THREE.BoxGeometry(0.26 * scale, 0.055 * scale, 0.1 * scale);
    const eyeSlit = new THREE.Mesh(eyeSlitGeo, coreMat);
    eyeSlit.position.set(0, 1.7 * scale, 0.2 * scale);
    visualGroup.add(head, eyeSlit);
    disposables.push(headGeo, eyeSlitGeo);

    // Orbiting Runic Shield Wards (on a single center pivot so they orbit the body!)
    const wardPivot = new THREE.Group();
    wardPivot.position.set(0, 1.05 * scale, 0);
    const wardShape = new THREE.Shape();
    wardShape.moveTo(0, 0.32 * scale);
    wardShape.lineTo(0.18 * scale, 0.08 * scale);
    wardShape.lineTo(0, -0.34 * scale);
    wardShape.lineTo(-0.18 * scale, 0.08 * scale);
    wardShape.closePath();
    const wardGeo = new THREE.ExtrudeGeometry(wardShape, {
      depth: 0.05 * scale,
      bevelEnabled: true,
      bevelThickness: 0.015 * scale,
      bevelSize: 0.015 * scale,
      bevelSegments: 2,
    });
    const wardCoreGeo = new THREE.OctahedronGeometry(0.07 * scale, 0);
    [-0.92 * scale, 0.92 * scale].forEach((wx, idx) => {
      const ward = new THREE.Mesh(wardGeo, brassMat);
      ward.position.set(wx, 0, 0);
      ward.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
      ward.castShadow = true;
      const wCore = new THREE.Mesh(wardCoreGeo, coreMat);
      wCore.position.z = 0.07 * scale;
      ward.add(wCore);
      wardPivot.add(ward);
    });
    visualGroup.add(wardPivot);
    floatingParts.push(wardPivot);
    disposables.push(wardGeo, wardCoreGeo);
  } else {
    // dragon_warden (Boss — 尖塔の炎竜・イグニス)
    radius = 1.5;
    height = 2.75;

    const dragonScaleTex = getDragonScaleTex();
    const scaleMat = new THREE.MeshPhysicalMaterial({
      color: 0x292124,
      map: dragonScaleTex,
      roughness: 0.48,
      metalness: 0.38,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      metalness: 0.55,
      roughness: 0.35,
    });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff6b2c,
      emissive: 0xea580c,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    const hornMat = new THREE.MeshPhysicalMaterial({
      color: 0xd99b38,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.4,
    });
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: 0x450a0a,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.4,
      roughness: 0.55,
      metalness: 0.1,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xf97316),
      side: THREE.DoubleSide,
    });
    disposables.push(scaleMat, bellyMat, magmaMat, hornMat, membraneMat);

    // Sculpted Muscular Wyrm Torso + Bronze Ventral Plates
    const bodyGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.14),
        new THREE.Vector2(0.64, 0.24),
        new THREE.Vector2(0.76, 0.62),
        new THREE.Vector2(0.66, 1.12),
        new THREE.Vector2(0.46, 1.46),
        new THREE.Vector2(0.28, 1.62),
      ],
      24,
    );
    const body = new THREE.Mesh(bodyGeo, scaleMat);
    body.scale.set(1.05, 1.0, 0.88);
    body.castShadow = true;
    visualGroup.add(body);
    disposables.push(bodyGeo);

    // Grounded Clawed Feet
    const footGeo = new THREE.CapsuleGeometry(0.18, 0.26, 6, 12);
    const clawGeo = new THREE.ConeGeometry(0.05, 0.22, 8);
    disposables.push(footGeo, clawGeo);
    [-0.44, 0.44].forEach((fx) => {
      const foot = new THREE.Mesh(footGeo, scaleMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(fx, 0.14, 0.14);
      foot.castShadow = true;
      visualGroup.add(foot);
      [-0.1, 0, 0.1].forEach((cx) => {
        const claw = new THREE.Mesh(clawGeo, hornMat);
        claw.position.set(fx + cx, 0.08, 0.42);
        claw.rotation.x = Math.PI / 2;
        visualGroup.add(claw);
      });
    });

    // Armored Ventral Belly Rib Bands
    const bellyRingGeo = new THREE.TorusGeometry(0.56, 0.065, 8, 20, Math.PI * 0.72);
    disposables.push(bellyRingGeo);
    [0.52, 0.78, 1.04].forEach((by, i) => {
      const rib = new THREE.Mesh(bellyRingGeo, bellyMat);
      rib.position.set(0, by, 0.08);
      rib.rotation.set(Math.PI / 2, 0, -Math.PI * 0.86);
      rib.scale.setScalar(1.05 - i * 0.08);
      visualGroup.add(rib);
    });

    // Magma Heart Core
    const chestCoreGeo = new THREE.IcosahedronGeometry(0.26, 0);
    const chestCore = new THREE.Mesh(chestCoreGeo, magmaMat);
    chestCore.position.set(0, 1.02, 0.56);
    visualGroup.add(chestCore);
    floatingParts.push(chestCore);
    disposables.push(chestCoreGeo);

    // Curved S-Neck + Fierce Sculpted Dragon Head + Curved Horns
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.38, 0.05),
      new THREE.Vector3(0, 1.66, 0.18),
      new THREE.Vector3(0, 1.92, 0.12),
    ]);
    const neckGeo = new THREE.TubeGeometry(neckCurve, 14, 0.25, 16, false);
    const neck = new THREE.Mesh(neckGeo, scaleMat);
    neck.castShadow = true;
    visualGroup.add(neck);
    disposables.push(neckGeo);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.98, 0.22);

    const snoutShape = new THREE.Shape();
    snoutShape.moveTo(-0.26, -0.14);
    snoutShape.lineTo(0.26, -0.14);
    snoutShape.lineTo(0.18, 0.22);
    snoutShape.lineTo(0, 0.3);
    snoutShape.lineTo(-0.18, 0.22);
    snoutShape.closePath();
    const snoutGeo = new THREE.ExtrudeGeometry(snoutShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    const snout = new THREE.Mesh(snoutGeo, scaleMat);
    snout.position.set(0, 0, -0.12);
    snout.rotation.x = 0.15;
    snout.castShadow = true;
    headGroup.add(snout);
    disposables.push(snoutGeo);

    // Fierce Molten Eyes + Fang Spikes
    const eyeGeo = new THREE.SphereGeometry(0.065, 10, 8);
    disposables.push(eyeGeo);
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, magmaMat);
      eye.position.set(ex, 0.11, 0.38);
      eye.scale.set(1.2, 0.75, 1.0);
      headGroup.add(eye);
    });

    // Curved Sweeping Dragon Horns
    [-1, 1].forEach((dir) => {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.18, 0.2, -0.02),
        new THREE.Vector3(dir * 0.42, 0.42, -0.26),
        new THREE.Vector3(dir * 0.38, 0.74, -0.18),
      ]);
      const hornGeo = new THREE.TubeGeometry(hornCurve, 16, 0.065, 10, false);
      const tipGeo = new THREE.ConeGeometry(0.065, 0.2, 10);
      const horn = new THREE.Mesh(hornGeo, hornMat);
      const tip = new THREE.Mesh(tipGeo, hornMat);
      tip.position.set(dir * 0.37, 0.82, -0.15);
      tip.rotation.set(0.25, 0, -dir * 0.12);
      headGroup.add(horn, tip);
      disposables.push(hornGeo, tipGeo);
    });
    visualGroup.add(headGroup);

    // Articulated Sweeping Dragon Wings (Flap via swayParts — NO negative scale or spinning!)
    [-1, 1].forEach((dir) => {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.quadraticCurveTo(dir * 0.75, 0.65, dir * 1.55, 0.55);
      wingShape.quadraticCurveTo(dir * 1.25, 0.05, dir * 1.38, -0.45);
      wingShape.quadraticCurveTo(dir * 0.92, -0.2, dir * 0.78, -0.58);
      wingShape.quadraticCurveTo(dir * 0.42, -0.25, dir * 0.05, -0.55);
      wingShape.closePath();

      const wingMemGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.025,
        bevelEnabled: false,
      });
      const sparCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.02),
        new THREE.Vector3(dir * 0.68, 0.52, 0.03),
        new THREE.Vector3(dir * 1.52, 0.54, 0.02),
      ]);
      const sparGeo = new THREE.TubeGeometry(sparCurve, 14, 0.055, 8, false);
      disposables.push(wingMemGeo, sparGeo);

      const wingPivot = new THREE.Group();
      wingPivot.position.set(dir * 0.42, 1.48, -0.34);
      wingPivot.rotation.set(0.18, dir * -0.42, dir * 0.08);

      const mem = new THREE.Mesh(wingMemGeo, membraneMat);
      mem.castShadow = true;
      const spar = new THREE.Mesh(sparGeo, scaleMat);
      spar.castShadow = true;

      wingPivot.add(mem, spar);
      visualGroup.add(wingPivot);
      swayParts.push({
        obj: wingPivot,
        axis: 'y',
        amp: 0.16,
        speed: 2.3,
        base: dir * -0.42,
        phase: 0,
      });
    });

    // Sweeping Armored Wyrm Tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, -0.45),
      new THREE.Vector3(0.35, 0.24, -1.1),
      new THREE.Vector3(-0.2, 0.32, -1.65),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.14, 10, false);
    const tailTipGeo = new THREE.ConeGeometry(0.12, 0.38, 6);
    const tailGroup = new THREE.Group();
    const tail = new THREE.Mesh(tailGeo, scaleMat);
    const tailTip = new THREE.Mesh(tailTipGeo, hornMat);
    tailTip.position.set(-0.24, 0.34, -1.78);
    tailTip.rotation.x = -Math.PI / 2;
    tailGroup.add(tail, tailTip);
    visualGroup.add(tailGroup);
    swayParts.push({
      obj: tailGroup,
      axis: 'y',
      amp: 0.1,
      speed: 1.9,
      base: 0,
      phase: 0.7,
    });
    disposables.push(tailGeo, tailTipGeo);

    // Floating Magma Crown Halo
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 2.66;
    const crownGeo = new THREE.TorusGeometry(0.38, 0.042, 10, 32);
    const crown = new THREE.Mesh(crownGeo, magmaMat);
    crown.rotation.x = Math.PI / 2;
    crownGroup.add(crown);
    const haloSpikeGeo = new THREE.ConeGeometry(0.05, 0.18, 6);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(haloSpikeGeo, hornMat);
      sp.position.set(Math.cos(a) * 0.38, 0.08, Math.sin(a) * 0.38);
      crownGroup.add(sp);
    }
    visualGroup.add(crownGroup);
    floatingParts.push(crownGroup);
    disposables.push(crownGeo, haloSpikeGeo);
  }

  const shieldDome = buildShieldDome(root, radius, height, disposables);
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
    swayParts,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
