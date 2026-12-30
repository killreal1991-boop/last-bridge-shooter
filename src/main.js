import { loadSave, writeSave } from './config.js';
import { getLevelConfig, MAX_LEVEL } from './levels.js';
import {
  UPGRADE_DEFS,
  RUN_PERKS,
  formatBigNumber,
  getPerkCost,
  getUpgradeInfo,
  getRankInfo,
  getFullPlayerStats,
  getPlayerPower,
  ensureMetaFields,
  applyRunToMeta,
  claimMission,
  claimSupplyChest,
  claimPatrolReward,
  canClaimDaily,
  claimDailyBonus,
  getLoreForLevel,
  upgradeOutpostBuilding,
  unlockOrUpgradeHero,
  evolveHeroRarity,
  selectActiveHero,
  toggleHeroInSquad,
  getSquadMixInfo,
  getRaidInfo,
  applyRaidResult
} from './meta.js';
import { adManager, REWARDED_TYPES } from './ads.js';
import { SoundManager } from './audio.js';
import { GameEngine } from './game.js';
import { GameUI } from './ui.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-layer');

const save = ensureMetaFields(loadSave());
const urlPreviewLevel = Number(new URLSearchParams(window.location.search).get('previewLevel') || 0);
if (Number.isFinite(urlPreviewLevel) && urlPreviewLevel >= 1 && urlPreviewLevel <= MAX_LEVEL) {
  save.level = Math.floor(urlPreviewLevel);
  save.maxUnlockedLevel = Math.max(save.maxUnlockedLevel || 1, save.level);
} else {
  writeSave(save);
}

const sound = new SoundManager(save.muted);

let isPaused = false;
let isPlaying = false;
let currentMode = 'level';
let lastPlayedLevel = save.level;
let currentStats = getFullPlayerStats(save);
let patrolIntervalId = null;
let pendingInterstitial = false;
let lastRoundCoins = 0;
let doubleCoinsClaimed = false;

function runWithOptionalInterstitial(reason, proceed) {
  if (pendingInterstitial) {
    pendingInterstitial = false;
    adManager.showInterstitial({
      reason,
      save,
      levelId: lastPlayedLevel,
      onComplete: () => {
        writeSave(save);
        proceed();
      }
    });
    return;
  }
  proceed();
}

const WEAPON_POWER_MULT = {
  pistol: 1.0,
  smg: 1.35,
  shotgun: 1.55,
  minigun: 2.0,
  laser: 2.6
};

function computeCombatPower(squadCount, stats, weaponId = 'pistol', hasMoto = false, hasHeli = false) {
  const safeSquad = Math.max(1, Number(squadCount) || 1);
  const weaponMult = WEAPON_POWER_MULT[weaponId] || 1.0;
  const critFactor = 1 + (stats.critChance || 0) * 0.65;
  const armorFactor = 1 + (stats.armorChance || 0) * 0.45;
  const squadPower =
    safeSquad * 120 * stats.damageMult * stats.fireRateMult * weaponMult * critFactor * armorFactor;
  const supportBonus = (hasMoto ? 650 : 0) + (hasHeli ? 1400 : 0);
  return Math.round(squadPower + supportBonus);
}

function stopPatrolTicker() {
  if (patrolIntervalId !== null) {
    clearInterval(patrolIntervalId);
    patrolIntervalId = null;
  }
}

function startPatrolTicker() {
  stopPatrolTicker();
  patrolIntervalId = setInterval(() => {
    if (!isPlaying) {
      ui.updatePatrol(save);
    }
  }, 10000);
}

function syncMenuPreview(levelConfig = null) {
  const cfg = levelConfig || getLevelConfig(save.level);
  if (typeof engine.showMenuPreview === 'function') {
    engine.showMenuPreview(cfg.id, save, cfg);
  } else if (typeof engine.startPreview === 'function') {
    engine.startPreview(cfg.id, save, cfg);
  }
  if (typeof engine.applyEnvironment === 'function') {
    engine.applyEnvironment(cfg);
  } else if (typeof engine.setEnvironment === 'function') {
    engine.setEnvironment(cfg);
  }
  engine.setPreviewHero?.(save);
  return cfg;
}

function renderMenu(precomputedConfig = null) {
  isPlaying = false;
  isPaused = false;
  ensureMetaFields(save);
  const levelConfig = precomputedConfig || getLevelConfig(save.level);
  const stats = getFullPlayerStats(save);
  currentStats = stats;
  const rank = getRankInfo(save.xp);
  const lore = getLoreForLevel(save.level);
  const dailyReady = canClaimDaily(save);
  const power = getPlayerPower(save);

  ui.showMenu({
    save,
    levelConfig,
    stats,
    rank,
    lore,
    dailyReady,
    power
  });
  startPatrolTicker();
}

