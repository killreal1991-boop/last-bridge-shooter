export const BRIDGE_WIDTH = 9.2;
export const PLAYER_HALF_LIMIT = 3.5;
export const RUN_SPEED = 11.5;

export const THEMES = {
  highway: {
    id: 'highway',
    name: 'Океанский мост',
    sky: 0x3b82f6,
    fog: 0x60a5fa,
    road: 0x374151,
    roadStripe: 0xf8fafc,
    rail: 0x94a3b8,
    sideColor: 0x1e3a5f,
    ambient: 0xdbeafe,
    sun: 0xfff7ed,
    isWinter: false,
    envType: 'ocean'
  },
  city: {
    id: 'city',
    name: 'Разрушенный мегаполис',
    sky: 0x1e293b,
    fog: 0x334155,
    road: 0x272a33,
    roadStripe: 0xfacc15,
    rail: 0x64748b,
    sideColor: 0x0f172a,
    ambient: 0xcbd5e1,
    sun: 0xfde68a,
    isWinter: false,
    envType: 'city'
  },
  desert: {
    id: 'desert',
    name: 'Пустынный каньон',
    sky: 0xd97757,
    fog: 0xe89973,
    road: 0x4b4239,
    roadStripe: 0xfef08a,
    rail: 0x927050,
    sideColor: 0xb45309,
    ambient: 0xffedd5,
    sun: 0xfdba74,
    isWinter: false,
    envType: 'desert'
  },
  winter: {
    id: 'winter',
    name: 'Арктическая трасса',
    sky: 0x4ea1e8,
    fog: 0x76bef5,
    road: 0x64748b,
    roadStripe: 0xffffff,
    rail: 0xcbd5e1,
    sideColor: 0x93c5fd,
    ambient: 0xe0f2fe,
    sun: 0xffffff,
    isWinter: true,
    envType: 'winter'
  },
  volcano: {
    id: 'volcano',
    name: 'Вулканический кряж',
    sky: 0x2b1212,
    fog: 0x5c1d18,
    road: 0x262223,
    roadStripe: 0xf97316,
    rail: 0x57534e,
    sideColor: 0x450a0a,
    ambient: 0xfed7aa,
    sun: 0xfb923c,
    isWinter: false,
    envType: 'volcano'
  },
  cyber: {
    id: 'cyber',
    name: 'Кибер-Цитадель',
    sky: 0x0b1026,
    fog: 0x1e1b4b,
    road: 0x181c30,
    roadStripe: 0x22d3ee,
    rail: 0x475569,
    sideColor: 0x090d1f,
    ambient: 0xa5f3fc,
    sun: 0x818cf8,
    isWinter: false,
    envType: 'cyber'
  },
  sunset: {
    id: 'sunset',
    name: 'Пустынный каньон',
    sky: 0xd97757,
    fog: 0xe89973,
    road: 0x4b4239,
    roadStripe: 0xfef08a,
    rail: 0x927050,
    sideColor: 0xb45309,
    ambient: 0xffedd5,
    sun: 0xfdba74,
    isWinter: false,
    envType: 'desert'
  }
};

export const WEAPONS = {
  pistol: {
    id: 'pistol',
    name: 'Автомат',
    fireRate: 3.4,
    damage: 1.0,
    bulletSpeed: 54,
    spread: 0.04,
    pellets: 1,
    color: 0x38bdf8,
    size: 0.16
  },
  smg: {
    id: 'smg',
    name: 'Штурм-SMG',
    fireRate: 5.5,
    damage: 1.15,
    bulletSpeed: 60,
    spread: 0.08,
    pellets: 1,
    color: 0x22d3ee,
    size: 0.17
  },
  shotgun: {
    id: 'shotgun',
    name: 'Дробовик',
    fireRate: 2.3,
    damage: 1.25,
    bulletSpeed: 52,
    spread: 0.24,
    pellets: 3,
    color: 0xfacc15,
    size: 0.18
  },
  minigun: {
    id: 'minigun',
    name: 'Миниган',
    fireRate: 8.5,
    damage: 1.2,
    bulletSpeed: 68,
    spread: 0.11,
    pellets: 1,
    color: 0xf97316,
    size: 0.19
  },
  laser: {
    id: 'laser',
    name: 'Плазма-лазер',
    fireRate: 6.2,
    damage: 2.2,
    bulletSpeed: 84,
    spread: 0.03,
    pellets: 1,
    color: 0xc084fc,
    size: 0.22
  }
};

