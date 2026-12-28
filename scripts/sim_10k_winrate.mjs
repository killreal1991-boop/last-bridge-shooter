import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WEAPONS, RUN_SPEED, BRIDGE_WIDTH } from '../src/config.js';
import { getLevelConfig, getLevelDifficultyScale, getEnemySpeedMult } from '../src/levels.js';
import * as meta from '../src/meta.js';

const {
  ensureMetaFields,
  getFullPlayerStats,
  getPlayerPower,
  getRecommendedPower,
  getAdaptiveChallengeProfile,
  HERO_DEFS
} = meta;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Parse CLI args
const args = process.argv.slice(2);
let mode = 'before';
let maxLevel = 10000;
let step = 1;
for (const arg of args) {
  if (arg.startsWith('--mode=')) mode = arg.split('=')[1];
  else if (arg.startsWith('--max=')) maxLevel = Math.max(1, parseInt(arg.split('=')[1], 10) || 10000);
  else if (arg.startsWith('--step=')) step = Math.max(1, parseInt(arg.split('=')[1], 10) || 1);
}

const isAfterMode = mode === 'after';
const hasLiveDirector = isAfterMode && typeof meta.computeLiveWaveDirective === 'function';
const computeLiveMiniBossHp =
  isAfterMode && typeof meta.computeLiveMiniBossHp === 'function'
    ? meta.computeLiveMiniBossHp
    : null;

