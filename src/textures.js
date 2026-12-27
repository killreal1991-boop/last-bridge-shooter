import * as THREE from 'three';

const textureCache = new Map();

// Детерминированный генератор псевдослучайных чисел (Mulberry32)
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Хеш целой решётки для тайлящегося 2D-шума
function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Бесшовный периодический 2D value-шум (идеально тайлится при RepeatWrapping)
function tileNoise2D(u, v, periodX, periodY, seed) {
  const x = ((u % 1) + 1) % 1 * periodX;
  const y = ((v % 1) + 1) % 1 * periodY;

  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);

  const x0 = ((ix % periodX) + periodX) % periodX;
  const y0 = ((iy % periodY) + periodY) % periodY;
  const x1 = (x0 + 1) % periodX;
  const y1 = (y0 + 1) % periodY;

  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);

  return lerp(lerp(n00, n10, fx), lerp(n01, n11, fx), fy);
}

// Многооктавный бесшовный fBm-шум
function tileFbm(u, v, baseX, baseY, octaves, seed) {
  let value = 0;
  let amp = 0.5;
  let norm = 0;
  let px = baseX;
  let py = baseY;

  for (let i = 0; i < octaves; i++) {
    value += tileNoise2D(u, v, px, py, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    px *= 2;
    py *= 2;
  }
  return value / norm;
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function makeTexture(canvas, options = {}) {
  const {
    isColor = true,
    wrapS = THREE.RepeatWrapping,
    wrapT = THREE.RepeatWrapping,
    anisotropy = 4,
    repeatX = 1,
    repeatY = 1
  } = options;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = anisotropy;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex) {
  const num = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#', ''), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function rgbStr(r, g, b, a = 1) {
  const rr = clamp(Math.round(r), 0, 255);
  const gg = clamp(Math.round(g), 0, 255);
  const bb = clamp(Math.round(b), 0, 255);
  return a < 1 ? `rgba(${rr},${gg},${bb},${a})` : `rgb(${rr},${gg},${bb})`;
}

function mixRgb(c1, c2, t) {
  return {
    r: lerp(c1.r, c2.r, t),
    g: lerp(c1.g, c2.g, t),
    b: lerp(c1.b, c2.b, t)
  };
}

// ============================================================================
// 1. ДОРОГА / МОСТ (Реалистичный выветренный асфальт/бронебетон и Зимний мост)
// ============================================================================

function buildAsphaltRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  // 2 мостовых пролёта на тайл с металлическими деформационными швами
  const slabRows = 2;

  // Пиксельный проход: тёмно-сланцевый выветренный асфальт/армированный бетон,
  // крупная и мелкая минеральная крошка, накатанные колеи, краевое AO у парапетов
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const macro = tileFbm(u, v, 4, 4, 4, 101);
      const med = tileFbm(u, v, 14, 14, 3, 211);
      const grit = tileNoise2D(u, v, 72, 72, 307);
      const fine = tileNoise2D(u, v, 144, 144, 353);
      const micro = hash2(x, y, 409);

      // Лёгкая тональная разница между бетонными плитами
      const rowIdx = Math.floor(v * slabRows);
      const colIdx = u < 0.5 ? 0 : 1;
      const slabShift = (hash2(colIdx, rowIdx, 137) - 0.5) * 8.0;

      // Поперечный деформационный шов между плитами
      const fy = (v * slabRows) % 1;
      const seamYDist = Math.min(fy, 1 - fy);
      const jointGap = seamYDist < 0.007 ? 1.0 : 0.0;
      const jointPlate = seamYDist < 0.032 ? 1.0 : 0.0;
      const jointEdge = clamp(1 - Math.abs(seamYDist - 0.032) / 0.009, 0, 1);

      // Продольный технологический шов по центру
      const centerDist = Math.abs(u - 0.5);
      const longSeamSoft = clamp(1 - centerDist / 0.006, 0, 1);

      // Реалистичные двойные колеи износа от шин в обеих полосах
      const wheelL1 = Math.exp(-Math.pow((u - 0.21) / 0.055, 2));
      const wheelL2 = Math.exp(-Math.pow((u - 0.36) / 0.055, 2));
      const wheelR1 = Math.exp(-Math.pow((u - 0.64) / 0.055, 2));
      const wheelR2 = Math.exp(-Math.pow((u - 0.79) / 0.055, 2));
      const laneWear = Math.max(wheelL1, wheelL2, wheelR1, wheelR2) * (0.65 + 0.35 * macro);

      // Масляные/выветренные пятна в центре полос
      const oilL = Math.exp(-Math.pow((u - 0.285) / 0.045, 2)) * smoothstep(clamp((macro - 0.42) / 0.35, 0, 1));
      const oilR = Math.exp(-Math.pow((u - 0.715) / 0.045, 2)) * smoothstep(clamp((macro - 0.44) / 0.35, 0, 1));
      const oilStain = Math.max(oilL, oilR) * 0.42;

      // Выраженное краевое AO и дорожная грязь вдоль бордюров парапетов
      const edgeDist = Math.min(u, 1 - u);
      const edgeAO = edgeDist < 0.085 ? lerp(0.62, 1.0, smoothstep(edgeDist / 0.085)) : 1.0;

      // Базовый богатый тёмно-сланцевый / угольный асфальт-бетон (#464e58 .. #68727f)
      const tone = clamp(
        0.48 +
          (macro - 0.5) * 0.52 +
          (med - 0.5) * 0.30 +
          (grit - 0.5) * 0.24 +
          (fine - 0.5) * 0.16,
        0,
        1
      );
      let r = lerp(64, 104, tone) + slabShift;
      let g = lerp(70, 110, tone) + slabShift;
      let b = lerp(79, 120, tone) + slabShift * 0.95;

      // Тёмный накатанный след шин и лёгкие пятна масла
      r -= laneWear * 13.5 + oilStain * 16.0;
      g -= laneWear * 13.5 + oilStain * 16.0;
      b -= laneWear * 12.5 + oilStain * 15.0;

      // Контрастная минеральная крошка заполнителя (светлый кварц + тёмный гранит)
      const speck = micro > 0.94 ? 22 : micro > 0.86 ? 10 : micro < 0.08 ? -16 : micro < 0.18 ? -8 : 0;
      r = (r + speck) * edgeAO;
      g = (g + speck) * edgeAO;
      b = (b + speck * 0.95) * edgeAO;

      // Тонкие выветренные микротрещины асфальта
      const crackNoise = tileFbm(u * 1.4, v * 1.4, 6, 6, 3, 521);
      const crackRidge = Math.abs(crackNoise - 0.5);
      const crackMask = crackRidge < 0.0085 && macro > 0.52 ? clamp(1 - crackRidge / 0.0085, 0, 1) * 0.65 : 0;
      r *= 1 - crackMask * 0.42;
      g *= 1 - crackMask * 0.42;
      b *= 1 - crackMask * 0.40;

      // Продольный шов
      if (longSeamSoft > 0) {
        r *= 1 - longSeamSoft * 0.18;
        g *= 1 - longSeamSoft * 0.18;
        b *= 1 - longSeamSoft * 0.16;
      }

      // Bump: глубокая фактура асфальтовой крошки + трещины + продольный шов
      let bumpVal =
        134 +
        (med - 0.5) * 38 +
        (grit - 0.5) * 62 +
        (fine - 0.5) * 44 +
        (micro - 0.5) * 42 -
        crackMask * 54 -
        longSeamSoft * 24;

      // Roughness: шероховатый асфальт, но более гладкий глянцеватый накат в колее
      let roughVal =
        222 +
        (macro - 0.5) * 24 +
        (grit - 0.5) * 22 -
        laneWear * 54 -
        oilStain * 42 +
        crackMask * 25;

      // Стальные деформационные стыки мостовых плит
      if (jointPlate > 0.5) {
        const brushed = tileNoise2D(u, v, 128, 16, 619);
        r = 76 + (brushed - 0.5) * 24 + (grit - 0.5) * 10;
        g = 84 + (brushed - 0.5) * 24 + (grit - 0.5) * 10;
        b = 95 + (brushed - 0.5) * 26 + (grit - 0.5) * 10;
        r *= edgeAO;
        g *= edgeAO;
        b *= edgeAO;
        bumpVal = 152 + (brushed - 0.5) * 18;
        roughVal = 96 + (brushed - 0.5) * 32;

        if (jointGap > 0.5) {
          r *= 0.28;
          g *= 0.30;
          b *= 0.34;
          bumpVal = 14;
          roughVal = 248;
        }
      } else if (jointEdge > 0) {
        r *= 1 - jointEdge * 0.24;
        g *= 1 - jointEdge * 0.24;
        b *= 1 - jointEdge * 0.22;
        bumpVal -= jointEdge * 38;
      }

      mData[idx] = clamp(r, 18, 225);
      mData[idx + 1] = clamp(g, 20, 228);
      mData[idx + 2] = clamp(b, 24, 232);
      mData[idx + 3] = 255;

      const bv = clamp(bumpVal, 8, 250);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;

      const rv = clamp(roughVal, 64, 252);
      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Анкерные болты вдоль стальных деформационных стыков плит
  const boltCount = 12;
  for (let row = 0; row < slabRows; row++) {
    const sy = (row / slabRows) * size;
    for (let i = 0; i < boltCount; i++) {
      const bx = ((i + 0.5) / boltCount) * size;
      for (const offsetY of [-10, 10]) {
        const by = ((sy + offsetY) % size + size) % size;

        // Тень под болтом
        mapCtx.fillStyle = 'rgba(15, 20, 28, 0.72)';
        mapCtx.beginPath();
        mapCtx.arc(bx + 0.8, by + 1.0, 3.3, 0, Math.PI * 2);
        mapCtx.fill();

        // Стальная шляпка болта
        mapCtx.fillStyle = '#9aa8b8';
        mapCtx.beginPath();
        mapCtx.arc(bx, by, 2.5, 0, Math.PI * 2);
        mapCtx.fill();

        // Выпуклость болта в bumpMap и металлический блеск в roughnessMap
        bumpCtx.fillStyle = '#f8f8f8';
        bumpCtx.beginPath();
        bumpCtx.arc(bx, by, 2.8, 0, Math.PI * 2);
        bumpCtx.fill();

        roughCtx.fillStyle = '#484848';
        roughCtx.beginPath();
        roughCtx.arc(bx, by, 2.8, 0, Math.PI * 2);
        roughCtx.fill();
      }
    }
  }

  // Чёткая, слегка потёртая дорожная разметка (янтарные боковые линии + белый центр)
  const rng = createRng(7717);
  const drawRoadPaint = (rx, ry, rw, rh, color, alpha = 0.92) => {
    mapCtx.save();
    mapCtx.fillStyle = color;
    mapCtx.globalAlpha = alpha;
    mapCtx.fillRect(rx, ry, rw, rh);

    // Реалистичные потёртости асфальта, проступающие сквозь краску
    mapCtx.fillStyle = 'rgba(54, 60, 69, 0.42)';
    const scuffCount = Math.max(16, Math.round((rw * rh) / 70));
    for (let i = 0; i < scuffCount; i++) {
      const cx = rx + rng() * rw;
      const cy = ry + rng() * rh;
      mapCtx.fillRect(cx, cy, 1.4 + rng() * 2.6, 2.0 + rng() * 5.5);
    }
    mapCtx.restore();

    bumpCtx.fillStyle = 'rgba(196, 196, 196, 0.42)';
    bumpCtx.fillRect(rx, ry, rw, rh);

    roughCtx.fillStyle = 'rgba(138, 138, 138, 0.62)';
    roughCtx.fillRect(rx, ry, rw, rh);
  };

  // Контрастные янтарно-жёлтые боковые линии безопасности у парапетов
  drawRoadPaint(22, 0, 11, size, '#f0b429', 0.90);
  drawRoadPaint(size - 33, 0, 11, size, '#f0b429', 0.90);

  // Тонкая внутренняя белая окантовка-акцент
  drawRoadPaint(39, 0, 4, size, '#d8e2ec', 0.48);
  drawRoadPaint(size - 43, 0, 4, size, '#d8e2ec', 0.48);

  // Выветренная белая центральная пунктирная разметка (2 штриха на тайл 512px)
  drawRoadPaint(size * 0.5 - 6, 42, 12, 152, '#edf2f7', 0.92);
  drawRoadPaint(size * 0.5 - 6, 298, 12, 152, '#edf2f7', 0.92);

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

function buildWinterRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  const cols = 2;
  const rows = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Армированные бетонные плиты с чёткими швами
      const rowIdx = Math.floor(v * rows);
      const uShifted = (u * cols + (rowIdx % 2) * 0.5) % cols;
      const colIdx = Math.floor(uShifted);
      const fx = uShifted - colIdx;
      const fy = v * rows - rowIdx;

      const seamX = Math.min(fx, 1 - fx);
      const seamY = Math.min(fy, 1 - fy);
      const isSeam = seamX < 0.020 || seamY < 0.024;
      const seamSoft = clamp(Math.min(seamX / 0.042, seamY / 0.046), 0, 1);

      const slabTone = (hash2(colIdx, rowIdx, 503) - 0.5) * 14;
      const stoneNoise = tileFbm(u, v, 8, 8, 4, 613);
      const fineGrain = tileNoise2D(u, v, 80, 80, 719);
      const micro = hash2(x, y, 757);

      // Базовый тёмно-сланцевый морозный асфальт/бетон для чёткого контраста со снегом и отрядом
      let r = 82 + slabTone + (stoneNoise - 0.5) * 28 + (fineGrain - 0.5) * 18 + (micro - 0.5) * 14;
      let g = 96 + slabTone + (stoneNoise - 0.5) * 28 + (fineGrain - 0.5) * 18 + (micro - 0.5) * 14;
      let b = 116 + slabTone + (stoneNoise - 0.5) * 26 + (fineGrain - 0.5) * 16 + (micro - 0.5) * 12;
      let bump = 132 + (stoneNoise - 0.5) * 58 + (fineGrain - 0.5) * 38 + (micro - 0.5) * 24;
      let rough = 212 + (stoneNoise - 0.5) * 28;

      // Углублённые швы между плитами
      if (isSeam) {
        r *= 0.55;
        g *= 0.62;
        b *= 0.72;
        bump -= 68;
        rough = 240;
      } else if (seamSoft < 1) {
        bump -= (1 - seamSoft) * 28;
      }

      // Ледяные потёртости в колее (гладкий глянцевый лёд!)
      const trackL = Math.exp(-Math.pow((u - 0.28) / 0.085, 2));
      const trackR = Math.exp(-Math.pow((u - 0.72) / 0.085, 2));
      const iceNoise = tileFbm(u, v, 6, 12, 3, 821);
      const iceMask = clamp(Math.max(trackL, trackR) * (0.55 + 0.65 * iceNoise), 0, 1);

      if (iceMask > 0.15) {
        const t = smoothstep(clamp((iceMask - 0.15) / 0.7, 0, 1));
        r = lerp(r, 128, t * 0.65);
        g = lerp(g, 168, t * 0.68);
        b = lerp(b, 206, t * 0.72);
        bump = lerp(bump, 122 + (fineGrain - 0.5) * 14, t * 0.65);
        rough = lerp(rough, 48, t * 0.88);
      }

      // Сугробы по краям моста с волнистой границей
      const edgeNoise = tileFbm(u, v, 4, 6, 3, 911);
      const driftWidth = 0.135 + (edgeNoise - 0.5) * 0.085;
      const distEdge = Math.min(u, 1 - u);
      const driftMask = smoothstep(clamp(1 - (distEdge - driftWidth * 0.42) / (driftWidth * 0.72), 0, 1));

      // Снежная крошка и редкие наносы по центру
      const crumbNoise = tileFbm(u, v, 10, 10, 4, 977);
      const snowPatch = smoothstep(clamp((crumbNoise - 0.58) / 0.24, 0, 1)) * (1 - iceMask * 0.8);
      const snowAmount = clamp(Math.max(driftMask, snowPatch * 0.72), 0, 1);

      if (snowAmount > 0.01) {
        const snowRelief = tileFbm(u, v, 12, 12, 3, 1021);
        const sR = lerp(208, 246, snowRelief);
        const sG = lerp(226, 250, snowRelief);
        const sB = lerp(244, 255, snowRelief);

        r = lerp(r, sR, snowAmount);
        g = lerp(g, sG, snowAmount);
        b = lerp(b, sB, snowAmount);
        bump = lerp(bump, 178 + driftMask * 65 + (snowRelief - 0.5) * 44, snowAmount);
        rough = lerp(rough, 218 + (fineGrain - 0.5) * 20, snowAmount);
      }

      // Мелкие искры снежной крошки
      const sparkle = hash2(x, y, 1117);
      if (sparkle > 0.985 && (snowAmount > 0.3 || iceMask > 0.35)) {
        r = 255;
        g = 255;
        b = 255;
        rough = Math.min(rough, 70);
      }

      mData[idx] = clamp(r, 0, 255);
      mData[idx + 1] = clamp(g, 0, 255);
      mData[idx + 2] = clamp(b, 0, 255);
      mData[idx + 3] = 255;

      const bv = clamp(bump, 0, 255);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;

      const rv = clamp(rough, 30, 255);
      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Припорошенная центральная разметка
  mapCtx.fillStyle = 'rgba(236, 245, 255, 0.56)';
  mapCtx.fillRect(size * 0.5 - 5, 42, 10, 136);
  mapCtx.fillRect(size * 0.5 - 5, 298, 10, 136);

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

function buildCityRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const macro = tileFbm(u, v, 5, 5, 4, 1409);
      const med = tileFbm(u, v, 16, 16, 3, 1511);
      const grit = tileNoise2D(u, v, 84, 84, 1607);
      const micro = hash2(x, y, 1709);

      // Городской тёмный асфальт с накаткой и лёгким дорожным износом
      const wheelL = Math.exp(-Math.pow((u - 0.27) / 0.08, 2));
      const wheelR = Math.exp(-Math.pow((u - 0.73) / 0.08, 2));
      const laneWear = Math.max(wheelL, wheelR) * (0.65 + 0.35 * macro);

      const edgeDist = Math.min(u, 1 - u);
      const gutterAO = edgeDist < 0.09 ? lerp(0.56, 1.0, smoothstep(edgeDist / 0.09)) : 1.0;

      // Тонкие городские трещины в асфальте
      const crackNoise = tileFbm(u * 1.5, v * 1.5, 7, 7, 3, 1811);
      const crackRidge = Math.abs(crackNoise - 0.5);
      const crackMask = crackRidge < 0.008 && macro > 0.48 ? clamp(1 - crackRidge / 0.008, 0, 1) * 0.7 : 0;

      const tone = clamp(0.45 + (macro - 0.5) * 0.44 + (med - 0.5) * 0.28 + (grit - 0.5) * 0.22, 0, 1);
      let r = lerp(42, 74, tone) - laneWear * 9;
      let g = lerp(46, 79, tone) - laneWear * 9;
      let b = lerp(54, 88, tone) - laneWear * 8;

      const speck = micro > 0.93 ? 16 : micro < 0.09 ? -12 : 0;
      r = (r + speck) * gutterAO * (1 - crackMask * 0.45);
      g = (g + speck) * gutterAO * (1 - crackMask * 0.45);
      b = (b + speck) * gutterAO * (1 - crackMask * 0.42);

      const bv = clamp(132 + (med - 0.5) * 42 + (grit - 0.5) * 56 + (micro - 0.5) * 34 - crackMask * 56, 8, 250);
      const rv = clamp(216 + (macro - 0.5) * 26 - laneWear * 64 + crackMask * 24, 62, 252);

      mData[idx] = clamp(r, 14, 210);
      mData[idx + 1] = clamp(g, 16, 215);
      mData[idx + 2] = clamp(b, 20, 222);
      mData[idx + 3] = 255;

      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;

      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const rng = createRng(7823);
  const drawCityPaint = (rx, ry, rw, rh, color, alpha = 0.92) => {
    mapCtx.save();
    mapCtx.fillStyle = color;
    mapCtx.globalAlpha = alpha;
    mapCtx.fillRect(rx, ry, rw, rh);
    mapCtx.fillStyle = 'rgba(38, 42, 50, 0.44)';
    const scuffs = Math.max(12, Math.round((rw * rh) / 80));
    for (let i = 0; i < scuffs; i++) {
      mapCtx.fillRect(rx + rng() * rw, ry + rng() * rh, 1.5 + rng() * 3.0, 2.0 + rng() * 5.0);
    }
    mapCtx.restore();
    roughCtx.fillStyle = 'rgba(135, 135, 135, 0.6)';
    roughCtx.fillRect(rx, ry, rw, rh);
  };

  // Краевые белые городские линии у бордюров
  drawCityPaint(20, 0, 9, size, '#e2e8f0', 0.82);
  drawCityPaint(size - 29, 0, 9, size, '#e2e8f0', 0.82);

  // Фирменная двойная жёлтая сплошная разметка по центру проспекта
  drawCityPaint(size * 0.5 - 12, 0, 8, size, '#facc15', 0.94);
  drawCityPaint(size * 0.5 + 4, 0, 8, size, '#facc15', 0.94);

  // Поперечная «зебра» / стоп-линия городского перекрёстка в верхней части тайла
  const zebraY = 26;
  const zebraH = 44;
  for (let i = 0; i < 6; i++) {
    const zx = 52 + i * 72;
    if (Math.abs(zx + 22 - size * 0.5) < 30) continue;
    drawCityPaint(zx, zebraY, 44, zebraH, '#cbd5e1', 0.42);
  }

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

function buildDesertRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const macro = tileFbm(u, v, 5, 5, 4, 2111);
      const sandNoise = tileFbm(u, v, 9, 6, 3, 2221);
      const grit = tileNoise2D(u, v, 76, 76, 2333);
      const micro = hash2(x, y, 2447);

      // Трещины от палящего солнца на сухом шоссе
      const crackA = Math.abs(tileFbm(u * 1.6, v * 1.6, 6, 6, 3, 2551) - 0.5);
      const crackB = Math.abs(tileFbm((u + 0.37) * 2.0, (v + 0.19) * 2.0, 5, 5, 3, 2663) - 0.5);
      const crackMask = clamp(
        (crackA < 0.011 ? 1 - crackA / 0.011 : 0) * 0.78 +
          (crackB < 0.008 ? 1 - crackB / 0.008 : 0) * 0.55,
        0,
        1
      );

      // Выгоревший тёплый пыльный асфальт
      const tone = clamp(0.5 + (macro - 0.5) * 0.48 + (grit - 0.5) * 0.24, 0, 1);
      let r = lerp(96, 134, tone);
      let g = lerp(84, 118, tone);
      let b = lerp(74, 102, tone);

      // Наносы оранжево-золотистого песка с краёв и языками по дороге
      const edgeDist = Math.min(u, 1 - u);
      const edgeDrift = smoothstep(clamp(1 - (edgeDist - 0.04) / (0.16 + sandNoise * 0.10), 0, 1));
      const midDust = smoothstep(clamp((sandNoise - 0.58) / 0.28, 0, 1)) * 0.55;
      const dustAmount = clamp(Math.max(edgeDrift, midDust), 0, 1);

      const sandR = lerp(186, 224, sandNoise);
      const sandG = lerp(132, 174, sandNoise);
      const sandB = lerp(86, 118, sandNoise);

      r = lerp(r, sandR, dustAmount);
      g = lerp(g, sandG, dustAmount);
      b = lerp(b, sandB, dustAmount);

      // Тёмные трещины (с песком внутри)
      r *= 1 - crackMask * 0.44;
      g *= 1 - crackMask * 0.46;
      b *= 1 - crackMask * 0.48;

      const speck = micro > 0.92 ? 14 : micro < 0.08 ? -12 : 0;
      mData[idx] = clamp(r + speck, 26, 240);
      mData[idx + 1] = clamp(g + speck * 0.9, 22, 228);
      mData[idx + 2] = clamp(b + speck * 0.8, 18, 210);
      mData[idx + 3] = 255;

      const bv = clamp(134 + (grit - 0.5) * 58 + (micro - 0.5) * 32 + dustAmount * 22 - crackMask * 78, 8, 250);
      const rv = clamp(228 + (macro - 0.5) * 20 + dustAmount * 18, 160, 254);

      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;

      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Выцветшая от солнца жёлтая пунктирная разметка пустынного хайвея
  const rng = createRng(7919);
  const drawFadedPaint = (rx, ry, rw, rh, color, alpha) => {
    mapCtx.save();
    mapCtx.fillStyle = color;
    mapCtx.globalAlpha = alpha;
    mapCtx.fillRect(rx, ry, rw, rh);
    mapCtx.fillStyle = 'rgba(176, 128, 88, 0.55)';
    const scuffs = Math.max(18, Math.round((rw * rh) / 48));
    for (let i = 0; i < scuffs; i++) {
      mapCtx.fillRect(rx + rng() * rw, ry + rng() * rh, 2 + rng() * 4, 2 + rng() * 6);
    }
    mapCtx.restore();
  };

  drawFadedPaint(24, 0, 9, size, '#f5d08a', 0.65);
  drawFadedPaint(size - 33, 0, 9, size, '#f5d08a', 0.65);
  drawFadedPaint(size * 0.5 - 6, 36, 12, 148, '#f59e0b', 0.82);
  drawFadedPaint(size * 0.5 - 6, 292, 12, 148, '#f59e0b', 0.82);

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

function buildVolcanoRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  const slabRows = 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const macro = tileFbm(u, v, 5, 5, 4, 3109);
      const rock = tileFbm(u, v, 14, 14, 3, 3203);
      const grit = tileNoise2D(u, v, 84, 84, 3307);
      const micro = hash2(x, y, 3407);

      // Базальтово-обсидиановая бронеплита с тёплым пеплом
      const fy = (v * slabRows) % 1;
      const seamYDist = Math.min(fy, 1 - fy);
      const isSeam = seamYDist < 0.012;

      // Раскалённые трещины в базальте
      const lavaNoise = tileFbm(u * 1.4, v * 1.4, 6, 6, 3, 3511);
      const lavaRidge = Math.abs(lavaNoise - 0.5);
      const lavaCrack = lavaRidge < 0.0085 && macro > 0.56 ? clamp(1 - lavaRidge / 0.0085, 0, 1) : 0;

      const edgeDist = Math.min(u, 1 - u);
      const edgeAO = edgeDist < 0.09 ? lerp(0.55, 1.0, smoothstep(edgeDist / 0.09)) : 1.0;

      const tone = clamp(0.42 + (macro - 0.5) * 0.46 + (rock - 0.5) * 0.34 + (grit - 0.5) * 0.22, 0, 1);
      let r = lerp(34, 62, tone) * edgeAO;
      let g = lerp(30, 52, tone) * edgeAO;
      let b = lerp(34, 56, tone) * edgeAO;

      const speck = micro > 0.94 ? 14 : micro < 0.08 ? -10 : 0;
      r += speck;
      g += speck * 0.85;
      b += speck * 0.85;

      let bv = 136 + (rock - 0.5) * 64 + (grit - 0.5) * 58 + (micro - 0.5) * 32;
      let rv = 214 + (macro - 0.5) * 28 - (rock > 0.65 ? 36 : 0);

      if (isSeam) {
        r = 155;
        g = 52;
        b = 18;
        bv = 26;
        rv = 120;
      } else if (lavaCrack > 0.05) {
        const glow = Math.pow(lavaCrack, 1.2);
        r = lerp(r, 255, glow);
        g = lerp(g, 118, glow);
        b = lerp(b, 26, glow);
        bv -= glow * 64;
        rv = lerp(rv, 90, glow);
      }

      mData[idx] = clamp(r, 12, 255);
      mData[idx + 1] = clamp(g, 10, 235);
      mData[idx + 2] = clamp(b, 12, 220);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 8, 252);
      bData[idx + 1] = clamp(bv, 8, 252);
      bData[idx + 2] = clamp(bv, 8, 252);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 52, 252);
      rData[idx + 1] = clamp(rv, 52, 252);
      rData[idx + 2] = clamp(rv, 52, 252);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Оранжево-чёрные диагональные полосы опасности по краям вулканического моста
  const drawHazardStrip = (sx, sw) => {
    mapCtx.save();
    mapCtx.beginPath();
    mapCtx.rect(sx, 0, sw, size);
    mapCtx.clip();
    mapCtx.fillStyle = '#f97316';
    mapCtx.fillRect(sx, 0, sw, size);
    mapCtx.fillStyle = '#181010';
    const step = 64;
    for (let y = -step; y < size + step * 2; y += step) {
      mapCtx.beginPath();
      mapCtx.moveTo(sx, y);
      mapCtx.lineTo(sx + sw, y - sw);
      mapCtx.lineTo(sx + sw, y - sw + step * 0.48);
      mapCtx.lineTo(sx, y + step * 0.48);
      mapCtx.closePath();
      mapCtx.fill();
    }
    mapCtx.restore();
  };

  drawHazardStrip(16, 18);
  drawHazardStrip(size - 34, 18);

  // Яркая огненно-оранжевая центральная разметка
  mapCtx.fillStyle = 'rgba(251, 146, 60, 0.92)';
  mapCtx.fillRect(size * 0.5 - 6, 40, 12, 148);
  mapCtx.fillRect(size * 0.5 - 6, 296, 12, 148);

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

