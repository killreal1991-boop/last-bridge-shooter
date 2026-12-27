import * as THREE from 'three';
import { BRIDGE_WIDTH } from './config.js';
import { formatBigNumber } from './meta.js';
import {
  getContainerTextures,
  getRoadTextures,
  getBarrelTextures,
  getTireTextures,
  getSnowTextures,
  getGatePatternTexture,
  getBuildingWindowTexture
} from './textures.js';

// ============================================================================
// Кешированный загрузчик хай-рез 2.5D PNG-спрайтов
// ============================================================================

const SPRITE_PATHS = {
  soldier_blue: './sprites/soldier_blue.png',
  hero_pyro: './sprites/hero_pyro.png',
  hero_sniper: './sprites/hero_sniper.png',
  hero_frost: './sprites/hero_frost.png',
  hero_titan_mech: './sprites/hero_titan_mech.png',
  hero_valkyrie: './sprites/hero_valkyrie.png',
  hero_omega_zero: './sprites/hero_omega_zero.png',
  hero_leviathan_prime: './sprites/hero_leviathan_prime.png',
  enemy_red: './sprites/enemy_red.png',
  enemy_shield: './sprites/enemy_shield.png',
  enemy_runner: './sprites/enemy_runner.png',
  enemy_cyber: './sprites/enemy_cyber.png',
  enemy_desert: './sprites/enemy_desert.png',
  enemy_lava: './sprites/enemy_lava.png',
  boss_titan: './sprites/boss_titan.png',
  boss_ice: './sprites/boss_ice.png',
  boss_mech: './sprites/boss_mech.png',
  boss_general: './sprites/boss_general.png',
  boss_urban_juggernaut: './sprites/boss_urban_juggernaut.png',
  boss_sand_scorpion: './sprites/boss_sand_scorpion.png',
  boss_magma_overlord: './sprites/boss_magma_overlord.png',
  heli_blue: './sprites/heli_blue.png'
};

export const ENEMY_SPRITE_KEYS = {
  red: 'enemy_red',
  normal: 'enemy_red',
  shield: 'enemy_shield',
  runner: 'enemy_runner',
  cyber: 'enemy_cyber',
  desert: 'enemy_desert',
  lava: 'enemy_lava'
};

export function getEnemySpriteKey(enemyType = 'red') {
  if (typeof enemyType === 'string' && enemyType.startsWith('enemy_')) {
    return enemyType;
  }
  return ENEMY_SPRITE_KEYS[enemyType] || 'enemy_red';
}

const spriteLoader = new THREE.TextureLoader();
const spriteCache = new Map();

export function getSpriteTexture(key) {
  if (spriteCache.has(key)) {
    return spriteCache.get(key);
  }
  const path = SPRITE_PATHS[key] || `./sprites/${key}.png`;
  const tex = spriteLoader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  spriteCache.set(key, tex);
  return tex;
}

// ============================================================================
// Общие переиспользуемые геометрии и материалы (оптимизация под 60 FPS)
// ============================================================================

const GEO = {
  // ---- 2.5D юниты, босс и вертолёт ----
  soldierShadow: new THREE.CircleGeometry(0.62, 16),
  soldierRing: new THREE.RingGeometry(0.54, 0.68, 24),
  soldierSprite: new THREE.PlaneGeometry(1.85, 1.85),
  bossShadow: new THREE.CircleGeometry(2.3, 24),
  bossAuraRing: new THREE.RingGeometry(1.9, 2.55, 32),
  bossSprite: new THREE.PlaneGeometry(5.8, 5.8),
  heliSprite: new THREE.PlaneGeometry(4.0, 4.0),

  // ---- Солдат (вспомогательные детали для наград и техники) ----
  torsoCore: new THREE.CapsuleGeometry(0.29, 0.22, 8, 16),
  head: new THREE.SphereGeometry(0.225, 16, 14),
  sunglassBridge: new THREE.CapsuleGeometry(0.014, 0.08, 4, 6),
  capDome: new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  gunReceiver: new THREE.CapsuleGeometry(0.068, 0.34, 6, 12),
  gunBarrel: new THREE.CylinderGeometry(0.028, 0.034, 0.36, 10),

  // ---- Мост, океан и биомное окружение ----
  railPost: new THREE.CylinderGeometry(0.075, 0.09, 1.05, 10),
  railPostBase: new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10),
  railTruss: new THREE.CylinderGeometry(0.038, 0.038, 2.35, 8),
  pillarCyl: new THREE.CylinderGeometry(0.72, 0.86, 8.6, 14),
  pillarCollar: new THREE.CylinderGeometry(1.02, 1.08, 0.75, 14),
  foamRing: new THREE.RingGeometry(1.05, 2.25, 24),
  iceFloe: new THREE.CylinderGeometry(1.0, 1.08, 0.34, 7),
  icebergSpire: new THREE.ConeGeometry(1.0, 1.0, 6),
  pineTrunk: new THREE.CylinderGeometry(0.14, 0.22, 1.35, 6),
  pineCone: new THREE.ConeGeometry(1.0, 2.1, 7),
  cityBuilding: new THREE.BoxGeometry(1, 1, 1),
  cityRoofCap: new THREE.BoxGeometry(1.08, 0.42, 1.08),
  lampPole: new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8),
  lampArm: new THREE.BoxGeometry(1.25, 0.10, 0.12),
  lampHead: new THREE.BoxGeometry(0.46, 0.14, 0.24),
  mesaTier: new THREE.CylinderGeometry(0.72, 1.16, 1.0, 7),
  desertRock: new THREE.DodecahedronGeometry(1.0, 0),
  pylonMast: new THREE.CylinderGeometry(0.10, 0.34, 7.6, 6),
  pylonCrossbar: new THREE.BoxGeometry(2.4, 0.14, 0.16),
  basaltSpire: new THREE.ConeGeometry(1.0, 1.0, 6),
  magmaVent: new THREE.CylinderGeometry(0.42, 0.68, 0.62, 7),
  cyberPylon: new THREE.CylinderGeometry(0.18, 0.28, 4.6, 6),
  cyberPylonCore: new THREE.CylinderGeometry(0.24, 0.24, 1.9, 6),

  // ---- Ворота-барьеры ----
  gatePost: new THREE.CapsuleGeometry(0.16, 3.05, 8, 12),
  gateBase: new THREE.CylinderGeometry(0.28, 0.34, 0.28, 14),
  gateCollar: new THREE.TorusGeometry(0.19, 0.045, 8, 16),
  gateBeacon: new THREE.SphereGeometry(0.18, 12, 10),

  // ---- Препятствия ----
  containerBody: new THREE.BoxGeometry(4.1, 2.5, 4.8),
  containerCorner: new THREE.BoxGeometry(0.32, 0.32, 0.32),
  containerRib: new THREE.BoxGeometry(3.86, 0.09, 0.16),
  containerLockBar: new THREE.CylinderGeometry(0.042, 0.042, 2.28, 8),
  containerPost: new THREE.BoxGeometry(0.20, 2.48, 0.20),
  barrelBody: new THREE.CylinderGeometry(0.84, 0.84, 1.72, 24),
  barrelHoop: new THREE.TorusGeometry(0.855, 0.055, 10, 28),
  barrelCap: new THREE.CylinderGeometry(0.87, 0.87, 0.08, 24),
  tireTorus: new THREE.TorusGeometry(0.46, 0.21, 12, 22),
  tireHub: new THREE.CylinderGeometry(0.29, 0.29, 0.34, 16),
  tireRim: new THREE.TorusGeometry(0.28, 0.038, 8, 16),
  snowballMain: new THREE.IcosahedronGeometry(1.18, 3),
  snowballBump: new THREE.SphereGeometry(0.38, 12, 10),
  snowCrystal: new THREE.OctahedronGeometry(0.30, 0),

  // ---- Голографическая площадка наград ----
  holoPadOuter: new THREE.RingGeometry(0.82, 1.06, 36),
  holoPadMid: new THREE.RingGeometry(0.48, 0.66, 32),
  holoPadDisc: new THREE.CircleGeometry(0.84, 32),
  holoBeamOuter: new THREE.CylinderGeometry(0.58, 0.94, 2.1, 24, 1, true),
  holoBeamInner: new THREE.CylinderGeometry(0.26, 0.48, 2.2, 18, 1, true),
  crateCapsule: new THREE.CapsuleGeometry(0.28, 0.38, 8, 14),
  crateRing: new THREE.TorusGeometry(0.31, 0.048, 8, 18),

  // ---- Босс (скульптурный Титан, 0% коробок) ----
  bossPelvis: new THREE.SphereGeometry(0.76, 18, 14),
  bossBelt: new THREE.TorusGeometry(0.78, 0.13, 10, 24),
  bossThigh: new THREE.CapsuleGeometry(0.35, 0.56, 8, 14),
  bossKnee: new THREE.SphereGeometry(0.32, 14, 12),
  bossShin: new THREE.CapsuleGeometry(0.30, 0.50, 8, 14),
  bossBoot: new THREE.CapsuleGeometry(0.30, 0.42, 8, 12),
  bossTorso: new THREE.SphereGeometry(1.06, 20, 16),
  bossPec: new THREE.SphereGeometry(0.62, 16, 14),
  bossBackPack: new THREE.CapsuleGeometry(0.46, 0.56, 8, 14),
  bossEnergyCore: new THREE.SphereGeometry(0.30, 14, 12),
  bossEnergyRing: new THREE.TorusGeometry(0.36, 0.075, 10, 22),
  bossNeck: new THREE.CylinderGeometry(0.34, 0.44, 0.36, 14),
  bossHead: new THREE.SphereGeometry(0.48, 18, 16),
  bossHelmetCrest: new THREE.CapsuleGeometry(0.11, 0.44, 6, 10),
  bossJawGuard: new THREE.TorusGeometry(0.36, 0.11, 8, 18, Math.PI),
  bossVisor: new THREE.SphereGeometry(0.44, 16, 12, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.36, Math.PI * 0.24),
  bossShoulder: new THREE.SphereGeometry(0.64, 16, 14),
  bossShoulderRim: new THREE.TorusGeometry(0.60, 0.085, 8, 20),
  bossUpperArm: new THREE.CapsuleGeometry(0.34, 0.56, 8, 14),
  bossForearm: new THREE.CapsuleGeometry(0.36, 0.54, 8, 14),
  bossFist: new THREE.SphereGeometry(0.42, 14, 12),
  bossSpike: new THREE.ConeGeometry(0.18, 0.82, 8),
  bossCrystal: new THREE.OctahedronGeometry(0.42, 0)
};

