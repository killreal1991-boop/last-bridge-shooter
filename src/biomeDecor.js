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
    structurePrimary: 0x64748b,
    structureSecondary: 0xc2410c,
    accent: 0x38bdf8,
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
    structurePrimary: 0xd97706,
    structureSecondary: 0x334155,
    accent: 0x0ea5e9,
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
    structurePrimary: 0x334155,
    structureSecondary: 0x1e293b,
    accent: 0xfacc15,
    accentAlt: 0xf97316,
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
    structurePrimary: 0x1e1b4b,
    structureSecondary: 0x0f172a,
    accent: 0xf43f5e,
    accentAlt: 0x22d3ee,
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
    structurePrimary: 0x172554,
    structureSecondary: 0x0f172a,
    accent: 0x22d3ee,
    accentAlt: 0xa855f7,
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
    structurePrimary: 0xb45309,
    structureSecondary: 0x78350f,
    accent: 0xf59e0b,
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
    structurePrimary: 0x9a3412,
    structureSecondary: 0x7c2d12,
    accent: 0xfb923c,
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
    structurePrimary: 0x7dd3fc,
    structureSecondary: 0x166534,
    snowColor: 0xf1f5f9,
    accent: 0x38bdf8,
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
    structurePrimary: 0x38bdf8,
    structureSecondary: 0x0369a1,
    snowColor: 0xe0f2fe,
    accent: 0x67e8f9,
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
    structurePrimary: 0x64748b,
    structureSecondary: 0x14532d,
    snowColor: 0xf8fafc,
    accent: 0x93c5fd,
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
    structurePrimary: 0x292524,
    structureSecondary: 0x44403c,
    accent: 0xf97316,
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
    structurePrimary: 0x57534e,
    structureSecondary: 0x78350f,
    accent: 0xea580c,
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
    structurePrimary: 0x15803d,
    structureSecondary: 0x4d331f,
    accent: 0x4ade80,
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
    structurePrimary: 0x365314,
    structureSecondary: 0x3b2f24,
    accent: 0xa3e635,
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
    subType: 'space',
    structurePrimary: 0x94a3b8,
    structureSecondary: 0x334155,
    accent: 0x38bdf8,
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
    subType: 'space',
    structurePrimary: 0x9ca3af,
    structureSecondary: 0x4b5563,
    accent: 0x60a5fa,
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
    subType: 'ruins',
    structurePrimary: 0xa8a29e,
    structureSecondary: 0x78716c,
    accent: 0xfbbf24,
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
    subType: 'citadel',
    structurePrimary: 0x18181b,
    structureSecondary: 0x3f3f46,
    accent: 0xef4444,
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
// Public Factory: createBiomeDecorSystem(scene)
// ============================================================================
export function createBiomeDecorSystem(scene) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'BiomeDecorRoot';
  scene.add(rootGroup);

  let disposables = { geometries: [], materials: [], instancedMeshes: [] };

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

    smokeMesh = null;
    smokePuffs = [];
    emberMesh = null;
    emberPuffs = [];
    beaconCoreMesh = null;
    beaconHaloMesh = null;
    beaconList = [];
    flybyPool = [];
  }

  function rebuildForBiome(biome, trackLength = 500) {
    clear();

    const profile = resolveBiomeProfile(biome);
    const length = Math.max(80, Number(trackLength) || 500);
    const rng = createRng(hashString(`${profile.id}:${Math.round(length)}`));

    // Shared primitive geometries (disposed cleanly on clear())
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
    // 1. Roadside War & Action Props + Biome Silhouettes (every 16–24m)
    // ------------------------------------------------------------------------
    let slotIndex = 0;
    for (let z = -12; z >= -length; z -= 16 + rng() * 8) {
      for (const side of [-1, 1]) {
        const zJitter = z + (rng() - 0.5) * 3.5;

        // Roadside action prop on outer shoulder/parapet
        const roadRoll = (slotIndex + (side > 0 ? 1 : 0)) % 3;
        if (roadRoll === 0) {
          // Armored car / military humvee wreck on outer shoulder bay (|x| ~ 6.1..6.9)
          const wreckX = side * (PARAPET_OUTER_X + 0.85 + rng() * 0.7);
          addRoadsideWreck(collector, emitters, wreckX, zJitter, side, profile, rng);
        } else if (roadRoll === 1) {
          // Tall floodlight tower (|x| ~ 5.5)
          const towerX = side * (PARAPET_OUTER_X + 0.18);
          addFloodlightTower(collector, beacons, towerX, zJitter, side, profile);
        } else {
          // Glowing warning beacon + chevron sign (|x| ~ 5.45)
          const signX = side * (PARAPET_OUTER_X + 0.12);
          addChevronAndBeacon(collector, beacons, signX, zJitter, side, profile, rng);
        }

        // Large biome-specific silhouette flanking the bridge (|x| = 8.4..18.5)
        const silZ = z + (rng() - 0.5) * 6.0;
        const silIdx = slotIndex * 2 + (side > 0 ? 1 : 0);
        switch (profile.family) {
          case 'maritime':
            addMaritimeSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'urban':
            addUrbanSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'arid':
            addAridSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'frozen':
            addFrozenSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'volcanic':
            addVolcanicSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'overgrown':
            addOvergrownSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
          case 'monolith':
          default:
            addMonolithSilhouette(collector, beacons, emitters, silZ, side, profile, rng, silIdx);
            break;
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
    clear,
    BRIDGE_HALF_WIDTH
  };
}