function applyRunPerk(baseStats) {
  const runStats = { ...baseStats, perkId: 'none', bossDamageMult: 1 };
  if (save.selectedPerk && save.selectedPerk !== 'none') {
    const perk = RUN_PERKS.find((p) => p.id === save.selectedPerk);
    const perkCost = perk ? getPerkCost(perk, save) : 0;
    if (perk && save.coins >= perkCost) {
      save.coins -= perkCost;
      writeSave(save);
      runStats.perkId = perk.id;
      if (perk.id === 'squad') {
        runStats.startSquad += 3;
      } else if (perk.id === 'boss_dmg') {
        runStats.bossDamageMult = 1.35;
      } else if (perk.id === 'coins') {
        runStats.coinMult = Number(((runStats.coinMult || 1) * 1.5).toFixed(3));
      }
    } else {
      save.selectedPerk = 'none';
      writeSave(save);
    }
  }
  return runStats;
}

function startSelectedLevel(levelId) {
  stopPatrolTicker();
  ensureMetaFields(save);
  if (typeof levelId === 'number' && levelId >= 1) {
    const unlocked = Math.max(save.unlockedLevel || 1, save.bestLevel || 1, save.level || 1);
    const maxLevel = Math.min(MAX_LEVEL, Math.max(4, unlocked));
    save.level = Math.max(1, Math.min(maxLevel, Math.floor(levelId)));
  }
  const baseStats = getFullPlayerStats(save);
  const runStats = applyRunPerk(baseStats);
  currentStats = runStats;
  currentMode = 'level';
  lastPlayedLevel = save.level;
  isPlaying = true;
  isPaused = false;
  engine.setPaused?.(false);
  ui.showPause(false);

  ui.showHud({
    level: save.level,
    progress: 0,
    squadCount: runStats.startSquad,
    weaponName: 'Автомат',
    hasMoto: false,
    hasHeli: false,
    overdriveCharge: 0,
    overdriveActive: false,
    combo: 0,
    power: computeCombatPower(runStats.startSquad, runStats),
    coins: save.coins
  });
  engine.startLevel(save.level, runStats);
}

function collectRunReport(result, victory, levelConfig) {
  const rs = engine.runStats || {};
  const squadCount = result.squadCount ?? result.squadLeft ?? result.survivors ?? 0;
  const coinsEarned =
    result.coinsEarned ??
    result.coins ??
    (victory ? Math.round((levelConfig.rewardCoins || 140) * (currentStats.coinMult || 1)) : 25);

  const kills = result.kills ?? rs.kills ?? 0;
  const bosses = result.bossKills ?? result.bosses ?? rs.bossKills ?? (victory ? 1 : 0);
  const gates = result.gatesPassed ?? result.gates ?? rs.gatesPassed ?? 0;
  const containers = result.containersBroken ?? result.containers ?? rs.containersBroken ?? 0;
  const maxSquad = result.maxSquad ?? rs.maxSquad ?? squadCount;
  const maxCombo = result.maxCombo ?? rs.maxCombo ?? engine.comboCount ?? 0;
  const playTimeSec = Math.round(result.playTimeSec ?? rs.playTimeSec ?? 0);
  const totalLen = Math.max(1, levelConfig.length || 285);
  const progress =
    typeof result.progress === 'number'
      ? result.progress
      : victory
        ? 1
        : Math.max(0, Math.min(1, -(engine.playerZ || 0) / totalLen));

  return {
    level: save.level,
    victory,
    coinsEarned,
    squadCount,
    endSquad: squadCount,
    kills,
    bosses,
    gates,
    containers,
    maxSquad,
    maxCombo,
    playTimeSec,
    progress
  };
}