export const STORAGE_KEY = 'last_bridge_shooter_save_v1';

function sanitizeNonNegInt(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.floor(num);
}

function sanitizePositiveInt(value, fallback = 1) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.floor(num);
}

export function loadSave() {
  const defaults = {
    level: 1,
    coins: 120,
    startSquadLevel: 0,
    damageLevel: 0,
    fireRateLevel: 0,
    muted: false,
    bestLevel: 1
  };
  try {
    if (typeof localStorage === 'undefined') return { ...defaults };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...defaults };
    }
    const merged = { ...defaults, ...parsed };
    merged.level = sanitizePositiveInt(merged.level, defaults.level);
    merged.bestLevel = Math.max(merged.level, sanitizePositiveInt(merged.bestLevel, defaults.bestLevel));
    if (merged.unlockedLevel !== undefined) {
      merged.unlockedLevel = Math.max(
        merged.bestLevel,
        sanitizePositiveInt(merged.unlockedLevel, merged.bestLevel)
      );
    }
    merged.coins = sanitizeNonNegInt(merged.coins, defaults.coins);
    if (merged.blueprints !== undefined) {
      merged.blueprints = sanitizeNonNegInt(merged.blueprints, 0);
    }
    merged.startSquadLevel = sanitizeNonNegInt(merged.startSquadLevel, 0);
    merged.damageLevel = sanitizeNonNegInt(merged.damageLevel, 0);
    merged.fireRateLevel = sanitizeNonNegInt(merged.fireRateLevel, 0);
    if (merged.critLevel !== undefined) {
      merged.critLevel = sanitizeNonNegInt(merged.critLevel, 0);
    }
    if (merged.armorLevel !== undefined) {
      merged.armorLevel = sanitizeNonNegInt(merged.armorLevel, 0);
    }
    if (merged.incomeLevel !== undefined) {
      merged.incomeLevel = sanitizeNonNegInt(merged.incomeLevel, 0);
    }
    if (merged.xp !== undefined) {
      merged.xp = sanitizeNonNegInt(merged.xp, 0);
    }
    merged.muted = Boolean(merged.muted);
    return merged;
  } catch {
    return { ...defaults };
  }
}

export function writeSave(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }
  try {
    if (typeof localStorage === 'undefined') return false;
    const serialized = JSON.stringify(data, (_key, val) =>
      typeof val === 'number' && !Number.isFinite(val) ? 0 : val
    );
    if (typeof serialized !== 'string') return false;
    localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch {
    // ignore QuotaExceededError / SecurityError / circular structure errors
    return false;
  }
}

export function saveProgress(data) {
  return writeSave(data);
}

export function getUpgradeCost(level) {
  const safeLevel = sanitizeNonNegInt(level, 0);
  const raw = 60 * Math.pow(1.45, safeLevel);
  return Number.isFinite(raw) ? Math.round(raw) : Number.MAX_SAFE_INTEGER;
}

export function getPlayerStats(save) {
  const startSquadLevel = sanitizeNonNegInt(save?.startSquadLevel, 0);
  const damageLevel = sanitizeNonNegInt(save?.damageLevel, 0);
  const fireRateLevel = sanitizeNonNegInt(save?.fireRateLevel, 0);
  return {
    startSquad: 3 + startSquadLevel * 2,
    damageMult: 1 + damageLevel * 0.22,
    fireRateMult: 1 + fireRateLevel * 0.15
  };
}
