import { getBossHardMultiplier, getLevelDifficultyScale } from './levels.js';

export const LORE_CHAPTERS = [
  {
    level: 1,
    sector: 'СЕКТОР 01 · ДАМБА «СЕВЕРНЫЙ ВАЛ»',
    title: 'Прорыв у Первого пролёта',
    brief: '2049 год. Разлом затопил континенты. Удержи первую Океанскую Дамбу и отбрось авангард Красного Синдиката.',
    story:
      'После Великого Разлома 2049 года от материков остались лишь укреплённые архипелаги. Океанские Дамбы стали последними артериями снабжения между городами-крепостями. Утром разведка корпуса «Синие Акулы» засекла десант Красного Синдиката «Алый Шторм» на Северном Валу. Если мост падёт, гарнизон останется без боеприпасов и пресной воды.'
  },
  {
    level: 3,
    sector: 'СЕКТОР 02 · ЛЕДЯНОЙ ПРОЛИВ',
    title: 'Холодная блокада',
    brief: 'Синдикат заморозил подходы и вывел тяжёлую технику. Пробей коридор через вражеские заслоны.',
    story:
      'Штормовые течения принесли ледяные поля в центральный пролив. «Алый Шторм» воспользовался метелью, чтобы развернуть мобильные баррикады и снайперские расчёты прямо на дорожном полотне. Командование «Синих Акул» бросает твой отряд в авангард — каждый захваченный контейнер и пройденные ворота усиливают ударную группу.'
  },
  {
    level: 6,
    sector: 'СЕКТОР 03 · БАГРОВЫЙ ВИАДУК',
    title: 'Тени Титанов',
    brief: 'На горизонте появились боевые Титаны Синдиката. Собирай максимальный отряд и бей по уязвимым узлам.',
    story:
      'Перехваченные радиограммы подтвердили худшие опасения: Красный Синдикат вывел на Океанские Дамбы автономных шагоходов серии «Титан». Обычные гарнизоны не выдерживают их натиска. Только плотный перекрёстный огонь закалённого отряда и поддержка штурмовой авиации способны остановить стальных гигантов.'
  },
  {
    level: 10,
    sector: 'СЕКТОР 04 · ЦИТАДЕЛЬ ПРИЛИВА',
    title: 'Штурм узловой станции',
    brief: 'Синдикат захватил энергетические шлюзы дамбы. Верни контроль над центральным перекрёстком океана.',
    story:
      'Цитадель Прилива соединяет три главные магистрали между уцелевшими крепостями. «Алый Шторм» перенаправил энергию приливных турбин на свои оборонные башни и заводы дронов. Прорвав этот рубеж, «Синие Акулы» лишат врага плацдарма и перехватят инициативу во всём секторе.'
  },
  {
    level: 15,
    sector: 'СЕКТОР 05 · ПОСЛЕДНИЙ МОСТ',
    title: 'Операция «Последний Мост»',
    brief: 'Решающий рубеж 2049 года. Разгроми флагманских Титанов «Алого Шторма» и сохрани связь между крепостями.',
    story:
      'Впереди — последний нетронутый пролёт, ведущий к главному куполу выживших. Сюда Красный Синдикат стянул элитные полки и лучших Титанов. Отступать некуда: за твоей спиной — миллионы жителей крепостей. Доведи отряд до конца дамбы и докажи, что Океанские Дамбы принадлежат «Синим Акулам».'
  },
  {
    level: 31,
    sector: 'СЕКТОР 06 · РАЗРУШЕННЫЙ МЕГАПОЛИС',
    title: 'Эхо бетонных джунглей',
    brief: 'Дамба вывела отряд в затопленный мегаполис. Прорвись через кварталы небоскрёбов и кибер-заслоны.',
    story:
      'За тридцатым пролётом океан отступает перед остовами старого мегаполиса. В руинах делового центра Синдикат развернул заводы кибер-пехоты и тяжёлых городских джаггернаутов. Узкие проспекты превратились в арену непрерывных боёв за контроль над энергосетями.'
  },
  {
    level: 61,
    sector: 'СЕКТОР 07 · ПУСТЫННЫЙ КАНЬОН',
    title: 'Пыль Красного Хребта',
    brief: 'Трасса уходит в выжженный каньон. Останови пустынных рейдеров и бронированных скорпионов.',
    story:
      'За чертой мегаполиса раскинулись сухие русла и каньоны Красного Хребта. Здесь Синдикат добывает редкие сплавы под охраной быстрых пустынных отрядов и механических скорпионов. Песчаные бури скрывают засады, но мощь закалённого отряда пробьёт любую оборону.'
  },
  {
    level: 91,
    sector: 'СЕКТОР 08 · АРКТИЧЕСКАЯ ТРАССА',
    title: 'Вечная мерзлота',
    brief: 'Северный перевал скован льдом. Сразись с крио-легионами и ледяными колоссами.',
    story:
      'Арктическая трасса ведёт к полярным станциям связи. В лютую метель броня врага покрывается крио-пластинами, а на перехват выходят ледяные колоссы. Держи темп огня и собирай подкрепления, чтобы пробить ледяной щит Синдиката.'
  },
  {
    level: 121,
    sector: 'СЕКТОР 09 · ВУЛКАНИЧЕСКИЙ КРЯЖ',
    title: 'Сердце магмы',
    brief: 'Геотермальные разломы питают кузницы врага. Погаси натиск лавовых штурмовиков и Магмовых владык.',
    story:
      'У подножия действующих вулканов Синдикат построил главные плавильни титановой брони. Раскалённые потоки подступают прямо к трассе, а навстречу идут лавовые бойцы под предводительством Магмовых владык. Прорви огненный рубеж и лиши врага тяжёлого производства.'
  },
  {
    level: 151,
    sector: 'СЕКТОР 10 · КИБЕР-ЦИТАДЕЛЬ',
    title: 'Протокол «Омега»',
    brief: 'Неоновая цитадель — мозговой центр Синдиката. Сокруши элиту кибер-гвардии и открой путь вглубь архипелага.',
    story:
      'Сияющие башни Кибер-Цитадели управляют ретрансляторами по всему миру. Здесь сосредоточены лучшие технологии и элитные титаны Синдиката. Взломав центральный шлюз, «Синие Акулы» получают координаты скрытых баз за пределами старых континентов.'
  },
  {
    level: 181,
    sector: 'СЕКТОР 11 · ТРОПИЧЕСКИЕ ДЖУНГЛИ',
    title: 'Зелёная завеса',
    brief: 'Эстакада уходит в непроходимые тропические заросли. Пробейся сквозь био-патрули и токсичных мутантов.',
    story:
      'После потепления южные дамбы заросли гигантскими лианами и влажными джунглями. Под пологом леса Синдикат развернул секретные био-лаборатории. Отряды в химзащите и мутировавшие гиганты охраняют каждый метр переправы.'
  },
  {
    level: 211,
    sector: 'СЕКТОР 12 · СТАЛЬНОЙ ЗАВОД',
    title: 'Плавильный цех',
    brief: 'Индустриальный гигант штампует бронетехнику без остановки. Погаси домны и останови сборочные линии.',
    story:
      'Над океаном возвышается километровый металлургический комбинат. Искры, копоть и раскалённый пар окутывают заводские эстакады. Здесь собирают корпуса новых джаггернаутов — уничтожь охрану цехов, чтобы обескровить армию врага.'
  },
  {
    level: 271,
    sector: 'СЕКТОР 13 · ТОКСИЧНОЕ БОЛОТО',
    title: 'Кислотный рубеж',
    brief: 'Ядовитые испарения разъедают броню. Удержи темп наступления среди болот и одолей Токсичного мутанта.',
    story:
      'Сбросы заводов превратили низинный залив в кипящее кислотное болото. Видимость падает до нескольких метров, а из тумана выходят отряды химзащиты Синдиката. Только слаженный огонь и мощная поддержка с воздуха помогут пройти эту ловушку.'
  },
  {
    level: 361,
    sector: 'СЕКТОР 14 · ОРБИТАЛЬНЫЙ КОСМОДРОМ',
    title: 'Взлётная полоса',
    brief: 'Синдикат готовит запуск орбитальной платформы. Прорвись к стартовым столам и сбей охрану космодрома.',
    story:
      'За горными перевалами и красными каньонами вырос главный космодром Красного Синдиката. Стартовые эстакады ведут прямо к пусковым шахтам, которые защищают астро-десантники и тяжёлые орбитальные мехи.'
  },
  {
    level: 391,
    sector: 'СЕКТОР 15 · ЛУННАЯ БАЗА',
    title: 'Тишина кратера',
    brief: 'Твой отряд переброшен на лунный аванпост. В безвоздушном пространстве каждый выстрел решает исход битвы.',
    story:
      'Захватив шаттл на космодроме, «Синие Акулы» высадились на лунной трассе снабжения. Под чёрным звёздным небом среди серых кратеров нет дождя и ветра — только пылевые вихри и элитные лунные гарнизоны Синдиката.'
  },
  {
    level: 481,
    sector: 'СЕКТОР 16 · НЕОНОВЫЙ МЕГАПОЛИС',
    title: 'Ночной Неон',
    brief: 'Голограммы, проливной дождь и кибер-самураи. Пройди сквозь неоновые магистрали столицы Синдиката.',
    story:
      'Возвращение на Землю выводит отряд на верхние ярусы Неонового Мегаполиса — сверкающей столицы корпораций Синдиката. Под проливным дождём и вспышками вывесок навстречу выходят стремительные кибер-отряды и Неоновые самураи.'
  },
  {
    level: 511,
    sector: 'СЕКТОР 17 · КРЕПОСТЬ ОМЕГА',
    title: 'Финальный бастион',
    brief: 'Главная цитадель «Алого Шторма». Сокруши последний оплот и открой 200 зон бесконечного фронтира.',
    story:
      'Крепость Омега — сердце всей военной машины Красного Синдиката. Багровое небо, многоуровневые укрепления и элита всех подразделений врага стоят между тобой и полной победой. За стенами Омеги начинается великий поход по всем 200 секторам планеты.'
  }
];

const BIG_NUMBER_SUFFIXES = [
  { threshold: 1e30, suffix: 'No' },
  { threshold: 1e27, suffix: 'Oc' },
  { threshold: 1e24, suffix: 'Sp' },
  { threshold: 1e21, suffix: 'Sx' },
  { threshold: 1e18, suffix: 'Qi' },
  { threshold: 1e15, suffix: 'Qa' },
  { threshold: 1e12, suffix: 'T' },
  { threshold: 1e9, suffix: 'B' },
  { threshold: 1e6, suffix: 'M' },
  { threshold: 1e3, suffix: 'K' }
];

export function formatBigNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return num > 0 ? 'MAX' : '0';
  }
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs < 1000) {
    return `${sign}${Math.round(abs)}`;
  }
  if (abs >= 1e33) {
    return `${sign}${abs.toExponential(2).replace('+', '')}`;
  }
  for (let i = 0; i < BIG_NUMBER_SUFFIXES.length; i += 1) {
    const entry = BIG_NUMBER_SUFFIXES[i];
    if (abs >= entry.threshold) {
      const scaled = abs / entry.threshold;
      const formatted =
        scaled >= 100
          ? String(Math.round(scaled))
          : scaled >= 10
            ? scaled.toFixed(1).replace(/\.0$/, '')
            : scaled.toFixed(2).replace(/\.?0+$/, '');
      return `${sign}${formatted}${entry.suffix}`;
    }
  }
  return `${sign}${Math.round(abs)}`;
}

export const RANKS = [
  { title: 'Сержант', xpNeeded: 0, damageBonus: 0, bonusText: 'Базовый урон' },
  { title: 'Старшина', xpNeeded: 120, damageBonus: 0.05, bonusText: '+5% к урону отряда' },
  { title: 'Лейтенант', xpNeeded: 280, damageBonus: 0.1, bonusText: '+10% к урону отряда' },
  { title: 'Капитан', xpNeeded: 500, damageBonus: 0.15, bonusText: '+15% к урону отряда' },
  { title: 'Майор', xpNeeded: 800, damageBonus: 0.2, bonusText: '+20% к урону отряда' },
  { title: 'Подполковник', xpNeeded: 1200, damageBonus: 0.25, bonusText: '+25% к урону отряда' },
  { title: 'Полковник', xpNeeded: 1700, damageBonus: 0.3, bonusText: '+30% к урону отряда' },
  { title: 'Бригадир', xpNeeded: 2350, damageBonus: 0.35, bonusText: '+35% к урону отряда' },
  { title: 'Коммандер', xpNeeded: 3150, damageBonus: 0.4, bonusText: '+40% к урону отряда' },
  { title: 'Генерал Дамбы', xpNeeded: 4150, damageBonus: 0.45, bonusText: '+45% к урону отряда' },
  { title: 'Адмирал Шторма', xpNeeded: 5400, damageBonus: 0.5, bonusText: '+50% к урону отряда' },
  { title: 'Маршал Мостов', xpNeeded: 7000, damageBonus: 0.55, bonusText: '+55% к урону отряда' }
];

const PROGRESSION_EPOCHS = [
  'Новобранцы',
  'Штурмовики',
  'Спецназ Дамбы',
  'Гвардия Шторма',
  'Элита Архипелага',
  'Кибер-Легион',
  'Стальная Армада',
  'Титаны Моста',
  'Владыки Океана',
  'Легенды 2049'
];