// Deterministic fast PRNG (Mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Enemy archetype parameters from src/game.js
const ENEMY_ARCHETYPES = {
  raider: { speedMult: 1.0, hpMult: 1.0, heavy: false },
  shield: { speedMult: 0.72, hpMult: 2.2, heavy: true },
  runner: { speedMult: 1.42, hpMult: 0.6, heavy: false },
  cyber: { speedMult: 1.06, hpMult: 1.08, heavy: false },
  desert: { speedMult: 1.1, hpMult: 0.95, heavy: false },
  lava: { speedMult: 0.92, hpMult: 1.28, heavy: true },
  hazmat: { speedMult: 0.96, hpMult: 1.22, heavy: true },
  astro: { speedMult: 1.05, hpMult: 1.12, heavy: false },
  arctic: { speedMult: 1.02, hpMult: 1.1, heavy: false },
  mixed: { speedMult: 1.02, hpMult: 1.22, heavy: false }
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

// Fast save builder for a given progression parameter p (0..10000) and profile type
function buildSaveAtParam(levelId, p, profileType) {
  const ip = Math.max(0, Math.round(p));
  const outLvl = Math.min(1000, Math.floor(ip * 0.14));
  const heroLvl = Math.min(1000, Math.max(1, Math.floor(ip * 0.18)));

  let heroSquad;
  let activeHero;
  let unlockedHeroes;
  let heroLevels = {};
  let heroRarities = {};
  let droneLevel = 0;

  if (profileType === 'mythic_over') {
    heroSquad = ['omega_zero', 'titan_mech', 'valkyrie'];
    activeHero = 'omega_zero';
    unlockedHeroes = ['vector', 'pyro', 'sniper', 'frost', 'titan_mech', 'valkyrie', 'omega_zero'];
    heroLevels = {
      omega_zero: Math.max(1, heroLvl),
      titan_mech: Math.max(1, heroLvl),
      valkyrie: Math.max(1, Math.floor(heroLvl * 0.85))
    };
    heroRarities = { omega_zero: 4, titan_mech: 3, valkyrie: 3 };
    droneLevel = Math.max(5, Math.min(10000, Math.floor(ip * 0.15) + 5));
  } else if (profileType === 'overpower') {
    if (levelId >= 25) {
      heroSquad = ['titan_mech', 'sniper', 'frost'];
      activeHero = 'titan_mech';
      unlockedHeroes = ['vector', 'pyro', 'sniper', 'frost', 'titan_mech'];
      heroRarities = { titan_mech: 3, sniper: 2, frost: 2 };
    } else if (levelId >= 10) {
      heroSquad = ['sniper', 'frost', 'pyro'];
      activeHero = 'sniper';
      unlockedHeroes = ['vector', 'pyro', 'sniper', 'frost'];
      heroRarities = { sniper: 2, frost: 2, pyro: 1 };
    } else {
      heroSquad = ['pyro', 'vector'];
      activeHero = 'pyro';
      unlockedHeroes = ['vector', 'pyro'];
      heroRarities = { pyro: 1, vector: 0 };
    }
    for (const hid of heroSquad) heroLevels[hid] = Math.max(1, heroLvl);
    droneLevel = levelId >= 5 ? Math.min(10000, Math.max(1, Math.floor(ip * 0.1))) : 0;
  } else if (profileType === 'normal') {
    if (levelId >= 15) {
      heroSquad = ['sniper', 'frost', 'pyro'];
      activeHero = 'sniper';
      unlockedHeroes = ['vector', 'pyro', 'sniper', 'frost'];
      heroRarities = { sniper: 2, frost: 2, pyro: 1 };
    } else if (levelId >= 5) {
      heroSquad = ['pyro', 'vector'];
      activeHero = 'pyro';
      unlockedHeroes = ['vector', 'pyro'];
      heroRarities = { pyro: 1, vector: 0 };
    } else {
      heroSquad = ['vector'];
      activeHero = 'vector';
      unlockedHeroes = ['vector'];
      heroRarities = { vector: 0 };
    }
    for (const hid of heroSquad) heroLevels[hid] = Math.max(1, heroLvl);
    droneLevel = levelId >= 8 ? Math.min(10000, Math.max(1, Math.floor(ip * 0.08))) : 0;
  } else {
    // under: no legendaries/mythics
    if (levelId >= 12) {
      heroSquad = ['pyro', 'vector'];
      activeHero = 'pyro';
      unlockedHeroes = ['vector', 'pyro'];
      heroRarities = { pyro: 1, vector: 0 };
    } else {
      heroSquad = ['vector'];
      activeHero = 'vector';
      unlockedHeroes = ['vector'];
      heroRarities = { vector: 0 };
    }
    for (const hid of heroSquad) heroLevels[hid] = Math.max(1, Math.floor(heroLvl * 0.7));
    droneLevel = 0;
  }

  const rawSave = {
    level: levelId,
    bestLevel: levelId,
    unlockedLevel: levelId,
    coins: 0,
    blueprints: 0,
    xp: Math.min(10000, levelId * 60),
    startSquadLevel: Math.min(10000, Math.floor(ip * 0.65)),
    damageLevel: Math.min(10000, ip),
    fireRateLevel: Math.min(10000, Math.floor(ip * 0.6)),
    critLevel: Math.min(10000, Math.floor(ip * 0.4)),
    armorLevel: Math.min(10000, Math.floor(ip * 0.4)),
    incomeLevel: Math.min(10000, Math.floor(ip * 0.25)),
    droneLevel,
    activeHero,
    heroSquad,
    unlockedHeroes,
    heroLevels,
    heroRarities,
    outpost: {
      hq: outLvl,
      barracks: outLvl,
      factory: outLvl,
      hangar: Math.min(1000, Math.floor(outLvl * 0.7)),
      reactor: Math.min(1000, Math.floor(outLvl * 0.7)),
      depot: Math.min(1000, Math.floor(outLvl * 0.5))
    },
    selectedPerk: 'none'
  };

  return ensureMetaFields(rawSave);
}

// Calibrate progression parameter p via fast binary search so playerPower / recPower matches targetRatio
const prevParamByProfile = {
  under: 0,
  normal: 0,
  overpower: 1,
  mythic_over: 1
};

function makeCalibratedProfile(levelId, profileType, targetRatio) {
  const recPower = getRecommendedPower(levelId);
  const targetPower = recPower * targetRatio;

  // Use monotonicity across levels to narrow bracket quickly
  let lo = Math.max(0, Math.floor(prevParamByProfile[profileType] * 0.85));
  let hi = Math.min(10000, Math.max(lo + 16, Math.ceil(prevParamByProfile[profileType] * 1.35) + 12));

  let saveLo = buildSaveAtParam(levelId, lo, profileType);
  let powLo = getPlayerPower(saveLo);
  if (powLo > targetPower && lo > 0) {
    lo = 0;
    saveLo = buildSaveAtParam(levelId, 0, profileType);
    powLo = getPlayerPower(saveLo);
  }
  if (powLo >= targetPower) {
    prevParamByProfile[profileType] = lo;
    return { save: saveLo, playerPower: powLo, recPower };
  }

  let saveHi = buildSaveAtParam(levelId, hi, profileType);
  let powHi = getPlayerPower(saveHi);
  while (powHi < targetPower && hi < 10000) {
    lo = hi;
    powLo = powHi;
    saveLo = saveHi;
    hi = Math.min(10000, Math.max(hi * 2, hi + 32));
    saveHi = buildSaveAtParam(levelId, hi, profileType);
    powHi = getPlayerPower(saveHi);
  }

  if (powHi <= targetPower) {
    prevParamByProfile[profileType] = hi;
    return { save: saveHi, playerPower: powHi, recPower };
  }

  // Binary search in [lo, hi]
  let bestSave = saveHi;
  let bestPow = powHi;
  let bestP = hi;
  for (let iter = 0; iter < 14 && hi - lo > 1; iter++) {
    const mid = (lo + hi) >> 1;
    const s = buildSaveAtParam(levelId, mid, profileType);
    const p = getPlayerPower(s);
    if (p < targetPower) {
      lo = mid;
      powLo = p;
      saveLo = s;
    } else {
      hi = mid;
      bestPow = p;
      bestSave = s;
      bestP = mid;
    }
  }
  if (Math.abs(powLo - targetPower) < Math.abs(bestPow - targetPower)) {
    bestSave = saveLo;
    bestPow = powLo;
    bestP = lo;
  }
  prevParamByProfile[profileType] = bestP;
  return { save: bestSave, playerPower: bestPow, recPower };
}

function effectiveSquadCount(squadCount) {
  return squadCount <= 35
    ? squadCount
    : Math.min(squadCount, 35 + Math.pow(squadCount - 35, 0.72) * 2.2);
}

// Simulate a single run on levelConfig for a calibrated save
function simulateRun(levelCfg, save, profileType, seed) {
  const rng = makeRng(seed);
  const stats = getFullPlayerStats(save);
  const cp = getAdaptiveChallengeProfile(save, levelCfg.id);

  const bulletRange = isAfterMode ? 36 : 27;
  const enemyAggroRange = isAfterMode ? 38 : 52;
  const halfLane = BRIDGE_WIDTH / 4; // 2.3
  const levelId = levelCfg.id;
  const trackLength = Math.max(120, levelCfg.length || 285);
  const baseLevelSpeedMult = levelCfg.enemySpeedMult || getEnemySpeedMult(levelId);
  const adaptiveSpeedMult = cp.enemySpeedMult || 1.0;

  let squadCount = Math.max(1, stats.startSquad);
  const startSquad = squadCount;
  let weaponId = 'pistol';
  let hasMoto = false;
  let heliTimer = 0;
  let heliRocketCd = 0.8;
  let overdriveCharge = 0;
  let overdriveTimer = 0;
  let playerX = 0;
  let playerZ = 0;
  let elapsed = 0;
  let roadSlowTimer = 0;

  // Hero skill setup
  const heroDefs = Array.isArray(stats.heroSquadDefs) && stats.heroSquadDefs.length > 0
    ? stats.heroSquadDefs
    : [{ id: 'vector', baseRarity: 0, skillCooldown: 2.5, skillType: 'twin_plasma' }];

  let legendaryCount = 0;
  let mythicCount = 0;
  const heroTimers = new Float64Array(heroDefs.length);
  for (let i = 0; i < heroDefs.length; i++) {
    const r = heroDefs[i]?.baseRarity ?? 0;
    if (r >= 4) mythicCount++;
    else if (r === 3) legendaryCount++;
    heroTimers[i] = 0.8 + i * 0.4;
  }

  // Drones setup
  const droneCount = stats.droneCount || 0;
  const droneDamageMult = stats.droneDamageMult || 1;
  const droneShieldCdMax = stats.droneShieldCooldown || 15;
  let droneShieldCd = droneCount >= 3 ? 0 : 9999;
  let droneAssaultTimer = 0.3;
  let droneBomberTimer = 1.2;

  // realHeroDps at level start (exact formula from src/game.js _spawnLevelShots)
  const initWeapon = WEAPONS.pistol;
  const critChance = Math.max(0, Math.min(1, stats.critChance || 0));
  const critMult = 1 + critChance * Math.max(0, (stats.critMultiplier || 2.0) - 1);
  const heroSkillMult = 1 + legendaryCount * 0.22 + mythicCount * 0.45;
  const initRealHeroDps = Math.max(
    8,
    (initWeapon.damage || 1) *
      (initWeapon.pellets || 1) *
      stats.damageMult *
      ((initWeapon.fireRate || 4) * stats.fireRateMult) *
      effectiveSquadCount(startSquad) *
      critMult *
      heroSkillMult
  );

  const getProgressiveObjectHp = (rawBaseHp, shotZ, factor = 1.0) => {
    const baseHp = Math.max(1, Math.round(rawBaseHp || 20));
    const progress = Math.min(1, Math.max(0, Math.abs(shotZ || 0) / trackLength));
    let durationMult;
    if (isAfterMode) {
      if (progress < 0.25) durationMult = 0.28 + progress * 1.1;
      else if (progress < 0.58) durationMult = 1.05 + progress * 2.4;
      else durationMult = 2.2 + progress * 2.8;
    } else {
      if (progress < 0.22) durationMult = 0.45 + progress * 1.8;
      else if (progress < 0.58) durationMult = 1.2 + progress * 3.0;
      else durationMult = 2.6 + progress * 3.2;
    }
    return Math.max(baseHp, Math.round(initRealHeroDps * durationMult * factor));
  };

  const staticEnemyHpMult = Math.max(0.35, Number.isFinite(cp.hpMult) ? cp.hpMult : 1);
  const staticBossHpMult = Math.max(0.35, Number.isFinite(cp.bossHpMult) ? cp.bossHpMult : 1);
  const staticHordeCountMult = Math.max(0.45, Number.isFinite(cp.hordeCountMult) ? cp.hordeCountMult : 1);

  // Build compact runtime entities from level shots
  const waves = [];
  const miniBosses = [];
  const obstacles = [];
  const hazards = [];
  const gateCascades = [];
  const gatePairs = [];
  let boss = null;

  for (const shot of levelCfg.shots || []) {
    if (shot.type === 'gate_cascade') {
      const count = Math.max(1, shot.count || 8);
      const stepZ = shot.stepZ ?? 2.2;
      const zStart = shot.zStart ?? shot.z ?? -16;
      const x = shot.side === 'left' ? -halfLane : halfLane;
      gateCascades.push({
        x,
        zStart,
        zEnd: zStart - (count - 1) * stepZ,
        stepZ,
        remaining: count,
        value: shot.value ?? 1,
        nextZ: zStart
      });
    } else if (shot.type === 'gate_pair') {
      gatePairs.push({
        z: shot.z,
        active: true,
        left: { ...shot.left, curValue: shot.left.value, shotAccum: 0 },
        right: { ...shot.right, curValue: shot.right.value, shotAccum: 0 }
      });
    } else if (shot.type === 'obstacle_row') {
      for (const item of shot.items || []) {
        const hp = getProgressiveObjectHp(item.hp || 25, shot.z, 1.0);
        obstacles.push({
          kind: item.kind,
          x: item.x,
          z: shot.z,
          hp,
          maxHp: hp,
          reward: item.reward,
          alive: true
        });
      }
    } else if (shot.type === 'hazard_row') {
      for (const item of shot.items || []) {
        const kind = item.kind;
        if (kind === 'explosive_barrel' || kind === 'enemy_turret' || kind === 'rolling_barrel') {
          const factor = kind === 'explosive_barrel' ? 0.65 : 1.0;
          const hp = getProgressiveObjectHp(item.hp || 50, shot.z, factor);
          hazards.push({
            kind,
            x: item.x || 0,
            z: shot.z,
            hp,
            destructible: true,
            fireTimer: 0.6,
            fireRate: item.fireRate || 1.4,
            speed: item.speed || 6.5,
            blastRadius: item.blastRadius || 4.2,
            alive: true
          });
        } else if (kind === 'road_crack' || kind === 'barricade' || kind === 'drone_pickup') {
          hazards.push({
            kind,
            x: item.x || 0,
            z: shot.z,
            hp: 0,
            destructible: false,
            alive: true
          });
        }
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
      const rawBossHp = shot.bossHp ?? shot.hp ?? 200;
      const arch = ENEMY_ARCHETYPES[shot.enemyType] || ENEMY_ARCHETYPES.raider;
      const mbObj = {
        x: laneX,
        z: shot.z,
        rawHp: rawBossHp,
        hp: Math.max(1, Math.round(rawBossHp * staticEnemyHpMult * 1.1)),
        speedMult: 1.0,
        frostSlowTimer: 0,
        contactTimer: 0,
        spawnedLive: !isAfterMode,
        alive: true
      };
      miniBosses.push(mbObj);

      const rawCount = shot.count || 70;
      const rawBaseHp = shot.enemyHp || 5;
      const count = Math.min(160, Math.max(1, Math.round(rawCount * staticHordeCountMult)));
      const hpPerEnemy = Math.max(1, Math.round(rawBaseHp * arch.hpMult * staticEnemyHpMult));
      waves.push({
        x: laneX,
        zFront: shot.z - 2.1,
        depth: shot.depth ?? 13.5,
        spreadX: shot.spreadX ?? 2.0,
        rawCount,
        rawBaseHp,
        archHpMult: arch.hpMult,
        rawEnemyHp: rawBaseHp * arch.hpMult,
        isMiniBossHorde: true,
        count,
        totalCount: count,
        hpPerEnemy,
        frontHp: hpPerEnemy,
        speedMult: arch.speedMult,
        heavy: arch.heavy,
        frostSlowTimer: 0,
        spawnedLive: !hasLiveDirector,
        alive: true
      });
    } else if (shot.type === 'enemy_wave') {
      const arch = ENEMY_ARCHETYPES[shot.enemyType] || ENEMY_ARCHETYPES.raider;
      const rawCount = shot.count || 40;
      const rawBaseHp = shot.hp || 5;
      const count = Math.min(160, Math.max(1, Math.round(rawCount * staticHordeCountMult)));
      const hpPerEnemy = Math.max(1, Math.round(rawBaseHp * arch.hpMult * staticEnemyHpMult));
      waves.push({
        x: shot.laneX ?? 0,
        zFront: shot.z,
        depth: shot.depth ?? Math.max(8, count * 0.16),
        spreadX: shot.spreadX ?? 3.4,
        rawCount,
        rawBaseHp,
        archHpMult: arch.hpMult,
        rawEnemyHp: rawBaseHp * arch.hpMult,
        isMiniBossHorde: false,
        count,
        totalCount: count,
        hpPerEnemy,
        frontHp: hpPerEnemy,
        speedMult: arch.speedMult,
        heavy: arch.heavy,
        frostSlowTimer: 0,
        spawnedLive: !hasLiveDirector,
        alive: true
      });
    } else if (shot.type === 'boss') {
      const rawHp = shot.hp || 380;
      let hp;
      if (isAfterMode) {
        const minBossHp = Math.round(initRealHeroDps * 3.8);
        const maxBossHp = Math.round(initRealHeroDps * 11.5);
        hp = Math.max(
          1,
          Math.round(Math.min(maxBossHp, Math.max(minBossHp, rawHp * staticBossHpMult)))
        );
      } else {
        hp = Math.max(1, Math.round(rawHp * staticBossHpMult));
      }
      boss = {
        x: 0,
        z: shot.z,
        rawHp,
        hp,
        maxHp: hp,
        baseSpeed: BOSS_BASE_SPEED[shot.bossType] || 2.6,
        speedMult: 1.0,
        maxPhases: Math.max(1, shot.bossPhases || 1),
        enraged: false,
        frostSlowTimer: 0,
        contactTimer: 0,
        spawnedLive: true,
        alive: true
      };
    }
  }

  // Helper: deal damage to a wave cluster
  function damageWave(w, dmg) {
    if (!w.alive || dmg <= 0) return 0;
    let rem = dmg;
    let kills = 0;
    if (rem >= w.frontHp) {
      rem -= w.frontHp;
      w.count -= 1;
      kills += 1;
      if (w.count > 0 && rem > 0) {
        const extraKills = Math.min(w.count, Math.floor(rem / w.hpPerEnemy));
        w.count -= extraKills;
        kills += extraKills;
        rem -= extraKills * w.hpPerEnemy;
        w.frontHp = w.count > 0 ? Math.max(0.01, w.hpPerEnemy - rem) : 0;
      } else {
        w.frontHp = w.count > 0 ? w.hpPerEnemy : 0;
      }
      // Front line recedes as front enemies die
      if (kills > 0 && w.totalCount > 0) {
        w.zFront -= (w.depth / w.totalCount) * kills;
      }
    } else {
      w.frontHp -= rem;
    }
    if (w.count <= 0) {
      w.count = 0;
      w.alive = false;
    }
    return kills;
  }

  // Helper: damage player squad with armor & shield drone
  function damagePlayer(amount) {
    if (amount <= 0 || squadCount <= 0) return;
    if (droneCount >= 3 && droneShieldCd <= 0) {
      droneShieldCd = droneShieldCdMax;
      return;
    }
    if (stats.armorChance > 0 && rng() < stats.armorChance) {
      return;
    }
    squadCount = Math.max(0, squadCount - amount);
  }

  // Helper: live combat DPS matching src/game.js _computeLiveCombatDps()
  function computeLiveCombatDps() {
    const activeWeapon = WEAPONS[weaponId] || WEAPONS.pistol;
    const weaponDmg = activeWeapon.damage || 1;
    const pellets = activeWeapon.pellets || 1;
    const fireRate = (activeWeapon.fireRate || 4) * (stats.fireRateMult || 1);
    const sq = Math.max(1, squadCount || 1);
    const effSq = effectiveSquadCount(sq);
    const totalDmgMult = stats.damageMult || 1;
    const squadDps =
      weaponDmg * pellets * totalDmgMult * fireRate * effSq * critMult * heroSkillMult;
    const droneDps = droneCount * (12 * totalDmgMult * droneDamageMult);
    const hasHeliNow = heliTimer > 0;
    const heliDps = hasHeliNow
      ? 55 * totalDmgMult * (1 + (stats.hangarBonus || 0) * 0.15)
      : 0;
    return {
      realDps: Math.max(8, squadDps + droneDps + heliDps),
      droneCount,
      hasHeli: hasHeliNow
    };
  }

  // Helper: live AI wave & mini-boss director hook (--mode=after)
  function applyLiveDirectorIfNeeded(entity, kind) {
    if (entity.spawnedLive) return;
    entity.spawnedLive = true;

    if (kind === 'wave') {
      if (!hasLiveDirector) return;
      const { realDps, hasHeli: hasHeliNow } = computeLiveCombatDps();
      const progress = Math.min(1, Math.max(0, Math.abs(entity.zFront) / trackLength));
      const dir = meta.computeLiveWaveDirective({
        squadCount,
        elapsedSec: elapsed,
        realDps,
        hasHeli: hasHeliNow,
        droneCount,
        baseCount: entity.rawCount,
        baseHp: entity.rawBaseHp,
        challengeProfile: cp,
        levelId,
        progress,
        isMiniBossHorde: Boolean(entity.isMiniBossHorde)
      });
      if (!dir) return;
      const c = Math.min(160, Math.max(1, Math.round(dir.count || entity.count)));
      const hp = Math.max(1, Math.round((dir.hp || 1) * (entity.archHpMult || 1)));
      entity.count = c;
      entity.totalCount = c;
      entity.hpPerEnemy = hp;
      entity.frontHp = hp;
      if (Number.isFinite(dir.spreadX)) {
        entity.spreadX = Math.min(entity.spreadX, dir.spreadX);
      }
      if (Number.isFinite(dir.depth)) {
        entity.depth = dir.depth;
      }
      if (dir.intensity === 'ramp') {
        entity.speedMult *= 0.80;
      }
    } else if (kind === 'miniboss') {
      if (!isAfterMode) return;
      const { realDps } = computeLiveCombatDps();
      const progress = Math.min(1, Math.max(0, Math.abs(entity.z) / trackLength));
      if (computeLiveMiniBossHp) {
        const res = computeLiveMiniBossHp({
          realDps,
          elapsedSec: elapsed,
          progress,
          rawBossHp: entity.rawHp,
          challengeProfile: cp,
          squadCount
        });
        const resolvedHp = typeof res === 'number' ? res : res?.hp;
        if (Number.isFinite(resolvedHp) && resolvedHp > 0) {
          entity.hp = Math.max(1, Math.round(resolvedHp));
          return;
        }
      }
      entity.hp = Math.max(1, Math.round(entity.rawHp * staticEnemyHpMult * 1.1));
    }
  }

  const dt = 0.1;
  const maxTimeSec = 140;
  let bossDefeated = false;

  while (elapsed < maxTimeSec && squadCount > 0) {
    elapsed += dt;
    if (roadSlowTimer > 0) roadSlowTimer = Math.max(0, roadSlowTimer - dt);
    if (droneShieldCd > 0) droneShieldCd = Math.max(0, droneShieldCd - dt);
    if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);
    if (heliTimer > 0) heliTimer = Math.max(0, heliTimer - dt);

    const slowFactor = roadSlowTimer > 0 ? 0.55 : 1.0;

    // 1. Player forward movement (slows down near boss)
    let forwardSpeed = RUN_SPEED * slowFactor;
    if (boss && boss.alive) {
      const distToBoss = playerZ - boss.z;
      if (distToBoss <= 9.5) {
        forwardSpeed = 0;
      } else if (distToBoss <= 18) {
        forwardSpeed = RUN_SPEED * 0.24 * slowFactor;
      }
    }
    playerZ -= forwardSpeed * dt;

    // 2. Player horizontal steering (human-like: prioritizes nearby gate cascades, best gate pairs, containers, then center/boss)
    let desiredX = 0;
    let steered = false;

    // Check imminent gate cascade
    for (let i = 0; i < gateCascades.length; i++) {
      const gc = gateCascades[i];
      if (gc.remaining <= 0) continue;
      const dz = playerZ - gc.nextZ;
      if (dz > -1.5 && dz < 14) {
        desiredX = gc.x;
        steered = true;
        break;
      }
    }

    // Check imminent gate pair (85% human accuracy)
    if (!steered) {
      for (let i = 0; i < gatePairs.length; i++) {
        const gp = gatePairs[i];
        if (!gp.active) continue;
        const dz = playerZ - gp.z;
        if (dz > 0 && dz < 18) {
          if (gp.chosenSide === undefined) {
            const leftScore = gp.left.op === 'mul' ? squadCount * (gp.left.curValue - 1) : (gp.left.shootable ? gp.left.max : gp.left.curValue);
            const rightScore = gp.right.op === 'mul' ? squadCount * (gp.right.curValue - 1) : (gp.right.shootable ? gp.right.max : gp.right.curValue);
            const bestIsLeft = leftScore >= rightScore;
            const pickBest = rng() < 0.85;
            gp.chosenSide = (pickBest ? bestIsLeft : !bestIsLeft) ? -halfLane : halfLane;
          }
          desiredX = gp.chosenSide;
          steered = true;
          break;
        }
      }
    }

    // Check nearby container/obstacle with good reward
    if (!steered) {
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (!o.alive) continue;
        const dz = playerZ - o.z;
        if (dz > 2 && dz < 22) {
          desiredX = o.x;
          steered = true;
          break;
        }
      }
    }

    // Otherwise align with nearest threat
    if (!steered && boss && boss.alive && playerZ - boss.z < 30) {
      desiredX = boss.x;
    }

    const dxMove = desiredX - playerX;
    const maxStepX = 10.8 * slowFactor * dt;
    if (Math.abs(dxMove) <= maxStepX) playerX = desiredX;
    else playerX += Math.sign(dxMove) * maxStepX;

    // 3. Collect gate cascades
    for (let i = 0; i < gateCascades.length; i++) {
      const gc = gateCascades[i];
      while (gc.remaining > 0 && playerZ <= gc.nextZ + 0.6) {
        if (Math.abs(playerX - gc.x) < 2.2) {
          squadCount = Math.min(300, squadCount + gc.value);
        }
        gc.remaining -= 1;
        gc.nextZ -= gc.stepZ;
      }
    }

    // 4. Pass gate pairs (and shootable gate charging)
    const w = WEAPONS[weaponId] || WEAPONS.pistol;
    const isOverdrive = overdriveTimer > 0;
    const effectiveRate = w.fireRate * stats.fireRateMult * (hasMoto ? 1.35 : 1) * (isOverdrive ? 2.0 : 1.0);
    const totalDmgMult = stats.damageMult * (isOverdrive ? 1.6 : 1.0);
    const effSquad = effectiveSquadCount(squadCount);
    let dps = w.damage * (w.pellets || 1) * effSquad * totalDmgMult * effectiveRate * critMult;
    if (hasMoto) {
      dps += 2 * w.damage * 1.35 * totalDmgMult * effectiveRate * critMult;
    }

    for (let i = 0; i < gatePairs.length; i++) {
      const gp = gatePairs[i];
      if (!gp.active) continue;
      const dz = playerZ - gp.z;
      if (dz > 0 && dz < bulletRange) {
        // If aligned with a shootable gate, shooting increases its value
        const alignedGate = playerX < 0 ? gp.left : gp.right;
        if (alignedGate.shootable && alignedGate.curValue < (alignedGate.max ?? 99)) {
          alignedGate.shotAccum += dps * dt * 0.25;
          const ticks = Math.floor(alignedGate.shotAccum / 2.5);
          if (ticks > 0) {
            alignedGate.shotAccum -= ticks * 2.5;
            alignedGate.curValue = Math.min(alignedGate.max ?? 99, alignedGate.curValue + ticks * (alignedGate.step || 1));
          }
        }
      }
      if (playerZ <= gp.z + 0.5) {
        gp.active = false;
        const chosen = playerX < 0 ? gp.left : gp.right;
        if (chosen.op === 'mul') {
          squadCount = Math.min(300, Math.max(1, Math.round(squadCount * chosen.curValue)));
        } else {
          squadCount = Math.min(300, squadCount + chosen.curValue);
          if (squadCount <= 0) {
            return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'hazard' };
          }
        }
      }
    }

    // 5. Compute total player + support damage budget this tick
    let totalTickDmg = dps * dt;

    // Helicopter DPS
    if (heliTimer > 0) {
      const hangarMult = 1 + (stats.hangarBonus || 0);
      const heliTier = cp.heliTier || 0;
      const tierPowerMult = 1 + heliTier * 0.3;
      // Twin MG: 2 * 2.6 / 0.11s = 47.27 * dmgMult
      totalTickDmg += 47.27 * stats.damageMult * hangarMult * tierPowerMult * dt;
      heliRocketCd -= dt;
      if (heliRocketCd <= 0) {
        heliRocketCd = 1.15;
        totalTickDmg += 44 * stats.damageMult * hangarMult * tierPowerMult * 2.2; // AoE value
      }
    }

    // Drones DPS
    if (droneCount >= 1) {
      const squadDmgBase = w.damage * stats.damageMult * Math.max(1.5, Math.sqrt(Math.max(1, squadCount)) * 1.4);
      droneAssaultTimer -= dt;
      if (droneAssaultTimer <= 0) {
        droneAssaultTimer = 0.42;
        totalTickDmg += squadDmgBase * 0.85 * droneDamageMult;
      }
      if (droneCount >= 2) {
        droneBomberTimer -= dt;
        if (droneBomberTimer <= 0) {
          droneBomberTimer = 2.4;
          totalTickDmg += squadDmgBase * 2.6 * droneDamageMult * 2.4; // AoE splash
        }
      }
    }

    // Hero Skills DPS + Frost slow
    const squadScale = Math.max(3, Math.sqrt(squadCount) * 2.2);
    const baseHeroCore = Math.max(12, w.damage * squadScale * stats.damageMult * (isOverdrive ? 1.4 : 1.0));
    let appliedFrost = false;
    let heroBossBonusDmg = 0;

    for (let hIdx = 0; hIdx < heroDefs.length; hIdx++) {
      heroTimers[hIdx] -= dt;
      if (heroTimers[hIdx] > 0) continue;
      const hero = heroDefs[hIdx];
      heroTimers[hIdx] = Math.max(1.2, hero.skillCooldown || 2.4);
      const slotWeight = hIdx === 0 ? 1.0 : 0.72;
      const hDmg = baseHeroCore * slotWeight;
      const st = hero.skillType || 'twin_plasma';
      if (st === 'twin_plasma') totalTickDmg += hDmg * 2.0;
      else if (st === 'fire_aoe') totalTickDmg += hDmg * 2.2 * 2.5;
      else if (st === 'railgun_pierce') {
        totalTickDmg += hDmg * 3.0;
        heroBossBonusDmg += hDmg * 3.5;
      } else if (st === 'cryo_pulse') {
        totalTickDmg += hDmg * 2.0 * 2.2;
        appliedFrost = true;
      } else if (st === 'rocket_barrage') {
        totalTickDmg += hDmg * 5.0 * 1.8;
        heroBossBonusDmg += hDmg * 5.0;
      } else if (st === 'chain_lightning') {
        totalTickDmg += hDmg * 3.8 * 2.5;
      } else if (st === 'orbital_beam') {
        totalTickDmg += hDmg * 8.0 * 2.0;
        heroBossBonusDmg += hDmg * 8.0;
      } else {
        totalTickDmg += hDmg * 2.5;
      }
    }

    // 5.5. Trigger deferred live spawns (--mode=after) before targeting
    if (isAfterMode) {
      for (let i = 0; i < waves.length; i++) {
        const wv = waves[i];
        if (!wv.alive || wv.spawnedLive) continue;
        if (playerZ - wv.zFront <= 40) {
          applyLiveDirectorIfNeeded(wv, 'wave');
        }
      }
      for (let i = 0; i < miniBosses.length; i++) {
        const mb = miniBosses[i];
        if (!mb.alive || mb.spawnedLive) continue;
        if (playerZ - mb.z <= 42) {
          applyLiveDirectorIfNeeded(mb, 'miniboss');
        }
      }
    }

    // 6. Distribute damage to nearest targets in bulletRange
    // Priority: closest threat ahead (waves, minibosses, obstacles, destructible hazards, boss)
    let remDmg = totalTickDmg;
    let killsThisTick = 0;

    // Collect in-range targets sorted by distance (nearest first)
    // To avoid allocations, do simple closest-first passes up to 4 targets per tick
    for (let pass = 0; pass < 4 && remDmg > 0.1; pass++) {
      let bestKind = null;
      let bestRef = null;
      let bestDist = bulletRange + 1;

      for (let i = 0; i < waves.length; i++) {
        const wv = waves[i];
        if (!wv.alive || !wv.spawnedLive) continue;
        const dz = playerZ - wv.zFront;
        if (dz > -1.0 && dz <= bulletRange && dz < bestDist) {
          // Check approximate horizontal overlap with squad fire
          if (Math.abs(wv.x - playerX) <= 2.6 + wv.spreadX * 0.65) {
            bestDist = dz;
            bestKind = 'wave';
            bestRef = wv;
          }
        }
      }

      for (let i = 0; i < miniBosses.length; i++) {
        const mb = miniBosses[i];
        if (!mb.alive || !mb.spawnedLive) continue;
        const dz = playerZ - mb.z;
        if (dz > -1.0 && dz <= bulletRange && dz < bestDist) {
          if (Math.abs(mb.x - playerX) <= 3.0) {
            bestDist = dz;
            bestKind = 'miniboss';
            bestRef = mb;
          }
        }
      }

      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (!o.alive) continue;
        const dz = playerZ - o.z;
        if (dz > 0 && dz <= bulletRange && dz < bestDist) {
          if (Math.abs(o.x - playerX) <= 2.2) {
            bestDist = dz;
            bestKind = 'obstacle';
            bestRef = o;
          }
        }
      }

      for (let i = 0; i < hazards.length; i++) {
        const hz = hazards[i];
        if (!hz.alive || !hz.destructible) continue;
        const dz = playerZ - hz.z;
        if (dz > 0 && dz <= bulletRange && dz < bestDist) {
          if (Math.abs(hz.x - playerX) <= 2.2) {
            bestDist = dz;
            bestKind = 'hazard';
            bestRef = hz;
          }
        }
      }

      if (boss && boss.alive) {
        const dz = playerZ - boss.z;
        if (dz > -1.0 && dz <= bulletRange + 2 && dz < bestDist) {
          bestDist = dz;
          bestKind = 'boss';
          bestRef = boss;
        }
      }

      if (!bestKind) break;

      if (bestKind === 'wave') {
        const wv = bestRef;
        if (appliedFrost) wv.frostSlowTimer = 2.2;
        const waveTotalHp = wv.frontHp + Math.max(0, wv.count - 1) * wv.hpPerEnemy;
        const used = Math.min(remDmg, waveTotalHp);
        killsThisTick += damageWave(wv, used);
        remDmg -= used;
      } else if (bestKind === 'miniboss') {
        const mb = bestRef;
        if (appliedFrost) mb.frostSlowTimer = 2.2;
        const used = Math.min(remDmg, mb.hp);
        mb.hp -= used;
        remDmg -= used;
        if (mb.hp <= 0) {
          mb.alive = false;
          killsThisTick += 3;
        }
      } else if (bestKind === 'obstacle') {
        const o = bestRef;
        const used = Math.min(remDmg, o.hp);
        o.hp -= used;
        remDmg -= used;
        if (o.hp <= 0) {
          o.alive = false;
          const r = o.reward;
          if (r) {
            if (r.type === 'helicopter') {
              heliTimer = 12.0 * (1 + (stats.hangarBonus || 0) * 0.5);
            } else if (r.type === 'moto') {
              hasMoto = true;
            } else if (r.type === 'weapon' && r.weapon && WEAPONS[r.weapon]) {
              weaponId = r.weapon;
            } else if (r.type === 'squad') {
              squadCount = Math.min(300, squadCount + (r.value || 6));
            } else if (r.type === 'biplane') {
              // Instant airstrike damages nearby waves
              const strikeDmg = 65 * stats.damageMult * (1 + (stats.hangarBonus || 0)) * 4;
              for (let k = 0; k < waves.length; k++) {
                const wv = waves[k];
                if (wv.alive && playerZ - wv.zFront > 0 && playerZ - wv.zFront < 48) {
                  damageWave(wv, strikeDmg);
                }
              }
            }
          }
        }
      } else if (bestKind === 'hazard') {
        const hz = bestRef;
        const used = Math.min(remDmg, hz.hp);
        hz.hp -= used;
        remDmg -= used;
        if (hz.hp <= 0) {
          hz.alive = false;
          if (hz.kind === 'explosive_barrel') {
            const blastDmg = Math.max(40, w.damage * stats.damageMult * 28);
            for (let k = 0; k < waves.length; k++) {
              const wv = waves[k];
              if (wv.alive && Math.abs(wv.zFront - hz.z) <= 6.5) {
                damageWave(wv, blastDmg * 3);
              }
            }
          }
        }
      } else if (bestKind === 'boss') {
        if (appliedFrost) boss.frostSlowTimer = 2.2;
        const used = Math.min(remDmg + heroBossBonusDmg, boss.hp);
        boss.hp -= used;
        remDmg = Math.max(0, remDmg - used);
        heroBossBonusDmg = 0;
        if (boss.maxPhases >= 2 && !boss.enraged && boss.hp <= boss.maxHp * 0.5) {
          boss.enraged = true;
          boss.speedMult = 1.28;
        }
        if (boss.hp <= 0) {
          boss.alive = false;
          bossDefeated = true;
          break;
        }
      }
    }

    if (bossDefeated) {
      return { win: true, deathTimeSec: null, endSquad: squadCount, clearTimeSec: elapsed };
    }

    // Overdrive charge
    if (killsThisTick > 0 && overdriveTimer <= 0) {
      overdriveCharge += killsThisTick * 1.4 * (1 + (stats.overdriveChargeBonus || 0));
      if (overdriveCharge >= 100) {
        overdriveCharge = 0;
        overdriveTimer = 5.0 + (stats.reactorDurationBonus || 0);
      }
    }

    // 7. Update enemy waves movement & contact
    const squadRadius = Math.min(2.35, 0.78 + Math.sqrt(Math.max(1, squadCount)) * 0.19);
    const effLevelSpeed = baseLevelSpeedMult * adaptiveSpeedMult;

    for (let i = 0; i < waves.length; i++) {
      const wv = waves[i];
      if (!wv.alive) continue;
      if (wv.frostSlowTimer > 0) wv.frostSlowTimer = Math.max(0, wv.frostSlowTimer - dt);

      const distZ = playerZ - wv.zFront;
      if (distZ > -2 && distZ < enemyAggroRange) {
        if (!wv.spawnedLive) applyLiveDirectorIfNeeded(wv, 'wave');
        const frostM = wv.frostSlowTimer > 0 ? 0.7 : 1.0;
        const spdM = wv.speedMult * effLevelSpeed * frostM;
        const enemySpeed = 5.0 * spdM;
        wv.zFront += enemySpeed * dt;
        const dx = playerX - wv.x;
        const stepX = Math.max(-1, Math.min(1, dx)) * 1.45 * spdM * dt;
        wv.x += stepX;
      }

      // Check contact with player
      const zBack = wv.zFront - wv.depth * (wv.count / Math.max(1, wv.totalCount));
      if (wv.zFront >= playerZ - 1.05 && zBack <= playerZ + 1.05) {
        const horizOverlap = Math.abs(wv.x - playerX) < squadRadius + wv.spreadX * 0.55;
        if (horizOverlap) {
          const closingSpeed = forwardSpeed + 5.0 * wv.speedMult * effLevelSpeed;
          const density = wv.totalCount / Math.max(1.5, wv.depth);
          // Fraction of lane width that overlaps squad
          const widthCoverage = Math.min(1, (squadRadius * 1.6) / Math.max(1.2, wv.spreadX * 2));
          const hitsFloat = density * closingSpeed * dt * widthCoverage;
          const hits = Math.min(wv.count, Math.floor(hitsFloat) + (rng() < (hitsFloat % 1) ? 1 : 0));
          if (hits > 0) {
            wv.count -= hits;
            wv.zFront -= (wv.depth / Math.max(1, wv.totalCount)) * hits;
            const contactLoss = wv.heavy && levelId >= 31 ? 2 : 1;
            for (let h = 0; h < hits; h++) {
              damagePlayer(contactLoss);
              if (squadCount <= 0) {
                return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'wave' };
              }
            }
            if (wv.count <= 0) wv.alive = false;
          }
        }
      } else if (zBack > playerZ + 12) {
        wv.alive = false;
      }
    }

    // 8. Update mini-bosses movement & contact
    for (let i = 0; i < miniBosses.length; i++) {
      const mb = miniBosses[i];
      if (!mb.alive) continue;
      if (mb.frostSlowTimer > 0) mb.frostSlowTimer = Math.max(0, mb.frostSlowTimer - dt);
      const distZ = playerZ - mb.z;
      if (isAfterMode && !mb.spawnedLive) {
        if (distZ <= 42) applyLiveDirectorIfNeeded(mb, 'miniboss');
        else continue;
      }
      if (distZ > -2 && distZ < 44) {
        const frostM = mb.frostSlowTimer > 0 ? 0.7 : 1.0;
        const spdM = effLevelSpeed * frostM;
        mb.z += 3.1 * spdM * dt;
        const dx = playerX - mb.x;
        mb.x += Math.max(-1, Math.min(1, dx)) * 1.15 * spdM * dt;
      }
      if (Math.abs(mb.z - playerZ) < 1.8 && Math.abs(mb.x - playerX) < 2.35) {
        mb.contactTimer += dt;
        if (mb.contactTimer >= 0.35) {
          mb.contactTimer = 0;
          const mbLoss = Math.min(5, 3 + Math.floor((levelId - 1) / 35));
          damagePlayer(mbLoss);
          if (squadCount <= 0) {
            return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'miniboss' };
          }
        }
      } else if (mb.z > playerZ + 12) {
        mb.alive = false;
      }
    }

    // 9. Update hazards (turrets, rolling barrels, barricades, road cracks)
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      if (!hz.alive) continue;
      const distZ = playerZ - hz.z;
      if (hz.kind === 'enemy_turret' && distZ > 0 && distZ < 28) {
        hz.fireTimer -= dt;
        if (hz.fireTimer <= 0) {
          hz.fireTimer = 1 / Math.max(0.5, hz.fireRate);
          if (rng() < 0.45) {
            damagePlayer(1);
            if (squadCount <= 0) return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'hazard' };
          }
        }
      } else if (hz.kind === 'rolling_barrel' && distZ > -1 && distZ < 30) {
        hz.z += hz.speed * dt;
        if (Math.abs(hz.z - playerZ) < 1.1 && Math.abs(hz.x - playerX) < 1.5) {
          hz.alive = false;
          if (rng() < 0.35) {
            damagePlayer(2);
            if (squadCount <= 0) return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'hazard' };
          }
        }
      } else if (Math.abs(hz.z - playerZ) < 1.2) {
        hz.alive = false;
        if (hz.kind === 'road_crack' && Math.abs(hz.x - playerX) < 1.4 && rng() < 0.25) {
          roadSlowTimer = 1.2;
        } else if (hz.kind === 'barricade' && Math.abs(hz.x - playerX) < 1.3 && rng() < 0.2) {
          damagePlayer(2);
          if (squadCount <= 0) return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'hazard' };
        }
      }
    }

    // 10. Update final boss movement & contact
    if (boss && boss.alive) {
      const distZ = playerZ - boss.z;
      if (boss.frostSlowTimer > 0) boss.frostSlowTimer = Math.max(0, boss.frostSlowTimer - dt);
      if (distZ < 26) {
        const frostM = boss.frostSlowTimer > 0 ? 0.7 : 1.0;
        const moveSpeed = boss.baseSpeed * boss.speedMult * effLevelSpeed * frostM;
        if (distZ > 1.8) {
          boss.z += moveSpeed * dt;
        }
        const dx = playerX - boss.x;
        boss.x += Math.max(-1, Math.min(1, dx)) * 1.4 * boss.speedMult * effLevelSpeed * frostM * dt;
      }
      if (Math.abs(boss.z - playerZ) < 2.25) {
        boss.contactTimer += dt;
        if (boss.contactTimer >= 0.38) {
          boss.contactTimer = 0;
          const bossLoss = Math.min(9, 5 + Math.floor((levelId - 1) / 40) + (boss.enraged ? 2 : 0));
          damagePlayer(bossLoss);
          if (squadCount <= 0) {
            return { win: false, deathTimeSec: elapsed, endSquad: 0, deathCause: 'boss' };
          }
        }
      }
    }
  }

  return {
    win: false,
    deathTimeSec: elapsed,
    endSquad: squadCount,
    deathCause: boss && boss.alive ? 'boss' : 'hazard'
  };
}

