import * as THREE from 'three';
import { getSpriteTexture } from './models.js';

// ============================================================================
// Last Bridge: Squad Shooter — Bold 3D PBR Sprite & Procedural Hazards
// Viral-ad readability on mobile, shared geometries/textures for 60 FPS.
// ============================================================================

const TWO_PI = Math.PI * 2;

function formatHp(value) {
  const n = Math.max(0, Math.ceil(Number(value) || 0));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${Math.round(n / 1_000)}K`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

// ----------------------------------------------------------------------------
// Cached Procedural Textures
// ----------------------------------------------------------------------------

let cautionStripeTexture = null;
function getCautionStripeTexture() {
  if (cautionStripeTexture) return cautionStripeTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  const stripeW = 24;
  for (let x = -64; x < canvas.width + 64; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - 44, canvas.height);
    ctx.lineTo(x - 44, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  // High-contrast top/bottom borders for mobile visibility
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, canvas.width, 5);
  ctx.fillRect(0, canvas.height - 5, canvas.width, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  cautionStripeTexture = tex;
  return tex;
}

let softShadowTexture = null;
function getSoftShadowTexture() {
  if (softShadowTexture) return softShadowTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.44)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  softShadowTexture = tex;
  return tex;
}

const staticBadgeCache = new Map();
function getStaticBadgeMaterial(cacheKey, text, options = {}) {
  if (staticBadgeCache.has(cacheKey)) {
    return staticBadgeCache.get(cacheKey);
  }

  const {
    bg = 'rgba(15, 23, 42, 0.90)',
    border = '#facc15',
    color = '#fef08a',
    font = '900 34px "Segoe UI", Arial, sans-serif',
    width = 320,
    height = 84
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  drawBadgeCanvas(ctx, width, height, text, bg, border, color, font);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false
  });

  staticBadgeCache.set(cacheKey, mat);
  return mat;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBadgeCanvas(ctx, w, h, text, bg, border, color, font) {
  ctx.clearRect(0, 0, w, h);

  const pad = 6;
  const radius = Math.min(20, (h - pad * 2) * 0.45);
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, radius);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Crisp drop shadow for readability over bright/dark bridge biomes
  ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
  ctx.fillText(text, w / 2 + 2, h / 2 + 3);

  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 1);
}

/**
 * Bold floating warning chevron badge specifically for bridge chasms (⚠ РАЗЛОМ).
 */
const chasmChevronCache = new Map();
function getChasmChevronMaterial(palette) {
  const key = `chasm_chevron_${palette.key}`;
  if (chasmChevronCache.has(key)) return chasmChevronCache.get(key);

  const w = 384;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Main pill body
  drawRoundedRect(ctx, 10, 8, w - 20, 74, 18);
  ctx.fillStyle = 'rgba(9, 13, 24, 0.94)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = palette.badgeBorder;
  ctx.stroke();

  // Left & right hazard accent bars
  ctx.fillStyle = palette.badgeBorder;
  drawRoundedRect(ctx, 20, 18, 12, 54, 4);
  ctx.fill();
  drawRoundedRect(ctx, w - 32, 18, 12, 54, 4);
  ctx.fill();

  // Bold label
  ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillText('⚠ РАЗЛОМ', w / 2 + 2, 47);
  ctx.fillStyle = palette.badgeText;
  ctx.fillText('⚠ РАЗЛОМ', w / 2, 45);

  // Downward pointing chevron arrow beneath pill
  ctx.beginPath();
  ctx.moveTo(w / 2 - 28, 84);
  ctx.lineTo(w / 2 + 28, 84);
  ctx.lineTo(w / 2, 108);
  ctx.closePath();
  ctx.fillStyle = palette.badgeBorder;
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false
  });
  chasmChevronCache.set(key, mat);
  return mat;
}

/**
 * Creates a dynamic label sprite that reuses a single Canvas and CanvasTexture
 * across all HP updates (zero GC churn / zero texture memory leaks).
 */
function createDynamicLabelSprite(initialText, options = {}) {
  const {
    width = 256,
    height = 88,
    scaleX = 1.6,
    scaleY = 0.55,
    bg = 'rgba(15, 23, 42, 0.92)',
    border = '#ef4444',
    color = '#ffffff',
    font = '900 44px "Segoe UI", Arial, sans-serif'
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleX, scaleY, 1);

  let lastText = null;
  const update = (nextText) => {
    const str = String(nextText);
    if (str === lastText) return;
    lastText = str;
    drawBadgeCanvas(ctx, width, height, str, bg, border, color, font);
    texture.needsUpdate = true;
  };

  update(initialText);

  return {
    sprite,
    update,
    dispose() {
      texture.dispose();
      material.dispose();
    }
  };
}

// ----------------------------------------------------------------------------
// High-Contrast Procedural Road Chasm Textures (512x512, cached per biome)
// ----------------------------------------------------------------------------

function getBiomeCrackPalette(biome) {
  const key = String(biome || 'highway').toLowerCase();
  if (key === 'swamp' || key === 'jungle' || key === 'toxic') {
    return {
      key: 'acid',
      coreColor: 0x051a0a,
      glowColor: 0x4ade80,
      glowHex: '#4ade80',
      glowHotHex: '#bef264',
      lipHex: '#4b5a44',
      chunkColor: 0x47553c,
      badgeBorder: '#4ade80',
      badgeText: '#d9f99d'
    };
  }
  if (key === 'volcano' || key === 'lava') {
    return {
      key: 'magma',
      coreColor: 0x1c0502,
      glowColor: 0xf97316,
      glowHex: '#f97316',
      glowHotHex: '#fde047',
      lipHex: '#4a3d3b',
      chunkColor: 0x3b2f2f,
      badgeBorder: '#f97316',
      badgeText: '#fef08a'
    };
  }
  if (key === 'winter' || key === 'glacier' || key === 'arctic' || key === 'ice') {
    return {
      key: 'ice',
      coreColor: 0x041d30,
      glowColor: 0x38bdf8,
      glowHex: '#38bdf8',
      glowHotHex: '#e0f2fe',
      lipHex: '#94b8d0',
      chunkColor: 0x94b8d0,
      badgeBorder: '#38bdf8',
      badgeText: '#e0f2fe'
    };
  }
  return {
    key: 'chasm',
    coreColor: 0x070a12,
    glowColor: 0xf97316,
    glowHex: '#f97316',
    glowHotHex: '#facc15',
    lipHex: '#5c6675',
    chunkColor: 0x4b5563,
    badgeBorder: '#ef4444',
    badgeText: '#fef08a'
  };
}

// Normalized jagged chasm polygon points (0..1 in UV space)
const CHASM_OUTER_UV = [
  [0.36, 0.08],
  [0.54, 0.06],
  [0.72, 0.14],
  [0.84, 0.28],
  [0.91, 0.48],
  [0.85, 0.69],
  [0.73, 0.85],
  [0.54, 0.94],
  [0.34, 0.91],
  [0.19, 0.78],
  [0.10, 0.58],
  [0.12, 0.36],
  [0.22, 0.18]
];

const CHASM_INNER_UV = [
  [0.42, 0.17],
  [0.56, 0.16],
  [0.68, 0.24],
  [0.76, 0.36],
  [0.80, 0.50],
  [0.75, 0.65],
  [0.64, 0.78],
  [0.50, 0.84],
  [0.36, 0.80],
  [0.26, 0.69],
  [0.21, 0.54],
  [0.23, 0.38],
  [0.32, 0.25]
];

function traceUvPolygon(ctx, pts, size) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0] * size, pts[i][1] * size);
  }
  ctx.closePath();
}

const chasmTextureCache = new Map();
function getChasmTextures(palette) {
  if (chasmTextureCache.has(palette.key)) {
    return chasmTextureCache.get(palette.key);
  }

  // 1) Main 512x512 high-contrast fractured pit texture
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Outer radial asphalt shatter cracks extending from the rim
  ctx.save();
  ctx.strokeStyle = 'rgba(7, 10, 18, 0.88)';
  ctx.lineCap = 'round';
  for (let i = 0; i < CHASM_OUTER_UV.length; i++) {
    const [ux, uy] = CHASM_OUTER_UV[i];
    const px = ux * size;
    const py = uy * size;
    const dx = ux - 0.5;
    const dy = uy - 0.5;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    ctx.lineWidth = i % 2 === 0 ? 5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    const midX = px + nx * 24 + (i % 2 === 0 ? 9 : -9);
    const midY = py + ny * 24 + (i % 3 === 0 ? -8 : 8);
    ctx.lineTo(midX, midY);
    ctx.lineTo(midX + nx * 22, midY + ny * 22);
    ctx.stroke();

    // Faint glowing fracture line inside major cracks
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = palette.glowHex;
    ctx.globalAlpha = 0.65;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(7, 10, 18, 0.88)';
  }
  ctx.restore();

  // Cracked concrete rim bevel
  ctx.save();
  traceUvPolygon(ctx, CHASM_OUTER_UV, size);
  ctx.fillStyle = palette.lipHex;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#090d16';
  ctx.stroke();
  ctx.restore();

  // Bright glowing hazard border right along the fracture lip
  ctx.save();
  traceUvPolygon(ctx, CHASM_OUTER_UV, size);
  ctx.shadowColor = palette.glowHex;
  ctx.shadowBlur = 24;
  ctx.lineWidth = 8;
  ctx.strokeStyle = palette.glowHex;
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = palette.glowHotHex;
  ctx.stroke();
  ctx.restore();

  // Deep pitch-black abyssal pit interior
  ctx.save();
  traceUvPolygon(ctx, CHASM_INNER_UV, size);
  const abyssGrad = ctx.createRadialGradient(
    size * 0.5, size * 0.5, size * 0.05,
    size * 0.5, size * 0.5, size * 0.42
  );
  abyssGrad.addColorStop(0, '#020308');
  abyssGrad.addColorStop(0.68, '#050811');
  abyssGrad.addColorStop(1, '#111827');
  ctx.fillStyle = abyssGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = palette.glowHex;
  ctx.stroke();

  // Glowing abyssal energy veins deep inside the chasm
  ctx.clip();
  ctx.strokeStyle = palette.glowHex;
  ctx.shadowColor = palette.glowHex;
  ctx.shadowBlur = 16;
  ctx.lineWidth = 4;
  const veins = [
    [[0.48, 0.14], [0.53, 0.34], [0.45, 0.52], [0.54, 0.72], [0.47, 0.88]],
    [[0.22, 0.44], [0.38, 0.49], [0.45, 0.52], [0.64, 0.46], [0.80, 0.54]],
    [[0.30, 0.24], [0.42, 0.38], [0.53, 0.34], [0.69, 0.28]]
  ];
  for (let v = 0; v < veins.length; v++) {
    const pts = veins[v];
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
    for (let p = 1; p < pts.length; p++) {
      ctx.lineTo(pts[p][0] * size, pts[p][1] * size);
    }
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = palette.glowHotHex;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.glowHex;
  }
  ctx.restore();

  const mainTex = new THREE.CanvasTexture(canvas);
  mainTex.colorSpace = THREE.SRGBColorSpace;
  mainTex.anisotropy = 4;

  // 2) Rising glowing mist & sparks texture (256x256, additive)
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 256;
  mCanvas.height = 256;
  const mCtx = mCanvas.getContext('2d');
  mCtx.clearRect(0, 0, 256, 256);

  const mistGrad = mCtx.createLinearGradient(0, 256, 0, 16);
  mistGrad.addColorStop(0, palette.glowHex);
  mistGrad.addColorStop(0.35, palette.glowHex);
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  mCtx.globalAlpha = 0.52;
  mCtx.fillStyle = mistGrad;
  mCtx.beginPath();
  mCtx.ellipse(128, 224, 108, 175, 0, Math.PI, TWO_PI);
  mCtx.fill();

  // Rising glowing sparks/embers
  mCtx.globalAlpha = 0.95;
  const sparks = [
    [68, 176, 5.5], [98, 128, 4.5], [126, 86, 6], [156, 146, 5],
    [186, 188, 4.5], [84, 72, 3.8], [146, 54, 4.2], [114, 164, 5],
    [172, 104, 4.2], [60, 134, 3.5], [198, 142, 3.8], [132, 198, 5.5]
  ];
  for (let i = 0; i < sparks.length; i++) {
    const [sx, sy, sr] = sparks[i];
    const sg = mCtx.createRadialGradient(sx, sy, 0.5, sx, sy, sr * 2.2);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.4, palette.glowHotHex);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = sg;
    mCtx.beginPath();
    mCtx.arc(sx, sy, sr * 2.2, 0, TWO_PI);
    mCtx.fill();
  }

  const mistTex = new THREE.CanvasTexture(mCanvas);
  mistTex.colorSpace = THREE.SRGBColorSpace;

  const pack = { mainTex, mistTex };
  chasmTextureCache.set(palette.key, pack);
  return pack;
}

// ----------------------------------------------------------------------------
// Shared Geometries & Materials (reused across instances for 60 FPS)
// ----------------------------------------------------------------------------

const SHARED_GEO = {
  // Ground shadows & sprite planes
  unitPlane: new THREE.PlaneGeometry(1, 1),
  barrelSprite: new THREE.PlaneGeometry(2.35, 2.35),
  barrelShadow: new THREE.PlaneGeometry(2.1, 2.1),
  barrelDangerRing: new THREE.RingGeometry(1.12, 1.45, 32),
  barrelDangerFill: new THREE.CircleGeometry(1.12, 28),

  // Barricade
  barricadeShadow: new THREE.PlaneGeometry(1, 1.45),
  barricadeRoadStrip: new THREE.PlaneGeometry(1, 0.54),
  barricadeBeacon: new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10),

  // Road crack chunks & planes
  crackPlane: new THREE.PlaneGeometry(1, 1),
  crackMistPlane: new THREE.PlaneGeometry(1, 1.35),
  crackSlab: new THREE.BoxGeometry(0.46, 0.18, 0.34),
  crackChunk: new THREE.DodecahedronGeometry(0.24, 0),

  // Enemy turret
  turretSprite: new THREE.PlaneGeometry(2.5, 2.5),
  turretShadow: new THREE.PlaneGeometry(2.35, 2.35),
  turretDangerRing: new THREE.RingGeometry(1.08, 1.44, 32),
  turretLaserCore: new THREE.CylinderGeometry(0.032, 0.032, 9.2, 8),
  turretLaserGlow: new THREE.CylinderGeometry(0.088, 0.088, 9.2, 8),
  muzzleFlashPlane: new THREE.PlaneGeometry(0.85, 0.85),

  // Rolling spiked barrel (larger, bolder radius 0.85)
  rollingDrum: new THREE.CylinderGeometry(0.85, 0.85, 2.02, 20),
  rollingEndCap: new THREE.CylinderGeometry(0.90, 0.90, 0.11, 20),
  rollingAxle: new THREE.CylinderGeometry(0.22, 0.22, 2.26, 12),
  rollingBand: new THREE.CylinderGeometry(0.872, 0.872, 0.24, 20, 1, true),
  rollingSpike: new THREE.ConeGeometry(0.145, 0.38, 6),
  rollingShadow: new THREE.PlaneGeometry(2.55, 2.15),

  // Drone pickup
  padBase: new THREE.CylinderGeometry(1.02, 1.12, 0.09, 24),
  padInnerDisc: new THREE.CircleGeometry(0.78, 24),
  padRing: new THREE.RingGeometry(0.86, 1.08, 28),
  padHaloBeam: new THREE.CylinderGeometry(0.64, 0.94, 1.45, 20, 1, true),
  uavSprite: new THREE.PlaneGeometry(2.05, 2.05)
};

// Pre-orient geometries that always lie flat or along Z / X
SHARED_GEO.barrelShadow.rotateX(-Math.PI / 2);
SHARED_GEO.barrelDangerRing.rotateX(-Math.PI / 2);
SHARED_GEO.barrelDangerFill.rotateX(-Math.PI / 2);
SHARED_GEO.barricadeShadow.rotateX(-Math.PI / 2);
SHARED_GEO.barricadeRoadStrip.rotateX(-Math.PI / 2);
SHARED_GEO.crackPlane.rotateX(-Math.PI / 2);
SHARED_GEO.turretShadow.rotateX(-Math.PI / 2);
SHARED_GEO.turretDangerRing.rotateX(-Math.PI / 2);
SHARED_GEO.turretLaserCore.rotateX(Math.PI / 2);
SHARED_GEO.turretLaserGlow.rotateX(Math.PI / 2);
SHARED_GEO.rollingDrum.rotateZ(Math.PI / 2);
SHARED_GEO.rollingEndCap.rotateZ(Math.PI / 2);
SHARED_GEO.rollingAxle.rotateZ(Math.PI / 2);
SHARED_GEO.rollingBand.rotateZ(Math.PI / 2);
SHARED_GEO.rollingShadow.rotateX(-Math.PI / 2);
SHARED_GEO.padInnerDisc.rotateX(-Math.PI / 2);
SHARED_GEO.padRing.rotateX(-Math.PI / 2);

const SHARED_MAT = {
  groundShadow: new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  }),
  steelDark: new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.78
  }),
  steelBright: new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.9
  }),
  ironHeavy: new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.75
  }),
  cautionRoadStrip: new THREE.MeshBasicMaterial({
    map: getCautionStripeTexture(),
    transparent: false
  }),
  beaconAmber: new THREE.MeshBasicMaterial({
    color: 0xfacc15
  }),
  laserCoreRed: new THREE.MeshBasicMaterial({
    color: 0xff4455,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }),
  laserGlowRed: new THREE.MeshBasicMaterial({
    color: 0xff1122,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }),
  orangeHazardGlow: new THREE.MeshStandardMaterial({
    color: 0xff7a18,
    emissive: 0xff5500,
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.2
  }),
  uavCarbon: new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.75
  })
};

// Shared PBR sprite materials (cached by key)
const spriteMatCache = new Map();
function getHazardSpriteMaterial(key) {
  if (spriteMatCache.has(key)) return spriteMatCache.get(key);
  const mat = new THREE.MeshBasicMaterial({
    map: getSpriteTexture(key),
    transparent: true,
    alphaTest: 0.12,
    depthWrite: true,
    side: THREE.DoubleSide
  });
  spriteMatCache.set(key, mat);
  return mat;
}

const crackMatCache = new Map();
function getCrackChunkMat(palette) {
  const cacheKey = `chunk_${palette.key}`;
  if (crackMatCache.has(cacheKey)) return crackMatCache.get(cacheKey);
  const mat = new THREE.MeshStandardMaterial({
    color: palette.chunkColor,
    roughness: 0.84,
    metalness: 0.12
  });
  crackMatCache.set(cacheKey, mat);
  return mat;
}

// ============================================================================
// 1. Explosive Barrel (3D PBR Sprite + Pulsing Blast Radius Ring)
// ============================================================================

export function createExplosiveBarrelMesh(hp = 100) {
  const group = new THREE.Group();

  // Ground contact shadow
  const shadow = new THREE.Mesh(SHARED_GEO.barrelShadow, SHARED_MAT.groundShadow);
  shadow.position.y = 0.02;
  group.add(shadow);

  // Pulsing red/orange blast-radius warning ring (radius 1.45)
  const dangerRingMat = new THREE.MeshBasicMaterial({
    color: 0xff451a,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dangerRing = new THREE.Mesh(SHARED_GEO.barrelDangerRing, dangerRingMat);
  dangerRing.position.y = 0.036;
  group.add(dangerRing);

  // Subtle inner blast-zone fill
  const dangerFillMat = new THREE.MeshBasicMaterial({
    color: 0xff2a00,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dangerFill = new THREE.Mesh(SHARED_GEO.barrelDangerFill, dangerFillMat);
  dangerFill.position.y = 0.03;
  group.add(dangerFill);

  // Bold 3D PBR sprite plane (2.35 x 2.35, tilted slightly toward camera)
  const spriteMesh = new THREE.Mesh(
    SHARED_GEO.barrelSprite,
    getHazardSpriteMaterial('hazard_barrel')
  );
  spriteMesh.position.y = 1.06;
  spriteMesh.rotation.x = -0.48;
  group.add(spriteMesh);

  // Crisp floating 💥 <hp> badge
  const label = createDynamicLabelSprite(`💥 ${formatHp(hp)}`, {
    border: '#facc15',
    bg: 'rgba(127, 29, 29, 0.94)',
    color: '#fef08a',
    scaleX: 1.65,
    scaleY: 0.56
  });
  label.sprite.position.set(0, 2.38, 0);
  group.add(label.sprite);

  group.userData = {
    hazardType: 'explosive_barrel',
    spriteMesh,
    dangerRing,
    dangerRingMat,
    dangerFillMat,
    hpSprite: label.sprite,
    updateLabel: (newHp) => label.update(`💥 ${formatHp(newHp)}`),
    disposeLabel: label.dispose,
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 2. Road Crack / Fissure / Chasm (High-Contrast 512x512 Procedural Chasm)
// ============================================================================

export function createRoadCrackMesh(biome = 'highway', width = 2.8, length = 4.2) {
  const group = new THREE.Group();
  const palette = getBiomeCrackPalette(biome);
  const { mainTex, mistTex } = getChasmTextures(palette);

  // High-contrast 512x512 fractured abyss plane
  const chasmMat = new THREE.MeshBasicMaterial({
    map: mainTex,
    transparent: true,
    depthWrite: false
  });
  const coreMesh = new THREE.Mesh(SHARED_GEO.crackPlane, chasmMat);
  coreMesh.scale.set(width * 1.18, 1, length * 1.18);
  coreMesh.position.y = 0.045;
  group.add(coreMesh);

  // Pulsing additive glow rim/core overlay so the chasm pops on mobile
  const glowMat = new THREE.MeshBasicMaterial({
    map: mainTex,
    color: palette.glowColor,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowMesh = new THREE.Mesh(SHARED_GEO.crackPlane, glowMat);
  glowMesh.scale.set(width * 1.16, 1, length * 1.16);
  glowMesh.position.y = 0.06;
  group.add(glowMesh);

  // Raised 3D broken concrete slabs & jagged chunks around the chasm rim
  const chunkMat = getCrackChunkMat(palette);
  const rimCount = 12;
  for (let i = 0; i < rimCount; i++) {
    const angle = (i / rimCount) * TWO_PI + 0.18;
    const rx = Math.cos(angle) * (width * 0.46);
    const rz = Math.sin(angle) * (length * 0.46);
    const isSlab = i % 2 === 0;
    const piece = new THREE.Mesh(
      isSlab ? SHARED_GEO.crackSlab : SHARED_GEO.crackChunk,
      chunkMat
    );
    const s = 0.85 + ((i * 37) % 10) * 0.06;
    if (isSlab) {
      piece.scale.set(s * 1.15, 0.8 + (i % 3) * 0.25, s);
      piece.position.set(rx, 0.11, rz);
      // Tilt slabs slightly upward away from the abyss
      piece.rotation.set(
        Math.sin(angle) * 0.34,
        -angle + 0.3,
        -Math.cos(angle) * 0.34
      );
    } else {
      piece.scale.set(s, 0.55 + (i % 3) * 0.18, s * 0.9);
      piece.position.set(rx * 1.04, 0.10, rz * 1.04);
      piece.rotation.set(i * 0.5, angle, i * 0.35);
    }
    group.add(piece);
  }

  // Rising glowing mist & sparks plane above the fissure
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const mistMesh = new THREE.Mesh(SHARED_GEO.crackMistPlane, mistMat);
  mistMesh.scale.set(width * 0.92, 1.15, 1);
  mistMesh.position.set(0, 0.62, 0);
  mistMesh.rotation.x = -0.35;
  group.add(mistMesh);

  // Bold floating ⚠ РАЗЛОМ warning chevron
  const indicatorSprite = new THREE.Sprite(getChasmChevronMaterial(palette));
  indicatorSprite.scale.set(2.35, 0.68, 1);
  indicatorSprite.position.set(0, 1.12, 0);
  group.add(indicatorSprite);

  group.userData = {
    hazardType: 'road_crack',
    biome,
    width,
    length,
    glowMesh,
    glowMat,
    mistMesh,
    mistMat,
    indicatorSprite,
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 3. Impassable Tactical Barricade (3D PBR Sprite + Road Warning Strip)
// ============================================================================

export function createBarricadeMesh(biome = 'highway', width = 2.5) {
  const group = new THREE.Group();

  // Solid dark ground shadow underneath the barricade
  const shadow = new THREE.Mesh(SHARED_GEO.barricadeShadow, SHARED_MAT.groundShadow);
  shadow.scale.set(width * 1.24, 1, 1);
  shadow.position.set(0, 0.022, 0.05);
  group.add(shadow);

  // Bright yellow-black hazard warning strip on the asphalt right in front (+Z)
  const roadStrip = new THREE.Mesh(
    SHARED_GEO.barricadeRoadStrip,
    SHARED_MAT.cautionRoadStrip
  );
  roadStrip.scale.set(width * 1.12, 1, 1);
  roadStrip.position.set(0, 0.038, 0.72);
  group.add(roadStrip);

  // Glowing amber end-beacons framing the roadblock
  const beaconHalfW = width * 0.52;
  for (const side of [-1, 1]) {
    const beacon = new THREE.Mesh(SHARED_GEO.barricadeBeacon, SHARED_MAT.beaconAmber);
    beacon.position.set(side * beaconHalfW, 0.14, 0.56);
    group.add(beacon);
  }

  // Large, chunky 3D PBR barricade sprite plane (width * 1.15 wide x 2.1 tall)
  const spriteMesh = new THREE.Mesh(
    SHARED_GEO.unitPlane,
    getHazardSpriteMaterial('hazard_barricade')
  );
  spriteMesh.scale.set(width * 1.15, 2.1, 1);
  spriteMesh.position.set(0, 0.96, 0);
  spriteMesh.rotation.x = -0.36;
  group.add(spriteMesh);

  group.userData = {
    hazardType: 'barricade',
    biome,
    width,
    spriteMesh
  };

  return group;
}

// ============================================================================
// 4. Enemy Syndicate Turret (3D PBR Sprite Head + Laser + Crimson Danger Ring)
// ============================================================================

export function createEnemyTurretMesh(hp = 250) {
  const group = new THREE.Group();

  // Ground shadow
  const shadow = new THREE.Mesh(SHARED_GEO.turretShadow, SHARED_MAT.groundShadow);
  shadow.position.y = 0.02;
  group.add(shadow);

  // Bright crimson ground danger ring
  const dangerRingMat = new THREE.MeshBasicMaterial({
    color: 0xff1f3d,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dangerRing = new THREE.Mesh(SHARED_GEO.turretDangerRing, dangerRingMat);
  dangerRing.position.y = 0.036;
  group.add(dangerRing);

  // Tracking head group (tilts/tracks squadX smoothly)
  const head = new THREE.Group();
  head.position.set(0, 1.14, 0);

  // Bold 3D PBR turret sprite plane (2.5 x 2.5)
  const spriteMesh = new THREE.Mesh(
    SHARED_GEO.turretSprite,
    getHazardSpriteMaterial('hazard_turret')
  );
  spriteMesh.rotation.x = -0.44;
  head.add(spriteMesh);

  // Long glowing red laser targeting beam pointing toward +Z (core + additive halo)
  const laserBeam = new THREE.Group();
  laserBeam.position.set(0, -0.08, 5.1);

  const laserCore = new THREE.Mesh(SHARED_GEO.turretLaserCore, SHARED_MAT.laserCoreRed);
  laserBeam.add(laserCore);

  const laserGlow = new THREE.Mesh(SHARED_GEO.turretLaserGlow, SHARED_MAT.laserGlowRed);
  laserBeam.add(laserGlow);

  head.add(laserBeam);

  // Bright muzzle flash (crossed additive planes at turret front, hidden until fired)
  const muzzleFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffd24c,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(0, -0.06, 0.92);
  muzzleFlash.visible = false;

  const p1 = new THREE.Mesh(SHARED_GEO.muzzleFlashPlane, muzzleFlashMat);
  p1.rotation.z = Math.PI / 4;
  muzzleFlash.add(p1);

  const p2 = new THREE.Mesh(SHARED_GEO.muzzleFlashPlane, muzzleFlashMat);
  p2.rotation.y = Math.PI / 2;
  muzzleFlash.add(p2);

  const p3 = new THREE.Mesh(SHARED_GEO.muzzleFlashPlane, muzzleFlashMat);
  p3.rotation.x = Math.PI / 2;
  muzzleFlash.add(p3);

  head.add(muzzleFlash);
  group.add(head);

  // Crisp 🎯 <hp> badge
  const label = createDynamicLabelSprite(`🎯 ${formatHp(hp)}`, {
    border: '#ef4444',
    bg: 'rgba(15, 23, 42, 0.94)',
    color: '#fecaca',
    scaleX: 1.7,
    scaleY: 0.56
  });
  label.sprite.position.set(0, 2.66, 0);
  group.add(label.sprite);

  group.userData = {
    hazardType: 'enemy_turret',
    head,
    spriteMesh,
    dangerRing,
    dangerRingMat,
    muzzleFlash,
    muzzleFlashMat,
    laserBeam,
    hpSprite: label.sprite,
    updateLabel: (newHp) => label.update(`🎯 ${formatHp(newHp)}`),
    disposeLabel: label.dispose,
    triggerMuzzleFlash: () => {
      muzzleFlash.visible = true;
      muzzleFlashMat.opacity = 1.0;
      muzzleFlash.scale.setScalar(1.25);
    },
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 5. Rolling Spiked Barrel (Larger radius 0.85, Wide Spikes, Bright Bands)
// ============================================================================

export function createRollingBarrelMesh(hp = 180) {
  const group = new THREE.Group();
  const radius = 0.85;

  // Crisp ground shadow beneath the rolling drum
  const shadow = new THREE.Mesh(SHARED_GEO.rollingShadow, SHARED_MAT.groundShadow);
  shadow.position.y = 0.025;
  group.add(shadow);

  // Horizontal rotating spiked drum (centered at Y = 0.94 so spikes kiss road)
  const drum = new THREE.Group();
  drum.position.y = 0.94;

  const core = new THREE.Mesh(SHARED_GEO.rollingDrum, SHARED_MAT.ironHeavy);
  core.castShadow = true;
  core.receiveShadow = true;
  drum.add(core);

  // Heavy end-caps and through-axle
  for (const xOff of [-1.01, 1.01]) {
    const cap = new THREE.Mesh(SHARED_GEO.rollingEndCap, SHARED_MAT.steelDark);
    cap.position.x = xOff;
    drum.add(cap);
  }
  const axle = new THREE.Mesh(SHARED_GEO.rollingAxle, SHARED_MAT.steelBright);
  drum.add(axle);

  // Two brighter glowing orange hazard bands
  for (const xOff of [-0.62, 0.62]) {
    const band = new THREE.Mesh(SHARED_GEO.rollingBand, SHARED_MAT.orangeHazardGlow);
    band.position.x = xOff;
    drum.add(band);
  }

  // Wider metallic spikes arranged in 3 staggered rings around the perimeter
  const ringXs = [-0.74, 0, 0.74];
  const spikesPerRing = 9;
  for (let r = 0; r < ringXs.length; r++) {
    const xPos = ringXs[r];
    const angleOffset = (r % 2) * (Math.PI / spikesPerRing);
    for (let i = 0; i < spikesPerRing; i++) {
      const a = (i / spikesPerRing) * TWO_PI + angleOffset;
      const spike = new THREE.Mesh(SHARED_GEO.rollingSpike, SHARED_MAT.steelBright);
      const ny = Math.cos(a);
      const nz = Math.sin(a);
      spike.position.set(xPos, ny * (radius + 0.16), nz * (radius + 0.16));
      spike.rotation.x = a;
      drum.add(spike);
    }
  }

  group.add(drum);

  // Dynamic HP sprite above the larger drum (does not spin with drum)
  const label = createDynamicLabelSprite(`⚙ ${formatHp(hp)}`, {
    border: '#f97316',
    bg: 'rgba(15, 23, 42, 0.94)',
    color: '#fed7aa',
    scaleX: 1.65,
    scaleY: 0.56
  });
  label.sprite.position.set(0, 2.42, 0);
  group.add(label.sprite);

  group.userData = {
    hazardType: 'rolling_barrel',
    drum,
    drumRadius: radius,
    hpSprite: label.sprite,
    updateLabel: (newHp) => label.update(`⚙ ${formatHp(newHp)}`),
    disposeLabel: label.dispose
  };

  return group;
}

// ============================================================================
// 6. Drone Pickup (+БПЛА) (3D PBR UAV Sprite + Holographic Pad + Spinning Ring)
// ============================================================================

function getDroneRoleColors(role) {
  const key = String(role || 'assault').toLowerCase();
  if (key === 'support' || key === 'medic' || key === 'shield') {
    return { key: 'support', primary: 0x34d399, accent: 0xfacc15, border: '#34d399', text: '#d1fae5' };
  }
  if (key === 'heavy' || key === 'bomber' || key === 'rocket') {
    return { key: 'heavy', primary: 0xf59e0b, accent: 0x38bdf8, border: '#f59e0b', text: '#fef3c7' };
  }
  return { key: 'assault', primary: 0x38bdf8, accent: 0xfacc15, border: '#38bdf8', text: '#fef08a' };
}

export function createDronePickupMesh(role = 'assault') {
  const group = new THREE.Group();
  const palette = getDroneRoleColors(role);

  // Holographic pickup pad on the bridge
  const padBase = new THREE.Mesh(SHARED_GEO.padBase, SHARED_MAT.uavCarbon);
  padBase.position.y = 0.045;
  group.add(padBase);

  const innerDiscMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const innerDisc = new THREE.Mesh(SHARED_GEO.padInnerDisc, innerDiscMat);
  innerDisc.position.y = 0.095;
  group.add(innerDisc);

  // Spinning cyan/gold outer holographic ring
  const padRingMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const padRing = new THREE.Mesh(SHARED_GEO.padRing, padRingMat);
  padRing.position.y = 0.11;
  group.add(padRing);

  // Upward holographic beam
  const holoBeamMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const holoBeam = new THREE.Mesh(SHARED_GEO.padHaloBeam, holoBeamMat);
  holoBeam.position.y = 0.80;
  group.add(holoBeam);

  // Hovering mini-UAV using crisp 3D PBR uav_tactical sprite
  const uav = new THREE.Group();
  const uavBaseY = 1.28;
  uav.position.y = uavBaseY;

  const uavSprite = new THREE.Mesh(
    SHARED_GEO.uavSprite,
    getHazardSpriteMaterial('uav_tactical')
  );
  uavSprite.rotation.x = -0.48;
  uav.add(uavSprite);
  group.add(uav);

  // Bold +БПЛА floating badge (cached per role palette)
  const badgeMat = getStaticBadgeMaterial(
    `drone_${palette.key}`,
    '+БПЛА',
    {
      bg: 'rgba(15, 23, 42, 0.94)',
      border: palette.border,
      color: palette.text,
      font: '900 44px "Segoe UI", Arial, sans-serif',
      width: 260,
      height: 86
    }
  );
  const badgeSprite = new THREE.Sprite(badgeMat);
  badgeSprite.scale.set(1.65, 0.56, 1);
  badgeSprite.position.set(0, 2.48, 0);
  group.add(badgeSprite);

  group.userData = {
    hazardType: 'drone_pickup',
    role,
    uav,
    uavSprite,
    uavBaseY,
    rotors: [],
    padRing,
    padRingMat,
    holoBeam,
    holoBeamMat,
    badgeSprite,
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 7. Per-Frame Hazard Visual Animator
// ============================================================================

export function updateHazardVisuals(hazard, dt, time, squadX = 0) {
  if (!hazard) return;

  const mesh = hazard.mesh || hazard;
  if (!mesh || !mesh.userData) return;

  const ud = mesh.userData;
  const type = hazard.type || ud.hazardType;
  const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
  const t = typeof time === 'number' ? time : performance.now() * 0.001;
  const phase = ud.phase || 0;

  if (type === 'explosive_barrel') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.6 + phase);
    if (ud.dangerRing) {
      const s = 0.94 + pulse * 0.18;
      ud.dangerRing.scale.set(s, 1, s);
    }
    if (ud.dangerRingMat) {
      ud.dangerRingMat.opacity = 0.48 + pulse * 0.48;
    }
    if (ud.dangerFillMat) {
      ud.dangerFillMat.opacity = 0.12 + pulse * 0.18;
    }
    return;
  }

  if (type === 'road_crack') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + phase);
    if (ud.glowMat) {
      ud.glowMat.opacity = 0.34 + pulse * 0.52;
    }
    if (ud.mistMesh) {
      ud.mistMesh.position.y = 0.58 + pulse * 0.14;
      ud.mistMesh.scale.y = 1.05 + pulse * 0.22;
    }
    if (ud.mistMat) {
      ud.mistMat.opacity = 0.45 + pulse * 0.38;
    }
    if (ud.indicatorSprite) {
      ud.indicatorSprite.position.y = 1.12 + Math.sin(t * 3.2 + phase) * 0.10;
    }
    return;
  }

  if (type === 'enemy_turret') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.8 + phase);
    if (ud.dangerRing) {
      const s = 0.95 + pulse * 0.14;
      ud.dangerRing.scale.set(s, 1, s);
    }
    if (ud.dangerRingMat) {
      ud.dangerRingMat.opacity = 0.52 + pulse * 0.42;
    }

    if (ud.head) {
      const turretX = typeof hazard.x === 'number' ? hazard.x : mesh.position.x;
      const turretZ = typeof hazard.z === 'number' ? hazard.z : mesh.position.z;
      const targetZ = typeof hazard.squadZ === 'number'
        ? hazard.squadZ
        : (turretZ < 0 ? 0 : turretZ + 10);
      const dx = (squadX || 0) - turretX;
      const dz = Math.max(2.5, targetZ - turretZ);
      // Slight yaw tracking keeps the 2.5D PBR turret sprite bold and never edge-on
      const targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.52, 0.52);
      const blend = 1 - Math.exp(-8.5 * safeDt);
      ud.head.rotation.y += (targetYaw - ud.head.rotation.y) * blend;
    }

    if (ud.muzzleFlash && ud.muzzleFlash.visible) {
      const mat = ud.muzzleFlashMat;
      if (mat) {
        // If caller turned muzzleFlash.visible = true directly without setting opacity
        if (mat.opacity <= 0.02) {
          mat.opacity = 1.0;
          ud.muzzleFlash.scale.setScalar(1.25);
        } else {
          mat.opacity = Math.max(0, mat.opacity - safeDt * 9.5);
          const s = 0.8 + mat.opacity * 0.5;
          ud.muzzleFlash.scale.setScalar(s);
          if (mat.opacity <= 0.02) {
            mat.opacity = 0;
            ud.muzzleFlash.visible = false;
          }
        }
      }
    }
    return;
  }

  if (type === 'rolling_barrel') {
    if (ud.drum) {
      const linearSpeed = hazard.rollSpeed || hazard.speed || 7.5;
      const radius = ud.drumRadius || 0.85;
      // Positive rotation around X rolls the top of the drum forward toward +Z
      ud.drum.rotation.x += (linearSpeed / radius) * safeDt;
    }
    return;
  }

  if (type === 'drone_pickup') {
    const hover = Math.sin(t * 3.6 + phase);
    if (ud.uav) {
      ud.uav.position.y = (ud.uavBaseY || 1.28) + hover * 0.16;
      // Gentle tactical hover sway/bank so the 3D PBR UAV sprite stays clearly facing camera
      ud.uav.rotation.z = Math.sin(t * 2.2 + phase) * 0.10;
      ud.uav.rotation.y = Math.sin(t * 1.6 + phase) * 0.18;
    }
    if (ud.rotors && ud.rotors.length > 0) {
      const spin = 24 * safeDt;
      for (let i = 0; i < ud.rotors.length; i++) {
        ud.rotors[i].rotation.y += i % 2 === 0 ? spin : -spin;
      }
    }
    if (ud.padRing) {
      ud.padRing.rotation.y -= 2.2 * safeDt;
    }
    if (ud.holoBeamMat) {
      ud.holoBeamMat.opacity = 0.16 + (0.5 + 0.5 * hover) * 0.16;
    }
    if (ud.badgeSprite) {
      ud.badgeSprite.position.y = 2.48 + hover * 0.09;
    }
  }
}
