import * as THREE from 'three';
import { getSpriteTexture } from './models.js';

export const DRONE_ROLES = ['assault', 'bomber', 'shield'];

const MAX_DRONES = 4;
const ASSAULT_COOLDOWN = 0.42;
const ASSAULT_RANGE = 28;
const ASSAULT_BEHIND_MARGIN = 2;
const ASSAULT_DAMAGE_MULT = 0.85;
const ASSAULT_TRACER_DURATION = 0.15;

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

  // Shared geometries for drones & transient VFX (marked shared so disposeObject3D skips them)
  const sharedUavPlaneGeo = new THREE.PlaneGeometry(1.95, 1.95);

  const sharedRotorOuterGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  sharedRotorOuterGeo.rotateX(-Math.PI / 2);

  const sharedRotorArcGeo = new THREE.RingGeometry(0.11, 0.23, 16, 1, 0, Math.PI * 0.85);
  sharedRotorArcGeo.rotateX(-Math.PI / 2);

  const sharedRotorDiscGeo = new THREE.CircleGeometry(0.26, 18);
  sharedRotorDiscGeo.rotateX(-Math.PI / 2);

  const sharedRotorHubGeo = new THREE.CircleGeometry(0.065, 12);
  sharedRotorHubGeo.rotateX(-Math.PI / 2);

  const sharedHaloInnerGeo = new THREE.RingGeometry(0.56, 0.72, 32);
  sharedHaloInnerGeo.rotateX(-Math.PI / 2);

  const sharedHaloOuterGeo = new THREE.RingGeometry(0.72, 0.96, 32);
  sharedHaloOuterGeo.rotateX(-Math.PI / 2);

  const sharedShadowCoreGeo = new THREE.CircleGeometry(0.74, 24);
  sharedShadowCoreGeo.rotateX(-Math.PI / 2);

  const sharedShadowRimGeo = new THREE.RingGeometry(0.74, 0.88, 28);
  sharedShadowRimGeo.rotateX(-Math.PI / 2);

  const sharedLaserGeo = new THREE.CylinderGeometry(0.115, 0.115, 1, 8, 1, true);
  sharedLaserGeo.rotateX(Math.PI / 2);

  const sharedLaserCoreGeo = new THREE.CylinderGeometry(0.052, 0.052, 1, 6, 1, true);
  sharedLaserCoreGeo.rotateX(Math.PI / 2);

  const sharedLaserTipGeo = new THREE.SphereGeometry(0.16, 8, 8);

  const sharedMissileBodyGeo = new THREE.CylinderGeometry(0.095, 0.12, 0.56, 8);
  sharedMissileBodyGeo.rotateX(Math.PI / 2);

  const sharedMissileNoseGeo = new THREE.ConeGeometry(0.1, 0.24, 8);
  sharedMissileNoseGeo.rotateX(Math.PI / 2);

  const sharedMissileGlowGeo = new THREE.SphereGeometry(0.18, 8, 8);

  const sharedMissileTrailGeo = new THREE.ConeGeometry(0.15, 0.75, 8, 1, true);
  sharedMissileTrailGeo.rotateX(-Math.PI / 2);

  const sharedRingGeo = new THREE.RingGeometry(0.68, 1.0, 32);
  sharedRingGeo.rotateX(-Math.PI / 2);

  const sharedInnerRingGeo = new THREE.RingGeometry(0.45, 0.72, 28);
  sharedInnerRingGeo.rotateX(-Math.PI / 2);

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
  let shieldGoldRingMat = null;
  let shieldEquatorialMat = null;
  let shieldRechargeMat = null;
  let shieldRechargeMesh = null;

  function buildShieldDome() {
    if (shieldDomeGroup) return shieldDomeGroup;

    const group = new THREE.Group();
    group.name = 'AegisShieldDome';

    const domeRadius = 2.75;

    // Translucent cyan-teal hemisphere shell
    const shellGeo = new THREE.IcosahedronGeometry(domeRadius, 2);
    shieldShellMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shieldShellMat);
    shellMesh.scale.set(1, 0.72, 1);
    shellMesh.position.y = 0.88;
    group.add(shellMesh);

    // Shimmering triangulated cyan energy lattice
    const wireGeo = new THREE.IcosahedronGeometry(domeRadius * 1.015, 1);
    shieldWireMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wireMesh = new THREE.Mesh(wireGeo, shieldWireMat);
    wireMesh.scale.set(1, 0.72, 1);
    wireMesh.position.y = 0.88;
    group.userData.wireMesh = wireMesh;
    group.add(wireMesh);

    // Bright cyan ground perimeter ring
    const baseRingGeo = new THREE.RingGeometry(domeRadius * 0.92, domeRadius * 1.08, 40);
    baseRingGeo.rotateX(-Math.PI / 2);
    shieldBaseRingMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, shieldBaseRingMat);
    baseRing.position.y = 0.08;
    group.add(baseRing);

    // Inner gold Aegis trim ring on the ground
    const goldRingGeo = new THREE.RingGeometry(domeRadius * 0.82, domeRadius * 0.91, 40);
    goldRingGeo.rotateX(-Math.PI / 2);
    shieldGoldRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const goldRing = new THREE.Mesh(goldRingGeo, shieldGoldRingMat);
    goldRing.position.y = 0.09;
    group.add(goldRing);

    // Floating equatorial shimmering cyan-gold energy band around the squad
    const eqGeo = new THREE.TorusGeometry(domeRadius * 0.97, 0.055, 8, 44);
    eqGeo.rotateX(Math.PI / 2);
    shieldEquatorialMat = new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const eqRing = new THREE.Mesh(eqGeo, shieldEquatorialMat);
    eqRing.position.y = 0.95;
    group.userData.eqRing = eqRing;
    group.add(eqRing);

    // Subtle ground recharge indicator ring (shown only while recharging)
    const rechargeGeo = new THREE.RingGeometry(domeRadius * 0.86, domeRadius * 0.95, 36);
    rechargeGeo.rotateX(-Math.PI / 2);
    shieldRechargeMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.24,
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

    // Crisp 3D PBR Combat UAV billboard/plane tilted toward camera for isometric depth
    const uavMat = new THREE.MeshBasicMaterial({
      map: getSpriteTexture('uav_tactical'),
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const uavPlane = new THREE.Mesh(sharedUavPlaneGeo, uavMat);
    uavPlane.userData.sharedGeometry = true;
    uavPlane.rotation.x = -0.52;
    uavPlane.position.y = 0.05;
    group.add(uavPlane);

    // 4 spinning translucent glowing energy rotor rings positioned around the drone corners
    const rotors = [];
    const rotorOuterMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rotorArcMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rotorDiscMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rotorHubMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const rotorOffsets = [
      { x: -0.68, y: 0.28, z: -0.34, dir: 1 },
      { x: 0.68, y: 0.28, z: -0.34, dir: -1 },
      { x: -0.68, y: -0.18, z: 0.34, dir: -1 },
      { x: 0.68, y: -0.18, z: 0.34, dir: 1 },
    ];

    for (let i = 0; i < rotorOffsets.length; i++) {
      const off = rotorOffsets[i];
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(off.x, off.y, off.z);

      const outerRing = new THREE.Mesh(sharedRotorOuterGeo, rotorOuterMat);
      outerRing.userData.sharedGeometry = true;

      const disc = new THREE.Mesh(sharedRotorDiscGeo, rotorDiscMat);
      disc.userData.sharedGeometry = true;

      const arc1 = new THREE.Mesh(sharedRotorArcGeo, rotorArcMat);
      arc1.userData.sharedGeometry = true;

      const arc2 = new THREE.Mesh(sharedRotorArcGeo, rotorArcMat);
      arc2.userData.sharedGeometry = true;
      arc2.rotation.y = Math.PI;

      const hub = new THREE.Mesh(sharedRotorHubGeo, rotorHubMat);
      hub.userData.sharedGeometry = true;

      rotorGroup.add(outerRing, disc, arc1, arc2, hub);
      group.add(rotorGroup);

      rotors.push({
        group: rotorGroup,
        dir: off.dir,
      });
    }

    // Role-colored underside halo ring (inner crisp ring + outer soft glow ring)
    const haloInnerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloInner = new THREE.Mesh(sharedHaloInnerGeo, haloInnerMat);
    haloInner.userData.sharedGeometry = true;
    haloInner.position.y = -0.34;
    group.add(haloInner);

    const haloOuterMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloOuter = new THREE.Mesh(sharedHaloOuterGeo, haloOuterMat);
    haloOuter.userData.sharedGeometry = true;
    haloOuter.position.y = -0.35;
    group.add(haloOuter);

    // Subtle underside tactical scanner cone
    const coneGeo = new THREE.ConeGeometry(0.82, 2.35, 16, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spotlightCone = new THREE.Mesh(coneGeo, coneMat);
    spotlightCone.position.set(0, -1.5, 0);
    group.add(spotlightCone);

    // Crisp ground shadow beneath the drone so altitude reads immediately on mobile
    const shadowGroup = new THREE.Group();
    shadowGroup.name = `DroneShadow_${role}`;

    const shadowCoreMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const shadowCore = new THREE.Mesh(sharedShadowCoreGeo, shadowCoreMat);
    shadowCore.userData.sharedGeometry = true;
    shadowGroup.add(shadowCore);

    const shadowRimMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shadowRim = new THREE.Mesh(sharedShadowRimGeo, shadowRimMat);
    shadowRim.userData.sharedGeometry = true;
    shadowRim.position.y = 0.005;
    shadowGroup.add(shadowRim);

    return {
      group,
      rotors,
      spotlightCone,
      haloInner,
      haloOuter,
      shadowGroup,
    };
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
    const {
      group,
      rotors,
      spotlightCone,
      haloInner,
      haloOuter,
      shadowGroup,
    } = buildDroneMesh(validRole);

    const idx = drones.length;
    const baseY = 3.35 + (idx % 3) * 0.25;
    const startX = lastSquadCenter.x + (idx - 1.5) * 1.1;
    const startZ = lastSquadCenter.z;
    group.position.set(startX, baseY, startZ);
    rootGroup.add(group);

    shadowGroup.position.set(startX, 0.05, startZ);
    rootGroup.add(shadowGroup);

    const stagger = idx * 0.14;
    drones.push({
      role: validRole,
      group,
      rotors,
      spotlightCone,
      haloInner,
      haloOuter,
      shadowGroup,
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
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const beamGroup = new THREE.Group();
    const outer = new THREE.Mesh(sharedLaserGeo, outerMat);
    outer.userData.sharedGeometry = true;
    const core = new THREE.Mesh(sharedLaserCoreGeo, coreMat);
    core.userData.sharedGeometry = true;
    beamGroup.add(outer, core);
    beamGroup.position.copy(startVec).lerp(endVec, 0.5);
    beamGroup.lookAt(endVec);
    beamGroup.scale.set(1, 1, length);
    group.add(beamGroup);

    // Bright muzzle flare & impact flash tips
    const tipMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const muzzleFlare = new THREE.Mesh(sharedLaserTipGeo, tipMat);
    muzzleFlare.userData.sharedGeometry = true;
    muzzleFlare.position.copy(startVec);
    const hitFlare = new THREE.Mesh(sharedLaserTipGeo, tipMat);
    hitFlare.userData.sharedGeometry = true;
    hitFlare.position.copy(endVec);
    hitFlare.scale.setScalar(1.35);
    group.add(muzzleFlare, hitFlare);

    rootGroup.add(group);
    tracers.push({
      group,
      outerMat,
      coreMat,
      tipMat,
      age: 0,
      duration: ASSAULT_TRACER_DURATION,
    });
  }

  function spawnShockwaveRing(x, z, maxRadius, colorHex, duration = 0.36, isShatter = false, innerColorHex = null) {
    ensureRootAttached();

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(sharedRingGeo, mat);
    mesh.userData.sharedGeometry = true;
    mesh.position.set(x, 0.14, z);
    mesh.scale.setScalar(0.35);
    rootGroup.add(mesh);

    let innerMesh = null;
    let innerMat = null;
    if (innerColorHex !== null) {
      innerMat = new THREE.MeshBasicMaterial({
        color: innerColorHex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      innerMesh = new THREE.Mesh(sharedInnerRingGeo, innerMat);
      innerMesh.userData.sharedGeometry = true;
      innerMesh.position.set(x, 0.16, z);
      innerMesh.scale.setScalar(0.28);
      rootGroup.add(innerMesh);
    }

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
      innerMesh,
      innerMat,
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

    const bodyMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
    });
    const noseMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const body = new THREE.Mesh(sharedMissileBodyGeo, bodyMat);
    body.userData.sharedGeometry = true;

    const nose = new THREE.Mesh(sharedMissileNoseGeo, noseMat);
    nose.userData.sharedGeometry = true;
    nose.position.z = 0.36;

    const glow = new THREE.Mesh(sharedMissileGlowGeo, glowMat);
    glow.userData.sharedGeometry = true;
    glow.position.z = -0.3;

    const trail = new THREE.Mesh(sharedMissileTrailGeo, trailMat);
    trail.userData.sharedGeometry = true;
    trail.position.z = -0.68;

    group.add(body, nose, glow, trail);
    group.position.set(startPos.x, startPos.y, startPos.z);
    rootGroup.add(group);

    const dist = Math.hypot(targetPos.x - startPos.x, targetPos.z - startPos.z);
    const arcHeight = Math.min(4.8, Math.max(1.8, dist * 0.18));

    missiles.push({
      group,
      trail,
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

    spawnShockwaveRing(impactPos.x, impactPos.z, BOMBER_SPLASH_RADIUS * 1.12, 0xf97316, 0.42, false, 0xfde047);

    if (typeof ctx.onExplosionVfx === 'function') {
      ctx.onExplosionVfx(impactPos.x, 0.4, impactPos.z, 0xf97316);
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
      if (rings[i].innerMesh) {
        rootGroup.remove(rings[i].innerMesh);
        rings[i].innerMat.dispose();
      }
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
      if (drones[i].shadowGroup) {
        rootGroup.remove(drones[i].shadowGroup);
        disposeObject3D(drones[i].shadowGroup);
      }
    }
    drones = [];

    if (shieldDomeGroup) {
      rootGroup.remove(shieldDomeGroup);
      disposeObject3D(shieldDomeGroup);
      shieldDomeGroup = null;
      shieldShellMat = null;
      shieldWireMat = null;
      shieldBaseRingMat = null;
      shieldGoldRingMat = null;
      shieldEquatorialMat = null;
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

      // Spin glowing energy rotor rings fast
      const rotorStep = dt * 28;
      for (let r = 0; r < d.rotors.length; r++) {
        d.rotors[r].group.rotation.y += rotorStep * d.rotors[r].dir;
      }

      // Role-colored underside halo & spotlight pulse
      const haloPulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5 + d.bobPhase);
      if (d.haloInner && d.haloInner.material) {
        d.haloInner.material.opacity = 0.66 + haloPulse * 0.24;
        const hs = 0.96 + haloPulse * 0.08;
        d.haloInner.scale.set(hs, hs, hs);
      }
      if (d.haloOuter && d.haloOuter.material) {
        d.haloOuter.material.opacity = 0.24 + haloPulse * 0.2;
        const os = 0.94 + haloPulse * 0.12;
        d.haloOuter.scale.set(os, os, os);
      }
      if (d.spotlightCone && d.spotlightCone.material) {
        d.spotlightCone.material.opacity = 0.065 + haloPulse * 0.03;
      }

      // Crisp ground shadow locked directly beneath drone to convey altitude
      if (d.shadowGroup) {
        d.shadowGroup.position.set(d.group.position.x, 0.05, d.group.position.z);
        const altScale = THREE.MathUtils.clamp(1.12 - (d.group.position.y - 3.2) * 0.14, 0.78, 1.15);
        d.shadowGroup.scale.set(altScale, 1, altScale);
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
        const scalePulse = 1.0 + pulse * 0.028;
        dome.scale.set(scalePulse, scalePulse, scalePulse);
        if (dome.userData.wireMesh) {
          dome.userData.wireMesh.rotation.y += dt * 0.45;
        }
        if (dome.userData.eqRing) {
          dome.userData.eqRing.rotation.z += dt * 1.1;
          dome.userData.eqRing.position.y = 0.92 + Math.sin(elapsed * 2.8) * 0.08;
        }
        if (shieldShellMat) shieldShellMat.opacity = 0.15 + pulse * 0.08;
        if (shieldWireMat) shieldWireMat.opacity = 0.42 + pulse * 0.22;
        if (shieldBaseRingMat) shieldBaseRingMat.opacity = 0.72 + pulse * 0.22;
        if (shieldGoldRingMat) shieldGoldRingMat.opacity = 0.58 + (1 - pulse) * 0.28;
        if (shieldEquatorialMat) shieldEquatorialMat.opacity = 0.56 + pulse * 0.28;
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
        tr.outerMat.opacity = 0.92 * fade;
        tr.coreMat.opacity = 1.0 * fade;
        if (tr.tipMat) tr.tipMat.opacity = 0.95 * fade;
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

      if (m.trail) {
        const flicker = 0.85 + Math.sin(elapsed * 42 + i * 3) * 0.25;
        m.trail.scale.set(flicker, 1, 0.85 + flicker * 0.35);
      }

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
        if (r.innerMesh) {
          rootGroup.remove(r.innerMesh);
          r.innerMat.dispose();
        }
        if (r.shatterMesh) {
          rootGroup.remove(r.shatterMesh);
          r.shatterMat.dispose();
        }
        rings.splice(i, 1);
      } else {
        const easeOut = 1 - (1 - t) * (1 - t);
        const radius = THREE.MathUtils.lerp(r.startRadius, r.maxRadius, easeOut);
        r.mesh.scale.setScalar(radius);
        r.mat.opacity = 0.95 * (1 - t);

        if (r.innerMesh && r.innerMat) {
          const innerRadius = THREE.MathUtils.lerp(r.startRadius * 0.8, r.maxRadius * 0.84, easeOut);
          r.innerMesh.scale.setScalar(innerRadius);
          r.innerMat.opacity = 0.92 * (1 - t * 0.85);
        }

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