// Единоразовая ориентация геометрий
GEO.soldierShadow.rotateX(-Math.PI / 2);
GEO.soldierRing.rotateX(-Math.PI / 2);
GEO.bossShadow.rotateX(-Math.PI / 2);
GEO.bossAuraRing.rotateX(-Math.PI / 2);
GEO.sunglassBridge.rotateZ(Math.PI / 2);
GEO.gunReceiver.rotateX(Math.PI / 2);
GEO.gunBarrel.rotateX(Math.PI / 2);
GEO.foamRing.rotateX(-Math.PI / 2);
GEO.gateCollar.rotateX(Math.PI / 2);
GEO.barrelHoop.rotateX(Math.PI / 2);
GEO.tireTorus.rotateX(Math.PI / 2);
GEO.tireRim.rotateX(Math.PI / 2);
GEO.holoPadOuter.rotateX(-Math.PI / 2);
GEO.holoPadMid.rotateX(-Math.PI / 2);
GEO.holoPadDisc.rotateX(-Math.PI / 2);
GEO.crateCapsule.rotateZ(Math.PI / 2);
GEO.crateRing.rotateY(Math.PI / 2);
GEO.bossBelt.rotateX(Math.PI / 2);
GEO.bossBoot.rotateX(Math.PI / 2);
GEO.bossHelmetCrest.rotateX(Math.PI / 2);
GEO.bossJawGuard.rotateX(Math.PI / 2);

const MAT = {
  // 2.5D контактные тени и кольца
  soldierShadow: new THREE.MeshBasicMaterial({
    color: 0x0b1220,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  }),
  playerFootRing: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false
  }),
  bossShadow: new THREE.MeshBasicMaterial({
    color: 0x0b1220,
    transparent: true,
    opacity: 0.50,
    depthWrite: false
  }),

  // Солдат-игрок («Синие Акулы»)
  skinPlayer: new THREE.MeshStandardMaterial({ color: 0xffc69b, roughness: 0.55, metalness: 0.04 }),
  skinEnemy: new THREE.MeshStandardMaterial({ color: 0xe2a88c, roughness: 0.62, metalness: 0.04 }),
  playerCap: new THREE.MeshStandardMaterial({ color: 0x1264d8, roughness: 0.34, metalness: 0.15 }),
  playerCapBrim: new THREE.MeshStandardMaterial({ color: 0x0b3a82, roughness: 0.32, metalness: 0.25 }),
  sunglasses: new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.88 }),
  bandolierLeather: new THREE.MeshStandardMaterial({ color: 0x9a5b25, roughness: 0.52, metalness: 0.12 }),
  goldBullet: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.88
  }),
  tacticalPants: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.64, metalness: 0.12 }),
  bootDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.18 }),
  packSlate: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56, metalness: 0.22 }),

  // Враг (красные штурмовики-налётчики)
  enemyHelmet: new THREE.MeshStandardMaterial({ color: 0xe11d2e, roughness: 0.28, metalness: 0.26 }),
  enemyVisor: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.10, metalness: 0.85 }),
  enemyArmorTrim: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.40, metalness: 0.28 }),
  enemySandArmor: new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.48, metalness: 0.16 }),

  // Оружие
  gunMetal: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.32, metalness: 0.75 }),
  gunTrim: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.26, metalness: 0.85 }),

  // Мост и океан
  concreteLight: new THREE.MeshStandardMaterial({ color: 0xb4c2d1, roughness: 0.80, metalness: 0.06 }),
  concreteMid: new THREE.MeshStandardMaterial({ color: 0x7c8ea3, roughness: 0.84, metalness: 0.08 }),
  steelRail: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.34, metalness: 0.74 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.72 }),
  foamMat: new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false
  }),
  iceFloeTop: new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    roughness: 0.42,
    metalness: 0.06,
    flatShading: true
  }),
  iceFloeSide: new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.30,
    metalness: 0.12,
    flatShading: true
  }),
  pineTrunk: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88, metalness: 0.04 }),
  pineFoliage: new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.78, metalness: 0.04, flatShading: true }),
  pineSnow: new THREE.MeshStandardMaterial({ color: 0xeff6ff, roughness: 0.52, metalness: 0.04, flatShading: true }),

  // Биом: Разрушенный мегаполис (city)
  cityConcrete: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86, metalness: 0.10 }),
  citySidewalk: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.06 }),
  cityRuin: new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.82, metalness: 0.16, flatShading: true }),
  lampGlow: new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.9,
    roughness: 0.15
  }),

  // Биом: Пустынный каньон (desert)
  desertParapet: new THREE.MeshStandardMaterial({ color: 0xb68b64, roughness: 0.88, metalness: 0.04 }),
  desertSandstone: new THREE.MeshStandardMaterial({ color: 0xc26d3a, roughness: 0.88, metalness: 0.04, flatShading: true }),
  desertTerracotta: new THREE.MeshStandardMaterial({ color: 0x9a4722, roughness: 0.86, metalness: 0.04, flatShading: true }),
  desertOchre: new THREE.MeshStandardMaterial({ color: 0xd99052, roughness: 0.84, metalness: 0.04, flatShading: true }),
  desertPylon: new THREE.MeshStandardMaterial({ color: 0x57453a, roughness: 0.68, metalness: 0.36 }),

  // Биом: Вулканический хребет (volcano)
  volcanoParapet: new THREE.MeshStandardMaterial({ color: 0x292123, roughness: 0.76, metalness: 0.28 }),
  volcanoBasalt: new THREE.MeshStandardMaterial({ color: 0x1c1416, roughness: 0.84, metalness: 0.18, flatShading: true }),
  volcanoHazardRail: new THREE.MeshStandardMaterial({ color: 0x3b2a26, roughness: 0.44, metalness: 0.68 }),
  magmaGlow: new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 2.1,
    roughness: 0.18
  }),

  // Биом: Кибер-Цитадель (cyber)
  cyberAlloy: new THREE.MeshStandardMaterial({ color: 0x131a30, roughness: 0.32, metalness: 0.78 }),
  cyberAlloyTrim: new THREE.MeshStandardMaterial({ color: 0x1e2948, roughness: 0.28, metalness: 0.82 }),
  cyberNeonCyan: new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.0,
    roughness: 0.14
  }),
  cyberNeonMagenta: new THREE.MeshStandardMaterial({
    color: 0xf5d0fe,
    emissive: 0xd946ef,
    emissiveIntensity: 1.9,
    roughness: 0.14
  }),

  // Контейнеры, бочки, шины, награды
  containerSteel: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.46, metalness: 0.42 }),
  containerCorner: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.38, metalness: 0.65 }),
  barrelMetal: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.34, metalness: 0.80 }),
  tireHub: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.30, metalness: 0.78 }),
  goldShiny: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.86
  }),
  holoCyanRing: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoCyanDisc: new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoBeamOuter: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoBeamInner: new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),

  // Вертолёт «СТРАЖ»
  heliHull: new THREE.MeshStandardMaterial({ color: 0x1d7cf2, roughness: 0.24, metalness: 0.56 }),
  heliSteel: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.30, metalness: 0.76 }),
  heliAccent: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.45 }),
  heliCanopy: new THREE.MeshStandardMaterial({ color: 0x0b1526, roughness: 0.06, metalness: 0.92 }),
  heliRotor: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.62 }),
  heliRotorTip: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 }),
  heliBlur: new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  }),

  // Мотоцикл и Биплан
  motoBlue: new THREE.MeshStandardMaterial({ color: 0x1d7cf2, roughness: 0.22, metalness: 0.64 }),
  motoChrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.92 }),
  motoAccent: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.1,
    roughness: 0.18,
    metalness: 0.42
  }),
  motoHeadlight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 1.7,
    roughness: 0.1
  }),
  motoExhaustGlow: new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    emissive: 0xf97316,
    emissiveIntensity: 1.35,
    roughness: 0.2
  }),
  motoTire: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.84, metalness: 0.08 }),

  biplaneYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.24 }),
  biplaneBlue: new THREE.MeshStandardMaterial({ color: 0x1d7cf2, roughness: 0.24, metalness: 0.42 }),
  biplaneWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.12 }),
  propBlade: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.30, metalness: 0.65 }),
  propBlurDisc: new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false
  }),
  navRed: new THREE.MeshStandardMaterial({
    color: 0xff5252,
    emissive: 0xff1744,
    emissiveIntensity: 1.65,
    roughness: 0.15
  }),
  navGreen: new THREE.MeshStandardMaterial({
    color: 0x69f0ae,
    emissive: 0x00e676,
    emissiveIntensity: 1.65,
    roughness: 0.15
  }),

  // Босс (Бронированный Титан / Ледяной Титан)
  bossSteel: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.78 }),
  bossSteelDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.72 }),
  bossRedPants: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.56, metalness: 0.14 }),
  bossOrangeGlow: new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xff6d00,
    emissiveIntensity: 1.85,
    roughness: 0.14
  }),
  bossRedVisor: new THREE.MeshStandardMaterial({
    color: 0xff5252,
    emissive: 0xff1744,
    emissiveIntensity: 1.9,
    roughness: 0.12
  }),
  bossFrostArmor: new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.26, metalness: 0.38 }),
  bossFrostPants: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.22 }),
  bossCyanGlow: new THREE.MeshStandardMaterial({
    color: 0xe0f7ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.9,
    roughness: 0.12
  }),
  iceCrystal: new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.22,
    flatShading: true
  })
};

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

let cachedCityBuildingMat = null;
let cachedCyberTowerMat = null;

function getSharedCityBuildingMat() {
  if (!cachedCityBuildingMat) {
    const tex = getBuildingWindowTexture('city');
    cachedCityBuildingMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: tex,
      emissive: 0xf59e0b,
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.62,
      metalness: 0.24
    });
  }
  return cachedCityBuildingMat;
}

function getSharedCyberTowerMat() {
  if (!cachedCyberTowerMat) {
    const tex = getBuildingWindowTexture('cyber');
    cachedCyberTowerMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: tex,
      emissive: 0x38bdf8,
      emissiveMap: tex,
      emissiveIntensity: 0.65,
      roughness: 0.32,
      metalness: 0.66
    });
  }
  return cachedCyberTowerMat;
}

// ============================================================================
// 1. Сегмент моста (6 биомов: highway, city, desert, winter, volcano, cyber)
// ============================================================================

