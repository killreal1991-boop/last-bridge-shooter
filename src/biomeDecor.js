import * as THREE from 'three';

// ============================================================================
// Biome Decor & Ambient Sky Flyby System for Last Bridge: Squad Shooter
// Populates bridge shoulders, outer parapets, flanking biome silhouettes,
// rising smoke/ember puffs, pulsing beacons, and overhead aircraft flybys
// using InstancedMesh batching for 60 FPS mobile performance.
// ============================================================================

const BRIDGE_HALF_WIDTH = 4.8; // Playable road: -4.8 .. +4.8
const PARAPET_OUTER_X = 5.35;  // Safe outer edge (parapets occupy ~4.9..5.5)

// Deterministic PRNG (Mulberry32) so biome layouts stay balanced & non-overlapping
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Biome styling profiles covering all 18 game biomes + fallbacks
const BIOME_PROFILES = {
  highway: {
    family: 'maritime',
    horizonKind: 'maritime',
    structurePrimary: 0x64748b,
    structureSecondary: 0xc2410c,
    skylinePrimary: 0x3b4d63,
    skylineSecondary: 0x29384a,
    accent: 0x38bdf8,
    windowColor: 0xffb84d,
    lampColor: 0xfef08a,
    alwaysNightBoost: 0.08,
    beacon: 0xff3b30,
    floodlight: 0xfef3c7,
    wreckTint: 0x475569,
    platformColor: 0x4b5563,
    smokeColor: 0x334155,
    emberColor: 0xf97316,
    smokeStyle: 'smoke',
    flybyColor: 0x94a3b8
  },
  harbor: {
    family: 'maritime',
    horizonKind: 'harbor',
    structurePrimary: 0xd97706,
    structureSecondary: 0x334155,
    skylinePrimary: 0x334155,
    skylineSecondary: 0x1e293b,
    accent: 0x0ea5e9,
    windowColor: 0xffb020,
    lampColor: 0xfef08a,
    alwaysNightBoost: 0.14,
    beacon: 0xfbbf24,
    floodlight: 0xfef08a,
    wreckTint: 0x52525b,
    platformColor: 0x3f4756,
    smokeColor: 0x27272a,
    emberColor: 0xf59e0b,
    smokeStyle: 'smoke',
    flybyColor: 0x64748b
  },
  city: {
    family: 'urban',
    horizonKind: 'urban',
    structurePrimary: 0x334155,
    structureSecondary: 0x1e293b,
    skylinePrimary: 0x283548,
    skylineSecondary: 0x1a2433,
    accent: 0xfacc15,
    accentAlt: 0xf97316,
    windowColor: 0xffb340,
    lampColor: 0xfde68a,
    alwaysNightBoost: 0.18,
    beacon: 0xef4444,
    floodlight: 0xfde68a,
    wreckTint: 0x3f3f46,
    platformColor: 0x374151,
    smokeColor: 0x1f2937,
    emberColor: 0xfb923c,
    smokeStyle: 'smoke',
    flybyColor: 0x475569
  },
  neon_tokyo: {
    family: 'urban',
    horizonKind: 'urban',
    structurePrimary: 0x1e1b4b,
    structureSecondary: 0x0f172a,
    skylinePrimary: 0x19173e,
    skylineSecondary: 0x0c1126,
    accent: 0xf43f5e,
    accentAlt: 0x22d3ee,
    windowColor: 0x22d3ee,
    lampColor: 0xf472b6,
    alwaysNightBoost: 0.62,
    beacon: 0xec4899,
    floodlight: 0x67e8f9,
    wreckTint: 0x27272a,
    platformColor: 0x1e293b,
    smokeColor: 0x1e1b4b,
    emberColor: 0xf43f5e,
    smokeStyle: 'smoke',
    flybyColor: 0x312e81
  },
  cyber: {
    family: 'urban',
    horizonKind: 'urban',
    structurePrimary: 0x172554,
    structureSecondary: 0x0f172a,
    skylinePrimary: 0x132046,
    skylineSecondary: 0x0a132c,
    accent: 0x22d3ee,
    accentAlt: 0xa855f7,
    windowColor: 0x38bdf8,
    lampColor: 0x67e8f9,
    alwaysNightBoost: 0.55,
    beacon: 0x38bdf8,
    floodlight: 0xa5f3fc,
    wreckTint: 0x1e293b,
    platformColor: 0x1e293b,
    smokeColor: 0x1e293b,
    emberColor: 0x22d3ee,
    smokeStyle: 'smoke',
    flybyColor: 0x334155
  },
  desert: {
    family: 'arid',
    horizonKind: 'arid',
    structurePrimary: 0xb45309,
    structureSecondary: 0x78350f,
    skylinePrimary: 0x9a4a12,
    skylineSecondary: 0x6b3210,
    accent: 0xf59e0b,
    windowColor: 0xffb84d,
    lampColor: 0xfed7aa,
    alwaysNightBoost: 0.06,
    beacon: 0xef4444,
    floodlight: 0xfed7aa,
    wreckTint: 0x785a3c,
    platformColor: 0x6b5845,
    smokeColor: 0x44403c,
    emberColor: 0xf97316,
    smokeStyle: 'smoke',
    flybyColor: 0xa8a29e
  },
  canyon_red: {
    family: 'arid',
    horizonKind: 'arid',
    structurePrimary: 0x9a3412,
    structureSecondary: 0x7c2d12,
    skylinePrimary: 0x882c12,
    skylineSecondary: 0x5c1f0e,
    accent: 0xfb923c,
    windowColor: 0xfb923c,
    lampColor: 0xfdba74,
    alwaysNightBoost: 0.12,
    beacon: 0xff3b30,
    floodlight: 0xfdba74,
    wreckTint: 0x6c4235,
    platformColor: 0x573b32,
    smokeColor: 0x3b2620,
    emberColor: 0xfb923c,
    smokeStyle: 'smoke',
    flybyColor: 0x78716c
  },
  winter: {
    family: 'frozen',
    horizonKind: 'frozen',
    structurePrimary: 0x7dd3fc,
    structureSecondary: 0x166534,
    skylinePrimary: 0x94a3b8,
    skylineSecondary: 0x64748b,
    snowColor: 0xf1f5f9,
    accent: 0x38bdf8,
    windowColor: 0xfde047,
    lampColor: 0xe0f2fe,
    alwaysNightBoost: 0.12,
    beacon: 0xff3b30,
    floodlight: 0xe0f2fe,
    wreckTint: 0x64748b,
    platformColor: 0x94a3b8,
    smokeColor: 0xcbd5e1,
    emberColor: 0xf97316,
    smokeStyle: 'steam',
    flybyColor: 0xe2e8f0
  },
  glacier: {
    family: 'frozen',
    horizonKind: 'frozen',
    structurePrimary: 0x38bdf8,
    structureSecondary: 0x0369a1,
    skylinePrimary: 0x38bdf8,
    skylineSecondary: 0x0c4a6e,
    snowColor: 0xe0f2fe,
    accent: 0x67e8f9,
    windowColor: 0x67e8f9,
    lampColor: 0xecfeff,
    alwaysNightBoost: 0.2,
    beacon: 0x38bdf8,
    floodlight: 0xecfeff,
    wreckTint: 0x475569,
    platformColor: 0x7dd3fc,
    smokeColor: 0xbae6fd,
    emberColor: 0x38bdf8,
    smokeStyle: 'steam',
    flybyColor: 0xcbd5e1
  },
  alpine: {
    family: 'frozen',
    horizonKind: 'frozen',
    structurePrimary: 0x64748b,
    structureSecondary: 0x14532d,
    skylinePrimary: 0x526072,
    skylineSecondary: 0x334155,
    snowColor: 0xf8fafc,
    accent: 0x93c5fd,
    windowColor: 0xfef08a,
    lampColor: 0xfef9c3,
    alwaysNightBoost: 0.1,
    beacon: 0xef4444,
    floodlight: 0xfef9c3,
    wreckTint: 0x52525b,
    platformColor: 0x64748b,
    smokeColor: 0xd1d5db,
    emberColor: 0xf59e0b,
    smokeStyle: 'steam',
    flybyColor: 0x94a3b8
  },
  volcano: {
    family: 'volcanic',
    horizonKind: 'volcanic',
    structurePrimary: 0x292524,
    structureSecondary: 0x44403c,
    skylinePrimary: 0x231f1e,
    skylineSecondary: 0x171412,
    accent: 0xf97316,
    windowColor: 0xff5500,
    lampColor: 0xfb923c,
    alwaysNightBoost: 0.48,
    beacon: 0xff4500,
    floodlight: 0xfdba74,
    wreckTint: 0x27272a,
    platformColor: 0x312e2c,
    smokeColor: 0x1c1917,
    emberColor: 0xff5500,
    smokeStyle: 'ember_heavy',
    flybyColor: 0x44403c
  },
  industrial: {
    family: 'volcanic',
    horizonKind: 'industrial',
    structurePrimary: 0x57534e,
    structureSecondary: 0x78350f,
    skylinePrimary: 0x3f3b37,
    skylineSecondary: 0x292524,
    accent: 0xea580c,
    windowColor: 0xff9f2e,
    lampColor: 0xfde68a,
    alwaysNightBoost: 0.25,
    beacon: 0xf59e0b,
    floodlight: 0xfde68a,
    wreckTint: 0x44403c,
    platformColor: 0x44403c,
    smokeColor: 0x292524,
    emberColor: 0xfb923c,
    smokeStyle: 'ember_heavy',
    flybyColor: 0x57534e
  },
  jungle: {
    family: 'overgrown',
    horizonKind: 'overgrown',
    structurePrimary: 0x15803d,
    structureSecondary: 0x4d331f,
    skylinePrimary: 0x14532d,
    skylineSecondary: 0x0f3d22,
    accent: 0x4ade80,
    windowColor: 0xfef08a,
    lampColor: 0xfef08a,
    alwaysNightBoost: 0.1,
    beacon: 0xa3e635,
    floodlight: 0xfef08a,
    wreckTint: 0x3f4f3c,
    platformColor: 0x444a3d,
    smokeColor: 0x86efac,
    emberColor: 0xa3e635,
    smokeStyle: 'mist',
    flybyColor: 0x4b5563
  },
  swamp: {
    family: 'overgrown',
    horizonKind: 'overgrown',
    structurePrimary: 0x365314,
    structureSecondary: 0x3b2f24,
    skylinePrimary: 0x293d12,
    skylineSecondary: 0x1e2b10,
    accent: 0xa3e635,
    windowColor: 0xa3e635,
    lampColor: 0xd9f99d,
    alwaysNightBoost: 0.22,
    beacon: 0x84cc16,
    floodlight: 0xd9f99d,
    wreckTint: 0x364032,
    platformColor: 0x363d33,
    smokeColor: 0x65a30d,
    emberColor: 0xbef264,
    smokeStyle: 'mist',
    flybyColor: 0x3f4f3c
  },
  spaceport: {
    family: 'monolith',
    horizonKind: 'space',
    subType: 'space',
    structurePrimary: 0x94a3b8,
    structureSecondary: 0x334155,
    skylinePrimary: 0x475569,
    skylineSecondary: 0x1e293b,
    accent: 0x38bdf8,
    windowColor: 0x38bdf8,
    lampColor: 0xe0f2fe,
    alwaysNightBoost: 0.28,
    beacon: 0xef4444,
    floodlight: 0xe0f2fe,
    wreckTint: 0x64748b,
    platformColor: 0x475569,
    smokeColor: 0xdbeafe,
    emberColor: 0x38bdf8,
    smokeStyle: 'steam',
    flybyColor: 0xe2e8f0
  },
  lunar: {
    family: 'monolith',
    horizonKind: 'lunar',
    subType: 'space',
    structurePrimary: 0x9ca3af,
    structureSecondary: 0x4b5563,
    skylinePrimary: 0x6b7280,
    skylineSecondary: 0x374151,
    accent: 0x60a5fa,
    windowColor: 0x60a5fa,
    lampColor: 0xf1f5f9,
    alwaysNightBoost: 0.35,
    beacon: 0x38bdf8,
    floodlight: 0xf1f5f9,
    wreckTint: 0x6b7280,
    platformColor: 0x52525b,
    smokeColor: 0x9ca3af,
    emberColor: 0x60a5fa,
    smokeStyle: 'steam',
    flybyColor: 0xd1d5db
  },
  ruins: {
    family: 'monolith',
    horizonKind: 'ruins',
    subType: 'ruins',
    structurePrimary: 0xa8a29e,
    structureSecondary: 0x78716c,
    skylinePrimary: 0x78716c,
    skylineSecondary: 0x57534e,
    accent: 0xfbbf24,
    windowColor: 0xfbbf24,
    lampColor: 0xfef3c7,
    alwaysNightBoost: 0.14,
    beacon: 0xf97316,
    floodlight: 0xfef3c7,
    wreckTint: 0x57534e,
    platformColor: 0x78716c,
    smokeColor: 0x57534e,
    emberColor: 0xf59e0b,
    smokeStyle: 'smoke',
    flybyColor: 0x78716c
  },
  citadel_omega: {
    family: 'monolith',
    horizonKind: 'citadel',
    subType: 'citadel',
    structurePrimary: 0x18181b,
    structureSecondary: 0x3f3f46,
    skylinePrimary: 0x202026,
    skylineSecondary: 0x111115,
    accent: 0xef4444,
    windowColor: 0xff2a44,
    lampColor: 0xfca5a5,
    alwaysNightBoost: 0.52,
    beacon: 0xff1e42,
    floodlight: 0xfca5a5,
    wreckTint: 0x27272a,
    platformColor: 0x27272a,
    smokeColor: 0x271519,
    emberColor: 0xef4444,
    smokeStyle: 'ember_heavy',
    flybyColor: 0x27272a
  }
};

