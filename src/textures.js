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

  // Пиксельный проход: светло-графитовый дневной асфальт/бетон (#5d6776 — #6e7887),
  // чёткие следы шин (#48515e), выразительные трещины (#2a313c), минеральная крошка (#8691a1 / #3d4552)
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
      const slabShift = (hash2(colIdx, rowIdx, 137) - 0.5) * 9.0;

      // Поперечный деформационный шов между плитами
      const fy = (v * slabRows) % 1;
      const seamYDist = Math.min(fy, 1 - fy);
      const jointGap = seamYDist < 0.007 ? 1.0 : 0.0;
      const jointPlate = seamYDist < 0.034 ? 1.0 : 0.0;
      const jointEdge = clamp(1 - Math.abs(seamYDist - 0.034) / 0.010, 0, 1);

      // Продольный технологический шов по центру
      const centerDist = Math.abs(u - 0.5);
      const longSeamSoft = clamp(1 - centerDist / 0.007, 0, 1);

      // Реалистичные двойные колеи износа от шин в обеих полосах + продольные штрихи протектора
      const wheelL1 = Math.exp(-Math.pow((u - 0.21) / 0.056, 2));
      const wheelL2 = Math.exp(-Math.pow((u - 0.36) / 0.056, 2));
      const wheelR1 = Math.exp(-Math.pow((u - 0.64) / 0.056, 2));
      const wheelR2 = Math.exp(-Math.pow((u - 0.79) / 0.056, 2));
      const tireStreak = tileNoise2D(u, v, 96, 6, 461);
      const laneWear =
        Math.max(wheelL1, wheelL2, wheelR1, wheelR2) *
        (0.62 + 0.28 * macro + 0.24 * tireStreak);

      // Лёгкие выветренные следы масла в центре полос
      const oilL = Math.exp(-Math.pow((u - 0.285) / 0.045, 2)) * smoothstep(clamp((macro - 0.44) / 0.34, 0, 1));
      const oilR = Math.exp(-Math.pow((u - 0.715) / 0.045, 2)) * smoothstep(clamp((macro - 0.46) / 0.34, 0, 1));
      const oilStain = Math.max(oilL, oilR) * 0.36;

      // Мягкое краевое AO вдоль бордюров парапетов (без провала в черноту)
      const edgeDist = Math.min(u, 1 - u);
      const edgeAO = edgeDist < 0.085 ? lerp(0.76, 1.0, smoothstep(edgeDist / 0.085)) : 1.0;

      // Базовый светло-графитовый дневной асфальт/бетон (#5d6776 — #6e7887)
      const tone = clamp(
        0.50 +
          (macro - 0.5) * 0.52 +
          (med - 0.5) * 0.34 +
          (grit - 0.5) * 0.28 +
          (fine - 0.5) * 0.20,
        0,
        1
      );
      let r = lerp(89, 118, tone) + slabShift;
      let g = lerp(99, 128, tone) + slabShift;
      let b = lerp(114, 143, tone) + slabShift * 0.96;

      // Чёткие тёмные следы шин по полосам (#48515e) и лёгкие пятна масла
      const tireT = clamp(laneWear * 0.74, 0, 0.84);
      r = lerp(r, 72, tireT) - oilStain * 10.0;
      g = lerp(g, 81, tireT) - oilStain * 10.0;
      b = lerp(b, 94, tireT) - oilStain * 9.0;

      // Контрастная минеральная крошка заполнителя: светлые (#8691a1) и тёмные (#3d4552) зёрна
      if (micro > 0.91) {
        r = lerp(r, 134, 0.85);
        g = lerp(g, 145, 0.85);
        b = lerp(b, 161, 0.85);
      } else if (micro > 0.80) {
        r = lerp(r, 134, 0.42);
        g = lerp(g, 145, 0.42);
        b = lerp(b, 161, 0.42);
      } else if (micro < 0.08) {
        r = lerp(r, 61, 0.85);
        g = lerp(g, 69, 0.85);
        b = lerp(b, 82, 0.85);
      } else if (micro < 0.19) {
        r = lerp(r, 61, 0.42);
        g = lerp(g, 69, 0.42);
        b = lerp(b, 82, 0.42);
      }

      r *= edgeAO;
      g *= edgeAO;
      b *= edgeAO;

      // Выразительные ветвящиеся тёмные трещины асфальта (#2a313c) с лёгким светлым сколом кромки
      const crackNoise1 = tileFbm(u * 1.4, v * 1.4, 6, 6, 3, 521);
      const crackRidge1 = Math.abs(crackNoise1 - 0.5);
      const crack1 = crackRidge1 < 0.012 && macro > 0.42 ? clamp(1 - crackRidge1 / 0.012, 0, 1) * 0.92 : 0;
      const crackRim1 =
        crackRidge1 >= 0.012 && crackRidge1 < 0.019 && macro > 0.42
          ? clamp(1 - (crackRidge1 - 0.012) / 0.007, 0, 1) * 0.28
          : 0;

      const crackNoise2 = tileFbm(u * 2.0 + 0.31, v * 2.0 + 0.17, 8, 8, 2, 577);
      const crackRidge2 = Math.abs(crackNoise2 - 0.5);
      const crack2 = crackRidge2 < 0.0085 && med > 0.48 ? clamp(1 - crackRidge2 / 0.0085, 0, 1) * 0.68 : 0;

      const crackMask = clamp(Math.max(crack1, crack2), 0, 1);
      if (crackRim1 > 0) {
        r = lerp(r, 142, crackRim1);
        g = lerp(g, 152, crackRim1);
        b = lerp(b, 166, crackRim1);
      }
      if (crackMask > 0) {
        const ct = crackMask * 0.92;
        r = lerp(r, 42, ct);
        g = lerp(g, 49, ct);
        b = lerp(b, 60, ct);
      }

      // Продольный шов по центру
      if (longSeamSoft > 0) {
        const st = longSeamSoft * 0.45;
        r = lerp(r, 48, st);
        g = lerp(g, 55, st);
        b = lerp(b, 66, st);
      }

      // Bump: чёткая фактура асфальтовой крошки + глубокие трещины + продольный шов
      let bumpVal =
        136 +
        (med - 0.5) * 48 +
        (grit - 0.5) * 76 +
        (fine - 0.5) * 54 +
        (micro - 0.5) * 50 -
        crackMask * 78 -
        longSeamSoft * 34;

      // Roughness: дневной сухой асфальт (0.62–0.88 => 158–224), глянцеватый накат в колее
      let roughVal =
        196 +
        (macro - 0.5) * 34 +
        (grit - 0.5) * 26 -
        laneWear * 42 -
        oilStain * 24 +
        crackMask * 26;

      // Металлические деформационные швы плит с чёткими светло-серыми фасками
      if (jointPlate > 0.5) {
        const brushed = tileNoise2D(u, v, 128, 16, 619);
        const bevelHighlight = seamYDist > 0.025 && seamYDist < 0.033 ? 30 : 0;
        const innerLip = seamYDist >= 0.007 && seamYDist < 0.012 ? 18 : 0;
        r = 128 + (brushed - 0.5) * 24 + (grit - 0.5) * 8 + bevelHighlight + innerLip;
        g = 138 + (brushed - 0.5) * 24 + (grit - 0.5) * 8 + bevelHighlight + innerLip;
        b = 152 + (brushed - 0.5) * 26 + (grit - 0.5) * 8 + bevelHighlight + innerLip;
        r *= edgeAO;
        g *= edgeAO;
        b *= edgeAO;
        bumpVal = 168 + (brushed - 0.5) * 20 + (bevelHighlight + innerLip) * 0.9;
        roughVal = 96 + (brushed - 0.5) * 26;

        if (jointGap > 0.5) {
          r = 34;
          g = 40;
          b = 49;
          bumpVal = 10;
          roughVal = 236;
        }
      } else if (jointEdge > 0) {
        r = lerp(r, 56, jointEdge * 0.52);
        g = lerp(g, 64, jointEdge * 0.52);
        b = lerp(b, 76, jointEdge * 0.50);
        bumpVal -= jointEdge * 50;
      }

      mData[idx] = clamp(r, 26, 238);
      mData[idx + 1] = clamp(g, 30, 240);
      mData[idx + 2] = clamp(b, 36, 244);
      mData[idx + 3] = 255;

      const bv = clamp(bumpVal, 8, 250);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;

      const rv = clamp(roughVal, 74, 242);
      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Тёмные заклёпки/анкерные болты с чёткой светло-серой фаской вдоль стальных стыков плит
  const boltCount = 12;
  for (let row = 0; row < slabRows; row++) {
    const sy = (row / slabRows) * size;
    for (let i = 0; i < boltCount; i++) {
      const bx = ((i + 0.5) / boltCount) * size;
      for (const offsetY of [-10, 10]) {
        const by = ((sy + offsetY) % size + size) % size;

        // Светло-серая фаска углубления вокруг заклёпки
        mapCtx.fillStyle = 'rgba(188, 198, 212, 0.85)';
        mapCtx.beginPath();
        mapCtx.arc(bx - 0.5, by - 0.5, 3.6, 0, Math.PI * 2);
        mapCtx.fill();

        // Тень под заклёпкой
        mapCtx.fillStyle = 'rgba(22, 27, 36, 0.82)';
        mapCtx.beginPath();
        mapCtx.arc(bx + 0.7, by + 0.9, 3.1, 0, Math.PI * 2);
        mapCtx.fill();

        // Тёмная металлическая шляпка заклёпки
        mapCtx.fillStyle = '#2d3542';
        mapCtx.beginPath();
        mapCtx.arc(bx, by, 2.5, 0, Math.PI * 2);
        mapCtx.fill();

        // Микроблик на вершине заклёпки
        mapCtx.fillStyle = 'rgba(176, 188, 204, 0.65)';
        mapCtx.beginPath();
        mapCtx.arc(bx - 0.7, by - 0.7, 0.9, 0, Math.PI * 2);
        mapCtx.fill();

        // Выпуклость заклёпки в bumpMap и металлический блеск в roughnessMap
        bumpCtx.fillStyle = '#fafafa';
        bumpCtx.beginPath();
        bumpCtx.arc(bx, by, 3.0, 0, Math.PI * 2);
        bumpCtx.fill();

        roughCtx.fillStyle = '#525252';
        roughCtx.beginPath();
        roughCtx.arc(bx, by, 3.0, 0, Math.PI * 2);
        roughCtx.fill();
      }
    }
  }

  // Сочная, контрастная дорожная разметка (жёлто-янтарные края #f5b81d + чистый белый центр #eef3f8)
  const rng = createRng(7717);
  const drawRoadPaint = (rx, ry, rw, rh, color, alpha = 0.97, scuffAlpha = 0.22) => {
    mapCtx.save();
    // Тонкая тёмная подложка по краю краски для резкого силуэта в перспективе
    mapCtx.fillStyle = 'rgba(34, 41, 52, 0.42)';
    mapCtx.fillRect(rx - 1, ry, rw + 2, rh);

    mapCtx.fillStyle = color;
    mapCtx.globalAlpha = alpha;
    mapCtx.fillRect(rx, ry, rw, rh);

    // Аккуратные микропотёртости асфальта без «грязи»
    mapCtx.globalAlpha = 1.0;
    mapCtx.fillStyle = `rgba(82, 92, 106, ${scuffAlpha})`;
    const scuffCount = Math.max(10, Math.round((rw * rh) / 155));
    for (let i = 0; i < scuffCount; i++) {
      const cx = rx + rng() * rw;
      const cy = ry + rng() * rh;
      mapCtx.fillRect(cx, cy, 1.0 + rng() * 1.8, 1.5 + rng() * 3.8);
    }
    mapCtx.restore();

    bumpCtx.fillStyle = 'rgba(212, 212, 212, 0.50)';
    bumpCtx.fillRect(rx, ry, rw, rh);

    roughCtx.fillStyle = 'rgba(136, 136, 136, 0.65)';
    roughCtx.fillRect(rx, ry, rw, rh);
  };

  // Насыщенные жёлто-янтарные краевые линии безопасности у парапетов
  drawRoadPaint(20, 0, 12, size, '#f5b81d', 0.97, 0.20);
  drawRoadPaint(size - 32, 0, 12, size, '#f5b81d', 0.97, 0.20);

  // Чёткая внутренняя белая окантовка-акцент обочины
  drawRoadPaint(37, 0, 5, size, '#eef3f8', 0.85, 0.18);
  drawRoadPaint(size - 42, 0, 5, size, '#eef3f8', 0.85, 0.18);

  // Сочная белая прерывистая центральная разметка (2 штриха на тайл 512px)
  drawRoadPaint(size * 0.5 - 6.5, 38, 13, 160, '#eef3f8', 0.98, 0.16);
  drawRoadPaint(size * 0.5 - 6.5, 294, 13, 160, '#eef3f8', 0.98, 0.16);

  return { mapCanvas, bumpCanvas, roughCanvas };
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
      let r = 56 + slabTone + (stoneNoise - 0.5) * 28 + (fineGrain - 0.5) * 18 + (micro - 0.5) * 14;
      let g = 68 + slabTone + (stoneNoise - 0.5) * 28 + (fineGrain - 0.5) * 18 + (micro - 0.5) * 14;
      let b = 86 + slabTone + (stoneNoise - 0.5) * 26 + (fineGrain - 0.5) * 16 + (micro - 0.5) * 12;
      let bump = 132 + (stoneNoise - 0.5) * 62 + (fineGrain - 0.5) * 40 + (micro - 0.5) * 26;
      let rough = 208 + (stoneNoise - 0.5) * 28;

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

  // Чёткая припорошенная центральная разметка
  mapCtx.fillStyle = 'rgba(244, 250, 255, 0.78)';
  mapCtx.fillRect(size * 0.5 - 5, 38, 10, 148);
  mapCtx.fillRect(size * 0.5 - 5, 294, 10, 148);

  return { mapCanvas, bumpCanvas, roughCanvas };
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

  return { mapCanvas, bumpCanvas, roughCanvas };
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

  return { mapCanvas, bumpCanvas, roughCanvas };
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

  return { mapCanvas, bumpCanvas, roughCanvas };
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

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildJungleRoadTextures() {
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

  const cols = 4;
  const rows = 6;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const rowIdx = Math.floor(v * rows);
      const uShift = (u * cols + (rowIdx % 2) * 0.5) % cols;
      const colIdx = Math.floor(uShift);
      const fx = uShift - colIdx;
      const fy = v * rows - rowIdx;

      const seam = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy));
      const isMortar = seam < 0.042;
      const blockVar = (hash2(colIdx, rowIdx, 6203) - 0.5) * 20;

      const stone = tileFbm(u, v, 8, 8, 4, 6217);
      const mossNoise = tileFbm(u, v, 6, 6, 3, 6247);
      const grit = tileNoise2D(u, v, 72, 72, 6263);

      // Замшелый древний каменный виадук
      let r = 84 + blockVar + (stone - 0.5) * 32 + (grit - 0.5) * 16;
      let g = 92 + blockVar + (stone - 0.5) * 34 + (grit - 0.5) * 16;
      let b = 82 + blockVar + (stone - 0.5) * 28 + (grit - 0.5) * 14;
      let bv = 148 + (stone - 0.5) * 56 + (grit - 0.5) * 36;
      let rv = 216 + (stone - 0.5) * 24;

      const edgeDist = Math.min(u, 1 - u);
      const edgeMoss = smoothstep(clamp(1 - (edgeDist - 0.03) / (0.14 + mossNoise * 0.09), 0, 1));
      const crackMoss = isMortar ? clamp(0.45 + mossNoise * 0.55, 0, 1) : 0;
      const patchMoss = smoothstep(clamp((mossNoise - 0.64) / 0.24, 0, 1)) * 0.65;
      const moss = clamp(Math.max(edgeMoss, crackMoss, patchMoss), 0, 1);

      if (isMortar) {
        r *= 0.54;
        g *= 0.60;
        b *= 0.52;
        bv = 44;
        rv = 240;
      }

      if (moss > 0.01) {
        const mR = lerp(34, 64, grit);
        const mG = lerp(88, 134, mossNoise);
        const mB = lerp(38, 62, grit);
        r = lerp(r, mR, moss * 0.85);
        g = lerp(g, mG, moss * 0.88);
        b = lerp(b, mB, moss * 0.85);
        bv = lerp(bv, 168 + (grit - 0.5) * 40, moss * 0.6);
        rv = lerp(rv, 232, moss * 0.7);
      }

      mData[idx] = clamp(r, 18, 220);
      mData[idx + 1] = clamp(g, 24, 225);
      mData[idx + 2] = clamp(b, 18, 210);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 12, 248);
      bData[idx + 1] = clamp(bv, 12, 248);
      bData[idx + 2] = clamp(bv, 12, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 90, 250);
      rData[idx + 1] = clamp(rv, 90, 250);
      rData[idx + 2] = clamp(rv, 90, 250);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Резной каменный бордюр и древняя выцветшая центральная тропа
  mapCtx.fillStyle = 'rgba(180, 196, 160, 0.34)';
  mapCtx.fillRect(size * 0.5 - 5, 44, 10, 140);
  mapCtx.fillRect(size * 0.5 - 5, 300, 10, 140);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildIndustrialRoadTextures() {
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

  const cols = 4;
  const rows = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const fx = (u * cols) % 1;
      const fy = (v * rows) % 1;
      const seam = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy));
      const isSeam = seam < 0.022;

      const macro = tileFbm(u, v, 5, 5, 3, 6401);
      const brushed = tileNoise2D(u, v, 110, 22, 6427);
      const grime = tileFbm(u, v, 8, 8, 3, 6451);

      // Клёпаная сталь + индустриальный бетон
      const isSteelStrip = u < 0.16 || u > 0.84 || Math.abs(u - 0.5) < 0.06;
      let r = isSteelStrip ? 72 + (brushed - 0.5) * 20 : 88 + (macro - 0.5) * 24;
      let g = isSteelStrip ? 78 + (brushed - 0.5) * 20 : 92 + (macro - 0.5) * 24;
      let b = isSteelStrip ? 86 + (brushed - 0.5) * 22 : 98 + (macro - 0.5) * 24;

      // Масляно-ржавая патина
      const rust = smoothstep(clamp((grime - 0.62) / 0.28, 0, 1)) * 0.42;
      r = lerp(r, 116, rust);
      g = lerp(g, 74, rust);
      b = lerp(b, 48, rust);

      let bv = isSteelStrip ? 144 + (brushed - 0.5) * 24 : 132 + (macro - 0.5) * 36;
      let rv = isSteelStrip ? 118 + rust * 80 : 206 - (macro - 0.5) * 26;

      if (isSeam) {
        r *= 0.45;
        g *= 0.45;
        b *= 0.48;
        bv = 32;
        rv = 235;
      }

      mData[idx] = clamp(r, 18, 220);
      mData[idx + 1] = clamp(g, 18, 220);
      mData[idx + 2] = clamp(b, 20, 225);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 12, 248);
      bData[idx + 1] = clamp(bv, 12, 248);
      bData[idx + 2] = clamp(bv, 12, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 68, 250);
      rData[idx + 1] = clamp(rv, 68, 250);
      rData[idx + 2] = clamp(rv, 68, 250);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Жёлто-чёрная индустриальная разметка безопасности по краям
  const drawSafetyEdge = (sx, sw) => {
    mapCtx.save();
    mapCtx.beginPath();
    mapCtx.rect(sx, 0, sw, size);
    mapCtx.clip();
    mapCtx.fillStyle = '#eab308';
    mapCtx.fillRect(sx, 0, sw, size);
    mapCtx.fillStyle = '#1e293b';
    const step = 64;
    for (let y = -step; y < size + step * 2; y += step) {
      mapCtx.beginPath();
      mapCtx.moveTo(sx, y);
      mapCtx.lineTo(sx + sw, y - sw);
      mapCtx.lineTo(sx + sw, y - sw + step * 0.46);
      mapCtx.lineTo(sx, y + step * 0.46);
      mapCtx.closePath();
      mapCtx.fill();
    }
    mapCtx.restore();
  };
  drawSafetyEdge(14, 16);
  drawSafetyEdge(size - 30, 16);

  // Заклёпки по стальным стыкам
  for (let row = 0; row < rows; row++) {
    const ry = (row / rows) * size + 12;
    for (let i = 0; i < 12; i++) {
      const rx = ((i + 0.5) / 12) * size;
      mapCtx.fillStyle = '#94a3b8';
      mapCtx.beginPath();
      mapCtx.arc(rx, ry, 2.4, 0, Math.PI * 2);
      mapCtx.fill();
      bumpCtx.fillStyle = '#f2f2f2';
      bumpCtx.beginPath();
      bumpCtx.arc(rx, ry, 2.6, 0, Math.PI * 2);
      bumpCtx.fill();
      roughCtx.fillStyle = '#484848';
      roughCtx.beginPath();
      roughCtx.arc(rx, ry, 2.6, 0, Math.PI * 2);
      roughCtx.fill();
    }
  }

  // Белая промышленная пунктирная разметка
  mapCtx.fillStyle = 'rgba(226, 232, 240, 0.84)';
  mapCtx.fillRect(size * 0.5 - 5, 42, 10, 148);
  mapCtx.fillRect(size * 0.5 - 5, 298, 10, 148);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildSwampRoadTextures() {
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

  const plankRows = 16;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const plankIdx = Math.floor(v * plankRows);
      const fy = (v * plankRows) % 1;
      const isGap = fy < 0.07 || fy > 0.93;
      const plankShift = (hash2(plankIdx, 3, 6607) - 0.5) * 18;

      const grain = tileNoise2D(u, v, 18, 96, 6619);
      const mud = tileFbm(u, v, 6, 6, 4, 6653);
      const slime = tileFbm(u, v, 5, 7, 3, 6679);

      // Выветренные доски и грязный болотный настил
      let r = 82 + plankShift + (grain - 0.5) * 24;
      let g = 74 + plankShift + (grain - 0.5) * 20;
      let b = 56 + plankShift + (grain - 0.5) * 16;
      let bv = 148 + (grain - 0.5) * 44;
      let rv = 205 + (grain - 0.5) * 24;

      if (isGap) {
        r = 26;
        g = 32;
        b = 20;
        bv = 24;
        rv = 240;
      }

      // Грязные влажные пятна и ядовито-зелёная тина по краям
      const mudMask = smoothstep(clamp((mud - 0.54) / 0.28, 0, 1)) * 0.72;
      r = lerp(r, 52, mudMask);
      g = lerp(g, 48, mudMask);
      b = lerp(b, 34, mudMask);
      rv = lerp(rv, 92, mudMask);

      const edgeDist = Math.min(u, 1 - u);
      const toxicEdge = smoothstep(clamp(1 - (edgeDist - 0.02) / (0.14 + slime * 0.08), 0, 1));
      if (toxicEdge > 0.02) {
        r = lerp(r, 56, toxicEdge * 0.7);
        g = lerp(g, 118, toxicEdge * 0.78);
        b = lerp(b, 32, toxicEdge * 0.7);
        rv = lerp(rv, 68, toxicEdge * 0.6);
      }

      mData[idx] = clamp(r, 14, 210);
      mData[idx + 1] = clamp(g, 18, 210);
      mData[idx + 2] = clamp(b, 12, 185);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 12, 248);
      bData[idx + 1] = clamp(bv, 12, 248);
      bData[idx + 2] = clamp(bv, 12, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 52, 250);
      rData[idx + 1] = clamp(rv, 52, 250);
      rData[idx + 2] = clamp(rv, 52, 250);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Стальные направляющие полосы для колёс на болотном настиле
  mapCtx.fillStyle = 'rgba(132, 204, 22, 0.36)';
  mapCtx.fillRect(24, 0, 8, size);
  mapCtx.fillRect(size - 32, 0, 8, size);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildCanyonRedRoadTextures() {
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

      const fx = (u * 4) % 1;
      const fy = (v * 4) % 1;
      const isSeam = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy)) < 0.020;

      const dust = tileFbm(u, v, 6, 6, 4, 6803);
      const brushed = tileNoise2D(u, v, 88, 24, 6827);

      // Тёмный марсианский сплав, занесённый красной пылью
      let r = 84 + (brushed - 0.5) * 18;
      let g = 58 + (brushed - 0.5) * 14;
      let b = 52 + (brushed - 0.5) * 14;
      let bv = 138 + (brushed - 0.5) * 26;
      let rv = 148 + (dust - 0.5) * 32;

      if (isSeam) {
        r *= 0.48;
        g *= 0.45;
        b *= 0.45;
        bv = 38;
      }

      const edgeDist = Math.min(u, 1 - u);
      const edgeDust = smoothstep(clamp(1 - (edgeDist - 0.04) / (0.18 + dust * 0.10), 0, 1));
      const patchDust = smoothstep(clamp((dust - 0.56) / 0.28, 0, 1)) * 0.62;
      const dAmt = clamp(Math.max(edgeDust, patchDust), 0, 1);

      r = lerp(r, lerp(172, 212, dust), dAmt);
      g = lerp(g, lerp(78, 108, dust), dAmt);
      b = lerp(b, lerp(52, 72, dust), dAmt);
      rv = lerp(rv, 236, dAmt);

      mData[idx] = clamp(r, 20, 240);
      mData[idx + 1] = clamp(g, 16, 190);
      mData[idx + 2] = clamp(b, 14, 160);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 14, 248);
      bData[idx + 1] = clamp(bv, 14, 248);
      bData[idx + 2] = clamp(bv, 14, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 86, 252);
      rData[idx + 1] = clamp(rv, 86, 252);
      rData[idx + 2] = clamp(rv, 86, 252);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Оранжево-янтарная марсианская разметка колонии
  mapCtx.fillStyle = 'rgba(251, 146, 60, 0.85)';
  mapCtx.fillRect(22, 0, 9, size);
  mapCtx.fillRect(size - 31, 0, 9, size);
  mapCtx.fillStyle = 'rgba(253, 186, 116, 0.88)';
  mapCtx.fillRect(size * 0.5 - 6, 40, 12, 146);
  mapCtx.fillRect(size * 0.5 - 6, 296, 12, 146);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildSpaceportRoadTextures() {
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

      const fx = (u * 4) % 1;
      const fy = (v * 4) % 1;
      const isSeam = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy)) < 0.018;

      const brushed = tileNoise2D(u, v, 128, 18, 7001);
      const panelVar = tileFbm(u, v, 4, 4, 3, 7027);

      // Титановая взлётная полоса космодрома
      let r = 74 + (panelVar - 0.5) * 20 + (brushed - 0.5) * 14;
      let g = 86 + (panelVar - 0.5) * 22 + (brushed - 0.5) * 14;
      let b = 108 + (panelVar - 0.5) * 26 + (brushed - 0.5) * 16;
      let bv = 136 + (brushed - 0.5) * 20;
      let rv = 112 + (panelVar - 0.5) * 28;

      if (isSeam) {
        r *= 0.45;
        g *= 0.52;
        b *= 0.62;
        bv = 38;
        rv = 180;
      }

      mData[idx] = clamp(r, 18, 235);
      mData[idx + 1] = clamp(g, 22, 240);
      mData[idx + 2] = clamp(b, 28, 248);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 14, 248);
      bData[idx + 1] = clamp(bv, 14, 248);
      bData[idx + 2] = clamp(bv, 14, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 58, 240);
      rData[idx + 1] = clamp(rv, 58, 240);
      rData[idx + 2] = clamp(rv, 58, 240);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Посадочные огни и светящиеся шевроны космодрома
  mapCtx.fillStyle = '#38bdf8';
  mapCtx.fillRect(20, 0, 8, size);
  mapCtx.fillRect(size - 28, 0, 8, size);

  mapCtx.fillStyle = '#e0f2fe';
  mapCtx.fillRect(size * 0.5 - 5, 32, 10, 148);
  mapCtx.fillRect(size * 0.5 - 5, 288, 10, 148);

  // Светящиеся посадочные шевроны
  mapCtx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  mapCtx.lineWidth = 8;
  mapCtx.lineCap = 'round';
  for (const cy of [128, 384]) {
    mapCtx.beginPath();
    mapCtx.moveTo(size * 0.5 - 64, cy + 28);
    mapCtx.lineTo(size * 0.5, cy - 22);
    mapCtx.lineTo(size * 0.5 + 64, cy + 28);
    mapCtx.stroke();
  }
  roughCtx.fillStyle = '#303030';
  roughCtx.fillRect(20, 0, 8, size);
  roughCtx.fillRect(size - 28, 0, 8, size);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildRuinsRoadTextures() {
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

  const cols = 4;
  const rows = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const rowIdx = Math.floor(v * rows);
      const uShift = (u * cols + (rowIdx % 2) * 0.5) % cols;
      const colIdx = Math.floor(uShift);
      const fx = uShift - colIdx;
      const fy = v * rows - rowIdx;
      const seam = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy));
      const isSeam = seam < 0.036;
      const blockVar = (hash2(colIdx, rowIdx, 7207) - 0.5) * 22;

      const stone = tileFbm(u, v, 8, 8, 4, 7219);
      const grit = tileNoise2D(u, v, 80, 80, 7243);

      // Древние резные плиты из золотистого песчаника
      let r = 176 + blockVar + (stone - 0.5) * 32 + (grit - 0.5) * 16;
      let g = 142 + blockVar * 0.85 + (stone - 0.5) * 28 + (grit - 0.5) * 14;
      let b = 96 + blockVar * 0.7 + (stone - 0.5) * 22 + (grit - 0.5) * 12;
      let bv = 152 + (stone - 0.5) * 52 + (grit - 0.5) * 34;
      let rv = 224 + (stone - 0.5) * 20;

      if (isSeam) {
        r *= 0.62;
        g *= 0.58;
        b *= 0.52;
        bv = 38;
        rv = 244;
      }

      mData[idx] = clamp(r, 34, 244);
      mData[idx + 1] = clamp(g, 28, 224);
      mData[idx + 2] = clamp(b, 20, 188);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 14, 250);
      bData[idx + 1] = clamp(bv, 14, 250);
      bData[idx + 2] = clamp(bv, 14, 250);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 140, 254);
      rData[idx + 1] = clamp(rv, 140, 254);
      rData[idx + 2] = clamp(rv, 140, 254);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Резной орнамент-фриз вдоль краёв храмового моста
  mapCtx.strokeStyle = 'rgba(110, 74, 38, 0.62)';
  mapCtx.lineWidth = 4;
  mapCtx.strokeRect(18, 0, 18, size);
  mapCtx.strokeRect(size - 36, 0, 18, size);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildGlacierRoadTextures() {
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

      const depth = tileFbm(u, v, 5, 5, 4, 7411);
      const crystal = tileFbm(u, v, 12, 12, 3, 7433);
      const crackA = Math.abs(tileFbm(u * 1.5, v * 1.5, 6, 6, 3, 7457) - 0.5);
      const crackB = Math.abs(tileFbm((u + 0.31) * 1.8, (v + 0.23) * 1.8, 7, 7, 3, 7481) - 0.5);
      const crack = clamp(
        (crackA < 0.014 ? 1 - crackA / 0.014 : 0) +
          (crackB < 0.010 ? 1 - crackB / 0.010 : 0) * 0.75,
        0,
        1
      );

      // Кристальный голубой ледник с яркими белыми трещинами
      let r = lerp(76, 142, depth) + (crystal - 0.5) * 24;
      let g = lerp(152, 214, depth) + (crystal - 0.5) * 24;
      let b = lerp(198, 246, depth) + (crystal - 0.5) * 18;
      let bv = 134 + (crystal - 0.5) * 28 - crack * 62;
      let rv = 46 + (crystal - 0.5) * 26 + crack * 140;

      if (crack > 0.04) {
        r = lerp(r, 240, crack * 0.85);
        g = lerp(g, 250, crack * 0.88);
        b = lerp(b, 255, crack * 0.92);
      }

      const edgeDist = Math.min(u, 1 - u);
      const frostEdge = smoothstep(clamp(1 - (edgeDist - 0.02) / 0.14, 0, 1));
      r = lerp(r, 232, frostEdge * 0.75);
      g = lerp(g, 246, frostEdge * 0.75);
      b = lerp(b, 255, frostEdge * 0.75);
      rv = lerp(rv, 195, frostEdge * 0.7);

      mData[idx] = clamp(r, 40, 255);
      mData[idx + 1] = clamp(g, 90, 255);
      mData[idx + 2] = clamp(b, 140, 255);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 14, 248);
      bData[idx + 1] = clamp(bv, 14, 248);
      bData[idx + 2] = clamp(bv, 14, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 22, 240);
      rData[idx + 1] = clamp(rv, 22, 240);
      rData[idx + 2] = clamp(rv, 22, 240);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildNeonTokyoRoadTextures() {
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

      const macro = tileFbm(u, v, 5, 5, 4, 7603);
      const grit = tileNoise2D(u, v, 92, 92, 7621);
      const sheen = tileFbm(u, v, 4, 8, 3, 7649);

      // Глубокий угольный токийский экспрессвей с неоновыми отблесками
      let r = 24 + (macro - 0.5) * 18 + (grit - 0.5) * 10;
      let g = 26 + (macro - 0.5) * 18 + (grit - 0.5) * 10;
      let b = 36 + (macro - 0.5) * 22 + (grit - 0.5) * 12;

      // Розово-циановые неоновые отсветы у краёв дороги
      const leftGlow = Math.exp(-Math.pow(u / 0.22, 2)) * (0.45 + 0.55 * sheen);
      const rightGlow = Math.exp(-Math.pow((1 - u) / 0.22, 2)) * (0.45 + 0.55 * sheen);
      r += leftGlow * 54 + rightGlow * 12;
      g += leftGlow * 14 + rightGlow * 48;
      b += leftGlow * 44 + rightGlow * 66;

      const bv = clamp(132 + (grit - 0.5) * 34, 24, 240);
      const rv = clamp(128 + (macro - 0.5) * 36 - (leftGlow + rightGlow) * 48, 36, 220);

      mData[idx] = clamp(r, 10, 240);
      mData[idx + 1] = clamp(g, 10, 240);
      mData[idx + 2] = clamp(b, 16, 250);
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

  // Неоновые розовые и циановые краевые линии + чёткая японская белая разметка
  mapCtx.fillStyle = '#f472b6';
  mapCtx.fillRect(18, 0, 7, size);
  mapCtx.fillStyle = '#22d3ee';
  mapCtx.fillRect(size - 25, 0, 7, size);

  mapCtx.fillStyle = '#f8fafc';
  mapCtx.fillRect(size * 0.5 - 5, 36, 10, 148);
  mapCtx.fillRect(size * 0.5 - 5, 292, 10, 148);

  return { mapCanvas, bumpCanvas, roughCanvas };
}