export function createBridgeSegment(theme, length = 30) {
  const group = new THREE.Group();
  const halfW = BRIDGE_WIDTH / 2;
  const themeId = theme?.id || (theme?.isWinter ? 'winter' : 'highway');
  const isWinter = Boolean(theme?.isWinter || themeId === 'winter');
  const extraDisposables = [];

  // Текстура дорожного полотна под конкретный биом
  const roadTexSet = getRoadTextures(theme);
  const repeatV = Math.max(1, Math.round(length / 10));

  const roadMap = roadTexSet.map.clone();
  roadMap.repeat.set(1, repeatV);
  roadMap.needsUpdate = true;

  const roadBump = roadTexSet.bumpMap.clone();
  roadBump.repeat.set(1, repeatV);
  roadBump.needsUpdate = true;

  const roadRough = roadTexSet.roughnessMap.clone();
  roadRough.repeat.set(1, repeatV);
  roadRough.needsUpdate = true;

  const roadMatConfig = {
    color: 0xb8c5d4,
    map: roadMap,
    bumpMap: roadBump,
    bumpScale: 0.06,
    roughnessMap: roadRough,
    roughness: 0.88,
    metalness: 0.05
  };

  if (isWinter) {
    roadMatConfig.color = 0xdbe6f2;
  } else if (themeId === 'city') {
    roadMatConfig.color = 0x9ca8b8;
    roadMatConfig.roughness = 0.86;
  } else if (themeId === 'desert') {
    roadMatConfig.color = 0xdfbfa0;
    roadMatConfig.roughness = 0.92;
  } else if (themeId === 'volcano') {
    roadMatConfig.color = 0xb8a29e;
    roadMatConfig.emissive = 0x3b1206;
    roadMatConfig.emissiveIntensity = 0.25;
    roadMatConfig.roughness = 0.82;
    roadMatConfig.metalness = 0.14;
  } else if (themeId === 'cyber') {
    roadMatConfig.color = 0xc7d2fe;
    roadMatConfig.emissive = 0x0c4a6e;
    roadMatConfig.emissiveIntensity = 0.32;
    roadMatConfig.roughness = 0.42;
    roadMatConfig.metalness = 0.56;
  }

  const roadMat = new THREE.MeshStandardMaterial(roadMatConfig);

  let parapetMat = MAT.concreteMid;
  let parapetCapMat = MAT.concreteLight;
  let railMat = MAT.steelRail;
  let trussMat = MAT.steelDark;

  if (isWinter) {
    parapetMat = MAT.concreteLight;
    parapetCapMat = MAT.pineSnow;
  } else if (themeId === 'city') {
    parapetMat = MAT.cityConcrete;
    parapetCapMat = MAT.citySidewalk;
  } else if (themeId === 'desert') {
    parapetMat = MAT.desertParapet;
    parapetCapMat = MAT.desertOchre;
    railMat = MAT.desertPylon;
    trussMat = MAT.desertPylon;
  } else if (themeId === 'volcano') {
    parapetMat = MAT.volcanoParapet;
    parapetCapMat = MAT.volcanoHazardRail;
    railMat = MAT.volcanoHazardRail;
    trussMat = MAT.volcanoBasalt;
  } else if (themeId === 'cyber') {
    parapetMat = MAT.cyberAlloy;
    parapetCapMat = MAT.cyberAlloyTrim;
    railMat = MAT.cyberAlloyTrim;
    trussMat = MAT.cyberAlloy;
  }

  // Палуба дороги (верх строго на y = 0)
  const deckGeo = new THREE.BoxGeometry(BRIDGE_WIDTH, 0.56, length);
  const deck = new THREE.Mesh(deckGeo, roadMat);
  deck.position.set(0, -0.28, 0);
  deck.receiveShadow = true;
  group.add(deck);

  // Массивные парапеты, боковые стенки моста, верхние трубы ограждений и фермы
  const parapetBaseGeo = new THREE.BoxGeometry(0.76, 0.56, length);
  const parapetCapGeo = new THREE.BoxGeometry(0.84, 0.14, length);
  const sideWallGeo = new THREE.BoxGeometry(0.78, 5.4, length);
  const sideBeamGeo = new THREE.BoxGeometry(0.24, 0.42, length);
  const railPipeGeo = new THREE.CylinderGeometry(0.055, 0.055, length, 10);
  railPipeGeo.rotateX(Math.PI / 2);

  // Дополнительные продольные элементы для city (тротуары) и cyber / volcano (светящиеся полосы)
  let sidewalkGeo = null;
  let neonStripGeo = null;
  if (themeId === 'city') {
    sidewalkGeo = new THREE.BoxGeometry(1.35, 0.24, length);
    extraDisposables.push(sidewalkGeo);
  } else if (themeId === 'cyber' || themeId === 'volcano') {
    neonStripGeo = new THREE.BoxGeometry(0.12, 0.12, length);
    extraDisposables.push(neonStripGeo);
  }

  for (const side of [-1, 1]) {
    const px = side * (halfW + 0.38);

    const parapet = new THREE.Mesh(parapetBaseGeo, parapetMat);
    parapet.position.set(px, 0.24, 0);
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    group.add(parapet);

    const sideWall = new THREE.Mesh(sideWallGeo, parapetMat);
    sideWall.position.set(px, -2.74, 0);
    sideWall.receiveShadow = true;
    group.add(sideWall);

    const cap = new THREE.Mesh(parapetCapGeo, parapetCapMat);
    cap.position.set(px, 0.56, 0);
    cap.receiveShadow = true;
    group.add(cap);

    const sideBeam = new THREE.Mesh(sideBeamGeo, trussMat);
    sideBeam.position.set(side * (halfW + 0.66), -0.46, 0);
    group.add(sideBeam);

    const upperPipe = new THREE.Mesh(railPipeGeo, railMat);
    upperPipe.position.set(px, 1.48, 0);
    group.add(upperPipe);

    const midPipe = new THREE.Mesh(railPipeGeo, railMat);
    midPipe.position.set(px, 1.04, 0);
    group.add(midPipe);

    if (sidewalkGeo) {
      const sw = new THREE.Mesh(sidewalkGeo, MAT.citySidewalk);
      sw.position.set(side * (halfW + 1.38), 0.10, 0);
      sw.receiveShadow = true;
      group.add(sw);
    }

    if (neonStripGeo) {
      const stripMat =
        themeId === 'cyber'
          ? side < 0
            ? MAT.cyberNeonCyan
            : MAT.cyberNeonMagenta
          : MAT.magmaGlow;
      const strip = new THREE.Mesh(neonStripGeo, stripMat);
      strip.position.set(side * (halfW + 0.02), 0.54, 0);
      group.add(strip);
    }
  }

  // Частые стальные столбики и диагональные фермы-раскосы вдоль парапета
  const postStep = 2.5;
  let postIdx = 0;
  for (let z = -length / 2 + 1.25; z <= length / 2 - 0.5; z += postStep) {
    for (const side of [-1, 1]) {
      const px = side * (halfW + 0.38);

      const postBase = new THREE.Mesh(GEO.railPostBase, trussMat);
      postBase.position.set(px, 0.66, z);
      group.add(postBase);

      const post = new THREE.Mesh(GEO.railPost, railMat);
      post.position.set(px, 1.14, z);
      post.castShadow = true;
      group.add(post);

      if (z + postStep <= length / 2) {
        const truss = new THREE.Mesh(GEO.railTruss, trussMat);
        truss.position.set(px, 1.06, z + postStep * 0.5);
        truss.rotation.x = postIdx % 2 === 0 ? 1.20 : -1.20;
        group.add(truss);
      }
    }
    postIdx++;
  }

  // Бетонные поперечные балки и цилиндрические контрфорсы-опоры
  const crossBeamGeo = new THREE.BoxGeometry(BRIDGE_WIDTH + 1.4, 0.72, 1.15);
  for (let z = -length / 2 + 7.5; z <= length / 2 - 2.0; z += 15.0) {
    const crossBeam = new THREE.Mesh(crossBeamGeo, parapetMat);
    crossBeam.position.set(0, -0.84, z);
    group.add(crossBeam);

    for (const side of [-1, 1]) {
      const px = side * (halfW + 0.52);

      const pillar = new THREE.Mesh(GEO.pillarCyl, parapetMat);
      pillar.position.set(px, -3.2, z);
      group.add(pillar);

      const collar = new THREE.Mesh(GEO.pillarCollar, trussMat);
      collar.position.set(px, -1.58, z);
      group.add(collar);
    }
  }

  // ---- Биомные 3D-декорации по обе стороны моста (low-poly, shared GEO/MAT) ----
  if (isWinter) {
    // Плоские льдины, айсберги и заснеженные ели по бокам арктической трассы
    const floeCount = Math.max(6, Math.round(length / 4.2));
    for (let i = 0; i < floeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const seed = (i * 19 + 7) % 13;
      const dist = halfW + 7.5 + seed * 3.2;
      const fz = -length / 2 + ((i + 0.5) / floeCount) * length;
      const rx = 2.2 + (seed % 4) * 1.15;
      const rz = 1.9 + ((seed * 3) % 4) * 1.05;

      const floe = new THREE.Group();
      const base = new THREE.Mesh(GEO.iceFloe, MAT.iceFloeSide);
      base.scale.set(rx, 1.0, rz);
      floe.add(base);

      const top = new THREE.Mesh(GEO.iceFloe, MAT.iceFloeTop);
      top.scale.set(rx * 0.90, 0.55, rz * 0.90);
      top.position.y = 0.16;
      floe.add(top);

      if (i % 3 === 0) {
        // Остроконечный айсберг
        const bergH = 3.2 + (seed % 5) * 1.1;
        const berg = new THREE.Mesh(GEO.icebergSpire, MAT.iceFloeSide);
        berg.scale.set(rx * 0.55, bergH, rz * 0.55);
        berg.position.set(0, bergH * 0.5 + 0.12, 0);
        floe.add(berg);
      } else if (i % 3 === 1) {
        // Стилизованная заснеженная ель
        const trunk = new THREE.Mesh(GEO.pineTrunk, MAT.pineTrunk);
        trunk.position.y = 0.75;
        floe.add(trunk);

        const lowerCone = new THREE.Mesh(GEO.pineCone, MAT.pineFoliage);
        lowerCone.scale.set(1.15, 1.1, 1.15);
        lowerCone.position.y = 2.05;
        floe.add(lowerCone);

        const upperCone = new THREE.Mesh(GEO.pineCone, MAT.pineSnow);
        upperCone.scale.set(0.82, 0.95, 0.82);
        upperCone.position.y = 3.05;
        floe.add(upperCone);
      }

      floe.position.set(side * dist, -1.52, fz);
      floe.rotation.y = seed * 0.65;
      group.add(floe);
    }
  } else if (themeId === 'city') {
    // Городские фонари вдоль обеих сторон моста
    for (let z = -length / 2 + 5; z <= length / 2 - 4; z += 10) {
      for (const side of [-1, 1]) {
        const lamp = new THREE.Group();
        lamp.position.set(side * (halfW + 0.95), 0.22, z);

        const pole = new THREE.Mesh(GEO.lampPole, MAT.steelDark);
        pole.position.y = 2.2;
        lamp.add(pole);

        const arm = new THREE.Mesh(GEO.lampArm, MAT.steelDark);
        arm.position.set(-side * 0.52, 4.32, 0);
        lamp.add(arm);

        const head = new THREE.Mesh(GEO.lampHead, MAT.lampGlow);
        head.position.set(-side * 0.96, 4.22, 0);
        lamp.add(head);

        group.add(lamp);
      }
    }

    // Небоскрёбы со светящимися окнами и руинированные башни по обе стороны проспекта
    const cityMat = getSharedCityBuildingMat();
    const buildingSlots = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < buildingSlots; i++) {
      const bz = -length / 2 + ((i + 0.5) / buildingSlots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 17 + (side > 0 ? 5 : 11)) % 19;
        const bw = 4.6 + (seed % 4) * 1.4;
        const bd = 4.8 + ((seed * 3) % 3) * 1.3;
        const bh = 11 + (seed % 7) * 3.2;
        const dist = halfW + 6.8 + (seed % 3) * 3.8 + bw * 0.5;
        const isRuined = seed % 5 === 0;

        const bldg = new THREE.Mesh(GEO.cityBuilding, isRuined ? MAT.cityRuin : cityMat);
        bldg.scale.set(bw, bh, bd);
        bldg.position.set(side * dist, bh * 0.5 - 3.6, bz + ((seed % 3) - 1) * 1.2);
        if (isRuined) {
          bldg.rotation.z = side * 0.05;
        }
        group.add(bldg);

        if (!isRuined) {
          const roof = new THREE.Mesh(GEO.cityRoofCap, MAT.cityConcrete);
          roof.scale.set(bw, 1.0, bd);
          roof.position.set(bldg.position.x, bh - 3.55, bldg.position.z);
          group.add(roof);
        }
      }
    }
  } else if (themeId === 'desert') {
    // Пустынные радиовышки / ЛЭП вдоль шоссе
    for (let z = -length / 2 + 7.5; z <= length / 2 - 5; z += 15) {
      for (const side of [-1, 1]) {
        const pylon = new THREE.Group();
        pylon.position.set(side * (halfW + 3.2), -0.8, z);

        const mast = new THREE.Mesh(GEO.pylonMast, MAT.desertPylon);
        mast.position.y = 3.8;
        pylon.add(mast);

        const barTop = new THREE.Mesh(GEO.pylonCrossbar, MAT.desertPylon);
        barTop.position.y = 6.7;
        pylon.add(barTop);

        const barMid = new THREE.Mesh(GEO.pylonCrossbar, MAT.desertPylon);
        barMid.scale.set(0.75, 1, 1);
        barMid.position.y = 5.4;
        pylon.add(barMid);

        group.add(pylon);
      }
    }

    // Слоистые терракотовые скалы-месы каньона и валуны по обе стороны
    const mesaCount = Math.max(4, Math.round(length / 7.2));
    for (let i = 0; i < mesaCount; i++) {
      const mz = -length / 2 + ((i + 0.5) / mesaCount) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 23 + (side > 0 ? 3 : 9)) % 17;
        const dist = halfW + 10.5 + (seed % 5) * 3.6;
        const baseR = 4.2 + (seed % 4) * 1.4;
        const h1 = 4.8 + (seed % 5) * 1.6;
        const h2 = 2.6 + (seed % 3) * 1.2;

        const mesa = new THREE.Group();
        mesa.position.set(side * dist, -2.2, mz);
        mesa.rotation.y = seed * 0.7;

        const tier1 = new THREE.Mesh(GEO.mesaTier, MAT.desertTerracotta);
        tier1.scale.set(baseR, h1, baseR * 0.88);
        tier1.position.y = h1 * 0.5;
        mesa.add(tier1);

        const tier2 = new THREE.Mesh(GEO.mesaTier, MAT.desertSandstone);
        tier2.scale.set(baseR * 0.68, h2, baseR * 0.62);
        tier2.position.set(0.3, h1 + h2 * 0.46, -0.2);
        mesa.add(tier2);

        const capRock = new THREE.Mesh(GEO.mesaTier, MAT.desertOchre);
        capRock.scale.set(baseR * 0.42, 1.35, baseR * 0.38);
        capRock.position.set(-0.2, h1 + h2 + 0.55, 0.15);
        mesa.add(capRock);

        group.add(mesa);

        // Придорожные пустынные валуны ближе к мосту
        const rock = new THREE.Mesh(GEO.desertRock, MAT.desertSandstone);
        const rs = 1.1 + (seed % 3) * 0.65;
        rock.scale.set(rs * 1.2, rs * 0.78, rs);
        rock.position.set(side * (halfW + 4.8 + (seed % 3) * 1.6), -1.4, mz + 2.4 * side);
        rock.rotation.set(seed * 0.4, seed * 0.9, 0);
        group.add(rock);
      }
    }
  } else if (themeId === 'volcano') {
    // Острые чёрные базальтовые шпили и светящиеся магматические жерла по бокам
    const spireCount = Math.max(5, Math.round(length / 6.0));
    for (let i = 0; i < spireCount; i++) {
      const sz = -length / 2 + ((i + 0.5) / spireCount) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 29 + (side > 0 ? 4 : 13)) % 19;
        const dist = halfW + 6.5 + (seed % 5) * 3.4;
        const r = 2.4 + (seed % 4) * 1.05;
        const h = 7.5 + (seed % 6) * 2.4;

        const cluster = new THREE.Group();
        cluster.position.set(side * dist, -2.0, sz);

        const mainSpire = new THREE.Mesh(GEO.basaltSpire, MAT.volcanoBasalt);
        mainSpire.scale.set(r, h, r * 0.92);
        mainSpire.position.y = h * 0.46;
        mainSpire.rotation.set(0.08 * side, seed * 0.55, -0.10 * side);
        cluster.add(mainSpire);

        const subSpire = new THREE.Mesh(GEO.basaltSpire, MAT.volcanoParapet);
        subSpire.scale.set(r * 0.58, h * 0.56, r * 0.55);
        subSpire.position.set(-side * r * 0.55, h * 0.25, 0.8);
        subSpire.rotation.z = side * 0.16;
        cluster.add(subSpire);

        // Светящееся оранжевое магматическое жерло у основания скалы
        if (seed % 2 === 0) {
          const vent = new THREE.Mesh(GEO.magmaVent, MAT.magmaGlow);
          vent.scale.set(1.2 + (seed % 3) * 0.4, 1.0, 1.2 + (seed % 3) * 0.4);
          vent.position.set(-side * r * 0.72, 0.55, -0.4);
          cluster.add(vent);
        }

        group.add(cluster);
      }
    }
  } else if (themeId === 'cyber') {
    // Светящиеся энергопилоны вдоль перил кибер-моста
    for (let z = -length / 2 + 5; z <= length / 2 - 4; z += 10) {
      for (const side of [-1, 1]) {
        const pylon = new THREE.Group();
        pylon.position.set(side * (halfW + 1.15), 0.1, z);

        const body = new THREE.Mesh(GEO.cyberPylon, MAT.cyberAlloyTrim);
        body.position.y = 2.3;
        pylon.add(body);

        const core = new THREE.Mesh(
          GEO.cyberPylonCore,
          side < 0 ? MAT.cyberNeonCyan : MAT.cyberNeonMagenta
        );
        core.position.y = 3.1;
        pylon.add(core);

        group.add(pylon);
      }
    }

    // Тёмные кибер-башни с неоновыми окнами по обе стороны цифровой бездны
    const cyberTowerMat = getSharedCyberTowerMat();
    const towerCount = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < towerCount; i++) {
      const tz = -length / 2 + ((i + 0.5) / towerCount) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 31 + (side > 0 ? 7 : 13)) % 17;
        const tw = 4.2 + (seed % 3) * 1.6;
        const td = 4.4 + ((seed * 2) % 3) * 1.4;
        const th = 14 + (seed % 6) * 3.8;
        const dist = halfW + 8.5 + (seed % 4) * 3.8 + tw * 0.5;

        const tower = new THREE.Mesh(GEO.cityBuilding, cyberTowerMat);
        tower.scale.set(tw, th, td);
        tower.position.set(side * dist, th * 0.5 - 4.2, tz);
        group.add(tower);

        // Неоновый венец на крыше кибер-башни
        const crown = new THREE.Mesh(
          GEO.cityRoofCap,
          (i + (side > 0 ? 1 : 0)) % 2 === 0 ? MAT.cyberNeonCyan : MAT.cyberNeonMagenta
        );
        crown.scale.set(tw * 0.96, 0.9, td * 0.96);
        crown.position.set(tower.position.x, th - 4.1, tz);
        group.add(crown);
      }
    }
  }

  group.userData = {
    length,
    dispose() {
      deckGeo.dispose();
      parapetBaseGeo.dispose();
      parapetCapGeo.dispose();
      sideWallGeo.dispose();
      sideBeamGeo.dispose();
      railPipeGeo.dispose();
      crossBeamGeo.dispose();
      for (const item of extraDisposables) {
        item?.dispose?.();
      }
      roadMap.dispose();
      roadBump.dispose();
      roadRough.dispose();
      roadMat.dispose();
    }
  };
  return group;
}