// Ranges for reporting
const RANGES = [
  { key: '1-50', label: '1–50', min: 1, max: 50 },
  { key: '51-200', label: '51–200', min: 51, max: 200 },
  { key: '201-1000', label: '201–1000', min: 201, max: 1000 },
  { key: '1001-5000', label: '1001–5000', min: 1001, max: 5000 },
  { key: '5001-10000', label: '5001–10000', min: 5001, max: 10000 },
  { key: '1-10000', label: 'ВСЕ 1–10000', min: 1, max: 10000 }
];

const PROFILES = [
  { id: 'under', label: 'under (75-85%)', targetRatio: 0.80 },
  { id: 'normal', label: 'normal (100%)', targetRatio: 1.00 },
  { id: 'overpower', label: 'overpower (148%)', targetRatio: 1.48 },
  { id: 'mythic_over', label: 'mythic_over (152%+M)', targetRatio: 1.52 }
];

function createBucket() {
  return {
    runs: 0,
    wins: 0,
    losses: 0,
    earlyDeaths: 0,
    deathSecSum: 0,
    ratioSum: 0,
    deathCauses: { wave: 0, miniboss: 0, obstacle: 0, boss: 0, hazard: 0 }
  };
}

const statsByProfile = {};
for (const p of PROFILES) {
  statsByProfile[p.id] = {};
  for (const r of RANGES) {
    statsByProfile[p.id][r.key] = createBucket();
  }
}

