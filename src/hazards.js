import * as THREE from 'three';

// ============================================================================
// Last Bridge: Squad Shooter — Procedural 3D Hazards & Pickups
// Lightweight, mobile-friendly Three.js meshes with shared resources.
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

  ctx.fillStyle = '#111827';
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

  // Subtle top/bottom dark border
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, canvas.width, 4);
  ctx.fillRect(0, canvas.height - 4, canvas.width, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  cautionStripeTexture = tex;
  return tex;
}

const staticBadgeCache = new Map();
function getStaticBadgeMaterial(cacheKey, text, options = {}) {
  if (staticBadgeCache.has(cacheKey)) {
    return staticBadgeCache.get(cacheKey);
  }

  const {
    bg = 'rgba(15, 23, 42, 0.88)',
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

  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Crisp drop shadow for readability over bright/dark bridge biomes
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillText(text, w / 2 + 2, h / 2 + 3);

  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 1);
}

/**
 * Creates a dynamic label sprite that reuses a single Canvas and CanvasTexture
 * across all HP updates (zero GC churn / zero texture memory leaks).
 */
function createDynamicLabelSprite(initialText, options = {}) {
  const {
    width = 256,
    height = 88,
    scaleX = 1.45,
    scaleY = 0.5,
    bg = 'rgba(15, 23, 42, 0.90)',
    border = '#ef4444',
    color = '#ffffff',
    font = '900 42px "Segoe UI", Arial, sans-serif'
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
// Shared Geometries & Materials (reused across instances for 60 FPS)
// ----------------------------------------------------------------------------

const SHARED_GEO = {
  // Explosive barrel
  barrelBody: new THREE.CylinderGeometry(0.43, 0.43, 1.24, 16),
  barrelBand: new THREE.CylinderGeometry(0.442, 0.442, 0.28, 16, 1, true),
  barrelRim: new THREE.TorusGeometry(0.435, 0.036, 8, 18),
  barrelCap: new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10),
  barrelDangerRing: new THREE.RingGeometry(0.56, 0.84, 24),

  // Road crack chunks
  crackChunk: new THREE.DodecahedronGeometry(0.18, 0),

  // Barricade
  barricadeStripe: new THREE.PlaneGeometry(1, 0.24),
  hedgehogBeam: new THREE.BoxGeometry(0.12, 1.15, 0.12),
  barbedCoil: new THREE.TorusGeometry(0.18, 0.022, 6, 14),
  reflectorBox: new THREE.BoxGeometry(0.14, 0.14, 0.06),

  // Enemy turret
  turretBase: new THREE.CylinderGeometry(0.88, 1.04, 0.84, 8),
  turretRim: new THREE.CylinderGeometry(0.76, 0.84, 0.14, 8),
  turretSandbag: new THREE.BoxGeometry(0.52, 0.24, 0.3),
  turretHeadBox: new THREE.BoxGeometry(0.82, 0.46, 0.92),
  turretHeadTop: new THREE.CylinderGeometry(0.32, 0.42, 0.16, 8),
  turretVisor: new THREE.BoxGeometry(0.54, 0.12, 0.08),
  turretBarrel: new THREE.CylinderGeometry(0.075, 0.085, 0.96, 10),
  turretMuzzleTip: new THREE.CylinderGeometry(0.105, 0.095, 0.14, 10),
  turretLaser: new THREE.CylinderGeometry(0.02, 0.02, 6.2, 6),
  muzzleFlashPlane: new THREE.PlaneGeometry(0.55, 0.55),

  // Rolling barrel
  rollingDrum: new THREE.CylinderGeometry(0.58, 0.58, 1.66, 16),
  rollingEndCap: new THREE.CylinderGeometry(0.61, 0.61, 0.08, 16),
  rollingAxle: new THREE.CylinderGeometry(0.16, 0.16, 1.82, 10),
  rollingBand: new THREE.CylinderGeometry(0.595, 0.595, 0.16, 16, 1, true),
  rollingSpike: new THREE.ConeGeometry(0.085, 0.28, 6),

  // Drone pickup
  padBase: new THREE.CylinderGeometry(0.86, 0.94, 0.08, 20),
  padInnerDisc: new THREE.CircleGeometry(0.64, 20),
  padRing: new THREE.RingGeometry(0.72, 0.88, 24),
  padHaloBeam: new THREE.CylinderGeometry(0.52, 0.78, 1.15, 16, 1, true),
  uavBody: new THREE.BoxGeometry(0.42, 0.14, 0.48),
  uavCore: new THREE.SphereGeometry(0.11, 10, 8),
  uavArm: new THREE.BoxGeometry(0.76, 0.045, 0.065),
  uavMotor: new THREE.CylinderGeometry(0.065, 0.065, 0.09, 8),
  uavRotor: new THREE.CylinderGeometry(0.21, 0.21, 0.015, 12)
};

// Pre-orient geometries that always lie flat or along Z
SHARED_GEO.barrelDangerRing.rotateX(-Math.PI / 2);
SHARED_GEO.turretBarrel.rotateX(Math.PI / 2);
SHARED_GEO.turretMuzzleTip.rotateX(Math.PI / 2);
SHARED_GEO.turretLaser.rotateX(Math.PI / 2);
SHARED_GEO.rollingDrum.rotateZ(Math.PI / 2);
SHARED_GEO.rollingEndCap.rotateZ(Math.PI / 2);
SHARED_GEO.rollingAxle.rotateZ(Math.PI / 2);
SHARED_GEO.rollingBand.rotateZ(Math.PI / 2);
SHARED_GEO.padInnerDisc.rotateX(-Math.PI / 2);
SHARED_GEO.padRing.rotateX(-Math.PI / 2);

const SHARED_MAT = {
  barrelRed: new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.45
  }),
  steelDark: new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.75
  }),
  steelBright: new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.85
  }),
  ironHeavy: new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.52,
    metalness: 0.72
  }),
  cautionBand: new THREE.MeshStandardMaterial({
    map: getCautionStripeTexture(),
    roughness: 0.45,
    metalness: 0.15
  }),
  crimsonArmor: new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.46,
    metalness: 0.5
  }),
  crimsonTrim: new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.4
  }),
  sandbag: new THREE.MeshStandardMaterial({
    color: 0x78716c,
    roughness: 0.92,
    metalness: 0.05
  }),
  laserRed: new THREE.MeshBasicMaterial({
    color: 0xff2233,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }),
  orangeHazardGlow: new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.25
  }),
  reflectorRed: new THREE.MeshBasicMaterial({
    color: 0xef4444
  }),
  uavCarbon: new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.75
  }),
  uavRotorBlur: new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false
  })
};