// ============================================================================
// 2. Сочный 2.5D-юнит (Игрок «Синие Акулы» / Враги по типу биома)
// ============================================================================

export function createSoldierMesh(isPlayer = true, enemyType = 'red') {
  const group = new THREE.Group();

  // Контактная мягкая тень на полу
  const shadow = new THREE.Mesh(GEO.soldierShadow, MAT.soldierShadow);
  shadow.position.y = 0.02;
  group.add(shadow);

  // Яркое светящееся кольцо под ногами игрока (персональный материал для окраски по классу микс-отряда)
  let ringMesh = null;
  let ringMat = null;
  if (isPlayer) {
    ringMat = MAT.playerFootRing.clone();
    ringMesh = new THREE.Mesh(GEO.soldierRing, ringMat);
    ringMesh.position.y = 0.03;
    group.add(ringMesh);
  }

  // Основной хай-рез 2.5D-спрайт (персональный материал для hit-flash/tint/клонов классов)
  const defaultSpriteKey = isPlayer ? 'soldier_blue' : getEnemySpriteKey(enemyType);
  const spriteMat = new THREE.MeshBasicMaterial({
    map: getSpriteTexture(defaultSpriteKey),
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide
  });

  const spriteMesh = new THREE.Mesh(GEO.soldierSprite, spriteMat);
  spriteMesh.position.y = 0.88;
  spriteMesh.rotation.x = -0.56;
  group.add(spriteMesh);

  group.userData = {
    is25D: true,
    spriteMesh,
    bodyMat: spriteMat,
    ringMesh,
    ringMat,
    spriteKey: defaultSpriteKey,
    defaultSpriteKey,
    baseY: 0.88
  };
  return group;
}

