import * as THREE from 'three';
import { getUpgradeAuraTexture } from './textures.js';

const MAX_PARTICLES = 180;
const MAX_SPARKS = 140;
const MAX_RINGS = 36;
const MAX_TEXTS = 28;
const MAX_MUZZLE_FLASHES = 24;
const MAX_SMOKE_PUFFS = 48;
const MAX_EXPLOSION_SPHERES = 36;
const MAX_UPGRADE_AURAS = 12;
const MAX_SHAKE = 0.55;
const BRIDGE_FLOOR_Y = 0.15;

let _cachedMuzzleTexture = null;
function getMuzzleFlareTexture() {
  if (_cachedMuzzleTexture) return _cachedMuzzleTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 64);

    // Crisp horizontal energy streak with hot center core
    const grad = ctx.createRadialGradient(64, 32, 2, 64, 32, 62);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

    ctx.save();
    ctx.translate(64, 32);
    ctx.scale(1.0, 0.46);
    ctx.translate(-64, -32);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 64);
    ctx.restore();

    // Razor-sharp inner diamond glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.beginPath();
    ctx.moveTo(64, 14);
    ctx.lineTo(116, 32);
    ctx.lineTo(64, 50);
    ctx.lineTo(12, 32);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  _cachedMuzzleTexture = tex;
  return tex;
}