export const PROGRESSION_TIERS = PROGRESSION_EPOCHS.map((epochName, idx) => {
  const startStage = idx * 5 + 1;
  const minLevels = (startStage - 1) * 10;
  const damageBonus = Number(((startStage - 1) * 0.06).toFixed(2));
  const extraSquad = Math.min(6, Math.floor((startStage - 1) / 4));
  const overdriveBonus = Number(Math.min(0.5, Math.floor((startStage - 1) / 2) * 0.03).toFixed(2));
  const title = `Этап ${startStage} · ${epochName}`;
  return {
    id: idx + 1,
    minLevels,
    name: title,
    title,
    desc: formatStageDesc(damageBonus, extraSquad, overdriveBonus),
    damageBonus,
    extraSquad,
    overdriveBonus,
    iconKey: `tier${Math.min(5, Math.floor(idx / 2) + 1)}`
  };
});

export const RUN_PERKS = [
  {
    id: 'none',
    name: 'Стандарт',
    desc: 'Без усиления',
    cost: 0,
    iconKey: 'standard'
  },
  {
    id: 'squad',
    name: '+3 бойца',
    desc: 'Стартовый десант +3 бойца',
    cost: 50,
    iconKey: 'squad'
  },
  {
    id: 'boss_dmg',
    name: 'Охотник на боссов',
    desc: '+35% урона по боссам и мини-боссам',
    cost: 75,
    iconKey: 'boss'
  },
  {
    id: 'coins',
    name: 'Золотой рейд',
    desc: '+50% монет за вылазку',
    cost: 60,
    iconKey: 'coins'
  }
];

function computeDamageCurve(level) {
  const safeLevel = Math.max(0, Math.floor(Number(level) || 0));
  const val = 1 + safeLevel * 0.11 + Math.pow(safeLevel, 1.20) * 0.020;
  return Number.isFinite(val) ? val : 1;
}

export const UPGRADE_DEFS = [
  {
    key: 'startSquadLevel',
    name: 'Отряд',
    icon: '👥',
    iconKey: 'squad',
    maxLevel: 10000,
    baseCost: 80,
    growth: 1.17,
    formatValue: (level) =>
      level <= 18 ? `${3 + level} бойц.` : `21 бойц. (+${(level - 18) * 4}% сил.)`
  },
  {
    key: 'damageLevel',
    name: 'Калибр',
    icon: '💥',
    iconKey: 'damage',
    maxLevel: 10000,
    baseCost: 70,
    growth: 1.16,
    formatValue: (level) => {
      const mult = computeDamageCurve(level);
      if (mult < 10) {
        return `+${Math.round((mult - 1) * 100)}%`;
      }
      return `×${formatBigNumber(mult)}`;
    }
  },
  {
    key: 'fireRateLevel',
    name: 'Темп огня',
    icon: '⚡',
    iconKey: 'fireRate',
    maxLevel: 10000,
    baseCost: 82,
    growth: 1.17,
    formatValue: (level) =>
      level <= 20 ? `+${level * 6}%` : `+120% (+${(level - 20) * 5}% проб.)`
  },
  {
    key: 'critLevel',
    name: 'Крит-удар',
    icon: '🎯',
    iconKey: 'crit',
    maxLevel: 10000,
    baseCost: 90,
    growth: 1.18,
    formatValue: (level) => {
      const chancePct = Math.round(Math.min(60, level * 2.8));
      const critMult = (2.0 + level * 0.06).toFixed(1);
      return `${chancePct}% (×${critMult})`;
    }
  },
  {
    key: 'armorLevel',
    name: 'Бронежилет',
    icon: '🛡️',
    iconKey: 'armor',
    maxLevel: 10000,
    baseCost: 85,
    growth: 1.18,
    formatValue: (level) =>
      level <= 20
        ? `${Math.round(Math.min(60, level * 2.5))}%`
        : `50% (+${(level - 20) * 4}% стойк.)`
  },
  {
    key: 'incomeLevel',
    name: 'Трофеи',
    icon: '🪙',
    iconKey: 'income',
    maxLevel: 10000,
    baseCost: 100,
    growth: 1.19,
    formatValue: (level) => `+${level * 12}%`
  },
  {
    id: 'drone',
    key: 'droneLevel',
    name: 'Тактический БПЛА',
    icon: '🛸',
    iconKey: 'drone',
    desc: 'С 1 ур. разворачивает постоянные боевые БПЛА над отрядом (Ур.1: Штурмовой БПЛА, Ур.5: +БПЛА-бомбардир, Ур.12: +Дрон-щит ПВО). Каждый уровень усиливает урон БПЛА и ускоряет перезарядку щита.',
    maxLevel: 10000,
    baseCost: 180,
    growth: 1.18,
    formatValue: (level) => {
      const safeLvl = Math.max(0, Math.floor(Number(level) || 0));
      if (safeLvl <= 0) return 'Нет (0 БПЛА)';
      const count = safeLvl < 5 ? 1 : safeLvl < 12 ? 2 : 3;
      const mult = 1 + safeLvl * 0.14;
      const dmgText =
        mult < 10
          ? `+${Math.round((mult - 1) * 100)}%`
          : mult < 1000
            ? `×${mult.toFixed(1).replace(/\.0$/, '')}`
            : `×${formatBigNumber(mult)}`;
      return `${count} БПЛА (${dmgText})`;
    }
  }
];

export const DAILY_REWARDS = [80, 130, 200, 300, 420, 560, 800];
export const DAILY_BLUEPRINTS = [2, 3, 4, 5, 6, 8, 12];

export const OUTPOST_BUILDINGS = [
  {
    id: 'hq',
    name: 'Штаб Дамбы',
    shortName: 'Штаб',
    iconKey: 'hq',
    pinX: 50,
    pinY: 22,
    maxLevel: 1000,
    baseCoinCost: 110,
    baseBpCost: 2,
    desc: '+5% к общему урону отряда за уровень',
    formatBonus: (lvl) => `+${lvl * 5}% урон отряда`
  },
  {
    id: 'barracks',
    name: 'Казарма Акул',
    shortName: 'Казарма',
    iconKey: 'barracks',
    pinX: 21,
    pinY: 38,
    maxLevel: 1000,
    baseCoinCost: 135,
    baseBpCost: 2,
    desc: '+1 стартовый боец каждые 4 ур. (до +6) и +3% к мощи отряда/ур.',
    formatBonus: (lvl) => `+${Math.min(6, Math.floor(lvl / 4))} бойц., +${lvl * 3}% мощь`
  },
  {
    id: 'factory',
    name: 'Оружейный завод',
    shortName: 'Завод',
    iconKey: 'factory',
    pinX: 77,
    pinY: 42,
    maxLevel: 1000,
    baseCoinCost: 145,
    baseBpCost: 2,
    desc: '+4% к урону оружия и +0.03× к крит-множителю за уровень',
    formatBonus: (lvl) => `+${lvl * 4}% урон, +${(lvl * 0.03).toFixed(2)}× крит`
  },
  {
    id: 'hangar',
    name: 'Ангар авиации',
    shortName: 'Ангар',
    iconKey: 'hangar',
    pinX: 27,
    pinY: 60,
    maxLevel: 1000,
    baseCoinCost: 155,
    baseBpCost: 3,
    desc: '+14% к урону и длительности вертолётов и бипланов за уровень',
    formatBonus: (lvl) => `+${lvl * 14}% авиация`
  },
  {
    id: 'reactor',
    name: 'Реактор Перегрузки',
    shortName: 'Реактор',
    iconKey: 'reactor',
    pinX: 79,
    pinY: 60,
    maxLevel: 1000,
    baseCoinCost: 150,
    baseBpCost: 3,
    desc: '+6% к скорости заряда Перегрузки и +0.2с длительности за уровень',
    formatBonus: (lvl) => `+${lvl * 6}% заряд, +${(lvl * 0.2).toFixed(2)}с`
  },
  {
    id: 'depot',
    name: 'Склад Патруля',
    shortName: 'Склад',
    iconKey: 'depot',
    pinX: 64,
    pinY: 75,
    maxLevel: 1000,
    baseCoinCost: 120,
    baseBpCost: 2,
    desc: '+20% к доходу AFK-Патруля и +20 мин к вместимости (до 24ч)',
    formatBonus: (lvl) => {
      const hours = Math.min(24, Number(((480 + lvl * 20) / 60).toFixed(1)));
      return `+${lvl * 20}% доход, ${hours}ч лимит`;
    }
  }
];

export const HERO_RARITIES = ['Обычный', 'Редкий', 'Эпический', 'Легендарный', 'Мифический'];
export const HERO_RARITY_MULTS = [1.0, 1.25, 1.55, 1.95, 2.45];
export const HERO_RARITY_COLORS = ['#94a3b8', '#38bdf8', '#c084fc', '#f59e0b', '#fb7185'];
const HERO_EVOLVE_BP_COSTS = [12, 28, 55, 95];

export const HERO_DEFS = [
  {
    id: 'vector',
    name: 'Вектор',
    role: 'Лидер штурма',
    spriteKey: 'soldier_blue',
    unlockedByDefault: true,
    unlockBp: 0,
    baseRarity: 0,
    minLevel: 1,
    auraColor: '#38bdf8',
    bulletColor: '#38bdf8',
    skillCooldown: 2.5,
    skillType: 'twin_plasma',
    skill: '+8% урона отряда, сдвоенная очередь',
    baseDamageBonus: 0.08,
    perLevelDamage: 0.025,
    maxLevel: 1000
  },
  {
    id: 'pyro',
    name: 'Вулкан',
    role: 'Огнемётчик',
    spriteKey: 'hero_pyro',
    unlockedByDefault: false,
    unlockBp: 15,
    baseRarity: 1,
    minLevel: 1,
    auraColor: '#f97316',
    bulletColor: '#fb923c',
    skillCooldown: 2.6,
    skillType: 'fire_aoe',
    skill: 'Огненный залп по площади (AoE ×2.2)',
    baseDamageBonus: 0.12,
    perLevelDamage: 0.03,
    maxLevel: 1000
  },
  {
    id: 'sniper',
    name: 'Призрак',
    role: 'Рельс-снайпер',
    spriteKey: 'hero_sniper',
    unlockedByDefault: false,
    unlockBp: 35,
    baseRarity: 2,
    minLevel: 3,
    auraColor: '#a855f7',
    bulletColor: '#c084fc',
    skillCooldown: 2.4,
    skillType: 'railgun_pierce',
    skill: 'Пробивной выстрел сквозь щиты (×3.5 по боссам)',
    baseDamageBonus: 0.16,
    perLevelDamage: 0.035,
    maxLevel: 1000
  },
  {
    id: 'frost',
    name: 'Фрост',
    role: 'Крио-инженер',
    spriteKey: 'hero_frost',
    unlockedByDefault: false,
    unlockBp: 60,
    baseRarity: 2,
    minLevel: 5,
    auraColor: '#22d3ee',
    bulletColor: '#67e8f9',
    skillCooldown: 2.7,
    skillType: 'cryo_pulse',
    skill: 'Крио-импульс замедляет врагов и босса на 30%',
    baseDamageBonus: 0.19,
    perLevelDamage: 0.04,
    maxLevel: 1000
  },
  {
    id: 'titan_mech',
    name: 'Титан-X',
    role: 'Экзо-штурмовик',
    spriteKey: 'hero_titan_mech',
    unlockedByDefault: false,
    unlockBp: 120,
    baseRarity: 3,
    minLevel: 10,
    auraColor: '#f59e0b',
    bulletColor: '#fbbf24',
    skillCooldown: 2.1,
    skillType: 'rocket_barrage',
    skill: 'Залп 6 разрывных ракет по боссу (×5.0) каждые 2.1с',
    baseDamageBonus: 0.32,
    perLevelDamage: 0.055,
    maxLevel: 1000
  },
  {
    id: 'valkyrie',
    name: 'Валькирия',
    role: 'Грозовой авангард',
    spriteKey: 'hero_valkyrie',
    unlockedByDefault: false,
    unlockBp: 160,
    baseRarity: 3,
    minLevel: 15,
    auraColor: '#eab308',
    bulletColor: '#fde047',
    skillCooldown: 2.0,
    skillType: 'chain_lightning',
    fireRateAura: 0.10,
    skill: 'Цепная молния по 5 врагам (×3.8) + +10% скорострельности отряда',
    baseDamageBonus: 0.38,
    perLevelDamage: 0.06,
    maxLevel: 1000
  },
  {
    id: 'omega_zero',
    name: 'Омега-Зеро',
    role: 'Орбитальный жнец',
    spriteKey: 'hero_omega_zero',
    unlockedByDefault: false,
    unlockBp: 280,
    baseRarity: 4,
    minLevel: 25,
    auraColor: '#f43f5e',
    bulletColor: '#fb7185',
    skillCooldown: 2.4,
    skillType: 'orbital_beam',
    skill: 'Орбитальный луч аннигиляции через весь мост (×8.0 по боссам)',
    baseDamageBonus: 0.60,
    perLevelDamage: 0.085,
    maxLevel: 1000
  },
  {
    id: 'leviathan_prime',
    name: 'Левиафан-Прайм',
    role: 'Повелитель шторма',
    spriteKey: 'hero_leviathan_prime',
    unlockedByDefault: false,
    unlockBp: 380,
    baseRarity: 4,
    minLevel: 35,
    auraColor: '#ec4899',
    bulletColor: '#2dd4bf',
    skillCooldown: 2.5,
    skillType: 'gravity_vortex',
    armorAura: 0.10,
    skill: 'Грави-вихрь (×6.5 AoE) + замедление босса 45% + +10% брони',
    baseDamageBonus: 0.72,
    perLevelDamage: 0.095,
    maxLevel: 1000
  }
];