const HERO_COMMANDER_RING_COLORS = {
  vector: 0x38bdf8,
  pyro: 0xf97316,
  sniper: 0xa855f7,
  frost: 0x22d3ee,
  titan_mech: 0xf59e0b,
  valkyrie: 0xeab308,
  omega_zero: 0xf43f5e,
  leviathan_prime: 0xec4899
};

export function createHeroLeaderMesh(
  spriteKey = 'soldier_blue',
  heroId = 'vector',
  rarityIndex = 0,
  auraColor = null
) {
  const group = new THREE.Group();
  const safeRarity = Math.max(0, Number(rarityIndex) || 0);
  const rarityScaleMult = safeRarity >= 4 ? 1.22 : safeRarity >= 3 ? 1.12 : 1.0;
  const scale = Number((1.28 * rarityScaleMult).toFixed(3));

  const fallbackHex =
    safeRarity >= 4
      ? 0xf43f5e
      : safeRarity >= 3
        ? 0xf59e0b
        : HERO_COMMANDER_RING_COLORS[heroId] ?? HERO_COMMANDER_RING_COLORS.vector;
  const ringColor = auraColor != null ? new THREE.Color(auraColor) : new THREE.Color(fallbackHex);

  // Мягкая контактная тень под командиром
  const shadow = new THREE.Mesh(GEO.soldierShadow, MAT.soldierShadow);
  shadow.position.y = 0.02;
  shadow.scale.setScalar(scale);
  group.add(shadow);

  // Светящееся командирское кольцо под ногами, окрашенное под героя / редкость
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: safeRarity >= 3 ? 0.98 : 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const ringBaseScale = scale * (safeRarity >= 3 ? 1.12 : 1.08);
  const ring = new THREE.Mesh(GEO.soldierRing, ringMat);
  ring.position.y = 0.035;
  ring.scale.setScalar(ringBaseScale);
  group.add(ring);

  // Двойное мифическое кольцо (внутреннее фиолетовое #a855f7) для Мифических героев (rarity >= 4)
  let innerRing = null;
  let innerRingMat = null;
  let innerRingBaseScale = 0;
  if (safeRarity >= 4) {
    innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    innerRingBaseScale = scale * 0.78;
    innerRing = new THREE.Mesh(GEO.soldierRing, innerRingMat);
    innerRing.position.y = 0.044;
    innerRing.scale.setScalar(innerRingBaseScale);
    group.add(innerRing);
  }

  // Увеличенный хай-рез 2.5D-спрайт командира со спины (крупнее для Легендарных и Мифических)
  const resolvedKey = spriteKey || 'soldier_blue';
  const spriteMat = new THREE.MeshBasicMaterial({
    map: getSpriteTexture(resolvedKey),
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide
  });

  const baseY = Number((0.88 * scale).toFixed(3));
  const spriteMesh = new THREE.Mesh(GEO.soldierSprite, spriteMat);
  spriteMesh.scale.setScalar(scale);
  spriteMesh.position.y = baseY;
  spriteMesh.rotation.x = -0.56;
  group.add(spriteMesh);

  group.userData = {
    is25D: true,
    isHeroLeader: true,
    heroId: heroId || 'vector',
    rarity: safeRarity,
    auraColor: auraColor || null,
    spriteKey: resolvedKey,
    spriteMesh,
    bodyMat: spriteMat,
    auraRing: ring,
    auraRingMat: ringMat,
    auraRingBaseScale: ringBaseScale,
    innerAuraRing: innerRing,
    innerAuraRingMat: innerRingMat,
    innerAuraRingBaseScale: innerRingBaseScale,
    baseY
  };
  return group;
}

// ============================================================================
// 3. Глянцевые широкие ворота-барьеры (каскад +1, +16, ×2, -10)
// ============================================================================

function isPositiveGate(gateData) {
  return gateData.op === 'mul' || gateData.value >= 0;
}

function formatGateText(gateData) {
  if (gateData.op === 'mul') {
    return `×${gateData.value}`;
  }
  const v = Math.round(gateData.value);
  return v >= 0 ? `+${v}` : `${v}`;
}

function drawGateCanvas(ctx, canvas, gateData) {
  const positive = isPositiveGate(gateData);
  const text = formatGateText(gateData);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Чистая глянцевая градиентная подложка + белая верхняя кромка
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (positive) {
    grad.addColorStop(0.0, 'rgba(92, 206, 255, 0.35)');
    grad.addColorStop(0.5, 'rgba(29, 161, 255, 0.14)');
    grad.addColorStop(1.0, 'rgba(12, 102, 228, 0.25)');
  } else {
    grad.addColorStop(0.0, 'rgba(255, 118, 138, 0.35)');
    grad.addColorStop(0.5, 'rgba(255, 46, 76, 0.14)');
    grad.addColorStop(1.0, 'rgba(190, 18, 60, 0.25)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Яркая белая верхняя рамка-блик
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(10, 6, canvas.width - 20, 12);

  // ОГРОМНЫЙ сверхчитаемый белый жирный шрифт с толстой чёрной обводкой
  ctx.save();
  ctx.font = '900 168px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#090d16';
  ctx.strokeText(text, canvas.width / 2, canvas.height * 0.56);

  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, canvas.width / 2, canvas.height * 0.56);
  ctx.restore();
}

export function createGateMesh(gateData) {
  const group = new THREE.Group();
  const panelWidth = BRIDGE_WIDTH / 2 - 0.28;
  const panelHeight = 3.20;

  const positive = isPositiveGate(gateData);
  const colorHex = positive ? 0x1da1ff : 0xff2e4c;

  const gatePatternTex = getGatePatternTexture();

  const panelMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    map: gatePatternTex,
    emissive: colorHex,
    emissiveMap: gatePatternTex,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 0.65,
    roughness: 0.20,
    metalness: 0.35
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: colorHex,
    emissiveIntensity: 1.5,
    roughness: 0.14,
    metalness: 0.1
  });

  // Боковые округлые металлические направляющие
  const halfPanelW = panelWidth / 2;
  for (const side of [-1, 1]) {
    const postX = side * (halfPanelW + 0.14);

    const post = new THREE.Mesh(GEO.gatePost, MAT.steelRail);
    post.position.set(postX, panelHeight / 2 + 0.04, 0);
    post.castShadow = true;
    group.add(post);

    const base = new THREE.Mesh(GEO.gateBase, MAT.steelDark);
    base.position.set(postX, 0.14, 0);
    group.add(base);

    const collarMid = new THREE.Mesh(GEO.gateCollar, borderMat);
    collarMid.position.set(postX, panelHeight * 0.52, 0);
    group.add(collarMid);

    const collarTop = new THREE.Mesh(GEO.gateCollar, borderMat);
    collarTop.position.set(postX, panelHeight + 0.02, 0);
    group.add(collarTop);

    const beacon = new THREE.Mesh(GEO.gateBeacon, beaconMat);
    beacon.position.set(postX, panelHeight + 0.26, 0);
    group.add(beacon);
  }

  // Глянцевая верхняя белая/цветная балка рамки
  const topFrameGeo = new THREE.CapsuleGeometry(0.11, panelWidth + 0.16, 8, 12);
  topFrameGeo.rotateZ(Math.PI / 2);
  const topFrame = new THREE.Mesh(topFrameGeo, borderMat);
  topFrame.position.set(0, panelHeight + 0.06, 0);
  group.add(topFrame);

  // Яркая глянцевая панель барьера
  const panelGeo = new THREE.PlaneGeometry(panelWidth, panelHeight);
  const panel = new THREE.Mesh(panelGeo, panelMat);
  panel.position.set(0, panelHeight / 2, 0);
  group.add(panel);

  // Сверхчитаемая 512x256 CanvasTexture с гигантским числом
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 256;
  const labelCtx = labelCanvas.getContext('2d');
  drawGateCanvas(labelCtx, labelCanvas, gateData);

  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;

  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTexture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const labelGeo = new THREE.PlaneGeometry(panelWidth * 0.96, panelHeight * 0.78);
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.set(0, panelHeight * 0.54, 0.10);
  group.add(labelMesh);

  group.userData = {
    panelMat,
    labelCanvas,
    labelCtx,
    labelTexture,
    borderMat,
    beaconMat,
    dispose() {
      topFrameGeo.dispose();
      panelGeo.dispose();
      labelGeo.dispose();
      panelMat.dispose();
      borderMat.dispose();
      beaconMat.dispose();
      labelMat.dispose();
      labelTexture.dispose();
    }
  };

  return group;
}

export function updateGateVisual(gateGroup, gateData) {
  const { panelMat, labelCanvas, labelCtx, labelTexture, borderMat, beaconMat } = gateGroup.userData;
  const positive = isPositiveGate(gateData);
  const colorHex = positive ? 0x1da1ff : 0xff2e4c;

  panelMat.color.setHex(colorHex);
  panelMat.emissive.setHex(colorHex);
  borderMat.emissive.setHex(colorHex);
  if (beaconMat) {
    beaconMat.emissive.setHex(colorHex);
  }

  drawGateCanvas(labelCtx, labelCanvas, gateData);
  labelTexture.needsUpdate = true;
}

// ============================================================================
// 4. Препятствия (Контейнер, Бочка, Шины, Снежный ком) + Голограмма награды
// ============================================================================

function drawObstacleHpCanvas(ctx, canvas, hp, bigContainer = false) {
  const val = Math.max(0, Math.ceil(hp));
  const text = formatBigNumber(val);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  let fontSize = bigContainer ? 172 : 144;
  if (text.length >= 6) {
    fontSize = bigContainer ? 116 : 102;
  } else if (text.length >= 5) {
    fontSize = bigContainer ? 136 : 118;
  } else if (text.length >= 4) {
    fontSize = bigContainer ? 152 : 132;
  }
  ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = bigContainer ? 26 : 22;
  ctx.strokeStyle = '#090d16';
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 28);

  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 28);
  ctx.restore();
}