function handleVictory(result = {}) {
  isPlaying = false;
  isPaused = false;

  const levelConfig = getLevelConfig(save.level);
  const report = collectRunReport(result, true, levelConfig);
  const prevChest = save.chestProgress || 0;

  save.coins += report.coinsEarned;
  const metaOutcome = applyRunToMeta(save, report);
  const chestDelta = Math.max(0, (save.chestProgress || 0) - prevChest);

  save.level = Math.min(MAX_LEVEL, save.level + 1);
  save.bestLevel = Math.min(MAX_LEVEL, Math.max(save.bestLevel || 1, save.level));
  save.unlockedLevel = Math.min(MAX_LEVEL, Math.max(save.unlockedLevel || 1, save.bestLevel));

  const adCheck = adManager.recordRoundComplete(save, lastPlayedLevel);
  pendingInterstitial = Boolean(adCheck.shouldShowAd);
  lastRoundCoins = report.coinsEarned;
  doubleCoinsClaimed = false;
  writeSave(save);

  ui.updateHud({ coins: save.coins, progress: 1, squadCount: report.squadCount });
  ui.showVictory({
    ...result,
    coinsEarned: report.coinsEarned,
    blueprintsEarned: metaOutcome.blueprintsEarned,
    squadCount: report.squadCount,
    kills: report.kills,
    xpGained: metaOutcome.xpGained,
    rankedUp: metaOutcome.rankedUp,
    newRank: metaOutcome.newRank,
    earnedStars: metaOutcome.earnedStars,
    newStarsBonus: metaOutcome.newStarsBonus,
    starBreakdown: metaOutcome.starBreakdown,
    chestProgress: save.chestProgress,
    chestDelta
  });
}

function handleRaidComplete(report = {}) {
  isPlaying = false;
  isPaused = false;
  ensureMetaFields(save);

  const totalDamage = Math.max(
    0,
    Math.round(report.totalDamage ?? report.raidDamage ?? report.damage ?? 0)
  );
  const res = applyRaidResult(save, totalDamage);
  const adCheck = adManager.recordRoundComplete(save, lastPlayedLevel);
  pendingInterstitial = Boolean(adCheck.shouldShowAd);
  lastRoundCoins = res.coins || 0;
  doubleCoinsClaimed = false;
  writeSave(save);

  sound.playVictory?.();
  ui.updateHud({ coins: save.coins, raidMode: true, raidDamage: totalDamage, raidTimeLeft: 0 });
  ui.showRaidResult({
    totalDamage,
    blueprints: res.blueprints,
    coins: res.coins,
    league: res.league,
    isNewRecord: res.isNewRecord,
    bestDamage: res.bestDamage,
    attemptsLeft: res.attemptsLeft
  });
}

function handleDefeat(result = {}) {
  isPlaying = false;
  isPaused = false;

  const levelConfig = getLevelConfig(save.level);
  const report = collectRunReport(result, false, levelConfig);
  const prevChest = save.chestProgress || 0;

  save.coins += report.coinsEarned;
  const metaOutcome = applyRunToMeta(save, report);
  const chestDelta = Math.max(0, (save.chestProgress || 0) - prevChest);
  const adCheck = adManager.recordRoundComplete(save, lastPlayedLevel);
  pendingInterstitial = Boolean(adCheck.shouldShowAd);
  lastRoundCoins = report.coinsEarned;
  doubleCoinsClaimed = false;
  writeSave(save);

  ui.updateHud({ coins: save.coins });
  ui.showDefeat({
    ...result,
    coinsEarned: report.coinsEarned,
    kills: report.kills,
    xpGained: metaOutcome.xpGained,
    rankedUp: metaOutcome.rankedUp,
    newRank: metaOutcome.newRank,
    chestProgress: save.chestProgress,
    chestDelta
  });
}

const LEGACY_UPGRADE_KEY_MAP = {
  squad: 'startSquadLevel',
  damage: 'damageLevel',
  fireRate: 'fireRateLevel',
  crit: 'critLevel',
  armor: 'armorLevel',
  income: 'incomeLevel'
};

const VALID_UPGRADE_KEYS = new Set(UPGRADE_DEFS.map((d) => d.key));

