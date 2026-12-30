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
  enemy_hazmat: './sprites/enemy_hazmat.png',
  enemy_astro: './sprites/enemy_astro.png',
  enemy_arctic: './sprites/enemy_arctic.png',
  boss_titan: './sprites/boss_titan.png',
  boss_ice: './sprites/boss_ice.png',
  boss_mech: './sprites/boss_mech.png',
  boss_general: './sprites/boss_general.png',
  boss_urban_juggernaut: './sprites/boss_urban_juggernaut.png',
  boss_sand_scorpion: './sprites/boss_sand_scorpion.png',
  boss_magma_overlord: './sprites/boss_magma_overlord.png',
  boss_toxic_mutant: './sprites/boss_toxic_mutant.png',
  boss_orbital_mech: './sprites/boss_orbital_mech.png',
  boss_neon_samurai: './sprites/boss_neon_samurai.png',
  heli_blue: './sprites/heli_blue.png',
  heli_stealth: './sprites/heli_stealth.png',
  heli_crimson: './sprites/heli_crimson.png',
  uav_tactical: './sprites/uav_tactical.png',
  hazard_barricade: './sprites/hazard_barricade.png',
  hazard_turret: './sprites/hazard_turret.png',
  hazard_barrel: './sprites/hazard_barrel.png'
};