function createRewardShowcase(reward, scalePad = 1.0, isContainer = false) {
  const showcase = new THREE.Group();
  const type = reward?.type;

  // Яркая сине-голубая голографическая площадка-кольцо (AdditiveBlending)
  const padGroup = new THREE.Group();
  padGroup.scale.setScalar(scalePad);

  const disc = new THREE.Mesh(GEO.holoPadDisc, MAT.holoCyanDisc);
  disc.position.y = -0.34;
  padGroup.add(disc);

  const outerRing = new THREE.Mesh(GEO.holoPadOuter, MAT.holoCyanRing);
  outerRing.position.y = -0.33;
  padGroup.add(outerRing);

  const midRing = new THREE.Mesh(GEO.holoPadMid, MAT.holoCyanRing);
  midRing.position.y = -0.32;
  padGroup.add(midRing);

  const beamOuter = new THREE.Mesh(GEO.holoBeamOuter, MAT.holoBeamOuter);
  beamOuter.position.y = 0.72;
  padGroup.add(beamOuter);

  const beamInner = new THREE.Mesh(GEO.holoBeamInner, MAT.holoBeamInner);
  beamInner.position.y = 0.76;
  padGroup.add(beamInner);

  showcase.add(padGroup);

  // Парящая награда над голограммой
  const rewardDisposables = [];
  if (type === 'helicopter') {
    const miniHeli = createHelicopterMesh();
    if (isContainer) {
      // На контейнере (rewardY = 2.94): парит на y = 3.6 с scale = 0.92 над голографической площадкой
      miniHeli.scale.setScalar(0.92);
      miniHeli.position.y = 3.6 - 2.94;
    } else {
      miniHeli.scale.setScalar(0.55);
      miniHeli.position.y = 0.55;
    }
    if (miniHeli.userData?.dispose) rewardDisposables.push(miniHeli.userData.dispose);
    showcase.add(miniHeli);
  } else if (type === 'moto') {
    const miniMoto = createMotoMesh();
    miniMoto.scale.setScalar(0.48);
    miniMoto.position.y = 0.06;
    miniMoto.rotation.y = Math.PI * 0.25;
    showcase.add(miniMoto);
  } else if (type === 'biplane') {
    const miniPlane = createBiplaneMesh();
    miniPlane.scale.setScalar(0.36);
    miniPlane.position.y = 0.30;
    miniPlane.rotation.y = Math.PI * 0.22;
    showcase.add(miniPlane);
  } else if (type === 'squad') {
    const miniSoldier = createSoldierMesh(true);
    miniSoldier.scale.setScalar(0.75);
    miniSoldier.position.y = -0.22;
    rewardDisposables.push(() => {
      miniSoldier.userData?.bodyMat?.dispose?.();
      miniSoldier.userData?.ringMat?.dispose?.();
    });
    showcase.add(miniSoldier);
  } else {
    // 'weapon' или золотая капсула с тактической пушкой
    const pod = new THREE.Mesh(GEO.crateCapsule, MAT.goldShiny);
    pod.position.y = 0.16;
    showcase.add(pod);

    const ring = new THREE.Mesh(GEO.crateRing, MAT.gunMetal);
    ring.position.y = 0.16;
    showcase.add(ring);

    const gunTop = new THREE.Mesh(GEO.gunReceiver, MAT.goldShiny);
    gunTop.scale.setScalar(1.75);
    gunTop.position.set(0, 0.62, 0);
    showcase.add(gunTop);

    const barrelTop = new THREE.Mesh(GEO.gunBarrel, MAT.gunTrim);
    barrelTop.scale.setScalar(1.5);
    barrelTop.position.set(0, 0.64, -0.45);
    showcase.add(barrelTop);
  }

  showcase.userData.dispose = () => {
    for (const fn of rewardDisposables) fn();
  };

  return showcase;
}

export function createObstacleMesh(kind, hp, reward) {
  const group = new THREE.Group();
  let hitMat;
  let rollMesh = null;
  let labelY = 1.05;
  let labelZ = 1.15;
  let labelScale = [1.85, 0.92];
  let rewardY = 2.42;
  let rewardPadScale = 0.95;
  let isContainer = false;

  if (kind === 'container') {
    isContainer = true;
    const containerTex = getContainerTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: containerTex?.map ?? null,
      bumpMap: containerTex?.bumpMap ?? null,
      bumpScale: 0.09,
      roughnessMap: containerTex?.roughnessMap ?? null,
      roughness: 0.50,
      metalness: 0.28
    });

    // Основной массивный рифлёный морской контейнер (4.1 x 2.5 x 4.8)
    const body = new THREE.Mesh(GEO.containerBody, hitMat);
    body.position.y = 1.25;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 8 выступающих угловых фитингов (corner castings)
    for (const sx of [-1, 1]) {
      for (const sy of [0.16, 2.34]) {
        for (const sz of [-1, 1]) {
          const corner = new THREE.Mesh(GEO.containerCorner, MAT.containerCorner);
          corner.position.set(sx * 2.02, sy, sz * 2.36);
          group.add(corner);
        }
      }
      // 4 вертикальных угловых стойки каркаса
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(GEO.containerPost, MAT.containerSteel);
        post.position.set(sx * 2.02, 1.25, sz * 2.36);
        group.add(post);
      }
    }

    // Рёбра жёсткости на крыше контейнера
    for (let z = -2.0; z <= 2.01; z += 0.5) {
      const rib = new THREE.Mesh(GEO.containerRib, MAT.containerSteel);
      rib.position.set(0, 2.54, z);
      group.add(rib);
    }

    // Дверные запорные штанги на переднем торце
    for (const lx of [-1.45, -0.95, 0.95, 1.45]) {
      const bar = new THREE.Mesh(GEO.containerLockBar, MAT.steelRail);
      bar.position.set(lx, 1.25, 2.43);
      group.add(bar);
    }

    labelY = 1.28;
    labelZ = 2.50;
    labelScale = [3.1, 1.55];
    rewardY = 2.94;
    rewardPadScale = 1.35;
  } else if (kind === 'tire_stack') {
    const tireTex = getTireTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tireTex.map,
      bumpMap: tireTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.84,
      metalness: 0.08
    });

    const stackPositions = [
      [-1.02, -0.40],
      [-0.34, 0.34],
      [0.34, -0.40],
      [1.02, 0.34]
    ];

    for (const [sx, sz] of stackPositions) {
      for (let tier = 0; tier < 3; tier++) {
        const y = 0.24 + tier * 0.44;
        const tire = new THREE.Group();
        tire.position.set(sx, y, sz);

        const torus = new THREE.Mesh(GEO.tireTorus, hitMat);
        torus.castShadow = true;
        torus.receiveShadow = true;
        tire.add(torus);

        const hub = new THREE.Mesh(GEO.tireHub, MAT.tireHub);
        tire.add(hub);

        const rim = new THREE.Mesh(GEO.tireRim, MAT.steelDark);
        rim.position.y = 0.16;
        tire.add(rim);

        group.add(tire);
      }
    }
    labelY = 0.98;
    labelZ = 1.18;
    rewardY = 2.15;
    rewardPadScale = 1.05;
  } else if (kind === 'snowball') {
    const snowTex = getSnowTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: snowTex.map,
      bumpMap: snowTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.72,
      metalness: 0.04
    });

    rollMesh = new THREE.Group();
    rollMesh.position.y = 1.18;

    const ball = new THREE.Mesh(GEO.snowballMain, hitMat);
    ball.castShadow = true;
    ball.receiveShadow = true;
    rollMesh.add(ball);

    const bumpCoords = [
      [0.82, 0.42, 0.34],
      [-0.76, -0.34, 0.52],
      [0.24, -0.80, -0.60],
      [-0.44, 0.72, -0.56],
      [0.54, -0.20, 0.82]
    ];
    for (const [bx, by, bz] of bumpCoords) {
      const bump = new THREE.Mesh(GEO.snowballBump, hitMat);
      bump.position.set(bx, by, bz);
      rollMesh.add(bump);
    }

    const crystalSpecs = [
      { pos: [0.80, 0.76, 0.14], rot: [0.3, 0.2, -0.75], scale: [0.72, 1.75, 0.72] },
      { pos: [-0.86, 0.62, -0.22], rot: [-0.2, 0.5, 0.82], scale: [0.68, 1.65, 0.68] },
      { pos: [0.15, -0.86, 0.70], rot: [2.2, 0.1, -0.2], scale: [0.66, 1.60, 0.66] },
      { pos: [-0.40, -0.74, -0.72], rot: [-2.1, 0.4, 0.45], scale: [0.70, 1.65, 0.70] }
    ];
    for (const cs of crystalSpecs) {
      const crystal = new THREE.Mesh(GEO.snowCrystal, MAT.iceCrystal);
      crystal.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
      crystal.rotation.set(cs.rot[0], cs.rot[1], cs.rot[2]);
      crystal.scale.set(cs.scale[0], cs.scale[1], cs.scale[2]);
      rollMesh.add(crystal);
    }

    group.add(rollMesh);
    labelY = 1.22;
    labelZ = 1.42;
    rewardY = 2.75;
    rewardPadScale = 1.0;
  } else {
    // 'barrel' — военная бочка с PBR-текстурами и стальными ободами
    const barrelTex = getBarrelTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: barrelTex.map,
      bumpMap: barrelTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.40,
      metalness: 0.34
    });

    const body = new THREE.Mesh(GEO.barrelBody, hitMat);
    body.position.y = 0.86;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    for (const hy of [0.36, 0.86, 1.36]) {
      const hoop = new THREE.Mesh(GEO.barrelHoop, MAT.barrelMetal);
      hoop.position.y = hy;
      group.add(hoop);
    }

    const topCap = new THREE.Mesh(GEO.barrelCap, MAT.barrelMetal);
    topCap.position.y = 1.72;
    group.add(topCap);

    const botCap = new THREE.Mesh(GEO.barrelCap, MAT.barrelMetal);
    botCap.position.y = 0.04;
    group.add(botCap);

    labelY = 0.94;
    labelZ = 1.08;
    rewardY = 2.18;
    rewardPadScale = 0.92;
  }

  // ГИГАНТСКАЯ белая цифра HP с толстой чёрной обводкой
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 512;
  hpCanvas.height = 256;
  const hpCtx = hpCanvas.getContext('2d');
  drawObstacleHpCanvas(hpCtx, hpCanvas, hp, isContainer);

  const hpTexture = new THREE.CanvasTexture(hpCanvas);
  hpTexture.colorSpace = THREE.SRGBColorSpace;

  let hpMat;
  let hpGeo = null;
  if (isContainer) {
    // На переднем торце контейнера — плоская сверхчёткая наклейка
    hpMat = new THREE.MeshBasicMaterial({
      map: hpTexture,
      transparent: true,
      depthWrite: false
    });
    hpGeo = new THREE.PlaneGeometry(labelScale[0], labelScale[1]);
    const hpPlane = new THREE.Mesh(hpGeo, hpMat);
    hpPlane.position.set(0, labelY, labelZ);
    group.add(hpPlane);
  } else {
    hpMat = new THREE.SpriteMaterial({
      map: hpTexture,
      transparent: true
    });
    const hpSprite = new THREE.Sprite(hpMat);
    hpSprite.position.set(0, labelY, labelZ);
    hpSprite.scale.set(labelScale[0], labelScale[1], 1);
    group.add(hpSprite);
  }

  // Голографическая площадка и парящая награда сверху
  const rewardMesh = createRewardShowcase(reward, rewardPadScale, isContainer);
  rewardMesh.position.set(0, rewardY, 0);
  group.add(rewardMesh);

  group.userData = {
    hitMat,
    hpCanvas,
    hpCtx,
    hpTexture,
    rewardMesh,
    rollMesh,
    isContainer,
    dispose() {
      hitMat?.dispose?.();
      hpTexture?.dispose?.();
      hpMat?.dispose?.();
      hpGeo?.dispose?.();
      rewardMesh?.userData?.dispose?.();
    }
  };

  return group;
}