function buildCitadelOmegaRoadTextures() {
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

      const gx = (u * 6) % 1;
      const gy = (v * 6) % 1;
      const isSeam = Math.min(Math.min(gx, 1 - gx), Math.min(gy, 1 - gy)) < 0.025;
      const brushed = tileNoise2D(u, v, 96, 20, 7817);
      const panel = tileFbm(u, v, 4, 4, 3, 7841);

      // Обсидианово-багровая бронепалуба Синдиката
      let r = 24 + (panel - 0.5) * 14 + (brushed - 0.5) * 10;
      let g = 16 + (panel - 0.5) * 10 + (brushed - 0.5) * 8;
      let b = 22 + (panel - 0.5) * 12 + (brushed - 0.5) * 10;
      let bv = 140 + (brushed - 0.5) * 22;
      let rv = 104 + (panel - 0.5) * 30;

      if (isSeam) {
        r = 168;
        g = 22;
        b = 38;
        bv = 52;
        rv = 70;
      }

      mData[idx] = clamp(r, 8, 255);
      mData[idx + 1] = clamp(g, 6, 220);
      mData[idx + 2] = clamp(b, 8, 220);
      mData[idx + 3] = 255;

      bData[idx] = clamp(bv, 14, 248);
      bData[idx + 1] = clamp(bv, 14, 248);
      bData[idx + 2] = clamp(bv, 14, 248);
      bData[idx + 3] = 255;

      rData[idx] = clamp(rv, 42, 236);
      rData[idx + 1] = clamp(rv, 42, 236);
      rData[idx + 2] = clamp(rv, 42, 236);
      rData[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Светящиеся багровые энергоканалы по краям и шевроны Синдиката
  const drawCrimsonStrip = (cx) => {
    const g = mapCtx.createLinearGradient(cx - 22, 0, cx + 22, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(220, 38, 38, 0.65)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mapCtx.fillStyle = g;
    mapCtx.fillRect(cx - 22, 0, 44, size);
    mapCtx.fillStyle = '#f87171';
    mapCtx.fillRect(cx - 4, 0, 8, size);
    roughCtx.fillStyle = '#303030';
    roughCtx.fillRect(cx - 4, 0, 8, size);
  };
  drawCrimsonStrip(22);
  drawCrimsonStrip(size - 22);

  mapCtx.fillStyle = '#ef4444';
  mapCtx.fillRect(size * 0.5 - 5, 36, 10, 148);
  mapCtx.fillRect(size * 0.5 - 5, 292, 10, 148);

  mapCtx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
  mapCtx.lineWidth = 5;
  for (const cy of [128, 384]) {
    mapCtx.beginPath();
    mapCtx.moveTo(size * 0.5 - 52, cy + 22);
    mapCtx.lineTo(size * 0.5, cy - 18);
    mapCtx.lineTo(size * 0.5 + 52, cy + 22);
    mapCtx.stroke();
  }

  return { mapCanvas, bumpCanvas, roughCanvas };
}

// ============================================================================
// 1a. ПОГОДНЫЕ ОВЕРЛЕИ ДОРОЖНОГО ПОКРЫТИЯ ('wet' — мокрый асфальт и лужи, 'snow' — сугробы)
// ============================================================================

function applyRoadSurfaceOverlay(mapCanvas, bumpCanvas, roughCanvas, surface, biomeKey) {
  if (surface !== 'wet' && surface !== 'snow') return;

  const size = mapCanvas.width;
  const mapCtx = mapCanvas.getContext('2d');
  const bumpCtx = bumpCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');

  const mapImg = mapCtx.getImageData(0, 0, size, size);
  const bumpImg = bumpCtx.getImageData(0, 0, size, size);
  const roughImg = roughCtx.getImageData(0, 0, size, size);
  const mData = mapImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  if (surface === 'wet') {
    const isNeon = biomeKey === 'neon_tokyo' || biomeKey === 'cyber';
    const isWarm = biomeKey === 'volcano' || biomeKey === 'citadel_omega';

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;

        // Бесшовные органичные лужи, чуть чаще в колеях и ближе к бордюрам
        const pNoise = tileFbm(u, v, 3, 4, 3, 9103);
        const pDetail = tileFbm(u, v, 7, 7, 2, 9137);
        const laneBias =
          Math.exp(-Math.pow((u - 0.25) / 0.16, 2)) +
          Math.exp(-Math.pow((u - 0.75) / 0.16, 2));
        const puddleField = pNoise * 0.72 + pDetail * 0.28 + laneBias * 0.09;
        const puddleMask = smoothstep(clamp((puddleField - 0.54) / 0.11, 0, 1));
        const puddleRim = Math.pow(puddleMask * (1 - puddleMask) * 4, 1.35);

        // 1. Глубокое зеркально-тёмное влажное затемнение всей дороги
        let r = mData[idx] * 0.58;
        let g = mData[idx + 1] * 0.61;
        let b = mData[idx + 2] * 0.69;
        let bv = bData[idx];
        let rv = rData[idx] * 0.44;

        // 2. Зеркальные глянцевые лужи с резким ярким ободком и сверхнизким roughness (~12/255)
        if (puddleMask > 0.01) {
          const sheen = 0.50 + 0.50 * tileNoise2D(u, v, 6, 10, 9173);
          let reflR = lerp(30, 88, sheen);
          let reflG = lerp(66, 138, sheen);
          let reflB = lerp(104, 182, sheen);
          let rimR = 192;
          let rimG = 228;
          let rimB = 255;
          if (isNeon) {
            const leftBias = 1 - u;
            reflR = lerp(38, 152, leftBias * sheen);
            reflG = lerp(62, 136, (1 - leftBias) * sheen);
            reflB = lerp(142, 198, sheen);
            rimR = lerp(244, 125, u);
            rimG = lerp(140, 240, u);
            rimB = 255;
          } else if (isWarm) {
            reflR = lerp(104, 168, sheen);
            reflG = lerp(42, 74, sheen);
            reflB = lerp(44, 62, sheen);
            rimR = 255;
            rimG = 186;
            rimB = 112;
          }

          r = lerp(r * 0.78, reflR, puddleMask * 0.68) + rimR * puddleRim * 0.34;
          g = lerp(g * 0.78, reflG, puddleMask * 0.72) + rimG * puddleRim * 0.36;
          b = lerp(b * 0.82, reflB, puddleMask * 0.76) + rimB * puddleRim * 0.40;

          // Стоячая вода идеально ровная в bumpMap и зеркальная (12/255) в roughnessMap
          bv = lerp(bv, 128, puddleMask * 0.95) + puddleRim * 18;
          rv = lerp(rv, 12, puddleMask);
        }

        mData[idx] = clamp(r, 8, 255);
        mData[idx + 1] = clamp(g, 10, 255);
        mData[idx + 2] = clamp(b, 14, 255);

        const bOut = clamp(bv, 8, 250);
        bData[idx] = bOut;
        bData[idx + 1] = bOut;
        bData[idx + 2] = bOut;

        const rOut = clamp(rv, 14, 250);
        rData[idx] = rOut;
        rData[idx + 1] = rOut;
        rData[idx + 2] = rOut;
      }
    }

    mapCtx.putImageData(mapImg, 0, 0);
    bumpCtx.putImageData(bumpImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);

    // Концентрические круги от капель дождя на поверхности луж
    const rng = createRng(9209);
    const rippleColor = isNeon
      ? 'rgba(165, 243, 252, 0.46)'
      : isWarm
        ? 'rgba(253, 186, 116, 0.40)'
        : 'rgba(220, 244, 255, 0.44)';
    mapCtx.strokeStyle = rippleColor;
    bumpCtx.strokeStyle = 'rgba(176, 176, 176, 0.35)';
    for (let i = 0; i < 14; i++) {
      const rx = (rng() > 0.5 ? 0.16 + rng() * 0.24 : 0.60 + rng() * 0.24) * size;
      const ry = rng() * size;
      const rad = 10 + rng() * 20;
      for (const oy of [-size, 0, size]) {
        const cy = ry + oy;
        if (cy + rad < -4 || cy - rad > size + 4) continue;
        mapCtx.lineWidth = 1.6;
        mapCtx.beginPath();
        mapCtx.arc(rx, cy, rad, 0, Math.PI * 2);
        mapCtx.stroke();

        mapCtx.lineWidth = 1.0;
        mapCtx.beginPath();
        mapCtx.arc(rx, cy, rad * 0.55, 0, Math.PI * 2);
        mapCtx.stroke();

        bumpCtx.lineWidth = 1.4;
        bumpCtx.beginPath();
        bumpCtx.arc(rx, cy, rad, 0, Math.PI * 2);
        bumpCtx.stroke();
      }
    }
    return;
  }

  // surface === 'snow': заснеженная дорога, сугробы по краям, колеи и изморозь
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const driftNoise = tileFbm(u, v, 4, 6, 3, 9311);
      const snowRelief = tileFbm(u, v, 10, 10, 4, 9343);
      const fineFrost = tileNoise2D(u, v, 64, 64, 9377);
      const sparkle = hash2(x, y, 9413);

      // Сугробы вдоль обеих обочин
      const edgeDist = Math.min(u, 1 - u);
      const driftWidth = 0.175 + (driftNoise - 0.5) * 0.085;
      const edgeDrift = smoothstep(clamp(1 - (edgeDist - driftWidth * 0.35) / (driftWidth * 0.72), 0, 1));

      // Две контрастные накатанные колеи шин на тёмном асфальте + узкая тропа по центру
      const trackL = Math.exp(-Math.pow((u - 0.28) / 0.068, 2));
      const trackR = Math.exp(-Math.pow((u - 0.72) / 0.068, 2));
      const bootTrack = Math.exp(-Math.pow((u - 0.50) / 0.048, 2)) * 0.48;
      const trackMask = clamp(Math.max(trackL, trackR, bootTrack), 0, 1);

      // Чёткий контраст: плотный белый снег на обочинах и межколейке vs тёмный протаявший асфальт в колее
      const frostVeil = clamp(0.50 + (snowRelief - 0.5) * 0.62, 0.14, 0.96);
      const snowAmount = clamp(
        Math.max(edgeDrift, frostVeil * (1 - trackMask * 0.88)),
        0,
        1
      );
      const snowEdgeShadow = Math.pow(snowAmount * (1 - snowAmount) * 4, 1.4);

      // Затемняем оголённый асфальт в колее для резкого контраста со снегом
      const wetDark = 1 - trackMask * 0.28;
      let r = mData[idx] * wetDark;
      let g = mData[idx + 1] * wetDark;
      let b = mData[idx + 2] * (wetDark + 0.04);
      let bv = bData[idx];
      let rv = rData[idx];

      // Глянцевый тёмно-ледяной отблеск внутри накатанных колей
      if (trackMask > 0.22) {
        const iceT = smoothstep(clamp((trackMask - 0.22) / 0.62, 0, 1));
        r = lerp(r, 92, iceT * 0.24);
        g = lerp(g, 126, iceT * 0.28);
        b = lerp(b, 166, iceT * 0.34);
        rv = lerp(rv, 46, iceT * 0.80);
      }

      if (snowAmount > 0.01) {
        const sR = lerp(224, 252, snowRelief) - snowEdgeShadow * 28;
        const sG = lerp(238, 255, snowRelief) - snowEdgeShadow * 16;
        const sB = lerp(250, 255, snowRelief) - snowEdgeShadow * 4;

        r = lerp(r, sR, snowAmount);
        g = lerp(g, sG, snowAmount);
        b = lerp(b, sB, snowAmount);
        bv = lerp(bv, 182 + edgeDrift * 66 + (snowRelief - 0.5) * 48, snowAmount);
        rv = lerp(rv, 218 + (fineFrost - 0.5) * 22, snowAmount);
      }

      if (sparkle > 0.982 && snowAmount > 0.25) {
        r = 255;
        g = 255;
        b = 255;
        rv = Math.min(rv, 56);
      }

      mData[idx] = clamp(r, 0, 255);
      mData[idx + 1] = clamp(g, 0, 255);
      mData[idx + 2] = clamp(b, 0, 255);

      const bOut = clamp(bv, 0, 255);
      bData[idx] = bOut;
      bData[idx + 1] = bOut;
      bData[idx + 2] = bOut;

      const rOut = clamp(rv, 30, 255);
      rData[idx] = rOut;
      rData[idx + 1] = rOut;
      rData[idx + 2] = rOut;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
}

