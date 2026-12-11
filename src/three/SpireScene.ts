import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EnemyInstance, GamePhase } from '../game/types';
import { ArenaRefs, buildSpireArena } from './arenaBuilder';
import { ActorRig, createEnemyModel, createHeroModel } from './characterModels';

// Module-scope reusable math helpers (zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _velDir = new THREE.Vector3();
const _fallbackPos = new THREE.Vector3(2.2, 0, 0.2);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _curvePoints: THREE.Vector3[] = Array.from({ length: 24 }, () => new THREE.Vector3());

export interface ScreenAnchor {
  x: number;
  y: number;
  headY: number;
}

export interface SceneAnchorsSnapshot {
  player: ScreenAnchor;
  enemies: Record<string, ScreenAnchor>;
}

interface BurstParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface ActiveAnim {
  uid: string;
  timer: number;
  duration: number;
  dirX: number;
  dirZ: number;
  type: 'lunge' | 'hit';
}

interface ProjectileAnim {
  active: boolean;
  t: number;
  start: THREE.Vector3;
  ctrl: THREE.Vector3;
  end: THREE.Vector3;
  mesh: THREE.Mesh;
}

export interface SpireSceneCallbacks {
  onHoverEnemy: (uid: string | null) => void;
  onClickEnemy: (uid: string) => void;
  onAnchorsUpdate: (anchors: SceneAnchorsSnapshot) => void;
  onContextLost?: (lost: boolean) => void;
}