const t0 = Date.now();

for (let lvl = 1; lvl <= maxLevel; lvl += step) {
  const cfg = getLevelConfig(lvl);
  for (let pIdx = 0; pIdx < PROFILES.length; pIdx++) {
    const prof = PROFILES[pIdx];
    const { save, playerPower, recPower } = makeCalibratedProfile(lvl, prof.id, prof.targetRatio);
    const res = simulateRun(cfg, save, prof.id, lvl * 9973 + pIdx * 31337 + 17);
    const actualRatio = playerPower / Math.max(1, recPower);

    for (const r of RANGES) {
      if (lvl >= r.min && lvl <= r.max) {
        const b = statsByProfile[prof.id][r.key];
        b.runs += 1;
        b.ratioSum += actualRatio;
        if (res.win) {
          b.wins += 1;
        } else {
          b.losses += 1;
          b.deathSecSum += res.deathTimeSec ?? 0;
          if ((res.deathTimeSec ?? 999) <= 10.0) {
            b.earlyDeaths += 1;
          }
          const cause = res.deathCause;
          if (cause && Object.prototype.hasOwnProperty.call(b.deathCauses, cause)) {
            b.deathCauses[cause] += 1;
          } else {
            b.deathCauses.hazard += 1;
          }
        }
      }
    }
  }
}

