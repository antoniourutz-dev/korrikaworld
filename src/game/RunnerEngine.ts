import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GUARDIANS, GuardianId } from './guardians';
import {
  generateQuestionForGuardian,
  PortalQuestion,
  SUBJECT_ACCENT_HEX,
} from './questionEngine';
import {
  ACADEMIC_MISTAKES_PER_LIFE,
  AccessoryId,
  activateHoverboard,
  activatePotion,
  AdventurePhaseSpec,
  applyBoostPad,
  applyBossDefeated,
  applyCoinPickup,
  applyDamage,
  applyMagnetPickup,
  applyMathGateResult,
  applyMultiplier2xPickup,
  applyMysteryCratePickup,
  applyPlatformClimb,
  applyPotionPickup,
  applyShieldPickup,
  buildAdventurePlan,
  clampLane,
  computeDifficultyParams,
  computeDistrictForDistance,
  createInitialRunStats,
  DISTRICT_META,
  GamePhase,
  GRAVITY,
  HOVERBOARD_COOLDOWN_SECONDS,
  JUMP_VELOCITY,
  LANE_WIDTH,
  LaneIndex,
  laneToWorldX,
  loadProgress,
  nearPortal,
  PersistedProgress,
  RunConfig,
  RunStats,
  saveProgress,
  saveSelectedAccessory,
  SLIDE_DURATION,
} from './rules';
import {
  createBoostPadModel,
  createBossDroneModel,
  createCoinModel,
  createElevatedPlatformModel,
  createGuardianModel,
  createMagnetPickupModel,
  createMathGateModel,
  createMultiplier2xPickupModel,
  createMysteryCrateModel,
  createObstacleModel,
  createPhaseArchPortalModel,
  createPotionPickupModel,
  createShieldPickupModel,
  createTrainRampCarModel,
  GuardianRig,
  MathGateVisual,
  ObstacleKind,
} from './models3d';
import {
  AnimatedWorldProp,
  createHorizonBackdrop,
  createWorldChunk,
} from './worldScenery';
import {
  createBiomeGroundTexture,
  createBiomeSkyTexture,
  createCityRoadTexture,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createRoadBumpTexture,
} from './textures';
import { SoundEffects } from './audio';

export interface GateFeedback {
  id: number;
  correct: boolean;
  isReview?: boolean;
  equation: string;
  points: number;
  shieldSaved?: boolean;
  lifeLostFromMistakes?: boolean;
  mistakesCount?: number;
}

export interface MissionToast {
  id: number;
  label: string;
  xp: number;
}

export interface EventBanner {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'fever' | 'boss' | 'district' | 'boost';
}

export interface BossHudState {
  active: boolean;
  hp: number;
  maxHp: number;
  name: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  lane: LaneIndex;
  guardianId: GuardianId;
  stats: RunStats;
  progress: PersistedProgress;
  activeQuestion: PortalQuestion | null;
  questionProgress: number; // 0 (far) -> 1 (at player)
  feedback: GateFeedback | null;
  missionToast: MissionToast | null;
  eventBanner: EventBanner | null;
  bossState: BossHudState | null;
  muted: boolean;
  musicEnabled: boolean;
  hitFlash: number; // 0..1
}

interface ObstacleEntity {
  group: THREE.Group;
  lane: LaneIndex;
  kind: ObstacleKind;
  z: number;
  x: number;
  halfZ: number;
  solidHeight: number;
  isSolidSide: boolean;
  roofWalkable: boolean;
  speedMultiplier: number;
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
  hit: boolean;
  smashed: boolean;
  smashVy: number;
  smashVx: number;
}

interface PlatformEntity {
  group: THREE.Group;
  lane: LaneIndex;
  z: number; // Leading edge of flat deck; ramp spans [z, z + rampLength], deck spans [z - deckLength, z]
  deckY: number;
  rampLength: number;
  deckLength: number;
  climbed: boolean;
  hitFront: boolean;
}

interface BoostPadEntity {
  group: THREE.Group;
  lane: LaneIndex;
  z: number;
  triggered: boolean;
}

interface PickupEntity {
  group: THREE.Group;
  kind: 'coin' | 'potion' | 'magnet' | 'shield' | 'crate' | 'multiplier2x';
  lane: LaneIndex;
  z: number;
  baseY: number;
  collected: boolean;
}

interface PhasePortalEntity {
  group: THREE.Group;
  bannerTex: THREE.CanvasTexture;
  spinRing: THREE.Mesh;
  z: number;
  passed: boolean;
}

interface MathGateEntity {
  visual: MathGateVisual;
  startDistance: number;
  question: PortalQuestion;
  z: number;
  resolved: boolean;
  audioCuePlayed: boolean;
}

interface SceneryChunk {
  group: THREE.Group;
  z: number;
}

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  color: THREE.Color;
}

const CHUNK_LENGTH = 28;
const CHUNK_COUNT = 7;
const PARTICLE_POOL_SIZE = 130;
const MOTE_COUNT = 110;

// Reusable scratch math objects (Zero GC in render loop!)
const _dummyObj = new THREE.Object3D();
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _scratchColor = new THREE.Color();

export class RunnerEngine {
  private mountEl: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private sfx = new SoundEffects();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private stage = new THREE.Group();
  private stageRing = new THREE.MeshBasicMaterial({ toneMapped: false });
  private titleFrame?: DOMRect;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyDome!: THREE.Mesh;
  private skyDomeMat!: THREE.MeshBasicMaterial;
  private sunDisc!: THREE.Mesh;
  private sunDiscMat!: THREE.MeshBasicMaterial;
  private horizonGroup: THREE.Group | null = null;
  private roadMesh!: THREE.Mesh;
  private roadMat!: THREE.MeshStandardMaterial;
  private roadTex!: THREE.CanvasTexture;
  private roadBumpTex!: THREE.CanvasTexture;
  private groundMesh!: THREE.Mesh;
  private groundMat!: THREE.MeshStandardMaterial;
  private groundTex!: THREE.CanvasTexture;
  private contactShadow!: THREE.Mesh;

  private guardianRig!: GuardianRig;
  private sceneryChunks: SceneryChunk[] = [];
  private animatedWorldProps: AnimatedWorldProp[] = [];
  private obstacles: ObstacleEntity[] = [];
  private platforms: PlatformEntity[] = [];
  private boostPads: BoostPadEntity[] = [];
  private pickups: PickupEntity[] = [];
  private phasePortals: PhasePortalEntity[] = [];
  private mathGates: MathGateEntity[] = [];
  private bossMesh: THREE.Group | null = null;
  private bossActive = false;
  private bossHp = 0;
  private bossMaxHp = 2;
  private bossFlyAwayTimer = 0;

  // Zero-GC particle pool
  private particleMesh!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Ambient floating daylight motes / sparkles
  private motePoints!: THREE.Points;
  private moteMat!: THREE.PointsMaterial;
  private motePositions!: Float32Array;

  // Game state
  private config: RunConfig;
  private adventurePlan: AdventurePhaseSpec[];
  private phase: GamePhase = 'title';
  private stats: RunStats;
  private progress: PersistedProgress;
  private feedback: GateFeedback | null = null;
  private feedbackTimer = 0;
  private feedbackIdCounter = 1;
  private missionToast: MissionToast | null = null;
  private missionToastTimer = 0;
  private eventBanner: EventBanner | null = null;
  private eventBannerTimer = 0;
  private runCount = 0;
  private hitFlash = 0;

  // Player kinematics & surface tracking
  private lane: LaneIndex = 0;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private currentSurfaceY = 0;
  private isGrounded = true;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private runCycle = 0;
  private squashX = 1;
  private squashY = 1;
  private rollLean = 0;
  private camBank = 0;
  private invulnerableTimer = 0;
  private laneHopTimer = 0;
  private celebrateTimer = 0;
  private titleHopTimer = 0;
  private stumbleTimer = 0;
  private footstepAccum = 0;
  private footstepSide: -1 | 1 = 1;
  private slideDustAccum = 0;
  private hoverTrailAccum = 0;
  private propPitch = 0;
  private propPitchVel = 0;
  private blinkTimer = 2.4;

  // Juice, spawning & adaptive repetition
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private currentFov = 58;
  private elapsedTime = 0;
  private runTime = 0;
  private distanceSinceObstacle = 0;
  private distanceSincePlatform = 0;
  private distanceSinceBoostPad = 0;
  private nextGateInterval = 64;
  private gatesSpawnedCount = 0;
  private recentPrompts: string[] = [];
  private reviewQueue: PortalQuestion[] = [];
  private hudEmitAccum = 0;
  private roadScrollOffset = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastNow = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchTracking = false;

  constructor(
    mountEl: HTMLElement,
    initialConfig: RunConfig,
    onHudUpdate: (snapshot: HudSnapshot) => void,
  ) {
    this.mountEl = mountEl;
    this.progress = loadProgress();
    this.config = {
      ...initialConfig,
      accessory: this.progress.selectedAccessory,
    };
    this.adventurePlan = buildAdventurePlan(this.config.guardianId);
    this.onHudUpdate = onHudUpdate;
    this.stats = createInitialRunStats(
      this.config.guardianId,
      this.progress.bestScore,
      this.config.speedPreset,
      this.runCount,
      this.config.playMode,
      this.config.topicMode,
      this.config.difficulty,
    );

    this.initRendererAndScene();
    this.buildEnvironment();
    this.buildParticleSystems();
    this.swapGuardianMesh(this.config.guardianId, this.config.accessory);
    this.applyWorldTheme(this.config.guardianId);
    this.attachEvents();
    this.emitHud(true);

    this.lastNow = performance.now();
    this.startLoop();
  }

  private detectSoftwareGl(): boolean {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const w = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio RoomEnvironment for glossy metallic coins, glass towers & glowing crystals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.48;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 175);
    this.camera.position.set(2.4, 3.2, 6.2);
    this.camera.lookAt(0, 1.4, -4);