export const RAID_MAX_ATTEMPTS = 3;
export const RAID_LEAGUES = [
  { id: 0, name: 'Бронза', minDamage: 0, color: '#cd7f32', badge: '🥉' },
  { id: 1, name: 'Серебро', minDamage: 5000, color: '#cbd5e1', badge: '🥈' },
  { id: 2, name: 'Золото', minDamage: 25000, color: '#fbbf24', badge: '🥇' },
  { id: 3, name: 'Платина', minDamage: 120000, color: '#38bdf8', badge: '💎' },
  { id: 4, name: 'Алмаз', minDamage: 600000, color: '#a78bfa', badge: '💠' },
  { id: 5, name: 'Легенда', minDamage: 3000000, color: '#f43f5e', badge: '👑' }
];

const MISSION_TEMPLATES = [
  {
    metric: 'kills',
    icon: '🎯',
    iconKey: 'kills',
    makeTitle: (target) => `Ликвидируй ${target} бойцов Синдиката`,
    baseTarget: 30,
    stepTarget: 25,
    baseCoins: 75,
    stepCoins: 30,
    baseXp: 50,
    stepXp: 25
  },
  {
    metric: 'gates',
    icon: '🚪',
    iconKey: 'gates',
    makeTitle: (target) => `Пройди ${target} тактических ворот`,
    baseTarget: 6,
    stepTarget: 4,
    baseCoins: 65,
    stepCoins: 28,
    baseXp: 40,
    stepXp: 20
  },
  {
    metric: 'bosses',
    icon: '🤖',
    iconKey: 'bosses',
    makeTitle: (target) => `Уничтожь ${target} Титан${target === 1 ? 'а' : 'ов'}`,
    baseTarget: 1,
    stepTarget: 1,
    baseCoins: 110,
    stepCoins: 50,
    baseXp: 75,
    stepXp: 35
  },
  {
    metric: 'containers',
    icon: '📦',
    iconKey: 'containers',
    makeTitle: (target) => `Разбей ${target} контейнеров снабжения`,
    baseTarget: 4,
    stepTarget: 3,
    baseCoins: 70,
    stepCoins: 30,
    baseXp: 45,
    stepXp: 22
  },
  {
    metric: 'wins',
    icon: '🏆',
    iconKey: 'wins',
    makeTitle: (target) => `Заверши победой ${target} ${target === 1 ? 'вылазку' : target < 5 ? 'вылазки' : 'вылазок'}`,
    baseTarget: 2,
    stepTarget: 1,
    baseCoins: 95,
    stepCoins: 42,
    baseXp: 65,
    stepXp: 30
  },
  {
    metric: 'squad',
    icon: '👥',
    iconKey: 'squad',
    makeTitle: (target) => `Собери отряд из ${target}+ бойцов`,
    baseTarget: 14,
    stepTarget: 8,
    baseCoins: 85,
    stepCoins: 38,
    baseXp: 55,
    stepXp: 25
  }
];

function toNonNegInt(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.floor(num);
}

function getUnlockedLevel(save) {
  return Math.max(
    1,
    toNonNegInt(save?.unlockedLevel || save?.bestLevel || save?.level, 1)
  );
}

function formatStageDesc(damageBonus, extraSquad, overdriveBonus) {
  const parts = [];
  const dmgPct = Math.round(damageBonus * 100);
  if (dmgPct > 0) parts.push(`+${dmgPct}% к урону`);
  if (extraSquad > 0) parts.push(`+${extraSquad} бойц.`);
  const odPct = Math.round(overdriveBonus * 100);
  if (odPct > 0) parts.push(`+${odPct}% Перегрузка`);
  return parts.length > 0 ? parts.join(', ') : 'Базовая подготовка';
}

function buildStageDescriptor(stage) {
  const safeStage = Math.max(1, Math.floor(stage));
  const epochIndex = Math.floor((safeStage - 1) / 5) % PROGRESSION_EPOCHS.length;
  const prestige = Math.floor((safeStage - 1) / (PROGRESSION_EPOCHS.length * 5));
  const epochBase = PROGRESSION_EPOCHS[epochIndex];
  const epochLabel = prestige > 0 ? `${epochBase} ★${prestige}` : epochBase;
  const title = `Этап ${safeStage} · ${epochLabel}`;
  const minLevels = (safeStage - 1) * 10;
  const damageBonus = Number(((safeStage - 1) * 0.06).toFixed(2));
  const extraSquad = Math.min(6, Math.floor((safeStage - 1) / 4));
  const overdriveBonus = Number(Math.min(0.5, Math.floor((safeStage - 1) / 2) * 0.03).toFixed(2));

  return {
    id: safeStage,
    stage: safeStage,
    minLevels,
    name: title,
    title,
    epochName: epochLabel,
    desc: formatStageDesc(damageBonus, extraSquad, overdriveBonus),
    damageBonus,
    extraSquad,
    overdriveBonus,
    iconKey: `tier${Math.min(5, Math.floor(epochIndex / 2) + 1)}`
  };
}

function toRoman(num) {
  const n = Math.floor(num);
  if (n < 1 || n > 3999) return String(n);
  const pairs = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of pairs) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayKey() {
  return formatDateKey(new Date());
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateKey(d);
}

function createMissionFromTemplate(template, tier = 0, serial = 1, unlockedLevel = 1) {
  const safeTier = Math.max(0, Math.floor(tier));
  const safeUnlocked = Math.max(1, Math.floor(unlockedLevel));
  const levelScale = Math.pow(1.06, Math.min(safeUnlocked - 1, 60));
  const target = template.baseTarget + safeTier * template.stepTarget;
  const rewardCoins = Math.round((template.baseCoins + safeTier * template.stepCoins) * levelScale);
  const rewardXp = Math.round((template.baseXp + safeTier * template.stepXp) * (1 + Math.min(safeUnlocked - 1, 80) * 0.05));
  return {
    id: `m_${template.metric}_${safeTier}_${serial}`,
    title: template.makeTitle(target),
    icon: template.icon,
    iconKey: template.iconKey || template.metric,
    metric: template.metric,
    target,
    progress: 0,
    rewardCoins,
    rewardXp,
    claimed: false,
    tier: safeTier
  };
}

function generateInitialMissions(save) {
  const initialMetrics = ['kills', 'gates', 'bosses'];
  const unlockedLevel = getUnlockedLevel(save);
  return initialMetrics.map((metric, idx) => {
    const template = MISSION_TEMPLATES.find((t) => t.metric === metric) || MISSION_TEMPLATES[idx];
    const serial = (save._missionSerial = (save._missionSerial || 0) + 1);
    return createMissionFromTemplate(template, 0, serial, unlockedLevel);
  });
}

function normalizeMission(raw, save) {
  if (!raw || typeof raw !== 'object' || !raw.metric) return null;
  const target = Math.max(1, toNonNegInt(raw.target, 1));
  const progress = Math.min(target, toNonNegInt(raw.progress, 0));
  const tier = toNonNegInt(raw.tier, 0);
  const template = MISSION_TEMPLATES.find((t) => t.metric === raw.metric);
  const serial = (save._missionSerial = (save._missionSerial || 0) + 1);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `m_${raw.metric}_${tier}_${serial}`,
    title: typeof raw.title === 'string' && raw.title ? raw.title : template ? template.makeTitle(target) : 'Боевой контракт',
    icon: typeof raw.icon === 'string' && raw.icon ? raw.icon : template ? template.icon : '🎯',
    iconKey: typeof raw.iconKey === 'string' && raw.iconKey ? raw.iconKey : template ? template.iconKey : raw.metric,
    metric: raw.metric,
    target,
    progress,
    rewardCoins: Math.max(10, toNonNegInt(raw.rewardCoins, template ? template.baseCoins : 75)),
    rewardXp: Math.max(10, toNonNegInt(raw.rewardXp, template ? template.baseXp : 45)),
    claimed: Boolean(raw.claimed),
    tier
  };
}

export function ensureMetaFields(save) {
  const target = save && typeof save === 'object' ? save : {};

  target.level = Math.max(1, toNonNegInt(target.level, 1));
  target.coins = toNonNegInt(target.coins, 80);
  target.blueprints =
    target.blueprints === undefined || target.blueprints === null
      ? 5
      : toNonNegInt(target.blueprints, 0);
  target.bestLevel = Math.max(target.level, toNonNegInt(target.bestLevel, 1));
  target.unlockedLevel = Math.max(
    target.bestLevel,
    toNonNegInt(target.unlockedLevel, target.bestLevel)
  );
  target.startSquadLevel = toNonNegInt(target.startSquadLevel, 0);
  target.damageLevel = toNonNegInt(target.damageLevel, 0);
  target.fireRateLevel = toNonNegInt(target.fireRateLevel, 0);
  target.xp = toNonNegInt(target.xp, 0);
  target.critLevel = toNonNegInt(target.critLevel, 0);
  target.armorLevel = toNonNegInt(target.armorLevel, 0);
  target.incomeLevel = toNonNegInt(target.incomeLevel, 0);
  const rawDroneLevel =
    target.droneLevel !== undefined && target.droneLevel !== null
      ? target.droneLevel
      : target.upgrades?.drone;
  target.droneLevel = toNonNegInt(rawDroneLevel, 0);

  const rawStats = target.stats && typeof target.stats === 'object' ? target.stats : {};
  target.stats = {
    totalKills: toNonNegInt(rawStats.totalKills, 0),
    totalBosses: toNonNegInt(rawStats.totalBosses, 0),
    totalGates: toNonNegInt(rawStats.totalGates, 0),
    totalContainers: toNonNegInt(rawStats.totalContainers, 0),
    bestSquad: toNonNegInt(rawStats.bestSquad, 0),
    totalCoinsEarned: toNonNegInt(rawStats.totalCoinsEarned, 0),
    totalBlueprintsEarned: toNonNegInt(rawStats.totalBlueprintsEarned, 0),
    runsPlayed: toNonNegInt(rawStats.runsPlayed, 0),
    wins: toNonNegInt(rawStats.wins, 0),
    playTimeSec: toNonNegInt(rawStats.playTimeSec, 0),
    roundsSinceAd: toNonNegInt(rawStats.roundsSinceAd, 0)
  };

  target._missionSerial = toNonNegInt(target._missionSerial, 0);

  if (!Array.isArray(target.missions) || target.missions.length === 0) {
    target.missions = generateInitialMissions(target);
  } else {
    target.missions = target.missions
      .map((m) => normalizeMission(m, target))
      .filter(Boolean)
      .slice(0, 3);

    const unlockedLevel = getUnlockedLevel(target);
    while (target.missions.length < 3) {
      const usedMetrics = new Set(target.missions.map((m) => m.metric));
      const template =
        MISSION_TEMPLATES.find((t) => !usedMetrics.has(t.metric)) ||
        MISSION_TEMPLATES[target.missions.length % MISSION_TEMPLATES.length];
      const serial = (target._missionSerial = (target._missionSerial || 0) + 1);
      target.missions.push(createMissionFromTemplate(template, 0, serial, unlockedLevel));
    }
  }

  target.chestProgress = Math.min(3, toNonNegInt(target.chestProgress, 0));

  const rawDaily = target.daily && typeof target.daily === 'object' ? target.daily : {};
  target.daily = {
    streak: Math.min(7, toNonNegInt(rawDaily.streak, 0)),
    lastClaimDate: typeof rawDaily.lastClaimDate === 'string' ? rawDaily.lastClaimDate : null
  };

  const rawPatrolAt = Number(target.lastPatrolClaimAt);
  target.lastPatrolClaimAt =
    Number.isFinite(rawPatrolAt) && rawPatrolAt > 0
      ? Math.floor(rawPatrolAt)
      : Date.now() - 180000;

  target.selectedPerk = RUN_PERKS.some((perk) => perk.id === target.selectedPerk)
    ? target.selectedPerk
    : 'none';

  const rawStars = target.levelStars && typeof target.levelStars === 'object' ? target.levelStars : {};
  const cleanStars = {};
  for (const [lvlKey, starVal] of Object.entries(rawStars)) {
    const lvlNum = toNonNegInt(lvlKey, 0);
    const stars = Math.min(3, toNonNegInt(starVal, 0));
    if (lvlNum >= 1 && stars >= 1) {
      cleanStars[String(lvlNum)] = stars;
    }
  }
  target.levelStars = cleanStars;

  // База (Аванпост): 6 зданий без таймеров, до 1000 уровня
  const rawOutpost = target.outpost && typeof target.outpost === 'object' ? target.outpost : {};
  target.outpost = {
    hq: Math.min(1000, Math.max(1, toNonNegInt(rawOutpost.hq, 1))),
    barracks: Math.min(1000, toNonNegInt(rawOutpost.barracks, 0)),
    factory: Math.min(1000, toNonNegInt(rawOutpost.factory, 0)),
    hangar: Math.min(1000, toNonNegInt(rawOutpost.hangar, 0)),
    reactor: Math.min(1000, toNonNegInt(rawOutpost.reactor, 0)),
    depot: Math.min(1000, toNonNegInt(rawOutpost.depot, 0))
  };

  // Герои отряда
  const rawHeroes = target.heroes && typeof target.heroes === 'object' ? target.heroes : {};
  const cleanHeroes = {};
  let unlockedHeroCount = 0;
  for (const def of HERO_DEFS) {
    const entry = rawHeroes[def.id] && typeof rawHeroes[def.id] === 'object' ? rawHeroes[def.id] : {};
    const unlocked = def.unlockedByDefault ? true : Boolean(entry.unlocked);
    const baseRarity = Math.min(HERO_RARITIES.length - 1, toNonNegInt(def.baseRarity, 0));
    const level = unlocked
      ? Math.min(def.maxLevel, Math.max(1, toNonNegInt(entry.level, 1)))
      : 0;
    const rarity = unlocked
      ? Math.min(HERO_RARITIES.length - 1, Math.max(baseRarity, toNonNegInt(entry.rarity, baseRarity)))
      : baseRarity;
    if (unlocked) unlockedHeroCount += 1;
    cleanHeroes[def.id] = { unlocked, level, rarity };
  }
  target.heroes = cleanHeroes;

  const candidateHero = typeof target.activeHero === 'string' ? target.activeHero : 'vector';
  target.activeHero =
    target.heroes[candidateHero] && target.heroes[candidateHero].unlocked
      ? candidateHero
      : 'vector';

  // Микс-отряд героев (1..3 слота)
  const unlockedSlots =
    target.bestLevel >= 6 || unlockedHeroCount >= 3
      ? 3
      : target.bestLevel >= 2 || unlockedHeroCount >= 2
        ? 2
        : 1;
  const rawSquad = Array.isArray(target.heroSquad) ? target.heroSquad : [target.activeHero];
  const cleanSquad = [];
  for (const hid of rawSquad) {
    if (
      typeof hid === 'string' &&
      target.heroes[hid]?.unlocked &&
      !cleanSquad.includes(hid) &&
      cleanSquad.length < unlockedSlots
    ) {
      cleanSquad.push(hid);
    }
  }
  if (cleanSquad.length === 0) {
    cleanSquad.push(target.activeHero);
  }
  target.heroSquad = cleanSquad;
  target.activeHero = cleanSquad[0];

  // Ежедневный Рейд на Левиафана
  const todayKey = getTodayKey();
  const rawRaid = target.raid && typeof target.raid === 'object' ? target.raid : {};
  const raidDate = typeof rawRaid.date === 'string' ? rawRaid.date : todayKey;
  const isSameDay = raidDate === todayKey;
  target.raid = {
    date: todayKey,
    attemptsUsed: isSameDay ? Math.min(RAID_MAX_ATTEMPTS, toNonNegInt(rawRaid.attemptsUsed, 0)) : 0,
    bestDamage: toNonNegInt(rawRaid.bestDamage, 0),
    totalDamage: toNonNegInt(rawRaid.totalDamage, 0)
  };

  return target;
}