export const ENEMY_SPRITE_KEYS = {
  red: 'enemy_red',
  normal: 'enemy_red',
  shield: 'enemy_shield',
  runner: 'enemy_runner',
  cyber: 'enemy_cyber',
  desert: 'enemy_desert',
  lava: 'enemy_lava',
  hazmat: 'enemy_hazmat',
  astro: 'enemy_astro',
  arctic: 'enemy_arctic'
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
  heliSpriteCrimson: new THREE.PlaneGeometry(3.6, 3.6),
  heliSpriteStealth: new THREE.PlaneGeometry(4.0, 4.0),
  heliGlowRing: new THREE.RingGeometry(1.15, 1.52, 32),
  heliGlowRingOuter: new THREE.RingGeometry(1.62, 1.98, 36),
  heliGlowDisc: new THREE.CircleGeometry(1.18, 28),
  heliSpotCone: new THREE.CylinderGeometry(0.14, 1.35, 3.6, 20, 1, true),
  heliRotorHub: new THREE.CylinderGeometry(0.21, 0.27, 0.24, 14),
  heliRotorMast: new THREE.CylinderGeometry(0.11, 0.15, 0.44, 12),
  heliRotorBlade: new THREE.BoxGeometry(4.05, 0.052, 0.28),
  heliRotorTip: new THREE.BoxGeometry(0.52, 0.058, 0.29),
  heliRotorStripe: new THREE.BoxGeometry(0.22, 0.058, 0.29),
  heliRotorBlur: new THREE.RingGeometry(0.36, 2.02, 36),
  heliRotorBlurInner: new THREE.CircleGeometry(1.98, 36),
  heliLongbowDome: new THREE.CylinderGeometry(0.34, 0.36, 0.22, 16),
  heliLongbowRing: new THREE.TorusGeometry(0.35, 0.035, 8, 20),
  heliTailRotorHub: new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10),
  heliTailRotorBlade: new THREE.BoxGeometry(0.042, 0.96, 0.125),
  heliTailRotorBlur: new THREE.RingGeometry(0.12, 0.48, 20),
  heliPodBody: new THREE.CylinderGeometry(0.22, 0.22, 0.94, 12),
  heliPodFace: new THREE.CylinderGeometry(0.20, 0.20, 0.05, 12),
  heliPodRing: new THREE.TorusGeometry(0.225, 0.028, 8, 16),
  heliPodGlow: new THREE.SphereGeometry(0.16, 10, 8),
  heliShadowDisc: new THREE.PlaneGeometry(3.8, 3.8),
  heliThrusterNacelle: new THREE.CylinderGeometry(0.16, 0.21, 0.62, 12),
  heliThrusterFlame: new THREE.ConeGeometry(0.15, 0.66, 12),
  heliThrusterCore: new THREE.ConeGeometry(0.085, 0.42, 10),

  // ---- AH-64 Apache 3D геометрии ----
  apacheHullCore: new THREE.BoxGeometry(0.82, 0.62, 2.05),
  apacheHullSpine: new THREE.BoxGeometry(0.60, 0.28, 1.78),
  apacheSpineArmor: new THREE.BoxGeometry(0.68, 0.08, 1.56),
  apacheNoseCone: new THREE.CylinderGeometry(0.18, 0.42, 0.92, 6),
  apacheNoseTurret: new THREE.BoxGeometry(0.34, 0.26, 0.30),
  apacheNoseLens: new THREE.CylinderGeometry(0.075, 0.075, 0.10, 10),
  apacheCanopyRear: new THREE.BoxGeometry(0.56, 0.38, 0.96),
  apacheCanopyFront: new THREE.BoxGeometry(0.48, 0.30, 0.74),
  apacheCanopyFrame: new THREE.BoxGeometry(0.58, 0.05, 0.06),
  apacheSponson: new THREE.BoxGeometry(0.30, 0.34, 1.38),
  apacheSponsonBevel: new THREE.BoxGeometry(0.24, 0.18, 1.24),
  apacheTurbinePod: new THREE.CylinderGeometry(0.20, 0.23, 1.18, 10),
  apacheTurbineIntake: new THREE.CylinderGeometry(0.18, 0.15, 0.22, 10),
  apacheTurbineNozzle: new THREE.CylinderGeometry(0.13, 0.17, 0.24, 10),
  apacheTurbineCore: new THREE.CircleGeometry(0.125, 12),
  apacheStubWing: new THREE.BoxGeometry(1.24, 0.12, 0.60),
  apacheWingEdge: new THREE.BoxGeometry(1.26, 0.135, 0.09),
  apacheWingStripe: new THREE.BoxGeometry(0.24, 0.025, 0.56),
  apacheTailStripe: new THREE.BoxGeometry(0.26, 0.03, 0.72),
  apacheWingPylon: new THREE.BoxGeometry(0.10, 0.24, 0.36),
  apacheWingtipFin: new THREE.BoxGeometry(0.08, 0.26, 0.50),
  apacheHellfireRack: new THREE.BoxGeometry(0.22, 0.07, 0.54),
  apacheHellfireBody: new THREE.CylinderGeometry(0.048, 0.048, 0.72, 8),
  apacheHellfireNose: new THREE.ConeGeometry(0.048, 0.16, 8),
  apacheGunYoke: new THREE.BoxGeometry(0.22, 0.18, 0.28),
  apacheGunReceiver: new THREE.BoxGeometry(0.16, 0.16, 0.44),
  apacheGunBarrel: new THREE.CylinderGeometry(0.032, 0.042, 0.84, 8),
  apacheTailBoom: new THREE.CylinderGeometry(0.11, 0.26, 1.65, 6),
  apacheTailFin: new THREE.BoxGeometry(0.12, 0.82, 0.44),
  apacheTailStab: new THREE.BoxGeometry(1.14, 0.08, 0.30),
  apacheGearStrut: new THREE.CylinderGeometry(0.038, 0.038, 0.46, 8),
  apacheGearWheel: new THREE.CylinderGeometry(0.13, 0.13, 0.09, 12),
  apacheSearchlightLamp: new THREE.SphereGeometry(0.095, 10, 8),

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
  // ---- Новые 12 биомов (shared low-poly геометрии) ----
  palmTrunk: new THREE.CylinderGeometry(0.18, 0.34, 6.2, 6),
  jungleCanopy: new THREE.DodecahedronGeometry(1.0, 1),
  stonePillar: new THREE.CylinderGeometry(0.58, 0.66, 6.4, 8),
  stoneCapital: new THREE.BoxGeometry(1.65, 0.48, 1.65),
  smokestack: new THREE.CylinderGeometry(0.68, 1.05, 13.0, 10),
  storageTank: new THREE.CylinderGeometry(1.9, 1.9, 5.2, 12),
  warningLight: new THREE.SphereGeometry(0.32, 8, 8),
  gantryLeg: new THREE.BoxGeometry(0.65, 14.0, 0.65),
  gantryBoom: new THREE.BoxGeometry(11.0, 0.72, 1.1),
  harborCrate: new THREE.BoxGeometry(2.6, 2.2, 5.4),
  deadBranch: new THREE.CylinderGeometry(0.08, 0.18, 2.6, 5),
  toxicBarrel: new THREE.CylinderGeometry(0.42, 0.42, 1.15, 10),
  mountainPeak: new THREE.ConeGeometry(1.0, 1.0, 6),
  colonyDome: new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  radarDish: new THREE.ConeGeometry(1.2, 0.65, 10, 1, true),
  solarPanel: new THREE.BoxGeometry(3.2, 0.12, 1.8),
  obeliskShaft: new THREE.CylinderGeometry(0.42, 0.92, 9.5, 4),
  obeliskTip: new THREE.ConeGeometry(0.42, 1.1, 4),
  iceCrystalSpire: new THREE.OctahedronGeometry(1.0, 0),
  billboardPanel: new THREE.BoxGeometry(0.22, 3.6, 2.2),
  syndicateMonolith: new THREE.BoxGeometry(1, 1, 1),
  plasmaCore: new THREE.OctahedronGeometry(0.85, 1),
  snowDriftCap: new THREE.BoxGeometry(0.92, 0.24, 1.0),

  // ---- Ворота-барьеры ----
  gatePost: new THREE.CapsuleGeometry(0.16, 3.05, 8, 12),
  gateBase: new THREE.CylinderGeometry(0.28, 0.34, 0.28, 14),
  gateCollar: new THREE.TorusGeometry(0.19, 0.045, 8, 16),
  gateBeacon: new THREE.SphereGeometry(0.18, 12, 10),

  // ---- Препятствия ----
  containerBody: new THREE.BoxGeometry(4.1, 2.5, 4.8),
  containerCorner: new THREE.BoxGeometry(0.46, 0.46, 0.46),
  containerCornerBevel: new THREE.CylinderGeometry(0.27, 0.31, 0.50, 8),
  containerRib: new THREE.BoxGeometry(3.86, 0.10, 0.18),
  containerLockBar: new THREE.CylinderGeometry(0.048, 0.048, 2.28, 8),
  containerPost: new THREE.BoxGeometry(0.30, 2.58, 0.30),
  containerRailX: new THREE.BoxGeometry(4.32, 0.24, 0.28),
  containerRailZ: new THREE.BoxGeometry(0.28, 0.24, 5.02),
  containerHazardFront: new THREE.PlaneGeometry(3.78, 0.34),
  containerHazardSide: new THREE.PlaneGeometry(4.46, 0.34),
  obstacleShadowRect: new THREE.PlaneGeometry(4.95, 5.65),
  obstacleShadowBarrel: new THREE.PlaneGeometry(2.35, 2.35),
  obstacleShadowTires: new THREE.PlaneGeometry(3.55, 2.35),
  obstacleShadowSnow: new THREE.PlaneGeometry(2.95, 2.95),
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
  holoPedestalBase: new THREE.CylinderGeometry(0.88, 1.08, 0.22, 24),
  holoPedestalCollar: new THREE.TorusGeometry(0.90, 0.07, 10, 28),
  holoPadOuter: new THREE.RingGeometry(0.84, 1.12, 36),
  holoPadMid: new THREE.RingGeometry(0.48, 0.70, 32),
  holoPadCoreRing: new THREE.RingGeometry(0.22, 0.38, 28),
  holoPadDisc: new THREE.CircleGeometry(0.90, 32),
  holoBeamOuter: new THREE.CylinderGeometry(0.62, 0.98, 2.2, 24, 1, true),
  holoBeamInner: new THREE.CylinderGeometry(0.28, 0.52, 2.3, 18, 1, true),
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
GEO.holoPedestalCollar.rotateX(-Math.PI / 2);
GEO.holoPadOuter.rotateX(-Math.PI / 2);
GEO.holoPadMid.rotateX(-Math.PI / 2);
GEO.holoPadCoreRing.rotateX(-Math.PI / 2);
GEO.holoPadDisc.rotateX(-Math.PI / 2);
GEO.heliGlowRing.rotateX(-Math.PI / 2);
GEO.heliGlowRingOuter.rotateX(-Math.PI / 2);
GEO.heliGlowDisc.rotateX(-Math.PI / 2);
GEO.heliRotorBlur.rotateX(-Math.PI / 2);
GEO.heliRotorBlurInner.rotateX(-Math.PI / 2);
GEO.heliLongbowRing.rotateX(Math.PI / 2);
GEO.heliTailRotorHub.rotateZ(Math.PI / 2);
GEO.heliTailRotorBlur.rotateY(Math.PI / 2);
GEO.heliPodBody.rotateX(Math.PI / 2);
GEO.heliPodFace.rotateX(Math.PI / 2);
GEO.heliShadowDisc.rotateX(-Math.PI / 2);
GEO.obstacleShadowRect.rotateX(-Math.PI / 2);
GEO.obstacleShadowBarrel.rotateX(-Math.PI / 2);
GEO.obstacleShadowTires.rotateX(-Math.PI / 2);
GEO.obstacleShadowSnow.rotateX(-Math.PI / 2);
GEO.heliThrusterNacelle.rotateX(Math.PI / 2);
GEO.heliThrusterFlame.rotateX(Math.PI / 2);
GEO.heliThrusterCore.rotateX(Math.PI / 2);
GEO.apacheNoseCone.rotateX(-Math.PI / 2);
GEO.apacheNoseLens.rotateX(Math.PI / 2);
GEO.apacheTurbinePod.rotateX(Math.PI / 2);
GEO.apacheTurbineIntake.rotateX(Math.PI / 2);
GEO.apacheTurbineNozzle.rotateX(Math.PI / 2);
GEO.apacheHellfireBody.rotateX(Math.PI / 2);
GEO.apacheHellfireNose.rotateX(-Math.PI / 2);
GEO.apacheGunBarrel.rotateX(Math.PI / 2);
GEO.apacheTailBoom.rotateX(Math.PI / 2);
GEO.apacheGearWheel.rotateZ(Math.PI / 2);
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
  lampGlowNight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfcd34d,
    emissiveIntensity: 3.4,
    roughness: 0.10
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
  cyberNeonCyanNight: new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x22d3ee,
    emissiveIntensity: 3.4,
    roughness: 0.10
  }),
  cyberNeonMagentaNight: new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    emissive: 0xe879f9,
    emissiveIntensity: 3.2,
    roughness: 0.10
  }),

  // ---- Новые 12 биомов (shared low-poly материалы) ----
  jungleBark: new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.88, metalness: 0.04 }),
  jungleLeaf: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, metalness: 0.04, flatShading: true }),
  jungleLeafLight: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.68, metalness: 0.04, flatShading: true }),
  mossyStone: new THREE.MeshStandardMaterial({ color: 0x526350, roughness: 0.86, metalness: 0.06, flatShading: true }),

  industrialRust: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.62, metalness: 0.56 }),
  industrialTank: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.68 }),
  warningRedGlow: new THREE.MeshStandardMaterial({
    color: 0xffcdd2,
    emissive: 0xef4444,
    emissiveIntensity: 2.2,
    roughness: 0.14
  }),
  warningRedGlowNight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf87171,
    emissiveIntensity: 3.8,
    roughness: 0.10
  }),

  harborCraneRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.44, metalness: 0.48 }),
  harborCraneBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.44, metalness: 0.48 }),
  harborCrateYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52, metalness: 0.34 }),
  harborCrateTeal: new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.52, metalness: 0.34 }),

  swampWood: new THREE.MeshStandardMaterial({ color: 0x3b3124, roughness: 0.90, metalness: 0.05 }),
  swampToxicGlow: new THREE.MeshStandardMaterial({
    color: 0xd9f99d,
    emissive: 0x84cc16,
    emissiveIntensity: 2.0,
    roughness: 0.18
  }),
  swampToxicGlowNight: new THREE.MeshStandardMaterial({
    color: 0xecfccb,
    emissive: 0xa3e635,
    emissiveIntensity: 3.4,
    roughness: 0.12
  }),

  alpineRock: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.84, metalness: 0.08, flatShading: true }),
  alpineRailWood: new THREE.MeshStandardMaterial({ color: 0x785032, roughness: 0.80, metalness: 0.12 }),

  marsRock: new THREE.MeshStandardMaterial({ color: 0xa33f24, roughness: 0.88, metalness: 0.05, flatShading: true }),
  marsButteDark: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.88, metalness: 0.05, flatShading: true }),
  colonyWhite: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36, metalness: 0.24 }),

  titaniumDeck: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.78 }),
  titaniumLight: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.82 }),
  lunarRock: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92, metalness: 0.04, flatShading: true }),
  solarBlue: new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.72
  }),

  ruinsSandstone: new THREE.MeshStandardMaterial({ color: 0xd6b078, roughness: 0.86, metalness: 0.04, flatShading: true }),
  ruinsCarved: new THREE.MeshStandardMaterial({ color: 0xb88b52, roughness: 0.84, metalness: 0.06, flatShading: true }),

  glacierCrystal: new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.26,
    flatShading: true
  }),
  glacierCrystalBright: new THREE.MeshStandardMaterial({
    color: 0xcffafe,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.95,
    roughness: 0.10,
    metalness: 0.22,
    flatShading: true
  }),

  tokyoBillboardPink: new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    emissive: 0xec4899,
    emissiveIntensity: 2.2,
    roughness: 0.14
  }),
  tokyoBillboardPinkNight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf472b6,
    emissiveIntensity: 3.6,
    roughness: 0.10
  }),
  tokyoBillboardCyan: new THREE.MeshStandardMaterial({
    color: 0xcffafe,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.2,
    roughness: 0.14
  }),
  tokyoBillboardCyanNight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x22d3ee,
    emissiveIntensity: 3.6,
    roughness: 0.10
  }),

  citadelObsidian: new THREE.MeshStandardMaterial({ color: 0x12090d, roughness: 0.34, metalness: 0.72 }),
  citadelCrimsonGlow: new THREE.MeshStandardMaterial({
    color: 0xfecaca,
    emissive: 0xdc2626,
    emissiveIntensity: 2.3,
    roughness: 0.14
  }),
  citadelCrimsonGlowNight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xef4444,
    emissiveIntensity: 3.9,
    roughness: 0.10
  }),

  // Контейнеры, бочки, шины, награды
  containerSteel: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.56, metalness: 0.36 }),
  containerCorner: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.78 }),
  containerFrameSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 }),
  containerCornerAccent: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.34, metalness: 0.78 }),
  barrelMetal: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.40, metalness: 0.76 }),
  tireHub: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.72 }),
  goldShiny: new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0x854d0e,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.84
  }),
  holoPedestalMetal: new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.30,
    metalness: 0.84
  }),
  holoPedestalCollar: new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.58,
    roughness: 0.26,
    metalness: 0.58
  }),
  holoCyanRing: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoCoreRing: new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoCyanDisc: new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoBeamOuter: new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  holoBeamInner: new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),

  // Вертолёт AH-64 Apache (Tier 0 Tactical Blue / Tier 1 Crimson Assault / Tier 2 Mythic Stealth)
  heliHull: new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.36, metalness: 0.56 }),
  heliHullDark: new THREE.MeshStandardMaterial({ color: 0x0b1320, roughness: 0.44, metalness: 0.66 }),
  heliSteel: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.78 }),
  heliAccent: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.52,
    roughness: 0.24,
    metalness: 0.48
  }),
  heliCanopy: new THREE.MeshStandardMaterial({
    color: 0x091628,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.94
  }),
  heliCanopyCrimson: new THREE.MeshStandardMaterial({
    color: 0x190b0e,
    emissive: 0xf97316,
    emissiveIntensity: 0.32,
    roughness: 0.08,
    metalness: 0.94
  }),
  heliCanopyStealth: new THREE.MeshStandardMaterial({
    color: 0x12091c,
    emissive: 0xa855f7,
    emissiveIntensity: 0.38,
    roughness: 0.06,
    metalness: 0.96
  }),
  heliRotor: new THREE.MeshStandardMaterial({ color: 0x090e18, roughness: 0.24, metalness: 0.80 }),
  heliRotorTip: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.38,
    roughness: 0.24,
    metalness: 0.40
  }),
  heliTacticalStripe: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xa16207,
    emissiveIntensity: 0.26,
    roughness: 0.28,
    metalness: 0.35
  }),
  heliGunMetal: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.88 }),
  heliMissileBody: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.36, metalness: 0.70 }),
  heliMissileBand: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.50 }),
  heliTire: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.86, metalness: 0.08 }),
  heliBlur: new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliBlueRing: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliBlueDisc: new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliBlueGlow: new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending
  }),
  heliBlueSpot: new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliNozzleCyan: new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.2
  }),
  heliNozzleOrange: new THREE.MeshStandardMaterial({
    color: 0xfed7aa,
    emissive: 0xf97316,
    emissiveIntensity: 2.5,
    roughness: 0.15,
    metalness: 0.2
  }),
  heliNozzlePurple: new THREE.MeshStandardMaterial({
    color: 0xf3e8ff,
    emissive: 0xa855f7,
    emissiveIntensity: 2.6,
    roughness: 0.14,
    metalness: 0.25
  }),
  heliCrimsonHull: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.30, metalness: 0.68 }),
  heliCrimsonDark: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.76 }),
  heliCrimsonAccent: new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.78
  }),
  heliCrimsonMetal: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.28, metalness: 0.80 }),
  heliCrimsonRing: new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliCrimsonDisc: new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliCrimsonSpot: new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliCrimsonBlur: new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliAmberGlow: new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending
  }),
  heliStealthHull: new THREE.MeshStandardMaterial({ color: 0x0f131d, roughness: 0.28, metalness: 0.76 }),
  heliStealthDark: new THREE.MeshStandardMaterial({ color: 0x1b2131, roughness: 0.26, metalness: 0.84 }),
  heliStealthBlade: new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.20, metalness: 0.92 }),
  heliStealthGold: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.92
  }),
  heliStealthBlur: new THREE.MeshBasicMaterial({
    color: 0xe9d5ff,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliStealthSpot: new THREE.MeshBasicMaterial({
    color: 0xd8b4fe,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliGoldPlasmaRing: new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliCrimsonPlasmaRing: new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliThrusterFlame: new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliThrusterFlameCyan: new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliThrusterFlamePurple: new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }),
  heliThrusterCore: new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.98,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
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

const cachedBuildingMats = new Map();

function getSharedBuildingMat(variant = 'city', isDarkTime = false) {
  const key = `${variant}_${isDarkTime ? 'dark' : 'day'}`;
  if (!cachedBuildingMats.has(key)) {
    const tex = getBuildingWindowTexture(variant);
    if (variant === 'cyber') {
      cachedBuildingMats.set(
        key,
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          map: tex,
          emissive: 0x38bdf8,
          emissiveMap: tex,
          emissiveIntensity: isDarkTime ? 1.35 : 0.65,
          roughness: 0.32,
          metalness: 0.66
        })
      );
    } else if (variant === 'neon_tokyo') {
      cachedBuildingMats.set(
        key,
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          map: tex,
          emissive: 0xf472b6,
          emissiveMap: tex,
          emissiveIntensity: isDarkTime ? 1.55 : 0.82,
          roughness: 0.28,
          metalness: 0.64
        })
      );
    } else if (variant === 'citadel_omega') {
      cachedBuildingMats.set(
        key,
        new THREE.MeshStandardMaterial({
          color: 0x52343c,
          map: tex,
          emissive: 0xef4444,
          emissiveMap: tex,
          emissiveIntensity: isDarkTime ? 1.50 : 0.80,
          roughness: 0.36,
          metalness: 0.68
        })
      );
    } else {
      cachedBuildingMats.set(
        key,
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          map: tex,
          emissive: 0xf59e0b,
          emissiveMap: tex,
          emissiveIntensity: isDarkTime ? 1.25 : 0.42,
          roughness: 0.62,
          metalness: 0.24
        })
      );
    }
  }
  return cachedBuildingMats.get(key);
}