export class SpireSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private arena: ArenaRefs;
  private hero: ActorRig;
  private enemyRigs = new Map<string, { rig: ActorRig; basePos: THREE.Vector3 }>();
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Lights
  private brazierLightL: THREE.PointLight;
  private brazierLightR: THREE.PointLight;
  private campfireLight: THREE.PointLight;
  private impactLight: THREE.PointLight;

  // Camera & Parallax
  private camPosTarget = new THREE.Vector3(0, 4.4, 9.4);
  private camLookTarget = new THREE.Vector3(0, 1.15, -0.4);
  private camLookCurrent = new THREE.Vector3(0, 1.15, -0.4);
  private pointerNdc = new THREE.Vector2(0, 0);
  private shakeIntensity = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private lastRaycastMs = 0;
  private hoveredEnemyUid: string | null = null;
  private targetingMode: 'none' | 'single' | 'all' | 'self' = 'none';
  private selectedTargetUid: string | null = null;

  // Targeting arc line
  private targetArcLine: THREE.Line;
  private targetArcMat: THREE.LineBasicMaterial;

  // High-poly 3D combat VFX pools & card projectile
  private burstMesh: THREE.InstancedMesh;
  private burstParticles: BurstParticle[] = [];
  private slashPool: {
    group: THREE.Group;
    outerMat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    baseScale: number;
    spinDir: number;
    active: boolean;
  }[] = [];
  private shockwavePool: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    active: boolean;
    maxScale: number;
  }[] = [];
  private pillarPool: {
    group: THREE.Group;
    outerMat: THREE.MeshBasicMaterial;
    innerMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    maxScaleY: number;
    active: boolean;
  }[] = [];
  private burstSpherePool: {
    group: THREE.Group;
    solidMat: THREE.MeshBasicMaterial;
    wireMat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    maxScale: number;
    active: boolean;
  }[] = [];
  private slashGeos: THREE.BufferGeometry[] = [];
  private pillarGeos: THREE.BufferGeometry[] = [];
  private burstSphereGeo!: THREE.BufferGeometry;
  private projectile: ProjectileAnim;

  // Animations & Options
  private anims: ActiveAnim[] = [];
  private phase: GamePhase = 'TITLE';
  private heroHasBlock = false;
  private screenShakeEnabled = true;
  private animSpeedMult = 1;
  private callbacks: SpireSceneCallbacks;

  constructor(container: HTMLElement, callbacks: SpireSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0f19);
    this.scene.fog = new THREE.FogExp2(0x0b0f19, 0.036);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    this.camera.position.copy(this.camPosTarget);
    this.camera.lookAt(this.camLookCurrent);

    // Studio Environment Reflection (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    pmremGenerator.dispose();

    // Balanced 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x7aa2f7, 0x1e1b2e, 0.72);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.0);
    keyLight.position.set(5.5, 9.5, 5.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.1);
    rimLight.position.set(-5, 5.5, -7);
    this.scene.add(rimLight);

    this.brazierLightL = new THREE.PointLight(0xff7b24, 3.2, 12, 1.6);
    this.brazierLightL.position.set(-4.8, 2.1, -3.6);
    this.scene.add(this.brazierLightL);

    this.brazierLightR = new THREE.PointLight(0xff7b24, 3.2, 12, 1.6);
    this.brazierLightR.position.set(4.8, 2.1, -3.6);
    this.scene.add(this.brazierLightR);

    this.campfireLight = new THREE.PointLight(0xff8c3a, 0, 10, 1.5);
    this.campfireLight.position.set(0.3, 1.1, -0.3);
    this.scene.add(this.campfireLight);

    this.impactLight = new THREE.PointLight(0xf59e0b, 0, 14, 1.6);
    this.impactLight.position.set(0, 2.2, 0);
    this.scene.add(this.impactLight);

    // Arena & Hero
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.arena = buildSpireArena(maxAniso);
    this.scene.add(this.arena.group);

    this.hero = createHeroModel();
    this.hero.root.position.set(-2.9, 0, 0.6);
    this.hero.root.rotation.y = 0.58;
    this.scene.add(this.hero.root);

    // Raycaster only tests layer 1 (enemy hitBoxes)
    this.raycaster.layers.set(1);

    // Targeting Bezier Arc
    const arcGeo = new THREE.BufferGeometry().setFromPoints(_curvePoints);
    this.targetArcMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
    });
    this.targetArcLine = new THREE.Line(arcGeo, this.targetArcMat);
    this.targetArcLine.visible = false;
    this.targetArcLine.frustumCulled = false;
    this.scene.add(this.targetArcLine);

    // Kinetic 3D Spark Shards (InstancedMesh - 140 elongated cones oriented by velocity)
    const pCount = 140;
    const pGeo = new THREE.ConeGeometry(0.055, 0.44, 8);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.burstMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
    this.burstMesh.frustumCulled = false;
    this.scene.add(this.burstMesh);
    for (let i = 0; i < pCount; i += 1) {
      this.burstParticles.push({
        active: false,
        pos: new THREE.Vector3(0, -20, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.55,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.burstMesh.setMatrixAt(i, _mat4);
      this.burstMesh.setColorAt(i, this.burstParticles[i].color);
    }
    this.burstMesh.instanceMatrix.needsUpdate = true;
    if (this.burstMesh.instanceColor) this.burstMesh.instanceColor.needsUpdate = true;

    // High-Poly Sculpted Dual-Layer 3D Crescent Slash Pool (10 slots for twin heavy slashes & AoE)
    const slashOuterGeo = new THREE.TorusGeometry(1.42, 0.13, 14, 48, Math.PI * 1.28);
    const slashCoreGeo = new THREE.TorusGeometry(1.42, 0.048, 12, 48, Math.PI * 1.18);
    this.slashGeos.push(slashOuterGeo, slashCoreGeo);
    for (let i = 0; i < 10; i += 1) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const group = new THREE.Group();
      const outerMesh = new THREE.Mesh(slashOuterGeo, outerMat);
      const coreMesh = new THREE.Mesh(slashCoreGeo, coreMat);
      coreMesh.position.z = 0.02;
      group.add(outerMesh, coreMesh);
      group.visible = false;
      this.scene.add(group);
      this.slashPool.push({
        group,
        outerMat,
        coreMat,
        life: 0,
        maxLife: 0.32,
        baseScale: 1,
        spinDir: 1,
        active: false,
      });
    }

    // 48-Segment Expanding Ground Shockwave Pool (10 slots for double concentric rings)
    const waveGeo = new THREE.RingGeometry(0.48, 0.84, 48);
    for (let i = 0; i < 10; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwavePool.push({ mesh, mat, life: 0, maxLife: 0.42, active: false, maxScale: 2.5 });
    }

    // Spiraling 3D Energy Vortex Pillars Pool (heavy strikes, skills, powers)
    const pillarOuterGeo = new THREE.CylinderGeometry(0.22, 1.18, 5.2, 32, 1, true);
    pillarOuterGeo.translate(0, 2.6, 0);
    const pillarInnerGeo = new THREE.CylinderGeometry(0.06, 0.48, 5.6, 24, 1, true);
    pillarInnerGeo.translate(0, 2.8, 0);
    this.pillarGeos.push(pillarOuterGeo, pillarInnerGeo);
    for (let i = 0; i < 6; i += 1) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const group = new THREE.Group();
      group.add(new THREE.Mesh(pillarOuterGeo, outerMat), new THREE.Mesh(pillarInnerGeo, innerMat));
      group.visible = false;
      this.scene.add(group);
      this.pillarPool.push({
        group,
        outerMat,
        innerMat,
        life: 0,
        maxLife: 0.48,
        maxScaleY: 1.15,
        active: false,
      });
    }

    // High-Poly Geodesic Impact Burst Sphere Pool (shield deflections & heavy bursts)
    this.burstSphereGeo = new THREE.IcosahedronGeometry(1.0, 2);
    for (let i = 0; i < 6; i += 1) {
      const solidMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const group = new THREE.Group();
      const wireMesh = new THREE.Mesh(this.burstSphereGeo, wireMat);
      wireMesh.scale.setScalar(1.04);
      group.add(new THREE.Mesh(this.burstSphereGeo, solidMat), wireMesh);
      group.visible = false;
      this.scene.add(group);
      this.burstSpherePool.push({
        group,
        solidMat,
        wireMat,
        life: 0,
        maxLife: 0.36,
        maxScale: 1.9,
        active: false,
      });
    }

    // 3D Flying Card Projectile
    const cardProjGeo = new THREE.BoxGeometry(0.55, 0.04, 0.78);
    const cardProjMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const cardProjMesh = new THREE.Mesh(cardProjGeo, cardProjMat);
    cardProjMesh.visible = false;
    this.scene.add(cardProjMesh);
    this.projectile = {
      active: false,
      t: 0,
      start: new THREE.Vector3(),
      ctrl: new THREE.Vector3(),
      end: new THREE.Vector3(),
      mesh: cardProjMesh,
    };

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const now = performance.now();
    if (now - this.lastRaycastMs < 40) return;
    this.lastRaycastMs = now;

    if (this.enemyRigs.size === 0) {
      if (this.hoveredEnemyUid !== null) {
        this.hoveredEnemyUid = null;
        this.callbacks.onHoverEnemy(null);
      }
      return;
    }

    const hitBoxes: THREE.Object3D[] = [];
    this.enemyRigs.forEach(({ rig }) => hitBoxes.push(rig.hitBox));
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const intersects = this.raycaster.intersectObjects(hitBoxes, false);

    let nextHover: string | null = null;
    if (intersects.length > 0) {
      nextHover = (intersects[0].object.userData.enemyUid as string) || null;
    }

    if (nextHover !== this.hoveredEnemyUid) {
      this.hoveredEnemyUid = nextHover;
      this.callbacks.onHoverEnemy(nextHover);
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'default';
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const hitBoxes: THREE.Object3D[] = [];
    this.enemyRigs.forEach(({ rig }) => hitBoxes.push(rig.hitBox));
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const intersects = this.raycaster.intersectObjects(hitBoxes, false);
    if (intersects.length > 0) {
      const uid = intersects[0].object.userData.enemyUid as string | undefined;
      if (uid) {
        this.callbacks.onClickEnemy(uid);
      }
    }
  };

  public syncState(params: {
    phase: GamePhase;
    enemies: EnemyInstance[];
    playerBlock: number;
    targetingMode: 'none' | 'single' | 'all' | 'self';
    selectedTargetUid: string | null;
    screenShake?: boolean;
    fastMode?: boolean;
  }) {
    this.phase = params.phase;
    this.heroHasBlock = params.playerBlock > 0;
    this.targetingMode = params.targetingMode;
    this.selectedTargetUid = params.selectedTargetUid;
    if (params.screenShake !== undefined) this.screenShakeEnabled = params.screenShake;
    if (params.fastMode !== undefined) this.animSpeedMult = params.fastMode ? 1.65 : 1.0;

    if (this.hero.shieldDome) {
      this.hero.shieldDome.visible = this.heroHasBlock && params.phase === 'COMBAT';
    }

    // Update camera presets & arena props by phase
    this.arena.campfireGroup.visible = params.phase === 'REST';
    this.arena.shrineGroup.visible = params.phase === 'MERCHANT';

    if (params.phase === 'TITLE') {
      this.camPosTarget.set(0.5, 4.9, 10.6);
      this.camLookTarget.set(0, 1.35, -1.0);
    } else if (params.phase === 'REST') {
      this.camPosTarget.set(-0.8, 3.3, 6.4);
      this.camLookTarget.set(-0.6, 0.75, 0.1);
    } else if (params.phase === 'MERCHANT') {
      this.camPosTarget.set(1.2, 3.5, 6.8);
      this.camLookTarget.set(0.3, 0.85, -0.2);
    } else {
      // COMBAT / MAP / REWARD: frame arena in upper portion so hand cards never occlude characters or HP bars
      this.camPosTarget.set(0, 4.75, 9.8);
      this.camLookTarget.set(0, 0.25, -0.25);
    }

    // Sync enemy rigs
    const activeIds = new Set(params.enemies.filter((e) => e.hp > 0).map((e) => e.uid));
    this.enemyRigs.forEach((entry, uid) => {
      if (!activeIds.has(uid)) {
        this.scene.remove(entry.rig.root);
        entry.rig.dispose();
        this.enemyRigs.delete(uid);
      }
    });

    const aliveEnemies = params.enemies.filter((e) => e.hp > 0);
    aliveEnemies.forEach((enemy, idx) => {
      const count = aliveEnemies.length;
      const spreadX = count === 1 ? 2.5 : count === 2 ? 1.5 + idx * 2.1 : 1.0 + idx * 1.65;
      const spreadZ = count === 1 ? 0.35 : idx === 0 ? 0.95 : -0.45 * idx;

      let entry = this.enemyRigs.get(enemy.uid);
      if (!entry) {
        const rig = createEnemyModel(enemy.archetype);
        rig.hitBox.userData.enemyUid = enemy.uid;
        rig.root.position.set(spreadX, 0, spreadZ);
        rig.root.rotation.y = -0.58;
        this.scene.add(rig.root);
        entry = { rig, basePos: new THREE.Vector3(spreadX, 0, spreadZ) };
        this.enemyRigs.set(enemy.uid, entry);
      } else {
        entry.basePos.set(spreadX, 0, spreadZ);
      }
      if (entry.rig.shieldDome) {
        entry.rig.shieldDome.visible = enemy.block > 0 && params.phase === 'COMBAT';
      }
    });
  }

  public triggerCombatEffect(opts: {
    attackerUid: string;
    targetUid: string | 'all' | 'self';
    colorHex: number;
    heavy?: boolean;
    cardProjectile?: boolean;
    slash?: boolean;
    shockwave?: boolean;
  }) {
    const isPlayer = opts.attackerUid === 'player';
    this.anims.push({
      uid: opts.attackerUid,
      timer: 0,
      duration: 0.26,
      dirX: isPlayer ? 1.05 : -1.05,
      dirZ: isPlayer ? -0.25 : 0.25,
      type: 'lunge',
    });

    if (this.screenShakeEnabled) {
      if (opts.heavy) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      } else {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.09);
      }
    }

    const targets: string[] = [];
    if (opts.targetUid === 'all') {
      this.enemyRigs.forEach((_, uid) => targets.push(uid));
    } else if (opts.targetUid === 'self') {
      targets.push('player');
    } else {
      targets.push(opts.targetUid);
    }

    targets.forEach((tUid, tIdx) => {
      if (tUid !== opts.attackerUid) {
        this.anims.push({
          uid: tUid,
          timer: 0,
          duration: opts.heavy ? 0.32 : 0.25,
          dirX: tUid === 'player' ? -0.58 : 0.58,
          dirZ: 0,
          type: 'hit',
        });
      }

      const pos = this.getActorPosition(tUid);
      if (tIdx === 0) {
        this.impactLight.position.set(pos.x, pos.y + 1.65, pos.z + 0.5);
        this.impactLight.color.setHex(opts.colorHex);
        this.impactLight.intensity = opts.heavy ? 24 : 15;
      }

      const isShieldOrSpell = !opts.slash || opts.colorHex === 0x38bdf8;
      this.spawnBurst(pos.x, pos.y + 1.15, pos.z, opts.colorHex, opts.heavy ? 36 : 22);

      if (opts.slash) {
        this.spawnSlash(pos.x, pos.y + 1.2, pos.z, opts.colorHex, opts.heavy, 1);
        if (opts.heavy) {
          this.spawnSlash(pos.x, pos.y + 1.25, pos.z, opts.colorHex, true, -1);
        }
      }

      if (opts.heavy || !opts.slash) {
        this.spawnPillar(pos.x, pos.z, opts.colorHex, opts.heavy ? 1.25 : 0.9);
      }

      if (opts.heavy || isShieldOrSpell) {
        this.spawnBurstSphere(
          pos.x,
          pos.y + 1.15,
          pos.z,
          opts.colorHex,
          opts.heavy ? 2.15 : 1.75,
        );
      }

      if (opts.shockwave !== false) {
        this.spawnShockwave(pos.x, pos.z, opts.colorHex, opts.heavy ? 3.8 : 2.6, 0.42);
        if (opts.heavy) {
          this.spawnShockwave(pos.x, pos.z, 0xffffff, 2.5, 0.28);
        }
      }
    });

    if (opts.cardProjectile && targets.length > 0) {
      const startPos = this.getActorPosition(opts.attackerUid);
      const endPos = this.getActorPosition(targets[0]);
      this.projectile.active = true;
      this.projectile.t = 0;
      this.projectile.start.set(startPos.x, 1.3, startPos.z + 0.5);
      this.projectile.end.set(endPos.x, 1.15, endPos.z);
      this.projectile.ctrl.set(
        (startPos.x + endPos.x) * 0.5,
        3.2,
        Math.max(startPos.z, endPos.z) + 0.8,
      );
      (this.projectile.mesh.material as THREE.MeshStandardMaterial).color.setHex(opts.colorHex);
      (this.projectile.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(opts.colorHex);
      this.projectile.mesh.visible = true;
    }
  }

  private spawnSlash(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    heavy?: boolean,
    spinDir = 1,
  ) {
    const slot = this.slashPool.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = heavy ? 0.36 : 0.26;
    slot.baseScale = heavy ? 1.28 : 0.92;
    slot.spinDir = spinDir;
    slot.group.position.set(x, y, z + 0.24);
    slot.group.rotation.set(
      (Math.random() - 0.5) * 0.75 + (spinDir < 0 ? 0.45 : -0.3),
      (Math.random() - 0.5) * 0.65,
      Math.random() * Math.PI * 2,
    );
    slot.group.scale.setScalar(slot.baseScale);
    slot.outerMat.color.setHex(colorHex);
    slot.outerMat.opacity = 0.95;
    slot.coreMat.color.setHex(0xffffff);
    slot.coreMat.opacity = 1;
    slot.group.visible = true;
  }

  private spawnShockwave(
    x: number,
    z: number,
    colorHex: number,
    maxScale: number,
    maxLife = 0.4,
  ) {
    const slot = this.shockwavePool.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.maxScale = maxScale;
    slot.mesh.position.set(x, 0.06, z);
    slot.mesh.scale.setScalar(0.45);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.95;
    slot.mesh.visible = true;
  }

  private spawnPillar(x: number, z: number, colorHex: number, maxScaleY: number) {
    const slot = this.pillarPool.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.48;
    slot.maxScaleY = maxScaleY;
    slot.group.position.set(x, 0.04, z);
    slot.group.rotation.y = Math.random() * Math.PI * 2;
    slot.group.scale.set(0.65, 0.3, 0.65);
    slot.outerMat.color.setHex(colorHex);
    slot.outerMat.opacity = 0.65;
    slot.innerMat.color.setHex(0xffffff);
    slot.innerMat.opacity = 0.85;
    slot.group.visible = true;
  }

  private spawnBurstSphere(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale: number,
  ) {
    const slot = this.burstSpherePool.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.36;
    slot.maxScale = maxScale;
    slot.group.position.set(x, y, z);
    slot.group.rotation.set(Math.random(), Math.random(), 0);
    slot.group.scale.setScalar(0.35);
    slot.solidMat.color.setHex(colorHex);
    slot.solidMat.opacity = 0.42;
    slot.wireMat.color.setHex(colorHex === 0x38bdf8 ? 0xe0f2fe : 0xffffff);
    slot.wireMat.opacity = 0.85;
    slot.group.visible = true;
  }

  private getActorPosition(uid: string): THREE.Vector3 {
    if (uid === 'player') return this.hero.root.position;
    const e = this.enemyRigs.get(uid);
    return e ? e.basePos : _fallbackPos;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.burstParticles.length && spawned < count; i += 1) {
      const p = this.burstParticles[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(x, y, z);
        const angle = Math.random() * Math.PI * 2;
        const radial = 2.4 + Math.random() * 4.8;
        p.vel.set(
          Math.cos(angle) * radial,
          1.8 + Math.random() * 4.8,
          Math.sin(angle) * radial,
        );
        p.life = 0;
        p.maxLife = 0.36 + Math.random() * 0.28;
        p.color.setHex(spawned % 4 === 0 ? 0xffffff : colorHex);
        this.burstMesh.setColorAt(i, p.color);
        spawned += 1;
      }
    }
    if (this.burstMesh.instanceColor) this.burstMesh.instanceColor.needsUpdate = true;
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smoothly damp camera + subtle pointer parallax
    const px = this.pointerNdc.x * 0.35;
    const py = this.pointerNdc.y * 0.18;
    _vec3A.set(this.camPosTarget.x + px, this.camPosTarget.y + py, this.camPosTarget.z);

    if (this.shakeIntensity > 0.002) {
      _vec3A.x += (Math.random() - 0.5) * this.shakeIntensity;
      _vec3A.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3A.x, 5.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3A.y, 5.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3A.z, 5.5, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, this.camLookTarget.x, 5.5, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, this.camLookTarget.y, 5.5, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, this.camLookTarget.z, 5.5, dt);
    this.camera.lookAt(this.camLookCurrent);

    // Flicker brazier lights, flames & damp combat impact light
    const flicker = Math.sin(elapsed * 11) * 0.25 + Math.cos(elapsed * 17) * 0.18;
    this.brazierLightL.intensity = 3.1 + flicker;
    this.brazierLightR.intensity = 3.1 - flicker;
    this.campfireLight.intensity = THREE.MathUtils.damp(
      this.campfireLight.intensity,
      this.phase === 'REST' ? 4.4 + flicker : 0,
      6,
      dt,
    );
    if (this.impactLight.intensity > 0.05) {
      this.impactLight.intensity = THREE.MathUtils.damp(this.impactLight.intensity, 0, 11, dt);
    } else {
      this.impactLight.intensity = 0;
    }

    this.arena.brazierFlames.forEach((flame, idx) => {
      const s = 1 + Math.sin(elapsed * 9 + idx * 1.7) * 0.12;
      flame.scale.set(1, s, 1);
    });

    // Update rising ember InstancedMesh
    for (let i = 0; i < this.arena.emberData.length; i += 1) {
      const e = this.arena.emberData[i];
      e.y += e.speed * dt;
      if (e.y > 4.2) e.y = 1.45;
      const ex = e.x + Math.sin(elapsed * 2 + e.phase) * 0.14;
      const ez = e.z + Math.cos(elapsed * 1.7 + e.phase) * 0.14;
      const fade = 1 - (e.y - 1.45) / 2.8;
      _vec3B.set(ex, e.y, ez);
      _scale.setScalar(Math.max(0.1, fade));
      _quat.identity();
      _mat4.compose(_vec3B, _quat, _scale);
      this.arena.emberMesh.setMatrixAt(i, _mat4);
    }
    this.arena.emberMesh.instanceMatrix.needsUpdate = true;

    // Hero idle breathing & shield dome rotation
    this.hero.visualGroup.position.y = Math.sin(elapsed * 2.2) * 0.04;
    if (this.hero.shieldDome && this.hero.shieldDome.visible) {
      this.hero.shieldDome.rotation.y += dt * 0.6;
      const domePulse = 1 + Math.sin(elapsed * 3.5) * 0.03;
      this.hero.shieldDome.scale.setScalar(domePulse);
    }
    const heroRingMat = this.hero.ringMesh.material as THREE.MeshBasicMaterial;
    heroRingMat.opacity = THREE.MathUtils.damp(
      heroRingMat.opacity,
      this.targetingMode === 'self' ? 0.85 : 0.18,
      10,
      dt,
    );

    // Enemies idle bobbing, floating parts, and target ring highlights
    let idx = 0;
    this.enemyRigs.forEach((entry, uid) => {
      entry.rig.root.position.x = THREE.MathUtils.damp(
        entry.rig.root.position.x,
        entry.basePos.x,
        7,
        dt,
      );
      entry.rig.root.position.z = THREE.MathUtils.damp(
        entry.rig.root.position.z,
        entry.basePos.z,
        7,
        dt,
      );
      entry.rig.visualGroup.position.y = Math.sin(elapsed * 2.4 + idx * 1.3) * 0.05;
      entry.rig.floatingParts.forEach((fp, fIdx) => {
        fp.rotation.y += dt * (0.9 + fIdx * 0.2);
      });

      if (entry.rig.shieldDome && entry.rig.shieldDome.visible) {
        entry.rig.shieldDome.rotation.y -= dt * 0.7;
      }

      const isTargeted =
        this.targetingMode === 'all' ||
        (this.targetingMode === 'single' &&
          (this.hoveredEnemyUid === uid || this.selectedTargetUid === uid));
      const ringMat = entry.rig.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.damp(
        ringMat.opacity,
        isTargeted ? 0.92 : this.hoveredEnemyUid === uid ? 0.55 : 0.16,
        12,
        dt,
      );
      idx += 1;
    });

    // Process lunge / hit recoil & squash-stretch animations
    this.hero.visualGroup.position.x = 0;
    this.hero.visualGroup.position.z = 0;
    this.hero.visualGroup.scale.set(1, 1, 1);
    this.enemyRigs.forEach(({ rig }) => {
      rig.visualGroup.position.x = 0;
      rig.visualGroup.position.z = 0;
      rig.visualGroup.scale.set(1, 1, 1);
    });

    const animDt = dt * this.animSpeedMult;
    for (let i = this.anims.length - 1; i >= 0; i -= 1) {
      const a = this.anims[i];
      a.timer += animDt;
      const p = Math.min(1, a.timer / a.duration);
      const wave = Math.sin(p * Math.PI);
      const offset = a.type === 'lunge' ? wave * 1.05 : wave * 0.46;
      const targetVisual =
        a.uid === 'player'
          ? this.hero.visualGroup
          : this.enemyRigs.get(a.uid)?.rig.visualGroup;
      if (targetVisual) {
        targetVisual.position.x += a.dirX * offset;
        targetVisual.position.z += a.dirZ * offset;
        if (a.type === 'hit') {
          targetVisual.scale.set(1 + wave * 0.15, 1 - wave * 0.12, 1 + wave * 0.15);
        } else {
          targetVisual.scale.set(1 + wave * 0.08, 1 + wave * 0.06, 1 + wave * 0.08);
        }
      }
      if (p >= 1) this.anims.splice(i, 1);
    }

    // Update high-poly dual-layer 3D crescent slash ribbons
    for (let i = 0; i < this.slashPool.length; i += 1) {
      const s = this.slashPool[i];
      if (!s.active) continue;
      s.life += animDt;
      const p = Math.min(1, s.life / s.maxLife);
      const easeOut = 1 - Math.pow(1 - p, 3);
      s.group.rotation.z += animDt * 14 * s.spinDir;
      s.group.scale.setScalar(s.baseScale * (0.85 + easeOut * 0.95));
      const fade = 1 - p * p;
      s.outerMat.opacity = fade * 0.95;
      s.coreMat.opacity = fade;
      if (p >= 1) {
        s.active = false;
        s.group.visible = false;
      }
    }

    // Update 48-segment expanding ground shockwaves
    for (let i = 0; i < this.shockwavePool.length; i += 1) {
      const w = this.shockwavePool[i];
      if (!w.active) continue;
      w.life += animDt;
      const p = Math.min(1, w.life / w.maxLife);
      const easeOut = 1 - Math.pow(1 - p, 2);
      const scale = 0.45 + easeOut * w.maxScale;
      w.mesh.scale.setScalar(scale);
      w.mat.opacity = (1 - p) * 0.9;
      if (p >= 1) {
        w.active = false;
        w.mesh.visible = false;
      }
    }

    // Update spiraling 3D energy vortex pillars
    for (let i = 0; i < this.pillarPool.length; i += 1) {
      const pil = this.pillarPool[i];
      if (!pil.active) continue;
      pil.life += animDt;
      const p = Math.min(1, pil.life / pil.maxLife);
      const easeOut = 1 - Math.pow(1 - p, 3);
      pil.group.rotation.y += animDt * 12;
      const xzScale = 0.65 + easeOut * 0.75;
      const yScale = 0.35 + easeOut * pil.maxScaleY;
      pil.group.scale.set(xzScale, yScale, xzScale);
      const fade = Math.sin(Math.min(1, p * 1.15) * Math.PI);
      pil.outerMat.opacity = fade * 0.55;
      pil.innerMat.opacity = fade * 0.85;
      if (p >= 1) {
        pil.active = false;
        pil.group.visible = false;
      }
    }

    // Update geodesic impact burst spheres
    for (let i = 0; i < this.burstSpherePool.length; i += 1) {
      const bs = this.burstSpherePool[i];
      if (!bs.active) continue;
      bs.life += animDt;
      const p = Math.min(1, bs.life / bs.maxLife);
      const easeOut = 1 - Math.pow(1 - p, 3);
      bs.group.rotation.y += animDt * 5;
      bs.group.scale.setScalar(0.35 + easeOut * bs.maxScale);
      bs.solidMat.opacity = (1 - p) * 0.38;
      bs.wireMat.opacity = (1 - p) * 0.9;
      if (p >= 1) {
        bs.active = false;
        bs.group.visible = false;
      }
    }

    // Update targeting arc
    const activeTargetUid = this.hoveredEnemyUid || this.selectedTargetUid;
    if (this.targetingMode === 'single' && activeTargetUid && this.enemyRigs.has(activeTargetUid)) {
      const ePos = this.enemyRigs.get(activeTargetUid)!.rig.root.position;
      const start = _vec3A.set(this.hero.root.position.x, 1.35, this.hero.root.position.z);
      const end = _vec3B.set(ePos.x, 1.2, ePos.z);
      const mid = _vec3C.set((start.x + end.x) * 0.5, 2.9, Math.max(start.z, end.z) + 0.4);
      for (let i = 0; i < _curvePoints.length; i += 1) {
        const t = i / (_curvePoints.length - 1);
        const inv = 1 - t;
        _curvePoints[i].set(
          inv * inv * start.x + 2 * inv * t * mid.x + t * t * end.x,
          inv * inv * start.y + 2 * inv * t * mid.y + t * t * end.y,
          inv * inv * start.z + 2 * inv * t * mid.z + t * t * end.z,
        );
      }
      this.targetArcLine.geometry.setFromPoints(_curvePoints);
      this.targetArcLine.visible = true;
    } else {
      this.targetArcLine.visible = false;
    }

    // Update 3D card projectile
    if (this.projectile.active) {
      this.projectile.t += dt * 4.2;
      if (this.projectile.t >= 1) {
        this.projectile.active = false;
        this.projectile.mesh.visible = false;
      } else {
        const t = this.projectile.t;
        const inv = 1 - t;
        this.projectile.mesh.position.set(
          inv * inv * this.projectile.start.x +
            2 * inv * t * this.projectile.ctrl.x +
            t * t * this.projectile.end.x,
          inv * inv * this.projectile.start.y +
            2 * inv * t * this.projectile.ctrl.y +
            t * t * this.projectile.end.y,
          inv * inv * this.projectile.start.z +
            2 * inv * t * this.projectile.ctrl.z +
            t * t * this.projectile.end.z,
        );
        this.projectile.mesh.rotation.y += dt * 16;
        this.projectile.mesh.rotation.x = Math.sin(t * Math.PI) * 0.45;
      }
    }

    // Update velocity-oriented 3D kinetic spark shards
    let burstDirty = false;
    for (let i = 0; i < this.burstParticles.length; i += 1) {
      const p = this.burstParticles[i];
      if (!p.active) continue;
      burstDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.burstMesh.setMatrixAt(i, _mat4);
      } else {
        p.vel.y -= 9.8 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const lifeFrac = Math.max(0.01, 1 - p.life / p.maxLife);
        const speed = p.vel.length();
        if (speed > 0.001) {
          _velDir.copy(p.vel).divideScalar(speed);
          _quat.setFromUnitVectors(_upVec, _velDir);
        } else {
          _quat.identity();
        }
        _scale.set(lifeFrac, lifeFrac * (0.85 + speed * 0.16), lifeFrac);
        _mat4.compose(p.pos, _quat, _scale);
        this.burstMesh.setMatrixAt(i, _mat4);
      }
    }
    if (burstDirty) {
      this.burstMesh.instanceMatrix.needsUpdate = true;
    }

    // Render scene
    this.renderer.render(this.scene, this.camera);

    // Emit screen-space anchors for HUD intent badges & HP bars
    this.emitScreenAnchors();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private emitScreenAnchors() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    const projectAnchor = (root: THREE.Object3D, headAnchor: THREE.Object3D): ScreenAnchor => {
      root.getWorldPosition(_vec3A);
      _vec3A.project(this.camera);
      headAnchor.getWorldPosition(_vec3B);
      _vec3B.project(this.camera);
      return {
        x: ((_vec3A.x + 1) / 2) * w,
        y: (-(_vec3A.y - 1) / 2) * h,
        headY: (-(_vec3B.y - 1) / 2) * h,
      };
    };

    const enemies: Record<string, ScreenAnchor> = {};
    this.enemyRigs.forEach((entry, uid) => {
      enemies[uid] = projectAnchor(entry.rig.root, entry.rig.headAnchor);
    });

    this.callbacks.onAnchorsUpdate({
      player: projectAnchor(this.hero.root, this.hero.headAnchor),
      enemies,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.arena.dispose();
    this.hero.dispose();
    this.enemyRigs.forEach((e) => e.rig.dispose());
    this.targetArcLine.geometry.dispose();
    this.targetArcMat.dispose();
    this.burstMesh.geometry.dispose();
    (this.burstMesh.material as THREE.Material).dispose();
    this.slashPool.forEach((s) => {
      s.outerMat.dispose();
      s.coreMat.dispose();
    });
    this.slashGeos.forEach((g) => g.dispose());
    this.shockwavePool.forEach((w) => w.mat.dispose());
    if (this.shockwavePool[0]) this.shockwavePool[0].mesh.geometry.dispose();
    this.pillarPool.forEach((p) => {
      p.outerMat.dispose();
      p.innerMat.dispose();
    });
    this.pillarGeos.forEach((g) => g.dispose());
    this.burstSpherePool.forEach((b) => {
      b.solidMat.dispose();
      b.wireMat.dispose();
    });
    this.burstSphereGeo.dispose();
    this.projectile.mesh.geometry.dispose();
    (this.projectile.mesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (dom.parentNode) dom.parentNode.removeChild(dom);
  }
}