export function getRoadTextures(themeOrIsWinter = false, surface = 'dry') {
  let themeId = 'highway';
  if (typeof themeOrIsWinter === 'boolean') {
    themeId = themeOrIsWinter ? 'winter' : 'highway';
  } else if (typeof themeOrIsWinter === 'string') {
    themeId = themeOrIsWinter;
  } else if (themeOrIsWinter && typeof themeOrIsWinter === 'object') {
    themeId = themeOrIsWinter.id || (themeOrIsWinter.isWinter ? 'winter' : 'highway');
  }

  const safeSurface = surface === 'wet' || surface === 'snow' ? surface : 'dry';
  const key = `road_${themeId}_${safeSurface}`;
  if (!textureCache.has(key)) {
    let canvases;
    if (themeId === 'winter' || themeId === 'alpine') {
      canvases = buildWinterRoadTextures();
    } else if (themeId === 'city') {
      canvases = buildCityRoadTextures();
    } else if (themeId === 'desert') {
      canvases = buildDesertRoadTextures();
    } else if (themeId === 'volcano') {
      canvases = buildVolcanoRoadTextures();
    } else if (themeId === 'cyber') {
      canvases = buildCyberRoadTextures();
    } else if (themeId === 'jungle') {
      canvases = buildJungleRoadTextures();
    } else if (themeId === 'industrial' || themeId === 'harbor') {
      canvases = buildIndustrialRoadTextures();
    } else if (themeId === 'swamp') {
      canvases = buildSwampRoadTextures();
    } else if (themeId === 'canyon_red') {
      canvases = buildCanyonRedRoadTextures();
    } else if (themeId === 'spaceport' || themeId === 'lunar') {
      canvases = buildSpaceportRoadTextures();
    } else if (themeId === 'ruins') {
      canvases = buildRuinsRoadTextures();
    } else if (themeId === 'glacier') {
      canvases = buildGlacierRoadTextures();
    } else if (themeId === 'neon_tokyo') {
      canvases = buildNeonTokyoRoadTextures();
    } else if (themeId === 'citadel_omega') {
      canvases = buildCitadelOmegaRoadTextures();
    } else {
      canvases = buildAsphaltRoadTextures();
    }

    applyRoadSurfaceOverlay(
      canvases.mapCanvas,
      canvases.bumpCanvas,
      canvases.roughCanvas,
      safeSurface,
      themeId
    );

    textureCache.set(key, {
      map: makeTexture(canvases.mapCanvas, { isColor: true, anisotropy: 8 }),
      bumpMap: makeTexture(canvases.bumpCanvas, { isColor: false, anisotropy: 8 }),
      roughnessMap: makeTexture(canvases.roughCanvas, { isColor: false, anisotropy: 8 })
    });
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
  const isCyber = variant === 'cyber' || variant === 'neon_tokyo';
  const isTokyo = variant === 'neon_tokyo';
  const isCitadel = variant === 'citadel_omega';
  const rng = createRng(isTokyo ? 9511 : isCitadel ? 9613 : isCyber ? 9431 : 8837);

  ctx.fillStyle = isCitadel ? '#11070a' : isCyber ? '#0b1024' : '#1b2434';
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
    ctx.fillStyle = isCitadel
      ? 'rgba(69, 10, 10, 0.6)'
      : isCyber
        ? 'rgba(30, 41, 82, 0.55)'
        : 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, y + cellH - 4, width, 4);

    for (let c = 0; c < cols; c++) {
      const x = padX + c * cellW;
      const litRoll = rng();
      if (isCitadel) {
        if (litRoll > 0.66) {
          ctx.fillStyle = litRoll > 0.85 ? '#fca5a5' : '#ef4444';
        } else if (litRoll > 0.45) {
          ctx.fillStyle = '#450a0a';
        } else {
          ctx.fillStyle = '#0c0507';
        }
      } else if (isTokyo) {
        if (litRoll > 0.46) {
          ctx.fillStyle = litRoll > 0.74 ? '#f472b6' : litRoll > 0.58 ? '#22d3ee' : '#fef08a';
        } else {
          ctx.fillStyle = '#0f172a';
        }
      } else if (isCyber) {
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

  // Вертикальная неоновая полоса акцента для cyber / tokyo / citadel башен
  if (isCitadel) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(2, 0, 6, height);
    ctx.fillRect(width - 8, 0, 6, height);
  } else if (isCyber) {
    ctx.fillStyle = isTokyo ? '#f472b6' : '#06b6d4';
    ctx.fillRect(2, 0, 6, height);
    ctx.fillStyle = isTokyo ? '#22d3ee' : '#d946ef';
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

      // Насыщенный глубокий бирюзово-кобальтовый океан для яркого контраста с краями моста
      let r = lerp(10, 34, wave);
      let g = lerp(78, 148, wave);
      let b = lerp(124, 188, wave);

      // Чёткая бирюзовая подсветка на гребнях зыби
      const crest = smoothstep(clamp((midRipple * 0.56 + fineRipple * 0.44 - 0.52) / 0.26, 0, 1));
      r += crest * 26;
      g += crest * 54;
      b += crest * 48;

      // Искристые солнечные блики на волнах и мелкой ряби
      const glintBase = clamp(midRipple * 0.42 + fineRipple * 0.38 + microSpark * 0.30, 0, 1);
      const softSpec = Math.pow(smoothstep(clamp((glintBase - 0.64) / 0.26, 0, 1)), 2.4);
      const crispSpark = Math.pow(smoothstep(clamp((microSpark * 0.62 + fineRipple * 0.38 - 0.76) / 0.18, 0, 1)), 3.0);
      r += softSpec * 145 + crispSpark * 115;
      g += softSpec * 158 + crispSpark * 120;
      b += softSpec * 152 + crispSpark * 115;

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
    anisotropy: 8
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
  },
  jungle: {
    zenith: 0x1d6b5e,
    mid: 0x4ca696,
    horizon: 0xcbeee0,
    ground: 0x194736,
    sun: 0xfffde6,
    sunGlow: 0xfde047,
    cloudLight: 0xf4fff9,
    cloudShade: 0x7cb8a6,
    sunX: 0.70,
    sunY: 0.26,
    seed: 8713
  },
  industrial: {
    zenith: 0x28323d,
    mid: 0x52606e,
    horizon: 0x9ea8b0,
    ground: 0x222930,
    sun: 0xfef3c7,
    sunGlow: 0xd97706,
    cloudLight: 0xcbd5e1,
    cloudShade: 0x475569,
    sunX: 0.68,
    sunY: 0.34,
    seed: 8747
  },
  harbor: {
    zenith: 0x1f5c99,
    mid: 0x5293cc,
    horizon: 0xd0e8fa,
    ground: 0x254d6e,
    sun: 0xfff8e0,
    sunGlow: 0xfcd34d,
    cloudLight: 0xf8fafc,
    cloudShade: 0x94b8d6,
    sunX: 0.72,
    sunY: 0.29,
    seed: 8783
  },
  swamp: {
    zenith: 0x1a2e1e,
    mid: 0x3c5938,
    horizon: 0x8da668,
    ground: 0x162414,
    sun: 0xecfccb,
    sunGlow: 0xa3e635,
    cloudLight: 0xb7cc8f,
    cloudShade: 0x2d4228,
    sunX: 0.66,
    sunY: 0.35,
    seed: 8819
  },
  alpine: {
    zenith: 0x1c5aa6,
    mid: 0x62a4e2,
    horizon: 0xe3f2ff,
    ground: 0x5d82a3,
    sun: 0xffffff,
    sunGlow: 0xbae6fd,
    cloudLight: 0xffffff,
    cloudShade: 0x9cc0e0,
    sunX: 0.70,
    sunY: 0.26,
    seed: 8849
  },
  canyon_red: {
    zenith: 0x522218,
    mid: 0xb8502e,
    horizon: 0xf2a172,
    ground: 0x692614,
    sun: 0xffedd5,
    sunGlow: 0xf97316,
    cloudLight: 0xfdba74,
    cloudShade: 0x8a3b24,
    sunX: 0.72,
    sunY: 0.30,
    seed: 8887
  },
  spaceport: {
    zenith: 0x0a1938,
    mid: 0x1e4078,
    horizon: 0x60a5fa,
    ground: 0x0f1d38,
    sun: 0xf0f9ff,
    sunGlow: 0x38bdf8,
    cloudLight: 0xbae6fd,
    cloudShade: 0x1e3a6e,
    sunX: 0.73,
    sunY: 0.27,
    seed: 8923
  },
  lunar: {
    zenith: 0x02040a,
    mid: 0x060b18,
    horizon: 0x111a2e,
    ground: 0x080b12,
    sun: 0xffffff,
    sunGlow: 0x93c5fd,
    cloudLight: 0x334155,
    cloudShade: 0x0f172a,
    sunX: 0.74,
    sunY: 0.28,
    seed: 8951
  },
  ruins: {
    zenith: 0x2e649c,
    mid: 0xc29058,
    horizon: 0xf5d6a4,
    ground: 0x7d542c,
    sun: 0xfffbeb,
    sunGlow: 0xfbbf24,
    cloudLight: 0xfff5db,
    cloudShade: 0xb88b5a,
    sunX: 0.72,
    sunY: 0.29,
    seed: 8971
  },
  glacier: {
    zenith: 0x185c8a,
    mid: 0x4db8db,
    horizon: 0xdaf7ff,
    ground: 0x4088a8,
    sun: 0xffffff,
    sunGlow: 0x67e8f9,
    cloudLight: 0xf0fdff,
    cloudShade: 0x82c7dc,
    sunX: 0.69,
    sunY: 0.28,
    seed: 9001
  },
  neon_tokyo: {
    zenith: 0x09081c,
    mid: 0x261447,
    horizon: 0x7a1c64,
    ground: 0x0a0918,
    sun: 0xfbcfe8,
    sunGlow: 0xec4899,
    cloudLight: 0xf472b6,
    cloudShade: 0x1e1b4b,
    sunX: 0.72,
    sunY: 0.34,
    seed: 9029
  },
  citadel_omega: {
    zenith: 0x120308,
    mid: 0x420814,
    horizon: 0x991b1b,
    ground: 0x180408,
    sun: 0xfecaca,
    sunGlow: 0xdc2626,
    cloudLight: 0xef4444,
    cloudShade: 0x26060b,
    sunX: 0.70,
    sunY: 0.35,
    seed: 9059
  }
};

export function createSkyDomeTexture(theme, timeOfDay = 'day', weather = 'clear') {
  const themeId = typeof theme === 'string'
    ? theme
    : theme?.id || (theme?.isWinter ? 'winter' : 'highway');

  const safeTime = timeOfDay || 'day';
  const safeWeather = weather || 'clear';
  const preset = SKY_PRESETS[themeId] || SKY_PRESETS.highway;
  const customSky = typeof theme === 'object' && theme?.sky !== undefined ? theme.sky : null;
  const customFog = typeof theme === 'object' && theme?.fog !== undefined ? theme.fog : null;
  const customSun = typeof theme === 'object' && theme?.sun !== undefined ? theme.sun : null;

  const cacheKey = `sky_${themeId}_${safeTime}_${safeWeather}_${customSky ?? 'd'}_${customFog ?? 'd'}_${customSun ?? 'd'}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);

  const width = 1024;
  const height = 512;
  const { canvas, ctx } = createCanvas(width, height);

  let zenithRgb = hexToRgb(preset.zenith);
  let midRgb = customSky !== null ? mixRgb(hexToRgb(preset.mid), hexToRgb(customSky), 0.50) : hexToRgb(preset.mid);
  let horizonRgb = customFog !== null ? mixRgb(hexToRgb(preset.horizon), hexToRgb(customFog), 0.45) : hexToRgb(preset.horizon);
  let groundRgb = hexToRgb(preset.ground);
  let sunRgb = customSun !== null ? hexToRgb(customSun) : hexToRgb(preset.sun);
  let sunGlowRgb = hexToRgb(preset.sunGlow);
  let cloudLightRgb = hexToRgb(preset.cloudLight);
  let cloudShadeRgb = hexToRgb(preset.cloudShade);
  let sunX = preset.sunX;
  let sunY = preset.sunY;

  const isLunar = themeId === 'lunar';

  // --- Смешивание характера неба биома с временем суток (timeOfDay) ---
  if (safeTime === 'dawn') {
    zenithRgb = mixRgb(zenithRgb, { r: 58, g: 66, b: 128 }, 0.62);
    midRgb = mixRgb(midRgb, { r: 196, g: 118, b: 142 }, 0.58);
    horizonRgb = mixRgb(horizonRgb, { r: 252, g: 176, b: 140 }, 0.68);
    sunRgb = { r: 255, g: 242, b: 214 };
    sunGlowRgb = { r: 249, g: 148, b: 122 };
    cloudLightRgb = mixRgb(cloudLightRgb, { r: 255, g: 212, b: 188 }, 0.65);
    cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 108, g: 82, b: 128 }, 0.55);
    sunY = 0.41;
  } else if (safeTime === 'golden') {
    zenithRgb = mixRgb(zenithRgb, { r: 44, g: 62, b: 112 }, 0.52);
    midRgb = mixRgb(midRgb, { r: 204, g: 112, b: 56 }, 0.62);
    horizonRgb = mixRgb(horizonRgb, { r: 255, g: 186, b: 92 }, 0.72);
    sunRgb = { r: 255, g: 245, b: 200 };
    sunGlowRgb = { r: 245, g: 158, b: 11 };
    cloudLightRgb = mixRgb(cloudLightRgb, { r: 255, g: 222, b: 158 }, 0.68);
    cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 138, g: 68, b: 58 }, 0.58);
    sunY = 0.39;
  } else if (safeTime === 'dusk') {
    zenithRgb = mixRgb(zenithRgb, { r: 18, g: 16, b: 52 }, 0.72);
    midRgb = mixRgb(midRgb, { r: 78, g: 32, b: 108 }, 0.68);
    horizonRgb = mixRgb(horizonRgb, { r: 218, g: 88, b: 128 }, 0.66);
    groundRgb = mixRgb(groundRgb, { r: 22, g: 16, b: 36 }, 0.65);
    sunRgb = { r: 255, g: 196, b: 164 };
    sunGlowRgb = { r: 217, g: 70, b: 143 };
    cloudLightRgb = mixRgb(cloudLightRgb, { r: 228, g: 124, b: 168 }, 0.65);
    cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 38, g: 22, b: 64 }, 0.72);
    sunY = 0.43;
  } else if (safeTime === 'night') {
    zenithRgb = mixRgb(zenithRgb, { r: 4, g: 8, b: 20 }, 0.86);
    midRgb = mixRgb(midRgb, { r: 12, g: 22, b: 48 }, 0.80);
    horizonRgb = mixRgb(horizonRgb, { r: 24, g: 40, b: 74 }, 0.75);
    groundRgb = mixRgb(groundRgb, { r: 6, g: 10, b: 22 }, 0.82);
    sunRgb = { r: 238, g: 246, b: 255 };
    sunGlowRgb = { r: 148, g: 186, b: 235 };
    cloudLightRgb = mixRgb(cloudLightRgb, { r: 68, g: 88, b: 122 }, 0.78);
    cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 14, g: 20, b: 36 }, 0.85);
    sunY = 0.25;
  } else if (safeTime === 'blood_moon') {
    zenithRgb = mixRgb(zenithRgb, { r: 18, g: 4, b: 8 }, 0.86);
    midRgb = mixRgb(midRgb, { r: 62, g: 10, b: 18 }, 0.82);
    horizonRgb = mixRgb(horizonRgb, { r: 148, g: 26, b: 32 }, 0.78);
    groundRgb = mixRgb(groundRgb, { r: 20, g: 5, b: 8 }, 0.85);
    sunRgb = { r: 255, g: 112, b: 112 };
    sunGlowRgb = { r: 220, g: 38, b: 38 };
    cloudLightRgb = mixRgb(cloudLightRgb, { r: 138, g: 34, b: 38 }, 0.80);
    cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 26, g: 8, b: 12 }, 0.88);
    sunY = 0.29;
  }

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

  const rng = createRng(preset.seed + safeTime.length * 31 + safeWeather.length * 17);

  // Звёзды (ночь, кровавая луна, сумерки, космос lunar / spaceport / cyber)
  const showStars =
    isLunar ||
    safeTime === 'night' ||
    safeTime === 'blood_moon' ||
    safeTime === 'dusk' ||
    themeId === 'spaceport';
  if (showStars) {
    const starCount = isLunar ? 340 : safeTime === 'night' ? 260 : safeTime === 'blood_moon' ? 180 : 95;
    const maxStarY = safeTime === 'dusk' ? height * 0.30 : height * 0.45;
    for (let i = 0; i < starCount; i++) {
      const sx = rng() * width;
      const sy = rng() * maxStarY;
      const sr = rng() > 0.90 ? 1.8 + rng() * 1.2 : 0.7 + rng() * 0.9;
      const alpha = (0.35 + rng() * 0.65) * (1 - sy / (maxStarY * 1.15));
      const tint = rng();
      const sColor =
        safeTime === 'blood_moon'
          ? `rgba(255, 200, 200, ${alpha})`
          : tint > 0.75
            ? `rgba(186, 230, 253, ${alpha})`
            : tint > 0.5
              ? `rgba(254, 249, 195, ${alpha})`
              : `rgba(255, 255, 255, ${alpha})`;
      ctx.fillStyle = sColor;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Небесное тело: Земля на горизонте (lunar), Кровавая Луна, Серебряная Луна или Солнце
  const sunPx = width * sunX;
  const sunPy = height * sunY;

  if (safeTime === 'blood_moon') {
    const moonR = 54;
    const haloGrad = ctx.createRadialGradient(sunPx, sunPy, moonR * 0.5, sunPx, sunPy, 235);
    haloGrad.addColorStop(0.0, 'rgba(239, 68, 68, 0.85)');
    haloGrad.addColorStop(0.28, 'rgba(185, 28, 28, 0.42)');
    haloGrad.addColorStop(0.62, 'rgba(127, 29, 29, 0.16)');
    haloGrad.addColorStop(1.0, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, width, height);

    const moonGrad = ctx.createRadialGradient(sunPx - 12, sunPy - 10, 6, sunPx, sunPy, moonR);
    moonGrad.addColorStop(0.0, '#fca5a5');
    moonGrad.addColorStop(0.55, '#dc2626');
    moonGrad.addColorStop(0.92, '#7f1d1d');
    moonGrad.addColorStop(1.0, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(sunPx, sunPy, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Тёмные лунные моря на Кровавой Луне
    ctx.fillStyle = 'rgba(69, 10, 10, 0.36)';
    for (const [ox, oy, mr] of [[-14, -8, 13], [16, 6, 16], [-4, 18, 10], [8, -18, 9]]) {
      ctx.beginPath();
      ctx.arc(sunPx + ox, sunPy + oy, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isLunar) {
    // Голубая Земля над лунным горизонтом
    const earthX = width * 0.68;
    const earthY = height * 0.34;
    const earthR = 46;
    const atmoGrad = ctx.createRadialGradient(earthX, earthY, earthR * 0.75, earthX, earthY, earthR * 2.4);
    atmoGrad.addColorStop(0.0, 'rgba(56, 189, 248, 0.65)');
    atmoGrad.addColorStop(0.45, 'rgba(37, 99, 235, 0.24)');
    atmoGrad.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
    ctx.clip();
    const oceanG = ctx.createRadialGradient(earthX - 14, earthY - 12, 4, earthX, earthY, earthR);
    oceanG.addColorStop(0.0, '#60a5fa');
    oceanG.addColorStop(0.65, '#1d4ed8');
    oceanG.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = oceanG;
    ctx.fillRect(earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);

    // Материки и облачные вихри на Земле
    ctx.fillStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.beginPath();
    ctx.ellipse(earthX - 10, earthY - 6, 18, 10, -0.3, 0, Math.PI * 2);
    ctx.ellipse(earthX + 14, earthY + 12, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.ellipse(earthX - 4, earthY - 18, 22, 5, 0.15, 0, Math.PI * 2);
    ctx.ellipse(earthX + 8, earthY + 2, 24, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (safeTime === 'night') {
    // Сияющая серебряная Луна
    const moonR = 28;
    const haloGrad = ctx.createRadialGradient(sunPx, sunPy, 8, sunPx, sunPy, 160);
    haloGrad.addColorStop(0.0, 'rgba(226, 240, 255, 0.72)');
    haloGrad.addColorStop(0.28, 'rgba(148, 186, 235, 0.30)');
    haloGrad.addColorStop(1.0, 'rgba(148, 186, 235, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, width, height);

    const moonGrad = ctx.createRadialGradient(sunPx - 7, sunPy - 6, 2, sunPx, sunPy, moonR);
    moonGrad.addColorStop(0.0, '#ffffff');
    moonGrad.addColorStop(0.7, '#dbeafe');
    moonGrad.addColorStop(1.0, 'rgba(191, 219, 254, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(sunPx, sunPy, moonR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
    for (const [ox, oy, mr] of [[-7, -4, 6], [8, 5, 7], [-2, 10, 4]]) {
      ctx.beginPath();
      ctx.arc(sunPx + ox, sunPy + oy, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Солнце (day / dawn / golden / dusk)
    const haloRadius = safeWeather === 'storm' || safeWeather === 'blizzard' ? 140 : 230;
    const haloAlpha = safeWeather === 'storm' || safeWeather === 'blizzard' ? 0.36 : 0.95;
    const haloGrad = ctx.createRadialGradient(sunPx, sunPy, 6, sunPx, sunPy, haloRadius);
    haloGrad.addColorStop(0.0, rgbStr(sunRgb.r, sunRgb.g, sunRgb.b, haloAlpha));
    haloGrad.addColorStop(0.14, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0.58 * haloAlpha));
    haloGrad.addColorStop(0.45, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0.22 * haloAlpha));
    haloGrad.addColorStop(1.0, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0));
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, width, height);

    const discGrad = ctx.createRadialGradient(sunPx, sunPy, 2, sunPx, sunPy, 34);
    discGrad.addColorStop(0.0, `rgba(255, 255, 255, ${haloAlpha})`);
    discGrad.addColorStop(0.55, rgbStr(sunRgb.r, sunRgb.g, sunRgb.b, 0.92 * haloAlpha));
    discGrad.addColorStop(1.0, rgbStr(sunGlowRgb.r, sunGlowRgb.g, sunGlowRgb.b, 0));
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(sunPx, sunPy, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Стилизованные объёмные облака (с горизонтальным wrap; на Луне облаков нет)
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

  if (!isLunar) {
    const isStormy = safeWeather === 'rain' || safeWeather === 'storm';
    const isSnowy = safeWeather === 'snow' || safeWeather === 'blizzard';
    if (isStormy) {
      cloudLightRgb = mixRgb(cloudLightRgb, { r: 72, g: 84, b: 102 }, safeWeather === 'storm' ? 0.82 : 0.65);
      cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 22, g: 28, b: 40 }, safeWeather === 'storm' ? 0.88 : 0.72);
    } else if (isSnowy) {
      cloudLightRgb = mixRgb(cloudLightRgb, { r: 226, g: 238, b: 250 }, 0.72);
      cloudShadeRgb = mixRgb(cloudShadeRgb, { r: 148, g: 172, b: 198 }, 0.65);
    }

    const cloudCount = isStormy ? 26 : isSnowy ? 22 : themeId === 'winter' ? 18 : 14;
    for (let i = 0; i < cloudCount; i++) {
      const baseX = (i / cloudCount + (rng() - 0.5) * 0.05) * width;
      const baseY = height * (0.13 + rng() * 0.28);
      const scale = (isStormy ? 0.95 : 0.70) + rng() * 0.95;
      const puffs = 4 + Math.floor(rng() * 4);

      for (let p = 0; p < puffs; p++) {
        const t = puffs > 1 ? p / (puffs - 1) - 0.5 : 0;
        const rx = (28 + (1 - Math.abs(t)) * 32) * scale;
        const ry = rx * (0.42 + rng() * 0.15);
        const px = baseX + t * 92 * scale + (rng() - 0.5) * 14;
        const py = baseY + 6 * scale + Math.abs(t) * 6;
        drawCloudPuff(px, py, rx, ry, rgbStr(cloudShadeRgb.r, cloudShadeRgb.g, cloudShadeRgb.b, isStormy ? 0.64 : 0.42));
      }

      for (let p = 0; p < puffs; p++) {
        const t = puffs > 1 ? p / (puffs - 1) - 0.5 : 0;
        const rx = (24 + (1 - Math.abs(t)) * 30) * scale;
        const ry = rx * (0.48 + rng() * 0.14);
        const px = baseX + t * 86 * scale + (rng() - 0.5) * 10;
        const py = baseY - (1 - Math.abs(t)) * 10 * scale;
        drawCloudPuff(px, py, rx, ry, rgbStr(cloudLightRgb.r, cloudLightRgb.g, cloudLightRgb.b, isStormy ? 0.58 : 0.72));
      }
    }
  }

  // --- Погодные оверлеи на небе (rain, storm, snow, blizzard, fog, sand_ash) ---
  if (safeWeather === 'rain' || safeWeather === 'storm') {
    const ovAlpha = safeWeather === 'storm' ? 0.52 : 0.30;
    const stormGrad = ctx.createLinearGradient(0, 0, 0, height * 0.56);
    stormGrad.addColorStop(0.0, `rgba(15, 23, 38, ${ovAlpha})`);
    stormGrad.addColorStop(0.55, `rgba(30, 41, 59, ${ovAlpha * 0.85})`);
    stormGrad.addColorStop(1.0, `rgba(51, 65, 85, ${ovAlpha * 0.35})`);
    ctx.fillStyle = stormGrad;
    ctx.fillRect(0, 0, width, height * 0.56);
  } else if (safeWeather === 'snow' || safeWeather === 'blizzard') {
    const frostAlpha = safeWeather === 'blizzard' ? 0.58 : 0.28;
    const frostGrad = ctx.createLinearGradient(0, 0, 0, height * 0.60);
    frostGrad.addColorStop(0.0, `rgba(203, 220, 238, ${frostAlpha * 0.65})`);
    frostGrad.addColorStop(0.65, `rgba(226, 240, 252, ${frostAlpha})`);
    frostGrad.addColorStop(1.0, `rgba(226, 240, 252, 0)`);
    ctx.fillStyle = frostGrad;
    ctx.fillRect(0, 0, width, height * 0.60);
  } else if (safeWeather === 'fog') {
    const fogGrad = ctx.createLinearGradient(0, height * 0.22, 0, height * 0.64);
    fogGrad.addColorStop(0.0, 'rgba(218, 228, 238, 0)');
    fogGrad.addColorStop(0.55, 'rgba(218, 228, 238, 0.62)');
    fogGrad.addColorStop(1.0, 'rgba(218, 228, 238, 0)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, height * 0.22, width, height * 0.42);
  } else if (safeWeather === 'sand_ash') {
    const isAsh = themeId === 'volcano' || themeId === 'citadel_omega';
    const hazeColor = isAsh ? '68, 42, 34' : '210, 146, 86';
    const dustGrad = ctx.createLinearGradient(0, height * 0.18, 0, height * 0.62);
    dustGrad.addColorStop(0.0, `rgba(${hazeColor}, 0)`);
    dustGrad.addColorStop(0.58, `rgba(${hazeColor}, 0.56)`);
    dustGrad.addColorStop(1.0, `rgba(${hazeColor}, 0)`);
    ctx.fillStyle = dustGrad;
    ctx.fillRect(0, height * 0.18, width, height * 0.44);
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

// ============================================================================
// 10. ПРОЦЕДУРНЫЕ PBR-КАРТЫ (Normal & Roughness Maps, кэшируются, RepeatWrapping)
// ============================================================================

/**
 * Бесшовный конвертер float-карты высот (0..1) в tangent-space Normal Map
 * через периодический оператор Собеля (синий канал Z направлен к камере ~255).
 */
function heightmapToNormalCanvas(heights, size, strength = 2.2) {
  const { canvas, ctx } = createCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const tc = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const ml = sample(x - 1, y);
      const mr = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const bc = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dY = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      data[idx] = clamp(Math.round((nx * 0.5 + 0.5) * 255), 0, 255);
      data[idx + 1] = clamp(Math.round((ny * 0.5 + 0.5) * 255), 0, 255);
      data[idx + 2] = clamp(Math.round((nz * 0.5 + 0.5) * 255), 128, 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Процедурная Normal Map для асфальта моста (зерно + трещины + деформационные стыки плит).
 * Размер 512x512, кэшируется, RepeatWrapping.
 */
export function getAsphaltNormalMap() {
  const key = 'pbr_asphalt_normal';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const heights = new Float32Array(size * size);
  const slabRows = 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = (v * slabRows) % 1;
    const seamYDist = Math.min(fy, 1 - fy);
    const jointGap = seamYDist < 0.007;
    const jointPlate = seamYDist < 0.034;
    const jointEdge = clamp(1 - Math.abs(seamYDist - 0.034) / 0.010, 0, 1);

    for (let x = 0; x < size; x++) {
      const u = x / size;

      const macro = tileFbm(u, v, 4, 4, 3, 101);
      const med = tileFbm(u, v, 14, 14, 3, 211);
      const grit = tileNoise2D(u, v, 72, 72, 307);
      const fine = tileNoise2D(u, v, 144, 144, 353);
      const micro = hash2(x, y, 409);

      // Продольный центральный шов
      const centerDist = Math.abs(u - 0.5);
      const longSeam = clamp(1 - centerDist / 0.007, 0, 1);

      // Продавленность колей шин для солнечной светотени
      const wheelL1 = Math.exp(-Math.pow((u - 0.21) / 0.056, 2));
      const wheelL2 = Math.exp(-Math.pow((u - 0.36) / 0.056, 2));
      const wheelR1 = Math.exp(-Math.pow((u - 0.64) / 0.056, 2));
      const wheelR2 = Math.exp(-Math.pow((u - 0.79) / 0.056, 2));
      const wheelGroove = Math.max(wheelL1, wheelL2, wheelR1, wheelR2) * 0.075;

      // Трещины (согласованы с diffuse/bump асфальта, усилен рельеф)
      const crackNoise1 = tileFbm(u * 1.4, v * 1.4, 6, 6, 3, 521);
      const crackRidge1 = Math.abs(crackNoise1 - 0.5);
      const crack1 = crackRidge1 < 0.012 && macro > 0.42 ? clamp(1 - crackRidge1 / 0.012, 0, 1) * 0.92 : 0;

      const crackNoise2 = tileFbm(u * 2.0 + 0.31, v * 2.0 + 0.17, 8, 8, 2, 577);
      const crackRidge2 = Math.abs(crackNoise2 - 0.5);
      const crack2 = crackRidge2 < 0.0085 && med > 0.48 ? clamp(1 - crackRidge2 / 0.0085, 0, 1) * 0.68 : 0;
      const crackMask = clamp(Math.max(crack1, crack2), 0, 1);

      let h =
        0.54 +
        (med - 0.5) * 0.22 +
        (grit - 0.5) * 0.32 +
        (fine - 0.5) * 0.24 +
        (micro - 0.5) * 0.18 -
        wheelGroove -
        crackMask * 0.48 -
        longSeam * 0.22;

      if (jointPlate) {
        const brushed = tileNoise2D(u, v, 128, 16, 619);
        const bevel = seamYDist > 0.025 && seamYDist < 0.033 ? 0.11 : 0;
        const innerLip = seamYDist >= 0.007 && seamYDist < 0.012 ? 0.07 : 0;
        h = 0.66 + (brushed - 0.5) * 0.07 + bevel + innerLip;
        if (jointGap) {
          h = 0.03;
        }
      } else if (jointEdge > 0) {
        h -= jointEdge * 0.24;
      }

      heights[y * size + x] = clamp(h, 0, 1);
    }
  }

  // Выпуклые шляпки заклёпок/анкерных болтов вдоль деформационных швов
  const boltCount = 12;
  for (let row = 0; row < slabRows; row++) {
    const sy = (row / slabRows) * size;
    for (let i = 0; i < boltCount; i++) {
      const bx = ((i + 0.5) / boltCount) * size;
      for (const offsetY of [-10, 10]) {
        const by = ((sy + offsetY) % size + size) % size;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= 3.1) {
              const px = ((Math.round(bx) + dx) % size + size) % size;
              const py = ((Math.round(by) + dy) % size + size) % size;
              const dome = Math.sqrt(Math.max(0, 1 - (dist / 3.1) * (dist / 3.1))) * 0.36;
              heights[py * size + px] = clamp(heights[py * size + px] + dome, 0, 1);
            }
          }
        }
      }
    }
  }

  // Усиленный градиент (3.6) для выразительного 3D-микрорельефа под дневным солнцем
  const normalCanvas = heightmapToNormalCanvas(heights, size, 3.6);
  const tex = makeTexture(normalCanvas, {
    isColor: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8
  });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Процедурная Roughness Map для асфальта:
 * - isWet = false: сухой дневной асфальт (0.62–0.88) с живыми солнечными бликами на колее и стальных стыках;
 * - isWet = true: мокрый асфальт с выраженными глянцевыми лужами (0.12–0.22) для реальных отражений.
 */
export function getAsphaltRoughnessMap(isWet = false) {
  const wetFlag = Boolean(isWet);
  const key = wetFlag ? 'pbr_asphalt_roughness_wet' : 'pbr_asphalt_roughness_dry';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 512;
  const { canvas, ctx } = createCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const slabRows = 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const fy = (v * slabRows) % 1;
    const seamYDist = Math.min(fy, 1 - fy);
    const jointGap = seamYDist < 0.007;
    const jointPlate = seamYDist < 0.034;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const macro = tileFbm(u, v, 4, 4, 4, 101);
      const med = tileFbm(u, v, 14, 14, 3, 211);
      const grit = tileNoise2D(u, v, 72, 72, 307);

      const wheelL1 = Math.exp(-Math.pow((u - 0.21) / 0.056, 2));
      const wheelL2 = Math.exp(-Math.pow((u - 0.36) / 0.056, 2));
      const wheelR1 = Math.exp(-Math.pow((u - 0.64) / 0.056, 2));
      const wheelR2 = Math.exp(-Math.pow((u - 0.79) / 0.056, 2));
      const laneWear = Math.max(wheelL1, wheelL2, wheelR1, wheelR2) * (0.65 + 0.35 * macro);

      const crackNoise1 = tileFbm(u * 1.4, v * 1.4, 6, 6, 3, 521);
      const crackRidge1 = Math.abs(crackNoise1 - 0.5);
      const crackMask = crackRidge1 < 0.012 && macro > 0.42 ? clamp(1 - crackRidge1 / 0.012, 0, 1) : 0;

      // Сухой базовый диапазон: 0.62–0.88 (живые солнечные блики на накатанной колее и фасках)
      let rough =
        0.77 +
        (macro - 0.5) * 0.14 +
        (grit - 0.5) * 0.10 -
        laneWear * 0.14 +
        crackMask * 0.09;

      if (jointPlate) {
        rough = jointGap ? 0.90 : 0.36 + (med - 0.5) * 0.12;
      }

      if (wetFlag) {
        // Влажный асфальт темнее и глаже (0.34–0.54)
        rough = clamp(rough * 0.58, 0.32, 0.54);

        // Органические бесшовные лужи (концентрируются в колеях и у обочин/стыков)
        const puddleNoise = tileFbm(u, v, 3, 4, 4, 8831);
        const puddleDetail = tileFbm(u, v, 9, 9, 2, 8923);
        const edgeBias = Math.min(u, 1 - u) < 0.16 ? 0.11 : 0.0;
        const puddleField = puddleNoise * 0.76 + puddleDetail * 0.24 + laneWear * 0.18 + edgeBias;

        // Выраженные глянцевые лужи с чёткой кромкой: внутри строго 0.12–0.22
        const puddleMask = smoothstep(clamp((puddleField - 0.54) / 0.07, 0, 1));
        if (puddleMask > 0.001) {
          const waterRough = clamp(0.12 + puddleDetail * 0.10, 0.12, 0.22);
          rough = lerp(rough, waterRough, puddleMask);
        }
      } else {
        rough = clamp(rough, 0.62, 0.88);
        if (jointPlate && !jointGap) {
          rough = clamp(0.38 + (med - 0.5) * 0.12, 0.30, 0.48);
        } else if (jointGap) {
          rough = 0.88;
        }
      }

      const rv = clamp(Math.round(rough * 255), 28, 250);
      data[idx] = rv;
      data[idx + 1] = rv;
      data[idx + 2] = rv;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = makeTexture(canvas, {
    isColor: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8
  });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Процедурная Normal Map для бетона (перила, парапеты, баррикады):
 * поры воздушных пузырей, сколы, швы опалубки и песчаная фактура.
 * Размер 256x256, кэшируется, RepeatWrapping.
 */
export function getConcreteNormalMap() {
  const key = 'pbr_concrete_normal';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Горизонтальные швы опалубки (2 панели по вертикали)
    const fy = (v * 2) % 1;
    const hSeam = Math.min(fy, 1 - fy) < 0.014 ? 1.0 : 0.0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Вертикальные швы опалубки (2 панели по горизонтали)
      const fx = (u * 2) % 1;
      const vSeam = Math.min(fx, 1 - fx) < 0.014 ? 1.0 : 0.0;
      const seam = Math.max(hSeam, vSeam);

      const macro = tileFbm(u, v, 4, 4, 4, 4127);
      const grain = tileNoise2D(u, v, 48, 48, 4219);
      const fine = hash2(x, y, 4337);

      // Воздушные поры (раковины бетона)
      const poreNoise = tileNoise2D(u, v, 36, 36, 4441);
      const pore = poreNoise < 0.14 ? (0.14 - poreNoise) / 0.14 : 0.0;

      // Сколы и выщерблины
      const chipNoise = tileFbm(u, v, 7, 7, 3, 4561);
      const chip = chipNoise > 0.74 ? (chipNoise - 0.74) / 0.26 : 0.0;

      // Технологические отверстия от стяжек опалубки
      const holeDx = Math.abs(((u * 2) % 1) - 0.5);
      const holeDy = Math.abs(((v * 2) % 1) - 0.5);
      const holeDist = Math.sqrt(holeDx * holeDx + holeDy * holeDy);
      const tieHole = holeDist < 0.032 ? clamp(1 - holeDist / 0.032, 0, 1) : 0.0;

      const h =
        0.58 +
        (macro - 0.5) * 0.18 +
        (grain - 0.5) * 0.16 +
        (fine - 0.5) * 0.08 -
        pore * 0.28 -
        chip * 0.26 -
        seam * 0.28 -
        tieHole * 0.34;

      heights[y * size + x] = clamp(h, 0, 1);
    }
  }

  const normalCanvas = heightmapToNormalCanvas(heights, size, 2.3);
  const tex = makeTexture(normalCanvas, {
    isColor: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}

/**
 * Процедурная Roughness Map для потёртого металла (контейнеры, балки, техника):
 * шлифованная база, глянцевые царапины до голого металла, матовые пятна грязи/окисления.
 * Размер 256x256, кэшируется, RepeatWrapping.
 */
export function getMetalRoughnessMap() {
  const key = 'pbr_metal_roughness';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const { canvas, ctx } = createCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Анизотропная шлифовка металла
      const brush = tileNoise2D(u, v, 8, 96, 5107);
      const wear = tileFbm(u, v, 5, 5, 4, 5227);
      const grime = tileFbm(u, v, 8, 8, 3, 5351);
      const micro = hash2(x, y, 5443);

      // Базовая полуматовая окрашенная/окисленная сталь (~0.48–0.64)
      let rough =
        0.54 +
        (brush - 0.5) * 0.10 +
        (wear - 0.5) * 0.18 +
        (micro - 0.5) * 0.05;

      // Грязные матовые пятна и коррозия (~0.74–0.90)
      const grimeMask = smoothstep(clamp((grime - 0.58) / 0.22, 0, 1));
      rough = lerp(rough, 0.84 + (micro - 0.5) * 0.08, grimeMask * 0.85);

      // Потёртые до голого металла участки (~0.24–0.34)
      const bareMask = smoothstep(clamp((0.36 - wear) / 0.16, 0, 1));
      rough = lerp(rough, 0.26 + brush * 0.08, bareMask * 0.72);

      const rv = clamp(Math.round(rough * 255), 42, 240);
      data[idx] = rv;
      data[idx + 1] = rv;
      data[idx + 2] = rv;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Резкие глянцевые царапины и потёртости (низкий roughness = тёмные штрихи)
  const rng = createRng(5563);
  for (let i = 0; i < 65; i++) {
    const sx = rng() * size;
    const sy = rng() * size;
    const len = 8 + rng() * 34;
    const ang = (rng() - 0.5) * Math.PI;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;
    const val = Math.round(48 + rng() * 36);
    ctx.strokeStyle = `rgba(${val},${val},${val},${0.55 + rng() * 0.35})`;
    ctx.lineWidth = 0.8 + rng() * 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  const tex = makeTexture(canvas, {
    isColor: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 4
  });
  textureCache.set(key, tex);
  return tex;
}