function resolveBiomeProfile(biome) {
  const rawId =
    typeof biome === 'string'
      ? biome
      : biome && (biome.id || biome.envType)
        ? String(biome.id || biome.envType)
        : 'highway';
  const key = rawId.toLowerCase();
  if (BIOME_PROFILES[key]) {
    return { id: key, ...BIOME_PROFILES[key] };
  }
  if (key.includes('sunset')) return { id: 'desert', ...BIOME_PROFILES.desert };
  return { id: 'highway', ...BIOME_PROFILES.highway };
}

// ============================================================================
// InstanceCollector: Batches primitive parts into single THREE.InstancedMeshes
// Keeps total draw calls ~14–20 across an entire 660m track!
// ============================================================================
class InstanceCollector {
  constructor() {
    this.buckets = new Map();
    this._mat4 = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3();
  }

  add(geoKey, matKey, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, colorHex = null) {
    const bucketKey = `${geoKey}|${matKey}`;
    let list = this.buckets.get(bucketKey);
    if (!list) {
      list = { geoKey, matKey, matrices: [], colors: [], hasColor: false };
      this.buckets.set(bucketKey, list);
    }
    this._pos.set(x, y, z);
    this._euler.set(rx, ry, rz, 'YXZ');
    this._quat.setFromEuler(this._euler);
    this._scale.set(sx, sy, sz);
    this._mat4.compose(this._pos, this._quat, this._scale);
    list.matrices.push(this._mat4.clone());
    if (colorHex !== null) {
      list.hasColor = true;
      list.colors.push(new THREE.Color(colorHex));
    } else {
      list.colors.push(null);
    }
  }

  // Transform a local part relative to a parent anchor (px, py, pz, parentRotY, parentTiltZ)
  addLocal(
    geoKey,
    matKey,
    parentMatrix,
    lx,
    ly,
    lz,
    sx,
    sy,
    sz,
    rx = 0,
    ry = 0,
    rz = 0,
    colorHex = null
  ) {
    const bucketKey = `${geoKey}|${matKey}`;
    let list = this.buckets.get(bucketKey);
    if (!list) {
      list = { geoKey, matKey, matrices: [], colors: [], hasColor: false };
      this.buckets.set(bucketKey, list);
    }
    this._pos.set(lx, ly, lz);
    this._euler.set(rx, ry, rz, 'YXZ');
    this._quat.setFromEuler(this._euler);
    this._scale.set(sx, sy, sz);
    this._mat4.compose(this._pos, this._quat, this._scale);
    const worldMat = parentMatrix.clone().multiply(this._mat4);
    list.matrices.push(worldMat);
    if (colorHex !== null) {
      list.hasColor = true;
      list.colors.push(new THREE.Color(colorHex));
    } else {
      list.colors.push(null);
    }
  }

  buildMeshes(geometries, materials, parentGroup, disposables) {
    const defaultColor = new THREE.Color(0xffffff);
    for (const bucket of this.buckets.values()) {
      const count = bucket.matrices.length;
      if (count === 0) continue;
      const geo = geometries[bucket.geoKey];
      const mat = materials[bucket.matKey];
      if (!geo || !mat) continue;

      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.frustumCulled = false; // Spans the whole bridge; single draw call is cheaper than bounding recompute
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      for (let i = 0; i < count; i++) {
        mesh.setMatrixAt(i, bucket.matrices[i]);
        if (bucket.hasColor) {
          mesh.setColorAt(i, bucket.colors[i] || defaultColor);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (bucket.hasColor && mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }

      parentGroup.add(mesh);
      disposables.instancedMeshes.push(mesh);
    }
  }
}

// ============================================================================
// Helper: Build parent transform matrix for tilted wrecks / compound props
// ============================================================================
function makeTransform(x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  return m;
}

// ============================================================================
// Prop Builders (All purely geometric -> pushed into InstanceCollector)
// ============================================================================

// 1. Burned / Abandoned Armored Car or Military Humvee Wreck on outer shoulder bay
function addRoadsideWreck(collector, emitters, x, z, side, profile, rng) {
  // Cantilevered steel/concrete shoulder platform so the wreck sits solidly outside the rail
  const bayX = side * (PARAPET_OUTER_X + 1.25); // ~6.6
  collector.add('box', 'matte', bayX, -0.32, z, 2.7, 0.45, 5.2, 0, 0, 0, profile.platformColor);
  // Support diagonal strut underneath platform
  collector.add(
    'box',
    'metal',
    side * (PARAPET_OUTER_X + 0.65),
    -1.45,
    z - 1.5,
    0.35,
    2.4,
    0.35,
    0,
    0,
    side * 0.48,
    0x334155
  );
  collector.add(
    'box',
    'metal',
    side * (PARAPET_OUTER_X + 0.65),
    -1.45,
    z + 1.5,
    0.35,
    2.4,
    0.35,
    0,
    0,
    side * 0.48,
    0x334155
  );

  // Wreck orientation: slightly skewed & tilted as if knocked off-lane
  const yaw = (rng() - 0.5) * 0.65 + (side > 0 ? -0.22 : 0.22);
  const roll = side * (0.08 + rng() * 0.14);
  const pitch = (rng() - 0.5) * 0.08;
  const isHumvee = rng() > 0.45;
  const wreckMat = makeTransform(x, 0.36, z, pitch, yaw, roll);

  const hullColor = profile.wreckTint;
  const charredColor = 0x18181b;

  // Lower chassis
  collector.addLocal('box', 'metal', wreckMat, 0, 0.25, 0, 1.55, 0.55, 3.35, 0, 0, 0, hullColor);
  // Sloped hood (charred)
  collector.addLocal('box', 'matte', wreckMat, 0, 0.58, -0.95, 1.38, 0.28, 1.15, 0.12, 0, 0, charredColor);
  // Armored cabin
  collector.addLocal(
    'box',
    'metal',
    wreckMat,
    0,
    0.85,
    isHumvee ? 0.3 : 0.1,
    1.42,
    0.66,
    isHumvee ? 1.65 : 1.3,
    0,
    0,
    0,
    hullColor
  );
  // Darkened shattered windshield band
  collector.addLocal('box', 'matte', wreckMat, 0, 0.88, -0.45, 1.3, 0.36, 0.22, -0.2, 0, 0, 0x090d16);

  // Roof turret / cargo rack
  if (isHumvee) {
    collector.addLocal('cyl', 'metal', wreckMat, 0, 1.32, 0.35, 0.42, 0.25, 0.42, 0, 0, 0, 0x27272a);
    collector.addLocal('cyl', 'metal', wreckMat, 0, 1.4, -0.25, 0.06, 1.1, 0.06, Math.PI * 0.45, 0, 0, 0x18181b);
  } else {
    collector.addLocal('box', 'metal', wreckMat, 0, 1.24, 0.2, 1.1, 0.14, 1.0, 0, 0, 0, 0x27272a);
  }

  // 4 tires
  const wheelCoords = [
    [-0.82, 0.04, -1.05],
    [0.82, 0.04, -1.05],
    [-0.82, 0.04, 1.05],
    [0.82, 0.04, 1.05]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    collector.addLocal('cyl', 'matte', wreckMat, wx, wy, wz, 0.34, 0.26, 0.34, 0, 0, Math.PI * 0.5, 0x111827);
  }

  // Glowing ember core under busted hood + smoke emitter
  if (rng() > 0.22) {
    collector.addLocal('box', 'glow', wreckMat, 0, 0.62, -1.15, 0.72, 0.2, 0.5, 0, 0, 0, profile.emberColor);
    emitters.push({
      x: x + side * 0.1,
      y: 1.05,
      z: z - 0.8,
      type: 'wreck',
      intensity: 1.0
    });
  }
}

// 2. Tall Floodlight Tower along outer parapet
function addFloodlightTower(collector, beacons, x, z, side, profile) {
  // Base pedestal
  collector.add('box', 'metal', x, 0.45, z, 0.65, 0.9, 0.65, 0, 0, 0, 0x334155);
  // Main vertical pole
  collector.add('cyl', 'metal', x, 4.3, z, 0.13, 7.6, 0.17, 0, 0, 0, 0x64748b);
  // Angled arm leaning slightly toward road (safe high clearance Y=8.2)
  collector.add(
    'box',
    'metal',
    x - side * 0.65,
    8.15,
    z,
    1.5,
    0.16,
    0.22,
    0,
    0,
    side * 0.18,
    0x475569
  );
  // Floodlight housing
  collector.add('box', 'metal', x - side * 1.25, 8.28, z, 0.55, 0.26, 1.35, 0, 0, side * 0.35, 0x1e293b);
  // Bright floodlight emitter face
  collector.add(
    'box',
    'glow',
    x - side * 1.22,
    8.16,
    z,
    0.45,
    0.1,
    1.22,
    0,
    0,
    side * 0.35,
    profile.floodlight
  );
  // Aviation / warning top beacon
  beacons.push({
    x,
    y: 8.45,
    z,
    phase: Math.abs(z) * 0.17,
    freq: 2.8,
    scale: 0.24,
    color: profile.beacon
  });
}

// 3. Glowing Warning Beacon & Chevron Sign on bridge edge
function addChevronAndBeacon(collector, beacons, x, z, side, profile, rng) {
  // Stanchion post
  collector.add('cyl', 'metal', x, 1.05, z, 0.08, 2.1, 0.08, 0, 0, 0, 0x475569);
  // Sign board angled slightly toward approaching player
  const yaw = side * -0.25;
  const signMat = makeTransform(x, 1.75, z, 0, yaw, 0);
  collector.addLocal('box', 'matte', signMat, 0, 0, 0, 0.95, 0.72, 0.09, 0, 0, 0, 0x111827);
  // High-contrast glowing chevron stripes
  collector.addLocal('box', 'glow', signMat, -0.18, 0, 0.06, 0.22, 0.52, 0.03, 0, 0, 0.28, profile.accent);
  collector.addLocal('box', 'glow', signMat, 0.18, 0, 0.06, 0.22, 0.52, 0.03, 0, 0, 0.28, profile.accent);

  if (rng() > 0.35) {
    beacons.push({
      x,
      y: 2.28,
      z,
      phase: Math.abs(z) * 0.23 + side,
      freq: 4.2,
      scale: 0.2,
      color: profile.beacon
    });
  }
}

// ============================================================================
// Biome-Specific Flanking Silhouettes (|x| = 9.0 .. 18.5)
// ============================================================================

// Family A: highway / harbor — Shipping cranes, harbor buoys, steel bridge arches, lighthouses
function addMaritimeSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 4;
  const x = side * (10.5 + rng() * 6.5);

  if (kind === 0) {
    // Giant Port Shipping Crane
    const h = 17 + rng() * 7;
    const craneCol = profile.structureSecondary;
    // Twin legs
    collector.add('box', 'metal', x - 1.2, h * 0.5 - 4, z - 1.6, 0.75, h, 0.75, 0, 0, 0, craneCol);
    collector.add('box', 'metal', x - 1.2, h * 0.5 - 4, z + 1.6, 0.75, h, 0.75, 0, 0, 0, craneCol);
    collector.add('box', 'metal', x + 1.2, h * 0.5 - 4, z - 1.6, 0.75, h, 0.75, 0, 0, 0, craneCol);
    collector.add('box', 'metal', x + 1.2, h * 0.5 - 4, z + 1.6, 0.75, h, 0.75, 0, 0, 0, craneCol);
    // Crossbeam cabin
    collector.add('box', 'metal', x, h * 0.65 - 4, z, 3.2, 1.4, 4.0, 0, 0, 0, profile.structurePrimary);
    // Long cantilevered boom reaching partly toward bridge (high Y)
    collector.add(
      'box',
      'metal',
      x - side * 3.8,
      h - 4.2,
      z,
      11.5,
      1.1,
      1.2,
      0,
      0,
      side * 0.14,
      craneCol
    );
    // Operator cab glow
    collector.add('box', 'glow', x - side * 1.4, h * 0.65 - 3.9, z, 0.9, 0.55, 1.2, 0, 0, 0, profile.floodlight);
    beacons.push({ x, y: h - 2.6, z, phase: z * 0.1, freq: 2.2, scale: 0.35, color: profile.beacon });
  } else if (kind === 1) {
    // Blinking Lighthouse on sea rock / pier
    const lhX = side * (12.0 + rng() * 5.5);
    const h = 15 + rng() * 5;
    collector.add('cyl', 'matte', lhX, -4.5, z, 3.8, 3.5, 3.8, 0, 0, 0, 0x334155);
    // Red & white striped lighthouse shaft
    collector.add('cyl', 'matte', lhX, h * 0.25 - 3, z, 1.9, h * 0.35, 2.2, 0, 0, 0, 0xf8fafc);
    collector.add('cyl', 'matte', lhX, h * 0.55 - 3, z, 1.6, h * 0.32, 1.9, 0, 0, 0, 0xdc2626);
    collector.add('cyl', 'matte', lhX, h * 0.82 - 3, z, 1.35, h * 0.26, 1.6, 0, 0, 0, 0xf8fafc);
    // Lantern room + beacon
    collector.add('cyl', 'glow', lhX, h - 2.1, z, 1.25, 1.5, 1.25, 0, 0, 0, profile.floodlight);
    collector.add('cone', 'metal', lhX, h - 0.7, z, 1.55, 1.4, 1.55, 0, 0, 0, 0xb91c1c);
    beacons.push({ x: lhX, y: h - 2.0, z, phase: z * 0.2, freq: 1.8, scale: 0.65, color: profile.floodlight });
  } else if (kind === 2) {
    // Flanking Steel Bridge Arch Pylon & Suspension Cables (stays cleanly outside road)
    const archX = side * 8.4;
    const h = 16 + rng() * 4;
    collector.add('box', 'metal', archX, h * 0.5 - 3, z, 1.25, h, 1.4, 0, 0, -side * 0.08, profile.structurePrimary);
    collector.add('box', 'metal', archX - side * 1.1, h - 3.2, z, 2.6, 0.9, 1.2, 0, 0, 0, profile.structurePrimary);
    // Diagonal stay cables
    collector.add('cyl', 'metal', archX, h * 0.45 - 2, z - 4.5, 0.09, h * 0.85, 0.09, 0.48, 0, 0, 0x94a3b8);
    collector.add('cyl', 'metal', archX, h * 0.45 - 2, z + 4.5, 0.09, h * 0.85, 0.09, -0.48, 0, 0, 0x94a3b8);
    beacons.push({ x: archX - side * 0.7, y: h - 2.4, z, phase: z * 0.13, freq: 2.6, scale: 0.3, color: profile.beacon });
  } else {
    // Harbor Channel Buoy / Navigation Tower in water
    const buoyX = side * (9.5 + rng() * 5.0);
    collector.add('cyl', 'metal', buoyX, -3.5, z, 1.6, 2.4, 1.6, 0, 0, 0, side > 0 ? 0xdc2626 : 0x16a34a);
    collector.add('cone', 'metal', buoyX, -1.1, z, 1.2, 2.6, 1.2, 0, 0, 0, profile.structurePrimary);
    beacons.push({
      x: buoyX,
      y: 0.45,
      z,
      phase: z * 0.31,
      freq: 3.0,
      scale: 0.32,
      color: side > 0 ? 0xef4444 : 0x22c55e
    });
  }
}

// Family B: city / neon_tokyo / cyber — Ruined skyscraper frames, holographic billboards, vertical light pylons
function addUrbanSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 3;
  const x = side * (10.2 + rng() * 7.2);

