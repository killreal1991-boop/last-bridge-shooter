import * as THREE from 'three';

const GRAVITY = -24;
const FLOOR_Y = 0.08;
const GROUND_FRICTION = 0.72;
const MAX_STEP_DT = 0.05;

const ZERO_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

const PRESETS = {
  crate: {
    defaultCount: 14,
    pools: [
      { key: 'wood', weight: 0.85 },
      { key: 'metal', weight: 0.15 },
    ],
    colors: {
      wood: [0xc8935a, 0xa8713c, 0xd9aa6c, 0x8c592b, 0xdfb882],
      metal: [0x4b5563, 0x374151, 0x6b7280],
    },
    speedXZ: [2.4, 6.6],
    speedY: [4.6, 9.6],
    spin: [5.5, 13.5],
    scale: [0.75, 1.3],
    spread: 0.42,
    shape: {
      wood: () => [
        0.75 + Math.random() * 0.75,
        0.75 + Math.random() * 0.5,
        0.65 + Math.random() * 0.6,
      ],
      metal: () => [0.55, 0.45, 0.55],
    },
  },

  barrel: {
    defaultCount: 14,
    pools: [
      { key: 'metal', weight: 0.78 },
      { key: 'concrete', weight: 0.22 },
    ],
    colors: {
      metal: [0xdc2626, 0xb91c1c, 0xef4444, 0x292524, 0xf97316],
      concrete: [0x1c1917, 0x292524, 0x44403c],
    },
    speedXZ: [4.2, 9.8],
    speedY: [7.6, 14.5],
    spin: [7.0, 16.5],
    scale: [0.75, 1.35],
    spread: 0.36,
    shape: {
      metal: () => [
        1.15 + Math.random() * 0.7,
        0.28 + Math.random() * 0.22,
        0.95 + Math.random() * 0.6,
      ],
      concrete: () => [0.85, 0.75, 0.85],
    },
  },

  barricade: {
    defaultCount: 14,
    pools: [
      { key: 'concrete', weight: 0.74 },
      { key: 'metal', weight: 0.26 },
    ],
    colors: {
      concrete: [0x9ca3af, 0x7c828d, 0x6b7280, 0xb0b5bd, 0xd4a017],
      metal: [0x4b5563, 0x52525b, 0x78350f],
    },
    speedXZ: [2.2, 6.4],
    speedY: [3.8, 8.6],
    spin: [3.8, 9.5],
    scale: [0.85, 1.55],
    spread: 0.55,
    shape: {
      concrete: () => [
        0.8 + Math.random() * 0.5,
        0.65 + Math.random() * 0.45,
        0.8 + Math.random() * 0.5,
      ],
      metal: () => [
        1.7 + Math.random() * 0.9,
        0.24 + Math.random() * 0.14,
        0.24 + Math.random() * 0.14,
      ],
    },
  },

  turret: {
    defaultCount: 14,
    pools: [
      { key: 'metal', weight: 0.66 },
      { key: 'concrete', weight: 0.34 },
    ],
    colors: {
      metal: [0x334155, 0x475569, 0x1e293b, 0x64748b, 0xea580c],
      concrete: [0x6b7280, 0x52525b, 0x3f3f46],
    },
    speedXZ: [4.8, 10.6],
    speedY: [5.5, 11.6],
    spin: [6.0, 14.5],
    scale: [0.8, 1.45],
    spread: 0.48,
    shape: {
      metal: () => [
        1.1 + Math.random() * 0.75,
        0.35 + Math.random() * 0.35,
        0.85 + Math.random() * 0.65,
      ],
      concrete: () => [
        0.85 + Math.random() * 0.45,
        0.75 + Math.random() * 0.4,
        0.85 + Math.random() * 0.45,
      ],
    },
  },

  boss: {
    defaultCount: 28,
    pools: [
      { key: 'metal', weight: 0.72 },
      { key: 'concrete', weight: 0.28 },
    ],
    colors: {
      metal: [0x1f2937, 0x374151, 0x4b5563, 0xf97316, 0xef4444, 0xfbbf24],
      concrete: [0x27272a, 0x3f3f46, 0x991b1b, 0x52525b],
    },
    speedXZ: [5.0, 12.2],
    speedY: [6.8, 14.2],
    spin: [5.5, 15.0],
    scale: [0.95, 1.85],
    spread: 0.85,
    shape: {
      metal: () => [
        1.25 + Math.random() * 0.85,
        0.32 + Math.random() * 0.28,
        1.05 + Math.random() * 0.75,
      ],
      concrete: () => [
        0.95 + Math.random() * 0.55,
        0.8 + Math.random() * 0.45,
        0.95 + Math.random() * 0.55,
      ],
    },
  },

  vehicle: {
    defaultCount: 14,
    pools: [
      { key: 'metal', weight: 0.82 },
      { key: 'concrete', weight: 0.18 },
    ],
    colors: {
      metal: [0x4b5320, 0x3f4a3c, 0x374151, 0x64748b, 0x1f2937, 0xd97706],
      concrete: [0x292524, 0x44403c, 0x57534e],
    },
    speedXZ: [3.8, 9.0],
    speedY: [5.0, 11.0],
    spin: [5.0, 12.5],
    scale: [0.9, 1.6],
    spread: 0.65,
    shape: {
      metal: () => [
        1.35 + Math.random() * 0.8,
        0.26 + Math.random() * 0.22,
        1.1 + Math.random() * 0.65,
      ],
      concrete: () => [0.9, 0.75, 0.9],
    },
  },

  armor: {
    defaultCount: 14,
    pools: [
      { key: 'metal', weight: 0.84 },
      { key: 'concrete', weight: 0.16 },
    ],
    colors: {
      metal: [0x475569, 0x334155, 0x64748b, 0x94a3b8, 0x1e293b, 0xf59e0b],
      concrete: [0x3f3f46, 0x27272a, 0x52525b],
    },
    speedXZ: [3.6, 8.8],
    speedY: [4.8, 10.6],
    spin: [5.2, 13.0],
    scale: [0.85, 1.5],
    spread: 0.52,
    shape: {
      metal: () => [
        1.3 + Math.random() * 0.75,
        0.25 + Math.random() * 0.2,
        1.05 + Math.random() * 0.65,
      ],
      concrete: () => [0.85, 0.7, 0.85],
    },
  },
};

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function pickPoolKey(poolWeights) {
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < poolWeights.length; i++) {
    acc += poolWeights[i].weight;
    if (r <= acc) return poolWeights[i].key;
  }
  return poolWeights[poolWeights.length - 1].key;
}