function buildCyberRoadTextures() {
  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  const gridCols = 8;
  const gridRows = 8;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const brushed = tileNoise2D(u, v, 96, 24, 4111);
      const panelVar = tileFbm(u, v, 4, 4, 3, 4219);

      // Гексагонально-сеточная технологическая палуба из тёмного сплава
      const gx = (u * gridCols) % 1;
      const gy = (v * gridRows) % 1;
      const seamX = Math.min(gx, 1 - gx);
      const seamY = Math.min(gy, 1 - gy);
      const isGridLine = seamX < 0.028 || seamY < 0.028;

      // Диагональный техно-узор внутри панелей
      const diag = Math.abs(((u * gridCols + v * gridRows) % 1) - 0.5);
      const isDiag = diag < 0.016;

      let r = 20 + (panelVar - 0.5) * 14 + (brushed - 0.5) * 10;
      let g = 26 + (panelVar - 0.5) * 16 + (brushed - 0.5) * 12;
      let b = 46 + (panelVar - 0.5) * 22 + (brushed - 0.5) * 16;

      let bv = 136 + (brushed - 0.5) * 20;
      let rv = 112 + (panelVar - 0.5) * 32;

      if (isGridLine) {
        r = 16;
        g = 118;
        b = 156;
        bv = 62;
        rv = 78;
      } else if (isDiag) {
        r += 10;
        g += 24;
        b += 40;
        bv = 110;
      }

      mData[idx] = clamp(r, 8, 255);
      mData[idx + 1] = clamp(g, 12, 255);
      mData[idx + 2] = clamp(b, 22, 255);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 12, 250);
      bData[idx + 1] = clamp(bv, 12, 250);
      bData[idx + 2] = clamp(bv, 12, 250);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 42, 240);
      rData[idx + 1] = clamp(rv, 42, 240);
      rData[idx + 2] = clamp(rv, 42, 240);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Светящиеся неоновые краевые полосы (циан + маджента-ореол)
  const drawNeonStrip = (cx, coreW, glowW, coreColor, glowColor) => {
    const g = mapCtx.createLinearGradient(cx - glowW, 0, cx + glowW, 0);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.5, glowColor);
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    mapCtx.fillStyle = g;
    mapCtx.fillRect(cx - glowW, 0, glowW * 2, size);

    mapCtx.fillStyle = coreColor;
    mapCtx.fillRect(cx - coreW * 0.5, 0, coreW, size);

    roughCtx.fillStyle = '#383838';
    roughCtx.fillRect(cx - coreW * 0.5, 0, coreW, size);
  };

  drawNeonStrip(22, 8, 22, '#67e8f9', 'rgba(6, 182, 212, 0.55)');
  drawNeonStrip(size - 22, 8, 22, '#f0abfc', 'rgba(217, 70, 239, 0.55)');

  // Светящиеся кибер-шевроны и центральная циановая полоса
  mapCtx.fillStyle = '#22d3ee';
  mapCtx.fillRect(size * 0.5 - 5, 34, 10, 152);
  mapCtx.fillRect(size * 0.5 - 5, 290, 10, 152);

  mapCtx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
  mapCtx.lineWidth = 4;
  for (const cy of [128, 384]) {
    mapCtx.beginPath();
    mapCtx.moveTo(size * 0.5 - 48, cy + 20);
    mapCtx.lineTo(size * 0.5, cy - 16);
    mapCtx.lineTo(size * 0.5 + 48, cy + 20);
    mapCtx.stroke();
  }

  return {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false }),
    roughnessMap: makeTexture(roughCanvas, { isColor: false })
  };
}