  if (kind === 0) {
    // Ruined Skyscraper Frame with glowing window strips
    const w = 4.6 + rng() * 3.4;
    const d = 4.6 + rng() * 3.8;
    const h = 20 + rng() * 18;
    const baseY = h * 0.5 - 6;
    collector.add('box', 'matte', x, baseY, z, w, h, d, 0, 0, 0, profile.structurePrimary);
    // Broken stepped crown / exposed steel columns
    collector.add('box', 'metal', x - w * 0.25, h - 4.5, z - d * 0.2, 0.45, 4.5, 0.45, 0, 0, 0, 0x475569);
    collector.add('box', 'metal', x + w * 0.22, h - 5.2, z + d * 0.2, 0.45, 3.2, 0.45, 0, 0, 0, 0x475569);

    // Glowing horizontal window strips facing the bridge
    const faceX = x - side * (w * 0.5 + 0.08);
    const floors = 4 + Math.floor(rng() * 4);
    for (let f = 0; f < floors; f++) {
      const fy = 2 + f * 3.8 + rng() * 0.8;
      if (fy > h - 7) break;
      const winCol = f % 2 === 0 ? profile.accent : profile.accentAlt || profile.floodlight;
      collector.add('box', 'glow', faceX, fy, z, 0.14, 0.55, d * 0.72, 0, 0, 0, winCol);
    }

    if (profile.id === 'city' && rng() > 0.45) {
      emitters.push({ x: x - side * 1.0, y: h - 6.0, z, type: 'stack', intensity: 1.15 });
    }
    beacons.push({ x, y: h - 2.1, z, phase: z * 0.12, freq: 2.0, scale: 0.34, color: profile.beacon });
  } else if (kind === 1) {
    // Glowing Neon Holographic Billboard mounted on outer truss
    const bx = side * (8.6 + rng() * 2.8);
    const h = 9 + rng() * 5;
    collector.add('box', 'metal', bx, h * 0.5 - 3, z, 0.45, h, 0.45, 0, 0, 0, 0x334155);
    const boardY = h - 1.5;
    const isVertical = rng() > 0.45;
    const bw = isVertical ? 2.6 : 5.2;
    const bh = isVertical ? 6.4 : 3.1;
    // Frame
    collector.add('box', 'metal', bx, boardY, z, 0.32, bh + 0.35, bw + 0.35, 0, 0, 0, 0x0f172a);
    // Glowing neon holographic face
    const neonCol = rng() > 0.5 ? profile.accent : profile.accentAlt || profile.accent;
    collector.add('box', 'glow', bx - side * 0.2, boardY, z, 0.12, bh, bw, 0, 0, 0, neonCol);
    // Accent inner stripe
    collector.add(
      'box',
      'glow',
      bx - side * 0.28,
      boardY + bh * 0.22,
      z,
      0.08,
      0.38,
      bw * 0.82,
      0,
      0,
      0,
      0xffffff
    );
  } else {
    // Vertical Light Pylon / Cyber Data Spire
    const px = side * (9.2 + rng() * 4.5);
    const h = 16 + rng() * 10;
    collector.add('box', 'metal', px, h * 0.5 - 4, z, 1.35, h, 1.35, 0, 0, 0, profile.structureSecondary);
    collector.add('box', 'glow', px - side * 0.72, h * 0.5 - 3.5, z, 0.16, h * 0.85, 0.42, 0, 0, 0, profile.accent);
    collector.add('cyl', 'metal', px, h - 1.5, z, 0.12, 5.0, 0.12, 0, 0, 0, 0x64748b);
    beacons.push({ x: px, y: h + 1.1, z, phase: z * 0.21, freq: 3.5, scale: 0.32, color: profile.beacon });
  }
}

// Family C: desert / canyon_red — Sandstone mesas, rusted radar towers, burnt convoy wrecks
function addAridSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 3;
  const x = side * (11.0 + rng() * 6.5);

  if (kind === 0) {
    // Jagged Sandstone Mesa (stepped stratified plateau)
    const w = 6.5 + rng() * 4.5;
    const d = 6.5 + rng() * 5.0;
    const h = 11 + rng() * 10;
    collector.add('box', 'matte', x, h * 0.35 - 5, z, w, h * 0.7, d, 0, rng() * 0.4, 0, profile.structureSecondary);
    collector.add(
      'box',
      'matte',
      x + side * 0.6,
      h * 0.8 - 5,
      z,
      w * 0.72,
      h * 0.45,
      d * 0.75,
      0,
      rng() * 0.5,
      0,
      profile.structurePrimary
    );
    collector.add(
      'cone',
      'matte',
      x - side * 0.5,
      h - 3.2,
      z + 0.5,
      w * 0.4,
      h * 0.35,
      w * 0.4,
      0,
      0,
      0,
      profile.structurePrimary
    );
  } else if (kind === 1) {
    // Rusted Radar Tower
    const rx = side * (9.5 + rng() * 4.0);
    const h = 13 + rng() * 5;
    collector.add('cone', 'metal', rx, h * 0.5 - 3, z, 2.2, h, 2.2, 0, 0, 0, 0x7c2d12);
    // Dish mount + angled parabolic dish
    const dishMat = makeTransform(rx, h - 2.6, z, 0.45, side * -0.8, 0);
    collector.addLocal('cyl', 'metal', dishMat, 0, 0, 0, 2.2, 0.35, 2.2, 0, 0, 0, 0x9a3412);
    collector.addLocal('cyl', 'metal', dishMat, 0, 0.75, 0, 0.12, 1.5, 0.12, 0, 0, 0, 0x44403c);
    beacons.push({ x: rx, y: h - 0.8, z, phase: z * 0.19, freq: 2.4, scale: 0.32, color: profile.beacon });
  } else {
    // Burnt Armored Convoy Wreck on outer desert ledge
    const cx = side * (9.8 + rng() * 3.5);
    const yaw = (rng() - 0.5) * 0.9;
    const convoyMat = makeTransform(cx, -0.8, z, 0.1, yaw, side * 0.22);
    collector.addLocal('box', 'matte', convoyMat, 0, 0.6, 0, 2.6, 1.4, 6.2, 0, 0, 0, profile.wreckTint);
    collector.addLocal('box', 'metal', convoyMat, 0, 1.65, -1.7, 2.3, 1.1, 2.0, 0, 0, 0, 0x292524);
    collector.addLocal('box', 'glow', convoyMat, 0, 1.35, -2.5, 1.2, 0.35, 0.8, 0, 0, 0, profile.emberColor);
    emitters.push({ x: cx, y: 1.2, z: z - 1.2, type: 'wreck', intensity: 1.25 });
  }
}

// Family D: winter / glacier / alpine — Jagged blue ice spires, snow-covered pines, frozen comms towers
function addFrozenSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 3;
  const x = side * (10.0 + rng() * 7.0);

  if (kind === 0) {
    // Jagged Blue Ice Spire Cluster
    const h = 13 + rng() * 11;
    collector.add(
      'cone',
      'ice',
      x,
      h * 0.5 - 4,
      z,
      2.6 + rng() * 1.4,
      h,
      2.6 + rng() * 1.4,
      (rng() - 0.5) * 0.22,
      rng() * Math.PI,
      side * (0.08 + rng() * 0.16),
      profile.structurePrimary
    );
    collector.add(
      'cone',
      'ice',
      x + side * 1.9,
      h * 0.35 - 4,
      z + 1.6,
      1.8,
      h * 0.65,
      1.8,
      0.14,
      0.6,
      side * 0.2,
      0xbae6fd
    );
  } else if (kind === 1) {
    // Snow-Covered Pine Cluster
    const px = side * (9.2 + rng() * 5.5);
    const scale = 0.9 + rng() * 0.6;
    collector.add('cyl', 'matte', px, 0.5, z, 0.42 * scale, 5.5 * scale, 0.42 * scale, 0, 0, 0, 0x452c1e);
    // 3 tiered evergreen cones with snow caps
    for (let t = 0; t < 3; t++) {
      const ty = (2.6 + t * 2.5) * scale;
      const rad = (2.8 - t * 0.65) * scale;
      collector.add('cone', 'matte', px, ty, z, rad, 3.2 * scale, rad, 0, 0, 0, profile.structureSecondary);
      collector.add(
        'cone',
        'matte',
        px,
        ty + 0.55 * scale,
        z,
        rad * 0.78,
        1.9 * scale,
        rad * 0.78,
        0,
        0,
        0,
        profile.snowColor || 0xf8fafc
      );
    }
  } else {
    // Frozen Comms Tower
    const tx = side * (9.5 + rng() * 4.5);
    const h = 15 + rng() * 6;
    collector.add('cone', 'metal', tx, h * 0.5 - 3, z, 1.8, h, 1.8, 0, 0, 0, 0x94a3b8);
    collector.add('box', 'ice', tx, h * 0.6 - 3, z, 2.8, 0.45, 2.8, 0, 0, 0, 0xe0f2fe);
    collector.add('cyl', 'metal', tx, h - 1.5, z, 0.12, 4.0, 0.12, 0, 0, 0, 0xcbd5e1);
    beacons.push({ x: tx, y: h + 0.6, z, phase: z * 0.16, freq: 2.5, scale: 0.34, color: profile.beacon });
  }
}

