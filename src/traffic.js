// Ring Road Race Yogyakarta — Traffic Pool, Motorbike-Packed Jalur Lambat, POLRI+Alphard Convoy & Sparse Cross-Traffic
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  RING_LEN, INTERSECTIONS,
  wrapS, deltaS, ringFrame, ringSlope, getLightState
} from './ring.js';
import { normalizeVehicleMaterials, getContactShadowTexture } from './renderer.js';

export const TRAFFIC_SPECS = {
  trf_ojol:      { glb: 'trf_ojol.glb',      hw: 0.45, hl: 1.02, isMoto: true,  scale: [1, 1, 1] },
  trf_motor:     { glb: 'trf_motor.glb',     hw: 0.45, hl: 1.02, isMoto: true,  scale: [1, 1, 1] },
  trf_polisi:    { glb: 'trf_polisi.glb',    hw: 1.08, hl: 2.38, isPolice: true, scale: [1, 1, 1] },
  alphard:       { glb: 'alphard.glb',       hw: 1.10, hl: 2.46, isVip: true,   scale: [1, 1, 1] },
  trf_bus:       { glb: 'trf_bus.glb',       hw: 1.44, hl: 4.65, isHeavy: true, scale: [1, 1, 1] },
  fortuner:      { glb: 'fortuner.glb',      hw: 1.05, hl: 2.38, scale: [1, 1, 1] },
  trf_wuling:    { glb: 'trf_wuling.glb',    hw: 0.88, hl: 1.54, scale: [1, 1, 1] },
  trf_tahubulat: { glb: 'trf_tahubulat.glb', hw: 0.84, hl: 1.85, scale: [1, 1, 1] },
  trf_pertamina: { glb: 'trf_pertamina.glb', hw: 1.08, hl: 4.05, isHeavy: true, scale: [1.18, 0.58, 1.0] },
  trf_box:       { glb: 'trf_box.glb',       hw: 1.18, hl: 2.86, isHeavy: true, scale: [1, 1, 1] },
  jazz:          { glb: 'jazz.glb',          hw: 0.96, hl: 2.02, scale: [1, 1, 1] },
  yaris:         { glb: 'yaris.glb',         hw: 0.98, hl: 2.00, scale: [1, 1, 1] },
};

