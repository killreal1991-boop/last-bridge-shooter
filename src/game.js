import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  BRIDGE_WIDTH,
  PLAYER_HALF_LIMIT,
  RUN_SPEED,
  THEMES,
  TIME_OF_DAY_PRESETS,
  WEATHER_PRESETS,
  WEAPONS,
  loadSave
} from './config.js';
import { getLevelConfig } from './levels.js';
import {
  HERO_DEFS,
  computeLiveMiniBossHp,
  computeLiveWaveDirective,
  formatBigNumber,
  getAdaptiveChallengeProfile,
  getFullPlayerStats,
  getSelectedPerk
} from './meta.js';
import {
  createBridgeSegment,
  createSoldierMesh,
  createHeroLeaderMesh,
  createGateMesh,
  updateGateVisual,
  createObstacleMesh,
  updateObstacleLabel,
  createMotoMesh,
  createBiplaneMesh,
  createHelicopterMesh,
  createBossMesh,
  updateBossBar,
  getSpriteTexture
} from './models.js';
import { createOceanMesh, updateOcean } from './ocean.js';
import * as Textures from './textures.js';
import {
  createSkyDomeTexture,
  getWaterTexture,
  getGatePatternTexture
} from './textures.js';
import { EffectsManager } from './effects.js';
import { DestructionSystem } from './destruction.js';
import { createLegendaryVfxSystem } from './legendaryVfx.js';
import { createDroneSystem } from './drones.js';
import {
  createExplosiveBarrelMesh,
  createRoadCrackMesh,
  createBarricadeMesh,
  createEnemyTurretMesh,
  createRollingBarrelMesh,
  createDronePickupMesh,
  updateHazardVisuals
} from './hazards.js';
import { createBiomeDecorSystem } from './biomeDecor.js';