// Family E: volcano / industrial — Magma vents/smokestacks, steel factory pipes, rising ember plumes
function addVolcanicSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 3;
  const x = side * (10.0 + rng() * 6.5);

  if (kind === 0) {
    // Glowing Magma Vent or Tall Industrial Smokestack
    const h = 15 + rng() * 9;
    const isVolcano = profile.id === 'volcano';
    if (isVolcano) {
      collector.add('cone', 'matte', x, h * 0.5 - 5, z, 4.6, h, 4.6, 0, 0, 0, profile.structurePrimary);
      collector.add('cyl', 'glow', x, h - 5.2, z, 1.8, 0.9, 1.8, 0, 0, 0, profile.accent);
    } else {
      collector.add('cyl', 'metal', x, h * 0.5 - 4, z, 1.6, h, 2.2, 0, 0, 0, profile.structurePrimary);
      collector.add('cyl', 'glow', x, h - 4.4, z, 1.68, 0.8, 1.68, 0, 0, 0, profile.accent);
    }
    emitters.push({ x, y: h - 4.0, z, type: 'volcano', intensity: 1.4 });
    beacons.push({ x, y: h - 3.6, z, phase: z * 0.14, freq: 2.0, scale: 0.38, color: profile.beacon });
  } else if (kind === 1) {
    // Elevated Steel Factory Pipe Assembly
    const px = side * (8.8 + rng() * 3.5);
    collector.add('cyl', 'metal', px, 2.5, z - 2.6, 0.45, 9.5, 0.45, 0, 0, 0, 0x44403c);
    collector.add('cyl', 'metal', px, 2.5, z + 2.6, 0.45, 9.5, 0.45, 0, 0, 0, 0x44403c);
    // Horizontal main steam/slag pipe
    collector.add('cyl', 'metal', px, 6.2, z, 0.95, 11.5, 0.95, Math.PI * 0.5, 0, 0, profile.structureSecondary);
    // Glowing pressure joint
    collector.add('cyl', 'glow', px, 6.2, z, 1.08, 0.7, 1.08, Math.PI * 0.5, 0, 0, profile.accent);
    emitters.push({ x: px, y: 7.2, z, type: 'stack', intensity: 1.0 });
  } else {
    // Furnace Tower / Lava Spire
    const fx = side * (11.5 + rng() * 5.0);
    const h = 13 + rng() * 7;
    collector.add('box', 'metal', fx, h * 0.5 - 4, z, 3.8, h, 3.8, 0, 0.3, 0, profile.structurePrimary);
    collector.add('box', 'glow', fx - side * 1.95, h * 0.45 - 3, z, 0.18, h * 0.55, 1.4, 0, 0.3, 0, profile.accent);
    emitters.push({ x: fx, y: h - 3.5, z, type: 'volcano', intensity: 1.2 });
  }
}

// Family F: jungle / swamp — Towering twisted trees/vines, glowing toxic storage tanks, mist vents
function addOvergrownSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const kind = index % 3;
  const x = side * (9.8 + rng() * 6.5);

  if (kind === 0) {
    // Towering Twisted Tree with layered canopy & hanging vines
    const h = 12 + rng() * 7;
    const lean = side * -(0.12 + rng() * 0.14);
    collector.add('cyl', 'matte', x, h * 0.45 - 3, z, 0.75, h, 1.15, 0, 0, lean, profile.structureSecondary);
    // Wide layered foliage crowns
    const topX = x - Math.sin(lean) * h * 0.42;
    const topY = h - 2.6;
    collector.add('icosa', 'matte', topX, topY, z, 4.4, 2.4, 4.4, 0, rng(), 0, profile.structurePrimary);
    collector.add('icosa', 'matte', topX + side * 2.0, topY - 1.2, z + 1.4, 3.0, 1.9, 3.0, 0, 0.5, 0, profile.structurePrimary);
    // Hanging vine strips
    collector.add('box', 'matte', topX - side * 1.8, topY - 3.4, z - 0.8, 0.14, 4.2, 0.14, 0, 0, 0.08, 0x166534);
    collector.add('box', 'matte', topX - side * 1.1, topY - 3.8, z + 1.0, 0.14, 4.8, 0.14, 0, 0, -0.06, 0x166534);
  } else if (kind === 1) {
    // Glowing Toxic Storage Tank
    const tx = side * (9.5 + rng() * 4.5);
    collector.add('cyl', 'metal', tx, 2.8, z, 2.3, 8.2, 2.3, 0, 0, 0, 0x334155);
    // Glowing bio-hazard containment rings
    collector.add('cyl', 'glow', tx, 4.2, z, 2.42, 0.75, 2.42, 0, 0, 0, profile.accent);
    collector.add('cyl', 'glow', tx, 1.8, z, 2.42, 0.55, 2.42, 0, 0, 0, profile.accent);
    beacons.push({ x: tx, y: 7.2, z, phase: z * 0.22, freq: 2.2, scale: 0.34, color: profile.beacon });
  } else {
    // Mist / Toxic Gas Vent
    const vx = side * (8.6 + rng() * 3.2);
    collector.add('cyl', 'metal', vx, 0.8, z, 1.1, 4.2, 1.35, 0, 0, side * 0.15, 0x3f4f3c);
    collector.add('cyl', 'glow', vx, 2.9, z, 0.95, 0.25, 0.95, 0, 0, side * 0.15, profile.accent);
    emitters.push({ x: vx, y: 3.1, z, type: 'mist', intensity: 1.25 });
  }
}

// Family G: spaceport / lunar / ruins / citadel_omega
function addMonolithSilhouette(collector, beacons, emitters, z, side, profile, rng, index) {
  const x = side * (10.0 + rng() * 6.5);
  const sub = profile.subType || 'space';

  if (sub === 'ruins') {
    // Ancient Stone Arches & Broken Fluted Columns
    const h = 11 + rng() * 6;
    collector.add('cyl', 'matte', x, h * 0.5 - 3, z - 2.4, 1.1, h, 1.25, 0, 0, 0, profile.structurePrimary);
    collector.add('cyl', 'matte', x, h * 0.45 - 3, z + 2.4, 1.1, h * 0.9, 1.25, 0, 0, 0, profile.structurePrimary);
    // Stone lintel / arch top
    if (index % 2 === 0) {
      collector.add('box', 'matte', x, h - 2.6, z, 2.2, 1.35, 6.8, 0, 0, 0, profile.structureSecondary);
    }
    // Glowing runic brazier on column
    collector.add('box', 'glow', x, h - 1.6, z - 2.4, 0.9, 0.45, 0.9, 0, 0.4, 0, profile.accent);
    emitters.push({ x, y: h - 1.1, z: z - 2.4, type: 'wreck', intensity: 0.9 });
  } else if (sub === 'citadel') {
    // Crimson Obelisks & Armored Bastions
    const h = 18 + rng() * 10;
    collector.add('cone', 'metal', x, h * 0.5 - 4, z, 2.6, h, 2.6, 0, Math.PI * 0.25, 0, profile.structurePrimary);
    // Crimson energy core slit facing bridge
    collector.add('box', 'glow', x - side * 1.45, h * 0.45 - 3, z, 0.25, h * 0.6, 0.45, 0, 0, 0, profile.accent);
    // Floating dark crown ring
    collector.add('box', 'metal', x, h - 3.0, z, 3.4, 0.55, 3.4, 0, Math.PI * 0.25, 0, profile.structureSecondary);
    beacons.push({ x, y: h - 2.2, z, phase: z * 0.15, freq: 2.6, scale: 0.45, color: profile.beacon });
    if (index % 2 === 0) {
      emitters.push({ x, y: h - 3.5, z, type: 'volcano', intensity: 1.0 });
    }
  } else {
    // spaceport / lunar: Launch gantries & massive radar dishes
    if (index % 2 === 0) {
      // Launch Gantry Tower
      const h = 19 + rng() * 8;
      collector.add('box', 'metal', x, h * 0.5 - 4, z, 2.4, h, 2.4, 0, 0, 0, profile.structureSecondary);
      // Umbilical service arms pointing toward bridge (high Y)
      collector.add('box', 'metal', x - side * 2.8, h * 0.65 - 3, z, 4.8, 0.55, 0.85, 0, 0, 0, profile.structurePrimary);
      collector.add('box', 'metal', x - side * 2.4, h * 0.85 - 3, z, 4.0, 0.45, 0.75, 0, 0, 0, profile.structurePrimary);
      collector.add('box', 'glow', x - side * 1.25, h * 0.5 - 3, z, 0.16, h * 0.75, 0.35, 0, 0, 0, profile.accent);
      beacons.push({ x, y: h - 3.4, z, phase: z * 0.18, freq: 2.8, scale: 0.38, color: profile.beacon });
    } else {
      // Deep-Space Radar Dish
      const rx = side * (11.0 + rng() * 5.0);
      collector.add('cyl', 'metal', rx, 2.0, z, 1.4, 9.0, 1.8, 0, 0, 0, profile.structureSecondary);
      const dishMat = makeTransform(rx, 7.6, z, 0.55, side * -0.7, 0);
      collector.addLocal('cyl', 'metal', dishMat, 0, 0, 0, 3.6, 0.5, 3.6, 0, 0, 0, profile.structurePrimary);
      collector.addLocal('cyl', 'glow', dishMat, 0, 1.4, 0, 0.25, 0.4, 0.25, 0, 0, 0, profile.accent);
      collector.addLocal('cyl', 'metal', dishMat, 0, 0.7, 0, 0.14, 1.4, 0.14, 0, 0, 0, 0x334155);
      beacons.push({ x: rx, y: 9.2, z, phase: z * 0.25, freq: 2.0, scale: 0.35, color: profile.beacon });
    }
  }
}

// ============================================================================
// Ambient Sky Flyby Aircraft Builder (3 Pooled Low-Poly Jets / Gunships)
// ============================================================================
function createFlybyAircraft(type, bodyColor, accentColor, disposables) {
  const group = new THREE.Group();
  const isGunship = type === 'gunship';

  const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const glowEngineMat = new THREE.MeshBasicMaterial({ color: accentColor });
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x22ff66 });
  const contrailMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.38,
    depthWrite: false
  });
  disposables.materials.push(bodyMat, darkMat, glowEngineMat, redLightMat, greenLightMat, contrailMat);

  // Fuselage aligned along +Z (nose at +Z, engines at -Z)
  const fuseGeo = new THREE.BoxGeometry(isGunship ? 1.35 : 0.85, isGunship ? 0.85 : 0.52, isGunship ? 4.8 : 5.4);
  const noseGeo = new THREE.ConeGeometry(isGunship ? 0.75 : 0.48, 2.0, 4);
  const wingGeo = new THREE.BoxGeometry(isGunship ? 6.6 : 5.8, 0.14, isGunship ? 1.8 : 2.2);
  const tailGeo = new THREE.BoxGeometry(0.14, 1.15, 1.25);
  const canopyGeo = new THREE.BoxGeometry(0.62, 0.36, 1.45);
  const nozzleGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.65, 6);
  const lightGeo = new THREE.SphereGeometry(0.18, 6, 6);
  const trailGeo = new THREE.BoxGeometry(0.16, 0.08, 16.0);
  disposables.geometries.push(fuseGeo, noseGeo, wingGeo, tailGeo, canopyGeo, nozzleGeo, lightGeo, trailGeo);

  const fuselage = new THREE.Mesh(fuseGeo, bodyMat);
  group.add(fuselage);

  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.rotation.x = Math.PI * 0.5;
  nose.rotation.y = Math.PI * 0.25;
  nose.position.set(0, 0, isGunship ? 3.3 : 3.6);
  group.add(nose);

  const wings = new THREE.Mesh(wingGeo, bodyMat);
  wings.position.set(0, -0.05, -0.35);
  group.add(wings);

  const canopy = new THREE.Mesh(canopyGeo, darkMat);
  canopy.position.set(0, 0.36, 1.15);
  group.add(canopy);

  // Twin vertical stabilizers
  const tailL = new THREE.Mesh(tailGeo, bodyMat);
  tailL.position.set(-0.65, 0.55, -2.1);
  tailL.rotation.z = 0.22;
  group.add(tailL);

  const tailR = new THREE.Mesh(tailGeo, bodyMat);
  tailR.position.set(0.65, 0.55, -2.1);
  tailR.rotation.z = -0.22;
  group.add(tailR);

  // Twin glowing afterburners
  const nozL = new THREE.Mesh(nozzleGeo, glowEngineMat);
  nozL.rotation.x = Math.PI * 0.5;
  nozL.position.set(-0.34, -0.02, -2.75);
  group.add(nozL);

  const nozR = new THREE.Mesh(nozzleGeo, glowEngineMat);
  nozR.rotation.x = Math.PI * 0.5;
  nozR.position.set(0.34, -0.02, -2.75);
  group.add(nozR);

  // Blinking port (red) & starboard (green) wingtip navigation lights
  const wingSpanHalf = isGunship ? 3.35 : 2.95;
  const portLight = new THREE.Mesh(lightGeo, redLightMat);
  portLight.position.set(-wingSpanHalf, 0.02, -0.55);
  group.add(portLight);

  const starboardLight = new THREE.Mesh(lightGeo, greenLightMat);
  starboardLight.position.set(wingSpanHalf, 0.02, -0.55);
  group.add(starboardLight);

  // White contrail ribbons streaming behind wingtips
  const trailL = new THREE.Mesh(trailGeo, contrailMat);
  trailL.position.set(-wingSpanHalf * 0.92, 0, -9.2);
  group.add(trailL);

  const trailR = new THREE.Mesh(trailGeo, contrailMat);
  trailR.position.set(wingSpanHalf * 0.92, 0, -9.2);
  group.add(trailR);

  group.scale.setScalar(isGunship ? 1.18 : 1.05);
  group.visible = false;

  return {
    group,
    portLight,
    starboardLight,
    trailL,
    trailR,
    active: false,
    cooldown: 0,
    startX: 0,
    endX: 0,
    startZ: 0,
    endZ: 0,
    y: 22,
    duration: 3.0,
    elapsed: 0,
    blinkOffset: Math.random() * 6.28
  };
}

