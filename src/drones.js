import * as THREE from 'three';

export const DRONE_ROLES = ['assault', 'bomber', 'shield'];

const MAX_DRONES = 4;
const ASSAULT_COOLDOWN = 0.42;
const ASSAULT_RANGE = 28;
const ASSAULT_BEHIND_MARGIN = 2;
const ASSAULT_DAMAGE_MULT = 0.85;
const ASSAULT_TRACER_DURATION = 0.12;

const BOMBER_COOLDOWN = 2.4;
const BOMBER_RANGE = 30;
const BOMBER_BEHIND_MARGIN = 2;
const BOMBER_FLIGHT_TIME = 0.4;
const BOMBER_SPLASH_RADIUS = 3.4;
const BOMBER_DAMAGE_MULT = 2.6;

const ROLE_COLORS = {
  assault: 0x38bdf8,
  bomber: 0xf59e0b,
  shield: 0x2dd4bf,
};

function getEntityPos(entity) {
  if (!entity) return null;
  if (typeof entity.x === 'number' && typeof entity.z === 'number') {
    return {
      x: entity.x,
      y: typeof entity.y === 'number' ? entity.y : 0,
      z: entity.z,
    };
  }
  const src =
    entity.pos ||
    entity.position ||
    (entity.group && entity.group.position) ||
    (entity.mesh && entity.mesh.position);
  if (src && typeof src.x === 'number' && typeof src.z === 'number') {
    return {
      x: src.x,
      y: typeof src.y === 'number' ? src.y : 0,
      z: src.z,
    };
  }
  return null;
}

function isEntityAlive(entity) {
  if (!entity) return false;
  if (entity.alive === false) return false;
  if (typeof entity.hp === 'number' && entity.hp <= 0) return false;
  return true;
}

function isTargetableHazard(hazard) {
  if (!isEntityAlive(hazard)) return false;
  if (hazard.kind === 'explosive_barrel' || hazard.kind === 'enemy_turret') {
    return hazard.destructible !== false;
  }
  return false;
}

function isInAheadRange(targetPos, squadCenter, maxAhead, behindMargin) {
  return (
    targetPos.z < squadCenter.z + behindMargin &&
    targetPos.z > squadCenter.z - maxAhead
  );
}

function distSq2D(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && !child.userData?.sharedGeometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      if (Array.isArray(child.material)) {
        for (let i = 0; i < child.material.length; i++) {
          if (!child.userData?.sharedMaterial) child.material[i].dispose();
        }
      } else if (!child.userData?.sharedMaterial) {
        child.material.dispose();
      }
    }
  });
}

