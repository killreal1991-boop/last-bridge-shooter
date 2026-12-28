// Уровни построены из последовательности "шотов" (как в топовых рекламных роликах Last War / Whiteout Survival).
// Каждый шот имеет координату z (вдоль моста в сторону -Z; игрок бежит вперёд по -Z).
// Поддерживаемые типы шотов:
//   - gate_cascade: плотная цепочка из count (6-12) синих ворот +1/+2 подряд на одной полосе
//   - gate_pair: классическая пара ворот слева/справа (add / mul, shootable)
//   - obstacle_row: ряд препятствий (barrel, tire_stack, snowball, container) с наградами (helicopter, moto, weapon, squad, biplane)
//   - hazard_row: тактические опасности и пикапы (explosive_barrel, road_crack, barricade, enemy_turret, rolling_barrel, drone_pickup)
//   - miniboss_horde: крупный мини-босс (bossType, bossSubtitle) во главе плотной орды (enemyType)
//   - enemy_wave: плотная волна врагов (enemyType: 'raider' | 'shield' | 'runner' | 'cyber' | 'desert' | 'lava' | 'mixed')
//   - boss: финальный босс уровня (bossType: 'titan' | 'ice' | 'mech' | 'general' | 'urban_juggernaut' | 'sand_scorpion' | 'magma_overlord', bossSubtitle, bossPhases)

import { TIME_OF_DAY_PRESETS, WEATHER_PRESETS } from './config.js';

export const MAX_LEVEL = 10000;

export const LOCATION_THEMES = [
  'highway',
  'city',
  'desert',
  'winter',
  'volcano',
  'cyber',
  'jungle',
  'industrial',
  'harbor',
  'swamp',
  'alpine',
  'canyon_red',
  'spaceport',
  'lunar',
  'ruins',
  'glacier',
  'neon_tokyo',
  'citadel_omega'
];

export const LOCATION_NAMES = {
  highway: 'Океанский мост',
  city: 'Разрушенный мегаполис',
  desert: 'Пустынный каньон',
  winter: 'Арктическая трасса',
  volcano: 'Вулканический кряж',
  cyber: 'Кибер-Цитадель',
  jungle: 'Тропические джунгли',
  industrial: 'Стальной завод',
  harbor: 'Портовый терминал',
  swamp: 'Токсичное болото',
  alpine: 'Альпийский перевал',
  canyon_red: 'Марсианский каньон',
  spaceport: 'Орбитальный космодром',
  lunar: 'Лунная база',
  ruins: 'Древний акведук',
  glacier: 'Кристальный ледник',
  neon_tokyo: 'Неоновый мегаполис',
  citadel_omega: 'Крепость Омега',
  sunset: 'Пустынный каньон'
};

// 200 уникальных именованных локаций (смена каждые 10 уровней на L1..L2000)
export const ZONE_NAMES_200 = [
  // L1-30: highway
  'Северный пролёт', 'Штормовой пирс', 'Океанская развязка',
  // L31-60: city
  'Затопленный квартал', 'Проспект руин', 'Деловой монолит',
  // L61-90: desert
  'Пыльный каньон', 'Солнечный обрыв', 'Дюнный перевал',
  // L91-120: winter
  'Ледяной тракт', 'Полярный пост', 'Заснеженный мост',
  // L121-150: volcano
  'Лавовый разлом', 'Пепельный гребень', 'Кальдера Огня',
  // L151-180: cyber
  'Кибер-эстакада', 'Серверный шлюз', 'Ядро Матрицы',
  // L181-210: jungle
  'Лиановый виадук', 'Тропический брод', 'Изумрудный грот',
  // L211-240: industrial
  'Доменный пролёт', 'Стальной конвейер', 'Литейный узел',
  // L241-270: harbor
  'Контейнерный док', 'Причал титанов', 'Грузовой мол',
  // L271-300: swamp
  'Кислотная топь', 'Туманный отстойник', 'Гнилой шлюз',
  // L301-330: alpine
  'Облачный хребет', 'Орлиный серпантин', 'Горный тоннель',
  // L331-360: canyon_red
  'Красный разлом', 'Пылевой кратер', 'Марсианский спуск',
  // L361-390: spaceport
  'Стартовый стол', 'Ангар шаттлов', 'Пусковая эстакада',
  // L391-420: lunar
  'Море Спокойствия', 'Лунный купол', 'Кратер Тихо',
  // L421-450: ruins
  'Аркадский мост', 'Каменный акведук', 'Забытый бастион',
  // L451-480: glacier
  'Ледяная расщелина', 'Кристальный грот', 'Синий торос',
  // L481-510: neon_tokyo
  'Неоновая развязка', 'Квартал голограмм', 'Башня Акира',
  // L511-540: citadel_omega
  'Врата Омеги', 'Багровый бастион', 'Тронный шпиль',
  // L541-2000: 146 уникальных зон фронтира (главы 55..200)
  'Волнорез Альфа', 'Маяк Свободы', 'Бухта Бурь', 'Рифовый виадук', 'Глубокий пролив',
  'Морская застава', 'Шквалистый мыс', 'Приливный шлюз', 'Атлантический створ', 'Кордонный пирс',
  'Стеклянный проспект', 'Бетонный каньон', 'Станция Метро-9', 'Эстакада Забвения', 'Квартал Теней',
  'Разбитый вокзал', 'Башня Связи', 'Кольцевой пролёт', 'Тёмный бульвар', 'Руины Сената',
  'Барханная трасса', 'Солёное плато', 'Ущелье Ветров', 'Караванный мост', 'Песчаная застава',
  'Выжженный оазис', 'Янтарный обрыв', 'Сухое русло', 'Знойный каньон', 'Солнечный шпиль',
  'Мёрзлый пролив', 'Снежная дамба', 'Инеевый гребень', 'Вьюжный рубеж', 'Полярный маяк',
  'Студёный кордон', 'Белая застава', 'Морозный виадук', 'Северный редут', 'Холодный створ',
  'Базальтовый мост', 'Огненная трещина', 'Дымный перевал', 'Магмовый канал', 'Шлаковый тракт',
  'Жерло Титана', 'Пылающий уступ', 'Обсидиановый край', 'Серный пролёт', 'Раскалённый вал',
  'Нейронный мост', 'Оптический канал', 'Узел Перехвата', 'Квантовый шлюз', 'Цифровой бастион',
  'Сектор Брандмауэра', 'Линия Синтеза', 'Магистраль Кода', 'Реакторный пролёт', 'Шина Данных',
  'Дикая переправа', 'Папоротниковый мост', 'Водопадный каньон', 'Бамбуковый рубеж', 'Душная просека',
  'Корневой виадук', 'Джунглевый форт', 'Тропа Ягуара', 'Зелёный тоннель', 'Затерянная пристань',
  'Прокатный стан', 'Цех Сборки-4', 'Коксовая эстакада', 'Крановый пролёт', 'Турбинный зал',
  'Шламовый мост', 'Заводской шлюз', 'Кузница Синдиката', 'Паровой коллектор', 'Трубопроводный вал',
  'Сухой док №7', 'Таможенный пирс', 'Якорная стоянка', 'Нефтяной терминал', 'Лоцманский мост',
  'Фарватерный створ', 'Шлюзовая камера', 'Портовая стрела', 'Береговой кран', 'Гавань Акул',
  'Ядовитая протока', 'Сероводородный мост', 'Болотный кордон', 'Зелёная лагуна', 'Химический сток',
  'Мутный перекат', 'Торфяной рубеж', 'Сырой виадук', 'Испарительный пруд', 'Ржавый шлюз',
  'Снежный пик', 'Каменный карниз', 'Ледниковый спуск', 'Перевал Грозы', 'Скальный мост',
  'Высокогорный пост', 'Лавинный коридор', 'Хребет Кондора', 'Туманный перевал', 'Альпийский редут',
  'Ржавый каньон', 'Охровое плато', 'Долина Маринера', 'Красная расщелина', 'Пыльная дуга',
  'Багровый уступ', 'Каменная гряда', 'Марсианский мост', 'Ветровой гребень', 'Каньон Эхо',
  'Орбитальный лифт', 'Топливная рампа', 'Радарное поле', 'Диспетчерский мост', 'Космодром Восток',
  'Вакуумный шлюз', 'Разгонная полоса', 'Телеметрический пост', 'Пусковой сектор', 'Орбитальный пирс',
  'База Селена', 'Реголитовый тракт', 'Кратер Коперник', 'Лунный монорельс', 'Станция Затмение',
  'Мраморный пролёт', 'Колоннада Времён', 'Древний форпост', 'Руины Империи', 'Античный виадук',
  'Алмазный разлом', 'Ледяной каньон', 'Аврора-мост', 'Неоновый квартал', 'Сияющий проспект',
  'Цитадель Судьбы'
];

export function getLocationIndex(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  return ((Math.floor((L - 1) / 10)) % ZONE_NAMES_200.length) + 1;
}

export function getZoneNameForLevel(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  const idx = Math.floor((L - 1) / 10);
  const baseName = ZONE_NAMES_200[idx % ZONE_NAMES_200.length];
  if (L <= 2000) return baseName;
  const cycle = Math.floor(idx / ZONE_NAMES_200.length) + 1;
  return `${baseName} · Цикл ${cycle}`;
}

export function getThemeForLevel(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L <= 540) {
    return LOCATION_THEMES[Math.floor((L - 1) / 30)];
  }
  const chapterIdx = Math.floor((L - 541) / 10);
  // Шаг 5 взаимно прост с 18 -> все 18 биомов равномерно чередуются без повторов подряд
  const biomeIdx = (chapterIdx * 5 + Math.floor(chapterIdx / 18)) % LOCATION_THEMES.length;
  return LOCATION_THEMES[biomeIdx];
}

export function getLocationName(themeId) {
  return LOCATION_NAMES[themeId] || LOCATION_NAMES.highway;
}

const EARLY_ENV_SCHEDULE = {
  1: { timeOfDay: 'day', weather: 'clear' },
  2: { timeOfDay: 'golden', weather: 'clear' },
  3: { timeOfDay: 'day', weather: 'rain' },
  4: { timeOfDay: 'dusk', weather: 'fog' },
  5: { timeOfDay: 'night', weather: 'clear' },
  6: { timeOfDay: 'night', weather: 'storm' },
  7: { timeOfDay: 'dawn', weather: 'clear' },
  8: { timeOfDay: 'day', weather: 'snow' },
  9: { timeOfDay: 'dusk', weather: 'blizzard' },
  10: { timeOfDay: 'blood_moon', weather: 'storm' }
};

