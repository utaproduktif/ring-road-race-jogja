// Ring Road Race Yogyakarta — Vehicle Specs, Arcade Physics, Fair Collisions, Particles & Camera
import * as THREE from 'three';
import {
  RING_LEN, INTERSECTIONS,
  wrapS, deltaS, ringFrame, ringSlope, hasDividerAt, isInUnderpass, getLightState, getSector
} from './ring.js';
import { getContactShadowTexture } from './renderer.js';

export const PLAYABLE_VEHICLES = [
  { id: 'jazz',     name: 'Honda Jazz RS',      glb: 'jazz.glb',     tag: 'BALANCED',    maxKmh: 195, accel: 17.5, grip: 1.08, armor: 1.00, hw: 0.96, hl: 2.02, isBike: false },
  { id: 'alphard',  name: 'Toyota Alphard',     glb: 'alphard.glb',  tag: 'VIP CRUISER', maxKmh: 205, accel: 16.0, grip: 0.92, armor: 1.35, hw: 1.08, hl: 2.45, isBike: false },
  { id: 'fortuner', name: 'Toyota Fortuner',    glb: 'fortuner.glb', tag: 'SUV TORQUE',  maxKmh: 215, accel: 17.0, grip: 0.96, armor: 1.30, hw: 1.04, hl: 2.38, isBike: false },
  { id: 'yaris',    name: 'Toyota GR Yaris',    glb: 'yaris.glb',    tag: 'AWD RALLY',   maxKmh: 238, accel: 21.5, grip: 1.20, armor: 0.98, hw: 0.96, hl: 2.00, isBike: false },
  { id: 'civic',    name: 'Honda Civic Type R', glb: 'civic.glb',    tag: 'TRACK AERO',  maxKmh: 258, accel: 23.0, grip: 1.18, armor: 0.96, hw: 1.00, hl: 2.28, isBike: false },
  { id: 'ninja',    name: 'Kawasaki Ninja H2',  glb: 'ninja.glb',    tag: 'LANE SPLIT',  maxKmh: 295, accel: 28.5, grip: 1.28, armor: 0.78, hw: 0.56, hl: 1.08, isBike: true  },
];

export function createParticlePool(scene) {
  const count = 90;
  const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc844 });
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xd8dee8, transparent: true, opacity: 0.45 });
  const parts = [];
  for (let i = 0; i < count; i++) {
    const isSpark = i < 55;
    const mesh = new THREE.Mesh(geo, isSpark ? sparkMat : smokeMat);
    mesh.visible = false;
    scene.add(mesh);
    parts.push({ mesh, isSpark, life: 0, maxLife: 0.5, vx: 0, vy: 0, vz: 0 });
  }
  let cursor = 0;

  return {
    burst(x, y, z, n = 12, type = 'spark') {
      for (let k = 0; k < n; k++) {
        const start = type === 'spark' ? 0 : 55;
        const span  = type === 'spark' ? 55 : 35;
        const p = parts[start + (cursor++ % span)];
        p.life = p.maxLife = type === 'spark' ? (0.35 + Math.random() * 0.35) : (0.45 + Math.random() * 0.4);
        p.mesh.visible = true;
        p.mesh.position.set(x + (Math.random() - 0.5) * 0.6, y + 0.4, z + (Math.random() - 0.5) * 0.6);
        p.vx = (Math.random() - 0.5) * (type === 'spark' ? 11 : 3.5);
        p.vy = (type === 'spark' ? (2.5 + Math.random() * 5.5) : (1.2 + Math.random() * 2.2));
        p.vz = (Math.random() - 0.5) * (type === 'spark' ? 11 : 3.5);
        p.mesh.scale.setScalar(type === 'spark' ? 0.7 : 2.2);
      }
    },
    update(dt) {
      for (const p of parts) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.mesh.visible = false; continue; }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        if (p.isSpark) p.vy -= 14 * dt;
        else p.mesh.scale.multiplyScalar(1 + dt * 1.6);
      }
    },
  };
}