export function getUpgradeInfo(save, key) {
  const safeSave = ensureMetaFields(save);
  const def = UPGRADE_DEFS.find((item) => item.key === key || (item.id && item.id === key));
  if (!def) {
    throw new Error(`Unknown upgrade key: ${key}`);
  }

  const level = Math.min(def.maxLevel, toNonNegInt(safeSave[def.key], 0));
  const isMax = level >= def.maxLevel;
  let cost = 0;
  if (!isMax) {
    let rawCost;
    if (level <= 25) {
      rawCost = def.baseCost * Math.pow(def.growth, level);
    } else {
      const costAt25 = def.baseCost * Math.pow(def.growth, 25);
      rawCost = costAt25 * Math.pow(1 + (level - 25) * 0.065, 1.85);
    }
    cost =
      !Number.isFinite(rawCost) || rawCost >= Number.MAX_SAFE_INTEGER
        ? Number.MAX_SAFE_INTEGER
        : Math.round(rawCost);
  }
  const valueText = def.formatValue(level);
  const nextText = isMax ? 'МАКС.' : def.formatValue(level + 1);

  return {
    key: def.key,
    name: def.name,
    icon: def.icon,
    iconKey: def.iconKey,
    level,
    maxLevel: def.maxLevel,
    cost,
    valueText,
    nextText,
    isMax
  };
}

export function getProgressionTier(save) {
  const safeSave = ensureMetaFields(save);
  const totalUpgradeLevels =
    safeSave.startSquadLevel +
    safeSave.damageLevel +
    safeSave.fireRateLevel +
    safeSave.critLevel +
    safeSave.armorLevel +
    safeSave.incomeLevel +
    safeSave.droneLevel;

  const stage = Math.floor(totalUpgradeLevels / 10) + 1;
  const tierIndex = stage - 1;
  const current = buildStageDescriptor(stage);
  const next = buildStageDescriptor(stage + 1);
  const progressPct = Math.min(
    100,
    Math.max(
      0,
      Math.round(((totalUpgradeLevels - current.minLevels) / 10) * 100)
    )
  );
  const levelsToNext = Math.max(0, next.minLevels - totalUpgradeLevels);

  return {
    tierIndex,
    stage,
    current,
    next,
    totalUpgradeLevels,
    progressPct,
    levelsToNext
  };
}

export function getPatrolInfo(save, nowMs = Date.now()) {
  const safeSave = ensureMetaFields(save);
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const depotLevel = safeSave.outpost.depot || 0;
  const maxMinutes = Math.min(1440, 480 + depotLevel * 20);
  const depotMult = 1 + depotLevel * 0.2;
  const elapsedMs = Math.max(0, now - safeSave.lastPatrolClaimAt);
  const elapsedMinutes = Math.min(maxMinutes, elapsedMs / 60000);
  const unlockedLevel = getUnlockedLevel(safeSave);
  const coinsPerMinute = Math.round(
    (5 + unlockedLevel * 2.5 + safeSave.incomeLevel * 2) *
      Math.pow(1.06, Math.min(unlockedLevel - 1, 60)) *
      depotMult
  );
  const rawPending = Math.floor(elapsedMinutes * coinsPerMinute);
  const pendingCoins =
    !Number.isFinite(rawPending) || rawPending >= Number.MAX_SAFE_INTEGER
      ? Number.MAX_SAFE_INTEGER
      : rawPending;
  const fillPct = Math.min(100, Math.round((elapsedMinutes / maxMinutes) * 100));

  return {
    pendingCoins,
    coinsPerMinute,
    elapsedMinutes: Number(elapsedMinutes.toFixed(2)),
    maxMinutes,
    fillPct,
    canClaim: pendingCoins >= 15
  };
}

export function claimPatrolReward(save, nowMs = Date.now()) {
  const safeSave = ensureMetaFields(save);
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const info = getPatrolInfo(safeSave, now);
  if (!info.canClaim) {
    return { claimed: false, coins: 0 };
  }

  safeSave.coins += info.pendingCoins;
  safeSave.stats.totalCoinsEarned += info.pendingCoins;
  safeSave.lastPatrolClaimAt = Math.floor(now);

  return {
    claimed: true,
    coins: info.pendingCoins
  };
}

export function getPerkCost(perk, save) {
  if (!perk || !Number.isFinite(Number(perk.cost)) || perk.cost <= 0) {
    return 0;
  }
  const safeSave = ensureMetaFields(save);
  const unlockedLevel = getUnlockedLevel(safeSave);
  return Math.round(perk.cost * (1 + (unlockedLevel - 1) * 0.15));
}

export function getSelectedPerk(save) {
  const safeSave = ensureMetaFields(save);
  return RUN_PERKS.find((perk) => perk.id === safeSave.selectedPerk) || RUN_PERKS[0];
}

export function getLevelStars(save, levelId) {
  const safeSave = ensureMetaFields(save);
  const safeLevel = Math.max(1, toNonNegInt(levelId, 1));
  return Math.min(3, toNonNegInt(safeSave.levelStars[String(safeLevel)], 0));
}

export function getRankInfo(xp) {
  const safeXp = toNonNegInt(xp, 0);
  const lastBaseIndex = RANKS.length - 1;
  const lastBase = RANKS[lastBaseIndex];

  if (safeXp < lastBase.xpNeeded) {
    let rankIndex = 0;
    for (let i = lastBaseIndex - 1; i >= 0; i -= 1) {
      if (safeXp >= RANKS[i].xpNeeded) {
        rankIndex = i;
        break;
      }
    }
    const current = RANKS[rankIndex];
    const next = RANKS[rankIndex + 1];
    const progress = Math.min(
      1,
      Math.max(0, (safeXp - current.xpNeeded) / Math.max(1, next.xpNeeded - current.xpNeeded))
    );

    return {
      rankIndex,
      title: current.title,
      xp: safeXp,
      nextXp: next.xpNeeded,
      progress: Number(progress.toFixed(4)),
      damageBonus: current.damageBonus,
      bonusText: current.bonusText
    };
  }

  // Бесконечные престиж-звания выше 7000 XP (рост порога ×1.22 за звание, +5% урона)
  let prestigeOffset = 0;
  let currentThreshold = lastBase.xpNeeded;
  let nextThreshold = Math.round(currentThreshold * 1.22);

  while (safeXp >= nextThreshold && nextThreshold < Number.MAX_SAFE_INTEGER) {
    prestigeOffset += 1;
    currentThreshold = nextThreshold;
    const candidate = Math.round(currentThreshold * 1.22);
    if (!Number.isFinite(candidate) || candidate <= currentThreshold) {
      nextThreshold = Number.MAX_SAFE_INTEGER;
      break;
    }
    nextThreshold = candidate;
  }

  const rankIndex = lastBaseIndex + prestigeOffset;
  const title =
    prestigeOffset === 0
      ? lastBase.title
      : `${lastBase.title} ${toRoman(prestigeOffset + 1)}`;
  const damageBonus = Number((lastBase.damageBonus + prestigeOffset * 0.05).toFixed(2));
  const bonusText = `+${Math.round(damageBonus * 100)}% к урону отряда`;
  const hasNext = nextThreshold < Number.MAX_SAFE_INTEGER;
  const progress = hasNext
    ? Math.min(
        1,
        Math.max(0, (safeXp - currentThreshold) / Math.max(1, nextThreshold - currentThreshold))
      )
    : 1;

  return {
    rankIndex,
    title,
    xp: safeXp,
    nextXp: hasNext ? nextThreshold : null,
    progress: Number(progress.toFixed(4)),
    damageBonus,
    bonusText
  };
}

function computeOutpostCoinCost(def, level) {
  if (level >= def.maxLevel) return 0;
  let rawCost;
  if (level <= 20) {
    rawCost = def.baseCoinCost * Math.pow(1.24, level);
  } else {
    const costAt20 = def.baseCoinCost * Math.pow(1.24, 20);
    rawCost = costAt20 * Math.pow((level + 5) / 25, 2.5);
  }
  return !Number.isFinite(rawCost) || rawCost >= Number.MAX_SAFE_INTEGER
    ? Number.MAX_SAFE_INTEGER
    : Math.round(rawCost);
}

function computeOutpostBpCost(def, level) {
  if (level >= def.maxLevel) return 0;
  const nextLevel = level + 1;
  if (nextLevel % 5 !== 0) return 0;
  const tier = Math.floor(nextLevel / 5);
  return Math.max(1, Math.round(def.baseBpCost * (1 + (tier - 1) * 0.85)));
}

export function getOutpostBuildingInfo(save, id) {
  const safeSave = ensureMetaFields(save);
  const def = OUTPOST_BUILDINGS.find((b) => b.id === id);
  if (!def) {
    throw new Error(`Unknown outpost building: ${id}`);
  }
  const level = Math.min(def.maxLevel, toNonNegInt(safeSave.outpost[id], id === 'hq' ? 1 : 0));
  const isMax = level >= def.maxLevel;
  const coinCost = computeOutpostCoinCost(def, level);
  const bpCost = computeOutpostBpCost(def, level);
  const canAfford = !isMax && safeSave.coins >= coinCost && safeSave.blueprints >= bpCost;
  const bonusText = def.formatBonus(level);
  const nextBonusText = isMax ? 'МАКС.' : def.formatBonus(level + 1);

  return {
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    iconKey: def.iconKey,
    pinX: def.pinX,
    pinY: def.pinY,
    desc: def.desc,
    level,
    maxLevel: def.maxLevel,
    isMax,
    coinCost,
    bpCost,
    canAfford,
    bonusText,
    nextBonusText
  };
}

export function upgradeOutpostBuilding(save, id) {
  const safeSave = ensureMetaFields(save);
  const info = getOutpostBuildingInfo(safeSave, id);
  if (info.isMax) {
    return { upgraded: false, reason: 'max_level', building: info };
  }
  if (safeSave.coins < info.coinCost) {
    return { upgraded: false, reason: 'not_enough_coins', building: info };
  }
  if (safeSave.blueprints < info.bpCost) {
    return { upgraded: false, reason: 'not_enough_blueprints', building: info };
  }

  safeSave.coins -= info.coinCost;
  safeSave.blueprints -= info.bpCost;
  safeSave.outpost[id] = info.level + 1;

  return {
    upgraded: true,
    coinCost: info.coinCost,
    bpCost: info.bpCost,
    building: getOutpostBuildingInfo(safeSave, id)
  };
}

function computeHeroDamageMult(def, level, rarity) {
  if (!def || level <= 0) return 1.0;
  const safeRarity = Math.min(HERO_RARITY_MULTS.length - 1, Math.max(0, Math.floor(rarity)));
  const rarityMult = HERO_RARITY_MULTS[safeRarity];
  const bonus = (def.baseDamageBonus + Math.max(0, level - 1) * def.perLevelDamage) * rarityMult;
  return Number((1 + bonus).toFixed(3));
}