const elapsedMs = Date.now() - t0;

// Format summary
const summary = {
  mode,
  hasLiveDirector,
  hasLiveMiniBossHp: Boolean(computeLiveMiniBossHp),
  maxLevel,
  step,
  elapsedMs,
  generatedAt: new Date().toISOString(),
  profiles: {}
};

for (const p of PROFILES) {
  summary.profiles[p.id] = {};
  for (const r of RANGES) {
    const b = statsByProfile[p.id][r.key];
    const winratePct = b.runs > 0 ? Number(((b.wins / b.runs) * 100).toFixed(2)) : 0;
    const earlyDeathsPct = b.runs > 0 ? Number(((b.earlyDeaths / b.runs) * 100).toFixed(2)) : 0;
    const earlyOfLossesPct = b.losses > 0 ? Number(((b.earlyDeaths / b.losses) * 100).toFixed(2)) : 0;
    const avgDeathSec = b.losses > 0 ? Number((b.deathSecSum / b.losses).toFixed(2)) : null;
    const avgPowerRatio = b.runs > 0 ? Number((b.ratioSum / b.runs).toFixed(3)) : 0;
    summary.profiles[p.id][r.key] = {
      runs: b.runs,
      wins: b.wins,
      losses: b.losses,
      winratePct,
      earlyDeaths: b.earlyDeaths,
      earlyDeathsPct,
      earlyOfLossesPct,
      avgDeathSec,
      avgPowerRatio,
      deathCauses: { ...b.deathCauses }
    };
  }
}