export function updateObstacleLabel(group, hp) {
  const { hpCanvas, hpCtx, hpTexture, isContainer } = group.userData;
  drawObstacleHpCanvas(hpCtx, hpCanvas, hp, Boolean(isContainer));
  hpTexture.needsUpdate = true;
}

// ============================================================================
// 5. Сочный 2.5D тактический ударный вертолёт «СТРАЖ»
// ============================================================================

export function createHelicopterMesh() {
  const group = new THREE.Group();

  const spriteMat = new THREE.MeshBasicMaterial({
    map: getSpriteTexture('heli_blue'),
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide
  });

  const spriteMesh = new THREE.Mesh(GEO.heliSprite, spriteMat);
  spriteMesh.rotation.x = -0.52;
  group.add(spriteMesh);

  group.userData = {
    is25D: true,
    spriteMesh,
    dispose() {
      spriteMat.dispose();
    }
  };
  return group;
}

// ============================================================================
// 6. Обтекаемый синий боевой мотоцикл / трайк (округлые формы)
// ============================================================================

export function createMotoMesh() {
  const group = new THREE.Group();

  // Широкие колёса трайка с неоновыми дисками
  const tireGeo = new THREE.TorusGeometry(0.32, 0.15, 12, 22);
  tireGeo.rotateY(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.24, 16);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelCoords = [
    [0, 0.46, -0.96],
    [-0.68, 0.46, 0.72],
    [0.68, 0.46, 0.72]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const tire = new THREE.Mesh(tireGeo, MAT.motoTire);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    group.add(tire);

    const rim = new THREE.Mesh(rimGeo, MAT.motoAccent);
    rim.position.set(wx, wy, wz);
    group.add(rim);
  }

  // Обтекаемый округлый корпус-капсула
  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.35, 10, 16), MAT.motoBlue);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.08, 1.0, 0.72);
  chassis.position.set(0, 0.68, -0.06);
  chassis.castShadow = true;
  group.add(chassis);

  // Хромированные боковые дуги
  const trimBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.25, 6, 10), MAT.motoChrome);
  trimBar.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const bar = trimBar.clone();
    bar.position.set(side * 0.44, 0.62, 0.04);
    group.add(bar);
  }

  // Задняя ось / округлые крылья
  const rearAxle = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.18, 8, 12), MAT.motoBlue);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.68, 0.72);
  group.add(rearAxle);

  // Двойные хромированные выхлопные трубы с оранжевым свечением сопел
  const exhaustGeo = new THREE.CylinderGeometry(0.08, 0.095, 0.88, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  const exhaustTipGeo = new THREE.SphereGeometry(0.082, 10, 8);

  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(exhaustGeo, MAT.motoChrome);
    pipe.position.set(side * 0.36, 0.64, 1.02);
    pipe.rotation.x = 0.14;
    group.add(pipe);

    const glow = new THREE.Mesh(exhaustTipGeo, MAT.motoExhaustGlow);
    glow.position.set(side * 0.36, 0.70, 1.44);
    group.add(glow);
  }

  // Передний обтекатель, ветровое стекло и яркая фара
  const fairing = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), MAT.motoBlue);
  fairing.scale.set(1.0, 0.88, 1.25);
  fairing.position.set(0, 0.92, -0.78);
  group.add(fairing);

  const windshield = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), MAT.motoAccent);
  windshield.scale.set(1.0, 0.82, 0.42);
  windshield.position.set(0, 1.18, -0.76);
  windshield.rotation.x = -0.45;
  group.add(windshield);

  const headlight = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.36, 6, 10), MAT.motoHeadlight);
  headlight.rotation.z = Math.PI / 2;
  headlight.position.set(0, 0.88, -1.28);
  group.add(headlight);

  // Сдвоенные округлые пушки по бокам (смотрят по -Z)
  const cannonBarrelGeo = new THREE.CylinderGeometry(0.065, 0.08, 1.06, 10);
  cannonBarrelGeo.rotateX(Math.PI / 2);
  const cannonPodGeo = new THREE.CapsuleGeometry(0.14, 0.36, 6, 10);
  cannonPodGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const mount = new THREE.Mesh(cannonPodGeo, MAT.gunMetal);
    mount.position.set(side * 0.64, 0.88, -0.42);
    group.add(mount);

    const barrel = new THREE.Mesh(cannonBarrelGeo, MAT.gunTrim);
    barrel.position.set(side * 0.64, 0.90, -1.04);
    group.add(barrel);

    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 6, 12), MAT.motoAccent);
    tip.position.set(side * 0.64, 0.90, -1.56);
    group.add(tip);
  }

  // Водитель в обтекаемой броне и кепке/шлеме
  const riderTorso = new THREE.Mesh(GEO.torsoCore, MAT.motoBlue);
  riderTorso.position.set(0, 1.14, 0.14);
  riderTorso.rotation.x = -0.35;
  group.add(riderTorso);

  const riderHead = new THREE.Mesh(GEO.head, MAT.skinPlayer);
  riderHead.position.set(0, 1.50, -0.02);
  group.add(riderHead);

  const riderCap = new THREE.Mesh(GEO.capDome, MAT.playerCap);
  riderCap.position.set(0, 1.56, -0.02);
  group.add(riderCap);

  const riderGlass = new THREE.Mesh(GEO.sunglassBridge, MAT.sunglasses);
  riderGlass.scale.set(2.2, 1.8, 1.4);
  riderGlass.position.set(0, 1.51, -0.21);
  group.add(riderGlass);

  return group;
}

// ============================================================================
// 7. Яркий обтекаемый сине-жёлтый биплан с пропеллером и огнями
// ============================================================================

export function createBiplaneMesh() {
  const group = new THREE.Group();

  // Обтекаемый цилиндрически-капсульный фюзеляж (нос направлен в -Z)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.65, 10, 16), MAT.biplaneBlue);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.56, 0.05);
  body.castShadow = true;
  group.add(body);

  // Жёлтый обтекаемый носовой капот
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.39, 0.54, 16), MAT.biplaneYellow);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.56, -1.16);
  group.add(nose);

  // Конусный хвост и скруглённое оперение
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 1.05, 14), MAT.biplaneBlue);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.58, 1.38);
  group.add(tailCone);

  const tailWing = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 1.36, 6, 12), MAT.biplaneYellow);
  tailWing.rotation.z = Math.PI / 2;
  tailWing.scale.set(1.0, 0.42, 2.4);
  tailWing.position.set(0, 0.72, 1.72);
  group.add(tailWing);

  const tailFin = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.56, 6, 12), MAT.biplaneYellow);
  tailFin.scale.set(0.55, 1.0, 2.4);
  tailFin.position.set(0, 1.04, 1.72);
  group.add(tailFin);

  // Обтекаемые скруглённые крылья
  const wingGeo = new THREE.CapsuleGeometry(0.11, 3.45, 8, 14);
  wingGeo.rotateZ(Math.PI / 2);

  const lowerWing = new THREE.Mesh(wingGeo, MAT.biplaneYellow);
  lowerWing.scale.set(1.0, 0.42, 3.2);
  lowerWing.position.set(0, 0.38, -0.35);
  lowerWing.castShadow = true;
  group.add(lowerWing);

  const upperWing = new THREE.Mesh(wingGeo, MAT.biplaneYellow);
  upperWing.scale.set(1.0, 0.42, 3.2);
  upperWing.position.set(0, 1.22, -0.42);
  upperWing.castShadow = true;
  group.add(upperWing);

  // Эмблемы и навигационные огни на концах крыльев
  const emblemOuterGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.11, 16);
  const emblemInnerGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12);
  const navLightGeo = new THREE.SphereGeometry(0.09, 10, 8);

  for (const side of [-1, 1]) {
    const emblemBg = new THREE.Mesh(emblemOuterGeo, MAT.biplaneBlue);
    emblemBg.position.set(side * 1.22, 1.23, -0.42);
    group.add(emblemBg);

    const emblemCenter = new THREE.Mesh(emblemInnerGeo, MAT.biplaneWhite);
    emblemCenter.position.set(side * 1.22, 1.235, -0.42);
    group.add(emblemCenter);

    const navMat = side < 0 ? MAT.navRed : MAT.navGreen;
    const navLight = new THREE.Mesh(navLightGeo, navMat);
    navLight.position.set(side * 1.88, 1.22, -0.42);
    group.add(navLight);
  }

  // Стойки между крыльями
  const strutGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.84, 8);
  for (const sx of [-1.22, -0.46, 0.46, 1.22]) {
    const strut = new THREE.Mesh(strutGeo, MAT.gunMetal);
    strut.position.set(sx, 0.80, -0.38);
    group.add(strut);
  }

  // Кабина и пилот
  const windshield = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), MAT.motoAccent);
  windshield.scale.set(1.0, 0.85, 0.55);
  windshield.position.set(0, 0.96, 0.0);
  group.add(windshield);

  const pilotCap = new THREE.Mesh(GEO.capDome, MAT.playerCap);
  pilotCap.position.set(0, 0.98, 0.24);
  group.add(pilotCap);

  // Шасси
  const wheelGeo = new THREE.TorusGeometry(0.14, 0.065, 8, 14);
  wheelGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(wheelGeo, MAT.motoTire);
    wheel.position.set(side * 0.48, 0.08, -0.46);
    group.add(wheel);
  }

  // Крутящийся пропеллер на носу + диск-блюр
  const propeller = new THREE.Group();
  propeller.position.set(0, 0.56, -1.48);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12), MAT.biplaneBlue);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.08;
  propeller.add(spinner);

  const bladeGeo = new THREE.CapsuleGeometry(0.055, 1.12, 6, 8);
  const blade1 = new THREE.Mesh(bladeGeo, MAT.propBlade);
  blade1.rotation.z = Math.PI / 2;
  blade1.scale.set(1.0, 1.0, 0.35);
  propeller.add(blade1);

  const blade2 = new THREE.Mesh(bladeGeo, MAT.propBlade);
  blade2.scale.set(1.0, 1.0, 0.35);
  propeller.add(blade2);

  const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.64, 24), MAT.propBlurDisc);
  blurDisc.position.z = -0.02;
  propeller.add(blurDisc);

  group.add(propeller);

  group.userData = { propeller };
  return group;
}