// Cached biome materials for concrete barricades & road cracks
const concreteMatCache = new Map();
function getBarricadeConcreteMat(biome) {
  const key = String(biome || 'default').toLowerCase();
  if (concreteMatCache.has(key)) return concreteMatCache.get(key);

  let color = 0x7c8594;
  if (key === 'winter' || key === 'glacier' || key === 'arctic') color = 0xb8c8d8;
  else if (key === 'desert') color = 0xa89276;
  else if (key === 'volcano') color = 0x4b4443;
  else if (key === 'cyber') color = 0x3b4863;
  else if (key === 'swamp' || key === 'jungle') color = 0x626e5c;

  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0.1
  });
  concreteMatCache.set(key, mat);
  return mat;
}

// Cached Jersey barrier unit geometry (width = 1, scaled on X per barricade)
let jerseyBarrierUnitGeo = null;
function getJerseyBarrierUnitGeo() {
  if (jerseyBarrierUnitGeo) return jerseyBarrierUnitGeo;

  // Classic beveled Jersey barrier cross-section in YZ, extruded along X
  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.32, 0.22);
  shape.lineTo(0.18, 0.56);
  shape.lineTo(0.14, 1.02);
  shape.lineTo(-0.14, 1.02);
  shape.lineTo(-0.18, 0.56);
  shape.lineTo(-0.32, 0.22);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  // Rotate so extrusion runs along X and center around X = 0
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.5, 0, 0);
  geo.computeVertexNormals();
  jerseyBarrierUnitGeo = geo;
  return geo;
}

