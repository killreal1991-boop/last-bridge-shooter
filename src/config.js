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
    envType: 'ocean',
    accentColor: 0x38bdf8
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
    envType: 'city',
    accentColor: 0xfacc15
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
    envType: 'desert',
    accentColor: 0xf59e0b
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
    envType: 'winter',
    accentColor: 0x7dd3fc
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
    envType: 'volcano',
    accentColor: 0xf97316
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
    envType: 'cyber',
    accentColor: 0x22d3ee
  },
  jungle: {
    id: 'jungle',
    name: 'Тропические джунгли',
    sky: 0x1d6f5f,
    fog: 0x2f8f72,
    road: 0x3b3a32,
    roadStripe: 0xd9f99d,
    rail: 0x657a59,
    sideColor: 0x14532d,
    ambient: 0xd9f99d,
    sun: 0xfef08a,
    isWinter: false,
    envType: 'jungle',
    accentColor: 0x4ade80
  },
  industrial: {
    id: 'industrial',
    name: 'Стальной завод',
    sky: 0x3a322d,
    fog: 0x574c44,
    road: 0x292524,
    roadStripe: 0xfb923c,
    rail: 0x78716c,
    sideColor: 0x1c1917,
    ambient: 0xfde68a,
    sun: 0xf97316,
    isWinter: false,
    envType: 'industrial',
    accentColor: 0xea580c
  },
  harbor: {
    id: 'harbor',
    name: 'Портовый терминал',
    sky: 0x2c5e8a,
    fog: 0x4d82ab,
    road: 0x334155,
    roadStripe: 0xfbbf24,
    rail: 0x94a3b8,
    sideColor: 0x0c4a6e,
    ambient: 0xe0f2fe,
    sun: 0xfef3c7,
    isWinter: false,
    envType: 'harbor',
    accentColor: 0x0ea5e9
  },
  swamp: {
    id: 'swamp',
    name: 'Токсичное болото',
    sky: 0x1e2e20,
    fog: 0x334d2b,
    road: 0x262c24,
    roadStripe: 0xa3e635,
    rail: 0x4d5e48,
    sideColor: 0x1a2e05,
    ambient: 0xbef264,
    sun: 0x84cc16,
    isWinter: false,
    envType: 'swamp',
    accentColor: 0x84cc16
  },
  alpine: {
    id: 'alpine',
    name: 'Альпийский перевал',
    sky: 0x5b9bd5,
    fog: 0x9cc5eb,
    road: 0x4b5563,
    roadStripe: 0xf8fafc,
    rail: 0xd1d5db,
    sideColor: 0x475569,
    ambient: 0xeef6ff,
    sun: 0xfffbeb,
    isWinter: true,
    envType: 'alpine',
    accentColor: 0x60a5fa
  },
  canyon_red: {
    id: 'canyon_red',
    name: 'Марсианский каньон',
    sky: 0x8f3422,
    fog: 0xb84a32,
    road: 0x3d241f,
    roadStripe: 0xfdba74,
    rail: 0x8c4a38,
    sideColor: 0x7c2d12,
    ambient: 0xffd7c2,
    sun: 0xfb923c,
    isWinter: false,
    envType: 'canyon_red',
    accentColor: 0xef4444
  },
  spaceport: {
    id: 'spaceport',
    name: 'Орбитальный космодром',
    sky: 0x0f172a,
    fog: 0x1e293b,
    road: 0x1e2436,
    roadStripe: 0x38bdf8,
    rail: 0x64748b,
    sideColor: 0x020617,
    ambient: 0xbae6fd,
    sun: 0xe0f2fe,
    isWinter: false,
    envType: 'spaceport',
    accentColor: 0x38bdf8
  },
  lunar: {
    id: 'lunar',
    name: 'Лунная база',
    sky: 0x05070f,
    fog: 0x111827,
    road: 0x3f4450,
    roadStripe: 0xe2e8f0,
    rail: 0x9ca3af,
    sideColor: 0x1f2937,
    ambient: 0xd1d5db,
    sun: 0xf8fafc,
    isWinter: false,
    envType: 'lunar',
    accentColor: 0xcbd5e1
  },
  ruins: {
    id: 'ruins',
    name: 'Древний акведук',
    sky: 0x7c6a56,
    fog: 0xa6937c,
    road: 0x574c40,
    roadStripe: 0xfef3c7,
    rail: 0xa89984,
    sideColor: 0x443a30,
    ambient: 0xfef3c7,
    sun: 0xfde68a,
    isWinter: false,
    envType: 'ruins',
    accentColor: 0xd97706
  },
  glacier: {
    id: 'glacier',
    name: 'Кристальный ледник',
    sky: 0x164e63,
    fog: 0x22d3ee,
    road: 0x335c75,
    roadStripe: 0xecfeff,
    rail: 0xa5f3fc,
    sideColor: 0x083344,
    ambient: 0xcffafe,
    sun: 0xe0f2fe,
    isWinter: true,
    envType: 'glacier',
    accentColor: 0x06b6d4
  },
  neon_tokyo: {
    id: 'neon_tokyo',
    name: 'Неоновый мегаполис',
    sky: 0x120924,
    fog: 0x2e1065,
    road: 0x171426,
    roadStripe: 0xf43f5e,
    rail: 0x6d28d9,
    sideColor: 0x0d061a,
    ambient: 0xf5d0fe,
    sun: 0xe879f9,
    isWinter: false,
    envType: 'neon_tokyo',
    accentColor: 0xf43f5e
  },
  citadel_omega: {
    id: 'citadel_omega',
    name: 'Крепость Омега',
    sky: 0x1a0814,
    fog: 0x450a24,
    road: 0x1f1722,
    roadStripe: 0xfb7185,
    rail: 0x7f1d1d,
    sideColor: 0x11050c,
    ambient: 0xfecdd3,
    sun: 0xf43f5e,
    isWinter: false,
    envType: 'citadel_omega',
    accentColor: 0xe11d48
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
    envType: 'desert',
    accentColor: 0xf59e0b
  }
};