export function getRoadTextures(themeOrIsWinter = false) {
  let themeId = 'highway';
  if (typeof themeOrIsWinter === 'boolean') {
    themeId = themeOrIsWinter ? 'winter' : 'highway';
  } else if (typeof themeOrIsWinter === 'string') {
    themeId = themeOrIsWinter;
  } else if (themeOrIsWinter && typeof themeOrIsWinter === 'object') {
    themeId = themeOrIsWinter.id || (themeOrIsWinter.isWinter ? 'winter' : 'highway');
  }

  const key = `road_${themeId}`;
  if (!textureCache.has(key)) {
    let built;
    if (themeId === 'winter') {
      built = buildWinterRoadTextures();
    } else if (themeId === 'city') {
      built = buildCityRoadTextures();
    } else if (themeId === 'desert') {
      built = buildDesertRoadTextures();
    } else if (themeId === 'volcano') {
      built = buildVolcanoRoadTextures();
    } else if (themeId === 'cyber') {
      built = buildCyberRoadTextures();
    } else {
      built = buildAsphaltRoadTextures();
    }
    textureCache.set(key, built);
  }
  return textureCache.get(key);
}

// ============================================================================
// 1b. ПРОЦЕДУРНЫЙ ФАСАД НЕБОСКРЁБОВ И КИБЕР-БАШЕН (кешируется, 0 утечек)
// ============================================================================