const BIOME_ENV_POOLS = {
  lunar: {
    times: ['night', 'dawn', 'blood_moon', 'dusk', 'night'],
    weathers: ['clear', 'fog', 'sand_ash', 'clear'],
    bossTime: 'blood_moon',
    bossWeather: 'sand_ash'
  },
  cold: {
    times: ['day', 'dawn', 'dusk', 'night', 'golden', 'blood_moon'],
    weathers: ['snow', 'clear', 'blizzard', 'fog', 'snow'],
    bossTime: 'night',
    bossWeather: 'blizzard'
  },
  arid: {
    times: ['golden', 'day', 'dusk', 'blood_moon', 'night', 'dawn'],
    weathers: ['sand_ash', 'clear', 'fog', 'sand_ash', 'clear'],
    bossTime: 'blood_moon',
    bossWeather: 'sand_ash'
  },
  scifi: {
    times: ['night', 'dusk', 'blood_moon', 'dawn', 'day', 'golden'],
    weathers: ['clear', 'rain', 'storm', 'fog', 'sand_ash'],
    bossTime: 'blood_moon',
    bossWeather: 'storm'
  },
  full: {
    times: ['day', 'golden', 'dusk', 'night', 'dawn', 'blood_moon'],
    weathers: ['clear', 'rain', 'fog', 'storm', 'snow', 'blizzard', 'sand_ash'],
    bossTime: 'blood_moon',
    bossWeather: 'storm'
  }
};

function getBiomeEnvPool(themeId) {
  if (themeId === 'lunar') return BIOME_ENV_POOLS.lunar;
  if (themeId === 'winter' || themeId === 'glacier' || themeId === 'alpine') {
    return BIOME_ENV_POOLS.cold;
  }
  if (themeId === 'volcano' || themeId === 'desert' || themeId === 'canyon_red') {
    return BIOME_ENV_POOLS.arid;
  }
  if (themeId === 'spaceport' || themeId === 'cyber' || themeId === 'citadel_omega') {
    return BIOME_ENV_POOLS.scifi;
  }
  return BIOME_ENV_POOLS.full;
}

export function getEnvironmentForLevel(levelId, themeId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  const resolvedTheme = themeId || getThemeForLevel(L);

  let todId;
  let weatherId;

  if (EARLY_ENV_SCHEDULE[L]) {
    todId = EARLY_ENV_SCHEDULE[L].timeOfDay;
    weatherId = EARLY_ENV_SCHEDULE[L].weather;
  } else {
    const pool = getBiomeEnvPool(resolvedTheme);
    if (L % 10 === 0) {
      todId = pool.bossTime;
      weatherId = pool.bossWeather;
    } else {
      const idx = L - 1;
      const sectorShift = Math.floor(idx / 10);
      todId = pool.times[(idx + sectorShift) % pool.times.length];
      weatherId = pool.weathers[(idx * 2 + sectorShift) % pool.weathers.length];
    }
  }

  const tod = TIME_OF_DAY_PRESETS[todId] || TIME_OF_DAY_PRESETS.day;
  const w = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.clear;

  return {
    timeOfDay: tod.id,
    timeOfDayName: tod.name,
    timeOfDayIcon: tod.icon,
    weather: w.id,
    weatherName: w.name,
    weatherIcon: w.icon,
    surface: w.surface
  };
}

const SCALE_AT_LEVEL_10 = 1 + 9 * 0.55 + Math.pow(9, 1.55) * 0.14; // ~10.17

/**
 * Плавная единая кривая сложности на 10 000 уровней (без переполнения Infinity/NaN).
 * - Уровень 1: 1.0 (комфортный старт)
 * - Уровни 2..10: плавный разгон до ~10.17
 * - Уровни 11..10000: постепенный степенной рост L^1.72 (ограничен 1e24)
 */
export function getLevelDifficultyScale(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L === 1) return 1.0;
  let scale;
  if (L <= 10) {
    scale = 1 + (L - 1) * 0.55 + Math.pow(L - 1, 1.55) * 0.14;
  } else {
    scale = SCALE_AT_LEVEL_10 * Math.pow(L / 10, 1.72);
  }
  return Number.isFinite(scale) ? Math.min(1e24, scale) : 1e24;
}

/**
 * Плавный множитель HP боссов и мини-боссов (пик хардкора на L1000..L10000, а не на L29):
 * - L1..L10:      1.00
 * - L11..L50:     1.00 -> 1.48 (+1.2% за уровень)
 * - L51..L250:    1.48 -> 3.00 (+0.76% за уровень)
 * - L251..L1000:  3.00 -> 8.50
 * - L1001..10000: 8.50 -> 38.00
 */
export function getBossHardMultiplier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L <= 10) return 1.0;
  if (L <= 50) {
    const t = (L - 10) / 40;
    return Number((1.0 + t * 0.48).toFixed(2));
  }
  if (L <= 250) {
    const t = (L - 50) / 200;
    return Number((1.48 + t * 1.52).toFixed(2));
  }
  if (L <= 1000) {
    const t = (L - 250) / 750;
    return Number((3.0 + t * 5.5).toFixed(2));
  }
  const t = Math.min(1, (L - 1000) / 9000);
  return Number((8.5 + t * 29.5).toFixed(2));
}

export function getLevelHardTier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  const bossMult = getBossHardMultiplier(L);
  if (L <= 10) {
    return { tier: 'normal', label: 'Стандарт', bossMult };
  }
  if (L <= 100) {
    return { tier: 'veteran', label: 'Ветеран', bossMult };
  }
  if (L <= 1000) {
    return { tier: 'legendary', label: 'ЭЛИТА', bossMult };
  }
  return { tier: 'mythic', label: 'ЛЕГЕНДА', bossMult };
}

export function getWaveHardHpMultiplier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L <= 15) return 1.0;
  if (L <= 100) {
    const t = (L - 15) / 85;
    return Number((1.0 + t * 0.55).toFixed(2));
  }
  if (L <= 1000) {
    const t = (L - 100) / 900;
    return Number((1.55 + t * 1.65).toFixed(2));
  }
  const t = Math.min(1, (L - 1000) / 9000);
  return Number((3.2 + t * 4.3).toFixed(2));
}

export function getEnemySpeedMult(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L === 1) return 0.76;
  if (L <= 30) {
    const t = (L - 1) / 29;
    return Number((0.76 + t * 0.18).toFixed(4));
  }
  if (L <= 100) {
    const t = (L - 30) / 70;
    return Number((0.94 + t * 0.1).toFixed(4));
  }
  if (L <= 1000) {
    const t = (L - 100) / 900;
    return Number((1.04 + t * 0.1).toFixed(4));
  }
  const t = Math.min(1, (L - 1000) / 9000);
  return Number(Math.min(1.24, 1.14 + t * 0.1).toFixed(4));
}

export function getProceduralRewardCoins(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  let raw;
  if (L <= 10) {
    // L1: 95 -> L10: 380
    raw = 95 * Math.pow(380 / 95, (L - 1) / 9);
  } else if (L <= 29) {
    // L10: 380 -> L29: 1,900
    raw = 380 * Math.pow(L / 10, Math.log(1900 / 380) / Math.log(29 / 10));
  } else if (L <= 100) {
    // L29: 1,900 -> L100: 18,000
    raw = 1900 * Math.pow(L / 29, Math.log(18000 / 1900) / Math.log(100 / 29));
  } else if (L <= 1000) {
    // L100: 18,000 -> L1000: 1,200,000
    raw = 18000 * Math.pow(L / 100, Math.log(1200000 / 18000) / Math.log(10));
  } else {
    // L1000: 1,200,000 -> L10000: 180,000,000
    raw = 1200000 * Math.pow(L / 1000, Math.log(180000000 / 1200000) / Math.log(10));
  }
  const rounded = Math.round(raw);
  return Number.isFinite(rounded) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(95, rounded)) : Number.MAX_SAFE_INTEGER;
}

const BOSS_ARCHETYPE_META = {
  titan: {
    subtitle: 'Штурмовой титан',
    endlessNames: ['КИБЕР-ТИТАН', 'ШТУРМОВОЙ ТИТАН', 'ТИТАН-ОМЕГА']
  },
  ice: {
    subtitle: 'Крио-колосс',
    endlessNames: ['ЛЕДЯНОЙ КОЛОСС', 'КРИО-ЛЕВИАФАН', 'МОРОЗНЫЙ ТИТАН']
  },
  mech: {
    subtitle: 'Огненный мех',
    endlessNames: ['ПИРО-ДЖАГГЕРНАУТ', 'ОГНЕННЫЙ ТИТАН', 'ВУЛКАН-МЕХ']
  },
  general: {
    subtitle: 'Командир Синдиката',
    endlessNames: ['ГЕНЕРАЛ АЛОГО ШТОРМА', 'МАРШАЛ СИНДИКАТА', 'КОМАНДОР-Х']
  },
  urban_juggernaut: {
    subtitle: 'Городской джаггернаут',
    endlessNames: ['УРБАН-ДЖАГГЕРНАУТ', 'ШТУРМОВОЙ ГОЛИАФ', 'БРОНЕ-СТРАЖ']
  },
  sand_scorpion: {
    subtitle: 'Пустынный скорпион',
    endlessNames: ['ПЕСЧАНЫЙ СКОРПИОН', 'ДЮННЫЙ ХИЩНИК', 'СКОРПИОН-ТИТАН']
  },
  magma_overlord: {
    subtitle: 'Магмовый владыка',
    endlessNames: ['МАГМОВЫЙ ВЛАДЫКА', 'ВУЛКАН-ОВЕРЛОРД', 'ОБСИДИАНОВЫЙ ТИТАН']
  },
  toxic_mutant: {
    subtitle: 'Токсичный мутант',
    endlessNames: ['ТОКСИЧНЫЙ МУТАНТ', 'КИСЛОТНЫЙ ГОЛИАФ', 'БИО-ЛЕВИАФАН']
  },
  orbital_mech: {
    subtitle: 'Орбитальный мех',
    endlessNames: ['ОРБИТАЛЬНЫЙ МЕХ', 'АСТРО-ДРЕДНОУТ', 'ЗВЁЗДНЫЙ СТРАЖ']
  },
  neon_samurai: {
    subtitle: 'Неоновый самурай',
    endlessNames: ['НЕОНОВЫЙ САМУРАЙ', 'КИБЕР-СЁГУН', 'ПРИЗРАК КЛИНКА']
  }
};

