import * as THREE from 'three';

const BRIDGE_X_LIMIT = 4.5;
const MAX_DT = 0.05;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function toVec3(pos, fallbackX = 0, fallbackY = 1.2, fallbackZ = -12) {
  if (!pos || typeof pos !== 'object') {
    return new THREE.Vector3(fallbackX, fallbackY, fallbackZ);
  }
  return new THREE.Vector3(
    Number.isFinite(pos.x) ? pos.x : fallbackX,
    Number.isFinite(pos.y) ? pos.y : fallbackY,
    Number.isFinite(pos.z) ? pos.z : fallbackZ
  );
}

function evalCubicBezier(p0, p1, p2, p3, t, out) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  const c1 = 3 * uu * t;
  const c2 = 3 * u * tt;

  out.set(
    uuu * p0.x + c1 * p1.x + c2 * p2.x + ttt * p3.x,
    uuu * p0.y + c1 * p1.y + c2 * p2.y + ttt * p3.y,
    uuu * p0.z + c1 * p1.z + c2 * p2.z + ttt * p3.z
  );
  return out;
}

/**
 * Dramatic, mobile-friendly 3D VFX system for Legendary & Mythic heroes
 * in Last Bridge: Squad Shooter (bridge along -Z, X in [-4.5, 4.5], Y >= 0).
 */