export const TIME_OF_DAY_PRESETS = {
  dawn: {
    id: 'dawn',
    name: 'Рассвет',
    icon: '🌅',
    skyTint: 0xffb38a,
    fogTint: 0xfdba8c,
    ambientMult: 0.92,
    sunMult: 0.95,
    isNight: false
  },
  day: {
    id: 'day',
    name: 'День',
    icon: '☀️',
    skyTint: 0xffffff,
    fogTint: 0xffffff,
    ambientMult: 1.0,
    sunMult: 1.0,
    isNight: false
  },
  golden: {
    id: 'golden',
    name: 'Закат',
    icon: '🌇',
    skyTint: 0xff9254,
    fogTint: 0xf97316,
    ambientMult: 0.88,
    sunMult: 0.92,
    isNight: false
  },
  dusk: {
    id: 'dusk',
    name: 'Сумерки',
    icon: '🌆',
    skyTint: 0x6b63b5,
    fogTint: 0x5b5299,
    ambientMult: 0.68,
    sunMult: 0.55,
    isNight: false
  },
  night: {
    id: 'night',
    name: 'Ночь',
    icon: '🌙',
    skyTint: 0x162447,
    fogTint: 0x101c38,
    ambientMult: 0.45,
    sunMult: 0.35,
    isNight: true
  },
  blood_moon: {
    id: 'blood_moon',
    name: 'Багровая луна',
    icon: '🩸',
    skyTint: 0x7f1d1d,
    fogTint: 0x5c1118,
    ambientMult: 0.55,
    sunMult: 0.5,
    isNight: true
  }
};

export const WEATHER_PRESETS = {
  clear: {
    id: 'clear',
    name: 'Ясно',
    icon: '☀️',
    surface: 'dry',
    fogBoost: 0.0,
    hasLightning: false
  },
  rain: {
    id: 'rain',
    name: 'Дождь и лужи',
    icon: '🌧',
    surface: 'wet',
    fogBoost: 0.25,
    hasLightning: false
  },
  storm: {
    id: 'storm',
    name: 'Гроза и ливень',
    icon: '⛈',
    surface: 'wet',
    fogBoost: 0.42,
    hasLightning: true
  },
  snow: {
    id: 'snow',
    name: 'Снегопад',
    icon: '❄️',
    surface: 'snow',
    fogBoost: 0.28,
    hasLightning: false
  },
  blizzard: {
    id: 'blizzard',
    name: 'Метель',
    icon: '🌨',
    surface: 'snow',
    fogBoost: 0.52,
    hasLightning: false
  },
  fog: {
    id: 'fog',
    name: 'Густой туман',
    icon: '🌫',
    surface: 'wet',
    fogBoost: 0.65,
    hasLightning: false
  },
  sand_ash: {
    id: 'sand_ash',
    name: 'Буря / Пепел',
    icon: '🌪',
    surface: 'dry',
    fogBoost: 0.48,
    hasLightning: false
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

export const STORAGE_KEY = 'last_bridge_shooter_save_v2';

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
    try {
      localStorage.removeItem('last_bridge_shooter_save_v1');
    } catch {
      // ignore legacy cleanup errors
    }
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
