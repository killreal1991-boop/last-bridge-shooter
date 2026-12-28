import {
  LORE_CHAPTERS,
  UPGRADE_DEFS,
  DAILY_REWARDS,
  RUN_PERKS,
  OUTPOST_BUILDINGS,
  HERO_DEFS,
  HERO_RARITIES,
  HERO_RARITY_COLORS,
  formatBigNumber,
  getPerkCost,
  getDailyRewardAmount,
  getUpgradeInfo,
  getRankInfo,
  getProgressionTier,
  getPatrolInfo,
  getSelectedPerk,
  getLevelStars,
  getLevelDifficultyInfo,
  getPlayerPower,
  canClaimDaily,
  getLoreForLevel,
  getOutpostBuildingInfo,
  getHeroInfo,
  getUnlockedHeroSlots,
  getSquadMixInfo,
  getRaidInfo,
  getNextRecommendedAction
} from './meta.js';
import { getLevelPreviewInfo, getLevelHardTier, getLocationName, MAX_LEVEL } from './levels.js';

const LOCATION_THEME_META = {
  highway: { icon: '🌉', label: 'Океанский мост', accent: '#38bdf8' },
  city: { icon: '🏙', label: 'Разрушенный мегаполис', accent: '#94a3b8' },
  desert: { icon: '🏜', label: 'Пустынный каньон', accent: '#f59e0b' },
  winter: { icon: '❄️', label: 'Арктическая трасса', accent: '#67e8f9' },
  volcano: { icon: '🌋', label: 'Вулканический кряж', accent: '#f97316' },
  cyber: { icon: '⚡', label: 'Кибер-Цитадель', accent: '#22d3ee' },
  jungle: { icon: '🌴', label: 'Тропические джунгли', accent: '#4ade80' },
  industrial: { icon: '🏭', label: 'Стальной завод', accent: '#ea580c' },
  harbor: { icon: '⚓', label: 'Портовый терминал', accent: '#0ea5e9' },
  swamp: { icon: '☣️', label: 'Токсичное болото', accent: '#84cc16' },
  alpine: { icon: '🏔', label: 'Альпийский перевал', accent: '#60a5fa' },
  canyon_red: { icon: '🪐', label: 'Марсианский каньон', accent: '#ef4444' },
  spaceport: { icon: '🚀', label: 'Орбитальный космодром', accent: '#38bdf8' },
  lunar: { icon: '🌑', label: 'Лунная база', accent: '#cbd5e1' },
  ruins: { icon: '🏛', label: 'Древний акведук', accent: '#d97706' },
  glacier: { icon: '🧊', label: 'Кристальный ледник', accent: '#06b6d4' },
  neon_tokyo: { icon: '🌃', label: 'Неоновый мегаполис', accent: '#f43f5e' },
  citadel_omega: { icon: '🏰', label: 'Крепость Омега', accent: '#e11d48' },
  sunset: { icon: '🏜', label: 'Пустынный каньон', accent: '#f59e0b' }
};

const BOSS_TYPE_META = {
  titan: { subtitle: 'Штурмовой титан', accent: '#f87171' },
  ice: { subtitle: 'Крио-колосс', accent: '#38bdf8' },
  mech: { subtitle: 'Огненный мех', accent: '#fb923c' },
  general: { subtitle: 'Командир Синдиката', accent: '#f43f5e' },
  urban_juggernaut: { subtitle: 'Городской джаггернаут', accent: '#94a3b8' },
  sand_scorpion: { subtitle: 'Пустынный скорпион', accent: '#fbbf24' },
  magma_overlord: { subtitle: 'Магмовый владыка', accent: '#f97316' },
  toxic_mutant: { subtitle: 'Токсичный мутант', accent: '#84cc16' },
  orbital_mech: { subtitle: 'Орбитальный мех', accent: '#38bdf8' },
  neon_samurai: { subtitle: 'Неоновый самурай', accent: '#e879f9' }
};

const SHARED_SVG_DEFS = `
  <svg class="ui-svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="coinGrad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="48%" stop-color="#facc15" />
        <stop offset="100%" stop-color="#d97706" />
      </linearGradient>
      <linearGradient id="pwrGrad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#67e8f9" />
        <stop offset="50%" stop-color="#38bdf8" />
        <stop offset="100%" stop-color="#2563eb" />
      </linearGradient>
      <linearGradient id="starGrad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="55%" stop-color="#facc15" />
        <stop offset="100%" stop-color="#ea580c" />
      </linearGradient>
      <linearGradient id="bpGrad" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#a5f3fc" />
        <stop offset="55%" stop-color="#22d3ee" />
        <stop offset="100%" stop-color="#0284c7" />
      </linearGradient>
      <linearGradient id="dailyRimGrad" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fff7cc" />
        <stop offset="32%" stop-color="#fde047" />
        <stop offset="68%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#92400e" />
      </linearGradient>
      <radialGradient id="dailyFaceGrad" cx="38%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="42%" stop-color="#f59e0b" />
        <stop offset="85%" stop-color="#b45309" />
        <stop offset="100%" stop-color="#78350f" />
      </radialGradient>
      <linearGradient id="dailyStarGrad" x1="24" y1="12" x2="24" y2="35" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="45%" stop-color="#fef9c3" />
        <stop offset="100%" stop-color="#facc15" />
      </linearGradient>
      <linearGradient id="dailyRibbonGrad" x1="24" y1="2" x2="24" y2="16" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fb7185" />
        <stop offset="55%" stop-color="#e11d48" />
        <stop offset="100%" stop-color="#881337" />
      </linearGradient>
      <linearGradient id="dailyGlossGrad" x1="24" y1="8" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
    </defs>
  </svg>
`;

const COMMANDER_AVATAR_IMG = `
  <span class="commander-avatar-clip">
    <img class="commander-avatar-img" src="./sprites/avatar_commander.png" alt="Командир" draggable="false" />
  </span>
`;

const DAILY_MEDALLION_SVG = `
  <svg class="rail-3d-icon rail-3d-daily" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M16 11C13 5.5 18 2.5 22 6.5L24 9.5L26 6.5C30 2.5 35 5.5 32 11H16Z" fill="url(#dailyRibbonGrad)" stroke="#7f1d1d" stroke-width="1.4" stroke-linejoin="round" />
    <circle cx="24" cy="26" r="18.5" fill="url(#dailyRimGrad)" stroke="#78350f" stroke-width="1.6" />
    <circle cx="24" cy="26" r="14.6" fill="url(#dailyFaceGrad)" stroke="#fef08a" stroke-opacity="0.65" stroke-width="1.1" />
    <ellipse cx="24" cy="18.5" rx="11.2" ry="6.2" fill="url(#dailyGlossGrad)" />
    <path d="M24 14.2L27.2 20.8L34.5 21.8L29.2 26.9L30.5 34.1L24 30.6L17.5 34.1L18.8 26.9L13.5 21.8L20.8 20.8L24 14.2Z" fill="#78350f" fill-opacity="0.45" transform="translate(0 1.4)" />
    <path d="M24 14.2L27.2 20.8L34.5 21.8L29.2 26.9L30.5 34.1L24 30.6L17.5 34.1L18.8 26.9L13.5 21.8L20.8 20.8L24 14.2Z" fill="url(#dailyStarGrad)" stroke="#b45309" stroke-width="1.15" stroke-linejoin="round" />
    <circle cx="15.5" cy="16.5" r="1.6" fill="#ffffff" fill-opacity="0.88" />
    <circle cx="33.5" cy="33.5" r="1.1" fill="#fef08a" fill-opacity="0.78" />
  </svg>
`;