function createDebrisSlot() {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    scale: 0,
    life: 0,
    maxLife: 1,
    bounces: 0,
    active: false,
    // Internal physics/shape fields
    baseScale: 1,
    sx: 1,
    sy: 1,
    sz: 1,
    restitution: 0.45,
    maxBounces: 2,
    settled: false,
    settleHold: 0.8,
    fadeDuration: 0.4,
  };
}

export class DestructionSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.maxDebris = Math.max(24, Math.floor(options.maxDebris ?? 260));
    this.floorY = options.floorY ?? FLOOR_Y;
    this.gravity = options.gravity ?? GRAVITY;
    this.receiveShadow = Boolean(options.receiveShadow ?? false);

    // Reusable scratch objects (zero per-frame allocations)
    this._pos = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._quat = new THREE.Quaternion();
    this._scale = new THREE.Vector3();
    this._mat = new THREE.Matrix4();
    this._color = new THREE.Color();

    const woodCap = Math.max(8, Math.round(this.maxDebris * 0.35));
    const concreteCap = Math.max(8, Math.round(this.maxDebris * 0.32));
    const metalCap = Math.max(8, this.maxDebris - woodCap - concreteCap);

    this.pools = {
      wood: this._createPool(
        woodCap,
        new THREE.BoxGeometry(0.42, 0.08, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.86,
          metalness: 0.04,
        }),
      ),
      concrete: this._createPool(
        concreteCap,
        new THREE.DodecahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.92,
          metalness: 0.06,
        }),
      ),
      metal: this._createPool(
        metalCap,
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.34,
          metalness: 0.78,
        }),
      ),
    };

    this._poolList = [this.pools.wood, this.pools.concrete, this.pools.metal];
    this._disposed = false;
  }

  _createPool(capacity, geometry, material) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = this.receiveShadow;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const items = new Array(capacity);
    this._color.setHex(0xffffff);

    for (let i = 0; i < capacity; i++) {
      items[i] = createDebrisSlot();
      mesh.setMatrixAt(i, ZERO_MATRIX);
      mesh.setColorAt(i, this._color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    if (this.scene) {
      this.scene.add(mesh);
    }

    return {
      mesh,
      geometry,
      material,
      capacity,
      items,
      cursor: 0,
      activeCount: 0,
    };
  }

  _acquireSlotIndex(pool) {
    const { items, capacity } = pool;

    // Fast path: scan from round-robin cursor for an inactive slot
    for (let n = 0; n < capacity; n++) {
      const idx = (pool.cursor + n) % capacity;
      if (!items[idx].active) {
        pool.cursor = (idx + 1) % capacity;
        return idx;
      }
    }

    // Pool full: recycle the slot with the least remaining life
    let oldestIdx = pool.cursor;
    let minLife = Infinity;
    for (let i = 0; i < capacity; i++) {
      if (items[i].life < minLife) {
        minLife = items[i].life;
        oldestIdx = i;
      }
    }
    pool.cursor = (oldestIdx + 1) % capacity;
    return oldestIdx;
  }

  spawnBurst(x, y, z, preset = 'crate', count = null, colorHex = null) {
    if (this._disposed) return;

    const cfg = PRESETS[preset] || PRESETS.crate;
    const totalCount =
      typeof count === 'number' && count > 0
        ? Math.floor(count)
        : cfg.defaultCount;

    const touchedPools = new Set();

    for (let i = 0; i < totalCount; i++) {
      const poolKey = pickPoolKey(cfg.pools);
      const pool = this.pools[poolKey];
      if (!pool) continue;

      const idx = this._acquireSlotIndex(pool);
      const item = pool.items[idx];
      const wasActive = item.active;

      const angle =
        (i / Math.max(1, totalCount)) * Math.PI * 2 +
        randRange(-0.45, 0.45);
      const horizSpeed = randRange(cfg.speedXZ[0], cfg.speedXZ[1]);
      const upSpeed = randRange(cfg.speedY[0], cfg.speedY[1]);

      const spread = cfg.spread;
      item.x = x + randRange(-spread, spread);
      item.y = Math.max(this.floorY + 0.05, y + randRange(-spread * 0.4, spread * 0.7));
      item.z = z + randRange(-spread, spread);

      item.vx = Math.cos(angle) * horizSpeed;
      item.vy = upSpeed;
      item.vz = Math.sin(angle) * horizSpeed;

      item.rx = randRange(0, Math.PI * 2);
      item.ry = randRange(0, Math.PI * 2);
      item.rz = randRange(0, Math.PI * 2);

      const spinMin = cfg.spin[0];
      const spinMax = cfg.spin[1];
      item.vrx = randRange(spinMin, spinMax) * (Math.random() < 0.5 ? -1 : 1);
      item.vry = randRange(spinMin, spinMax) * (Math.random() < 0.5 ? -1 : 1);
      item.vrz = randRange(spinMin, spinMax) * (Math.random() < 0.5 ? -1 : 1);

      const baseScale = randRange(cfg.scale[0], cfg.scale[1]);
      item.baseScale = baseScale;
      item.scale = baseScale;

      const shapeFn = cfg.shape[poolKey];
      if (shapeFn) {
        const [sx, sy, sz] = shapeFn();
        item.sx = sx;
        item.sy = sy;
        item.sz = sz;
      } else {
        item.sx = 1;
        item.sy = 1;
        item.sz = 1;
      }

      item.restitution = randRange(0.38, 0.52);
      item.maxBounces = Math.random() < 0.55 ? 2 : 3;
      item.bounces = 0;
      item.settled = false;
      item.settleHold = randRange(0.6, 1.0);
      item.fadeDuration = randRange(0.35, 0.5);

      // Generous airborne ceiling; trimmed precisely once settled on road
      item.maxLife = 3.2 + item.settleHold + item.fadeDuration;
      item.life = item.maxLife;
      item.active = true;

      if (!wasActive) {
        pool.activeCount++;
      }

      // Color selection: blend optional override with natural shade variation
      const palette = cfg.colors[poolKey];
      if (colorHex !== null && colorHex !== undefined && Math.random() < 0.72) {
        this._color.set(colorHex);
        const shade = randRange(0.78, 1.18);
        this._color.multiplyScalar(shade);
      } else {
        this._color.setHex(pickRandom(palette));
        const shade = randRange(0.88, 1.12);
        this._color.multiplyScalar(shade);
      }
      pool.mesh.setColorAt(idx, this._color);

      // Write initial transform immediately so newly spawned burst is visible this frame
      this._writeInstanceMatrix(pool.mesh, idx, item);
      touchedPools.add(pool);
    }

    for (const pool of touchedPools) {
      pool.mesh.instanceMatrix.needsUpdate = true;
      if (pool.mesh.instanceColor) {
        pool.mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  _writeInstanceMatrix(mesh, idx, item) {
    this._pos.set(item.x, item.y, item.z);
    this._euler.set(item.rx, item.ry, item.rz);
    this._quat.setFromEuler(this._euler);
    this._scale.set(
      item.scale * item.sx,
      item.scale * item.sy,
      item.scale * item.sz,
    );
    this._mat.compose(this._pos, this._quat, this._scale);
    mesh.setMatrixAt(idx, this._mat);
  }

  update(dt, roadSpeed = 0) {
    if (this._disposed || !dt || dt <= 0) return;

    const step = dt > MAX_STEP_DT ? MAX_STEP_DT : dt;
    const floorY = this.floorY;
    const gravity = this.gravity;
    const settleDamp = Math.exp(-9.0 * step);
    const scrollDz = roadSpeed ? roadSpeed * step : 0;

    for (let p = 0; p < this._poolList.length; p++) {
      const pool = this._poolList[p];
      if (pool.activeCount === 0) continue;

      const { items, capacity, mesh } = pool;
      let dirty = false;

      for (let i = 0; i < capacity; i++) {
        const item = items[i];
        if (!item.active) continue;

        dirty = true;
        item.life -= step;

        if (item.life <= 0) {
          item.active = false;
          item.scale = 0;
          pool.activeCount--;
          mesh.setMatrixAt(i, ZERO_MATRIX);
          continue;
        }

        if (!item.settled) {
          item.vy += gravity * step;
          item.x += item.vx * step;
          item.y += item.vy * step;
          item.z += item.vz * step + scrollDz;

          item.rx += item.vrx * step;
          item.ry += item.vry * step;
          item.rz += item.vrz * step;

          if (item.y <= floorY) {
            item.y = floorY;

            if (item.vy < 0) {
              item.bounces++;

              if (item.bounces >= item.maxBounces || Math.abs(item.vy) < 1.35) {
                // Rest on the asphalt for ~0.6-1.0s, then smoothly shrink out
                item.settled = true;
                item.vy = 0;
                item.vx *= 0.45;
                item.vz *= 0.45;
                item.vrx *= 0.25;
                item.vry *= 0.35;
                item.vrz *= 0.25;

                const remaining = item.settleHold + item.fadeDuration;
                if (item.life > remaining) {
                  item.life = remaining;
                }
              } else {
                // Elastic bounce with asphalt friction & spin damping
                item.vy = -item.vy * item.restitution;
                item.vx *= GROUND_FRICTION;
                item.vz *= GROUND_FRICTION;
                item.vrx = item.vrx * 0.68 + randRange(-1.2, 1.2);
                item.vry *= 0.72;
                item.vrz = item.vrz * 0.68 + randRange(-1.2, 1.2);
              }
            }
          }
        } else {
          // Resting debris slides to a stop and scrolls backward with the bridge
          item.vx *= settleDamp;
          item.vz *= settleDamp;
          item.vrx *= settleDamp;
          item.vry *= settleDamp;
          item.vrz *= settleDamp;

          item.x += item.vx * step;
          item.y = floorY;
          item.z += item.vz * step + scrollDz;

          item.rx += item.vrx * step;
          item.ry += item.vry * step;
          item.rz += item.vrz * step;
        }

        // Smooth scale -> 0 fade at the end of life
        if (item.life < item.fadeDuration) {
          const t = item.life / item.fadeDuration;
          item.scale = item.baseScale * (t * t);
        } else {
          item.scale = item.baseScale;
        }

        this._writeInstanceMatrix(mesh, i, item);
      }

      if (dirty) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  get activeCount() {
    return (
      this.pools.wood.activeCount +
      this.pools.concrete.activeCount +
      this.pools.metal.activeCount
    );
  }

  clear() {
    if (this._disposed) return;

    for (let p = 0; p < this._poolList.length; p++) {
      const pool = this._poolList[p];
      const { items, capacity, mesh } = pool;

      for (let i = 0; i < capacity; i++) {
        const item = items[i];
        item.active = false;
        item.scale = 0;
        item.life = 0;
        item.bounces = 0;
        item.settled = false;
        mesh.setMatrixAt(i, ZERO_MATRIX);
      }

      pool.activeCount = 0;
      pool.cursor = 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;

    for (let p = 0; p < this._poolList.length; p++) {
      const pool = this._poolList[p];
      if (this.scene) {
        this.scene.remove(pool.mesh);
      }
      pool.geometry.dispose();
      pool.material.dispose();
      pool.items.length = 0;
      pool.activeCount = 0;
    }
  }
}