function computeHeroUpgradeCoinCost(level) {
  const safeLevel = Math.max(1, Math.floor(level));
  let rawCost;
  if (safeLevel <= 20) {
    rawCost = 130 * Math.pow(1.23, safeLevel - 1);
  } else {
    const costAt20 = 130 * Math.pow(1.23, 19);
    rawCost = costAt20 * Math.pow((safeLevel + 4) / 24, 2.4);
  }
  return !Number.isFinite(rawCost) || rawCost >= Number.MAX_SAFE_INTEGER
    ? Number.MAX_SAFE_INTEGER
    : Math.round(rawCost);
}

export function getHeroInfo(save, heroId) {
  const safeSave = ensureMetaFields(save);
  const def = HERO_DEFS.find((h) => h.id === heroId);
  if (!def) {
    throw new Error(`Unknown hero id: ${heroId}`);
  }
  const baseRarity = Math.min(HERO_RARITIES.length - 1, toNonNegInt(def.baseRarity, 0));
  const minLevel = Math.max(1, toNonNegInt(def.minLevel, 1));
  const levelMet = getUnlockedLevel(safeSave) >= minLevel;
  const state = safeSave.heroes[heroId] || { unlocked: false, level: 0, rarity: baseRarity };
  const unlocked = Boolean(state.unlocked);
  const level = unlocked ? Math.min(def.maxLevel, Math.max(1, toNonNegInt(state.level, 1))) : 0;
  const rarity = unlocked
    ? Math.min(HERO_RARITIES.length - 1, Math.max(baseRarity, toNonNegInt(state.rarity, baseRarity)))
    : baseRarity;
  const isMaxLevel = unlocked && level >= def.maxLevel;
  const isMaxRarity = rarity >= HERO_RARITIES.length - 1;

  const rarityMult = HERO_RARITY_MULTS[rarity];
  const damageMult = unlocked
    ? computeHeroDamageMult(def, level, rarity)
    : computeHeroDamageMult(def, 1, baseRarity);
  const nextDamageMult =
    unlocked && !isMaxLevel ? computeHeroDamageMult(def, level + 1, rarity) : damageMult;

  const upgradeCoinCost = unlocked && !isMaxLevel ? computeHeroUpgradeCoinCost(level) : 0;
  const upgradeBpCost = unlocked ? 0 : def.unlockBp;
  const canUnlock = !unlocked && levelMet && safeSave.blueprints >= def.unlockBp;
  const canUpgrade = unlocked && !isMaxLevel && safeSave.coins >= upgradeCoinCost;

  const evolveRequiredLevel = isMaxRarity ? null : (rarity + 1) * 10;
  const evolveBpCost = isMaxRarity ? 0 : HERO_EVOLVE_BP_COSTS[rarity];
  const canEvolve =
    unlocked &&
    !isMaxRarity &&
    level >= evolveRequiredLevel &&
    safeSave.blueprints >= evolveBpCost;

  const squadSlotIndex = safeSave.heroSquad.indexOf(def.id);

  return {
    id: def.id,
    name: def.name,
    role: def.role,
    spriteKey: def.spriteKey,
    skill: def.skill,
    baseRarity,
    minLevel,
    levelMet,
    auraColor: def.auraColor || '#38bdf8',
    bulletColor: def.bulletColor || '#38bdf8',
    skillCooldown: def.skillCooldown || 2.5,
    skillType: def.skillType || 'twin_plasma',
    fireRateAura: def.fireRateAura || 0,
    armorAura: def.armorAura || 0,
    unlocked,
    isActive: safeSave.activeHero === def.id,
    inSquad: squadSlotIndex !== -1,
    squadSlotIndex,
    level,
    maxLevel: def.maxLevel,
    isMaxLevel,
    rarity,
    rarityName: HERO_RARITIES[rarity],
    rarityColor: HERO_RARITY_COLORS[rarity],
    nextRarityName: isMaxRarity ? null : HERO_RARITIES[rarity + 1],
    rarityMult,
    damageMult,
    nextDamageMult,
    unlockBp: def.unlockBp,
    upgradeCoinCost,
    upgradeBpCost,
    canUnlock,
    canUpgrade,
    evolveRequiredLevel,
    evolveBpCost,
    canEvolve,
    isMaxRarity
  };
}

export function unlockOrUpgradeHero(save, heroId) {
  const safeSave = ensureMetaFields(save);
  const def = HERO_DEFS.find((h) => h.id === heroId);
  const info = getHeroInfo(safeSave, heroId);

  if (!info.unlocked) {
    if (!info.levelMet) {
      return {
        ok: false,
        action: 'unlock',
        reason: 'level_too_low',
        minLevel: info.minLevel,
        hero: info
      };
    }
    if (safeSave.blueprints < info.unlockBp) {
      return { ok: false, action: 'unlock', reason: 'not_enough_blueprints', hero: info };
    }
    const baseRarity = Math.min(HERO_RARITIES.length - 1, toNonNegInt(def?.baseRarity, 0));
    safeSave.blueprints -= info.unlockBp;
    safeSave.heroes[heroId] = { unlocked: true, level: 1, rarity: baseRarity };
    return {
      ok: true,
      action: 'unlocked',
      bpCost: info.unlockBp,
      coinCost: 0,
      hero: getHeroInfo(safeSave, heroId)
    };
  }

  if (info.isMaxLevel) {
    return { ok: false, action: 'upgrade', reason: 'max_level', hero: info };
  }
  if (safeSave.coins < info.upgradeCoinCost) {
    return { ok: false, action: 'upgrade', reason: 'not_enough_coins', hero: info };
  }

  safeSave.coins -= info.upgradeCoinCost;
  safeSave.heroes[heroId].level = info.level + 1;
  return {
    ok: true,
    action: 'upgraded',
    coinCost: info.upgradeCoinCost,
    bpCost: 0,
    hero: getHeroInfo(safeSave, heroId)
  };
}

export function unlockHero(save, heroId) {
  return unlockOrUpgradeHero(save, heroId);
}

export function evolveHeroRarity(save, heroId) {
  const safeSave = ensureMetaFields(save);
  const info = getHeroInfo(safeSave, heroId);

  if (!info.unlocked) {
    return { evolved: false, reason: 'locked', hero: info };
  }
  if (info.isMaxRarity) {
    return { evolved: false, reason: 'max_rarity', hero: info };
  }
  if (info.level < info.evolveRequiredLevel) {
    return { evolved: false, reason: 'level_too_low', hero: info };
  }
  if (safeSave.blueprints < info.evolveBpCost) {
    return { evolved: false, reason: 'not_enough_blueprints', hero: info };
  }

  safeSave.blueprints -= info.evolveBpCost;
  safeSave.heroes[heroId].rarity = info.rarity + 1;

  return {
    evolved: true,
    bpCost: info.evolveBpCost,
    hero: getHeroInfo(safeSave, heroId)
  };
}

export function getUnlockedHeroSlots(save) {
  const safeSave = ensureMetaFields(save);
  let unlockedCount = 0;
  for (const def of HERO_DEFS) {
    if (safeSave.heroes[def.id]?.unlocked) unlockedCount += 1;
  }
  if (safeSave.bestLevel >= 6 || unlockedCount >= 3) return 3;
  if (safeSave.bestLevel >= 2 || unlockedCount >= 2) return 2;
  return 1;
}

export function getSquadMixInfo(save) {
  const safeSave = ensureMetaFields(save);
  const unlockedSlots = getUnlockedHeroSlots(safeSave);
  const squadIds = safeSave.heroSquad.slice(0, unlockedSlots);
  const heroes = squadIds.map((id) => getHeroInfo(safeSave, id));

  const hasLegendary = heroes.some((h) => h.baseRarity >= 3);
  const hasMythic = heroes.some((h) => h.baseRarity >= 4);

  let baseSynergy = 0;
  let baseLabel = 'Соло-лидер';
  if (squadIds.length === 2) {
    baseSynergy = 0.12;
    baseLabel = 'Синергия дуэта (+12%)';
  } else if (squadIds.length >= 3) {
    baseSynergy = 0.25;
    baseLabel = 'Тройной микс (+25%)';
  }

  const rarityExtra = hasMythic ? 0.15 : hasLegendary ? 0.1 : 0;
  const synergyBonus = Number((baseSynergy + rarityExtra).toFixed(3));
  const synergyLabel = hasMythic
    ? `${baseLabel} · Мифик (+15%)`
    : hasLegendary
      ? `${baseLabel} · Легенда (+10%)`
      : baseLabel;

  return {
    squadIds,
    unlockedSlots,
    maxSlots: 3,
    heroes,
    synergyBonus,
    synergyLabel,
    hasLegendary,
    hasMythic
  };
}

export function toggleHeroInSquad(save, heroId) {
  const safeSave = ensureMetaFields(save);
  const def = HERO_DEFS.find((h) => h.id === heroId);
  if (!def) {
    return { changed: false, reason: 'unknown_hero', squad: getSquadMixInfo(safeSave) };
  }
  if (!safeSave.heroes[heroId]?.unlocked) {
    return { changed: false, reason: 'locked', squad: getSquadMixInfo(safeSave) };
  }

  const existingIdx = safeSave.heroSquad.indexOf(heroId);
  if (existingIdx !== -1) {
    if (safeSave.heroSquad.length <= 1) {
      return { changed: false, reason: 'last_hero', heroId, squad: getSquadMixInfo(safeSave) };
    }
    safeSave.heroSquad.splice(existingIdx, 1);
    safeSave.activeHero = safeSave.heroSquad[0];
    return { changed: true, action: 'removed', heroId, squad: getSquadMixInfo(safeSave) };
  }

  const unlockedSlots = getUnlockedHeroSlots(safeSave);
  if (safeSave.heroSquad.length < unlockedSlots) {
    safeSave.heroSquad.push(heroId);
    safeSave.activeHero = safeSave.heroSquad[0];
    return { changed: true, action: 'added', heroId, squad: getSquadMixInfo(safeSave) };
  }

  const replacedId = safeSave.heroSquad[unlockedSlots - 1];
  safeSave.heroSquad[unlockedSlots - 1] = heroId;
  safeSave.activeHero = safeSave.heroSquad[0];
  return {
    changed: true,
    action: 'replaced',
    heroId,
    replacedId,
    squad: getSquadMixInfo(safeSave)
  };
}

export function selectActiveHero(save, heroId) {
  const safeSave = ensureMetaFields(save);
  const def = HERO_DEFS.find((h) => h.id === heroId);
  if (!def) {
    return { selected: false, reason: 'unknown_hero', activeHero: safeSave.activeHero };
  }
  if (!safeSave.heroes[heroId]?.unlocked) {
    return { selected: false, reason: 'locked', activeHero: safeSave.activeHero };
  }

  const existingIdx = safeSave.heroSquad.indexOf(heroId);
  const unlockedSlots = getUnlockedHeroSlots(safeSave);
  if (existingIdx !== -1) {
    safeSave.heroSquad.splice(existingIdx, 1);
    safeSave.heroSquad.unshift(heroId);
  } else if (safeSave.heroSquad.length < unlockedSlots) {
    safeSave.heroSquad.unshift(heroId);
  } else {
    safeSave.heroSquad[0] = heroId;
  }
  safeSave.activeHero = heroId;

  return {
    selected: true,
    activeHero: heroId,
    hero: getHeroInfo(safeSave, heroId),
    squad: getSquadMixInfo(safeSave)
  };
}

export function selectHero(save, heroId) {
  return selectActiveHero(save, heroId);
}

function getRaidLeagueForDamage(bestDamage) {
  const dmg = toNonNegInt(bestDamage, 0);
  let matched = RAID_LEAGUES[0];
  for (let i = 0; i < RAID_LEAGUES.length; i += 1) {
    if (dmg >= RAID_LEAGUES[i].minDamage) {
      matched = RAID_LEAGUES[i];
    } else {
      break;
    }
  }
  return matched;
}

export function getRaidInfo(save) {
  const safeSave = ensureMetaFields(save);
  const attemptsUsed = safeSave.raid.attemptsUsed;
  const attemptsLeft = Math.max(0, RAID_MAX_ATTEMPTS - attemptsUsed);
  const league = getRaidLeagueForDamage(safeSave.raid.bestDamage);
  const nextLeague =
    league.id + 1 < RAID_LEAGUES.length ? RAID_LEAGUES[league.id + 1] : null;

  return {
    date: safeSave.raid.date,
    attemptsUsed,
    attemptsLeft,
    maxAttempts: RAID_MAX_ATTEMPTS,
    canRaid: attemptsLeft > 0,
    bestDamage: safeSave.raid.bestDamage,
    totalDamage: safeSave.raid.totalDamage,
    league,
    nextLeague
  };
}

export function applyRaidResult(save, totalDamage) {
  const safeSave = ensureMetaFields(save);
  const dmg = toNonNegInt(totalDamage, 0);
  const unlockedLevel = getUnlockedLevel(safeSave);

  const blueprints = 5 + Math.floor(Math.log10(Math.max(100, dmg)) * 4);
  const coins = Math.round(
    (80 + unlockedLevel * 25) *
      Math.pow(1.05, Math.min(unlockedLevel - 1, 60)) *
      (1 + Math.log10(Math.max(100, dmg)) * 0.45)
  );

  const prevBest = safeSave.raid.bestDamage;
  const isNewRecord = dmg > prevBest;
  if (isNewRecord) {
    safeSave.raid.bestDamage = dmg;
  }
  safeSave.raid.totalDamage += dmg;
  safeSave.raid.attemptsUsed = Math.min(RAID_MAX_ATTEMPTS, safeSave.raid.attemptsUsed + 1);

  safeSave.blueprints += blueprints;
  safeSave.stats.totalBlueprintsEarned += blueprints;
  safeSave.coins += coins;
  safeSave.stats.totalCoinsEarned += coins;

  const league = getRaidLeagueForDamage(safeSave.raid.bestDamage);
  const attemptsLeft = Math.max(0, RAID_MAX_ATTEMPTS - safeSave.raid.attemptsUsed);

  return {
    blueprints,
    coins,
    league,
    isNewRecord,
    bestDamage: safeSave.raid.bestDamage,
    attemptsLeft
  };
}