const ICONS = {
  coin: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="url(#coinGrad)" stroke="#92400e" stroke-width="1.4"/><circle cx="12" cy="12" r="6.6" stroke="#fef9c3" stroke-opacity="0.75" stroke-width="1.2"/><path d="M12 7.5V16.5M9.6 10.1C9.6 9.1 10.6 8.6 12 8.6C13.3 8.6 14.2 9.1 14.2 10.1C14.2 11.7 9.8 11.5 9.8 13.6C9.8 14.7 10.8 15.4 12 15.4C13.3 15.4 14.3 14.8 14.4 13.9" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  blueprint: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.6" fill="url(#bpGrad)" stroke="#0e7490" stroke-width="1.4"/><path d="M7 9h10M7 12.5h6M7 16h10M12 7v10" stroke="#083344" stroke-opacity="0.55" stroke-width="1.3" stroke-linecap="round"/><circle cx="15.5" cy="12.5" r="2" stroke="#ecfeff" stroke-width="1.3"/></svg>`,
  power: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4Z" fill="url(#starGrad)" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
  soundOn: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.2"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9 9 0 0 1 0 13"/></svg>`,
  soundOff: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.18"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
  pause: `<svg class="svg-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/></svg>`,
  play: `<svg class="svg-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8c0-1.1 1.2-1.8 2.2-1.2l11.2 7.2c.9.6.9 1.9 0 2.4L8.7 20.4c-1 .6-2.2-.1-2.2-1.2V4.8Z"/></svg>`,
  bolt: `<svg class="svg-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2L4.5 13.4H11.4L10.3 22L19.5 10.6H12.6L13.5 2Z"/></svg>`,
  skull: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3C7.2 3 4 6.2 4 10.6c0 2.5 1.2 4.5 3 5.7V19a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 19v-2.7c1.8-1.2 3-3.2 3-5.7C20 6.2 16.8 3 12 3Z" fill="currentColor" fill-opacity="0.18"/><circle cx="9.2" cy="11.2" r="1.4" fill="currentColor"/><circle cx="14.8" cy="11.2" r="1.4" fill="currentColor"/><path d="M10 17v3.2M14 17v3.2"/></svg>`,
  starFilled: `<svg class="svg-ico star-svg filled" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4Z" fill="url(#starGrad)" stroke="#b45309" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  starEmpty: `<svg class="svg-ico star-svg empty" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4Z" fill="rgba(148,163,184,0.16)" stroke="rgba(148,163,184,0.45)" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  chevronLeft: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`,
  chevronRight: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`,
  battle: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6"/><path d="M8 16l-4 4"/></svg>`,
  upgrades: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 4v10l-7 4-7-4V7l7-4Z" fill="currentColor" fill-opacity="0.14"/><path d="M12 16V8"/><path d="M8.5 11.5L12 8l3.5 3.5"/></svg>`,
  missions: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>`,
  dossier: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8L4.5 6v5.8c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10V6L12 2.8Z" fill="currentColor" fill-opacity="0.14"/><path d="M9 11h6M9 14.5h4"/></svg>`,
  patrol: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 12l5-5"/><path d="M12 7v5h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  gift: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1" fill="currentColor" fill-opacity="0.2"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8v13"/><path d="M12 8H8.5a2 2 0 1 1 0-4C11 4 12 8 12 8Z"/><path d="M12 8h3.5a2 2 0 1 0 0-4C13 4 12 8 12 8Z"/></svg>`,
  chest: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="2.5" fill="currentColor" fill-opacity="0.18"/><path d="M3 11.5h18"/><rect x="10" y="10" width="4" height="4" rx="0.8" fill="currentColor"/></svg>`,
  squad: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.5-3 2.7-4.8 5.5-4.8s5 1.8 5.5 4.8"/><circle cx="16.8" cy="9.2" r="2.4"/><path d="M16.5 14.5c2 .3 3.7 1.7 4 4.2"/></svg>`,
  damage: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>`,
  fireRate: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4.5 13H11.5L10.5 22L19.5 11H12.5L13 2Z" fill="currentColor" fill-opacity="0.22"/></svg>`,
  crit: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.6 6.2L21 9.5l-4.8 4.2L17.6 20 12 16.6 6.4 20l1.4-6.3L3 9.5l6.4-1.3L12 2Z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  armor: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.8-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5-7.5-9.8V6L12 3Z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  income: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16"/><path d="M12 7.5v9M9.5 10c0-1.1 1-1.7 2.5-1.7s2.3.6 2.3 1.6c0 1.8-4.6 1.5-4.6 3.7 0 1.2 1 1.9 2.4 1.9 1.4 0 2.4-.7 2.5-1.7"/></svg>`,
  standard: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3.5v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6.5L12 3Z"/><path d="M9 12l2 2 4-4"/></svg>`,
  boss: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3C7.2 3 4 6.2 4 10.6c0 2.5 1.2 4.5 3 5.7V19a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 19v-2.7c1.8-1.2 3-3.2 3-5.7C20 6.2 16.8 3 12 3Z"/><circle cx="9.2" cy="11.2" r="1.4" fill="currentColor"/><circle cx="14.8" cy="11.2" r="1.4" fill="currentColor"/></svg>`,
  coins: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="12" r="6" fill="currentColor" fill-opacity="0.18"/><path d="M14.5 6.8a6 6 0 1 1 0 10.4"/></svg>`,
  kills: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><line x1="12" y1="2.5" x2="12" y2="6.5"/><line x1="12" y1="17.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="6.5" y2="12"/><line x1="17.5" y1="12" x2="21.5" y2="12"/></svg>`,
  gates: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"/><path d="M12 4v16"/><path d="M7.5 12h2M14.5 12h2"/></svg>`,
  bosses: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="16" height="13" rx="3" fill="currentColor" fill-opacity="0.16"/><path d="M9 3v3M15 3v3"/><circle cx="9.5" cy="12" r="1.4" fill="currentColor"/><circle cx="14.5" cy="12" r="1.4" fill="currentColor"/><path d="M9 16h6"/></svg>`,
  containers: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" fill="currentColor" fill-opacity="0.16"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>`,
  wins: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" fill-opacity="0.18"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v5M8.5 19h7"/></svg>`,
  weapon: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h14l4 2-2 2h-4l-1.5 4h-3l1-4H3v-4Z" fill="currentColor" fill-opacity="0.22"/></svg>`,
  moto: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="16" r="3"/><circle cx="18" cy="16" r="3"/><path d="M6 16l4-7h4l3 7M10 9l-2-3h3"/></svg>`,
  heli: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M12 6v4"/><path d="M7 10h8a4 4 0 0 1 4 4v1H7l-3-2v-3h3Z" fill="currentColor" fill-opacity="0.2"/><path d="M8 19h10"/></svg>`,
  drone: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="6.5" r="2.5" fill="currentColor" fill-opacity="0.18"/><circle cx="18.5" cy="6.5" r="2.5" fill="currentColor" fill-opacity="0.18"/><circle cx="5.5" cy="17.5" r="2.5" fill="currentColor" fill-opacity="0.18"/><circle cx="18.5" cy="17.5" r="2.5" fill="currentColor" fill-opacity="0.18"/><path d="M7.4 8.4L10 10.6M16.6 8.4L14 10.6M7.4 15.6L10 13.4M16.6 15.6L14 13.4"/><rect x="9.4" y="9.6" width="5.2" height="4.8" rx="1.6" fill="currentColor" fill-opacity="0.28"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>`,
  rank: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l6.5 3.5V13c0 4-2.8 6.8-6.5 8-3.7-1.2-6.5-4-6.5-8V6.5L12 3Z" fill="currentColor" fill-opacity="0.2"/><path d="M12 7.8l1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4L12 7.8Z" fill="currentColor"/></svg>`,
  tier: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l8-5 8 5"/><path d="M4 12l8-5 8 5"/><path d="M4 7l8-5 8 5"/></svg>`,
  lock: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  check: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  base: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11" fill="currentColor" fill-opacity="0.14"/><path d="M9 20v-6h6v6"/><path d="M10 9h4"/></svg>`,
  heroes: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6" fill="currentColor" fill-opacity="0.18"/><path d="M5 20c.8-4 3.5-6.2 7-6.2s6.2 2.2 7 6.2"/><path d="M12 2.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3 1-2Z" fill="currentColor" stroke="none"/></svg>`,
  raid: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8C7.4 2.8 4 6 4 10.4c0 2.4 1.1 4.4 2.8 5.6V19a1.5 1.5 0 0 0 1.5 1.5h7.4a1.5 1.5 0 0 0 1.5-1.5v-3c1.7-1.2 2.8-3.2 2.8-5.6C20 6 16.6 2.8 12 2.8Z" fill="currentColor" fill-opacity="0.2"/><path d="M8.5 10.8l2 1.2-2 1.2M15.5 10.8l-2 1.2 2 1.2"/><path d="M9.5 17h5"/></svg>`,
  clock: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>`,
  arrowUp: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><polyline points="6 11 12 5 18 11"/></svg>`,
  sparkle: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z" fill="currentColor" fill-opacity="0.24"/></svg>`,
  crown: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z" fill="currentColor" fill-opacity="0.22"/></svg>`,
  hq: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18"/><path d="M6 20V8l6-4 6 4v12" fill="currentColor" fill-opacity="0.16"/><path d="M12 4V2M10 12h4M10 16h4"/></svg>`,
  barracks: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16V10l-8-5-8 5v10Z" fill="currentColor" fill-opacity="0.16"/><circle cx="12" cy="13" r="2.2"/><path d="M9 19c.5-1.8 1.6-2.8 3-2.8s2.5 1 3 2.8"/></svg>`,
  factory: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18V9l-5 3V9l-5 3V6H6v14" fill="currentColor" fill-opacity="0.16"/><path d="M14 16h4"/></svg>`,
  hangar: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18v-7a9 9 0 0 0-18 0v7Z" fill="currentColor" fill-opacity="0.16"/><path d="M8 19v-5h8v5"/><path d="M9 11h6"/></svg>`,
  reactor: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity="0.15"/><path d="M13 6L8.5 12.5H12L11 18L15.5 11.5H12L13 6Z" fill="currentColor"/></svg>`,
  depot: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" fill="currentColor" fill-opacity="0.16"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>`
};

const PERK_SHORT_LABELS = {
  none: 'Стандарт',
  squad: '+3 бойца',
  boss_dmg: 'Босс +35%',
  coins: '×1.5 монет'
};

const HERO_VFX_BADGES = {
  rocket_barrage: '🚀 3D-Ракеты',
  chain_lightning: '⚡ 3D-Молния',
  orbital_beam: '☄️ Орбитальный луч',
  gravity_vortex: '🌀 Грави-вихрь'
};

function getIconSvg(key, fallback = 'missions') {
  return ICONS[key] || ICONS[fallback] || ICONS.missions;
}

function renderStarsHtml(count, total = 3) {
  let html = '';
  for (let i = 1; i <= total; i += 1) {
    html += i <= count ? ICONS.starFilled : ICONS.starEmpty;
  }
  return html;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GameUI {
  constructor(rootEl, handlers = {}) {
    this.root = rootEl;
    this.handlers = handlers;
    this.muted = false;
    this.bannerTimer = null;
    this.hintTimer = null;
    this.powerBumpTimer = null;
    this.comboPopTimer = null;
    this.lastPower = 0;
    this.lastCombo = 0;
    this._lastDroneCount = 0;
    this._lastDroneShieldReady = false;
    this.currentMenuLevel = 1;
    this.maxSelectableLevel = 4;
    this.activeTab = 'battle'; // 'battle' | 'base' | 'heroes' | 'upgrades' | 'missions'
    this.missionsSubTab = 'contracts'; // 'contracts' | 'dossier'
    this.selectedBuildingId = null;
    this.lastMenuState = null;
    this._adCleanup = null;

    this._buildDom();
    this._bindEvents();
  }

  _buildDom() {
    this.root.innerHTML = `
      ${SHARED_SVG_DEFS}

      <!-- HUD во время боя -->
      <div class="hud-screen hidden" data-el="hud">
        <div class="hud-top">
          <div class="hud-bar-glass">
            <div class="commander-avatar-frame hud-avatar" data-el="hud-avatar-frame">
              ${COMMANDER_AVATAR_IMG}
              <div class="commander-level-tag" data-el="hud-level">УР. 1</div>
            </div>

            <div class="hud-right-stack">
              <div class="hud-res-row">
                <div class="res-pill res-pill-coins" title="Монеты">
                  <span class="res-icon">${ICONS.coin}</span>
                  <span class="res-value" data-el="hud-coins">0</span>
                </div>

                <div class="res-pill res-pill-power" data-el="hud-power-pill" title="Боевая мощь">
                  <span class="res-icon">${ICONS.power}</span>
                  <span class="res-value" data-el="hud-power">360</span>
                </div>

                <div class="hud-actions">
                  <button type="button" class="icon-btn" data-action="mute" aria-label="Звук">${ICONS.soundOn}</button>
                  <button type="button" class="icon-btn" data-action="pause" aria-label="Пауза">${ICONS.pause}</button>
                </div>
              </div>

              <div class="hud-progress-wrap" data-el="hud-progress-wrap">
                <span class="hud-progress-label">БОСС</span>
                <div class="hud-progress-track">
                  <div class="hud-progress-fill" data-el="hud-progress"></div>
                </div>
                <span class="hud-boss-skull" data-el="hud-boss-skull" aria-hidden="true">${ICONS.skull}</span>
              </div>

              <div class="hud-raid-bar hidden" data-el="hud-raid-bar">
                <span class="hud-raid-timer-pill">
                  <span class="hud-raid-ico">${ICONS.clock}</span>
                  <span class="hud-raid-timer-val" data-el="hud-raid-timer">45.0с</span>
                </span>
                <span class="hud-raid-dmg-pill">
                  <span class="hud-raid-dmg-lbl">УРОН:</span>
                  <span class="hud-raid-dmg-val" data-el="hud-raid-damage">0</span>
                </span>
              </div>
            </div>
          </div>

          <div class="hud-combo-row">
            <div class="hud-combo-badge hidden" data-el="hud-combo">
              <span class="hud-combo-text" data-el="hud-combo-text">×3 КОМБО!</span>
            </div>
          </div>
        </div>

        <div class="hud-bottom">
          <div class="hud-drag-hint hidden" data-el="hud-hint">
            <span class="hint-chev">${ICONS.chevronLeft}</span>
            <span>Води пальцем / мышкой</span>
            <span class="hint-chev">${ICONS.chevronRight}</span>
          </div>
          <div class="hud-bottom-row">
            <div class="hud-loadout-bar">
              <span class="hud-pill hud-pill-squad" data-el="hud-squad">${ICONS.squad}<span data-el="hud-squad-num">3</span></span>
              <span class="hud-pill hud-pill-weapon" data-el="hud-weapon">${ICONS.weapon}<span data-el="hud-weapon-name">Автомат</span></span>
              <span class="hud-pill hud-pill-moto hidden" data-el="hud-moto">${ICONS.moto}<span>МОТО</span></span>
              <span class="hud-pill hud-pill-heli hidden" data-el="hud-heli">${ICONS.heli}<span>ВЕРТОЛЁТ</span></span>
              <span class="hud-pill hud-pill-drone hidden" data-el="hud-drone">
                <span class="hud-drone-ico" aria-hidden="true">🛸</span>
                <span data-el="hud-drone-text">БПЛА ×1</span>
                <span class="hud-drone-shield hidden" data-el="hud-drone-shield" title="Энергощит БПЛА готов">🛡️</span>
              </span>
            </div>

            <button
              type="button"
              class="btn-overdrive"
              data-action="overdrive"
              data-el="hud-overdrive"
              aria-label="Перегрузка"
              style="--od-pct: 0%;"
            >
              <span class="od-fill" data-el="hud-overdrive-fill"></span>
              <span class="od-inner">
                <span class="od-bolt">${ICONS.bolt}</span>
                <span class="od-label" data-el="hud-overdrive-label">ПЕРЕГРУЗКА</span>
                <span class="od-pct" data-el="hud-overdrive-pct">0%</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Стартовое меню (4 вкладки) -->
      <div class="menu-screen hidden" data-el="menu" data-tab="battle">
        <header class="menu-header">
          <div class="menu-topbar">
            <div class="menu-cmd-wrap">
              <div class="commander-avatar-frame commander-avatar-sm" data-el="menu-avatar-frame">
                ${COMMANDER_AVATAR_IMG}
                <div class="commander-level-tag" data-el="menu-avatar-level">УР. 1</div>
              </div>
              <div class="menu-brand-mini">
                <div class="menu-brand-badge">LAST BRIDGE</div>
                <div class="menu-rank-mini" data-el="menu-rank-mini">Сержант</div>
              </div>
            </div>

            <div class="menu-topbar-right">
              <div class="res-pill res-pill-coins" title="Монеты">
                <span class="res-icon">${ICONS.coin}</span>
                <span class="res-value" data-el="menu-coins">0</span>
              </div>
              <div class="res-pill res-pill-blueprints" title="Чертежи">
                <span class="res-icon">${ICONS.blueprint}</span>
                <span class="res-value" data-el="menu-blueprints">0</span>
              </div>
              <div class="res-pill res-pill-power" title="Боевая мощь">
                <span class="res-icon">${ICONS.power}</span>
                <span class="res-value" data-el="menu-power">360</span>
              </div>
              <button type="button" class="icon-btn" data-action="mute" aria-label="Звук">${ICONS.soundOn}</button>
            </div>
          </div>
        </header>

        <!-- Центр экрана: на вкладке «БОЙ» прозрачный центр для 3D-отряда + боковые плавающие кнопки -->
        <main class="menu-body">
          <!-- Боковая плавающая панель на вкладке БОЙ -->
          <div class="battle-side-rails" data-el="battle-side-rails">
            <!-- Левый край: AFK Патруль + РЕЙД на Левиафана -->
            <div class="side-rail-left-stack">
              <button type="button" class="side-rail-btn rail-btn patrol-btn" data-action="claim-patrol" data-el="btn-patrol">
                <span class="side-rail-ico patrol-ico">
                  <img class="rail-3d-icon rail-3d-patrol" src="./sprites/icon_patrol.png" alt="" draggable="false" />
                </span>
                <span class="side-rail-label">ПАТРУЛЬ</span>
                <span class="side-rail-value" data-el="patrol-coins">+0</span>
                <span class="side-rail-bar">
                  <span class="side-rail-bar-fill" data-el="patrol-fill" style="width: 0%"></span>
                </span>
              </button>

              <button type="button" class="side-rail-btn rail-btn raid-rail-btn" data-action="start-raid" data-el="battle-raid-btn">
                <span class="side-rail-ico raid-ico">
                  <img class="rail-3d-icon rail-3d-raid" src="./sprites/icon_raid.png" alt="" draggable="false" />
                </span>
                <span class="side-rail-label">РЕЙД</span>
                <span class="raid-attempts-val" data-el="battle-raid-attempts">3/3</span>
                <span class="raid-league-chip" data-el="battle-raid-league">Бронза</span>
              </button>
            </div>

            <!-- Правый край: 7-Day Bonus + Сундук снабжения -->
            <div class="side-rail-right-stack">
              <button type="button" class="side-rail-btn rail-btn daily-rail-btn" data-action="claim-daily" data-el="battle-daily-btn">
                <span class="side-rail-ico daily-ico">${DAILY_MEDALLION_SVG}</span>
                <span class="side-rail-label" data-el="battle-daily-text">ДЕНЬ 1</span>
              </button>

              <button type="button" class="side-rail-btn rail-btn chest-rail-btn" data-action="goto-missions" data-el="battle-chest-pill">
                <span class="side-rail-ico chest-ico">
                  <img class="rail-3d-icon rail-3d-chest" src="./sprites/icon_chest.png" alt="" draggable="false" />
                </span>
                <span class="side-rail-label" data-el="battle-chest-text">СУНДУК 0/3</span>
                <span class="side-rail-bar">
                  <span class="side-rail-bar-fill chest-fill-bar" data-el="battle-chest-fill" style="width: 0%"></span>
                </span>
              </button>
            </div>
          </div>

          <!-- Вкладка БАЗА (Интерактивный Аванпост Дамбы) -->
          <div class="tab-panel base-tab-panel hidden" data-panel="base">
            <div class="outpost-stage">
              <div class="outpost-map-wrap">
                <img class="outpost-map-img" src="./sprites/base_outpost.jpg" alt="Аванпост Дамбы" />
                <div class="outpost-map-vignette" aria-hidden="true"></div>
                <div class="outpost-map-header">
                  <span class="outpost-map-title">${ICONS.base}<span>АВАНПОСТ ДАМБЫ</span></span>
                  <span class="outpost-map-sub">Мгновенная постройка</span>
                </div>
                <div class="outpost-pins-layer" data-el="outpost-pins"></div>
              </div>

              <div class="outpost-detail-card" data-el="outpost-detail"></div>
            </div>
          </div>

          <!-- Вкладка ГЕРОИ (Командиры отряда и 3-слотовый микс) -->
          <div class="tab-panel hidden" data-panel="heroes">
            <div class="heroes-header-card">
              <div class="heroes-header-left">
                <span class="heroes-header-ico">${ICONS.heroes}</span>
                <div>
                  <div class="heroes-header-title">КОМАНДИРЫ ОТРЯДА</div>
                  <div class="heroes-header-sub" data-el="heroes-active-sub">Активный герой: Вектор</div>
                </div>
              </div>
              <div class="heroes-bp-chip" title="Доступно чертежей">
                <span class="res-icon">${ICONS.blueprint}</span>
                <span data-el="heroes-bp-val">0</span>
              </div>
            </div>

            <div class="squad-mix-panel" data-el="squad-mix-panel"></div>

            <div class="heroes-grid" data-el="heroes-grid"></div>
          </div>

          <!-- Вкладка ПРОКАЧКА -->
          <div class="tab-panel hidden" data-panel="upgrades">
            <!-- Hero-баннер: Этап эволюции отряда -->
            <div class="tier-hero-card">
              <div class="tier-hero-top">
                <div class="tier-hero-badge">
                  <span class="tier-hero-ico">${ICONS.tier}</span>
                  <div>
                    <div class="tier-hero-eyebrow">ЭТАП ЭВОЛЮЦИИ ОТРЯДА</div>
                    <div class="tier-hero-title" data-el="up-tier-title">I · Новобранцы</div>
                  </div>
                </div>
                <div class="tier-hero-rem" data-el="up-tier-rem">Ещё 6 ур.</div>
              </div>
              <div class="tier-hero-desc" data-el="up-tier-desc">Базовая подготовка</div>
              <div class="progress-track tier-track">
                <div class="progress-fill tier-fill" data-el="up-tier-bar" style="width: 0%"></div>
              </div>
            </div>

            <!-- Компактная полоса звания и XP -->
            <div class="rank-compact-card">
              <div class="rank-compact-top">
                <div class="rank-compact-left">
                  <span class="rank-ico-wrap">${ICONS.rank}</span>
                  <span class="rank-compact-title" data-el="up-rank-title">Сержант</span>
                  <span class="rank-compact-bonus" data-el="up-rank-bonus">Базовый урон</span>
                </div>
                <span class="rank-compact-xp" data-el="up-rank-xp">0 / 120 XP</span>
              </div>
              <div class="progress-track rank-track">
                <div class="progress-fill rank-fill" data-el="up-rank-bar" style="width: 0%"></div>
              </div>
            </div>

            <div class="upgrade-grid" data-el="upgrade-grid"></div>
          </div>

          <!-- Вкладка МИССИИ (Контракты + Досье / Стат) -->
          <div class="tab-panel hidden" data-panel="missions">
            <div class="subtab-toggle" role="tablist" aria-label="Раздел миссий">
              <button type="button" class="subtab-pill active" data-missions-sub="contracts">
                <span class="subtab-ico">${ICONS.missions}</span>
                <span>Контракты</span>
              </button>
              <button type="button" class="subtab-pill" data-missions-sub="dossier">
                <span class="subtab-ico">${ICONS.dossier}</span>
                <span>Досье / Стат</span>
              </button>
            </div>

            <div class="missions-subview" data-el="missions-contracts-view">
              <div class="glass-card daily-card">
                <div class="card-head">
                  <span class="card-head-title">${ICONS.gift}<span>ЕЖЕДНЕВНЫЙ БОНУС</span></span>
                  <span class="card-head-sub" data-el="daily-streak-label">День 1 / 7</span>
                </div>
                <div class="daily-strip" data-el="daily-strip"></div>
                <button type="button" class="cta-btn cta-gold meta-action-btn" data-action="claim-daily" data-el="btn-claim-daily">
                  <span data-el="btn-claim-daily-text">ЗАБРАТЬ БОНУС</span>
                </button>
              </div>

              <div class="glass-card chest-card">
                <div class="card-head">
                  <span class="card-head-title">${ICONS.chest}<span>СУНДУК СНАБЖЕНИЯ</span></span>
                  <span class="card-head-sub" data-el="chest-progress-text">0 / 3 боёв</span>
                </div>
                <div class="progress-track chest-track">
                  <div class="progress-fill chest-fill" data-el="chest-fill" style="width: 0%"></div>
                </div>
                <button type="button" class="cta-btn cta-emerald meta-action-btn" data-action="claim-chest" data-el="btn-claim-chest" disabled>
                  <span data-el="btn-claim-chest-text">ОТКРЫТЬ СУНДУК</span>
                </button>
              </div>

              <div class="section-heading">${ICONS.missions}<span>БОЕВЫЕ КОНТРАКТЫ</span></div>
              <div class="missions-list" data-el="missions-list"></div>
            </div>

            <div class="missions-subview hidden" data-el="missions-dossier-view">
              <div class="glass-card stats-card">
                <div class="card-head">
                  <span class="card-head-title">${ICONS.wins}<span>БОЕВАЯ СТАТИСТИКА</span></span>
                  <span class="card-head-sub" data-el="stat-winrate">Побед: 0 / 0</span>
                </div>
                <div class="stats-grid" data-el="stats-grid"></div>
              </div>

              <div class="section-heading">${ICONS.dossier}<span>ХРОНИКИ «СИНИХ АКУЛ»</span></div>
              <div class="lore-list" data-el="lore-list"></div>
            </div>
          </div>
        </main>

        <!-- Нижняя часть меню: Подсказка действия + Боевая консоль + 5-вкладочный док -->
        <footer class="menu-footer">
          <button type="button" class="guided-action-pill hidden" data-action="guided-action" data-el="guided-action-pill">
            <span class="guided-pill-ico" data-el="guided-action-ico">${ICONS.sparkle}</span>
            <span class="guided-pill-text" data-el="guided-action-text">База · Улучшить Штаб</span>
            <span class="guided-pill-chev">${ICONS.chevronRight}</span>
          </button>

          <div class="battle-console" data-panel="battle">
            <!-- Ряд 1: Выбор сектора + Звёзды + Тег босса -->
            <div class="sector-selector-row">
              <button type="button" class="chevron-btn" data-action="level-prev" aria-label="Предыдущий уровень">
                ${ICONS.chevronLeft}
              </button>

              <div class="sector-center">
                <div class="sector-title-line">
                  <span class="sector-title" data-el="menu-level-label">УР. 1 · Морская дамба</span>
                  <span class="sector-stars" data-el="menu-level-stars">${renderStarsHtml(0, 3)}</span>
                </div>
                <div class="sector-location-pill" data-el="menu-location-pill" data-theme="highway">
                  <span class="loc-pill-ico" data-el="menu-location-ico">🌉</span>
                  <span class="loc-pill-name" data-el="menu-location-name">Океанский мост</span>
                  <span class="loc-pill-sep" data-el="menu-location-sep">·</span>
                  <span class="loc-pill-zone" data-el="menu-location-zone">Северный пролёт</span>
                </div>
                <div class="sector-env-row" data-el="menu-env-row">
                  <span class="env-chip env-chip-time" data-el="menu-time-chip" data-tod="day">
                    <span class="env-chip-ico" data-el="menu-time-ico">☀️</span>
                    <span class="env-chip-lbl" data-el="menu-time-name">День</span>
                  </span>
                  <span class="env-chip env-chip-weather" data-el="menu-weather-chip" data-weather="clear">
                    <span class="env-chip-ico" data-el="menu-weather-ico">☀️</span>
                    <span class="env-chip-lbl" data-el="menu-weather-name">Ясно</span>
                  </span>
                </div>
                <div class="sector-tags-row">
                  <span class="hard-tier-badge hidden" data-el="menu-hard-badge"></span>
                  <div class="sector-boss-tag" data-el="menu-boss-pill">
                    <span class="boss-tag-ico">${ICONS.skull}</span>
                    <span class="boss-tag-text" data-el="menu-boss-tag">БОСС: МОРСКОЙ ТИТАН · Штурмовой титан</span>
                  </div>
                </div>
              </div>

              <button type="button" class="chevron-btn" data-action="level-next" aria-label="Следующий уровень">
                ${ICONS.chevronRight}
              </button>
            </div>

            <!-- Ряд 2: Сравнение мощи -->
            <button type="button" class="power-compare-bar" data-action="power-badge" data-el="power-compare-bar">
              <span class="power-compare-nums">
                <span class="pwr-pair">
                  <span class="pwr-lbl">Твоя мощь</span>
                  <span class="pwr-val" data-el="cmp-player-power">360</span>
                </span>
                <span class="pwr-sep">/</span>
                <span class="pwr-pair">
                  <span class="pwr-lbl">Реком.</span>
                  <span class="pwr-val muted" data-el="cmp-rec-power">320</span>
                </span>
              </span>
              <span class="diff-pill easy" data-el="cmp-diff-pill">Уверенно</span>
            </button>

            <!-- Компактная плашка активного Боевого Микса -->
            <button type="button" class="battle-mix-pill" data-action="goto-heroes" data-el="battle-mix-pill" title="Настроить боевой микс героев"></button>

            <!-- Ряд 3: Тактические перки (4 чипа) -->
            <div class="perk-strip" data-el="perk-strip"></div>

            <!-- Ряд 4: Главная кнопка В БОЙ -->
            <button type="button" class="cta-btn cta-emerald btn-play-main" data-action="play">
              <span class="play-ico">${ICONS.play}</span>
              <span class="play-btn-text">В БОЙ</span>
              <span class="cta-sheen" aria-hidden="true"></span>
            </button>
          </div>

          <nav class="menu-nav" aria-label="Навигация меню">
            <button type="button" class="nav-tab active" data-tab-btn="battle">
              <span class="nav-icon">${ICONS.battle}</span>
              <span class="nav-label">БОЙ</span>
            </button>
            <button type="button" class="nav-tab" data-tab-btn="base">
              <span class="nav-icon">${ICONS.base}</span>
              <span class="nav-label">БАЗА</span>
              <span class="nav-dot hidden" data-el="badge-base"></span>
            </button>
            <button type="button" class="nav-tab" data-tab-btn="heroes">
              <span class="nav-icon">${ICONS.heroes}</span>
              <span class="nav-label">ГЕРОИ</span>
              <span class="nav-dot hidden" data-el="badge-heroes"></span>
            </button>
            <button type="button" class="nav-tab" data-tab-btn="upgrades">
              <span class="nav-icon">${ICONS.upgrades}</span>
              <span class="nav-label">АРСЕНАЛ</span>
              <span class="nav-dot hidden" data-el="badge-upgrades"></span>
            </button>
            <button type="button" class="nav-tab" data-tab-btn="missions">
              <span class="nav-icon">${ICONS.missions}</span>
              <span class="nav-label">МИССИИ</span>
              <span class="nav-dot hidden" data-el="badge-missions"></span>
            </button>
          </nav>
        </footer>
      </div>

      <!-- Пауза -->
      <div class="modal-overlay hidden" data-el="pause-modal">
        <div class="modal-card modal-pause">
          <div class="modal-header-badge pause">
            <h2 class="modal-title">ПАУЗА</h2>
          </div>
          <div class="modal-actions">
            <button type="button" class="cta-btn cta-emerald modal-btn" data-action="resume">
              <span>ПРОДОЛЖИТЬ</span>
            </button>
            <button type="button" class="cta-btn cta-amber modal-btn" data-action="restart-current">
              <span>ЗАНОВО</span>
            </button>
            <button type="button" class="cta-btn cta-slate modal-btn" data-action="menu">
              <span>В МЕНЮ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Победа -->
      <div class="modal-overlay hidden" id="victory-overlay" data-el="victory-modal">
        <div class="modal-card modal-victory">
          <div class="modal-header-badge victory">
            <h2 class="modal-title">ПОБЕДА!</h2>
          </div>

          <div class="victory-stars-row" data-el="victory-stars">
            ${renderStarsHtml(3, 3)}
          </div>
          <div class="victory-star-checklist" data-el="victory-star-checklist"></div>
          <div class="victory-star-bonus hidden" data-el="victory-star-bonus">
            <span class="star-bonus-ico">${ICONS.coin}</span>
            <span data-el="victory-star-bonus-text">+0 за новые звёзды</span>
          </div>

          <div class="rankup-callout hidden" data-el="victory-rankup">
            <span class="rankup-ico">${ICONS.rank}</span>
            <div>
              <div class="rankup-title" data-el="victory-rankup-title">НОВОЕ ЗВАНИЕ!</div>
              <div class="rankup-sub" data-el="victory-rankup-sub"></div>
            </div>
          </div>

          <div class="result-stats">
            <div class="result-stat-box">
              <span class="result-stat-label">Монеты</span>
              <span class="result-stat-value coins" data-el="victory-coins">+0</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Чертежи</span>
              <span class="result-stat-value blueprints" data-el="victory-blueprints">+0 черт.</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Опыт (XP)</span>
              <span class="result-stat-value xp" data-el="victory-xp">+0</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Убито врагов</span>
              <span class="result-stat-value kills" data-el="victory-kills">0</span>
            </div>
            <div class="result-stat-box wide-stat">
              <span class="result-stat-label">Выжил отряд</span>
              <span class="result-stat-value squad" data-el="victory-squad">0</span>
            </div>
          </div>

          <div class="result-chest-note" data-el="victory-chest">
            <span class="chest-note-ico">${ICONS.chest}</span>
            <span data-el="victory-chest-text">Сундук: 1/3</span>
          </div>

          <div class="modal-actions">
            <button type="button" class="cta-btn cta-gold modal-btn btn-double-coins" id="btn-victory-double-coins" data-action="double-coins-victory" data-el="btn-victory-double-coins">
              <span class="hero-btn-ico">${ICONS.coin}</span>
              <span data-el="btn-victory-double-coins-text">×2 МОНЕТЫ (РЕКЛАМА)</span>
            </button>
            <button type="button" class="cta-btn cta-emerald modal-btn" data-action="next-level">
              <span>СЛЕДУЮЩИЙ УРОВЕНЬ</span>
            </button>
            <button type="button" class="cta-btn cta-amber modal-btn" data-action="replay-level">
              <span>ЗАНОВО</span>
            </button>
            <button type="button" class="cta-btn cta-slate modal-btn" data-action="menu">
              <span>В МЕНЮ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Поражение -->
      <div class="modal-overlay hidden" data-el="defeat-modal">
        <div class="modal-card modal-defeat">
          <div class="modal-header-badge defeat">
            <h2 class="modal-title">ОТРЯД РАЗБИТ</h2>
          </div>

          <div class="rankup-callout hidden" data-el="defeat-rankup">
            <span class="rankup-ico">${ICONS.rank}</span>
            <div>
              <div class="rankup-title" data-el="defeat-rankup-title">НОВОЕ ЗВАНИЕ!</div>
              <div class="rankup-sub" data-el="defeat-rankup-sub"></div>
            </div>
          </div>

          <div class="result-stats triple">
            <div class="result-stat-box">
              <span class="result-stat-label">Монеты</span>
              <span class="result-stat-value coins" data-el="defeat-coins">+0</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Опыт (XP)</span>
              <span class="result-stat-value xp" data-el="defeat-xp">+0</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Врагов</span>
              <span class="result-stat-value kills" data-el="defeat-kills">0</span>
            </div>
          </div>

          <div class="result-chest-note" data-el="defeat-chest">
            <span class="chest-note-ico">${ICONS.chest}</span>
            <span data-el="defeat-chest-text">Сундук: 0/3</span>
          </div>

          <div class="modal-actions">
            <button type="button" class="cta-btn cta-gold modal-btn btn-double-coins" id="btn-defeat-double-coins" data-action="double-coins-defeat" data-el="btn-defeat-double-coins">
              <span class="hero-btn-ico">${ICONS.coin}</span>
              <span data-el="btn-defeat-double-coins-text">×2 МОНЕТЫ (РЕКЛАМА)</span>
            </button>
            <button type="button" class="cta-btn cta-crimson modal-btn" data-action="retry">
              <span>ЗАНОВО</span>
            </button>
            <button type="button" class="cta-btn cta-slate modal-btn" data-action="menu">
              <span>В МЕНЮ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Результат Рейда -->
      <div class="modal-overlay hidden" data-el="raid-modal">
        <div class="modal-card modal-raid">
          <div class="modal-header-badge raid">
            <h2 class="modal-title">РЕЙД ЗАВЕРШЁН</h2>
          </div>

          <div class="raid-record-badge hidden" data-el="raid-new-record">
            <span class="raid-record-ico">${ICONS.crown}</span>
            <span>НОВЫЙ РЕКОРД!</span>
          </div>

          <div class="raid-damage-hero">
            <span class="raid-damage-caption">НАНЕСЕНО УРОНА</span>
            <span class="raid-damage-total" data-el="raid-damage">0</span>
            <div class="raid-league-pill" data-el="raid-league-pill">
              <span class="raid-league-ico">${ICONS.rank}</span>
              <span data-el="raid-league">Бронза</span>
            </div>
          </div>

          <div class="result-stats">
            <div class="result-stat-box">
              <span class="result-stat-label">Чертежи</span>
              <span class="result-stat-value blueprints" data-el="raid-blueprints">+0 черт.</span>
            </div>
            <div class="result-stat-box">
              <span class="result-stat-label">Монеты</span>
              <span class="result-stat-value coins" data-el="raid-coins">+0</span>
            </div>
          </div>

          <div class="result-chest-note">
            <span class="chest-note-ico raid-note-ico">${ICONS.raid}</span>
            <span data-el="raid-attempts">Попыток сегодня: 0 / 3</span>
          </div>

          <div class="modal-actions">
            <button type="button" class="cta-btn cta-crimson modal-btn" data-action="raid-again" data-el="btn-raid-again">
              <span>ЗАНОВО</span>
            </button>
            <button type="button" class="cta-btn cta-slate modal-btn" data-action="menu">
              <span>В МЕНЮ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Боевой баннер / тост -->
      <div class="popup-banner hidden" data-el="banner">
        <span class="popup-banner-text" data-el="banner-text"></span>
      </div>
    `;

    const q = (sel) => this.root.querySelector(sel);

    this.els = {
      hud: q('[data-el="hud"]'),
      hudAvatarFrame: q('[data-el="hud-avatar-frame"]'),
      hudLevel: q('[data-el="hud-level"]'),
      hudCoins: q('[data-el="hud-coins"]'),
      hudPower: q('[data-el="hud-power"]'),
      hudPowerPill: q('[data-el="hud-power-pill"]'),
      hudProgress: q('[data-el="hud-progress"]'),
      hudProgressWrap: q('[data-el="hud-progress-wrap"]'),
      hudBossSkull: q('[data-el="hud-boss-skull"]'),
      hudRaidBar: q('[data-el="hud-raid-bar"]'),
      hudRaidTimer: q('[data-el="hud-raid-timer"]'),
      hudRaidDamage: q('[data-el="hud-raid-damage"]'),
      hudCombo: q('[data-el="hud-combo"]'),
      hudComboText: q('[data-el="hud-combo-text"]'),
      hudHint: q('[data-el="hud-hint"]'),
      hudSquadNum: q('[data-el="hud-squad-num"]'),
      hudWeaponName: q('[data-el="hud-weapon-name"]'),
      hudMoto: q('[data-el="hud-moto"]'),
      hudHeli: q('[data-el="hud-heli"]'),
      hudDrone: q('[data-el="hud-drone"]'),
      hudDroneText: q('[data-el="hud-drone-text"]'),
      hudDroneShield: q('[data-el="hud-drone-shield"]'),
      hudOverdrive: q('[data-el="hud-overdrive"]'),
      hudOverdriveFill: q('[data-el="hud-overdrive-fill"]'),
      hudOverdriveLabel: q('[data-el="hud-overdrive-label"]'),
      hudOverdrivePct: q('[data-el="hud-overdrive-pct"]'),

      menu: q('[data-el="menu"]'),
      menuAvatarFrame: q('[data-el="menu-avatar-frame"]'),
      menuAvatarLevel: q('[data-el="menu-avatar-level"]'),
      menuRankMini: q('[data-el="menu-rank-mini"]'),
      menuCoins: q('[data-el="menu-coins"]'),
      menuBlueprints: q('[data-el="menu-blueprints"]'),
      menuPower: q('[data-el="menu-power"]'),
      menuLevelLabel: q('[data-el="menu-level-label"]'),
      menuLevelStars: q('[data-el="menu-level-stars"]'),
      menuLocationPill: q('[data-el="menu-location-pill"]'),
      menuLocationIco: q('[data-el="menu-location-ico"]'),
      menuLocationName: q('[data-el="menu-location-name"]'),
      menuLocationSep: q('[data-el="menu-location-sep"]'),
      menuLocationZone: q('[data-el="menu-location-zone"]'),
      menuEnvRow: q('[data-el="menu-env-row"]'),
      menuTimeChip: q('[data-el="menu-time-chip"]'),
      menuTimeIco: q('[data-el="menu-time-ico"]'),
      menuTimeName: q('[data-el="menu-time-name"]'),
      menuWeatherChip: q('[data-el="menu-weather-chip"]'),
      menuWeatherIco: q('[data-el="menu-weather-ico"]'),
      menuWeatherName: q('[data-el="menu-weather-name"]'),
      menuHardBadge: q('[data-el="menu-hard-badge"]'),
      menuBossPill: q('[data-el="menu-boss-pill"]'),
      menuBossTag: q('[data-el="menu-boss-tag"]'),
      battleMixPill: q('[data-el="battle-mix-pill"]'),

      battleSideRails: q('[data-el="battle-side-rails"]'),
      btnPatrol: q('[data-el="btn-patrol"]'),
      patrolCoins: q('[data-el="patrol-coins"]'),
      patrolFill: q('[data-el="patrol-fill"]'),
      battleRaidBtn: q('[data-el="battle-raid-btn"]'),
      battleRaidAttempts: q('[data-el="battle-raid-attempts"]'),
      battleRaidLeague: q('[data-el="battle-raid-league"]'),
      battleChestPill: q('[data-el="battle-chest-pill"]'),
      battleChestText: q('[data-el="battle-chest-text"]'),
      battleChestFill: q('[data-el="battle-chest-fill"]'),
      battleDailyBtn: q('[data-el="battle-daily-btn"]'),
      battleDailyText: q('[data-el="battle-daily-text"]'),

      guidedActionPill: q('[data-el="guided-action-pill"]'),
      guidedActionIco: q('[data-el="guided-action-ico"]'),
      guidedActionText: q('[data-el="guided-action-text"]'),

      outpostPins: q('[data-el="outpost-pins"]'),
      outpostDetail: q('[data-el="outpost-detail"]'),
      heroesActiveSub: q('[data-el="heroes-active-sub"]'),
      heroesBpVal: q('[data-el="heroes-bp-val"]'),
      squadMixPanel: q('[data-el="squad-mix-panel"]'),
      heroesGrid: q('[data-el="heroes-grid"]'),

      powerCompareBar: q('[data-el="power-compare-bar"]'),
      cmpPlayerPower: q('[data-el="cmp-player-power"]'),
      cmpRecPower: q('[data-el="cmp-rec-power"]'),
      cmpDiffPill: q('[data-el="cmp-diff-pill"]'),
      perkStrip: q('[data-el="perk-strip"]'),

      btnLevelPrev: q('[data-action="level-prev"]'),
      btnLevelNext: q('[data-action="level-next"]'),

      tabPanels: Array.from(this.root.querySelectorAll('[data-panel]')),
      tabBtns: Array.from(this.root.querySelectorAll('[data-tab-btn]')),
      badgeBase: q('[data-el="badge-base"]'),
      badgeHeroes: q('[data-el="badge-heroes"]'),
      badgeUpgrades: q('[data-el="badge-upgrades"]'),
      badgeMissions: q('[data-el="badge-missions"]'),

      missionsSubBtns: Array.from(this.root.querySelectorAll('[data-missions-sub]')),
      missionsContractsView: q('[data-el="missions-contracts-view"]'),
      missionsDossierView: q('[data-el="missions-dossier-view"]'),

      upTierTitle: q('[data-el="up-tier-title"]'),
      upTierDesc: q('[data-el="up-tier-desc"]'),
      upTierRem: q('[data-el="up-tier-rem"]'),
      upTierBar: q('[data-el="up-tier-bar"]'),
      upRankTitle: q('[data-el="up-rank-title"]'),
      upRankBonus: q('[data-el="up-rank-bonus"]'),
      upRankXp: q('[data-el="up-rank-xp"]'),
      upRankBar: q('[data-el="up-rank-bar"]'),
      upgradeGrid: q('[data-el="upgrade-grid"]'),

      dailyStreakLabel: q('[data-el="daily-streak-label"]'),
      dailyStrip: q('[data-el="daily-strip"]'),
      btnClaimDaily: q('[data-el="btn-claim-daily"]'),
      btnClaimDailyText: q('[data-el="btn-claim-daily-text"]'),
      chestProgressText: q('[data-el="chest-progress-text"]'),
      chestFill: q('[data-el="chest-fill"]'),
      btnClaimChest: q('[data-el="btn-claim-chest"]'),
      btnClaimChestText: q('[data-el="btn-claim-chest-text"]'),
      missionsList: q('[data-el="missions-list"]'),

      statWinrate: q('[data-el="stat-winrate"]'),
      statsGrid: q('[data-el="stats-grid"]'),
      loreList: q('[data-el="lore-list"]'),

      pauseModal: q('[data-el="pause-modal"]'),
      victoryModal: q('[data-el="victory-modal"]'),
      victoryStars: q('[data-el="victory-stars"]'),
      victoryStarChecklist: q('[data-el="victory-star-checklist"]'),
      victoryStarBonus: q('[data-el="victory-star-bonus"]'),
      victoryStarBonusText: q('[data-el="victory-star-bonus-text"]'),
      victoryRankup: q('[data-el="victory-rankup"]'),
      victoryRankupTitle: q('[data-el="victory-rankup-title"]'),
      victoryRankupSub: q('[data-el="victory-rankup-sub"]'),
      victoryCoins: q('[data-el="victory-coins"]'),
      victoryBlueprints: q('[data-el="victory-blueprints"]'),
      victoryXp: q('[data-el="victory-xp"]'),
      victoryKills: q('[data-el="victory-kills"]'),
      victorySquad: q('[data-el="victory-squad"]'),
      victoryChestText: q('[data-el="victory-chest-text"]'),
      btnVictoryDoubleCoins: q('[data-el="btn-victory-double-coins"]'),
      btnVictoryDoubleCoinsText: q('[data-el="btn-victory-double-coins-text"]'),

      defeatModal: q('[data-el="defeat-modal"]'),
      defeatRankup: q('[data-el="defeat-rankup"]'),
      defeatRankupTitle: q('[data-el="defeat-rankup-title"]'),
      defeatRankupSub: q('[data-el="defeat-rankup-sub"]'),
      defeatCoins: q('[data-el="defeat-coins"]'),
      defeatXp: q('[data-el="defeat-xp"]'),
      defeatKills: q('[data-el="defeat-kills"]'),
      defeatChestText: q('[data-el="defeat-chest-text"]'),
      btnDefeatDoubleCoins: q('[data-el="btn-defeat-double-coins"]'),
      btnDefeatDoubleCoinsText: q('[data-el="btn-defeat-double-coins-text"]'),

      raidModal: q('[data-el="raid-modal"]'),
      raidNewRecord: q('[data-el="raid-new-record"]'),
      raidDamage: q('[data-el="raid-damage"]'),
      raidLeaguePill: q('[data-el="raid-league-pill"]'),
      raidLeague: q('[data-el="raid-league"]'),
      raidBlueprints: q('[data-el="raid-blueprints"]'),
      raidCoins: q('[data-el="raid-coins"]'),
      raidAttempts: q('[data-el="raid-attempts"]'),
      btnRaidAgain: q('[data-el="btn-raid-again"]'),

      banner: q('[data-el="banner"]'),
      bannerText: q('[data-el="banner-text"]'),
      muteBtns: Array.from(this.root.querySelectorAll('[data-action="mute"]'))
    };
  }

  _bindEvents() {
    this.els.hudOverdrive.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });

    this.root.addEventListener('click', (event) => {
      const btn = event.target.closest('button');
      if (!btn || btn.disabled) return;

      const tabTarget = btn.dataset.tabBtn;
      if (tabTarget) {
        this.setActiveTab(tabTarget);
        return;
      }

      const missionsSub = btn.dataset.missionsSub;
      if (missionsSub) {
        this.setMissionsSubTab(missionsSub);
        return;
      }

      const selectBuildingId = btn.dataset.selectBuilding;
      if (selectBuildingId) {
        this.selectedBuildingId = selectBuildingId;
        if (this.lastMenuState?.save) {
          this._renderBaseTab(this.lastMenuState.save);
        }
        return;
      }

      const upgradeBuildingId = btn.dataset.upgradeBuilding;
      if (upgradeBuildingId) {
        this.selectedBuildingId = upgradeBuildingId;
        this.handlers.onUpgradeBuilding?.(upgradeBuildingId);
        return;
      }

      const toggleHeroId = btn.dataset.toggleHeroSquad;
      if (toggleHeroId) {
        this.handlers.onToggleHeroSquad?.(toggleHeroId);
        return;
      }

      const selectHeroId = btn.dataset.selectHero;
      if (selectHeroId) {
        this.handlers.onSelectHero?.(selectHeroId);
        return;
      }

      const upgradeHeroId = btn.dataset.upgradeHero;
      if (upgradeHeroId) {
        this.handlers.onUpgradeHero?.(upgradeHeroId);
        return;
      }

      const evolveHeroId = btn.dataset.evolveHero;
      if (evolveHeroId) {
        this.handlers.onEvolveHero?.(evolveHeroId);
        return;
      }

      const upgradeKey = btn.dataset.upgrade;
      if (upgradeKey) {
        this.handlers.onBuyUpgrade?.(upgradeKey);
        return;
      }

      const missionId = btn.dataset.claimMission;
      if (missionId) {
        this.handlers.onClaimMission?.(missionId);
        return;
      }

      const perkId = btn.dataset.perk;
      if (perkId) {
        const currentSelected = this.lastMenuState?.save?.selectedPerk || 'none';
        const nextPerk = perkId === currentSelected && perkId !== 'none' ? 'none' : perkId;
        this.handlers.onSelectPerk?.(nextPerk);
        return;
      }

      switch (btn.dataset.action) {
        case 'play':
          this.handlers.onPlay?.(this.currentMenuLevel);
          break;
        case 'next-level':
          this.handlers.onNextLevel?.();
          break;
        case 'replay-level':
          this.handlers.onReplayLevel?.();
          break;
        case 'restart-current':
          (this.handlers.onRestart || this.handlers.onRetry)?.();
          break;
        case 'retry':
          (this.handlers.onRetry || this.handlers.onRestart)?.();
          break;
        case 'menu':
          this.handlers.onMenu?.();
          break;
        case 'double-coins-victory':
          this.handlers.onDoubleCoins?.('victory');
          break;
        case 'double-coins-defeat':
          this.handlers.onDoubleCoins?.('defeat');
          break;
        case 'mute':
          this.handlers.onToggleMute?.();
          break;
        case 'pause':
          (this.handlers.onPause || this.handlers.onTogglePause)?.();
          break;
        case 'resume':
          (this.handlers.onResume || this.handlers.onTogglePause)?.();
          break;
        case 'overdrive':
          this.handlers.onOverdrive?.();
          break;
        case 'claim-patrol':
          this.handlers.onClaimPatrol?.();
          break;
        case 'claim-daily':
          this.handlers.onClaimDaily?.();
          break;
        case 'claim-chest':
          this.handlers.onClaimChest?.();
          break;
        case 'start-raid':
          this.handlers.onStartRaid?.();
          break;
        case 'raid-again':
          (this.handlers.onRaidAgain || this.handlers.onStartRaid)?.();
          break;
        case 'goto-heroes':
          this.setActiveTab('heroes');
          break;
        case 'guided-action': {
          const gTab = btn.dataset.guidedTab;
          const gTarget = btn.dataset.guidedTarget;
          if (gTarget === 'raid') {
            this.handlers.onStartRaid?.();
          } else if (gTab === 'base') {
            if (gTarget) this.selectedBuildingId = gTarget;
            if (this.lastMenuState?.save) {
              this._renderBaseTab(this.lastMenuState.save);
            }
            this.setActiveTab('base');
          } else if (gTab) {
            this.setActiveTab(gTab);
          }
          break;
        }
        case 'goto-missions':
          this.setMissionsSubTab('contracts');
          this.setActiveTab('missions');
          break;
        case 'power-badge':
          if (btn.dataset.status === 'hard') {
            this.setActiveTab('upgrades');
          }
          break;
        case 'level-prev':
          if (this.currentMenuLevel > 1) {
            this.handlers.onSelectLevel?.(this.currentMenuLevel - 1);
          }
          break;
        case 'level-next':
          if (this.currentMenuLevel < this.maxSelectableLevel) {
            this.handlers.onSelectLevel?.(this.currentMenuLevel + 1);
          }
          break;
        default:
          break;
      }
    });
  }

  setMissionsSubTab(subTab) {
    const next = subTab === 'dossier' ? 'dossier' : 'contracts';
    this.missionsSubTab = next;
    for (const btn of this.els.missionsSubBtns) {
      btn.classList.toggle('active', btn.dataset.missionsSub === next);
    }
    this.els.missionsContractsView.classList.toggle('hidden', next !== 'contracts');
    this.els.missionsDossierView.classList.toggle('hidden', next !== 'dossier');
  }

  setActiveTab(tab) {
    let nextTab = tab;
    if (nextTab === 'lore') {
      nextTab = 'missions';
      this.setMissionsSubTab('dossier');
    }
    const valid = ['battle', 'base', 'heroes', 'upgrades', 'missions'];
    if (!valid.includes(nextTab)) nextTab = 'battle';
    this.activeTab = nextTab;
    this.els.menu.dataset.tab = nextTab;

    for (const btn of this.els.tabBtns) {
      btn.classList.toggle('active', btn.dataset.tabBtn === nextTab);
    }
    for (const panel of this.els.tabPanels) {
      panel.classList.toggle('hidden', panel.dataset.panel !== nextTab);
    }
    this.els.battleSideRails.classList.toggle('hidden', nextTab !== 'battle');
    const showGuided = nextTab === 'battle' && this.els.guidedActionPill.dataset.hasAction === '1';
    this.els.guidedActionPill.classList.toggle('hidden', !showGuided);
  }

  _hideAllModals() {
    this.els.pauseModal.classList.add('hidden');
    this.els.victoryModal.classList.add('hidden');
    this.els.defeatModal.classList.add('hidden');
    this.els.raidModal.classList.add('hidden');
  }

  _clearHintTimer() {
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    const svg = this.muted ? ICONS.soundOff : ICONS.soundOn;
    for (const btn of this.els.muteBtns) {
      btn.innerHTML = svg;
      btn.classList.toggle('muted', this.muted);
    }
  }

  updatePatrol(save) {
    if (!save) return;
    const patrol = getPatrolInfo(save);
    this.els.patrolCoins.textContent = `+${formatBigNumber(patrol.pendingCoins)}`;
    this.els.patrolFill.style.width = `${patrol.fillPct}%`;
    this.els.btnPatrol.classList.toggle('ready', patrol.canClaim);
    this.els.btnPatrol.title = `Патруль: +${formatBigNumber(patrol.coinsPerMinute)}/мин`;
  }

  _renderPerkStrip(save) {
    const selected = getSelectedPerk(save);
    this.els.perkStrip.innerHTML = RUN_PERKS.map((perk) => {
      const isSelected = perk.id === selected.id;
      const cost = getPerkCost(perk, save);
      const canAfford = cost === 0 || save.coins >= cost;
      const shortName = PERK_SHORT_LABELS[perk.id] || perk.name;
      const priceHtml =
        cost > 0
          ? `<span class="perk-cost">${ICONS.coin}<span>${formatBigNumber(cost)}</span></span>`
          : `<span class="perk-cost free">0</span>`;

      return `
        <button
          type="button"
          class="perk-chip ${isSelected ? 'selected' : ''} ${!canAfford && !isSelected ? 'locked' : ''}"
          data-perk="${escapeHtml(perk.id)}"
          title="${escapeHtml(perk.desc)}"
          ${!canAfford && !isSelected ? 'disabled' : ''}
        >
          <span class="perk-ico">${getIconSvg(perk.iconKey, 'standard')}</span>
          <span class="perk-name">${escapeHtml(shortName)}</span>
          ${priceHtml}
        </button>
      `;
    }).join('');
  }

  _renderUpgradesTab(save, rank) {
    const tier = getProgressionTier(save);
    const stageName = tier.current.epochName || tier.current.name;
    this.els.upTierTitle.textContent = `ЭТАП ${tier.stage} · ${stageName}`;
    this.els.upTierDesc.textContent = tier.current.desc;
    this.els.upTierRem.textContent = tier.next
      ? `До этапа ${tier.next.stage}: ${tier.levelsToNext} ур.`
      : 'МАКС. ЭТАП';
    this.els.upTierBar.style.width = `${tier.progressPct}%`;

    this.els.upRankTitle.textContent = rank.title;
    this.els.upRankBonus.textContent = rank.bonusText;
    this.els.upRankXp.textContent =
      rank.nextXp !== null
        ? `${formatBigNumber(rank.xp)} / ${formatBigNumber(rank.nextXp)} XP`
        : `${formatBigNumber(rank.xp)} XP · МАКС.`;
    this.els.upRankBar.style.width = `${Math.round(rank.progress * 100)}%`;

    const cardsHtml = UPGRADE_DEFS.map((def) => {
      const info = getUpgradeInfo(save, def.key);
      const canBuy = !info.isMax && save.coins >= info.cost;
      const lvlPct = Math.round((info.level / Math.max(1, info.maxLevel)) * 100);
      const valueLine = info.isMax
        ? `<span class="up-val-cur">${escapeHtml(info.valueText)}</span>`
        : `<span class="up-val-cur">${escapeHtml(info.valueText)}</span> <span class="up-arrow">→</span> <span class="up-val-next">${escapeHtml(info.nextText)}</span>`;

      const btnHtml = info.isMax
        ? `<button type="button" class="cta-btn cta-slate up-buy-btn" disabled><span>МАКС.</span></button>`
        : `<button type="button" class="cta-btn ${canBuy ? 'cta-gold' : 'cta-slate'} up-buy-btn" data-upgrade="${escapeHtml(info.key)}" ${canBuy ? '' : 'disabled'}>
             <span class="up-btn-coin">${ICONS.coin}</span>
             <span>${formatBigNumber(info.cost)}</span>
           </button>`;

      return `
        <div class="up-card ${canBuy ? 'can-buy' : ''}">
          <div class="up-card-head">
            <span class="up-icon-box">${getIconSvg(info.iconKey, 'upgrades')}</span>
            <div class="up-meta">
              <div class="up-name">${escapeHtml(info.name)}</div>
              <div class="up-lvl">Ур. ${info.level}</div>
            </div>
          </div>
          <div class="up-values">${valueLine}</div>
          <div class="progress-track up-track">
            <div class="progress-fill up-fill" style="width: ${lvlPct}%"></div>
          </div>
          ${btnHtml}
        </div>
      `;
    }).join('');

    this.els.upgradeGrid.innerHTML = cardsHtml;
  }

  _renderMissionsTab(save) {
    const dailyReady = canClaimDaily(save);
    const currentStreak = save.daily?.streak || 0;
    const nextDay = dailyReady
      ? (currentStreak % DAILY_REWARDS.length) + 1
      : Math.max(1, currentStreak);

    this.els.dailyStreakLabel.textContent = dailyReady
      ? `Доступен День ${nextDay}`
      : `Получено · День ${Math.max(1, currentStreak)}/7`;

    this.els.dailyStrip.innerHTML = DAILY_REWARDS.map((_reward, idx) => {
      const dayNum = idx + 1;
      const isClaimed = dailyReady ? dayNum < nextDay : dayNum <= currentStreak;
      const isToday = dailyReady && dayNum === nextDay;
      const dynamicReward = getDailyRewardAmount(dayNum, save);
      return `
        <div class="daily-day ${isClaimed ? 'claimed' : ''} ${isToday ? 'today' : ''}">
          <span class="daily-day-num">Д${dayNum}</span>
          <span class="daily-day-val">${isClaimed ? ICONS.check : formatBigNumber(dynamicReward)}</span>
        </div>
      `;
    }).join('');

    const todayReward = getDailyRewardAmount(nextDay, save);
    this.els.btnClaimDaily.disabled = !dailyReady;
    this.els.btnClaimDailyText.textContent = dailyReady
      ? `ЗАБРАТЬ +${formatBigNumber(todayReward)}`
      : 'ПОЛУЧЕНО СЕГОДНЯ';

    const chestProg = Math.min(3, save.chestProgress || 0);
    const chestReady = chestProg >= 3;
    this.els.chestProgressText.textContent = `${chestProg} / 3 боёв`;
    this.els.chestFill.style.width = `${Math.round((chestProg / 3) * 100)}%`;
    this.els.btnClaimChest.disabled = !chestReady;
    this.els.btnClaimChest.classList.toggle('pulse-ready', chestReady);
    this.els.btnClaimChestText.textContent = chestReady
      ? 'ОТКРЫТЬ СУНДУК!'
      : `ЕЩЁ ${3 - chestProg} ${3 - chestProg === 1 ? 'БОЙ' : 'БОЯ'}`;

    const missions = Array.isArray(save.missions) ? save.missions : [];
    this.els.missionsList.innerHTML = missions
      .map((m) => {
        const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
        const ready = !m.claimed && m.progress >= m.target;
        return `
          <div class="mission-card ${ready ? 'ready' : ''}">
            <div class="mission-top">
              <span class="mission-icon-box">${getIconSvg(m.iconKey || m.metric, 'missions')}</span>
              <div class="mission-info">
                <div class="mission-title">${escapeHtml(m.title)}</div>
                <div class="mission-bar-row">
                  <div class="progress-track mission-track">
                    <div class="progress-fill mission-fill" style="width: ${pct}%"></div>
                  </div>
                  <span class="mission-count">${formatBigNumber(m.progress)}/${formatBigNumber(m.target)}</span>
                </div>
              </div>
            </div>
            <div class="mission-bottom">
              <div class="mission-rewards">
                <span class="m-rew-pill coin">${ICONS.coin}<span>+${formatBigNumber(m.rewardCoins)}</span></span>
                <span class="m-rew-pill xp">${ICONS.starFilled}<span>+${formatBigNumber(m.rewardXp)} XP</span></span>
              </div>
              <button
                type="button"
                class="cta-btn ${ready ? 'cta-emerald' : 'cta-slate'} mission-claim-btn"
                data-claim-mission="${escapeHtml(m.id)}"
                ${ready ? '' : 'disabled'}
              >
                <span>${ready ? 'ЗАБРАТЬ' : `${pct}%`}</span>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  _renderLoreTab(save) {
    const st = save.stats || {};
    const wins = st.wins || 0;
    const runs = st.runsPlayed || 0;
    this.els.statWinrate.textContent = `Побед: ${formatBigNumber(wins)} / ${formatBigNumber(runs)}`;

    const statItems = [
      { label: 'Убито врагов', value: formatBigNumber(st.totalKills || 0), iconKey: 'kills' },
      { label: 'Убито боссов', value: formatBigNumber(st.totalBosses || 0), iconKey: 'bosses' },
      { label: 'Пройдено ворот', value: formatBigNumber(st.totalGates || 0), iconKey: 'gates' },
      { label: 'Контейнеров', value: formatBigNumber(st.totalContainers || 0), iconKey: 'containers' },
      { label: 'Макс. отряд', value: formatBigNumber(st.bestSquad || 0), iconKey: 'squad' },
      { label: 'Побед / Боёв', value: `${formatBigNumber(wins)} / ${formatBigNumber(runs)}`, iconKey: 'wins' },
      { label: 'Всего монет', value: formatBigNumber(st.totalCoinsEarned || 0), iconKey: 'coin', wide: true }
    ];

    this.els.statsGrid.innerHTML = statItems
      .map(
        (item) => `
        <div class="stat-cell ${item.wide ? 'wide' : ''}">
          <span class="stat-cell-label">${getIconSvg(item.iconKey, 'missions')}<span>${item.label}</span></span>
          <span class="stat-cell-val">${item.value}</span>
        </div>
      `
      )
      .join('');

    const bestLevel = Math.max(save.level || 1, save.bestLevel || 1);
    const currentLore = getLoreForLevel(save.level || 1);

    this.els.loreList.innerHTML = LORE_CHAPTERS.map((ch) => {
      const unlocked = bestLevel >= ch.level;
      const isCurrent = currentLore && currentLore.level === ch.level;
      return `
        <div class="lore-chapter ${unlocked ? 'unlocked' : 'locked'} ${isCurrent ? 'current' : ''}">
          <div class="lore-ch-head">
            <span class="lore-ch-sector">${escapeHtml(ch.sector)}</span>
            ${
              isCurrent
                ? '<span class="lore-tag active">ТЕКУЩАЯ</span>'
                : unlocked
                  ? '<span class="lore-tag open">ОТКРЫТО</span>'
                  : `<span class="lore-tag lock">${ICONS.lock}<span>УР. ${ch.level}</span></span>`
            }
          </div>
          <div class="lore-ch-title">${escapeHtml(ch.title)}</div>
          <p class="lore-ch-story">${
            unlocked
              ? escapeHtml(ch.story)
              : `Дойди до уровня ${ch.level}, чтобы расшифровать архивную запись корпуса «Синие Акулы».`
          }</p>
        </div>
      `;
    }).join('');
  }

  _renderBaseTab(save) {
    const buildings = OUTPOST_BUILDINGS.map((b) => getOutpostBuildingInfo(save, b.id));
    const hasCurrent = buildings.some((b) => b.id === this.selectedBuildingId);
    if (!hasCurrent) {
      const firstAffordable = buildings.find((b) => b.canAfford);
      this.selectedBuildingId = firstAffordable ? firstAffordable.id : 'hq';
    }

    this.els.outpostPins.innerHTML = buildings
      .map((b) => {
        const isSelected = b.id === this.selectedBuildingId;
        const levelLabel = `Ур. ${b.level}`;
        return `
          <button
            type="button"
            class="outpost-pin ${isSelected ? 'selected' : ''} ${b.canAfford ? 'affordable' : ''} ${b.level === 0 ? 'unbuilt' : ''}"
            style="left: ${b.pinX}%; top: ${b.pinY}%;"
            data-select-building="${escapeHtml(b.id)}"
            aria-label="${escapeHtml(b.name)} ${levelLabel}"
          >
            ${b.canAfford ? `<span class="pin-up-badge" aria-hidden="true">${ICONS.arrowUp}</span>` : ''}
            <span class="pin-name">${escapeHtml(b.shortName)}</span>
            <span class="pin-lvl">${levelLabel}</span>
          </button>
        `;
      })
      .join('');

    const selected = buildings.find((b) => b.id === this.selectedBuildingId) || buildings[0];
    if (!selected) return;

    const hasCoins = save.coins >= selected.coinCost;
    const hasBp = save.blueprints >= selected.bpCost;
    const btnLabel = selected.isMax
      ? 'МАКС. УРОВЕНЬ'
      : selected.level === 0
        ? 'ПОСТРОИТЬ'
        : 'УЛУЧШИТЬ';

    const bonusLine = selected.isMax
      ? `<span class="b-val-cur">${escapeHtml(selected.bonusText)}</span>`
      : `<span class="b-val-cur">${escapeHtml(selected.bonusText)}</span><span class="up-arrow">→</span><span class="b-val-next">${escapeHtml(selected.nextBonusText)}</span>`;

    const costPills = selected.isMax
      ? `<span class="b-cost-max">ПОЛНОСТЬЮ УЛУЧШЕНО</span>`
      : `
        <span class="b-cost-pill ${hasCoins ? '' : 'lacking'}">
          ${ICONS.coin}<span>${formatBigNumber(selected.coinCost)}</span>
        </span>
        ${
          selected.bpCost > 0
            ? `<span class="b-cost-pill bp ${hasBp ? '' : 'lacking'}">${ICONS.blueprint}<span>${formatBigNumber(selected.bpCost)}</span></span>`
            : ''
        }
      `;

    this.els.outpostDetail.innerHTML = `
      <div class="outpost-detail-top">
        <span class="outpost-detail-ico">${getIconSvg(selected.iconKey, 'base')}</span>
        <div class="outpost-detail-meta">
          <div class="outpost-detail-name-row">
            <span class="outpost-detail-name">${escapeHtml(selected.name)}</span>
            <span class="outpost-detail-lvl">Ур. ${selected.level} / ${selected.maxLevel}</span>
          </div>
          <div class="outpost-detail-desc">${escapeHtml(selected.desc)}</div>
        </div>
      </div>

      <div class="outpost-bonus-bar">${bonusLine}</div>

      <div class="outpost-detail-footer">
        <div class="outpost-cost-row">${costPills}</div>
        <button
          type="button"
          class="cta-btn ${selected.canAfford ? 'cta-emerald' : 'cta-slate'} outpost-upgrade-btn"
          data-upgrade-building="${escapeHtml(selected.id)}"
          ${selected.canAfford ? '' : 'disabled'}
        >
          <span>${btnLabel}</span>
        </button>
      </div>
    `;
  }

  _renderHeroesTab(save) {
    const heroes = HERO_DEFS.map((def) => getHeroInfo(save, def.id));
    const mix = getSquadMixInfo(save);
    const unlockedSlots = getUnlockedHeroSlots(save);
    const slotLabels = ['ЛИДЕР', 'ФЛАНГ 1', 'ФЛАНГ 2'];
    const slotUnlockReqs = [null, 'Откроется на ур. 2', 'Откроется на ур. 6'];

    this.els.heroesActiveSub.textContent = `Боевой микс: ${mix.squadIds.length}/${unlockedSlots} · ${mix.synergyLabel}`;
    this.els.heroesBpVal.textContent = formatBigNumber(save.blueprints || 0);

    // 3-слотовая панель «БОЕВОЙ МИКС»
    if (this.els.squadMixPanel) {
      const synergyClass = mix.hasMythic ? 'mythic' : mix.hasLegendary ? 'legendary' : mix.squadIds.length >= 3 ? 'triple' : mix.squadIds.length === 2 ? 'duo' : 'solo';
      const slotsHtml = [0, 1, 2]
        .map((idx) => {
          const roleLabel = slotLabels[idx];
          const isUnlockedSlot = idx < unlockedSlots;
          const heroInSlot = mix.heroes[idx] || null;

          if (!isUnlockedSlot) {
            return `
              <div class="mix-slot locked">
                <span class="mix-slot-role">${roleLabel}</span>
                <span class="mix-slot-lock-ico">${ICONS.lock}</span>
                <span class="mix-slot-lock-txt">${slotUnlockReqs[idx]}</span>
              </div>
            `;
          }

          if (!heroInSlot) {
            return `
              <div class="mix-slot empty">
                <span class="mix-slot-role">${roleLabel}</span>
                <span class="mix-slot-plus">+</span>
                <span class="mix-slot-empty-txt">Свободно</span>
              </div>
            `;
          }

          const rColor = HERO_RARITY_COLORS[heroInSlot.rarity] || heroInSlot.rarityColor || '#38bdf8';
          const tierCls = heroInSlot.rarity >= 4 ? 'rarity-mythic' : heroInSlot.rarity >= 3 ? 'rarity-legendary' : '';
          const spriteSrc = `./sprites/${escapeHtml(heroInSlot.spriteKey)}.png`;
          const canRemove = mix.squadIds.length > 1;

          return `
            <button
              type="button"
              class="mix-slot occupied ${tierCls}"
              style="--rarity-color: ${rColor};"
              ${canRemove ? `data-toggle-hero-squad="${escapeHtml(heroInSlot.id)}" title="Убрать из микса"` : 'disabled'}
            >
              <span class="mix-slot-role">${roleLabel}</span>
              <span class="mix-slot-thumb">
                <img class="mix-slot-img" src="${spriteSrc}" alt="${escapeHtml(heroInSlot.name)}" draggable="false" />
              </span>
              <span class="mix-slot-name">${escapeHtml(heroInSlot.name)}</span>
            </button>
          `;
        })
        .join('');

      this.els.squadMixPanel.innerHTML = `
        <div class="squad-mix-head">
          <span class="squad-mix-title">${ICONS.squad}<span>БОЕВОЙ МИКС</span></span>
          <span class="mix-synergy-pill ${synergyClass}">${escapeHtml(mix.synergyLabel)}</span>
        </div>
        <div class="squad-mix-slots">${slotsHtml}</div>
        <div class="mix-tip-bar">
          <span class="mix-tip-ico">${ICONS.bolt}</span>
          <span>Ворота ×2 клонируют весь микс по классам!</span>
        </div>
      `;
    }

    // Карточки всех 8 героев (включая Легендарных и Мифических)
    this.els.heroesGrid.innerHTML = heroes
      .map((h) => {
        const rarityColor = HERO_RARITY_COLORS[h.rarity] || h.rarityColor || '#94a3b8';
        const dmgPct = Math.round((h.damageMult - 1) * 100);
        const spriteSrc = `./sprites/${escapeHtml(h.spriteKey)}.png`;
        const effectiveTier = Math.max(h.rarity || 0, h.baseRarity || 0);
        const isMythic = effectiveTier >= 4;
        const isLegendary = !isMythic && effectiveTier >= 3;
        const tierCls = isMythic ? 'rarity-mythic' : isLegendary ? 'rarity-legendary' : '';
        const vfxLabel = HERO_VFX_BADGES[h.skillType] || '';
        const vfxBadgeHtml = vfxLabel
          ? `<div class="hero-vfx-row"><span class="hero-vfx-badge ${tierCls}">${escapeHtml(vfxLabel)}</span></div>`
          : '';
        const slotBadge =
          h.inSquad && h.squadSlotIndex >= 0
            ? `<span class="hero-slot-badge">${slotLabels[h.squadSlotIndex] || 'В МИКСЕ'}</span>`
            : '';

        let actionsHtml = '';
        if (!h.unlocked) {
          const reqParts = [];
          if (!h.levelMet) reqParts.push(`Сектор ${h.minLevel}+`);
          reqParts.push(`${formatBigNumber(h.unlockBp)} черт.`);
          const reqNoteHtml = !h.levelMet
            ? `<div class="hero-req-note">${ICONS.lock}<span>Нужен Сектор ${h.minLevel}+ и ${formatBigNumber(h.unlockBp)} черт.</span></div>`
            : '';

          actionsHtml = `
            ${reqNoteHtml}
            <button
              type="button"
              class="cta-btn ${h.canUnlock ? 'cta-emerald' : 'cta-slate'} hero-act-btn hero-unlock-btn"
              data-upgrade-hero="${escapeHtml(h.id)}"
              ${h.canUnlock ? '' : 'disabled'}
            >
              <span class="hero-btn-ico">${h.levelMet ? ICONS.blueprint : ICONS.lock}</span>
              <span>${h.levelMet ? `ОТКРЫТЬ (${formatBigNumber(h.unlockBp)} черт.)` : `СЕКТОР ${h.minLevel}+ · ${formatBigNumber(h.unlockBp)} черт.`}</span>
            </button>
          `;
        } else {
          let mixBtn = '';
          if (!h.inSquad) {
            mixBtn = `
              <button type="button" class="cta-btn cta-emerald hero-act-btn btn-in-mix" data-toggle-hero-squad="${escapeHtml(h.id)}">
                <span>В МИКС</span>
              </button>
            `;
          } else if (mix.squadIds.length > 1) {
            mixBtn = `
              <button type="button" class="cta-btn cta-slate hero-act-btn btn-remove-mix" data-toggle-hero-squad="${escapeHtml(h.id)}">
                <span class="hero-btn-ico">${ICONS.check}</span>
                <span>УБРАТЬ</span>
              </button>
            `;
          } else {
            mixBtn = `<span class="hero-active-pill">${ICONS.check}<span>В ОТРЯДЕ ✓</span></span>`;
          }

          const upgradeBtn = h.isMaxLevel
            ? `<button type="button" class="cta-btn cta-slate hero-act-btn" disabled><span>МАКС. УР.</span></button>`
            : `<button type="button" class="cta-btn ${h.canUpgrade ? 'cta-gold' : 'cta-slate'} hero-act-btn" data-upgrade-hero="${escapeHtml(h.id)}" ${h.canUpgrade ? '' : 'disabled'}>
                 <span>УСИЛИТЬ</span>
                 <span class="hero-btn-ico">${ICONS.coin}</span>
                 <span>${formatBigNumber(h.upgradeCoinCost)}</span>
               </button>`;

          let evolveHtml = '';
          if (h.isMaxRarity) {
            evolveHtml = `<span class="hero-evolve-max">МИФ. МАКС.</span>`;
          } else if (h.canEvolve) {
            evolveHtml = `
              <button type="button" class="cta-btn cta-crimson hero-evolve-btn ready" data-evolve-hero="${escapeHtml(h.id)}">
                <span class="hero-btn-ico">${ICONS.sparkle}</span>
                <span>РАНГ → ${escapeHtml(h.nextRarityName)} (${formatBigNumber(h.evolveBpCost)} черт.)</span>
              </button>
            `;
          } else {
            evolveHtml = `
              <button type="button" class="hero-evolve-progress" data-evolve-hero="${escapeHtml(h.id)}" disabled>
                <span class="hero-btn-ico">${ICONS.blueprint}</span>
                <span>Ранг: Ур. ${h.level}/${h.evolveRequiredLevel} · ${formatBigNumber(h.evolveBpCost)} черт.</span>
              </button>
            `;
          }

          actionsHtml = `
            <div class="hero-btn-row">
              ${mixBtn}
              ${upgradeBtn}
            </div>
            ${evolveHtml}
          `;
        }

        return `
          <div class="hero-card ${h.unlocked ? 'unlocked' : 'locked'} ${h.inSquad ? 'is-active in-squad' : ''} ${tierCls}" style="--rarity-color: ${rarityColor};">
            <div class="hero-card-main">
              <div class="hero-sprite-frame ${tierCls}">
                <img class="hero-sprite-img" src="${spriteSrc}" alt="${escapeHtml(h.name)}" />
                ${slotBadge}
                ${h.unlocked ? `<span class="hero-lvl-tag">Ур. ${h.level}</span>` : `<span class="hero-lock-tag">${ICONS.lock}</span>`}
              </div>

              <div class="hero-info-col">
                <div class="hero-name-row">
                  <span class="hero-name">${escapeHtml(h.name)}</span>
                  <span class="hero-rarity-badge ${tierCls}">${escapeHtml(h.rarityName)}</span>
                </div>
                <div class="hero-role-row">
                  <span class="hero-role">${escapeHtml(h.role)}</span>
                  <span class="hero-dmg-pill">+${dmgPct}% урон</span>
                </div>
                ${vfxBadgeHtml}
                <div class="hero-skill-desc">${escapeHtml(h.skill)}</div>
              </div>
            </div>

            <div class="hero-actions-wrap">
              ${actionsHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  _renderGuidedAction(save) {
    const action = getNextRecommendedAction(save, this.currentMenuLevel);
    const shouldShow = action && (action.tab !== 'battle' || action.targetId === 'raid');

    if (!shouldShow) {
      this.els.guidedActionPill.dataset.hasAction = '0';
      this.els.guidedActionPill.classList.add('hidden');
      this.els.guidedActionPill.classList.remove('urgent');
      return;
    }

    const prefixMap = {
      base: 'База',
      heroes: 'Герои',
      upgrades: 'Арсенал',
      missions: 'Миссии',
      battle: 'Рейд'
    };
    const iconMap = {
      base: ICONS.base,
      heroes: ICONS.heroes,
      upgrades: ICONS.upgrades,
      missions: ICONS.missions,
      battle: ICONS.raid
    };

    const prefix = action.targetId === 'raid' ? 'Рейд' : prefixMap[action.tab] || 'Совет';
    const ico = action.targetId === 'raid' ? ICONS.raid : iconMap[action.tab] || ICONS.sparkle;

    this.els.guidedActionPill.dataset.hasAction = '1';
    this.els.guidedActionPill.dataset.guidedTab = action.tab;
    this.els.guidedActionPill.dataset.guidedTarget = action.targetId || '';
    this.els.guidedActionIco.innerHTML = ico;
    this.els.guidedActionText.textContent = `${prefix} · ${action.label}`;
    this.els.guidedActionPill.classList.toggle('urgent', Boolean(action.urgent));
    this.els.guidedActionPill.classList.toggle('hidden', this.activeTab !== 'battle');
  }

  showMenu(state) {
    const { save, levelConfig, power } = state;
    this.lastMenuState = state;
    this._hideAllModals();
    this._clearHintTimer();
    this.els.hud.classList.add('hidden');
    this.els.hudHint.classList.add('hidden');
    this.els.menu.classList.remove('hidden');

    this.currentMenuLevel = save.level;
    const unlocked = Math.max(save.unlockedLevel || 1, save.bestLevel || 1, save.level || 1);
    this.maxSelectableLevel = Math.min(MAX_LEVEL, Math.max(4, unlocked));

    const rank = state.rank || getRankInfo(save.xp || 0);
    const dailyReady = typeof state.dailyReady === 'boolean' ? state.dailyReady : canClaimDaily(save);
    const preview = getLevelPreviewInfo(save.level);
    const diff = getLevelDifficultyInfo(save.level, save);
    const stars = getLevelStars(save, save.level);
    const raid = getRaidInfo(save);

    this.setMuted(save.muted);
    const activeHeroKey = save.activeHero || 'default';
    if (this.els.menuAvatarFrame) this.els.menuAvatarFrame.dataset.hero = activeHeroKey;
    if (this.els.hudAvatarFrame) this.els.hudAvatarFrame.dataset.hero = activeHeroKey;
    this.els.menuAvatarLevel.textContent = `УР. ${save.level}`;
    this.els.menuRankMini.textContent = rank.title;
    this.els.menuCoins.textContent = formatBigNumber(save.coins);
    this.els.menuBlueprints.textContent = formatBigNumber(save.blueprints || 0);

    const computedPower = typeof power === 'number' ? power : getPlayerPower(save);
    this.els.menuPower.textContent = formatBigNumber(computedPower);

    // Боевая консоль: Сектор, Локация/Биом, Звёзды, Хард-тег, Босс
    this.els.menuLevelLabel.textContent = `УР. ${save.level} / ${MAX_LEVEL} · ${levelConfig?.name || preview.name}`;
    this.els.menuLevelStars.innerHTML = renderStarsHtml(stars, 3);

    const themeKey = levelConfig?.theme || preview.theme || 'highway';
    const locMeta = LOCATION_THEME_META[themeKey] || LOCATION_THEME_META.highway;
    const locName = levelConfig?.locationName || preview.locationName || getLocationName(themeKey) || locMeta.label;
    const zoneName = levelConfig?.zoneName || preview.zoneName || '';

    if (this.els.menuLocationPill) {
      this.els.menuLocationPill.dataset.theme = themeKey;
      if (locMeta.accent) {
        this.els.menuLocationPill.style.setProperty('--loc-accent', locMeta.accent);
      }
    }
    if (this.els.menuLocationIco) {
      this.els.menuLocationIco.textContent = locMeta.icon;
    }
    if (this.els.menuLocationName) {
      this.els.menuLocationName.textContent = locName;
    }
    if (this.els.menuLocationSep) {
      this.els.menuLocationSep.classList.toggle('hidden', !zoneName);
    }
    if (this.els.menuLocationZone) {
      this.els.menuLocationZone.textContent = zoneName;
      this.els.menuLocationZone.classList.toggle('hidden', !zoneName);
    }

    const todId = levelConfig?.timeOfDay || preview.timeOfDay || 'day';
    const todIcon = levelConfig?.timeOfDayIcon || preview.timeOfDayIcon || '☀️';
    const todName = levelConfig?.timeOfDayName || preview.timeOfDayName || 'День';
    const weatherId = levelConfig?.weather || preview.weather || 'clear';
    const weatherIcon = levelConfig?.weatherIcon || preview.weatherIcon || '☀️';
    const weatherName = levelConfig?.weatherName || preview.weatherName || 'Ясно';

    if (this.els.menuTimeChip) {
      this.els.menuTimeChip.dataset.tod = todId;
    }
    if (this.els.menuTimeIco) {
      this.els.menuTimeIco.textContent = todIcon;
    }
    if (this.els.menuTimeName) {
      this.els.menuTimeName.textContent = todName;
    }
    if (this.els.menuWeatherChip) {
      this.els.menuWeatherChip.dataset.weather = weatherId;
    }
    if (this.els.menuWeatherIco) {
      this.els.menuWeatherIco.textContent = weatherIcon;
    }
    if (this.els.menuWeatherName) {
      this.els.menuWeatherName.textContent = weatherName;
    }

    const bossMeta = BOSS_TYPE_META[preview.bossType] || BOSS_TYPE_META.titan;
    const bossSubtitle = preview.bossSubtitle || bossMeta.subtitle;
    this.els.menuBossTag.textContent = `БОСС: ${preview.bossName} · ${bossSubtitle}`;
    if (this.els.menuBossPill && bossMeta.accent) {
      this.els.menuBossPill.style.setProperty('--boss-accent', bossMeta.accent);
    }
    this.els.btnLevelPrev.disabled = save.level <= 1;
    this.els.btnLevelNext.disabled = save.level >= this.maxSelectableLevel;

    // Hard-Level Badge (Ветеран / Легенда / Мифик)
    if (this.els.menuHardBadge) {
      const hardInfo = getLevelHardTier(save.level);
      if (hardInfo.tier === 'mythic') {
        this.els.menuHardBadge.textContent = `ХАРД · МИФИК (БОСС ×${hardInfo.bossMult.toFixed(1)})`;
        this.els.menuHardBadge.className = 'hard-tier-badge mythic';
      } else if (hardInfo.tier === 'legendary') {
        this.els.menuHardBadge.textContent = `ХАРД · ЛЕГЕНДА (БОСС ×${hardInfo.bossMult.toFixed(1)})`;
        this.els.menuHardBadge.className = 'hard-tier-badge legendary';
      } else if (hardInfo.tier === 'veteran') {
        this.els.menuHardBadge.textContent = 'ВЕТЕРАН';
        this.els.menuHardBadge.className = 'hard-tier-badge veteran';
      } else {
        this.els.menuHardBadge.textContent = '';
        this.els.menuHardBadge.className = 'hard-tier-badge hidden';
      }
    }

    // Компактная плашка активного Боевого Микса
    if (this.els.battleMixPill) {
      const mix = getSquadMixInfo(save);
      const portraitsHtml = mix.heroes
        .map((h) => {
          const rColor = HERO_RARITY_COLORS[h.rarity] || h.rarityColor || '#38bdf8';
          return `<span class="battle-mix-portrait" style="--rarity-color: ${rColor};"><img src="./sprites/${escapeHtml(h.spriteKey)}.png" alt="${escapeHtml(h.name)}" draggable="false" /></span>`;
        })
        .join('');
      const synClass = mix.hasMythic ? 'mythic' : mix.hasLegendary ? 'legendary' : '';
      this.els.battleMixPill.innerHTML = `
        <span class="battle-mix-left">
          <span class="battle-mix-portraits">${portraitsHtml}</span>
          <span class="battle-mix-lbl">МИКС ${mix.squadIds.length}/${mix.unlockedSlots}</span>
        </span>
        <span class="battle-mix-syn ${synClass}">${escapeHtml(mix.synergyLabel)}</span>
      `;
    }

    // Сравнение мощи
    this.els.cmpPlayerPower.textContent = formatBigNumber(diff.playerPower);
    this.els.cmpRecPower.textContent = formatBigNumber(diff.recommendedPower);
    this.els.cmpDiffPill.textContent = diff.label;
    this.els.cmpDiffPill.className = `diff-pill ${diff.status}`;
    this.els.powerCompareBar.dataset.status = diff.status;
    this.els.powerCompareBar.classList.toggle('clickable', diff.status === 'hard');
    this.els.powerCompareBar.title = diff.hint;

    // Тактические перки
    this._renderPerkStrip(save);

    // Боковые плавающие кнопки: Патруль, Рейд, 7-Day, Сундук
    this.updatePatrol(save);

    this.els.battleRaidAttempts.textContent = `${raid.attemptsLeft}/${raid.maxAttempts}`;
    this.els.battleRaidLeague.textContent = raid.league.name;
    this.els.battleRaidLeague.style.setProperty('--league-color', raid.league.color);
    this.els.battleRaidBtn.classList.toggle('ready', raid.canRaid);
    this.els.battleRaidBtn.classList.toggle('depleted', !raid.canRaid);
    this.els.battleRaidBtn.title = `Рейд на Левиафана · Лига: ${raid.league.name} · Попыток: ${raid.attemptsLeft}/${raid.maxAttempts}`;

    const chestProg = Math.min(3, save.chestProgress || 0);
    const chestReady = chestProg >= 3;
    this.els.battleChestText.textContent = chestReady ? 'СУНДУК!' : `СУНДУК ${chestProg}/3`;
    this.els.battleChestFill.style.width = `${Math.round((chestProg / 3) * 100)}%`;
    this.els.battleChestPill.classList.toggle('ready', chestReady);

    const nextDay = ((save.daily?.streak || 0) % DAILY_REWARDS.length) + 1;
    const dailyBonusAmount = getDailyRewardAmount(dailyReady ? nextDay : Math.max(1, save.daily?.streak || 1), save);
    this.els.battleDailyBtn.classList.toggle('ready', dailyReady);
    this.els.battleDailyBtn.classList.toggle('claimed-today', !dailyReady);
    this.els.battleDailyText.textContent = dailyReady ? `ДЕНЬ ${nextDay}` : `ДЕНЬ ${Math.max(1, save.daily?.streak || 1)}`;
    this.els.battleDailyBtn.title = `Ежедневный бонус: +${formatBigNumber(dailyBonusAmount)}`;

    // Умная подсказка следующего шага
    this._renderGuidedAction(save);

    // Уведомления на 5-вкладочном доке
    const hasAffordableBuilding = OUTPOST_BUILDINGS.some(
      (b) => getOutpostBuildingInfo(save, b.id).canAfford
    );
    const hasHeroAction = HERO_DEFS.some((def) => {
      const h = getHeroInfo(save, def.id);
      return h.canUnlock || h.canUpgrade || h.canEvolve;
    });
    const hasAffordableUpgrade = UPGRADE_DEFS.some((def) => {
      const info = getUpgradeInfo(save, def.key);
      return !info.isMax && save.coins >= info.cost;
    });
    const hasReadyMission =
      Array.isArray(save.missions) &&
      save.missions.some((m) => !m.claimed && m.progress >= m.target);
    const hasMissionAlert = dailyReady || chestReady || hasReadyMission;

    this.els.badgeBase.classList.toggle('hidden', !hasAffordableBuilding);
    this.els.badgeHeroes.classList.toggle('hidden', !hasHeroAction);
    this.els.badgeUpgrades.classList.toggle('hidden', !hasAffordableUpgrade);
    this.els.badgeMissions.classList.toggle('hidden', !hasMissionAlert);

    this._renderBaseTab(save);
    this._renderHeroesTab(save);
    this._renderUpgradesTab(save, rank);
    this._renderMissionsTab(save);
    this._renderLoreTab(save);
    this.setMissionsSubTab(this.missionsSubTab);

    this.setActiveTab(this.activeTab);
  }

  showHud(initialHud = {}) {
    this._hideAllModals();
    this.els.menu.classList.add('hidden');
    this.els.hud.classList.remove('hidden');

    this.lastPower = 0;
    this.lastCombo = 0;
    this._lastDroneCount = 0;
    this._lastDroneShieldReady = false;
    const isRaid = Boolean(initialHud.raidMode);
    this.els.hudProgressWrap.classList.toggle('hidden', isRaid);
    this.els.hudRaidBar.classList.toggle('hidden', !isRaid);

    this.updateHud({
      overdriveCharge: 0,
      overdriveActive: false,
      combo: 0,
      droneCount: 0,
      droneShieldReady: false,
      ...initialHud
    });

    this._clearHintTimer();
    if (!isRaid && initialHud.level === 1) {
      this.els.hudHint.classList.remove('hidden');
      this.hintTimer = setTimeout(() => {
        this.els.hudHint.classList.add('hidden');
        this.hintTimer = null;
      }, 3000);
    } else {
      this.els.hudHint.classList.add('hidden');
    }
  }

  setHudDroneCount(count, shieldReady = false) {
    const safeCount = Math.max(0, Math.floor(Number(count) || 0));
    const hasShield = Boolean(shieldReady);
    this._lastDroneCount = safeCount;
    this._lastDroneShieldReady = hasShield;

    if (!this.els.hudDrone) return;
    const visible = safeCount > 0;
    this.els.hudDrone.classList.toggle('hidden', !visible);
    if (visible) {
      this.els.hudDroneText.textContent = `БПЛА ×${safeCount}`;
      this.els.hudDroneShield.classList.toggle('hidden', !hasShield);
      this.els.hudDrone.classList.toggle('shield-ready', hasShield);
    } else {
      this.els.hudDroneShield.classList.add('hidden');
      this.els.hudDrone.classList.remove('shield-ready');
    }
  }

  updateHud(hud = {}) {
    if (typeof hud.raidMode === 'boolean') {
      this.els.hudProgressWrap.classList.toggle('hidden', hud.raidMode);
      this.els.hudRaidBar.classList.toggle('hidden', !hud.raidMode);
      if (hud.raidMode) {
        this.els.hudLevel.textContent = 'РЕЙД';
      }
    }
    if (hud.raidMode) {
      const timeVal = hud.raidTimeLeft ?? hud.raidTimer ?? hud.timeLeft;
      if (typeof timeVal === 'number') {
        const clampedTime = Math.max(0, timeVal);
        this.els.hudRaidTimer.textContent = `${clampedTime.toFixed(1)}с`;
        this.els.hudRaidBar.classList.toggle('urgent', clampedTime <= 10);
      }
      const dmgVal = hud.raidDamage ?? hud.totalDamage;
      if (typeof dmgVal === 'number') {
        this.els.hudRaidDamage.textContent = formatBigNumber(dmgVal);
      }
    } else if (typeof hud.level === 'number') {
      this.els.hudLevel.textContent = `УР. ${hud.level}`;
    }
    if (typeof hud.progress === 'number') {
      const clamped = Math.max(0, Math.min(1, hud.progress));
      this.els.hudProgress.style.width = `${(clamped * 100).toFixed(1)}%`;
    }
    if (typeof hud.bossHp === 'number') {
      this.els.hudProgressWrap.classList.toggle('boss-active', hud.bossHp > 0);
    }
    if (typeof hud.coins === 'number') {
      this.els.hudCoins.textContent = formatBigNumber(hud.coins);
    }
    if (typeof hud.power === 'number') {
      const nextPower = Math.max(0, Math.round(hud.power));
      this.els.hudPower.textContent = formatBigNumber(nextPower);
      if (this.lastPower > 0 && nextPower > this.lastPower) {
        this.els.hudPowerPill.classList.remove('power-bump');
        void this.els.hudPowerPill.offsetWidth;
        this.els.hudPowerPill.classList.add('power-bump');
        if (this.powerBumpTimer) clearTimeout(this.powerBumpTimer);
        this.powerBumpTimer = setTimeout(() => {
          this.els.hudPowerPill.classList.remove('power-bump');
          this.powerBumpTimer = null;
        }, 280);
      }
      this.lastPower = nextPower;
    }
    if (typeof hud.squadCount === 'number') {
      this.els.hudSquadNum.textContent = String(hud.squadCount);
    } else if (typeof hud.squad === 'number') {
      this.els.hudSquadNum.textContent = String(hud.squad);
    }
    if (hud.weaponName) {
      this.els.hudWeaponName.textContent = hud.weaponName;
    }
    if (typeof hud.hasMoto === 'boolean') {
      this.els.hudMoto.classList.toggle('hidden', !hud.hasMoto);
    }
    if (typeof hud.hasHeli === 'boolean') {
      this.els.hudHeli.classList.toggle('hidden', !hud.hasHeli);
    }
    if (typeof hud.droneCount === 'number' || typeof hud.droneShieldReady === 'boolean') {
      const nextCount = typeof hud.droneCount === 'number' ? hud.droneCount : this._lastDroneCount;
      const nextShield =
        typeof hud.droneShieldReady === 'boolean' ? hud.droneShieldReady : this._lastDroneShieldReady;
      this.setHudDroneCount(nextCount, nextShield);
    }

    if (typeof hud.combo === 'number') {
      const combo = Math.max(0, Math.floor(hud.combo));
      if (combo >= 3) {
        this.els.hudCombo.classList.remove('hidden');
        this.els.hudComboText.textContent = `×${combo} КОМБО!`;
        if (combo > this.lastCombo) {
          this.els.hudCombo.classList.remove('combo-pop');
          void this.els.hudCombo.offsetWidth;
          this.els.hudCombo.classList.add('combo-pop');
          if (this.comboPopTimer) clearTimeout(this.comboPopTimer);
          this.comboPopTimer = setTimeout(() => {
            this.els.hudCombo.classList.remove('combo-pop');
            this.comboPopTimer = null;
          }, 220);
        }
      } else {
        this.els.hudCombo.classList.add('hidden');
      }
      this.lastCombo = combo;
    }

    if (typeof hud.overdriveCharge === 'number' || typeof hud.overdriveActive === 'boolean') {
      const charge = Math.max(0, Math.min(100, Math.round(hud.overdriveCharge ?? 0)));
      const active = Boolean(hud.overdriveActive);
      const ready = !active && charge >= 100;

      this.els.hudOverdrive.style.setProperty('--od-pct', `${active ? 100 : charge}%`);
      this.els.hudOverdrive.classList.toggle('ready', ready);
      this.els.hudOverdrive.classList.toggle('active', active);
      this.els.hudOverdrive.disabled = !ready;

      if (active) {
        const secs = typeof hud.overdriveTimer === 'number' ? Math.ceil(hud.overdriveTimer) : '';
        this.els.hudOverdriveLabel.textContent = 'АКТИВНО!';
        this.els.hudOverdrivePct.textContent = secs ? `${secs}с` : 'MAX';
      } else if (ready) {
        this.els.hudOverdriveLabel.textContent = 'ПЕРЕГРУЗКА';
        this.els.hudOverdrivePct.textContent = 'ЖМИ!';
      } else {
        this.els.hudOverdriveLabel.textContent = 'ПЕРЕГРУЗКА';
        this.els.hudOverdrivePct.textContent = `${charge}%`;
      }
    }
  }

  showPause(visible) {
    this.els.pauseModal.classList.toggle('hidden', !visible);
  }

  _formatChestNote(result) {
    const prog = Math.min(3, result.chestProgress ?? 0);
    const delta = result.chestDelta ?? 0;
    if (prog >= 3) {
      return `Сундук снабжения ГОТОВ (3/3)! Забери в «МИССИИ»`;
    }
    if (delta > 0) {
      return `Сундук снабжения: ${prog}/3 (+${delta})`;
    }
    return `Сундук снабжения: ${prog}/3`;
  }

  showVictory(result = {}) {
    this._hideAllModals();
    this._clearHintTimer();
    this.els.hudHint.classList.add('hidden');

    const coins = result.coinsEarned ?? result.coins ?? 0;
    const blueprints = result.blueprintsEarned ?? result.blueprints ?? 0;
    const squad = result.squadCount ?? result.survivors ?? 0;
    const xp = result.xpGained ?? 0;
    const kills = result.kills ?? 0;
    const earnedStars = Math.max(1, Math.min(3, result.earnedStars ?? 1));
    const newStarsBonus = result.newStarsBonus ?? 0;

    this.els.victoryStars.innerHTML = renderStarsHtml(earnedStars, 3);
    if (this.els.victoryStarChecklist) {
      const breakdown =
        Array.isArray(result.starBreakdown) && result.starBreakdown.length > 0
          ? result.starBreakdown
          : [
              { star: 1, label: 'Пройти сектор', met: earnedStars >= 1 },
              { star: 2, label: 'Отряд в финале', met: earnedStars >= 2 },
              { star: 3, label: 'Максимум выживших', met: earnedStars >= 3 }
            ];
      this.els.victoryStarChecklist.innerHTML = breakdown
        .slice(0, 3)
        .map((item, idx) => {
          const met = Boolean(item?.met);
          const label = item?.label || `Звезда ${item?.star || idx + 1}`;
          return `
            <div class="star-check-item ${met ? 'met' : 'unmet'}">
              <span class="star-check-mark" aria-hidden="true">${met ? '✓' : '○'}</span>
              <span class="star-check-label">${escapeHtml(label)}</span>
            </div>
          `;
        })
        .join('');
    }
    if (newStarsBonus > 0) {
      this.els.victoryStarBonus.classList.remove('hidden');
      this.els.victoryStarBonusText.textContent = `+${formatBigNumber(newStarsBonus)} бонус за звёзды!`;
    } else {
      this.els.victoryStarBonus.classList.add('hidden');
    }

    this.els.victoryCoins.textContent = `+${formatBigNumber(coins)}`;
    this.els.victoryBlueprints.textContent = `+${formatBigNumber(blueprints)} черт.`;
    this.els.victoryXp.textContent = `+${formatBigNumber(xp)}`;
    this.els.victoryKills.textContent = `${formatBigNumber(kills)}`;
    this.els.victorySquad.textContent = `${squad}`;
    this.els.victoryChestText.textContent = this._formatChestNote(result);

    if (result.rankedUp && result.newRank) {
      this.els.victoryRankup.classList.remove('hidden');
      this.els.victoryRankupTitle.textContent = `НОВОЕ ЗВАНИЕ: ${result.newRank.title}!`;
      this.els.victoryRankupSub.textContent = result.newRank.bonusText || '';
    } else {
      this.els.victoryRankup.classList.add('hidden');
    }

    if (this.els.btnVictoryDoubleCoins) {
      const canDouble = coins > 0;
      this.els.btnVictoryDoubleCoins.classList.toggle('hidden', !canDouble);
      this.els.btnVictoryDoubleCoins.classList.remove('claimed');
      this.els.btnVictoryDoubleCoins.disabled = !canDouble;
      if (this.els.btnVictoryDoubleCoinsText) {
        this.els.btnVictoryDoubleCoinsText.textContent = `×2 МОНЕТЫ (+${formatBigNumber(coins)}) · РЕКЛАМА`;
      }
    }

    this.els.victoryModal.classList.remove('hidden');
  }

  showDefeat(result = {}) {
    this._hideAllModals();
    this._clearHintTimer();
    this.els.hudHint.classList.add('hidden');

    const coins = result.coinsEarned ?? result.coins ?? 0;
    const xp = result.xpGained ?? 0;
    const kills = result.kills ?? 0;

    this.els.defeatCoins.textContent = `+${formatBigNumber(coins)}`;
    this.els.defeatXp.textContent = `+${formatBigNumber(xp)}`;
    this.els.defeatKills.textContent = `${formatBigNumber(kills)}`;
    this.els.defeatChestText.textContent = this._formatChestNote(result);

    if (result.rankedUp && result.newRank) {
      this.els.defeatRankup.classList.remove('hidden');
      this.els.defeatRankupTitle.textContent = `НОВОЕ ЗВАНИЕ: ${result.newRank.title}!`;
      this.els.defeatRankupSub.textContent = result.newRank.bonusText || '';
    } else {
      this.els.defeatRankup.classList.add('hidden');
    }

    if (this.els.btnDefeatDoubleCoins) {
      const canDouble = coins > 0;
      this.els.btnDefeatDoubleCoins.classList.toggle('hidden', !canDouble);
      this.els.btnDefeatDoubleCoins.classList.remove('claimed');
      this.els.btnDefeatDoubleCoins.disabled = !canDouble;
      if (this.els.btnDefeatDoubleCoinsText) {
        this.els.btnDefeatDoubleCoinsText.textContent = `×2 МОНЕТЫ (+${formatBigNumber(coins)}) · РЕКЛАМА`;
      }
    }

    this.els.defeatModal.classList.remove('hidden');
  }

  markDoubleCoinsClaimed(modalType, newTotalCoins) {
    const isDefeat = modalType === 'defeat';
    const btn = isDefeat ? this.els.btnDefeatDoubleCoins : this.els.btnVictoryDoubleCoins;
    const textEl = isDefeat ? this.els.btnDefeatDoubleCoinsText : this.els.btnVictoryDoubleCoinsText;
    const coinsEl = isDefeat ? this.els.defeatCoins : this.els.victoryCoins;

    if (btn) {
      btn.disabled = true;
      btn.classList.add('claimed');
    }
    if (textEl) {
      textEl.textContent = '×2 ПОЛУЧЕНО ✓';
    }
    if (coinsEl && typeof newTotalCoins === 'number') {
      coinsEl.textContent = `+${formatBigNumber(newTotalCoins)}`;
    }
  }

  showAdPreview({ type = 'interstitial', durationSec = 3, rewardType = null, onComplete, onCancel } = {}) {
    const overlay = document.getElementById('ad-overlay');
    if (!overlay) {
      onComplete?.();
      return;
    }

    if (this._adCleanup) {
      this._adCleanup();
      this._adCleanup = null;
    }

    const badgeEl = document.getElementById('ad-badge');
    const countdownEl = document.getElementById('ad-countdown');
    const titleEl = document.getElementById('ad-title');
    const subtitleEl = document.getElementById('ad-subtitle');
    const fillEl = document.getElementById('ad-progress-fill');
    const btnEl = document.getElementById('ad-continue-btn');
    const btnTextEl = document.getElementById('ad-continue-text');

    const totalSec = Math.max(1, Math.round(Number(durationSec) || 3));
    if (badgeEl) badgeEl.textContent = 'РЕКЛАМНАЯ ПАУЗА · SDK-ЗАГЛУШКА (AdMob / Yandex)';

    if (type === 'rewarded') {
      if (titleEl) {
        titleEl.textContent =
          rewardType === 'double_coins' ? '×2 МОНЕТЫ ЗА БОЙ' : 'БОНУСНАЯ НАГРАДА';
      }
      if (subtitleEl) subtitleEl.textContent = 'Досмотрите ролик до конца для получения награды';
    } else {
      if (titleEl) titleEl.textContent = 'РЕКЛАМНАЯ ПАУЗА';
      if (subtitleEl) subtitleEl.textContent = 'Продолжение игры сразу после таймера';
    }

    if (countdownEl) countdownEl.textContent = String(totalSec);
    if (fillEl) {
      fillEl.style.transition = 'none';
      fillEl.style.width = '0%';
    }
    if (btnEl) btnEl.disabled = true;
    if (btnTextEl) btnTextEl.textContent = `ПОДОЖДИТЕ ${totalSec}с...`;

    overlay.classList.remove('hidden');

    let remaining = totalSec;
    let finished = false;
    let tickInterval = null;
    let autoCloseTimer = null;
    let rafId = null;

    // Плавная анимация прогресс-бара
    if (fillEl) void fillEl.offsetWidth;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (finished || !fillEl) return;
      fillEl.style.transition = `width ${totalSec}s linear`;
      fillEl.style.width = '100%';
    });

    const cleanup = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (tickInterval) {
        clearInterval(tickInterval);
        tickInterval = null;
      }
      if (autoCloseTimer) {
        clearTimeout(autoCloseTimer);
        autoCloseTimer = null;
      }
      if (btnEl) btnEl.removeEventListener('click', handleContinue);
      overlay.classList.add('hidden');
      this._adCleanup = null;
    };

    const finish = (cancelled = false) => {
      if (finished) return;
      finished = true;
      cleanup();
      if (cancelled) {
        onCancel?.();
      } else {
        onComplete?.();
      }
    };

    const handleContinue = () => {
      finish(false);
    };

    if (btnEl) btnEl.addEventListener('click', handleContinue);

    tickInterval = setInterval(() => {
      if (finished) {
        clearInterval(tickInterval);
        tickInterval = null;
        return;
      }
      remaining -= 1;
      if (remaining > 0) {
        if (countdownEl) countdownEl.textContent = String(remaining);
        if (btnTextEl) btnTextEl.textContent = `ПОДОЖДИТЕ ${remaining}с...`;
      } else {
        clearInterval(tickInterval);
        tickInterval = null;
        if (countdownEl) countdownEl.textContent = '✓';
        if (btnEl) btnEl.disabled = false;
        if (btnTextEl) btnTextEl.textContent = 'ПРОДОЛЖИТЬ';
        autoCloseTimer = setTimeout(() => finish(false), 320);
      }
    }, 1000);

    this._adCleanup = cleanup;
  }

  showRaidResult(result = {}) {
    this._hideAllModals();
    this._clearHintTimer();
    this.els.hudHint.classList.add('hidden');

    const totalDamage = result.totalDamage ?? result.raidDamage ?? result.damage ?? 0;
    const blueprints = result.blueprints ?? 0;
    const coins = result.coins ?? 0;
    const attemptsLeft = Math.max(0, result.attemptsLeft ?? 0);
    const league = result.league || { name: 'Бронза', color: '#cd7f32' };

    this.els.raidNewRecord.classList.toggle('hidden', !result.isNewRecord);
    this.els.raidDamage.textContent = formatBigNumber(totalDamage);
    this.els.raidLeague.textContent = `Лига: ${league.name}`;
    this.els.raidLeaguePill.style.setProperty('--league-color', league.color || '#38bdf8');
    this.els.raidBlueprints.textContent = `+${formatBigNumber(blueprints)} черт.`;
    this.els.raidCoins.textContent = `+${formatBigNumber(coins)}`;
    this.els.raidAttempts.textContent = `Попыток сегодня: ${attemptsLeft} / 3`;
    this.els.btnRaidAgain.disabled = attemptsLeft <= 0;

    this.els.raidModal.classList.remove('hidden');
  }

  showBanner(text, color = '#38bdf8') {
    if (!text) return;
    if (this.bannerTimer) {
      clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }

    const el = this.els.banner;
    const textEl = this.els.bannerText;
    textEl.textContent = String(text).toUpperCase();
    el.style.setProperty('--banner-accent', color || '#38bdf8');

    el.classList.remove('hidden', 'show');
    void el.offsetWidth;
    el.classList.add('show');

    this.bannerTimer = setTimeout(() => {
      el.classList.remove('show');
      el.classList.add('hidden');
      this.bannerTimer = null;
    }, 1650);
  }
}