const MAX_VISUAL_SOLDIERS = 48;
const MAX_SQUAD_COUNT = 120;
const MAX_BULLETS = 420;
const MAX_ENEMIES = 650;
const MAX_ENEMY_SHADOWS = 1000;
const GATE_TICK_DAMAGE = 2.5;
const DEFAULT_BRIDGE_SEG_LEN = 24;
const HELI_DURATION = 12.0;

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.08 },
    uSaturation: { value: 1.14 },
    uVignette: { value: 0.18 },
    uShadowTint: { value: new THREE.Color(0x102a3d) },
    uHighlightTint: { value: new THREE.Color(0xffe6bd) },
    uExposure: { value: 1.07 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uExposure;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb * uExposure;

      // Subtle cinematic split-toning (cool shadows, warm highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowW = smoothstep(0.55, 0.0, luma);
      float highW = smoothstep(0.45, 1.0, luma);
      col = mix(col, col * (vec3(0.85) + uShadowTint * 0.45), shadowW * 0.22);
      col = mix(col, col * (vec3(0.86) + uHighlightTint * 0.30), highW * 0.20);

      // Contrast & saturation
      col = (col - 0.5) * uContrast + 0.5;
      float luma2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma2), col, uSaturation);

      // Soft cinematic vignette
      vec2 centered = vUv - 0.5;
      float vig = clamp(1.0 - dot(centered, centered) * uVignette * 2.2, 0.0, 1.0);
      col *= vig;

      gl_FragColor = vec4(max(col, 0.0), texel.a);
    }
  `
};

const ENEMY_TYPES = ['raider', 'shield', 'runner', 'cyber', 'desert', 'lava', 'hazmat', 'astro', 'arctic'];
const ENEMY_TYPE_CONFIG = {
  raider: {
    spriteKey: 'enemy_red',
    size: 1.55,
    baseY: 0.78,
    speedMult: 1.0,
    mixedHpMult: 1.0,
    shadowScale: 1.0,
    hitRadiusX: 0.62,
    bobSpeed: 13
  },
  shield: {
    spriteKey: 'enemy_shield',
    size: 1.85,
    baseY: 0.92,
    speedMult: 0.72,
    mixedHpMult: 2.2,
    shadowScale: 1.24,
    hitRadiusX: 0.74,
    bobSpeed: 10
  },
  runner: {
    spriteKey: 'enemy_runner',
    size: 1.48,
    baseY: 0.74,
    speedMult: 1.42,
    mixedHpMult: 0.6,
    shadowScale: 0.88,
    hitRadiusX: 0.58,
    bobSpeed: 17
  },
  cyber: {
    spriteKey: 'enemy_cyber',
    size: 1.62,
    baseY: 0.81,
    speedMult: 1.06,
    hpMult: 1.08,
    mixedHpMult: 1.08,
    shadowScale: 1.04,
    hitRadiusX: 0.64,
    bobSpeed: 14
  },
  desert: {
    spriteKey: 'enemy_desert',
    size: 1.54,
    baseY: 0.77,
    speedMult: 1.1,
    hpMult: 0.95,
    mixedHpMult: 0.95,
    shadowScale: 0.98,
    hitRadiusX: 0.62,
    bobSpeed: 15
  },
  lava: {
    spriteKey: 'enemy_lava',
    size: 1.74,
    baseY: 0.87,
    speedMult: 0.92,
    hpMult: 1.28,
    mixedHpMult: 1.28,
    shadowScale: 1.14,
    hitRadiusX: 0.68,
    bobSpeed: 11
  },
  hazmat: {
    spriteKey: 'enemy_hazmat',
    size: 1.68,
    baseY: 0.84,
    speedMult: 0.96,
    hpMult: 1.22,
    mixedHpMult: 1.22,
    shadowScale: 1.1,
    hitRadiusX: 0.66,
    bobSpeed: 12
  },
  astro: {
    spriteKey: 'enemy_astro',
    size: 1.62,
    baseY: 0.81,
    speedMult: 1.05,
    hpMult: 1.12,
    mixedHpMult: 1.12,
    shadowScale: 1.04,
    hitRadiusX: 0.64,
    bobSpeed: 14
  },
  arctic: {
    spriteKey: 'enemy_arctic',
    size: 1.62,
    baseY: 0.81,
    speedMult: 1.02,
    hpMult: 1.1,
    mixedHpMult: 1.1,
    shadowScale: 1.04,
    hitRadiusX: 0.64,
    bobSpeed: 13
  }
};

const BIOME_MIXED_ENEMIES = {
  highway: { front: 'shield', mid: 'raider', back: 'runner' },
  city: { front: 'shield', mid: 'cyber', back: 'raider' },
  desert: { front: 'raider', mid: 'desert', back: 'runner' },
  sunset: { front: 'raider', mid: 'desert', back: 'runner' },
  winter: { front: 'shield', mid: 'arctic', back: 'runner' },
  volcano: { front: 'shield', mid: 'lava', back: 'raider' },
  cyber: { front: 'lava', mid: 'cyber', back: 'runner' },
  jungle: { front: 'hazmat', mid: 'raider', back: 'runner' },
  industrial: { front: 'shield', mid: 'hazmat', back: 'lava' },
  harbor: { front: 'shield', mid: 'raider', back: 'runner' },
  swamp: { front: 'hazmat', mid: 'hazmat', back: 'runner' },
  alpine: { front: 'shield', mid: 'arctic', back: 'runner' },
  canyon_red: { front: 'lava', mid: 'desert', back: 'runner' },
  spaceport: { front: 'shield', mid: 'astro', back: 'cyber' },
  lunar: { front: 'astro', mid: 'astro', back: 'cyber' },
  ruins: { front: 'shield', mid: 'desert', back: 'raider' },
  glacier: { front: 'shield', mid: 'arctic', back: 'arctic' },
  neon_tokyo: { front: 'cyber', mid: 'cyber', back: 'runner' },
  citadel_omega: { front: 'lava', mid: 'cyber', back: 'astro' }
};

const BOSS_BASE_SPEED = {
  titan: 2.6,
  ice: 2.45,
  mech: 2.35,
  general: 2.75,
  urban_juggernaut: 2.4,
  sand_scorpion: 2.8,
  magma_overlord: 2.5,
  toxic_mutant: 2.55,
  orbital_mech: 2.4,
  neon_samurai: 2.85
};

export class GameEngine {
  constructor(canvas, soundOrOptions, callbacks = {}) {
    this.canvas = canvas;
    if (
      soundOrOptions &&
      typeof soundOrOptions.playShot !== 'function' &&
      ('sound' in soundOrOptions ||
        'onHudUpdate' in soundOrOptions ||
        'onHud' in soundOrOptions ||
        'onVictory' in soundOrOptions)
    ) {
      this.sound = soundOrOptions.sound || null;
      this.callbacks = soundOrOptions;
    } else {
      this.sound = soundOrOptions || null;
      this.callbacks = callbacks || {};
    }

    this.state = 'idle'; // 'idle' | 'menu' | 'playing' | 'victory' | 'defeat'
    this.paused = false;
    this.destroyed = false;

    this.level = null;
    this.theme = THEMES.highway;
    this.env = { timeOfDay: 'day', weather: 'clear', surface: 'dry' };
    this._weatherParticleMode = 'none';
    this._baseAmbientIntensity = 0.78;
    this._baseSunIntensity = 1.68;
    this._baseRimIntensity = 0.48;
    this._baseSunColor = new THREE.Color(0xfff4e0);
    this._baseAmbientColor = new THREE.Color(0xdceeff);
    this._lightningColor = new THREE.Color(0xdbeafe);
    this._lightningTimer = 4.5;
    this._lightningFlash = 0;
    this._lightningSecondPulse = 0;
    this._rainLines = null;
    this._rainVelocities = null;
    this._rainLengths = null;
    this._rainCount = 0;
    this._rainSplashes = null;
    this._rainSplashData = null;
    this._currentRoadSpeed = 0;
    this.explosionLights = [];
    this._explosionLightCursor = 0;
    this.gradePass = null;
    this.destruction = null;
    this.isMobile = false;
    this.squadFollowLight = null;
    this.stats = {
      startSquad: 3,
      damageMult: 1,
      fireRateMult: 1,
      critChance: 0,
      critMultiplier: 2,
      armorChance: 0,
      coinMult: 1,
      rankDamageBonus: 0,
      tierDamageBonus: 0,
      overdriveChargeBonus: 0,
      activeHero: 'vector',
      heroDamageMult: 1,
      heroSquadIds: ['vector'],
      heroSquadDefs: [],
      mixSynergyBonus: 0,
      hangarBonus: 0,
      reactorBonus: 0,
      reactorDurationBonus: 0,
      droneCount: 0,
      droneDamageMult: 1,
      droneShieldCooldown: 15
    };
    this.selectedPerk = { id: 'none' };
    this.bossDamageMult = 1.0;
    this.save = null;
    this.challengeProfile = null;
    this._heroShotCycle = [];
    this._heroShotCursor = 0;

    this.activeHero = 'vector';
    this.heroSquadDefs = [];
    this.heroLeaderMeshes = [];
    this.heroLeaderMesh = null;
    this.squadClassMix = [];
    this.heroSkillTimers = [];
    this.heroSkillTimer = 2.4;
    this.heroBeams = [];

    this.playerX = 0;
    this.targetX = 0;
    this.playerZ = 0;
    this.squadCount = 3;
    this.weaponId = 'pistol';
    this.hasMoto = false;
    this.hasHeli = false;
    this.coinsEarned = 0;

    // Overdrive (ульта), комбо и статистика забега
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this._overdriveAuraTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.maxSquad = 3;
    this._critTextCooldown = 0;
    this._dmgTextCooldown = 0;
    this._enemyKillCoinCounter = 0;
    this.runStats = {
      kills: 0,
      bossKills: 0,
      gatesPassed: 0,
      containersBroken: 0,
      maxSquad: 3,
      maxCombo: 0,
      playTimeSec: 0
    };

    // Рейд на Левиафана
    this.raidMode = false;
    this.raidTimeLeft = 0;
    this.raidTotalDamage = 0;
    this._raidGateTimer = 0;
    this._raidSupplyTimer = 0;
    this._raidWaveTimer = 0;
    this._raidSupplyStep = 0;

    this.elapsed = 0;
    this.lastTime = 0;
    this.rafId = null;
    this.fireTimer = 0;
    this.hudTimer = 0;
    this.bossContactTimer = 0;
    this.cascadeCombo = 0;
    this.cascadeComboTimer = 0;
    this._squadLean = 0;

    this.skyDome = null;
    this.oceanMesh = null;
    this.composer = null;
    this.bloomPass = null;
    this._pmremGenerator = null;
    this._envRT = null;

    // Input state
    this.isDragging = false;
    this.activePointerId = null;
    this.lastPointerX = 0;
    this.keys = { left: false, right: false };

    // Entities
    this.bridgeSegments = [];
    this.bridgeSegLen = DEFAULT_BRIDGE_SEG_LEN;
    this.soldierMeshes = [];
    this.motoMesh = null;
    this.helicopter = null;
    this.heliRockets = [];
    this._introFlybyHeli = null;
    this._introFlybyRockets = [];
    this._roadsideSmokeTimer = 0;
    this._roadsideSmokeSide = 1;
    this.gatePairs = [];
    this.cascadeGates = [];
    this.obstacles = [];
    this.hazards = [];
    this.enemyBolts = [];
    this.pendingWaves = [];
    this.pendingMiniBosses = [];
    this._lastDirectorBannerTime = -10;
    this.roadSlowFactor = 1.0;
    this._biomeDecorKey = '';
    this._enemyBoltGeo = null;
    this._enemyBoltMat = null;
    this.enemies = [];
    this.miniBosses = [];
    this.boss = null;
    this.biplanes = [];
    this.bombs = [];
    this.pendingExplosions = [];
    this.menuProps = null;
    this._bridgeParapetMat = null;
    this._bridgeCapMat = null;

    // Scratch objects (zero per-frame GC)
    this._dummy = new THREE.Object3D();
    this._tempPos = new THREE.Vector3();
    this._whiteColor = new THREE.Color(0xffffff);
    this._hitFlashColor = new THREE.Color(0xff9f43);
    this._bulletColorScratch = new THREE.Color(0x38bdf8);
    this._colorHexCache = new Map();
    this._enemyNormalColor = new THREE.Color(1, 1, 1);
    this._enemyFlashColor = new THREE.Color(1.45, 1.32, 1.15);

    this._initRendererAndScene();
    this._initBullets();
    this._initEnemyHordeInstanced();
    this._initSquadBadge();
    this._initSquadAura();
    this._initSnow();
    this._bindEvents();
    this.resize();
  }

  _initRendererAndScene() {
    this.isMobile =
      (typeof window !== 'undefined' && window.innerWidth <= 768) ||
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2)
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    // Камера-диорама как на топовых рекламных роликах (узкий FOV, высокий крутой угол)
    this.camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.5, 220);

    // IBL environment reflections (RoomEnvironment via PMREM)
    this._pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this._pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this._envRT = this._pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this._envRT.texture;
    this.scene.environmentIntensity = 0.28;

    // Яркий дневной заполняющий свет (HemisphereLight) — сочная читаемость дороги, отряда и окружения
    this.ambientLight = new THREE.HemisphereLight(0xcfe8ff, 0x33475e, 0.78);
    this.scene.add(this.ambientLight);

    // Тёплый ключевой DirectionalLight с яркими бликами на PBR-асфальте и чёткими тенями
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    this.sunLight.position.set(16, 28, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(this.isMobile ? 1024 : 2048, this.isMobile ? 1024 : 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Контровой rim-свет сзади-сверху для чёткого отделения силуэтов солдат, Apache и орды от асфальта
    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.54);
    this.rimLight.position.set(-12, 18, -24);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    // Тактическая подсветка отряда и ближайшей зоны боя для ночных / сумеречных / грозовых миссий
    this.squadFollowLight = new THREE.PointLight(0xe0f2fe, 0, 28, 1.35);
    this.squadFollowLight.position.set(0, 5.4, -3.5);
    this.scene.add(this.squadFollowLight);

    // Пул из 3 динамических PointLight для вспышек взрывов (подсвечивают мокрый асфальт, обломки и орду)
    this.explosionLights = [];
    for (let i = 0; i < 3; i++) {
      const pLight = new THREE.PointLight(0xff7a22, 0, 18, 2);
      pLight.position.set(0, -100, 0);
      this.scene.add(pLight);
      this.explosionLights.push({
        light: pLight,
        active: false,
        age: 0,
        duration: 0.35,
        peakIntensity: 14
      });
    }
    this._explosionLightCursor = 0;

    // Умеренный селективный Bloom + лёгкий кастомный CinematicGradeShader
    const parent = this.canvas.parentElement;
    const initW = Math.max(1, parent ? parent.clientWidth : window.innerWidth || 1);
    const initH = Math.max(1, parent ? parent.clientHeight : window.innerHeight || 1);
    try {
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(this.renderer.getPixelRatio());
      composer.setSize(initW, initH);

      const renderPass = new RenderPass(this.scene, this.camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          this.isMobile ? Math.max(1, Math.floor(initW * 0.5)) : initW,
          this.isMobile ? Math.max(1, Math.floor(initH * 0.5)) : initH
        ),
        this.isMobile ? 0.20 : 0.24,
        0.34,
        0.90
      );
      const gradePass = new ShaderPass(CinematicGradeShader);
      const outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(gradePass);
      composer.addPass(outputPass);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.gradePass = gradePass;
    } catch {
      this.composer = null;
      this.bloomPass = null;
      this.gradePass = null;
    }

    // Scene hierarchy
    this.bridgeGroup = new THREE.Group();
    this.worldGroup = new THREE.Group();
    this.squadGroup = new THREE.Group();
    this.scene.add(this.bridgeGroup);
    this.scene.add(this.worldGroup);
    this.scene.add(this.squadGroup);

    this.effects = new EffectsManager(this.scene);
    this.destruction = new DestructionSystem(this.scene, {
      maxDebris: this.isMobile ? 160 : 260
    });
    this.legendaryVfx = createLegendaryVfxSystem(this.scene);
    this.drones = createDroneSystem(this.scene);
    this.biomeDecor = createBiomeDecorSystem(this.scene);
  }

  _initBullets() {
    const geo = new THREE.CylinderGeometry(0.085, 0.085, 0.92, 6);
    geo.rotateX(Math.PI / 2);
    this.bulletMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff
    });
    this.bulletsMesh = new THREE.InstancedMesh(geo, this.bulletMaterial, MAX_BULLETS);
    this.bulletsMesh.frustumCulled = false;
    this.bulletsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.bulletsMesh);

    this.bullets = [];
    for (let i = 0; i < MAX_BULLETS; i++) {
      this.bullets.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        damage: 1,
        life: 0,
        scale: 1,
        colorHex: WEAPONS.pistol.color
      });
      this.bulletsMesh.setColorAt(i, this._bulletColorScratch);
    }
    this._syncBulletsInstanced();
  }

  _initEnemyHordeInstanced() {
    // 2.5D-орда врагов: общие тени + 3 раздельных InstancedMesh под типы (raider, shield, runner)
    const shadowGeo = new THREE.CircleGeometry(0.55, 12);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x0b1220,
      transparent: true,
      opacity: 0.4,
      depthWrite: false
    });
    this.enemyShadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, MAX_ENEMY_SHADOWS);
    this.enemyShadowInst.frustumCulled = false;
    this.enemyShadowInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.enemyShadowInst.count = 0;
    this.scene.add(this.enemyShadowInst);

    this.enemySpriteInstMap = {};
    for (const type of ENEMY_TYPES) {
      const cfg = ENEMY_TYPE_CONFIG[type];
      const spriteGeo = new THREE.PlaneGeometry(cfg.size, cfg.size);
      const spriteMat = new THREE.MeshBasicMaterial({
        map: getSpriteTexture(cfg.spriteKey),
        transparent: true,
        alphaTest: 0.22,
        side: THREE.DoubleSide
      });
      const inst = new THREE.InstancedMesh(spriteGeo, spriteMat, MAX_ENEMIES);
      inst.frustumCulled = false;
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.count = 0;
      this.scene.add(inst);
      this.enemySpriteInstMap[type] = inst;
    }
    this.enemySpriteInst = this.enemySpriteInstMap.raider;
  }

  _initSquadBadge() {
    this._badgeCanvas = document.createElement('canvas');
    this._badgeCanvas.width = 192;
    this._badgeCanvas.height = 80;
    this._badgeCtx = this._badgeCanvas.getContext('2d');
    this._badgeTexture = new THREE.CanvasTexture(this._badgeCanvas);
    this._badgeTexture.needsUpdate = true;

    const mat = new THREE.SpriteMaterial({
      map: this._badgeTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
    this.squadBadge = new THREE.Sprite(mat);
    this.squadBadge.scale.set(2.1, 0.88, 1);
    this.squadBadge.position.set(0, 2.55, 0.15);
    this.squadBadge.renderOrder = 15;
    this.squadGroup.add(this.squadBadge);
    this._lastBadgeValue = -1;
  }

  _initSquadAura() {
    this.squadAuraGroup = new THREE.Group();
    this.squadAuraGroup.position.set(0, 0.08, 0);
    this.squadAuraGroup.visible = false;
    this.squadGroup.add(this.squadAuraGroup);

    // 1. Soft radial glow disc beneath squad
    const discCanvas = document.createElement('canvas');
    discCanvas.width = 256;
    discCanvas.height = 256;
    const dCtx = discCanvas.getContext('2d');
    const grad = dCtx.createRadialGradient(128, 128, 8, 128, 128, 126);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.48)');
    grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    dCtx.fillStyle = grad;
    dCtx.fillRect(0, 0, 256, 256);
    this._squadAuraDiscTex = new THREE.CanvasTexture(discCanvas);
    this._squadAuraDiscTex.needsUpdate = true;

    const discGeo = new THREE.PlaneGeometry(2.1, 2.1);
    discGeo.rotateX(-Math.PI / 2);
    this._squadAuraDiscMat = new THREE.MeshBasicMaterial({
      map: this._squadAuraDiscTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    this._squadAuraDisc = new THREE.Mesh(discGeo, this._squadAuraDiscMat);
    this._squadAuraDisc.renderOrder = 3;
    this.squadAuraGroup.add(this._squadAuraDisc);

    // 2. Procedural swirling energy/fire ring texture
    const ringCanvas = document.createElement('canvas');
    ringCanvas.width = 256;
    ringCanvas.height = 256;
    const rCtx = ringCanvas.getContext('2d');
    rCtx.clearRect(0, 0, 256, 256);
    rCtx.translate(128, 128);
    for (let i = 0; i < 6; i++) {
      const start = (i / 6) * Math.PI * 2;
      const end = start + Math.PI * 0.24;
      rCtx.beginPath();
      rCtx.arc(0, 0, 102, start, end);
      rCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      rCtx.lineWidth = 14;
      rCtx.lineCap = 'round';
      rCtx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      rCtx.shadowBlur = 14;
      rCtx.stroke();
    }
    // Subtle continuous inner halo
    rCtx.beginPath();
    rCtx.arc(0, 0, 102, 0, Math.PI * 2);
    rCtx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    rCtx.lineWidth = 6;
    rCtx.shadowBlur = 8;
    rCtx.stroke();

    this._squadAuraRingTex = new THREE.CanvasTexture(ringCanvas);
    this._squadAuraRingTex.needsUpdate = true;

    const outerGeo = new THREE.PlaneGeometry(2.0, 2.0);
    outerGeo.rotateX(-Math.PI / 2);
    this._squadAuraOuterMat = new THREE.MeshBasicMaterial({
      map: this._squadAuraRingTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    this._squadAuraOuterRing = new THREE.Mesh(outerGeo, this._squadAuraOuterMat);
    this._squadAuraOuterRing.position.y = 0.01;
    this._squadAuraOuterRing.renderOrder = 4;
    this.squadAuraGroup.add(this._squadAuraOuterRing);

    const innerGeo = new THREE.PlaneGeometry(1.42, 1.42);
    innerGeo.rotateX(-Math.PI / 2);
    this._squadAuraInnerMat = new THREE.MeshBasicMaterial({
      map: this._squadAuraRingTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    this._squadAuraInnerRing = new THREE.Mesh(innerGeo, this._squadAuraInnerMat);
    this._squadAuraInnerRing.position.y = 0.02;
    this._squadAuraInnerRing.renderOrder = 5;
    this.squadAuraGroup.add(this._squadAuraInnerRing);

    this._squadAuraRadius = 1.5;
    this._squadAuraColor = new THREE.Color(0x38bdf8);
    this._squadAuraBoostColor = new THREE.Color(0x38bdf8);
  }

  _updateSquadAura(dt = 0) {
    if (!this.squadAuraGroup) return;
    const visible = this.state === 'playing' && this.squadCount > 0;
    this.squadAuraGroup.visible = visible;
    if (!visible) return;

    const targetRadius = THREE.MathUtils.clamp(
      1.4 + Math.sqrt(Math.max(1, this.squadCount)) * 0.24,
      1.4,
      3.2
    );
    const lerpAlpha = dt > 0 ? Math.min(1, dt * 8) : 1;
    this._squadAuraRadius = THREE.MathUtils.lerp(this._squadAuraRadius, targetRadius, lerpAlpha);

    const isOverdrive = this.overdriveTimer > 0;
    const pulseSpeed = isOverdrive ? 8.5 : 4.6;
    const pulseAmp = isOverdrive ? 0.085 : 0.05;
    const pulse = 1 + Math.sin(this.elapsed * pulseSpeed) * pulseAmp;
    const finalScale = this._squadAuraRadius * pulse;
    this.squadAuraGroup.scale.set(finalScale, 1, finalScale);

    // Counter-rotating energy rings
    if (dt > 0) {
      const spinMult = isOverdrive ? 1.85 : 1.0;
      this._squadAuraOuterRing.rotation.y += dt * 1.15 * spinMult;
      this._squadAuraInnerRing.rotation.y -= dt * 1.65 * spinMult;
    }

    // Dynamic tint from active hero rarity / primaryBulletHex
    const tintHex = isOverdrive
      ? 0xfacc15
      : this._parseColorHex(this.challengeProfile?.primaryBulletHex, 0x38bdf8);
    this._squadAuraColor.setHex(tintHex);
    this._squadAuraBoostColor.copy(this._squadAuraColor).multiplyScalar(isOverdrive ? 1.55 : 1.25);

    this._squadAuraDiscMat.color.copy(this._squadAuraColor);
    this._squadAuraDiscMat.opacity = (isOverdrive ? 0.72 : 0.56) + Math.sin(this.elapsed * 3.8) * 0.08;
    this._squadAuraOuterMat.color.copy(this._squadAuraBoostColor);
    this._squadAuraOuterMat.opacity = (isOverdrive ? 0.96 : 0.84) + Math.sin(this.elapsed * 5.2) * 0.09;
    this._squadAuraInnerMat.color.copy(this._squadAuraBoostColor);
    this._squadAuraInnerMat.opacity = (isOverdrive ? 0.86 : 0.68) + Math.cos(this.elapsed * 6.0) * 0.08;
  }

  _updateSquadBadge(force = false) {
    const val = Math.max(0, Math.floor(this.squadCount));
    if (!force && val === this._lastBadgeValue) return;
    this._lastBadgeValue = val;

    const ctx = this._badgeCtx;
    if (!ctx) return;
    const w = this._badgeCanvas.width;
    const h = this._badgeCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const r = 28;
    const pad = 8;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
    const grad = ctx.createLinearGradient(0, pad, 0, h - pad);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = '#e0f2fe';
    ctx.stroke();

    ctx.font = '900 44px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeText(String(val), w / 2, h / 2 + 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(val), w / 2, h / 2 + 2);

    this._badgeTexture.needsUpdate = true;
  }

  _initSnow() {
    // Общий пул частиц погоды (снег, метель, песок, пепел, споры, искры, дымка тумана)
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = Math.random() * 15 + 0.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.16,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    this.snowPoints = new THREE.Points(geo, mat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.scene.add(this.snowPoints);

    // Лёгкий пул косых дождевых струй (LineSegments, 0 аллокаций на кадр)
    const rainCount = 280;
    this._rainCount = rainCount;
    const rainPos = new Float32Array(rainCount * 6);
    const rainVel = new Float32Array(rainCount);
    const rainLen = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - 0.5) * 30;
      const y = Math.random() * 16 + 0.5;
      const z = (Math.random() - 0.5) * 56;
      const len = 1.05 + Math.random() * 0.75;
      rainVel[i] = 28 + Math.random() * 12;
      rainLen[i] = len;
      const idx = i * 6;
      rainPos[idx] = x;
      rainPos[idx + 1] = y;
      rainPos[idx + 2] = z;
      rainPos[idx + 3] = x - len * 0.18;
      rainPos[idx + 4] = y - len;
      rainPos[idx + 5] = z - len * 0.08;
    }
    this._rainVelocities = rainVel;
    this._rainLengths = rainLen;

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this._rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this._rainLines.frustumCulled = false;
    this._rainLines.visible = false;
    this.scene.add(this._rainLines);

    // Лёгкий пул брызг дождя на асфальте вокруг игрока (InstancedMesh колец, 0 аллокаций)
    const splashCount = this.isMobile ? 28 : 48;
    const splashGeo = new THREE.RingGeometry(0.06, 0.16, 10);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this._rainSplashes = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
    this._rainSplashes.frustumCulled = false;
    this._rainSplashes.visible = false;
    this._rainSplashes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._rainSplashDummy = new THREE.Object3D();
    this._rainSplashData = [];
    for (let i = 0; i < splashCount; i++) {
      this._rainSplashData.push({
        x: (Math.random() - 0.5) * (BRIDGE_WIDTH - 0.8),
        zOffset: (Math.random() - 0.5) * 32 - 8,
        age: Math.random() * 0.35,
        life: 0.22 + Math.random() * 0.18
      });
    }
    this.scene.add(this._rainSplashes);
  }

  _bindEvents() {
    if (this.canvas?.style) {
      this.canvas.style.touchAction = 'none';
    }

    this._onPointerDown = (e) => {
      this.sound?.unlock?.();
      if (this.state !== 'playing' || this.paused) return;
      this.isDragging = true;
      this.activePointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      try {
        this.canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    };

    this._onPointerMove = (e) => {
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      if (this.state !== 'playing' || this.paused) return;
      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
      const worldDelta = (dx / width) * (PLAYER_HALF_LIMIT * 2.55);
      this.targetX = THREE.MathUtils.clamp(
        this.targetX + worldDelta,
        -PLAYER_HALF_LIMIT,
        PLAYER_HALF_LIMIT
      );
    };

    this._onPointerUp = (e) => {
      if (e.pointerId === this.activePointerId || e.type === 'lostpointercapture') {
        this.isDragging = false;
        this.activePointerId = null;
      }
    };

    // Prevent Android WebView pull-to-refresh / accidental scroll while dragging on canvas
    this._onTouchMove = (e) => {
      if (this.state === 'playing' && !this.paused && e.cancelable) {
        e.preventDefault();
      }
    };

    this._onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
      if (e.code === 'Space' && this.state === 'playing' && !this.paused) {
        e.preventDefault();
        this.activateOverdrive();
      }
    };

    this._onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    };

    this._onBlur = () => {
      this.isDragging = false;
      this.activePointerId = null;
      this.keys.left = false;
      this.keys.right = false;
    };

    this._onResize = () => this.resize();
    this._onOrientationChange = () => {
      this.resize();
      if (this._orientTimerId) clearTimeout(this._orientTimerId);
      this._orientTimerId = setTimeout(() => {
        this._orientTimerId = null;
        this.resize();
      }, 150);
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('lostpointercapture', this._onPointerUp);
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrientationChange);
  }

  resize() {
    if (this.destroyed) return;
    const parent = this.canvas.parentElement;
    const width = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const height = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    this.isMobile =
      (typeof window !== 'undefined' && window.innerWidth <= 768) ||
      (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 8) <= 4);
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2)
    );
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(
        this.isMobile ? Math.max(1, Math.floor(width * 0.5)) : width,
        this.isMobile ? Math.max(1, Math.floor(height * 0.5)) : height
      );
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTime = performance.now();
    }
  }

  _applyTheme(theme, env = {}) {
    this.theme = theme || THEMES.highway;
    const themeId = this.theme.id || 'highway';

    const timeOfDay =
      env?.timeOfDay && TIME_OF_DAY_PRESETS[env.timeOfDay] ? env.timeOfDay : 'day';
    const weather =
      env?.weather && WEATHER_PRESETS[env.weather] ? env.weather : 'clear';
    const todPreset = TIME_OF_DAY_PRESETS[timeOfDay] || TIME_OF_DAY_PRESETS.day;
    const weatherPreset = WEATHER_PRESETS[weather] || WEATHER_PRESETS.clear;
    const surface =
      env?.surface === 'wet' || env?.surface === 'snow' || env?.surface === 'dry'
        ? env.surface
        : weatherPreset.surface || 'dry';

    this.env = { timeOfDay, weather, surface };

    const skyColor = new THREE.Color(this.theme.sky);
    const fogColor = new THREE.Color(this.theme.fog);

    // Тонируем небо и туман под время суток (рассвет, закат, сумерки, ночь, багровая луна)
    if (timeOfDay !== 'day') {
      const skyTint = new THREE.Color(todPreset.skyTint ?? 0xffffff);
      const fogTint = new THREE.Color(todPreset.fogTint ?? 0xffffff);
      if (timeOfDay === 'night') {
        skyColor.lerp(skyTint, 0.72);
        fogColor.lerp(fogTint, 0.74);
      } else if (timeOfDay === 'blood_moon') {
        skyColor.lerp(skyTint, 0.68);
        fogColor.lerp(fogTint, 0.7);
      } else if (timeOfDay === 'dusk') {
        skyColor.lerp(skyTint, 0.48);
        fogColor.lerp(fogTint, 0.5);
      } else {
        // dawn / golden
        skyColor.lerp(skyTint, 0.34);
        fogColor.lerp(fogTint, 0.38);
      }
    }

    // Погодная дымка (шторм, густой туман, метель, буря)
    if (weather === 'storm') {
      skyColor.multiplyScalar(0.72);
      fogColor.lerp(new THREE.Color(0x334155), 0.42);
    } else if (weather === 'rain') {
      skyColor.multiplyScalar(0.86);
      fogColor.lerp(new THREE.Color(0x475569), 0.25);
    } else if (weather === 'blizzard') {
      fogColor.lerp(new THREE.Color(0xdbeafe), 0.52);
    } else if (weather === 'fog') {
      fogColor.lerp(new THREE.Color(0xcbd5e1), 0.45);
    }

    this.scene.background = skyColor;

    // Лёгкий линейный туман с большим far: плотная красная орда впереди остаётся чёткой и насыщенной
    let fogNear = 64;
    let fogFar = 220;
    if (themeId === 'winter' || themeId === 'alpine' || themeId === 'glacier' || this.theme.isWinter) {
      fogNear = 68;
      fogFar = 230;
    } else if (themeId === 'volcano' || themeId === 'swamp' || themeId === 'jungle') {
      fogNear = 56;
      fogFar = 195;
    } else if (themeId === 'cyber' || themeId === 'neon_tokyo' || themeId === 'citadel_omega') {
      fogNear = 60;
      fogFar = 205;
    } else if (themeId === 'spaceport' || themeId === 'lunar') {
      fogNear = 74;
      fogFar = 240;
    }

    const fogBoost = weatherPreset.fogBoost || 0;
    fogNear = Math.max(38, fogNear - fogBoost * 42);
    fogFar = Math.max(145, fogFar - fogBoost * 95);
    if (timeOfDay === 'night' || timeOfDay === 'blood_moon') {
      fogNear *= 0.92;
      fogFar *= 0.94;
    } else if (timeOfDay === 'dusk') {
      fogNear *= 0.96;
      fogFar *= 0.97;
    }
    this.scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);

    const skyTex = createSkyDomeTexture(this.theme, timeOfDay, weather);
    if (!this.skyDome) {
      const skyGeo = new THREE.SphereGeometry(170, 24, 16);
      const skyMat = new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
      });
      this.skyDome = new THREE.Mesh(skyGeo, skyMat);
      this.skyDome.frustumCulled = false;
      this.skyDome.renderOrder = -10;
      this.scene.add(this.skyDome);
    } else {
      this.skyDome.material.map = skyTex;
      this.skyDome.material.needsUpdate = true;
    }

    let ambSkyHex = this.theme.ambient || 0xdceeff;
    let ambGroundHex = 0x33475e;
    let sunHex = this.theme.sun || 0xfff4e0;
    let ambInt = 0.78;
    let sunInt = 2.05;
    let rimColor = 0xbae6fd;
    let rimIntensity = 0.46;

    if (themeId === 'highway' || themeId === 'harbor') {
      ambSkyHex = 0xdceeff;
      ambGroundHex = 0x33475e;
      sunHex = 0xfff4e0;
      ambInt = 0.78;
      sunInt = 2.05;
      rimColor = 0xbae6fd;
      rimIntensity = 0.46;
    } else if (themeId === 'winter' || themeId === 'alpine' || themeId === 'glacier' || this.theme.isWinter) {
      ambSkyHex = themeId === 'glacier' ? 0xcffafe : 0xe2f2ff;
      ambGroundHex = themeId === 'glacier' ? 0x155e75 : 0x4b6a88;
      sunHex = 0xf8fbff;
      ambInt = 0.76;
      sunInt = 2.00;
      rimColor = themeId === 'glacier' ? 0x67e8f9 : 0xe0f2fe;
      rimIntensity = 0.5;
    } else if (themeId === 'city' || themeId === 'industrial') {
      ambSkyHex = themeId === 'industrial' ? 0xfde68a : 0x93c5fd;
      ambGroundHex = themeId === 'industrial' ? 0x38322e : 0x263244;
      sunHex = themeId === 'industrial' ? 0xfb923c : 0xfde68a;
      ambInt = 0.76;
      sunInt = 2.05;
      rimColor = themeId === 'industrial' ? 0xf97316 : 0xfbbf24;
      rimIntensity = 0.52;
    } else if (themeId === 'desert' || themeId === 'sunset' || themeId === 'canyon_red' || themeId === 'ruins') {
      ambSkyHex = themeId === 'canyon_red' ? 0xffd7c2 : 0xffedd5;
      ambGroundHex = themeId === 'canyon_red' ? 0x5c1f0c : 0x6b2f0b;
      sunHex = themeId === 'ruins' ? 0xfde68a : 0xfdba74;
      ambInt = 0.80;
      sunInt = 2.10;
      rimColor = themeId === 'canyon_red' ? 0xef4444 : 0xfb923c;
      rimIntensity = 0.52;
    } else if (themeId === 'volcano' || themeId === 'citadel_omega') {
      ambSkyHex = themeId === 'citadel_omega' ? 0xfecdd3 : 0xfca5a5;
      ambGroundHex = 0x3b0808;
      sunHex = themeId === 'citadel_omega' ? 0xf43f5e : 0xfb923c;
      ambInt = 0.74;
      sunInt = 2.02;
      rimColor = themeId === 'citadel_omega' ? 0xfb7185 : 0xf97316;
      rimIntensity = 0.68;
    } else if (themeId === 'cyber' || themeId === 'neon_tokyo') {
      ambSkyHex = themeId === 'neon_tokyo' ? 0xf5d0fe : 0xa5f3fc;
      ambGroundHex = themeId === 'neon_tokyo' ? 0x240b4d : 0x232060;
      sunHex = themeId === 'neon_tokyo' ? 0xe879f9 : 0x818cf8;
      ambInt = 0.76;
      sunInt = 1.98;
      rimColor = themeId === 'neon_tokyo' ? 0xf43f5e : 0x22d3ee;
      rimIntensity = 0.74;
    } else if (themeId === 'jungle' || themeId === 'swamp') {
      ambSkyHex = themeId === 'swamp' ? 0xbef264 : 0xd9f99d;
      ambGroundHex = themeId === 'swamp' ? 0x1a2e05 : 0x14532d;
      sunHex = themeId === 'swamp' ? 0xa3e635 : 0xfef08a;
      ambInt = 0.78;
      sunInt = 2.02;
      rimColor = themeId === 'swamp' ? 0x84cc16 : 0x4ade80;
      rimIntensity = 0.54;
    } else if (themeId === 'spaceport' || themeId === 'lunar') {
      ambSkyHex = themeId === 'lunar' ? 0xd1d5db : 0xbae6fd;
      ambGroundHex = 0x182230;
      sunHex = 0xf8fafc;
      ambInt = 0.74;
      sunInt = 2.05;
      rimColor = themeId === 'lunar' ? 0xe2e8f0 : 0x38bdf8;
      rimIntensity = 0.64;
    }

    // Применяем модификаторы времени суток и погоды
    const ambColorObj = new THREE.Color(ambSkyHex);
    const sunColorObj = new THREE.Color(sunHex);
    const rimColorObj = new THREE.Color(rimColor);

    let weatherSunMult = 1.0;
    if (weather === 'storm') weatherSunMult = 0.74;
    else if (weather === 'rain' || weather === 'blizzard') weatherSunMult = 0.84;
    else if (weather === 'fog' || weather === 'sand_ash') weatherSunMult = 0.82;

    ambInt *= todPreset.ambientMult ?? 1.0;
    sunInt *= (todPreset.sunMult ?? 1.0) * weatherSunMult;

    if (timeOfDay === 'dawn') {
      sunColorObj.lerp(new THREE.Color(0xffb38a), 0.45);
      ambColorObj.lerp(new THREE.Color(0xffd2b3), 0.3);
    } else if (timeOfDay === 'golden') {
      sunColorObj.lerp(new THREE.Color(0xf97316), 0.5);
      ambColorObj.lerp(new THREE.Color(0xffb38a), 0.35);
      rimColorObj.lerp(new THREE.Color(0xfdba74), 0.45);
      rimIntensity *= 1.15;
    } else if (timeOfDay === 'dusk') {
      sunColorObj.lerp(new THREE.Color(0xa5b4fc), 0.45);
      ambColorObj.lerp(new THREE.Color(0x818cf8), 0.35);
      rimColorObj.lerp(new THREE.Color(0x93c5fd), 0.5);
      ambInt = Math.max(ambInt, 0.56);
      sunInt = Math.max(sunInt, 1.15);
      rimIntensity *= 1.25;
    } else if (timeOfDay === 'night') {
      // AAA-ночная миссия: тёмное небо и туман, но чёткая читаемость отряда, врагов и ворот
      sunColorObj.lerp(new THREE.Color(0x93c5fd), 0.68);
      ambColorObj.lerp(new THREE.Color(0x60a5fa), 0.48);
      rimColorObj.lerp(new THREE.Color(0x7dd3fc), 0.65);
      ambInt = THREE.MathUtils.clamp(ambInt, 0.48, 0.52);
      sunInt = Math.max(sunInt, 0.94);
      rimIntensity = Math.max(rimIntensity * 1.45, 0.84);
    } else if (timeOfDay === 'blood_moon') {
      sunColorObj.lerp(new THREE.Color(0xf87171), 0.62);
      ambColorObj.lerp(new THREE.Color(0xfca5a5), 0.42);
      rimColorObj.lerp(new THREE.Color(0xfb7185), 0.6);
      ambInt = THREE.MathUtils.clamp(ambInt, 0.48, 0.52);
      sunInt = Math.max(sunInt, 0.98);
      rimIntensity = Math.max(rimIntensity * 1.42, 0.86);
    }

    this.ambientLight.color.copy(ambColorObj);
    this.ambientLight.groundColor.setHex(ambGroundHex);
    this.ambientLight.intensity = ambInt;

    this.sunLight.color.copy(sunColorObj);
    this.sunLight.intensity = sunInt;

    if (this.rimLight) {
      this.rimLight.color.copy(rimColorObj);
      this.rimLight.intensity = rimIntensity;
    }

    // Сохраняем базовые значения света для корректного восстановления после вспышек молнии
    this._baseAmbientIntensity = ambInt;
    this._baseSunIntensity = sunInt;
    this._baseRimIntensity = rimIntensity;
    this._baseSunColor.copy(sunColorObj);
    this._baseAmbientColor.copy(ambColorObj);
    this._lightningFlash = 0;
    this._lightningSecondPulse = 0;
    this._lightningTimer = 3.5 + Math.random() * 4.0;

    // Тактический свет сопровождения отряда для отличной читаемости в темноте и шторме
    if (this.squadFollowLight) {
      if (timeOfDay === 'night') {
        this.squadFollowLight.color.setHex(0xdbeafe);
        this.squadFollowLight.intensity = 2.15;
      } else if (timeOfDay === 'blood_moon') {
        this.squadFollowLight.color.setHex(0xffe4e6);
        this.squadFollowLight.intensity = 1.95;
      } else if (timeOfDay === 'dusk') {
        this.squadFollowLight.color.setHex(0xe0f2fe);
        this.squadFollowLight.intensity = 1.15;
      } else if (weather === 'storm' || weather === 'fog') {
        this.squadFollowLight.color.setHex(0xe0f2fe);
        this.squadFollowLight.intensity = 0.85;
      } else {
        this.squadFollowLight.intensity = 0;
      }
    }

    // IBL-отражения: усиливаем блеск мокрого асфальта и приглушаем в ночное время
    if (surface === 'wet') {
      this.scene.environmentIntensity = timeOfDay === 'night' || timeOfDay === 'blood_moon' ? 0.30 : 0.38;
    } else if (timeOfDay === 'night' || timeOfDay === 'blood_moon') {
      this.scene.environmentIntensity = 0.22;
    } else {
      this.scene.environmentIntensity = 0.28;
    }

    if (this.oceanMesh) {
      this.scene.remove(this.oceanMesh);
      this.oceanMesh.geometry?.dispose();
      this.oceanMesh.material?.dispose();
      this.oceanMesh = null;
    }
    this.oceanMesh = createOceanMesh(this.theme, timeOfDay, weather);
    updateOcean(this.oceanMesh, this.elapsed, this.playerZ);
    this.scene.add(this.oceanMesh);

    // Настройка 3D-частиц погоды (дождь/ливень + снег/метель/песок/пепел/споры/туман)
    const isRain = weather === 'rain' || weather === 'storm';
    if (this._rainLines) {
      this._rainLines.visible = isRain;
      if (isRain) {
        const rainMat = this._rainLines.material;
        rainMat.color.setHex(
          timeOfDay === 'blood_moon' ? 0xfecdd3 : weather === 'storm' ? 0xf0f9ff : 0xdbeafe
        );
        rainMat.opacity = weather === 'storm' ? 0.68 : 0.52;
      }
    }
    if (this._rainSplashes) {
      this._rainSplashes.visible = isRain;
      if (isRain) {
        this._rainSplashes.material.color.setHex(
          timeOfDay === 'blood_moon' ? 0xfecdd3 : 0xe0f2fe
        );
        this._rainSplashes.material.opacity = weather === 'storm' ? 0.52 : 0.38;
      }
    }

    // Передаём время суток и погоду в декор биома (окна небоскрёбов и фонари ярче ночью/в шторм)
    this.biomeDecor?.setEnvironment?.({ timeOfDay, weather });

    // Селективный Bloom: прижат, чтобы при ярком дневном свете ворота и ящики не выгорали в белое
    if (this.bloomPass) {
      const isDarkTod = timeOfDay === 'night' || timeOfDay === 'blood_moon';
      this.bloomPass.threshold = isDarkTod ? 0.88 : 0.90;
      this.bloomPass.strength = this.isMobile ? 0.20 : isDarkTod ? 0.26 : 0.24;
      this.bloomPass.radius = 0.34;
    }

    // Адаптируем кино-цветокоррекцию (CinematicGradeShader) под время суток, погоду и биом
    if (this.gradePass && this.gradePass.uniforms) {
      const u = this.gradePass.uniforms;
      let contrast = 1.08;
      let saturation = 1.14;
      let vignette = 0.18;
      let exposure = 1.07;
      let shadowHex = 0x0e2a3a;     // Блокбастер teal shadows
      let highlightHex = 0xffe4b8;  // Тёплые золотистые света

      if (timeOfDay === 'night') {
        shadowHex = 0x0a1c3d;
        highlightHex = themeId === 'neon_tokyo' || themeId === 'cyber' ? 0xd8b4fe : 0xbfe6ff;
        contrast = 1.10;
        saturation = 1.14;
        vignette = 0.22;
        exposure = 0.98;
      } else if (timeOfDay === 'blood_moon') {
        shadowHex = 0x1e0e2a;
        highlightHex = 0xffb4a2;
        contrast = 1.10;
        saturation = 1.14;
        vignette = 0.22;
        exposure = 0.98;
      } else if (timeOfDay === 'morning' || timeOfDay === 'dawn') {
        shadowHex = 0x1b2b3d;
        highlightHex = 0xffd599;
        contrast = 1.08;
        saturation = 1.14;
        vignette = 0.18;
        exposure = 1.06;
      } else if (timeOfDay === 'golden' || timeOfDay === 'sunset' || timeOfDay === 'dusk') {
        shadowHex = timeOfDay === 'dusk' ? 0x162447 : 0x1b2b3d;
        highlightHex = 0xffcb80;
        contrast = 1.08;
        saturation = 1.14;
        vignette = timeOfDay === 'dusk' ? 0.21 : 0.19;
        exposure = 1.02;
      }

      if (weather === 'storm' || weather === 'rain') {
        shadowHex = timeOfDay === 'blood_moon' ? 0x1b1028 : 0x0c2238;
        contrast = Math.max(contrast, 1.10);
        saturation = weather === 'storm' ? 1.12 : 1.14;
        vignette = Math.max(vignette, weather === 'storm' ? 0.22 : 0.20);
      }

      u.uContrast.value = contrast;
      u.uSaturation.value = saturation;
      u.uVignette.value = vignette;
      u.uExposure.value = exposure;
      u.uShadowTint.value.setHex(shadowHex);
      u.uHighlightTint.value.setHex(highlightHex);
    }

    if (this.snowPoints) {
      const snowMat = this.snowPoints.material;
      if (weather === 'snow') {
        this._weatherParticleMode = 'snow';
        this.snowPoints.visible = true;
        snowMat.color.setHex(0xffffff);
        snowMat.opacity = 0.72;
        snowMat.size = 0.18;
      } else if (weather === 'blizzard') {
        this._weatherParticleMode = 'blizzard';
        this.snowPoints.visible = true;
        snowMat.color.setHex(0xf0f9ff);
        snowMat.opacity = 0.85;
        snowMat.size = 0.22;
      } else if (weather === 'sand_ash') {
        this.snowPoints.visible = true;
        if (themeId === 'desert' || themeId === 'sunset' || themeId === 'canyon_red' || themeId === 'ruins') {
          this._weatherParticleMode = 'sand';
          snowMat.color.setHex(themeId === 'canyon_red' ? 0xfb923c : 0xfbbf24);
          snowMat.opacity = 0.62;
          snowMat.size = 0.18;
        } else if (themeId === 'volcano' || themeId === 'industrial' || themeId === 'citadel_omega') {
          this._weatherParticleMode = 'ember';
          snowMat.color.setHex(themeId === 'citadel_omega' ? 0xf43f5e : 0xf97316);
          snowMat.opacity = 0.72;
          snowMat.size = 0.19;
        } else if (themeId === 'swamp' || themeId === 'jungle') {
          this._weatherParticleMode = 'spore';
          snowMat.color.setHex(0xa3e635);
          snowMat.opacity = 0.64;
          snowMat.size = 0.17;
        } else if (themeId === 'cyber' || themeId === 'neon_tokyo' || themeId === 'spaceport' || themeId === 'lunar') {
          this._weatherParticleMode = 'spark';
          snowMat.color.setHex(themeId === 'neon_tokyo' ? 0xe879f9 : 0x22d3ee);
          snowMat.opacity = 0.65;
          snowMat.size = 0.16;
        } else {
          this._weatherParticleMode = 'sand';
          snowMat.color.setHex(0xd1d5db);
          snowMat.opacity = 0.5;
          snowMat.size = 0.16;
        }
      } else if (weather === 'fog') {
        this._weatherParticleMode = 'fog';
        this.snowPoints.visible = true;
        snowMat.color.setHex(timeOfDay === 'blood_moon' ? 0xfca5a5 : 0xe2e8f0);
        snowMat.opacity = 0.24;
        snowMat.size = 0.36;
      } else if (weather === 'clear') {
        // Лёгкая фирменная атмосфера биома даже в ясную погоду
        if (this.theme.isWinter || themeId === 'winter' || themeId === 'glacier') {
          this._weatherParticleMode = 'snow';
          this.snowPoints.visible = true;
          snowMat.color.setHex(0xffffff);
          snowMat.opacity = 0.42;
          snowMat.size = 0.14;
        } else if (themeId === 'volcano' || themeId === 'citadel_omega') {
          this._weatherParticleMode = 'ember';
          this.snowPoints.visible = true;
          snowMat.color.setHex(0xf97316);
          snowMat.opacity = 0.52;
          snowMat.size = 0.15;
        } else if (themeId === 'cyber' || themeId === 'neon_tokyo') {
          this._weatherParticleMode = 'spark';
          this.snowPoints.visible = true;
          snowMat.color.setHex(themeId === 'neon_tokyo' ? 0xe879f9 : 0x22d3ee);
          snowMat.opacity = 0.4;
          snowMat.size = 0.12;
        } else if (themeId === 'swamp') {
          this._weatherParticleMode = 'spore';
          this.snowPoints.visible = true;
          snowMat.color.setHex(0xa3e635);
          snowMat.opacity = 0.36;
          snowMat.size = 0.13;
        } else {
          this._weatherParticleMode = 'none';
          this.snowPoints.visible = false;
        }
      } else {
        this._weatherParticleMode = 'none';
        this.snowPoints.visible = false;
      }
    }
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.userData?.dispose?.();
    }
  }

  _disposeSoldierMesh(s) {
    if (!s || !s.userData) return;
    s.userData.bodyMat?.dispose?.();
    s.userData.ringMat?.dispose?.();
    s.userData.auraRingMat?.dispose?.();
    s.userData.innerAuraRingMat?.dispose?.();
  }

  _resetEntities() {
    for (const r of this.heliRockets) {
      r.mesh?.geometry?.dispose?.();
      r.mesh?.material?.dispose?.();
    }
    for (const b of this.bombs) {
      b.mesh?.geometry?.dispose?.();
      b.mesh?.material?.dispose?.();
    }
    for (const beam of this.heroBeams) {
      beam.mesh?.geometry?.dispose?.();
      beam.mesh?.material?.dispose?.();
    }
    this.heroBeams.length = 0;

    for (const h of this.hazards) {
      h.mesh?.userData?.disposeLabel?.();
    }
    this.hazards.length = 0;
    for (const eb of this.enemyBolts) {
      if (eb.mesh) {
        this.worldGroup.remove(eb.mesh);
      }
    }
    this.enemyBolts.length = 0;
    this.roadSlowFactor = 1.0;

    this._clearGroup(this.bridgeGroup);
    this._clearGroup(this.worldGroup);
    this.bridgeSegments.length = 0;

    for (const s of this.soldierMeshes) {
      this.squadGroup.remove(s);
      this._disposeSoldierMesh(s);
    }
    this.soldierMeshes.length = 0;
    this.heroLeaderMeshes.length = 0;
    this.heroLeaderMesh = null;

    if (this.motoMesh) {
      this.squadGroup.remove(this.motoMesh);
      this.motoMesh = null;
    }

    this._clearIntroFlyby();
    this._roadsideSmokeTimer = 0;
    this._roadsideSmokeSide = 1;

    this.helicopter = null;
    this.hasHeli = false;
    this.heliRockets.length = 0;

    this.gatePairs.length = 0;
    this.cascadeGates.length = 0;
    this.obstacles.length = 0;
    this.enemies.length = 0;
    this.pendingWaves.length = 0;
    this.pendingMiniBosses.length = 0;
    this._lastDirectorBannerTime = -10;
    this.miniBosses.length = 0;
    this.boss = null;
    this.biplanes.length = 0;
    this.bombs.length = 0;
    this.pendingExplosions.length = 0;
    this.menuProps = null;
    this.cascadeCombo = 0;
    this.cascadeComboTimer = 0;
    this.isDragging = false;
    this.activePointerId = null;
    this.keys.left = false;
    this.keys.right = false;

    for (let i = 0; i < MAX_BULLETS; i++) {
      this.bullets[i].active = false;
    }
    this._syncBulletsInstanced();
    this._syncEnemyHordeMatrices();
    this.effects.clear();
    this.destruction?.clear();
    this.legendaryVfx?.clear();
    this.drones?.clear();
    if (this.explosionLights) {
      for (const slot of this.explosionLights) {
        slot.active = false;
        slot.age = 0;
        slot.light.intensity = 0;
      }
    }
  }

  _syncBiomeDecor(theme, trackLength = 500) {
    if (!this.biomeDecor) return;
    const biomeId = (typeof theme === 'string' ? theme : theme?.id) || 'highway';
    const len = Math.max(180, Math.round(Number(trackLength) || 500));
    const key = `${biomeId}:${len}`;
    if (this._biomeDecorKey !== key) {
      this._biomeDecorKey = key;
      this.biomeDecor.rebuildForBiome(theme || this.theme, len);
    }
    this.biomeDecor.setEnvironment?.({
      timeOfDay: this.env?.timeOfDay || 'day',
      weather: this.env?.weather || 'clear'
    });
  }

  _enhanceBridgeSegmentMaterials(seg) {
    const isWinter = Boolean(this.theme?.isWinter);
    const surface = this.env?.surface || 'dry';
    const weather = this.env?.weather || 'clear';
    const timeOfDay = this.env?.timeOfDay || 'day';
    const isWetRoad =
      surface === 'wet' ||
      weather === 'rain' ||
      weather === 'storm' ||
      timeOfDay === 'night' ||
      timeOfDay === 'blood_moon';

    const concreteNormal = Textures.getConcreteNormalMap?.() || null;
    const metalRough = Textures.getMetalRoughnessMap?.() || null;
    const asphaltNormal = Textures.getAsphaltNormalMap?.() || null;
    const asphaltRough = Textures.getAsphaltRoughnessMap?.(isWetRoad) || null;

    if (!this._bridgeParapetMat) {
      this._bridgeParapetMat = new THREE.MeshStandardMaterial({
        color: isWinter ? 0x4b5e73 : 0x384452,
        roughness: 0.84,
        metalness: 0.14
      });
    } else {
      this._bridgeParapetMat.color.setHex(isWinter ? 0x4b5e73 : 0x384452);
    }
    if (concreteNormal && this._bridgeParapetMat.normalMap !== concreteNormal) {
      this._bridgeParapetMat.normalMap = concreteNormal;
      this._bridgeParapetMat.normalScale = new THREE.Vector2(0.65, 0.65);
      this._bridgeParapetMat.needsUpdate = true;
    }

    if (!this._bridgeCapMat) {
      this._bridgeCapMat = new THREE.MeshStandardMaterial({
        color: isWinter ? 0x6c8299 : 0x526173,
        roughness: 0.72,
        metalness: 0.22
      });
    } else {
      this._bridgeCapMat.color.setHex(isWinter ? 0x6c8299 : 0x526173);
    }
    if (concreteNormal && this._bridgeCapMat.normalMap !== concreteNormal) {
      this._bridgeCapMat.normalMap = concreteNormal;
      this._bridgeCapMat.normalScale = new THREE.Vector2(0.55, 0.55);
      this._bridgeCapMat.needsUpdate = true;
    }
    if (metalRough && this._bridgeCapMat.roughnessMap !== metalRough) {
      this._bridgeCapMat.roughnessMap = metalRough;
      this._bridgeCapMat.needsUpdate = true;
    }

    seg.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mat = child.material;
      if (mat.bumpMap && mat.roughnessMap) {
        // Применяем процедурные PBR-карты асфальта (normalMap + roughnessMap) с безопасным фоллбэком
        if (asphaltNormal) {
          const normTex = asphaltNormal.clone();
          if (mat.map?.repeat) normTex.repeat.copy(mat.map.repeat);
          normTex.needsUpdate = true;
          mat.normalMap = normTex;
          mat.normalScale = new THREE.Vector2(0.75, 0.75);
        }
        if (asphaltRough) {
          const roughTex = asphaltRough.clone();
          if (mat.map?.repeat) roughTex.repeat.copy(mat.map.repeat);
          roughTex.needsUpdate = true;
          mat.roughnessMap = roughTex;
        }
        // Уважаем PBR-настройки покрытия (мокрые глянцевые лужи / заснеженная трасса / техно-биомы)
        if (timeOfDay !== 'night' && timeOfDay !== 'blood_moon' && mat.color) {
          mat.color.setHex(0xffffff);
        }
        if (isWetRoad && surface !== 'snow') {
          mat.bumpScale = 0.055;
          mat.roughness = Math.min(mat.roughness, surface === 'wet' ? 0.34 : 0.42);
          mat.metalness = Math.max(mat.metalness, 0.24);
        } else if (surface === 'snow') {
          mat.bumpScale = 0.14;
        } else if (mat.roughness > 0.75) {
          mat.color.setHex(0xffffff);
          mat.bumpScale = isWinter ? 0.16 : 0.2;
        }
        mat.needsUpdate = true;
      } else if (mat.color) {
        const hex = mat.color.getHex();
        if (hex === 0x7c8ea3) {
          child.material = this._bridgeParapetMat;
        } else if (hex === 0xb4c2d1) {
          child.material = isWinter && child.position.y < 0.5 ? this._bridgeParapetMat : this._bridgeCapMat;
        }
      }
    });
  }

  _buildBridge(totalLength, isEndless = false) {
    this._clearGroup(this.bridgeGroup);
    this.bridgeSegments.length = 0;

    const first = createBridgeSegment(this.theme, DEFAULT_BRIDGE_SEG_LEN, this.env);
    let segLen = first.userData?.length;
    if (!segLen || !Number.isFinite(segLen)) {
      const box = new THREE.Box3().setFromObject(first);
      const measured = box.max.z - box.min.z;
      segLen = measured > 4 ? measured : DEFAULT_BRIDGE_SEG_LEN;
    }
    this.bridgeSegLen = segLen;

    const startZ = 24;
    const safeLength = Math.max(180, Number(totalLength) || 285);
    const targetSpan = isEndless ? segLen * 8 : safeLength + startZ + 220;
    const count = Math.max(8, Math.ceil(targetSpan / segLen) + 1);

    for (let i = 0; i < count; i++) {
      const seg = i === 0 ? first : createBridgeSegment(this.theme, segLen, this.env);
      this._enhanceBridgeSegmentMaterials(seg);
      seg.position.set(0, 0, startZ - i * segLen);
      this.bridgeGroup.add(seg);
      this.bridgeSegments.push(seg);
    }
  }

  _recycleEndlessBridge() {
    const segLen = this.bridgeSegLen;
    let minZ = Infinity;
    for (const seg of this.bridgeSegments) {
      if (seg.position.z < minZ) minZ = seg.position.z;
    }
    for (const seg of this.bridgeSegments) {
      if (seg.position.z > this.playerZ + segLen * 1.6) {
        minZ -= segLen;
        seg.position.z = minZ;
      }
    }
  }

  _parseColorHex(colorVal, fallback = 0x38bdf8) {
    if (typeof colorVal === 'number' && Number.isFinite(colorVal)) {
      return colorVal;
    }
    if (typeof colorVal === 'string') {
      const cached = this._colorHexCache.get(colorVal);
      if (cached !== undefined) return cached;
      try {
        const hex = new THREE.Color(colorVal).getHex();
        this._colorHexCache.set(colorVal, hex);
        return hex;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }

  _resolveHeroDef(heroId) {
    return HERO_DEFS.find((h) => h.id === heroId) || HERO_DEFS[0];
  }

  _buildHeroSlotDef(entry) {
    const base = this._resolveHeroDef(typeof entry === 'string' ? entry : entry?.id);
    const baseRarity = base.baseRarity ?? 0;
    const rarity = Math.max(baseRarity, Number(entry?.rarity ?? baseRarity) || 0);
    return {
      id: base.id,
      name: entry?.name || base.name,
      spriteKey: entry?.spriteKey || base.spriteKey || 'soldier_blue',
      rarity,
      baseRarity,
      auraColor: entry?.auraColor || base.auraColor || '#38bdf8',
      bulletColor: entry?.bulletColor || base.bulletColor || '#38bdf8',
      skillType: entry?.skillType || base.skillType || 'twin_plasma',
      skillCooldown: Number(entry?.skillCooldown || base.skillCooldown || 2.5),
      dmgScale: Number(entry?.dmgScale || 1.0)
    };
  }

  _resolveHeroSquadDefs(source) {
    if (typeof source === 'string') {
      return [this._buildHeroSlotDef(source)];
    }
    if (source && typeof source === 'object') {
      if (Array.isArray(source.heroSquadDefs) && source.heroSquadDefs.length > 0) {
        return source.heroSquadDefs.slice(0, 3).map((d) => this._buildHeroSlotDef(d));
      }
      if (Array.isArray(source.heroSquadIds) && source.heroSquadIds.length > 0) {
        return source.heroSquadIds.slice(0, 3).map((id) => this._buildHeroSlotDef(id));
      }
      if ('outpost' in source || 'heroes' in source || 'heroSquad' in source || 'damageLevel' in source) {
        const computed = getFullPlayerStats(source);
        if (Array.isArray(computed.heroSquadDefs) && computed.heroSquadDefs.length > 0) {
          return computed.heroSquadDefs.slice(0, 3).map((d) => this._buildHeroSlotDef(d));
        }
        return [this._buildHeroSlotDef(computed.activeHero)];
      }
      if ('activeHero' in source) {
        return [this._buildHeroSlotDef(source.activeHero)];
      }
    }
    if (typeof loadSave === 'function') {
      const computed = getFullPlayerStats(loadSave());
      if (Array.isArray(computed.heroSquadDefs) && computed.heroSquadDefs.length > 0) {
        return computed.heroSquadDefs.slice(0, 3).map((d) => this._buildHeroSlotDef(d));
      }
      return [this._buildHeroSlotDef(computed.activeHero)];
    }
    return [this._buildHeroSlotDef(this.activeHero)];
  }

  _initHeroSkillTimers() {
    const count = Math.max(1, this.heroSquadDefs.length);
    this.heroSkillTimers = [];
    for (let i = 0; i < count; i++) {
      this.heroSkillTimers.push(1.4 + i * 0.65);
    }
    this.heroSkillTimer = this.heroSkillTimers[0] ?? 1.4;
  }

  _updateSquadClassMix() {
    const heroDefs =
      this.heroSquadDefs.length > 0
        ? this.heroSquadDefs
        : [this._buildHeroSlotDef(this.activeHero)];
    const total = Math.max(0, Math.floor(this.squadCount));
    const n = heroDefs.length;
    const base = Math.floor(total / n);
    const rem = total % n;
    this.squadClassMix = heroDefs.map((h, idx) => ({
      id: h.id,
      name: h.name,
      auraColor: h.auraColor,
      count: base + (idx < rem ? 1 : 0)
    }));
  }

  _extractHeroIdFromSave(saveOrHeroId) {
    const defs = this._resolveHeroSquadDefs(saveOrHeroId);
    return defs[0]?.id || HERO_DEFS[0].id;
  }

  setPreviewHero(saveOrHeroId) {
    const nextDefs = this._resolveHeroSquadDefs(saveOrHeroId);
    const nextHero = nextDefs[0]?.id || HERO_DEFS[0].id;
    this.heroSquadDefs = nextDefs;
    this.activeHero = nextHero;
    this.stats.activeHero = nextHero;
    this.stats.heroSquadIds = nextDefs.map((d) => d.id);
    this.stats.heroSquadDefs = nextDefs;
    this._syncSquadVisuals();
  }

  setSaveData(save) {
    if (!save || typeof save !== 'object') return;
    const computed = getFullPlayerStats(save);
    const nextDefs = this._resolveHeroSquadDefs(computed);
    this.heroSquadDefs = nextDefs;
    this.activeHero = nextDefs[0]?.id || HERO_DEFS[0].id;
    this.stats = {
      ...this.stats,
      ...computed,
      activeHero: this.activeHero,
      heroSquadIds: nextDefs.map((d) => d.id),
      heroSquadDefs: nextDefs
    };
    if (this.state === 'menu') {
      this._syncSquadVisuals();
    }
  }

  showMenuPreview(levelId = 1, save = null) {
    this.startPreview(levelId, save);
  }

  startPreview(levelNumber = 1, saveArg = null) {
    const cfg = getLevelConfig(levelNumber);
    this.level = cfg;
    this.raidMode = false;
    this.raidTimeLeft = 0;
    this.raidTotalDamage = 0;
    this.heroSquadDefs = this._resolveHeroSquadDefs(saveArg);
    this.activeHero = this.heroSquadDefs[0]?.id || HERO_DEFS[0].id;
    this.stats.activeHero = this.activeHero;
    this.stats.heroSquadIds = this.heroSquadDefs.map((d) => d.id);
    this.stats.heroSquadDefs = this.heroSquadDefs;

    this._resetEntities();
    const env = {
      timeOfDay: cfg.timeOfDay || 'day',
      weather: cfg.weather || 'clear',
      surface: cfg.surface || 'dry'
    };
    this._applyTheme(THEMES[cfg.theme] || THEMES.highway, env);

    this.playerX = 0;
    this.targetX = 0;
    this.playerZ = 0;
    this._squadLean = 0;
    this.squadCount = 12;
    this.hasMoto = false;
    this.hasHeli = false;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.weaponId = 'pistol';

    this._buildBridge(180, true);
    this._syncBiomeDecor(this.theme, 260);
    this._syncSquadVisuals();
    this.squadGroup.position.set(this.playerX, 0, this.playerZ);
    for (const m of this.soldierMeshes) {
      m.position.x = m.userData.offsetX ?? 0;
      m.position.z = m.userData.offsetZ ?? 0;
    }
    this.squadBadge.visible = false;

    // Живая AAA-диорама в меню: синие тактические ворота +2, золотой контейнер и зависший вертолёт
    const halfLane = BRIDGE_WIDTH / 4;
    const gateMesh = createGateMesh({ op: 'add', value: 2, shootable: true });
    gateMesh.position.set(-halfLane, 0, this.playerZ - 9.5);
    this.worldGroup.add(gateMesh);

    const containerMesh = createObstacleMesh('container', 40, { type: 'weapon', weapon: 'minigun' });
    containerMesh.position.set(halfLane, 0, this.playerZ - 11.2);
    this.worldGroup.add(containerMesh);

    const heliMesh = createHelicopterMesh();
    heliMesh.position.set(2.4, 3.25, this.playerZ - 5.2);
    this.worldGroup.add(heliMesh);

    this.menuProps = { gateMesh, containerMesh, heliMesh };

    this.state = 'menu';
    this.paused = false;
    this._ensureLoop();
  }

  startLevel(levelNumber, playerStats = {}, selectedPerkArg = null) {
    const cfg = getLevelConfig(levelNumber);
    this.level = cfg;
    this.raidMode = false;
    this.raidTimeLeft = 0;
    this.raidTotalDamage = 0;

    const savedState = typeof loadSave === 'function' ? loadSave() : {};
    const computedFromSave = getFullPlayerStats(savedState);
    const hasStatsFields =
      playerStats &&
      typeof playerStats === 'object' &&
      ('damageMult' in playerStats || 'startSquad' in playerStats);
    const hasSaveFields =
      playerStats &&
      typeof playerStats === 'object' &&
      !hasStatsFields &&
      ('damageLevel' in playerStats || 'startSquadLevel' in playerStats);

    this.save = hasSaveFields ? playerStats : savedState;
    this.challengeProfile = getAdaptiveChallengeProfile(this.save, cfg.id ?? levelNumber);
    this._rebuildHeroShotCycle();

    const mergedStats = hasStatsFields
      ? { ...computedFromSave, ...playerStats }
      : hasSaveFields
        ? getFullPlayerStats(playerStats)
        : computedFromSave;

    let resolvedPerk = null;
    if (selectedPerkArg && typeof selectedPerkArg === 'object' && selectedPerkArg.id) {
      resolvedPerk = selectedPerkArg;
    } else if (typeof selectedPerkArg === 'string') {
      resolvedPerk = getSelectedPerk({ ...savedState, selectedPerk: selectedPerkArg });
    } else if (playerStats?.selectedPerk && typeof playerStats.selectedPerk === 'object') {
      resolvedPerk = playerStats.selectedPerk;
    } else if (typeof playerStats?.selectedPerk === 'string') {
      resolvedPerk = getSelectedPerk({ ...savedState, selectedPerk: playerStats.selectedPerk });
    } else if (playerStats?.perk && typeof playerStats.perk === 'object') {
      resolvedPerk = playerStats.perk;
    } else if (typeof playerStats?.perk === 'string') {
      resolvedPerk = getSelectedPerk({ ...savedState, selectedPerk: playerStats.perk });
    } else {
      resolvedPerk = getSelectedPerk(hasSaveFields ? playerStats : savedState);
    }

    this.selectedPerk = resolvedPerk || { id: 'none' };
    const perkAlreadyApplied = Boolean(hasStatsFields && 'perkId' in playerStats);
    const perkExtraSquad = !perkAlreadyApplied && this.selectedPerk.id === 'squad' ? 3 : 0;
    const perkCoinMult = !perkAlreadyApplied && this.selectedPerk.id === 'coins' ? 1.5 : 1.0;
    this.bossDamageMult =
      perkAlreadyApplied && Number.isFinite(playerStats.bossDamageMult)
        ? Math.max(0.1, playerStats.bossDamageMult)
        : this.selectedPerk.id === 'boss_dmg'
          ? 1.35
          : 1.0;

    const resolvedSquadDefs = this._resolveHeroSquadDefs(
      mergedStats.heroSquadDefs?.length ? mergedStats : computedFromSave
    );
    const resolvedHero = resolvedSquadDefs[0]?.id || 'vector';
    this.heroSquadDefs = resolvedSquadDefs;
    this.activeHero = resolvedHero;

    this.stats = {
      startSquad: Math.max(1, Math.round((mergedStats.startSquad ?? 3) + perkExtraSquad)),
      damageMult: Math.max(0.1, mergedStats.damageMult ?? 1),
      fireRateMult: Math.max(0.1, mergedStats.fireRateMult ?? 1),
      critChance: Math.max(0, Math.min(1, mergedStats.critChance ?? 0)),
      critMultiplier: Math.max(1.5, mergedStats.critMultiplier ?? 2.0),
      armorChance: Math.max(0, Math.min(0.85, mergedStats.armorChance ?? 0)),
      coinMult: Math.max(0.1, (mergedStats.coinMult ?? 1) * perkCoinMult),
      rankDamageBonus: Math.max(0, mergedStats.rankDamageBonus ?? 0),
      tierDamageBonus: Math.max(0, mergedStats.tierDamageBonus ?? 0),
      overdriveChargeBonus: Math.max(0, mergedStats.overdriveChargeBonus ?? 0),
      activeHero: resolvedHero,
      heroDamageMult: Math.max(1, mergedStats.heroDamageMult ?? computedFromSave.heroDamageMult ?? 1),
      heroSquadIds: resolvedSquadDefs.map((d) => d.id),
      heroSquadDefs: resolvedSquadDefs,
      mixSynergyBonus: Math.max(0, mergedStats.mixSynergyBonus ?? computedFromSave.mixSynergyBonus ?? 0),
      hangarBonus: Math.max(0, mergedStats.hangarBonus ?? computedFromSave.hangarBonus ?? 0),
      reactorBonus: Math.max(0, mergedStats.reactorBonus ?? computedFromSave.reactorBonus ?? 0),
      reactorDurationBonus: Math.max(
        0,
        mergedStats.reactorDurationBonus ?? computedFromSave.reactorDurationBonus ?? 0
      ),
      droneCount: Math.max(0, Math.round(mergedStats.droneCount ?? computedFromSave.droneCount ?? 0)),
      droneDamageMult: Math.max(1, mergedStats.droneDamageMult ?? computedFromSave.droneDamageMult ?? 1),
      droneShieldCooldown: Math.max(
        4,
        mergedStats.droneShieldCooldown ?? computedFromSave.droneShieldCooldown ?? 15
      )
    };

    this._resetEntities();
    this.drones?.configure({
      baseCount: this.stats.droneCount || 0,
      damageMult: this.stats.droneDamageMult || 1,
      shieldCooldown: this.stats.droneShieldCooldown || 15
    });
    const env = {
      timeOfDay: cfg.timeOfDay || 'day',
      weather: cfg.weather || 'clear',
      surface: cfg.surface || 'dry'
    };
    this._applyTheme(THEMES[cfg.theme] || THEMES.highway, env);

    this.playerX = 0;
    this.targetX = 0;
    this.playerZ = 0;
    this._squadLean = 0;
    this.squadCount = Math.min(MAX_SQUAD_COUNT, this.stats.startSquad);
    this.hasMoto = false;
    this.hasHeli = false;
    this.coinsEarned = 0;
    this.fireTimer = 0;
    this._initHeroSkillTimers();
    this.hudTimer = 0;
    this.bossContactTimer = 0;
    this.cascadeCombo = 0;
    this.cascadeComboTimer = 0;
    this.pendingWaves = [];
    this.pendingMiniBosses = [];
    this._lastDirectorBannerTime = -10;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this._overdriveAuraTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.maxSquad = this.squadCount;
    this._critTextCooldown = 0;
    this._dmgTextCooldown = 0;
    this._enemyKillCoinCounter = 0;
    this.runStats = {
      kills: 0,
      bossKills: 0,
      gatesPassed: 0,
      containersBroken: 0,
      maxSquad: this.squadCount,
      maxCombo: 0,
      playTimeSec: 0
    };
    this.isDragging = false;
    this.activePointerId = null;

    this._setWeapon('pistol');
    this._buildBridge(cfg.length || 285, false);
    this._syncBiomeDecor(this.theme, (cfg.length || 285) + 120);
    this._spawnLevelShots(cfg.shots || []);

    this.squadBadge.visible = true;
    this._syncSquadVisuals();
    this._syncEnemyHordeMatrices();
    this._updateSquadBadge(true);

    this.state = 'playing';
    this.paused = false;
    this._updateSquadAura(0);

    // Атмосферные дымящиеся очаги по обочинам моста с 1-й секунды
    this._roadsideSmokeSide = 1;
    this._roadsideSmokeTimer = 2.8 + Math.random() * 1.2;
    this._spawnRoadsideSmoke(-1, -22);
    this._spawnRoadsideSmoke(1, -42);

    // Кино-интро: стартовый пролёт 3D AH-64 Apache (только визуал, 0 урона, если нет активного вертолёта-буста)
    if (!this.hasHeli && !this.helicopter) {
      this._startIntroApacheFlyby();
    }

    const cpMode = this.challengeProfile?.mode;
    const cpHordeMult = Number.isFinite(this.challengeProfile?.hordeCountMult)
      ? this.challengeProfile.hordeCountMult
      : 1;
    if (cpMode === 'overpower' && cpHordeMult >= 1.7) {
      this.callbacks.onBanner?.(
        `🔥 УСИЛЕННАЯ ОРДА ×${cpHordeMult.toFixed(1)} — ВРАГ БРОСИЛ РЕЗЕРВЫ!`,
        '#f97316'
      );
    } else if (cpMode === 'assist') {
      this.callbacks.onBanner?.('🛡️ ПОДДЕРЖКА ШТАБА — ПРОРВИСЬ НА СКИЛЛЕ!', '#38bdf8');
    }

    this._emitHud(true);
    this._ensureLoop();
  }

  startRaid(save = null) {
    const savedState =
      save && typeof save === 'object'
        ? save
        : typeof loadSave === 'function'
          ? loadSave()
          : {};
    this.save = savedState;
    const raidLevelId = Math.max(1, this.save?.maxLevel || this.save?.level || 1);
    this.challengeProfile = getAdaptiveChallengeProfile(this.save, raidLevelId);
    this._rebuildHeroShotCycle();
    const computed = getFullPlayerStats(savedState);
    const resolvedSquadDefs = this._resolveHeroSquadDefs(computed);
    const resolvedHero = resolvedSquadDefs[0]?.id || 'vector';

    this.level = {
      id: 0,
      name: 'РЕЙД НА ЛЕВИАФАНА',
      theme: 'highway',
      length: 99999,
      enemySpeedMult: 1.0,
      rewardCoins: 0
    };

    this.selectedPerk = { id: 'none' };
    this.bossDamageMult = 1.0;
    this.heroSquadDefs = resolvedSquadDefs;
    this.activeHero = resolvedHero;

    this.stats = {
      startSquad: Math.max(3, Math.round(computed.startSquad ?? 3)),
      damageMult: Math.max(0.1, computed.damageMult ?? 1),
      fireRateMult: Math.max(0.1, computed.fireRateMult ?? 1),
      critChance: Math.max(0, Math.min(1, computed.critChance ?? 0)),
      critMultiplier: Math.max(1.5, computed.critMultiplier ?? 2.0),
      armorChance: Math.max(0, Math.min(0.85, computed.armorChance ?? 0)),
      coinMult: Math.max(0.1, computed.coinMult ?? 1),
      rankDamageBonus: Math.max(0, computed.rankDamageBonus ?? 0),
      tierDamageBonus: Math.max(0, computed.tierDamageBonus ?? 0),
      overdriveChargeBonus: Math.max(0, computed.overdriveChargeBonus ?? 0),
      activeHero: resolvedHero,
      heroDamageMult: Math.max(1, computed.heroDamageMult ?? 1),
      heroSquadIds: resolvedSquadDefs.map((d) => d.id),
      heroSquadDefs: resolvedSquadDefs,
      mixSynergyBonus: Math.max(0, computed.mixSynergyBonus ?? 0),
      hangarBonus: Math.max(0, computed.hangarBonus ?? 0),
      reactorBonus: Math.max(0, computed.reactorBonus ?? 0),
      reactorDurationBonus: Math.max(0, computed.reactorDurationBonus ?? 0),
      droneCount: Math.max(0, Math.round(computed.droneCount ?? 0)),
      droneDamageMult: Math.max(1, computed.droneDamageMult ?? 1),
      droneShieldCooldown: Math.max(4, computed.droneShieldCooldown ?? 15)
    };

    this._resetEntities();
    this.drones?.configure({
      baseCount: this.stats.droneCount || 0,
      damageMult: this.stats.droneDamageMult || 1,
      shieldCooldown: this.stats.droneShieldCooldown || 15
    });
    this._applyTheme(THEMES.highway, { timeOfDay: 'day', weather: 'clear', surface: 'dry' });

    this.raidMode = true;
    this.raidTimeLeft = 45;
    this.raidTotalDamage = 0;
    this._raidGateTimer = 4.5;
    this._raidSupplyTimer = 8.5;
    this._raidWaveTimer = 2.8;
    this._raidSupplyStep = 0;

    this.playerX = 0;
    this.targetX = 0;
    this.playerZ = 0;
    this._squadLean = 0;
    this.squadCount = Math.min(MAX_SQUAD_COUNT, this.stats.startSquad);
    this.hasMoto = false;
    this.hasHeli = false;
    this.coinsEarned = 0;
    this.fireTimer = 0;
    this._initHeroSkillTimers();
    this.hudTimer = 0;
    this.bossContactTimer = 0;
    this.cascadeCombo = 0;
    this.cascadeComboTimer = 0;
    this.pendingWaves = [];
    this.pendingMiniBosses = [];
    this._lastDirectorBannerTime = -10;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this._overdriveAuraTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.maxSquad = this.squadCount;
    this._critTextCooldown = 0;
    this._dmgTextCooldown = 0;
    this._enemyKillCoinCounter = 0;
    this.runStats = {
      kills: 0,
      bossKills: 0,
      gatesPassed: 0,
      containersBroken: 0,
      maxSquad: this.squadCount,
      maxCombo: 0,
      playTimeSec: 0
    };
    this.isDragging = false;
    this.activePointerId = null;

    this._setWeapon('pistol');
    this._buildBridge(180, true);
    this._syncBiomeDecor(this.theme, 520);

    // Колоссальный ОКЕАНСКИЙ ЛЕВИАФАН впереди на боевой дистанции (~17 ед.)
    const raidBossHp = 999999999;
    const bossName = 'ОКЕАНСКИЙ ЛЕВИАФАН';
    const bossSubtitle = 'РЕЙД-БОСС';
    const bossMesh = createBossMesh(bossName, raidBossHp, this.theme, 'ice', bossSubtitle);
    bossMesh.position.set(0, 0, -17);
    bossMesh.scale.setScalar(1.28);
    updateBossBar(bossMesh, raidBossHp, raidBossHp, bossName, bossSubtitle);
    this.worldGroup.add(bossMesh);

    this.boss = {
      mesh: bossMesh,
      name: bossName,
      bossType: 'ice',
      bossSubtitle,
      x: 0,
      z: -17,
      hp: raidBossHp,
      maxHp: raidBossHp,
      radius: 2.6,
      baseScale: 1.28,
      baseSpeed: 0,
      speedMult: 1.0,
      maxPhases: 0,
      phasesTriggered: 0,
      phaseTriggered: false,
      phaseFlashTimer: 0,
      flashTimer: 0,
      punchScale: 1,
      frostSlowTimer: 0,
      isRaidBoss: true,
      alive: true
    };

    this.squadBadge.visible = true;
    this._syncSquadVisuals();
    this._syncEnemyHordeMatrices();
    this._updateSquadBadge(true);

    this.state = 'playing';
    this.paused = false;
    this._updateSquadAura(0);

    // Атмосферные дымящиеся очаги по обочинам моста с 1-й секунды
    this._roadsideSmokeSide = 1;
    this._roadsideSmokeTimer = 2.8 + Math.random() * 1.2;
    this._spawnRoadsideSmoke(-1, -22);
    this._spawnRoadsideSmoke(1, -42);

    // Кино-интро: стартовый пролёт 3D AH-64 Apache (только визуал, 0 урона, если нет активного вертолёта-буста)
    if (!this.hasHeli && !this.helicopter) {
      this._startIntroApacheFlyby();
    }
    this.callbacks.onBanner?.('🌊 РЕЙД НА ЛЕВИАФАНА · 45с!', '#38bdf8');
    this._emitHud(true);
    this._ensureLoop();
  }

  _setWeapon(weaponId) {
    const w = WEAPONS[weaponId] || WEAPONS.pistol;
    this.weaponId = w.id;
    // Цвет каждой пули задаётся через instanceColor (под цвет героя или Перегрузку)
    this.bulletMaterial.color.setHex(0xffffff);
  }

  _rebuildHeroShotCycle() {
    const rawPalette = this.challengeProfile?.heroBulletPalette;
    const palette =
      Array.isArray(rawPalette) && rawPalette.length > 0
        ? rawPalette.map((entry) => ({
            heroId: entry.heroId || 'vector',
            rarity: Number.isFinite(entry.rarity) ? entry.rarity : 0,
            colorHex: this._parseColorHex(entry.colorHex, 0x38bdf8),
            cssColor: entry.cssColor || '#38bdf8'
          }))
        : [{ heroId: 'vector', rarity: 0, colorHex: 0x38bdf8, cssColor: '#38bdf8' }];

    if (palette.length === 1) {
      this._heroShotCycle = palette;
      this._heroShotCursor = 0;
      return;
    }

    const sorted = [...palette].sort((a, b) => b.rarity - a.rarity);
    const maxRarity = sorted[0].rarity;
    const topEntries = sorted.filter((e) => e.rarity === maxRarity);
    const otherEntries = sorted.filter((e) => e.rarity < maxRarity);

    if (otherEntries.length === 0) {
      this._heroShotCycle = topEntries;
      this._heroShotCursor = 0;
      return;
    }

    // 70% выстрелов от героев высшей редкости + 30% от остальных героев в отряде
    const pattern = [1, 1, 0, 1, 1, 0, 1, 1, 0, 1];
    const cycle = [];
    let topIdx = 0;
    let otherIdx = 0;
    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i] === 1) {
        cycle.push(topEntries[topIdx % topEntries.length]);
        topIdx++;
      } else {
        cycle.push(otherEntries[otherIdx % otherEntries.length]);
        otherIdx++;
      }
    }
    this._heroShotCycle = cycle;
    this._heroShotCursor = 0;
  }

  _getTotalDamageMult() {
    // stats.damageMult из getFullPlayerStats уже включает damageLevel, rankDamageBonus и tierDamageBonus
    return this.stats.damageMult || 1;
  }

  _addCoins(baseAmount) {
    const mult = this.stats.coinMult || 1;
    this.coinsEarned += Math.max(1, Math.round(baseAmount * mult));
  }

  _addOverdrive(amount) {
    if (this.overdriveTimer > 0 || amount <= 0) return;
    const bonusMult = 1 + Math.max(this.stats.overdriveChargeBonus || 0, this.stats.reactorBonus || 0);
    this.overdriveCharge = Math.min(100, this.overdriveCharge + amount * bonusMult);
  }

  _registerKill(isBoss = false) {
    this.runStats.kills += 1;
    if (isBoss) {
      this.runStats.bossKills += 1;
    }
    this.comboCount += 1;
    if (this.comboCount > this.maxCombo) {
      this.maxCombo = this.comboCount;
    }
    if (this.maxCombo > (this.runStats.maxCombo || 0)) {
      this.runStats.maxCombo = this.maxCombo;
    }
    this.comboTimer = 2.6;
  }

  _rollBulletDamage(baseDamage, pos, showNormalText = false) {
    if (this.stats.critChance > 0 && Math.random() < this.stats.critChance) {
      const critDamage = baseDamage * (this.stats.critMultiplier || 2.0);
      if (this._critTextCooldown <= 0 && pos) {
        this._critTextCooldown = 0.32;
        const dmgLabel = `${formatBigNumber(Math.max(1, Math.round(critDamage)))}!`;
        this.effects.spawnFloatingText(
          { x: pos.x, y: 1.95, z: pos.z },
          dmgLabel,
          '#facc15'
        );
      }
      return critDamage;
    }
    if (showNormalText && this._dmgTextCooldown <= 0 && pos) {
      this._dmgTextCooldown = 0.28;
      this.effects.spawnFloatingText(
        { x: pos.x + (Math.random() - 0.5) * 0.6, y: 1.75, z: pos.z },
        formatBigNumber(Math.max(1, Math.round(baseDamage))),
        '#f8fafc'
      );
    }
    return baseDamage;
  }

  _tryArmorBlock(pos) {
    if (this.stats.armorChance > 0 && Math.random() < this.stats.armorChance) {
      const fxPos = pos || { x: this.playerX, y: 1.9, z: this.playerZ };
      this.effects.spawnFloatingText(
        { x: fxPos.x, y: 1.95, z: fxPos.z },
        'БЛОК!',
        '#38bdf8'
      );
      this.effects.spawnRing(
        { x: this.playerX, y: 0.2, z: this.playerZ },
        0x38bdf8,
        2.2
      );
      return true;
    }
    return false;
  }

  activateOverdrive() {
    if (this.state !== 'playing' || this.paused) return false;
    if (this.overdriveCharge < 100 || this.overdriveTimer > 0) return false;

    this.overdriveCharge = 0;
    this.overdriveTimer = 5.0 + (this.stats.reactorDurationBonus || 0);
    this._overdriveAuraTimer = 0.55;
    this.bulletMaterial.color.setHex(0xffffff);

    if (typeof this.effects.spawnUpgradeAura === 'function') {
      this.effects.spawnUpgradeAura({ x: this.playerX, y: 0.15, z: this.playerZ }, 3.1);
    } else {
      this.effects.spawnRing({ x: this.playerX, y: 0.2, z: this.playerZ }, 0xfacc15, 3.6);
    }
    this.effects.addShake(0.25);
    this.sound?.playUpgrade?.();
    this.callbacks.onBanner?.('⚡ ПЕРЕГРУЗКА! ×2 ОГОНЬ!', '#facc15');
    this._emitHud(true);
    return true;
  }

  _grantMoto() {
    if (this.hasMoto) {
      const prevCount = this.squadCount;
      this.squadCount = Math.min(MAX_SQUAD_COUNT, this.squadCount + 6);
      const gained = this.squadCount - prevCount;
      this.effects.spawnFloatingText(
        { x: this.playerX, y: 2.6, z: this.playerZ },
        gained > 0 ? `+${gained}` : 'МАКС!',
        '#38bdf8'
      );
      return;
    }
    this.hasMoto = true;
    this.motoMesh = createMotoMesh();
    this.motoMesh.position.set(0, 0, -0.85);
    this.squadGroup.add(this.motoMesh);
    this.sound?.playUpgrade?.();
  }

  _grantHelicopter(spawnX, spawnZ) {
    const tier = this.challengeProfile?.heliTier ?? 0;
    const tierRingColor = tier >= 2 ? 0xfbbf24 : tier === 1 ? 0xf97316 : 0x38bdf8;
    const heliDuration = HELI_DURATION * (1 + (this.stats.hangarBonus || 0) * 0.35);
    if (this.helicopter && this.helicopter.active) {
      this.helicopter.timer = heliDuration;
      this.helicopter.departing = false;
      this.hasHeli = true;
      this.effects.spawnRing(
        { x: this.helicopter.x, y: 1.5, z: this.helicopter.z },
        tierRingColor,
        3.8
      );
      this.sound?.playUpgrade?.();
      return;
    }

    const mesh = createHelicopterMesh(tier);
    const startX = Number.isFinite(spawnX) ? spawnX : this.playerX;
    const startZ = Number.isFinite(spawnZ) ? spawnZ : this.playerZ - 2;
    mesh.position.set(startX, 2.2, startZ);
    this.worldGroup.add(mesh);

    this.helicopter = {
      mesh,
      tier,
      active: true,
      departing: false,
      x: startX,
      y: 2.2,
      z: startZ,
      timer: heliDuration,
      mgTimer: 0.15,
      rocketTimer: 0.65,
      smokeTimer: 0
    };
    this.hasHeli = true;

    this.effects.spawnRing({ x: startX, y: 0.4, z: startZ }, tierRingColor, 4.0);
    this.sound?.playUpgrade?.();
    this.sound?.playBiplane?.();
  }

  _spawnEnemyCluster(count, zFront, laneX, spreadX, depth, hp, enemyType = 'raider', speedScale = 1) {
    const clampedCount = Math.max(1, Math.round(count));
    const minX = -PLAYER_HALF_LIMIT - 0.55;
    const maxX = PLAYER_HALF_LIMIT + 0.55;
    const cols = Math.max(4, Math.min(12, Math.round(spreadX * 2.9)));
    const rows = Math.max(1, Math.ceil(clampedCount / cols));
    const rowStep = Math.max(0.62, Math.min(1.02, (depth || rows * 0.85) / rows));
    const isMixed = enemyType === 'mixed';
    const fixedType = ENEMY_TYPE_CONFIG[enemyType] ? enemyType : 'raider';
    const mixProfile = BIOME_MIXED_ENEMIES[this.theme?.id] || BIOME_MIXED_ENEMIES.highway;
    const baseHp = Math.max(1, hp || 5);

    for (let i = 0; i < clampedCount; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const u = cols > 1 ? col / (cols - 1) - 0.5 : 0;
      const jitterX = (Math.random() - 0.5) * 0.38;
      const jitterZ = (Math.random() - 0.5) * 0.34;
      const ex = THREE.MathUtils.clamp(laneX + u * 2 * spreadX + jitterX, minX, maxX);
      const ez = zFront - row * rowStep + jitterZ;

      let type = fixedType;
      if (isMixed) {
        const rowFrac = rows > 1 ? row / rows : 0.5;
        if (rowFrac < 0.25) {
          type = mixProfile.front;
        } else if (rowFrac >= 0.75) {
          type = mixProfile.back;
        } else {
          type = mixProfile.mid;
        }
      }

      const typeCfg = ENEMY_TYPE_CONFIG[type] || ENEMY_TYPE_CONFIG.raider;
      const enemyHp = isMixed
        ? Math.max(1, Math.round(baseHp * (typeCfg.mixedHpMult ?? typeCfg.hpMult ?? 1.0)))
        : Math.max(1, Math.round(baseHp * (typeCfg.hpMult ?? 1.0)));

      this.enemies.push({
        type,
        speedMult: typeCfg.speedMult * speedScale,
        hitRadiusX: typeCfg.hitRadiusX,
        x: ex,
        z: ez,
        hp: enemyHp,
        maxHp: enemyHp,
        phase: Math.random() * Math.PI * 2,
        flashTimer: 0,
        alive: true
      });
    }
  }

  _getDefaultBossType() {
    const themeId = this.theme?.id || 'highway';
    if (themeId === 'winter' || themeId === 'alpine' || themeId === 'glacier' || this.theme?.isWinter) {
      return 'ice';
    }
    if (themeId === 'city' || themeId === 'industrial' || themeId === 'harbor') {
      return 'urban_juggernaut';
    }
    if (themeId === 'desert' || themeId === 'sunset' || themeId === 'canyon_red' || themeId === 'ruins') {
      return 'sand_scorpion';
    }
    if (themeId === 'volcano' || themeId === 'citadel_omega') {
      return 'magma_overlord';
    }
    if (themeId === 'swamp' || themeId === 'jungle') {
      return 'toxic_mutant';
    }
    if (themeId === 'spaceport' || themeId === 'lunar') {
      return 'orbital_mech';
    }
    if (themeId === 'neon_tokyo' || themeId === 'cyber') {
      return 'neon_samurai';
    }
    return 'titan';
  }

  _computeLiveCombatDps() {
    const activeWeapon = WEAPONS[this.weaponId] || WEAPONS.pistol;
    const weaponDmg = activeWeapon.damage || 1;
    const pellets = activeWeapon.pellets || 1;
    const fireRate = (activeWeapon.fireRate || 4) * (this.stats?.fireRateMult || 1);
    const sq = Math.max(1, this.squadCount || 1);
    const effSq = sq <= 35 ? sq : Math.min(sq, 35 + Math.pow(sq - 35, 0.72) * 2.2);
    const critChance = Math.max(0, Math.min(1, this.stats?.critChance || 0));
    const critMult = 1 + critChance * Math.max(0, (this.stats?.critMultiplier || 2.0) - 1);
    let legendaryCount = this.challengeProfile?.legendaryCount;
    let mythicCount = this.challengeProfile?.mythicCount;
    if (legendaryCount === undefined || mythicCount === undefined) {
      const heroDefs = Array.isArray(this.heroSquadDefs) ? this.heroSquadDefs : [];
      legendaryCount = 0;
      mythicCount = 0;
      for (const h of heroDefs) {
        const r = h?.baseRarity ?? 0;
        if (r >= 4) mythicCount += 1;
        else if (r === 3) legendaryCount += 1;
      }
    }
    const heroSkillMult = 1 + (legendaryCount || 0) * 0.22 + (mythicCount || 0) * 0.45;
    const totalDmgMult = this._getTotalDamageMult();
    const squadDps =
      weaponDmg * pellets * totalDmgMult * fireRate * effSq * critMult * heroSkillMult;
    const droneCount =
      this.drones?.getActiveCount?.() ||
      this.drones?.getCount?.() ||
      this.stats?.droneCount ||
      0;
    const droneDps = droneCount * (12 * totalDmgMult * (this.stats?.droneDamageMult || 1));
    const hasHeli = Boolean(
      this.hasHeli || this.helicopter || this.helicopterTimer > 0 || this.heliMesh?.visible
    );
    const heliDps = hasHeli
      ? 55 * totalDmgMult * (1 + (this.stats?.hangarBonus || 0) * 0.15)
      : 0;
    return {
      realDps: Math.max(8, squadDps + droneDps + heliDps),
      droneCount,
      hasHeli
    };
  }

  _processPendingWaves() {
    const hasWaves = this.pendingWaves && this.pendingWaves.length > 0;
    const hasMiniBosses = this.pendingMiniBosses && this.pendingMiniBosses.length > 0;
    if (!hasWaves && !hasMiniBosses) return;
    const trackLength = Math.max(120, this.level?.length || 285);
    const levelId = this.level?.id || 1;
    if (hasWaves) {
      for (let i = 0; i < this.pendingWaves.length; i++) {
        const w = this.pendingWaves[i];
        if (w.spawned) continue;
        if (this.playerZ - w.z <= 40) {
          w.spawned = true;
          const { realDps, droneCount, hasHeli } = this._computeLiveCombatDps();
          const progress = Math.min(1, Math.max(0, Math.abs(w.z) / trackLength));
          const dir = computeLiveWaveDirective({
            squadCount: this.squadCount,
            elapsedSec: this.elapsed,
            realDps,
            hasHeli,
            droneCount,
            baseCount: w.count,
            baseHp: w.hp,
            challengeProfile: this.challengeProfile,
            levelId,
            progress,
            isMiniBossHorde: Boolean(w.isMiniBossHorde)
          });
          const speedScale = dir.intensity === 'ramp' ? 0.8 : 1;
          this._spawnEnemyCluster(
            dir.count,
            w.z,
            w.laneX,
            Math.min(w.spreadX ?? 3.4, dir.spreadX),
            dir.depth,
            dir.hp,
            w.enemyType,
            speedScale
          );
          if (dir.intensity === 'red_ocean' && this.elapsed - this._lastDirectorBannerTime >= 9) {
            this._lastDirectorBannerTime = this.elapsed;
            this.callbacks.onBanner?.('🔥 НАТИСК ОРДЫ!', '#f97316');
          }
        }
      }
    }
    if (hasMiniBosses) {
      for (let i = 0; i < this.pendingMiniBosses.length; i++) {
        const mb = this.pendingMiniBosses[i];
        if (mb.spawned) continue;
        if (this.playerZ - mb.z <= 42) {
          mb.spawned = true;
          const { realDps } = this._computeLiveCombatDps();
          const progress = Math.min(1, Math.max(0, Math.abs(mb.z) / trackLength));
          const bossHp = computeLiveMiniBossHp({
            realDps,
            elapsedSec: this.elapsed,
            progress,
            rawBossHp: mb.rawBossHp,
            challengeProfile: this.challengeProfile,
            squadCount: this.squadCount
          });
          const mbMesh = createBossMesh(mb.bossName, bossHp, this.theme, mb.bossType, mb.bossSubtitle);
          mbMesh.position.set(mb.laneX, 0, mb.z);
          mbMesh.scale.setScalar(0.78);
          updateBossBar(mbMesh, bossHp, bossHp, mb.bossName, mb.bossSubtitle);
          this.worldGroup.add(mbMesh);
          this.miniBosses.push({
            mesh: mbMesh,
            name: mb.bossName,
            bossType: mb.bossType,
            bossSubtitle: mb.bossSubtitle,
            x: mb.laneX,
            z: mb.z,
            hp: bossHp,
            maxHp: bossHp,
            radius: 1.55,
            baseScale: 0.78,
            punchScale: 1,
            flashTimer: 0,
            contactTimer: 0,
            alive: true
          });
        }
      }
    }
  }

  _spawnLevelShots(shots) {
    const halfLane = BRIDGE_WIDTH / 4;
    const cp = this.challengeProfile || { hpMult: 1, bossHpMult: 1, hordeCountMult: 1, enemySpeedMult: 1 };
    const enemyHpMult = Math.max(0.35, Number.isFinite(cp.hpMult) ? cp.hpMult : 1);
    const bossHpMult = Math.max(0.35, Number.isFinite(cp.bossHpMult) ? cp.bossHpMult : 1);
    const hordeCountMult = Math.max(0.45, Number.isFinite(cp.hordeCountMult) ? cp.hordeCountMult : 1);

    // Реальный DPS отряда и героев (оружие × totalDmgMult × скорострельность × отряд × крит × навыки Легенд/Мификов)
    const activeWeapon = WEAPONS[this.weaponId] || WEAPONS.pistol;
    const weaponDmg = activeWeapon.damage || 1;
    const weaponPellets = activeWeapon.pellets || 1;
    const effectiveFireRate = (activeWeapon.fireRate || 4) * (this.stats?.fireRateMult || 1);
    const startSquad = Math.max(1, this.squadCount || this.stats?.startSquad || 3);
    const effectiveSquad =
      startSquad <= 35
        ? startSquad
        : Math.min(startSquad, 35 + Math.pow(startSquad - 35, 0.72) * 2.2);
    const critChance = Math.max(0, Math.min(1, this.stats?.critChance || 0));
    const critMult = 1 + critChance * Math.max(0, (this.stats?.critMultiplier || 2.0) - 1);
    const heroDefs = Array.isArray(this.heroSquadDefs) ? this.heroSquadDefs : [];
    let legendaryCount = 0;
    let mythicCount = 0;
    for (const h of heroDefs) {
      const r = h?.baseRarity ?? 0;
      if (r >= 4) mythicCount += 1;
      else if (r === 3) legendaryCount += 1;
    }
    const heroSkillMult = 1 + legendaryCount * 0.22 + mythicCount * 0.45;
    const realHeroDps = Math.max(
      8,
      weaponDmg *
        weaponPellets *
        this._getTotalDamageMult() *
        effectiveFireRate *
        effectiveSquad *
        critMult *
        heroSkillMult
    );

    const trackLength = Math.max(120, this.level?.length || 285);
    const getProgressiveObjectHp = (rawBaseHp, shotZ, factor = 1.0) => {
      const baseHp = Math.max(1, Math.round(rawBaseHp || 20));
      const progress = Math.min(1, Math.max(0, Math.abs(shotZ || 0) / trackLength));
      let durationMult;
      if (progress < 0.25) {
        durationMult = 0.28 + progress * 1.1;
      } else if (progress < 0.58) {
        durationMult = 1.05 + progress * 2.4;
      } else {
        durationMult = 2.2 + progress * 2.8;
      }
      const targetHp = Math.max(baseHp, Math.round(realHeroDps * durationMult * factor));
      return Math.max(1, targetHp);
    };

    for (const shot of shots) {
      if (shot.type === 'gate_cascade') {
        const count = Math.max(1, shot.count || 8);
        const stepZ = shot.stepZ ?? 2.2;
        const zStart = shot.zStart ?? shot.z ?? -16;
        const value = shot.value ?? 1;
        const x = shot.side === 'left' ? -halfLane : halfLane;

        for (let i = 0; i < count; i++) {
          const gz = zStart - i * stepZ;
          const gateData = {
            op: shot.op || 'add',
            value,
            shootable: Boolean(shot.shootable),
            step: shot.step || 1,
            max: shot.max ?? 99
          };
          const mesh = createGateMesh(gateData);
          mesh.position.set(x, 0, gz);
          this.worldGroup.add(mesh);

          this.cascadeGates.push({
            ...gateData,
            mesh,
            x,
            z: gz,
            active: true,
            hitAccum: 0,
            punchScale: 1
          });
        }
      } else if (shot.type === 'gate_pair') {
        const leftData = { ...shot.left };
        const rightData = { ...shot.right };

        const leftMesh = createGateMesh(leftData);
        leftMesh.position.set(-halfLane, 0, shot.z);
        this.worldGroup.add(leftMesh);

        const rightMesh = createGateMesh(rightData);
        rightMesh.position.set(halfLane, 0, shot.z);
        this.worldGroup.add(rightMesh);

        this.gatePairs.push({
          z: shot.z,
          active: true,
          left: {
            ...leftData,
            mesh: leftMesh,
            x: -halfLane,
            z: shot.z,
            hitAccum: 0,
            punchScale: 1
          },
          right: {
            ...rightData,
            mesh: rightMesh,
            x: halfLane,
            z: shot.z,
            hitAccum: 0,
            punchScale: 1
          }
        });
      } else if (shot.type === 'obstacle_row') {
        for (const item of shot.items || []) {
          const scaledHp = getProgressiveObjectHp(item.hp || 25, shot.z, 1.0);
          const obsMesh = createObstacleMesh(item.kind, scaledHp, item.reward);
          updateObstacleLabel(obsMesh, scaledHp);
          obsMesh.position.set(item.x, 0, shot.z);
          this.worldGroup.add(obsMesh);

          const radius =
            item.kind === 'container'
              ? 1.55
              : item.kind === 'snowball'
                ? 1.25
                : 1.05;

          this.obstacles.push({
            kind: item.kind,
            x: item.x,
            z: shot.z,
            hp: scaledHp,
            maxHp: scaledHp,
            reward: item.reward,
            radius,
            mesh: obsMesh,
            punchScale: 1,
            flashTimer: 0,
            smokeTimer: 0,
            alive: true
          });
        }
      } else if (shot.type === 'hazard_row') {
        const biomeId = this.theme?.id || 'highway';
        for (const item of shot.items || []) {
          const kind = item.kind;
          let mesh = null;
          let destructible = false;
          let radius = 1.05;
          let scaledHp = 0;

          if (kind === 'explosive_barrel') {
            scaledHp = getProgressiveObjectHp(item.hp || 40, shot.z, 0.65);
            mesh = createExplosiveBarrelMesh(scaledHp);
            mesh.userData?.updateLabel?.(scaledHp);
            destructible = true;
            radius = 1.05;
          } else if (kind === 'road_crack') {
            mesh = createRoadCrackMesh(biomeId, item.width || 2.5, item.length || 3.6);
          } else if (kind === 'barricade') {
            mesh = createBarricadeMesh(biomeId, item.width || 2.4);
          } else if (kind === 'enemy_turret') {
            scaledHp = getProgressiveObjectHp(item.hp || 80, shot.z, 1.0);
            mesh = createEnemyTurretMesh(scaledHp);
            mesh.userData?.updateLabel?.(scaledHp);
            destructible = true;
            radius = 1.25;
          } else if (kind === 'rolling_barrel') {
            scaledHp = getProgressiveObjectHp(item.hp || 50, shot.z, 1.0);
            mesh = createRollingBarrelMesh(scaledHp);
            mesh.userData?.updateLabel?.(scaledHp);
            destructible = true;
            radius = 1.05;
          } else if (kind === 'drone_pickup') {
            mesh = createDronePickupMesh(item.role || 'assault');
          } else {
            continue;
          }

          mesh.position.set(item.x || 0, 0, shot.z);
          this.worldGroup.add(mesh);

          this.hazards.push({
            kind,
            x: item.x || 0,
            z: shot.z,
            hp: scaledHp,
            maxHp: scaledHp,
            destructible,
            radius,
            width: item.width || (kind === 'barricade' ? 2.4 : 2.5),
            length: item.length || 3.6,
            slowFactor: item.slowFactor || 0.48,
            blastRadius: item.blastRadius || 4.2,
            blastDamageMult: item.blastDamageMult || 3.5,
            fireRate: item.fireRate || 1.4,
            damage: item.damage || 1,
            fireTimer: 0.35 + Math.random() * 0.45,
            speed: item.speed || 6.5,
            role: item.role || 'assault',
            hitCd: 0,
            flashTimer: 0,
            mesh,
            alive: true
          });
        }
      } else if (shot.type === 'miniboss_horde') {
        const laneX =
          shot.laneX !== undefined
            ? shot.laneX
            : shot.side === 'right'
              ? halfLane * 0.9
              : shot.side === 'left'
                ? -halfLane * 0.9
                : 0;
        // Мини-босса спавнит живой AI-Режиссёр за 42м до игрока с расчётом HP по реальному DPS
        this.pendingMiniBosses.push({
          z: shot.z,
          laneX,
          rawBossHp: shot.bossHp ?? shot.hp ?? 200,
          bossName: shot.bossName || shot.name || 'МИНИ-БОСС',
          bossType: shot.bossType || this._getDefaultBossType(),
          bossSubtitle: shot.bossSubtitle || '',
          spawned: false
        });

        // Свиту мини-босса спавнит живой AI-Режиссёр за 40м до игрока с учётом текущего отряда
        this.pendingWaves.push({
          z: shot.z - 2.1,
          count: shot.count || 70,
          hp: shot.enemyHp || 5,
          spreadX: shot.spreadX ?? 2.0,
          laneX,
          depth: shot.depth ?? 13.5,
          enemyType: shot.enemyType || 'raider',
          isMiniBossHorde: true,
          spawned: false
        });
      } else if (shot.type === 'enemy_wave') {
        this.pendingWaves.push({
          z: shot.z,
          count: shot.count || 40,
          hp: shot.hp || 5,
          spreadX: shot.spreadX ?? 3.4,
          laneX: shot.laneX ?? 0,
          depth: shot.depth,
          enemyType: shot.enemyType || 'raider',
          spawned: false
        });
      } else if (shot.type === 'boss') {
        const bossName = shot.name || 'БОСС';
        const minBossHp = Math.round(realHeroDps * 3.8);
        const maxBossHp = Math.round(realHeroDps * 11.5);
        const bossHp = Math.max(
          1,
          Math.round(Math.min(maxBossHp, Math.max(minBossHp, (shot.hp || 380) * bossHpMult)))
        );
        const bossType = shot.bossType || this._getDefaultBossType();
        const bossSubtitle = shot.bossSubtitle || '';
        const maxPhases = Math.max(1, shot.bossPhases || 1);
        const bossMesh = createBossMesh(bossName, bossHp, this.theme, bossType, bossSubtitle);
        bossMesh.position.set(0, 0, shot.z);
        updateBossBar(bossMesh, bossHp, bossHp, bossName, bossSubtitle);
        this.worldGroup.add(bossMesh);

        this.boss = {
          mesh: bossMesh,
          name: bossName,
          bossType,
          bossSubtitle,
          x: 0,
          z: shot.z,
          hp: bossHp,
          maxHp: bossHp,
          radius: 2.1,
          baseSpeed: BOSS_BASE_SPEED[bossType] || 2.6,
          speedMult: 1.0,
          maxPhases,
          phasesTriggered: 0,
          phaseTriggered: false,
          phaseFlashTimer: 0,
          flashTimer: 0,
          punchScale: 1,
          alive: true
        };
      }
    }
  }

  _syncSquadVisuals() {
    const targetVisuals = Math.min(Math.max(0, Math.floor(this.squadCount)), MAX_VISUAL_SOLDIERS);
    const heroDefs =
      this.heroSquadDefs.length > 0
        ? this.heroSquadDefs
        : [this._buildHeroSlotDef(this._resolveHeroDef(this.activeHero))];

    this._updateSquadClassMix();

    const heroCount = Math.min(targetVisuals, heroDefs.length);

    // Обрезаем лишних бойцов, если отряд уменьшился
    while (this.soldierMeshes.length > targetVisuals) {
      const m = this.soldierMeshes.pop();
      this.squadGroup.remove(m);
      this._disposeSoldierMesh(m);
    }

    // 1. Первые 1..3 позиции — Герои-лидеры в первом ряду строя
    for (let i = 0; i < heroCount; i++) {
      const h = heroDefs[i];
      const existing = this.soldierMeshes[i];
      const targetRarity = h.rarity ?? h.baseRarity ?? 0;
      const needsHeroSwap =
        !existing ||
        !existing.userData?.isHeroLeader ||
        existing.userData?.heroId !== h.id ||
        existing.userData?.rarity !== targetRarity;

      if (needsHeroSwap) {
        const leaderMesh = createHeroLeaderMesh(h.spriteKey, h.id, targetRarity, h.auraColor);
        leaderMesh.userData.phase = i * 1.1;
        if (existing) {
          this.squadGroup.remove(existing);
          this._disposeSoldierMesh(existing);
          this.soldierMeshes[i] = leaderMesh;
        } else {
          this.soldierMeshes.push(leaderMesh);
        }
        this.squadGroup.add(leaderMesh);
      }

      const leader = this.soldierMeshes[i];
      leader.userData.heroClassIndex = i;
      leader.userData.heroDef = h;
    }

    // 2. Остальные бойцы — пропорционально распределены по классам микс-отряда (i % heroDefs.length)
    const enableEliteClones = this.squadCount >= 6 && heroDefs.length >= 2;
    const eliteCloneEndIdx = heroCount + 6;

    for (let i = heroCount; i < targetVisuals; i++) {
      let m = this.soldierMeshes[i];
      if (!m || m.userData?.isHeroLeader) {
        const soldier = createSoldierMesh(true);
        soldier.userData.phase = Math.random() * Math.PI * 2;
        if (m) {
          this.squadGroup.remove(m);
          this._disposeSoldierMesh(m);
          this.soldierMeshes[i] = soldier;
        } else {
          this.soldierMeshes.push(soldier);
        }
        this.squadGroup.add(soldier);
        m = soldier;
      }

      const classIdx = i % heroDefs.length;
      const classHero = heroDefs[classIdx];
      m.userData.heroClassIndex = classIdx;
      m.userData.heroDef = classHero;

      // Красим ауру под ногами каждого бойца в цвет его класса из микса
      if (m.userData.ringMat) {
        m.userData.ringMat.color.setHex(this._parseColorHex(classHero.auraColor, 0x38bdf8));
      }

      // Первые 6 элитных клонов за лидерами при миксе (squad >= 6) показывают спрайты классов
      const desiredSpriteKey =
        enableEliteClones && i < eliteCloneEndIdx
          ? classHero.spriteKey || 'soldier_blue'
          : m.userData.defaultSpriteKey || 'soldier_blue';

      if (m.userData.bodyMat && m.userData.spriteKey !== desiredSpriteKey) {
        m.userData.bodyMat.map = getSpriteTexture(desiredSpriteKey);
        m.userData.bodyMat.needsUpdate = true;
        m.userData.spriteKey = desiredSpriteKey;
      }
    }

    this.heroLeaderMeshes = this.soldierMeshes.slice(0, heroCount);
    this.heroLeaderMesh = this.heroLeaderMeshes[0] || null;

    const goldenAngle = 2.39996323;
    const spacing = 0.41;
    const zShift = this.hasMoto ? 0.55 : 0;
    const minWorldX = -BRIDGE_WIDTH / 2 + 0.55;
    const maxWorldX = BRIDGE_WIDTH / 2 - 0.55;

    for (let i = 0; i < this.soldierMeshes.length; i++) {
      const m = this.soldierMeshes[i];
      let ox;
      let oz;
      if (i < heroCount) {
        // Построение первого ряда для 1, 2 или 3 Героев-лидеров
        if (heroCount === 1) {
          ox = 0;
          oz = this.hasMoto ? 0.32 : -0.35;
        } else if (heroCount === 2) {
          ox = i === 0 ? -0.95 : 0.95;
          oz = -0.35 + zShift;
        } else {
          if (i === 0) {
            ox = 0;
            oz = -0.55 + zShift;
          } else if (i === 1) {
            ox = -1.25;
            oz = -0.05 + zShift;
          } else {
            ox = 1.25;
            oz = -0.05 + zShift;
          }
        }
      } else {
        const backIdx = i - heroCount + 1;
        const r = spacing * Math.sqrt(backIdx + (this.hasMoto ? 1.8 : 0.45));
        const angle = backIdx * goldenAngle;
        ox = Math.cos(angle) * r;
        oz = Math.sin(angle) * r * 0.85 + zShift + (heroCount >= 2 ? 0.68 : 0.22);
      }

      const clampedWorldX = THREE.MathUtils.clamp(this.playerX + ox, minWorldX, maxWorldX);
      ox = clampedWorldX - this.playerX;

      m.userData.offsetX = ox;
      m.userData.offsetZ = oz;
    }
  }

  _ensureLoop() {
    if (this.rafId !== null || this.destroyed) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(tick);
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        this._update(dt);
      }
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _updateWorldTextures(dt) {
    const gateTex = getGatePatternTexture();
    if (gateTex) {
      gateTex.offset.y -= dt * 1.45;
    }
    const waterTex = getWaterTexture();
    if (waterTex) {
      waterTex.offset.y += dt * 0.28;
    }
    if (this.oceanMesh) {
      updateOcean(this.oceanMesh, this.elapsed, this.playerZ);
    }
  }

  _update(dt) {
    this.elapsed += dt;
    this._updateWorldTextures(dt);

    if (this.state === 'menu') {
      this._updateMenuPreview(dt);
      return;
    }

    if (this.state === 'playing') {
      this._updatePlaying(dt);
    } else if (this.state === 'victory' || this.state === 'defeat') {
      this._currentRoadSpeed = 0;
      this._updatePostGame(dt);
    }

    const roadSpeed = this._currentRoadSpeed || 0;
    this.effects.update(dt, roadSpeed);
    this.destruction?.update(dt, roadSpeed);
    this.legendaryVfx?.update(dt);
    this._updateSnow(dt);
    this._updateLighting(dt);
    this._updateCamera();
    this.biomeDecor?.update(dt, this.camera.position.z, this.elapsed);
  }

  _updateMenuPreview(dt) {
    this._currentRoadSpeed = RUN_SPEED * 0.68;
    this.playerZ -= this._currentRoadSpeed * dt;
    this.playerX = Math.sin(this.elapsed * 0.85) * 1.15;
    const previewVx = Math.cos(this.elapsed * 0.85) * 1.15 * 0.85;
    this._recycleEndlessBridge();

    this.squadGroup.position.set(this.playerX, 0, this.playerZ);
    this._animateSquad(dt, previewVx);

    // Держим объекты диорамы в идеальном среднем плане впереди отряда
    if (this.menuProps) {
      const halfLane = BRIDGE_WIDTH / 4;
      const { gateMesh, containerMesh, heliMesh } = this.menuProps;
      if (gateMesh) {
        gateMesh.position.set(-halfLane, 0, this.playerZ - 9.5);
      }
      if (containerMesh) {
        containerMesh.position.set(halfLane, 0, this.playerZ - 11.2);
        const rewardGroup = containerMesh.userData?.rewardMesh || containerMesh.userData?.rewardGroup;
        if (rewardGroup) {
          rewardGroup.rotation.y += dt * 1.6;
        }
      }
      if (heliMesh) {
        const hx = 2.4 + Math.sin(this.elapsed * 1.05) * 0.55;
        const hy = 3.25 + Math.sin(this.elapsed * 2.2) * 0.22;
        const hvx = Math.cos(this.elapsed * 1.05) * 0.55 * 1.05;
        heliMesh.position.set(hx, hy, this.playerZ - 5.2);
        if (typeof heliMesh.userData?.animateHeli === 'function') {
          heliMesh.userData.animateHeli(dt, this.elapsed, hvx);
        } else {
          heliMesh.rotation.z = -Math.cos(this.elapsed * 1.05) * 0.08;
          if (heliMesh.userData?.mainRotor) {
            heliMesh.userData.mainRotor.rotation.y += 28 * dt;
          }
          if (heliMesh.userData?.tailRotor) {
            heliMesh.userData.tailRotor.rotation.x += 34 * dt;
          }
        }
      }
    }

    this._updateSnow(dt);
    this._updateLighting(dt);

    // Ракурс меню: отряд Синих Акул + Герой в верхне-среднем центре (44–49% от верха),
    // полностью над нижней панелью консоли и под верхним баром, с живой диорамой впереди
    const sway = Math.sin(this.elapsed * 0.55) * 0.95;
    this.camera.position.set(
      sway * 0.45,
      14.5 + Math.sin(this.elapsed * 0.5) * 0.25,
      this.playerZ + 22.0
    );
    this.camera.lookAt(sway * 0.12, 0.5, this.playerZ + 1.2);
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
    this.biomeDecor?.update(dt, this.camera.position.z, this.elapsed);
  }

  _updatePostGame(dt) {
    for (let i = this.pendingExplosions.length - 1; i >= 0; i--) {
      const ex = this.pendingExplosions[i];
      ex.delay -= dt;
      if (ex.delay <= 0) {
        if (typeof this.effects.spawnExplosion === 'function') {
          this.effects.spawnExplosion(ex.pos, 1.45, Boolean(this.theme?.isWinter));
        } else {
          this.effects.spawnBurst(ex.pos, ex.color, 26, 9.5);
          this.effects.spawnRing(ex.pos, 0xfacc15, 5.0);
        }
        this.effects?.spawnExplosionPlume?.(ex.pos.x, ex.pos.y, ex.pos.z, 2.8, 1.4);
        this.triggerExplosionLight(ex.pos.x, ex.pos.y + 0.5, ex.pos.z, ex.color || 0xff7a22, 16, 0.38);
        this.effects.addShake(0.35);
        this.sound?.playExplode?.();
        this.pendingExplosions.splice(i, 1);
      }
    }
    this._updateBiplanesAndBombs(dt);
    this._updateHelicopter(dt);
    this._updateHeliRockets(dt);
  }

  _updatePlaying(dt) {
    this.runStats.playTimeSec += dt;
    if (this.squadCount > this.runStats.maxSquad) {
      this.runStats.maxSquad = this.squadCount;
    }
    if (this.squadCount > this.maxSquad) {
      this.maxSquad = this.squadCount;
    }

    if (this.raidMode) {
      this.raidTimeLeft = Math.max(0, this.raidTimeLeft - dt);
      if (this.raidTimeLeft <= 0) {
        this._triggerRaidComplete();
        return;
      }
    }

    if (this._critTextCooldown > 0) {
      this._critTextCooldown -= dt;
    }
    if (this._dmgTextCooldown > 0) {
      this._dmgTextCooldown -= dt;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      this._overdriveAuraTimer -= dt;
      if (this._overdriveAuraTimer <= 0 && this.overdriveTimer > 0) {
        this._overdriveAuraTimer = 0.55;
        if (typeof this.effects.spawnUpgradeAura === 'function') {
          this.effects.spawnUpgradeAura({ x: this.playerX, y: 0.15, z: this.playerZ }, 2.9);
        }
      }
      if (this.overdriveTimer <= 0) {
        this.bulletMaterial.color.setHex(0xffffff);
      }
    }

    if (this.cascadeComboTimer > 0) {
      this.cascadeComboTimer -= dt;
      if (this.cascadeComboTimer <= 0) {
        this.cascadeCombo = 0;
      }
    }

    // 1. Horizontal keyboard input (respects road_crack slow zone)
    const slowFactor = this.roadSlowFactor || 1.0;
    const keyDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (keyDir !== 0) {
      this.targetX = THREE.MathUtils.clamp(
        this.targetX + keyDir * 10.8 * slowFactor * dt,
        -PLAYER_HALF_LIMIT,
        PLAYER_HALF_LIMIT
      );
    }

    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.lerp(
      this.playerX,
      this.targetX,
      Math.min(1, dt * 16 * (0.45 + 0.55 * slowFactor))
    );
    const vx = dt > 0 ? (this.playerX - prevX) / dt : 0;

    // 2. Forward speed (slow down when engaging boss; raid keeps full ocean run)
    let forwardSpeed = RUN_SPEED * slowFactor;
    if (!this.raidMode && this.boss && this.boss.alive) {
      const distToBoss = this.playerZ - this.boss.z;
      if (distToBoss <= 5.5) {
        forwardSpeed = 0;
      } else if (distToBoss <= 16) {
        forwardSpeed = RUN_SPEED * 0.24 * slowFactor;
      }
    }
    this._currentRoadSpeed = forwardSpeed;
    this.playerZ -= forwardSpeed * dt;
    if (this.raidMode) {
      this._recycleEndlessBridge();
      this._updateRaidSpawns(dt);
    }

    // 3. Squad positioning & animation
    this.squadGroup.position.set(this.playerX, 0, this.playerZ);
    this._syncSquadVisuals();
    this._animateSquad(dt, vx);
    this._updateSquadBadge();
    this._updateSquadAura(dt);

    // 4. Auto-firing, Hero Skills & Helicopter support
    this._updateShooting(dt);
    this._updateHeroSkill(dt);
    if (this.state !== 'playing') return;
    this._updateHeroBeams(dt);
    this._updateHelicopter(dt);
    this._updateHeliRockets(dt);
    this._updateIntroApacheFlyby(dt);
    this._updateRoadsideSmoke(dt);
    if (this.state !== 'playing') return;
    this._updateDrones(dt);
    if (this.state !== 'playing') return;

    // 5. Bullets & collisions
    this._updateBullets(dt);
    if (this.state !== 'playing') return;

    // 6. Gates, cascades, obstacles, hazards, horde, mini-bosses, boss, airstrikes
    this._updateGates(dt);
    if (this.state !== 'playing') return;
    this._updateCascadeGates(dt);
    if (this.state !== 'playing') return;
    this._updateObstacles(dt);
    if (this.state !== 'playing') return;
    this._updateHazards(dt);
    if (this.state !== 'playing') return;
    this._updateEnemyBolts(dt);
    if (this.state !== 'playing') return;
    this._processPendingWaves();
    this._updateEnemies(dt);
    if (this.state !== 'playing') return;
    this._updateMiniBosses(dt);
    if (this.state !== 'playing') return;
    this._updateBoss(dt);
    if (this.state !== 'playing') return;
    this._updateBiplanesAndBombs(dt);

    // 7. HUD update (~15 Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.065) {
      this.hudTimer = 0;
      this._emitHud(false);
    }
  }

  _updateRaidSpawns(dt) {
    const halfLane = BRIDGE_WIDTH / 4;

    // 1. Периодические полезные ворота (+2/+4/×2 каждые ~7с)
    this._raidGateTimer -= dt;
    if (this._raidGateTimer <= 0) {
      this._raidGateTimer = 7.0;
      const gz = this.playerZ - 42;
      const roll = Math.random();
      let leftData;
      let rightData;
      if (roll < 0.35) {
        leftData = { op: 'add', value: 4, shootable: true, step: 1, max: 14 };
        rightData = { op: 'mul', value: 2, shootable: false };
      } else if (roll < 0.7) {
        leftData = { op: 'mul', value: 2, shootable: false };
        rightData = { op: 'add', value: 4, shootable: true, step: 1, max: 14 };
      } else {
        leftData = { op: 'add', value: 2, shootable: true, step: 1, max: 12 };
        rightData = { op: 'add', value: 4, shootable: true, step: 1, max: 16 };
      }

      const leftMesh = createGateMesh(leftData);
      leftMesh.position.set(-halfLane, 0, gz);
      this.worldGroup.add(leftMesh);

      const rightMesh = createGateMesh(rightData);
      rightMesh.position.set(halfLane, 0, gz);
      this.worldGroup.add(rightMesh);

      this.gatePairs.push({
        z: gz,
        active: true,
        left: { ...leftData, mesh: leftMesh, x: -halfLane, z: gz, hitAccum: 0, punchScale: 1 },
        right: { ...rightData, mesh: rightMesh, x: halfLane, z: gz, hitAccum: 0, punchScale: 1 }
      });
    }

    // 2. Контейнеры снабжения (вертолёт / оружие) каждые ~11.5с
    this._raidSupplyTimer -= dt;
    if (this._raidSupplyTimer <= 0) {
      this._raidSupplyTimer = 11.5;
      const cz = this.playerZ - 46;
      const cx = (Math.random() < 0.5 ? -1 : 1) * (halfLane * 0.82);
      const weaponChain = ['smg', 'shotgun', 'minigun', 'laser'];
      const isHeli = this._raidSupplyStep % 2 === 1;
      const reward = isHeli
        ? { type: 'helicopter' }
        : {
            type: 'weapon',
            weapon: weaponChain[Math.min(weaponChain.length - 1, Math.floor(this._raidSupplyStep / 2))]
          };
      this._raidSupplyStep += 1;

      const obsHp = Math.max(18, Math.round(24 * this._getTotalDamageMult()));
      const obsMesh = createObstacleMesh('container', obsHp, reward);
      obsMesh.position.set(cx, 0, cz);
      this.worldGroup.add(obsMesh);
      this.obstacles.push({
        kind: 'container',
        x: cx,
        z: cz,
        hp: obsHp,
        maxHp: obsHp,
        reward,
        radius: 1.55,
        mesh: obsMesh,
        punchScale: 1,
        flashTimer: 0,
        smokeTimer: 0,
        alive: true
      });
    }

    // 3. Небольшие волны миньонов для зарядки Перегрузки, комбо и маневров
    this._raidWaveTimer -= dt;
    if (this._raidWaveTimer <= 0) {
      this._raidWaveTimer = 6.0;
      const wz = this.playerZ - 36;
      const laneX = (Math.random() - 0.5) * (PLAYER_HALF_LIMIT * 1.2);
      const minionHp = Math.max(4, Math.round(5.5 * this._getTotalDamageMult()));
      const minionType = Math.random() < 0.35 ? 'runner' : 'raider';
      this._spawnEnemyCluster(9, wz, laneX, 1.9, 3.2, minionHp, minionType);
    }
  }

  _findHeroSkillTarget(preferHeavy = false) {
    const maxRange = 38;
    if (preferHeavy) {
      if (this.boss && this.boss.alive) {
        const dz = this.playerZ - this.boss.z;
        if (dz > -1 && dz < maxRange) {
          return { kind: 'boss', entity: this.boss, x: this.boss.x, z: this.boss.z };
        }
      }
      let bestMb = null;
      let bestMbDist = maxRange;
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        const dz = this.playerZ - mb.z;
        if (dz > -1 && dz < bestMbDist) {
          bestMbDist = dz;
          bestMb = mb;
        }
      }
      if (bestMb) {
        return { kind: 'miniboss', entity: bestMb, x: bestMb.x, z: bestMb.z };
      }
      let bestShield = null;
      let bestShieldDist = maxRange;
      for (const e of this.enemies) {
        if (!e.alive || e.type !== 'shield') continue;
        const dz = this.playerZ - e.z;
        if (dz > -1 && dz < bestShieldDist) {
          bestShieldDist = dz;
          bestShield = e;
        }
      }
      if (bestShield) {
        return { kind: 'enemy', entity: bestShield, x: bestShield.x, z: bestShield.z };
      }
    }

    let nearest = null;
    let nearestDist = maxRange;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dz = this.playerZ - e.z;
      if (dz > -1 && dz < nearestDist) {
        nearestDist = dz;
        nearest = { kind: 'enemy', entity: e, x: e.x, z: e.z };
      }
    }
    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      const dz = this.playerZ - mb.z;
      if (dz > -1 && dz < nearestDist) {
        nearestDist = dz;
        nearest = { kind: 'miniboss', entity: mb, x: mb.x, z: mb.z };
      }
    }
    if (this.boss && this.boss.alive) {
      const dz = this.playerZ - this.boss.z;
      if (dz > -1 && dz < nearestDist) {
        nearest = { kind: 'boss', entity: this.boss, x: this.boss.x, z: this.boss.z };
      }
    }
    return nearest;
  }

  _spawnRailgunBeam(startX, startZ, endX, endZ, colorHex = 0x22d3ee, width = 0.24, life = 0.26) {
    const dx = endX - startX;
    const dz = endZ - startZ;
    const length = Math.max(1.0, Math.hypot(dx, dz));
    const geo = new THREE.BoxGeometry(width, width, length);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((startX + endX) * 0.5, 1.15, (startZ + endZ) * 0.5);
    mesh.rotation.y = Math.atan2(dx, dz);
    this.worldGroup.add(mesh);
    this.heroBeams.push({ mesh, life, maxLife: life, mode: 'beam' });
  }

  _spawnOrbitalColumn(x, z, colorHex = 0xf43f5e, radius = 0.85, life = 0.48) {
    const height = 24;
    const geo = new THREE.CylinderGeometry(radius * 0.72, radius * 1.15, height, 14, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, height * 0.5, z);
    this.worldGroup.add(mesh);
    this.heroBeams.push({ mesh, life, maxLife: life, mode: 'column' });
  }

  _spawnSingularityOrb(x, z, colorHex = 0x2dd4bf, life = 0.46) {
    const geo = new THREE.IcosahedronGeometry(1.15, 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 1.35, z);
    this.worldGroup.add(mesh);
    this.heroBeams.push({ mesh, life, maxLife: life, mode: 'vortex' });
  }

  _updateHeroBeams(dt) {
    for (let i = this.heroBeams.length - 1; i >= 0; i--) {
      const beam = this.heroBeams[i];
      beam.life -= dt;
      if (beam.life <= 0) {
        this.worldGroup.remove(beam.mesh);
        beam.mesh.geometry?.dispose?.();
        beam.mesh.material?.dispose?.();
        this.heroBeams.splice(i, 1);
      } else {
        const frac = beam.life / beam.maxLife;
        beam.mesh.material.opacity = frac * 0.95;
        if (beam.mode === 'column') {
          beam.mesh.scale.set(0.35 + frac * 1.15, 1, 0.35 + frac * 1.15);
          beam.mesh.rotation.y += dt * 8.0;
        } else if (beam.mode === 'vortex') {
          const pulse = 0.4 + Math.sin((1 - frac) * Math.PI) * 1.35;
          beam.mesh.scale.setScalar(pulse);
          beam.mesh.rotation.y += dt * 11.0;
          beam.mesh.rotation.x += dt * 6.5;
        } else {
          beam.mesh.scale.set(frac * 1.4, frac * 1.4, 1);
        }
      }
    }
  }

  _updateHeroSkill(dt) {
    if (this.squadCount <= 0) return;
    const heroDefs =
      this.heroSquadDefs.length > 0
        ? this.heroSquadDefs
        : [this._buildHeroSlotDef(this._resolveHeroDef(this.activeHero))];

    if (this.heroSkillTimers.length !== heroDefs.length) {
      this._initHeroSkillTimers();
    }

    const w = WEAPONS[this.weaponId] || WEAPONS.pistol;
    const isOverdrive = this.overdriveTimer > 0;
    const squadScale = Math.max(3, Math.sqrt(this.squadCount) * 2.2);
    const baseCoreDmg = Math.max(
      12,
      w.damage * squadScale * this._getTotalDamageMult() * (isOverdrive ? 1.4 : 1.0)
    );

    for (let slotIdx = 0; slotIdx < heroDefs.length; slotIdx++) {
      this.heroSkillTimers[slotIdx] -= dt;
      if (slotIdx === 0) {
        this.heroSkillTimer = this.heroSkillTimers[0];
      }
      if (this.heroSkillTimers[slotIdx] > 0) continue;

      const hero = heroDefs[slotIdx];
      const skillType = hero.skillType || 'twin_plasma';
      const preferHeavy =
        skillType === 'railgun_pierce' ||
        skillType === 'rocket_barrage' ||
        skillType === 'orbital_beam';
      const target = this._findHeroSkillTarget(preferHeavy);
      if (!target) {
        this.heroSkillTimers[slotIdx] = 0.25;
        continue;
      }

      this.heroSkillTimers[slotIdx] = Math.max(1.2, hero.skillCooldown || 2.4);
      const slotWeight = slotIdx === 0 ? 1.0 : 0.72;
      const heroBaseDmg = baseCoreDmg * slotWeight;

      const leaderMesh = this.heroLeaderMeshes[slotIdx];
      const originX = leaderMesh ? this.playerX + leaderMesh.position.x : this.playerX;
      const originZ = leaderMesh ? this.playerZ + leaderMesh.position.z - 0.55 : this.playerZ - 0.65;

      this._castHeroSkill(hero, skillType, originX, originZ, target, heroBaseDmg);
    }
  }

  _castHeroSkill(hero, skillType, originX, originZ, target, heroBaseDmg) {
    if (!target || this.state !== 'playing') return;
    if (skillType === 'twin_plasma') {
      // Вектор: сдвоенные яркие циановые плазменные болты (2.0x урона героя)
      const boltDmg = heroBaseDmg; // 2 болта × 1.0x = 2.0x
      const speed = 64;
      for (const offset of [-0.34, 0.34]) {
        this._spawnBullet(originX + offset, 1.0, originZ, 0, 0, -speed, boltDmg, 1.55, 0x38bdf8);
        if (typeof this.effects.spawnMuzzleFlash === 'function') {
          this.effects.spawnMuzzleFlash({ x: originX + offset, y: 1.0, z: originZ - 0.15 }, 0x38bdf8);
        }
      }
      this.effects.spawnRing({ x: originX, y: 0.2, z: originZ }, 0x38bdf8, 2.2);
      this.sound?.playShot?.('laser');
    } else if (skillType === 'fire_aoe') {
      // Вулкан: огненный залп по площади (2.2x урона героя в радиусе 3.4)
      const blastDmg = heroBaseDmg * 2.2;
      const radius = 3.4;
      const pos = { x: target.x, y: 1.1, z: target.z };

      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - target.x, e.z - target.z) <= radius) {
          this._damageEnemy(e, blastDmg);
        }
      }
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        if (Math.hypot(mb.x - target.x, mb.z - target.z) <= radius + mb.radius * 0.5) {
          this._damageMiniBoss(mb, blastDmg);
        }
      }
      if (this.boss && this.boss.alive) {
        if (Math.hypot(this.boss.x - target.x, this.boss.z - target.z) <= radius + this.boss.radius * 0.5) {
          this._damageBoss(blastDmg);
        }
      }

      if (typeof this.effects.spawnExplosion === 'function') {
        this.effects.spawnExplosion(pos, 1.25, false);
      } else {
        this.effects.spawnBurst(pos, 0xf97316, 22, 9.2);
      }
      this.effects.spawnBurst(pos, 0xf97316, 16, 8.5);
      this.effects.spawnRing({ x: target.x, y: 0.2, z: target.z }, 0xf97316, 3.8);
      this.effects.spawnFloatingText({ x: target.x, y: 2.2, z: target.z }, '🔥 ВУЛКАН!', '#fb923c');
      this.effects.addShake(0.16);
      this.sound?.playExplode?.();
    } else if (skillType === 'railgun_pierce') {
      // Призрак: пробивной фиолетовый рельсотрон (3.5x по боссу/мини-боссу/щиту + пробитие линии)
      const heavyDmg = heroBaseDmg * 3.5;
      const pierceDmg = heroBaseDmg * 1.8;

      this._spawnRailgunBeam(originX, originZ, target.x, target.z, 0xa855f7, 0.28, 0.28);

      const segDx = target.x - originX;
      const segDz = target.z - originZ;
      const segLenSq = Math.max(0.01, segDx * segDx + segDz * segDz);
      for (const e of this.enemies) {
        if (!e.alive || e === target.entity) continue;
        const proj = THREE.MathUtils.clamp(
          ((e.x - originX) * segDx + (e.z - originZ) * segDz) / segLenSq,
          0,
          1
        );
        const px = originX + segDx * proj;
        const pz = originZ + segDz * proj;
        if (Math.hypot(e.x - px, e.z - pz) <= 1.05) {
          this._damageEnemy(e, e.type === 'shield' ? heavyDmg : pierceDmg);
        }
      }

      if (target.kind === 'boss' && this.boss && this.boss.alive) {
        this._damageBoss(heavyDmg);
      } else if (target.kind === 'miniboss' && target.entity?.alive) {
        this._damageMiniBoss(target.entity, heavyDmg);
      } else if (target.kind === 'enemy' && target.entity?.alive) {
        this._damageEnemy(target.entity, heavyDmg);
      }

      this.effects.spawnRing({ x: target.x, y: 0.25, z: target.z }, 0xa855f7, 3.2);
      this.effects.spawnBurst({ x: target.x, y: 1.2, z: target.z }, 0xc084fc, 16, 9.0);
      this.effects.spawnFloatingText({ x: target.x, y: 2.3, z: target.z }, '⚡ ПРИЗРАК!', '#c084fc');
      this.effects.addShake(0.14);
      this.sound?.playShot?.('laser');
    } else if (skillType === 'cryo_pulse') {
      // Фрост: крио-импульс (2.0x урона + замедление 30% на 2.2с врагам и боссу)
      const cryoDmg = heroBaseDmg * 2.0;
      const pulseRadius = 5.5;
      const pos = { x: target.x, y: 1.0, z: target.z };

      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - target.x, e.z - target.z) <= pulseRadius) {
          e.frostSlowTimer = Math.max(e.frostSlowTimer || 0, 2.2);
          this._damageEnemy(e, cryoDmg);
        }
      }
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        if (Math.hypot(mb.x - target.x, mb.z - target.z) <= pulseRadius + mb.radius) {
          mb.frostSlowTimer = Math.max(mb.frostSlowTimer || 0, 2.2);
          this._damageMiniBoss(mb, cryoDmg);
        }
      }
      if (this.boss && this.boss.alive) {
        const distZ = this.playerZ - this.boss.z;
        if (
          (distZ > -1 && distZ < 38) ||
          Math.hypot(this.boss.x - target.x, this.boss.z - target.z) <= pulseRadius + this.boss.radius
        ) {
          this.boss.frostSlowTimer = Math.max(this.boss.frostSlowTimer || 0, 2.2);
          this._damageBoss(cryoDmg);
        }
      }

      this.effects.spawnRing({ x: target.x, y: 0.25, z: target.z }, 0x22d3ee, 5.4);
      this.effects.spawnBurst(pos, 0x67e8f9, 22, 8.6);
      this.effects.spawnFloatingText({ x: target.x, y: 2.2, z: target.z }, '❄️ ФРОСТ!', '#67e8f9');
      this.sound?.playGateFlip?.();
    } else if (skillType === 'rocket_barrage') {
      // Титан-X (Легендарный): залп 6 разрывных золотых мини-ракет (5.0x суммарного урона)
      const rocketCount = 6;
      const perRocketDmg = (heroBaseDmg * 5.0) / rocketCount;
      const vfxTargets = [];
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const dz = this.playerZ - e.z;
        if (dz > -1 && dz < 42) {
          vfxTargets.push({ x: e.x, y: 0.9, z: e.z });
          if (vfxTargets.length >= 6) break;
        }
      }
      if (this.boss && this.boss.alive && vfxTargets.length < 6) {
        const dz = this.playerZ - this.boss.z;
        if (dz > -1 && dz < 46) {
          vfxTargets.push({ x: this.boss.x, y: 1.4, z: this.boss.z });
        }
      }
      for (let r = 0; r < rocketCount; r++) {
        const spreadX = (r - 2.5) * 0.42;
        const spreadZ = (Math.random() - 0.5) * 1.4;
        const tx = THREE.MathUtils.clamp(target.x + spreadX * 1.1, -PLAYER_HALF_LIMIT, PLAYER_HALF_LIMIT);
        const tz = target.z + spreadZ;
        if (vfxTargets.length < 6) {
          vfxTargets.push({ x: tx, y: 0.9, z: tz });
        }
        this._spawnHeliRocket(
          originX + (r % 2 === 0 ? -0.45 : 0.45),
          1.6 + (r % 3) * 0.28,
          originZ,
          tx,
          tz,
          {
            damage: perRocketDmg,
            blastRadius: 3.1,
            colorHex: 0xf59e0b,
            explosionScale: 1.05,
            speed: 48
          }
        );
      }
      this.legendaryVfx?.spawnRocketBarrage({ x: originX, y: 1.6, z: originZ }, vfxTargets);
      this.effects.spawnRing({ x: originX, y: 0.25, z: originZ }, 0xf59e0b, 3.0);
      this.effects.spawnFloatingText({ x: target.x, y: 2.5, z: target.z }, '🚀 ТИТАН-X!', '#fbbf24');
      this.effects.addShake(0.22);
      this.sound?.playExplode?.();
    } else if (skillType === 'chain_lightning') {
      // Валькирия (Легендарная): цепная молния до 5 врагов + босс (3.8x урона каждому)
      const chainDmg = heroBaseDmg * 3.8;
      const targets = [];

      // Собираем ближайших живых врагов впереди (до 5)
      const enemyCandidates = [];
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const dz = this.playerZ - e.z;
        if (dz > -1 && dz < 38) {
          enemyCandidates.push({ kind: 'enemy', entity: e, x: e.x, z: e.z, dist: dz });
        }
      }
      enemyCandidates.sort((a, b) => a.dist - b.dist);
      for (let i = 0; i < Math.min(5, enemyCandidates.length); i++) {
        targets.push(enemyCandidates[i]);
      }

      // Добавляем мини-боссов в радиусе (если есть свободные слоты или приоритет)
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        const dz = this.playerZ - mb.z;
        if (dz > -1 && dz < 38 && targets.length < 5) {
          targets.push({ kind: 'miniboss', entity: mb, x: mb.x, z: mb.z });
        }
      }

      // Всегда поражаем босса, если он на дистанции боя
      if (this.boss && this.boss.alive) {
        const dz = this.playerZ - this.boss.z;
        if (dz > -1 && dz < 42) {
          targets.push({ kind: 'boss', entity: this.boss, x: this.boss.x, z: this.boss.z });
        }
      }

      if (targets.length === 0 && target) {
        targets.push(target);
      }
      if (targets.length === 0) return;

      this.legendaryVfx?.spawnChainLightning(
        { x: originX, y: 1.5, z: originZ },
        targets.slice(0, 5).map((t) => ({ x: t.x, y: 1.1, z: t.z }))
      );

      let prevX = originX;
      let prevZ = originZ;
      for (let i = 0; i < targets.length; i++) {
        const tItem = targets[i];
        const arcColor = i % 2 === 0 ? 0xfde047 : 0x38bdf8;
        this._spawnRailgunBeam(prevX, prevZ, tItem.x, tItem.z, arcColor, 0.18, 0.24);
        prevX = tItem.x;
        prevZ = tItem.z;

        if (tItem.kind === 'boss' && this.boss && this.boss.alive) {
          this._damageBoss(chainDmg);
        } else if (tItem.kind === 'miniboss' && tItem.entity?.alive) {
          this._damageMiniBoss(tItem.entity, chainDmg);
        } else if (tItem.kind === 'enemy' && tItem.entity?.alive) {
          this._damageEnemy(tItem.entity, chainDmg);
        }

        this.effects.spawnBurst({ x: tItem.x, y: 1.2, z: tItem.z }, arcColor, 8, 7.2);
        if (i === 0) {
          this.effects.spawnFloatingText(
            { x: tItem.x, y: 2.35, z: tItem.z },
            `⚡ ${formatBigNumber(Math.round(chainDmg))}`,
            '#fde047'
          );
        } else if (i <= 3) {
          this.effects.spawnFloatingText({ x: tItem.x, y: 2.0, z: tItem.z }, '⚡', '#38bdf8');
        }
      }
      this.effects.spawnRing({ x: targets[0].x, y: 0.25, z: targets[0].z }, 0xeab308, 3.6);
      this.effects.addShake(0.18);
      this.sound?.playShot?.('laser');
    } else if (skillType === 'orbital_beam') {
      // Омега-Зеро (Мифический): вертикально-продольный багрово-фиолетовый орбитальный луч (8.0x по боссу + срез линии)
      const bossDmg = heroBaseDmg * 8.0;
      const waveDmg = heroBaseDmg * 4.5;
      const laneX = target.x;
      const endZ = Math.min(target.z - 8, this.playerZ - 36);

      // Вертикальная колонна аннигиляции с небес + продольный луч через полосу моста
      this.legendaryVfx?.spawnOrbitalBeam({ x: laneX, y: 0, z: target.z }, 36);
      this._spawnOrbitalColumn(laneX, target.z, 0xf43f5e, 1.05, 0.5);
      this._spawnOrbitalColumn(laneX, target.z, 0xa855f7, 0.52, 0.45);
      this._spawnRailgunBeam(originX, originZ, laneX, endZ, 0xf43f5e, 0.62, 0.44);
      this._spawnRailgunBeam(originX, originZ, laneX, endZ, 0xa855f7, 0.26, 0.42);

      // Срезаем врагов и мини-боссов по полосе луча
      const halfBeamW = 2.1;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.z <= originZ && e.z >= endZ - 2 && Math.abs(e.x - laneX) <= halfBeamW) {
          this._damageEnemy(e, waveDmg);
        }
      }
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        if (mb.z <= originZ && mb.z >= endZ - 3 && Math.abs(mb.x - laneX) <= halfBeamW + mb.radius) {
          this._damageMiniBoss(mb, bossDmg * 0.75);
        }
      }
      if (this.boss && this.boss.alive) {
        const dz = this.playerZ - this.boss.z;
        if (dz > -1 && dz < 44) {
          this._damageBoss(bossDmg);
        }
      }

      this.effects.spawnRing({ x: laneX, y: 0.25, z: target.z }, 0xf43f5e, 6.2);
      this.effects.spawnRing({ x: laneX, y: 0.35, z: target.z }, 0xa855f7, 4.2);
      this.effects.spawnBurst({ x: laneX, y: 1.2, z: target.z }, 0xf43f5e, 24, 11.0);
      this.effects.spawnBurst({ x: laneX, y: 3.4, z: target.z }, 0xa855f7, 18, 9.5);
      this.effects.spawnFloatingText(
        { x: laneX, y: 2.7, z: target.z },
        '☄️ ОМЕГА-ЗЕРО!',
        '#fb7185'
      );
      this.effects.addShake(0.36);
      this.sound?.playExplode?.();
      this.sound?.playShot?.('laser');
    } else if (skillType === 'gravity_vortex') {
      // Левиафан-Прайм (Мифический): бирюзово-пурпурный грави-вихрь (6.5x AoE + замедление 45% на 2.6с)
      const vortexDmg = heroBaseDmg * 6.5;
      const radius = 6.2;
      const slowDuration = 2.6;

      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - target.x, e.z - target.z) <= radius) {
          e.gravitySlowTimer = Math.max(e.gravitySlowTimer || 0, slowDuration);
          this._damageEnemy(e, vortexDmg);
        }
      }
      for (const mb of this.miniBosses) {
        if (!mb.alive) continue;
        if (Math.hypot(mb.x - target.x, mb.z - target.z) <= radius + mb.radius) {
          mb.gravitySlowTimer = Math.max(mb.gravitySlowTimer || 0, slowDuration);
          this._damageMiniBoss(mb, vortexDmg);
        }
      }
      if (this.boss && this.boss.alive) {
        const dz = this.playerZ - this.boss.z;
        if (
          (dz > -1 && dz < 42) ||
          Math.hypot(this.boss.x - target.x, this.boss.z - target.z) <= radius + this.boss.radius
        ) {
          this.boss.gravitySlowTimer = Math.max(this.boss.gravitySlowTimer || 0, slowDuration);
          this._damageBoss(vortexDmg);
        }
      }

      this.legendaryVfx?.spawnGravityVortex({ x: target.x, y: 1.4, z: target.z });
      this._spawnSingularityOrb(target.x, target.z, 0x2dd4bf, 0.46);
      this.effects.spawnRing({ x: target.x, y: 0.25, z: target.z }, 0x2dd4bf, 6.4);
      this.effects.spawnRing({ x: target.x, y: 0.32, z: target.z }, 0xec4899, 4.4);
      this.effects.spawnBurst({ x: target.x, y: 1.3, z: target.z }, 0x2dd4bf, 20, 9.2);
      this.effects.spawnBurst({ x: target.x, y: 1.8, z: target.z }, 0xec4899, 16, 8.4);
      this.effects.spawnFloatingText(
        { x: target.x, y: 2.6, z: target.z },
        '🌀 ЛЕВИАФАН!',
        '#2dd4bf'
      );
      this.effects.addShake(0.28);
      this.sound?.playGateFlip?.();
      this.sound?.playExplode?.();
    }
  }

  _animateSquad(dt, vx) {
    const targetLean = THREE.MathUtils.clamp(-vx * 0.025, -0.22, 0.22);
    this._squadLean = THREE.MathUtils.lerp(this._squadLean, targetLean, Math.min(1, dt * 12));
    const lean = this._squadLean;

    const t = this.elapsed;
    for (let i = 0; i < this.soldierMeshes.length; i++) {
      const m = this.soldierMeshes[i];
      const ox = m.userData.offsetX ?? 0;
      const oz = m.userData.offsetZ ?? 0;

      m.position.x = THREE.MathUtils.lerp(m.position.x, ox, Math.min(1, dt * 14));
      m.position.z = THREE.MathUtils.lerp(m.position.z, oz, Math.min(1, dt * 14));

      if (m.userData.is25D) {
        const swing = Math.sin(t * 14 + i);
        const bounce = Math.abs(swing) * 0.14;
        const spriteMesh = m.userData.spriteMesh;
        if (spriteMesh) {
          if (m.userData.baseY === undefined) m.userData.baseY = spriteMesh.position.y;
          spriteMesh.position.y = m.userData.baseY + bounce;
          spriteMesh.rotation.x = -0.56;
          spriteMesh.rotation.z = lean + swing * 0.08;
          m.position.y = 0;
          m.rotation.z = 0;
        } else {
          if (m.userData.baseY === undefined) m.userData.baseY = m.position.y;
          m.position.y = m.userData.baseY + bounce;
          m.rotation.x = -0.56;
          m.rotation.z = lean + swing * 0.08;
        }
        if (m.userData.isHeroLeader && m.userData.auraRing) {
          const baseScale = m.userData.auraRingBaseScale || 1.38;
          m.userData.auraRing.scale.setScalar(baseScale * (1 + Math.sin(t * 4.8 + i) * 0.07));
          if (m.userData.innerAuraRing) {
            const innerBase = m.userData.innerAuraRingBaseScale || baseScale * 0.72;
            m.userData.innerAuraRing.scale.setScalar(innerBase * (1 + Math.cos(t * 6.2 + i) * 0.09));
          }
        }
      } else {
        const phase = m.userData.phase ?? 0;
        const swing = Math.sin(t * 14 + phase);
        const bob = Math.abs(swing) * 0.14;
        m.position.y = bob;
        m.rotation.z = lean + swing * 0.055;
        if (m.userData.leftLeg && m.userData.rightLeg) {
          m.userData.leftLeg.rotation.x = swing * 0.55;
          m.userData.rightLeg.rotation.x = -swing * 0.55;
        }
      }
    }

    if (this.motoMesh) {
      this.motoMesh.position.y = Math.abs(Math.sin(this.elapsed * 22)) * 0.04;
      this.motoMesh.rotation.z = THREE.MathUtils.clamp(lean * 1.35, -0.22, 0.22);
    }
  }

  _updateShooting(dt) {
    if (this.squadCount <= 0) return;

    const w = WEAPONS[this.weaponId] || WEAPONS.pistol;
    const isOverdrive = this.overdriveTimer > 0;
    const odRateMult = isOverdrive ? 2.0 : 1.0;
    const odDmgMult = isOverdrive ? 1.6 : 1.0;
    const totalDmgMult = this._getTotalDamageMult() * odDmgMult;

    const effectiveRate =
      w.fireRate * this.stats.fireRateMult * (this.hasMoto ? 1.35 : 1) * odRateMult;
    const interval = 1 / Math.max(0.5, effectiveRate);

    this.fireTimer += dt;
    if (this.fireTimer < interval) return;
    this.fireTimer -= interval;
    if (this.fireTimer > interval) this.fireTimer = 0;

    const activeShooters = Math.min(this.squadCount, 12);
    const effectiveShooters =
      this.squadCount <= 35
        ? this.squadCount
        : Math.min(this.squadCount, 35 + Math.pow(this.squadCount - 35, 0.72) * 2.2);
    const damagePerBullet =
      w.damage * (effectiveShooters / Math.max(1, activeShooters)) * totalDmgMult;
    const pellets = w.pellets || 1;
    const bulletSize = ((w.size || 0.16) / 0.16) * (isOverdrive ? 1.15 : 1);

    if (!this._heroShotCycle || this._heroShotCycle.length === 0) {
      this._rebuildHeroShotCycle();
    }
    const shotCycle = this._heroShotCycle;
    const cycleLen = shotCycle.length;
    const primaryEntry = shotCycle[0];

    const visualCount = this.soldierMeshes.length;
    const canMuzzleFlash = typeof this.effects.spawnMuzzleFlash === 'function';
    let muzzleFlashesSpawned = 0;
    const maxSoldierFlashes = this.hasMoto ? 3 : 4;

    for (let s = 0; s < activeShooters; s++) {
      let sx = this.playerX;
      let sz = this.playerZ - 0.55;
      if (visualCount > 0) {
        const idx = Math.floor((s * visualCount) / activeShooters);
        const m = this.soldierMeshes[idx];
        sx = this.playerX + m.position.x;
        sz = this.playerZ + m.position.z - 0.5;
      }

      const shotEntry = shotCycle[this._heroShotCursor % cycleLen];
      this._heroShotCursor = (this._heroShotCursor + 1) % cycleLen;

      const shotColor = isOverdrive
        ? shotEntry.rarity >= 4
          ? shotEntry.colorHex
          : 0xfacc15
        : shotEntry.colorHex;
      const rarityScale =
        shotEntry.rarity >= 4 ? 1.32 : shotEntry.rarity === 3 ? 1.18 : 1.0;
      const shotScale = bulletSize * rarityScale;

      if (canMuzzleFlash && muzzleFlashesSpawned < maxSoldierFlashes) {
        this.effects.spawnMuzzleFlash({ x: sx, y: 0.95, z: sz - 0.08 }, shotColor);
        muzzleFlashesSpawned++;
      }

      for (let p = 0; p < pellets; p++) {
        const spreadAngle =
          pellets > 1
            ? (p / (pellets - 1) - 0.5) * w.spread + (Math.random() - 0.5) * 0.04
            : (Math.random() - 0.5) * w.spread;
        this._spawnBullet(
          sx,
          0.95,
          sz,
          Math.sin(spreadAngle) * w.bulletSpeed,
          0,
          -Math.cos(spreadAngle) * w.bulletSpeed,
          damagePerBullet,
          shotScale,
          shotColor
        );
      }
    }

    if (this.hasMoto) {
      const motoDmg = w.damage * 1.35 * totalDmgMult;
      const motoColor = isOverdrive
        ? primaryEntry.rarity >= 4
          ? primaryEntry.colorHex
          : 0xfacc15
        : primaryEntry.colorHex;
      const motoRarityScale =
        primaryEntry.rarity >= 4 ? 1.32 : primaryEntry.rarity === 3 ? 1.18 : 1.0;
      const motoScale = bulletSize * 1.12 * motoRarityScale;
      this._spawnBullet(
        this.playerX - 0.34,
        0.92,
        this.playerZ - 1.4,
        0,
        0,
        -w.bulletSpeed * 1.12,
        motoDmg,
        motoScale,
        motoColor
      );
      this._spawnBullet(
        this.playerX + 0.34,
        0.92,
        this.playerZ - 1.4,
        0,
        0,
        -w.bulletSpeed * 1.12,
        motoDmg,
        motoScale,
        motoColor
      );
      if (canMuzzleFlash) {
        this.effects.spawnMuzzleFlash(
          { x: this.playerX - 0.34, y: 0.92, z: this.playerZ - 1.48 },
          motoColor
        );
        this.effects.spawnMuzzleFlash(
          { x: this.playerX + 0.34, y: 0.92, z: this.playerZ - 1.48 },
          motoColor
        );
      }
    }

    this.sound?.playShot?.(this.weaponId);
  }

  _spawnBullet(x, y, z, vx, vy, vz, damage, scale = 1, colorHex = null) {
    const resolvedColor =
      colorHex !== null && colorHex !== undefined
        ? this._parseColorHex(colorHex, 0x38bdf8)
        : this.overdriveTimer > 0
          ? 0xfacc15
          : (WEAPONS[this.weaponId] || WEAPONS.pistol).color;
    for (let i = 0; i < MAX_BULLETS; i++) {
      const b = this.bullets[i];
      if (!b.active) {
        b.active = true;
        b.x = x;
        b.y = y;
        b.z = z;
        b.vx = vx;
        b.vy = vy;
        b.vz = vz;
        b.damage = damage;
        b.life = 1.35;
        b.scale = scale;
        b.colorHex = resolvedColor;
        return;
      }
    }
  }

  _updateBullets(dt) {
    const halfLane = BRIDGE_WIDTH / 4;

    for (let i = 0; i < MAX_BULLETS; i++) {
      const b = this.bullets[i];
      if (!b.active) continue;

      b.x += b.vx * dt;
      b.y = Math.max(0.85, b.y + b.vy * dt);
      b.z += b.vz * dt;
      b.life -= dt;

      if (b.life <= 0 || b.z < this.playerZ - 36) {
        b.active = false;
        continue;
      }

      let hit = false;

      // 1. Check enemies (InstancedMesh horde)
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (!e.alive) continue;
        const hitX = e.hitRadiusX || 0.62;
        if (Math.abs(b.z - e.z) < 0.85 && Math.abs(b.x - e.x) < hitX) {
          this._damageEnemy(e, this._rollBulletDamage(b.damage, e));
          hit = true;
          break;
        }
      }
      if (hit) {
        b.active = false;
        continue;
      }

      // 2. Check mini-bosses
      for (let j = 0; j < this.miniBosses.length; j++) {
        const mb = this.miniBosses[j];
        if (!mb.alive) continue;
        if (Math.abs(b.z - mb.z) < mb.radius && Math.abs(b.x - mb.x) < mb.radius) {
          this._damageMiniBoss(mb, this._rollBulletDamage(b.damage, mb, true));
          hit = true;
          break;
        }
      }
      if (hit) {
        b.active = false;
        continue;
      }

      // 3. Check obstacles (including containers)
      for (let j = 0; j < this.obstacles.length; j++) {
        const obs = this.obstacles[j];
        if (!obs.alive) continue;
        if (Math.abs(b.z - obs.z) < obs.radius + 0.35 && Math.abs(b.x - obs.x) < obs.radius) {
          this._damageObstacle(obs, this._rollBulletDamage(b.damage, obs, obs.kind === 'container'));
          hit = true;
          break;
        }
      }
      if (hit) {
        b.active = false;
        continue;
      }

      // 3b. Check destructible hazards (explosive barrels, enemy turrets, rolling barrels)
      for (let j = 0; j < this.hazards.length; j++) {
        const h = this.hazards[j];
        if (!h.alive || !h.destructible) continue;
        const r = h.radius || 1.1;
        if (Math.abs(b.z - h.z) < r + 0.35 && Math.abs(b.x - h.x) < r) {
          this._damageHazard(h, this._rollBulletDamage(b.damage, h));
          hit = true;
          break;
        }
      }
      if (hit) {
        b.active = false;
        continue;
      }

      // 4. Check final boss
      if (this.boss && this.boss.alive) {
        if (
          Math.abs(b.z - this.boss.z) < this.boss.radius &&
          Math.abs(b.x - this.boss.x) < this.boss.radius
        ) {
          this._damageBoss(this._rollBulletDamage(b.damage, this.boss, true));
          b.active = false;
          continue;
        }
      }

      // 5. Check gate pairs
      for (let j = 0; j < this.gatePairs.length; j++) {
        const pair = this.gatePairs[j];
        if (!pair.active) continue;
        if (Math.abs(b.z - pair.z) < 0.72) {
          const gate = b.x < 0 ? pair.left : pair.right;
          if (Math.abs(b.x - gate.x) < halfLane - 0.1) {
            this._hitGate(gate, b.damage);
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        b.active = false;
        continue;
      }

      // 6. Check shootable cascade gates (if any)
      for (let j = 0; j < this.cascadeGates.length; j++) {
        const cg = this.cascadeGates[j];
        if (!cg.active || !cg.shootable) continue;
        if (Math.abs(b.z - cg.z) < 0.65 && Math.abs(b.x - cg.x) < halfLane - 0.1) {
          this._hitGate(cg, b.damage);
          hit = true;
          break;
        }
      }
      if (hit) {
        b.active = false;
      }
    }

    this._syncBulletsInstanced();
  }

  _syncBulletsInstanced() {
    const dummy = this._dummy;
    const colorScratch = this._bulletColorScratch;
    for (let i = 0; i < MAX_BULLETS; i++) {
      const b = this.bullets[i];
      if (b.active) {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(b.vy !== 0 ? Math.atan2(b.vy, -b.vz) : 0, 0, 0);
        dummy.scale.set(b.scale, b.scale, b.scale);
        colorScratch.setHex(b.colorHex ?? 0x38bdf8);
        this.bulletsMesh.setColorAt(i, colorScratch);
      } else {
        dummy.position.set(0, -200, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.0001, 0.0001, 0.0001);
      }
      dummy.updateMatrix();
      this.bulletsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.bulletsMesh.instanceMatrix.needsUpdate = true;
    if (this.bulletsMesh.instanceColor) {
      this.bulletsMesh.instanceColor.needsUpdate = true;
    }
  }

  _hitGate(gate, damage) {
    if (!gate.shootable) return;
    const maxVal = gate.max ?? 99;
    if (gate.value >= maxVal) return;

    gate.hitAccum += damage;
    while (gate.hitAccum >= GATE_TICK_DAMAGE && gate.value < maxVal) {
      gate.hitAccum -= GATE_TICK_DAMAGE;
      const prevVal = gate.value;
      gate.value = Math.min(maxVal, gate.value + (gate.step || 1));
      updateGateVisual(gate.mesh, gate);
      gate.punchScale = 1.12;
      this.sound?.playGateTick?.(gate.value >= 0);

      if (prevVal < 0 && gate.value >= 0) {
        this.sound?.playGateFlip?.();
        const pos = { x: gate.x, y: 1.5, z: gate.z };
        this.effects.spawnRing(pos, 0x38bdf8, 3.0);
        this.effects.spawnBurst(pos, 0x38bdf8, 16, 8);
      }
    }
  }

  _updateGates(dt) {
    for (let i = this.gatePairs.length - 1; i >= 0; i--) {
      const pair = this.gatePairs[i];
      if (!pair.active) continue;

      for (const side of [pair.left, pair.right]) {
        if (side.punchScale > 1.001) {
          side.punchScale = THREE.MathUtils.lerp(side.punchScale, 1, Math.min(1, dt * 14));
          side.mesh.scale.setScalar(side.punchScale);
        }
      }

      if (this.playerZ <= pair.z + 0.35) {
        pair.active = false;
        const chosen = this.playerX < 0 ? pair.left : pair.right;
        const prevCount = this.squadCount;

        if (chosen.op === 'mul') {
          this.squadCount = Math.min(MAX_SQUAD_COUNT, Math.max(0, Math.round(this.squadCount * chosen.value)));
        } else if (chosen.op === 'div') {
          this.squadCount = Math.max(1, Math.floor(this.squadCount / Math.max(2, chosen.value)));
        } else {
          this.squadCount = Math.min(MAX_SQUAD_COUNT, Math.max(0, this.squadCount + chosen.value));
        }

        const isGood = this.squadCount >= prevCount;
        this.runStats.gatesPassed += 1;
        if (isGood) {
          this._addOverdrive(4);
        }
        if (this.squadCount > this.runStats.maxSquad) {
          this.runStats.maxSquad = this.squadCount;
        }
        const label =
          chosen.op === 'mul'
            ? `×${chosen.value}`
            : chosen.op === 'div'
              ? `÷${chosen.value}`
              : chosen.value >= 0
                ? `+${chosen.value}`
                : `${chosen.value}`;

        const fxPos = { x: this.playerX, y: 1.8, z: this.playerZ - 0.4 };
        this.effects.spawnFloatingText(fxPos, label, isGood ? '#38bdf8' : '#f87171');
        if (isGood && typeof this.effects.spawnUpgradeAura === 'function') {
          this.effects.spawnUpgradeAura({ x: this.playerX, y: 0.15, z: this.playerZ }, 2.6);
        } else {
          this.effects.spawnRing({ x: this.playerX, y: 0.15, z: this.playerZ }, isGood ? 0x38bdf8 : 0xef4444, 3.0);
        }
        if (chosen.op === 'mul' && this.heroSquadDefs.length >= 2) {
          this.effects.spawnFloatingText(
            { x: this.playerX, y: 2.6, z: this.playerZ - 0.55 },
            `МИКС ×${chosen.value}!`,
            '#fde047'
          );
          this.effects.spawnBurst({ x: this.playerX, y: 1.2, z: this.playerZ }, 0xfacc15, 16, 8.2);
          this.effects.spawnBurst({ x: this.playerX, y: 1.2, z: this.playerZ }, 0x38bdf8, 14, 7.6);
        }
        this._updateSquadClassMix();
        this.sound?.playGatePass?.(isGood);

        this.worldGroup.remove(pair.left.mesh);
        pair.left.mesh.userData?.dispose?.();
        this.worldGroup.remove(pair.right.mesh);
        pair.right.mesh.userData?.dispose?.();
        this.gatePairs.splice(i, 1);

        if (this.squadCount <= 0) {
          this._triggerDefeat();
          return;
        }
      }
    }
  }

  _updateCascadeGates(dt) {
    const halfLane = BRIDGE_WIDTH / 4;

    for (let i = this.cascadeGates.length - 1; i >= 0; i--) {
      const gate = this.cascadeGates[i];
      if (!gate.active) continue;

      if (gate.punchScale > 1.001) {
        gate.punchScale = THREE.MathUtils.lerp(gate.punchScale, 1, Math.min(1, dt * 14));
        gate.mesh.scale.setScalar(gate.punchScale);
      }

      if (this.playerZ <= gate.z + 0.45) {
        const onGateLane = Math.abs(this.playerX - gate.x) < halfLane + 0.42;

        if (onGateLane) {
          gate.active = false;
          const prevCount = this.squadCount;
          if (gate.op === 'mul') {
            this.squadCount = Math.min(MAX_SQUAD_COUNT, Math.max(0, Math.round(this.squadCount * gate.value)));
          } else if (gate.op === 'div') {
            this.squadCount = Math.max(1, Math.floor(this.squadCount / Math.max(2, gate.value)));
          } else {
            this.squadCount = Math.min(MAX_SQUAD_COUNT, Math.max(0, this.squadCount + gate.value));
          }

          const isGood = this.squadCount >= prevCount;
          this.runStats.gatesPassed += 1;
          if (isGood) {
            this._addOverdrive(4);
          }
          if (this.squadCount > this.runStats.maxSquad) {
            this.runStats.maxSquad = this.squadCount;
          }

          this.cascadeCombo = isGood ? Math.min(16, this.cascadeCombo + 1) : 0;
          this.cascadeComboTimer = isGood ? 0.85 : 0;

          const squadCenter = { x: this.playerX, y: 0.15, z: this.playerZ };
          if (isGood && typeof this.effects.spawnUpgradeAura === 'function') {
            this.effects.spawnUpgradeAura(squadCenter, 2.5);
          } else {
            this.effects.spawnRing(squadCenter, isGood ? 0xfacc15 : 0xef4444, 3.2);
            this.effects.spawnBurst({ x: this.playerX, y: 1.0, z: this.playerZ }, isGood ? 0xfde047 : 0xef4444, 10, 6.2);
          }

          const label =
            gate.op === 'mul'
              ? `×${gate.value}`
              : gate.op === 'div'
                ? `÷${gate.value}`
                : gate.value >= 0
                  ? `+${gate.value}`
                  : `${gate.value}`;
          this.effects.spawnFloatingText(
            { x: this.playerX, y: 1.9, z: this.playerZ - 0.3 },
            label,
            isGood ? '#fde047' : '#f87171'
          );
          if (gate.op === 'mul' && this.heroSquadDefs.length >= 2) {
            this.effects.spawnFloatingText(
              { x: this.playerX, y: 2.65, z: this.playerZ - 0.45 },
              `МИКС ×${gate.value}!`,
              '#fde047'
            );
            this.effects.spawnBurst({ x: this.playerX, y: 1.2, z: this.playerZ }, 0xfacc15, 14, 7.8);
            this.effects.spawnBurst({ x: this.playerX, y: 1.2, z: this.playerZ }, 0x38bdf8, 12, 7.2);
          }
          this._updateSquadClassMix();

          // Нарастающий по тону звук прохода каскада ворот
          this.sound?.playGatePass?.(isGood, this.cascadeCombo);
          this.worldGroup.remove(gate.mesh);
          gate.mesh.userData?.dispose?.();
          this.cascadeGates.splice(i, 1);

          if (this.squadCount <= 0) {
            this._triggerDefeat();
            return;
          }
        } else if (this.playerZ < gate.z - 1.5) {
          gate.active = false;
          this.worldGroup.remove(gate.mesh);
          gate.mesh.userData?.dispose?.();
          this.cascadeGates.splice(i, 1);
        }
      }
    }
  }

  _setMeshHitFlash(root, active) {
    if (root.userData?.is25D && root.userData?.hitMat) {
      if (active) {
        root.userData.hitMat.color.setRGB(1.45, 1.28, 1.1);
      } else {
        root.userData.hitMat.color.setRGB(1, 1, 1);
      }
      return;
    }
    root.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.emissive) {
        if (active) {
          if (!obj.userData._origEmissive) {
            obj.userData._origEmissive = obj.material.emissive.clone();
            obj.userData._origEmissiveIntensity = obj.material.emissiveIntensity ?? 1;
          }
          obj.material.emissive.copy(this._hitFlashColor);
          obj.material.emissiveIntensity = 0.30;
        } else if (obj.userData._origEmissive) {
          obj.material.emissive.copy(obj.userData._origEmissive);
          obj.material.emissiveIntensity = obj.userData._origEmissiveIntensity ?? 1;
        }
      }
    });
  }

  _damageObstacle(obs, damage) {
    if (!obs.alive) return;
    obs.hp -= damage;
    obs.punchScale = 1.06;
    obs.flashTimer = 0.045;
    this._setMeshHitFlash(obs.mesh, true);
    updateObstacleLabel(obs.mesh, Math.max(0, Math.ceil(obs.hp)));
    this.sound?.playHit?.();

    if (obs.hp <= 0) {
      this._destroyObstacle(obs, true);
    }
  }

  _destroyObstacle(obs, grantReward) {
    if (!obs.alive) return;
    obs.alive = false;
    this.worldGroup.remove(obs.mesh);
    obs.mesh.userData?.dispose?.();

    const pos = { x: obs.x, y: 1.0, z: obs.z };
    const isSnow = obs.kind === 'snowball';
    const expScale = obs.kind === 'container' ? 1.45 : isSnow ? 1.15 : 1.0;
    const burstColor =
      isSnow ? 0xe0f2fe : obs.kind === 'container' ? 0xfacc15 : obs.kind === 'tire_stack' ? 0xf97316 : 0xfacc15;

    if (typeof this.effects.spawnExplosion === 'function') {
      this.effects.spawnExplosion(pos, expScale, isSnow);
    } else {
      this.effects.spawnBurst(pos, burstColor, 22, 8.5);
      this.effects.spawnRing({ x: obs.x, y: 0.15, z: obs.z }, burstColor, 3.4);
    }
    this.effects?.spawnExplosionPlume?.(obs.x, 0.9, obs.z, 1.8 * expScale, expScale);
    this.triggerExplosionLight(obs.x, 1.4, obs.z, isSnow ? 0xbae6fd : 0xff7a22, 12 * expScale, 0.32);
    const debrisPreset =
      obs.kind === 'barricade' || obs.kind === 'roadblock' ? 'barricade' : 'crate';
    this.destruction?.spawnBurst(
      obs.x,
      0.8,
      obs.z,
      debrisPreset,
      debrisPreset === 'barricade' ? 24 : 22,
      isSnow ? 0xe0f2fe : null
    );
    this.effects.addShake(obs.kind === 'container' ? 0.28 : 0.22);
    this.sound?.playExplode?.();

    if (!grantReward) return;

    this.runStats.containersBroken += 1;
    this._addOverdrive(14);
    this._addCoins(obs.kind === 'container' ? 4 : 2);
    if (!obs.reward) return;

    const r = obs.reward;
    if (r.type === 'squad') {
      const add = r.value || 6;
      const prevCount = this.squadCount;
      this.squadCount = Math.min(MAX_SQUAD_COUNT, this.squadCount + add);
      const gained = this.squadCount - prevCount;
      this.effects.spawnFloatingText(pos, gained > 0 ? `+${gained}` : 'МАКС!', '#38bdf8');
      if (typeof this.effects.spawnUpgradeAura === 'function') {
        this.effects.spawnUpgradeAura({ x: this.playerX, y: 0.15, z: this.playerZ }, 2.6);
      }
      this.sound?.playUpgrade?.();
    } else if (r.type === 'weapon' && r.weapon && WEAPONS[r.weapon]) {
      this._setWeapon(r.weapon);
      this.sound?.playUpgrade?.();
      this.effects.spawnFloatingText(pos, WEAPONS[r.weapon].name.toUpperCase(), '#facc15');
      this.callbacks.onBanner?.(`${WEAPONS[r.weapon].name.toUpperCase()}!`, '#facc15');
    } else if (r.type === 'moto') {
      this._grantMoto();
      this.effects.spawnFloatingText(pos, 'МОТОЦИКЛ!', '#38bdf8');
      this.callbacks.onBanner?.('БОЕВОЙ МОТОЦИКЛ!', '#38bdf8');
    } else if (r.type === 'helicopter') {
      this._grantHelicopter(obs.x, obs.z);
      this.effects.spawnFloatingText(pos, 'ВЕРТОЛЁТ!', '#fde047');
      this.callbacks.onBanner?.('УДАРНЫЙ ВЕРТОЛЁТ!', '#fde047');
    } else if (r.type === 'biplane') {
      this.spawnBiplaneStrike();
      this.callbacks.onBanner?.('АВИАУДАР БИПЛАНА!', '#fbbf24');
    }
  }

  _updateObstacles(dt) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (!obs.alive) {
        this.obstacles.splice(i, 1);
        continue;
      }

      const rewardMesh = obs.mesh.userData?.rewardMesh;
      if (rewardMesh) {
        rewardMesh.rotation.y += 2.2 * dt;
        if (rewardMesh.userData.baseY === undefined) {
          rewardMesh.userData.baseY = rewardMesh.position.y;
        }
        rewardMesh.position.y =
          rewardMesh.userData.baseY + Math.sin(this.elapsed * 4.2 + obs.x) * 0.12;
      }

      const distZ = this.playerZ - obs.z;
      if (obs.kind === 'snowball' && distZ > -2 && distZ < 44) {
        obs.z += 3.2 * dt;
        obs.mesh.position.z = obs.z;
        const body = obs.mesh.userData?.bodyMesh || obs.mesh.userData?.rollMesh;
        if (body) {
          body.rotation.x += 2.8 * dt;
        }
        obs.smokeTimer = (obs.smokeTimer || 0) + dt;
        if (obs.smokeTimer >= 0.18) {
          obs.smokeTimer = 0;
          if (typeof this.effects.spawnSmokePuff === 'function') {
            this.effects.spawnSmokePuff(
              { x: obs.x + (Math.random() - 0.5) * 0.5, y: 0.35, z: obs.z - 0.7 },
              0xe0f2fe,
              0.75
            );
          }
        }
      }

      if (obs.flashTimer > 0) {
        obs.flashTimer -= dt;
        if (obs.flashTimer <= 0) {
          this._setMeshHitFlash(obs.mesh, false);
        }
      }
      if (obs.punchScale > 1.001) {
        obs.punchScale = THREE.MathUtils.lerp(obs.punchScale, 1, Math.min(1, dt * 14));
        if (obs.punchScale <= 1.001) {
          obs.punchScale = 1;
          obs.mesh.scale.set(1, 1, 1);
        } else {
          const s = obs.punchScale;
          const squashY = Math.max(0.92, 2 - s);
          obs.mesh.scale.set(s, squashY, s);
        }
      }

      if (
        Math.abs(this.playerZ - obs.z) < 1.25 &&
        Math.abs(this.playerX - obs.x) < obs.radius + 0.6
      ) {
        if (!this._tryArmorBlock({ x: obs.x, y: 1.8, z: obs.z })) {
          const rawLoss = Math.max(1, Math.min(4, Math.ceil(obs.hp / 45)));
          const loss = Math.min(rawLoss, Math.max(1, Math.ceil(this.squadCount * 0.25)));
          this.squadCount = Math.max(0, this.squadCount - loss);
          this.effects.addShake(0.24);
          this.effects.spawnFloatingText(
            { x: obs.x, y: 1.8, z: obs.z },
            `-${loss}`,
            '#f87171'
          );
        }
        this._destroyObstacle(obs, false);

        if (this.squadCount <= 0) {
          this._triggerDefeat();
          return;
        }
      } else if (obs.z > this.playerZ + 12) {
        obs.alive = false;
        this.worldGroup.remove(obs.mesh);
        obs.mesh.userData?.dispose?.();
        this.obstacles.splice(i, 1);
      }
    }
  }

  _getShotDamage() {
    const w = WEAPONS[this.weaponId] || WEAPONS.pistol;
    const isOverdrive = this.overdriveTimer > 0;
    return Math.max(1, w.damage * this._getTotalDamageMult() * (isOverdrive ? 1.45 : 1.0));
  }

  _tryDroneShieldBlock(pos) {
    if (
      this.drones?.hasShieldReady() &&
      this.drones.consumeShield({ x: this.playerX, z: this.playerZ })
    ) {
      const p = pos || { x: this.playerX, y: 2.0, z: this.playerZ };
      this.effects.spawnFloatingText(
        { x: p.x, y: (p.y ?? 1.9) + 0.35, z: p.z },
        '🛡️ БПЛА ЩИТ!',
        '#2dd4bf'
      );
      this.effects.spawnRing({ x: this.playerX, y: 0.25, z: this.playerZ }, 0x2dd4bf, 3.4);
      this.sound?.playGateFlip?.();
      return true;
    }
    return false;
  }

  _updateDrones(dt) {
    if (!this.drones || this.drones.getActiveCount() <= 0) return;
    const squadDamage = this._getShotDamage() * Math.max(1.5, Math.sqrt(Math.max(1, this.squadCount)) * 1.4);
    this.drones.update(dt, {
      squadCenter: { x: this.playerX, z: this.playerZ },
      squadDamage,
      enemies: this.enemies,
      boss: this.boss && this.boss.alive ? this.boss : null,
      hazards: this.hazards,
      onDamageEnemy: (e, dmg) => this._damageEnemy(e, dmg),
      onDamageBoss: (_boss, dmg) => this._damageBoss(dmg),
      onDamageHazard: (h, dmg) => this._damageHazard(h, dmg),
      onExplosionVfx: (x, y, z, color) => {
        if (typeof this.effects.spawnExplosion === 'function') {
          this.effects.spawnExplosion({ x, y, z }, 0.9, Boolean(this.theme?.isWinter));
        } else {
          this.effects.spawnBurst({ x, y, z }, color ?? 0xf59e0b, 14, 7.5);
        }
        this.effects?.spawnExplosionPlume?.(x, y, z, 1.8, 0.95);
        this.triggerExplosionLight(x, Math.max(1.0, y + 0.5), z, color ?? 0xff7a22, 12, 0.3);
        this.effects.spawnRing({ x, y: 0.2, z }, color ?? 0xf59e0b, 3.2);
        this.sound?.playExplode?.();
      }
    });
  }

  _damageHazard(h, damage) {
    if (!h || !h.alive || !h.destructible) return;
    h.hp -= damage;
    h.flashTimer = 0.065;
    this._setMeshHitFlash(h.mesh, true);
    h.mesh?.userData?.updateLabel?.(Math.max(0, h.hp));

    if (h.hp <= 0) {
      h.alive = false;
      this.worldGroup.remove(h.mesh);
      h.mesh?.userData?.disposeLabel?.();
      if (h.kind === 'explosive_barrel') {
        this._detonateExplosiveBarrel(h);
      } else if (h.kind === 'enemy_turret') {
        this._registerKill(false);
        this._addCoins(12);
        this._addOverdrive(5);
        const pos = { x: h.x, y: 0.9, z: h.z };
        if (typeof this.effects.spawnExplosion === 'function') {
          this.effects.spawnExplosion(pos, 1.15, Boolean(this.theme?.isWinter));
        } else {
          this.effects.spawnBurst(pos, 0xef4444, 18, 8.5);
        }
        this.effects?.spawnExplosionPlume?.(h.x, 0.9, h.z, 2.2, 1.15);
        this.effects?.spawnGroundFire?.(h.x, 0.05, h.z, 3.0, 1.0);
        this.triggerExplosionLight(h.x, 1.4, h.z, 0xff5a22, 14, 0.35);
        this.destruction?.spawnBurst(h.x, 0.8, h.z, 'turret', 26);
        this.effects.spawnRing({ x: h.x, y: 0.25, z: h.z }, 0xef4444, 3.4);
        this.effects.spawnFloatingText({ x: h.x, y: 2.1, z: h.z }, '💥 ТУРЕЛЬ!', '#fb7185');
        this.effects.addShake(0.18);
        this.sound?.playExplode?.();
      } else if (h.kind === 'barricade') {
        const pos = { x: h.x, y: 0.85, z: h.z };
        if (typeof this.effects.spawnExplosion === 'function') {
          this.effects.spawnExplosion(pos, 1.1, Boolean(this.theme?.isWinter));
        } else {
          this.effects.spawnBurst(pos, 0x9ca3af, 16, 8.0);
        }
        this.effects?.spawnExplosionPlume?.(h.x, 0.85, h.z, 2.0, 1.05);
        this.effects?.spawnGroundFire?.(h.x, 0.05, h.z, 3.0, 1.0);
        this.triggerExplosionLight(h.x, 1.3, h.z, 0xff7a22, 13, 0.32);
        this.destruction?.spawnBurst(h.x, 0.8, h.z, 'barricade', 24);
        this.effects.addShake(0.18);
        this.sound?.playExplode?.();
      } else if (h.kind === 'rolling_barrel') {
        this._addCoins(6);
        this._addOverdrive(3);
        const pos = { x: h.x, y: 0.8, z: h.z };
        if (typeof this.effects.spawnExplosion === 'function') {
          this.effects.spawnExplosion(pos, 0.9, Boolean(this.theme?.isWinter));
        } else {
          this.effects.spawnBurst(pos, 0xf97316, 14, 7.5);
        }
        this.effects?.spawnExplosionPlume?.(h.x, 0.8, h.z, 1.8, 0.95);
        this.triggerExplosionLight(h.x, 1.2, h.z, 0xff7a22, 12, 0.3);
        this.destruction?.spawnBurst(h.x, 0.7, h.z, 'barrel', 24);
        this.effects.spawnRing({ x: h.x, y: 0.25, z: h.z }, 0xf97316, 2.8);
        this.sound?.playExplode?.();
      }
    }
  }

  _detonateExplosiveBarrel(h) {
    const bx = h.x;
    const bz = h.z;
    const blastRadius = h.blastRadius || 4.2;
    const blastDamage = Math.max(40, this._getShotDamage() * (h.blastDamageMult || 3.5) * 8);

    const pos = { x: bx, y: 0.9, z: bz };
    if (typeof this.effects.spawnExplosion === 'function') {
      this.effects.spawnExplosion(pos, 1.35, Boolean(this.theme?.isWinter));
    } else {
      this.effects.spawnBurst(pos, 0xf97316, 24, 9.5);
    }
    this.effects?.spawnExplosionPlume?.(bx, 0.9, bz, blastRadius * 0.75, 1.35);
    this.effects?.spawnGroundFire?.(bx, 0.05, bz, 3.0, 1.0);
    this.triggerExplosionLight(bx, 1.5, bz, 0xff7a22, 16, 0.4);
    this.destruction?.spawnBurst(bx, 0.7, bz, 'barrel', 24);
    this.effects.spawnRing({ x: bx, y: 0.25, z: bz }, 0xf97316, blastRadius * 1.15);
    this.effects.spawnFloatingText({ x: bx, y: 2.2, z: bz }, '💥 БУМ!', '#fb923c');
    this.effects.addShake(0.24);
    this.sound?.playExplode?.();

    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - bx, e.z - bz) <= blastRadius) {
        this._damageEnemy(e, blastDamage);
      }
    }
    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      if (Math.hypot(mb.x - bx, mb.z - bz) <= blastRadius + mb.radius * 0.5) {
        this._damageMiniBoss(mb, blastDamage);
      }
    }
    if (this.boss && this.boss.alive) {
      if (Math.hypot(this.boss.x - bx, this.boss.z - bz) <= blastRadius + 1.5) {
        this._damageBoss(blastDamage);
      }
    }

    // Chain-detonate nearby explosive barrels
    for (const other of this.hazards) {
      if (!other.alive || other === h || other.kind !== 'explosive_barrel') continue;
      if (Math.hypot(other.x - bx, other.z - bz) <= blastRadius + 1.2) {
        other.alive = false;
        this.worldGroup.remove(other.mesh);
        other.mesh?.userData?.disposeLabel?.();
        this._detonateExplosiveBarrel(other);
      }
    }
  }

  _spawnEnemyBolt(x, z, targetX, targetZ, damage = 1) {
    if (!this._enemyBoltGeo) {
      this._enemyBoltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.9, 6);
      this._enemyBoltGeo.rotateX(Math.PI / 2);
    }
    if (!this._enemyBoltMat) {
      this._enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xff2a44 });
    }
    const mesh = new THREE.Mesh(this._enemyBoltGeo, this._enemyBoltMat);
    mesh.position.set(x, 1.05, z);
    this.worldGroup.add(mesh);

    const dx = targetX - x;
    const dz = Math.max(2.0, targetZ - z);
    const len = Math.hypot(dx, dz) || 1;
    const speed = 18;
    const vx = (dx / len) * speed;
    const vz = (dz / len) * speed;
    mesh.rotation.y = Math.atan2(vx, vz);

    this.enemyBolts.push({
      x,
      z,
      vx,
      vz,
      damage,
      life: 2.8,
      mesh
    });
    this.sound?.playHit?.();
  }

  _updateEnemyBolts(dt) {
    for (let i = this.enemyBolts.length - 1; i >= 0; i--) {
      const b = this.enemyBolts[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, 1.05, b.z);

      if (Math.abs(b.x - this.playerX) < 1.1 && Math.abs(b.z - this.playerZ) < 0.9) {
        this.worldGroup.remove(b.mesh);
        this.enemyBolts.splice(i, 1);
        this.effects.spawnBurst({ x: b.x, y: 1.0, z: b.z }, 0xff2a44, 8, 6.0);

        if (
          !this._tryDroneShieldBlock({ x: b.x, y: 1.7, z: b.z }) &&
          !this._tryArmorBlock({ x: b.x, y: 1.7, z: b.z })
        ) {
          const loss = Math.max(1, Math.round(b.damage || 1));
          this.squadCount = Math.max(0, this.squadCount - loss);
          this.effects.spawnFloatingText({ x: b.x, y: 1.8, z: b.z }, `-${loss}`, '#f87171');
          this.effects.addShake(0.14);
          this.sound?.playHit?.();
          if (this.squadCount <= 0) {
            this._triggerDefeat();
            return;
          }
        }
        continue;
      }

      if (b.life <= 0 || b.z > this.playerZ + 8) {
        this.worldGroup.remove(b.mesh);
        this.enemyBolts.splice(i, 1);
      }
    }
  }

  _updateHazards(dt) {
    this.roadSlowFactor = 1.0;

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (!h.alive) {
        this.hazards.splice(i, 1);
        continue;
      }

      if (h.flashTimer > 0) {
        h.flashTimer -= dt;
        if (h.flashTimer <= 0) {
          this._setMeshHitFlash(h.mesh, false);
        }
      }
      if (h.hitCd > 0) {
        h.hitCd = Math.max(0, h.hitCd - dt);
      }

      updateHazardVisuals(
        {
          type: h.kind,
          mesh: h.mesh,
          x: h.x,
          z: h.z,
          speed: h.speed || 6.5,
          squadZ: this.playerZ
        },
        dt,
        this.elapsed,
        this.playerX
      );

      if (h.kind === 'road_crack') {
        if (
          Math.abs(this.playerX - h.x) < h.width * 0.52 &&
          Math.abs(this.playerZ - h.z) < h.length * 0.55
        ) {
          this.roadSlowFactor = Math.min(this.roadSlowFactor, h.slowFactor || 0.48);
        }
      } else if (h.kind === 'barricade') {
        if (
          Math.abs(this.playerX - h.x) < h.width * 0.5 + 0.45 &&
          Math.abs(this.playerZ - h.z) < 0.85
        ) {
          // Smoothly push squad sideways away from barricade toward the open lane
          const pushDir =
            Math.abs(this.playerX - h.x) > 0.15
              ? Math.sign(this.playerX - h.x)
              : h.x >= 0
                ? -1
                : 1;
          const desiredX = THREE.MathUtils.clamp(
            h.x + pushDir * (h.width * 0.5 + 0.65),
            -PLAYER_HALF_LIMIT,
            PLAYER_HALF_LIMIT
          );
          this.playerX = THREE.MathUtils.lerp(this.playerX, desiredX, Math.min(1, dt * 18));
          this.targetX = THREE.MathUtils.clamp(
            THREE.MathUtils.lerp(this.targetX, desiredX, Math.min(1, dt * 14)),
            -PLAYER_HALF_LIMIT,
            PLAYER_HALF_LIMIT
          );

          if (h.hitCd <= 0) {
            h.hitCd = 0.55;
            this.destruction?.spawnBurst(h.x, 0.7, h.z, 'barricade', 6);
            if (
              !this._tryDroneShieldBlock({ x: this.playerX, y: 1.9, z: this.playerZ }) &&
              !this._tryArmorBlock({ x: this.playerX, y: 1.9, z: this.playerZ })
            ) {
              const loss = Math.min(3, Math.max(1, Math.floor(this.squadCount * 0.12)));
              this.squadCount = Math.max(0, this.squadCount - loss);
              this.effects.spawnFloatingText(
                { x: this.playerX, y: 1.9, z: this.playerZ },
                `-${loss}`,
                '#f87171'
              );
              this.effects.addShake(0.16);
              this.sound?.playHit?.();
              if (this.squadCount <= 0) {
                this._triggerDefeat();
                return;
              }
            }
          }
        }
      } else if (h.kind === 'explosive_barrel') {
        if (Math.abs(this.playerX - h.x) < 1.1 && Math.abs(this.playerZ - h.z) < 0.95) {
          h.alive = false;
          this.worldGroup.remove(h.mesh);
          h.mesh?.userData?.disposeLabel?.();
          this.hazards.splice(i, 1);
          this._detonateExplosiveBarrel(h);

          if (
            !this._tryDroneShieldBlock({ x: this.playerX, y: 1.9, z: this.playerZ }) &&
            !this._tryArmorBlock({ x: this.playerX, y: 1.9, z: this.playerZ })
          ) {
            const loss = Math.min(3, Math.max(1, Math.floor(this.squadCount * 0.12)));
            this.squadCount = Math.max(0, this.squadCount - loss);
            this.effects.spawnFloatingText(
              { x: this.playerX, y: 1.9, z: this.playerZ },
              `-${loss}`,
              '#f87171'
            );
            if (this.squadCount <= 0) {
              this._triggerDefeat();
              return;
            }
          }
          continue;
        }
      } else if (h.kind === 'enemy_turret') {
        if (h.z < this.playerZ && h.z > this.playerZ - 26) {
          h.fireTimer -= dt;
          if (h.fireTimer <= 0) {
            h.fireTimer = 1 / Math.max(0.2, h.fireRate || 1.4);
            h.mesh?.userData?.triggerMuzzleFlash?.();
            this._spawnEnemyBolt(h.x, h.z, this.playerX, this.playerZ, h.damage || 1);
          }
        }
      } else if (h.kind === 'rolling_barrel') {
        if (h.z > this.playerZ - 34) {
          h.z += (h.speed || 6.5) * dt;
          h.mesh.position.z = h.z;
        }
        if (Math.abs(h.x - this.playerX) < 1.1 && Math.abs(h.z - this.playerZ) < 0.95) {
          h.alive = false;
          this.worldGroup.remove(h.mesh);
          h.mesh?.userData?.disposeLabel?.();
          this.hazards.splice(i, 1);

          const pos = { x: h.x, y: 0.85, z: h.z };
          if (typeof this.effects.spawnExplosion === 'function') {
            this.effects.spawnExplosion(pos, 1.0, Boolean(this.theme?.isWinter));
          } else {
            this.effects.spawnBurst(pos, 0xf97316, 16, 8.0);
          }
          this.effects?.spawnExplosionPlume?.(h.x, 0.85, h.z, 2.0, 1.0);
          this.triggerExplosionLight(h.x, 1.3, h.z, 0xff7a22, 13, 0.32);
          this.destruction?.spawnBurst(h.x, 0.7, h.z, 'barrel', 24);
          this.effects.addShake(0.2);
          this.sound?.playExplode?.();

          if (
            !this._tryDroneShieldBlock({ x: this.playerX, y: 1.9, z: this.playerZ }) &&
            !this._tryArmorBlock({ x: this.playerX, y: 1.9, z: this.playerZ })
          ) {
            const loss = Math.min(3, Math.max(1, Math.floor(this.squadCount * 0.15)));
            this.squadCount = Math.max(0, this.squadCount - loss);
            this.effects.spawnFloatingText(
              { x: this.playerX, y: 1.9, z: this.playerZ },
              `-${loss}`,
              '#f87171'
            );
            if (this.squadCount <= 0) {
              this._triggerDefeat();
              return;
            }
          }
          continue;
        }
      } else if (h.kind === 'drone_pickup') {
        if (Math.abs(h.x - this.playerX) < 1.35 && Math.abs(h.z - this.playerZ) < 1.25) {
          h.alive = false;
          this.drones?.addTempDrone(h.role);
          this.effects.spawnBurst({ x: h.x, y: 1.1, z: h.z }, 0x38bdf8, 18, 8.5);
          this.effects.spawnRing({ x: h.x, y: 0.25, z: h.z }, 0x38bdf8, 3.0);
          this.effects.spawnFloatingText({ x: h.x, y: 2.2, z: h.z }, '🛸 +БПЛА!', '#38bdf8');
          this.sound?.playUpgrade?.();
          this.worldGroup.remove(h.mesh);
          this.hazards.splice(i, 1);
          continue;
        }
      }

      if (h.z > this.playerZ + 14) {
        h.alive = false;
        this.worldGroup.remove(h.mesh);
        h.mesh?.userData?.disposeLabel?.();
        this.hazards.splice(i, 1);
      }
    }
  }

  _damageEnemy(e, damage) {
    if (!e.alive) return;
    e.hp -= damage;
    e.flashTimer = 0.065;

    if (e.hp <= 0) {
      e.alive = false;
      this._enemyKillCoinCounter += 1;
      if (this._enemyKillCoinCounter >= 12) {
        this._enemyKillCoinCounter = 0;
        this._addCoins(1);
      }
      this._addOverdrive(1.8);
      this._registerKill(false);
      this.effects.spawnBurst({ x: e.x, y: 0.85, z: e.z }, 0xef4444, 6, 6.2);
      this.sound?.playHit?.();
    }
  }

  _updateEnemies(dt) {
    const squadRadius = Math.min(2.35, 0.78 + Math.sqrt(Math.max(1, this.squadCount)) * 0.19);
    const minX = -PLAYER_HALF_LIMIT - 0.5;
    const maxX = PLAYER_HALF_LIMIT + 0.5;
    const adaptiveSpeedMult = this.challengeProfile?.enemySpeedMult || 1.0;
    const levelSpeedMult = (this.level?.enemySpeedMult || 1) * adaptiveSpeedMult;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
      }
      if (e.frostSlowTimer > 0) {
        e.frostSlowTimer = Math.max(0, e.frostSlowTimer - dt);
      }
      if (e.gravitySlowTimer > 0) {
        e.gravitySlowTimer = Math.max(0, e.gravitySlowTimer - dt);
      }

      const distZ = this.playerZ - e.z;
      if (distZ > -2 && distZ < 38) {
        const slowMult = e.gravitySlowTimer > 0 ? 0.55 : e.frostSlowTimer > 0 ? 0.7 : 1.0;
        const speedMult = (e.speedMult || 1.0) * levelSpeedMult * slowMult;
        e.z += 5.0 * speedMult * dt;
        const dx = this.playerX - e.x;
        e.x += THREE.MathUtils.clamp(dx, -1, 1) * 1.45 * speedMult * dt;
        e.x = THREE.MathUtils.clamp(e.x, minX, maxX);
      }

      // Контакт с отрядом игрока
      if (Math.abs(e.z - this.playerZ) < 1.05 && Math.abs(e.x - this.playerX) < squadRadius) {
        e.alive = false;
        this.enemies.splice(i, 1);
        if (!this._tryArmorBlock({ x: e.x, y: 1.7, z: e.z })) {
          const levelId = this.level?.id || 1;
          const isHeavy = e.type === 'shield' || e.type === 'lava' || e.type === 'hazmat';
          const contactLoss = isHeavy && levelId >= 31 ? 2 : 1;
          this.squadCount = Math.max(0, this.squadCount - contactLoss);
          if (contactLoss > 1) {
            this.effects.spawnFloatingText({ x: e.x, y: 1.65, z: e.z }, `-${contactLoss}`, '#f87171');
          }
          this.effects.addShake(contactLoss > 1 ? 0.12 : 0.08);
          this.sound?.playHit?.();
        }
        this.effects.spawnBurst({ x: e.x, y: 0.85, z: e.z }, 0xef4444, 7, 5.8);

        if (this.squadCount <= 0) {
          this._triggerDefeat();
          return;
        }
      } else if (e.z > this.playerZ + 12) {
        e.alive = false;
        this.enemies.splice(i, 1);
      }
    }

    this._syncEnemyHordeMatrices();
  }

  _syncEnemyHordeMatrices() {
    const dummy = this._dummy;
    const shadowInst = this.enemyShadowInst;
    const spriteMap = this.enemySpriteInstMap;

    if (!shadowInst || !spriteMap) return;

    let shadowIdx = 0;
    const counts = {};
    for (const type of ENEMY_TYPES) {
      counts[type] = 0;
    }
    const zMin = this.playerZ - 100;
    const zMax = this.playerZ + 16;

    for (let i = 0; i < this.enemies.length && shadowIdx < MAX_ENEMY_SHADOWS; i++) {
      const e = this.enemies[i];
      if (!e.alive || e.z < zMin || e.z > zMax) continue;

      const type = spriteMap[e.type] ? e.type : 'raider';
      const cfg = ENEMY_TYPE_CONFIG[type];
      const typeIdx = counts[type];
      if (typeIdx >= MAX_ENEMIES) continue;

      const phase = this.elapsed * cfg.bobSpeed + e.phase;
      const swing = Math.sin(phase);
      const bounceAmp =
        type === 'runner'
          ? 0.17
          : type === 'shield' || type === 'lava'
            ? 0.10
            : type === 'desert'
              ? 0.15
              : 0.14;
      const swayAmp = type === 'shield' || type === 'lava' ? 0.07 : 0.12;
      const bounce = Math.abs(swing) * bounceAmp;
      const isFlash = e.flashTimer > 0;

      // Тень под ногами (масштабируется под архетип)
      dummy.position.set(e.x, 0.03, e.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(cfg.shadowScale, 1, cfg.shadowScale);
      dummy.updateMatrix();
      shadowInst.setMatrixAt(shadowIdx, dummy.matrix);
      shadowIdx++;

      // 2.5D-спрайт в своём InstancedMesh-пуле
      const spriteInst = spriteMap[type];
      dummy.position.set(e.x, cfg.baseY + bounce, e.z);
      dummy.rotation.set(-0.56, 0, swing * swayAmp);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spriteInst.setMatrixAt(typeIdx, dummy.matrix);
      spriteInst.setColorAt(typeIdx, isFlash ? this._enemyFlashColor : this._enemyNormalColor);
      counts[type] = typeIdx + 1;
    }

    shadowInst.count = shadowIdx;
    shadowInst.instanceMatrix.needsUpdate = true;

    for (const type of ENEMY_TYPES) {
      const inst = spriteMap[type];
      if (!inst) continue;
      inst.count = counts[type];
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
  }

  _damageMiniBoss(mb, damage) {
    if (!mb.alive) return;
    const finalDmg = damage * (this.bossDamageMult || 1.0);
    mb.hp = Math.max(0, mb.hp - finalDmg);
    mb.flashTimer = 0.06;
    mb.punchScale = 1.06;
    this._addOverdrive(1);
    this._setMeshHitFlash(mb.mesh, true);
    updateBossBar(mb.mesh, mb.hp, mb.maxHp, mb.name, mb.bossSubtitle);

    if (mb.hp <= 0) {
      mb.alive = false;
      this.worldGroup.remove(mb.mesh);
      mb.mesh.userData?.dispose?.();
      this._registerKill(true);

      const pos = { x: mb.x, y: 1.4, z: mb.z };
      if (typeof this.effects.spawnExplosion === 'function') {
        this.effects.spawnExplosion(pos, 1.75, Boolean(this.theme?.isWinter));
      } else {
        this.effects.spawnBurst(pos, 0xf97316, 28, 10);
        this.effects.spawnRing({ x: mb.x, y: 0.2, z: mb.z }, 0xfacc15, 5.0);
      }
      this.effects?.spawnExplosionPlume?.(mb.x, 1.4, mb.z, 3.2, 1.6);
      this.effects?.spawnGroundFire?.(mb.x, 0.05, mb.z, 3.0, 1.0);
      this.triggerExplosionLight(mb.x, 2.0, mb.z, 0xff6a1a, 18, 0.45);
      this.destruction?.spawnBurst(mb.x, 1.2, mb.z, 'boss', 28);
      // Золотой салют монет
      this.effects.spawnBurst({ x: mb.x, y: 1.8, z: mb.z }, 0xfacc15, 18, 9.0);
      const mbBonus = Math.max(1, Math.round(8 * (this.stats.coinMult || 1)));
      this.effects.spawnFloatingText({ x: mb.x, y: 2.6, z: mb.z }, `+${formatBigNumber(mbBonus)}`, '#facc15');
      this.effects.addShake(0.32);
      this._addCoins(8);
      this.sound?.playExplode?.();
      this.sound?.playUpgrade?.();
    }
  }

  _updateMiniBosses(dt) {
    for (let i = this.miniBosses.length - 1; i >= 0; i--) {
      const mb = this.miniBosses[i];
      if (!mb.alive) {
        this.miniBosses.splice(i, 1);
        continue;
      }

      if (mb.flashTimer > 0) {
        mb.flashTimer -= dt;
        if (mb.flashTimer <= 0) {
          this._setMeshHitFlash(mb.mesh, false);
        }
      }
      if (mb.punchScale > 1.001) {
        mb.punchScale = THREE.MathUtils.lerp(mb.punchScale, 1, Math.min(1, dt * 15));
      }
      mb.mesh.scale.setScalar(mb.baseScale * mb.punchScale);

      const ud = mb.mesh.userData || {};
      if (ud.is25D && ud.auraRing) {
        ud.auraRing.scale.setScalar(1 + Math.sin(this.elapsed * 5) * 0.08);
        ud.auraRing.rotation.z += dt * 1.2;
      }

      if (mb.frostSlowTimer > 0) {
        mb.frostSlowTimer = Math.max(0, mb.frostSlowTimer - dt);
      }
      if (mb.gravitySlowTimer > 0) {
        mb.gravitySlowTimer = Math.max(0, mb.gravitySlowTimer - dt);
      }

      const distZ = this.playerZ - mb.z;
      if (distZ > -2 && distZ < 44) {
        const slowMult = mb.gravitySlowTimer > 0 ? 0.55 : mb.frostSlowTimer > 0 ? 0.7 : 1.0;
        const adaptiveSpeedMult = this.challengeProfile?.enemySpeedMult || 1.0;
        const levelSpeedMult = (this.level?.enemySpeedMult || 1) * adaptiveSpeedMult * slowMult;
        mb.z += 3.1 * levelSpeedMult * dt;
        const dx = this.playerX - mb.x;
        mb.x += THREE.MathUtils.clamp(dx, -1, 1) * 1.15 * levelSpeedMult * dt;
        mb.x = THREE.MathUtils.clamp(mb.x, -PLAYER_HALF_LIMIT * 0.78, PLAYER_HALF_LIMIT * 0.78);

        if (ud.is25D) {
          const swing = Math.sin(this.elapsed * 6);
          const spriteMesh = ud.spriteMesh;
          if (spriteMesh) {
            if (ud.baseY === undefined) ud.baseY = spriteMesh.position.y;
            spriteMesh.position.y = ud.baseY + Math.abs(swing) * 0.18;
            spriteMesh.rotation.z = swing * 0.06;
          }
          mb.mesh.position.set(mb.x, 0, mb.z);
          mb.mesh.rotation.z = 0;
        } else {
          const swing = Math.sin(this.elapsed * 7.5);
          const stomp = Math.abs(swing) * 0.16;
          mb.mesh.position.set(mb.x, stomp, mb.z);
          mb.mesh.rotation.z = swing * 0.05;
          if (ud.leftLeg && ud.rightLeg) {
            ud.leftLeg.rotation.x = swing * 0.45;
            ud.rightLeg.rotation.x = -swing * 0.45;
          }
        }
      }

      if (Math.abs(mb.z - this.playerZ) < 1.8 && Math.abs(mb.x - this.playerX) < mb.radius + 0.8) {
        mb.contactTimer += dt;
        if (mb.contactTimer >= 0.35) {
          mb.contactTimer = 0;
          if (!this._tryArmorBlock({ x: this.playerX, y: 1.8, z: this.playerZ - 0.5 })) {
            const levelId = this.level?.id || 1;
            const mbLoss = Math.min(5, 3 + Math.floor((levelId - 1) / 35));
            this.squadCount = Math.max(0, this.squadCount - mbLoss);
            this.effects.spawnFloatingText(
              { x: this.playerX, y: 2.0, z: this.playerZ - 0.5 },
              `-${mbLoss}`,
              '#ef4444'
            );
            this.effects.spawnBurst({ x: this.playerX, y: 1.0, z: this.playerZ - 0.5 }, 0xef4444, 12, 7.2);
            this.effects.addShake(0.24);
            this.sound?.playHit?.();

            if (this.squadCount <= 0) {
              this._triggerDefeat();
              return;
            }
          }
        }
      } else if (mb.z > this.playerZ + 12) {
        mb.alive = false;
        this.worldGroup.remove(mb.mesh);
        mb.mesh.userData?.dispose?.();
        this.miniBosses.splice(i, 1);
      }
    }
  }

  _findAirSupportTarget(maxAhead = 46) {
    // Приоритет: ближайший мини-босс -> контейнер/препятствие -> плотный враг -> финальный босс
    let best = null;
    let bestDist = maxAhead;

    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      const dz = this.playerZ - mb.z;
      if (dz > 2 && dz < bestDist) {
        bestDist = dz;
        best = { x: mb.x, y: 1.3, z: mb.z };
      }
    }
    if (best) return best;

    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      const dz = this.playerZ - obs.z;
      if (dz > 2 && dz < bestDist) {
        bestDist = dz;
        best = { x: obs.x, y: 1.1, z: obs.z };
      }
    }
    if (best) return best;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dz = this.playerZ - e.z;
      if (dz > 2 && dz < bestDist) {
        bestDist = dz;
        best = { x: e.x, y: 0.9, z: e.z };
      }
    }
    if (best) return best;

    if (this.boss && this.boss.alive) {
      const dz = this.playerZ - this.boss.z;
      if (dz > 2 && dz < maxAhead + 10) {
        return { x: this.boss.x, y: 1.8, z: this.boss.z };
      }
    }
    return null;
  }

  _updateHelicopter(dt) {
    const heli = this.helicopter;
    if (!heli || !heli.active) return;

    // Вращение главного винта, хвостового винта и ауры-кольца
    const ud = heli.mesh.userData || {};
    const hasAnimateHeli = typeof ud.animateHeli === 'function';
    if (!hasAnimateHeli) {
      const mainRotor = ud.mainRotor || ud.topRotor || ud.rotor || ud.propeller;
      const tailRotor = ud.tailRotor || ud.rearRotor;
      const auraRing = ud.auraRing;
      if (mainRotor) mainRotor.rotation.y += 32 * dt;
      if (tailRotor) tailRotor.rotation.x += 42 * dt;
      if (auraRing) auraRing.rotation.y += 2.6 * dt;
    }

    heli.timer -= dt;
    if (heli.timer <= 0) {
      heli.departing = true;
      this.hasHeli = false;
    }

    if (heli.departing) {
      heli.y += 8.5 * dt;
      heli.z -= 26 * dt;
      heli.x += 4.5 * dt;
      heli.mesh.position.set(heli.x, heli.y, heli.z);
      if (hasAnimateHeli) {
        ud.animateHeli(dt, this.elapsed, 4.5);
      } else if (ud.is25D) {
        heli.mesh.rotation.x = 0;
        heli.mesh.rotation.z = -0.14;
      } else {
        heli.mesh.rotation.x = -0.22;
        heli.mesh.rotation.z = -0.18;
      }
      if (heli.y > 26 || heli.z < this.playerZ - 75) {
        heli.active = false;
        this.worldGroup.remove(heli.mesh);
        heli.mesh.userData?.dispose?.();
        this.helicopter = null;
      }
      return;
    }

    // Полёт прямо над отрядом с живым покачиванием
    const targetX = this.playerX + Math.sin(this.elapsed * 2.1) * 0.7;
    const targetY = 5.4 + Math.sin(this.elapsed * 3.4) * 0.26;
    const targetZ = this.playerZ - 1.4;

    const prevX = heli.x;
    heli.x = THREE.MathUtils.lerp(heli.x, targetX, Math.min(1, dt * 6.5));
    heli.y = THREE.MathUtils.lerp(heli.y, targetY, Math.min(1, dt * 4.5));
    heli.z = THREE.MathUtils.lerp(heli.z, targetZ, Math.min(1, dt * 9.0));

    const hvx = dt > 0 ? (heli.x - prevX) / dt : 0;
    heli.mesh.position.set(heli.x, heli.y, heli.z);
    if (hasAnimateHeli) {
      ud.animateHeli(dt, this.elapsed, hvx);
    } else if (ud.is25D) {
      heli.mesh.rotation.x = 0;
      heli.mesh.rotation.z = THREE.MathUtils.clamp(-hvx * 0.025, -0.24, 0.24);
    } else {
      heli.mesh.rotation.z = THREE.MathUtils.clamp(-hvx * 0.045, -0.24, 0.24);
      heli.mesh.rotation.x = -0.14 + Math.sin(this.elapsed * 2.8) * 0.04;
    }

    if (this.state !== 'playing') return;

    const heliTier = heli.tier ?? 0;
    const tierPowerMult = 1 + heliTier * 0.30;
    const tierTracerColor =
      heliTier >= 2 ? 0xfbbf24 : heliTier === 1 ? 0xf97316 : 0x38bdf8;
    const hangarMult = 1 + (this.stats.hangarBonus || 0);

    // 1. Сдвоенные пулемётные очереди
    heli.mgTimer -= dt;
    if (heli.mgTimer <= 0) {
      heli.mgTimer = 0.11;
      const target = this._findAirSupportTarget(26);
      const tx = target ? target.x : heli.x;
      const ty = target ? target.y : 0.9;
      const tz = target ? target.z : heli.z - 20;

      const speed = 74;
      const mgDmg = 2.6 * this._getTotalDamageMult() * hangarMult * tierPowerMult;
      const canFlash = typeof this.effects.spawnMuzzleFlash === 'function';

      for (const side of [-0.9, 0.9]) {
        const sx = heli.x + side;
        const sy = heli.y - 0.38;
        const sz = heli.z - 0.95;
        const dx = tx - sx + (Math.random() - 0.5) * 0.7;
        const dy = ty - sy;
        const dz = tz - sz;
        const dist = Math.max(0.1, Math.hypot(dx, dy, dz));
        this._spawnBullet(
          sx,
          sy,
          sz,
          (dx / dist) * speed,
          (dy / dist) * speed,
          (dz / dist) * speed,
          mgDmg,
          1.25 + heliTier * 0.08,
          tierTracerColor
        );
        if (canFlash) {
          this.effects.spawnMuzzleFlash({ x: sx, y: sy, z: sz - 0.15 }, tierTracerColor);
        }
      }
      this.sound?.playShot?.('minigun');
    }

    // 2. Мини-ракеты со взрывами
    heli.rocketTimer -= dt;
    if (heli.rocketTimer <= 0) {
      heli.rocketTimer = 1.15;
      const target = this._findAirSupportTarget(38);
      if (target) {
        const side = Math.random() < 0.5 ? -1.05 : 1.05;
        const rocketDmg = 44 * this._getTotalDamageMult() * hangarMult * tierPowerMult;
        this._spawnHeliRocket(heli.x + side, heli.y - 0.45, heli.z - 0.6, target.x, target.z, {
          colorHex: tierTracerColor,
          damage: rocketDmg
        });
      }
    }
  }

  _spawnHeliRocket(x, y, z, targetX, targetZ, opts = null) {
    const geo = new THREE.ConeGeometry(0.16, 0.75, 6);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: opts?.colorHex ?? 0xffd166
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.worldGroup.add(mesh);

    const dx = targetX - x;
    const dy = 0.6 - y;
    const dz = targetZ - z;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    const speed = opts?.speed ?? 42;

    this.heliRockets.push({
      mesh,
      x,
      y,
      z,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      vz: (dz / dist) * speed,
      smokeTimer: 0,
      life: 2.0,
      damage: opts?.damage ?? null,
      blastRadius: opts?.blastRadius ?? 3.9,
      explosionScale: opts?.explosionScale ?? 1.2,
      colorHex: opts?.colorHex ?? 0xf97316
    });
  }

  _updateHeliRockets(dt) {
    for (let i = this.heliRockets.length - 1; i >= 0; i--) {
      const r = this.heliRockets[i];
      r.life -= dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.mesh.position.set(r.x, r.y, r.z);

      r.smokeTimer += dt;
      if (r.smokeTimer >= 0.045) {
        r.smokeTimer = 0;
        if (typeof this.effects?.spawnMissileSmokeTrail === 'function') {
          this.effects.spawnMissileSmokeTrail(
            r.x,
            r.y,
            r.z + 0.3,
            r.colorHex ?? 0xe2e8f0,
            0.85
          );
        } else if (typeof this.effects.spawnSmokePuff === 'function') {
          this.effects.spawnSmokePuff({ x: r.x, y: r.y, z: r.z + 0.3 }, 0xe2e8f0, 0.45);
        }
      }

      if (r.y <= 0.65 || r.life <= 0) {
        this._detonateRocket(r.x, r.z, r);
        this.worldGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.heliRockets.splice(i, 1);
      }
    }
  }

  _spawnRoadsideSmoke(side, z) {
    const x = side * 4.55;
    if (typeof this.effects?.spawnRoadsideSmoke === 'function') {
      this.effects.spawnRoadsideSmoke(x, 0.25, z, 1.15);
    } else if (typeof this.effects?.spawnGroundFire === 'function') {
      this.effects.spawnGroundFire(x, 0.25, z, 3.6, 1.15);
    }
  }

  _updateRoadsideSmoke(dt) {
    this._roadsideSmokeTimer -= dt;
    if (this._roadsideSmokeTimer <= 0) {
      this._roadsideSmokeTimer = 2.8 + Math.random() * 1.2;
      this._roadsideSmokeSide = -this._roadsideSmokeSide;
      const aheadZ = this.playerZ - (24 + Math.random() * 20);
      this._spawnRoadsideSmoke(this._roadsideSmokeSide, aheadZ);
    }
  }

  _clearIntroFlyby() {
    if (this._introFlybyHeli) {
      const { mesh, beamMesh } = this._introFlybyHeli;
      if (beamMesh) {
        beamMesh.parent?.remove(beamMesh);
        beamMesh.geometry?.dispose?.();
        beamMesh.material?.dispose?.();
      }
      if (mesh) {
        this.worldGroup.remove(mesh);
        mesh.userData?.dispose?.();
      }
      this._introFlybyHeli = null;
    }
    if (this._introFlybyRockets && this._introFlybyRockets.length > 0) {
      for (const r of this._introFlybyRockets) {
        if (r.mesh) {
          this.worldGroup.remove(r.mesh);
          r.mesh.geometry?.dispose?.();
          r.mesh.material?.dispose?.();
        }
      }
      this._introFlybyRockets.length = 0;
    }
  }

  _startIntroApacheFlyby() {
    this._clearIntroFlyby();
    const tier = Math.min(2, Math.max(0, Math.floor(((this.save?.hangarLevel || 0)) / 3)));
    const mesh = createHelicopterMesh(tier);
    // В createHelicopterMesh задан scale 1.35; для интро-пролёта снижаем до 1.0,
    // чтобы силуэт был аккуратным и не перекрывал нижнюю часть экрана
    mesh.scale.setScalar(1.0);
    mesh.visible = false;
    mesh.position.set(5.1, 8.4, this.playerZ + 2);

    // Очень лёгкий конус прожектора под носом AH-64 Apache (opacity <= 0.14, без пелены)
    const beamGeo = new THREE.ConeGeometry(0.95, 7.0, 12, 1, true);
    beamGeo.translate(0, -3.5, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, -0.35, -1.2);
    beamMesh.rotation.x = 0.42;
    mesh.add(beamMesh);

    this.worldGroup.add(mesh);
    this._introFlybyHeli = {
      mesh,
      beamMesh,
      elapsed: 0,
      delay: 0.35,
      duration: 3.85,
      endTime: 4.35,
      firedRocket1: false,
      firedRocket2: false,
      prevX: 5.1
    };
  }

  _spawnIntroFlybyRocket(x, y, z, targetX, targetY, targetZ) {
    const geo = new THREE.ConeGeometry(0.16, 0.85, 6);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.worldGroup.add(mesh);

    const dx = targetX - x;
    const dy = targetY - y;
    const dz = targetZ - z;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    const speed = 54;

    this._introFlybyRockets.push({
      mesh,
      x,
      y,
      z,
      targetY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      vz: (dz / dist) * speed,
      smokeTimer: 0,
      life: 1.9
    });
  }

  _updateIntroApacheFlyby(dt) {
    const flyby = this._introFlybyHeli;
    if (flyby) {
      flyby.elapsed += dt;
      const t = flyby.elapsed;

      if (t > flyby.endTime) {
        if (flyby.beamMesh) {
          flyby.beamMesh.parent?.remove(flyby.beamMesh);
          flyby.beamMesh.geometry?.dispose?.();
          flyby.beamMesh.material?.dispose?.();
        }
        if (flyby.mesh) {
          this.worldGroup.remove(flyby.mesh);
          flyby.mesh.userData?.dispose?.();
        }
        this._introFlybyHeli = null;
      } else if (t >= flyby.delay) {
        const mesh = flyby.mesh;
        mesh.visible = true;
        const u = THREE.MathUtils.clamp((t - flyby.delay) / flyby.duration, 0, 1);
        // Траектория вдоль правого края моста выше камеры:
        // старт (t=0.35s): (5.1, 8.4, playerZ + 2) → финиш (t=4.2s): (3.8, 7.4, playerZ - 58)
        const x = THREE.MathUtils.lerp(5.1, 3.8, u);
        const y = THREE.MathUtils.lerp(8.4, 7.4, u) + Math.sin(u * Math.PI) * 0.28;
        const z = this.playerZ + THREE.MathUtils.lerp(2, -58, u);
        const hvx = dt > 0 ? (x - flyby.prevX) / dt : 0;
        flyby.prevX = x;

        mesh.position.set(x, y, z);
        const ud = mesh.userData || {};
        if (typeof ud.animateHeli === 'function') {
          ud.animateHeli(dt, this.elapsed, hvx);
        } else {
          if (ud.mainRotor) ud.mainRotor.rotation.y += 34 * dt;
          if (ud.tailRotor) ud.tailRotor.rotation.x += 44 * dt;
          mesh.rotation.x = -0.16;
          mesh.rotation.z = THREE.MathUtils.clamp(-hvx * 0.04, -0.22, 0.22);
        }

        // 2 декоративные ракеты в дальние обочины (0 перекрытия центра, 0 урона врагам)
        if (!flyby.firedRocket1 && t >= 1.2) {
          flyby.firedRocket1 = true;
          this._spawnIntroFlybyRocket(
            x - 0.85,
            y - 0.4,
            z - 0.9,
            4.4,
            0.25,
            this.playerZ - 50
          );
        }
        if (!flyby.firedRocket2 && t >= 2.0) {
          flyby.firedRocket2 = true;
          this._spawnIntroFlybyRocket(
            x + 0.85,
            y - 0.4,
            z - 0.9,
            -4.4,
            0.25,
            this.playerZ - 62
          );
        }
      }
    }

    // Обновляем декоративные ракеты кино-интро (0 урона, аккуратные взрывы по обочинам)
    for (let i = this._introFlybyRockets.length - 1; i >= 0; i--) {
      const r = this._introFlybyRockets[i];
      r.life -= dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.mesh.position.set(r.x, r.y, r.z);

      r.smokeTimer += dt;
      if (r.smokeTimer >= 0.035) {
        r.smokeTimer = 0;
        if (typeof this.effects?.spawnMissileSmokeTrail === 'function') {
          this.effects.spawnMissileSmokeTrail(r.x, r.y, r.z + 0.35, 0xf8fafc, 0.65);
        } else if (typeof this.effects?.spawnSmokePuff === 'function') {
          this.effects.spawnSmokePuff({ x: r.x, y: r.y, z: r.z + 0.35 }, 0xf8fafc, 0.45);
        }
      }

      if (r.y <= (r.targetY ?? 0.25) + 0.1 || r.life <= 0) {
        this.effects?.spawnExplosionPlume?.(r.x, 0.4, r.z, 0.75, 0.75);
        this.triggerExplosionLight(r.x, 1.5, r.z, 0xff8a2b, 10, 0.28);
        this.destruction?.spawnBurst(r.x, 0.4, r.z, 'barricade', 14);
        this.sound?.playExplode?.();

        this.worldGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this._introFlybyRockets.splice(i, 1);
      }
    }
  }

  _detonateRocket(rx, rz, rocket = null) {
    const blastRadius = rocket?.blastRadius ?? 3.9;
    const hangarMult = 1 + (this.stats.hangarBonus || 0);
    const blastDamage = rocket?.damage ?? 44 * this._getTotalDamageMult() * hangarMult;
    const expScale = rocket?.explosionScale ?? 1.2;
    const pos = { x: rx, y: 0.7, z: rz };

    if (typeof this.effects.spawnExplosion === 'function') {
      this.effects.spawnExplosion(pos, expScale, false);
    } else {
      this.effects.spawnBurst(pos, rocket?.colorHex ?? 0xf97316, 20, 9);
      this.effects.spawnRing({ x: rx, y: 0.2, z: rz }, 0xfacc15, 4.0);
    }
    this.effects?.spawnExplosionPlume?.(rx, 0.7, rz, blastRadius * 0.65, expScale);
    this.triggerExplosionLight(rx, 1.4, rz, rocket?.colorHex ?? 0xff7a22, 14, 0.35);
    this.effects.addShake(0.24);
    this.sound?.playExplode?.();

    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - rx, e.z - rz) <= blastRadius) {
        this._damageEnemy(e, blastDamage);
      }
    }
    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      if (Math.hypot(mb.x - rx, mb.z - rz) <= blastRadius + 0.8) {
        this._damageMiniBoss(mb, blastDamage);
      }
    }
    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      if (Math.hypot(obs.x - rx, obs.z - rz) <= blastRadius + 0.5) {
        this._damageObstacle(obs, blastDamage);
      }
    }
    if (this.boss && this.boss.alive) {
      if (Math.hypot(this.boss.x - rx, this.boss.z - rz) <= blastRadius + 1.2) {
        this._damageBoss(blastDamage);
      }
    }
  }

  _triggerBossPhase(boss, phaseNum = 1) {
    if (!boss || boss.phasesTriggered >= phaseNum) return;
    const isPhase2 = phaseNum >= 2;
    boss.phasesTriggered = phaseNum;
    boss.phaseTriggered = true;
    boss.phaseFlashTimer = isPhase2 ? 0.52 : 0.42;
    boss.punchScale = isPhase2 ? 1.16 : 1.12;

    const pos = { x: boss.x, y: 1.6, z: boss.z };
    const hitMat = boss.mesh?.userData?.hitMat;
    const type = boss.bossType || 'titan';

    if (type === 'mech') {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.5 : 2.2, isPhase2 ? 0.95 : 1.15, 0.3);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xff6b1a, isPhase2 ? 6.2 : 5.2);
      this.effects.spawnBurst(pos, 0xff6b1a, isPhase2 ? 32 : 24, isPhase2 ? 10.5 : 9.5);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: ПИРО-МЕХ — ШТУРМОВОЙ РОЙ!' : '🔥 ПИРО-МЕХ: ПОДКРЕПЛЕНИЕ!',
        '#ff6b1a'
      );
      const runnerCount = isPhase2 ? 12 : 10;
      const runnerHp = Math.max(3, Math.round(boss.maxHp * (isPhase2 ? 0.015 : 0.012)));
      this._spawnEnemyCluster(runnerCount, boss.z + 2.2, boss.x, 2.85, 3.0, runnerHp, 'runner');
    } else if (type === 'general') {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.4 : 2.1, isPhase2 ? 1.5 : 1.65, 0.35);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xfbbf24, isPhase2 ? 6.0 : 5.0);
      this.effects.spawnBurst(pos, 0xdc2626, isPhase2 ? 28 : 20, isPhase2 ? 10.0 : 8.8);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: ГЕНЕРАЛ — ГВАРДИЯ ЩИТОВ!' : '🛡️ ГЕНЕРАЛ: ЩИТОВОЙ ЗАСЛОН!',
        '#fbbf24'
      );
      const shieldCount = isPhase2 ? 8 : 6;
      const shieldHp = Math.max(6, Math.round(boss.maxHp * (isPhase2 ? 0.028 : 0.022)));
      this._spawnEnemyCluster(shieldCount, boss.z + 2.4, boss.x, 2.6, 1.9, shieldHp, 'shield');
    } else if (type === 'ice') {
      if (hitMat) hitMat.color.setRGB(0.55, isPhase2 ? 2.1 : 1.9, 2.6);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0x38bdf8, isPhase2 ? 6.6 : 5.4);
      this.effects.spawnBurst(pos, 0x7dd3fc, isPhase2 ? 36 : 28, isPhase2 ? 11.2 : 10.0);
      this.effects.spawnBurst({ x: boss.x, y: 2.2, z: boss.z + 1.0 }, 0xe0f2fe, isPhase2 ? 26 : 18, 8.8);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: КОЛОСС — АБСОЛЮТНЫЙ НОЛЬ!' : '❄️ КОЛОСС: ЛЕДЯНОЙ ШКВАЛ!',
        '#38bdf8'
      );
      boss.speedMult = isPhase2 ? 1.52 : 1.32;
    } else if (type === 'urban_juggernaut') {
      if (hitMat) hitMat.color.setRGB(1.85, 2.05, isPhase2 ? 2.6 : 2.3);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0x38bdf8, isPhase2 ? 6.4 : 5.2);
      this.effects.spawnBurst(pos, 0x94a3b8, isPhase2 ? 30 : 22, isPhase2 ? 10.2 : 9.0);
      this.effects.spawnBurst({ x: boss.x, y: 2.0, z: boss.z }, 0xfacc15, isPhase2 ? 20 : 14, 8.6);
      this.callbacks.onBanner?.(
        isPhase2 ? '⚡ ФАЗА 2: ДЖАГГЕРНАУТ — ПОЛНЫЙ ШТУРМ!' : '🛡️ УРБАН-ДЖАГГЕРНАУТ: КИБЕР-ОТРЯД!',
        '#38bdf8'
      );
      const cyberCount = isPhase2 ? 12 : 8;
      const cyberHp = Math.max(5, Math.round(boss.maxHp * (isPhase2 ? 0.020 : 0.016)));
      this._spawnEnemyCluster(cyberCount, boss.z + 2.3, boss.x, 2.75, 2.4, cyberHp, 'cyber');
      boss.speedMult = isPhase2 ? 1.32 : 1.18;
    } else if (type === 'sand_scorpion') {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.5 : 2.2, isPhase2 ? 1.65 : 1.75, 0.45);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xf59e0b, isPhase2 ? 6.4 : 5.2);
      this.effects.spawnBurst(pos, 0xfdba74, isPhase2 ? 34 : 24, isPhase2 ? 10.6 : 9.4);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: СКОРПИОН — РОЙ ПУСТЫНИ!' : '🦂 ПЕСЧАНЫЙ СКОРПИОН: ПЕСЧАНЫЙ ШКВАЛ!',
        '#f59e0b'
      );
      const desertCount = isPhase2 ? 14 : 10;
      const desertHp = Math.max(4, Math.round(boss.maxHp * (isPhase2 ? 0.017 : 0.013)));
      this._spawnEnemyCluster(desertCount, boss.z + 2.2, boss.x, 2.9, 2.8, desertHp, 'desert');
      boss.speedMult = isPhase2 ? 1.45 : 1.28;
    } else if (type === 'magma_overlord') {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.7 : 2.4, isPhase2 ? 0.75 : 0.9, 0.25);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xf97316, isPhase2 ? 6.8 : 5.6);
      this.effects.spawnBurst(pos, 0xef4444, isPhase2 ? 34 : 24, isPhase2 ? 11.0 : 9.8);
      this.effects.spawnBurst({ x: boss.x, y: 2.1, z: boss.z }, 0xf97316, isPhase2 ? 26 : 18, 9.2);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: ВЛАДЫКА — ОГНЕННЫЙ ЛЕГИОН!' : '🌋 МАГМОВЫЙ ВЛАДЫКА: ИЗВЕРЖЕНИЕ!',
        '#f97316'
      );
      const lavaCount = isPhase2 ? 10 : 7;
      const lavaHp = Math.max(6, Math.round(boss.maxHp * (isPhase2 ? 0.025 : 0.020)));
      this._spawnEnemyCluster(lavaCount, boss.z + 2.4, boss.x, 2.65, 2.2, lavaHp, 'lava');
      boss.speedMult = isPhase2 ? 1.38 : 1.22;
    } else if (type === 'toxic_mutant') {
      if (hitMat) hitMat.color.setRGB(0.65, isPhase2 ? 2.55 : 2.2, 0.35);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0x84cc16, isPhase2 ? 6.6 : 5.5);
      this.effects.spawnBurst(pos, 0xa3e635, isPhase2 ? 34 : 24, isPhase2 ? 10.8 : 9.5);
      this.effects.spawnBurst({ x: boss.x, y: 2.0, z: boss.z }, 0x4ade80, isPhase2 ? 24 : 16, 8.8);
      this.callbacks.onBanner?.(
        isPhase2 ? '☣️ ФАЗА 2: МУТАНТ — ХИМИЧЕСКИЙ РОЙ!' : '☣️ ТОКСИЧНЫЙ МУТАНТ: КИСЛОТНЫЙ ВЫБРОС!',
        '#84cc16'
      );
      const hazmatCount = isPhase2 ? 11 : 8;
      const hazmatHp = Math.max(5, Math.round(boss.maxHp * (isPhase2 ? 0.022 : 0.017)));
      this._spawnEnemyCluster(hazmatCount, boss.z + 2.3, boss.x, 2.75, 2.4, hazmatHp, 'hazmat');
      boss.speedMult = isPhase2 ? 1.38 : 1.22;
    } else if (type === 'orbital_mech') {
      if (hitMat) hitMat.color.setRGB(0.45, isPhase2 ? 2.15 : 1.9, isPhase2 ? 2.7 : 2.4);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0x38bdf8, isPhase2 ? 6.6 : 5.4);
      this.effects.spawnBurst(pos, 0x22d3ee, isPhase2 ? 34 : 24, isPhase2 ? 10.6 : 9.4);
      this.effects.spawnBurst({ x: boss.x, y: 2.1, z: boss.z }, 0xbae6fd, isPhase2 ? 24 : 16, 9.0);
      this.callbacks.onBanner?.(
        isPhase2 ? '🛸 ФАЗА 2: ОРБИТАЛЬНЫЙ МЕХ — ПРОТОКОЛ ОМЕГА!' : '🛸 ОРБИТАЛЬНЫЙ МЕХ: ДЕСАНТ-ОТРЯД!',
        '#38bdf8'
      );
      const astroCount = isPhase2 ? 11 : 8;
      const astroHp = Math.max(5, Math.round(boss.maxHp * (isPhase2 ? 0.021 : 0.017)));
      this._spawnEnemyCluster(astroCount, boss.z + 2.3, boss.x, 2.75, 2.5, astroHp, 'astro');
      boss.speedMult = isPhase2 ? 1.34 : 1.18;
    } else if (type === 'neon_samurai') {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.65 : 2.35, 0.45, isPhase2 ? 2.3 : 2.0);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xe879f9, isPhase2 ? 6.5 : 5.3);
      this.effects.spawnBurst(pos, 0xf43f5e, isPhase2 ? 32 : 24, isPhase2 ? 11.2 : 9.8);
      this.effects.spawnBurst({ x: boss.x, y: 2.0, z: boss.z }, 0x22d3ee, isPhase2 ? 24 : 16, 9.4);
      this.callbacks.onBanner?.(
        isPhase2 ? '⚔️ ФАЗА 2: НЕОН-САМУРАЙ — РЕЖИМ КЛИНКА!' : '⚔️ НЕОН-САМУРАЙ: КИБЕР-РЫВОК!',
        '#e879f9'
      );
      const cyberCount = isPhase2 ? 12 : 9;
      const cyberHp = Math.max(4, Math.round(boss.maxHp * (isPhase2 ? 0.018 : 0.014)));
      this._spawnEnemyCluster(cyberCount, boss.z + 2.2, boss.x, 2.85, 2.6, cyberHp, 'cyber');
      boss.speedMult = isPhase2 ? 1.54 : 1.34;
    } else {
      if (hitMat) hitMat.color.setRGB(isPhase2 ? 2.6 : 2.2, 0.45, 0.45);
      this.effects.spawnRing({ x: boss.x, y: 0.25, z: boss.z }, 0xef4444, isPhase2 ? 6.4 : 5.2);
      this.effects.spawnBurst(pos, 0xef4444, isPhase2 ? 34 : 24, isPhase2 ? 10.8 : 9.5);
      this.callbacks.onBanner?.(
        isPhase2 ? '🔥 ФАЗА 2: ТИТАН — ЯРОСТЬ БЕРСЕРКА!' : '⚡ ТИТАН В ЯРОСТИ!',
        '#ef4444'
      );
      boss.speedMult = isPhase2 ? 1.50 : 1.3;
    }

    this.effects.addShake(isPhase2 ? 0.34 : 0.24);
    this.sound?.playGateFlip?.();
  }

  _damageBoss(damage) {
    if (!this.boss || !this.boss.alive) return;
    const finalDmg = damage * (this.bossDamageMult || 1.0);
    if (this.raidMode || this.boss.isRaidBoss) {
      this.raidTotalDamage += finalDmg;
      this.boss.hp = Math.max(1, this.boss.hp - finalDmg);
      this.boss.flashTimer = 0.055;
      this.boss.punchScale = 1.04;
      this._addOverdrive(1.2);
      if (this.boss.phaseFlashTimer <= 0) {
        this._setMeshHitFlash(this.boss.mesh, true);
      }
      updateBossBar(
        this.boss.mesh,
        this.boss.hp,
        this.boss.maxHp,
        this.boss.name,
        `УРОН: ${formatBigNumber(Math.round(this.raidTotalDamage))}`
      );
      return;
    }

    this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
    this.boss.flashTimer = 0.055;
    this.boss.punchScale = 1.045;
    this._addOverdrive(1);
    if (this.boss.phaseFlashTimer <= 0) {
      this._setMeshHitFlash(this.boss.mesh, true);
    }
    updateBossBar(this.boss.mesh, this.boss.hp, this.boss.maxHp, this.boss.name, this.boss.bossSubtitle);

    if (this.boss.hp <= 0) {
      this._triggerVictory();
      return;
    }

    const hpRatio = this.boss.hp / Math.max(1, this.boss.maxHp);
    if (this.boss.maxPhases >= 2) {
      if (this.boss.phasesTriggered < 1 && hpRatio <= 0.66) {
        this._triggerBossPhase(this.boss, 1);
      }
      if (this.boss.phasesTriggered < 2 && hpRatio <= 0.33) {
        this._triggerBossPhase(this.boss, 2);
      }
    } else if (this.boss.phasesTriggered < 1 && hpRatio <= 0.5) {
      this._triggerBossPhase(this.boss, 1);
    }
  }

  _updateBoss(dt) {
    const boss = this.boss;
    if (!boss || !boss.alive) return;

    if (boss.frostSlowTimer > 0) {
      boss.frostSlowTimer = Math.max(0, boss.frostSlowTimer - dt);
    }
    if (boss.gravitySlowTimer > 0) {
      boss.gravitySlowTimer = Math.max(0, boss.gravitySlowTimer - dt);
    }
    const frostMult = boss.gravitySlowTimer > 0 ? 0.55 : boss.frostSlowTimer > 0 ? 0.7 : 1.0;

    if (boss.phaseFlashTimer > 0) {
      boss.phaseFlashTimer -= dt;
      if (boss.phaseFlashTimer <= 0) {
        this._setMeshHitFlash(boss.mesh, false);
      }
    } else if (boss.flashTimer > 0) {
      boss.flashTimer -= dt;
      if (boss.flashTimer <= 0) {
        this._setMeshHitFlash(boss.mesh, false);
      }
    }
    const baseScale = boss.baseScale || 1.0;
    if (boss.punchScale > 1.001) {
      boss.punchScale = THREE.MathUtils.lerp(boss.punchScale, 1, Math.min(1, dt * 16));
    }
    boss.mesh.scale.setScalar(baseScale * boss.punchScale);

    const ud = boss.mesh.userData || {};
    if (ud.is25D && ud.auraRing) {
      const pulseSpeed = boss.phasesTriggered >= 2 ? 11.0 : boss.phaseTriggered ? 8.5 : 5;
      ud.auraRing.scale.setScalar(1 + Math.sin(this.elapsed * pulseSpeed) * 0.09);
      ud.auraRing.rotation.z += dt * (boss.phasesTriggered >= 2 ? 2.8 : boss.phaseTriggered ? 2.0 : 1.2);
    }

    // Рейд-босс Левиафан держится на боевой дистанции (~16–18 ед. впереди) и никогда не ваншотит отряд
    if (boss.isRaidBoss) {
      boss.z = this.playerZ - 17 + Math.sin(this.elapsed * 0.85) * 1.0;
      const targetX = Math.sin(this.elapsed * 0.65 * frostMult) * (PLAYER_HALF_LIMIT * 0.58);
      boss.x = THREE.MathUtils.lerp(boss.x, targetX, Math.min(1, dt * 3.0 * frostMult));
      if (ud.is25D) {
        const swing = Math.sin(this.elapsed * 5.2);
        const spriteMesh = ud.spriteMesh;
        if (spriteMesh) {
          if (ud.baseY === undefined) ud.baseY = spriteMesh.position.y;
          spriteMesh.position.y = ud.baseY + Math.abs(swing) * 0.22;
          spriteMesh.rotation.z = swing * 0.05;
        }
        boss.mesh.position.set(boss.x, 0, boss.z);
        boss.mesh.rotation.z = 0;
      } else {
        boss.mesh.position.set(boss.x, Math.abs(Math.sin(this.elapsed * 5.2)) * 0.2, boss.z);
      }
      return;
    }

    const distZ = this.playerZ - boss.z;
    if (distZ < 26) {
      const adaptiveSpeedMult = this.challengeProfile?.enemySpeedMult || 1.0;
      const levelSpeedMult = (this.level?.enemySpeedMult || 1) * adaptiveSpeedMult * frostMult;
      const moveSpeed = (boss.baseSpeed || 2.6) * (boss.speedMult || 1.0) * levelSpeedMult;
      if (distZ > 1.8) {
        boss.z += moveSpeed * dt;
      }
      const dx = this.playerX - boss.x;
      boss.x += THREE.MathUtils.clamp(dx, -1, 1) * 1.4 * (boss.speedMult || 1.0) * levelSpeedMult * dt;
      boss.x = THREE.MathUtils.clamp(boss.x, -PLAYER_HALF_LIMIT * 0.65, PLAYER_HALF_LIMIT * 0.65);

      if (ud.is25D) {
        const swing = Math.sin(this.elapsed * 6);
        const spriteMesh = ud.spriteMesh;
        if (spriteMesh) {
          if (ud.baseY === undefined) ud.baseY = spriteMesh.position.y;
          spriteMesh.position.y = ud.baseY + Math.abs(swing) * 0.18;
          spriteMesh.rotation.z = swing * 0.06;
        }
        boss.mesh.position.set(boss.x, 0, boss.z);
        boss.mesh.rotation.z = 0;
      } else {
        const stomp = Math.abs(Math.sin(this.elapsed * 6.5)) * 0.18;
        boss.mesh.position.set(boss.x, stomp, boss.z);
        boss.mesh.rotation.z = Math.sin(this.elapsed * 6.5) * 0.05;
      }
    }

    if (Math.abs(boss.z - this.playerZ) < 2.25) {
      this.bossContactTimer += dt;
      if (this.bossContactTimer >= 0.38) {
        this.bossContactTimer = 0;
        if (!this._tryArmorBlock({ x: this.playerX, y: 1.8, z: this.playerZ - 0.5 })) {
          const levelId = this.level?.id || 1;
          const enraged = Boolean(boss.phaseTriggered || boss.phasesTriggered >= 1);
          const bossLoss = Math.min(9, 5 + Math.floor((levelId - 1) / 40) + (enraged ? 2 : 0));
          this.squadCount = Math.max(0, this.squadCount - bossLoss);
          this.effects.spawnFloatingText(
            { x: this.playerX, y: 2.2, z: this.playerZ - 0.5 },
            `-${bossLoss}`,
            '#ef4444'
          );
          this.effects.spawnBurst({ x: this.playerX, y: 1.0, z: this.playerZ - 0.5 }, 0xef4444, 16, 8.2);
          this.effects.addShake(0.32);
          this.sound?.playHit?.();

          if (this.squadCount <= 0) {
            this._triggerDefeat();
          }
        }
      }
    }
  }

  spawnBiplaneStrike() {
    const mesh = createBiplaneMesh();
    const startZ = this.playerZ + 14;
    const endZ = this.playerZ - 78;
    const startX = -5.8;
    const endX = 5.8;

    mesh.position.set(startX, 6.2, startZ);
    mesh.rotation.y = -Math.atan2(endX - startX, -(endZ - startZ));
    mesh.rotation.z = -0.24;
    this.worldGroup.add(mesh);

    const dropZs = [
      this.playerZ - 14,
      this.playerZ - 24,
      this.playerZ - 34,
      this.playerZ - 44
    ];

    this.biplanes.push({
      mesh,
      startX,
      endX,
      startZ,
      endZ,
      y: 6.2,
      t: 0,
      duration: 2.35,
      dropZs,
      droppedIndex: 0,
      smokeTimer: 0
    });

    this.sound?.playBiplane?.();
  }

  _spawnBomb(x, y, z, targetX, targetZ) {
    const geo = new THREE.SphereGeometry(0.32, 8, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xf97316,
      emissiveIntensity: 0.45,
      roughness: 0.4
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.worldGroup.add(mesh);

    const fallTime = 0.52;
    this.bombs.push({
      mesh,
      x,
      y,
      z,
      vx: (targetX - x) / fallTime,
      vz: (targetZ - z) / fallTime,
      vy: -2.0
    });
  }

  _updateBiplanesAndBombs(dt) {
    for (let i = this.biplanes.length - 1; i >= 0; i--) {
      const bp = this.biplanes[i];
      bp.t += dt / bp.duration;

      if (bp.t >= 1) {
        this.worldGroup.remove(bp.mesh);
        this.biplanes.splice(i, 1);
        continue;
      }

      const x = THREE.MathUtils.lerp(bp.startX, bp.endX, bp.t);
      const z = THREE.MathUtils.lerp(bp.startZ, bp.endZ, bp.t);
      bp.mesh.position.set(x, bp.y + Math.sin(bp.t * Math.PI * 2) * 0.25, z);

      const prop = bp.mesh.userData?.propeller;
      if (prop) {
        prop.rotation.z += 38 * dt;
      }

      bp.smokeTimer = (bp.smokeTimer || 0) + dt;
      if (bp.smokeTimer >= 0.07) {
        bp.smokeTimer = 0;
        if (typeof this.effects.spawnSmokePuff === 'function') {
          this.effects.spawnSmokePuff(
            { x, y: bp.mesh.position.y - 0.1, z: z + 1.4 },
            0xf8fafc,
            0.65
          );
        }
      }

      while (bp.droppedIndex < bp.dropZs.length && z <= bp.dropZs[bp.droppedIndex] + 4) {
        const dropZ = bp.dropZs[bp.droppedIndex];
        bp.droppedIndex++;
        const target = this._findBombTarget(dropZ);
        this._spawnBomb(x, bp.y - 0.5, z, target.x, target.z);
      }
    }

    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bomb = this.bombs[i];
      bomb.vy -= 26 * dt;
      bomb.x += bomb.vx * dt;
      bomb.y += bomb.vy * dt;
      bomb.z += bomb.vz * dt;
      bomb.mesh.position.set(bomb.x, bomb.y, bomb.z);

      bomb.smokeTimer = (bomb.smokeTimer || 0) + dt;
      if (bomb.smokeTimer >= 0.05) {
        bomb.smokeTimer = 0;
        this.effects?.spawnMissileSmokeTrail?.(bomb.x, bomb.y + 0.15, bomb.z, 0xcbd5e1, 0.55);
      }

      if (bomb.y <= 0.3) {
        this._detonateBomb(bomb.x, bomb.z);
        this.worldGroup.remove(bomb.mesh);
        bomb.mesh.geometry.dispose();
        bomb.mesh.material.dispose();
        this.bombs.splice(i, 1);
      }
    }
  }

  _findBombTarget(approxZ) {
    let best = null;
    let bestDist = 14;

    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      const d = Math.abs(mb.z - approxZ);
      if (d < bestDist) {
        bestDist = d;
        best = { x: mb.x, z: mb.z };
      }
    }
    if (!best) {
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = Math.abs(e.z - approxZ);
        if (d < bestDist) {
          bestDist = d;
          best = { x: e.x, z: e.z };
        }
      }
    }
    if (!best) {
      for (const obs of this.obstacles) {
        if (!obs.alive) continue;
        const d = Math.abs(obs.z - approxZ);
        if (d < bestDist) {
          bestDist = d;
          best = { x: obs.x, z: obs.z };
        }
      }
    }
    if (!best && this.boss && this.boss.alive && Math.abs(this.boss.z - approxZ) < 16) {
      best = { x: this.boss.x, z: this.boss.z };
    }
    return best || { x: (Math.random() - 0.5) * 4.5, z: approxZ };
  }

  _detonateBomb(bx, bz) {
    const blastRadius = 5.2;
    const hangarMult = 1 + (this.stats.hangarBonus || 0);
    const blastDamage = 65 * this._getTotalDamageMult() * hangarMult;
    const pos = { x: bx, y: 0.7, z: bz };

    if (typeof this.effects.spawnExplosion === 'function') {
      this.effects.spawnExplosion(pos, 1.55, false);
    } else {
      this.effects.spawnBurst(pos, 0xf97316, 26, 10);
      this.effects.spawnRing({ x: bx, y: 0.2, z: bz }, 0xfacc15, 5.2);
    }
    this.effects?.spawnExplosionPlume?.(bx, 0.7, bz, 3.0, 1.45);
    this.effects?.spawnGroundFire?.(bx, 0.05, bz, 3.0, 1.0);
    this.triggerExplosionLight(bx, 1.6, bz, 0xff7a22, 16, 0.4);
    this.effects.addShake(0.36);
    this.sound?.playExplode?.();

    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - bx, e.z - bz) <= blastRadius) {
        this._damageEnemy(e, blastDamage);
      }
    }

    for (const mb of this.miniBosses) {
      if (!mb.alive) continue;
      if (Math.hypot(mb.x - bx, mb.z - bz) <= blastRadius + 0.8) {
        this._damageMiniBoss(mb, blastDamage);
      }
    }

    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      if (Math.hypot(obs.x - bx, obs.z - bz) <= blastRadius) {
        this._damageObstacle(obs, blastDamage);
      }
    }

    if (this.boss && this.boss.alive) {
      if (Math.hypot(this.boss.x - bx, this.boss.z - bz) <= blastRadius + 1.2) {
        this._damageBoss(blastDamage);
      }
    }
  }

  _buildRunReport(coinsOverride) {
    return {
      level: this.level?.id || 1,
      coinsEarned: coinsOverride ?? this.coinsEarned,
      squadLeft: this.squadCount,
      squadCount: this.squadCount,
      endSquad: this.squadCount,
      kills: this.runStats.kills,
      bossKills: this.runStats.bossKills,
      gatesPassed: this.runStats.gatesPassed,
      containersBroken: this.runStats.containersBroken,
      maxSquad: Math.max(this.runStats.maxSquad, this.squadCount),
      maxCombo: this.maxCombo,
      comboCount: this.comboCount,
      playTimeSec: Math.round(this.runStats.playTimeSec)
    };
  }

  _triggerVictory() {
    if (this.state !== 'playing') return;
    this.state = 'victory';
    this._registerKill(true);

    const bx = this.boss ? this.boss.x : 0;
    const bz = this.boss ? this.boss.z : this.playerZ - 10;

    if (this.boss) {
      this.boss.alive = false;
      this.worldGroup.remove(this.boss.mesh);
      this.boss.mesh.userData?.dispose?.();
    }

    const bossPos = { x: bx, y: 1.8, z: bz };
    if (typeof this.effects.spawnExplosion === 'function') {
      this.effects.spawnExplosion(bossPos, 2.2, Boolean(this.theme?.isWinter));
    } else {
      this.effects.spawnBurst(bossPos, 0xf97316, 32, 11);
      this.effects.spawnRing({ x: bx, y: 0.3, z: bz }, 0xfacc15, 6.0);
    }
    this.effects?.spawnExplosionPlume?.(bx, 1.8, bz, 4.2, 2.0);
    this.effects?.spawnGroundFire?.(bx, 0.05, bz, 3.6, 1.2);
    this.triggerExplosionLight(bx, 2.4, bz, 0xff7a22, 22, 0.55);
    this.destruction?.spawnBurst(bx, 1.6, bz, 'boss', 36);
    this.effects.addShake(0.45);
    this.sound?.playExplode?.();

    this.pendingExplosions.push(
      { delay: 0.16, pos: { x: bx - 1.4, y: 2.2, z: bz + 0.6 }, color: 0xfacc15 },
      { delay: 0.34, pos: { x: bx + 1.5, y: 1.6, z: bz - 0.5 }, color: 0x38bdf8 },
      { delay: 0.52, pos: { x: bx, y: 2.8, z: bz }, color: 0xf97316 }
    );

    this._addCoins(this.level?.rewardCoins || 120);
    this.sound?.playVictory?.();
    this._emitHud(true);

    const runReport = this._buildRunReport(this.coinsEarned);
    this.callbacks.onVictory?.(runReport);
  }

  _triggerRaidComplete() {
    if (this.state !== 'playing') return;
    this.state = 'victory';

    this.effects.spawnRing({ x: this.playerX, y: 0.25, z: this.playerZ }, 0x38bdf8, 5.2);
    this.sound?.playVictory?.();
    this._emitHud(true);

    const payload = {
      totalDamage: Math.round(this.raidTotalDamage),
      maxCombo: this.maxCombo,
      maxSquad: Math.max(this.maxSquad, this.runStats.maxSquad, this.squadCount)
    };
    this.callbacks.onRaidComplete?.(payload);
  }

  _triggerDefeat() {
    if (this.state !== 'playing') return;
    if (this.raidMode) {
      this.squadCount = 0;
      this._syncSquadVisuals();
      this._updateSquadBadge(true);
      this._triggerRaidComplete();
      return;
    }
    this.state = 'defeat';
    this.squadCount = 0;
    this._syncSquadVisuals();
    this._updateSquadBadge(true);

    this.effects.spawnBurst({ x: this.playerX, y: 0.9, z: this.playerZ }, 0xef4444, 24, 8);
    this.effects.addShake(0.35);
    this.sound?.playDefeat?.();
    this._emitHud(true);

    const runReport = this._buildRunReport(Math.floor(this.coinsEarned * 0.4));
    this.callbacks.onDefeat?.(runReport);
  }

  _updateSnow(dt) {
    this._updateWeather(dt);
  }

  _updateWeather(dt) {
    const weather = this.env?.weather || 'clear';

    // 1) Дождевые струи (LineSegments) для rain и storm
    if (this._rainLines && this._rainLines.visible) {
      const isStorm = weather === 'storm';
      this._rainLines.position.set(this.playerX * 0.35, 0, this.playerZ - 14);
      const attr = this._rainLines.geometry.getAttribute('position');
      const arr = attr.array;
      const vels = this._rainVelocities;
      const lens = this._rainLengths;
      const windX = isStorm ? -9.5 : -3.4;
      const speedMult = isStorm ? 1.32 : 1.0;
      const tiltX = isStorm ? 0.28 : 0.14;
      const count = this._rainCount;

      for (let i = 0; i < count; i++) {
        const idx = i * 6;
        const vy = vels[i] * speedMult;
        const len = lens[i] * (isStorm ? 1.25 : 1.0);
        let x = arr[idx] + windX * dt;
        let y = arr[idx + 1] - vy * dt;
        let z = arr[idx + 2];

        if (y < -0.5) {
          y = 14.5 + (i % 5) * 0.55;
          x = ((i * 73.13 + this.elapsed * 11) % 30) - 15;
          z = ((i * 37.71) % 56) - 28;
        } else if (x < -16) {
          x += 32;
        }

        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x - len * tiltX;
        arr[idx + 4] = y - len;
        arr[idx + 5] = z - len * 0.08;
      }
      attr.needsUpdate = true;
    }

    // 1b) Брызги дождя на мокром асфальте вокруг игрока
    if (this._rainSplashes && this._rainSplashes.visible && this._rainSplashData) {
      const dummy = this._rainSplashDummy;
      const list = this._rainSplashData;
      const speedScale = weather === 'storm' ? 1.35 : 1.0;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        s.age += dt * speedScale;
        if (s.age >= s.life) {
          s.age = 0;
          s.life = 0.2 + Math.random() * 0.18;
          s.x = (Math.random() - 0.5) * (BRIDGE_WIDTH - 0.8);
          s.zOffset = (Math.random() - 0.5) * 32 - 8;
        }
        const t = s.age / s.life;
        const scale = (0.35 + t * 1.45) * (1 - t * 0.55);
        dummy.position.set(s.x, 0.04, this.playerZ + s.zOffset);
        dummy.scale.set(scale, 1, scale);
        dummy.updateMatrix();
        this._rainSplashes.setMatrixAt(i, dummy.matrix);
      }
      this._rainSplashes.instanceMatrix.needsUpdate = true;
    }

    // 2) Вспышки молний в грозу (двойной драматичный пробой каждые 3.5–7.5 сек)
    if (weather === 'storm') {
      this._lightningTimer -= dt;
      if (this._lightningTimer <= 0) {
        this._lightningFlash = 1.0;
        this._lightningSecondPulse = 0.14;
        this._lightningTimer = 3.5 + Math.random() * 4.0;
      }
      if (this._lightningSecondPulse > 0) {
        this._lightningSecondPulse -= dt;
        if (this._lightningSecondPulse <= 0) {
          this._lightningFlash = Math.max(this._lightningFlash, 0.72);
        }
      }
      if (this._lightningFlash > 0) {
        this._lightningFlash = Math.max(0, this._lightningFlash - dt * 5.6);
        const f = this._lightningFlash;
        this.sunLight.intensity = this._baseSunIntensity + f * 3.4;
        this.ambientLight.intensity = this._baseAmbientIntensity + f * 1.45;
        this.sunLight.color.copy(this._baseSunColor).lerp(this._lightningColor, f * 0.85);
        this.ambientLight.color.copy(this._baseAmbientColor).lerp(this._lightningColor, f * 0.85);
      } else {
        this.sunLight.intensity = this._baseSunIntensity;
        this.ambientLight.intensity = this._baseAmbientIntensity;
        this.sunLight.color.copy(this._baseSunColor);
        this.ambientLight.color.copy(this._baseAmbientColor);
      }
    } else if (this._lightningFlash > 0) {
      this._lightningFlash = 0;
      this.sunLight.intensity = this._baseSunIntensity;
      this.ambientLight.intensity = this._baseAmbientIntensity;
      this.sunLight.color.copy(this._baseSunColor);
      this.ambientLight.color.copy(this._baseAmbientColor);
    }

    // 3) Точечные погодные частицы (снег, метель, песок, пепел/искры, споры, дымка тумана)
    if (!this.snowPoints || !this.snowPoints.visible) return;
    this.snowPoints.position.set(this.playerX * 0.25, 0, this.playerZ - 16);
    const attr = this.snowPoints.geometry.getAttribute('position');
    const arr = attr.array;
    const mode = this._weatherParticleMode;

    for (let i = 0; i < arr.length; i += 3) {
      if (mode === 'blizzard') {
        arr[i] += (-7.8 + Math.sin(this.elapsed * 2.2 + i) * 1.4) * dt;
        arr[i + 1] -= 6.4 * dt;
        if (arr[i] < -16) arr[i] += 32;
        if (arr[i + 1] < 0) arr[i + 1] = 15;
      } else if (mode === 'sand') {
        arr[i] += (-9.4 + Math.sin(this.elapsed * 2.5 + i) * 1.2) * dt;
        arr[i + 1] -= 1.35 * dt;
        if (arr[i] < -16) arr[i] += 32;
        if (arr[i + 1] < 0.2) arr[i + 1] = 12;
      } else if (mode === 'ember') {
        arr[i] += Math.sin(this.elapsed * 1.8 + i) * 1.15 * dt;
        arr[i + 1] += 2.8 * dt;
        if (arr[i + 1] > 15) arr[i + 1] = 0.3;
      } else if (mode === 'spore') {
        arr[i] += Math.sin(this.elapsed * 1.2 + i) * 0.85 * dt;
        arr[i + 1] += (0.85 + Math.cos(this.elapsed + i) * 0.45) * dt;
        if (arr[i + 1] > 14) arr[i + 1] = 0.4;
      } else if (mode === 'spark') {
        arr[i] += Math.sin(this.elapsed * 2.1 + i) * 0.75 * dt;
        arr[i + 1] -= 2.1 * dt;
        if (arr[i + 1] < 0) arr[i + 1] = 14.5;
      } else if (mode === 'fog') {
        arr[i] += (-1.4 + Math.sin(this.elapsed * 0.6 + i) * 0.4) * dt;
        arr[i + 1] += Math.cos(this.elapsed * 0.5 + i) * 0.2 * dt;
        if (arr[i] < -16) arr[i] += 32;
        if (arr[i + 1] < 0.4) arr[i + 1] = 8;
        if (arr[i + 1] > 12) arr[i + 1] = 1.2;
      } else {
        // snow
        arr[i] += Math.sin(this.elapsed * 1.4 + i) * 0.85 * dt;
        arr[i + 1] -= 3.6 * dt;
        if (arr[i + 1] < 0) arr[i + 1] = 14.5;
      }
    }
    attr.needsUpdate = true;
  }

  triggerExplosionLight(x, y, z, color = 0xff7a22, intensity = 14, duration = 0.35) {
    if (!this.explosionLights || this.explosionLights.length === 0) return;
    let slot = null;
    for (let i = 0; i < this.explosionLights.length; i++) {
      if (!this.explosionLights[i].active) {
        slot = this.explosionLights[i];
        break;
      }
    }
    if (!slot) {
      slot = this.explosionLights[this._explosionLightCursor % this.explosionLights.length];
      this._explosionLightCursor = (this._explosionLightCursor + 1) % this.explosionLights.length;
    }
    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(0.08, duration);
    slot.peakIntensity = intensity;
    slot.light.color.setHex(typeof color === 'number' ? color : 0xff7a22);
    slot.light.position.set(x, Math.max(0.8, y), z);
    slot.light.intensity = intensity;
  }

  _updateLighting(dt = 0) {
    this.sunLight.position.set(16, 28, this.playerZ + 16);
    this.sunLight.target.position.set(0, 0, this.playerZ - 12);
    this.sunLight.target.updateMatrixWorld();

    if (this.rimLight) {
      this.rimLight.position.set(-12, 18, this.playerZ - 24);
      this.rimLight.target.position.set(0, 1.0, this.playerZ);
      this.rimLight.target.updateMatrixWorld();
    }

    if (this.squadFollowLight && this.squadFollowLight.intensity > 0) {
      this.squadFollowLight.position.set(this.playerX * 0.45, 5.4, this.playerZ - 3.5);
    }

    if (this.explosionLights && dt > 0) {
      for (let i = 0; i < this.explosionLights.length; i++) {
        const slot = this.explosionLights[i];
        if (!slot.active) continue;
        slot.age += dt;
        if (slot.age >= slot.duration) {
          slot.active = false;
          slot.light.intensity = 0;
        } else {
          const remain = 1 - slot.age / slot.duration;
          slot.light.intensity = slot.peakIntensity * remain * remain;
        }
      }
    }
  }

  _updateCamera() {
    const shake = this.effects.getShakeOffset() || { x: 0, y: 0 };
    // Камера-диорама как на референсе: высокая крутая перспектива над мостом и ордой
    this.camera.position.set(
      this.playerX * 0.16 + (shake.x || 0),
      18.5 + (shake.y || 0),
      this.playerZ + 15.2
    );
    this.camera.lookAt(this.playerX * 0.12, 0.6, this.playerZ - 8.5);
    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
  }

  _emitHud(force = false) {
    const hudCb = this.callbacks.onHudUpdate || this.callbacks.onHud;
    if (!hudCb) return;
    const totalLen = Math.max(1, this.level?.length || 285);
    const progress = this.raidMode
      ? THREE.MathUtils.clamp(1 - this.raidTimeLeft / 45, 0, 1)
      : THREE.MathUtils.clamp(-this.playerZ / totalLen, 0, 1);
    const weapon = WEAPONS[this.weaponId] || WEAPONS.pistol;

    const weaponPowerMap = {
      pistol: 10,
      smg: 16,
      shotgun: 22,
      minigun: 32,
      laser: 48
    };
    const wPower = weaponPowerMap[weapon.id] || 10;
    const power = Math.round(
      this.squadCount * wPower * this._getTotalDamageMult() * this.stats.fireRateMult +
        (this.hasMoto ? 150 : 0) +
        (this.hasHeli ? 420 : 0)
    );

    hudCb({
      level: this.level?.id || 1,
      levelName: this.level?.name || '',
      squad: this.squadCount,
      squadCount: this.squadCount,
      coins: this.coinsEarned,
      progress,
      weaponId: weapon.id,
      weaponName: weapon.name,
      hasMoto: this.hasMoto,
      hasHeli: this.hasHeli,
      power,
      overdriveCharge: Math.round(this.overdriveCharge),
      overdriveActive: this.overdriveTimer > 0,
      combo: this.comboCount,
      bossHp: this.boss && this.boss.alive ? Math.ceil(this.boss.hp) : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      bossName: this.boss ? this.boss.name : '',
      raidMode: Boolean(this.raidMode),
      raidTimeLeft: this.raidMode ? Math.max(0, Number(this.raidTimeLeft.toFixed(1))) : 0,
      raidTotalDamage: this.raidMode ? Math.round(this.raidTotalDamage) : 0,
      droneCount: this.drones ? this.drones.getActiveCount() : 0,
      droneShieldReady: this.drones ? this.drones.hasShieldReady() : false,
      force
    });
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this._orientTimerId) {
      clearTimeout(this._orientTimerId);
      this._orientTimerId = null;
    }

    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointercancel', this._onPointerUp);
    this.canvas.removeEventListener('lostpointercapture', this._onPointerUp);
    this.canvas.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrientationChange);

    this._resetEntities();
    this.biomeDecor?.clear();
    this._enemyBoltGeo?.dispose();
    this._enemyBoltMat?.dispose();
    this._badgeTexture?.dispose();
    this.squadBadge?.material?.dispose();
    this._squadAuraDiscTex?.dispose();
    this._squadAuraRingTex?.dispose();
    this._squadAuraDisc?.geometry?.dispose();
    this._squadAuraDiscMat?.dispose();
    this._squadAuraOuterRing?.geometry?.dispose();
    this._squadAuraOuterMat?.dispose();
    this._squadAuraInnerRing?.geometry?.dispose();
    this._squadAuraInnerMat?.dispose();
    this.bulletsMesh?.geometry?.dispose();
    this.bulletMaterial?.dispose();
    this.enemyShadowInst?.geometry?.dispose();
    this.enemyShadowInst?.material?.dispose();
    if (this.enemySpriteInstMap) {
      for (const type of ENEMY_TYPES) {
        const inst = this.enemySpriteInstMap[type];
        inst?.geometry?.dispose();
        inst?.material?.dispose();
      }
    }
    if (this.oceanMesh) {
      this.scene.remove(this.oceanMesh);
      this.oceanMesh.geometry?.dispose();
      this.oceanMesh.material?.dispose();
      this.oceanMesh = null;
    }
    this.snowPoints?.geometry?.dispose();
    this.snowPoints?.material?.dispose();
    this._rainLines?.geometry?.dispose();
    this._rainLines?.material?.dispose();
    this._rainSplashes?.geometry?.dispose();
    this._rainSplashes?.material?.dispose();
    this.destruction?.dispose?.();
    this.skyDome?.geometry?.dispose();
    this.skyDome?.material?.dispose();
    this.gradePass?.dispose?.();
    this.bloomPass?.dispose?.();
    this.composer?.dispose?.();
    this._bridgeParapetMat?.dispose?.();
    this._bridgeCapMat?.dispose?.();
    this._envRT?.dispose?.();
    this._pmremGenerator?.dispose?.();
    this.renderer?.dispose();
  }
}