// Cached jagged fissure geometries (unit size 1x1, scaled by width & length)
let crackOuterGeo = null;
let crackInnerGeo = null;
function getCrackGeometries() {
  if (crackOuterGeo && crackInnerGeo) {
    return { outer: crackOuterGeo, inner: crackInnerGeo };
  }

  const outerPts = [
    [-0.14, -0.50],
    [0.12, -0.46],
    [0.36, -0.30],
    [0.48, -0.06],
    [0.42, 0.22],
    [0.24, 0.44],
    [-0.04, 0.50],
    [-0.32, 0.36],
    [-0.48, 0.10],
    [-0.44, -0.18],
    [-0.28, -0.38]
  ];

  const outerShape = new THREE.Shape();
  outerShape.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) {
    outerShape.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  outerShape.closePath();
  crackOuterGeo = new THREE.ShapeGeometry(outerShape);
  crackOuterGeo.rotateX(-Math.PI / 2);

  const innerPts = [
    [-0.08, -0.34],
    [0.10, -0.28],
    [0.24, -0.14],
    [0.30, 0.04],
    [0.20, 0.24],
    [0.02, 0.34],
    [-0.18, 0.24],
    [-0.28, 0.04],
    [-0.24, -0.16]
  ];

  const innerShape = new THREE.Shape();
  innerShape.moveTo(innerPts[0][0], innerPts[0][1]);
  for (let i = 1; i < innerPts.length; i++) {
    innerShape.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  innerShape.closePath();
  crackInnerGeo = new THREE.ShapeGeometry(innerShape);
  crackInnerGeo.rotateX(-Math.PI / 2);

  return { outer: crackOuterGeo, inner: crackInnerGeo };
}

function getBiomeCrackPalette(biome) {
  const key = String(biome || 'highway').toLowerCase();
  if (key === 'swamp' || key === 'jungle') {
    return {
      key: 'acid',
      coreColor: 0x072611,
      glowColor: 0x4ade80,
      chunkColor: 0x47553c,
      badgeBorder: '#4ade80',
      badgeText: '#bbf7d0'
    };
  }
  if (key === 'volcano' || key === 'lava') {
    return {
      key: 'magma',
      coreColor: 0x260804,
      glowColor: 0xf97316,
      chunkColor: 0x3b2f2f,
      badgeBorder: '#f97316',
      badgeText: '#fed7aa'
    };
  }
  if (key === 'winter' || key === 'glacier' || key === 'arctic') {
    return {
      key: 'ice',
      coreColor: 0x082f49,
      glowColor: 0x38bdf8,
      chunkColor: 0x94b8d0,
      badgeBorder: '#38bdf8',
      badgeText: '#e0f2fe'
    };
  }
  return {
    key: 'chasm',
    coreColor: 0x0b0f19,
    glowColor: 0xf59e0b,
    chunkColor: 0x4b5563,
    badgeBorder: '#f59e0b',
    badgeText: '#fef08a'
  };
}

const crackMatCache = new Map();
function getCrackSharedMat(kind, palette) {
  const cacheKey = `${kind}_${palette.key}`;
  if (crackMatCache.has(cacheKey)) return crackMatCache.get(cacheKey);
  const mat = new THREE.MeshStandardMaterial({
    color: kind === 'core' ? palette.coreColor : palette.chunkColor,
    roughness: kind === 'core' ? 0.95 : 0.85,
    metalness: kind === 'core' ? 0.05 : 0.1
  });
  crackMatCache.set(cacheKey, mat);
  return mat;
}

// ============================================================================
// 1. Explosive Barrel
// ============================================================================

export function createExplosiveBarrelMesh(hp = 100) {
  const group = new THREE.Group();

  // Main bright red steel drum
  const body = new THREE.Mesh(SHARED_GEO.barrelBody, SHARED_MAT.barrelRed);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Yellow/black caution stripe around center
  const stripe = new THREE.Mesh(SHARED_GEO.barrelBand, SHARED_MAT.cautionBand);
  stripe.position.y = 0.64;
  group.add(stripe);

  // Metallic rims (top, bottom, and reinforcement ribs)
  const rimYs = [0.05, 0.36, 0.92, 1.22];
  for (let i = 0; i < rimYs.length; i++) {
    const rim = new THREE.Mesh(
      SHARED_GEO.barrelRim,
      i === 0 || i === 3 ? SHARED_MAT.steelBright : SHARED_MAT.steelDark
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = rimYs[i];
    group.add(rim);
  }

  // Top filler cap
  const cap = new THREE.Mesh(SHARED_GEO.barrelCap, SHARED_MAT.steelBright);
  cap.position.set(0.18, 1.26, 0.12);
  group.add(cap);

  // Pulsing emissive danger ring on the ground
  const dangerRingMat = new THREE.MeshBasicMaterial({
    color: 0xff3b1f,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dangerRing = new THREE.Mesh(SHARED_GEO.barrelDangerRing, dangerRingMat);
  dangerRing.position.y = 0.03;
  group.add(dangerRing);

  // Dynamic HP / 💥 label sprite
  const label = createDynamicLabelSprite(`💥 ${formatHp(hp)}`, {
    border: '#facc15',
    bg: 'rgba(127, 29, 29, 0.90)',
    color: '#fef08a',
    scaleX: 1.5,
    scaleY: 0.52
  });
  label.sprite.position.set(0, 1.78, 0);
  group.add(label.sprite);

  group.userData = {
    hazardType: 'explosive_barrel',
    dangerRing,
    dangerRingMat,
    hpSprite: label.sprite,
    updateLabel: (newHp) => label.update(`💥 ${formatHp(newHp)}`),
    disposeLabel: label.dispose,
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 2. Road Crack / Fissure
// ============================================================================

export function createRoadCrackMesh(biome = 'highway', width = 2.6, length = 3.8) {
  const group = new THREE.Group();
  const palette = getBiomeCrackPalette(biome);
  const { outer, inner } = getCrackGeometries();

  // Dark jagged recessed core polygon at Y = 0.04
  const coreMesh = new THREE.Mesh(outer, getCrackSharedMat('core', palette));
  coreMesh.scale.set(width, 1, length);
  coreMesh.position.y = 0.04;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // Biome-tinted pulsing hazard glow inside the fissure
  const glowMat = new THREE.MeshBasicMaterial({
    color: palette.glowColor,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowMesh = new THREE.Mesh(inner, glowMat);
  glowMesh.scale.set(width * 0.92, 1, length * 0.92);
  glowMesh.position.y = 0.055;
  group.add(glowMesh);

  // Broken concrete / ice / magma edge chunks around the perimeter
  const chunkMat = getCrackSharedMat('chunk', palette);
  const chunkCount = 10;
  for (let i = 0; i < chunkCount; i++) {
    const angle = (i / chunkCount) * TWO_PI + 0.25;
    const rx = Math.cos(angle) * (width * 0.44);
    const rz = Math.sin(angle) * (length * 0.44);
    const chunk = new THREE.Mesh(SHARED_GEO.crackChunk, chunkMat);
    const sx = 0.75 + ((i * 37) % 10) * 0.07;
    const sy = 0.32 + ((i * 19) % 10) * 0.04;
    const sz = 0.75 + ((i * 53) % 10) * 0.06;
    chunk.scale.set(sx, sy, sz);
    chunk.position.set(rx, 0.06 + sy * 0.08, rz);
    chunk.rotation.set(i * 0.4, angle, i * 0.3);
    group.add(chunk);
  }

  // Subtle floating ⚠ ЗАМЕДЛЕНИЕ indicator
  const badgeMat = getStaticBadgeMaterial(
    `crack_${palette.key}`,
    '⚠ ЗАМЕДЛЕНИЕ',
    {
      bg: 'rgba(15, 23, 42, 0.82)',
      border: palette.badgeBorder,
      color: palette.badgeText,
      font: '900 32px "Segoe UI", Arial, sans-serif',
      width: 340,
      height: 76
    }
  );
  const indicatorSprite = new THREE.Sprite(badgeMat);
  indicatorSprite.scale.set(2.05, 0.46, 1);
  indicatorSprite.position.set(0, 0.68, 0);
  group.add(indicatorSprite);

  group.userData = {
    hazardType: 'road_crack',
    biome,
    width,
    length,
    glowMesh,
    glowMat,
    indicatorSprite,
    phase: Math.random() * TWO_PI
  };

  return group;
}

// ============================================================================
// 3. Impassable Tactical Barricade
// ============================================================================

export function createBarricadeMesh(biome = 'highway', width = 2.5) {
  const group = new THREE.Group();
  const concreteMat = getBarricadeConcreteMat(biome);

  // Beveled concrete Jersey barrier
  const barrier = new THREE.Mesh(getJerseyBarrierUnitGeo(), concreteMat);
  barrier.scale.set(width, 1, 1);
  barrier.castShadow = true;
  barrier.receiveShadow = true;
  group.add(barrier);

  // Diagonal yellow/black hazard stripe strip across front (+Z) and back (-Z) faces
  const frontStripe = new THREE.Mesh(SHARED_GEO.barricadeStripe, SHARED_MAT.cautionBand);
  frontStripe.scale.set(width * 0.94, 1, 1);
  frontStripe.position.set(0, 0.76, 0.175);
  frontStripe.rotation.x = -0.1;
  group.add(frontStripe);

  const backStripe = new THREE.Mesh(SHARED_GEO.barricadeStripe, SHARED_MAT.cautionBand);
  backStripe.scale.set(width * 0.94, 1, 1);
  backStripe.position.set(0, 0.76, -0.175);
  backStripe.rotation.y = Math.PI;
  backStripe.rotation.x = -0.1;
  group.add(backStripe);

  // Corner red reflectors
  const halfW = width * 0.44;
  for (const side of [-1, 1]) {
    const ref = new THREE.Mesh(SHARED_GEO.reflectorBox, SHARED_MAT.reflectorRed);
    ref.position.set(side * halfW, 0.95, 0.16);
    group.add(ref);
  }

  // Steel Czech hedgehog anti-tank beams flanking both ends
  const hedgehogOffset = Math.max(0.55, width * 0.46);
  for (const side of [-1, 1]) {
    const hedgehog = new THREE.Group();
    hedgehog.position.set(side * hedgehogOffset, 0.46, 0.26);

    const b1 = new THREE.Mesh(SHARED_GEO.hedgehogBeam, SHARED_MAT.steelDark);
    b1.rotation.set(0.65, 0.3, 0.55);
    hedgehog.add(b1);

    const b2 = new THREE.Mesh(SHARED_GEO.hedgehogBeam, SHARED_MAT.steelDark);
    b2.rotation.set(-0.65, 0.1, -0.55);
    hedgehog.add(b2);

    const b3 = new THREE.Mesh(SHARED_GEO.hedgehogBeam, SHARED_MAT.steelBright);
    b3.rotation.set(0.15, 0.75, 1.05);
    hedgehog.add(b3);

    group.add(hedgehog);
  }

  // Coiled barbed wire rings along top ridge
  const coilCount = Math.max(5, Math.round(width * 3.2));
  const span = width * 0.88;
  for (let i = 0; i < coilCount; i++) {
    const t = coilCount > 1 ? i / (coilCount - 1) - 0.5 : 0;
    const coil = new THREE.Mesh(SHARED_GEO.barbedCoil, SHARED_MAT.steelBright);
    coil.position.set(t * span, 1.18, 0);
    coil.rotation.set(0.35, 0.72 + (i % 2) * 0.25, 0.22);
    group.add(coil);
  }

  group.userData = {
    hazardType: 'barricade',
    biome,
    width
  };

  return group;
}

// ============================================================================
// 4. Enemy Syndicate Turret
// ============================================================================

export function createEnemyTurretMesh(hp = 250) {
  const group = new THREE.Group();

  // Armored crimson Syndicate pillbox base
  const base = new THREE.Mesh(SHARED_GEO.turretBase, SHARED_MAT.crimsonArmor);
  base.position.y = 0.42;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const rim = new THREE.Mesh(SHARED_GEO.turretRim, SHARED_MAT.steelDark);
  rim.position.y = 0.88;
  group.add(rim);

  // Protective sandbag / armor skirt around front and sides
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TWO_PI;
    const bag = new THREE.Mesh(SHARED_GEO.turretSandbag, SHARED_MAT.sandbag);
    bag.position.set(Math.sin(angle) * 0.96, 0.14, Math.cos(angle) * 0.96);
    bag.rotation.y = angle;
    group.add(bag);
  }

  // Rotating dual-barrel cannon head
  const head = new THREE.Group();
  head.position.set(0, 1.16, 0);

  const headBody = new THREE.Mesh(SHARED_GEO.turretHeadBox, SHARED_MAT.steelDark);
  headBody.castShadow = true;
  head.add(headBody);

  const headCap = new THREE.Mesh(SHARED_GEO.turretHeadTop, SHARED_MAT.crimsonArmor);
  headCap.position.y = 0.30;
  head.add(headCap);

  // Glowing crimson sensor visor facing +Z
  const visor = new THREE.Mesh(SHARED_GEO.turretVisor, SHARED_MAT.crimsonTrim);
  visor.position.set(0, 0.06, 0.46);
  head.add(visor);

  // Dual barrels pointing toward +Z
  for (const xOff of [-0.21, 0.21]) {
    const barrel = new THREE.Mesh(SHARED_GEO.turretBarrel, SHARED_MAT.ironHeavy);
    barrel.position.set(xOff, -0.02, 0.78);
    head.add(barrel);

    const tip = new THREE.Mesh(SHARED_GEO.turretMuzzleTip, SHARED_MAT.steelBright);
    tip.position.set(xOff, -0.02, 1.24);
    head.add(tip);
  }

  // Glowing red laser sight beam pointing toward +Z
  const laserBeam = new THREE.Mesh(SHARED_GEO.turretLaser, SHARED_MAT.laserRed);
  laserBeam.position.set(0, 0.06, 3.6);
  head.add(laserBeam);

  // Muzzle flash group (crossed planes at barrel tips, hidden until fired)
  const muzzleFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffc83d,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(0, -0.02, 1.42);
  muzzleFlash.visible = false;

  for (const xOff of [-0.21, 0.21]) {
    const p1 = new THREE.Mesh(SHARED_GEO.muzzleFlashPlane, muzzleFlashMat);
    p1.position.x = xOff;
    p1.rotation.z = Math.PI / 4;
    muzzleFlash.add(p1);

    const p2 = new THREE.Mesh(SHARED_GEO.muzzleFlashPlane, muzzleFlashMat);
    p2.position.x = xOff;
    p2.rotation.y = Math.PI / 2;
    muzzleFlash.add(p2);
  }
  head.add(muzzleFlash);

  group.add(head);

  // Dynamic HP label sprite
  const label = createDynamicLabelSprite(`🎯 ${formatHp(hp)}`, {
    border: '#ef4444',
    bg: 'rgba(15, 23, 42, 0.92)',
    color: '#fecaca',
    scaleX: 1.55,
    scaleY: 0.52
  });
  label.sprite.position.set(0, 2.18, 0);
  group.add(label.sprite);

  group.userData = {
    hazardType: 'enemy_turret',
    head,
    muzzleFlash,
    muzzleFlashMat,
    laserBeam,
    hpSprite: label.sprite,
    updateLabel: (newHp) => label.update(`🎯 ${formatHp(newHp)}`),
    disposeLabel: label.dispose,
    triggerMuzzleFlash: () => {
      muzzleFlash.visible = true;
      muzzleFlashMat.opacity = 1.0;
      muzzleFlash.scale.setScalar(1.15);
    }
  };

  return group;
}

// ============================================================================
// 5. Rolling Spiked Barrel
// ============================================================================

export function createRollingBarrelMesh(hp = 180) {
  const group = new THREE.Group();

  // Horizontal rotating drum (centered at Y = 0.62 so spikes just kiss the road)
  const drum = new THREE.Group();
  drum.position.y = 0.62;

  const core = new THREE.Mesh(SHARED_GEO.rollingDrum, SHARED_MAT.ironHeavy);
  core.castShadow = true;
  core.receiveShadow = true;
  drum.add(core);

  // Heavy end-caps and through-axle
  for (const xOff of [-0.82, 0.82]) {
    const cap = new THREE.Mesh(SHARED_GEO.rollingEndCap, SHARED_MAT.steelDark);
    cap.position.x = xOff;
    drum.add(cap);
  }
  const axle = new THREE.Mesh(SHARED_GEO.rollingAxle, SHARED_MAT.steelBright);
  drum.add(axle);

  // Two glowing orange hazard bands
  for (const xOff of [-0.52, 0.52]) {
    const band = new THREE.Mesh(SHARED_GEO.rollingBand, SHARED_MAT.orangeHazardGlow);
    band.position.x = xOff;
    drum.add(band);
  }

  // Metallic spikes arranged in 3 rings around the drum perimeter
  const ringXs = [-0.62, 0, 0.62];
  const spikesPerRing = 8;
  const radius = 0.58;
  for (let r = 0; r < ringXs.length; r++) {
    const xPos = ringXs[r];
    const angleOffset = (r % 2) * (Math.PI / spikesPerRing);
    for (let i = 0; i < spikesPerRing; i++) {
      const a = (i / spikesPerRing) * TWO_PI + angleOffset;
      const spike = new THREE.Mesh(SHARED_GEO.rollingSpike, SHARED_MAT.steelBright);
      const ny = Math.cos(a);
      const nz = Math.sin(a);
      spike.position.set(xPos, ny * (radius + 0.11), nz * (radius + 0.11));
      spike.rotation.x = a;
      drum.add(spike);
    }
  }

  group.add(drum);

  // Dynamic HP sprite above the drum (does not spin with drum)
  const label = createDynamicLabelSprite(`⚙ ${formatHp(hp)}`, {
    border: '#f97316',
    bg: 'rgba(15, 23, 42, 0.90)',
    color: '#fed7aa',
    scaleX: 1.5,
    scaleY: 0.52
  });
  label.sprite.position.set(0, 1.78, 0);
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
// 6. Drone Pickup (+БПЛА)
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
  padBase.position.y = 0.04;
  group.add(padBase);

  const innerDiscMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const innerDisc = new THREE.Mesh(SHARED_GEO.padInnerDisc, innerDiscMat);
  innerDisc.position.y = 0.085;
  group.add(innerDisc);

  const padRingMat = new THREE.MeshBasicMaterial({
    color: palette.accent,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const padRing = new THREE.Mesh(SHARED_GEO.padRing, padRingMat);
  padRing.position.y = 0.095;
  group.add(padRing);

  // Subtle upward holographic beam
  const holoBeamMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const holoBeam = new THREE.Mesh(SHARED_GEO.padHaloBeam, holoBeamMat);
  holoBeam.position.y = 0.66;
  group.add(holoBeam);

  // Hovering mini 3D quadcopter
  const uav = new THREE.Group();
  const uavBaseY = 1.08;
  uav.position.y = uavBaseY;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.primary,
    emissive: palette.primary,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.6
  });
  const uavBody = new THREE.Mesh(SHARED_GEO.uavBody, bodyMat);
  uav.add(uavBody);

  const coreMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  const uavCore = new THREE.Mesh(SHARED_GEO.uavCore, coreMat);
  uavCore.position.set(0, -0.03, 0.19);
  uav.add(uavCore);

  // Cross arms
  const arm1 = new THREE.Mesh(SHARED_GEO.uavArm, SHARED_MAT.uavCarbon);
  arm1.rotation.y = Math.PI / 4;
  uav.add(arm1);

  const arm2 = new THREE.Mesh(SHARED_GEO.uavArm, SHARED_MAT.uavCarbon);
  arm2.rotation.y = -Math.PI / 4;
  uav.add(arm2);

  // 4 corner motors + spinning rotor discs
  const rotors = [];
  const armDist = 0.27;
  const corners = [
    [-armDist, -armDist],
    [armDist, -armDist],
    [-armDist, armDist],
    [armDist, armDist]
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz] = corners[i];
    const motor = new THREE.Mesh(SHARED_GEO.uavMotor, SHARED_MAT.steelBright);
    motor.position.set(cx, 0.04, cz);
    uav.add(motor);

    const rotor = new THREE.Mesh(SHARED_GEO.uavRotor, SHARED_MAT.uavRotorBlur);
    rotor.position.set(cx, 0.1, cz);
    uav.add(rotor);
    rotors.push(rotor);
  }

  group.add(uav);

  // Crisp +БПЛА floating badge (cached per role palette)
  const badgeMat = getStaticBadgeMaterial(
    `drone_${palette.key}`,
    '+БПЛА',
    {
      bg: 'rgba(15, 23, 42, 0.90)',
      border: palette.border,
      color: palette.text,
      font: '900 40px "Segoe UI", Arial, sans-serif',
      width: 240,
      height: 80
    }
  );
  const badgeSprite = new THREE.Sprite(badgeMat);
  badgeSprite.scale.set(1.45, 0.48, 1);
  badgeSprite.position.set(0, 1.88, 0);
  group.add(badgeSprite);

  group.userData = {
    hazardType: 'drone_pickup',
    role,
    uav,
    uavBaseY,
    rotors,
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
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2 + phase);
    if (ud.dangerRing) {
      const s = 0.94 + pulse * 0.18;
      ud.dangerRing.scale.set(s, 1, s);
    }
    if (ud.dangerRingMat) {
      ud.dangerRingMat.opacity = 0.38 + pulse * 0.52;
    }
    return;
  }

  if (type === 'road_crack') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + phase);
    if (ud.glowMat) {
      ud.glowMat.opacity = 0.34 + pulse * 0.42;
    }
    if (ud.indicatorSprite) {
      ud.indicatorSprite.position.y = 0.66 + Math.sin(t * 2.6 + phase) * 0.07;
    }
    return;
  }

  if (type === 'enemy_turret') {
    if (ud.head) {
      const turretX = typeof hazard.x === 'number' ? hazard.x : mesh.position.x;
      const turretZ = typeof hazard.z === 'number' ? hazard.z : mesh.position.z;
      const targetZ = typeof hazard.squadZ === 'number'
        ? hazard.squadZ
        : (turretZ < 0 ? 0 : turretZ + 10);
      const dx = (squadX || 0) - turretX;
      const dz = Math.max(2.5, targetZ - turretZ);
      const targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.9, 0.9);
      const blend = 1 - Math.exp(-8.5 * safeDt);
      ud.head.rotation.y += (targetYaw - ud.head.rotation.y) * blend;
    }

    if (ud.muzzleFlash && ud.muzzleFlash.visible) {
      const mat = ud.muzzleFlashMat;
      if (mat) {
        // If caller turned muzzleFlash.visible = true directly without setting opacity
        if (mat.opacity <= 0.02) {
          mat.opacity = 1.0;
          ud.muzzleFlash.scale.setScalar(1.15);
        } else {
          mat.opacity = Math.max(0, mat.opacity - safeDt * 9.5);
          const s = 0.75 + mat.opacity * 0.45;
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
      const radius = ud.drumRadius || 0.58;
      // Positive rotation around X rolls the top of the drum forward toward +Z
      ud.drum.rotation.x += (linearSpeed / radius) * safeDt;
    }
    return;
  }

  if (type === 'drone_pickup') {
    const hover = Math.sin(t * 3.4 + phase);
    if (ud.uav) {
      ud.uav.position.y = (ud.uavBaseY || 1.08) + hover * 0.14;
      ud.uav.rotation.y += 1.45 * safeDt;
      ud.uav.rotation.z = Math.sin(t * 2.1 + phase) * 0.08;
    }
    if (ud.rotors) {
      const spin = 24 * safeDt;
      for (let i = 0; i < ud.rotors.length; i++) {
        ud.rotors[i].rotation.y += i % 2 === 0 ? spin : -spin;
      }
    }
    if (ud.padRing) {
      ud.padRing.rotation.y -= 1.8 * safeDt;
    }
    if (ud.holoBeamMat) {
      ud.holoBeamMat.opacity = 0.14 + (0.5 + 0.5 * hover) * 0.12;
    }
    if (ud.badgeSprite) {
      ud.badgeSprite.position.y = 1.88 + hover * 0.08;
    }
  }
}