export function getFullPlayerStats(save) {
  const safeSave = ensureMetaFields(save);
  const rank = getRankInfo(safeSave.xp);
  const tier = getProgressionTier(safeSave);
  const rankDamageBonus = rank.damageBonus;
  const tierDamageBonus = tier.current.damageBonus;
  const tierExtraSquad = tier.current.extraSquad;

  // Бонусы Аванпоста (Базы)
  const hqLvl = safeSave.outpost.hq || 1;
  const barracksLvl = safeSave.outpost.barracks || 0;
  const factoryLvl = safeSave.outpost.factory || 0;
  const hangarLvl = safeSave.outpost.hangar || 0;
  const reactorLvl = safeSave.outpost.reactor || 0;
  const depotLvl = safeSave.outpost.depot || 0;

  const hqDamageBonus = Number((hqLvl * 0.05).toFixed(3));
  const barracksExtraSquad = Math.min(6, Math.floor(barracksLvl / 4));
  const barracksPowerBonus = Number((barracksLvl * 0.03).toFixed(3));
  const factoryDamageBonus = Number((factoryLvl * 0.04).toFixed(3));
  const factoryCritMultBonus = Number((factoryLvl * 0.03).toFixed(2));
  const hangarBonus = Number((hangarLvl * 0.14).toFixed(3));
  const reactorBonus = Number((reactorLvl * 0.06).toFixed(3));
  const reactorDurationBonus = Number((reactorLvl * 0.2).toFixed(2));
  const depotIncomeBonus = Number((depotLvl * 0.2).toFixed(3));
  const outpostDamageMult = 1 + hqDamageBonus + barracksPowerBonus + factoryDamageBonus;

  // Бонусы микс-отряда героев (Лидер 100%, фланги по 55%, + синергия и ауры)
  const mix = getSquadMixInfo(safeSave);
  const heroSquadIds = mix.squadIds;
  const activeHero = heroSquadIds[0] || safeSave.activeHero;
  const heroState = safeSave.heroes[activeHero] || { unlocked: true, level: 1, rarity: 0 };
  const heroLevel = Math.max(1, heroState.level || 1);
  const heroRarity = heroState.rarity || 0;

  let combinedHeroBonus = 0;
  let squadFireRateAura = 0;
  let squadArmorAura = 0;
  const heroSquadDefs = [];

  heroSquadIds.forEach((hid, slotIdx) => {
    const def = HERO_DEFS.find((h) => h.id === hid);
    if (!def) return;
    const baseRarity = Math.min(HERO_RARITIES.length - 1, toNonNegInt(def.baseRarity, 0));
    const st = safeSave.heroes[hid] || { unlocked: true, level: 1, rarity: baseRarity };
    const lvl = Math.max(1, st.level || 1);
    const rar = Math.max(baseRarity, st.rarity || 0);
    const singleMult = computeHeroDamageMult(def, lvl, rar);
    const weight = slotIdx === 0 ? 1.0 : 0.55;
    combinedHeroBonus += (singleMult - 1) * weight;
    if (def.fireRateAura) squadFireRateAura += def.fireRateAura;
    if (def.armorAura) squadArmorAura += def.armorAura;

    heroSquadDefs.push({
      id: def.id,
      name: def.name,
      spriteKey: def.spriteKey,
      rarity: rar,
      auraColor: def.auraColor || '#38bdf8',
      bulletColor: def.bulletColor || '#38bdf8',
      skillType: def.skillType || 'twin_plasma',
      skillCooldown: def.skillCooldown || 2.5,
      dmgScale: Number((singleMult * weight).toFixed(3))
    });
  });

  const mixSynergyBonus = mix.synergyBonus;
  const heroDamageMult = Number((1 + combinedHeroBonus + mixSynergyBonus).toFixed(3));

  const overdriveChargeBonus = Number((tier.current.overdriveBonus + reactorBonus).toFixed(3));

  const startSquad = 3 + Math.min(safeSave.startSquadLevel, 18) + tierExtraSquad + barracksExtraSquad;
  const eliteSquadBonus = 1 + Math.max(0, safeSave.startSquadLevel - 18) * 0.04;
  const baseDamageMult = computeDamageCurve(safeSave.damageLevel);
  const baseFireRateMult = 1 + Math.min(safeSave.fireRateLevel, 20) * 0.06;
  const fireRateMult = Number((baseFireRateMult * (1 + squadFireRateAura)).toFixed(3));
  const fireRatePowerBonus = 1 + Math.max(0, safeSave.fireRateLevel - 20) * 0.05;
  const metaFactor =
    1 +
    rankDamageBonus +
    tierDamageBonus +
    (outpostDamageMult - 1) +
    (eliteSquadBonus - 1) +
    (fireRatePowerBonus - 1);
  const rawDamageMult = baseDamageMult * metaFactor * heroDamageMult;
  const damageMult = Number.isFinite(rawDamageMult)
    ? Number(Math.min(1e15, rawDamageMult).toFixed(3))
    : 1e15;
  const critChance = Number(Math.min(0.6, safeSave.critLevel * 0.028).toFixed(3));
  const critMultiplier = Number((2.0 + safeSave.critLevel * 0.06 + factoryCritMultBonus).toFixed(2));
  const armorChance = Number(
    Math.min(0.75, Math.min(0.5, safeSave.armorLevel * 0.025) + squadArmorAura).toFixed(3)
  );
  const coinMult = Number((1 + safeSave.incomeLevel * 0.12).toFixed(3));

  // Тактический БПЛА (обратная совместимость с сохранениями v2)
  const droneLvl = Math.max(
    0,
    Math.floor(Number(safeSave.droneLevel ?? safeSave.upgrades?.drone) || 0)
  );
  const droneCount = droneLvl <= 0 ? 0 : droneLvl < 5 ? 1 : droneLvl < 12 ? 2 : 3;
  const droneDamageMult = Number((1 + droneLvl * 0.14).toFixed(2));
  const droneShieldCooldown = Math.max(
    5.5,
    Number((15 - Math.min(20, droneLvl) * 0.45).toFixed(1))
  );

  return {
    startSquad,
    damageMult,
    fireRateMult,
    critChance,
    critMultiplier,
    armorChance,
    coinMult,
    droneLevel: droneLvl,
    droneCount,
    droneDamageMult,
    droneShieldCooldown,
    rankDamageBonus,
    tierDamageBonus,
    tierExtraSquad,
    overdriveChargeBonus,
    tierIndex: tier.tierIndex,
    stage: tier.stage,
    activeHero,
    heroLevel,
    heroRarity,
    heroDamageMult,
    heroSquadIds,
    heroSquadDefs,
    mixSynergyBonus,
    squadFireRateAura: Number(squadFireRateAura.toFixed(3)),
    squadArmorAura: Number(squadArmorAura.toFixed(3)),
    hqDamageBonus,
    barracksExtraSquad,
    barracksPowerBonus,
    factoryDamageBonus,
    hangarBonus,
    reactorBonus,
    reactorDurationBonus,
    depotIncomeBonus
  };
}