export function createPlayerController(scene, vehicleTemplates, audio, particles, onAlert, onGameOver) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Subtle player headlight beams (stronger at night)
  const headL = new THREE.SpotLight(0xfff5e0, 0, 58, Math.PI / 5.2, 0.45, 1.3);
  headL.position.set(-0.65, 0.85, 1.9);
  headL.target.position.set(-0.65, 0.1, 24);
  const headR = new THREE.SpotLight(0xfff5e0, 0, 58, Math.PI / 5.2, 0.45, 1.3);
  headR.position.set(0.65, 0.85, 1.9);
  headR.target.position.set(0.65, 0.1, 24);
  root.add(headL, headL.target, headR, headR.target);

  // Nitro blue exhaust glow, exhaust flame cones, working player brake lights & 3-point Garage Showroom lights
  const nitroLight = new THREE.PointLight(0x22aaff, 0, 10, 2);
  nitroLight.position.set(0, 0.45, -2.2);
  const garageLight = new THREE.PointLight(0xfff4e0, 0, 20, 1.3);
  garageLight.position.set(2.8, 4.4, 3.6);
  const garageRim = new THREE.PointLight(0x7ab8ff, 0, 18, 1.4);
  garageRim.position.set(-3.4, 2.8, -3.2);
  root.add(nitroLight, garageLight, garageRim);

  // Grounded soft contact shadow disc under player vehicle
  const playerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.78, depthWrite: false })
  );
  playerShadow.rotation.x = -Math.PI / 2;
  playerShadow.position.y = 0.04;
  root.add(playerShadow);

  // Working player red brake lights + Nitro blue exhaust flame cones!
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 1.4, roughness: 0.15 });
  const brakeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.05), brakeMat);
  const brakeR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.05), brakeMat);
  bodyPivot.add(brakeL, brakeR);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38d6ff, transparent: true, opacity: 0.85, depthWrite: false });
  const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.15, 8), flameMat);
  flameL.rotation.x = -Math.PI / 2;
  const flameR = flameL.clone();
  flameL.visible = flameR.visible = false;
  bodyPivot.add(flameL, flameR);

  scene.add(root);

  let currentSpec = PLAYABLE_VEHICLES[0];
  let activeModel = null;

  const state = {
    s: 40,
    d: 5.0,
    speed: 0,       // m/s
    latVel: 0,      // m/s lateral
    steer: 0,       // [-1..1]
    roll: 0,
    pitch: 0,
    integrity: 100,
    nitro: 100,
    nitroActive: false,
    score: 0,
    distance: 0,
    lap: 1,
    nearMisses: 0,
    combo: 0,
    comboTimer: 0,
    topKmh: 0,
    camMode: 0,     // 0=Chase, 1=Close Sport, 2=Hood
    crashing: false,
    crashTimer: 0,
    crashSpin: 0,
    crashCaptured: false,
    crashSnapUrl: '',
    invulnTimer: 0,
    wasStoppedAtRed: -1,
    prevS: 40,
    shake: 0,
    lastSector: '',
    vipOvertakeCooldown: 0,
    // Garage turntable angle
    garageAngle: 0.65,
  };

  function setVehicle(id) {
    const sp = PLAYABLE_VEHICLES.find((v) => v.id === id) || PLAYABLE_VEHICLES[0];
    currentSpec = sp;
    if (activeModel) { bodyPivot.remove(activeModel); activeModel = null; }
    const tpl = vehicleTemplates[sp.glb];
    if (tpl) {
      activeModel = tpl.clone(true);
      bodyPivot.add(activeModel);
    }
    // Scale contact shadow & position brake lights + nitro flames to vehicle dimensions
    playerShadow.scale.set(sp.hw / 1.0, sp.hl / 2.2, 1);
    const bx = sp.isBike ? 0.0 : sp.hw * 0.56;
    const by = sp.isBike ? 0.84 : 0.78;
    const bz = -sp.hl * 0.88;
    brakeL.position.set(-bx, by, bz);
    brakeR.position.set( bx, by, bz);
    brakeR.visible = !sp.isBike;
    flameL.position.set(sp.isBike ? 0.16 : -0.36, 0.36, bz - 0.52);
    flameR.position.set(0.36, 0.36, bz - 0.52);
    return sp;
  }

  function resetRun(startS = 40, startD = 5.0) {
    state.s = wrapS(startS);
    state.prevS = state.s;
    state.d = startD;
    state.speed = 24; // Smooth rolling start (~86 km/h)
    state.latVel = 0;
    state.steer = 0;
    state.roll = 0;
    state.pitch = 0;
    state.integrity = 100;
    state.nitro = 100;
    state.nitroActive = false;
    state.score = 0;
    state.distance = 0;
    state.lap = 1;
    state.nearMisses = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.topKmh = 86;
    state.crashing = false;
    state.crashTimer = 0;
    state.crashSpin = 0;
    state.crashCaptured = false;
    state.crashSnapUrl = '';
    state.invulnTimer = 0.6;
    state.wasStoppedAtRed = -1;
    state.shake = 0;
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.position.set(0, 0, 0);
  }

  function setNightLights(isNight) {
    headL.intensity = isNight ? 18 : 0;
    headR.intensity = isNight ? 18 : 0;
  }

  function triggerCrash(renderer) {
    if (state.crashing) return;
    state.crashing = true;
    state.crashTimer = 2.15;
    state.crashSpin = (Math.random() > 0.5 ? 1 : -1) * (currentSpec.isBike ? 4.2 : 2.3);
    state.shake = 1.0;
    audio.playCrash();
    particles.burst(root.position.x, root.position.y + 0.5, root.position.z, 24, 'spark');
    particles.burst(root.position.x, root.position.y + 0.5, root.position.z, 14, 'smoke');
    onAlert('💥 HEAVY IMPACT — SLOW MOTION', 'danger');
  }

  function update(dt, timeSec, input, traffic, mode, renderer, camera) {
    // mode: 'home' | 'garage' | 'play' | 'demo' | 'gameover'
    if (mode === 'garage') {
      garageLight.intensity = 22;
      garageRim.intensity = 12;
      flameL.visible = flameR.visible = false;
      brakeL.visible = brakeR.visible = false;
      state.garageAngle += dt * 0.55;
      const f = ringFrame(65, 5.0);
      root.position.set(f.x, f.y, f.z);
      root.rotation.set(0, f.yaw + state.garageAngle, 0);
      bodyPivot.rotation.set(0, 0, 0);
      // Clean studio-style low-angle turntable camera
      const dist = currentSpec.isBike ? 4.4 : 6.1;
      camera.fov += (46 - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
      camera.position.set(f.x + f.rx * 1.4 + f.tx * dist, f.y + 2.15, f.z + f.rz * 1.4 + f.tz * dist);
      camera.lookAt(f.x, f.y + (currentSpec.isBike ? 0.72 : 0.95), f.z);
      return;
    }

    garageLight.intensity = 0;
    garageRim.intensity = 0;
    brakeL.visible = true;
    brakeR.visible = !currentSpec.isBike;
    if (mode === 'home' || mode === 'demo') {
      // Smooth AI cruise along the Jogja Ring Road!
      const cruiseSpd = mode === 'home' ? 28 : 38;
      state.speed += (cruiseSpd - state.speed) * Math.min(1, dt * 3);
      state.s = wrapS(state.s + state.speed * dt);
      const targetD = mode === 'demo' ? (5.0 + Math.sin(timeSec * 0.6) * 2.2) : 5.0;
      state.d += (targetD - state.d) * Math.min(1, dt * 2.5);
      const f = ringFrame(state.s, state.d);
      const slope = ringSlope(state.s, state.d);
      root.position.set(f.x, f.y, f.z);
      root.rotation.order = 'YXZ';
      root.rotation.set(-slope, f.yaw, 0);
      bodyPivot.rotation.set(0, 0, 0);

      const back = mode === 'home' ? 8.2 : 6.8;
      const lift = mode === 'home' ? 3.2 : 2.6;
      camera.fov += (58 - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
      camera.position.set(f.x - f.tx * back + f.rx * (mode === 'home' ? 1.8 : 0.4), f.y + lift, f.z - f.tz * back + f.rz * (mode === 'home' ? 1.8 : 0.4));
      camera.lookAt(f.x + f.tx * 18, f.y + 1.15, f.z + f.tz * 18);
      return;
    }

    if (mode === 'gameover') {
      // Slow orbit around wrecked vehicle
      state.garageAngle += dt * 0.35;
      const cx = root.position.x + Math.sin(state.garageAngle) * 7.5;
      const cz = root.position.z + Math.cos(state.garageAngle) * 7.5;
      camera.position.lerp(new THREE.Vector3(cx, root.position.y + 2.8, cz), Math.min(1, dt * 3));
      camera.lookAt(root.position.x, root.position.y + 0.8, root.position.z);
      return;
    }

    // === ACTIVE GAMEPLAY ===
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);

    // Slow-motion crash sequence!
    if (state.crashing) {
      const slowDt = dt * 0.25;
      state.crashTimer -= dt;
      state.speed = Math.max(0, state.speed - 22 * slowDt);
      state.s = wrapS(state.s + state.speed * slowDt);
      const f = ringFrame(state.s, state.d);
      root.position.set(f.x, f.y, f.z);
      bodyPivot.rotation.y += state.crashSpin * slowDt;
      if (currentSpec.isBike) {
        // Low-side motorbike slide!
        bodyPivot.rotation.z = THREE.MathUtils.lerp(bodyPivot.rotation.z, Math.PI * 0.44, Math.min(1, dt * 4));
      } else {
        bodyPivot.rotation.z = Math.sin(state.crashTimer * 6) * 0.14;
      }

      // Dramatic orbiting low slow-mo crash camera
      const ang = (2.15 - state.crashTimer) * 1.15;
      camera.position.set(
        f.x - f.tx * (6.2 * Math.cos(ang)) + f.rx * (5.2 * Math.sin(ang)),
        f.y + 2.1,
        f.z - f.tz * (6.2 * Math.cos(ang)) + f.rz * (5.2 * Math.sin(ang))
      );
      camera.lookAt(f.x, f.y + 0.8, f.z);

      // Capture crisp crash freeze-frame mid slow-mo!
      if (!state.crashCaptured && state.crashTimer < 1.35) {
        state.crashCaptured = true;
        try {
          renderer.render(scene, camera);
          state.crashSnapUrl = renderer.domElement.toDataURL('image/jpeg', 0.90);
        } catch (_) {}
      }

      if (state.crashTimer <= 0) {
        onGameOver(state);
      }
      return;
    }

    const maxMs = currentSpec.maxKmh / 3.6;
    const nitroBoost = (input.nitro && state.nitro > 4 && !input.brake) ? 1.24 : 1.0;
    state.nitroActive = nitroBoost > 1.0;
    if (state.nitroActive) {
      state.nitro = Math.max(0, state.nitro - 26 * dt);
      nitroLight.intensity = 4.6;
      const flicker = 0.85 + Math.random() * 0.35;
      flameL.visible = true;
      flameR.visible = !currentSpec.isBike;
      flameL.scale.set(1, flicker, 1);
      flameR.scale.set(1, flicker, 1);
    } else {
      state.nitro = Math.min(100, state.nitro + 6.5 * dt);
      nitroLight.intensity = 0;
      flameL.visible = flameR.visible = false;
    }

    // Working player brake lights + high-speed drift tire smoke!
    brakeMat.emissiveIntensity = input.brake ? 4.4 : 1.3;
    if (Math.abs(state.steer) > 0.72 && state.speed > 33 && Math.random() < 0.45) {
      particles.burst(root.position.x, root.position.y + 0.15, root.position.z, 1, 'smoke');
    }

    // Landmark Sector Toast on iconic Jogja sections
    const curSec = getSector(state.s);
    if (curSec !== state.lastSector) {
      state.lastSector = curSec;
      if (/FLYOVER|UNDERPASS|MONJALI|PAKUWON/.test(curSec)) {
        onAlert(`📍 ${curSec}`, 'info');
      }
    }

    // VIP Convoy Overtake Bonus (+750 PTS · +25% NITRO!)
    if (state.vipOvertakeCooldown > 0) state.vipOvertakeCooldown = Math.max(0, state.vipOvertakeCooldown - dt);
    if (traffic.convoyLead && state.vipOvertakeCooldown <= 0) {
      const dLead = deltaS(traffic.convoyLead.s, state.s);
      if (dLead > 2.5 && dLead < 10.0 && state.speed > traffic.convoyLead.speed + 4) {
        state.vipOvertakeCooldown = 14.0;
        state.score += 750;
        state.nitro = Math.min(100, state.nitro + 25);
        audio.playBonus();
        onAlert('🚨 VIP CONVOY OVERTAKE! +750 PTS · +25% NITRO', 'lap');
      }
    }

    // Acceleration / Braking
    if (input.brake) {
      state.speed = Math.max(0, state.speed - 36 * dt);
      state.pitch = THREE.MathUtils.lerp(state.pitch, 0.045, Math.min(1, dt * 8));
    } else {
      const accel = input.gas ? currentSpec.accel * nitroBoost : currentSpec.accel * 0.62;
      const cap = maxMs * nitroBoost;
      if (state.speed < cap) {
        state.speed = Math.min(cap, state.speed + accel * dt);
      } else {
        state.speed = Math.max(cap, state.speed - 14 * dt);
      }
      state.pitch = THREE.MathUtils.lerp(state.pitch, state.nitroActive ? -0.045 : -0.015, Math.min(1, dt * 7));
    }

    // Steering & Lane Physics
    const targetSteer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 11);
    const latSpeed = (8.8 + Math.min(6.0, state.speed * 0.12)) * currentSpec.grip;
    const nextD = state.d + state.steer * latSpeed * dt;

    // Concrete Divider between Fast Lanes (d<=8.5) & Jalur Lambat (d>=9.5) — smooth openings every 120m!
    const divActive = hasDividerAt(state.s);
    if (divActive && ((state.d < 8.95 && nextD >= 8.55) || (state.d > 9.05 && nextD <= 9.55))) {
      // Gently guide along divider rather than getting stuck
      state.d = state.d < 9.0 ? 8.50 : 9.58;
      if (Math.abs(state.steer) > 0.5 && state.speed > 18) {
        particles.burst(root.position.x, root.position.y + 0.3, root.position.z, 3, 'spark');
      }
    } else {
      state.d = Math.max(1.65, Math.min(13.15, nextD));
    }

    // Chassis roll / Ninja H2 counter-steer bike lean (±26 deg)!
    const maxRoll = currentSpec.isBike ? 0.45 : 0.085;
    state.roll = THREE.MathUtils.lerp(state.roll, -state.steer * maxRoll, Math.min(1, dt * 9));

    // Advance along Ring Road
    const ds = state.speed * dt;
    state.prevS = state.s;
    state.s = wrapS(state.s + ds);
    state.distance += ds;
    const kmh = state.speed * 3.6;
    if (kmh > state.topKmh) state.topKmh = kmh;

    // Score ticks smoothly with speed & Jalur Lambat bonus
    state.score += ds * (1.2 + (kmh > 140 ? 0.8 : 0) + (state.d > 9.4 ? 0.5 : 0));

    // Full 360° Ring Road Lap Celebration!
    if (state.s < state.prevS && state.distance > RING_LEN * 0.7) {
      state.lap += 1;
      state.score += 2500;
      state.integrity = Math.min(100, state.integrity + 25);
      audio.playLap();
      onAlert(`🏁 LAP ${state.lap - 1} COMPLETE! +2,500 PTS · +25% REPAIR`, 'lap');
    }

    // Signalized Intersections: Clean Green Launch Bonus!
    for (let i = 0; i < INTERSECTIONS.length; i++) {
      const inter = INTERSECTIONS[i];
      const distToLine = deltaS(state.s, inter.s - 10);
      const sig = getLightState(timeSec, i).state;
      if (distToLine > 0 && distToLine < 26 && sig === 'RED' && state.speed < 6.5) {
        state.wasStoppedAtRed = i;
      }
      if (state.wasStoppedAtRed === i && sig === 'GREEN' && state.speed > 12) {
        state.wasStoppedAtRed = -1;
        state.score += 500;
        state.nitro = Math.min(100, state.nitro + 40);
        audio.playBonus();
        onAlert('🟢 CLEAN GREEN LAUNCH! +500 PTS · +40% NITRO', 'bonus');
      }
    }

    // Place player strictly on road surface
    const f = ringFrame(state.s, state.d);
    const slope = ringSlope(state.s, state.d);
    root.position.set(f.x, f.y, f.z);
    root.rotation.order = 'YXZ';
    root.rotation.set(-slope, f.yaw, 0);
    bodyPivot.rotation.set(state.pitch, state.steer * 0.08, state.roll);

    // === FAIR, FUN TRAFFIC COLLISIONS & NEAR-MISSES ===
    let closestSiren = 999;
    for (const v of traffic.vehicles) {
      if (v.knocked > 0) continue;
      if (v.isPolice) {
        const sd = Math.abs(deltaS(state.s, v.s));
        if (sd < closestSiren) closestSiren = sd;
      }
      if (v.dir < 0) continue; // Oncoming across median

      const dsV = deltaS(state.s, v.s);
      const absDs = Math.abs(dsV);
      const absDd = Math.abs(state.d - v.d);
      const sumL = currentSpec.hl + v.hl;
      const sumW = currentSpec.hw + v.hw;

      if (absDs < sumL * 0.92 && absDd < sumW * 0.92) {
        if (state.invulnTimer > 0) continue;
        const relSpd = Math.abs(state.speed - v.speed);
        const isSideGraze = absDd > sumW * 0.56 || absDs < sumL * 0.45;

        // 1. Car vs Motorbike: motorbike tumbles realistically, car only takes -2%..-4% scratch!
        if (!currentSpec.isBike && v.isMoto) {
          const dmg = (2 + Math.min(2, relSpd * 0.1)) / currentSpec.armor;
          state.integrity = Math.max(1, state.integrity - dmg);
          state.invulnTimer = 0.45;
          state.shake = 0.35;
          const push = state.d < v.d ? 1 : -1;
          traffic.knockVehicle(v, f.tx * 0.6 + f.rx * push, f.tz * 0.6 + f.rz * push, 12);
          particles.burst(v.root.position.x, v.root.position.y + 0.5, v.root.position.z, 10, 'spark');
          audio.playScrape();
          onAlert('🛵 MOTORBIKE CLIPPED · -3%', 'warn');
          continue;
        }

        // 2. Slow Bumper Tap (relSpd < 5 m/s): -1%..-2%, NEVER wreck!
        if (relSpd < 5.0) {
          const dmg = (1.5 / currentSpec.armor);
          state.integrity = Math.max(1, state.integrity - dmg);
          state.speed = Math.max(v.speed - 1.5, state.speed * 0.85);
          state.invulnTimer = 0.5;
          state.shake = 0.2;
          audio.playScrape();
          onAlert('BUMPER TAP · -2%', 'warn');
          continue;
        }

        // 3. Side Graze (relSpd < 18.5 m/s or glancing contact): -3%..-8%, sparks + bounce, NEVER Game Over!
        if (isSideGraze || relSpd < 18.5) {
          const dmg = (3.5 + Math.min(4.5, (relSpd - 4) * 0.3)) / currentSpec.armor;
          state.integrity = Math.max(0, state.integrity - dmg);
          const bounceDir = state.d < v.d ? -1 : 1;
          state.d = Math.max(1.65, Math.min(13.15, state.d + bounceDir * 1.1));
          state.speed *= 0.86;
          state.invulnTimer = 0.55;
          state.shake = 0.45;
          particles.burst(root.position.x, root.position.y + 0.6, root.position.z, 12, 'spark');
          audio.playScrape();
          if (state.integrity <= 0) {
            triggerCrash(renderer);
          } else {
            onAlert(`⚡ SIDE GRAZE · -${Math.round(dmg)}%`, 'warn');
          }
          continue;
        }

        // 4. Heavy High-Speed Impact -> Slow-Mo Crash!
        const heavyDmg = (38 + (relSpd - 18.5) * 3.0) / currentSpec.armor;
        state.integrity = Math.max(0, state.integrity - heavyDmg);
        traffic.knockVehicle(v, f.tx, f.tz, 14);
        if (state.integrity <= 0 || relSpd >= 26) {
          state.integrity = 0;
          triggerCrash(renderer);
        } else {
          state.speed *= 0.45;
          state.invulnTimer = 0.7;
          state.shake = 0.75;
          particles.burst(root.position.x, root.position.y + 0.6, root.position.z, 16, 'spark');
          audio.playCrash();
          onAlert(`💥 HARD HIT · -${Math.round(heavyDmg)}%`, 'danger');
        }
      } else if (v.nearMissCooldown <= 0 && absDs < sumL + 1.8 && absDd < sumW + 1.35 && state.speed > 22) {
        // Near-Miss Combo!
        v.nearMissCooldown = 2.4;
        state.nearMisses += 1;
        state.combo = Math.min(10, state.combo + 1);
        state.comboTimer = 3.2;
        const pts = 150 * state.combo;
        state.score += pts;
        state.nitro = Math.min(100, state.nitro + 12);
        audio.playNearMiss(v.isMoto);
        onAlert(`🔥 NEAR MISS ×${state.combo}  +${pts}`, 'bonus');
      }
    }

    // Cross-traffic collision at RED intersections
    for (const cc of traffic.crossCars) {
      if (!cc.active) continue;
      const dist = root.position.distanceTo(cc.root.position);
      if (dist < 2.7 && state.invulnTimer <= 0) {
        if (state.speed > 18) {
          state.integrity = 0;
          triggerCrash(renderer);
        } else {
          state.integrity = Math.max(1, state.integrity - 8);
          state.speed *= 0.4;
          state.invulnTimer = 0.7;
          audio.playScrape();
          onAlert('🚨 RED LIGHT CLIP · -8%', 'danger');
        }
      }
    }

    // Update WebAudio engine + underpass ceiling reverb + POLRI siren Doppler
    audio.update(kmh, currentSpec.maxKmh, currentSpec.id, isInUnderpass(state.s, state.d), closestSiren, timeSec, true);

    // Dynamic Chase / Sport / Hood Camera
    const targetFov = (state.camMode === 2 ? 70 : 60) + (state.nitroActive ? 10 : Math.min(8, (kmh / 260) * 8));
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
    camera.updateProjectionMatrix();

    const shkX = (Math.random() - 0.5) * state.shake * 0.45;
    const shkY = (Math.random() - 0.5) * state.shake * 0.35;
    if (state.camMode === 2) {
      // Hood cam
      camera.position.set(f.x + f.tx * 0.9 + shkX, f.y + (currentSpec.isBike ? 1.25 : 1.48) + shkY, f.z + f.tz * 0.9);
      camera.lookAt(f.x + f.tx * 34, f.y + 1.0, f.z + f.tz * 34);
    } else {
      const back = state.camMode === 1 ? 4.8 : (currentSpec.isBike ? 4.6 : 6.4);
      const lift = state.camMode === 1 ? 1.95 : (currentSpec.isBike ? 2.0 : 2.55);
      const desired = new THREE.Vector3(
        f.x - f.tx * back + f.rx * (state.steer * 0.55) + shkX,
        f.y + lift + shkY,
        f.z - f.tz * back + f.rz * (state.steer * 0.55)
      );
      camera.position.lerp(desired, Math.min(1, dt * 11));
      camera.lookAt(f.x + f.tx * 18, f.y + 1.1, f.z + f.tz * 18);
    }
  }

  return {
    root,
    state,
    getSpec: () => currentSpec,
    setVehicle,
    resetRun,
    setNightLights,
    triggerCrash,
    update,
    cycleCamera() {
      state.camMode = (state.camMode + 1) % 3;
      return ['CHASE', 'SPORT', 'HOOD'][state.camMode];
    },
  };
}