// ============================================================================
// Horizon Instancing Layer (Layer 3/8):
// Dense 3-echelon environment from z=+20 to z=-260 along both sides of the bridge
// in strictly 5 InstancedMeshes (~230–310 instances total) for 60 FPS mobile:
//   1. horizonBoxMesh    — buildings, rooftops, bridge trusses, mesas, ruins
//   2. horizonCylMesh    — roadside lamp posts, antennas, pipes, rigs, trunks
//   3. horizonConeMesh   — mountain peaks, volcanoes, ice spires, pines, spires
//   4. horizonWindowMesh — dedicated emissive window strips (dynamic night boost)
//   5. horizonLampMesh   — roadside warm/biome lamp globes + skyline beacons
// Seamless O(1) wrap-around scrolling along -Z as camera advances.
// ============================================================================
const HORIZON_Z_NEAR = 20;
const HORIZON_Z_FAR = -260;
const HORIZON_SPAN = HORIZON_Z_NEAR - HORIZON_Z_FAR; // 280m

class HorizonBatcher {
  constructor() {
    this.buckets = {
      box: [],
      cyl: [],
      cone: [],
      window: [],
      lamp: []
    };
    this._mat4 = new THREE.Matrix4();
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3();
  }

  add(kind, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, colorHex = 0xffffff) {
    const list = this.buckets[kind];
    if (!list) return;
    this._pos.set(x, y, z);
    this._euler.set(rx, ry, rz, 'YXZ');
    this._quat.setFromEuler(this._euler);
    this._scale.set(sx, sy, sz);
    this._mat4.compose(this._pos, this._quat, this._scale);
    list.push({
      matrix: this._mat4.clone(),
      z,
      colorHex
    });
  }

  build(profile, rootGroup, disposables) {
    const isFrozen = profile.horizonKind === 'frozen';
    const geos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
      cone: new THREE.ConeGeometry(0.5, 1, 6),
      window: new THREE.BoxGeometry(1, 1, 1),
      lamp: new THREE.BoxGeometry(1, 1, 1)
    };
    Object.values(geos).forEach((g) => disposables.geometries.push(g));

    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(profile.windowColor || profile.accent || 0xffb84d),
      emissiveIntensity: 0.9,
      roughness: 0.22,
      metalness: 0.08
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(profile.lampColor || profile.floodlight || 0xfde68a),
      emissiveIntensity: 1.15,
      roughness: 0.18,
      metalness: 0.05
    });
    const mats = {
      box: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: isFrozen ? 0.32 : 0.72,
        metalness: isFrozen ? 0.12 : 0.24
      }),
      cyl: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.46,
        metalness: 0.52
      }),
      cone: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: isFrozen ? 0.24 : 0.82,
        metalness: isFrozen ? 0.18 : 0.08
      }),
      window: windowMat,
      lamp: lampMat
    };
    Object.values(mats).forEach((m) => disposables.materials.push(m));

    const layers = [];
    const tmpColor = new THREE.Color();

    for (const kind of ['box', 'cyl', 'cone', 'window', 'lamp']) {
      const items = this.buckets[kind];
      if (!items || items.length === 0) continue;

      const mesh = new THREE.InstancedMesh(geos[kind], mats[kind], items.length);
      mesh.name = `Horizon_${kind}`;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      const zCoords = new Float32Array(items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        mesh.setMatrixAt(i, it.matrix);
        tmpColor.setHex(it.colorHex);
        mesh.setColorAt(i, tmpColor);
        zCoords[i] = it.z;
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

      rootGroup.add(mesh);
      disposables.instancedMeshes.push(mesh);
      layers.push({ kind, mesh, zCoords, count: items.length });
    }

    return {
      layers,
      windowMat,
      lampMat,
      totalInstances: layers.reduce((acc, l) => acc + l.count, 0),
      drawCalls: layers.length
    };
  }
}

const SAFE_EDGE_X = BRIDGE_HALF_WIDTH + 0.55; // 5.35 — strict clearance outside playable road & gates

