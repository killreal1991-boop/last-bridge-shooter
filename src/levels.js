// Уровни построены из последовательности "шотов" (как в топовых рекламных роликах Last War / Whiteout Survival).
// Каждый шот имеет координату z (вдоль моста в сторону -Z; игрок бежит вперёд по -Z).
// Поддерживаемые типы шотов:
//   - gate_cascade: плотная цепочка из count (6-12) синих ворот +1/+2 подряд на одной полосе
//   - gate_pair: классическая пара ворот слева/справа (add / mul, shootable)
//   - obstacle_row: ряд препятствий (barrel, tire_stack, snowball, container) с наградами (helicopter, moto, weapon, squad, biplane)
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

const SCALE_AT_LEVEL_10 = 1 + 9 * 0.52 + Math.pow(9, 1.72) * 0.22; // ~15.31

/**
 * Единая кривая сложности на 10 000 уровней (без переполнения Infinity/NaN).
 * - Уровень 1: 1.0 (комфортно проходится без апгрейдов)
 * - Уровни 2..10: плавный ранний разгон, чтобы апгрейды ощущались приятно
 * - Уровни 11..10000: мягкий степенной рост L^2.20, синхронизированный с апгрейдами
 */
export function getLevelDifficultyScale(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L === 1) return 1.0;
  let scale;
  if (L <= 10) {
    scale = 1 + (L - 1) * 0.52 + Math.pow(L - 1, 1.72) * 0.22;
  } else {
    scale = SCALE_AT_LEVEL_10 * Math.pow(L / 10, 2.2);
  }
  return Math.min(1e24, scale);
}

/**
 * Плавный множитель HP боссов и мини-боссов (без резких «стен»):
 * - L1..L5:      1.00 (Стандарт)
 * - L6..L30:     1.15 -> 2.40 (Ветеран)
 * - L31..L100:   2.40 -> 5.50 (Элита)
 * - L101..10000: 5.50 -> 45.00 (Легенда / Мифик)
 */
export function getBossHardMultiplier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L <= 5) return 1.0;
  if (L <= 30) {
    const t = (L - 6) / 24;
    return Number((1.15 + t * 1.25).toFixed(2));
  }
  if (L <= 100) {
    const t = (L - 30) / 70;
    return Number((2.4 + t * 3.1).toFixed(2));
  }
  const t = Math.min(1, (L - 100) / 9900);
  return Number((5.5 + Math.pow(t, 0.72) * 39.5).toFixed(2));
}

export function getLevelHardTier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  const bossMult = getBossHardMultiplier(L);
  if (L <= 5) {
    return { tier: 'normal', label: 'Стандарт', bossMult };
  }
  if (L <= 30) {
    return { tier: 'veteran', label: 'Ветеран', bossMult };
  }
  if (L <= 100) {
    return { tier: 'legendary', label: 'ЭЛИТА', bossMult };
  }
  return { tier: 'mythic', label: 'ЛЕГЕНДА', bossMult };
}

function getWaveHardHpMultiplier(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L >= 101) return 1.22;
  if (L >= 31) return 1.12;
  return 1.0;
}

function getEnemySpeedMult(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  if (L === 1) return 0.72;
  if (L === 2) return 0.77;
  if (L === 3) return 0.82;
  if (L === 4) return 0.87;
  if (L === 5) return 0.91;
  if (L <= 30) {
    const t = (L - 6) / 24;
    return Number((0.94 + t * 0.16).toFixed(4));
  }
  const t = Math.min(1, Math.log1p(L - 30) / Math.log1p(9970));
  return Number(Math.min(1.26, 1.1 + t * 0.16).toFixed(4));
}