export function createLegendaryVfxSystem(scene) {
  const activeEffects = [];
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();

  // --- Shared reusable geometries (never disposed per-effect) ---
  const rocketWarheadGeo = new THREE.ConeGeometry(0.11, 0.28, 7);
  rocketWarheadGeo.rotateX(Math.PI / 2);

  const rocketBodyGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.44, 8);
  rocketBodyGeo.rotateX(Math.PI / 2);

  const rocketFinVGeo = new THREE.BoxGeometry(0.03, 0.38, 0.18);
  const rocketFinHGeo = new THREE.BoxGeometry(0.38, 0.03, 0.18);

  const rocketFlameGeo = new THREE.ConeGeometry(0.095, 0.36, 6);
  rocketFlameGeo.rotateX(-Math.PI / 2);

  const trailSphereGeo = new THREE.SphereGeometry(0.11, 6, 5);

  const shockRingGeo = new THREE.RingGeometry(0.58, 1.0, 24);
  shockRingGeo.rotateX(-Math.PI / 2);

  const tiltedRingGeo = new THREE.RingGeometry(0.62, 1.0, 24);
  const flashSphereGeo = new THREE.SphereGeometry(0.55, 10, 8);

  const beamCoreGeo = new THREE.CylinderGeometry(0.55, 0.72, 48, 12, 1, true);
  const beamAuraGeo = new THREE.CylinderGeometry(1.45, 1.85, 48, 14, 1, true);

  const beamGroundGlowGeo = new THREE.CircleGeometry(2.5, 20);
  beamGroundGlowGeo.rotateX(-Math.PI / 2);

  const magmaOuterGeo = new THREE.PlaneGeometry(3.4, 1);
  magmaOuterGeo.rotateX(-Math.PI / 2);

  const magmaInnerGeo = new THREE.PlaneGeometry(1.25, 1);
  magmaInnerGeo.rotateX(-Math.PI / 2);

  const vortexCoreGeo = new THREE.SphereGeometry(0.82, 16, 12);
  const vortexHaloGeo = new THREE.SphereGeometry(1.12, 14, 10);
  const vortexTorusMainGeo = new THREE.TorusGeometry(1.65, 0.16, 10, 28);
  const vortexTorusOuterGeo = new THREE.TorusGeometry(2.25, 0.07, 8, 28);
  const debrisGeo = new THREE.OctahedronGeometry(0.14, 0);

  // --- Shared static materials (reused across rockets for zero GC churn) ---
  const rocketWarheadMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.75,
    metalness: 0.35,
    roughness: 0.3,
  });

  const rocketBodyMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.85,
    roughness: 0.22,
  });

  const rocketFinMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.7,
    roughness: 0.4,
  });

  const rocketFlameMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // --- Pooled PointLights for dramatic flashes (reused, detached when idle) ---
  const lightPool = [
    new THREE.PointLight(0xf43f5e, 0, 24, 1.6),
    new THREE.PointLight(0xf43f5e, 0, 24, 1.6),
  ];
  const lightInUse = [false, false];

  function acquirePointLight(colorHex, intensity, distance, position) {
    for (let i = 0; i < lightPool.length; i++) {
      if (!lightInUse[i]) {
        lightInUse[i] = true;
        const light = lightPool[i];
        light.color.setHex(colorHex);
        light.intensity = intensity;
        light.distance = distance;
        light.position.copy(position);
        scene.add(light);
        return i;
      }
    }
    return -1;
  }

  function releasePointLight(index) {
    if (index < 0 || index >= lightPool.length) return;
    const light = lightPool[index];
    light.intensity = 0;
    if (light.parent) {
      light.parent.remove(light);
    }
    lightInUse[index] = false;
  }

  // --- Helper: expanding shockwave ring ---
  function spawnShockwaveRing({
    position,
    color,
    startScale = 0.35,
    endScale = 2.8,
    duration = 0.34,
    delay = 0,
    opacity = 0.95,
    tilted = false,
    rotation = null,
  }) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(tilted ? tiltedRingGeo : shockRingGeo, mat);
    mesh.position.copy(position);
    if (rotation) {
      mesh.rotation.copy(rotation);
    }
    mesh.scale.setScalar(startScale);
    mesh.visible = delay <= 0;
    scene.add(mesh);

    let age = -delay;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        if (age < 0) return true;
        mesh.visible = true;
        const p = age / duration;
        if (p >= 1) return false;
        const eased = 1 - (1 - p) * (1 - p);
        const s = startScale + (endScale - startScale) * eased;
        mesh.scale.setScalar(s);
        mat.opacity = opacity * (1 - p) * (1 - p * 0.35);
        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
      },
    });
  }

  // --- Helper: expanding/fading flash sphere ---
  function spawnFlashSphere({
    position,
    color,
    startScale = 0.4,
    endScale = 1.9,
    duration = 0.25,
    opacity = 0.95,
    additive = true,
  }) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(flashSphereGeo, mat);
    mesh.position.copy(position);
    mesh.scale.setScalar(startScale);
    scene.add(mesh);

    let age = 0;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        const p = age / duration;
        if (p >= 1) return false;
        const eased = 1 - Math.pow(1 - p, 2);
        mesh.scale.setScalar(startScale + (endScale - startScale) * eased);
        mat.opacity = opacity * (1 - p);
        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
      },
    });
  }

  // --- Helper: rocket trail puff ---
  function spawnTrailPuff(position, isFlame) {
    const mat = new THREE.MeshBasicMaterial({
      color: isFlame ? 0xfb923c : 0x78716c,
      transparent: true,
      opacity: isFlame ? 0.85 : 0.48,
      blending: isFlame ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(trailSphereGeo, mat);
    mesh.position.copy(position);
    const baseScale = isFlame ? 0.95 : 1.15;
    mesh.scale.setScalar(baseScale);
    scene.add(mesh);

    const duration = isFlame ? 0.2 : 0.28;
    let age = 0;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        const p = age / duration;
        if (p >= 1) return false;
        const s = isFlame
          ? baseScale * (1 - p * 0.55)
          : baseScale * (1 + p * 1.15);
        mesh.scale.setScalar(s);
        mesh.position.y += dt * (isFlame ? 0.2 : 0.55);
        mat.opacity = (isFlame ? 0.85 : 0.48) * (1 - p);
        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
      },
    });
  }

  function buildRocketMesh() {
    const group = new THREE.Group();

    const warhead = new THREE.Mesh(rocketWarheadGeo, rocketWarheadMat);
    warhead.position.z = 0.34;
    group.add(warhead);

    const body = new THREE.Mesh(rocketBodyGeo, rocketBodyMat);
    group.add(body);

    const finV = new THREE.Mesh(rocketFinVGeo, rocketFinMat);
    finV.position.z = -0.16;
    group.add(finV);

    const finH = new THREE.Mesh(rocketFinHGeo, rocketFinMat);
    finH.position.z = -0.16;
    group.add(finH);

    const flame = new THREE.Mesh(rocketFlameGeo, rocketFlameMat);
    flame.position.z = -0.38;
    group.add(flame);

    return { group, flame };
  }

  // =========================================================================
  // 1. Legendary Титан-X: spawnRocketBarrage(origin, targets)
  // =========================================================================
  function spawnRocketBarrage(origin, targets) {
    const start = toVec3(origin, 0, 1.6, 0);
    const validTargets = Array.isArray(targets)
      ? targets.filter((t) => t && typeof t === 'object')
      : [];

    const count = 6;

    for (let i = 0; i < count; i++) {
      let end;
      if (validTargets.length > 0) {
        const baseTarget = toVec3(validTargets[i % validTargets.length], 0, 0.7, start.z - 16);
        if (i >= validTargets.length) {
          const jitterAngle = (i * 2.39996) % (Math.PI * 2);
          baseTarget.x = clamp(baseTarget.x + Math.cos(jitterAngle) * 0.65, -BRIDGE_X_LIMIT + 0.2, BRIDGE_X_LIMIT - 0.2);
          baseTarget.z += Math.sin(jitterAngle) * 0.75;
        }
        end = baseTarget;
      } else {
        const spreadX = clamp(((i - 2.5) / 2.5) * 3.1, -BRIDGE_X_LIMIT + 0.3, BRIDGE_X_LIMIT - 0.3);
        end = new THREE.Vector3(spreadX, 0.4, start.z - 15 - (i % 3) * 2.2);
      }

      const fan = (i - 2.5) / 2.5; // -1 .. +1
      const p0 = start.clone();
      const p1 = new THREE.Vector3(
        clamp(start.x + fan * 3.1, -BRIDGE_X_LIMIT - 1.2, BRIDGE_X_LIMIT + 1.2),
        start.y + 3.4 + (i % 2) * 1.15,
        start.z - 2.4
      );
      const p2 = new THREE.Vector3(
        clamp(end.x + fan * 1.1, -BRIDGE_X_LIMIT - 0.6, BRIDGE_X_LIMIT + 0.6),
        Math.max(end.y, 1.0) + 4.0 + ((i + 1) % 2) * 0.9,
        THREE.MathUtils.lerp(start.z, end.z, 0.68)
      );
      const p3 = end;

      const { group, flame } = buildRocketMesh();
      group.position.copy(p0);
      const delay = i * 0.022;
      const flightDuration = 0.4 + (i % 3) * 0.022;
      group.visible = delay <= 0;
      scene.add(group);

      let age = -delay;
      let trailAccum = 0;
      let trailToggle = i % 2 === 0;
      let disposed = false;

      activeEffects.push({
        update(dt) {
          age += dt;
          if (age < 0) return true;
          group.visible = true;

          const t = age / flightDuration;
          if (t >= 1) {
            const impactRingPos = new THREE.Vector3(p3.x, Math.max(0.08, p3.y * 0.15), p3.z);
            spawnShockwaveRing({
              position: impactRingPos,
              color: 0xfb923c,
              startScale: 0.35,
              endScale: 2.7,
              duration: 0.32,
              opacity: 0.95,
            });
            spawnFlashSphere({
              position: p3.clone(),
              color: 0xfef08a,
              startScale: 0.45,
              endScale: 1.9,
              duration: 0.24,
              opacity: 1.0,
            });
            spawnFlashSphere({
              position: p3.clone(),
              color: 0xf97316,
              startScale: 0.3,
              endScale: 2.3,
              duration: 0.3,
              opacity: 0.72,
            });
            return false;
          }

          evalCubicBezier(p0, p1, p2, p3, t, tmpA);
          evalCubicBezier(p0, p1, p2, p3, Math.min(1, t + 0.025), tmpB);

          group.position.copy(tmpA);
          if (tmpA.distanceToSquared(tmpB) > 1e-6) {
            group.lookAt(tmpB);
          }

          flame.scale.set(
            0.85 + Math.random() * 0.3,
            0.85 + Math.random() * 0.3,
            0.8 + Math.random() * 0.65
          );

          trailAccum += dt;
          if (trailAccum >= 0.03) {
            trailAccum = 0;
            tmpDir.subVectors(tmpA, tmpB).normalize();
            const tailPos = tmpA.clone().addScaledVector(tmpDir, 0.34);
            spawnTrailPuff(tailPos, trailToggle);
            trailToggle = !trailToggle;
          }

          return true;
        },
        dispose() {
          if (disposed) return;
          disposed = true;
          scene.remove(group);
        },
      });
    }
  }

  // =========================================================================
  // 2. Legendary Валькирия: spawnChainLightning(origin, targets)
  // =========================================================================
  function spawnChainLightning(origin, targets) {
    if (!Array.isArray(targets) || targets.length === 0) return;

    const start = toVec3(origin, 0, 1.5, 0);
    const chainPoints = [start];
    const maxTargets = Math.min(targets.length, 5);
    for (let i = 0; i < maxTargets; i++) {
      if (targets[i] && typeof targets[i] === 'object') {
        chainPoints.push(toVec3(targets[i], 0, 1.0, start.z - 8 - i * 3));
      }
    }
    if (chainPoints.length < 2) return;

    const segmentsPerHop = 8;
    const hops = chainPoints.length - 1;
    const vertexCount = hops * segmentsPerHop + 1;

    const outerPositions = new Float32Array(vertexCount * 3);
    const corePositions = new Float32Array(vertexCount * 3);

    function fillLightningBuffers() {
      let writeIdx = 0;
      for (let h = 0; h < hops; h++) {
        const a = chainPoints[h];
        const b = chainPoints[h + 1];
        const dist = a.distanceTo(b);
        const ampOuter = clamp(dist * 0.14, 0.24, 0.72);
        const ampCore = ampOuter * 0.52;

        const startSeg = h === 0 ? 0 : 1;
        for (let s = startSeg; s <= segmentsPerHop; s++) {
          const frac = s / segmentsPerHop;
          const bx = a.x + (b.x - a.x) * frac;
          const by = a.y + (b.y - a.y) * frac;
          const bz = a.z + (b.z - a.z) * frac;

          const isEndpoint = s === 0 || s === segmentsPerHop;
          const envelope = isEndpoint ? 0 : Math.sin(frac * Math.PI);

          const jx = (Math.random() - 0.5) * 2 * envelope;
          const jy = (Math.random() - 0.5) * 2 * envelope;
          const jz = (Math.random() - 0.5) * 2 * envelope;

          const o = writeIdx * 3;
          outerPositions[o] = bx + jx * ampOuter;
          outerPositions[o + 1] = Math.max(0.1, by + jy * ampOuter);
          outerPositions[o + 2] = bz + jz * ampOuter;

          corePositions[o] = bx + jx * ampCore;
          corePositions[o + 1] = Math.max(0.1, by + jy * ampCore);
          corePositions[o + 2] = bz + jz * ampCore;

          writeIdx++;
        }
      }
    }

    fillLightningBuffers();

    const outerGeo = new THREE.BufferGeometry();
    const outerAttr = new THREE.BufferAttribute(outerPositions, 3);
    outerGeo.setAttribute('position', outerAttr);

    const coreGeo = new THREE.BufferGeometry();
    const coreAttr = new THREE.BufferAttribute(corePositions, 3);
    coreGeo.setAttribute('position', coreAttr);

    const outerMat = new THREE.LineBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const coreMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outerLine = new THREE.Line(outerGeo, outerMat);
    const coreLine = new THREE.Line(coreGeo, coreMat);
    outerLine.frustumCulled = false;
    coreLine.frustumCulled = false;
    scene.add(outerLine);
    scene.add(coreLine);

    // Crackling electric flash spheres at each hit target
    const duration = 0.35;
    const hitFlashes = [];
    for (let i = 1; i < chainPoints.length; i++) {
      const fMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x67e8f9 : 0xfde047,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fMesh = new THREE.Mesh(flashSphereGeo, fMat);
      fMesh.position.copy(chainPoints[i]);
      fMesh.scale.setScalar(0.65);
      scene.add(fMesh);
      hitFlashes.push({ mesh: fMesh, mat: fMat });
    }

    let age = 0;
    let jitterAccum = 0;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        const p = age / duration;
        if (p >= 1) return false;

        jitterAccum += dt;
        if (jitterAccum >= 0.045) {
          jitterAccum = 0;
          fillLightningBuffers();
          outerAttr.needsUpdate = true;
          coreAttr.needsUpdate = true;
        }

        const flicker = 0.72 + Math.random() * 0.28;
        const fade = p < 0.65 ? 1 : (1 - p) / 0.35;
        outerMat.opacity = 0.98 * fade * flicker;
        coreMat.opacity = 1.0 * fade;

        for (let i = 0; i < hitFlashes.length; i++) {
          const hf = hitFlashes[i];
          const pulse = (0.55 + Math.random() * 0.75) * (1 - p * 0.5);
          hf.mesh.scale.setScalar(pulse);
          hf.mat.opacity = 0.95 * fade * flicker;
        }

        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(outerLine);
        scene.remove(coreLine);
        outerGeo.dispose();
        coreGeo.dispose();
        outerMat.dispose();
        coreMat.dispose();
        for (let i = 0; i < hitFlashes.length; i++) {
          scene.remove(hitFlashes[i].mesh);
          hitFlashes[i].mat.dispose();
        }
      },
    });
  }

  // =========================================================================
  // 3. Mythic Омега-Зеро: spawnOrbitalBeam(targetPos, bridgeZSpan = 36)
  // =========================================================================
  function spawnOrbitalBeam(targetPos, bridgeZSpan = 36) {
    const target = toVec3(targetPos, 0, 0, -16);
    const span = Number.isFinite(bridgeZSpan) && bridgeZSpan > 0 ? bridgeZSpan : 36;
    const duration = 0.95;
    const slamDuration = 0.1;

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(beamCoreGeo, coreMat);
    coreMesh.position.set(target.x, 48, target.z);
    coreMesh.scale.set(1, 0.02, 1);
    scene.add(coreMesh);

    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraMesh = new THREE.Mesh(beamAuraGeo, auraMat);
    auraMesh.position.set(target.x, 48, target.z);
    auraMesh.scale.set(1, 0.02, 1);
    scene.add(auraMesh);

    const groundGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundGlowMesh = new THREE.Mesh(beamGroundGlowGeo, groundGlowMat);
    groundGlowMesh.position.set(target.x, 0.08, target.z);
    scene.add(groundGlowMesh);

    const magmaOuterMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const magmaOuterMesh = new THREE.Mesh(magmaOuterGeo, magmaOuterMat);
    magmaOuterMesh.position.set(target.x, 0.06, target.z);
    magmaOuterMesh.scale.set(1, 1, span);
    scene.add(magmaOuterMesh);

    const magmaInnerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const magmaInnerMesh = new THREE.Mesh(magmaInnerGeo, magmaInnerMat);
    magmaInnerMesh.position.set(target.x, 0.065, target.z);
    magmaInnerMesh.scale.set(1, 1, span);
    scene.add(magmaInnerMesh);

    // 3 expanding horizontal energy shockwave rings along the road
    const ringOffsets = [0, -span * 0.16, span * 0.16];
    for (let i = 0; i < 3; i++) {
      spawnShockwaveRing({
        position: new THREE.Vector3(target.x, 0.09 + i * 0.01, target.z + ringOffsets[i]),
        color: i === 0 ? 0xfda4af : 0xf43f5e,
        startScale: 0.6,
        endScale: 5.8 + i * 0.85,
        duration: 0.56,
        delay: slamDuration * 0.7 + i * 0.085,
        opacity: 0.95,
      });
    }

    const lightIdx = acquirePointLight(
      0xf43f5e,
      14,
      26,
      new THREE.Vector3(target.x, 3.2, target.z)
    );

    let age = 0;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        const p = age / duration;
        if (p >= 1) return false;

        if (age < slamDuration) {
          const sp = clamp(age / slamDuration, 0.02, 1);
          const eased = 1 - (1 - sp) * (1 - sp);
          const h = 48 * eased;
          coreMesh.scale.set(1.15, eased, 1.15);
          coreMesh.position.y = 48 - h * 0.5;
          auraMesh.scale.set(1.25, eased, 1.25);
          auraMesh.position.y = 48 - h * 0.5;
        } else {
          const postP = (age - slamDuration) / (duration - slamDuration);
          const pulse = 1 + Math.sin(age * 46) * 0.09;
          const beamFade = clamp(1 - Math.pow(postP, 1.25), 0, 1);
          const radiusScale = Math.max(0.08, (1 - postP * 0.72) * pulse);

          coreMesh.position.y = 24;
          auraMesh.position.y = 24;
          coreMesh.scale.set(radiusScale, 1, radiusScale);
          auraMesh.scale.set(radiusScale * 1.15, 1, radiusScale * 1.15);

          coreMat.opacity = 0.98 * beamFade;
          auraMat.opacity = 0.76 * beamFade;

          groundGlowMesh.scale.setScalar(1.0 + postP * 0.85);
          groundGlowMat.opacity = 0.9 * beamFade;

          const magmaFade = clamp(1 - postP * postP, 0, 1);
          magmaOuterMat.opacity = 0.72 * magmaFade;
          magmaInnerMat.opacity = 0.62 * beamFade;
        }

        if (lightIdx >= 0) {
          const lightFade = p < 0.25 ? 1 : clamp(1 - (p - 0.25) / 0.55, 0, 1);
          lightPool[lightIdx].intensity = 14 * lightFade;
        }

        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(coreMesh);
        scene.remove(auraMesh);
        scene.remove(groundGlowMesh);
        scene.remove(magmaOuterMesh);
        scene.remove(magmaInnerMesh);
        coreMat.dispose();
        auraMat.dispose();
        groundGlowMat.dispose();
        magmaOuterMat.dispose();
        magmaInnerMat.dispose();
        releasePointLight(lightIdx);
      },
    });
  }

  // =========================================================================
  // 4. Mythic Левиафан-Прайм: spawnGravityVortex(centerPos)
  // =========================================================================
  function spawnGravityVortex(centerPos) {
    const center = toVec3(centerPos, 0, 1.5, -14);
    center.y = Math.max(center.y, 1.35);

    const spiralDuration = 1.1;
    const root = new THREE.Group();
    root.position.copy(center);
    scene.add(root);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x0f051d,
      transparent: true,
      opacity: 0.98,
    });
    const coreMesh = new THREE.Mesh(vortexCoreGeo, coreMat);
    root.add(coreMesh);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(vortexHaloGeo, haloMat);
    root.add(haloMesh);

    const torusMainMat = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const torusMain = new THREE.Mesh(vortexTorusMainGeo, torusMainMat);
    torusMain.rotation.set(1.05, 0.35, 0.25);
    root.add(torusMain);

    const torusOuterMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const torusOuter = new THREE.Mesh(vortexTorusOuterGeo, torusOuterMat);
    torusOuter.rotation.set(0.82, -0.45, -0.3);
    root.add(torusOuter);

    // 18 orbiting glowing debris particles that spiral inward
    const debrisCount = 18;
    const debrisColors = [0xec4899, 0x2dd4bf, 0xe879f9];
    const debrisMaterials = debrisColors.map(
      (hex) =>
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
    );

    const debrisList = [];
    for (let i = 0; i < debrisCount; i++) {
      const mesh = new THREE.Mesh(debrisGeo, debrisMaterials[i % debrisMaterials.length]);
      const angle = (i / debrisCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const startRadius = 2.6 + (i % 4) * 0.45 + Math.random() * 0.35;
      const startY = (Math.random() - 0.5) * 1.9;
      const angularSpeed = 3.2 + (i % 5) * 0.55;
      const scale = 0.75 + (i % 3) * 0.28;
      mesh.scale.setScalar(scale);
      root.add(mesh);
      debrisList.push({ mesh, angle, startRadius, startY, angularSpeed, scale });
    }

    let age = 0;
    let disposed = false;

    activeEffects.push({
      update(dt) {
        age += dt;
        const p = age / spiralDuration;

        if (p >= 1) {
          // Implosion burst: bright cyan-magenta shockwave rings + core flash
          spawnShockwaveRing({
            position: new THREE.Vector3(center.x, 0.12, center.z),
            color: 0x2dd4bf,
            startScale: 0.45,
            endScale: 5.2,
            duration: 0.4,
            opacity: 0.98,
          });
          spawnShockwaveRing({
            position: center.clone(),
            color: 0xec4899,
            startScale: 0.35,
            endScale: 4.4,
            duration: 0.36,
            opacity: 0.95,
            tilted: true,
            rotation: new THREE.Euler(0.9, 0.3, 0.2),
          });
          spawnFlashSphere({
            position: center.clone(),
            color: 0x2dd4bf,
            startScale: 0.5,
            endScale: 2.8,
            duration: 0.26,
            opacity: 1.0,
          });
          spawnFlashSphere({
            position: center.clone(),
            color: 0xec4899,
            startScale: 0.35,
            endScale: 3.4,
            duration: 0.34,
            opacity: 0.75,
          });
          return false;
        }

        // Collapse scale cleanly in final 12% right before implosion
        const collapse = p > 0.88 ? clamp(1 - (p - 0.88) / 0.12, 0.05, 1) : 1;
        const pulse = 1 + Math.sin(age * 16) * 0.07;

        coreMesh.rotation.y += dt * 3.8;
        coreMesh.rotation.x += dt * 1.7;
        coreMesh.scale.setScalar(pulse * collapse);

        haloMesh.scale.setScalar((1.0 + Math.sin(age * 12) * 0.12) * collapse);
        haloMat.opacity = (0.38 + p * 0.32) * collapse;

        const spinBoost = 1 + p * 2.6;
        torusMain.rotation.z += dt * 4.5 * spinBoost;
        torusMain.scale.setScalar((1.05 - p * 0.38) * collapse);

        torusOuter.rotation.z -= dt * 6.0 * spinBoost;
        torusOuter.scale.setScalar((1.05 - p * 0.45) * collapse);

        const radiusFactor = Math.max(0.06, 1 - p * p);
        for (let i = 0; i < debrisList.length; i++) {
          const d = debrisList[i];
          d.angle += dt * d.angularSpeed * (1 + p * 2.8);
          const r = d.startRadius * radiusFactor;
          d.mesh.position.set(
            Math.cos(d.angle) * r,
            d.startY * radiusFactor,
            Math.sin(d.angle) * r
          );
          d.mesh.rotation.x += dt * 5.0;
          d.mesh.rotation.y += dt * 6.5;
          d.mesh.scale.setScalar(d.scale * (0.45 + 0.55 * radiusFactor) * collapse);
        }

        return true;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        coreMat.dispose();
        haloMat.dispose();
        torusMainMat.dispose();
        torusOuterMat.dispose();
        for (let i = 0; i < debrisMaterials.length; i++) {
          debrisMaterials[i].dispose();
        }
      },
    });
  }

  // =========================================================================
  // 5. update(dt) & 6. clear()
  // =========================================================================
  function update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const step = Math.min(dt, MAX_DT);

    for (let i = activeEffects.length - 1; i >= 0; i--) {
      const effect = activeEffects[i];
      const alive = effect.update(step);
      if (!alive) {
        effect.dispose();
        activeEffects.splice(i, 1);
      }
    }
  }

  function clear() {
    for (let i = activeEffects.length - 1; i >= 0; i--) {
      activeEffects[i].dispose();
    }
    activeEffects.length = 0;

    for (let i = 0; i < lightPool.length; i++) {
      releasePointLight(i);
    }
  }

  return {
    spawnRocketBarrage,
    spawnChainLightning,
    spawnOrbitalBeam,
    spawnGravityVortex,
    update,
    clear,
  };
}