let _cachedRayTexture = null;
function getUpgradeRayTexture() {
  if (_cachedRayTexture) return _cachedRayTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 256);

    // Мягкий вертикальный золотисто-белый луч-полоса с плавным спадом к верху и низу
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0.0, 'rgba(255, 240, 180, 0.0)');
    vGrad.addColorStop(0.22, 'rgba(255, 224, 110, 0.85)');
    vGrad.addColorStop(0.55, 'rgba(255, 252, 225, 1.0)');
    vGrad.addColorStop(0.86, 'rgba(255, 175, 42, 0.65)');
    vGrad.addColorStop(1.0, 'rgba(255, 120, 10, 0.0)');

    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 64, 256);

    // Горизонтальная маска: яркое узкое ядро по центру, мягкий ореол по краям
    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, 64, 0);
    hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    hGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.45)');
    hGrad.addColorStop(0.50, 'rgba(255, 255, 255, 1.0)');
    hGrad.addColorStop(0.72, 'rgba(255, 255, 255, 0.45)');
    hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 64, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  _cachedRayTexture = tex;
  return tex;
}

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;

    this._particles = [];
    this._sparks = [];
    this._rings = [];
    this._texts = [];
    this._muzzleFlashes = [];
    this._smokePuffs = [];
    this._explosionSpheres = [];
    this._upgradeAuras = [];

    this._shake = 0;
    this._shakeOffset = { x: 0, y: 0 };

    // Shared geometries to avoid per-spawn GPU allocations
    this._boxGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this._sparkGeo = new THREE.BoxGeometry(0.065, 0.065, 0.58);
    this._ringGeo = new THREE.RingGeometry(0.64, 1.0, 32);
    this._ringGeo.rotateX(-Math.PI / 2);
    this._auraPlaneGeo = new THREE.PlaneGeometry(2.0, 2.0);
    this._auraPlaneGeo.rotateX(-Math.PI / 2);
    this._auraRayGeo = new THREE.PlaneGeometry(0.42, 2.6);
    this._flashPlaneGeo = new THREE.PlaneGeometry(1.18, 0.42);
    this._flashCoreGeo = new THREE.OctahedronGeometry(0.24, 0);
    this._smokeGeo = new THREE.IcosahedronGeometry(0.4, 1);
    this._explosionSphereGeo = new THREE.IcosahedronGeometry(0.62, 2);

    // Cached materials for cube bursts and additive sparks (fade via scale, not opacity)
    this._burstMatCache = new Map();
    this._sparkMatCache = new Map();
  }

  _getBurstMaterial(color) {
    const c = new THREE.Color(color);
    const key = c.getHex();
    let mat = this._burstMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: c });
      this._burstMatCache.set(key, mat);
    }
    return mat;
  }

  _getSparkMaterial(color, hdrBoost = 2.8) {
    const c = new THREE.Color(color);
    const key = `${c.getHex()}_${hdrBoost}`;
    let mat = this._sparkMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: c.multiplyScalar(hdrBoost),
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      this._sparkMatCache.set(key, mat);
    }
    return mat;
  }

  _spawnSparks(position, colors, count = 8, speed = 13, lifeMin = 0.22, lifeMax = 0.42, scaleMult = 1.0) {
    if (!this.scene || !position || count <= 0) return;

    const palette = Array.isArray(colors) && colors.length > 0 ? colors : [0xffd95a];
    const px = position.x ?? 0;
    const py = position.y ?? 0;
    const pz = position.z ?? 0;

    for (let i = 0; i < count; i++) {
      if (this._sparks.length >= MAX_SPARKS) {
        const oldest = this._sparks.shift();
        this.scene.remove(oldest.mesh);
      }

      const color = palette[i % palette.length];
      const mat = this._getSparkMaterial(color, 3.0);
      const mesh = new THREE.Mesh(this._sparkGeo, mat);

      mesh.position.set(
        px + (Math.random() - 0.5) * 0.25,
        Math.max(BRIDGE_FLOOR_Y + 0.04, py + 0.1 + Math.random() * 0.22),
        pz + (Math.random() - 0.5) * 0.25
      );

      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.45 + Math.random() * 0.85) * speed;
      const vx = Math.cos(angle) * horiz;
      const vy = (0.42 + Math.random() * 0.88) * speed;
      const vz = Math.sin(angle) * horiz;

      const baseScale = (0.7 + Math.random() * 0.65) * scaleMult;
      const lengthStretch = 0.9 + Math.random() * 0.85;
      mesh.scale.set(baseScale, baseScale, baseScale * lengthStretch);
      mesh.lookAt(mesh.position.x + vx, mesh.position.y + vy, mesh.position.z + vz);

      this.scene.add(mesh);
      this._sparks.push({
        mesh,
        vx,
        vy,
        vz,
        age: 0,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        baseScale,
        lengthStretch,
      });
    }
  }

  spawnBurst(position, color = 0xffaa33, count = 12, speed = 7) {
    if (!this.scene || !position) return;

    const mat = this._getBurstMaterial(color);
    const px = position.x ?? 0;
    const py = position.y ?? 0;
    const pz = position.z ?? 0;

    for (let i = 0; i < count; i++) {
      if (this._particles.length >= MAX_PARTICLES) {
        const oldest = this._particles.shift();
        this.scene.remove(oldest.mesh);
      }

      const mesh = new THREE.Mesh(this._boxGeo, mat);
      const baseScale = 0.55 + Math.random() * 0.75;
      mesh.position.set(
        px + (Math.random() - 0.5) * 0.3,
        Math.max(BRIDGE_FLOOR_Y, py + Math.random() * 0.25),
        pz + (Math.random() - 0.5) * 0.3
      );
      mesh.scale.setScalar(baseScale);
      mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.75) * speed;
      const vx = Math.cos(angle) * horiz;
      const vy = (0.48 + Math.random() * 0.82) * speed;
      const vz = Math.sin(angle) * horiz;

      // Livelier angular velocity for dynamic shard tumbling
      const spinSignX = Math.random() < 0.5 ? -1 : 1;
      const spinSignY = Math.random() < 0.5 ? -1 : 1;
      const spinSignZ = Math.random() < 0.5 ? -1 : 1;

      this.scene.add(mesh);
      this._particles.push({
        mesh,
        vx,
        vy,
        vz,
        rx: spinSignX * (8 + Math.random() * 14),
        ry: spinSignY * (8 + Math.random() * 14),
        rz: spinSignZ * (8 + Math.random() * 14),
        age: 0,
        life: 0.44 + Math.random() * 0.36,
        baseScale,
      });
    }

    // Crisp additive hit/death sparks paired with burst debris
    const c = new THREE.Color(color);
    const isCrimson = c.r > 0.62 && c.g < 0.42 && c.b < 0.45;
    const sparkPalette = isCrimson
      ? [0xffd95a, 0xff2e4c, 0xfff3c4]
      : [c.getHex(), 0xffe484, 0xffffff];
    const sparkCount = Math.max(3, Math.min(10, Math.round(count * 0.55)));
    this._spawnSparks(position, sparkPalette, sparkCount, speed * 1.65, 0.18, 0.34, 0.85);
  }

  spawnRing(position, color = 0x66e0ff, maxScale = 4.5) {
    if (!this.scene || !position) return;

    if (this._rings.length >= MAX_RINGS) {
      const oldest = this._rings.shift();
      this.scene.remove(oldest.mesh);
      oldest.material.dispose();
    }

    const hdrColor = new THREE.Color(color).multiplyScalar(2.3);
    const material = new THREE.MeshBasicMaterial({
      color: hdrColor,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const mesh = new THREE.Mesh(this._ringGeo, material);
    mesh.position.set(
      position.x ?? 0,
      Math.max(BRIDGE_FLOOR_Y + 0.04, (position.y ?? 0) + 0.08),
      position.z ?? 0
    );
    mesh.scale.setScalar(0.32);

    this.scene.add(mesh);
    this._rings.push({
      mesh,
      material,
      age: 0,
      life: 0.4,
      maxScale: Math.max(0.5, maxScale),
    });
  }

  spawnFloatingText(position, text, color = '#ffffff') {
    if (!this.scene || !position || typeof document === 'undefined') return;

    if (this._texts.length >= MAX_TEXTS) {
      const oldest = this._texts.shift();
      this._disposeTextEntry(oldest);
    }

    const label = String(text ?? '');
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fontSize = label.length > 7 ? 42 : 54;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(10, 14, 24, 0.92)';
      ctx.strokeText(label, canvas.width / 2, canvas.height / 2);

      ctx.fillStyle = color;
      ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 1,
      depthTest: false,
      depthWrite: false,
    });

    const sprite = new THREE.Sprite(material);
    sprite.position.set(
      (position.x ?? 0) + (Math.random() - 0.5) * 0.35,
      (position.y ?? 0) + 1.2,
      position.z ?? 0
    );
    sprite.scale.set(2.4, 0.9, 1);
    sprite.renderOrder = 20;

    this.scene.add(sprite);
    this._texts.push({
      sprite,
      material,
      texture,
      age: 0,
      life: 0.75,
      vy: 2.8,
      baseScaleX: 2.4,
      baseScaleY: 0.9,
    });
  }

  spawnMuzzleFlash(position, color = 0xfff3b0) {
    if (!this.scene || !position) return;

    if (this._muzzleFlashes.length >= MAX_MUZZLE_FLASHES) {
      const oldest = this._muzzleFlashes.shift();
      this.scene.remove(oldest.group);
      oldest.material.dispose();
      if (oldest.coreMaterial) oldest.coreMaterial.dispose();
    }

    // HDR-boosted color + crisp flare texture + AdditiveBlending for razor-sharp gunfire streams
    const baseColor = new THREE.Color(color);
    const hdrColor = baseColor.clone().multiplyScalar(3.2);
    const flareTex = getMuzzleFlareTexture();
    const material = new THREE.MeshBasicMaterial({
      map: flareTex,
      color: hdrColor,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    // White-hot inner core so blue / gold / crimson / purple gunfire feels punchy and energetic
    const coreColor = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.72).multiplyScalar(3.6);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: coreColor,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const group = new THREE.Group();
    const planeA = new THREE.Mesh(this._flashPlaneGeo, material);
    const planeB = new THREE.Mesh(this._flashPlaneGeo, material);
    planeB.rotation.x = Math.PI / 2;
    const planeC = new THREE.Mesh(this._flashPlaneGeo, material);
    planeC.rotation.y = Math.PI / 2;
    const core = new THREE.Mesh(this._flashCoreGeo, coreMaterial);

    group.add(planeA, planeB, planeC, core);
    group.position.set(
      position.x ?? 0,
      position.y ?? 0,
      position.z ?? 0
    );
    group.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    const baseScale = 0.92 + Math.random() * 0.32;
    group.scale.setScalar(baseScale);

    this.scene.add(group);
    this._muzzleFlashes.push({
      group,
      material,
      coreMaterial,
      age: 0,
      life: 0.06,
      baseScale,
    });
  }

  spawnSmokePuff(position, color = 0xe2e8f0, scale = 0.85) {
    if (!this.scene || !position) return;

    if (this._smokePuffs.length >= MAX_SMOKE_PUFFS) {
      const oldest = this._smokePuffs.shift();
      this.scene.remove(oldest.mesh);
      oldest.material.dispose();
    }

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.78,
      roughness: 0.96,
      metalness: 0.0,
      depthWrite: false,
      flatShading: true,
    });

    const mesh = new THREE.Mesh(this._smokeGeo, material);
    const px = position.x ?? 0;
    const py = position.y ?? 0;
    const pz = position.z ?? 0;
    const s = Math.max(0.2, scale);

    mesh.position.set(
      px + (Math.random() - 0.5) * 0.25 * s,
      Math.max(BRIDGE_FLOOR_Y, py + Math.random() * 0.18 * s),
      pz + (Math.random() - 0.5) * 0.25 * s
    );
    mesh.rotation.set(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    );

    const startScale = 0.35 * s;
    const endScale = (1.65 + Math.random() * 0.55) * s;
    mesh.scale.setScalar(startScale);

    const driftAngle = Math.random() * Math.PI * 2;
    const driftSpeed = (0.4 + Math.random() * 0.9) * s;

    this.scene.add(mesh);
    this._smokePuffs.push({
      mesh,
      material,
      age: 0,
      life: 0.55,
      startScale,
      endScale,
      vx: Math.cos(driftAngle) * driftSpeed,
      vy: (1.55 + Math.random() * 0.95) * Math.sqrt(s),
      vz: Math.sin(driftAngle) * driftSpeed,
      rx: (Math.random() - 0.5) * 3.2,
      ry: (Math.random() - 0.5) * 3.2,
      rz: (Math.random() - 0.5) * 3.2,
    });
  }

  _spawnExplosionLayer(position, opts) {
    if (this._explosionSpheres.length >= MAX_EXPLOSION_SPHERES) {
      const oldest = this._explosionSpheres.shift();
      this.scene.remove(oldest.mesh);
      oldest.material.dispose();
    }

    const startColor = new THREE.Color(opts.startColor).multiplyScalar(opts.hdrBoost ?? 2.8);
    const endColor = opts.endColor
      ? new THREE.Color(opts.endColor).multiplyScalar(opts.endHdrBoost ?? 1.8)
      : null;

    const material = new THREE.MeshBasicMaterial({
      color: startColor.clone(),
      transparent: true,
      opacity: opts.opacity ?? 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const mesh = new THREE.Mesh(this._explosionSphereGeo, material);
    mesh.position.set(
      (position.x ?? 0) + (opts.offsetX ?? 0),
      Math.max(BRIDGE_FLOOR_Y + 0.12, (position.y ?? 0) + (opts.yOffset ?? 0.18)),
      (position.z ?? 0) + (opts.offsetZ ?? 0)
    );
    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    mesh.scale.setScalar(opts.startScale);

    this.scene.add(mesh);
    this._explosionSpheres.push({
      mesh,
      material,
      startColor,
      endColor,
      baseOpacity: opts.opacity ?? 0.98,
      fadePow: opts.fadePow ?? 1.8,
      vy: opts.vy ?? 0,
      age: 0,
      life: opts.life ?? 0.18,
      startScale: opts.startScale,
      maxScale: opts.maxScale,
    });
  }

  _spawnExplosionFlash(position, scale, isSnow) {
    // Layer 1: White-hot blinding inner flash core
    this._spawnExplosionLayer(position, {
      startColor: isSnow ? 0xffffff : 0xfffce8,
      endColor: isSnow ? 0x9ef0ff : 0xffd166,
      hdrBoost: 3.8,
      endHdrBoost: 2.2,
      startScale: 0.34 * scale,
      maxScale: 1.55 * scale,
      life: 0.11,
      opacity: 1.0,
      fadePow: 1.9,
      yOffset: 0.22,
    });

    // Layer 2: Molten orange-red fireball shell (or icy plasma bloom for snow)
    this._spawnExplosionLayer(position, {
      startColor: isSnow ? 0x7ae8ff : 0xff7b1a,
      endColor: isSnow ? 0x2563eb : 0xd61f08,
      hdrBoost: 2.9,
      endHdrBoost: 1.6,
      startScale: 0.52 * scale,
      maxScale: 2.48 * scale,
      life: 0.24,
      opacity: 0.94,
      fadePow: 1.45,
      yOffset: 0.26,
      vy: 1.45 * scale,
    });
  }

  spawnExplosion(position, scale = 1.0, isSnow = false) {
    if (!this.scene || !position) return;

    const s = Math.max(0.35, scale);
    const px = position.x ?? 0;
    const py = position.y ?? 0;
    const pz = position.z ?? 0;

    // 1. Multi-layer white-hot core + molten orange-red fireball
    this._spawnExplosionFlash(position, s, isSnow);

    // 2. Dual expanding glowing ground shockwave rings (outer blast + hot inner pulse)
    const outerRingColor = isSnow ? 0x5ce1ff : 0xff621a;
    const innerRingColor = isSnow ? 0xe0fbff : 0xffe484;
    this.spawnRing(position, outerRingColor, 4.9 * s);
    this.spawnRing(position, innerRingColor, 3.0 * s);

    // 3. High-velocity glowing ember sparks
    const emberPalette = isSnow
      ? [0xffffff, 0x9ef0ff, 0x38bdf8]
      : [0xfff4b8, 0xffae2b, 0xff4512];
    const emberCount = Math.max(10, Math.min(26, Math.round(15 * s)));
    this._spawnSparks(position, emberPalette, emberCount, 14.5 * Math.sqrt(s), 0.24, 0.46, 0.95 * Math.sqrt(s));

    // 4. Flying debris / ice shards
    const burstColor = isSnow ? 0xd8f3ff : 0xff6b1a;
    const shardCount = Math.max(6, Math.min(22, Math.round(12 * s)));
    this.spawnBurst(position, burstColor, shardCount, 8.4 * Math.sqrt(s));

    // 5. 4-5 stylized smoke / snow-dust puffs
    const puffCount = 4 + (Math.random() < 0.5 ? 1 : 0);
    const puffPalette = isSnow
      ? [0xe0f2fe, 0xf8fafc, 0xbae6fd]
      : [0x475569, 0x64748b, 0x334155];

    for (let i = 0; i < puffCount; i++) {
      const angle = (i / puffCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const dist = (0.28 + Math.random() * 0.42) * s;
      const puffPos = {
        x: px + Math.cos(angle) * dist,
        y: py + 0.12 + Math.random() * 0.25 * s,
        z: pz + Math.sin(angle) * dist,
      };
      const puffColor = puffPalette[i % puffPalette.length];
      this.spawnSmokePuff(puffPos, puffColor, (0.78 + Math.random() * 0.35) * s);
    }
  }

  spawnUpgradeAura(position, radius = 2.6) {
    if (!this.scene || !position) return;

    if (this._upgradeAuras.length >= MAX_UPGRADE_AURAS) {
      const oldest = this._upgradeAuras.shift();
      this._disposeUpgradeAura(oldest);
    }

    const r = Math.max(0.8, radius);
    const px = position.x ?? 0;
    const py = Math.max(BRIDGE_FLOOR_Y, (position.y ?? 0) + 0.07);
    const pz = position.z ?? 0;

    const group = new THREE.Group();
    group.position.set(px, py, pz);

    // 1. Плоское вращающееся вихревое кольцо с золотисто-огненной текстурой и HDR под Bloom
    const auraTex = typeof document !== 'undefined' ? getUpgradeAuraTexture() : null;
    const ringMat = new THREE.MeshBasicMaterial({
      map: auraTex,
      color: new THREE.Color(0xffd24c).multiplyScalar(2.1),
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const ringMesh = new THREE.Mesh(this._auraPlaneGeo, ringMat);
    ringMesh.scale.setScalar(r * 0.48);
    ringMesh.renderOrder = 8;
    group.add(ringMesh);

    // 2. 6 вертикальных золотых лучей-полос, стремительно взлетающих вверх с HDR-свечением
    const rayTex = getUpgradeRayTexture();
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: new THREE.Color(0xffe074).multiplyScalar(2.6),
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const rays = [];
    const rayCount = 6;
    for (let i = 0; i < rayCount; i++) {
      const baseAngle = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const orbitRadius = r * (0.52 + Math.random() * 0.30);

      // Крест из 2 плоскостей, чтобы каждый луч читался объёмно под любым ракурсом камеры
      const rayHolder = new THREE.Group();
      const p1 = new THREE.Mesh(this._auraRayGeo, rayMat);
      const p2 = new THREE.Mesh(this._auraRayGeo, rayMat);
      p2.rotation.y = Math.PI * 0.5;
      rayHolder.add(p1, p2);

      const startY = 0.35 + Math.random() * 0.45;
      rayHolder.position.set(
        Math.cos(baseAngle) * orbitRadius,
        startY,
        Math.sin(baseAngle) * orbitRadius
      );
      rayHolder.rotation.y = baseAngle;
      rayHolder.scale.set(0.85 + Math.random() * 0.35, 0.55 + Math.random() * 0.35, 0.85 + Math.random() * 0.35);
      rayHolder.renderOrder = 9;
      group.add(rayHolder);

      rays.push({
        holder: rayHolder,
        angle: baseAngle,
        orbitRadius,
        startY,
        riseSpeed: 6.4 + Math.random() * 2.8,
        orbitSpeed: 2.2 + Math.random() * 0.9,
        baseWidth: 0.85 + Math.random() * 0.35,
      });
    }

    this.scene.add(group);
    this._upgradeAuras.push({
      group,
      ringMesh,
      ringMat,
      rayMat,
      rays,
      radius: r,
      age: 0,
      life: 0.65,
    });
  }

  addShake(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this._shake = Math.min(MAX_SHAKE, this._shake + amount);
  }

  getShakeOffset() {
    return this._shakeOffset;
  }

  update(dt) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    if (step <= 0) return;

    // Update particles
    const gravity = 20;
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.age += step;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this._particles.splice(i, 1);
        continue;
      }

      p.vy -= gravity * step;
      p.mesh.position.x += p.vx * step;
      p.mesh.position.y += p.vy * step;
      p.mesh.position.z += p.vz * step;

      if (p.mesh.position.y < BRIDGE_FLOOR_Y) {
        p.mesh.position.y = BRIDGE_FLOOR_Y;
        if (Math.abs(p.vy) > 0.8) {
          p.vy = Math.abs(p.vy) * 0.42;
          // Slight tumble kick on asphalt impact
          p.rx *= -0.75;
          p.rz *= -0.75;
        } else {
          p.vy = 0;
        }
        p.vx *= 0.78;
        p.vz *= 0.78;
      }

      p.mesh.rotation.x += p.rx * step;
      p.mesh.rotation.y += p.ry * step;
      p.mesh.rotation.z += p.rz * step;

      const t = p.age / p.life;
      const scale = p.baseScale * Math.max(0.001, 1 - t * t);
      p.mesh.scale.setScalar(scale);
    }

    // Update high-velocity glowing ember & hit sparks
    const sparkGravity = 26;
    for (let i = this._sparks.length - 1; i >= 0; i--) {
      const sp = this._sparks[i];
      sp.age += step;
      if (sp.age >= sp.life) {
        this.scene.remove(sp.mesh);
        this._sparks.splice(i, 1);
        continue;
      }

      sp.vy -= sparkGravity * step;
      sp.vx *= Math.max(0, 1 - step * 1.4);
      sp.vz *= Math.max(0, 1 - step * 1.4);

      sp.mesh.position.x += sp.vx * step;
      sp.mesh.position.y += sp.vy * step;
      sp.mesh.position.z += sp.vz * step;

      if (sp.mesh.position.y < BRIDGE_FLOOR_Y + 0.03) {
        sp.mesh.position.y = BRIDGE_FLOOR_Y + 0.03;
        if (Math.abs(sp.vy) > 1.2) {
          sp.vy = Math.abs(sp.vy) * 0.48;
          sp.vx *= 0.82;
          sp.vz *= 0.82;
        } else {
          sp.vy = 0;
          sp.vx *= 0.72;
          sp.vz *= 0.72;
        }
      }

      const speedSq = sp.vx * sp.vx + sp.vy * sp.vy + sp.vz * sp.vz;
      if (speedSq > 0.04) {
        sp.mesh.lookAt(
          sp.mesh.position.x + sp.vx,
          sp.mesh.position.y + sp.vy,
          sp.mesh.position.z + sp.vz
        );
      }

      const t = sp.age / sp.life;
      const fade = Math.max(0.001, 1 - t * t);
      const thick = sp.baseScale * fade;
      const len = sp.baseScale * sp.lengthStretch * (0.45 + 0.85 * fade);
      sp.mesh.scale.set(thick, thick, len);
    }

    // Update rings
    for (let i = this._rings.length - 1; i >= 0; i--) {
      const r = this._rings[i];
      r.age += step;
      if (r.age >= r.life) {
        this.scene.remove(r.mesh);
        r.material.dispose();
        this._rings.splice(i, 1);
        continue;
      }

      const t = r.age / r.life;
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = 0.3 + (r.maxScale - 0.3) * eased;
      r.mesh.scale.setScalar(scale);
      r.material.opacity = (1 - t) * 0.95;
    }

    // Update floating texts
    for (let i = this._texts.length - 1; i >= 0; i--) {
      const item = this._texts[i];
      item.age += step;
      if (item.age >= item.life) {
        this._disposeTextEntry(item);
        this._texts.splice(i, 1);
        continue;
      }

      const t = item.age / item.life;
      item.sprite.position.y += item.vy * step * (1 - t * 0.45);

      // Quick pop-in during the first 18% of lifetime
      const pop = t < 0.18 ? 0.65 + (t / 0.18) * 0.5 : 1.15 - (t - 0.18) * 0.2;
      item.sprite.scale.set(item.baseScaleX * pop, item.baseScaleY * pop, 1);

      // Fade out smoothly in the second half
      item.material.opacity = t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.55);
    }

    // Update muzzle flashes (60ms bright bloom pop)
    for (let i = this._muzzleFlashes.length - 1; i >= 0; i--) {
      const f = this._muzzleFlashes[i];
      f.age += step;
      if (f.age >= f.life) {
        this.scene.remove(f.group);
        f.material.dispose();
        if (f.coreMaterial) f.coreMaterial.dispose();
        this._muzzleFlashes.splice(i, 1);
        continue;
      }

      const t = f.age / f.life;
      const scale = f.baseScale * (1.38 - t * 0.92);
      f.group.scale.setScalar(scale);
      const alpha = Math.max(0, 1 - t * t);
      f.material.opacity = alpha;
      if (f.coreMaterial) f.coreMaterial.opacity = alpha;
    }

    // Update volumetric smoke / snow-dust puffs
    for (let i = this._smokePuffs.length - 1; i >= 0; i--) {
      const s = this._smokePuffs[i];
      s.age += step;
      if (s.age >= s.life) {
        this.scene.remove(s.mesh);
        s.material.dispose();
        this._smokePuffs.splice(i, 1);
        continue;
      }

      const t = s.age / s.life;
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = s.startScale + (s.endScale - s.startScale) * eased;
      s.mesh.scale.setScalar(scale);

      const drag = 1 - t * 0.6;
      s.mesh.position.x += s.vx * step * drag;
      s.mesh.position.y += s.vy * step * (1 - t * 0.35);
      s.mesh.position.z += s.vz * step * drag;

      s.mesh.rotation.x += s.rx * step;
      s.mesh.rotation.y += s.ry * step;
      s.mesh.rotation.z += s.rz * step;

      s.material.opacity = 0.78 * Math.pow(1 - t, 1.35);
    }

    // Update explosion core & molten fireball spheres
    for (let i = this._explosionSpheres.length - 1; i >= 0; i--) {
      const e = this._explosionSpheres[i];
      e.age += step;
      if (e.age >= e.life) {
        this.scene.remove(e.mesh);
        e.material.dispose();
        this._explosionSpheres.splice(i, 1);
        continue;
      }

      const t = e.age / e.life;
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = e.startScale + (e.maxScale - e.startScale) * eased;
      e.mesh.scale.setScalar(scale);
      if (e.vy) {
        e.mesh.position.y += e.vy * step * (1 - t * 0.5);
      }
      if (e.startColor && e.endColor) {
        e.material.color.copy(e.startColor).lerp(e.endColor, eased);
      }
      e.material.opacity = Math.max(0, (e.baseOpacity ?? 0.98) * Math.pow(1 - t, e.fadePow ?? 1.8));
    }

    // Update golden upgrade auras (0.65s spinning vortex + rising HDR rays)
    for (let i = this._upgradeAuras.length - 1; i >= 0; i--) {
      const a = this._upgradeAuras[i];
      a.age += step;
      if (a.age >= a.life) {
        this._disposeUpgradeAura(a);
        this._upgradeAuras.splice(i, 1);
        continue;
      }

      const t = a.age / a.life;
      const easedOut = 1 - Math.pow(1 - t, 3);

      // Вращение и расширение вихревого кольца
      a.ringMesh.rotation.y += step * 5.2;
      const ringScale = a.radius * (0.48 + 0.88 * easedOut);
      a.ringMesh.scale.setScalar(ringScale);
      const fade = t < 0.16 ? t / 0.16 : Math.pow(Math.max(0, 1 - (t - 0.16) / 0.84), 1.45);
      a.ringMat.opacity = 0.98 * fade;

      // Стремительный взлёт и спиральное закручивание 6 золотых лучей
      a.rayMat.opacity = 0.95 * (t < 0.12 ? t / 0.12 : Math.pow(Math.max(0, 1 - (t - 0.12) / 0.88), 1.35));
      for (let j = 0; j < a.rays.length; j++) {
        const ray = a.rays[j];
        ray.angle += ray.orbitSpeed * step;
        const curRad = ray.orbitRadius * (1 + t * 0.22);
        ray.holder.position.x = Math.cos(ray.angle) * curRad;
        ray.holder.position.z = Math.sin(ray.angle) * curRad;
        ray.holder.position.y = ray.startY + ray.riseSpeed * a.age * (1 - t * 0.22);
        ray.holder.rotation.y = ray.angle;

        const wScale = ray.baseWidth * (1 - t * 0.55);
        const hScale = 0.65 + easedOut * 1.45;
        ray.holder.scale.set(wScale, hScale, wScale);
      }
    }

    // Update camera shake
    if (this._shake > 0.001) {
      this._shake = Math.max(0, this._shake - step * 1.85);
      const mag = this._shake;
      this._shakeOffset.x = (Math.random() * 2 - 1) * mag;
      this._shakeOffset.y = (Math.random() * 2 - 1) * mag;
    } else {
      this._shake = 0;
      this._shakeOffset.x = 0;
      this._shakeOffset.y = 0;
    }
  }

  _disposeTextEntry(item) {
    if (!item) return;
    if (this.scene && item.sprite) {
      this.scene.remove(item.sprite);
    }
    if (item.texture) {
      item.texture.dispose();
    }
    if (item.material) {
      item.material.dispose();
    }
  }

  _disposeUpgradeAura(aura) {
    if (!aura) return;
    if (this.scene && aura.group) {
      this.scene.remove(aura.group);
    }
    if (aura.ringMat) {
      aura.ringMat.dispose();
    }
    if (aura.rayMat) {
      aura.rayMat.dispose();
    }
  }

  clear() {
    for (let i = 0; i < this._particles.length; i++) {
      this.scene.remove(this._particles[i].mesh);
    }
    this._particles.length = 0;

    for (let i = 0; i < this._sparks.length; i++) {
      this.scene.remove(this._sparks[i].mesh);
    }
    this._sparks.length = 0;

    for (let i = 0; i < this._rings.length; i++) {
      this.scene.remove(this._rings[i].mesh);
      this._rings[i].material.dispose();
    }
    this._rings.length = 0;

    for (let i = 0; i < this._texts.length; i++) {
      this._disposeTextEntry(this._texts[i]);
    }
    this._texts.length = 0;

    for (let i = 0; i < this._muzzleFlashes.length; i++) {
      this.scene.remove(this._muzzleFlashes[i].group);
      this._muzzleFlashes[i].material.dispose();
      if (this._muzzleFlashes[i].coreMaterial) {
        this._muzzleFlashes[i].coreMaterial.dispose();
      }
    }
    this._muzzleFlashes.length = 0;

    for (let i = 0; i < this._smokePuffs.length; i++) {
      this.scene.remove(this._smokePuffs[i].mesh);
      this._smokePuffs[i].material.dispose();
    }
    this._smokePuffs.length = 0;

    for (let i = 0; i < this._explosionSpheres.length; i++) {
      this.scene.remove(this._explosionSpheres[i].mesh);
      this._explosionSpheres[i].material.dispose();
    }
    this._explosionSpheres.length = 0;

    for (let i = 0; i < this._upgradeAuras.length; i++) {
      this._disposeUpgradeAura(this._upgradeAuras[i]);
    }
    this._upgradeAuras.length = 0;

    this._shake = 0;
    this._shakeOffset.x = 0;
    this._shakeOffset.y = 0;
  }
}
