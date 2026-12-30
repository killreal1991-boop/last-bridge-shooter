import * as THREE from 'three';

const GRAVITY = -24;
const FLOOR_Y = 0.11;
const GROUND_FRICTION = 0.72;
const MAX_STEP_DT = 0.05;

const ZERO_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

const PRESETS = {
  crate: {
    defaultCount: 22,
    pools: [
      { key: 'wood', weight: 0.85 },
      { key: 'metal', weight: 0.15 },
    ],
    colors: {
      wood: [0xb4621e, 0x8a4312, 0xd98a2b, 0x6b300a, 0xe8a849],
      metal: [0x94a3b8, 0x64748b, 0xcbd5e1],
    },
    speedXZ: [3.6, 9.4],
    speedY: [6.4, 12.8],
    spin: [6.5, 15.5],
    scale: [0.98, 1.72],
    spread: 0.64,
    shape: {
      wood: () => [
        0.78 + Math.random() * 0.78,
        0.78 + Math.random() * 0.52,
        0.68 + Math.random() * 0.62,
      ],
      metal: () => [0.6, 0.48, 0.6],
    },
  },

  barrel: {
    defaultCount: 24,
    pools: [
      { key: 'metal', weight: 0.78 },
      { key: 'concrete', weight: 0.22 },
    ],
    colors: {
      metal: [0xff1e1e, 0xdc1414, 0xff3b30, 0x18181b, 0xff6a00, 0xe2e8f0],
      concrete: [0x18181b, 0x27272a, 0x3f3f46],
    },
    speedXZ: [5.8, 13.2],
    speedY: [9.6, 17.6],
    spin: [8.0, 18.5],
    scale: [0.98, 1.78],
    spread: 0.58,
    shape: {
      metal: () => [
        1.18 + Math.random() * 0.72,
        0.3 + Math.random() * 0.24,
        0.98 + Math.random() * 0.62,
      ],
      concrete: () => [0.88, 0.78, 0.88],
    },
  },

  barricade: {
    defaultCount: 24,
    pools: [
      { key: 'concrete', weight: 0.74 },
      { key: 'metal', weight: 0.26 },
    ],
    colors: {
      concrete: [0x4b5563, 0x374151, 0x27272a, 0xcbd5e1, 0xf59e0b],
      metal: [0x94a3b8, 0x475569, 0xd97706],
    },
    speedXZ: [3.6, 9.2],
    speedY: [5.8, 12.0],
    spin: [4.8, 11.8],
    scale: [1.12, 2.02],
    spread: 0.8,
    shape: {
      concrete: () => [
        0.82 + Math.random() * 0.52,
        0.68 + Math.random() * 0.46,
        0.82 + Math.random() * 0.52,
      ],
      metal: () => [
        1.75 + Math.random() * 0.9,
        0.26 + Math.random() * 0.15,
        0.26 + Math.random() * 0.15,
      ],
    },
  },

  turret: {
    defaultCount: 26,
    pools: [
      { key: 'metal', weight: 0.66 },
      { key: 'concrete', weight: 0.34 },
    ],
    colors: {
      metal: [0x94a3b8, 0x64748b, 0x1e293b, 0xcbd5e1, 0xff5e00, 0xff8c1a],
      concrete: [0x374151, 0x27272a, 0x6b7280],
    },
    speedXZ: [6.4, 14.0],
    speedY: [7.8, 15.0],
    spin: [7.0, 16.5],
    scale: [1.05, 1.9],
    spread: 0.74,
    shape: {
      metal: () => [
        1.15 + Math.random() * 0.78,
        0.36 + Math.random() * 0.36,
        0.88 + Math.random() * 0.68,
      ],
      concrete: () => [
        0.88 + Math.random() * 0.46,
        0.78 + Math.random() * 0.42,
        0.88 + Math.random() * 0.46,
      ],
    },
  },

  boss: {
    defaultCount: 36,
    pools: [
      { key: 'metal', weight: 0.72 },
      { key: 'concrete', weight: 0.28 },
    ],
    colors: {
      metal: [0x18181b, 0x94a3b8, 0xcbd5e1, 0xff5500, 0xff2200, 0xffb703],
      concrete: [0x1f2937, 0x374151, 0xb91c1c, 0x64748b],
    },
    speedXZ: [6.8, 15.8],
    speedY: [9.2, 18.0],
    spin: [6.8, 17.5],
    scale: [1.25, 2.4],
    spread: 1.2,
    shape: {
      metal: () => [
        1.28 + Math.random() * 0.88,
        0.34 + Math.random() * 0.28,
        1.08 + Math.random() * 0.78,
      ],
      concrete: () => [
        0.98 + Math.random() * 0.56,
        0.82 + Math.random() * 0.46,
        0.98 + Math.random() * 0.56,
      ],
    },
  },

  vehicle: {
    defaultCount: 24,
    pools: [
      { key: 'metal', weight: 0.82 },
      { key: 'concrete', weight: 0.18 },
    ],
    colors: {
      metal: [0x3f5219, 0x1f2937, 0x94a3b8, 0xcbd5e1, 0xff6a00, 0xd97706],
      concrete: [0x1c1917, 0x292524, 0x57534e],
    },
    speedXZ: [5.4, 12.4],
    speedY: [7.2, 14.4],
    spin: [6.2, 15.0],
    scale: [1.18, 2.08],
    spread: 0.92,
    shape: {
      metal: () => [
        1.38 + Math.random() * 0.82,
        0.28 + Math.random() * 0.22,
        1.12 + Math.random() * 0.68,
      ],
      concrete: () => [0.92, 0.78, 0.92],
    },
  },

  armor: {
    defaultCount: 24,
    pools: [
      { key: 'metal', weight: 0.84 },
      { key: 'concrete', weight: 0.16 },
    ],
    colors: {
      metal: [0x94a3b8, 0x64748b, 0xcbd5e1, 0x1e293b, 0xff7a00, 0xffb703],
      concrete: [0x27272a, 0x3f3f46, 0x64748b],
    },
    speedXZ: [5.0, 12.0],
    speedY: [6.8, 13.8],
    spin: [6.2, 15.2],
    scale: [1.12, 1.96],
    spread: 0.76,
    shape: {
      metal: () => [
        1.32 + Math.random() * 0.78,
        0.27 + Math.random() * 0.21,
        1.08 + Math.random() * 0.66,
      ],
      concrete: () => [0.88, 0.74, 0.88],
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
    settleHold: 1.3,
    fadeDuration: 0.4,
  };
}

export class DestructionSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.maxDebris = Math.max(24, Math.floor(options.maxDebris ?? 340));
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
        new THREE.BoxGeometry(0.56, 0.11, 0.2),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.78,
          metalness: 0.06,
        }),
      ),
      concrete: this._createPool(
        concreteCap,
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.88,
          metalness: 0.08,
        }),
      ),
      metal: this._createPool(
        metalCap,
        new THREE.OctahedronGeometry(0.21, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.24,
          metalness: 0.86,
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
        randRange(-0.55, 0.55);
      const horizSpeed = randRange(cfg.speedXZ[0], cfg.speedXZ[1]);
      const upSpeed = randRange(cfg.speedY[0], cfg.speedY[1]);

      const spread = cfg.spread;
      const radialOffset = randRange(spread * 0.25, spread * 1.15);
      item.x = x + Math.cos(angle) * radialOffset + randRange(-spread * 0.35, spread * 0.35);
      item.y = Math.max(this.floorY + 0.08, y + randRange(-spread * 0.25, spread * 0.8));
      item.z = z + Math.sin(angle) * radialOffset + randRange(-spread * 0.35, spread * 0.35);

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
      item.settleHold = randRange(1.1, 1.5);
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
                // Rest on the asphalt for ~1.1-1.5s, then smoothly shrink out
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