// ============================================================================
// 1. Сегмент моста (18 биомов + погодные покрытия dry/wet/snow + время суток)
// ============================================================================

export function createBridgeSegment(theme, length = 30, env = {}) {
  const group = new THREE.Group();
  const halfW = BRIDGE_WIDTH / 2;
  const themeId = theme?.id || (theme?.isWinter ? 'winter' : 'highway');
  const isWinter = Boolean(theme?.isWinter || themeId === 'winter');
  const timeOfDay = env?.timeOfDay || 'day';
  const surface = env?.surface === 'wet' || env?.surface === 'snow' ? env.surface : 'dry';
  const isDarkTime = timeOfDay === 'night' || timeOfDay === 'dusk' || timeOfDay === 'blood_moon';
  const extraDisposables = [];

  // Текстура дорожного полотна под конкретный биом и состояние покрытия (dry / wet / snow)
  const roadTexSet = getRoadTextures(theme, surface);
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

  if (isWinter || themeId === 'alpine') {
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
    roadMatConfig.emissiveIntensity = isDarkTime ? 0.42 : 0.25;
    roadMatConfig.roughness = 0.82;
    roadMatConfig.metalness = 0.14;
  } else if (themeId === 'cyber') {
    roadMatConfig.color = 0xc7d2fe;
    roadMatConfig.emissive = 0x0c4a6e;
    roadMatConfig.emissiveIntensity = isDarkTime ? 0.56 : 0.32;
    roadMatConfig.roughness = 0.42;
    roadMatConfig.metalness = 0.56;
  } else if (themeId === 'jungle') {
    roadMatConfig.color = 0xc6d4be;
    roadMatConfig.roughness = 0.88;
  } else if (themeId === 'industrial' || themeId === 'harbor') {
    roadMatConfig.color = 0xb4bec8;
    roadMatConfig.roughness = 0.68;
    roadMatConfig.metalness = 0.32;
  } else if (themeId === 'swamp') {
    roadMatConfig.color = 0xb4be9c;
    roadMatConfig.roughness = 0.82;
  } else if (themeId === 'canyon_red') {
    roadMatConfig.color = 0xdcb4a4;
    roadMatConfig.roughness = 0.86;
    roadMatConfig.metalness = 0.14;
  } else if (themeId === 'spaceport' || themeId === 'lunar') {
    roadMatConfig.color = 0xcbd5e1;
    roadMatConfig.emissive = 0x082f49;
    roadMatConfig.emissiveIntensity = isDarkTime ? 0.38 : 0.18;
    roadMatConfig.roughness = 0.46;
    roadMatConfig.metalness = 0.52;
  } else if (themeId === 'ruins') {
    roadMatConfig.color = 0xe6d2b2;
    roadMatConfig.roughness = 0.90;
  } else if (themeId === 'glacier') {
    roadMatConfig.color = 0xd4f4ff;
    roadMatConfig.roughness = 0.34;
    roadMatConfig.metalness = 0.18;
  } else if (themeId === 'neon_tokyo') {
    roadMatConfig.color = 0xcbd5e1;
    roadMatConfig.emissive = 0x2e1065;
    roadMatConfig.emissiveIntensity = isDarkTime ? 0.46 : 0.22;
    roadMatConfig.roughness = 0.36;
    roadMatConfig.metalness = 0.34;
  } else if (themeId === 'citadel_omega') {
    roadMatConfig.color = 0xc8b4bc;
    roadMatConfig.emissive = 0x450a0a;
    roadMatConfig.emissiveIntensity = isDarkTime ? 0.56 : 0.32;
    roadMatConfig.roughness = 0.44;
    roadMatConfig.metalness = 0.54;
  }

  // Динамическая настройка PBR-материала дороги под мокрые лужи ('wet') или снег ('snow')
  if (surface === 'wet') {
    roadMatConfig.roughness = Math.min(roadMatConfig.roughness, 0.34);
    roadMatConfig.metalness = Math.max(roadMatConfig.metalness, 0.24);
    roadMatConfig.bumpScale = 0.042;
  } else if (surface === 'snow') {
    roadMatConfig.color = 0xe6f0fa;
    roadMatConfig.roughness = 0.88;
    roadMatConfig.metalness = 0.05;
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
  } else if (themeId === 'jungle') {
    parapetMat = MAT.mossyStone;
    parapetCapMat = MAT.jungleLeaf;
    railMat = MAT.jungleBark;
    trussMat = MAT.mossyStone;
  } else if (themeId === 'industrial' || themeId === 'harbor') {
    parapetMat = MAT.industrialRust;
    parapetCapMat = MAT.steelDark;
    railMat = MAT.steelRail;
    trussMat = MAT.industrialRust;
  } else if (themeId === 'swamp') {
    parapetMat = MAT.swampWood;
    parapetCapMat = MAT.mossyStone;
    railMat = MAT.swampWood;
    trussMat = MAT.steelDark;
  } else if (themeId === 'alpine') {
    parapetMat = MAT.alpineRock;
    parapetCapMat = MAT.pineSnow;
    railMat = MAT.alpineRailWood;
    trussMat = MAT.alpineRock;
  } else if (themeId === 'canyon_red') {
    parapetMat = MAT.marsButteDark;
    parapetCapMat = MAT.marsRock;
    railMat = MAT.titaniumDeck;
    trussMat = MAT.marsButteDark;
  } else if (themeId === 'spaceport' || themeId === 'lunar') {
    parapetMat = MAT.titaniumDeck;
    parapetCapMat = MAT.titaniumLight;
    railMat = MAT.titaniumLight;
    trussMat = MAT.titaniumDeck;
  } else if (themeId === 'ruins') {
    parapetMat = MAT.ruinsCarved;
    parapetCapMat = MAT.ruinsSandstone;
    railMat = MAT.ruinsSandstone;
    trussMat = MAT.ruinsCarved;
  } else if (themeId === 'glacier') {
    parapetMat = MAT.iceFloeSide;
    parapetCapMat = MAT.iceFloeTop;
    railMat = MAT.glacierCrystal;
    trussMat = MAT.iceFloeSide;
  } else if (themeId === 'neon_tokyo') {
    parapetMat = MAT.cyberAlloy;
    parapetCapMat = MAT.cityConcrete;
    railMat = MAT.steelRail;
    trussMat = MAT.cyberAlloy;
  } else if (themeId === 'citadel_omega') {
    parapetMat = MAT.citadelObsidian;
    parapetCapMat = MAT.volcanoHazardRail;
    railMat = MAT.citadelObsidian;
    trussMat = MAT.citadelObsidian;
  }

  if (surface === 'snow') {
    parapetCapMat = MAT.pineSnow;
  }

  const lampMat = isDarkTime ? MAT.lampGlowNight : MAT.lampGlow;
  const cyanNeonMat = isDarkTime ? MAT.cyberNeonCyanNight : MAT.cyberNeonCyan;
  const magentaNeonMat = isDarkTime ? MAT.cyberNeonMagentaNight : MAT.cyberNeonMagenta;
  const redWarnMat = isDarkTime ? MAT.warningRedGlowNight : MAT.warningRedGlow;
  const toxicGlowMat = isDarkTime ? MAT.swampToxicGlowNight : MAT.swampToxicGlow;
  const crimsonGlowMat = isDarkTime ? MAT.citadelCrimsonGlowNight : MAT.citadelCrimsonGlow;
  const tokyoPinkMat = isDarkTime ? MAT.tokyoBillboardPinkNight : MAT.tokyoBillboardPink;
  const tokyoCyanMat = isDarkTime ? MAT.tokyoBillboardCyanNight : MAT.tokyoBillboardCyan;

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

  // Дополнительные продольные элементы для city/neon_tokyo и светящихся полос
  let sidewalkGeo = null;
  let neonStripGeo = null;
  if (themeId === 'city') {
    sidewalkGeo = new THREE.BoxGeometry(1.35, 0.24, length);
    extraDisposables.push(sidewalkGeo);
  } else if (
    themeId === 'cyber' ||
    themeId === 'volcano' ||
    themeId === 'neon_tokyo' ||
    themeId === 'citadel_omega' ||
    themeId === 'spaceport'
  ) {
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

    // Белые снежные шапки / сугробы вдоль перил при снежной погоде (surface === 'snow')
    if (surface === 'snow') {
      const snowCap = new THREE.Mesh(GEO.snowDriftCap, MAT.pineSnow);
      snowCap.scale.set(1.0, 1.0, length);
      snowCap.position.set(px, 0.72, 0);
      group.add(snowCap);
    }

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
      let stripMat = MAT.magmaGlow;
      if (themeId === 'cyber') {
        stripMat = side < 0 ? cyanNeonMat : magentaNeonMat;
      } else if (themeId === 'neon_tokyo') {
        stripMat = side < 0 ? tokyoPinkMat : tokyoCyanMat;
      } else if (themeId === 'citadel_omega') {
        stripMat = crimsonGlowMat;
      } else if (themeId === 'spaceport') {
        stripMat = cyanNeonMat;
      }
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

        const head = new THREE.Mesh(GEO.lampHead, lampMat);
        head.position.set(-side * 0.96, 4.22, 0);
        lamp.add(head);

        group.add(lamp);
      }
    }

    // Небоскрёбы со светящимися окнами и руинированные башни по обе стороны проспекта
    const cityMat = getSharedBuildingMat('city', isDarkTime);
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
          side < 0 ? cyanNeonMat : magentaNeonMat
        );
        core.position.y = 3.1;
        pylon.add(core);

        group.add(pylon);
      }
    }

    // Тёмные кибер-башни с неоновыми окнами по обе стороны цифровой бездны
    const cyberTowerMat = getSharedBuildingMat('cyber', isDarkTime);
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
          (i + (side > 0 ? 1 : 0)) % 2 === 0 ? cyanNeonMat : magentaNeonMat
        );
        crown.scale.set(tw * 0.96, 0.9, td * 0.96);
        crown.position.set(tower.position.x, th - 4.1, tz);
        group.add(crown);
      }
    }
  } else if (themeId === 'jungle') {
    // Пышные тропические пальмы/деревья и древние замшелые каменные колонны
    const treeSlots = Math.max(5, Math.round(length / 5.5));
    for (let i = 0; i < treeSlots; i++) {
      const tz = -length / 2 + ((i + 0.5) / treeSlots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 17 + (side > 0 ? 5 : 11)) % 17;
        const dist = halfW + 5.8 + (seed % 5) * 3.0;
        const tree = new THREE.Group();
        tree.position.set(side * dist, -1.8, tz);

        const trunk = new THREE.Mesh(GEO.palmTrunk, MAT.jungleBark);
        const th = 0.85 + (seed % 4) * 0.22;
        trunk.scale.set(1, th, 1);
        trunk.position.y = 3.1 * th;
        trunk.rotation.z = -side * (0.08 + (seed % 3) * 0.05);
        tree.add(trunk);

        const canopy1 = new THREE.Mesh(GEO.jungleCanopy, MAT.jungleLeaf);
        canopy1.scale.set(2.5 + (seed % 3) * 0.5, 1.4, 2.5 + (seed % 3) * 0.5);
        canopy1.position.set(-side * 0.6, 5.8 * th, 0);
        tree.add(canopy1);

        const canopy2 = new THREE.Mesh(GEO.jungleCanopy, MAT.jungleLeafLight);
        canopy2.scale.set(1.7, 1.1, 1.7);
        canopy2.position.set(-side * 0.4, 6.7 * th, 0.4);
        tree.add(canopy2);

        group.add(tree);

        if (i % 2 === 0) {
          const pillar = new THREE.Mesh(GEO.stonePillar, MAT.mossyStone);
          pillar.position.set(side * (halfW + 3.2), 1.4, tz + 1.5);
          group.add(pillar);

          const cap = new THREE.Mesh(GEO.stoneCapital, MAT.jungleLeaf);
          cap.position.set(side * (halfW + 3.2), 4.7, tz + 1.5);
          group.add(cap);
        }
      }
    }
  } else if (themeId === 'industrial') {
    // Заводские трубы со светящимися маячками, стальные цистерны и фермы
    const indSlots = Math.max(3, Math.round(length / 9.5));
    for (let i = 0; i < indSlots; i++) {
      const iz = -length / 2 + ((i + 0.5) / indSlots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 23 + (side > 0 ? 3 : 11)) % 13;
        const dist = halfW + 7.5 + (seed % 4) * 3.4;

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const stack = new THREE.Mesh(GEO.smokestack, MAT.industrialRust);
          stack.position.set(side * dist, 4.5, iz);
          group.add(stack);

          const light = new THREE.Mesh(GEO.warningLight, redWarnMat);
          light.position.set(side * dist, 11.2, iz);
          group.add(light);
        } else {
          const tank = new THREE.Mesh(GEO.storageTank, MAT.industrialTank);
          tank.position.set(side * dist, 0.8, iz);
          group.add(tank);

          const frame = new THREE.Mesh(GEO.gantryLeg, MAT.steelDark);
          frame.scale.set(1, 0.55, 1);
          frame.position.set(side * (halfW + 3.6), 2.2, iz);
          group.add(frame);
        }
      }
    }
  } else if (themeId === 'harbor') {
    // Портовые козловые краны и штабели цветных морских контейнеров
    const craneMats = [MAT.harborCraneRed, MAT.harborCraneBlue];
    const crateMats = [MAT.harborCraneRed, MAT.harborCraneBlue, MAT.harborCrateYellow, MAT.harborCrateTeal];
    const slots = Math.max(3, Math.round(length / 10));
    for (let i = 0; i < slots; i++) {
      const hz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 19 + (side > 0 ? 7 : 2)) % 16;
        const dist = halfW + 8.5 + (seed % 3) * 3.2;

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const craneMat = craneMats[seed % 2];
          const crane = new THREE.Group();
          crane.position.set(side * dist, -1.6, hz);

          const leg1 = new THREE.Mesh(GEO.gantryLeg, craneMat);
          leg1.position.set(0, 7.0, -2.2);
          crane.add(leg1);

          const leg2 = new THREE.Mesh(GEO.gantryLeg, craneMat);
          leg2.position.set(0, 7.0, 2.2);
          crane.add(leg2);

          const boom = new THREE.Mesh(GEO.gantryBoom, craneMat);
          boom.position.set(-side * 3.2, 13.8, 0);
          crane.add(boom);

          const beacon = new THREE.Mesh(GEO.warningLight, redWarnMat);
          beacon.position.set(-side * 8.4, 14.3, 0);
          crane.add(beacon);

          group.add(crane);
        } else {
          const stackH = 1 + (seed % 3);
          for (let h = 0; h < stackH; h++) {
            const crate = new THREE.Mesh(GEO.harborCrate, crateMats[(seed + h) % crateMats.length]);
            crate.position.set(side * (halfW + 6.2 + (seed % 3) * 2.2), -0.4 + h * 2.25, hz);
            group.add(crate);
          }
        }
      }
    }
  } else if (themeId === 'swamp') {
    // Скрюченные мёртвые деревья, светящиеся токсичные бочки и пилоны
    const slots = Math.max(5, Math.round(length / 5.5));
    for (let i = 0; i < slots; i++) {
      const sz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 21 + (side > 0 ? 5 : 9)) % 17;
        const dist = halfW + 5.4 + (seed % 4) * 2.8;

        const tree = new THREE.Group();
        tree.position.set(side * dist, -1.7, sz);

        const trunk = new THREE.Mesh(GEO.palmTrunk, MAT.swampWood);
        trunk.scale.set(0.85, 0.78, 0.85);
        trunk.position.y = 2.4;
        trunk.rotation.z = side * 0.22;
        tree.add(trunk);

        const br1 = new THREE.Mesh(GEO.deadBranch, MAT.swampWood);
        br1.position.set(-side * 0.9, 4.1, 0.2);
        br1.rotation.z = side * 0.85;
        tree.add(br1);

        const br2 = new THREE.Mesh(GEO.deadBranch, MAT.swampWood);
        br2.position.set(side * 0.7, 3.6, -0.3);
        br2.rotation.z = -side * 0.72;
        tree.add(br2);

        group.add(tree);

        if (i % 2 === 0) {
          const barrel = new THREE.Mesh(GEO.toxicBarrel, toxicGlowMat);
          barrel.position.set(side * (halfW + 2.4), -1.1, sz + 1.4);
          group.add(barrel);
        }
      }
    }
  } else if (themeId === 'alpine') {
    // Высокие заснеженные горные пики и густые ели
    const slots = Math.max(4, Math.round(length / 6.5));
    for (let i = 0; i < slots; i++) {
      const az = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 27 + (side > 0 ? 4 : 11)) % 19;
        const peakDist = halfW + 13.5 + (seed % 4) * 4.5;
        const peakH = 14 + (seed % 5) * 3.8;
        const peakR = 6.5 + (seed % 4) * 1.8;

        const rockPeak = new THREE.Mesh(GEO.mountainPeak, MAT.alpineRock);
        rockPeak.scale.set(peakR, peakH, peakR);
        rockPeak.position.set(side * peakDist, peakH * 0.5 - 3.5, az);
        group.add(rockPeak);

        const snowCap = new THREE.Mesh(GEO.mountainPeak, MAT.pineSnow);
        snowCap.scale.set(peakR * 0.44, peakH * 0.42, peakR * 0.44);
        snowCap.position.set(side * peakDist, peakH * 0.79 - 3.5, az);
        group.add(snowCap);

        // Густые ели ближе к мосту
        const pine = new THREE.Group();
        pine.position.set(side * (halfW + 5.2 + (seed % 3) * 2.2), -1.5, az + side * 1.6);
        const trunk = new THREE.Mesh(GEO.pineTrunk, MAT.pineTrunk);
        trunk.position.y = 0.75;
        pine.add(trunk);

        const cone1 = new THREE.Mesh(GEO.pineCone, MAT.pineFoliage);
        cone1.scale.set(1.3, 1.35, 1.3);
        cone1.position.y = 2.2;
        pine.add(cone1);

        const cone2 = new THREE.Mesh(GEO.pineCone, MAT.pineSnow);
        cone2.scale.set(0.88, 1.0, 0.88);
        cone2.position.y = 3.5;
        pine.add(cone2);

        group.add(pine);
      }
    }
  } else if (themeId === 'canyon_red') {
    // Красные марсианские столовые горы, белые геодезические купола колонии и радары
    const slots = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < slots; i++) {
      const cz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 23 + (side > 0 ? 5 : 13)) % 17;
        const dist = halfW + 10.0 + (seed % 4) * 3.6;

        const butte = new THREE.Mesh(GEO.mesaTier, MAT.marsButteDark);
        const bh = 6.5 + (seed % 5) * 2.2;
        const br = 4.6 + (seed % 3) * 1.5;
        butte.scale.set(br, bh, br);
        butte.position.set(side * dist, bh * 0.5 - 2.4, cz);
        group.add(butte);

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const dome = new THREE.Mesh(GEO.colonyDome, MAT.colonyWhite);
          dome.scale.set(3.2, 2.4, 3.2);
          dome.position.set(side * (halfW + 5.6), -1.4, cz + 1.5);
          group.add(dome);
        } else {
          const mast = new THREE.Mesh(GEO.lampPole, MAT.titaniumLight);
          mast.position.set(side * (halfW + 4.2), 0.6, cz);
          group.add(mast);

          const dish = new THREE.Mesh(GEO.radarDish, MAT.colonyWhite);
          dish.position.set(side * (halfW + 4.2), 3.0, cz);
          dish.rotation.z = side * 0.65;
          group.add(dish);
        }
      }
    }
  } else if (themeId === 'spaceport') {
    // Пусковые башни ракет, светящиеся маяки ВПП и радарные вышки
    for (let z = -length / 2 + 5; z <= length / 2 - 4; z += 10) {
      for (const side of [-1, 1]) {
        const beacon = new THREE.Mesh(GEO.warningLight, cyanNeonMat);
        beacon.position.set(side * (halfW + 0.9), 1.65, z);
        group.add(beacon);
      }
    }

    const slots = Math.max(3, Math.round(length / 10));
    for (let i = 0; i < slots; i++) {
      const sz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 19 + (side > 0 ? 3 : 9)) % 15;
        const dist = halfW + 9.5 + (seed % 3) * 3.8;

        const gantry = new THREE.Mesh(GEO.gantryLeg, MAT.titaniumDeck);
        gantry.scale.set(2.2, 1.25, 2.2);
        gantry.position.set(side * dist, 6.8, sz);
        group.add(gantry);

        const arm = new THREE.Mesh(GEO.gantryBoom, MAT.titaniumLight);
        arm.scale.set(0.45, 0.7, 0.7);
        arm.position.set(side * (dist - 2.4 * side), 12.2, sz);
        group.add(arm);

        const topLight = new THREE.Mesh(GEO.warningLight, redWarnMat);
        topLight.position.set(side * dist, 15.8, sz);
        group.add(topLight);
      }
    }
  } else if (themeId === 'lunar') {
    // Кратерные скалы, синие солнечные панели и антенны связи
    const slots = Math.max(4, Math.round(length / 7.2));
    for (let i = 0; i < slots; i++) {
      const lz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 29 + (side > 0 ? 5 : 11)) % 17;
        const dist = halfW + 7.2 + (seed % 4) * 3.4;

        const rock = new THREE.Mesh(GEO.desertRock, MAT.lunarRock);
        const rs = 2.0 + (seed % 4) * 1.1;
        rock.scale.set(rs * 1.3, rs * 0.85, rs);
        rock.position.set(side * dist, -1.2, lz);
        rock.rotation.set(seed * 0.3, seed * 0.8, 0);
        group.add(rock);

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const panel = new THREE.Mesh(GEO.solarPanel, MAT.solarBlue);
          panel.position.set(side * (halfW + 4.4), 0.2, lz + 1.4);
          panel.rotation.x = 0.45;
          group.add(panel);
        } else {
          const dish = new THREE.Mesh(GEO.radarDish, MAT.titaniumLight);
          dish.position.set(side * (halfW + 4.2), 1.4, lz - 1.2);
          dish.rotation.z = side * 0.6;
          group.add(dish);
        }
      }
    }
  } else if (themeId === 'ruins') {
    // Античные/пустынные песчаниковые колонны, обелиски и каменные арки
    const slots = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < slots; i++) {
      const rz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 19 + (side > 0 ? 3 : 11)) % 15;
        const dist = halfW + 5.8 + (seed % 4) * 2.8;

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const colH = seed % 3 === 0 ? 0.65 : 1.05;
          const col = new THREE.Mesh(GEO.stonePillar, MAT.ruinsSandstone);
          col.scale.set(1.15, colH, 1.15);
          col.position.set(side * dist, colH * 3.2 - 1.6, rz);
          group.add(col);

          if (colH > 0.9) {
            const cap = new THREE.Mesh(GEO.stoneCapital, MAT.ruinsCarved);
            cap.position.set(side * dist, colH * 6.4 - 1.5, rz);
            group.add(cap);
          }
        } else {
          const obelisk = new THREE.Mesh(GEO.obeliskShaft, MAT.ruinsCarved);
          obelisk.position.set(side * (dist + 2.4), 3.1, rz);
          group.add(obelisk);

          const tip = new THREE.Mesh(GEO.obeliskTip, MAT.ruinsSandstone);
          tip.position.set(side * (dist + 2.4), 8.4, rz);
          group.add(tip);
        }
      }
    }
  } else if (themeId === 'glacier') {
    // Гигантские голубые ледяные кристаллы и зубчатые ледниковые шпили
    const slots = Math.max(5, Math.round(length / 5.5));
    for (let i = 0; i < slots; i++) {
      const gz = -length / 2 + ((i + 0.5) / slots) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 23 + (side > 0 ? 7 : 13)) % 17;
        const dist = halfW + 6.0 + (seed % 5) * 3.0;
        const h = 4.5 + (seed % 5) * 1.9;
        const r = 1.6 + (seed % 3) * 0.7;

        const mainCrystal = new THREE.Mesh(
          GEO.iceCrystalSpire,
          seed % 2 === 0 ? MAT.glacierCrystal : MAT.glacierCrystalBright
        );
        mainCrystal.scale.set(r, h, r * 0.9);
        mainCrystal.position.set(side * dist, h * 0.45 - 1.6, gz);
        mainCrystal.rotation.set(0.12 * side, seed * 0.6, -0.14 * side);
        group.add(mainCrystal);

        const subCrystal = new THREE.Mesh(GEO.iceCrystalSpire, MAT.glacierCrystalBright);
        subCrystal.scale.set(r * 0.55, h * 0.55, r * 0.55);
        subCrystal.position.set(side * (dist - 1.8 * side), h * 0.22 - 1.4, gz + 1.1);
        subCrystal.rotation.z = side * 0.28;
        group.add(subCrystal);
      }
    }
  } else if (themeId === 'neon_tokyo') {
    // Фонари экспрессвея с влажным свечением и небоскрёбы с розово-циановыми билбордами
    for (let z = -length / 2 + 5; z <= length / 2 - 4; z += 10) {
      for (const side of [-1, 1]) {
        const lamp = new THREE.Group();
        lamp.position.set(side * (halfW + 0.95), 0.22, z);

        const pole = new THREE.Mesh(GEO.lampPole, MAT.cyberAlloyTrim);
        pole.position.y = 2.2;
        lamp.add(pole);

        const arm = new THREE.Mesh(GEO.lampArm, MAT.cyberAlloyTrim);
        arm.position.set(-side * 0.52, 4.32, 0);
        lamp.add(arm);

        const head = new THREE.Mesh(GEO.lampHead, side < 0 ? tokyoPinkMat : tokyoCyanMat);
        head.position.set(-side * 0.96, 4.22, 0);
        lamp.add(head);

        group.add(lamp);
      }
    }

    const tokyoMat = getSharedBuildingMat('neon_tokyo', isDarkTime);
    const towerCount = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < towerCount; i++) {
      const tz = -length / 2 + ((i + 0.5) / towerCount) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 31 + (side > 0 ? 5 : 13)) % 17;
        const tw = 4.4 + (seed % 3) * 1.5;
        const td = 4.6 + ((seed * 2) % 3) * 1.4;
        const th = 14 + (seed % 6) * 3.6;
        const dist = halfW + 7.8 + (seed % 4) * 3.4 + tw * 0.5;

        const tower = new THREE.Mesh(GEO.cityBuilding, tokyoMat);
        tower.scale.set(tw, th, td);
        tower.position.set(side * dist, th * 0.5 - 4.0, tz);
        group.add(tower);

        // Светящийся неоновый билборд на фасаде небоскрёба
        const board = new THREE.Mesh(
          GEO.billboardPanel,
          (i + (side > 0 ? 1 : 0)) % 2 === 0 ? tokyoPinkMat : tokyoCyanMat
        );
        board.position.set(side * (dist - tw * 0.52), 4.6 + (seed % 4) * 1.6, tz);
        group.add(board);
      }
    }
  } else if (themeId === 'citadel_omega') {
    // Массивные обсидиановые монолиты Синдиката, багровые плазменные ядра и энергобарьеры
    for (let z = -length / 2 + 5; z <= length / 2 - 4; z += 10) {
      for (const side of [-1, 1]) {
        const pylon = new THREE.Group();
        pylon.position.set(side * (halfW + 1.15), 0.1, z);

        const body = new THREE.Mesh(GEO.cyberPylon, MAT.citadelObsidian);
        body.position.y = 2.3;
        pylon.add(body);

        const core = new THREE.Mesh(GEO.plasmaCore, crimsonGlowMat);
        core.scale.setScalar(0.55);
        core.position.y = 4.8;
        pylon.add(core);

        group.add(pylon);
      }
    }

    const citadelMat = getSharedBuildingMat('citadel_omega', isDarkTime);
    const monoCount = Math.max(4, Math.round(length / 7.5));
    for (let i = 0; i < monoCount; i++) {
      const mz = -length / 2 + ((i + 0.5) / monoCount) * length;
      for (const side of [-1, 1]) {
        const seed = (i * 37 + (side > 0 ? 3 : 11)) % 17;
        const mw = 4.8 + (seed % 3) * 1.6;
        const md = 5.0 + ((seed * 2) % 3) * 1.4;
        const mh = 15 + (seed % 6) * 4.0;
        const dist = halfW + 8.6 + (seed % 4) * 3.6 + mw * 0.5;

        const monolith = new THREE.Mesh(GEO.syndicateMonolith, citadelMat);
        monolith.scale.set(mw, mh, md);
        monolith.position.set(side * dist, mh * 0.5 - 4.2, mz);
        monolith.rotation.z = side * 0.06;
        group.add(monolith);

        const crown = new THREE.Mesh(GEO.cityRoofCap, crimsonGlowMat);
        crown.scale.set(mw * 0.9, 1.0, md * 0.9);
        crown.position.set(monolith.position.x - side * 0.6, mh - 4.1, mz);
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

  // Сочная полупрозрачная цветная подложка без выгорания в белый
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (positive) {
    grad.addColorStop(0.0, 'rgba(14, 132, 235, 0.52)');
    grad.addColorStop(0.5, 'rgba(2, 98, 204, 0.34)');
    grad.addColorStop(1.0, 'rgba(7, 64, 152, 0.52)');
  } else {
    grad.addColorStop(0.0, 'rgba(225, 29, 72, 0.52)');
    grad.addColorStop(0.5, 'rgba(185, 28, 28, 0.34)');
    grad.addColorStop(1.0, 'rgba(127, 29, 29, 0.52)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Чёткая цветная внутренняя рамка вместо ослепляющей белой полосы
  ctx.strokeStyle = positive ? 'rgba(56, 189, 248, 0.65)' : 'rgba(251, 113, 133, 0.65)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Рельефный сверхчитаемый текст +1 / x2 в жирной чёрной обводке (без выгорания bloom-ом)
  ctx.save();
  ctx.font = '900 172px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Глубокая тень для объёма
  ctx.shadowColor = 'rgba(2, 6, 23, 0.94)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 9;
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(text, canvas.width / 2, canvas.height * 0.54, canvas.width - 40);

  // Чёткая рельефная заливка (слегка приглушённый верх, чтобы не уходить в bloom)
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const textGrad = ctx.createLinearGradient(0, canvas.height * 0.22, 0, canvas.height * 0.84);
  textGrad.addColorStop(0.0, '#f1f5f9');
  textGrad.addColorStop(0.55, '#e2e8f0');
  textGrad.addColorStop(1.0, positive ? '#bae6fd' : '#fecdd3');
  ctx.fillStyle = textGrad;
  ctx.fillText(text, canvas.width / 2, canvas.height * 0.54, canvas.width - 40);
  ctx.restore();
}

export function createGateMesh(gateData) {
  const group = new THREE.Group();
  const panelWidth = BRIDGE_WIDTH / 2 - 0.28;
  const panelHeight = 3.20;

  const positive = isPositiveGate(gateData);
  const panelColorHex = positive ? 0x0284c7 : 0xdc2626;
  const panelEmissiveHex = positive ? 0x0369a1 : 0x991b1b;
  const frameColorHex = positive ? 0x0ea5e9 : 0xe11d48;
  const frameEmissiveHex = positive ? 0x0284c7 : 0xbe123c;
  const beaconColorHex = positive ? 0x38bdf8 : 0xf43f5e;

  const gatePatternTex = getGatePatternTexture();

  const panelMat = new THREE.MeshStandardMaterial({
    color: panelColorHex,
    map: gatePatternTex,
    emissive: panelEmissiveHex,
    emissiveMap: gatePatternTex,
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const borderMat = new THREE.MeshStandardMaterial({
    color: frameColorHex,
    emissive: frameEmissiveHex,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.42
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: beaconColorHex,
    emissive: frameEmissiveHex,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.20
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
  const panelColorHex = positive ? 0x0284c7 : 0xdc2626;
  const panelEmissiveHex = positive ? 0x0369a1 : 0x991b1b;
  const frameColorHex = positive ? 0x0ea5e9 : 0xe11d48;
  const frameEmissiveHex = positive ? 0x0284c7 : 0xbe123c;
  const beaconColorHex = positive ? 0x38bdf8 : 0xf43f5e;

  panelMat.color.setHex(panelColorHex);
  panelMat.emissive.setHex(panelEmissiveHex);
  borderMat.color.setHex(frameColorHex);
  borderMat.emissive.setHex(frameEmissiveHex);
  if (beaconMat) {
    beaconMat.color.setHex(beaconColorHex);
    beaconMat.emissive.setHex(frameEmissiveHex);
  }

  drawGateCanvas(labelCtx, labelCanvas, gateData);
  labelTexture.needsUpdate = true;
}

// ============================================================================
// 4. Препятствия (Контейнер, Бочка, Шины, Снежный ком) + Голограмма награды
// ============================================================================

const cachedContactShadowMats = {};
function getContactShadowMaterial(shape = 'circle', opacity = 0.56) {
  const key = `${shape}_${opacity}`;
  if (cachedContactShadowMats[key]) return cachedContactShadowMats[key];

  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (shape === 'rect') {
    // Мягкая прямоугольная контактная тень под контейнером
    const cx = size / 2;
    const cy = size / 2;
    for (let i = 0; i < 6; i++) {
      const inset = 6 + i * 5;
      const w = size - inset * 2;
      const h = size - inset * 2;
      const r = 16 - i * 1.5;
      drawRoundRect(ctx, inset, inset, w, h, Math.max(4, r));
      ctx.fillStyle = i === 5 ? 'rgba(2, 6, 18, 0.72)' : 'rgba(2, 6, 18, 0.16)';
      ctx.fill();
    }
    const radial = ctx.createRadialGradient(cx, cy, size * 0.12, cx, cy, size * 0.5);
    radial.addColorStop(0.0, 'rgba(2, 6, 18, 0.35)');
    radial.addColorStop(0.75, 'rgba(2, 6, 18, 0.12)');
    radial.addColorStop(1.0, 'rgba(2, 6, 18, 0.0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Мягкая радиальная контактная тень под бочками, шинами и вертолётом
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.48);
    grad.addColorStop(0.0, 'rgba(2, 6, 18, 0.92)');
    grad.addColorStop(0.52, 'rgba(2, 6, 18, 0.62)');
    grad.addColorStop(0.80, 'rgba(2, 6, 18, 0.22)');
    grad.addColorStop(1.0, 'rgba(2, 6, 18, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false
  });
  cachedContactShadowMats[key] = mat;
  return mat;
}

let cachedHazardStripeMat = null;
function getHazardStripeMaterial() {
  if (cachedHazardStripeMat) return cachedHazardStripeMat;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');

  // Контрастная военная жёлто-чёрная предупреждающая полоса
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = '#0f172a';
  const stripeW = 36;
  for (let x = -64; x < c.width + 64; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - 44, c.height);
    ctx.lineTo(x - 44, c.height);
    ctx.closePath();
    ctx.fill();
  }

  // Тёмная верхняя и нижняя кромка для чёткого контраста
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fillRect(0, 0, c.width, 6);
  ctx.fillRect(0, c.height - 6, c.width, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;

  cachedHazardStripeMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.36,
    metalness: 0.25
  });
  return cachedHazardStripeMat;
}

function drawObstacleHpCanvas(ctx, canvas, hp, bigContainer = false) {
  const val = Math.max(0, Math.ceil(hp));
  const text = formatBigNumber(val);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  // Плотная тактическая подложка-плашка на контейнерах для мгновенной читаемости
  if (bigContainer) {
    const padX = 36;
    const padY = 26;
    const w = canvas.width - padX * 2;
    const h = canvas.height - padY * 2;
    const r = 34;
    ctx.beginPath();
    ctx.moveTo(padX + r, padY);
    ctx.lineTo(padX + w - r, padY);
    ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
    ctx.lineTo(padX + w, padY + h - r);
    ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
    ctx.lineTo(padX + r, padY + h);
    ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
    ctx.lineTo(padX, padY + r);
    ctx.quadraticCurveTo(padX, padY, padX + r, padY);
    ctx.closePath();

    ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();
  }

  let fontSize = bigContainer ? 184 : 156;
  if (text.length >= 6) {
    fontSize = bigContainer ? 124 : 108;
  } else if (text.length >= 5) {
    fontSize = bigContainer ? 144 : 126;
  } else if (text.length >= 4) {
    fontSize = bigContainer ? 162 : 140;
  }
  ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Глубокая тень + жирная чёрная обводка в духе viral-ad (без выжигания bloom-ом)
  ctx.shadowColor = 'rgba(2, 6, 23, 0.96)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 7;
  ctx.lineWidth = bigContainer ? 34 : 28;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 56);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const grad = ctx.createLinearGradient(0, 36, 0, canvas.height - 36);
  grad.addColorStop(0, '#f1f5f9');
  grad.addColorStop(0.65, '#e2e8f0');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 56);
  ctx.restore();
}

function createRewardShowcase(reward, scalePad = 1.0, isContainer = false) {
  const showcase = new THREE.Group();
  const type = reward?.type;

  // Усиленный сине-голубой голографический пьедестал + физическая база-эмиттер
  const padGroup = new THREE.Group();
  padGroup.scale.setScalar(scalePad);

  const pedestalBase = new THREE.Mesh(GEO.holoPedestalBase, MAT.holoPedestalMetal);
  pedestalBase.position.y = -0.44;
  pedestalBase.castShadow = true;
  pedestalBase.receiveShadow = true;
  padGroup.add(pedestalBase);

  const pedestalCollar = new THREE.Mesh(GEO.holoPedestalCollar, MAT.holoPedestalCollar);
  pedestalCollar.position.y = -0.34;
  padGroup.add(pedestalCollar);

  const disc = new THREE.Mesh(GEO.holoPadDisc, MAT.holoCyanDisc);
  disc.position.y = -0.32;
  padGroup.add(disc);

  const outerRing = new THREE.Mesh(GEO.holoPadOuter, MAT.holoCyanRing);
  outerRing.position.y = -0.31;
  padGroup.add(outerRing);

  const midRing = new THREE.Mesh(GEO.holoPadMid, MAT.holoCyanRing);
  midRing.position.y = -0.30;
  padGroup.add(midRing);

  const coreRing = new THREE.Mesh(GEO.holoPadCoreRing, MAT.holoCoreRing);
  coreRing.position.y = -0.29;
  padGroup.add(coreRing);

  const beamOuter = new THREE.Mesh(GEO.holoBeamOuter, MAT.holoBeamOuter);
  beamOuter.position.y = 0.78;
  padGroup.add(beamOuter);

  const beamInner = new THREE.Mesh(GEO.holoBeamInner, MAT.holoBeamInner);
  beamInner.position.y = 0.82;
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
    // Глубокий индустриальный горчично-охровый металл без выгорания в белый
    const containerTex = getContainerTextures('#a66812');
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xe6c896,
      map: containerTex?.map ?? null,
      bumpMap: containerTex?.bumpMap ?? null,
      bumpScale: 0.14,
      roughnessMap: containerTex?.roughnessMap ?? null,
      roughness: 0.64,
      metalness: 0.22,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    // Плотная контактная тень под основанием контейнера (y = 0.02)
    const contactShadow = new THREE.Mesh(GEO.obstacleShadowRect, getContactShadowMaterial('rect', 0.64));
    contactShadow.position.set(0, 0.02, 0);
    group.add(contactShadow);

    // Основной массивный рифлёный морской контейнер (4.1 x 2.5 x 4.8)
    const body = new THREE.Mesh(GEO.containerBody, hitMat);
    body.position.y = 1.25;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 8 массивных скошенных стальных угловых бамперов (beveled steel corner frames)
    for (const sx of [-1, 1]) {
      for (const sy of [0.18, 2.34]) {
        for (const sz of [-1, 1]) {
          const corner = new THREE.Mesh(GEO.containerCorner, MAT.containerCorner);
          corner.position.set(sx * 2.04, sy, sz * 2.38);
          corner.castShadow = true;
          group.add(corner);

          const bevel = new THREE.Mesh(GEO.containerCornerBevel, MAT.containerCornerAccent);
          bevel.position.set(sx * 2.06, sy, sz * 2.40);
          bevel.rotation.y = Math.PI / 8;
          group.add(bevel);
        }
      }
      // 4 усиленных вертикальных угловых стойки каркаса
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(GEO.containerPost, MAT.containerFrameSteel);
        post.position.set(sx * 2.04, 1.26, sz * 2.38);
        post.castShadow = true;
        group.add(post);
      }
      // Продольные верхние и нижние стальные балки по бокам
      for (const sy of [0.14, 2.40]) {
        const railZ = new THREE.Mesh(GEO.containerRailZ, MAT.containerFrameSteel);
        railZ.position.set(sx * 2.04, sy, 0);
        group.add(railZ);
      }
    }

    // Поперечные верхние и нижние стальные балки спереди и сзади
    for (const sz of [-1, 1]) {
      for (const sy of [0.14, 2.40]) {
        const railX = new THREE.Mesh(GEO.containerRailX, MAT.containerFrameSteel);
        railX.position.set(0, sy, sz * 2.38);
        group.add(railX);
      }
    }

    // Контрастные военные жёлто-чёрные предупреждающие полосы (спереди, сзади и по бокам)
    const hazardMat = getHazardStripeMaterial();
    for (const sy of [0.36, 2.18]) {
      const frontHazard = new THREE.Mesh(GEO.containerHazardFront, hazardMat);
      frontHazard.position.set(0, sy, 2.43);
      group.add(frontHazard);

      const backHazard = new THREE.Mesh(GEO.containerHazardFront, hazardMat);
      backHazard.position.set(0, sy, -2.43);
      backHazard.rotation.y = Math.PI;
      group.add(backHazard);
    }
    for (const sx of [-1, 1]) {
      const sideHazard = new THREE.Mesh(GEO.containerHazardSide, hazardMat);
      sideHazard.position.set(sx * 2.08, 0.36, 0);
      sideHazard.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(sideHazard);
    }

    // Рёбра жёсткости на крыше контейнера
    for (let z = -2.0; z <= 2.01; z += 0.5) {
      const rib = new THREE.Mesh(GEO.containerRib, MAT.containerFrameSteel);
      rib.position.set(0, 2.55, z);
      group.add(rib);
    }

    // Дверные запорные штанги на переднем торце
    for (const lx of [-1.52, -1.04, 1.04, 1.52]) {
      const bar = new THREE.Mesh(GEO.containerLockBar, MAT.containerCornerAccent);
      bar.position.set(lx, 1.25, 2.45);
      group.add(bar);
    }

    labelY = 1.28;
    labelZ = 2.54;
    labelScale = [3.25, 1.62];
    rewardY = 3.04;
    rewardPadScale = 1.42;
  } else if (kind === 'tire_stack') {
    const tireTex = getTireTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: tireTex.map,
      bumpMap: tireTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.86,
      metalness: 0.08,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    const tireShadow = new THREE.Mesh(GEO.obstacleShadowTires, getContactShadowMaterial('circle', 0.56));
    tireShadow.position.set(0, 0.02, 0);
    group.add(tireShadow);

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
      color: 0xdbeafe,
      map: snowTex.map,
      bumpMap: snowTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.78,
      metalness: 0.04,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    const snowShadow = new THREE.Mesh(GEO.obstacleShadowSnow, getContactShadowMaterial('circle', 0.52));
    snowShadow.position.set(0, 0.02, 0);
    group.add(snowShadow);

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
    // 'barrel' — военная бочка с PBR-текстурами, стальными ободами и контактной тенью
    const barrelTex = getBarrelTextures();
    hitMat = new THREE.MeshStandardMaterial({
      color: 0xdcd2c4,
      map: barrelTex.map,
      bumpMap: barrelTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.56,
      metalness: 0.28,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    const barrelShadow = new THREE.Mesh(GEO.obstacleShadowBarrel, getContactShadowMaterial('circle', 0.58));
    barrelShadow.position.set(0, 0.02, 0);
    group.add(barrelShadow);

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
// 5. Детализированный 3D ударный вертолёт AH-64 Apache (Tier 0 / 1 / 2)
// ============================================================================

const APACHE_TIERS = [
  {
    // Tier 0: Tactical Blue
    hull: MAT.heliHull,
    hullDark: MAT.heliHullDark,
    metal: MAT.heliSteel,
    accent: MAT.heliAccent,
    canopy: MAT.heliCanopy,
    blade: MAT.heliRotor,
    bladeTip: MAT.heliRotorTip,
    blur: MAT.heliBlur,
    nozzle: MAT.heliNozzleCyan,
    flame: MAT.heliThrusterFlameCyan,
    spot: MAT.heliBlueSpot,
    lampGlow: MAT.heliBlueGlow,
    ring: MAT.heliBlueRing,
    ringOuter: null,
    disc: MAT.heliBlueDisc,
    hasLongbow: false,
    hasWingThrusters: false,
    dualCoaxial: false
  },
  {
    // Tier 1: Crimson Assault
    hull: MAT.heliCrimsonHull,
    hullDark: MAT.heliCrimsonDark,
    metal: MAT.heliCrimsonMetal,
    accent: MAT.heliCrimsonAccent,
    canopy: MAT.heliCanopyCrimson,
    blade: MAT.heliSteel,
    bladeTip: MAT.heliCrimsonAccent,
    blur: MAT.heliCrimsonBlur,
    nozzle: MAT.heliNozzleOrange,
    flame: MAT.heliThrusterFlame,
    spot: MAT.heliCrimsonSpot,
    lampGlow: MAT.heliAmberGlow,
    ring: MAT.heliCrimsonRing,
    ringOuter: null,
    disc: MAT.heliCrimsonDisc,
    hasLongbow: false,
    hasWingThrusters: false,
    dualCoaxial: false
  },
  {
    // Tier 2: Mythic Stealth
    hull: MAT.heliStealthHull,
    hullDark: MAT.heliStealthDark,
    metal: MAT.heliStealthBlade,
    accent: MAT.heliStealthGold,
    canopy: MAT.heliCanopyStealth,
    blade: MAT.heliStealthBlade,
    bladeTip: MAT.heliStealthGold,
    blur: MAT.heliStealthBlur,
    nozzle: MAT.heliNozzlePurple,
    flame: MAT.heliThrusterFlamePurple,
    spot: MAT.heliStealthSpot,
    lampGlow: MAT.heliAmberGlow,
    ring: MAT.heliGoldPlasmaRing,
    ringOuter: MAT.heliCrimsonPlasmaRing,
    disc: MAT.heliCrimsonDisc,
    hasLongbow: true,
    hasWingThrusters: true,
    dualCoaxial: true
  }
];

function buildHelicopterRotorAssembly(bladeMat, tipMat, blurMat, accentMat, dualCoaxial = false, hasLongbow = false) {
  const rotorGroup = new THREE.Group();
  rotorGroup.name = 'ApacheMainRotor';

  const hub = new THREE.Mesh(GEO.heliRotorHub, MAT.heliGunMetal);
  hub.castShadow = true;
  rotorGroup.add(hub);

  const levels = dualCoaxial ? [0.02, 0.20] : [0.06];
  for (let li = 0; li < levels.length; li++) {
    const y = levels[li];
    const angleOffset = li * (Math.PI / 4);
    // 2 перекрещенных балки = 4 полноценные лопасти под 90°
    for (let i = 0; i < 2; i++) {
      const a = angleOffset + i * (Math.PI / 2);
      const blade = new THREE.Mesh(GEO.heliRotorBlade, bladeMat);
      blade.position.y = y;
      blade.rotation.y = a;
      blade.castShadow = true;
      rotorGroup.add(blade);

      for (const sign of [-1, 1]) {
        const tip = new THREE.Mesh(GEO.heliRotorTip, tipMat);
        tip.position.set(Math.cos(a) * sign * 1.76, y + 0.004, -Math.sin(a) * sign * 1.76);
        tip.rotation.y = a;
        rotorGroup.add(tip);

        // Внутренняя контрастная тактическая метка на лопасти для читаемости сверху
        const stripe = new THREE.Mesh(GEO.heliRotorStripe, accentMat);
        stripe.position.set(Math.cos(a) * sign * 1.05, y + 0.004, -Math.sin(a) * sign * 1.05);
        stripe.rotation.y = a;
        rotorGroup.add(stripe);
      }
    }
  }

  // Полупрозрачный диск размытия вращения (rotor blur disc)
  const rotorBlur = new THREE.Mesh(GEO.heliRotorBlur, blurMat);
  rotorBlur.position.y = dualCoaxial ? 0.12 : 0.055;
  rotorGroup.add(rotorBlur);

  const blurInner = new THREE.Mesh(GEO.heliRotorBlurInner, blurMat);
  blurInner.position.y = dualCoaxial ? 0.115 : 0.05;
  blurInner.scale.setScalar(0.96);
  rotorGroup.add(blurInner);

  if (hasLongbow) {
    const dome = new THREE.Mesh(GEO.heliLongbowDome, MAT.heliStealthDark);
    dome.position.y = 0.34;
    rotorGroup.add(dome);

    const ring = new THREE.Mesh(GEO.heliLongbowRing, accentMat);
    ring.position.y = 0.34;
    rotorGroup.add(ring);
  }

  rotorGroup.userData.rotorBlur = rotorBlur;
  return rotorGroup;
}

function buildHelicopterTailRotor(bladeMat, blurMat) {
  const tailRotor = new THREE.Group();
  tailRotor.name = 'ApacheTailRotor';

  const hub = new THREE.Mesh(GEO.heliTailRotorHub, MAT.heliGunMetal);
  tailRotor.add(hub);

  // 4-лопастной «ножничный» хвостовой винт Apache (вращается вокруг локальной оси X)
  const scissorAngles = [0, Math.PI / 2, Math.PI / 6, Math.PI / 2 + Math.PI / 6];
  for (let i = 0; i < scissorAngles.length; i++) {
    const blade = new THREE.Mesh(GEO.heliTailRotorBlade, bladeMat);
    blade.rotation.x = scissorAngles[i];
    blade.position.x = i < 2 ? -0.025 : 0.025;
    tailRotor.add(blade);
  }

  const tailBlur = new THREE.Mesh(GEO.heliTailRotorBlur, blurMat);
  tailRotor.add(tailBlur);

  return tailRotor;
}

export function createHelicopterMesh(tier = 0) {
  const group = new THREE.Group();
  const resolvedTier = tier === 2 ? 2 : tier === 1 ? 1 : 0;
  const pal = APACHE_TIERS[resolvedTier];
  group.name = `Apache_Tier${resolvedTier}`;
  // Увеличенный масштаб 1.35x для внушительного силуэта сверху-сзади
  group.scale.setScalar(1.35);

  // Корпус-обёртка (нос направлен строго по -Z, хвост по +Z)
  const body = new THREE.Group();
  body.name = 'ApacheBody';
  group.add(body);

  // 1. Угловатый бронированный фюзеляж
  const hullCore = new THREE.Mesh(GEO.apacheHullCore, pal.hull);
  hullCore.position.set(0, 0.04, 0.05);
  hullCore.castShadow = true;
  hullCore.receiveShadow = true;
  body.add(hullCore);

  const hullSpine = new THREE.Mesh(GEO.apacheHullSpine, pal.hullDark);
  hullSpine.position.set(0, 0.44, 0.22);
  hullSpine.castShadow = true;
  body.add(hullSpine);

  // Верхняя тёмная бронепанель на спине + контрастная тактическая полоса
  const spineArmor = new THREE.Mesh(GEO.apacheSpineArmor, MAT.heliGunMetal);
  spineArmor.position.set(0, 0.59, 0.26);
  body.add(spineArmor);

  const spineStripe = new THREE.Mesh(GEO.apacheTailStripe, MAT.heliTacticalStripe);
  spineStripe.position.set(0, 0.635, 0.56);
  body.add(spineStripe);

  // Носовой обтекатель + прицельный комплекс TADS/PNVS
  const noseCone = new THREE.Mesh(GEO.apacheNoseCone, pal.hull);
  noseCone.position.set(0, -0.04, -1.42);
  noseCone.rotation.z = Math.PI / 6;
  noseCone.scale.set(1.12, 0.78, 1.0);
  noseCone.castShadow = true;
  body.add(noseCone);

  const noseTurret = new THREE.Mesh(GEO.apacheNoseTurret, pal.hullDark);
  noseTurret.position.set(0, -0.08, -1.94);
  body.add(noseTurret);

  for (const lx of [-0.09, 0.09]) {
    const lens = new THREE.Mesh(GEO.apacheNoseLens, pal.accent);
    lens.position.set(lx, -0.08, -2.08);
    body.add(lens);
  }

  // Тандемная ступенчатая кабина с тёмным глянцевым стеклом-фонарём и бронерамой
  const canopyRear = new THREE.Mesh(GEO.apacheCanopyRear, pal.canopy);
  canopyRear.position.set(0, 0.46, -0.44);
  canopyRear.rotation.x = 0.10;
  body.add(canopyRear);

  const canopyFront = new THREE.Mesh(GEO.apacheCanopyFront, pal.canopy);
  canopyFront.position.set(0, 0.30, -1.16);
  canopyFront.rotation.x = 0.26;
  body.add(canopyFront);

  const frameZ = [-0.02, -0.52, -0.94, -1.44];
  const frameY = [0.64, 0.62, 0.46, 0.32];
  for (let i = 0; i < frameZ.length; i++) {
    const rib = new THREE.Mesh(GEO.apacheCanopyFrame, pal.hullDark);
    rib.position.set(0, frameY[i], frameZ[i]);
    if (i >= 2) rib.scale.set(0.86, 1, 1);
    body.add(rib);
  }

  // Боковые бронированные спонсоны (авионика + рёбра акцентов)
  for (const sx of [-1, 1]) {
    const sponson = new THREE.Mesh(GEO.apacheSponson, pal.hullDark);
    sponson.position.set(sx * 0.50, -0.10, -0.22);
    sponson.rotation.z = sx * -0.18;
    sponson.castShadow = true;
    body.add(sponson);

    const accentStrip = new THREE.Mesh(GEO.apacheSponsonBevel, pal.accent);
    accentStrip.position.set(sx * 0.60, -0.06, -0.24);
    accentStrip.scale.set(0.22, 0.36, 0.92);
    body.add(accentStrip);

    // Шасси (стойки + колёса)
    const strut = new THREE.Mesh(GEO.apacheGearStrut, MAT.heliGunMetal);
    strut.position.set(sx * 0.56, -0.34, -0.58);
    strut.rotation.z = sx * -0.38;
    body.add(strut);

    const wheel = new THREE.Mesh(GEO.apacheGearWheel, MAT.heliTire);
    wheel.position.set(sx * 0.66, -0.52, -0.58);
    body.add(wheel);
  }

  // 2. Две турбинные гондолы с раскалёнными соплами
  const exhaustFlames = [];
  for (const sx of [-1, 1]) {
    const turbine = new THREE.Mesh(GEO.apacheTurbinePod, pal.hullDark);
    turbine.position.set(sx * 0.58, 0.30, 0.32);
    turbine.castShadow = true;
    body.add(turbine);

    const intake = new THREE.Mesh(GEO.apacheTurbineIntake, pal.metal);
    intake.position.set(sx * 0.58, 0.30, -0.30);
    body.add(intake);

    const nozzle = new THREE.Mesh(GEO.apacheTurbineNozzle, MAT.heliGunMetal);
    nozzle.position.set(sx * 0.58, 0.30, 0.96);
    body.add(nozzle);

    const nozzleGlow = new THREE.Mesh(GEO.apacheTurbineCore, pal.nozzle);
    nozzleGlow.position.set(sx * 0.58, 0.30, 1.09);
    body.add(nozzleGlow);

    const flame = new THREE.Mesh(GEO.heliThrusterFlame, pal.flame);
    flame.position.set(sx * 0.58, 0.30, 1.38);
    flame.scale.set(0.75, 0.75, 0.85);
    body.add(flame);
    exhaustFlames.push(flame);

    const flameCore = new THREE.Mesh(GEO.heliThrusterCore, MAT.heliThrusterCore);
    flameCore.position.set(sx * 0.58, 0.30, 1.26);
    flameCore.scale.set(0.72, 0.72, 0.78);
    body.add(flameCore);
    exhaustFlames.push(flameCore);
  }

  // 3. Два коротких крыла (stub wings) + блоки НАР (rocket pods) + ракеты Hellfire
  const rocketPods = [];
  let muzzleLeft = null;
  let muzzleRight = null;

  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(GEO.apacheStubWing, pal.hull);
    wing.position.set(sx * 0.96, 0.02, -0.05);
    wing.rotation.z = sx * -0.10;
    wing.rotation.y = sx * 0.14;
    wing.castShadow = true;
    body.add(wing);

    // Тёмный передний бронекант и яркая тактическая полоса сверху крыла (читаемость с высоты)
    const wingEdge = new THREE.Mesh(GEO.apacheWingEdge, pal.hullDark);
    wingEdge.position.set(sx * 0.96, 0.025, -0.32);
    wingEdge.rotation.z = sx * -0.10;
    wingEdge.rotation.y = sx * 0.14;
    body.add(wingEdge);

    const wingStripe = new THREE.Mesh(GEO.apacheWingStripe, MAT.heliTacticalStripe);
    wingStripe.position.set(sx * 1.12, 0.088, -0.05);
    wingStripe.rotation.z = sx * -0.10;
    wingStripe.rotation.y = sx * 0.14;
    body.add(wingStripe);

    // Внутренний пилон + усиленный блок НАР (rocket pod)
    const innerPylon = new THREE.Mesh(GEO.apacheWingPylon, pal.hullDark);
    innerPylon.position.set(sx * 0.86, -0.14, -0.08);
    body.add(innerPylon);

    const podGroup = new THREE.Group();
    podGroup.name = sx < 0 ? 'RocketPodLeft' : 'RocketPodRight';
    podGroup.position.set(sx * 0.86, -0.30, -0.12);

    const podBody = new THREE.Mesh(GEO.heliPodBody, pal.hullDark);
    podBody.castShadow = true;
    podGroup.add(podBody);

    // Контрастные носовое и хвостовое кольца блока НАР
    const podFrontRing = new THREE.Mesh(GEO.heliPodRing, MAT.heliTacticalStripe);
    podFrontRing.position.z = -0.38;
    podGroup.add(podFrontRing);

    const podRearRing = new THREE.Mesh(GEO.heliPodRing, pal.metal);
    podRearRing.position.z = 0.36;
    podGroup.add(podRearRing);

    const podFace = new THREE.Mesh(GEO.heliPodFace, MAT.heliGunMetal);
    podFace.position.z = -0.47;
    podGroup.add(podFace);

    const podAccent = new THREE.Mesh(GEO.heliPodGlow, pal.lampGlow);
    podAccent.scale.setScalar(0.62);
    podAccent.position.z = -0.51;
    podGroup.add(podAccent);

    body.add(podGroup);
    rocketPods.push(podGroup);

    // Внешний пилон + спаренные ракеты Hellfire
    const outerPylon = new THREE.Mesh(GEO.apacheWingPylon, pal.hullDark);
    outerPylon.position.set(sx * 1.30, -0.17, -0.04);
    body.add(outerPylon);

    const rack = new THREE.Mesh(GEO.apacheHellfireRack, MAT.heliGunMetal);
    rack.position.set(sx * 1.30, -0.28, -0.06);
    body.add(rack);

    for (const mx of [-0.075, 0.075]) {
      const mBody = new THREE.Mesh(GEO.apacheHellfireBody, MAT.heliMissileBody);
      mBody.position.set(sx * 1.30 + mx, -0.35, -0.08);
      body.add(mBody);

      const mNose = new THREE.Mesh(GEO.apacheHellfireNose, MAT.heliMissileBand);
      mNose.position.set(sx * 1.30 + mx, -0.35, -0.50);
      body.add(mNose);
    }

    // Якоря стволов/пусковых для эффектов стрельбы
    const muzzleAnchor = new THREE.Object3D();
    muzzleAnchor.name = sx < 0 ? 'MuzzleLeft' : 'MuzzleRight';
    muzzleAnchor.position.set(sx * 0.86, -0.30, -0.58);
    body.add(muzzleAnchor);
    if (sx < 0) muzzleLeft = muzzleAnchor;
    else muzzleRight = muzzleAnchor;

    // Законцовка крыла + навигационный огонь (красный слева, зелёный справа)
    const tipFin = new THREE.Mesh(GEO.apacheWingtipFin, pal.hullDark);
    tipFin.position.set(sx * 1.50, 0.01, 0.0);
    tipFin.rotation.z = sx * -0.18;
    body.add(tipFin);

    const navLight = new THREE.Mesh(GEO.apacheSearchlightLamp, sx < 0 ? MAT.navRed : MAT.navGreen);
    navLight.scale.setScalar(0.55);
    navLight.position.set(sx * 1.54, 0.04, -0.14);
    body.add(navLight);

    // Tier 2: крыльевые стелс-трастеры с золотым ободом
    if (pal.hasWingThrusters) {
      const nacelle = new THREE.Mesh(GEO.heliThrusterNacelle, pal.metal);
      nacelle.position.set(sx * 1.58, -0.04, 0.10);
      body.add(nacelle);

      const goldTrim = new THREE.Mesh(GEO.heliPodGlow, pal.accent);
      goldTrim.scale.setScalar(0.75);
      goldTrim.position.set(sx * 1.58, -0.04, -0.22);
      body.add(goldTrim);

      const wFlame = new THREE.Mesh(GEO.heliThrusterFlame, pal.flame);
      wFlame.position.set(sx * 1.58, -0.04, 0.62);
      wFlame.scale.set(0.65, 0.65, 0.72);
      body.add(wFlame);
      exhaustFlames.push(wFlame);
    }
  }

  // 4. Носовая автопушка M230 (30mm Chain Gun) под кабиной
  const gunGroup = new THREE.Group();
  gunGroup.name = 'ApacheM230Gun';
  gunGroup.position.set(0, -0.38, -1.06);

  const gunYoke = new THREE.Mesh(GEO.apacheGunYoke, pal.hullDark);
  gunGroup.add(gunYoke);

  const gunReceiver = new THREE.Mesh(GEO.apacheGunReceiver, MAT.heliGunMetal);
  gunReceiver.position.set(0, -0.10, -0.14);
  gunGroup.add(gunReceiver);

  const gunBarrel = new THREE.Mesh(GEO.apacheGunBarrel, pal.metal);
  gunBarrel.position.set(0, -0.11, -0.72);
  gunGroup.add(gunBarrel);

  body.add(gunGroup);

  // 5. Хвостовая балка + T-образный киль/стабилизатор
  const tailBoom = new THREE.Mesh(GEO.apacheTailBoom, pal.hull);
  tailBoom.position.set(0, 0.20, 1.54);
  tailBoom.rotation.x = -0.10;
  tailBoom.castShadow = true;
  body.add(tailBoom);

  const tailFin = new THREE.Mesh(GEO.apacheTailFin, pal.hullDark);
  tailFin.position.set(0, 0.54, 2.24);
  tailFin.rotation.x = -0.24;
  tailFin.castShadow = true;
  body.add(tailFin);

  const tailStab = new THREE.Mesh(GEO.apacheTailStab, pal.hull);
  tailStab.position.set(0, 0.90, 2.34);
  tailStab.castShadow = true;
  body.add(tailStab);

  // Полоса акцента на T-стабилизаторе
  const stabTrim = new THREE.Mesh(GEO.apacheTailStab, pal.accent);
  stabTrim.position.set(0, 0.945, 2.34);
  stabTrim.scale.set(0.92, 0.35, 0.38);
  body.add(stabTrim);

  // 6. Несущий 4-лопастной винт + хвостовой винт
  const rotorMast = new THREE.Mesh(GEO.heliRotorMast, MAT.heliGunMetal);
  rotorMast.position.set(0, 0.72, 0.04);
  body.add(rotorMast);

  const mainRotor = buildHelicopterRotorAssembly(
    pal.blade,
    pal.bladeTip,
    pal.blur,
    pal.accent,
    pal.dualCoaxial,
    pal.hasLongbow
  );
  mainRotor.position.set(0, 0.92, 0.04);
  if (resolvedTier === 1) mainRotor.scale.setScalar(1.04);
  else if (resolvedTier === 2) mainRotor.scale.setScalar(1.08);
  body.add(mainRotor);

  const tailRotor = buildHelicopterTailRotor(pal.blade, pal.blur);
  tailRotor.position.set(-0.18, 0.62, 2.22);
  body.add(tailRotor);

  // 7. Тактический носовой прожектор (полупрозрачный световой конус вниз-вперёд)
  const searchlight = new THREE.Group();
  searchlight.name = 'ApacheSearchlight';
  searchlight.position.set(0, -0.22, -1.78);

  const lamp = new THREE.Mesh(GEO.apacheSearchlightLamp, pal.lampGlow);
  searchlight.add(lamp);

  const spotCone = new THREE.Mesh(GEO.heliSpotCone, pal.spot);
  // Наклон вниз-вперёд по -Z
  spotCone.position.set(0, -1.55, -1.05);
  spotCone.rotation.x = 0.58;
  searchlight.add(spotCone);
  body.add(searchlight);

  // 8. Деликатное тактическое кольцо + мягкая тёмная тень под корпусом (совместимость с auraRing в game.js)
  const auraGroup = new THREE.Group();
  auraGroup.position.set(0, -0.78, 0);

  const heliShadow = new THREE.Mesh(GEO.heliShadowDisc, getContactShadowMaterial('circle', 0.42));
  heliShadow.position.y = -0.06;
  auraGroup.add(heliShadow);

  const auraInner = new THREE.Mesh(GEO.heliGlowRing, pal.ring);
  auraGroup.add(auraInner);

  if (pal.ringOuter) {
    const auraOuter = new THREE.Mesh(GEO.heliGlowRingOuter, pal.ringOuter);
    auraOuter.position.y = -0.02;
    auraGroup.add(auraOuter);
  }

  const auraDisc = new THREE.Mesh(GEO.heliGlowDisc, pal.disc);
  auraDisc.position.y = -0.03;
  auraGroup.add(auraDisc);
  group.add(auraGroup);

  const rotorBlur = mainRotor.userData.rotorBlur;

  function animateHeli(dt, time = 0, vx = 0) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    mainRotor.rotation.y += 32 * safeDt;
    tailRotor.rotation.x += 44 * safeDt;
    auraGroup.rotation.y += 2.6 * safeDt;

    // Реалистичный динамичный крен (bank) и тангаж (pitch)
    const targetBank = THREE.MathUtils.clamp(-vx * 0.048, -0.28, 0.28);
    const targetPitch = -0.14 + Math.sin(time * 2.8) * 0.045;
    const lerpFactor = Math.min(1, safeDt * 10);
    group.rotation.z += (targetBank - group.rotation.z) * lerpFactor;
    group.rotation.x += (targetPitch - group.rotation.x) * lerpFactor;

    // Мерцание сопел турбин и пульсация прожектора
    const flicker = 0.86 + Math.sin(time * 38) * 0.14;
    for (let i = 0; i < exhaustFlames.length; i++) {
      exhaustFlames[i].scale.z = 0.72 + flicker * 0.28;
    }
    if (rotorBlur) {
      rotorBlur.scale.setScalar(0.98 + Math.sin(time * 24) * 0.02);
    }
    spotCone.rotation.x = 0.58 + Math.sin(time * 1.9) * 0.04;
  }

  group.userData = {
    is25D: false,
    tier: resolvedTier,
    mainRotor,
    tailRotor,
    rotorBlur,
    muzzleLeft,
    muzzleRight,
    rocketPods,
    searchlight,
    auraRing: auraGroup,
    animateHeli,
    dispose() {
      // Все геометрии и материалы переиспользуются из GEO/MAT (zero-leak shared pool)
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
  },
  toxic_mutant: {
    spriteKey: 'boss_toxic_mutant',
    auraColor: 0x84cc16,
    innerAuraColor: 0x22c55e,
    scale: 1.12
  },
  orbital_mech: {
    spriteKey: 'boss_orbital_mech',
    auraColor: 0x38bdf8,
    innerAuraColor: 0x818cf8,
    scale: 1.15
  },
  neon_samurai: {
    spriteKey: 'boss_neon_samurai',
    auraColor: 0xec4899,
    innerAuraColor: 0x22d3ee,
    scale: 1.14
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