const ui = new GameUI(uiRoot, {
  onPlay(levelId) {
    sound.unlock?.();
    startSelectedLevel(levelId);
  },

  onNextLevel() {
    sound.unlock?.();
    runWithOptionalInterstitial('post_round', () => {
      startSelectedLevel();
    });
  },

  onReplayLevel() {
    sound.unlock?.();
    runWithOptionalInterstitial('post_round', () => {
      startSelectedLevel(lastPlayedLevel || save.level);
    });
  },

  onRetry() {
    sound.unlock?.();
    runWithOptionalInterstitial('post_round', () => {
      startSelectedLevel(lastPlayedLevel || save.level);
    });
  },

  onRestart() {
    sound.unlock?.();
    if (currentMode === 'raid') {
      ui.handlers.onStartRaid?.();
    } else {
      isPaused = false;
      engine.setPaused?.(false);
      ui.showPause(false);
      startSelectedLevel(lastPlayedLevel || save.level);
    }
  },

  onMenu() {
    sound.unlock?.();
    const goMenu = () => {
      engine.setPaused?.(false);
      const levelConfig = syncMenuPreview();
      renderMenu(levelConfig);
    };
    if (!isPlaying) {
      runWithOptionalInterstitial('post_round', goMenu);
    } else {
      goMenu();
    }
  },

  onDoubleCoins(modalType) {
    sound.unlock?.();
    if (doubleCoinsClaimed || lastRoundCoins <= 0) return;
    adManager.showRewarded({
      rewardType: REWARDED_TYPES.DOUBLE_COINS,
      onReward: () => {
        if (doubleCoinsClaimed) return;
        doubleCoinsClaimed = true;
        const bonus = lastRoundCoins;
        save.coins += bonus;
        if (save.stats) {
          save.stats.totalCoinsEarned = (save.stats.totalCoinsEarned || 0) + bonus;
        }
        writeSave(save);
        sound.playVictory?.();
        ui.updateHud({ coins: save.coins });
        ui.markDoubleCoinsClaimed(modalType, bonus * 2);
        ui.showBanner(`×2 МОНЕТЫ: +${formatBigNumber(bonus)}!`, '#facc15');
      }
    });
  },

  onToggleMute() {
    sound.unlock?.();
    save.muted = !save.muted;
    sound.setMuted?.(save.muted);
    ui.setMuted(save.muted);
    writeSave(save);
  },

  onTogglePause() {
    if (!isPlaying) return;
    isPaused = !isPaused;
    engine.setPaused?.(isPaused);
    ui.showPause(isPaused);
  },

  onPause() {
    if (!isPlaying || isPaused) return;
    isPaused = true;
    engine.setPaused?.(true);
    ui.showPause(true);
  },

  onResume() {
    if (!isPlaying || !isPaused) return;
    isPaused = false;
    engine.setPaused?.(false);
    ui.showPause(false);
  },

  onOverdrive() {
    if (!isPlaying || isPaused) return;
    sound.unlock?.();
    engine.activateOverdrive?.();
  },

  onSelectPerk(perkId) {
    sound.unlock?.();
    const valid = RUN_PERKS.some((p) => p.id === perkId);
    if (!valid) return;
    save.selectedPerk = perkId;
    writeSave(save);
    renderMenu();
  },

  onClaimPatrol() {
    sound.unlock?.();
    const res = claimPatrolReward(save);
    if (!res.claimed) {
      ui.showBanner('ПАТРУЛЬ НАКАПЛИВАЕТСЯ (ОТ 15 МОНЕТ)', '#38bdf8');
      return;
    }

    writeSave(save);
    sound.playUpgrade?.();
    ui.showBanner(`ПАТРУЛЬ: +${formatBigNumber(res.coins)} МОНЕТ!`, '#facc15');
    renderMenu();
  },

  onBuyUpgrade(type) {
    sound.unlock?.();
    const key = VALID_UPGRADE_KEYS.has(type) ? type : LEGACY_UPGRADE_KEY_MAP[type];
    if (!key) return;

    const info = getUpgradeInfo(save, key);
    if (info.isMax || save.coins < info.cost) return;

    save.coins -= info.cost;
    save[key] = info.level + 1;
    writeSave(save);

    sound.playUpgrade?.();
    const levelConfig = syncMenuPreview();
    renderMenu(levelConfig);
  },

  onUpgradeBuilding(id) {
    sound.unlock?.();
    const res = upgradeOutpostBuilding(save, id);
    if (!res.upgraded) {
      if (res.reason === 'not_enough_blueprints') {
        ui.showBanner('НУЖНЫ ЧЕРТЕЖИ (ПРОЙДИ РЕЙД ИЛИ БОССА)', '#22d3ee');
      } else if (res.reason === 'not_enough_coins') {
        ui.showBanner('НЕ ХВАТАЕТ МОНЕТ', '#f59e0b');
      }
      return;
    }

    writeSave(save);
    sound.playUpgrade?.();
    ui.showBanner(`${res.building.name}: УР. ${res.building.level}!`, '#34d399');
    const levelConfig = syncMenuPreview();
    renderMenu(levelConfig);
  },

  onSelectHero(id) {
    sound.unlock?.();
    const res = selectActiveHero(save, id);
    if (!res.selected) return;

    writeSave(save);
    sound.playUpgrade?.();
    engine.setPreviewHero?.(save);
    ui.showBanner(`КОМАНДИР: ${res.hero.name}`, '#38bdf8');
    renderMenu();
  },

  onToggleHeroSquad(heroId) {
    sound.unlock?.();
    const res = toggleHeroInSquad(save, heroId);
    if (!res.changed) {
      if (res.reason === 'last_hero') {
        ui.showBanner('В ОТРЯДЕ ДОЛЖЕН БЫТЬ МИНИМУМ 1 ГЕРОЙ', '#f59e0b');
      }
      return;
    }

    writeSave(save);
    sound.playUpgrade?.();
    engine.setPreviewHero?.(save);
    const mix = res.squad || getSquadMixInfo(save);
    if (res.action === 'removed') {
      ui.showBanner(`ГЕРОЙ УБРАН · ${mix.synergyLabel}`, '#94a3b8');
    } else {
      ui.showBanner(`БОЕВОЙ МИКС: ${mix.synergyLabel}`, '#34d399');
    }
    renderMenu();
  },

  onUpgradeHero(id) {
    sound.unlock?.();
    const res = unlockOrUpgradeHero(save, id);
    if (!res.ok) {
      if (res.reason === 'level_too_low') {
        ui.showBanner(`ТРЕБУЕТСЯ СЕКТОР ${res.minLevel}+`, '#f59e0b');
      } else if (res.reason === 'not_enough_blueprints') {
        ui.showBanner('НЕ ХВАТАЕТ ЧЕРТЕЖЕЙ', '#22d3ee');
      } else if (res.reason === 'not_enough_coins') {
        ui.showBanner('НЕ ХВАТАЕТ МОНЕТ', '#f59e0b');
      }
      return;
    }

    writeSave(save);
    if (res.action === 'unlocked') {
      sound.playVictory?.();
      ui.showBanner(`ОТКРЫТ ГЕРОЙ: ${res.hero.name}!`, '#34d399');
    } else {
      sound.playUpgrade?.();
      ui.showBanner(`${res.hero.name}: УР. ${res.hero.level}!`, '#facc15');
    }
    engine.setPreviewHero?.(save);
    renderMenu();
  },

  onEvolveHero(id) {
    sound.unlock?.();
    const res = evolveHeroRarity(save, id);
    if (!res.evolved) {
      if (res.reason === 'level_too_low') {
        ui.showBanner(`НУЖЕН УР. ${res.hero.evolveRequiredLevel}`, '#f59e0b');
      } else if (res.reason === 'not_enough_blueprints') {
        ui.showBanner('НЕ ХВАТАЕТ ЧЕРТЕЖЕЙ ДЛЯ ЭВОЛЮЦИИ', '#22d3ee');
      }
      return;
    }

    writeSave(save);
    sound.playVictory?.();
    ui.showBanner(`${res.hero.name}: ${res.hero.rarityName}!`, res.hero.rarityColor || '#f59e0b');
    engine.setPreviewHero?.(save);
    renderMenu();
  },

  onRaidAgain() {
    sound.unlock?.();
    runWithOptionalInterstitial('post_round', () => {
      ui.handlers.onStartRaid?.();
    });
  },

  onStartRaid() {
    sound.unlock?.();
    ensureMetaFields(save);
    const raid = getRaidInfo(save);
    if (!raid.canRaid) {
      ui.showBanner('ПОПЫТКИ РЕЙДА НА СЕГОДНЯ ИСЧЕРПАНЫ', '#f43f5e');
      return;
    }

    stopPatrolTicker();
    const runStats = getFullPlayerStats(save);
    currentStats = runStats;
    currentMode = 'raid';
    isPlaying = true;
    isPaused = false;
    engine.setPaused?.(false);
    ui.showPause(false);

    ui.showHud({
      level: save.level,
      raidMode: true,
      raidTimeLeft: 45,
      raidDamage: 0,
      progress: 0,
      squadCount: runStats.startSquad,
      weaponName: 'Автомат',
      hasMoto: false,
      hasHeli: false,
      overdriveCharge: 0,
      overdriveActive: false,
      combo: 0,
      power: computeCombatPower(runStats.startSquad, runStats),
      coins: save.coins
    });

    if (typeof engine.startRaid === 'function') {
      engine.startRaid(runStats);
    } else {
      isPlaying = false;
      renderMenu();
      ui.showBanner('РЕЖИМ РЕЙДА НЕДОСТУПЕН', '#f59e0b');
    }
  },

  onClaimMission(missionId) {
    sound.unlock?.();
    const res = claimMission(save, missionId);
    if (!res) return;

    writeSave(save);
    sound.playUpgrade?.();
    if (res.rankedUp && res.newRank) {
      ui.showBanner(`ЗВАНИЕ: ${res.newRank.title}!`, '#facc15');
    } else {
      ui.showBanner(`+${formatBigNumber(res.coins)} МОНЕТ • +${formatBigNumber(res.xp)} XP`, '#34d399');
    }
    renderMenu();
  },

  onClaimChest() {
    sound.unlock?.();
    const res = claimSupplyChest(save);
    if (!res) return;

    writeSave(save);
    sound.playVictory?.();
    const bpText = res.blueprints ? ` • +${res.blueprints} ЧЕРТ.` : '';
    if (res.rankedUp && res.newRank) {
      ui.showBanner(`СУНДУК! +${formatBigNumber(res.coins)}${bpText} • ${res.newRank.title}!`, '#facc15');
    } else {
      ui.showBanner(`СУНДУК: +${formatBigNumber(res.coins)} МОНЕТ${bpText}`, '#facc15');
    }
    renderMenu();
  },

  onClaimDaily() {
    sound.unlock?.();
    const res = claimDailyBonus(save);
    if (!res) return;

    writeSave(save);
    sound.playUpgrade?.();
    const bpText = res.blueprints ? ` • +${res.blueprints} ЧЕРТ.` : '';
    if (res.rankedUp && res.newRank) {
      ui.showBanner(`ДЕНЬ ${res.day}: +${formatBigNumber(res.coins)}${bpText} • ${res.newRank.title}!`, '#facc15');
    } else {
      ui.showBanner(`ДЕНЬ ${res.day}: +${formatBigNumber(res.coins)} МОНЕТ${bpText}`, '#facc15');
    }
    renderMenu();
  },

  onSelectLevel(nextLevel) {
    const unlocked = Math.max(save.unlockedLevel || 1, save.bestLevel || 1, save.level || 1);
    const maxLevel = Math.min(MAX_LEVEL, Math.max(4, unlocked));
    const clamped = Math.max(1, Math.min(maxLevel, nextLevel));
    if (clamped === save.level) return;

    save.level = clamped;
    writeSave(save);
    const levelConfig = syncMenuPreview();
    renderMenu(levelConfig);
  }
});