export async function createTrafficSystem(scene, sharedVehicleTemplates = null) {
  const loader = new GLTFLoader();
  const templates = sharedVehicleTemplates || {};

  await Promise.all(
    Object.entries(TRAFFIC_SPECS).map(async ([key, sp]) => {
      if (templates[sp.glb]) return;
      try {
        const gltf = await loader.loadAsync(`./assets/cars/${sp.glb}`);
        normalizeVehicleMaterials(gltf.scene, { isPolice: !!sp.isPolice });
        templates[sp.glb] = gltf.scene;
      } catch (e) {
        console.warn('[TRAFFIC] Failed to load', sp.glb, e);
      }
    })
  );

  const group = new THREE.Group();
  const vehicles = [];
  const crossCars = [];
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xffe8b0, emissiveIntensity: 2.6, roughness: 0.1 });
  const tailGeo = new THREE.BoxGeometry(0.28, 0.12, 0.06);
  const headGeo = new THREE.BoxGeometry(0.30, 0.14, 0.06);

  function spawnVehicle(type, opts) {
    const sp = TRAFFIC_SPECS[type];
    const tpl = templates[sp.glb];
    if (!tpl) return null;

    const root = new THREE.Group();
    const model = tpl.clone(true);
    model.scale.set(...sp.scale);
    root.add(model);

    // Grounded soft contact shadow disc so every vehicle looks planted on asphalt!
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(sp.hw * 2.5, sp.hl * 2.35), shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.035;
    root.add(sh);

    // Working twin red taillights / brake lights (and warm headlights on oncoming vehicles!)
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2230, emissive: 0xff1120, emissiveIntensity: 1.35, roughness: 0.15 });
    const ty = sp.isMoto ? 0.85 : (sp.isHeavy ? 1.15 : 0.78);
    const tx = sp.isMoto ? 0.0 : sp.hw * 0.64;
    if (sp.isMoto) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.06), tailMat);
      tl.position.set(0, ty, -sp.hl * 0.96);
      root.add(tl);
    } else {
      const tlL = new THREE.Mesh(tailGeo, tailMat); tlL.position.set(-tx, ty, -sp.hl * 0.98);
      const tlR = new THREE.Mesh(tailGeo, tailMat); tlR.position.set( tx, ty, -sp.hl * 0.98);
      root.add(tlL, tlR);
      const hlL = new THREE.Mesh(headGeo, headMat); hlL.position.set(-tx, ty, sp.hl * 0.98);
      const hlR = new THREE.Mesh(headGeo, headMat); hlR.position.set( tx, ty, sp.hl * 0.98);
      root.add(hlL, hlR);
    }

    // Subtle headlight/taillight glow meshes
    let strobeBlue = null, strobeRed = null, strobeLight = null;
    if (sp.isPolice) {
      const bMat = new THREE.MeshStandardMaterial({ color: 0x2288ff, emissive: 0x0066ff, emissiveIntensity: 3.5, roughness: 0.1 });
      const rMat = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 3.5, roughness: 0.1 });
      strobeBlue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), bMat);
      strobeBlue.position.set(-0.28, 1.66, 0.15);
      strobeRed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), rMat);
      strobeRed.position.set(0.28, 1.66, 0.15);
      strobeLight = new THREE.PointLight(0x2288ff, 3.2, 22, 1.6);
      strobeLight.position.set(0, 2.2, 0.2);
      root.add(strobeBlue, strobeRed, strobeLight);
    } else if (type === 'fortuner') {
      // Subtle grille strobe for Fortuner Arogan
      const bMat = new THREE.MeshStandardMaterial({ color: 0x44aaff, emissive: 0x2288ff, emissiveIntensity: 2.2, roughness: 0.1 });
      strobeBlue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), bMat);
      strobeBlue.position.set(-0.24, 0.92, 2.38);
      strobeRed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), bMat.clone());
      strobeRed.position.set(0.24, 0.92, 2.38);
      root.add(strobeBlue, strobeRed);
    }

    group.add(root);
    const v = {
      type,
      sp,
      root,
      s: wrapS(opts.s),
      d: opts.d,
      targetD: opts.d,
      speed: opts.speed,
      baseSpeed: opts.speed,
      dir: opts.dir || 1,
      role: opts.role || 'fast', // 'slowBike' | 'fast' | 'convoyLead' | 'convoyVip' | 'oncoming'
      hw: sp.hw,
      hl: sp.hl,
      isMoto: !!sp.isMoto,
      isPolice: !!sp.isPolice,
      strobeBlue,
      strobeRed,
      strobeLight,
      tailMat,
      // Tumbling state if knocked by player
      knocked: 0,
      knockVx: 0,
      knockVy: 0,
      knockVz: 0,
      knockSpin: 0,
      nearMissCooldown: 0,
      openLaneAtRed: opts.openLaneAtRed || false,
    };
    vehicles.push(v);
    return v;
  }

  // 1. POLRI Patwal + Black Alphard VIP Convoy (single-file: Patwal ahead, Alphard 10.5m behind!)
  const convoyLead = spawnVehicle('trf_polisi', { s: 440, d: 2.6, speed: 29.0, role: 'convoyLead' });
  const convoyVip  = spawnVehicle('alphard',    { s: 429.5, d: 2.6, speed: 29.0, role: 'convoyVip' });

  // 2. Motorbike-Packed Jalur Lambat: 20 Abang Gojek & Commuters STRICTLY locked inside d in [10.3, 12.4]!
  for (let i = 0; i < 20; i++) {
    const type = i % 2 === 0 ? 'trf_ojol' : 'trf_motor';
    const laneD = i % 2 === 0 ? 10.45 : 12.15;
    spawnVehicle(type, {
      s: (i * (RING_LEN / 20) + 95) % RING_LEN,
      d: laneD,
      speed: 11.5 + (i % 4) * 1.4,
      role: 'slowBike',
    });
  }

  // 3. Fast-Lane Indonesian Traffic Mix (24 vehicles across lanes 2.5, 5.0, 7.5; leaves lane 7.5 open at red lights!)
  const fastTypes = [
    'trf_bus', 'fortuner', 'trf_wuling', 'trf_tahubulat',
    'trf_pertamina', 'trf_box', 'jazz', 'yaris', 'fortuner', 'trf_wuling', 'trf_bus', 'jazz',
  ];
  const fastLanes = [2.5, 5.0, 7.45];
  for (let i = 0; i < 24; i++) {
    const type = fastTypes[i % fastTypes.length];
    // Heavy buses/tankers stick to outer fast lanes 5.0 or 7.45
    const laneIdx = (type === 'trf_bus' || type === 'trf_pertamina' || type === 'trf_box')
      ? (1 + (i % 2))
      : (i % 3);
    const laneD = fastLanes[laneIdx];
    spawnVehicle(type, {
      s: (i * (RING_LEN / 24) + 180) % RING_LEN,
      d: laneD,
      speed: (type === 'trf_bus' || type === 'trf_pertamina') ? 16.5 : (19.0 + (i % 4) * 2.4),
      role: 'fast',
    });
  }

  // 4. Oncoming Traffic across the median (d = -3.2, -6.2) for alive Ring Road atmosphere
  const oncTypes = ['jazz', 'fortuner', 'trf_wuling', 'trf_bus', 'yaris', 'trf_box'];
  for (let i = 0; i < 12; i++) {
    spawnVehicle(oncTypes[i % oncTypes.length], {
      s: (i * (RING_LEN / 12) + 60) % RING_LEN,
      d: i % 2 === 0 ? -3.2 : -6.2,
      speed: 20 + (i % 3) * 3,
      dir: -1,
      role: 'oncoming',
    });
  }

  // 5. Sparse Cross-Traffic at Intersections (<= 2 cars/dir when RED, strictly grounded y = 0!)
  const crossTypes = ['jazz', 'trf_wuling', 'yaris', 'trf_ojol'];
  INTERSECTIONS.forEach((inter, idx) => {
    for (let k = 0; k < 2; k++) {
      const type = crossTypes[(idx + k) % crossTypes.length];
      const sp = TRAFFIC_SPECS[type];
      const tpl = templates[sp.glb];
      if (!tpl) continue;
      const root = new THREE.Group();
      const model = tpl.clone(true);
      model.scale.set(...sp.scale);
      root.add(model);
      root.visible = false;
      group.add(root);
      crossCars.push({
        interIdx: idx,
        interS: inter.s,
        root,
        offset: -32 + k * 24,
        side: k === 0 ? 1 : -1, // 1 = left->right, -1 = right->left
        speed: 13.5 + k * 2.0,
        hw: sp.hw,
        hl: sp.hl,
        active: false,
      });
    }
  });

  scene.add(group);

  function update(dt, timeSec, playerS) {
    // Keep VIP Alphard locked cleanly 10.5m behind POLRI Patwal single-file!
    if (convoyLead && convoyVip && convoyLead.knocked <= 0 && convoyVip.knocked <= 0) {
      convoyVip.s = wrapS(convoyLead.s - 10.5);
      convoyVip.d = convoyLead.d;
      convoyVip.speed = convoyLead.speed;
    }

    const strobePhase = Math.floor(timeSec * 9.5) % 2;

    for (const v of vehicles) {
      if (v.nearMissCooldown > 0) v.nearMissCooldown = Math.max(0, v.nearMissCooldown - dt);

      if (v.knocked > 0) {
        // Tumbling / low-side physics after impact
        v.knocked = Math.max(0, v.knocked - dt);
        v.root.position.x += v.knockVx * dt;
        v.root.position.y = Math.max(0.25, v.root.position.y + v.knockVy * dt);
        v.root.position.z += v.knockVz * dt;
        v.knockVy -= 14.5 * dt;
        v.root.rotation.z += v.knockSpin * dt;
        v.root.rotation.y += v.knockSpin * 0.6 * dt;
        if (v.knocked <= 0) {
          // Respawn cleanly ahead/behind away from player
          v.s = wrapS(playerS + 320 + Math.random() * 600);
          v.root.rotation.set(0, 0, 0);
        }
        continue;
      }

      // Red-light stopping for fast lanes (always leave lane d=2.5 open OR lane d=7.45 open so player can thread!)
      let targetSpd = v.baseSpeed;
      if (v.role === 'fast' || v.role === 'slowBike') {
        for (let i = 0; i < INTERSECTIONS.length; i++) {
          const inter = INTERSECTIONS[i];
          const distAhead = deltaS(v.s, inter.s - 13);
          if (distAhead > 0 && distAhead < 38) {
            const st = getLightState(timeSec, i).state;
            if (st === 'RED' || st === 'AMBER') {
              // Leave one random lane open per intersection so traffic never 100% walls the road
              const openLane = (i % 2 === 0) ? 2.5 : 7.45;
              if (Math.abs(v.d - openLane) > 0.8) {
                targetSpd = distAhead < 6 ? 0 : Math.min(targetSpd, distAhead * 0.55);
              }
            }
          }
        }
      }

      // Simple headway spacing in same lane to avoid vehicles overlapping each other
      if (v.role !== 'convoyVip') {
        for (let j = 0; j < vehicles.length; j++) {
          const o = vehicles[j];
          if (o === v || o.dir !== v.dir || o.knocked > 0) continue;
          if (Math.abs(o.d - v.d) < 1.35) {
            const gap = v.dir > 0 ? deltaS(v.s, o.s) : deltaS(o.s, v.s);
            const minGap = v.hl + o.hl + 7.5;
            if (gap > 0 && gap < minGap) {
              targetSpd = Math.min(targetSpd, Math.max(0, o.speed - 2.0));
            }
          }
        }
      }

      v.speed += (targetSpd - v.speed) * Math.min(1, dt * 4.5);
      // Working brake lights: flare bright red when decelerating or stopped at red light!
      if (v.tailMat) {
        const braking = targetSpd < v.speed - 1.5 || v.speed < 2.0;
        v.tailMat.emissiveIntensity = braking ? 3.8 : 1.35;
      }
      if (v.role !== 'convoyVip') {
        v.s = wrapS(v.s + v.speed * v.dir * dt);
      }

      // STRICT JALUR LAMBAT LOCK: slowBike NEVER leaves d in [10.0, 12.6], NEVER spins!
      if (v.role === 'slowBike') {
        v.d = Math.max(10.0, Math.min(12.6, v.d));
      }

      // Ground strictly to ringElev(s, d) and align pitch to ringSlope(s, d) (ZERO sky spawns!)
      const f = ringFrame(v.s, v.d);
      const slope = ringSlope(v.s, v.d);
      v.root.position.set(f.x, f.y, f.z);
      const yaw = v.dir > 0 ? f.yaw : (f.yaw + Math.PI);
      v.root.rotation.order = 'YXZ';
      v.root.rotation.set(-slope * v.dir, yaw, 0);

      // Animated POLRI & Fortuner strobes
      if (v.strobeBlue && v.strobeRed) {
        v.strobeBlue.material.emissiveIntensity = strobePhase === 0 ? 4.2 : 0.25;
        v.strobeRed.material.emissiveIntensity  = strobePhase === 1 ? 4.2 : 0.25;
        if (v.strobeLight) {
          v.strobeLight.color.setHex(strobePhase === 0 ? 0x1e88ff : 0xff2233);
          v.strobeLight.intensity = 3.4;
        }
      }
    }

    // Sparse cross-traffic only when intersection is RED (<= 2 cars/dir, strictly grounded y=0)
    for (const cc of crossCars) {
      const st = getLightState(timeSec, cc.interIdx).state;
      if (st === 'RED') {
        cc.active = true;
        cc.root.visible = true;
        cc.offset += cc.speed * cc.side * dt;
        if (cc.offset > 34) cc.offset = -34;
        if (cc.offset < -34) cc.offset = 34;
        const f = ringFrame(cc.interS + (cc.side > 0 ? -3.2 : 3.2), cc.offset);
        cc.root.position.set(f.x, 0.02, f.z);
        cc.root.rotation.set(0, f.yaw + (cc.side > 0 ? Math.PI / 2 : -Math.PI / 2), 0);
      } else {
        cc.active = false;
        cc.root.visible = false;
        cc.offset = cc.side > 0 ? -32 : 32;
      }
    }
  }

  function knockVehicle(v, impactDirX, impactDirZ, strength) {
    v.knocked = 2.6;
    v.knockVx = impactDirX * strength;
    v.knockVy = v.isMoto ? 4.8 : 2.2;
    v.knockVz = impactDirZ * strength;
    v.knockSpin = (Math.random() > 0.5 ? 1 : -1) * (v.isMoto ? 8.5 : 3.5);
  }

  return {
    group,
    vehicles,
    crossCars,
    convoyLead,
    convoyVip,
    templates,
    update,
    knockVehicle,
    resetPositions() {
      if (convoyLead && convoyVip) {
        convoyLead.s = 440; convoyLead.knocked = 0; convoyLead.root.rotation.set(0, 0, 0);
        convoyVip.s = 429.5; convoyVip.knocked = 0; convoyVip.root.rotation.set(0, 0, 0);
      }
      vehicles.forEach((v) => {
        if (v.knocked > 0) {
          v.knocked = 0;
          v.root.rotation.set(0, 0, 0);
        }
      });
    },
  };
}