    // Bright sunlit Subway Surfers City 3-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xd9f2ff, 0x455f80, 1.18);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5dc, 1.65);
    this.keyLight.position.set(16, 28, 16);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -18;
    this.keyLight.shadow.camera.right = 18;
    this.keyLight.shadow.camera.top = 26;
    this.keyLight.shadow.camera.bottom = -18;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x74d4ff, 0.78);
    rimLight.position.set(-14, 14, -22);
    this.scene.add(rimLight);
  }

  private buildEnvironment(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const cfg = GUARDIANS[this.config.guardianId];
    const p = cfg.palette;

    // Bright sunlit daylight / golden-hour sky dome with clouds
    const skyTex = createBiomeSkyTexture(
      cfg.biome,
      p.skyZenith,
      p.skyHorizon,
      p.sunHex,
    );
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      toneMapped: false,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(148, 24, 16),
      this.skyDomeMat,
    );
    this.scene.add(this.skyDome);

    // Warm radiant sun disc perched over the distant city skyline
    const sunGroup = new THREE.Group();
    sunGroup.position.set(28, 36, -112);
    this.sunDiscMat = new THREE.MeshBasicMaterial({ color: p.sunHex, fog: false });
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 20, 16),
      this.sunDiscMat,
    );
    sunGroup.add(this.sunDisc);
    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture(
          'rgba(255, 248, 214, 0.85)',
          'rgba(255, 224, 150, 0.25)',
        ),
        transparent: true,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
      }),
    );
    sunHalo.scale.set(32, 32, 1);
    sunGroup.add(sunHalo);
    this.scene.add(sunGroup);

    // Wide surrounding sunlit urban plaza / verdant meadow terrain
    this.groundTex = createBiomeGroundTexture(cfg.biome, p.groundTint, maxAniso);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
    });
    this.groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(190, 250),
      this.groundMat,
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.set(0, 0, -82);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // 3-lane stylized city boulevard elevated by 0.025 to prevent Z-fighting
    this.roadTex = createCityRoadTexture(
      cfg.biome,
      p.roadHex,
      p.curbHex,
      p.accent,
      maxAniso,
    );
    this.roadBumpTex = createRoadBumpTexture(maxAniso);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      bumpMap: this.roadBumpTex,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.08,
    });
    const roadWidth = LANE_WIDTH * 3 + 1.5;
    this.roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(roadWidth, 220),
      this.roadMat,
    );
    this.roadMesh.rotation.x = -Math.PI / 2;
    this.roadMesh.position.set(0, 0.025, -78);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    // Grounded contact shadow disc under the guardian (tracks elevated platforms too!)
    const shadowTex = createContactShadowTexture();
    this.contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 20),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.042, 0);
    this.scene.add(this.contactShadow);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.1, 0.15, 64),
      new THREE.MeshStandardMaterial({ color: 0x182b59, metalness: 0.45 }),
    );
    base.position.y = 0.08;
    this.stage.add(base);
    for (const radius of [0.85, 1.03]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 6, 64), this.stageRing);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = radius > 1 ? 0.11 : 0.16;
      this.stage.add(ring);
    }
    this.stage.position.set(1.35, 0, -0.4);
    this.scene.add(this.stage);
  }

  // Models own their geometry and materials. Shared atlas textures stay cached,
  // while question labels and phase banners are disposed by their owners.
  private retireModel(root: THREE.Object3D): void {
    root.removeFromParent();
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    root.traverse(node => {
      if (node instanceof THREE.Mesh || node instanceof THREE.Sprite) {
        if (node instanceof THREE.Mesh) resources.add(node.geometry);
        for (const mat of [node.material].flat()) resources.add(mat);
      }
    });
    resources.forEach(resource => resource.dispose());
  }

  private rebuildSceneryChunks(guardianId: GuardianId): void {
    for (const chunk of this.sceneryChunks) {
      this.retireModel(chunk.group);
    }
    this.sceneryChunks = [];
    this.animatedWorldProps = [];

    if (this.horizonGroup) {
      this.retireModel(this.horizonGroup);
    }
    this.horizonGroup = createHorizonBackdrop(guardianId);
    this.scene.add(this.horizonGroup);

    for (let i = 0; i < CHUNK_COUNT; i++) {
      const built = createWorldChunk(guardianId, i, CHUNK_LENGTH);
      const zPos = 14 - i * CHUNK_LENGTH;
      built.group.position.z = zPos;
      this.scene.add(built.group);
      this.sceneryChunks.push({ group: built.group, z: zPos });
      this.animatedWorldProps.push(...built.animatedProps);
    }
  }

  private buildParticleSystems(): void {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _dummyObj.position.set(0, -100, 0);
      _dummyObj.scale.setScalar(0.001);
      _dummyObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
      this.particleMesh.setColorAt(i, _scratchColor.setHex(0xffffff));
    }
    this.scene.add(this.particleMesh);

    // Subtle luminous floating daylight motes / sparkles
    this.motePositions = new Float32Array(MOTE_COUNT * 3);
    for (let i = 0; i < MOTE_COUNT; i++) {
      this.motePositions[i * 3] = (Math.random() - 0.5) * 34;
      this.motePositions[i * 3 + 1] = Math.random() * 14 + 0.8;
      this.motePositions[i * 3 + 2] = -Math.random() * 70 + 8;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.motePositions, 3),
    );
    this.moteMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.14,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.motePoints = new THREE.Points(moteGeo, this.moteMat);
    this.scene.add(this.motePoints);
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number = 5.5,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;

      const angle = Math.random() * Math.PI * 2;
      const elev = Math.random() * Math.PI * 0.65;
      const mag = speed * (0.45 + Math.random() * 0.75);
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.32 + Math.random() * 0.34;
      slot.x = x + (Math.random() - 0.5) * 0.3;
      slot.y = y + (Math.random() - 0.5) * 0.28;
      slot.z = z + (Math.random() - 0.5) * 0.3;
      slot.vx = Math.cos(angle) * Math.cos(elev) * mag;
      slot.vy = Math.sin(elev) * mag + 2.2;
      slot.vz = Math.sin(angle) * Math.cos(elev) * mag;
      slot.scale = 0.68 + Math.random() * 0.85;
      slot.color.setHex(colorHex);
    }
  }

  private swapGuardianMesh(
    guardianId: GuardianId,
    accessory: AccessoryId,
  ): void {
    if (this.guardianRig) {
      this.retireModel(this.guardianRig.root);
    }
    this.guardianRig = createGuardianModel(guardianId, accessory);
    this.guardianRig.root.position.set(this.playerX, this.playerY, 0);
    this.scene.add(this.guardianRig.root);
  }

  private currentTheme?: GuardianId;

  private applyWorldTheme(guardianId: GuardianId): void {
    this.currentTheme = guardianId;
    const cfg = GUARDIANS[guardianId];
    const p = cfg.palette;
    this.scene.background = new THREE.Color(p.skyHorizon);
    this.scene.fog = new THREE.Fog(p.fogHex, 48, 140);

    const newSkyTex = createBiomeSkyTexture(
      cfg.biome,
      p.skyZenith,
      p.skyHorizon,
      p.sunHex,
    );
    this.skyDomeMat.map?.dispose();
    this.skyDomeMat.map = newSkyTex;
    this.skyDomeMat.needsUpdate = true;

    this.sunDiscMat.color.setHex(p.sunHex);
    this.moteMat.color.setHex(p.accent);
    this.stageRing.color.setHex(p.accent);

    // Calibrate warm/cool hemisphere fill per biome
    this.hemiLight.color.setHex(p.skyHorizon);
    this.hemiLight.groundColor.setHex(
      cfg.biome === 'music_city' ? 0x5c3e5e : 0x455f80,
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const newRoadTex = createCityRoadTexture(
      cfg.biome,
      p.roadHex,
      p.curbHex,
      p.accent,
      maxAniso,
    );
    const newGroundTex = createBiomeGroundTexture(
      cfg.biome,
      p.groundTint,
      maxAniso,
    );

    this.roadMat.map?.dispose();
    this.roadMat.map = newRoadTex;
    this.roadMat.needsUpdate = true;
    this.roadTex = newRoadTex;

    this.groundMat.map?.dispose();
    this.groundMat.map = newGroundTex;
    this.groundMat.needsUpdate = true;
    this.groundTex = newGroundTex;

    this.rebuildSceneryChunks(guardianId);
  }

  public setConfig(partial: Partial<RunConfig>): void {
    const prevGuardian = this.config.guardianId;
    const prevAccessory = this.config.accessory;
    this.config = { ...this.config, ...partial };

    if (partial.accessory && partial.accessory !== prevAccessory) {
      this.progress = saveSelectedAccessory(partial.accessory, this.progress);
    }

    if (
      (partial.guardianId && partial.guardianId !== prevGuardian) ||
      (partial.accessory && partial.accessory !== prevAccessory)
    ) {
      this.swapGuardianMesh(this.config.guardianId, this.config.accessory);
      // Expressive title-screen preview celebration hop + sparkle burst!
      this.titleHopTimer = 0.56;
      const p = GUARDIANS[this.config.guardianId].palette;
      this.spawnParticles(1.35, 1.35, -0.4, p.accent, 18, 6.2);
      this.sfx.playCoin(2);
    }

    if (partial.guardianId && partial.guardianId !== prevGuardian) {
      this.adventurePlan = buildAdventurePlan(this.config.guardianId);
      this.applyWorldTheme(this.config.guardianId);
    }

    if (this.phase === 'title') {
      this.adventurePlan = buildAdventurePlan(this.config.guardianId);
      this.stats = createInitialRunStats(
        this.config.guardianId,
        this.progress.bestScore,
        this.config.speedPreset,
        this.runCount,
        this.config.playMode,
        this.config.topicMode,
        this.config.difficulty,
      );
    }
    this.emitHud(true);
  }

  public startRun(): void {
    this.clearDynamicEntities();
    this.stage.visible = false;
    this.camera.clearViewOffset();
    this.currentFov = this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 4.55, this.chaseDistance());
    this.runCount++;
    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.currentSurfaceY = 0;
    this.isGrounded = true;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.rollLean = 0;
    this.camBank = 0;
    this.invulnerableTimer = 0;
    this.laneHopTimer = 0;
    this.celebrateTimer = 0;
    this.stumbleTimer = 0;
    this.footstepAccum = 0;
    this.slideDustAccum = 0;
    this.hoverTrailAccum = 0;
    this.propPitch = 0;
    this.propPitchVel = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.hitFlash = 0;
    this.runTime = 0;
    this.distanceSinceObstacle = 0;
    this.distanceSincePlatform = 0;
    this.distanceSinceBoostPad = 0;
    this.nextGateInterval = this.config.speedPreset === 'entrenamiento' ? 56 : 64;
    this.gatesSpawnedCount = 0;
    this.recentPrompts = [];
    this.reviewQueue = [];
    this.feedback = null;
    this.feedbackTimer = 0;
    this.missionToast = null;
    this.missionToastTimer = 0;
    this.eventBanner = null;
    this.eventBannerTimer = 0;

    this.adventurePlan = buildAdventurePlan(this.config.guardianId);
    this.stats = createInitialRunStats(
      this.config.guardianId,
      this.progress.bestScore,
      this.config.speedPreset,
      this.runCount,
      this.config.playMode,
      this.config.topicMode,
      this.config.difficulty,
    );

    // Ensure visual world & lighting start synced with activeWorldId
    if (this.currentTheme !== this.stats.activeWorldId) this.applyWorldTheme(this.stats.activeWorldId);
    this.applyDistrictAtmosphere(0);

    // Inviting starter coin trail in center lane + starter Mystery Crate on left lane
    for (let i = 0; i < 4; i++) {
      this.spawnPickup('coin', 0, -14 - i * 3.4, 0.95);
    }
    this.spawnPickup('crate', -1, -28, 1.05);

    // Immediate opening Educational Challenge Portal at z = -52
    this.spawnMathGate(-52);

    // Early neon laser barrier on left + elevated train-with-ramp on right
    this.spawnObstacle(-1, 'laser', -72);
    this.spawnElevatedPlatform(1, -82);

    // Exciting starter Turbo Boost Pad in left lane + oncoming Metro Train in right lane further ahead!
    this.spawnBoostPad(-1, -86);
    this.spawnObstacle(1, 'tram', -214);

    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.guardianRig.root.rotation.y = 0;
    this.sfx.setMusicFever(false);
    this.sfx.startMusic(GUARDIANS[this.stats.activeWorldId].biome);
    if (this.stats.playMode === 'aventura') {
      const firstPhase = this.adventurePlan[0];
      this.showEventBanner(
        `FASE 1 · ${GUARDIANS[firstPhase.worldId].world.toUpperCase()}`,
        `${firstPhase.topicLabel} (${firstPhase.difficultyLabel}) · ${firstPhase.targetSolves} retos`,
        'district',
      );
    }
    this.emitHud(true);
  }

  public pause(): void {
    if (this.phase !== 'playing') return;
    this.touchTracking = false;
    this.phase = 'paused';
    document.body.dataset.state = 'paused';
    this.sfx.stopMusic();
    this.emitHud(true);
  }

  public resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.lastNow = performance.now();
    this.sfx.startMusic(GUARDIANS[this.stats.activeWorldId].biome);
    this.emitHud(true);
  }

  public finishRun(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.sfx.stopMusic();
    this.progress = saveProgress(this.stats, this.progress);
    this.phase = 'gameover';
    document.body.dataset.state = 'gameover';
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.sfx.stopMusic();
    // Save any earned XP / solved progress if exiting mid-run (e.g. from Training Mode!)
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.progress = saveProgress(this.stats, this.progress);
    }
    this.clearDynamicEntities();
    if (this.currentTheme !== this.config.guardianId) this.applyWorldTheme(this.config.guardianId);
    this.stage.visible = true;
    this.phase = 'title';
    document.body.dataset.state = 'title';
    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.currentSurfaceY = 0;
    this.stats = createInitialRunStats(
      this.config.guardianId,
      this.progress.bestScore,
      this.config.speedPreset,
      this.runCount,
      this.config.playMode,
      this.config.topicMode,
      this.config.difficulty,
    );
    this.applyDistrictAtmosphere(0);
    this.laneHopTimer = 0;
    this.celebrateTimer = 0;
    this.stumbleTimer = 0;
    this.feedback = null;
    this.missionToast = null;
    this.eventBanner = null;
    this.emitHud(true);
  }

  public toggleMute(): boolean {
    const muted = this.sfx.toggleMute();
    this.emitHud(true);
    return muted;
  }

  public toggleMusic(): boolean {
    const enabled = this.sfx.toggleMusic();
    this.emitHud(true);
    return enabled;
  }

  public replayAudioCue(): void {
    if (this.phase !== 'playing') return;
    const gate = this.getNearestUpcomingGate();
    if (!gate || !(gate.question.audioCueNotes || gate.question.audioCueHz)) return;
    gate.audioCuePlayed = true;
    this.playQuestionAudio(gate.question);
  }

  public playQuestionAudio(question: PortalQuestion): void {
    if (this.sfx.isMuted()) this.toggleMute();
    if (question.audioCueNotes?.length) {
      this.sfx.playMelodyCue(question.audioCueNotes);
    } else if (question.audioCueHz) {
      this.sfx.playMusicalNote(question.audioCueHz);
    }
  }

  public chooseLane(target: LaneIndex): void {
    if (this.phase !== 'playing' || !this.getNearestUpcomingGate()) return;
    while (this.lane !== target) {
      const from = this.lane;
      this.shiftLane(target > from ? 1 : -1);
      if (this.lane === from) break; // A solid obstacle blocks this path.
    }
  }

  public shiftLane(delta: -1 | 1): void {
    if (this.phase !== 'playing') return;
    const next = clampLane(this.lane + delta);
    if (next !== this.lane) {
      // Solid 3D collision check: cannot ghost sideways into a tall carriage, moving train, or barricade!
      if (this.isLaneBlockedBySolid(next, 0.72)) {
        this.triggerSideBump(delta, next);
        return;
      }
      this.lane = next;
      this.emitHud(true);
      this.rollLean = -delta * 0.36;
      this.camBank = delta * 0.032;
      this.laneHopTimer = 0.22;
      this.squashX = 0.92;
      this.squashY = 1.09;
      this.propPitchVel -= 2.2;
      this.sfx.playLaneShift();
      if (this.isGrounded) {
        this.spawnParticles(
          this.playerX - delta * 0.25,
          this.playerY + 0.14,
          0.18,
          0xe2f2ff,
          5,
          3.4,
        );
      }
    }
  }

  private triggerSideBump(delta: -1 | 1, blockedLane: LaneIndex): void {
    this.rollLean = delta * 0.44;
    this.camBank = -delta * 0.04;
    this.stumbleTimer = 0.24;
    this.squashX = 0.84;
    this.squashY = 1.12;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.32);
    this.sfx.playSideBump();
    const edgeX = (laneToWorldX(this.lane) + laneToWorldX(blockedLane)) * 0.5;
    this.spawnParticles(edgeX, this.playerY + 1.0, 0.05, 0xffb703, 12, 6.0);
    this.spawnParticles(edgeX, this.playerY + 0.8, 0.05, 0x38e2ff, 6, 4.5);
  }

  private isLaneBlockedBySolid(
    targetLane: LaneIndex,
    zMargin: number = 0.65,
  ): boolean {
    // 1. Check elevated sky-deck / transit carriages (cannot pass through solid sides!)
    for (const pl of this.platforms) {
      if (pl.lane !== targetLane) continue;
      if (0 <= pl.z + 0.35 && 0 >= pl.z - pl.deckLength - zMargin) {
        if (this.playerY < pl.deckY - 0.38) {
          return true;
        }
      }
    }
    // 2. Check solid tall obstacles (oncoming Metro Trains & Cargo Barricades)
    for (const o of this.obstacles) {
      if (o.smashed || !o.isSolidSide || o.lane !== targetLane) continue;
      if (0 >= o.z - o.halfZ - zMargin && 0 <= o.z + o.halfZ + zMargin) {
        if (this.playerY < o.solidHeight - 0.38) {
          return true;
        }
      }
    }
    return false;
  }

  private findNearestOpenLane(blockedLane: LaneIndex): LaneIndex | null {
    const candidates: LaneIndex[] =
      blockedLane === 0 ? [-1, 1] : blockedLane === -1 ? [0, 1] : [0, -1];
    for (const cand of candidates) {
      if (!this.isLaneBlockedBySolid(cand, 0.9)) {
        return cand;
      }
    }
    return null;
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    if (this.isGrounded) {
      this.executeJump();
    } else {
      this.jumpBufferTimer = 0.15;
    }
  }

  private executeJump(): void {
    this.isGrounded = false;
    this.playerVy = JUMP_VELOCITY;
    this.slideTimer = 0;
    this.laneHopTimer = 0;
    this.jumpBufferTimer = 0;
    this.squashX = 0.82;
    this.squashY = 1.24;
    this.propPitchVel -= 6.5;
    this.sfx.playJump();
    this.spawnParticles(this.playerX, this.playerY + 0.18, 0.1, 0xeaf6ff, 8, 3.8);
  }

  public triggerSlide(): void {
    if (this.phase !== 'playing') return;
    if (!this.isGrounded) {
      this.playerVy = Math.min(this.playerVy, -24);
    }
    this.slideTimer = SLIDE_DURATION;
    this.laneHopTimer = 0;
    this.squashX = 1.24;
    this.squashY = 0.58;
    this.propPitchVel += 5.2;
    this.sfx.playSlide();
    this.spawnParticles(this.playerX, this.playerY + 0.14, 0.2, 0xeaf6ff, 6, 3.6);
  }

  public triggerPotion(): void {
    if (this.phase !== 'playing') return;
    const res = activatePotion(this.stats);
    if (res.activated) {
      this.stats = res.stats;
      this.sfx.playPotionActivate();
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
      this.spawnParticles(this.playerX, this.playerY + 1.1, 0, 0xffd54f, 22, 8.5);
      this.emitHud(true);
    }
  }

  public triggerHoverboard(): void {
    if (this.phase !== 'playing') return;
    const res = activateHoverboard(this.stats);
    if (res.activated) {
      this.stats = res.stats;
      this.sfx.playHoverboardActivate();
      this.squashX = 1.15;
      this.squashY = 0.85;
      this.showEventBanner('¡AERO-TABLA ACTIVADA!', 'Protección ante choques · 9s', 'boost');
      const p = GUARDIANS[this.config.guardianId].palette;
      this.spawnParticles(this.playerX, this.playerY + 0.35, 0, p.accent, 22, 7.6);
      this.emitHud(true);
    }
  }

  private showEventBanner(
    title: string,
    subtitle: string | undefined,
    tone: EventBanner['tone'],
  ): void {
    this.eventBanner = {
      id: this.feedbackIdCounter++,
      title,
      subtitle,
      tone,
    };
    this.eventBannerTimer = 2.6;
  }

  private applyDistrictAtmosphere(district: 0 | 1 | 2): void {
    const worldId = this.stats?.activeWorldId ?? this.config.guardianId;
    const p = GUARDIANS[worldId].palette;
    if (district === 0) {
      this.keyLight.color.setHex(0xfff6e0);
      this.keyLight.intensity = 1.65;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(p.fogHex);
      }
      this.scene.background = new THREE.Color(p.skyHorizon);
    } else if (district === 1) {
      // Golden Hour Boulevard
      this.keyLight.color.setHex(0xffc978);
      this.keyLight.intensity = 1.82;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xffcca0);
      }
      this.scene.background = new THREE.Color(0xffb88c);
    } else {
      // Vibrant Neon Twilight Horizon
      this.keyLight.color.setHex(0xb8d8ff);
      this.keyLight.intensity = 1.48;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x4b5ca8);
      }
      this.scene.background = new THREE.Color(0x3a498f);
    }
  }

  private spawnBossEncounter(): void {
    if (this.bossActive) return;
    if (this.bossMesh) {
      this.retireModel(this.bossMesh);
    }
    const p = GUARDIANS[this.config.guardianId].palette;
    this.bossMesh = createBossDroneModel(p.accent);
    this.bossMesh.position.set(0, 12, -26);
    this.scene.add(this.bossMesh);
    this.bossActive = true;
    this.bossMaxHp = 2;
    this.bossHp = 2;
    this.bossFlyAwayTimer = 0;
    this.sfx.playBossAlert();
    this.showEventBanner(
      '¡DRON-JEFE DEL DISTRITO!',
      'Resuelve 2 retos para derrotarlo (+400 pts)',
      'boss',
    );
    this.emitHud(true);
  }

  private triggerMissionToastIfCompleted(completed: boolean): void {
    if (!completed) return;
    this.sfx.playMissionComplete();
    this.missionToast = {
      id: this.feedbackIdCounter++,
      label: this.stats.mission.label,
      xp: this.stats.mission.xpReward,
    };
    this.missionToastTimer = 3.2;
    this.spawnParticles(this.playerX, this.playerY + 2.1, 0, 0xffe46b, 20, 7.5);
  }

  private clearDynamicEntities(): void {
    for (const o of this.obstacles) this.retireModel(o.group);
    for (const pl of this.platforms) this.retireModel(pl.group);
    for (const bp of this.boostPads) this.retireModel(bp.group);
    for (const p of this.pickups) this.retireModel(p.group);
    for (const pp of this.phasePortals) {
      this.retireModel(pp.group);
      pp.bannerTex.dispose();
    }
    for (const g of this.mathGates) {
      this.retireModel(g.visual.group);
      g.visual.textures.forEach((t) => t.dispose());
    }
    if (this.bossMesh) {
      this.retireModel(this.bossMesh);
      this.bossMesh = null;
    }
    this.bossActive = false;
    this.bossHp = 0;
    this.bossFlyAwayTimer = 0;
    this.obstacles = [];
    this.platforms = [];
    this.boostPads = [];
    this.pickups = [];
    this.phasePortals = [];
    this.mathGates = [];
  }

  private isNearGate(z: number, margin = 17, speed = 1): boolean {
    const gate = this.getNearestUpcomingGate();
    return !!gate && nearPortal(z, gate.z, this.nextGateInterval, margin, speed);
  }

  private isOverlappingPlatform(z: number, margin: number = 8): boolean {
    for (const pl of this.platforms) {
      const zMin = pl.z - pl.deckLength - margin;
      const zMax = pl.z + pl.rampLength + margin;
      if (z >= zMin && z <= zMax) return true;
    }
    return false;
  }

  private spawnObstacle(lane: LaneIndex, kind: ObstacleKind, z: number): void {
    const group = createObstacleModel(kind);
    const startX = laneToWorldX(lane);
    group.position.set(startX, 0, z);
    this.scene.add(group);
    const halfZ =
      kind === 'tram'
        ? 4.6
        : kind === 'barricade'
          ? 0.92
          : kind === 'drone'
            ? 0.55
            : 0.3;
    const solidHeight =
      kind === 'tram'
        ? 2.25
        : kind === 'barricade'
          ? 2.15
          : kind === 'arch'
            ? 2.65
            : kind === 'drone'
              ? 1.6
              : kind === 'laser'
                ? 1.24
                : 0.92;
    this.obstacles.push({
      group,
      lane,
      kind,
      z,
      x: startX,
      halfZ,
      solidHeight,
      isSolidSide: kind === 'tram' || kind === 'barricade',
      roofWalkable: kind === 'tram',
      speedMultiplier: kind === 'tram' ? 1.48 : 1.0,
      moveAmp: kind === 'drone' ? LANE_WIDTH * 0.92 : 0,
      moveSpeed: kind === 'drone' ? 2.1 : 0,
      movePhase: Math.random() * Math.PI * 2,
      hit: false,
      smashed: false,
      smashVy: 0,
      smashVx: 0,
    });
  }

  private spawnElevatedPlatform(lane: LaneIndex, z: number): void {
    if (this.isNearGate(z, 19) || this.isNearGate(z - 12, 16)) return;
    const p = GUARDIANS[this.stats.activeWorldId].palette;
    const useTrainRamp = Math.random() < 0.55;
    const spec = useTrainRamp
      ? createTrainRampCarModel(p.accent, p.roofHex)
      : createElevatedPlatformModel(p.accent, p.roofHex);
    spec.group.position.set(laneToWorldX(lane), 0, z);
    this.scene.add(spec.group);

    this.platforms.push({
      group: spec.group,
      lane,
      z,
      deckY: spec.deckY,
      rampLength: spec.rampLength,
      deckLength: spec.deckLength,
      climbed: false,
      hitFront: false,
    });

    // Place enticing coin arc climbing the ramp and skimming along the rooftop sky-deck!
    this.spawnPickup('coin', lane, z + 2.4, 1.85);
    for (let c = 0; c < 4; c++) {
      if (c === 2) {
        const bonusRoll = Math.random();
        if (bonusRoll < 0.24) {
          this.spawnPickup('crate', lane, z - 1.5 - c * 2.4, spec.deckY + 1.05);
        } else if (bonusRoll < 0.46) {
          this.spawnPickup('multiplier2x', lane, z - 1.5 - c * 2.4, spec.deckY + 1.05);
        } else if (bonusRoll < 0.68) {
          this.spawnPickup('shield', lane, z - 1.5 - c * 2.4, spec.deckY + 1.05);
        } else if (bonusRoll < 0.84) {
          this.spawnPickup('magnet', lane, z - 1.5 - c * 2.4, spec.deckY + 1.0);
        } else {
          this.spawnPickup('coin', lane, z - 1.5 - c * 2.4, spec.deckY + 0.92);
        }
      } else {
        this.spawnPickup('coin', lane, z - 1.5 - c * 2.4, spec.deckY + 0.92);
      }
    }
  }

  private spawnBoostPad(lane: LaneIndex, z: number): void {
    if (this.isNearGate(z, 18) || this.isOverlappingPlatform(z, 6)) return;
    const group = createBoostPadModel();
    group.position.set(laneToWorldX(lane), 0, z);
    this.scene.add(group);
    this.boostPads.push({ group, lane, z, triggered: false });

    // Exciting high-altitude aerial coin arc rewarding the Turbo launch!
    for (let k = 0; k < 5; k++) {
      const arcY = 2.6 + Math.sin(((k + 0.5) / 5) * Math.PI) * 2.3;
      const roll = Math.random();
      const aerialKind: PickupEntity['kind'] =
        k === 2 && roll < 0.45
          ? 'crate'
          : k === 2 && roll < 0.78
            ? 'multiplier2x'
            : 'coin';
      this.spawnPickup(aerialKind, lane, z - 4.2 - k * 3.1, arcY);
    }
  }

  private spawnPickup(
    kind: PickupEntity['kind'],
    lane: LaneIndex,
    z: number,
    baseY: number,
  ): void {
    const group =
      kind === 'coin'
        ? createCoinModel()
        : kind === 'magnet'
          ? createMagnetPickupModel()
          : kind === 'shield'
            ? createShieldPickupModel()
            : kind === 'crate'
              ? createMysteryCrateModel()
              : kind === 'multiplier2x'
                ? createMultiplier2xPickupModel()
                : createPotionPickupModel();
    group.position.set(laneToWorldX(lane), baseY, z);
    this.scene.add(group);
    this.pickups.push({
      group,
      kind,
      lane,
      z,
      baseY,
      collected: false,
    });
  }

  private spawnPhasePortalArch(title: string, subtitle: string, accentHex: string, z: number): void {
    const built = createPhaseArchPortalModel(title, subtitle, accentHex);
    built.group.position.set(0, 0, z);
    this.scene.add(built.group);
    this.phasePortals.push({
      group: built.group,
      bannerTex: built.bannerTex,
      spinRing: built.spinRing,
      z,
      passed: false,
    });
  }

  private spawnMathGate(z: number): void {
    const gateNum = this.gatesSpawnedCount++;
    // Every 5th educational gate summons a District Mega-Boss Drone encounter!
    if ((gateNum + 1) % 5 === 0 && !this.bossActive) {
      this.spawnBossEncounter();
    }
    const question = generateQuestionForGuardian(
      this.stats.activeWorldId,
      this.stats.activeTopicMode,
      this.stats.activeDifficulty,
      gateNum,
      Math.random,
      this.recentPrompts,
      this.reviewQueue,
    );
    this.recentPrompts.push(question.prompt);
    if (this.recentPrompts.length > 10) {
      this.recentPrompts.shift();
    }
    const accentHex = SUBJECT_ACCENT_HEX[question.subject];
    const visual = createMathGateModel(
      question.choices,
      accentHex,
      question.mechanic,
    );
    visual.group.position.set(0, 0, z);
    this.scene.add(visual.group);
    this.mathGates.push({
      visual,
      startDistance: -z,
      question,
      z,
      resolved: false,
      audioCuePlayed: false,
    });
  }

  private spawnObstacleWave(
    z: number,
    droneChance: number,
    tramChance: number,
  ): void {
    // Keep a generous clear reading/listening quiet zone around all educational portals & platforms!
    if (this.isNearGate(z, 21) || this.isOverlappingPlatform(z, 7)) return;

    const lanes: LaneIndex[] = [-1, 0, 1];

    // Oncoming 3D Metro Train wave (solid moving train + optional hazard + clear escape lane!)
    if (Math.random() < tramChance && !this.isNearGate(z - 12, 21, 1.48)) {
      const tramIdx = Math.floor(Math.random() * 3);
      const tramLane = lanes[tramIdx];
      this.spawnObstacle(tramLane, 'tram', z - 12);

      const otherLanes = lanes.filter((l) => l !== tramLane);
      const hazardLane = otherLanes[0];
      const safeLane = otherLanes[1];

      if (Math.random() < 0.65) {
        this.spawnObstacle(
          hazardLane,
          Math.random() < 0.5 ? 'laser' : 'hurdle',
          z,
        );
      }
      const rewardRoll = Math.random();
      if (rewardRoll < 0.2) {
        this.spawnPickup('crate', safeLane, z, 1.05);
      } else if (rewardRoll < 0.36) {
        this.spawnPickup('multiplier2x', safeLane, z, 1.05);
      } else if (rewardRoll < 0.52) {
        this.spawnPickup('shield', safeLane, z, 1.05);
      } else {
        for (let c = -1; c <= 1; c++) {
          this.spawnPickup('coin', safeLane, z + c * 2.8, 0.95);
        }
      }
      return;
    }

    // Occasionally spawn a hovering patrol drone gliding smoothly across the avenue
    if (Math.random() < droneChance) {
      this.spawnObstacle(0, 'drone', z);
      return;
    }

    const openIdx = Math.floor(Math.random() * 3);
    const kinds: ObstacleKind[] = ['hurdle', 'arch', 'barricade', 'laser'];
    const numToBlock = Math.random() < 0.58 ? 2 : 1;

    let blocked = 0;
    for (let i = 0; i < 3; i++) {
      if (i === openIdx) {
        const roll = Math.random();
        if (roll < 0.1) {
          this.spawnPickup('potion', lanes[i], z, 0.85);
        } else if (roll < 0.18) {
          this.spawnPickup('magnet', lanes[i], z, 1.05);
        } else if (roll < 0.26) {
          this.spawnPickup('multiplier2x', lanes[i], z, 1.05);
        } else if (roll < 0.34) {
          this.spawnPickup('shield', lanes[i], z, 1.05);
        } else if (roll < 0.42) {
          this.spawnPickup('crate', lanes[i], z, 1.05);
        } else {
          for (let c = -1; c <= 1; c++) {
            this.spawnPickup('coin', lanes[i], z + c * 2.8, 0.95);
          }
        }
        continue;
      }
      if (blocked < numToBlock) {
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        this.spawnObstacle(lanes[i], kind, z);
        if ((kind === 'hurdle' || kind === 'laser') && Math.random() < 0.6) {
          this.spawnPickup('coin', lanes[i], z, 2.35);
        }
        blocked++;
      }
    }
  }

  /**
   * Computes ground, elevated ramp/sky-deck, or moving Metro Train rooftop surface height under the player at (x, z=0).
   */
  private getSurfaceHeightAt(x: number): {
    surfaceY: number;
    activePlatform: PlatformEntity | null;
  } {
    let bestY = 0;
    let bestPlat: PlatformEntity | null = null;
    for (const pl of this.platforms) {
      const laneX = laneToWorldX(pl.lane);
      if (Math.abs(x - laneX) > LANE_WIDTH * 0.46) continue;

      // On angled entry ramp: z in [pl.z, pl.z + pl.rampLength]
      if (0 >= pl.z && 0 <= pl.z + pl.rampLength) {
        const t = THREE.MathUtils.clamp(
          1 - (0 - pl.z) / pl.rampLength,
          0,
          1,
        );
        const rampY = t * pl.deckY;
        if (rampY > bestY) {
          bestY = rampY;
          bestPlat = pl;
        }
      } else if (0 < pl.z && 0 >= pl.z - pl.deckLength) {
        // Above or running on flat sky-deck roof
        if (this.playerY >= pl.deckY - 0.62) {
          if (pl.deckY > bestY) {
            bestY = pl.deckY;
            bestPlat = pl;
          }
        }
      }
    }

    // Also allow landing and surfing on top of moving Metro Trains!
    for (const o of this.obstacles) {
      if (o.smashed || !o.roofWalkable) continue;
      const laneX = laneToWorldX(o.lane);
      if (Math.abs(x - laneX) > LANE_WIDTH * 0.46) continue;
      if (0 >= o.z - o.halfZ - 0.3 && 0 <= o.z + o.halfZ + 0.3) {
        if (this.playerY >= o.solidHeight - 0.6) {
          if (o.solidHeight > bestY) {
            bestY = o.solidHeight;
            bestPlat = null;
          }
        }
      }
    }
    return { surfaceY: bestY, activePlatform: bestPlat };
  }

  private attachEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('touchstart', this.handleTouchStart, {
      passive: true,
    });
    canvas.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mountEl);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.titleFrame) this.frameGuardian(this.titleFrame);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleWindowBlur = (): void => {
    this.touchTracking = false;
    this.pause();
  };

  private handleVisibility = (): void => {
    if (document.hidden) this.handleWindowBlur();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const code = e.code;
    if (document.querySelector('dialog[open]')) return;
    if ((code === 'Enter' || code === 'Space') && e.target instanceof HTMLButtonElement) return;

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startRun();
      }
      return;
    }

    if (this.phase === 'paused') {
      if (code === 'Escape' || code === 'KeyP' || code === 'Enter') {
        e.preventDefault();
        this.resume();
      } else if (code === 'KeyR') {
        e.preventDefault();
        this.startRun();
      }
      return;
    }

    if (this.phase === 'gameover') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
        e.preventDefault();
        this.startRun();
      }
      return;
    }

    if (/^(Digit|Numpad)[123]$/.test(code)) {
      e.preventDefault();
      this.chooseLane(clampLane(Number(code.slice(-1)) - 2));
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      e.preventDefault();
      this.shiftLane(-1);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      e.preventDefault();
      this.shiftLane(1);
    } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      this.triggerSlide();
    } else if (code === 'KeyE') {
      e.preventDefault();
      this.triggerPotion();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyF') {
      e.preventDefault();
      this.triggerHoverboard();
    } else if (code === 'KeyQ') {
      e.preventDefault();
      this.replayAudioCue();
    } else if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      this.pause();
    } else if (code === 'KeyR') {
      e.preventDefault();
      this.startRun();
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || e.touches.length === 0) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchTracking = true;
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (!this.touchTracking || e.changedTouches.length === 0) return;
    this.touchTracking = false;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    const dy = e.changedTouches[0].clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 28) return;
    if (absX > absY) {
      this.shiftLane(dx > 0 ? 1 : -1);
    } else if (dy < 0) {
      this.triggerJump();
    } else {
      this.triggerSlide();
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 8);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastNow) / 1000;
      this.lastNow = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      if (this.phase === 'paused' || document.hidden) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }
      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateAnimatedProps(dt: number): void {
    const t = this.elapsedTime;
    for (const prop of this.animatedWorldProps) {
      if (prop.kind === 'spin_z') {
        prop.mesh.rotation.z += dt * prop.speed;
      } else if (prop.kind === 'spin_y') {
        prop.mesh.rotation.y += dt * prop.speed;
        prop.mesh.position.y = prop.baseY + Math.sin(t * 2.2 + prop.phase) * 0.25;
      } else if (prop.kind === 'equalizer') {
        const s = 0.55 + Math.abs(Math.sin(t * prop.speed + prop.phase)) * 0.95;
        prop.mesh.scale.y = s;
      } else if (prop.kind === 'glide_x') {
        prop.mesh.position.x = Math.sin(t * prop.speed + prop.phase) * 14.5;
        prop.mesh.position.y = prop.baseY + Math.sin(t * 1.4 + prop.phase) * 0.25;
      }
    }
  }

  private updateEyeBlink(dt: number): void {
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.6 + Math.random() * 2.4;
    }
    const blinking = this.blinkTimer < 0.11;
    this.guardianRig.eyesGroup.scale.y = blinking ? 0.12 : 1;
  }

  private update(dt: number): void {
    if (this.phase === 'paused') return;
    this.elapsedTime += dt;
    this.updateAnimatedProps(dt);
    this.updateEyeBlink(dt);

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) {
        this.feedback = null;
        this.emitHud(true);
      }
    }
    if (this.missionToastTimer > 0) {
      this.missionToastTimer -= dt;
      if (this.missionToastTimer <= 0) {
        this.missionToast = null;
        this.emitHud(true);
      }
    }
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.eventBanner = null;
        this.emitHud(true);
      }
    }
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.4);
    }
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.2);
    }

    // Update ambient floating daylight motes
    const moteSpeed = this.phase === 'playing' ? this.stats.speed * 0.45 : 1.2;
    for (let i = 0; i < MOTE_COUNT; i++) {
      let y = this.motePositions[i * 3 + 1] + Math.sin(this.elapsedTime * 1.6 + i) * dt * 0.55;
      let z = this.motePositions[i * 3 + 2] + dt * moteSpeed;
      const x =
        this.motePositions[i * 3] +
        Math.cos(this.elapsedTime * 1.2 + i) * dt * 0.35;
      if (y < 0.5) y = 12;
      if (y > 15) y = 1.5;
      if (z > 10) z = -66;
      this.motePositions[i * 3] = x;
      this.motePositions[i * 3 + 1] = y;
      this.motePositions[i * 3 + 2] = z;
    }
    this.motePoints.geometry.attributes.position.needsUpdate = true;

    this.updateParticles(dt);

    if (this.phase === 'title') {
      this.updateTitleShowcase(dt);
      return;
    }

    if (this.phase === 'gameover') {
      this.updateCamera(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt);
      return;
    }

    this.updatePlaying(dt);
    this.updateCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private updateTitleShowcase(dt: number): void {
    const t = this.elapsedTime;
    if (this.titleHopTimer > 0) {
      this.titleHopTimer = Math.max(0, this.titleHopTimer - dt);
    }
    const hopY =
      this.titleHopTimer > 0
        ? Math.sin((this.titleHopTimer / 0.56) * Math.PI) * 0.72
        : 0;
    const hopSpin =
      this.titleHopTimer > 0
        ? (1 - this.titleHopTimer / 0.56) * Math.PI * 2
        : 0;

    this.guardianRig.root.position.set(1.35, 0.16 + hopY * 0.46, -0.4);
    this.guardianRig.root.rotation.set(
      0,
      Math.PI - 0.20 + Math.sin(t * 1.15) * 0.12 + hopSpin,
      0,
    );
    this.guardianRig.bodyGroup.visible = true;
    this.guardianRig.bodyGroup.scale.set(1, 1, 1);
    this.guardianRig.bodyGroup.rotation.set(0, 0, 0);
    this.guardianRig.bodyGroup.position.y = Math.abs(Math.sin(t * 2.5)) * 0.12;

    this.guardianRig.torsoGroup.rotation.set(
      Math.sin(t * 2.5) * 0.04,
      Math.sin(t * 1.4) * 0.09,
      Math.cos(t * 1.4) * 0.03,
    );
    this.guardianRig.head.rotation.set(
      Math.sin(t * 1.7) * 0.05,
      Math.sin(t * 1.05) * 0.14,
      Math.cos(t * 1.2) * 0.05,
    );
    this.guardianRig.headProp.rotation.set(
      Math.sin(t * 3.2) * 0.12,
      0,
      Math.cos(t * 2.4) * 0.1,
    );

    this.guardianRig.leftArm.rotation.set(Math.sin(t * 2.5) * 0.28, 0, -0.24);
    this.guardianRig.rightArm.rotation.set(
      -0.45 + Math.sin(t * 4.2) * 0.22,
      0,
      0.48 + Math.cos(t * 4.2) * 0.14,
    );
    this.guardianRig.leftLeg.rotation.set(0, 0, 0);
    this.guardianRig.rightLeg.rotation.set(0, 0, 0);

    this.guardianRig.scarfTailL.rotation.set(
      0.24 + Math.sin(t * 3.8) * 0.12,
      Math.cos(t * 2.6) * 0.1,
      0.1 + Math.sin(t * 3.1) * 0.08,
    );
    this.guardianRig.scarfTailR.rotation.set(
      0.2 + Math.cos(t * 4.1) * 0.12,
      -Math.sin(t * 2.8) * 0.1,
      -0.08 + Math.cos(t * 3.3) * 0.08,
    );

    this.guardianRig.shieldMesh.visible = this.stats.shields > 0;
    this.guardianRig.shieldMesh.rotation.set(Math.PI / 2 - 0.18, 0, t * 1.4);
    this.guardianRig.potionAuraMesh.visible = false;
    this.guardianRig.hoverboardGroup.visible = false;
    this.guardianRig.feverAuraMesh.visible = false;

    this.contactShadow.position.set(1.35, 0.17, -0.4);
    this.contactShadow.scale.setScalar(Math.max(0.55, 1 - hopY * 0.3));

    const distance = this.titleDistance;
    this.camera.position.set(1.35 + Math.sin(t * 0.42) * 0.13, 1.38 + distance * 0.15, distance - 0.4);
    this.camera.lookAt(1.35, 1.38, -0.4);
  }

  private titleDistance = 5;

  // Frame the actual space left by the menu, including compact and landscape layouts.
  public frameGuardian(rect: DOMRect): void {
    this.titleFrame = rect;
    if (this.phase !== 'title') return;
    const w = this.mountEl.clientWidth, h = this.mountEl.clientHeight;
    if (!w || !h) return;
    const size = Math.max(100, Math.min(rect.height, rect.width));
    this.titleDistance = 3.04 * h / (2 * size * Math.tan(THREE.MathUtils.degToRad(29)));
    this.camera.fov = 58;
    this.camera.setViewOffset(w, h, (w - rect.width) / 2 - rect.left, (h - rect.height) / 2 - rect.top, w, h);
  }

  private chaseDistance(): number {
    return 7.45 + THREE.MathUtils.clamp((0.85 - this.camera.aspect) * 6, 0, 3.3);
  }

  private updatePlaying(dt: number): void {
    this.runTime += dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;

    if (this.stats.potionActiveRemaining > 0) {
      this.stats.potionActiveRemaining = Math.max(
        0,
        this.stats.potionActiveRemaining - dt,
      );
    }
    if (this.stats.hoverboardRemaining > 0) {
      this.stats.hoverboardRemaining = Math.max(
        0,
        this.stats.hoverboardRemaining - dt,
      );
      if (this.stats.hoverboardRemaining === 0) {
        this.stats.hoverboardCooldown = HOVERBOARD_COOLDOWN_SECONDS;
      }
    } else if (this.stats.hoverboardCooldown > 0) {
      this.stats.hoverboardCooldown = Math.max(
        0,
        this.stats.hoverboardCooldown - dt,
      );
    }
    if (this.stats.magnetRemaining > 0) {
      this.stats.magnetRemaining = Math.max(0, this.stats.magnetRemaining - dt);
    }
    if (this.stats.multiplier2xRemaining > 0) {
      this.stats.multiplier2xRemaining = Math.max(
        0,
        this.stats.multiplier2xRemaining - dt,
      );
    }
    if (this.stats.feverRemaining > 0) {
      this.stats.feverRemaining = Math.max(0, this.stats.feverRemaining - dt);
      if (this.stats.feverRemaining === 0) {
        this.sfx.setMusicFever(false);
      }
    }

    const diff = computeDifficultyParams(
      this.stats.distance,
      this.stats.solvedCount,
      this.stats.activeDifficulty,
      this.config.speedPreset,
    );
    const activeGate = this.getNearestUpcomingGate();
    const nearGate = activeGate && activeGate.z > -48 && activeGate.z < -2;
    const isAuditoryGate =
      nearGate &&
      Boolean(activeGate?.question.audioCueNotes || activeGate?.question.audioCueHz);
    const gateFactor = nearGate
      ? Math.min(
          GUARDIANS[this.config.guardianId].gateSlowdownFactor,
          isAuditoryGate ? 0.8 : 1.0,
        )
      : 1.0;
    const potionBoost = this.stats.potionActiveRemaining > 0 ? 1.22 : 1.0;
    const feverBoost = this.stats.feverRemaining > 0 ? 1.12 : 1.0;
    const boostedSpeed = diff.baseSpeed * gateFactor * potionBoost * feverBoost;
    // Leave time for the full melody and enough time to read longer prompts during boosts.
    const targetSpeed = nearGate
      ? Math.min(boostedSpeed, isAuditoryGate || activeGate.question.prompt.length > 14 ? 12 : 17)
      : boostedSpeed;
    this.stats.speed = THREE.MathUtils.damp(this.stats.speed, targetSpeed, 4, dt);

    const stepDist = this.stats.speed * dt;
    this.stats.distance += stepDist;
    const scoreDouble =
      (this.stats.feverRemaining > 0 ? 2 : 1) *
      (this.stats.multiplier2xRemaining > 0 ? 2 : 1);
    this.stats.score += stepDist * 0.9 * this.stats.multiplier * scoreDouble;
    this.stats.bestScore = Math.max(this.stats.bestScore, this.stats.score);

    // Dynamic District Atmosphere Transition as runner advances deeper into the city!
    const nextDistrict = computeDistrictForDistance(this.stats.distance);
    if (nextDistrict !== this.stats.districtIndex) {
      this.stats.districtIndex = nextDistrict;
      this.applyDistrictAtmosphere(nextDistrict);
      this.sfx.playDistrictShift();
      const meta = DISTRICT_META[nextDistrict];
      this.showEventBanner(meta.name, meta.subtitle, 'district');
      this.emitHud(true);
    }

    // Scroll road, bump & ground textures smoothly
    this.roadScrollOffset += stepDist * 0.068;
    this.roadTex.offset.y = this.roadScrollOffset;
    this.roadBumpTex.offset.y = this.roadScrollOffset;
    this.groundTex.offset.y = this.roadScrollOffset * 0.9;

    // Recycle city blocks endlessly
    const recycleZ = 28;
    const farZ = recycleZ - CHUNK_COUNT * CHUNK_LENGTH;
    for (const chunk of this.sceneryChunks) {
      chunk.z += stepDist;
      if (chunk.z > recycleZ) {
        chunk.z += farZ - recycleZ;
      }
      chunk.group.position.z = chunk.z;
    }

    // Move elevated platforms forward first so surface height calculation is exact
    this.updatePlatforms(stepDist);

    // Guard against mid-transition clipping if a solid train/carriage rushed into target lane
    const desiredX = laneToWorldX(this.lane);
    if (
      Math.abs(this.playerX - desiredX) > 0.72 &&
      this.isLaneBlockedBySolid(this.lane, 0.35)
    ) {
      const pushDir: -1 | 1 = this.playerX < desiredX ? 1 : -1;
      const bounceBackLane = clampLane(this.lane - pushDir);
      const blockedLane = this.lane;
      this.lane = bounceBackLane;
      this.triggerSideBump(pushDir, blockedLane);
    }

    // Player lateral lane damping + snappy lateral hop-arc + camera bank
    const targetX = laneToWorldX(this.lane);
    const prevPlayerX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 16, dt);
    const lateralVel = (this.playerX - prevPlayerX) / Math.max(dt, 0.001);
    this.rollLean = THREE.MathUtils.damp(this.rollLean, 0, 10, dt);
    this.camBank = THREE.MathUtils.damp(this.camBank, 0, 7, dt);

    if (this.laneHopTimer > 0) this.laneHopTimer = Math.max(0, this.laneHopTimer - dt);
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    // Compute live floor / ramp / elevated sky-deck surface height!
    const { surfaceY, activePlatform } = this.getSurfaceHeightAt(this.playerX);
    this.currentSurfaceY = surfaceY;

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.isGrounded) {
        this.executeJump();
      }
    }

    // Track elevated platform climbs & smooth drop-offs!
    if (this.isGrounded) {
      if (surfaceY >= this.playerY - 0.35) {
        // Smoothly climb ramp or stay flush on elevated sky-deck
        this.playerY = surfaceY;
        if (
          activePlatform &&
          !activePlatform.climbed &&
          surfaceY >= activePlatform.deckY - 0.18
        ) {
          activePlatform.climbed = true;
          const climbRes = applyPlatformClimb(this.stats);
          this.stats = climbRes.stats;
          this.sfx.playRampBoost();
          this.triggerMissionToastIfCompleted(climbRes.missionJustCompleted);
          this.spawnParticles(this.playerX, this.playerY + 0.3, 0, 0x38e2ff, 12, 5.2);
          this.emitHud(true);
        }
      } else {
        // Stepped off the end/side of an elevated roof deck -> natural gravity drop!
        this.isGrounded = false;
        this.playerVy = 1.5; // Gentle athletic vault off the roof edge
      }
    }

    if (!this.isGrounded) {
      this.playerVy -= GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= surfaceY) {
        this.playerY = surfaceY;
        this.playerVy = 0;
        this.isGrounded = true;
        this.squashX = 1.24;
        this.squashY = 0.76;
        this.propPitchVel += 6.2;
        this.spawnParticles(this.playerX, surfaceY + 0.12, 0.08, 0xeaf6ff, 7, 3.1);
        if (
          activePlatform &&
          !activePlatform.climbed &&
          surfaceY >= activePlatform.deckY - 0.18
        ) {
          activePlatform.climbed = true;
          const climbRes = applyPlatformClimb(this.stats);
          this.stats = climbRes.stats;
          this.sfx.playRampBoost();
          this.triggerMissionToastIfCompleted(climbRes.missionJustCompleted);
          this.emitHud(true);
        }
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    const isSliding = this.slideTimer > 0;
    const desiredSqX = isSliding ? 1.16 : 1;
    const desiredSqY = isSliding ? 0.56 : 1;
    this.squashX = THREE.MathUtils.damp(this.squashX, desiredSqX, 13, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, desiredSqY, 13, dt);

    // Spring-damper follow-through for headProp
    const speedNorm = THREE.MathUtils.clamp((this.stats.speed - 9) / 15, 0, 1);
    const propTargetPitch = isSliding
      ? 0.36
      : !this.isGrounded
        ? THREE.MathUtils.clamp(-this.playerVy * 0.032, -0.34, 0.34)
        : 0.1 + speedNorm * 0.12;
    const springForce =
      (propTargetPitch - this.propPitch) * 68 - this.propPitchVel * 9.5;
    this.propPitchVel += springForce * dt;
    this.propPitch = THREE.MathUtils.clamp(
      this.propPitch + this.propPitchVel * dt,
      -0.48,
      0.55,
    );

    // Distance-synced stride
    this.runCycle += stepDist * 1.48;
    const swing = Math.sin(this.runCycle);
    const bounce =
      this.isGrounded && !isSliding ? Math.abs(Math.cos(this.runCycle)) * 0.14 : 0;

    const hopLift =
      this.isGrounded && !isSliding && this.laneHopTimer > 0
        ? Math.sin((this.laneHopTimer / 0.22) * Math.PI) * 0.42
        : 0;
    const celebrateLift =
      this.isGrounded && this.celebrateTimer > 0
        ? Math.sin((this.celebrateTimer / 0.54) * Math.PI) * 0.38
        : 0;
    const visualY = this.playerY + hopLift + celebrateLift;

    // Footstep dust puffs & slide sparks
    if (this.isGrounded && !isSliding) {
      this.footstepAccum += stepDist;
      if (this.footstepAccum >= 2.35) {
        this.footstepAccum = 0;
        this.footstepSide = this.footstepSide === 1 ? -1 : 1;
        this.spawnParticles(
          this.playerX + this.footstepSide * 0.22,
          this.playerY + 0.08,
          0.26,
          0xf2f7ff,
          2,
          2.0,
        );
      }
    } else if (this.isGrounded && isSliding) {
      this.slideDustAccum += dt;
      if (this.slideDustAccum >= 0.065) {
        this.slideDustAccum = 0;
        this.spawnParticles(this.playerX, this.playerY + 0.08, 0.35, 0xffe48a, 2, 2.4);
      }
    }

    this.guardianRig.root.position.set(this.playerX, visualY, 0);
    this.guardianRig.root.rotation.set(
      0,
      THREE.MathUtils.clamp(-lateralVel * 0.022, -0.22, 0.22),
      this.rollLean,
    );

    const celebrateSpin =
      this.celebrateTimer > 0
        ? (1 - this.celebrateTimer / 0.54) * Math.PI * 2
        : 0;
    this.guardianRig.bodyGroup.rotation.set(0, celebrateSpin, 0);
    this.guardianRig.bodyGroup.scale.set(this.squashX, this.squashY, 1);
    this.guardianRig.bodyGroup.position.y = bounce;

    const stumbleRecoil =
      this.stumbleTimer > 0
        ? Math.sin((this.stumbleTimer / 0.34) * Math.PI) * 0.42
        : 0;

    const isSurfing = this.stats.hoverboardRemaining > 0;
    const surfLift = isSurfing ? 0.24 + Math.sin(this.elapsedTime * 7) * 0.05 : 0;

    if (this.celebrateTimer > 0.08) {
      this.guardianRig.torsoGroup.rotation.set(-0.08, 0, 0);
      this.guardianRig.head.rotation.set(-0.1, 0, 0);
      this.guardianRig.leftArm.rotation.set(-1.35, 0, 0.45);
      this.guardianRig.rightArm.rotation.set(-1.35, 0, -0.45);
      this.guardianRig.leftLeg.rotation.set(0.35, 0, 0);
      this.guardianRig.rightLeg.rotation.set(-0.35, 0, 0);
    } else if (isSliding) {
      this.guardianRig.torsoGroup.rotation.set(-0.56 + stumbleRecoil, 0, 0);
      this.guardianRig.head.rotation.set(0.38, 0, 0);
      this.guardianRig.leftArm.rotation.set(0.82, 0, 0.34);
      this.guardianRig.rightArm.rotation.set(0.82, 0, -0.34);
      this.guardianRig.leftLeg.rotation.set(-0.68, 0, 0);
      this.guardianRig.rightLeg.rotation.set(0.55, 0, 0);
    } else if (isSurfing) {
      // Stylish Subway Surfers Hoverboard surfing stance!
      this.guardianRig.torsoGroup.rotation.set(-0.12 + stumbleRecoil, 0.46, 0.08);
      this.guardianRig.head.rotation.set(0.05, -0.42, 0);
      this.guardianRig.leftArm.rotation.set(-0.25, 0, 0.78);
      this.guardianRig.rightArm.rotation.set(0.22, 0, -0.78);
      this.guardianRig.leftLeg.rotation.set(0.24, 0, 0.16);
      this.guardianRig.rightLeg.rotation.set(-0.24, 0, -0.16);
    } else if (!this.isGrounded) {
      const airPitch = THREE.MathUtils.clamp(this.playerVy * 0.025, -0.26, 0.24);
      this.guardianRig.torsoGroup.rotation.set(-0.14 + airPitch + stumbleRecoil, 0, 0);
      this.guardianRig.head.rotation.set(-airPitch * 0.5, 0, 0);
      this.guardianRig.leftArm.rotation.set(-0.92, 0, 0.38);
      this.guardianRig.rightArm.rotation.set(-0.92, 0, -0.38);
      this.guardianRig.leftLeg.rotation.set(0.68, 0, 0);
      this.guardianRig.rightLeg.rotation.set(-0.38, 0, 0);
    } else {
      this.guardianRig.torsoGroup.rotation.set(
        -0.14 - speedNorm * 0.1 + stumbleRecoil,
        swing * 0.15,
        -swing * 0.04,
      );
      this.guardianRig.head.rotation.set(
        0.09 + Math.abs(swing) * 0.04,
        -swing * 0.07,
        swing * 0.03,
      );
      this.guardianRig.leftLeg.rotation.set(swing * 0.96, 0, 0);
      this.guardianRig.rightLeg.rotation.set(-swing * 0.96, 0, 0);
      this.guardianRig.leftArm.rotation.set(-swing * 0.86, 0, 0.14);
      this.guardianRig.rightArm.rotation.set(swing * 0.86, 0, -0.14);
    }

    this.guardianRig.bodyGroup.position.y = (isSurfing ? 0 : bounce) + surfLift;

    this.guardianRig.headProp.rotation.set(
      this.propPitch,
      0,
      THREE.MathUtils.clamp(-lateralVel * 0.035, -0.26, 0.26),
    );
    this.guardianRig.accessory.rotation.x = 0.08 + Math.abs(swing) * 0.12;
    const flutterFreq = 10 + speedNorm * 8;
    const scarfBaseLift = 0.36 + speedNorm * 0.32 + (isSliding ? 0.25 : 0);
    const scarfSideLag = THREE.MathUtils.clamp(-lateralVel * 0.045, -0.42, 0.42);
    this.guardianRig.scarfTailL.rotation.set(
      scarfBaseLift + Math.sin(this.elapsedTime * flutterFreq) * 0.24,
      scarfSideLag,
      0.14 + Math.cos(this.elapsedTime * flutterFreq * 0.85) * 0.14,
    );
    this.guardianRig.scarfTailR.rotation.set(
      scarfBaseLift + Math.cos(this.elapsedTime * flutterFreq * 1.08) * 0.24,
      scarfSideLag,
      -0.14 + Math.sin(this.elapsedTime * flutterFreq * 0.92) * 0.14,
    );

    const blinkVisible =
      this.invulnerableTimer <= 0 ||
      Math.floor(this.invulnerableTimer * 18) % 2 === 0;
    this.guardianRig.bodyGroup.visible = blinkVisible;

    this.guardianRig.shieldMesh.visible = this.stats.shields > 0;
    this.guardianRig.shieldMesh.rotation.set(
      Math.PI / 2 - 0.18, Math.sin(this.runTime * 3) * 0.22, this.runTime * 1.6,
    );
    this.guardianRig.potionAuraMesh.visible =
      this.stats.potionActiveRemaining > 0;
    this.guardianRig.potionAuraMesh.rotation.z += dt * 4.5;

    // Aero-Tabla & Knowledge Fever visual effects + jet trails!
    this.guardianRig.hoverboardGroup.visible = isSurfing;
    if (isSurfing) {
      this.guardianRig.hoverboardGroup.position.y = surfLift * 0.45;
      this.guardianRig.hoverboardGroup.rotation.z = this.rollLean * 0.8;
      this.hoverTrailAccum += dt;
      if (this.hoverTrailAccum >= 0.055) {
        this.hoverTrailAccum = 0;
        const accent = GUARDIANS[this.config.guardianId].palette.accent;
        this.spawnParticles(this.playerX, visualY + 0.18, 0.9, accent, 2, 2.8);
      }
    }
    const isFever = this.stats.feverRemaining > 0;
    this.guardianRig.feverAuraMesh.visible = isFever;
    if (isFever) {
      this.guardianRig.feverAuraMesh.rotation.z -= dt * 5.2;
      if (Math.random() < dt * 18) {
        this.spawnParticles(this.playerX, visualY + 0.9, 0.3, 0xffe45e, 1, 3.4);
      }
    }

    // Grounded contact shadow tracks elevated rooftop decks seamlessly!
    const heightAboveSurface = Math.max(0, visualY - this.currentSurfaceY);
    const shadowScale = Math.max(0.35, 1 - heightAboveSurface * 0.18);
    this.contactShadow.position.set(
      this.playerX,
      this.currentSurfaceY + 0.042,
      0,
    );
    this.contactShadow.scale.setScalar(shadowScale);

    // Spawning cadence: Educational Gates, Elevated Sky-Decks, Turbo Boost Pads, and Obstacles
    this.distanceSincePlatform += stepDist;
    if (this.runTime > 4.5 && this.distanceSincePlatform >= 38) {
      this.distanceSincePlatform = 0;
      const laneOptions: LaneIndex[] = [-1, 0, 1];
      const platLane = laneOptions[Math.floor(Math.random() * 3)];
      this.spawnElevatedPlatform(platLane, -82);
    }

    this.distanceSinceBoostPad += stepDist;
    if (this.runTime > 6.5 && this.distanceSinceBoostPad >= 54) {
      this.distanceSinceBoostPad = 0;
      const laneOptions: LaneIndex[] = [-1, 0, 1];
      const padLane = laneOptions[Math.floor(Math.random() * 3)];
      this.spawnBoostPad(padLane, -84);
    }

    const obstacleSpacing =
      this.config.speedPreset === 'entrenamiento'
        ? 25
        : this.config.speedPreset === 'tranquilo'
          ? 20.5
          : this.config.speedPreset === 'normal'
            ? 16.5
            : 14.5;
    this.distanceSinceObstacle += stepDist;
    if (this.runTime > 2.8 && this.distanceSinceObstacle >= obstacleSpacing) {
      this.distanceSinceObstacle = 0;
      if (Math.random() < diff.obstacleSpawnChance) {
        this.spawnObstacleWave(-78, diff.droneChance, diff.tramChance);
      }
    }

    this.updateBoostPads(stepDist);
    this.updatePhasePortals(dt, stepDist);
    this.updateBossDrone(dt);
    this.updatePickups(dt, stepDist);
    this.updateObstacles(dt, stepDist);
    if (this.phase !== 'playing') return;
    this.updateMathGates(dt, stepDist);
    // Wait for the previous result before choosing the topic, review and world.
    if (this.phase === 'playing' && !this.getNearestUpcomingGate()) {
      this.spawnMathGate(-this.nextGateInterval);
      this.nextGateInterval = diff.gateIntervalMeters;
      this.emitHud(true);
    }
  }

  private updatePhasePortals(dt: number, stepDist: number): void {
    for (let i = this.phasePortals.length - 1; i >= 0; i--) {
      const pp = this.phasePortals[i];
      pp.z += stepDist;
      pp.group.position.z = pp.z;
      pp.spinRing.rotation.z += dt * 1.2;

      if (!pp.passed && pp.z >= -0.4) {
        pp.passed = true;
        this.spawnParticles(this.playerX, this.playerY + 1.8, 0, 0xffe46b, 22, 8.5);
        this.spawnParticles(this.playerX, this.playerY + 1.4, 0, 0x38e2ff, 14, 7.2);
      }

      if (pp.z > 14) {
        this.retireModel(pp.group);
        pp.bannerTex.dispose();
        this.phasePortals.splice(i, 1);
      }
    }
  }

  private updateBoostPads(stepDist: number): void {
    for (let i = this.boostPads.length - 1; i >= 0; i--) {
      const bp = this.boostPads[i];
      bp.z += stepDist;
      bp.group.position.z = bp.z;

      if (!bp.triggered && Math.abs(bp.z) < 1.35) {
        const laneX = laneToWorldX(bp.lane);
        if (Math.abs(this.playerX - laneX) < 1.05 && this.playerY < 0.75) {
          bp.triggered = true;
          this.isGrounded = false;
          this.playerVy = 21.5;
          this.slideTimer = 0;
          this.squashX = 0.78;
          this.squashY = 1.32;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.25);
          this.stats = applyBoostPad(this.stats);
          this.sfx.playBoostPad();
          this.showEventBanner('¡SALTO TURBO!', '+85 pts · ¡Atrapa las monedas del cielo!', 'boost');
          this.spawnParticles(this.playerX, 0.3, 0, 0x38e2ff, 22, 9.0);
          this.emitHud(true);
        }
      }

      if (bp.z > 12) {
        this.retireModel(bp.group);
        this.boostPads.splice(i, 1);
      }
    }
  }

  private updateBossDrone(dt: number): void {
    if (!this.bossMesh) return;
    if (this.bossActive) {
      const targetX = Math.sin(this.elapsedTime * 1.35) * 2.8;
      const targetY = 5.4 + Math.sin(this.elapsedTime * 2.8) * 0.45;
      this.bossMesh.position.x = THREE.MathUtils.damp(this.bossMesh.position.x, targetX, 3.2, dt);
      this.bossMesh.position.y = THREE.MathUtils.damp(this.bossMesh.position.y, targetY, 3.2, dt);
      this.bossMesh.position.z = THREE.MathUtils.damp(this.bossMesh.position.z, -24, 2.5, dt);
      const crown = this.bossMesh.getObjectByName('bossCrown');
      if (crown) crown.rotation.z += dt * 4.5;
    } else if (this.bossFlyAwayTimer > 0) {
      this.bossFlyAwayTimer -= dt;
      this.bossMesh.position.y += dt * 16;
      this.bossMesh.position.z -= dt * 20;
      this.bossMesh.rotation.y += dt * 10;
      if (this.bossFlyAwayTimer <= 0) {
        this.retireModel(this.bossMesh);
        this.bossMesh = null;
      }
    }
  }

  private updatePlatforms(stepDist: number): void {
    for (let i = this.platforms.length - 1; i >= 0; i--) {
      const pl = this.platforms[i];
      pl.z += stepDist;
      pl.group.position.z = pl.z;

      // Clean up platform once its back edge passes behind the camera
      if (pl.z - pl.deckLength > 14) {
        this.retireModel(pl.group);
        this.platforms.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number, stepDist: number): void {
    const guardian = GUARDIANS[this.config.guardianId];
    const magnetRadius =
      this.stats.magnetRemaining > 0 || this.stats.feverRemaining > 0
        ? 11.5
        : this.stats.potionActiveRemaining > 0
          ? 5.8
          : guardian.coinMagnetRadius;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.z += stepDist;
      p.group.rotation.y += dt * 3.1;
      p.group.position.z = p.z;
      p.group.position.y = p.baseY + Math.sin(this.elapsedTime * 4 + i) * 0.14;

      if (!p.collected) {
        const dx = this.playerX - p.group.position.x;
        const dy = this.playerY + 0.9 - p.group.position.y;
        const dz = -p.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (p.kind === 'coin' && distSq < magnetRadius * magnetRadius && p.z > -16) {
          p.group.position.x = THREE.MathUtils.damp(
            p.group.position.x,
            this.playerX,
            12,
            dt,
          );
          p.group.position.y = THREE.MathUtils.damp(
            p.group.position.y,
            this.playerY + 0.9,
            12,
            dt,
          );
        }

        if (distSq < 1.42 * 1.42) {
          p.collected = true;
          p.group.visible = false;
          if (p.kind === 'coin') {
            const cRes = applyCoinPickup(this.stats);
            this.stats = cRes.stats;
            this.sfx.playCoin(this.stats.streak);
            this.triggerMissionToastIfCompleted(cRes.missionJustCompleted);
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0xffd54f,
              6,
              4.2,
            );
          } else if (p.kind === 'magnet') {
            this.stats = applyMagnetPickup(this.stats);
            this.sfx.playMagnetPickup();
            this.showEventBanner('¡IMÁN DE MONEDAS!', 'Atrae todas las monedas · 9s', 'boost');
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0x38e2ff,
              16,
              6.2,
            );
          } else if (p.kind === 'shield') {
            this.stats = applyShieldPickup(this.stats);
            this.sfx.playShieldPickup();
            this.showEventBanner('¡ESCUDO ENERGÉTICO!', '+1 protección contra golpes', 'boost');
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0x38e2ff,
              18,
              6.6,
            );
          } else if (p.kind === 'crate') {
            const crateRes = applyMysteryCratePickup(this.stats, Math.random());
            this.stats = crateRes.stats;
            this.sfx.playCrateOpen();
            this.showEventBanner(crateRes.rewardTitle, crateRes.rewardSubtitle, 'fever');
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0xffd54f,
              22,
              7.8,
            );
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0xa855f7,
              12,
              6.0,
            );
          } else if (p.kind === 'multiplier2x') {
            this.stats = applyMultiplier2xPickup(this.stats);
            this.sfx.playMultiplier2xPickup();
            this.showEventBanner('¡ESTRELLA ×2 PUNTOS!', 'Puntuación doble durante 10 segundos', 'fever');
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0xffe45e,
              18,
              7.2,
            );
          } else {
            this.stats = applyPotionPickup(this.stats);
            this.sfx.playPotionPickup();
            this.spawnParticles(
              p.group.position.x,
              p.group.position.y,
              0,
              0xff3b5c,
              12,
              5.5,
            );
          }
          this.emitHud(true);
        }
      }

      if (p.z > 10 || p.collected) {
        this.retireModel(p.group);
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateObstacles(dt: number, stepDist: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      const prevZ = o.z;
      o.z += stepDist * o.speedMultiplier;
      o.group.position.z = o.z;

      // Animate moving hover-drone patrol oscillation & rotor spin!
      if (o.kind === 'drone' && !o.smashed) {
        o.x = Math.sin(this.elapsedTime * o.moveSpeed + o.movePhase) * o.moveAmp;
        o.group.position.x = o.x;
        o.group.position.y = Math.sin(this.elapsedTime * 5 + o.movePhase) * 0.14;
        const rotor = o.group.getObjectByName('droneRotor');
        if (rotor) rotor.rotation.y += dt * 22;
      } else if (o.kind === 'laser' && !o.smashed) {
        const bL = o.group.getObjectByName('laserBeaconL');
        const bR = o.group.getObjectByName('laserBeaconR');
        if (bL) bL.rotation.y += dt * 6;
        if (bR) bR.rotation.y -= dt * 6;
        const pulse = 0.85 + Math.sin(this.elapsedTime * 16) * 0.22;
        const low = o.group.getObjectByName('laserBeamLow');
        const high = o.group.getObjectByName('laserBeamHigh');
        if (low) low.scale.set(pulse, 1, pulse);
        if (high) high.scale.set(pulse, 1, pulse);
      }

      if (o.smashed) {
        o.smashVy -= 28 * dt;
        o.group.position.y += o.smashVy * dt;
        o.group.position.x += o.smashVx * dt;
        o.group.rotation.x += dt * 8;
        o.group.rotation.z += dt * 6;
      }

      // Swept Z overlap check prevents high-speed tunneling through any obstacle or oncoming train!
      const zOverlap =
        prevZ - o.halfZ <= 0.45 && o.z + o.halfZ >= -0.45;

      if (!o.hit && !o.smashed && zOverlap) {
        const obsX = o.kind === 'drone' ? o.x : laneToWorldX(o.lane);
        const laneDist = Math.abs(this.playerX - obsX);
        if (laneDist < 0.96) {
          let collided = false;
          if (o.kind === 'hurdle') {
            collided = this.playerY < 0.88;
          } else if (o.kind === 'laser') {
            collided = this.playerY < 1.18;
          } else if (o.kind === 'arch') {
            collided = this.slideTimer <= 0 && this.playerY < 1.95;
          } else if (o.kind === 'drone') {
            collided = this.playerY < 1.6 && this.slideTimer <= 0;
          } else if (o.kind === 'tram') {
            collided = this.playerY < o.solidHeight - 0.48;
          } else {
            collided = this.playerY < o.solidHeight - 0.35;
          }

          if (collided) {
            o.hit = true;
            if (
              this.stats.potionActiveRemaining > 0 ||
              this.stats.hoverboardRemaining > 0
            ) {
              o.smashed = true;
              o.smashVy = 11.5;
              o.smashVx = (Math.random() < 0.5 ? -1 : 1) * 9.5;
              const res = applyDamage(this.stats, true);
              this.stats = res.stats;
              if (res.hoverboardSaved) {
                this.invulnerableTimer = 1.1;
                this.hitstopTimer = 0.05;
                this.sfx.playHoverboardCrash();
                this.showEventBanner(
                  '¡AERO-TABLA TE SALVÓ!',
                  'Racha intacta · +75 pts',
                  'boost',
                );
              } else {
                this.sfx.playSmash();
              }
              this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.42);
              this.spawnParticles(o.group.position.x, 1.1, 0, 0x38e2ff, 18, 8.2);
              this.emitHud(true);
            } else {
              // Solid physical deflection so the guardian NEVER ghosts through a train or barricade!
              if (o.isSolidSide) {
                const escapeLane = this.findNearestOpenLane(o.lane);
                if (escapeLane !== null) {
                  this.lane = escapeLane;
                  this.rollLean = (escapeLane > o.lane ? -1 : 1) * 0.48;
                } else {
                  o.smashed = true;
                  o.smashVy = 9.0;
                  o.smashVx = (Math.random() < 0.5 ? -1 : 1) * 8.5;
                }
              }

              if (this.invulnerableTimer <= 0) {
                const res = applyDamage(this.stats, true);
                this.stats = res.stats;
                this.invulnerableTimer = 1.35;
                this.stumbleTimer = 0.34;
                this.hitstopTimer = 0.055;
                this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.62);
                this.hitFlash = this.stats.trainingMode ? 0.3 : 0.85;
                this.sfx.playObstacleHit();
                this.spawnParticles(
                  this.playerX,
                  this.playerY + 1.0,
                  0,
                  res.shieldConsumed || this.stats.trainingMode ? 0x38e2ff : 0xff5454,
                  18,
                  7.4,
                );
                if (res.gameOver) {
                  this.triggerGameOver();
                } else {
                  this.emitHud(true);
                }
              } else if (o.isSolidSide) {
                this.sfx.playSideBump();
                this.stumbleTimer = 0.24;
              }
            }
          }
        }
      }

      if (o.z - o.halfZ > 12) {
        this.retireModel(o.group);
        this.obstacles.splice(i, 1);
      }
    }
  }

  private updateMathGates(dt: number, stepDist: number): void {
    for (let i = this.mathGates.length - 1; i >= 0; i--) {
      const g = this.mathGates[i];
      g.z += stepDist;
      g.visual.group.position.z = g.z;

      const baseMedY = g.visual.mechanic === 'collect' ? 2.55 : 2.25;
      g.visual.medallions.forEach((med, idx) => {
        med.position.y = baseMedY + Math.sin(this.elapsedTime * 3.4 + idx * 1.1) * 0.14;
      });
      g.visual.orbs.forEach((orb, idx) => {
        orb.rotation.y += dt * 2.8;
        orb.position.y = 1.08 + Math.sin(this.elapsedTime * 4.2 + idx * 1.3) * 0.16;
      });

      // Play musical melody or note cue with generous clear lead-in distance!
      if (!g.resolved && !g.audioCuePlayed && !this.sfx.isMuted() && g.z > -48 && g.z < -2) {
        if (g.question.audioCueNotes && g.question.audioCueNotes.length > 0) {
          g.audioCuePlayed = true;
          this.sfx.playMelodyCue(g.question.audioCueNotes);
        } else if (g.question.audioCueHz) {
          g.audioCuePlayed = true;
          this.sfx.playMusicalNote(g.question.audioCueHz);
        }
      }

      if (!g.resolved && g.z >= -0.35) {
        g.resolved = true;
        // A last-moment input counts even while the lateral animation is catching up.
        const chosenLane = this.lane;
        const chosenValue = g.question.choices[chosenLane + 1];
        const isCorrect = chosenLane === g.question.correctLane;

        const res = applyMathGateResult(
          this.stats,
          this.config.guardianId,
          isCorrect,
          {
            question: g.question,
            subject: g.question.subject,
            prompt: g.question.prompt,
            fullEquation: g.question.fullAnswerText,
            chosen: chosenValue,
            correct: g.question.correctLabel,
          },
          Boolean(g.question.isReview),
          this.adventurePlan,
        );
        this.stats = res.stats;

        // Hide collected medallion & orb in passed lane
        g.visual.medallions[chosenLane + 1].visible = false;
        if (g.visual.orbs[chosenLane + 1]) {
          g.visual.orbs[chosenLane + 1].visible = false;
        }

        this.feedback = {
          id: this.feedbackIdCounter++,
          correct: isCorrect,
          isReview: g.question.isReview,
          equation: g.question.fullAnswerText,
          points: res.pointsAwarded,
          shieldSaved: res.shieldConsumed,
          lifeLostFromMistakes: res.lifeLostFromMistakes,
          mistakesCount: res.mistakesCount,
        };
        this.feedbackTimer = isCorrect ? 1.9 : 2.8;

        if (isCorrect) {
          // If this was an adaptive review question, clear it from the queue!
          if (g.question.isReview) {
            this.reviewQueue = this.reviewQueue.filter(
              (rq) => rq.prompt !== g.question.prompt,
            );
          }

          // Damage active District Mega-Boss Drone!
          if (this.bossActive && this.bossMesh) {
            this.bossHp = Math.max(0, this.bossHp - 1);
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
            this.spawnParticles(
              this.bossMesh.position.x,
              this.bossMesh.position.y,
              this.bossMesh.position.z + 2,
              0xffe066,
              26,
              10.5,
            );
            if (this.bossHp === 0) {
              this.bossActive = false;
              this.bossFlyAwayTimer = 1.5;
              this.stats = applyBossDefeated(this.stats);
              this.sfx.playBossDefeat();
              this.sfx.setMusicFever(true);
              this.showEventBanner(
                '¡DRON-JEFE DERROTADO!',
                '+400 pts · +120 XP · ¡Fiebre de Saber!',
                'fever',
              );
            }
          }

          // Adventure Mode: Live Phase or World Transition!
          if (res.phaseAdvanced && res.nextWorldId && res.nextPhaseLabel) {
            const nextWorld = GUARDIANS[res.nextWorldId];
            const accentHexStr = `#${nextWorld.palette.accent.toString(16).padStart(6, '0')}`;
            if (res.worldChanged) {
              this.sfx.playWorldPortalTransition();
              this.applyWorldTheme(res.nextWorldId);
              this.applyDistrictAtmosphere(this.stats.districtIndex);
              this.sfx.startMusic(nextWorld.biome);
              // Clear immediate obstacles ahead so the world transition portal feels dramatic and fair
              for (let oi = this.obstacles.length - 1; oi >= 0; oi--) {
                if (this.obstacles[oi].z > -54 && this.obstacles[oi].z < -1) {
                  this.retireModel(this.obstacles[oi].group);
                  this.obstacles.splice(oi, 1);
                }
              }
              this.spawnPhasePortalArch(
                `¡MUNDO DE ${nextWorld.name.toUpperCase()}!`,
                `Fase ${this.stats.phaseIndex + 1} · ${res.nextPhaseLabel}`,
                accentHexStr,
                -30,
              );
              this.showEventBanner(
                `¡NUEVO MUNDO · ${nextWorld.world.toUpperCase()}!`,
                `Fase ${this.stats.phaseIndex + 1}: ${res.nextPhaseLabel} · +500 pts`,
                'district',
              );
            } else {
              this.sfx.playPhaseAdvance();
              this.spawnPhasePortalArch(
                `¡FASE ${this.stats.phaseIndex + 1}!`,
                res.nextPhaseLabel,
                accentHexStr,
                -28,
              );
              this.showEventBanner(
                `¡FASE SUPERADA! +300 pts`,
                `Ahora: ${res.nextPhaseLabel}`,
                'boost',
              );
            }
            this.spawnParticles(this.playerX, this.playerY + 2.2, 0, nextWorld.palette.accent, 26, 9.2);
          } else if (res.feverJustTriggered) {
            this.sfx.playFeverIgnite();
            this.sfx.setMusicFever(true);
            this.showEventBanner(
              '¡FIEBRE DE SABER! ×2',
              'Racha ×3 · Imán automático y doble puntuación',
              'fever',
            );
          } else {
            this.sfx.playCorrectGate();
          }

          this.triggerMissionToastIfCompleted(res.missionJustCompleted);
          this.celebrateTimer = 0.54;
          this.squashX = 0.88;
          this.squashY = 1.18;
          this.propPitchVel -= 5.5;
          this.spawnParticles(this.playerX, this.playerY + 1.9, 0, 0xffe066, 24, 8.4);
          this.spawnParticles(this.playerX, this.playerY + 1.5, 0, 0x45f59e, 12, 6.4);
        } else {
          // Academic mistake: queue for spaced-repetition AND lose 1 life every 4 mistakes!
          if (!this.reviewQueue.some((rq) => rq.prompt === g.question.prompt)) {
            this.reviewQueue.push({ ...g.question });
            if (this.reviewQueue.length > 4) this.reviewQueue.shift();
          }
          if (res.lifeLostFromMistakes) {
            this.hitFlash = 0.88;
            this.stumbleTimer = 0.38;
            this.hitstopTimer = 0.055;
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
            this.sfx.playObstacleHit();
            this.spawnParticles(this.playerX, this.playerY + 1.5, 0, 0xff4455, 22, 8.0);
            this.showEventBanner(
              `¡${ACADEMIC_MISTAKES_PER_LIFE} FALLOS ACUMULADOS!`,
              'Pierdes 1 vida · ¡Ánimo, el siguiente será tuyo!',
              'boss',
            );
            if (res.gameOver) {
              this.triggerGameOver();
              return;
            }
          } else {
            this.sfx.playWrongGate();
            this.stumbleTimer = 0.24;
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.28);
            this.spawnParticles(this.playerX, this.playerY + 1.5, 0, 0xffb347, 14, 5.5);
          }
        }

      }

      if (g.z > 14) {
        this.retireModel(g.visual.group);
        g.visual.textures.forEach((t) => t.dispose());
        this.mathGates.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const slot = this.particles[i];
      if (!slot.active) continue;
      anyDirty = true;
      slot.life += dt;
      if (slot.life >= slot.maxLife) {
        slot.active = false;
        _dummyObj.position.set(0, -100, 0);
        _dummyObj.scale.setScalar(0.001);
        _dummyObj.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
        continue;
      }

      slot.vy -= 14 * dt;
      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;
      slot.z += slot.vz * dt;
      const t = 1 - slot.life / slot.maxLife;
      _dummyObj.position.set(slot.x, slot.y, slot.z);
      _dummyObj.rotation.set(slot.life * 6, slot.life * 5, 0);
      _dummyObj.scale.setScalar(slot.scale * t);
      _dummyObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
      this.particleMesh.setColorAt(i, slot.color);
    }

    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateCamera(dt: number): void {
    const shakeAmt = this.cameraTrauma * this.cameraTrauma;
    const shakeX = (Math.random() - 0.5) * 0.45 * shakeAmt;
    const shakeY = (Math.random() - 0.5) * 0.34 * shakeAmt;

    // Subway Surfers City elevated chase camera: tracks vertical ramps/platforms smoothly
    _camTargetPos.set(
      this.playerX * 0.46 + shakeX,
      4.55 + this.playerY * 0.65 + shakeY,
      this.chaseDistance(),
    );
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-8.5 * dt));

    _camLookAt.set(
      this.playerX * 0.28,
      1.6 + this.playerY * 0.52,
      -17,
    );
    this.camera.lookAt(_camLookAt);
    this.camera.rotation.z += this.camBank;

    // Dynamic FOV expansion during Potion Rush, Fever Mode, or high-altitude sprint
    const speedFov = THREE.MathUtils.clamp((this.stats.speed - 11) * 0.25, 0, 3.5);
    const targetFov =
      this.stats.potionActiveRemaining > 0 || this.stats.feverRemaining > 0
        ? 64.5
        : 58 + speedFov;
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 6, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private triggerGameOver(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'gameover';
    document.body.dataset.state = 'gameover';
    this.sfx.stopMusic();
    this.sfx.playGameOver();
    this.progress = saveProgress(this.stats, this.progress);
    this.stats.bestScore = Math.max(this.stats.bestScore, this.progress.bestScore);
    this.emitHud(true);
  }

  private getNearestUpcomingGate(): MathGateEntity | null {
    let best: MathGateEntity | null = null;
    for (const g of this.mathGates) {
      if (!g.resolved && g.z < 0 && g.z > -78) {
        if (!best || g.z > best.z) {
          best = g;
        }
      }
    }
    return best;
  }

  private emitHud(force: boolean): void {
    if (!force && this.disposed) return;
    const gate = this.getNearestUpcomingGate();
    const questionProgress = gate
      ? THREE.MathUtils.clamp(1 + gate.z / gate.startDistance, 0, 1)
      : 0;

    this.onHudUpdate({
      phase: this.phase,
      lane: this.lane,
      guardianId: this.config.guardianId,
      stats: {
        ...this.stats,
        mission: { ...this.stats.mission },
        subjectBreakdown: {
          math: { ...this.stats.subjectBreakdown.math },
          music: { ...this.stats.subjectBreakdown.music },
          euskara: { ...this.stats.subjectBreakdown.euskara },
        },
        missedEquations: [...this.stats.missedEquations],
      },
      progress: {
        ...this.progress,
        subjectMastery: {
          math: { ...this.progress.subjectMastery.math },
          music: { ...this.progress.subjectMastery.music },
          euskara: { ...this.progress.subjectMastery.euskara },
        },
      },
      activeQuestion: gate ? gate.question : null,
      questionProgress,
      feedback: this.feedback ? { ...this.feedback } : null,
      missionToast: this.missionToast ? { ...this.missionToast } : null,
      eventBanner: this.eventBanner ? { ...this.eventBanner } : null,
      bossState: this.bossActive
        ? {
            active: true,
            hp: this.bossHp,
            maxHp: this.bossMaxHp,
            name: 'Dron-Jefe del Distrito',
          }
        : null,
      muted: this.sfx.isMuted(),
      musicEnabled: this.sfx.isMusicEnabled(),
      hitFlash: this.hitFlash,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.sfx.stopMusic();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver?.disconnect();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('touchstart', this.handleTouchStart);
    canvas.removeEventListener('touchend', this.handleTouchEnd);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearDynamicEntities();
    this.roadTex?.dispose();
    this.roadBumpTex?.dispose();
    this.skyDomeMat?.map?.dispose();
    this.groundTex?.dispose();
    this.scene.environment?.dispose();
    this.retireModel(this.scene);
    this.renderer.dispose();
    if (canvas.parentElement === this.mountEl) {
      this.mountEl.removeChild(canvas);
    }
  }
}