const BIOME_ROSTER = {
  highway: {
    enemies: ['raider', 'shield', 'runner', 'mixed'],
    bosses: ['titan', 'general', 'mech'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  city: {
    enemies: ['cyber', 'shield', 'raider', 'mixed'],
    bosses: ['urban_juggernaut', 'general', 'mech'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  desert: {
    enemies: ['desert', 'runner', 'raider', 'mixed'],
    bosses: ['sand_scorpion', 'mech', 'titan'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  winter: {
    enemies: ['arctic', 'shield', 'runner', 'mixed'],
    bosses: ['ice', 'titan', 'general'],
    altObstacle: () => 'snowball'
  },
  volcano: {
    enemies: ['lava', 'shield', 'runner', 'mixed'],
    bosses: ['magma_overlord', 'mech', 'titan'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  cyber: {
    enemies: ['cyber', 'lava', 'runner', 'mixed'],
    bosses: ['neon_samurai', 'urban_juggernaut', 'orbital_mech'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  jungle: {
    enemies: ['hazmat', 'runner', 'raider', 'mixed'],
    bosses: ['toxic_mutant', 'general', 'titan'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  industrial: {
    enemies: ['shield', 'lava', 'cyber', 'mixed'],
    bosses: ['mech', 'urban_juggernaut', 'magma_overlord'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  harbor: {
    enemies: ['raider', 'shield', 'hazmat', 'mixed'],
    bosses: ['titan', 'general', 'urban_juggernaut'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  swamp: {
    enemies: ['hazmat', 'runner', 'shield', 'mixed'],
    bosses: ['toxic_mutant', 'magma_overlord', 'general'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  alpine: {
    enemies: ['arctic', 'runner', 'shield', 'mixed'],
    bosses: ['ice', 'titan', 'general'],
    altObstacle: () => 'snowball'
  },
  canyon_red: {
    enemies: ['desert', 'astro', 'lava', 'mixed'],
    bosses: ['sand_scorpion', 'orbital_mech', 'magma_overlord'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  spaceport: {
    enemies: ['astro', 'cyber', 'shield', 'mixed'],
    bosses: ['orbital_mech', 'mech', 'neon_samurai'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  lunar: {
    enemies: ['astro', 'cyber', 'runner', 'mixed'],
    bosses: ['orbital_mech', 'titan', 'neon_samurai'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  },
  ruins: {
    enemies: ['desert', 'raider', 'shield', 'mixed'],
    bosses: ['sand_scorpion', 'titan', 'general'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  glacier: {
    enemies: ['arctic', 'shield', 'cyber', 'mixed'],
    bosses: ['ice', 'orbital_mech', 'titan'],
    altObstacle: () => 'snowball'
  },
  neon_tokyo: {
    enemies: ['cyber', 'runner', 'shield', 'mixed'],
    bosses: ['neon_samurai', 'urban_juggernaut', 'orbital_mech'],
    altObstacle: (id) => (id % 2 === 0 ? 'tire_stack' : 'barrel')
  },
  citadel_omega: {
    enemies: ['cyber', 'astro', 'lava', 'mixed'],
    bosses: ['orbital_mech', 'neon_samurai', 'magma_overlord'],
    altObstacle: (id) => (id % 2 === 0 ? 'barrel' : 'tire_stack')
  }
};

// 10 префиксов × 10 биомов = 100 уникальных тематических секторов (уровни 1..1000)
const SECTOR_PREFIXES = [
  'Стальной',
  'Крио',
  'Огненный',
  'Багровый',
  'Штормовой',
  'Титановый',
  'Призрачный',
  'Грозовой',
  'Обсидиановый',
  'Абсолютный'
];

const SECTOR_BIOMES = [
  'рубеж',
  'виадук',
  'эшелон',
  'бастион',
  'каньон',
  'перевал',
  'плацдарм',
  'цитадель',
  'коридор',
  'монолит'
];

function getSectorOperationName(levelId) {
  const sectorIdx = Math.floor((levelId - 1) / 10);
  const prefix = SECTOR_PREFIXES[sectorIdx % SECTOR_PREFIXES.length];
  const biome = SECTOR_BIOMES[Math.floor(sectorIdx / SECTOR_PREFIXES.length) % SECTOR_BIOMES.length];
  return `${prefix} ${biome}`;
}

export const LEVELS = [
  {
    id: 1,
    name: 'Морская дамба',
    theme: 'highway',
    length: 218,
    rewardCoins: 95,
    enemySpeedMult: 0.82,
    shots: [
      // Стартовый шоу-шот: короткий каскад +1 справа, засада слева и контейнер с вертолётом
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'raider',
        count: 28,
        hp: 6,
        laneX: -1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: -2.25, hp: 62, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'raider',
        count: 48,
        hp: 7,
        laneX: 1.2,
        spreadX: 2.2,
        depth: 10
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: -2.05,
        bossHp: 220,
        bossName: 'ШТУРМОВИК',
        bossType: 'titan',
        bossSubtitle: 'Штурмовой титан',
        enemyType: 'raider',
        count: 58,
        enemyHp: 8,
        spreadX: 1.95,
        depth: 12
      },
      {
        type: 'gate_pair',
        z: -69,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -12, shootable: true, step: 2, max: 14 }
      },
      {
        type: 'enemy_wave',
        z: -81,
        enemyType: 'raider',
        count: 52,
        hp: 8,
        laneX: 0.8,
        spreadX: 2.6,
        depth: 11
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -93,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -104,
        items: [
          { kind: 'container', x: 2.25, hp: 82, reward: { type: 'weapon', weapon: 'minigun' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -116,
        enemyType: 'raider',
        count: 60,
        hp: 9,
        laneX: 0,
        spreadX: 3.55,
        depth: 12
      },
      {
        type: 'obstacle_row',
        z: -129,
        items: [
          { kind: 'container', x: -2.25, hp: 96, reward: { type: 'moto' } },
          { kind: 'barrel', x: 2.25, hp: 56, reward: { type: 'squad', value: 8 } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -142,
        enemyType: 'mixed',
        count: 56,
        hp: 9,
        laneX: -0.7,
        spreadX: 3.1,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -156,
        laneX: -2.0,
        bossHp: 285,
        bossName: 'БЕРСЕРК',
        bossType: 'titan',
        bossSubtitle: 'Штурмовой титан',
        enemyType: 'mixed',
        count: 64,
        enemyHp: 10,
        spreadX: 2.0,
        depth: 13
      },
      {
        type: 'gate_pair',
        z: -169,
        left: { op: 'add', value: -14, shootable: true, step: 2, max: 14 },
        right: { op: 'add', value: -10, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -181,
        enemyType: 'mixed',
        count: 62,
        hp: 10,
        laneX: 0,
        spreadX: 3.6,
        depth: 12
      },
      {
        type: 'enemy_wave',
        z: -195,
        enemyType: 'raider',
        count: 54,
        hp: 10,
        laneX: 0,
        spreadX: 3.4,
        depth: 11
      },
      {
        type: 'boss',
        z: -208,
        hp: 520,
        name: 'МОРСКОЙ ТИТАН',
        bossType: 'titan',
        bossSubtitle: 'Штурмовой титан',
        bossPhases: 1
      }
    ]
  },
  {
    id: 2,
    name: 'Штормовой пролёт',
    theme: 'highway',
    length: 241,
    rewardCoins: 120,
    enemySpeedMult: 0.88,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'raider',
        count: 32,
        hp: 14,
        laneX: 1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: 2.25, hp: 140, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'raider',
        count: 52,
        hp: 16,
        laneX: -1.35,
        spreadX: 2.2,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: 2.05,
        bossHp: 520,
        bossName: 'МОРОЗНЫЙ ГИГАНТ',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'raider',
        count: 64,
        enemyHp: 17,
        spreadX: 1.95,
        depth: 12
      },
      {
        type: 'obstacle_row',
        z: -69,
        items: [
          { kind: 'barrel', x: -2.2, hp: 112, reward: { type: 'biplane' } },
          { kind: 'tire_stack', x: 2.2, hp: 100, reward: { type: 'weapon', weapon: 'shotgun' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -91,
        enemyType: 'shield',
        count: 36,
        hp: 23,
        laneX: 0,
        spreadX: 3.3,
        depth: 10
      },
      {
        type: 'enemy_wave',
        z: -105,
        enemyType: 'raider',
        count: 54,
        hp: 18,
        laneX: -1.1,
        spreadX: 2.5,
        depth: 11
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -117,
        count: 7,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -128,
        items: [
          { kind: 'container', x: -2.25, hp: 215, reward: { type: 'weapon', weapon: 'minigun' } }
        ]
      },
      {
        type: 'miniboss_horde',
        z: -141,
        laneX: -2.0,
        bossHp: 640,
        bossName: 'ЛЕДЯНОЙ ГРОМИЛА',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'shield',
        count: 42,
        enemyHp: 23,
        spreadX: 2.1,
        depth: 12
      },
      {
        type: 'gate_pair',
        z: -154,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -15, shootable: true, step: 2, max: 16 }
      },
      {
        type: 'enemy_wave',
        z: -166,
        enemyType: 'raider',
        count: 58,
        hp: 19,
        laneX: 0.9,
        spreadX: 2.8,
        depth: 11
      },
      {
        type: 'obstacle_row',
        z: -179,
        items: [
          { kind: 'tire_stack', x: -2.2, hp: 156, reward: { type: 'moto' } },
          { kind: 'container', x: 2.25, hp: 240, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -192,
        enemyType: 'mixed',
        count: 68,
        hp: 20,
        laneX: 0,
        spreadX: 3.6,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -205,
        items: [
          { kind: 'barrel', x: 2.2, hp: 145, reward: { type: 'squad', value: 9 } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -218,
        enemyType: 'mixed',
        count: 60,
        hp: 21,
        laneX: -0.6,
        spreadX: 3.2,
        depth: 11
      },
      {
        type: 'boss',
        z: -231,
        hp: 1250,
        name: 'ЛЕДЯНОЙ КОЛОСС',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        bossPhases: 1
      }
    ]
  },
  {
    id: 3,
    name: 'Огненный виадук',
    theme: 'highway',
    length: 262,
    rewardCoins: 145,
    enemySpeedMult: 0.94,
    shots: [
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'runner',
        count: 34,
        hp: 22,
        laneX: -1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: -2.25, hp: 260, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'runner',
        count: 56,
        hp: 26,
        laneX: 1.4,
        spreadX: 2.3,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: -2.0,
        bossHp: 880,
        bossName: 'ОГНЕННЫЙ ТАРАН',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'raider',
        count: 66,
        enemyHp: 30,
        spreadX: 2.0,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -69,
        items: [
          { kind: 'tire_stack', x: -2.2, hp: 205, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'tire_stack', x: 2.2, hp: 250, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -91,
        enemyType: 'raider',
        count: 58,
        hp: 31,
        laneX: 0.9,
        spreadX: 2.7,
        depth: 11
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -103,
        count: 7,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -114,
        items: [
          { kind: 'container', x: 2.25, hp: 350, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'miniboss_horde',
        z: -127,
        laneX: 2.0,
        bossHp: 1060,
        bossName: 'ПИРО-СТРАЖ',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'mixed',
        count: 70,
        enemyHp: 33,
        spreadX: 2.1,
        depth: 13
      },
      {
        type: 'enemy_wave',
        z: -151,
        enemyType: 'runner',
        count: 58,
        hp: 28,
        laneX: -1.0,
        spreadX: 2.6,
        depth: 11
      },
      {
        type: 'gate_pair',
        z: -163,
        left: { op: 'add', value: -18, shootable: true, step: 3, max: 18 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -175,
        enemyType: 'raider',
        count: 60,
        hp: 34,
        laneX: 0,
        spreadX: 3.3,
        depth: 11
      },
      {
        type: 'obstacle_row',
        z: -188,
        items: [
          { kind: 'container', x: -2.25, hp: 430, reward: { type: 'weapon', weapon: 'laser' } },
          { kind: 'container', x: 2.25, hp: 380, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -201,
        enemyType: 'shield',
        count: 42,
        hp: 40,
        laneX: -0.6,
        spreadX: 3.1,
        depth: 11
      },
      {
        type: 'enemy_wave',
        z: -225,
        enemyType: 'mixed',
        count: 72,
        hp: 36,
        laneX: 0,
        spreadX: 3.65,
        depth: 13
      },
      {
        type: 'enemy_wave',
        z: -239,
        enemyType: 'raider',
        count: 66,
        hp: 36,
        laneX: 0,
        spreadX: 3.5,
        depth: 12
      },
      {
        type: 'boss',
        z: -252,
        hp: 2200,
        name: 'ПИРО-ДЖАГГЕРНАУТ',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        bossPhases: 1
      }
    ]
  },
  {
    id: 4,
    name: 'Штаб Синдиката',
    theme: 'highway',
    length: 261,
    rewardCoins: 150,
    enemySpeedMult: 1.0,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'raider',
        count: 38,
        hp: 42,
        laneX: 1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: 2.25, hp: 395, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'shield',
        count: 40,
        hp: 56,
        laneX: -1.2,
        spreadX: 2.4,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: 2.0,
        bossHp: 1380,
        bossName: 'КАПИТАН ЩИТА',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'shield',
        count: 48,
        enemyHp: 58,
        spreadX: 2.15,
        depth: 12
      },
      {
        type: 'obstacle_row',
        z: -69,
        items: [
          { kind: 'barrel', x: -2.25, hp: 335, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'container', x: 2.25, hp: 525, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -91,
        enemyType: 'runner',
        count: 62,
        hp: 40,
        laneX: 0.7,
        spreadX: 2.9,
        depth: 11
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -103,
        count: 7,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -114,
        items: [
          { kind: 'container', x: -2.25, hp: 565, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -126,
        enemyType: 'runner',
        count: 66,
        hp: 42,
        laneX: 0,
        spreadX: 3.4,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -140,
        laneX: -2.0,
        bossHp: 1650,
        bossName: 'ПОЛКОВНИК СИНДИКАТА',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'mixed',
        count: 74,
        enemyHp: 49,
        spreadX: 2.2,
        depth: 13
      },
      {
        type: 'gate_pair',
        z: -153,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -20, shootable: true, step: 3, max: 18 }
      },
      {
        type: 'enemy_wave',
        z: -176,
        enemyType: 'raider',
        count: 64,
        hp: 48,
        laneX: 1.0,
        spreadX: 2.8,
        depth: 11
      },
      {
        type: 'obstacle_row',
        z: -189,
        items: [
          { kind: 'container', x: -2.25, hp: 665, reward: { type: 'weapon', weapon: 'laser' } },
          { kind: 'container', x: 2.25, hp: 590, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -202,
        enemyType: 'mixed',
        count: 78,
        hp: 52,
        laneX: 0,
        spreadX: 3.65,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -215,
        items: [
          { kind: 'barrel', x: -2.25, hp: 380, reward: { type: 'squad', value: 10 } },
          { kind: 'container', x: 2.25, hp: 560, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -238,
        enemyType: 'mixed',
        count: 72,
        hp: 54,
        laneX: 0,
        spreadX: 3.5,
        depth: 12
      },
      {
        type: 'boss',
        z: -251,
        hp: 3600,
        name: 'ГЕНЕРАЛ АЛОГО ШТОРМА',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        bossPhases: 1
      }
    ]
  },
  {
    id: 5,
    name: 'Северный форпост',
    theme: 'highway',
    length: 261,
    rewardCoins: 185,
    enemySpeedMult: 1.05,
    shots: [
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'runner',
        count: 42,
        hp: 54,
        laneX: -1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: -2.25, hp: 550, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'runner',
        count: 64,
        hp: 60,
        laneX: 1.3,
        spreadX: 2.35,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: -2.0,
        bossHp: 2100,
        bossName: 'ПОЛЯРНЫЙ БУР',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'mixed',
        count: 76,
        enemyHp: 68,
        spreadX: 2.15,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -69,
        items: [
          { kind: 'barrel', x: -2.2, hp: 475, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'tire_stack', x: 2.2, hp: 495, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -91,
        enemyType: 'raider',
        count: 66,
        hp: 68,
        laneX: -0.9,
        spreadX: 2.9,
        depth: 11
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -103,
        count: 7,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -114,
        items: [
          { kind: 'container', x: 2.25, hp: 740, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -126,
        enemyType: 'shield',
        count: 46,
        hp: 84,
        laneX: 0,
        spreadX: 3.4,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -140,
        laneX: 2.0,
        bossHp: 2450,
        bossName: 'ЛЕДЯНОЙ РАЗРУШИТЕЛЬ',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'shield',
        count: 52,
        enemyHp: 85,
        spreadX: 2.2,
        depth: 13
      },
      {
        type: 'gate_pair',
        z: -153,
        left: { op: 'add', value: -22, shootable: true, step: 3, max: 20 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -176,
        enemyType: 'runner',
        count: 68,
        hp: 64,
        laneX: -0.8,
        spreadX: 3.0,
        depth: 11
      },
      {
        type: 'obstacle_row',
        z: -189,
        items: [
          { kind: 'tire_stack', x: -2.25, hp: 620, reward: { type: 'biplane' } },
          { kind: 'container', x: 2.25, hp: 950, reward: { type: 'weapon', weapon: 'laser' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -202,
        enemyType: 'mixed',
        count: 82,
        hp: 76,
        laneX: 0,
        spreadX: 3.65,
        depth: 14
      },
      {
        type: 'gate_pair',
        z: -215,
        left: { op: 'add', value: -18, shootable: true, step: 2, max: 14 },
        right: { op: 'add', value: -16, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -238,
        enemyType: 'raider',
        count: 78,
        hp: 74,
        laneX: 0,
        spreadX: 3.5,
        depth: 13
      },
      {
        type: 'boss',
        z: -251,
        hp: 5400,
        name: 'КРИО-ЛЕВИАФАН',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        bossPhases: 1
      }
    ]
  },
  {
    id: 6,
    name: 'Багровая цитадель',
    theme: 'highway',
    length: 275,
    rewardCoins: 225,
    enemySpeedMult: 1.08,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 6,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'enemy_wave',
        z: -18,
        enemyType: 'runner',
        count: 46,
        hp: 78,
        laneX: 1.7,
        spreadX: 1.5,
        depth: 8
      },
      {
        type: 'obstacle_row',
        z: -30,
        items: [
          { kind: 'container', x: 2.25, hp: 715, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'runner',
        count: 72,
        hp: 84,
        laneX: -1.2,
        spreadX: 2.4,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -56,
        laneX: 2.0,
        bossHp: 3100,
        bossName: 'ШТУРМ-МЕХ М1',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'mixed',
        count: 84,
        enemyHp: 96,
        spreadX: 2.2,
        depth: 14
      },
      {
        type: 'obstacle_row',
        z: -69,
        items: [
          { kind: 'tire_stack', x: -2.4, hp: 595, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'barrel', x: 0, hp: 540, reward: { type: 'squad', value: 11 } },
          { kind: 'tire_stack', x: 2.4, hp: 700, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -91,
        enemyType: 'raider',
        count: 74,
        hp: 94,
        laneX: 0.9,
        spreadX: 2.9,
        depth: 12
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -103,
        count: 7,
        stepZ: 2.0,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -114,
        items: [
          { kind: 'container', x: -2.25, hp: 975, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -126,
        enemyType: 'shield',
        count: 50,
        hp: 118,
        laneX: 0,
        spreadX: 3.45,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -140,
        laneX: -2.0,
        bossHp: 3650,
        bossName: 'БАГРОВЫЙ ЦЕНТУРИОН',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'mixed',
        count: 88,
        enemyHp: 104,
        spreadX: 2.25,
        depth: 14
      },
      {
        type: 'gate_pair',
        z: -153,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -24, shootable: true, step: 3, max: 20 }
      },
      {
        type: 'enemy_wave',
        z: -176,
        enemyType: 'runner',
        count: 76,
        hp: 90,
        laneX: 0.8,
        spreadX: 3.1,
        depth: 12
      },
      {
        type: 'obstacle_row',
        z: -189,
        items: [
          { kind: 'tire_stack', x: -2.4, hp: 820, reward: { type: 'helicopter' } },
          { kind: 'barrel', x: 0, hp: 665, reward: { type: 'squad', value: 12 } },
          { kind: 'tire_stack', x: 2.4, hp: 1100, reward: { type: 'weapon', weapon: 'laser' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -202,
        enemyType: 'mixed',
        count: 90,
        hp: 110,
        laneX: 0,
        spreadX: 3.65,
        depth: 14
      },
      {
        type: 'gate_pair',
        z: -215,
        left: { op: 'add', value: -22, shootable: true, step: 3, max: 18 },
        right: { op: 'add', value: -18, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -238,
        enemyType: 'raider',
        count: 82,
        hp: 102,
        laneX: 0,
        spreadX: 3.6,
        depth: 13
      },
      {
        type: 'enemy_wave',
        z: -252,
        enemyType: 'mixed',
        count: 86,
        hp: 108,
        laneX: 0,
        spreadX: 3.6,
        depth: 13
      },
      {
        type: 'boss',
        z: -265,
        hp: 8800,
        name: 'ОГНЕННЫЙ ТИТАН-М2',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        bossPhases: 1
      }
    ]
  }
];

function getEndlessBossInfo(levelId, theme) {
  const roster = BIOME_ROSTER[theme] || BIOME_ROSTER.highway;
  const bossPool = roster.bosses;
  const idx = Math.max(0, levelId - 7);
  const bossType = bossPool[idx % bossPool.length];
  const meta = BOSS_ARCHETYPE_META[bossType] || BOSS_ARCHETYPE_META.titan;
  const cycle = Math.floor(idx / bossPool.length);
  const baseName = meta.endlessNames[cycle % meta.endlessNames.length];
  const bossName = `${baseName} MK-${levelId}`;
  return {
    bossType,
    bossSubtitle: meta.subtitle,
    bossName
  };
}

function safeHp(val) {
  if (!Number.isFinite(val)) return 1e30;
  return Math.max(1, Math.min(1e30, Math.round(val)));
}

export function getProceduralBaseWaveCount(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L <= 10) {
    const t = (L - 1) / 9;
    return 42 + t * 20; // L1: 42 -> L10: 62
  }
  if (L <= 30) {
    const t = (L - 10) / 20;
    return 62 + t * 17; // L10: 62 -> L29: ~78 -> L30: 79
  }
  if (L <= 100) {
    const t = (L - 30) / 70;
    return 79 + t * 31; // L30: 79 -> L100: 110
  }
  if (L <= 1000) {
    const t = (L - 100) / 900;
    return 110 + Math.pow(t, 0.75) * 45; // L100: 110 -> L1000: 155
  }
  const t = Math.min(1, (L - 1000) / 9000);
  return 155 + Math.pow(t, 0.75) * 55; // L1000: 155 -> L10000: 210
}

function getEndlessWaveStats(enemyType, baseHp, baseCount) {
  const MAX_WAVE_COUNT = 220;
  if (enemyType === 'shield') {
    return {
      count: Math.min(135, Math.max(40, Math.round(baseCount * 0.56))),
      hp: safeHp(baseHp * 1.38)
    };
  }
  if (enemyType === 'runner') {
    return {
      count: Math.min(210, Math.round(baseCount * 0.94)),
      hp: safeHp(Math.max(4, baseHp * 0.78))
    };
  }
  if (enemyType === 'cyber') {
    return {
      count: Math.min(MAX_WAVE_COUNT, Math.round(baseCount * 0.98)),
      hp: safeHp(baseHp * 1.12)
    };
  }
  if (enemyType === 'desert') {
    return {
      count: Math.min(MAX_WAVE_COUNT, Math.round(baseCount * 1.02)),
      hp: safeHp(baseHp * 0.98)
    };
  }
  if (enemyType === 'lava') {
    return {
      count: Math.min(212, Math.round(baseCount * 0.94)),
      hp: safeHp(baseHp * 1.2)
    };
  }
  if (enemyType === 'hazmat') {
    return {
      count: Math.min(215, Math.round(baseCount * 0.96)),
      hp: safeHp(baseHp * 1.1)
    };
  }
  if (enemyType === 'astro') {
    return {
      count: Math.min(215, Math.round(baseCount * 0.95)),
      hp: safeHp(baseHp * 1.16)
    };
  }
  if (enemyType === 'arctic') {
    return {
      count: Math.min(MAX_WAVE_COUNT, Math.round(baseCount * 0.98)),
      hp: safeHp(baseHp * 1.14)
    };
  }
  if (enemyType === 'mixed') {
    return {
      count: Math.min(MAX_WAVE_COUNT, Math.round(baseCount * 1.08)),
      hp: safeHp(baseHp * 1.06)
    };
  }
  return {
    count: Math.min(MAX_WAVE_COUNT, Math.round(baseCount)),
    hp: safeHp(baseHp)
  };
}

function applyHardScalingToShots(shots, levelId) {
  const bossMult = getBossHardMultiplier(levelId);
  const waveMult = getWaveHardHpMultiplier(levelId);
  if (bossMult === 1.0 && waveMult === 1.0) return;

  for (const shot of shots) {
    if (shot.type === 'boss' && Number.isFinite(shot.hp)) {
      shot.hp = safeHp(shot.hp * bossMult);
    } else if (shot.type === 'miniboss_horde') {
      if (Number.isFinite(shot.bossHp)) {
        shot.bossHp = safeHp(shot.bossHp * bossMult);
      }
      if (waveMult > 1.0 && Number.isFinite(shot.enemyHp)) {
        shot.enemyHp = safeHp(shot.enemyHp * waveMult);
      }
    } else if (shot.type === 'enemy_wave' && waveMult > 1.0 && Number.isFinite(shot.hp)) {
      shot.hp = safeHp(shot.hp * waveMult);
    }
  }
}

const DRONE_ROLES = ['assault', 'bomber', 'shield'];
const ALL_HAZARD_PATTERNS = [
  'barrel_chain',
  'turret_ambush',
  'crack_slalom',
  'barricade_choke',
  'rolling_gauntlet',
  'drone_drop'
];

function createLevelRng(levelId, salt = 0) {
  let a = (Math.imul(levelId | 0, 0x9e3779b1) ^ Math.imul((salt + 1) | 0, 0x85ebca6b) ^ 0x27d4eb2d) >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundCoord(v) {
  return Math.round(v * 100) / 100;
}

function rngRange(rng, min, max) {
  return roundCoord(min + rng() * (max - min));
}

function rngPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function rngShuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function makeExplosiveBarrel(x, scale, rng) {
  const jitter = rng ? 0.92 + rng() * 0.16 : 1.0;
  return {
    kind: 'explosive_barrel',
    x: roundCoord(x),
    hp: safeHp(18 * scale * jitter),
    blastRadius: 4.2,
    blastDamageMult: 3.5
  };
}

function makeRoadCrack(x) {
  return {
    kind: 'road_crack',
    x: roundCoord(x),
    width: 2.5,
    length: 3.6,
    slowFactor: 0.48
  };
}

function makeBarricade(x) {
  return {
    kind: 'barricade',
    x: roundCoord(x),
    width: 2.4
  };
}

function makeEnemyTurret(x, scale, rng) {
  const jitter = rng ? 0.92 + rng() * 0.16 : 1.0;
  return {
    kind: 'enemy_turret',
    x: roundCoord(x),
    hp: safeHp(46 * scale * jitter),
    fireRate: 1.4,
    damage: 1
  };
}

function makeRollingBarrel(x, scale, rng) {
  const jitter = rng ? 0.92 + rng() * 0.16 : 1.0;
  return {
    kind: 'rolling_barrel',
    x: roundCoord(x),
    hp: safeHp(28 * scale * jitter),
    speed: 6.5
  };
}

function makeDronePickup(x, role) {
  return {
    kind: 'drone_pickup',
    x: roundCoord(x),
    role: DRONE_ROLES.includes(role) ? role : 'assault'
  };
}

function getUnlockedHazardPatterns(levelId) {
  const patterns = ['barrel_chain', 'drone_drop'];
  if (levelId >= 4) patterns.push('crack_slalom');
  if (levelId >= 5) patterns.push('barricade_choke');
  if (levelId >= 7) patterns.push('turret_ambush');
  if (levelId >= 9) patterns.push('rolling_gauntlet');
  return patterns;
}

function buildTacticalHazardRow(pattern, z, scale, levelId, rng) {
  const side = rng() < 0.5 ? -1 : 1;
  const items = [];

  if (pattern === 'turret_ambush' && levelId >= 7) {
    const turretX = side * rngRange(rng, 1.85, 2.65);
    const barrelX = side * rngRange(rng, 0.15, 0.85);
    items.push(makeEnemyTurret(turretX, scale, rng));
    items.push(makeExplosiveBarrel(barrelX, scale, rng));
    if (levelId >= 16 && rng() < 0.45) {
      items.push(makeEnemyTurret(-side * rngRange(rng, 1.95, 2.65), scale, rng));
    }
  } else if (pattern === 'crack_slalom' && levelId >= 4) {
    if (rng() < 0.55) {
      items.push(makeRoadCrack(side * rngRange(rng, 1.35, 2.25)));
      items.push(makeExplosiveBarrel(-side * rngRange(rng, 1.15, 2.2), scale, rng));
    } else {
      items.push(makeRoadCrack(-rngRange(rng, 2.2, 2.65)));
      items.push(makeRoadCrack(rngRange(rng, 2.2, 2.65)));
      if (rng() < 0.5) {
        items.push(makeExplosiveBarrel(rngRange(rng, -0.45, 0.45), scale, rng));
      }
    }
  } else if (pattern === 'barricade_choke' && levelId >= 5) {
    // Гарантируем >= 4.2м чистого проезда на мосту шириной 9.2м ([-4.6, +4.6]):
    // одиночная баррикада на ±[2.25..2.85] оставляет >= 5.65м; парная на ±3.4 оставляет ровно 4.4м по центру
    if (levelId >= 11 && rng() < 0.38) {
      items.push(makeBarricade(-3.4));
      items.push(makeBarricade(3.4));
      if (rng() < 0.65) {
        items.push(makeExplosiveBarrel(rngRange(rng, -0.55, 0.55), scale, rng));
      } else {
        items.push(makeDronePickup(rngRange(rng, -0.4, 0.4), rngPick(rng, DRONE_ROLES)));
      }
    } else {
      const blockX = side * rngRange(rng, 2.25, 2.85);
      items.push(makeBarricade(blockX));
      if (levelId >= 7 && rng() < 0.45) {
        items.push(makeEnemyTurret(-side * rngRange(rng, 1.55, 2.45), scale, rng));
      } else {
        items.push(makeExplosiveBarrel(-side * rngRange(rng, 0.95, 2.1), scale, rng));
      }
    }
  } else if (pattern === 'rolling_gauntlet' && levelId >= 9) {
    if (levelId >= 15 && rng() < 0.48) {
      items.push(makeRollingBarrel(rngRange(rng, -2.7, -2.2), scale, rng));
      items.push(makeRollingBarrel(rngRange(rng, -0.35, 0.35), scale, rng));
      items.push(makeRollingBarrel(rngRange(rng, 2.2, 2.7), scale, rng));
    } else {
      items.push(makeRollingBarrel(side * rngRange(rng, 1.95, 2.65), scale, rng));
      items.push(makeRollingBarrel(-side * rngRange(rng, 0.2, 1.05), scale, rng));
      if (rng() < 0.5) {
        items.push(makeExplosiveBarrel(-side * rngRange(rng, 1.95, 2.55), scale, rng));
      }
    }
  } else if (pattern === 'drone_drop' && levelId >= 3) {
    const role = rngPick(rng, DRONE_ROLES);
    items.push(makeDronePickup(side * rngRange(rng, 1.55, 2.5), role));
    if (levelId >= 7 && rng() < 0.5) {
      items.push(makeEnemyTurret(-side * rngRange(rng, 1.75, 2.5), scale, rng));
    } else if (levelId >= 5 && rng() < 0.7) {
      items.push(makeBarricade(-side * rngRange(rng, 2.3, 2.85)));
    } else {
      items.push(makeExplosiveBarrel(-side * rngRange(rng, 1.35, 2.2), scale, rng));
    }
  } else {
    // barrel_chain (взрывная цепная реакция)
    const count = levelId >= 11 && rng() < 0.5 ? 3 : 2;
    if (count === 3) {
      items.push(makeExplosiveBarrel(rngRange(rng, -2.55, -2.0), scale, rng));
      items.push(makeExplosiveBarrel(rngRange(rng, -0.35, 0.35), scale, rng));
      items.push(makeExplosiveBarrel(rngRange(rng, 2.0, 2.55), scale, rng));
    } else {
      items.push(makeExplosiveBarrel(side * rngRange(rng, 1.25, 2.25), scale, rng));
      items.push(makeExplosiveBarrel(-side * rngRange(rng, 0.95, 2.05), scale, rng));
      if (levelId >= 11 && rng() < 0.3) {
        items.push(makeDronePickup(rngRange(rng, -0.45, 0.45), rngPick(rng, DRONE_ROLES)));
      }
    }
  }

  return {
    type: 'hazard_row',
    z: roundCoord(z),
    items
  };
}

function pickObstaclePairX(rng) {
  const presets = [
    [-2.55, 2.2],
    [-2.2, 2.55],
    [-2.65, 1.15],
    [-1.15, 2.65],
    [-2.35, 2.35],
    [-1.85, 2.35],
    [-2.35, 1.85]
  ];
  const [a, b] = rngPick(rng, presets);
  const jitter = rngRange(rng, -0.15, 0.15);
  return [
    roundCoord(Math.max(-2.75, Math.min(2.75, a + jitter))),
    roundCoord(Math.max(-2.75, Math.min(2.75, b + jitter)))
  ];
}

function injectAuthoredEarlyHazards(authored, id, scale) {
  if (id < 2) return;
  const rng = createLevelRng(id, 17);
  const extra = [];

  if (id === 2) {
    extra.push({
      type: 'hazard_row',
      z: -80,
      items: [makeExplosiveBarrel(0.35, scale, rng)]
    });
  } else if (id === 3) {
    extra.push({
      type: 'hazard_row',
      z: -80,
      items: [makeExplosiveBarrel(0.8, scale, rng)]
    });
    extra.push({
      type: 'hazard_row',
      z: -139,
      items: [makeDronePickup(-1.95, 'assault')]
    });
    extra.push({
      type: 'hazard_row',
      z: -213,
      items: [makeRoadCrack(-1.45), makeExplosiveBarrel(1.35, scale, rng)]
    });
  } else if (id === 4) {
    extra.push({
      type: 'hazard_row',
      z: -80,
      items: [makeRoadCrack(-1.45), makeExplosiveBarrel(1.35, scale, rng)]
    });
    extra.push({
      type: 'hazard_row',
      z: -164,
      items: [makeDronePickup(-2.0, 'assault'), makeExplosiveBarrel(1.1, scale, rng)]
    });
    extra.push({
      type: 'hazard_row',
      z: -226,
      items: [makeExplosiveBarrel(-1.35, scale, rng), makeExplosiveBarrel(1.35, scale, rng)]
    });
  } else if (id === 5) {
    extra.push({
      type: 'hazard_row',
      z: -80,
      items: [makeBarricade(-2.45), makeExplosiveBarrel(1.15, scale, rng)]
    });
    extra.push({
      type: 'hazard_row',
      z: -164,
      items: [makeRoadCrack(1.55), makeDronePickup(-2.1, 'shield')]
    });
    extra.push({
      type: 'hazard_row',
      z: -226,
      items: [makeBarricade(2.45), makeExplosiveBarrel(-1.2, scale, rng)]
    });
  } else if (id === 6) {
    extra.push({
      type: 'hazard_row',
      z: -80,
      items: [makeBarricade(2.45), makeExplosiveBarrel(-1.1, scale, rng)]
    });
    extra.push({
      type: 'hazard_row',
      z: -164,
      items: [makeRoadCrack(-1.6), makeDronePickup(2.15, 'bomber')]
    });
    extra.push({
      type: 'hazard_row',
      z: -226,
      items: [makeExplosiveBarrel(-1.45, scale, rng), makeExplosiveBarrel(1.45, scale, rng)]
    });
  }

  if (extra.length > 0) {
    authored.shots.push(...extra);
    authored.shots.sort((a, b) => {
      const za = Number.isFinite(a.z) ? a.z : (a.zStart ?? 0);
      const zb = Number.isFinite(b.z) ? b.z : (b.zStart ?? 0);
      return zb - za;
    });
  }
}

export function getLevelConfig(levelNumber) {
  const id = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNumber || 1)));
  const hardInfo = getLevelHardTier(id);
  const theme = getThemeForLevel(id);
  const locationName = getLocationName(theme);
  const locationIndex = getLocationIndex(id);
  const zoneName = getZoneNameForLevel(id);
  const env = getEnvironmentForLevel(id, theme);

  if (id <= LEVELS.length) {
    const authored = structuredClone(LEVELS[id - 1]);
    const scale = getLevelDifficultyScale(id);
    // Снижаем HP препятствий (ящики/контейнеры/бочки/шины) на 35%, чтобы игрок успевал их разбивать
    for (const shot of authored.shots) {
      if (shot.type === 'obstacle_row' && Array.isArray(shot.items)) {
        for (const item of shot.items) {
          if (Number.isFinite(item.hp)) {
            item.hp = safeHp(item.hp * 0.65);
          }
        }
      }
    }
    injectAuthoredEarlyHazards(authored, id, scale);
    applyHardScalingToShots(authored.shots, id);
    authored.theme = theme;
    authored.locationName = locationName;
    authored.zoneName = zoneName;
    authored.locationIndex = locationIndex;
    authored.timeOfDay = env.timeOfDay;
    authored.timeOfDayName = env.timeOfDayName;
    authored.timeOfDayIcon = env.timeOfDayIcon;
    authored.weather = env.weather;
    authored.weatherName = env.weatherName;
    authored.weatherIcon = env.weatherIcon;
    authored.surface = env.surface;
    authored.enemySpeedMult = getEnemySpeedMult(id);
    authored.rewardCoins = getProceduralRewardCoins(id);
    authored.sector = Math.floor((id - 1) / 10) + 1;
    authored.difficultyScale = scale;
    authored.hardTier = hardInfo.tier;
    authored.hardLabel = hardInfo.label;
    authored.bossHardMultiplier = hardInfo.bossMult;
    return authored;
  }

  // Процедурный генератор кампании (уровни 7..10000) с детерминированным сидом на уровень
  const rng = createLevelRng(id, 4099);
  const idx = id - 7;
  const sector = Math.floor((id - 1) / 10) + 1;
  const roster = BIOME_ROSTER[theme] || BIOME_ROSTER.highway;
  const enemyPool = roster.enemies;
  const bossPool = roster.bosses;
  const scale = getLevelDifficultyScale(id);
  const enemySpeedMult = getEnemySpeedMult(id);
  const bossPhases = id >= 10 ? 2 : 1;
  const { bossType, bossSubtitle, bossName } = getEndlessBossInfo(id, theme);
  const altObstacle = roster.altObstacle(id);

  // Колода тактических энкаунтеров без повторов подряд
  const unlockedPatterns = getUnlockedHazardPatterns(id);
  let patternDeck = rngShuffle(rng, unlockedPatterns);
  if (id === 7) {
    patternDeck = ['turret_ambush', ...patternDeck.filter((p) => p !== 'turret_ambush')];
  } else if (id === 9) {
    patternDeck = ['rolling_gauntlet', ...patternDeck.filter((p) => p !== 'rolling_gauntlet')];
  } else if (id === 10) {
    patternDeck = rngShuffle(rng, ALL_HAZARD_PATTERNS);
  }
  let lastPattern = null;
  const nextHazardPattern = () => {
    if (patternDeck.length === 0) {
      patternDeck = rngShuffle(rng, unlockedPatterns);
      if (patternDeck.length > 1 && patternDeck[0] === lastPattern) {
        const swap = patternDeck[0];
        patternDeck[0] = patternDeck[1];
        patternDeck[1] = swap;
      }
    }
    const chosen = patternDeck.shift();
    lastPattern = chosen;
    return chosen;
  };

  // Сидированная колода замен obstacle_row -> hazard_row (~67% на L11+, ~60% на L7..L10),
  // чтобы на каждом уровне (включая L39, L40, L41) было 3–6 разнообразных тактических энкаунтеров
  const replaceBaseDeck = id >= 11
    ? [true, true, false]
    : [true, true, false, true, false];
  let replaceDeck = rngShuffle(rng, replaceBaseDeck);
  const shouldReplaceObstacle = () => {
    if (replaceDeck.length === 0) {
      replaceDeck = rngShuffle(rng, replaceBaseDeck);
    }
    return replaceDeck.shift();
  };

  const pickEnemy = (offset) => enemyPool[(idx + offset) % enemyPool.length];
  const pickMiniBoss = (offset) => bossPool[(idx + offset) % bossPool.length];

  const wave1Type = pickEnemy(0);
  const mb1Type = pickEnemy(1);
  const wave2Type = pickEnemy(2);
  const mb2Type = pickEnemy(3);
  const climaxType = pickEnemy(1);

  const miniBoss1Archetype = pickMiniBoss(1);
  const miniBoss2Archetype = bossType;

  const firstCascadeRight = rng() < 0.5;
  const firstSide = firstCascadeRight ? 'right' : 'left';
  const oppX = (firstCascadeRight ? -1 : 1) * rngRange(rng, 1.9, 2.55);
  const secondSide = firstCascadeRight ? 'left' : 'right';
  const secondOppX = (firstCascadeRight ? 1 : -1) * rngRange(rng, 1.9, 2.55);

  // Базовое HP и размер волн растут вместе с уровнем
  const baseEnemyHp = 10.0 * scale;
  const levelWaveCount = getProceduralBaseWaveCount(id);
  const openerAmbush = getEndlessWaveStats(wave1Type, baseEnemyHp * 0.76, levelWaveCount * 0.62);
  const w1 = getEndlessWaveStats(wave1Type, baseEnemyHp * 0.88, levelWaveCount * 0.9);
  const mb1Stats = getEndlessWaveStats(mb1Type, baseEnemyHp * 0.98, levelWaveCount * 0.98);
  const midAmbush = getEndlessWaveStats(wave2Type, baseEnemyHp * 0.94, levelWaveCount * 0.84);
  const w2 = getEndlessWaveStats(wave2Type, baseEnemyHp * 1.04, levelWaveCount * 0.98);
  const mb2Stats = getEndlessWaveStats(mb2Type, baseEnemyHp * 1.12, levelWaveCount * 1.04);
  const climaxAmbush = getEndlessWaveStats(pickEnemy(2), baseEnemyHp * 1.12, levelWaveCount * 0.96);
  const climaxStats = getEndlessWaveStats(climaxType, baseEnemyHp * 1.2, levelWaveCount * 1.12);

  const gateNegative = -Math.min(48, Math.round(24 + (id - 6) * 0.45));
  const gateMax = Math.min(30, Math.round(18 + Math.min(12, (id - 6) * 0.2)));
  const gateStep = id >= 20 ? 3 : 2;

  // Плотная трасса без пустых прогонов (maxZGap <= 15м): ~360 на L7 -> ~480 на L40 -> 560 кап
  const MAX_TRACK_LENGTH = 560;
  const targetLength = Math.min(
    MAX_TRACK_LENGTH,
    360 + Math.round(Math.min(1, Math.log1p(id - 6) / Math.log1p(94)) * 200)
  );
  const CLIMAX_SPAN = 72; // от решающей пары ворот до босса (61м) + 10м запас

  const shots = [
    // 1. Стартовый короткий каскад (+6) + мгновенная засада на соседней полосе + вертолёт (чистый обзор до ящика)
    {
      type: 'gate_cascade',
      side: firstSide,
      zStart: -15,
      count: 6,
      stepZ: 2.0,
      value: 1
    },
    {
      type: 'enemy_wave',
      z: -18,
      enemyType: wave1Type,
      count: openerAmbush.count,
      hp: openerAmbush.hp,
      laneX: roundCoord(oppX * 0.72),
      spreadX: 1.55,
      depth: 8
    },
    {
      type: 'obstacle_row',
      z: -30,
      items: [
        { kind: 'container', x: oppX, hp: safeHp(48 * scale), reward: { type: 'helicopter' } }
      ]
    },
    // 2. Взрывная бочка + первая тематическая волна биома (всегда <= 12м шаг и >= 11м разделение)
    {
      type: 'hazard_row',
      z: -41,
      items: [makeExplosiveBarrel(roundCoord(-oppX * 0.45 + rngRange(rng, -0.5, 0.5)), scale, rng)]
    },
    {
      type: 'enemy_wave',
      z: -52,
      enemyType: wave1Type,
      count: w1.count,
      hp: w1.hp,
      laneX: roundCoord(-oppX * 0.52),
      spreadX: 2.4,
      depth: 12
    },
    // 3. Первый мини-босс с ордой
    {
      type: 'miniboss_horde',
      z: -66,
      laneX: roundCoord(oppX * 0.85),
      bossHp: safeHp(285 * scale),
      bossName: `АВАНГАРД #${id}`,
      bossType: miniBoss1Archetype,
      bossSubtitle: (BOSS_ARCHETYPE_META[miniBoss1Archetype] || BOSS_ARCHETYPE_META.titan).subtitle,
      enemyType: mb1Type,
      count: mb1Stats.count,
      enemyHp: mb1Stats.hp,
      spreadX: 2.15,
      depth: 13
    }
  ];

  // Чистый подход 13м перед средним блоком (>= 8м анти-ловушка, <= 15м плотность)
  let z = -79;

  // 4. Плотный средний блок: тактический энкаунтер или арсенал
  if (id === 7 || id === 9 || id === 10 || shouldReplaceObstacle()) {
    shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
  } else {
    const [ox1, ox2] = pickObstaclePairX(rng);
    const swapMid = rng() < 0.5;
    shots.push({
      type: 'obstacle_row',
      z,
      items: [
        { kind: altObstacle, x: swapMid ? ox2 : ox1, hp: safeHp(40 * scale), reward: { type: 'weapon', weapon: 'minigun' } },
        { kind: altObstacle, x: swapMid ? ox1 : ox2, hp: safeHp(48 * scale), reward: rng() < 0.5 ? { type: 'moto' } : { type: 'biplane' } }
      ]
    });
  }
  z -= 12;

  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: wave2Type,
    count: midAmbush.count,
    hp: midAmbush.hp,
    laneX: roundCoord(-secondOppX * 0.45),
    spreadX: 2.6,
    depth: 10
  });
  z -= 12;

  shots.push({
    type: 'gate_cascade',
    side: secondSide,
    zStart: z,
    count: 6,
    stepZ: 2.0,
    value: 1
  });
  shots.push({
    type: 'obstacle_row',
    z: z - 11,
    items: [
      {
        kind: 'container',
        x: secondOppX,
        hp: safeHp(64 * scale),
        reward: rng() < 0.5 ? { type: 'biplane' } : { type: 'moto' }
      }
    ]
  });
  z -= 23;

  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: wave2Type,
    count: w2.count,
    hp: w2.hp,
    laneX: rngRange(rng, -0.7, 0.7),
    spreadX: 3.45,
    depth: 13
  });
  z -= 14;

  shots.push({
    type: 'miniboss_horde',
    z,
    laneX: roundCoord(secondOppX * 0.85),
    bossHp: safeHp(335 * scale),
    bossName: `КОМАНДИР #${id}`,
    bossType: miniBoss2Archetype,
    bossSubtitle: (BOSS_ARCHETYPE_META[miniBoss2Archetype] || BOSS_ARCHETYPE_META.titan).subtitle,
    enemyType: mb2Type,
    count: mb2Stats.count,
    enemyHp: mb2Stats.hp,
    spreadX: 2.2,
    depth: 14
  });
  z -= 13;

  // 5. Плотные боевые сегменты до целевой длины (maxZGap <= 15м, |dz| >= 11м анти-ловушка, непрерывный экшен)
  let seg = 0;
  let segOrder = rngShuffle(rng, [0, 1, 2, 3]);
  while (Math.abs(z) + 50 + CLIMAX_SPAN <= targetLength) {
    if (seg > 0 && seg % 4 === 0) {
      segOrder = rngShuffle(rng, [0, 1, 2, 3]);
    }
    const segKind = segOrder[seg % 4];
    const segEnemyType = pickEnemy(seg + 2);
    const segEnemyType2 = pickEnemy(seg + 3);
    const segStats = getEndlessWaveStats(
      segEnemyType,
      baseEnemyHp * (1.04 + Math.min(0.24, seg * 0.035)),
      levelWaveCount * (0.96 + Math.min(0.14, seg * 0.02))
    );
    const segFlankStats = getEndlessWaveStats(
      segEnemyType2,
      baseEnemyHp * (1.0 + Math.min(0.2, seg * 0.03)),
      levelWaveCount * 0.86
    );
    const [pairX1, pairX2] = pickObstaclePairX(rng);
    const segLaneDir = rng() < 0.5 ? 1 : -1;
    const trapPenalty = -Math.min(26, 15 + Math.floor(id / 20));
    const shootableStart = -Math.min(30, 20 + Math.floor(id / 25));
    const shootableMax = Math.min(18, 14 + Math.floor(id / 50));

    if (segKind === 0) {
      // Волна + 13м подход к тактике/арсеналу + фланговая засада
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType,
        count: segStats.count,
        hp: segStats.hp,
        laneX: roundCoord(segLaneDir * rngRange(rng, 0.55, 1.25)),
        spreadX: 2.9,
        depth: 12
      });
      z -= 13;
      if (shouldReplaceObstacle()) {
        shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
      } else {
        const swap = rng() < 0.5;
        shots.push({
          type: 'obstacle_row',
          z,
          items: [
            { kind: altObstacle, x: swap ? pairX2 : pairX1, hp: safeHp(51 * scale), reward: { type: 'squad', value: 8 + Math.min(8, Math.floor(id / 25)) } },
            { kind: 'container', x: swap ? pairX1 : pairX2, hp: safeHp(60 * scale), reward: rng() < 0.5 ? { type: 'moto' } : { type: 'helicopter' } }
          ]
        });
      }
      z -= 13;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType2,
        count: segFlankStats.count,
        hp: segFlankStats.hp,
        laneX: roundCoord(-segLaneDir * rngRange(rng, 0.55, 1.25)),
        spreadX: 2.8,
        depth: 11
      });
      z -= 13;
    } else if (segKind === 1) {
      // Тактическая ловушка ворот + мгновенная засада + 13м подход к тактике/оружейному контейнеру + добивающая волна
      const trapLeft = rng() < 0.5;
      shots.push({
        type: 'gate_pair',
        z,
        left: trapLeft
          ? { op: 'add', value: trapPenalty, shootable: false }
          : { op: 'add', value: shootableStart, shootable: true, step: 3, max: shootableMax },
        right: trapLeft
          ? { op: 'add', value: shootableStart, shootable: true, step: 3, max: shootableMax }
          : { op: 'add', value: trapPenalty, shootable: false }
      });
      z -= 11;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType,
        count: segStats.count,
        hp: segStats.hp,
        laneX: rngRange(rng, -0.6, 0.6),
        spreadX: 3.5,
        depth: 13
      });
      z -= 13;
      if (shouldReplaceObstacle()) {
        shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
      } else {
        const swap = rng() < 0.5;
        shots.push({
          type: 'obstacle_row',
          z,
          items: [
            { kind: altObstacle, x: swap ? pairX2 : pairX1, hp: safeHp(55 * scale), reward: { type: 'weapon', weapon: rng() < 0.5 ? 'shotgun' : 'minigun' } },
            { kind: 'barrel', x: swap ? pairX1 : pairX2, hp: safeHp(44 * scale), reward: { type: 'squad', value: 7 } }
          ]
        });
      }
      z -= 13;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType2,
        count: segFlankStats.count,
        hp: segFlankStats.hp,
        laneX: roundCoord(segLaneDir * rngRange(rng, 0.4, 1.0)),
        spreadX: 2.9,
        depth: 11
      });
      z -= 13;
    } else if (segKind === 2) {
      // Элитный мини-босс + двойная простреливаемая пара ворот + тактический заслон (>= 11м до волны!) + добивающая волна
      const extraMbType = pickMiniBoss(seg + 2);
      shots.push({
        type: 'miniboss_horde',
        z,
        laneX: roundCoord(segLaneDir * rngRange(rng, 1.6, 2.25)),
        bossHp: safeHp(360 * scale),
        bossName: `ЭЛИТА #${id}`,
        bossType: extraMbType,
        bossSubtitle: (BOSS_ARCHETYPE_META[extraMbType] || BOSS_ARCHETYPE_META.titan).subtitle,
        enemyType: segEnemyType,
        count: segStats.count,
        enemyHp: segStats.hp,
        spreadX: 2.2,
        depth: 13
      });
      z -= 14;
      const swapGate = rng() < 0.5;
      const gA = { op: 'add', value: shootableStart - 2, shootable: true, step: 3, max: shootableMax + 2 };
      const gB = { op: 'add', value: shootableStart + 4, shootable: true, step: 2, max: shootableMax - 2 };
      shots.push({
        type: 'gate_pair',
        z,
        left: swapGate ? gB : gA,
        right: swapGate ? gA : gB
      });
      z -= 11;
      shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
      z -= 12;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType2,
        count: segFlankStats.count,
        hp: segFlankStats.hp,
        laneX: rngRange(rng, -0.7, 0.7),
        spreadX: 3.4,
        depth: 12
      });
      z -= 13;
    } else {
      // Двойной блиц-штурм волн + 13м подход к тактике/бронированному контейнеру
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType,
        count: segStats.count,
        hp: segStats.hp,
        laneX: roundCoord(-segLaneDir * rngRange(rng, 0.7, 1.3)),
        spreadX: 2.7,
        depth: 11
      });
      z -= 13;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType2,
        count: segFlankStats.count,
        hp: segFlankStats.hp,
        laneX: roundCoord(segLaneDir * rngRange(rng, 0.7, 1.3)),
        spreadX: 2.7,
        depth: 11
      });
      z -= 13;
      if (shouldReplaceObstacle()) {
        shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
      } else {
        const swap = rng() < 0.5;
        shots.push({
          type: 'obstacle_row',
          z,
          items: [
            { kind: 'container', x: swap ? pairX2 : pairX1, hp: safeHp(62 * scale), reward: rng() < 0.5 ? { type: 'biplane' } : { type: 'helicopter' } },
            { kind: altObstacle, x: swap ? pairX1 : pairX2, hp: safeHp(53 * scale), reward: { type: 'weapon', weapon: 'minigun' } }
          ]
        });
      }
      z -= 13;
    }
    seg += 1;
  }

  // 6. Решающая пара ворот (макс. ОДИН x2 на уровень; на нечётных L11+ вместо x2 две жёсткие простреливаемые)
  const useSingleMul2 = id < 10 || id % 2 === 0;
  const mulLeft = rng() < 0.5;
  if (useSingleMul2) {
    shots.push({
      type: 'gate_pair',
      z,
      left: mulLeft
        ? { op: 'mul', value: 2, shootable: false }
        : { op: 'add', value: gateNegative, shootable: true, step: gateStep, max: gateMax },
      right: mulLeft
        ? { op: 'add', value: gateNegative, shootable: true, step: gateStep, max: gateMax }
        : { op: 'mul', value: 2, shootable: false }
    });
  } else {
    const swapDecisive = rng() < 0.5;
    const dA = { op: 'add', value: -25, shootable: true, step: 3, max: 22 };
    const dB = { op: 'add', value: -18, shootable: true, step: 2, max: 18 };
    shots.push({
      type: 'gate_pair',
      z,
      left: swapDecisive ? dB : dA,
      right: swapDecisive ? dA : dB
    });
  }
  z -= 11;

  // 7. Предфинальный тактический энкаунтер (>= 11м до волны!) + засада
  shots.push(buildTacticalHazardRow(nextHazardPattern(), z, scale, id, rng));
  z -= 11;

  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: pickEnemy(2),
    count: climaxAmbush.count,
    hp: climaxAmbush.hp,
    laneX: rngRange(rng, -1.1, 1.1),
    spreadX: 3.1,
    depth: 12
  });
  z -= 13;

  // 8. Предфинальный арсенал (лазер + вертолёт, чистый 13м подход, рандомизированные полосы)
  const [finalX1, finalX2] = pickObstaclePairX(rng);
  const swapFinal = rng() < 0.5;
  shots.push({
    type: 'obstacle_row',
    z,
    items: [
      { kind: 'container', x: swapFinal ? finalX2 : finalX1, hp: safeHp(72 * scale), reward: { type: 'weapon', weapon: 'laser' } },
      { kind: 'container', x: swapFinal ? finalX1 : finalX2, hp: safeHp(56 * scale), reward: { type: 'helicopter' } }
    ]
  });
  z -= 13;

  // 9. Кульминационная волна перед боссом
  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: climaxType,
    count: climaxStats.count,
    hp: climaxStats.hp,
    laneX: rngRange(rng, -0.45, 0.45),
    spreadX: 3.65,
    depth: 15
  });
  z -= 13;

  // 10. Финальный босс уровня (всегда на 13м после последней волны, length = |bossZ| + 10)
  const bossZ = z;
  const length = Math.abs(bossZ) + 10;

  shots.push({
    type: 'boss',
    z: bossZ,
    hp: safeHp(740 * scale),
    name: bossName,
    bossType,
    bossSubtitle,
    bossPhases
  });

  shots.sort((a, b) => {
    const za = Number.isFinite(a.z) ? a.z : (a.zStart ?? 0);
    const zb = Number.isFinite(b.z) ? b.z : (b.zStart ?? 0);
    return zb - za;
  });

  applyHardScalingToShots(shots, id);

  const opName = getSectorOperationName(id);
  return {
    id,
    name: `${opName} #${id}`,
    sector,
    theme,
    locationName,
    zoneName,
    locationIndex,
    timeOfDay: env.timeOfDay,
    timeOfDayName: env.timeOfDayName,
    timeOfDayIcon: env.timeOfDayIcon,
    weather: env.weather,
    weatherName: env.weatherName,
    weatherIcon: env.weatherIcon,
    surface: env.surface,
    length,
    rewardCoins: getProceduralRewardCoins(id),
    enemySpeedMult,
    difficultyScale: scale,
    hardTier: hardInfo.tier,
    hardLabel: hardInfo.label,
    bossHardMultiplier: hardInfo.bossMult,
    shots
  };
}

export function getLevelPreviewInfo(levelId) {
  const cfg = getLevelConfig(levelId);
  const bossShot = (cfg.shots || []).find((s) => s.type === 'boss') || {};
  const bossType = bossShot.bossType || 'titan';
  const meta = BOSS_ARCHETYPE_META[bossType] || BOSS_ARCHETYPE_META.titan;

  return {
    id: cfg.id,
    name: cfg.name,
    sector: cfg.sector || Math.floor((cfg.id - 1) / 10) + 1,
    theme: cfg.theme,
    locationName: cfg.locationName || getLocationName(cfg.theme),
    zoneName: cfg.zoneName || getZoneNameForLevel(cfg.id),
    locationIndex: cfg.locationIndex || getLocationIndex(cfg.id),
    timeOfDay: cfg.timeOfDay,
    timeOfDayName: cfg.timeOfDayName,
    timeOfDayIcon: cfg.timeOfDayIcon,
    weather: cfg.weather,
    weatherName: cfg.weatherName,
    weatherIcon: cfg.weatherIcon,
    surface: cfg.surface,
    bossName: bossShot.name || 'БОСС',
    bossType,
    bossSubtitle: bossShot.bossSubtitle || meta.subtitle,
    bossPhases: bossShot.bossPhases || (cfg.id >= 10 ? 2 : 1),
    enemySpeedMult: cfg.enemySpeedMult || getEnemySpeedMult(cfg.id),
    difficultyScale: cfg.difficultyScale || getLevelDifficultyScale(cfg.id),
    hardTier: cfg.hardTier || 'normal',
    hardLabel: cfg.hardLabel || 'Стандарт',
    bossHardMultiplier: cfg.bossHardMultiplier || 1.0,
    rewardCoins: cfg.rewardCoins
  };
}