const outFile = path.join(__dirname, isAfterMode ? 'winrate_after.json' : 'winrate_before.json');
fs.writeFileSync(outFile, JSON.stringify(summary, null, 2), 'utf8');

console.log(`\n=== 10K WINRATE SIMULATION [mode=${mode}] (${elapsedMs} ms, levels=1..${maxLevel}, step=${step}) ===`);
console.log(`Live Director active: ${hasLiveDirector} | Live MiniBoss HP: ${Boolean(computeLiveMiniBossHp)}`);
console.log(`Saved JSON: ${outFile}\n`);

for (const p of PROFILES) {
  console.log(`--- Профиль: ${p.label} ---`);
  console.log(
    'Диапазон     | Забегов | Винрейт % | Смерти<=10с % | Ср.сек смерти | Ср.Ratio | Причины (wave/mb/obs/boss/haz)'
  );
  console.log(
    '-------------+---------+-----------+---------------+---------------+----------+-------------------------------'
  );
  for (const r of RANGES) {
    const s = summary.profiles[p.id][r.key];
    const dc = s.deathCauses;
    const rngCol = r.label.padEnd(12);
    const runsCol = String(s.runs).padStart(7);
    const wrCol = `${s.winratePct.toFixed(1)}%`.padStart(9);
    const edCol = `${s.earlyDeathsPct.toFixed(1)}%`.padStart(13);
    const adCol = (s.avgDeathSec === null ? '—' : `${s.avgDeathSec.toFixed(1)}s`).padStart(13);
    const rtCol = `${s.avgPowerRatio.toFixed(2)}x`.padStart(8);
    const dcCol = `${dc.wave}/${dc.miniboss}/${dc.obstacle}/${dc.boss}/${dc.hazard}`;
    console.log(`${rngCol} | ${runsCol} | ${wrCol} | ${edCol} | ${adCol} | ${rtCol} | ${dcCol}`);
  }
  console.log('');
}