const handleHudUpdate = (hud = {}) => {
  const squadCount = hud.squadCount ?? hud.squad ?? currentStats.startSquad;
  const power =
    typeof hud.power === 'number'
      ? hud.power
      : computeCombatPower(
          squadCount,
          currentStats,
          hud.weaponId || 'pistol',
          Boolean(hud.hasMoto),
          Boolean(hud.hasHeli)
        );
  const runCoins = typeof hud.coins === 'number' ? hud.coins : 0;

  const overdriveCharge =
    typeof hud.overdriveCharge === 'number'
      ? hud.overdriveCharge
      : engine.overdriveCharge ?? 0;
  const overdriveTimer =
    typeof hud.overdriveTimer === 'number'
      ? hud.overdriveTimer
      : engine.overdriveTimer ?? 0;
  const overdriveActive =
    typeof hud.overdriveActive === 'boolean'
      ? hud.overdriveActive
      : overdriveTimer > 0;
  const combo =
    typeof hud.combo === 'number' ? hud.combo : engine.comboCount ?? 0;

  ui.updateHud({
    ...hud,
    squadCount,
    power,
    coins: save.coins + runCoins,
    overdriveCharge,
    overdriveTimer,
    overdriveActive,
    combo
  });
};

const engine = new GameEngine(canvas, {
  sound,
  onHud: handleHudUpdate,
  onHudUpdate: handleHudUpdate,
  onBanner: (text, color) => {
    ui.showBanner(text, color);
  },
  onVictory: (result) => {
    handleVictory(result);
  },
  onDefeat: (result) => {
    handleDefeat(result);
  },
  onRaidComplete: (report) => {
    handleRaidComplete(report);
  }
});

adManager.setPreviewHandler((opts) => {
  ui.showAdPreview(opts);
});

window.addEventListener('resize', () => {
  engine.resize();
});

window.addEventListener(
  'pointerdown',
  () => {
    sound.unlock?.();
  },
  { once: true, passive: true }
);

engine.resize();
const initialLevelConfig = syncMenuPreview();
renderMenu(initialLevelConfig);