// ============================================================================
// 8. Гигантский 2.5D-Босс (Титан / Ледяной / Пиро-Мех / Генерал) + полоса HP
// ============================================================================

const BOSS_VISUAL_PRESETS = {
  titan: {
    spriteKey: 'boss_titan',
    auraColor: 0xef4444,
    innerAuraColor: null,
    scale: 1.0
  },
  ice: {
    spriteKey: 'boss_ice',
    auraColor: 0x38bdf8,
    innerAuraColor: null,
    scale: 1.0
  },
  mech: {
    spriteKey: 'boss_mech',
    auraColor: 0xff6b1a,
    innerAuraColor: null,
    scale: 1.0
  },
  general: {
    spriteKey: 'boss_general',
    auraColor: 0xfbbf24,
    innerAuraColor: 0xdc2626,
    scale: 1.0
  },
  urban_juggernaut: {
    spriteKey: 'boss_urban_juggernaut',
    auraColor: 0xf59e0b,
    innerAuraColor: 0xdc2626,
    scale: 1.06
  },
  sand_scorpion: {
    spriteKey: 'boss_sand_scorpion',
    auraColor: 0xf97316,
    innerAuraColor: 0xfacc15,
    scale: 1.08
  },
  magma_overlord: {
    spriteKey: 'boss_magma_overlord',
    auraColor: 0xff4500,
    innerAuraColor: 0xfef08a,
    scale: 1.18
  }
};

function drawBossBarCanvas(ctx, canvas, hp, maxHp, name, subtitle = '') {
  const safeMax = Math.max(1, maxHp);
  const safeHp = Math.max(0, Math.ceil(hp));
  const ratio = Math.max(0, Math.min(1, hp / safeMax));
  const bossTitle = name ? `👑 БОСС • ${String(name).toUpperCase()}` : '👑 БОСС';
  const cleanSubtitle = subtitle ? String(subtitle).trim() : '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Сверху золотой бейдж «👑 БОСС • <name>»
  const badgeW = Math.min(canvas.width - 36, Math.max(250, bossTitle.length * 18 + 44));
  const badgeH = cleanSubtitle ? 38 : 44;
  const badgeX = (canvas.width - badgeW) / 2;
  const badgeY = cleanSubtitle ? 4 : 8;

  drawRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 15);
  const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
  badgeGrad.addColorStop(0.0, '#fef08a');
  badgeGrad.addColorStop(0.45, '#f59e0b');
  badgeGrad.addColorStop(1.0, '#b45309');
  ctx.fillStyle = badgeGrad;
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090d16';
  ctx.stroke();

  ctx.save();
  ctx.font = cleanSubtitle
    ? '900 22px "Arial Black", Impact, sans-serif'
    : '900 24px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#1c1917';
  ctx.strokeText(bossTitle, canvas.width / 2, badgeY + badgeH / 2 + 1);
  ctx.fillStyle = '#fffbeb';
  ctx.fillText(bossTitle, canvas.width / 2, badgeY + badgeH / 2 + 1);
  ctx.restore();

  // Подзаголовок архетипа босса (если задан)
  if (cleanSubtitle) {
    ctx.save();
    ctx.font = '800 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#090d16';
    ctx.strokeText(cleanSubtitle.toUpperCase(), canvas.width / 2, 57);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(cleanSubtitle.toUpperCase(), canvas.width / 2, 57);
    ctx.restore();
  }

  // Ниже широкая скруглённая красно-оранжевая шкала HP с глянцевым бликом и чёрной обводкой
  const bx = 20;
  const by = cleanSubtitle ? 74 : 68;
  const bw = canvas.width - 40;
  const bh = cleanSubtitle ? 92 : 96;
  const radius = 26;

  // Тёмная подложка шкалы
  drawRoundRect(ctx, bx, by, bw, bh, radius);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.94)';
  ctx.fill();

  // Сочное красно-оранжевое заполнение
  if (ratio > 0) {
    const pad = 7;
    const fillW = Math.max(32, (bw - pad * 2) * ratio);
    drawRoundRect(ctx, bx + pad, by + pad, fillW, bh - pad * 2, radius - 6);
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0.0, '#ff1744');
    grad.addColorStop(0.55, '#ff5722');
    grad.addColorStop(1.0, '#ff9800');
    ctx.fillStyle = grad;
    ctx.fill();

    // Верхний глянцевый блик
    drawRoundRect(
      ctx,
      bx + pad + 6,
      by + pad + 4,
      Math.max(16, fillW - 12),
      (bh - pad * 2) * 0.36,
      12
    );
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fill();
  }

  // Толстая чёрная обводка шкалы + тонкий внутренний белый кант
  drawRoundRect(ctx, bx, by, bw, bh, radius);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#090d16';
  ctx.stroke();

  drawRoundRect(ctx, bx + 4, by + 4, bw - 8, bh - 8, radius - 3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.stroke();

  // Поверх шкалы — ГИГАНТСКАЯ белая цифра HP с толстой чёрной обводкой
  const hpText = formatBigNumber(safeHp);
  const hpFontSize = hpText.length >= 7 ? 58 : hpText.length >= 5 ? 70 : 82;
  ctx.save();
  ctx.font = `900 ${hpFontSize}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 20;
  ctx.strokeStyle = '#090d16';
  ctx.strokeText(hpText, canvas.width / 2, by + bh / 2 + 2, bw - 36);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hpText, canvas.width / 2, by + bh / 2 + 2, bw - 36);
  ctx.restore();
}

export function createBossMesh(nameOrTheme, hpOrName, themeArg, bossTypeArg, bossSubtitleArg) {
  let name = 'ТИТАН';
  let initialHp = 100;
  let theme = themeArg;
  let bossType = bossTypeArg;
  let bossSubtitle = bossSubtitleArg || '';

  // Обратная совместимость: createBossMesh(themeObj, name, bossType?, bossSubtitle?)
  if (nameOrTheme && typeof nameOrTheme === 'object') {
    theme = nameOrTheme;
    name = typeof hpOrName === 'string' && hpOrName ? hpOrName : 'ТИТАН';
    if (typeof themeArg === 'string' && !bossType) {
      bossType = themeArg;
    }
    if (typeof bossTypeArg === 'string' && !bossSubtitle) {
      bossSubtitle = bossTypeArg;
    }
  } else {
    if (typeof nameOrTheme === 'string' && nameOrTheme) {
      name = nameOrTheme;
    }
    if (typeof hpOrName === 'number' && Number.isFinite(hpOrName)) {
      initialHp = Math.max(1, hpOrName);
    } else if (typeof hpOrName === 'string' && hpOrName) {
      theme = nameOrTheme;
      name = hpOrName;
    }
  }

  const group = new THREE.Group();
  const isWinter =
    theme === 'winter' || Boolean(theme && (theme.isWinter || theme.id === 'winter'));
  const resolvedType =
    bossType && BOSS_VISUAL_PRESETS[bossType] ? bossType : isWinter ? 'ice' : 'titan';
  const preset = BOSS_VISUAL_PRESETS[resolvedType] || BOSS_VISUAL_PRESETS.titan;
  const bossScale = preset.scale || 1.0;

  // Огромная тёмная контактная тень под ногами босса
  const shadow = new THREE.Mesh(GEO.bossShadow, MAT.bossShadow);
  shadow.position.y = 0.03;
  shadow.scale.setScalar(bossScale);
  group.add(shadow);

  // Яркое пульсирующее кольцо ауры БОССА по архетипу
  const auraMat = new THREE.MeshBasicMaterial({
    color: preset.auraColor,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const auraRing = new THREE.Mesh(GEO.bossAuraRing, auraMat);
  auraRing.position.y = 0.06;
  auraRing.scale.setScalar(bossScale);
  group.add(auraRing);

  let innerAuraMat = null;
  if (preset.innerAuraColor) {
    innerAuraMat = new THREE.MeshBasicMaterial({
      color: preset.innerAuraColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const innerRing = new THREE.Mesh(GEO.bossAuraRing, innerAuraMat);
    innerRing.position.y = 0.05;
    innerRing.scale.setScalar(0.76 * bossScale);
    group.add(innerRing);
  }

  // Гигантский хай-рез 2.5D-спрайт босса
  const spriteMat = new THREE.MeshBasicMaterial({
    map: getSpriteTexture(preset.spriteKey),
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide
  });
  const baseY = Number((2.85 * bossScale).toFixed(3));
  const spriteMesh = new THREE.Mesh(GEO.bossSprite, spriteMat);
  spriteMesh.scale.setScalar(bossScale);
  spriteMesh.position.y = baseY;
  spriteMesh.rotation.x = -0.54;
  group.add(spriteMesh);

  // Сверхчитаемая полоса HP босса (512x192 CanvasTexture)
  const barCanvas = document.createElement('canvas');
  barCanvas.width = 512;
  barCanvas.height = 192;
  const barCtx = barCanvas.getContext('2d');
  drawBossBarCanvas(barCtx, barCanvas, initialHp, initialHp, name, bossSubtitle);

  const barTexture = new THREE.CanvasTexture(barCanvas);
  barTexture.colorSpace = THREE.SRGBColorSpace;

  const barSpriteMat = new THREE.SpriteMaterial({
    map: barTexture,
    transparent: true
  });
  const barSprite = new THREE.Sprite(barSpriteMat);
  barSprite.position.set(0, Number((5.65 * bossScale).toFixed(2)), 0);
  barSprite.scale.set(5.6, 2.1, 1);
  group.add(barSprite);

  group.userData = {
    is25D: true,
    bossType: resolvedType,
    bossSubtitle,
    barCanvas,
    barCtx,
    barTexture,
    hitMat: spriteMat,
    spriteMesh,
    auraRing,
    baseY,
    dispose() {
      auraMat.dispose();
      innerAuraMat?.dispose?.();
      spriteMat.dispose();
      barTexture.dispose();
      barSpriteMat.dispose();
    }
  };

  return group;
}

export function updateBossBar(bossGroup, hp, maxHp, name, subtitle) {
  const { barCanvas, barCtx, barTexture, bossSubtitle } = bossGroup.userData;
  const resolvedSubtitle = subtitle !== undefined ? subtitle : bossSubtitle || '';
  drawBossBarCanvas(barCtx, barCanvas, hp, maxHp, name, resolvedSubtitle);
  barTexture.needsUpdate = true;
}