function buildHorizonInstancedLayers(profile, rng, rootGroup, disposables) {
  const b = new HorizonBatcher();
  const kind = profile.horizonKind || profile.family || 'urban';
  const primary = profile.structurePrimary || 0x475569;
  const secondary = profile.structureSecondary || 0x334155;
  const sky1 = profile.skylinePrimary || primary;
  const sky2 = profile.skylineSecondary || secondary;
  const winCol = profile.windowColor || profile.accent || 0xffb84d;
  const winAlt = profile.accentAlt || profile.floodlight || winCol;
  const lampCol = profile.lampColor || profile.floodlight || 0xfde68a;
  const snowCol = profile.snowColor || 0xf1f5f9;
  const beaconCol = profile.beacon || lampCol;

  // --------------------------------------------------------------------------
  // ECHELON 1: Heavy Bridge Pylons with Stay Cables, Upper Semi-Arches/Portals,
  // Steel Trusses, Lamps & Red/White Beacons
  // |x| = 5.45..6.1m (inner edge strictly >= 5.35m), step 17.5m (~18m, 16 pairs)
  // Rhythmically streaks along the left & right edges of the 9:16 portrait frame!
  // --------------------------------------------------------------------------
  const pylonCountPerSide = 16;
  const pylonStep = HORIZON_SPAN / pylonCountPerSide; // 17.5m (~18m)
  const poleColor = kind === 'arid' || kind === 'ruins' ? 0x574c42 : 0x475569;
  const pylonColor =
    kind === 'maritime' || kind === 'harbor'
      ? 0x64748b
      : kind === 'arid' || kind === 'ruins'
        ? primary
        : secondary;
  const trussColor =
    kind === 'maritime' || kind === 'harbor'
      ? 0x94a3b8
      : kind === 'urban'
        ? 0x334155
        : poleColor;

  for (let i = 0; i < pylonCountPerSide; i++) {
    const z = HORIZON_Z_NEAR - i * pylonStep - 3.0;
    const pylonH = i % 2 === 0 ? 13.6 + rng() * 1.4 : 9.6 + rng() * 1.8; // 9.6..15.0m

    for (const side of [-1, 1]) {
      // Main heavy pylon column hugging the outer parapet (|x| = 5.82, width 0.84 -> inner edge 5.40 >= 5.35)
      const pylonX = side * 5.82;
      // Underwater / chasm concrete pier foundation
      b.add('box', side * 5.95, -4.5, z, 1.12, 9.0, 1.75, 0, 0, 0, pylonColor);
      // Main vertical tower shaft
      b.add('box', pylonX, pylonH * 0.5, z, 0.84, pylonH, 1.05, 0, 0, 0, primary);
      // Outer angled truss buttress leg & cross-strut (gives industrial steel silhouette)
      b.add('box', side * 6.52, pylonH * 0.46, z, 0.4, pylonH * 0.94, 0.62, 0, 0, side * 0.08, trussColor);
      b.add('box', side * 6.18, pylonH * 0.68, z, 0.95, 0.34, 0.72, 0, 0, 0, secondary);

      // Diagonal suspension stay cables (ванты) sweeping forward & backward along Z
      const cableH = pylonH * 0.84;
      b.add('cyl', side * 5.72, pylonH * 0.46, z - 3.5, 0.14, cableH, 0.14, 0.52, 0, 0, trussColor);
      b.add('cyl', side * 5.72, pylonH * 0.46, z + 3.5, 0.14, cableH, 0.14, -0.52, 0, 0, trussColor);

      // Upper cantilevered semi-arch / portal rib (Y = 9.4..14.6m — high overhead, zero road/gate collision)
      const archY = pylonH - 0.55;
      const archSpan = i % 2 === 0 ? 2.55 : 1.75;
      const archCenterX = side * (5.72 - archSpan * 0.42);
      b.add('box', archCenterX, archY, z, archSpan, 0.44, 0.68, 0, 0, -side * 0.24, primary);
      // Glowing overhead portal floodlight tucked under semi-arch
      b.add('lamp', side * (5.55 - archSpan * 0.36), archY - 0.36, z, 0.62, 0.22, 0.54, 0, 0, -side * 0.2, lampCol);

      // Alternating red & crisp white aviation beacons on pylon crown
      const crownBeaconCol = (i + (side > 0 ? 1 : 0)) % 2 === 0 ? beaconCol : 0xffffff;
      b.add('lamp', pylonX, pylonH + 0.38, z, 0.56, 0.56, 0.56, 0, 0, 0, crownBeaconCol);

      // Mid-span slim roadside lamp post between pylons (|x| = 5.62, inner edge 5.40 >= 5.35)
      const lampZ = z - pylonStep * 0.5;
      const poleX = side * 5.62;
      b.add('box', poleX, 0.42, lampZ, 0.44, 0.84, 0.44, 0, 0, 0, secondary);
      b.add('cyl', poleX, 4.3, lampZ, 0.22, 7.8, 0.22, 0, 0, 0, poleColor);
      b.add('box', side * 5.46, 8.2, lampZ, 0.56, 0.16, 0.24, 0, 0, side * 0.16, secondary);
      b.add('lamp', side * 5.38, 7.98, lampZ, 0.48, 0.22, 0.48, 0, 0, side * 0.14, lampCol);
    }
  }

  // --------------------------------------------------------------------------
  // ECHELON 2: Dense In-Frame 9:16 Hero Objects in Water / Alongside Bridge
  // |x| = 6.2..8.6m (strictly inside 9:16 viewport |x| <= 8.8m, inner edge >= 5.35m)
  // Step 11.67m (24 pairs = 48 hero objects along the 280m loop)
  // --------------------------------------------------------------------------
  const midCountPerSide = 24;
  const midStep = HORIZON_SPAN / midCountPerSide; // 11.67m (11–13m)

  for (let i = 0; i < midCountPerSide; i++) {
    for (const side of [-1, 1]) {
      const z = HORIZON_Z_NEAR - i * midStep - rng() * 3.2;
      const isUrbanLike =
        kind === 'urban' ||
        kind === 'industrial' ||
        kind === 'harbor' ||
        kind === 'space' ||
        kind === 'citadel';

      if (kind === 'maritime') {
        // Level 1 (highway / maritime): densely packed cranes, oil/radar rigs,
        // combat patrol boats/barges, coastal cliffs + buoys & red-white lighthouses
        // ALL placed at |x| = 6.3..8.5m so both 9:16 edges are rich with detail!
        const sub = (i + (side > 0 ? 2 : 0)) % 5;

        if (sub === 0) {
          // Large Port Gantry Crane (tall steel trusses leaning slightly toward bridge)
          const x = side * (7.35 + rng() * 1.1); // 7.35..8.45
          const h = 15.5 + rng() * 4.5;
          b.add('box', x, h * 0.5 - 4.5, z - 1.35, 0.85, h, 0.85, 0, 0, -side * 0.04, secondary);
          b.add('box', x, h * 0.5 - 4.5, z + 1.35, 0.85, h, 0.85, 0, 0, -side * 0.04, secondary);
          b.add('box', x, h * 0.64 - 4.5, z, 2.3, 1.5, 3.6, 0, 0, 0, primary);
          // Angled crane jib/boom leaning gently over the water toward the bridge edge (high Y >= 11m)
          b.add('box', x - side * 1.5, h - 4.2, z, 6.2, 0.9, 1.05, 0, 0, side * 0.16, secondary);
          b.add('window', x - side * 1.2, h * 0.64 - 4.4, z, 0.18, 0.72, 1.65, 0, 0, 0, winCol);
          b.add('lamp', x, h - 3.1, z, 0.62, 0.62, 0.62, 0, 0, 0, beaconCol);
        } else if (sub === 1) {
          // Offshore Maritime Radar / Oil Rig with glowing control cabin
          const x = side * (7.25 + rng() * 1.15); // 7.25..8.40
          b.add('cyl', x - 1.05, -2.5, z - 1.1, 0.75, 8.6, 0.75, 0, 0, 0, secondary);
          b.add('cyl', x + 1.05, -2.5, z + 1.1, 0.75, 8.6, 0.75, 0, 0, 0, secondary);
          b.add('box', x, 2.1, z, 3.4, 1.55, 4.2, 0, 0, 0, secondary);
          b.add('cone', x, 7.8, z, 2.1, 9.8, 2.1, 0, Math.PI * 0.25, 0, primary);
          b.add('window', x - side * 1.76, 2.2, z, 0.18, 0.85, 3.0, 0, 0, 0, winCol);
          b.add('lamp', x, 12.9, z, 0.72, 0.72, 0.72, 0, 0, 0, beaconCol);
        } else if (sub === 2) {
          // Combat Patrol Boat / Cargo Barge in water right beside bridge piers
          const x = side * (6.75 + rng() * 1.35); // 6.75..8.10
          const yaw = side * (0.06 + rng() * 0.1);
          b.add('box', x, -3.7, z, 2.1, 1.4, 7.0, 0, yaw, 0, secondary);
          b.add('box', x, -2.45, z + 0.9, 1.65, 1.3, 2.8, 0, yaw, 0, 0xd97706);
          b.add('box', x, -1.8, z - 1.6, 1.65, 2.15, 2.0, 0, yaw, 0, 0xe2e8f0);
          b.add('window', x - side * 0.88, -1.5, z - 1.6, 0.16, 0.62, 1.4, 0, yaw, 0, winCol);
          b.add('lamp', x, -0.35, z - 1.6, 0.48, 0.48, 0.48, 0, 0, 0, side > 0 ? 0xef4444 : 0x22c55e);
        } else if (sub === 3) {
          // Coastal Sea-Cliff Rock Stack + Close Navigation Buoy
          const x = side * (7.55 + rng() * 0.95); // 7.55..8.50
          const rH = 12 + rng() * 7;
          b.add('cone', x, rH * 0.5 - 5.5, z, 4.1, rH, 4.4, 0, rng() * Math.PI, 0, sky1);
          b.add('cone', x - side * 0.85, rH * 0.34 - 5.5, z + 1.6, 2.6, rH * 0.62, 2.8, 0, rng(), 0, sky2);
          const buoyX = side * 6.35; // right in water next to bridge
          b.add('cyl', buoyX, -3.5, z - 2.4, 1.15, 2.5, 1.15, 0, 0, 0, side > 0 ? 0xdc2626 : 0x16a34a);
          b.add('lamp', buoyX, -1.9, z - 2.4, 0.5, 0.5, 0.5, 0, 0, 0, side > 0 ? 0xef4444 : 0x22c55e);
        } else {
          // Red-and-White Striped Lighthouse on sea rock right inside 9:16 edge
          const x = side * (7.3 + rng() * 1.15); // 7.30..8.45
          const lhH = 14.5 + rng() * 4.5;
          b.add('cyl', x, -4.4, z, 3.2, 2.8, 3.2, 0, 0, 0, sky2);
          b.add('cyl', x, lhH * 0.5 - 4.2, z, 2.0, lhH, 2.0, 0, 0, 0, 0xf8fafc);
          b.add('cyl', x, lhH * 0.52 - 4.2, z, 2.12, lhH * 0.24, 2.12, 0, 0, 0, 0xdc2626);
          b.add('cyl', x, lhH * 0.24 - 4.2, z, 2.12, lhH * 0.18, 2.12, 0, 0, 0, 0xdc2626);
          b.add('lamp', x, lhH - 3.6, z, 1.95, 1.45, 1.95, 0, 0, 0, lampCol);
          b.add('cone', x, lhH - 2.15, z, 2.35, 1.75, 2.35, 0, 0, 0, 0xb91c1c);
        }
      } else if (isUrbanLike) {
        // City / neon_tokyo / cyber / industrial / harbor / space / citadel
        // High skyscraper & factory facades right at |x| = 6.2..9.0m (height 18–38m, 3 window tiers)
        const sub = (i + (side > 0 ? 1 : 0)) % 3;

        if (sub === 2 && kind === 'urban') {
          // Close-edge glowing neon billboard & elevated truss right inside 9:16 edge
          const bx = side * (6.5 + rng() * 1.5); // 6.5..8.0
          const h = 12 + rng() * 5;
          b.add('box', bx, h * 0.5 - 4, z, 0.62, h, 0.62, 0, 0, 0, secondary);
          const bh = 4.8 + rng() * 2.4;
          const bw = 4.0 + rng() * 2.0;
          const boardY = h - 2.8;
          b.add('box', bx, boardY, z, 0.38, bh + 0.4, bw + 0.4, 0, 0, 0, 0x0f172a);
          b.add('window', bx - side * 0.25, boardY, z, 0.16, bh, bw, 0, 0, 0, i % 2 === 0 ? winCol : winAlt);
          b.add('lamp', bx - side * 0.33, boardY + bh * 0.28, z, 0.12, 0.38, bw * 0.85, 0, 0, 0, lampCol);
        } else if (sub === 2 && (kind === 'industrial' || kind === 'harbor')) {
          // Close-edge port crane / elevated factory gantry right at |x| = 6.8..8.4m
          const cx = side * (6.85 + rng() * 1.45); // 6.85..8.30
          const h = 15 + rng() * 6;
          b.add('box', cx, h * 0.5 - 4.5, z - 1.4, 0.88, h, 0.88, 0, 0, 0, secondary);
          b.add('box', cx, h * 0.5 - 4.5, z + 1.4, 0.88, h, 0.88, 0, 0, 0, secondary);
          b.add('box', cx, h * 0.62 - 4.5, z, 2.3, 1.7, 3.8, 0, 0, 0, primary);
          b.add('box', cx - side * 1.2, h - 4.5, z, 5.8, 0.88, 1.05, 0, 0, side * 0.14, secondary);
          b.add('window', cx - side * 1.22, h * 0.62 - 4.4, z, 0.18, 0.78, 2.2, 0, 0, 0, winCol);
          b.add('lamp', cx, h - 3.3, z, 0.6, 0.6, 0.6, 0, 0, 0, beaconCol);
        } else {
          // Tall skyscraper / factory / bastion facade hugging |x| = 7.2..9.0m (inner facade >= 5.65m)
          const w = 3.2 + rng() * 1.5; // 3.2..4.7
          const d = 5.0 + rng() * 3.8;
          const h = 18 + rng() * 20; // 18..38m
          const minX = SAFE_EDGE_X + w * 0.5 + 0.3; // inner facade >= 5.65
          const x = side * Math.max(minX, 7.1 + rng() * 1.9); // 7.25..9.0
          const baseY = h * 0.5 - 6;
          const bodyCol = (i + (side > 0 ? 1 : 0)) % 2 === 0 ? primary : secondary;
          b.add('box', x, baseY, z, w, h, d, 0, 0, 0, bodyCol);

          const roofY = h - 6;
          if (kind === 'industrial' || kind === 'harbor') {
            b.add('cyl', x - side * (w * 0.18), roofY + 3.4, z, 1.1, 6.8, 1.1, 0, 0, 0, secondary);
            b.add('lamp', x - side * (w * 0.18), roofY + 7.0, z, 0.58, 0.58, 0.58, 0, 0, 0, beaconCol);
          } else if (kind === 'citadel') {
            b.add('cone', x, roofY + 3.8, z, w * 0.65, 7.6, d * 0.65, 0, Math.PI * 0.25, 0, secondary);
            b.add('lamp', x, roofY + 7.8, z, 0.68, 0.68, 0.68, 0, 0, 0, beaconCol);
          } else if (i % 2 === 0) {
            b.add('box', x, roofY + 1.2, z, w * 0.56, 2.4, d * 0.56, 0, 0, 0, secondary);
            b.add('cyl', x + side * 0.4, roofY + 4.4, z, 0.22, 5.8, 0.22, 0, 0, 0, 0x94a3b8);
            b.add('lamp', x + side * 0.4, roofY + 7.5, z, 0.54, 0.54, 0.54, 0, 0, 0, beaconCol);
          }

          // 3 bright tiers of glowing window strips facing the bridge
          const faceX = x - side * (w * 0.5 + 0.08);
          const wCol1 = i % 3 === 0 ? winAlt : winCol;
          b.add('window', faceX, baseY + h * 0.26, z, 0.16, 1.15, d * 0.78, 0, 0, 0, wCol1);
          b.add('window', faceX, baseY + h * 0.02, z, 0.16, 1.05, d * 0.74, 0, 0, 0, winCol);
          b.add('window', faceX, baseY - h * 0.22, z, 0.16, 0.95, d * 0.68, 0, 0, 0, wCol1);
        }
      } else if (kind === 'frozen') {
        // Winter / glacier / alpine: snow-covered pines, jagged ice spires & outposts at |x| = 6.2..8.6m
        const sub = (i + (side > 0 ? 1 : 0)) % 3;
        if (sub === 0 && profile.id !== 'glacier') {
          const s = 0.85 + rng() * 0.45;
          const coneW = 3.4 * s;
          const x = side * Math.max(SAFE_EDGE_X + coneW * 0.5 + 0.15, 6.8 + rng() * 1.6); // 6.95..8.55, inner >= 5.50
          b.add('cyl', x, 1.2 * s - 3, z, 0.65 * s, 6.0 * s, 0.65 * s, 0, 0, 0, 0x452c1e);
          b.add('cone', x, 5.0 * s - 3, z, coneW, 8.0 * s, coneW, 0, rng(), 0, secondary);
          b.add('cone', x, 8.1 * s - 3, z, 2.4 * s, 5.0 * s, 2.4 * s, 0, rng(), 0, snowCol);
        } else if (sub === 1) {
          const x = side * (7.35 + rng() * 1.25); // 7.35..8.60, inner >= 5.45
          const h = 15 + rng() * 12;
          b.add('cone', x, h * 0.5 - 5, z, 3.8, h, 3.8, 0, rng() * Math.PI, side * 0.1, primary);
          b.add('cone', x - side * 0.55, h * 0.34 - 5, z + 1.4, 2.3, h * 0.58, 2.3, 0, rng(), side * 0.16, snowCol);
        } else {
          const x = side * (7.35 + rng() * 1.2); // 7.35..8.55
          const h = 11 + rng() * 6;
          b.add('box', x, h * 0.5 - 5, z, 3.4, h, 4.8, 0, 0, 0, sky1);
          b.add('window', x - side * 1.76, h * 0.45 - 4, z, 0.18, 1.1, 3.4, 0, 0, 0, winCol);
          b.add('lamp', x, h - 4.4, z, 0.55, 0.55, 0.55, 0, 0, 0, beaconCol);
        }
      } else if (kind === 'arid') {
        // Desert / red canyon: steep cliffs & radar watchtowers at |x| = 6.4..8.6m
        if (i % 3 === 0) {
          const x = side * (6.8 + rng() * 1.5); // 6.8..8.3
          const h = 14 + rng() * 7;
          b.add('cyl', x, h * 0.5 - 5, z, 1.7, h, 1.7, 0, 0, 0, secondary);
          b.add('box', x, h - 5.2, z, 3.2, 1.4, 3.2, 0, 0.3, 0, primary);
          b.add('window', x - side * 1.66, h - 5.2, z, 0.18, 0.65, 2.2, 0, 0, 0, winCol);
          b.add('lamp', x, h - 4.1, z, 0.55, 0.55, 0.55, 0, 0, 0, beaconCol);
        } else {
          const w = 3.6 + rng() * 1.6;
          const x = side * Math.max(SAFE_EDGE_X + w * 0.5 + 0.3, 7.2 + rng() * 1.4); // 7.45..8.6
          const h = 13 + rng() * 11;
          b.add('box', x, h * 0.5 - 6, z, w, h, w * 0.95, 0, rng() * 0.35, 0, primary);
          b.add('cone', x + side * 0.5, h - 4.4, z, w * 0.82, h * 0.52, w * 0.82, 0, rng(), 0, secondary);
        }
      } else if (kind === 'volcanic') {
        // Volcano: steep basalt cliffs & glowing lava spires at |x| = 6.8..8.6m
        const w = 3.6 + rng() * 1.6;
        const x = side * Math.max(SAFE_EDGE_X + w * 0.5 + 0.3, 7.2 + rng() * 1.4); // 7.45..8.6
        const h = 15 + rng() * 13;
        b.add('cone', x, h * 0.5 - 6, z, w, h, w, 0, rng() * Math.PI, 0, primary);
        if (i % 2 === 0) {
          b.add('window', x - side * (w * 0.28), h * 0.35 - 4, z, 0.62, h * 0.48, 1.1, 0, 0, side * 0.2, winCol);
          b.add('lamp', x, h - 6.2, z, 1.0, 0.75, 1.0, 0, 0, 0, beaconCol);
        }
      } else if (kind === 'overgrown') {
        // Jungle / swamp: towering trees & overgrown ruins at |x| = 6.4..8.5m
        if (i % 3 === 0) {
          const x = side * (7.25 + rng() * 1.25); // 7.25..8.50
          const h = 12 + rng() * 7;
          b.add('box', x, h * 0.5 - 5, z, 3.3, h, 4.2, 0, 0.18, 0, 0x4b5548);
          b.add('window', x - side * 1.72, h * 0.4 - 4, z, 0.18, 1.2, 2.8, 0, 0, 0, winCol);
        } else {
          const x = side * (6.7 + rng() * 1.75); // 6.7..8.45
          const h = 13 + rng() * 8;
          b.add('cyl', x, h * 0.45 - 5, z, 1.1, h, 1.1, 0, 0, side * -0.07, secondary);
          b.add('cone', x - side * 0.35, h - 3.5, z, 4.8, 5.2, 4.8, 0, rng(), 0, primary);
        }
      } else if (kind === 'lunar') {
        // Lunar base: habitat modules + crater spires at |x| = 7.0..8.6m
        if (i % 2 === 0) {
          const x = side * (7.3 + rng() * 1.25); // 7.3..8.55
          const h = 10 + rng() * 6;
          b.add('box', x, h * 0.5 - 5, z, 3.4, h, 5.4, 0, 0, 0, primary);
          b.add('window', x - side * 1.76, h * 0.45 - 4, z, 0.18, 0.9, 3.8, 0, 0, 0, winCol);
          b.add('lamp', x, h - 4.4, z, 0.55, 0.55, 0.55, 0, 0, 0, beaconCol);
        } else {
          const x = side * (7.35 + rng() * 1.25); // 7.35..8.60
          const h = 14 + rng() * 9;
          b.add('cone', x, h * 0.5 - 6, z, 4.0, h, 4.0, 0, rng() * Math.PI, 0, secondary);
        }
      } else {
        // Ruins: ancient stone colonnades & aqueduct arches at |x| = 6.4..8.4m
        const x = side * (6.75 + rng() * 1.65); // 6.75..8.40
        const h = 13 + rng() * 7;
        b.add('cyl', x, h * 0.5 - 5, z - 2.0, 1.55, h, 1.55, 0, 0, 0, primary);
        b.add('cyl', x, h * 0.5 - 5, z + 2.0, 1.55, h * 0.92, 1.55, 0, 0, 0, primary);
        b.add('box', x, h - 4.8, z, 2.3, 1.9, 6.2, 0, 0, 0, secondary);
        if (i % 2 === 0) {
          b.add('window', x - side * 1.22, h - 4.8, z, 0.2, 0.9, 1.8, 0, 0, 0, winCol);
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // ECHELON 3: Background Tall Skyline & Peaks framing upper 9:16 perspective
  // |x| = 9.5..14.5m, height 26–48m, step 15.56m (18 pairs)
  // --------------------------------------------------------------------------
  const farCountPerSide = 18;
  const farStep = HORIZON_SPAN / farCountPerSide; // 15.56m

  for (let i = 0; i < farCountPerSide; i++) {
    for (const side of [-1, 1]) {
      const z = HORIZON_Z_NEAR - i * farStep - rng() * 6.5;
      const x = side * (9.5 + rng() * 5.0); // 9.5..14.5m
      const isSkylineUrban =
        kind === 'urban' ||
        kind === 'industrial' ||
        kind === 'harbor' ||
        kind === 'space' ||
        kind === 'citadel' ||
        (kind === 'maritime' && i % 2 === 0);

      if (isSkylineUrban) {
        // Towering background skyscraper / coastal tower / orbital spire
        const w = 5.2 + rng() * 2.4; // 5.2..7.6 (inner edge >= 5.7)
        const d = 6.8 + rng() * 4.4;
        const h = 26 + rng() * 22; // 26..48m
        const baseY = h * 0.5 - 8;
        const col = i % 2 === 0 ? sky1 : sky2;
        b.add('box', x, baseY, z, w, h, d, 0, 0, 0, col);

        // High glowing window bands & rooftop aviation beacon visible in upper 9:16 perspective
        const faceX = x - side * (w * 0.5 + 0.14);
        b.add('window', faceX, baseY + h * 0.28, z, 0.22, 1.8, d * 0.74, 0, 0, 0, i % 3 === 0 ? winAlt : winCol);
        b.add('window', faceX, baseY + h * 0.08, z, 0.22, 1.5, d * 0.68, 0, 0, 0, winCol);
        if (i % 2 === 0) {
          b.add('cyl', x, h - 4.2, z, 0.38, 7.6, 0.38, 0, 0, 0, 0x64748b);
          b.add('lamp', x, h - 0.1, z, 0.95, 0.95, 0.95, 0, 0, 0, beaconCol);
        }
      } else {
        // Towering mountain peaks / coastal cliffs / volcanic calderas / glacier ridges
        const w = 6.8 + rng() * 3.2; // 6.8..10.0
        const peakX = side * Math.max(SAFE_EDGE_X + w * 0.5 + 0.35, Math.abs(x)); // inner edge strictly >= 5.70
        const h = 26 + rng() * 22; // 26..48m
        const col = i % 2 === 0 ? sky1 : sky2;
        b.add('cone', peakX, h * 0.5 - 8, z, w, h, w, 0, rng() * Math.PI, 0, col);
        if (kind === 'frozen') {
          b.add('cone', peakX, h - 12.0, z, w * 0.44, h * 0.36, w * 0.44, 0, rng(), 0, snowCol);
        } else if (kind === 'volcanic' && i % 2 === 0) {
          b.add('window', peakX, h - 9.0, z, 2.2, 1.8, 2.2, 0, 0, 0, winCol);
        }
      }
    }
  }

  return b.build(profile, rootGroup, disposables);
}

// ============================================================================
// Public Factory: createBiomeDecorSystem(scene)
// ============================================================================
export function createBiomeDecorSystem(scene) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'BiomeDecorRoot';
  scene.add(rootGroup);

  let disposables = { geometries: [], materials: [], instancedMeshes: [] };

  // Dense 3-echelon horizon instancing state (5 InstancedMeshes, wraps around cameraZ)
  let horizonState = null;
  let currentProfile = null;
  let currentEnv = null;

  // Dynamic animated pools
  let smokeMesh = null;
  let smokePuffs = [];
  let emberMesh = null;
  let emberPuffs = [];
  let beaconCoreMesh = null;
  let beaconHaloMesh = null;
  let beaconList = [];
  let flybyPool = [];

  // Reusable scratch objects for zero-GC update() loop
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _zeroScale = new THREE.Vector3(0, 0, 0);
  const _zeroQuat = new THREE.Quaternion();

  function computeNightFactor() {
    let factor = 0.08;
    if (currentEnv && (currentEnv.timeOfDay || currentEnv.weather)) {
      const tod = currentEnv.timeOfDay || 'day';
      const weather = currentEnv.weather || 'clear';
      if (tod === 'night' || tod === 'blood_moon') factor = 1.0;
      else if (tod === 'dusk') factor = 0.7;
      else if (tod === 'dawn' || tod === 'golden') factor = 0.38;
      else factor = 0.06;

      if (weather === 'storm') factor += 0.36;
      else if (weather === 'fog' || weather === 'blizzard') factor += 0.24;
      else if (weather === 'rain') factor += 0.16;
    } else if (scene && scene.background && scene.background.isColor) {
      // Auto-detect dusk / night / storm directly from scene sky brightness
      const bg = scene.background;
      const lum = bg.r * 0.299 + bg.g * 0.587 + bg.b * 0.114;
      factor = THREE.MathUtils.clamp((0.46 - lum) / 0.38, 0, 1);
    }

    if (currentProfile && currentProfile.alwaysNightBoost) {
      factor = Math.max(factor, currentProfile.alwaysNightBoost);
    }
    return THREE.MathUtils.clamp(factor, 0, 1.25);
  }

  function applyAtmosphereEmissive() {
    if (!horizonState) return;
    const night = computeNightFactor();
    if (horizonState.windowMat) {
      horizonState.windowMat.emissiveIntensity = 0.38 + night * 1.75;
    }
    if (horizonState.lampMat) {
      horizonState.lampMat.emissiveIntensity = 0.65 + night * 1.85;
    }
  }

  function setEnvironment(env) {
    currentEnv = env || null;
    applyAtmosphereEmissive();
  }

  function clear() {
    while (rootGroup.children.length > 0) {
      rootGroup.remove(rootGroup.children[0]);
    }
    for (const im of disposables.instancedMeshes) {
      if (im && typeof im.dispose === 'function') im.dispose();
    }
    for (const g of disposables.geometries) {
      if (g && typeof g.dispose === 'function') g.dispose();
    }
    for (const m of disposables.materials) {
      if (m && typeof m.dispose === 'function') m.dispose();
    }
    disposables = { geometries: [], materials: [], instancedMeshes: [] };

    horizonState = null;
    currentProfile = null;
    smokeMesh = null;
    smokePuffs = [];
    emberMesh = null;
    emberPuffs = [];
    beaconCoreMesh = null;
    beaconHaloMesh = null;
    beaconList = [];
    flybyPool = [];
  }

  function rebuildForBiome(biome, trackLength = 500, env = null) {
    clear();

    const profile = resolveBiomeProfile(biome);
    currentProfile = profile;
    if (env) currentEnv = env;

    const length = Math.max(80, Number(trackLength) || 500);
    const rng = createRng(hashString(`${profile.id}:${Math.round(length)}`));

    // ------------------------------------------------------------------------
    // 0. Dense 3-Echelon Instanced Horizon (5 InstancedMeshes, z: +20 .. -260)
    // ------------------------------------------------------------------------
    horizonState = buildHorizonInstancedLayers(profile, rng, rootGroup, disposables);
    applyAtmosphereEmissive();

    // Shared primitive geometries for roadside wrecks & signs (disposed on clear())
    const geometries = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
      cone: new THREE.ConeGeometry(0.5, 1, 6),
      icosa: new THREE.IcosahedronGeometry(0.5, 0)
    };
    Object.values(geometries).forEach((g) => disposables.geometries.push(g));

    // Shared materials (vertex/instance colors tint each instance without extra draw calls)
    const materials = {
      matte: new THREE.MeshLambertMaterial({ color: 0xffffff }),
      metal: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.55 }),
      ice: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.15 }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffffff })
    };
    Object.values(materials).forEach((m) => disposables.materials.push(m));

    const collector = new InstanceCollector();
    const emitters = [];
    const beacons = [];

    // ------------------------------------------------------------------------
    // 1. Roadside War & Action Props along shoulder bays (every 20–28m)
    // (Floodlights & flanking silhouettes are now handled by the seamless
    //  3-echelon instanced horizon above, eliminating overlaps & draw calls.)
    // ------------------------------------------------------------------------
    let slotIndex = 0;
    for (let z = -14; z >= -length; z -= 20 + rng() * 8) {
      for (const side of [-1, 1]) {
        const zJitter = z + (rng() - 0.5) * 3.5;
        const roadRoll = (slotIndex + (side > 0 ? 1 : 0)) % 2;
        if (roadRoll === 0) {
          // Armored car / military humvee wreck on outer shoulder bay (|x| ~ 6.2..6.9)
          const wreckX = side * (PARAPET_OUTER_X + 0.85 + rng() * 0.7);
          addRoadsideWreck(collector, emitters, wreckX, zJitter, side, profile, rng);
        } else {
          // Glowing warning beacon + chevron sign (|x| ~ 5.45)
          const signX = side * (PARAPET_OUTER_X + 0.12);
          addChevronAndBeacon(collector, beacons, signX, zJitter, side, profile, rng);
        }
      }
      slotIndex++;
    }

    // Flush all static geometry buckets into minimal InstancedMeshes
    collector.buildMeshes(geometries, materials, rootGroup, disposables);

    // ------------------------------------------------------------------------
    // 2. Pulsing Beacons (2 InstancedMeshes: solid core + additive glow halo)
    // ------------------------------------------------------------------------
    beaconList = beacons.map((b) => ({ ...b, visible: false }));
    if (beaconList.length > 0) {
      const beaconGeo = new THREE.OctahedronGeometry(1, 0);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      disposables.geometries.push(beaconGeo);
      disposables.materials.push(coreMat, haloMat);

      beaconCoreMesh = new THREE.InstancedMesh(beaconGeo, coreMat, beaconList.length);
      beaconHaloMesh = new THREE.InstancedMesh(beaconGeo, haloMat, beaconList.length);
      beaconCoreMesh.frustumCulled = false;
      beaconHaloMesh.frustumCulled = false;

      const tmpColor = new THREE.Color();
      for (let i = 0; i < beaconList.length; i++) {
        const b = beaconList[i];
        tmpColor.setHex(b.color);
        beaconCoreMesh.setColorAt(i, tmpColor);
        beaconHaloMesh.setColorAt(i, tmpColor);

        _pos.set(b.x, b.y, b.z);
        _scale.setScalar(b.scale);
        _mat4.compose(_pos, _zeroQuat, _scale);
        beaconCoreMesh.setMatrixAt(i, _mat4);
        _mat4.compose(_pos, _zeroQuat, _zeroScale);
        beaconHaloMesh.setMatrixAt(i, _mat4);
      }
      beaconCoreMesh.instanceMatrix.needsUpdate = true;
      beaconHaloMesh.instanceMatrix.needsUpdate = true;
      if (beaconCoreMesh.instanceColor) beaconCoreMesh.instanceColor.needsUpdate = true;
      if (beaconHaloMesh.instanceColor) beaconHaloMesh.instanceColor.needsUpdate = true;

      rootGroup.add(beaconCoreMesh, beaconHaloMesh);
      disposables.instancedMeshes.push(beaconCoreMesh, beaconHaloMesh);
    }

    // ------------------------------------------------------------------------
    // 3. Pooled Smoke & Ember Puffs (InstancedMesh + Camera Distance Culling)
    // ------------------------------------------------------------------------
    const puffsPerEmitter = 3;
    const embersPerEmitter = profile.smokeStyle === 'ember_heavy' ? 3 : 2;

    for (const em of emitters) {
      for (let p = 0; p < puffsPerEmitter; p++) {
        smokePuffs.push({
          ox: em.x + (rng() - 0.5) * 0.45,
          oy: em.y,
          oz: em.z + (rng() - 0.5) * 0.45,
          driftX: (rng() - 0.5) * 1.4,
          driftZ: (rng() - 0.5) * 1.2,
          riseH: (em.type === 'volcano' ? 8.5 : 5.2) * em.intensity,
          speed: 0.28 + rng() * 0.16,
          offset: p / puffsPerEmitter + rng() * 0.18,
          baseScale: (em.type === 'volcano' ? 1.15 : 0.72) * em.intensity,
          visible: false
        });
      }
      if (em.type !== 'mist') {
        for (let e = 0; e < embersPerEmitter; e++) {
          emberPuffs.push({
            ox: em.x + (rng() - 0.5) * 0.6,
            oy: em.y - 0.15,
            oz: em.z + (rng() - 0.5) * 0.6,
            driftX: (rng() - 0.5) * 2.2,
            driftZ: (rng() - 0.5) * 2.0,
            riseH: (em.type === 'volcano' ? 10.0 : 5.8) * em.intensity,
            speed: 0.42 + rng() * 0.25,
            offset: e / embersPerEmitter + rng() * 0.25,
            baseScale: 0.12 + rng() * 0.08,
            visible: false
          });
        }
      }
    }

    if (smokePuffs.length > 0) {
      const puffGeo = new THREE.IcosahedronGeometry(0.65, 0);
      const puffMat = new THREE.MeshLambertMaterial({
        color: profile.smokeColor,
        transparent: true,
        opacity: profile.smokeStyle === 'mist' ? 0.42 : 0.56,
        depthWrite: false
      });
      disposables.geometries.push(puffGeo);
      disposables.materials.push(puffMat);

      smokeMesh = new THREE.InstancedMesh(puffGeo, puffMat, smokePuffs.length);
      smokeMesh.frustumCulled = false;
      _mat4.compose(_pos.set(0, -999, 0), _zeroQuat, _zeroScale);
      for (let i = 0; i < smokePuffs.length; i++) {
        smokeMesh.setMatrixAt(i, _mat4);
      }
      smokeMesh.instanceMatrix.needsUpdate = true;
      rootGroup.add(smokeMesh);
      disposables.instancedMeshes.push(smokeMesh);
    }

    if (emberPuffs.length > 0) {
      const emberGeo = new THREE.OctahedronGeometry(0.5, 0);
      const emberMat = new THREE.MeshBasicMaterial({
        color: profile.emberColor,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      });
      disposables.geometries.push(emberGeo);
      disposables.materials.push(emberMat);

      emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, emberPuffs.length);
      emberMesh.frustumCulled = false;
      _mat4.compose(_pos.set(0, -999, 0), _zeroQuat, _zeroScale);
      for (let i = 0; i < emberPuffs.length; i++) {
        emberMesh.setMatrixAt(i, _mat4);
      }
      emberMesh.instanceMatrix.needsUpdate = true;
      rootGroup.add(emberMesh);
      disposables.instancedMeshes.push(emberMesh);
    }

    // ------------------------------------------------------------------------
    // 4. Ambient Sky Flybys (3 Pooled Aircraft: 2 Fighter Jets + 1 Gunship)
    // ------------------------------------------------------------------------
    const types = ['jet', 'jet', 'gunship'];
    for (let i = 0; i < types.length; i++) {
      const plane = createFlybyAircraft(types[i], profile.flybyColor, profile.accent, disposables);
      plane.cooldown = 1.2 + i * 3.4 + rng() * 2.2;
      rootGroup.add(plane.group);
      flybyPool.push(plane);
    }
  }

  function spawnFlyby(plane, cameraZ) {
    const fromLeft = Math.random() > 0.5;
    const spanX = 72;
    plane.startX = fromLeft ? -spanX : spanX;
    plane.endX = fromLeft ? spanX : -spanX;
    // Diagonal streak ahead of the camera
    const baseZ = cameraZ - (48 + Math.random() * 68);
    const diagZ = (Math.random() - 0.5) * 52;
    plane.startZ = baseZ - diagZ;
    plane.endZ = baseZ + diagZ;
    plane.y = 18 + Math.random() * 10; // Y = 18..28
    plane.duration = 2.4 + Math.random() * 1.4;
    plane.elapsed = 0;
    plane.active = true;
    plane.group.visible = true;

    // Orient aircraft along its travel vector with cinematic banking roll
    const dx = plane.endX - plane.startX;
    const dz = plane.endZ - plane.startZ;
    const heading = Math.atan2(dx, dz);
    const bank = fromLeft ? -0.32 : 0.32;
    plane.group.rotation.set(0, heading, bank, 'YXZ');
  }

  function update(dt, cameraZ, time) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const t = typeof time === 'number' ? time : performance.now() * 0.001;
    const camZ = typeof cameraZ === 'number' ? cameraZ : 0;

    // 0. Seamless O(1) wrap-around scrolling of the 3-echelon horizon (camZ + 20 .. camZ - 260)
    if (horizonState && horizonState.layers.length > 0) {
      const nearLimit = camZ + HORIZON_Z_NEAR + 2;
      const farLimit = camZ + HORIZON_Z_FAR + 2;
      for (let l = 0; l < horizonState.layers.length; l++) {
        const layer = horizonState.layers[l];
        const zCoords = layer.zCoords;
        const arr = layer.mesh.instanceMatrix.array;
        let dirty = false;
        for (let i = 0; i < layer.count; i++) {
          let z = zCoords[i];
          if (z > nearLimit) {
            const wraps = Math.ceil((z - nearLimit) / HORIZON_SPAN);
            z -= wraps * HORIZON_SPAN;
            zCoords[i] = z;
            arr[i * 16 + 14] = z;
            dirty = true;
          } else if (z < farLimit) {
            const wraps = Math.ceil((farLimit - z) / HORIZON_SPAN);
            z += wraps * HORIZON_SPAN;
            zCoords[i] = z;
            arr[i * 16 + 14] = z;
            dirty = true;
          }
        }
        if (dirty) {
          layer.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      // Keep window & lamp emissiveIntensity synced with time of day / storm
      applyAtmosphereEmissive();
    }

    // Culling window ahead/behind camera along -Z
    const minZ = camZ - 125;
    const maxZ = camZ + 22;

    // 1. Update pulsing beacon halos near camera
    if (beaconHaloMesh && beaconList.length > 0) {
      let dirty = false;
      for (let i = 0; i < beaconList.length; i++) {
        const b = beaconList[i];
        const inRange = b.z >= minZ - 35 && b.z <= maxZ;
        if (inRange) {
          const pulse = 0.5 + 0.5 * Math.sin(t * b.freq * Math.PI + b.phase);
          const haloScale = b.scale * (1.25 + pulse * 1.9);
          _pos.set(b.x, b.y, b.z);
          _scale.setScalar(haloScale);
          _mat4.compose(_pos, _zeroQuat, _scale);
          beaconHaloMesh.setMatrixAt(i, _mat4);
          b.visible = true;
          dirty = true;
        } else if (b.visible) {
          _mat4.compose(_pos.set(b.x, b.y, b.z), _zeroQuat, _zeroScale);
          beaconHaloMesh.setMatrixAt(i, _mat4);
          b.visible = false;
          dirty = true;
        }
      }
      if (dirty) beaconHaloMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update rising smoke puffs near camera
    if (smokeMesh && smokePuffs.length > 0) {
      let dirty = false;
      for (let i = 0; i < smokePuffs.length; i++) {
        const p = smokePuffs[i];
        const inRange = p.oz >= minZ && p.oz <= maxZ;
        if (inRange) {
          const life = (t * p.speed + p.offset) % 1;
          const x = p.ox + p.driftX * life + Math.sin(t * 1.4 + i) * 0.22;
          const y = p.oy + p.riseH * life;
          const z = p.oz + p.driftZ * life;
          // Smooth swell in then fade-shrink at top of plume
          const env = life < 0.25 ? life / 0.25 : 1 - (life - 0.25) / 0.75;
          const s = Math.max(0.01, p.baseScale * (0.45 + life * 1.15) * env);

          _pos.set(x, y, z);
          _euler.set(life * 1.5 + i, life * 2.1, 0);
          _quat.setFromEuler(_euler);
          _scale.setScalar(s);
          _mat4.compose(_pos, _quat, _scale);
          smokeMesh.setMatrixAt(i, _mat4);
          p.visible = true;
          dirty = true;
        } else if (p.visible) {
          _mat4.compose(_pos.set(0, -999, 0), _zeroQuat, _zeroScale);
          smokeMesh.setMatrixAt(i, _mat4);
          p.visible = false;
          dirty = true;
        }
      }
      if (dirty) smokeMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Update rising glowing embers near camera
    if (emberMesh && emberPuffs.length > 0) {
      let dirty = false;
      for (let i = 0; i < emberPuffs.length; i++) {
        const e = emberPuffs[i];
        const inRange = e.oz >= minZ && e.oz <= maxZ;
        if (inRange) {
          const life = (t * e.speed + e.offset) % 1;
          const x = e.ox + e.driftX * life + Math.sin(t * 5.2 + i * 2.1) * 0.35;
          const y = e.oy + e.riseH * life;
          const z = e.oz + e.driftZ * life;
          const s = Math.max(0.01, e.baseScale * (1 - life * 0.85));

          _pos.set(x, y, z);
          _scale.setScalar(s);
          _mat4.compose(_pos, _zeroQuat, _scale);
          emberMesh.setMatrixAt(i, _mat4);
          e.visible = true;
          dirty = true;
        } else if (e.visible) {
          _mat4.compose(_pos.set(0, -999, 0), _zeroQuat, _zeroScale);
          emberMesh.setMatrixAt(i, _mat4);
          e.visible = false;
          dirty = true;
        }
      }
      if (dirty) emberMesh.instanceMatrix.needsUpdate = true;
    }

    // 4. Update overhead aircraft flybys
    for (let i = 0; i < flybyPool.length; i++) {
      const plane = flybyPool[i];
      if (!plane.active) {
        plane.cooldown -= safeDt;
        if (plane.cooldown <= 0) {
          spawnFlyby(plane, camZ);
        }
        continue;
      }

      plane.elapsed += safeDt;
      const u = plane.elapsed / plane.duration;
      if (u >= 1) {
        plane.active = false;
        plane.group.visible = false;
        plane.cooldown = 4.5 + Math.random() * 6.5;
        continue;
      }

      plane.group.position.set(
        plane.startX + (plane.endX - plane.startX) * u,
        plane.y + Math.sin(u * Math.PI) * 1.6,
        plane.startZ + (plane.endZ - plane.startZ) * u
      );

      // Blinking wingtip red/green strobes (~4 Hz)
      const strobeOn = Math.sin((t + plane.blinkOffset) * 24) > 0.1;
      plane.portLight.visible = strobeOn;
      plane.starboardLight.visible = strobeOn;
    }
  }

  return {
    rebuildForBiome,
    update,
    updateBiomeDecor: update,
    setEnvironment,
    clear,
    BRIDGE_HALF_WIDTH
  };
}

export function updateBiomeDecor(decorSystem, dt, cameraZ, time) {
  if (decorSystem && typeof decorSystem.update === 'function') {
    decorSystem.update(dt, cameraZ, time);
  }
}