export function getPlayerPower(save) {
  const safeSave = ensureMetaFields(save);
  const stats = getFullPlayerStats(safeSave);
  const rank = getRankInfo(safeSave.xp);
  const tier = getProgressionTier(safeSave);

  const critFactor = 1 + stats.critChance * (stats.critMultiplier - 1);
  const armorFortitude = Math.max(0, safeSave.armorLevel - 20) * 0.03;
  const armorFactor = 1 + stats.armorChance * 0.9 + armorFortitude;
  const supportFactor = 1 + stats.hangarBonus * 0.12 + stats.reactorBonus * 0.15;
  const droneFactor =
    stats.droneLevel > 0
      ? 1 + stats.droneCount * 0.06 + (stats.droneDamageMult - 1) * 0.08
      : 1;
  const multiHeroFactor = 1 + Math.max(0, (stats.heroSquadIds?.length || 1) - 1) * 0.06;
  const rawCore =
    (stats.startSquad / 3) *
    stats.damageMult *
    stats.fireRateMult *
    critFactor *
    armorFactor *
    supportFactor *
    droneFactor *
    multiHeroFactor;
  const safeCore = Number.isFinite(rawCore) ? Math.max(1, rawCore) : 1;
  // Плавная калибровка мощности под 10 000-уровневую кривую сложности
  const pivot = 4000;
  const scaledCore =
    safeCore <= pivot
      ? Math.pow(safeCore, 0.585)
      : Math.pow(pivot, 0.585) * Math.pow(safeCore / pivot, 0.455);
  const metaBonus = rank.rankIndex * 18 + tier.tierIndex * 22 + safeSave.incomeLevel * 8;

  const total = 295 * scaledCore + metaBonus;
  if (!Number.isFinite(total) || total >= Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  return Math.max(0, Math.round(total));
}

export function getTotalPower(save) {
  return getPlayerPower(save);
}

export function getPowerScore(save) {
  return getPlayerPower(save);
}

export function getRecommendedPower(levelId) {
  const safeLevel = Math.max(1, toNonNegInt(levelId, 1));
  const rawScale = Number(getLevelDifficultyScale(safeLevel));
  const diffScale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1.0;
  const rawBossMult = Number(getBossHardMultiplier(safeLevel));
  const bossHardMult = Number.isFinite(rawBossMult) && rawBossMult > 0 ? rawBossMult : 1.0;
  const bossFactor = Math.pow(bossHardMult, 0.50);
  const raw = 300 * diffScale * bossFactor;
  if (!Number.isFinite(raw) || raw >= Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
  return Math.max(1, Math.round(raw));
}

const HERO_BULLET_STYLES = {
  vector: { rarity: 0, colorHex: 0x38bdf8, cssColor: '#38bdf8', label: 'Синий' },
  pyro: { rarity: 1, colorHex: 0xf97316, cssColor: '#fb923c', label: 'Оранжевый' },
  sniper: { rarity: 2, colorHex: 0xa855f7, cssColor: '#c084fc', label: 'Призрак' },
  frost: { rarity: 2, colorHex: 0x22d3ee, cssColor: '#67e8f9', label: 'Фрост' },
  titan_mech: { rarity: 3, colorHex: 0xfbbf24, cssColor: '#fde047', label: 'Ярко-жёлтый' },
  valkyrie: { rarity: 3, colorHex: 0xfbbf24, cssColor: '#fde047', label: 'Ярко-жёлтый' },
  omega_zero: { rarity: 4, colorHex: 0xff1e42, cssColor: '#ff1e42', label: 'Ярко-красный' },
  leviathan_prime: { rarity: 4, colorHex: 0xb517ff, cssColor: '#b517ff', label: 'Ярко-фиолетовый' }
};

const RARITY_BULLET_FALLBACK = [
  { colorHex: 0x38bdf8, cssColor: '#38bdf8', label: 'Синий' },
  { colorHex: 0xf97316, cssColor: '#fb923c', label: 'Оранжевый' },
  { colorHex: 0xa855f7, cssColor: '#c084fc', label: 'Эпический' },
  { colorHex: 0xfbbf24, cssColor: '#fde047', label: 'Ярко-жёлтый' },
  { colorHex: 0xff1e42, cssColor: '#ff1e42', label: 'Ярко-красный' }
];

export function getAdaptiveChallengeProfile(save, levelId) {
  const safeSave = ensureMetaFields(save);
  const safeLevel = Math.max(1, toNonNegInt(levelId ?? safeSave.level, 1));
  const playerPower = getPlayerPower(safeSave);
  const recPower = Math.max(1, getRecommendedPower(safeLevel));
  const rawRatio = playerPower / recPower;
  const ratio = Number.isFinite(rawRatio) ? rawRatio : 1;

  // 1. Real-DPS Proxy vs Level Baseline DPS
  const stats = getFullPlayerStats(safeSave);
  const actualDpsProxy =
    stats.damageMult *
    stats.fireRateMult *
    Math.max(1, stats.startSquad) *
    (1 + (stats.critChance || 0) * 0.8) *
    (1 + (stats.droneCount || 0) * 0.12);
  const levelDiffScale = Math.max(0.1, Number(getLevelDifficultyScale(safeLevel)) || 1);
  // Calibrated to match getPlayerPower's nonlinear core curve (rawCore^0.585) so a normal on-power
  // player yields dpsRatio ~ 1.0 across levels while true over-DPS squads spike cleanly > 1.6.
  const baselineDps = Math.max(4, 3.4 * Math.pow(levelDiffScale, 1.5));
  const rawDpsRatio = actualDpsProxy / baselineDps;
  const dpsRatio = Number.isFinite(rawDpsRatio) ? rawDpsRatio : 1;

  // 2. Legendary / Mythic Hero Presence + Hero-Coded Bullet Palette
  const equippedIds =
    Array.isArray(safeSave.heroSquad) && safeSave.heroSquad.length > 0
      ? safeSave.heroSquad
      : [safeSave.activeHero || 'vector'];

  let legendaryCount = 0;
  let mythicCount = 0;
  const heroBulletPalette = [];
  let primaryBulletHex = 0x38bdf8;
  let primaryBulletCss = '#38bdf8';
  let highestRarity = -1;

  for (const heroId of equippedIds) {
    const def = HERO_DEFS.find((h) => h.id === heroId);
    const baseRarity = def
      ? Math.min(HERO_RARITIES.length - 1, toNonNegInt(def.baseRarity, 0))
      : 0;
    if (baseRarity === 3) legendaryCount += 1;
    if (baseRarity === 4) mythicCount += 1;

    const style = HERO_BULLET_STYLES[heroId] || {
      rarity: baseRarity,
      ...(RARITY_BULLET_FALLBACK[baseRarity] || RARITY_BULLET_FALLBACK[0])
    };

    const entry = {
      heroId,
      rarity: style.rarity,
      colorHex: style.colorHex,
      cssColor: style.cssColor,
      label: style.label
    };
    heroBulletPalette.push(entry);

    if (entry.rarity > highestRarity) {
      highestRarity = entry.rarity;
      primaryBulletHex = entry.colorHex;
      primaryBulletCss = entry.cssColor;
    }
  }

  // 3. True Two-Sided Real-DPS Adaptive Scaling
  let mode = 'normal';
  let hpMult = 1.0;
  let bossHpMult = 1.0;
  let hordeCountMult = 1.0;
  let enemySpeedMult = 1.0;

  if (ratio > 1.15 || dpsRatio > 1.8 || legendaryCount > 0 || mythicCount > 0) {
    // Mode C — Overpower / Legendary / Mythic Resistance
    mode = 'overpower';
    const excessPower = Math.max(1, ratio / 1.14);
    const excessDps = Math.max(1, dpsRatio / 1.65);
    const surge = Math.max(excessPower, Math.pow(excessDps, 0.58));
    const heroFactor = 1 + legendaryCount * 0.20 + mythicCount * 0.42;

    hpMult = Math.min(4.8, Math.max(1.15, Math.pow(surge, 0.52) * heroFactor));
    bossHpMult = Math.min(
      8.5,
      Math.max(
        1.25,
        Math.pow(surge, 0.62) * (1 + legendaryCount * 0.28 + mythicCount * 0.58)
      )
    );
    hordeCountMult = Math.min(
      2.35,
      Math.max(
        1.20,
        1.15 +
          Math.log2(Math.max(1.1, surge)) * 0.34 +
          legendaryCount * 0.14 +
          mythicCount * 0.24
      )
    );
    enemySpeedMult = Math.min(
      1.07,
      1.0 + Math.min(0.07, Math.log2(Math.max(1, surge)) * 0.02)
    );
  } else if (ratio < 0.96 && legendaryCount === 0 && mythicCount === 0) {
    // Mode A — Underleveled Assist
    mode = 'assist';
    hpMult = Math.max(0.62, Math.min(0.95, 0.56 + ratio * 0.40));
    bossHpMult = Math.max(0.60, Math.min(0.94, 0.52 + ratio * 0.42));
    hordeCountMult = Math.max(0.80, Math.min(0.96, 0.76 + ratio * 0.20));
    enemySpeedMult = 0.93;
  } else {
    // Mode B — Normal
    mode = 'normal';
    hpMult = 1.0;
    bossHpMult = 1.0;
    hordeCountMult = 1.0;
    enemySpeedMult = 1.0;
  }

  // 4. Helicopter Visual Tier
  const heliTier =
    mythicCount > 0 || safeLevel >= 50
      ? 2
      : legendaryCount > 0 || safeLevel >= 20
        ? 1
        : 0;

  return {
    levelId: safeLevel,
    playerPower,
    recPower,
    recommendedPower: recPower,
    ratio: Number(ratio.toFixed(3)),
    dpsRatio: Number(dpsRatio.toFixed(3)),
    mode,
    hpMult: Number(hpMult.toFixed(3)),
    bossHpMult: Number(bossHpMult.toFixed(3)),
    hordeCountMult: Number(hordeCountMult.toFixed(3)),
    enemySpeedMult: Number(enemySpeedMult.toFixed(3)),
    legendaryCount,
    mythicCount,
    heroBulletPalette,
    primaryBulletHex,
    primaryBulletCss,
    heliTier
  };
}

export function computeLiveWaveDirective(params = {}) {
  const {
    squadCount = 5,
    elapsedSec = 0,
    realDps = 20,
    hasHeli = false,
    droneCount = 0,
    baseCount = 30,
    baseHp = 5,
    challengeProfile = null,
    levelId = 1,
    progress = 0,
    isMiniBossHorde = false
  } = params || {};

  const cp = challengeProfile || { mode: 'normal', hpMult: 1, hordeCountMult: 1 };
  const safeSquad = Math.max(1, Number(squadCount) || 1);
  const safeDps = Math.max(6, Number(realDps) || 6);
  const safeElapsed = Math.max(0, Number(elapsedSec) || 0);
  const hasExplicitProgress = params != null && params.progress !== undefined && params.progress !== null;
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  const safeBaseCount = Math.max(1, Number(baseCount) || 30);
  const safeBaseHp = Math.max(1, Number(baseHp) || 5);
  const safeDrones = Math.max(0, Number(droneCount) || 0);
  const safeLevelId = Math.max(1, Number(levelId) || 1);
  const hordeMult = Math.max(0.75, Math.min(2.4, Number(cp.hordeCountMult) || 1));
  const mode = cp.mode || 'normal';

  let intensity = 'active';
  let count = 20;
  let killTimeTarget = 1.58;
  let spreadX = 3.0;

  if (safeElapsed < 9 || (hasExplicitProgress && safeProgress < 0.16)) {
    // Фаза 1 — Старт / Разгон
    intensity = 'ramp';
    const maxBySquad = Math.max(6, Math.min(26, Math.round(safeSquad * 1.6 + 5)));
    count = Math.max(
      6,
      Math.min(maxBySquad, Math.round(safeBaseCount * 0.48 * Math.min(1.15, hordeMult)))
    );
    killTimeTarget = mode === 'assist' ? 0.55 : mode === 'overpower' ? 0.78 : 0.66;
    spreadX = 2.2;
  } else if (safeSquad <= 5) {
    // Фаза 2 — Камбэк
    intensity = 'comeback';
    count = Math.max(5, Math.min(14, Math.round(safeSquad * 2.2 + 3)));
    killTimeTarget = mode === 'assist' ? 0.62 : 0.78;
    spreadX = 1.9;
  } else if (
    safeElapsed >= 12 &&
    (safeSquad >= 24 || (safeSquad >= 16 && (hasHeli || safeDrones >= 1)))
  ) {
    // Фаза 3 — Красный Океан
    intensity = 'red_ocean';
    const airBoost = (hasHeli ? 1.24 : 1.0) * (1 + Math.min(4, safeDrones) * 0.08);
    const rawCount = Math.round(
      Math.max(safeBaseCount, 48) * hordeMult * airBoost * (0.95 + Math.min(0.45, safeSquad / 110))
    );
    count = Math.max(60, Math.min(160, rawCount));
    killTimeTarget = mode === 'assist' ? 1.85 : mode === 'overpower' ? 2.32 : 2.02;
    spreadX = 3.4;
  } else {
    // Фаза 4 — Активный бой
    intensity = 'active';
    count = Math.max(
      16,
      Math.min(85, Math.round(safeBaseCount * hordeMult * (0.85 + Math.min(0.35, safeSquad / 60))))
    );
    killTimeTarget = mode === 'assist' ? 1.60 : mode === 'overpower' ? 2.05 : 1.78;
    spreadX = 3.0;
  }

  if (isMiniBossHorde) {
    count = Math.min(count, 95);
    killTimeTarget *= 0.68;
  }

  const lateScale =
    intensity === 'ramp' || intensity === 'comeback'
      ? 1.0
      : 1 + Math.min(0.24, Math.log10(Math.max(1, safeLevelId)) * 0.06);
  killTimeTarget *= lateScale;

  const targetWaveEhp = safeDps * killTimeTarget;
  const floorEhp = Math.max(1, safeBaseCount * safeBaseHp * (mode === 'assist' ? 0.75 : 0.9));
  const finalEhp =
    intensity === 'ramp' || intensity === 'comeback'
      ? Math.min(targetWaveEhp, safeDps * 0.95)
      : Math.max(targetWaveEhp, Math.min(floorEhp, safeDps * 2.55));

  const hp = Math.max(1, Math.round(finalEhp / Math.max(1, count)));
  const depth = Math.max(7.5, Math.min(16.5, count * 0.13 + 3.5));

  return {
    count,
    hp,
    spreadX,
    depth: Number(depth.toFixed(2)),
    intensity,
    killTimeTarget: Number(killTimeTarget.toFixed(2))
  };
}

export function computeLiveMiniBossHp({
  realDps = 20,
  elapsedSec = 0,
  progress = 0,
  rawBossHp = 200,
  challengeProfile = null,
  squadCount = 5
} = {}) {
  const safeDps = Math.max(8, Number(realDps) || 8);
  const cp = challengeProfile || { mode: 'normal', hpMult: 1 };
  const mode = cp.mode || 'normal';
  const safeElapsed = Math.max(0, Number(elapsedSec) || 0);
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  const safeRawBossHp = Math.max(1, Number(rawBossHp) || 200);
  const safeSquad = Math.max(1, Number(squadCount) || 1);

  const isEarly = safeElapsed < 10 || safeProgress < 0.22 || safeSquad <= 6;
  const minSec = isEarly ? 0.85 : mode === 'assist' ? 1.65 : 1.95;
  const maxSec = isEarly
    ? mode === 'assist'
      ? 1.25
      : mode === 'overpower'
        ? 1.65
        : 1.45
    : mode === 'assist'
      ? 2.6
      : mode === 'overpower'
        ? 3.5
        : 3.0;

  const scaled = Math.max(
    1,
    Math.round(safeRawBossHp * Math.max(0.5, Number(cp.hpMult) || 1) * 1.05)
  );
  const hp = Math.max(
    1,
    Math.round(Math.min(safeDps * maxSec, Math.max(safeDps * minSec, scaled)))
  );
  return hp;
}

export function getNextRecommendedAction(save, levelId) {
  const safeSave = ensureMetaFields(save);
  const targetLevel = Math.max(1, toNonNegInt(levelId || safeSave.level, 1));
  const diff = getLevelDifficultyInfo(targetLevel, safeSave);
  const isUnderpowered = diff.ratio < 0.85;

  // 1. Эволюция ранга героя (самый мощный скачок)
  for (const def of HERO_DEFS) {
    const h = getHeroInfo(safeSave, def.id);
    if (h.canEvolve) {
      return {
        tab: 'heroes',
        label: `Повысить ранг: ${h.name}`,
        urgent: true,
        targetId: h.id
      };
    }
  }

  // 2. Открытие нового героя за Чертежи
  for (const def of HERO_DEFS) {
    const h = getHeroInfo(safeSave, def.id);
    if (h.canUnlock) {
      return {
        tab: 'heroes',
        label: `Открыть героя ${h.name}`,
        urgent: true,
        targetId: h.id
      };
    }
  }

  // 3. Дешёвое боевое здание Базы (приоритет Штаб -> Казарма -> Завод -> Ангар -> Реактор -> Склад)
  const buildingPriority = ['hq', 'barracks', 'factory', 'hangar', 'reactor', 'depot'];
  const affordableBuildings = buildingPriority
    .map((id) => getOutpostBuildingInfo(safeSave, id))
    .filter((b) => b.canAfford);

  // 4. Дешёвый боевой апгрейд Арсенала
  const combatUpgradeKeys = [
    'damageLevel',
    'startSquadLevel',
    'fireRateLevel',
    'critLevel',
    'armorLevel',
    'droneLevel'
  ];
  const affordableUpgrades = combatUpgradeKeys
    .map((key) => getUpgradeInfo(safeSave, key))
    .filter((u) => !u.isMax && safeSave.coins >= u.cost)
    .sort((a, b) => a.cost - b.cost);

  const activeHeroInfo = getHeroInfo(safeSave, safeSave.activeHero);

  // Сравниваем стоимость самого выгодного улучшения между Базой, Арсеналом и Героем
  const candidates = [];
  if (affordableBuildings.length > 0) {
    const bestBuilding = affordableBuildings.reduce((best, cur) =>
      cur.coinCost < best.coinCost ? cur : best
    );
    candidates.push({
      cost: bestBuilding.coinCost,
      action: {
        tab: 'base',
        label: `Улучшить ${bestBuilding.name}`,
        urgent: isUnderpowered || bestBuilding.id === 'hq',
        targetId: bestBuilding.id
      }
    });
  }
  if (affordableUpgrades.length > 0) {
    const bestUpgrade = affordableUpgrades[0];
    candidates.push({
      cost: bestUpgrade.cost,
      action: {
        tab: 'upgrades',
        label: `Качать ${bestUpgrade.name}`,
        urgent: isUnderpowered,
        targetId: bestUpgrade.key
      }
    });
  }
  if (activeHeroInfo.canUpgrade) {
    candidates.push({
      cost: activeHeroInfo.upgradeCoinCost,
      action: {
        tab: 'heroes',
        label: `Усилить героя ${activeHeroInfo.name}`,
        urgent: isUnderpowered,
        targetId: activeHeroInfo.id
      }
    });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => a.cost - b.cost);
    return candidates[0].action;
  }

  // 5. Если не хватает мощи — отправляем в Рейд на Левиафана за Чертежами и монетами
  const raid = getRaidInfo(safeSave);
  if (isUnderpowered && raid.canRaid) {
    return {
      tab: 'battle',
      label: 'Рейд на Левиафана',
      urgent: true,
      targetId: 'raid'
    };
  }

  // 6. Доступен сбор Патруля
  const patrol = getPatrolInfo(safeSave);
  if (patrol.canClaim) {
    return {
      tab: 'base',
      label: 'Забрать доход Патруля',
      urgent: isUnderpowered,
      targetId: 'depot'
    };
  }

  // 7. Свободные попытки Рейда (после прохождения 1 уровня)
  if (raid.canRaid && safeSave.bestLevel >= 2) {
    return {
      tab: 'battle',
      label: 'Рейд на Левиафана',
      urgent: false,
      targetId: 'raid'
    };
  }

  return {
    tab: 'battle',
    label: `В бой: Сектор ${targetLevel}`,
    urgent: false,
    targetId: 'play'
  };
}

export function getLevelDifficultyInfo(levelId, save) {
  const playerPower = getPlayerPower(save);
  const recommendedPower = getRecommendedPower(levelId);
  const rawRatio = playerPower / Math.max(1, recommendedPower);
  const ratio = Number.isFinite(rawRatio) ? Number(rawRatio.toFixed(3)) : 1;

  if (ratio >= 1.05) {
    return {
      playerPower,
      recommendedPower,
      ratio,
      status: 'easy',
      label: 'Уверенно',
      hint: 'Отряд превосходит оборону сектора — отличный шанс взять 3★.'
    };
  }

  if (ratio >= 0.78) {
    return {
      playerPower,
      recommendedPower,
      ratio,
      status: 'fair',
      label: 'Боевой вызов',
      hint: 'Силы равны — используй тактические ворота и Перегрузку.'
    };
  }

  return {
    playerPower,
    recommendedPower,
    ratio,
    status: 'hard',
    label: 'Нужна прокачка!',
    hint: 'Улучши отряд в Ангаре или возьми тактический перк перед вылазкой.'
  };
}

export function applyRunToMeta(save, runReport = {}) {
  const safeSave = ensureMetaFields(save);

  const victory = Boolean(runReport.victory ?? runReport.won ?? false);
  const kills = toNonNegInt(runReport.kills ?? runReport.enemiesKilled ?? 0, 0);
  const bossesRaw = runReport.bosses ?? runReport.bossesKilled ?? (runReport.bossKilled ? 1 : 0);
  const bosses = toNonNegInt(bossesRaw, 0);
  const gates = toNonNegInt(runReport.gates ?? runReport.gatesPassed ?? 0, 0);
  const containers = toNonNegInt(runReport.containers ?? runReport.containersDestroyed ?? 0, 0);
  const maxSquad = toNonNegInt(runReport.maxSquad ?? runReport.bestSquad ?? runReport.squadCount ?? 0, 0);
  const endSquad = toNonNegInt(runReport.endSquad ?? runReport.finalSquad ?? runReport.squadLeft ?? 0, 0);
  const maxCombo = toNonNegInt(runReport.maxCombo ?? runReport.bestCombo ?? 0, 0);
  const coinsEarned = toNonNegInt(runReport.coinsEarned ?? runReport.coins ?? 0, 0);
  const playTimeSec = toNonNegInt(runReport.playTimeSec ?? runReport.durationSec ?? runReport.timeSec ?? 0, 0);
  const progress = Math.min(1, Math.max(0, Number(runReport.progress) || 0));
  const runLevel = Math.max(1, toNonNegInt(runReport.level ?? safeSave.level, safeSave.level));

  safeSave.stats.runsPlayed += 1;
  if (victory) safeSave.stats.wins += 1;
  safeSave.stats.totalKills += kills;
  safeSave.stats.totalBosses += bosses;
  safeSave.stats.totalGates += gates;
  safeSave.stats.totalContainers += containers;
  if (maxSquad > safeSave.stats.bestSquad) {
    safeSave.stats.bestSquad = maxSquad;
  }
  safeSave.stats.totalCoinsEarned += coinsEarned;
  safeSave.stats.playTimeSec += playTimeSec;

  const baseXp = victory ? 65 + runLevel * 8 : 20 + Math.round(progress * 30);
  const xpGained = baseXp + kills * 2 + bosses * 45 + gates * 4 + containers * 6;

  const oldRank = getRankInfo(safeSave.xp);
  safeSave.xp += xpGained;
  const newRank = getRankInfo(safeSave.xp);
  const rankedUp = newRank.rankIndex > oldRank.rankIndex;

  const star1Met = victory;
  const star2Met = victory && (endSquad >= 12 || maxSquad >= 16);
  const star3Met = victory && endSquad >= 20 && (maxCombo >= 5 || containers >= 2);
  const starBreakdown = [
    { star: 1, label: 'Победа над боссом', met: star1Met },
    { star: 2, label: 'Выжило 12+ бойцов', met: star2Met },
    { star: 3, label: '20+ бойцов и комбо 5+ / 2+ ящика', met: star3Met }
  ];

  let earnedStars = 0;
  let newStarsBonus = 0;
  let starBlueprints = 0;
  if (victory) {
    earnedStars = 1;
    if (star2Met) {
      earnedStars = 2;
    }
    if (star3Met) {
      earnedStars = 3;
    }

    const levelKey = String(runLevel);
    const prevStars = Math.min(3, toNonNegInt(safeSave.levelStars[levelKey], 0));
    if (earnedStars > prevStars) {
      const gainedStars = earnedStars - prevStars;
      const starUnit = Math.round(25 * Math.pow(1.1, Math.min(runLevel - 1, 80)));
      newStarsBonus = gainedStars * starUnit;
      starBlueprints = gainedStars * 2;
      safeSave.levelStars[levelKey] = earnedStars;
      safeSave.coins += newStarsBonus;
      safeSave.stats.totalCoinsEarned += newStarsBonus;
    }
  }

  const bossBlueprints = bosses > 0 ? bosses * (1 + Math.floor(runLevel / 5)) : 0;
  const blueprintsEarned = bossBlueprints + starBlueprints;
  if (blueprintsEarned > 0) {
    safeSave.blueprints += blueprintsEarned;
    safeSave.stats.totalBlueprintsEarned += blueprintsEarned;
  }

  for (const mission of safeSave.missions) {
    if (mission.claimed) continue;
    let nextProgress = mission.progress;
    switch (mission.metric) {
      case 'kills':
        nextProgress += kills;
        break;
      case 'bosses':
        nextProgress += bosses;
        break;
      case 'gates':
        nextProgress += gates;
        break;
      case 'containers':
        nextProgress += containers;
        break;
      case 'wins':
        if (victory) nextProgress += 1;
        break;
      case 'runs':
        nextProgress += 1;
        break;
      case 'coins':
        nextProgress += coinsEarned;
        break;
      case 'squad':
        nextProgress = Math.max(nextProgress, maxSquad);
        break;
      default:
        break;
    }
    mission.progress = Math.min(mission.target, nextProgress);
  }

  if (victory || playTimeSec >= 25 || progress >= 0.45) {
    safeSave.chestProgress = Math.min(3, safeSave.chestProgress + 1);
  }

  return {
    xpGained,
    rankedUp,
    newRank,
    earnedStars,
    starBreakdown,
    newStarsBonus,
    blueprintsEarned,
    bossBlueprints,
    starBlueprints
  };
}

export function claimMission(save, missionId) {
  const safeSave = ensureMetaFields(save);
  const idx = safeSave.missions.findIndex((m) => m.id === missionId);
  if (idx === -1) return null;

  const mission = safeSave.missions[idx];
  if (mission.claimed || mission.progress < mission.target) return null;

  const coins = mission.rewardCoins;
  const xp = mission.rewardXp;

  safeSave.coins += coins;
  safeSave.stats.totalCoinsEarned += coins;

  const oldRank = getRankInfo(safeSave.xp);
  safeSave.xp += xp;
  const newRank = getRankInfo(safeSave.xp);
  const rankedUp = newRank.rankIndex > oldRank.rankIndex;

  const otherMetrics = new Set(
    safeSave.missions.filter((_, i) => i !== idx).map((m) => m.metric)
  );
  const currentTier = toNonNegInt(mission.tier, 0);
  const nextTier = currentTier + 1;

  // Чередуем шаблон или повышаем ступень текущего, не дублируя активные метрики
  const availableTemplates = MISSION_TEMPLATES.filter((t) => !otherMetrics.has(t.metric));
  const pool = availableTemplates.length > 0 ? availableTemplates : MISSION_TEMPLATES;
  const currentTemplateIdx = pool.findIndex((t) => t.metric === mission.metric);
  const nextTemplate =
    currentTemplateIdx >= 0
      ? pool[(currentTemplateIdx + 1) % pool.length]
      : pool[0];

  const serial = (safeSave._missionSerial = (safeSave._missionSerial || 0) + 1);
  const unlockedLevel = getUnlockedLevel(safeSave);
  const nextMission = createMissionFromTemplate(nextTemplate, nextTier, serial, unlockedLevel);
  safeSave.missions[idx] = nextMission;

  return {
    coins,
    xp,
    rankedUp,
    newRank,
    nextMission
  };
}

export function claimSupplyChest(save) {
  const safeSave = ensureMetaFields(save);
  if (safeSave.chestProgress < 3) return null;

  safeSave.chestProgress = 0;

  const stats = getFullPlayerStats(safeSave);
  const unlockedLevel = getUnlockedLevel(safeSave);
  const baseCoins = Math.round(
    (95 + unlockedLevel * 18) * Math.pow(1.06, Math.min(unlockedLevel - 1, 60))
  );
  const coins = Math.round(baseCoins * stats.coinMult);
  const xp = 75 + unlockedLevel * 14;
  const blueprints = 4;

  safeSave.coins += coins;
  safeSave.stats.totalCoinsEarned += coins;
  safeSave.blueprints += blueprints;
  safeSave.stats.totalBlueprintsEarned += blueprints;

  const oldRank = getRankInfo(safeSave.xp);
  safeSave.xp += xp;
  const newRank = getRankInfo(safeSave.xp);
  const rankedUp = newRank.rankIndex > oldRank.rankIndex;

  return {
    coins,
    blueprints,
    xp,
    rankedUp,
    newRank
  };
}

export function canClaimDaily(save) {
  const safeSave = ensureMetaFields(save);
  return safeSave.daily.lastClaimDate !== getTodayKey();
}

export function getDailyRewardAmount(dayNumber, save) {
  let resolvedDay = dayNumber;
  let resolvedSave = save;
  if (dayNumber && typeof dayNumber === 'object') {
    resolvedSave = dayNumber;
    const safeForDay = ensureMetaFields(resolvedSave);
    const streak = safeForDay.daily?.streak || 0;
    resolvedDay = canClaimDaily(safeForDay)
      ? (streak % DAILY_REWARDS.length) + 1
      : Math.max(1, streak);
  }
  const safeSave = ensureMetaFields(resolvedSave);
  const idx = Math.max(0, Math.min(DAILY_REWARDS.length - 1, toNonNegInt(resolvedDay, 1) - 1));
  const unlockedLevel = getUnlockedLevel(safeSave);
  return Math.round(DAILY_REWARDS[idx] * (1 + (unlockedLevel - 1) * 0.12));
}

export function getDailyBlueprintAmount(dayNumber, save) {
  let resolvedDay = dayNumber;
  if (dayNumber && typeof dayNumber === 'object') {
    const safeForDay = ensureMetaFields(dayNumber);
    const streak = safeForDay.daily?.streak || 0;
    resolvedDay = canClaimDaily(safeForDay)
      ? (streak % DAILY_BLUEPRINTS.length) + 1
      : Math.max(1, streak);
  }
  const idx = Math.max(0, Math.min(DAILY_BLUEPRINTS.length - 1, toNonNegInt(resolvedDay, 1) - 1));
  return DAILY_BLUEPRINTS[idx];
}

export function claimDailyBonus(save) {
  const safeSave = ensureMetaFields(save);
  const today = getTodayKey();
  if (safeSave.daily.lastClaimDate === today) return null;

  const yesterday = getYesterdayKey();
  const nextStreak =
    safeSave.daily.lastClaimDate === yesterday
      ? (safeSave.daily.streak % DAILY_REWARDS.length) + 1
      : 1;

  const coins = getDailyRewardAmount(nextStreak, safeSave);
  const blueprints = getDailyBlueprintAmount(nextStreak, safeSave);
  const xp = 40 + nextStreak * 20;

  safeSave.daily.streak = nextStreak;
  safeSave.daily.lastClaimDate = today;

  safeSave.coins += coins;
  safeSave.stats.totalCoinsEarned += coins;
  safeSave.blueprints += blueprints;
  safeSave.stats.totalBlueprintsEarned += blueprints;

  const oldRank = getRankInfo(safeSave.xp);
  safeSave.xp += xp;
  const newRank = getRankInfo(safeSave.xp);
  const rankedUp = newRank.rankIndex > oldRank.rankIndex;

  return {
    day: nextStreak,
    streak: nextStreak,
    coins,
    blueprints,
    xp,
    rankedUp,
    newRank
  };
}

export function getLoreForLevel(levelNumber) {
  const safeLevel = Math.max(1, toNonNegInt(levelNumber, 1));
  let matched = LORE_CHAPTERS[0];
  for (const chapter of LORE_CHAPTERS) {
    if (safeLevel >= chapter.level) {
      matched = chapter;
    } else {
      break;
    }
  }
  return matched;
}