function getProceduralRewardCoins(levelId) {
  const L = Math.max(1, Math.floor(levelId || 1));
  const curve = Math.round(
    75 *
      Math.pow(1.09, Math.min(L - 1, 60)) *
      (L > 61 ? Math.pow(L / 61, 2.15) : 1)
  );
  // Плавный мост от 6-го авторского уровня (225 монет), чтобы награда не проседала на 7-м
  const earlyBridge = Math.round(225 + (L - 6) * 24);
  const raw = Math.max(earlyBridge, curve);
  return Number.isFinite(raw) ? Math.min(Number.MAX_SAFE_INTEGER, raw) : Number.MAX_SAFE_INTEGER;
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
    length: 315,
    rewardCoins: 95,
    enemySpeedMult: 0.72,
    shots: [
      // Стартовый шоу-шот: каскад +1 справа и золотой контейнер с вертолётом слева
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 10,
        stepZ: 2.2,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -24,
        items: [
          { kind: 'container', x: -2.25, hp: 62, reward: { type: 'helicopter' } }
        ]
      },
      // Плавная разминка: обычные рейдеры (без резкого раша раннеров)
      {
        type: 'enemy_wave',
        z: -42,
        enemyType: 'raider',
        count: 42,
        hp: 6,
        laneX: 1.4,
        spreadX: 2.1,
        depth: 10
      },
      {
        type: 'miniboss_horde',
        z: -64,
        laneX: -2.05,
        bossHp: 210,
        bossName: 'ШТУРМОВИК',
        bossType: 'titan',
        bossSubtitle: 'Штурмовой титан',
        enemyType: 'raider',
        count: 64,
        enemyHp: 7,
        spreadX: 1.95,
        depth: 13
      },
      {
        type: 'gate_pair',
        z: -94,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -5, shootable: true, step: 2, max: 18 }
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -112,
        count: 8,
        stepZ: 2.2,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -122,
        items: [
          { kind: 'container', x: 2.25, hp: 82, reward: { type: 'weapon', weapon: 'minigun' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -146,
        enemyType: 'raider',
        count: 62,
        hp: 8,
        laneX: 0,
        spreadX: 3.55,
        depth: 12
      },
      {
        type: 'obstacle_row',
        z: -174,
        items: [
          { kind: 'container', x: -2.25, hp: 96, reward: { type: 'moto' } },
          { kind: 'barrel', x: 2.25, hp: 56, reward: { type: 'squad', value: 12 } }
        ]
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -194,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'miniboss_horde',
        z: -206,
        laneX: -2.0,
        bossHp: 270,
        bossName: 'БЕРСЕРК',
        bossType: 'titan',
        bossSubtitle: 'Штурмовой титан',
        enemyType: 'mixed',
        count: 72,
        enemyHp: 9,
        spreadX: 2.0,
        depth: 14
      },
      {
        type: 'gate_pair',
        z: -236,
        left: { op: 'add', value: 14, shootable: true, step: 1, max: 30 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -256,
        enemyType: 'mixed',
        count: 68,
        hp: 10,
        laneX: 0,
        spreadX: 3.6,
        depth: 13
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -278,
        count: 8,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'boss',
        z: -305,
        hp: 480,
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
    length: 335,
    rewardCoins: 120,
    enemySpeedMult: 0.77,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 10,
        stepZ: 2.2,
        value: 1
      },
      {
        type: 'obstacle_row',
        z: -24,
        items: [
          { kind: 'container', x: 2.25, hp: 140, reward: { type: 'helicopter' } }
        ]
      },
      // Плавное начало на ледяном мосту
      {
        type: 'enemy_wave',
        z: -44,
        enemyType: 'raider',
        count: 54,
        hp: 15,
        laneX: -1.35,
        spreadX: 2.2,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -66,
        laneX: 2.05,
        bossHp: 500,
        bossName: 'МОРОЗНЫЙ ГИГАНТ',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'raider',
        count: 72,
        enemyHp: 17,
        spreadX: 1.95,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -98,
        items: [
          { kind: 'barrel', x: -2.2, hp: 112, reward: { type: 'biplane' } },
          { kind: 'tire_stack', x: 2.2, hp: 100, reward: { type: 'weapon', weapon: 'shotgun' } }
        ]
      },
      // Знакомство со стеной щитоносцев (меньше бойцов, выше броня)
      {
        type: 'enemy_wave',
        z: -124,
        enemyType: 'shield',
        count: 34,
        hp: 22,
        laneX: 0,
        spreadX: 3.3,
        depth: 10
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -146,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -156,
        items: [
          { kind: 'container', x: -2.25, hp: 215, reward: { type: 'weapon', weapon: 'minigun' } }
        ]
      },
      {
        type: 'miniboss_horde',
        z: -180,
        laneX: -2.0,
        bossHp: 610,
        bossName: 'ЛЕДЯНОЙ ГРОМИЛА',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'shield',
        count: 42,
        enemyHp: 22,
        spreadX: 2.1,
        depth: 12
      },
      {
        type: 'gate_pair',
        z: -212,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -9, shootable: true, step: 2, max: 26 }
      },
      {
        type: 'obstacle_row',
        z: -236,
        items: [
          { kind: 'tire_stack', x: -2.2, hp: 156, reward: { type: 'moto' } },
          { kind: 'container', x: 2.25, hp: 240, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -260,
        enemyType: 'mixed',
        count: 84,
        hp: 20,
        laneX: 0,
        spreadX: 3.6,
        depth: 14
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -282,
        count: 8,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -302,
        items: [
          { kind: 'barrel', x: 2.2, hp: 145, reward: { type: 'squad', value: 14 } }
        ]
      },
      {
        type: 'boss',
        z: -325,
        hp: 1160,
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
    length: 355,
    rewardCoins: 145,
    enemySpeedMult: 0.82,
    shots: [
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -24,
        items: [
          { kind: 'container', x: -2.25, hp: 260, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -44,
        enemyType: 'runner',
        count: 62,
        hp: 26,
        laneX: 1.4,
        spreadX: 2.3,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -68,
        laneX: -2.0,
        bossHp: 880,
        bossName: 'ОГНЕННЫЙ ТАРАН',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'raider',
        count: 82,
        enemyHp: 30,
        spreadX: 2.0,
        depth: 14
      },
      {
        type: 'obstacle_row',
        z: -102,
        items: [
          { kind: 'tire_stack', x: -2.2, hp: 205, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'tire_stack', x: 2.2, hp: 250, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -124,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -136,
        items: [
          { kind: 'container', x: 2.25, hp: 350, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'miniboss_horde',
        z: -162,
        laneX: 2.0,
        bossHp: 1060,
        bossName: 'ПИРО-СТРАЖ',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'mixed',
        count: 90,
        enemyHp: 33,
        spreadX: 2.1,
        depth: 15
      },
      {
        type: 'gate_pair',
        z: -200,
        left: { op: 'add', value: -14, shootable: true, step: 3, max: 32 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'obstacle_row',
        z: -228,
        items: [
          { kind: 'container', x: -2.25, hp: 430, reward: { type: 'weapon', weapon: 'laser' } },
          { kind: 'container', x: 2.25, hp: 380, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -254,
        enemyType: 'shield',
        count: 40,
        hp: 38,
        laneX: -0.6,
        spreadX: 3.1,
        depth: 11
      },
      {
        type: 'enemy_wave',
        z: -276,
        enemyType: 'mixed',
        count: 96,
        hp: 36,
        laneX: 0,
        spreadX: 3.65,
        depth: 15
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -296,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'enemy_wave',
        z: -320,
        enemyType: 'raider',
        count: 72,
        hp: 34,
        laneX: 0,
        spreadX: 3.5,
        depth: 13
      },
      {
        type: 'boss',
        z: -345,
        hp: 2120,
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
    length: 375,
    rewardCoins: 150,
    enemySpeedMult: 0.87,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -25,
        items: [
          { kind: 'container', x: 2.25, hp: 395, reward: { type: 'helicopter' } }
        ]
      },
      // Элитная стена щитоносцев на подступах к штабу
      {
        type: 'enemy_wave',
        z: -48,
        enemyType: 'shield',
        count: 38,
        hp: 55,
        laneX: -1.2,
        spreadX: 2.4,
        depth: 11
      },
      {
        type: 'miniboss_horde',
        z: -74,
        laneX: 2.0,
        bossHp: 1360,
        bossName: 'КАПИТАН ЩИТА',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'shield',
        count: 46,
        enemyHp: 58,
        spreadX: 2.15,
        depth: 13
      },
      {
        type: 'obstacle_row',
        z: -110,
        items: [
          { kind: 'barrel', x: -2.25, hp: 335, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'container', x: 2.25, hp: 525, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -134,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -146,
        items: [
          { kind: 'container', x: -2.25, hp: 565, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -170,
        enemyType: 'runner',
        count: 72,
        hp: 38,
        laneX: 0,
        spreadX: 3.4,
        depth: 13
      },
      {
        type: 'miniboss_horde',
        z: -196,
        laneX: -2.0,
        bossHp: 1610,
        bossName: 'ПОЛКОВНИК СИНДИКАТА',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'mixed',
        count: 96,
        enemyHp: 47,
        spreadX: 2.2,
        depth: 15
      },
      {
        type: 'gate_pair',
        z: -232,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -16, shootable: true, step: 3, max: 36 }
      },
      {
        type: 'obstacle_row',
        z: -258,
        items: [
          { kind: 'container', x: -2.25, hp: 665, reward: { type: 'weapon', weapon: 'laser' } },
          { kind: 'container', x: 2.25, hp: 590, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -288,
        enemyType: 'mixed',
        count: 102,
        hp: 51,
        laneX: 0,
        spreadX: 3.65,
        depth: 15
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -310,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -336,
        items: [
          { kind: 'barrel', x: -2.25, hp: 380, reward: { type: 'squad', value: 18 } },
          { kind: 'container', x: 2.25, hp: 560, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'boss',
        z: -365,
        hp: 3330,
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
    length: 395,
    rewardCoins: 185,
    enemySpeedMult: 0.91,
    shots: [
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -15,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -25,
        items: [
          { kind: 'container', x: -2.25, hp: 550, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -48,
        enemyType: 'runner',
        count: 74,
        hp: 58,
        laneX: 1.3,
        spreadX: 2.35,
        depth: 13
      },
      {
        type: 'miniboss_horde',
        z: -74,
        laneX: -2.0,
        bossHp: 2000,
        bossName: 'ПОЛЯРНЫЙ БУР',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'mixed',
        count: 96,
        enemyHp: 68,
        spreadX: 2.15,
        depth: 15
      },
      {
        type: 'obstacle_row',
        z: -112,
        items: [
          { kind: 'barrel', x: -2.2, hp: 475, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'tire_stack', x: 2.2, hp: 495, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -136,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -148,
        items: [
          { kind: 'container', x: 2.25, hp: 740, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -174,
        enemyType: 'shield',
        count: 44,
        hp: 82,
        laneX: 0,
        spreadX: 3.4,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -204,
        laneX: 2.0,
        bossHp: 2370,
        bossName: 'ЛЕДЯНОЙ РАЗРУШИТЕЛЬ',
        bossType: 'ice',
        bossSubtitle: 'Крио-колосс',
        enemyType: 'shield',
        count: 52,
        enemyHp: 83,
        spreadX: 2.2,
        depth: 14
      },
      {
        type: 'gate_pair',
        z: -242,
        left: { op: 'add', value: -20, shootable: true, step: 4, max: 42 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'obstacle_row',
        z: -270,
        items: [
          { kind: 'tire_stack', x: -2.25, hp: 620, reward: { type: 'biplane' } },
          { kind: 'container', x: 2.25, hp: 950, reward: { type: 'weapon', weapon: 'laser' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -302,
        enemyType: 'mixed',
        count: 108,
        hp: 74,
        laneX: 0,
        spreadX: 3.65,
        depth: 16
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -328,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'enemy_wave',
        z: -356,
        enemyType: 'raider',
        count: 82,
        hp: 70,
        laneX: 0,
        spreadX: 3.5,
        depth: 14
      },
      {
        type: 'boss',
        z: -385,
        hp: 5000,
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
    length: 415,
    rewardCoins: 225,
    enemySpeedMult: 0.94,
    shots: [
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -15,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -26,
        items: [
          { kind: 'container', x: 2.25, hp: 715, reward: { type: 'helicopter' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -50,
        enemyType: 'runner',
        count: 78,
        hp: 83,
        laneX: -1.2,
        spreadX: 2.4,
        depth: 13
      },
      {
        type: 'miniboss_horde',
        z: -78,
        laneX: 2.0,
        bossHp: 2750,
        bossName: 'ШТУРМ-МЕХ М1',
        bossType: 'mech',
        bossSubtitle: 'Огненный мех',
        enemyType: 'mixed',
        count: 100,
        enemyHp: 95,
        spreadX: 2.2,
        depth: 15
      },
      // Трёхполосный ряд препятствий: выбор между пулемётом, отрядом и байком
      {
        type: 'obstacle_row',
        z: -116,
        items: [
          { kind: 'tire_stack', x: -2.4, hp: 595, reward: { type: 'weapon', weapon: 'minigun' } },
          { kind: 'barrel', x: 0, hp: 540, reward: { type: 'squad', value: 18 } },
          { kind: 'tire_stack', x: 2.4, hp: 700, reward: { type: 'moto' } }
        ]
      },
      {
        type: 'gate_cascade',
        side: 'right',
        zStart: -140,
        count: 12,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'obstacle_row',
        z: -152,
        items: [
          { kind: 'container', x: -2.25, hp: 975, reward: { type: 'biplane' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -178,
        enemyType: 'shield',
        count: 46,
        hp: 115,
        laneX: 0,
        spreadX: 3.45,
        depth: 12
      },
      {
        type: 'miniboss_horde',
        z: -210,
        laneX: -2.0,
        bossHp: 3260,
        bossName: 'БАГРОВЫЙ ЦЕНТУРИОН',
        bossType: 'general',
        bossSubtitle: 'Командир Синдиката',
        enemyType: 'mixed',
        count: 104,
        enemyHp: 102,
        spreadX: 2.25,
        depth: 15
      },
      {
        type: 'gate_pair',
        z: -248,
        left: { op: 'mul', value: 2, shootable: false },
        right: { op: 'add', value: -24, shootable: true, step: 4, max: 48 }
      },
      // Трёхполосный арсенал перед финальным штурмом
      {
        type: 'obstacle_row',
        z: -278,
        items: [
          { kind: 'tire_stack', x: -2.4, hp: 820, reward: { type: 'helicopter' } },
          { kind: 'barrel', x: 0, hp: 665, reward: { type: 'squad', value: 22 } },
          { kind: 'tire_stack', x: 2.4, hp: 1100, reward: { type: 'weapon', weapon: 'laser' } }
        ]
      },
      {
        type: 'enemy_wave',
        z: -312,
        enemyType: 'mixed',
        count: 110,
        hp: 109,
        laneX: 0,
        spreadX: 3.65,
        depth: 16
      },
      {
        type: 'gate_cascade',
        side: 'left',
        zStart: -338,
        count: 10,
        stepZ: 2.2,
        value: 2
      },
      {
        type: 'gate_pair',
        z: -366,
        left: { op: 'add', value: 18, shootable: true, step: 2, max: 38 },
        right: { op: 'mul', value: 2, shootable: false }
      },
      {
        type: 'enemy_wave',
        z: -384,
        enemyType: 'raider',
        count: 86,
        hp: 98,
        laneX: 0,
        spreadX: 3.6,
        depth: 13
      },
      {
        type: 'boss',
        z: -405,
        hp: 7180,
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

function getEndlessWaveStats(enemyType, baseHp, baseCount) {
  if (enemyType === 'shield') {
    return {
      count: Math.max(32, Math.round(baseCount * 0.48)),
      hp: Math.max(1, Math.round(baseHp * 1.35))
    };
  }
  if (enemyType === 'runner') {
    return {
      count: Math.min(90, Math.round(baseCount * 0.85)),
      hp: Math.max(4, Math.round(baseHp * 0.72))
    };
  }
  if (enemyType === 'cyber') {
    return {
      count: Math.min(96, Math.round(baseCount * 0.92)),
      hp: Math.max(1, Math.round(baseHp * 1.1))
    };
  }
  if (enemyType === 'desert') {
    return {
      count: Math.min(100, Math.round(baseCount * 0.96)),
      hp: Math.max(1, Math.round(baseHp * 0.95))
    };
  }
  if (enemyType === 'lava') {
    return {
      count: Math.min(92, Math.round(baseCount * 0.88)),
      hp: Math.max(1, Math.round(baseHp * 1.18))
    };
  }
  if (enemyType === 'hazmat') {
    return {
      count: Math.min(94, Math.round(baseCount * 0.9)),
      hp: Math.max(1, Math.round(baseHp * 1.08))
    };
  }
  if (enemyType === 'astro') {
    return {
      count: Math.min(92, Math.round(baseCount * 0.88)),
      hp: Math.max(1, Math.round(baseHp * 1.14))
    };
  }
  if (enemyType === 'arctic') {
    return {
      count: Math.min(96, Math.round(baseCount * 0.92)),
      hp: Math.max(1, Math.round(baseHp * 1.12))
    };
  }
  if (enemyType === 'mixed') {
    return {
      count: Math.min(110, Math.round(baseCount * 1.05)),
      hp: Math.max(1, Math.round(baseHp * 1.05))
    };
  }
  return {
    count: Math.min(105, Math.round(baseCount)),
    hp: Math.max(1, Math.round(baseHp))
  };
}

const EARLY_SOFTENING = {
  1: { hp: 0.70, count: 0.72 },
  2: { hp: 0.68, count: 0.78 },
  3: { hp: 0.74, count: 0.84 },
  4: { hp: 0.82, count: 0.90 },
  5: { hp: 0.90, count: 0.95 }
};

function applyHardScalingToShots(shots, levelId) {
  const early = EARLY_SOFTENING[levelId];
  if (early) {
    for (const shot of shots) {
      if (shot.type === 'boss' && Number.isFinite(shot.hp)) {
        shot.hp = Math.max(1, Math.round(shot.hp * early.hp));
      } else if (shot.type === 'miniboss_horde') {
        if (Number.isFinite(shot.bossHp)) shot.bossHp = Math.max(1, Math.round(shot.bossHp * early.hp));
        if (Number.isFinite(shot.enemyHp)) shot.enemyHp = Math.max(1, Math.round(shot.enemyHp * early.hp));
        if (Number.isFinite(shot.count)) shot.count = Math.max(12, Math.round(shot.count * early.count));
      } else if (shot.type === 'enemy_wave') {
        if (Number.isFinite(shot.hp)) shot.hp = Math.max(1, Math.round(shot.hp * early.hp));
        if (Number.isFinite(shot.count)) shot.count = Math.max(12, Math.round(shot.count * early.count));
      } else if (shot.type === 'obstacle_row' && Array.isArray(shot.items)) {
        for (const item of shot.items) {
          if (Number.isFinite(item.hp)) item.hp = Math.max(10, Math.round(item.hp * early.hp));
        }
      }
    }
    return;
  }

  const bossMult = getBossHardMultiplier(levelId);
  const waveMult = getWaveHardHpMultiplier(levelId);
  if (bossMult === 1.0 && waveMult === 1.0) return;

  for (const shot of shots) {
    if (shot.type === 'boss' && Number.isFinite(shot.hp)) {
      shot.hp = Math.max(1, Math.round(shot.hp * bossMult));
    } else if (shot.type === 'miniboss_horde') {
      if (Number.isFinite(shot.bossHp)) {
        shot.bossHp = Math.max(1, Math.round(shot.bossHp * bossMult));
      }
      if (waveMult > 1.0 && Number.isFinite(shot.enemyHp)) {
        shot.enemyHp = Math.max(1, Math.round(shot.enemyHp * waveMult));
      }
    } else if (shot.type === 'enemy_wave' && waveMult > 1.0 && Number.isFinite(shot.hp)) {
      shot.hp = Math.max(1, Math.round(shot.hp * waveMult));
    }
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
    authored.sector = Math.floor((id - 1) / 10) + 1;
    authored.difficultyScale = getLevelDifficultyScale(id);
    authored.hardTier = hardInfo.tier;
    authored.hardLabel = hardInfo.label;
    authored.bossHardMultiplier = hardInfo.bossMult;
    return authored;
  }

  // Процедурный генератор кампании (уровни 7..10000)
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

  const pickEnemy = (offset) => enemyPool[(idx + offset) % enemyPool.length];
  const pickMiniBoss = (offset) => bossPool[(idx + offset) % bossPool.length];

  const wave1Type = pickEnemy(0);
  const mb1Type = pickEnemy(1);
  const wave2Type = pickEnemy(2);
  const mb2Type = pickEnemy(3);
  const climaxType = pickEnemy(1);

  const miniBoss1Archetype = pickMiniBoss(1);
  const miniBoss2Archetype = bossType;

  const firstCascadeRight = id % 2 === 1;
  const firstSide = firstCascadeRight ? 'right' : 'left';
  const oppX = firstCascadeRight ? -2.25 : 2.25;
  const secondSide = firstCascadeRight ? 'left' : 'right';
  const secondOppX = firstCascadeRight ? 2.25 : -2.25;

  // Базовое HP врагов и боссов привязано к getLevelDifficultyScale(id)
  const baseEnemyHp = 10.0 * scale;
  const w1 = getEndlessWaveStats(wave1Type, baseEnemyHp * 0.85, 76);
  const mb1Stats = getEndlessWaveStats(mb1Type, baseEnemyHp * 0.95, 90);
  const w2 = getEndlessWaveStats(wave2Type, baseEnemyHp * 1.02, 86);
  const mb2Stats = getEndlessWaveStats(mb2Type, baseEnemyHp * 1.1, 96);
  const climaxStats = getEndlessWaveStats(climaxType, baseEnemyHp * 1.18, 104);

  const gateNegative = -Math.min(75, Math.round(24 + (id - 6) * 1.2));
  const gateMax = Math.min(115, Math.round(52 + (id - 6) * 1.1));
  const gateStep = id >= 20 ? 5 : 4;

  // Плавное увеличение длительности раунда: ~425 на L7 -> ~580 к L50 -> ~680 кап
  const gapBoost = Math.min(3, Math.floor((id - 7) / 14));
  const extraSegments =
    id < 12 ? 1 : id < 24 ? 2 : id < 45 ? 3 : id < 95 ? 4 : 5;
  const MAX_TRACK_LENGTH = 680;
  const CLIMAX_SPAN = 114; // от решающей пары ворот до босса + 10м запас

  const shots = [
    // 1. Стартовый каскад + контейнер с вертолётом
    {
      type: 'gate_cascade',
      side: firstSide,
      zStart: -15,
      count: 12,
      stepZ: 2.2,
      value: 2
    },
    {
      type: 'obstacle_row',
      z: -25,
      items: [
        { kind: 'container', x: oppX, hp: Math.round(74 * scale), reward: { type: 'helicopter' } }
      ]
    },
    // 2. Первая тематическая волна биома
    {
      type: 'enemy_wave',
      z: -48,
      enemyType: wave1Type,
      count: w1.count,
      hp: w1.hp,
      laneX: -oppX * 0.55,
      spreadX: 2.4,
      depth: 13
    },
    // 3. Первый мини-босс с ордой
    {
      type: 'miniboss_horde',
      z: -78,
      laneX: oppX * 0.9,
      bossHp: Math.round(275 * scale),
      bossName: `АВАНГАРД #${id}`,
      bossType: miniBoss1Archetype,
      bossSubtitle: (BOSS_ARCHETYPE_META[miniBoss1Archetype] || BOSS_ARCHETYPE_META.titan).subtitle,
      enemyType: mb1Type,
      count: mb1Stats.count,
      enemyHp: mb1Stats.hp,
      spreadX: 2.15,
      depth: 15
    }
  ];

  let z = -114;

  // 4. Базовый средний блок (арсенал + каскад + волна + второй мини-босс)
  shots.push({
    type: 'obstacle_row',
    z,
    items: [
      { kind: altObstacle, x: -2.25, hp: Math.round(61 * scale), reward: { type: 'weapon', weapon: 'minigun' } },
      { kind: altObstacle, x: 2.25, hp: Math.round(72 * scale), reward: id % 2 === 0 ? { type: 'moto' } : { type: 'biplane' } }
    ]
  });
  z -= 24 + gapBoost;

  shots.push({
    type: 'gate_cascade',
    side: secondSide,
    zStart: z,
    count: 12,
    stepZ: 2.2,
    value: 2
  });
  shots.push({
    type: 'obstacle_row',
    z: z - 12,
    items: [
      {
        kind: 'container',
        x: secondOppX,
        hp: Math.round(98 * scale),
        reward: id % 2 === 0 ? { type: 'biplane' } : { type: 'moto' }
      }
    ]
  });
  z -= 38 + gapBoost;

  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: wave2Type,
    count: w2.count,
    hp: w2.hp,
    laneX: 0,
    spreadX: 3.45,
    depth: 13
  });
  z -= 32 + gapBoost;

  shots.push({
    type: 'miniboss_horde',
    z,
    laneX: secondOppX * 0.9,
    bossHp: Math.round(325 * scale),
    bossName: `КОМАНДИР #${id}`,
    bossType: miniBoss2Archetype,
    bossSubtitle: (BOSS_ARCHETYPE_META[miniBoss2Archetype] || BOSS_ARCHETYPE_META.titan).subtitle,
    enemyType: mb2Type,
    count: mb2Stats.count,
    enemyHp: mb2Stats.hp,
    spreadX: 2.2,
    depth: 15
  });
  z -= 36 + gapBoost;

  // 5. Динамические дополнительные боевые сегменты (плавно удлиняют забег до 680м)
  for (let seg = 0; seg < extraSegments; seg += 1) {
    const segKind = seg % 3;
    const segSpan = segKind === 2 ? 70 + gapBoost * 2 : 52 + gapBoost;
    if (Math.abs(z) + segSpan + CLIMAX_SPAN > MAX_TRACK_LENGTH) {
      break;
    }

    const segEnemyType = pickEnemy(seg + 2);
    const segStats = getEndlessWaveStats(segEnemyType, baseEnemyHp * (1.04 + seg * 0.04), 88 + seg * 3);
    const segSide = (id + seg) % 2 === 0 ? 'left' : 'right';
    const segOppX = segSide === 'left' ? 2.25 : -2.25;

    if (segKind === 0) {
      // Волна + призовой ряд
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType,
        count: segStats.count,
        hp: segStats.hp,
        laneX: (seg % 2 === 0 ? 1 : -1) * 0.85,
        spreadX: 2.9,
        depth: 13
      });
      z -= 28 + gapBoost;
      shots.push({
        type: 'obstacle_row',
        z,
        items: [
          { kind: altObstacle, x: -2.25, hp: Math.round(78 * scale), reward: { type: 'squad', value: 16 + Math.min(20, Math.floor(id / 10)) } },
          { kind: 'container', x: 2.25, hp: Math.round(92 * scale), reward: seg % 2 === 0 ? { type: 'moto' } : { type: 'helicopter' } }
        ]
      });
      z -= 26;
    } else if (segKind === 1) {
      // Каскад ворот + плотная волна
      shots.push({
        type: 'gate_cascade',
        side: segSide,
        zStart: z,
        count: 10,
        stepZ: 2.2,
        value: 2
      });
      shots.push({
        type: 'obstacle_row',
        z: z - 11,
        items: [
          { kind: altObstacle, x: segOppX, hp: Math.round(84 * scale), reward: { type: 'weapon', weapon: seg % 2 === 0 ? 'shotgun' : 'minigun' } }
        ]
      });
      z -= 30 + gapBoost;
      shots.push({
        type: 'enemy_wave',
        z,
        enemyType: segEnemyType,
        count: segStats.count,
        hp: segStats.hp,
        laneX: 0,
        spreadX: 3.5,
        depth: 14
      });
      z -= 28;
    } else {
      // Элитный мини-босс + тактические ворота
      const extraMbType = pickMiniBoss(seg + 2);
      shots.push({
        type: 'miniboss_horde',
        z,
        laneX: segOppX * 0.85,
        bossHp: Math.round(350 * scale),
        bossName: `ЭЛИТА #${id}`,
        bossType: extraMbType,
        bossSubtitle: (BOSS_ARCHETYPE_META[extraMbType] || BOSS_ARCHETYPE_META.titan).subtitle,
        enemyType: segEnemyType,
        count: segStats.count,
        enemyHp: segStats.hp,
        spreadX: 2.25,
        depth: 14
      });
      z -= 36 + gapBoost;
      shots.push({
        type: 'gate_pair',
        z,
        left: seg % 2 === 0
          ? { op: 'add', value: 16, shootable: true, step: 2, max: 42 }
          : { op: 'mul', value: 2, shootable: false },
        right: seg % 2 === 0
          ? { op: 'mul', value: 2, shootable: false }
          : { op: 'add', value: 16, shootable: true, step: 2, max: 42 }
      });
      z -= 30 + gapBoost;
    }
  }

  // 6. Решающая пара ворот
  shots.push({
    type: 'gate_pair',
    z,
    left: id % 2 === 0
      ? { op: 'mul', value: 2, shootable: false }
      : { op: 'add', value: gateNegative, shootable: true, step: gateStep, max: gateMax },
    right: id % 2 === 0
      ? { op: 'add', value: gateNegative, shootable: true, step: gateStep, max: gateMax }
      : { op: 'mul', value: 2, shootable: false }
  });
  z -= 28;

  // 7. Предфинальный арсенал (лазер + вертолёт)
  shots.push({
    type: 'obstacle_row',
    z,
    items: [
      { kind: 'container', x: -2.25, hp: Math.round(110 * scale), reward: { type: 'weapon', weapon: 'laser' } },
      { kind: 'container', x: 2.25, hp: Math.round(86 * scale), reward: { type: 'helicopter' } }
    ]
  });
  z -= 30;

  // 8. Кульминационная волна перед боссом
  shots.push({
    type: 'enemy_wave',
    z,
    enemyType: climaxType,
    count: climaxStats.count,
    hp: climaxStats.hp,
    laneX: 0,
    spreadX: 3.65,
    depth: 16
  });
  z -= 26;

  // 9. Финальный каскад подкрепления
  shots.push({
    type: 'gate_cascade',
    side: firstSide,
    zStart: z,
    count: 10,
    stepZ: 2.2,
    value: 2
  });
  z -= 26;

  // 10. Финальный босс уровня (всегда на length - 10)
  const bossZ = Math.max(-(MAX_TRACK_LENGTH - 10), z);
  const length = Math.abs(bossZ) + 10;

  shots.push({
    type: 'boss',
    z: bossZ,
    hp: Math.round(720 * scale),
    name: bossName,
    bossType,
    bossSubtitle,
    bossPhases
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