export function createDroneSystem(scene) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'DroneSquadronRoot';

  let rootAttached = false;
  function ensureRootAttached() {
    if (scene && !rootAttached) {
      scene.add(rootGroup);
      rootAttached = true;
    }
  }

  // Shared geometries for transient VFX (marked shared so disposeObject3D skips them)
  const sharedLaserGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6, 1, true);
  sharedLaserGeo.rotateX(Math.PI / 2);

  const sharedLaserCoreGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 5, 1, true);
  sharedLaserCoreGeo.rotateX(Math.PI / 2);

  const sharedMissileBodyGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6);
  sharedMissileBodyGeo.rotateX(Math.PI / 2);

  const sharedMissileNoseGeo = new THREE.ConeGeometry(0.06, 0.16, 6);
  sharedMissileNoseGeo.rotateX(Math.PI / 2);

  const sharedMissileGlowGeo = new THREE.SphereGeometry(0.09, 6, 6);

  const sharedRingGeo = new THREE.RingGeometry(0.72, 1.0, 28);
  sharedRingGeo.rotateX(-Math.PI / 2);

  const sharedShatterGeo = new THREE.IcosahedronGeometry(1.0, 1);

  // Configuration & runtime state
  let config = {
    baseCount: 0,
    damageMult: 1,
    shieldCooldown: 14,
  };

  let drones = [];
  let tracers = [];
  let missiles = [];
  let rings = [];

  let nextRoleIndex = 0;
  let elapsed = 0;
  let shieldReady = true;
  let shieldTimer = 0;
  let lastSquadCenter = { x: 0, z: 0 };

  // Aegis Shield Dome (created on demand when a shield drone is active)
  let shieldDomeGroup = null;
  let shieldShellMat = null;
  let shieldWireMat = null;
  let shieldBaseRingMat = null;
  let shieldRechargeMat = null;
  let shieldRechargeMesh = null;

  function buildShieldDome() {
    if (shieldDomeGroup) return shieldDomeGroup;

    const group = new THREE.Group();
    group.name = 'AegisShieldDome';

    const domeRadius = 2.65;

    // Translucent hemisphere shell
    const shellGeo = new THREE.IcosahedronGeometry(domeRadius, 2);
    shieldShellMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shieldShellMat);
    shellMesh.scale.set(1, 0.72, 1);
    shellMesh.position.y = 0.85;
    group.add(shellMesh);

    // Hexagonal / triangulated glowing wireframe cage
    const wireGeo = new THREE.IcosahedronGeometry(domeRadius * 1.015, 1);
    shieldWireMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wireMesh = new THREE.Mesh(wireGeo, shieldWireMat);
    wireMesh.scale.set(1, 0.72, 1);
    wireMesh.position.y = 0.85;
    group.userData.wireMesh = wireMesh;
    group.add(wireMesh);

    // Bright ground perimeter ring
    const baseRingGeo = new THREE.RingGeometry(domeRadius * 0.92, domeRadius * 1.04, 36);
    baseRingGeo.rotateX(-Math.PI / 2);
    shieldBaseRingMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, shieldBaseRingMat);
    baseRing.position.y = 0.08;
    group.add(baseRing);

    // Subtle ground recharge indicator ring (shown only while recharging)
    const rechargeGeo = new THREE.RingGeometry(domeRadius * 0.86, domeRadius * 0.93, 32);
    rechargeGeo.rotateX(-Math.PI / 2);
    shieldRechargeMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    shieldRechargeMesh = new THREE.Mesh(rechargeGeo, shieldRechargeMat);
    shieldRechargeMesh.position.y = 0.06;
    shieldRechargeMesh.visible = false;

    group.userData.activeShell = shellMesh;
    group.userData.baseRing = baseRing;
    group.visible = false;

    ensureRootAttached();
    rootGroup.add(group);
    rootGroup.add(shieldRechargeMesh);
    shieldDomeGroup = group;
    return group;
  }

  function buildDroneMesh(role) {
    const colorHex = ROLE_COLORS[role] || ROLE_COLORS.assault;
    const group = new THREE.Group();
    group.name = `Drone_${role}`;

    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.32,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.65,
      roughness: 0.45,
    });
    const ledMat = new THREE.MeshBasicMaterial({
      color: colorHex,
    });
    const rotorDiscMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bladeMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.65,
    });

    // Central aerodynamic chassis
    const bodyGeo = new THREE.BoxGeometry(0.46, 0.15, 0.62);
    const bodyMesh = new THREE.Mesh(bodyGeo, gunmetalMat);
    group.add(bodyMesh);

    // Top beveled avionics canopy
    const canopyGeo = new THREE.CylinderGeometry(0.14, 0.23, 0.1, 6);
    const canopyMesh = new THREE.Mesh(canopyGeo, darkTrimMat);
    canopyMesh.position.set(0, 0.11, -0.02);
    group.add(canopyMesh);

    // Role-colored glowing LED strips along fuselage flanks & nose
    const sideLedGeo = new THREE.BoxGeometry(0.035, 0.04, 0.46);
    const leftLed = new THREE.Mesh(sideLedGeo, ledMat);
    leftLed.position.set(-0.24, 0.01, 0);
    group.add(leftLed);

    const rightLed = new THREE.Mesh(sideLedGeo, ledMat);
    rightLed.position.set(0.24, 0.01, 0);
    group.add(rightLed);

    const noseLedGeo = new THREE.BoxGeometry(0.26, 0.04, 0.04);
    const noseLed = new THREE.Mesh(noseLedGeo, ledMat);
    noseLed.position.set(0, 0.0, -0.32);
    group.add(noseLed);

    // Role-specific tactical hardpoints
    if (role === 'assault') {
      const barrelGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6);
      barrelGeo.rotateX(Math.PI / 2);
      const bLeft = new THREE.Mesh(barrelGeo, darkTrimMat);
      bLeft.position.set(-0.11, -0.1, -0.22);
      const bRight = new THREE.Mesh(barrelGeo, darkTrimMat);
      bRight.position.set(0.11, -0.1, -0.22);
      group.add(bLeft, bRight);
    } else if (role === 'bomber') {
      const podGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.32, 8);
      podGeo.rotateX(Math.PI / 2);
      const pLeft = new THREE.Mesh(podGeo, darkTrimMat);
      pLeft.position.set(-0.28, -0.09, -0.02);
      const pRight = new THREE.Mesh(podGeo, darkTrimMat);
      pRight.position.set(0.28, -0.09, -0.02);
      group.add(pLeft, pRight);
    } else if (role === 'shield') {
      const emitterGeo = new THREE.TorusGeometry(0.16, 0.032, 6, 16);
      emitterGeo.rotateX(Math.PI / 2);
      const emitter = new THREE.Mesh(emitterGeo, ledMat);
      emitter.position.set(0, -0.11, 0);
      group.add(emitter);
    }

    // 4 angled quadcopter arms + spinning rotors + nav tips
    const rotors = [];
    const armAngles = [
      Math.PI * 0.25,
      Math.PI * 0.75,
      -Math.PI * 0.25,
      -Math.PI * 0.75,
    ];
    const armLength = 0.56;
    const armGeo = new THREE.BoxGeometry(0.065, 0.045, armLength);
    const hubGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.09, 8);
    const rotorDiscGeo = new THREE.CircleGeometry(0.28, 16);
    rotorDiscGeo.rotateX(-Math.PI / 2);
    const bladeGeo = new THREE.BoxGeometry(0.5, 0.012, 0.045);
    const navDotGeo = new THREE.SphereGeometry(0.035, 6, 6);

    for (let i = 0; i < armAngles.length; i++) {
      const ang = armAngles[i];
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);

      const arm = new THREE.Mesh(armGeo, gunmetalMat);
      arm.position.set(sinA * (armLength * 0.5), 0.02, cosA * (armLength * 0.5));
      arm.rotation.y = ang;
      group.add(arm);

      const tipX = sinA * armLength;
      const tipZ = cosA * armLength;

      const hub = new THREE.Mesh(hubGeo, darkTrimMat);
      hub.position.set(tipX, 0.05, tipZ);
      group.add(hub);

      const navDot = new THREE.Mesh(navDotGeo, ledMat);
      navDot.position.set(tipX, -0.02, tipZ);
      group.add(navDot);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(tipX, 0.105, tipZ);

      const disc = new THREE.Mesh(rotorDiscGeo, rotorDiscMat);
      rotorGroup.add(disc);

      const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
      const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
      blade2.rotation.y = Math.PI / 2;
      rotorGroup.add(blade1, blade2);

      group.add(rotorGroup);
      rotors.push({
        group: rotorGroup,
        dir: i % 2 === 0 ? 1 : -1,
      });
    }

    // Subtle underside spotlight cone
    const coneGeo = new THREE.ConeGeometry(0.75, 2.3, 14, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spotlightCone = new THREE.Mesh(coneGeo, coneMat);
    spotlightCone.position.set(0, -1.25, 0);
    group.add(spotlightCone);

    return { group, rotors, spotlightCone };
  }

  function spawnDroneInternal(role) {
    if (drones.length >= MAX_DRONES) return false;

    const validRole = DRONE_ROLES.includes(role)
      ? role
      : DRONE_ROLES[nextRoleIndex % DRONE_ROLES.length];

    if (!DRONE_ROLES.includes(role)) {
      nextRoleIndex = (nextRoleIndex + 1) % DRONE_ROLES.length;
    }

    ensureRootAttached();
    const { group, rotors, spotlightCone } = buildDroneMesh(validRole);

    const idx = drones.length;
    const baseY = 3.35 + (idx % 3) * 0.25;
    group.position.set(
      lastSquadCenter.x + (idx - 1.5) * 1.1,
      baseY,
      lastSquadCenter.z
    );
    rootGroup.add(group);

    const stagger = idx * 0.14;
    drones.push({
      role: validRole,
      group,
      rotors,
      spotlightCone,
      phase: idx * ((Math.PI * 2) / Math.max(1, MAX_DRONES)),
      bobPhase: idx * 1.7,
      baseY,
      fireTimer: validRole === 'bomber' ? 0.8 + stagger : 0.15 + stagger,
      vx: 0,
      vz: 0,
      recoil: 0,
    });

    if (validRole === 'shield') {
      buildShieldDome();
      if (shieldTimer <= 0) {
        shieldReady = true;
      }
    }

    return true;
  }

  function spawnLaserTracer(startPos, endPos, colorHex = ROLE_COLORS.assault) {
    ensureRootAttached();

    const startVec = new THREE.Vector3(startPos.x, startPos.y, startPos.z);
    const endVec = new THREE.Vector3(endPos.x, endPos.y, endPos.z);
    const length = Math.max(0.05, startVec.distanceTo(endVec));

    const group = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const outer = new THREE.Mesh(sharedLaserGeo, outerMat);
    outer.userData.sharedGeometry = true;
    const core = new THREE.Mesh(sharedLaserCoreGeo, coreMat);
    core.userData.sharedGeometry = true;
    group.add(outer, core);

    group.position.copy(startVec).lerp(endVec, 0.5);
    group.lookAt(endVec);
    group.scale.set(1, 1, length);

    rootGroup.add(group);
    tracers.push({
      group,
      outerMat,
      coreMat,
      age: 0,
      duration: ASSAULT_TRACER_DURATION,
    });
  }

  function spawnShockwaveRing(x, z, maxRadius, colorHex, duration = 0.36, isShatter = false) {
    ensureRootAttached();

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(sharedRingGeo, mat);
    mesh.userData.sharedGeometry = true;
    mesh.position.set(x, 0.14, z);
    mesh.scale.setScalar(0.35);
    rootGroup.add(mesh);

    let shatterMesh = null;
    let shatterMat = null;
    if (isShatter) {
      shatterMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      shatterMesh = new THREE.Mesh(sharedShatterGeo, shatterMat);
      shatterMesh.userData.sharedGeometry = true;
      shatterMesh.position.set(x, 0.9, z);
      shatterMesh.scale.set(2.5, 1.8, 2.5);
      rootGroup.add(shatterMesh);
    }

    rings.push({
      mesh,
      mat,
      shatterMesh,
      shatterMat,
      age: 0,
      duration,
      startRadius: isShatter ? 1.4 : 0.35,
      maxRadius,
    });
  }

  function spawnBomberMissile(startPos, targetPos, damage) {
    ensureRootAttached();

    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.7,
      roughness: 0.35,
    });
    const noseMat = new THREE.MeshBasicMaterial({
      color: ROLE_COLORS.bomber,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const body = new THREE.Mesh(sharedMissileBodyGeo, bodyMat);
    body.userData.sharedGeometry = true;

    const nose = new THREE.Mesh(sharedMissileNoseGeo, noseMat);
    nose.userData.sharedGeometry = true;
    nose.position.z = 0.28;

    const glow = new THREE.Mesh(sharedMissileGlowGeo, glowMat);
    glow.userData.sharedGeometry = true;
    glow.position.z = -0.25;

    group.add(body, nose, glow);
    group.position.set(startPos.x, startPos.y, startPos.z);
    rootGroup.add(group);

    const dist = Math.hypot(targetPos.x - startPos.x, targetPos.z - startPos.z);
    const arcHeight = Math.min(4.8, Math.max(1.8, dist * 0.18));

    missiles.push({
      group,
      start: new THREE.Vector3(startPos.x, startPos.y, startPos.z),
      target: new THREE.Vector3(targetPos.x, 0.25, targetPos.z),
      arcHeight,
      age: 0,
      duration: BOMBER_FLIGHT_TIME,
      damage,
    });
  }

  function findAssaultTarget(dronePos, squadCenter, enemies, boss, hazards) {
    let best = null;
    let bestDistSq = Infinity;

    if (Array.isArray(enemies)) {
      for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        if (!isEntityAlive(enemy)) continue;
        const pos = getEntityPos(enemy);
        if (!pos || !isInAheadRange(pos, squadCenter, ASSAULT_RANGE, ASSAULT_BEHIND_MARGIN)) continue;
        const dSq = distSq2D(dronePos.x, dronePos.z, pos.x, pos.z);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { type: 'enemy', entity: enemy, pos };
        }
      }
    }

    if (Array.isArray(hazards)) {
      for (let i = 0; i < hazards.length; i++) {
        const hazard = hazards[i];
        if (!isTargetableHazard(hazard)) continue;
        const pos = getEntityPos(hazard);
        if (!pos || !isInAheadRange(pos, squadCenter, ASSAULT_RANGE, ASSAULT_BEHIND_MARGIN)) continue;
        const dSq = distSq2D(dronePos.x, dronePos.z, pos.x, pos.z);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { type: 'hazard', entity: hazard, pos };
        }
      }
    }

    if (boss && isEntityAlive(boss)) {
      const pos = getEntityPos(boss);
      if (pos && isInAheadRange(pos, squadCenter, ASSAULT_RANGE, ASSAULT_BEHIND_MARGIN)) {
        const dSq = distSq2D(dronePos.x, dronePos.z, pos.x, pos.z);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { type: 'boss', entity: boss, pos };
        }
      }
    }

    return best;
  }

  function findBomberTarget(squadCenter, enemies, boss, hazards) {
    const candidates = [];
    const splashSq = BOMBER_SPLASH_RADIUS * BOMBER_SPLASH_RADIUS;

    if (Array.isArray(enemies)) {
      for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        if (!isEntityAlive(enemy)) continue;
        const pos = getEntityPos(enemy);
        if (!pos || !isInAheadRange(pos, squadCenter, BOMBER_RANGE, BOMBER_BEHIND_MARGIN)) continue;
        candidates.push({ pos, weight: 1 });
      }
    }

    if (boss && isEntityAlive(boss)) {
      const pos = getEntityPos(boss);
      if (pos && isInAheadRange(pos, squadCenter, BOMBER_RANGE, BOMBER_BEHIND_MARGIN)) {
        candidates.push({ pos, weight: 2.5 });
      }
    }

    if (candidates.length === 0 && Array.isArray(hazards)) {
      for (let i = 0; i < hazards.length; i++) {
        const hazard = hazards[i];
        if (!isTargetableHazard(hazard)) continue;
        const pos = getEntityPos(hazard);
        if (!pos || !isInAheadRange(pos, squadCenter, BOMBER_RANGE, BOMBER_BEHIND_MARGIN)) continue;
        candidates.push({ pos, weight: 1 });
      }
    }

    if (candidates.length === 0) return null;

    let bestPos = null;
    let bestScore = -1;
    let bestDistSq = Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const center = candidates[i].pos;
      let score = 0;
      let sumX = 0;
      let sumZ = 0;
      let count = 0;

      for (let j = 0; j < candidates.length; j++) {
        const other = candidates[j];
        if (distSq2D(center.x, center.z, other.pos.x, other.pos.z) <= splashSq) {
          score += other.weight;
          sumX += other.pos.x * other.weight;
          sumZ += other.pos.z * other.weight;
          count += other.weight;
        }
      }

      const dSq = distSq2D(squadCenter.x, squadCenter.z, center.x, center.z);
      if (score > bestScore || (score === bestScore && dSq < bestDistSq)) {
        bestScore = score;
        bestDistSq = dSq;
        bestPos = {
          x: count > 0 ? sumX / count : center.x,
          y: 0.2,
          z: count > 0 ? sumZ / count : center.z,
        };
      }
    }

    return bestPos;
  }

  function applyBomberSplash(impactPos, damage, ctx) {
    const splashSq = BOMBER_SPLASH_RADIUS * BOMBER_SPLASH_RADIUS;
    const enemies = ctx.enemies;
    const hazards = ctx.hazards;
    const boss = ctx.boss;

    if (Array.isArray(enemies) && typeof ctx.onDamageEnemy === 'function') {
      for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        if (!isEntityAlive(enemy)) continue;
        const pos = getEntityPos(enemy);
        if (!pos) continue;
        if (distSq2D(impactPos.x, impactPos.z, pos.x, pos.z) <= splashSq) {
          ctx.onDamageEnemy(enemy, damage);
        }
      }
    }

    if (Array.isArray(hazards) && typeof ctx.onDamageHazard === 'function') {
      for (let i = 0; i < hazards.length; i++) {
        const hazard = hazards[i];
        if (!isTargetableHazard(hazard)) continue;
        const pos = getEntityPos(hazard);
        if (!pos) continue;
        if (distSq2D(impactPos.x, impactPos.z, pos.x, pos.z) <= splashSq) {
          ctx.onDamageHazard(hazard, damage);
        }
      }
    }

    if (boss && isEntityAlive(boss) && typeof ctx.onDamageBoss === 'function') {
      const pos = getEntityPos(boss);
      const bossPad = typeof boss.radius === 'number' ? boss.radius : 0.8;
      const bossRadiusSq = (BOMBER_SPLASH_RADIUS + bossPad) * (BOMBER_SPLASH_RADIUS + bossPad);
      if (pos && distSq2D(impactPos.x, impactPos.z, pos.x, pos.z) <= bossRadiusSq) {
        ctx.onDamageBoss(boss, damage);
      }
    }

    spawnShockwaveRing(impactPos.x, impactPos.z, BOMBER_SPLASH_RADIUS, ROLE_COLORS.bomber, 0.36, false);

    if (typeof ctx.onExplosionVfx === 'function') {
      ctx.onExplosionVfx(impactPos.x, 0.4, impactPos.z, ROLE_COLORS.bomber);
    }
  }

  function hasActiveShieldDrone() {
    for (let i = 0; i < drones.length; i++) {
      if (drones[i].role === 'shield') return true;
    }
    return false;
  }

  function clearTransientVfx() {
    for (let i = 0; i < tracers.length; i++) {
      rootGroup.remove(tracers[i].group);
      disposeObject3D(tracers[i].group);
    }
    tracers = [];

    for (let i = 0; i < missiles.length; i++) {
      rootGroup.remove(missiles[i].group);
      disposeObject3D(missiles[i].group);
    }
    missiles = [];

    for (let i = 0; i < rings.length; i++) {
      rootGroup.remove(rings[i].mesh);
      rings[i].mat.dispose();
      if (rings[i].shatterMesh) {
        rootGroup.remove(rings[i].shatterMesh);
        rings[i].shatterMat.dispose();
      }
    }
    rings = [];
  }

  function clear() {
    clearTransientVfx();

    for (let i = 0; i < drones.length; i++) {
      rootGroup.remove(drones[i].group);
      disposeObject3D(drones[i].group);
    }
    drones = [];

    if (shieldDomeGroup) {
      rootGroup.remove(shieldDomeGroup);
      disposeObject3D(shieldDomeGroup);
      shieldDomeGroup = null;
      shieldShellMat = null;
      shieldWireMat = null;
      shieldBaseRingMat = null;
    }

    if (shieldRechargeMesh) {
      rootGroup.remove(shieldRechargeMesh);
      disposeObject3D(shieldRechargeMesh);
      shieldRechargeMesh = null;
      shieldRechargeMat = null;
    }

    if (scene && rootAttached) {
      scene.remove(rootGroup);
      rootAttached = false;
    }

    nextRoleIndex = 0;
    shieldReady = true;
    shieldTimer = 0;
  }

  function configure({ baseCount = 0, damageMult = 1, shieldCooldown = 14 } = {}) {
    clear();

    const clampedCount = Math.max(0, Math.min(3, Math.floor(Number(baseCount) || 0)));
    config = {
      baseCount: clampedCount,
      damageMult: Number.isFinite(damageMult) && damageMult > 0 ? damageMult : 1,
      shieldCooldown: Number.isFinite(shieldCooldown) && shieldCooldown > 0 ? shieldCooldown : 14,
    };

    nextRoleIndex = 0;
    shieldReady = true;
    shieldTimer = 0;

    for (let i = 0; i < clampedCount; i++) {
      spawnDroneInternal();
    }
  }

  function addTempDrone(role) {
    if (drones.length >= MAX_DRONES) return false;
    return spawnDroneInternal(role);
  }

  function getActiveCount() {
    return drones.length;
  }

  function hasShieldReady() {
    return hasActiveShieldDrone() && shieldReady === true;
  }

  function consumeShield(squadCenter) {
    if (!hasShieldReady()) return false;

    const center = squadCenter && typeof squadCenter.x === 'number' && typeof squadCenter.z === 'number'
      ? squadCenter
      : lastSquadCenter;

    shieldReady = false;
    shieldTimer = config.shieldCooldown;

    if (shieldDomeGroup) {
      shieldDomeGroup.visible = false;
    }

    spawnShockwaveRing(center.x, center.z, 4.4, 0x38bdf8, 0.45, true);
    return true;
  }

  function update(rawDt, ctx) {
    const dt = Math.min(Math.max(Number(rawDt) || 0, 0), 0.1);
    if (dt <= 0) return;

    elapsed += dt;

    const safeCtx = ctx || {};
    const squadCenter =
      safeCtx.squadCenter &&
      typeof safeCtx.squadCenter.x === 'number' &&
      typeof safeCtx.squadCenter.z === 'number'
        ? safeCtx.squadCenter
        : lastSquadCenter;

    lastSquadCenter = { x: squadCenter.x, z: squadCenter.z };

    const squadDamage = Number.isFinite(safeCtx.squadDamage) ? safeCtx.squadDamage : 10;
    const enemies = Array.isArray(safeCtx.enemies) ? safeCtx.enemies : [];
    const hazards = Array.isArray(safeCtx.hazards) ? safeCtx.hazards : [];
    const boss = safeCtx.boss || null;

    // 1. Update Drones (hovering, banking, rotors, combat)
    const count = drones.length;
    const orbitRadius = count <= 1 ? 1.35 : count === 2 ? 1.75 : 2.15;
    const followLerp = 1 - Math.exp(-7.5 * dt);

    for (let i = 0; i < count; i++) {
      const d = drones[i];
      const angle = elapsed * 1.15 + (i * Math.PI * 2) / Math.max(1, count);
      const targetX = squadCenter.x + Math.cos(angle) * orbitRadius;
      const targetZ = squadCenter.z + Math.sin(angle) * (orbitRadius * 0.68) - 0.35;
      const targetY = 3.55 + Math.sin(elapsed * 2.6 + d.bobPhase) * 0.35 + (i % 2 === 0 ? 0.12 : -0.12);

      const prevX = d.group.position.x;
      const prevZ = d.group.position.z;

      d.group.position.x += (targetX - prevX) * followLerp;
      d.group.position.z += (targetZ - prevZ) * followLerp;
      d.group.position.y += (targetY - d.group.position.y) * (1 - Math.exp(-6 * dt));

      const vx = (d.group.position.x - prevX) / dt;
      const vz = (d.group.position.z - prevZ) / dt;
      d.vx += (vx - d.vx) * Math.min(1, dt * 10);
      d.vz += (vz - d.vz) * Math.min(1, dt * 10);

      // Bank into turns & pitch gently with forward/back motion + recoil
      const targetRoll = THREE.MathUtils.clamp(-d.vx * 0.055, -0.35, 0.35);
      const targetPitch = THREE.MathUtils.clamp(d.vz * 0.045 + d.recoil, -0.32, 0.32);
      d.group.rotation.z += (targetRoll - d.group.rotation.z) * Math.min(1, dt * 10);
      d.group.rotation.x += (targetPitch - d.group.rotation.x) * Math.min(1, dt * 10);
      d.group.rotation.y = Math.sin(elapsed * 0.9 + d.phase) * 0.12;
      d.recoil = Math.max(0, d.recoil - dt * 1.6);

      // Spin rotors fast
      const rotorStep = dt * 28;
      for (let r = 0; r < d.rotors.length; r++) {
        d.rotors[r].group.rotation.y += rotorStep * d.rotors[r].dir;
      }

      // Subtle underside spotlight pulse
      if (d.spotlightCone && d.spotlightCone.material) {
        d.spotlightCone.material.opacity = 0.075 + Math.sin(elapsed * 4.5 + d.bobPhase) * 0.025;
      }

      // Combat AI per role
      if (d.role === 'assault') {
        d.fireTimer -= dt;
        if (d.fireTimer <= 0) {
          const target = findAssaultTarget(d.group.position, squadCenter, enemies, boss, hazards);
          if (target) {
            d.fireTimer = ASSAULT_COOLDOWN;
            d.recoil = 0.16;

            const dmg = squadDamage * ASSAULT_DAMAGE_MULT * config.damageMult;
            const muzzlePos = {
              x: d.group.position.x,
              y: d.group.position.y - 0.12,
              z: d.group.position.z - 0.25,
            };
            const hitPos = {
              x: target.pos.x,
              y: Math.max(0.85, (target.pos.y || 0) + 0.9),
              z: target.pos.z,
            };
            spawnLaserTracer(muzzlePos, hitPos, ROLE_COLORS.assault);

            if (target.type === 'enemy' && typeof safeCtx.onDamageEnemy === 'function') {
              safeCtx.onDamageEnemy(target.entity, dmg);
            } else if (target.type === 'hazard' && typeof safeCtx.onDamageHazard === 'function') {
              safeCtx.onDamageHazard(target.entity, dmg);
            } else if (target.type === 'boss' && typeof safeCtx.onDamageBoss === 'function') {
              safeCtx.onDamageBoss(target.entity, dmg);
            }
          } else {
            d.fireTimer = 0.08;
          }
        }
      } else if (d.role === 'bomber') {
        d.fireTimer -= dt;
        if (d.fireTimer <= 0) {
          const clusterPos = findBomberTarget(squadCenter, enemies, boss, hazards);
          if (clusterPos) {
            d.fireTimer = BOMBER_COOLDOWN;
            d.recoil = 0.22;

            const dmg = squadDamage * BOMBER_DAMAGE_MULT * config.damageMult;
            const launchPos = {
              x: d.group.position.x,
              y: d.group.position.y - 0.14,
              z: d.group.position.z - 0.1,
            };
            spawnBomberMissile(launchPos, clusterPos, dmg);
          } else {
            d.fireTimer = 0.15;
          }
        }
      }
    }

    // 2. Update Shield Drone Aegis Dome & Recharge
    const shieldDroneActive = hasActiveShieldDrone();
    if (shieldDroneActive) {
      if (!shieldReady) {
        shieldTimer -= dt;
        if (shieldTimer <= 0) {
          shieldTimer = 0;
          shieldReady = true;
        }
      }

      const dome = buildShieldDome();
      dome.position.set(squadCenter.x, 0, squadCenter.z);

      if (shieldReady) {
        dome.visible = true;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
        const scalePulse = 1.0 + pulse * 0.025;
        dome.scale.set(scalePulse, scalePulse, scalePulse);
        if (dome.userData.wireMesh) {
          dome.userData.wireMesh.rotation.y += dt * 0.45;
        }
        if (shieldShellMat) shieldShellMat.opacity = 0.1 + pulse * 0.06;
        if (shieldWireMat) shieldWireMat.opacity = 0.34 + pulse * 0.18;
        if (shieldBaseRingMat) shieldBaseRingMat.opacity = 0.52 + pulse * 0.24;
        if (shieldRechargeMesh) shieldRechargeMesh.visible = false;
      } else {
        dome.visible = false;
        if (shieldRechargeMesh && shieldRechargeMat) {
          const progress = THREE.MathUtils.clamp(
            1 - shieldTimer / Math.max(0.01, config.shieldCooldown),
            0.05,
            1
          );
          shieldRechargeMesh.visible = true;
          shieldRechargeMesh.position.set(squadCenter.x, 0.06, squadCenter.z);
          shieldRechargeMesh.scale.setScalar(progress);
          shieldRechargeMat.opacity = 0.12 + progress * 0.25;
        }
      }
    } else {
      if (shieldDomeGroup) shieldDomeGroup.visible = false;
      if (shieldRechargeMesh) shieldRechargeMesh.visible = false;
    }

    // 3. Update Laser Tracers
    for (let i = tracers.length - 1; i >= 0; i--) {
      const tr = tracers[i];
      tr.age += dt;
      const t = tr.age / tr.duration;
      if (t >= 1) {
        rootGroup.remove(tr.group);
        disposeObject3D(tr.group);
        tracers.splice(i, 1);
      } else {
        const fade = 1 - t;
        tr.outerMat.opacity = 0.85 * fade;
        tr.coreMat.opacity = 0.95 * fade;
      }
    }

    // 4. Update Arcing Micro-Missiles
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += dt;
      const t = Math.min(1, m.age / m.duration);

      const x = THREE.MathUtils.lerp(m.start.x, m.target.x, t);
      const z = THREE.MathUtils.lerp(m.start.z, m.target.z, t);
      const baseY = THREE.MathUtils.lerp(m.start.y, m.target.y, t);
      const arcY = 4 * m.arcHeight * t * (1 - t);
      const nextY = baseY + arcY;

      const prevPos = m.group.position.clone();
      m.group.position.set(x, nextY, z);

      if (m.group.position.distanceToSquared(prevPos) > 1e-6) {
        const lookTarget = m.group.position.clone().add(
          m.group.position.clone().sub(prevPos)
        );
        m.group.lookAt(lookTarget);
      }

      if (t >= 1) {
        applyBomberSplash(m.target, m.damage, safeCtx);
        rootGroup.remove(m.group);
        disposeObject3D(m.group);
        missiles.splice(i, 1);
      }
    }

    // 5. Update Shockwave & Shield Shatter Rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      const t = r.age / r.duration;
      if (t >= 1) {
        rootGroup.remove(r.mesh);
        r.mat.dispose();
        if (r.shatterMesh) {
          rootGroup.remove(r.shatterMesh);
          r.shatterMat.dispose();
        }
        rings.splice(i, 1);
      } else {
        const easeOut = 1 - (1 - t) * (1 - t);
        const radius = THREE.MathUtils.lerp(r.startRadius, r.maxRadius, easeOut);
        r.mesh.scale.setScalar(radius);
        r.mat.opacity = 0.9 * (1 - t);

        if (r.shatterMesh && r.shatterMat) {
          const s = 1 + easeOut * 0.85;
          r.shatterMesh.scale.set(2.5 * s, 1.8 * s, 2.5 * s);
          r.shatterMesh.rotation.y += dt * 3.2;
          r.shatterMat.opacity = 0.85 * (1 - t);
        }
      }
    }
  }

  return {
    configure,
    addTempDrone,
    getActiveCount,
    hasShieldReady,
    consumeShield,
    update,
    clear,
  };
}