export function getBuildingWindowTexture(variant = 'city') {
  const key = `building_windows_${variant}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const width = 256;
  const height = 512;
  const { canvas, ctx } = createCanvas(width, height);
  const isCyber = variant === 'cyber';
  const rng = createRng(isCyber ? 9431 : 8837);

  ctx.fillStyle = isCyber ? '#0b1024' : '#1b2434';
  ctx.fillRect(0, 0, width, height);

  // Горизонтальные межэтажные пояса
  const floors = 16;
  const cols = 8;
  const padX = 12;
  const padY = 10;
  const cellW = (width - padX * 2) / cols;
  const cellH = (height - padY * 2) / floors;

  for (let r = 0; r < floors; r++) {
    const y = padY + r * cellH;
    ctx.fillStyle = isCyber ? 'rgba(30, 41, 82, 0.55)' : 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, y + cellH - 4, width, 4);

    for (let c = 0; c < cols; c++) {
      const x = padX + c * cellW;
      const litRoll = rng();
      if (isCyber) {
        if (litRoll > 0.52) {
          ctx.fillStyle = litRoll > 0.78 ? '#e879f9' : '#22d3ee';
        } else if (litRoll > 0.34) {
          ctx.fillStyle = '#1e3a5f';
        } else {
          ctx.fillStyle = '#0f172a';
        }
      } else {
        if (litRoll > 0.64) {
          ctx.fillStyle = litRoll > 0.84 ? '#fef08a' : '#fbbf24';
        } else if (litRoll > 0.45) {
          ctx.fillStyle = '#38bdf8';
        } else {
          ctx.fillStyle = '#0f172a';
        }
      }
      ctx.fillRect(x + 4, y + 4, cellW - 8, cellH - 10);
    }
  }

  // Вертикальная неоновая полоса акцента для cyber-башен
  if (isCyber) {
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(2, 0, 6, height);
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(width - 8, 0, 6, height);
  }

  const tex = makeTexture(canvas, {
    isColor: true,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 2. ВОЕННАЯ БОЧКА (оранжево-красная/стальная, рёбра, hazard stripes, заклёпки)
// ============================================================================

export function getBarrelTextures() {
  const key = 'barrel';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const rng = createRng(2026);

  // Базовая сочная оранжево-красная покраска корпуса
  const bodyGrad = mapCtx.createLinearGradient(0, 0, 0, size);
  bodyGrad.addColorStop(0.0, '#333b47');
  bodyGrad.addColorStop(0.08, '#3f4957');
  bodyGrad.addColorStop(0.09, '#d83f1c');
  bodyGrad.addColorStop(0.50, '#ea5424');
  bodyGrad.addColorStop(0.91, '#b92d14');
  bodyGrad.addColorStop(0.92, '#3c4552');
  bodyGrad.addColorStop(1.0, '#262d37');
  mapCtx.fillStyle = bodyGrad;
  mapCtx.fillRect(0, 0, size, size);

  // Базовый нейтральный bump
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  // Лёгкая фактура крашеного металла и пятен гари
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 10 + rng() * 44;
    const h = 4 + rng() * 18;
    const dark = rng() > 0.45;
    mapCtx.fillStyle = dark
      ? `rgba(28, 16, 12, ${0.04 + rng() * 0.08})`
      : `rgba(255, 190, 140, ${0.03 + rng() * 0.06})`;
    mapCtx.fillRect(x, y, w, h);
  }

  // Жёлто-чёрная полоса опасности (hazard stripes) в верхней зоне
  const hazY = 72;
  const hazH = 54;
  mapCtx.save();
  mapCtx.beginPath();
  mapCtx.rect(0, hazY, size, hazH);
  mapCtx.clip();

  mapCtx.fillStyle = '#facc15';
  mapCtx.fillRect(0, hazY, size, hazH);

  // Диагональные чёрные полосы (кратны 512 по X, чтобы бесшовно стыковались вокруг цилиндра!)
  const stripePeriod = 64; // 512 / 64 = ровно 8 циклов
  mapCtx.fillStyle = '#18181b';
  for (let sx = -stripePeriod; sx < size + stripePeriod * 2; sx += stripePeriod) {
    mapCtx.beginPath();
    mapCtx.moveTo(sx, hazY + hazH);
    mapCtx.lineTo(sx + stripePeriod * 0.5, hazY + hazH);
    mapCtx.lineTo(sx + stripePeriod * 0.5 + hazH, hazY);
    mapCtx.lineTo(sx + hazH, hazY);
    mapCtx.closePath();
    mapCtx.fill();
  }
  mapCtx.restore();

  // Тёмные границы полосы опасности
  mapCtx.fillStyle = '#18181b';
  mapCtx.fillRect(0, hazY - 4, size, 4);
  mapCtx.fillRect(0, hazY + hazH, size, 4);

  // Рёбра жёсткости (выпуклые горизонтальные кольца)
  const ribPositions = [166, 344];
  for (const ry of ribPositions) {
    // Albedo ребра с объёмной светотенью
    const ribGrad = mapCtx.createLinearGradient(0, ry - 18, 0, ry + 18);
    ribGrad.addColorStop(0.0, 'rgba(30, 12, 8, 0.55)');
    ribGrad.addColorStop(0.22, 'rgba(255, 165, 115, 0.50)');
    ribGrad.addColorStop(0.48, 'rgba(235, 92, 42, 0.25)');
    ribGrad.addColorStop(0.78, 'rgba(24, 10, 8, 0.65)');
    ribGrad.addColorStop(1.0, 'rgba(24, 10, 8, 0)');
    mapCtx.fillStyle = ribGrad;
    mapCtx.fillRect(0, ry - 18, size, 36);

    // Bump: выпуклый валик
    const bGrad = bumpCtx.createLinearGradient(0, ry - 16, 0, ry + 16);
    bGrad.addColorStop(0.0, '#707070');
    bGrad.addColorStop(0.35, '#f2f2f2');
    bGrad.addColorStop(0.55, '#ffffff');
    bGrad.addColorStop(0.85, '#5a5a5a');
    bGrad.addColorStop(1.0, '#808080');
    bumpCtx.fillStyle = bGrad;
    bumpCtx.fillRect(0, ry - 16, size, 32);
  }

  // Стальные верхний и нижний ободы на bumpMap
  bumpCtx.fillStyle = '#d8d8d8';
  bumpCtx.fillRect(0, 0, size, 42);
  bumpCtx.fillRect(0, size - 42, size, 42);
  bumpCtx.fillStyle = '#404040';
  bumpCtx.fillRect(0, 42, size, 5);
  bumpCtx.fillRect(0, size - 47, size, 5);

  // Вертикальный сварной шов
  mapCtx.fillStyle = 'rgba(20, 22, 26, 0.45)';
  mapCtx.fillRect(size - 6, 44, 4, size - 88);
  bumpCtx.fillStyle = '#b8b8b8';
  bumpCtx.fillRect(size - 6, 44, 4, size - 88);

  // Заклёпки по верхнему и нижнему стальному ободу (равномерно 16 штук)
  const rivetCount = 16;
  const rivetRows = [22, size - 22];
  for (const ry of rivetRows) {
    for (let i = 0; i < rivetCount; i++) {
      const rx = (i + 0.5) * (size / rivetCount);

      // Тень под заклёпкой
      mapCtx.fillStyle = 'rgba(10, 14, 18, 0.65)';
      mapCtx.beginPath();
      mapCtx.arc(rx + 1.2, ry + 1.8, 5.4, 0, Math.PI * 2);
      mapCtx.fill();

      // Металлическая шляпка заклёпки
      const rg = mapCtx.createRadialGradient(rx - 1.5, ry - 1.5, 1, rx, ry, 5);
      rg.addColorStop(0, '#cbd5e1');
      rg.addColorStop(0.55, '#64748b');
      rg.addColorStop(1, '#1e293b');
      mapCtx.fillStyle = rg;
      mapCtx.beginPath();
      mapCtx.arc(rx, ry, 5, 0, Math.PI * 2);
      mapCtx.fill();

      // Выпуклость заклёпки в bumpMap
      const brg = bumpCtx.createRadialGradient(rx, ry, 0.5, rx, ry, 5.5);
      brg.addColorStop(0, '#ffffff');
      brg.addColorStop(0.7, '#d0d0d0');
      brg.addColorStop(1, '#808080');
      bumpCtx.fillStyle = brg;
      bumpCtx.beginPath();
      bumpCtx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  }

  // Тёмные потёртости, царапины до металла и потёки масла
  for (let i = 0; i < 65; i++) {
    const sx = rng() * size;
    const sy = 44 + rng() * (size - 88);
    const len = 8 + rng() * 34;
    const ang = (rng() - 0.5) * 1.4;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    // Тёмный скол краски
    mapCtx.strokeStyle = `rgba(38, 42, 48, ${0.42 + rng() * 0.4})`;
    mapCtx.lineWidth = 1.4 + rng() * 2.2;
    mapCtx.beginPath();
    mapCtx.moveTo(sx, sy);
    mapCtx.lineTo(ex, ey);
    mapCtx.stroke();

    // Светлый металлический блик внутри царапины
    if (rng() > 0.45) {
      mapCtx.strokeStyle = 'rgba(195, 205, 216, 0.45)';
      mapCtx.lineWidth = 0.8;
      mapCtx.beginPath();
      mapCtx.moveTo(sx, sy - 0.8);
      mapCtx.lineTo(ex, ey - 0.8);
      mapCtx.stroke();
    }

    // Царапина в bumpMap
    bumpCtx.strokeStyle = 'rgba(55, 55, 55, 0.65)';
    bumpCtx.lineWidth = 1.6;
    bumpCtx.beginPath();
    bumpCtx.moveTo(sx, sy);
    bumpCtx.lineTo(ex, ey);
    bumpCtx.stroke();
  }

  // Грязевые/масляные вертикальные потёки от верхнего обода и рёбер
  for (let i = 0; i < 22; i++) {
    const dx = rng() * size;
    const dy = rng() > 0.5 ? 44 : ribPositions[i % 2] + 8;
    const dh = 24 + rng() * 68;
    const dw = 3 + rng() * 6;
    const dg = mapCtx.createLinearGradient(0, dy, 0, dy + dh);
    dg.addColorStop(0, 'rgba(20, 14, 12, 0.45)');
    dg.addColorStop(1, 'rgba(20, 14, 12, 0)');
    mapCtx.fillStyle = dg;
    mapCtx.fillRect(dx, dy, dw, dh);
  }

  const result = {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false })
  };
  textureCache.set(key, result);
  return result;
}

// ============================================================================
// 3. ВНЕДОРОЖНАЯ / ТРАКТОРНАЯ ШИНА (диагональный протектор + пыль в канавках)
// ============================================================================

export function getTireTextures() {
  const key = 'tire';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;

  // Количество шагов шевронного протектора вдоль окружности (V)
  const treadRows = 12;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const grain = tileNoise2D(u, v, 64, 64, 3001);
      const dustNoise = tileFbm(u, v, 8, 8, 3, 3109);

      // Симметричный диагональный V-образный протектор с шахматным сдвигом левой/правой половины
      const halfSide = u < 0.5 ? 0 : 1;
      const distCenter = Math.abs(u - 0.5) * 2; // 0 в центре, 1 на краю шины

      // Наклон шашек протектора (ёлочка / тракторный грунтозацеп)
      const phaseOffset = halfSide * 0.5;
      const chevronV = (v * treadRows + distCenter * 1.45 + phaseOffset) % 1;

      // Центральная канавка и боковые плечи
      const centerGroove = smoothstep(clamp((distCenter - 0.04) / 0.06, 0, 1));
      const shoulderFade = smoothstep(clamp((0.97 - distCenter) / 0.08, 0, 1));

      // Основной выступ грунтозацепа (резкий, со скошенными краями)
      const lugBody =
        smoothstep(clamp((chevronV - 0.14) / 0.08, 0, 1)) *
        (1 - smoothstep(clamp((chevronV - 0.62) / 0.09, 0, 1)));

      // Поперечный разрез (ламель) посередине длинного грунтозацепа
      const sipe = 1 - 0.35 * Math.exp(-Math.pow((distCenter - 0.54) / 0.045, 2));

      // Боковые зацепы на самом краю
      const sideLug =
        smoothstep(clamp((distCenter - 0.78) / 0.07, 0, 1)) *
        smoothstep(clamp((chevronV - 0.12) / 0.08, 0, 1)) *
        (1 - smoothstep(clamp((chevronV - 0.68) / 0.08, 0, 1)));

      const height = clamp(Math.max(lugBody * centerGroove * shoulderFade * sipe, sideLug * 0.92), 0, 1);

      // Цвет резины: тёмный графит на выступах, тёплая дорожная пыль в глубоких канавках
      const dustAmount = (1 - height) * (0.45 + 0.55 * dustNoise);
      const rubberR = 26 + height * 22 + (grain - 0.5) * 10;
      const rubberG = 28 + height * 23 + (grain - 0.5) * 10;
      const rubberB = 32 + height * 25 + (grain - 0.5) * 10;

      const dustR = 104 + (dustNoise - 0.5) * 24;
      const dustG = 89 + (dustNoise - 0.5) * 20;
      const dustB = 73 + (dustNoise - 0.5) * 18;

      mData[idx] = clamp(lerp(rubberR, dustR, dustAmount * 0.72), 14, 210);
      mData[idx + 1] = clamp(lerp(rubberG, dustG, dustAmount * 0.72), 14, 200);
      mData[idx + 2] = clamp(lerp(rubberB, dustB, dustAmount * 0.72), 16, 195);
      mData[idx + 3] = 255;

      // Выраженный рельефный bumpMap
      const bv = clamp(24 + height * 218 + (grain - 0.5) * 16, 0, 255);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const result = {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false })
  };
  textureCache.set(key, result);
  return result;
}

// ============================================================================
// 4. ФАКТУРНЫЙ ПЛОТНЫЙ СНЕГ (бугры, ледяные голубоватые вкрапления)
// ============================================================================

export function getSnowTextures() {
  const key = 'snow';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);

  const mapImg = mapCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const mounds = tileFbm(u, v, 5, 5, 4, 4001);
      const clumps = tileFbm(u, v, 14, 14, 3, 4111);
      const frost = tileNoise2D(u, v, 64, 64, 4217);
      const iceVein = tileFbm(u, v, 7, 7, 3, 4327);
      const glint = hash2(x, y, 4441);

      const relief = clamp(mounds * 0.62 + clumps * 0.28 + frost * 0.10, 0, 1);

      // Голубоватые ледяные вкрапления в плотном снеге
      const icePatch = smoothstep(clamp((iceVein - 0.60) / 0.22, 0, 1));

      // Тёпло-белые вершины бугров и холодные небесно-голубые ложбинки
      let r = lerp(206, 252, relief);
      let g = lerp(226, 254, relief);
      let b = lerp(246, 255, relief);

      if (icePatch > 0) {
        r = lerp(r, 152, icePatch * 0.55);
        g = lerp(g, 208, icePatch * 0.45);
        b = lerp(b, 246, icePatch * 0.35);
      }

      // Искристые кристаллики льда
      if (glint > 0.986) {
        r = 255;
        g = 255;
        b = 255;
      }

      mData[idx] = clamp(r, 0, 255);
      mData[idx + 1] = clamp(g, 0, 255);
      mData[idx + 2] = clamp(b, 0, 255);
      mData[idx + 3] = 255;

      const bv = clamp(relief * 225 + (frost - 0.5) * 34 - icePatch * 20, 0, 255);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const result = {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false })
  };
  textureCache.set(key, result);
  return result;
}

// ============================================================================
// 5. СТИЛИЗОВАННАЯ ВОДА (глубокий бирюзово-изумрудный океан с мягкой мелкой рябью)
// ============================================================================

export function getWaterTexture() {
  const key = 'water';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Мягкий domain warp для органичной океанской зыби без резких полос
      const warpX = (tileFbm(u, v, 4, 4, 3, 5003) - 0.5) * 0.14;
      const warpY = (tileFbm((u + 0.41) % 1, (v + 0.27) % 1, 4, 4, 3, 5107) - 0.5) * 0.14;
      const wu = (u + warpX + 1) % 1;
      const wv = (v + warpY + 1) % 1;

      // Многослойная мелкая рябь (крупная зыбь + средняя ветровая рябь + мелкие переливы)
      const deepSwell = tileFbm(wu, wv, 5, 5, 4, 5209);
      const midRipple = tileFbm((wu + 0.18) % 1, (wv + 0.63) % 1, 14, 10, 3, 5323);
      const fineRipple = tileFbm((u + 0.53) % 1, (v + 0.11) % 1, 28, 22, 3, 5441);
      const microSpark = tileNoise2D(u, v, 56, 48, 5563);

      const wave = clamp(deepSwell * 0.52 + midRipple * 0.30 + fineRipple * 0.18, 0, 1);

      // Глубокий бирюзово-изумрудный океан (#1c6b78 -> #278792, с мягкой глубиной)
      let r = lerp(21, 45, wave);
      let g = lerp(95, 146, wave);
      let b = lerp(108, 158, wave);

      // Нежная бирюзовая подсветка на плавных гребнях зыби
      const crest = smoothstep(clamp((midRipple * 0.55 + fineRipple * 0.45 - 0.54) / 0.28, 0, 1));
      r += crest * 22;
      g += crest * 44;
      b += crest * 42;

      // Мягкие белые солнечные блики на мелкой ряби (без резких мультяшных линий)
      const glintBase = clamp(midRipple * 0.45 + fineRipple * 0.4 + microSpark * 0.25, 0, 1);
      const softSpec = Math.pow(smoothstep(clamp((glintBase - 0.68) / 0.26, 0, 1)), 2.2);
      r += softSpec * 128;
      g += softSpec * 138;
      b += softSpec * 132;

      data[idx] = clamp(r, 0, 255);
      data[idx + 1] = clamp(g, 0, 255);
      data[idx + 2] = clamp(b, 0, 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  const tex = makeTexture(canvas, {
    isColor: true,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 6. ГОЛОГРАФИЧЕСКИЙ ПАТТЕРН ВОРОТ (глянцевое сине-белое свечение и чистые переливы)
// ============================================================================

export function getGatePatternTexture() {
  const key = 'gate_pattern';
  if (textureCache.has(key)) return textureCache.get(key);

  const width = 256;
  const height = 512;
  const { canvas, ctx } = createCanvas(width, height);

  ctx.clearRect(0, 0, width, height);

  // Мягкий глянцевый градиент основы с воздушным ледяным сине-белым свечением
  const bgGrad = ctx.createLinearGradient(0, 0, width, 0);
  bgGrad.addColorStop(0.0, 'rgba(235, 249, 255, 0.34)');
  bgGrad.addColorStop(0.16, 'rgba(210, 240, 255, 0.14)');
  bgGrad.addColorStop(0.50, 'rgba(245, 252, 255, 0.24)');
  bgGrad.addColorStop(0.84, 'rgba(210, 240, 255, 0.14)');
  bgGrad.addColorStop(1.0, 'rgba(235, 249, 255, 0.34)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Мягкие вертикальные световые переливы стекла
  const sheenCols = [
    { x: 46, w: 40, a: 0.18 },
    { x: 128, w: 72, a: 0.20 },
    { x: 210, w: 38, a: 0.16 }
  ];
  for (const col of sheenCols) {
    const g = ctx.createLinearGradient(col.x - col.w, 0, col.x + col.w, 0);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.5, `rgba(255, 255, 255, ${col.a})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(col.x - col.w, 0, col.w * 2, height);
  }

  // Широкие диагональные глянцевые блики (бесшовные по вертикали, период 256px)
  ctx.save();
  for (let y = -height; y < height * 2; y += 256) {
    const diagGrad = ctx.createLinearGradient(0, y, width, y - width * 0.5);
    diagGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    diagGrad.addColorStop(0.42, 'rgba(225, 246, 255, 0.08)');
    diagGrad.addColorStop(0.50, 'rgba(255, 255, 255, 0.36)');
    diagGrad.addColorStop(0.58, 'rgba(225, 246, 255, 0.08)');
    diagGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = diagGrad;
    ctx.beginPath();
    ctx.moveTo(0, y - 48);
    ctx.lineTo(width, y - width * 0.5 - 48);
    ctx.lineTo(width, y - width * 0.5 + 48);
    ctx.lineTo(0, y + 48);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Тончайшие воздушные сканлайны
  ctx.fillStyle = 'rgba(235, 249, 255, 0.05)';
  for (let y = 0; y < height; y += 10) {
    ctx.fillRect(0, y, width, 1.5);
  }

  // Чистые светящиеся шевроны ▲ (4 повтора по 128px, мягкое глянцевое свечение)
  const chevronStep = 128;
  const drawChevron = (cy) => {
    const cx = width * 0.5;
    const halfW = 72;
    const tipOffset = 30;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Мягкий голубовато-белый ореол
    ctx.strokeStyle = 'rgba(210, 244, 255, 0.28)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy + tipOffset);
    ctx.lineTo(cx, cy - tipOffset);
    ctx.lineTo(cx + halfW, cy + tipOffset);
    ctx.stroke();

    // Чистый глянцевый белый перелив
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy + tipOffset);
    ctx.lineTo(cx, cy - tipOffset);
    ctx.lineTo(cx + halfW, cy + tipOffset);
    ctx.stroke();

    // Тонкий внутренний акцент
    ctx.strokeStyle = 'rgba(230, 248, 255, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.46, cy + tipOffset + 18);
    ctx.lineTo(cx, cy - tipOffset + 24);
    ctx.lineTo(cx + halfW * 0.46, cy + tipOffset + 18);
    ctx.stroke();
    ctx.restore();
  };

  for (let y = chevronStep * 0.5; y < height; y += chevronStep) {
    drawChevron(y);
  }

  // Хрустальные яркие боковые кромки стекла
  const leftEdge = ctx.createLinearGradient(0, 0, 20, 0);
  leftEdge.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
  leftEdge.addColorStop(0.35, 'rgba(220, 245, 255, 0.28)');
  leftEdge.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 20, height);

  const rightEdge = ctx.createLinearGradient(width - 20, 0, width, 0);
  rightEdge.addColorStop(0, 'rgba(255, 255, 255, 0)');
  rightEdge.addColorStop(0.65, 'rgba(220, 245, 255, 0.28)');
  rightEdge.addColorStop(1, 'rgba(255, 255, 255, 0.78)');
  ctx.fillStyle = rightEdge;
  ctx.fillRect(width - 20, 0, 20, height);

  const tex = makeTexture(canvas, {
    isColor: true,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}

// ============================================================================
// 7. НЕБЕСНЫЙ КУПОЛ (градиент зенит -> горизонт, облака, солнечный диск)
// ============================================================================

const SKY_PRESETS = {
  highway: {
    zenith: 0x2563b8,
    mid: 0x5da2e8,
    horizon: 0xdbeeff,
    ground: 0x3a5b7c,
    sun: 0xfff8dc,
    sunGlow: 0xffe4a0,
    cloudLight: 0xffffff,
    cloudShade: 0xb7d2ec,
    sunX: 0.72,
    sunY: 0.28,
    seed: 8011
  },
  winter: {
    zenith: 0x4b7cb5,
    mid: 0x8fb9e2,
    horizon: 0xe6f2fc,
    ground: 0x8aa8c4,
    sun: 0xffffff,
    sunGlow: 0xd8f0ff,
    cloudLight: 0xf8fbff,
    cloudShade: 0xa9c3df,
    sunX: 0.68,
    sunY: 0.30,
    seed: 8123
  },
  sunset: {
    zenith: 0x2f2559,
    mid: 0xb85258,
    horizon: 0xffbe7b,
    ground: 0x472834,
    sun: 0xfff4c4,
    sunGlow: 0xff8a47,
    cloudLight: 0xffd7a8,
    cloudShade: 0x8a4158,
    sunX: 0.75,
    sunY: 0.40,
    seed: 8237
  },
  city: {
    zenith: 0x131b2e,
    mid: 0x334155,
    horizon: 0x9c6e58,
    ground: 0x0f172a,
    sun: 0xffe4bd,
    sunGlow: 0xf97316,
    cloudLight: 0xd9b39c,
    cloudShade: 0x2d3a4f,
    sunX: 0.70,
    sunY: 0.39,
    seed: 8353
  },
  desert: {
    zenith: 0x356996,
    mid: 0xd9874e,
    horizon: 0xf7c58e,
    ground: 0x8c421e,
    sun: 0xfffbeb,
    sunGlow: 0xf59e0b,
    cloudLight: 0xfff1d6,
    cloudShade: 0xc27748,
    sunX: 0.72,
    sunY: 0.27,
    seed: 8467
  },
  volcano: {
    zenith: 0x1a0808,
    mid: 0x6b1d14,
    horizon: 0xc94814,
    ground: 0x260905,
    sun: 0xfdba74,
    sunGlow: 0xea580c,
    cloudLight: 0x9a3412,
    cloudShade: 0x240f0f,
    sunX: 0.68,
    sunY: 0.38,
    seed: 8573
  },
  cyber: {
    zenith: 0x050816,
    mid: 0x1e1b4b,
    horizon: 0x4c1d95,
    ground: 0x090d1f,
    sun: 0xa5f3fc,
    sunGlow: 0x06b6d4,
    cloudLight: 0x38bdf8,
    cloudShade: 0x1e1b4b,
    sunX: 0.74,
    sunY: 0.26,
    seed: 8689
  }
};

export function createSkyDomeTexture(theme) {
  const themeId = typeof theme === 'string'
    ? theme
    : theme?.id || (theme?.isWinter ? 'winter' : 'highway');

  const preset = SKY_PRESETS[themeId] || SKY_PRESETS.highway;
  const customSky = typeof theme === 'object' && theme?.sky !== undefined ? theme.sky : null;
  const customFog = typeof theme === 'object' && theme?.fog !== undefined ? theme.fog : null;
  const customSun = typeof theme === 'object' && theme?.sun !== undefined ? theme.sun : null;

  const cacheKey = `sky_${themeId}_${customSky ?? 'd'}_${customFog ?? 'd'}_${customSun ?? 'd'}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);

  const width = 1024;
  const height = 512;
  const { canvas, ctx } = createCanvas(width, height);

  const zenithRgb = hexToRgb(preset.zenith);
  const midRgb = customSky !== null ? mixRgb(hexToRgb(preset.mid), hexToRgb(customSky), 0.55) : hexToRgb(preset.mid);
  const horizonRgb = customFog !== null ? mixRgb(hexToRgb(preset.horizon), hexToRgb(customFog), 0.5) : hexToRgb(preset.horizon);
  const groundRgb = hexToRgb(preset.ground);
  const sunRgb = customSun !== null ? hexToRgb(customSun) : hexToRgb(preset.sun);
  const sunGlowRgb = hexToRgb(preset.sunGlow);
  const cloudLightRgb = hexToRgb(preset.cloudLight);
  const cloudShadeRgb = hexToRgb(preset.cloudShade);

  // Плавный атмосферный градиент неба (верхняя полусфера 0..0.52, нижняя 0.52..1.0)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0.0, rgbStr(zenithRgb.r, zenithRgb.g, zenithRgb.b));
  skyGrad.addColorStop(0.24, rgbStr(midRgb.r, midRgb.g, midRgb.b));
  skyGrad.addColorStop(0.47, rgbStr(horizonRgb.r, horizonRgb.g, horizonRgb.b));
  skyGrad.addColorStop(0.54, rgbStr(horizonRgb.r, horizonRgb.g, horizonRgb.b));
  skyGrad.addColorStop(0.76, rgbStr(groundRgb.r, groundRgb.g, groundRgb.b));
  skyGrad.addColorStop(1.0, rgbStr(groundRgb.r * 0.65, groundRgb.g * 0.65, groundRgb.b * 0.65));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Мягкое тёплое/холодное свечение вокруг солнца по горизонту
  const sunPx = width * preset.sunX;
  const sunPy = height * preset.sunY;

  const haloGrad = ctx.createRadialGradient(sunPx, sunPy, 6, sunPx, sunPy, 230);
  haloGrad.addColorStop(0.0, rgbStr(sunRgb.r, sunRgb.g, sunRgb.b, 0.95));
  haloGrad.addColorStop(0.14, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0.62));
  haloGrad.addColorStop(0.45, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0.22));
  haloGrad.addColorStop(1.0, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0));
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, 0, width, height);

  // Чёткий сияющий диск солнца
  const discGrad = ctx.createRadialGradient(sunPx, sunPy, 2, sunPx, sunPy, 34);
  discGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  discGrad.addColorStop(0.55, rgbStr(sunRgb.r, sunRgb.g, sunRgb.b, 0.95));
  discGrad.addColorStop(1.0, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0));
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(sunPx, sunPy, 34, 0, Math.PI * 2);
  ctx.fill();

  // Стилизованные объёмные облака (с горизонтальным wrap, чтобы не было шва на куполе)
  const rng = createRng(preset.seed);
  const drawCloudPuff = (cx, cy, rx, ry, color) => {
    for (const ox of [-width, 0, width]) {
      const px = cx + ox;
      if (px + rx < -40 || px - rx > width + 40) continue;
      ctx.save();
      ctx.translate(px, cy);
      ctx.scale(1, ry / rx);
      const cg = ctx.createRadialGradient(0, -rx * 0.18, rx * 0.1, 0, 0, rx);
      cg.addColorStop(0, color);
      cg.addColorStop(0.65, color);
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const cloudCount = themeId === 'winter' ? 18 : 14;
  for (let i = 0; i < cloudCount; i++) {
    const baseX = (i / cloudCount + (rng() - 0.5) * 0.05) * width;
    const baseY = height * (0.17 + rng() * 0.25);
    const scale = 0.7 + rng() * 0.9;
    const puffs = 4 + Math.floor(rng() * 4);

    // Нижняя теневая подушка облака
    for (let p = 0; p < puffs; p++) {
      const t = puffs > 1 ? p / (puffs - 1) - 0.5 : 0;
      const rx = (28 + (1 - Math.abs(t)) * 32) * scale;
      const ry = rx * (0.42 + rng() * 0.15);
      const px = baseX + t * 92 * scale + (rng() - 0.5) * 14;
      const py = baseY + 6 * scale + Math.abs(t) * 6;
      drawCloudPuff(px, py, rx, ry, rgbStr(cloudShadeRgb.r, cloudShadeRgb.g, cloudShadeRgb.b, 0.42));
    }

    // Светлая освещённая шапка облака
    for (let p = 0; p < puffs; p++) {
      const t = puffs > 1 ? p / (puffs - 1) - 0.5 : 0;
      const rx = (24 + (1 - Math.abs(t)) * 30) * scale;
      const ry = rx * (0.48 + rng() * 0.14);
      const px = baseX + t * 86 * scale + (rng() - 0.5) * 10;
      const py = baseY - (1 - Math.abs(t)) * 10 * scale;
      drawCloudPuff(px, py, rx, ry, rgbStr(cloudLightRgb.r, cloudLightRgb.g, cloudLightRgb.b, 0.72));
    }
  }

  // Лёгкая атмосферная дымка вдоль линии горизонта для идеального стыка с туманом
  const mistGrad = ctx.createLinearGradient(0, height * 0.41, 0, height * 0.56);
  mistGrad.addColorStop(0.0, rgbStr(horizonRgb.r, horizonRgb.g, horizonRgb.b, 0));
  mistGrad.addColorStop(0.55, rgbStr(horizonRgb.r, horizonRgb.g, horizonRgb.b, 0.55));
  mistGrad.addColorStop(1.0, rgbStr(horizonRgb.r, horizonRgb.g, horizonRgb.b, 0));
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, height * 0.41, width, height * 0.15);

  const tex = makeTexture(canvas, {
    isColor: true,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    anisotropy: 4
  });
  textureCache.set(cacheKey, tex);
  return tex;
}

// ============================================================================
// 8. РИФЛЁНЫЙ МОРСКОЙ КОНТЕЙНЕР (глубокие рёбра, рамы, заклёпки, потёртости, AO)
// ============================================================================

export function getContainerTextures(colorHex = '#d49a2a') {
  const normKey = typeof colorHex === 'number'
    ? colorHex.toString(16).padStart(6, '0')
    : String(colorHex || '#d49a2a').trim().toLowerCase();
  const key = `container_${normKey}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas: mapCanvas, ctx: mapCtx } = createCanvas(size, size);
  const { canvas: bumpCanvas, ctx: bumpCtx } = createCanvas(size, size);
  const rng = createRng(6047);

  const baseRgb = hexToRgb(colorHex);
  const lightRgb = mixRgb(baseRgb, { r: 255, g: 248, b: 230 }, 0.24);
  const darkRgb = mixRgb(baseRgb, { r: 28, g: 20, b: 12 }, 0.42);
  const frameRgb = mixRgb(baseRgb, { r: 34, g: 26, b: 18 }, 0.18);

  const frameTop = 52;
  const frameBottom = 52;
  const frameSide = 38;
  const innerX = frameSide;
  const innerY = frameTop;
  const innerW = size - frameSide * 2;
  const innerH = size - frameTop - frameBottom;

  // Базовая заливка
  mapCtx.fillStyle = rgbStr(baseRgb.r, baseRgb.g, baseRgb.b);
  mapCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#888888';
  bumpCtx.fillRect(0, 0, size, size);

  // Попиксельная отрисовка глубоких вертикальных гофрированных рёбер (12 трапециевидных волн)
  const ribCount = 12;
  const mapImg = mapCtx.getImageData(0, 0, size, size);
  const bumpImg = bumpCtx.getImageData(0, 0, size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;

  for (let y = innerY; y < innerY + innerH; y++) {
    const vy = (y - innerY) / innerH;
    // Мягкий вертикальный AO под верхней балкой и над нижней балкой
    const topAO = vy < 0.14 ? lerp(0.62, 1.0, smoothstep(vy / 0.14)) : 1.0;
    const botAO = vy > 0.86 ? lerp(0.68, 1.0, smoothstep((1 - vy) / 0.14)) : 1.0;
    const vertAO = topAO * botAO;

    for (let x = innerX; x < innerX + innerW; x++) {
      const ux = (x - innerX) / innerW;
      const idx = (y * size + x) * 4;

      const phase = (ux * ribCount) % 1;
      // Трапециевидный профиль гофры: 0..0.14 подъём, 0.14..0.52 гребень, 0.52..0.66 спуск, 0.66..1.0 впадина
      let height = 0;
      let slopeShade = 0;
      if (phase < 0.14) {
        const t = phase / 0.14;
        height = smoothstep(t);
        slopeShade = 0.24; // Освещённая боковая грань ребра
      } else if (phase < 0.52) {
        height = 1.0;
        slopeShade = 0.06; // Верхняя плоскость ребра
      } else if (phase < 0.66) {
        const t = (phase - 0.52) / 0.14;
        height = 1.0 - smoothstep(t);
        slopeShade = -0.28; // Затенённая боковая грань ребра
      } else {
        height = 0.0;
        slopeShade = -0.14; // Углубление между рёбрами
      }

      // Мягкий AO в самых углах углублений гофры
      const grooveAO = lerp(0.76, 1.04, height);
      const paintNoise = (tileFbm(x / size, y / size, 10, 10, 3, 6113) - 0.5) * 14;
      const sideAO = Math.min(ux, 1 - ux) < 0.035
        ? lerp(0.72, 1.0, smoothstep(Math.min(ux, 1 - ux) / 0.035))
        : 1.0;

      const c = height > 0.5
        ? mixRgb(baseRgb, lightRgb, (height - 0.5) * 0.55)
        : mixRgb(darkRgb, baseRgb, height * 2.0);

      const shade = clamp((1 + slopeShade) * grooveAO * vertAO * sideAO, 0.42, 1.28);
      mData[idx] = clamp(c.r * shade + paintNoise, 0, 255);
      mData[idx + 1] = clamp(c.g * shade + paintNoise, 0, 255);
      mData[idx + 2] = clamp(c.b * shade + paintNoise, 0, 255);
      mData[idx + 3] = 255;

      const bv = clamp(32 + height * 204 + paintNoise * 0.6, 0, 255);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  // Металлические рамы (верхняя, нижняя и боковые стойки) с объёмной светотенью
  const drawFrameRect = (rx, ry, rw, rh, isHorizontal) => {
    const grad = isHorizontal
      ? mapCtx.createLinearGradient(rx, ry, rx, ry + rh)
      : mapCtx.createLinearGradient(rx, ry, rx + rw, ry);
    grad.addColorStop(0.0, rgbStr(lightRgb.r * 0.96, lightRgb.g * 0.96, lightRgb.b * 0.96));
    grad.addColorStop(0.18, rgbStr(frameRgb.r * 1.06, frameRgb.g * 1.06, frameRgb.b * 1.06));
    grad.addColorStop(0.78, rgbStr(frameRgb.r * 0.92, frameRgb.g * 0.92, frameRgb.b * 0.92));
    grad.addColorStop(1.0, rgbStr(darkRgb.r * 0.85, darkRgb.g * 0.85, darkRgb.b * 0.85));
    mapCtx.fillStyle = grad;
    mapCtx.fillRect(rx, ry, rw, rh);

    bumpCtx.fillStyle = '#dadada';
    bumpCtx.fillRect(rx, ry, rw, rh);
  };

  drawFrameRect(0, 0, size, frameTop, true);
  drawFrameRect(0, size - frameBottom, size, frameBottom, true);
  drawFrameRect(0, frameTop, frameSide, innerH, false);
  drawFrameRect(size - frameSide, frameTop, frameSide, innerH, false);

  // Чёткие линии стыка рамы с гофрированной стенкой (контактная тень AO)
  mapCtx.strokeStyle = 'rgba(20, 14, 8, 0.55)';
  mapCtx.lineWidth = 4;
  mapCtx.strokeRect(innerX, innerY, innerW, innerH);
  bumpCtx.strokeStyle = '#383838';
  bumpCtx.lineWidth = 5;
  bumpCtx.strokeRect(innerX, innerY, innerW, innerH);

  // Угловые фитинги (corner castings) с технологическими пазами
  const corners = [
    [4, 4],
    [size - 34, 4],
    [4, size - 34],
    [size - 34, size - 34]
  ];
  for (const [cx, cy] of corners) {
    mapCtx.fillStyle = rgbStr(darkRgb.r * 0.9, darkRgb.g * 0.9, darkRgb.b * 0.9);
    mapCtx.fillRect(cx, cy, 30, 30);
    mapCtx.strokeStyle = 'rgba(255, 240, 210, 0.25)';
    mapCtx.lineWidth = 2;
    mapCtx.strokeRect(cx + 1, cy + 1, 28, 28);

    // Отверстие замка контейнера
    mapCtx.fillStyle = 'rgba(18, 16, 14, 0.82)';
    mapCtx.fillRect(cx + 8, cy + 10, 14, 10);

    bumpCtx.fillStyle = '#f2f2f2';
    bumpCtx.fillRect(cx, cy, 30, 30);
    bumpCtx.fillStyle = '#222222';
    bumpCtx.fillRect(cx + 8, cy + 10, 14, 10);
  }

  // Заклёпки по верхней и нижней балкам и боковым стойкам
  const drawRivet = (rx, ry) => {
    mapCtx.fillStyle = 'rgba(16, 12, 8, 0.48)';
    mapCtx.beginPath();
    mapCtx.arc(rx + 1, ry + 1.4, 3.6, 0, Math.PI * 2);
    mapCtx.fill();

    const rg = mapCtx.createRadialGradient(rx - 1, ry - 1, 0.5, rx, ry, 3.4);
    rg.addColorStop(0, rgbStr(lightRgb.r * 1.12, lightRgb.g * 1.12, lightRgb.b * 1.12));
    rg.addColorStop(0.6, rgbStr(frameRgb.r, frameRgb.g, frameRgb.b));
    rg.addColorStop(1, rgbStr(darkRgb.r * 0.8, darkRgb.g * 0.8, darkRgb.b * 0.8));
    mapCtx.fillStyle = rg;
    mapCtx.beginPath();
    mapCtx.arc(rx, ry, 3.4, 0, Math.PI * 2);
    mapCtx.fill();

    const brg = bumpCtx.createRadialGradient(rx, ry, 0.4, rx, ry, 3.8);
    brg.addColorStop(0, '#ffffff');
    brg.addColorStop(0.7, '#d4d4d4');
    brg.addColorStop(1, '#9a9a9a');
    bumpCtx.fillStyle = brg;
    bumpCtx.beginPath();
    bumpCtx.arc(rx, ry, 3.8, 0, Math.PI * 2);
    bumpCtx.fill();
  };

  for (let i = 0; i < 12; i++) {
    const rx = 56 + i * ((size - 112) / 11);
    drawRivet(rx, 26);
    drawRivet(rx, size - 26);
  }
  for (let i = 0; i < 8; i++) {
    const ry = 76 + i * ((size - 152) / 7);
    drawRivet(19, ry);
    drawRivet(size - 19, ry);
  }

  // Лёгкие потёртости краски по углам и рёбрам (стилизованный износ, без грязи)
  for (let i = 0; i < 42; i++) {
    const nearEdge = rng() > 0.35;
    const sx = nearEdge
      ? (rng() > 0.5 ? rng() * 58 : size - rng() * 58)
      : innerX + rng() * innerW;
    const sy = nearEdge
      ? (rng() > 0.5 ? rng() * 68 : size - rng() * 68)
      : innerY + rng() * innerH;
    const len = 6 + rng() * 22;
    const ang = (rng() - 0.5) * 1.2;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    mapCtx.strokeStyle = `rgba(225, 220, 208, ${0.18 + rng() * 0.22})`;
    mapCtx.lineWidth = 1.2 + rng() * 1.6;
    mapCtx.beginPath();
    mapCtx.moveTo(sx, sy);
    mapCtx.lineTo(ex, ey);
    mapCtx.stroke();

    mapCtx.strokeStyle = `rgba(42, 32, 22, ${0.16 + rng() * 0.18})`;
    mapCtx.lineWidth = 1.0;
    mapCtx.beginPath();
    mapCtx.moveTo(sx, sy + 1.2);
    mapCtx.lineTo(ex, ey + 1.2);
    mapCtx.stroke();

    bumpCtx.strokeStyle = 'rgba(72, 72, 72, 0.45)';
    bumpCtx.lineWidth = 1.4;
    bumpCtx.beginPath();
    bumpCtx.moveTo(sx, sy);
    bumpCtx.lineTo(ex, ey);
    bumpCtx.stroke();
  }

  // Аккуратные светоотражающие жёлто-белые уголки маркировки на раме
  mapCtx.fillStyle = 'rgba(255, 245, 200, 0.45)';
  mapCtx.fillRect(innerX + 10, innerY + 12, 34, 8);
  mapCtx.fillRect(innerX + 10, innerY + 25, 20, 5);

  const result = {
    map: makeTexture(mapCanvas, { isColor: true }),
    bumpMap: makeTexture(bumpCanvas, { isColor: false })
  };
  textureCache.set(key, result);
  return result;
}

// ============================================================================
// 9. ЗОЛОТИСТО-ОГНЕННАЯ ВИХРЕВАЯ АУРА АПГРЕЙДА (прозрачный фон, SRGBColorSpace)
// ============================================================================

export function getUpgradeAuraTexture() {
  const key = 'upgrade_aura';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  // 1. Мягкое базовое золотисто-янтарное кольцевое свечение
  const ringGlow = ctx.createRadialGradient(cx, cy, maxR * 0.20, cx, cy, maxR);
  ringGlow.addColorStop(0.0, 'rgba(255, 244, 190, 0.0)');
  ringGlow.addColorStop(0.32, 'rgba(255, 196, 56, 0.14)');
  ringGlow.addColorStop(0.58, 'rgba(255, 218, 92, 0.62)');
  ringGlow.addColorStop(0.74, 'rgba(255, 152, 24, 0.55)');
  ringGlow.addColorStop(0.88, 'rgba(255, 96, 10, 0.20)');
  ringGlow.addColorStop(1.0, 'rgba(255, 80, 0, 0.0)');
  ctx.fillStyle = ringGlow;
  ctx.fillRect(0, 0, size, size);

  // 2. Спиральные языки золотого огня (8 крупных + 8 тонких световых завитков)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const drawSpiralFlame = (startAngle, rInner, rOuter, sweep, maxWidth, colorCore, colorEdge) => {
    const steps = 42;
    for (let i = 0; i < steps - 1; i++) {
      const t0 = i / (steps - 1);
      const t1 = (i + 1) / (steps - 1);
      const a0 = startAngle + t0 * sweep;
      const a1 = startAngle + t1 * sweep;
      const rad0 = lerp(rInner, rOuter, Math.pow(t0, 0.85));
      const rad1 = lerp(rInner, rOuter, Math.pow(t1, 0.85));

      const x0 = cx + Math.cos(a0) * rad0;
      const y0 = cy + Math.sin(a0) * rad0;
      const x1 = cx + Math.cos(a1) * rad1;
      const y1 = cy + Math.sin(a1) * rad1;

      const envelope = Math.sin(t0 * Math.PI);
      const w = Math.max(1.2, maxWidth * envelope);
      const alpha = envelope * (1 - t0 * 0.25);

      // Внешнее огненное свечение языка
      ctx.strokeStyle = colorEdge(alpha * 0.42);
      ctx.lineWidth = w * 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Яркое золотисто-белое ядро
      ctx.strokeStyle = colorCore(alpha * 0.78);
      ctx.lineWidth = w * 0.78;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  };

  const mainArms = 7;
  for (let i = 0; i < mainArms; i++) {
    const baseAngle = (i / mainArms) * Math.PI * 2;
    drawSpiralFlame(
      baseAngle,
      maxR * 0.34,
      maxR * 0.94,
      1.65,
      16,
      (a) => `rgba(255, 248, 200, ${clamp(a, 0, 1)})`,
      (a) => `rgba(255, 148, 20, ${clamp(a, 0, 1)})`
    );
    drawSpiralFlame(
      baseAngle + 0.42,
      maxR * 0.44,
      maxR * 0.98,
      1.25,
      9,
      (a) => `rgba(255, 232, 130, ${clamp(a, 0, 1)})`,
      (a) => `rgba(255, 110, 12, ${clamp(a, 0, 1)})`
    );
  }

  // 3. Чёткое сияющее энергетическое кольцо в ядре вихря
  ctx.strokeStyle = 'rgba(255, 250, 215, 0.88)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 185, 45, 0.45)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Искры золотого света по спиральной орбите
  const rng = createRng(9091);
  for (let i = 0; i < 64; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = maxR * (0.36 + rng() * 0.58);
    const sx = cx + Math.cos(ang) * rad;
    const sy = cy + Math.sin(ang) * rad;
    const sparkR = 2.0 + rng() * 5.2;

    const sg = ctx.createRadialGradient(sx, sy, 0.4, sx, sy, sparkR * 2.2);
    sg.addColorStop(0.0, 'rgba(255, 255, 240, 0.98)');
    sg.addColorStop(0.4, 'rgba(255, 214, 82, 0.72)');
    sg.addColorStop(1.0, 'rgba(255, 130, 15, 0.0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sparkR * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  const tex = makeTexture(canvas, {
    isColor: true,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}
