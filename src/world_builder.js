// Ring Road Race Yogyakarta V3 — Dense 12-GLB Jogja Corridor, Background Kampung/Skyline, Multi-Species Tropical Trees & PLN Poles
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  RING_LEN, INTERSECTIONS, UNDERPASSES,
  ringFrame, deltaS, getLightState
} from './ring.js';
import { normalizeWorldMaterials } from './renderer.js';

const WORLD_GLBS = [
  'ruko_jogja_a.glb',
  'ruko_jogja_b.glb',
  'indomaret_3d.glb',
  'alfamart_3d.glb',
  'spbu_pertamina_3d.glb',
  'halte_transjogja_3d.glb',
  'warung_angkringan_3d.glb',
  'monjali_3d.glb',
  'pakuwon_mall_3d.glb',
  'gantry_jogja_3d.glb',
  'baliho_jogja_3d.glb',
  'masjid_jogja_3d.glb',
];

function isClearOfIntersection(s, margin = 42) {
  for (const inter of INTERSECTIONS) {
    if (Math.abs(deltaS(s, inter.s)) < margin) return false;
  }
  return true;
}

export async function buildJogjaWorld(scene) {
  const loader = new GLTFLoader();
  const templates = {};

  await Promise.all(
    WORLD_GLBS.map(async (fn) => {
      try {
        const gltf = await loader.loadAsync(`./assets/world/${fn}`);
        normalizeWorldMaterials(gltf.scene);
        templates[fn] = gltf.scene;
      } catch (e) {
        console.warn('[WORLD] Failed to load', fn, e);
      }
    })
  );

  const worldGroup = new THREE.Group();

  function placeGLB(fn, s, d, rotOffset = 0, scale = 1.0, yOff = 0) {
    const tpl = templates[fn];
    if (!tpl) return null;
    const obj = tpl.clone(true);
    const f = ringFrame(s, d);
    obj.position.set(f.x, yOff, f.z);
    obj.rotation.set(0, f.yaw + rotOffset, 0);
    if (scale !== 1.0) obj.scale.setScalar(scale);
    worldGroup.add(obj);
    return obj;
  }

  // 1. Hero Iconic Yogyakarta Landmarks
  placeGLB('monjali_3d.glb',       980,  40, Math.PI / 2, 1.12, 0);
  placeGLB('pakuwon_mall_3d.glb',  2360, 40, Math.PI / 2, 1.05, 0);
  placeGLB('spbu_pertamina_3d.glb', 620, 27, Math.PI / 2, 1.0, 0);
  placeGLB('spbu_pertamina_3d.glb', 3120, 27, Math.PI / 2, 1.0, 0);
  placeGLB('spbu_pertamina_3d.glb', 4880, 27, Math.PI / 2, 1.0, 0);

  // Iconic roadside Mosques (Masjid Jogja with turquoise dome & minaret!)
  placeGLB('masjid_jogja_3d.glb',  1620, 29, Math.PI / 2, 1.0, 0);
  placeGLB('masjid_jogja_3d.glb',  4120, 29, Math.PI / 2, 1.0, 0);
  placeGLB('masjid_jogja_3d.glb',  2940, -25, -Math.PI / 2, 1.0, 0);

  // Tall Indonesian Steel-Truss Baliho Billboards at scenic vantage points
  [360, 1480, 2580, 3440, 4440, 5180].forEach((s, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    placeGLB('baliho_jogja_3d.glb', s, side > 0 ? 22 : -18, side > 0 ? Math.PI / 2 : -Math.PI / 2, 1.0, 0);
  });

  // 2. Overhead Green Jogja Highway Gantries (facing approaching players!)
  [45, 720, 1740, 2540, 3540, 4520, 5140].forEach((s) => {
    placeGLB('gantry_jogja_3d.glb', s, 4.2, Math.PI, 1.05, 0);
  });

  // 3. Dense Front-Row Jogja Ring Road Corridor (44m right / 52m left — NO barren gaps!)
  const rightPool = [
    'indomaret_3d.glb',
    'ruko_jogja_a.glb',
    'warung_angkringan_3d.glb',
    'ruko_jogja_b.glb',
    'alfamart_3d.glb',
    'ruko_jogja_a.glb',
    'halte_transjogja_3d.glb',
    'ruko_jogja_b.glb',
  ];
  const leftPool = [
    'ruko_jogja_b.glb',
    'alfamart_3d.glb',
    'ruko_jogja_a.glb',
    'indomaret_3d.glb',
    'warung_angkringan_3d.glb',
    'ruko_jogja_a.glb',
  ];

  const heroS = [980, 2360, 620, 3120, 4880, 1620, 4120];
  let rIdx = 0;
  for (let s = 76; s < RING_LEN - 48; s += 44) {
    if (!isClearOfIntersection(s, 42)) continue;
    if (heroS.some((hs) => Math.abs(deltaS(s, hs)) < 48)) continue;
    const fn = rightPool[rIdx++ % rightPool.length];
    const dRight = fn === 'halte_transjogja_3d.glb' ? 16.5 : (fn === 'warung_angkringan_3d.glb' ? 20.0 : 24.5);
    placeGLB(fn, s, dRight, Math.PI / 2, 1.0, 0);
  }

  let lIdx = 0;
  for (let s = 95; s < RING_LEN - 45; s += 52) {
    if (!isClearOfIntersection(s, 46)) continue;
    if (Math.abs(deltaS(s, 2940)) < 45) continue;
    const fn = leftPool[lIdx++ % leftPool.length];
    const dLeft = fn === 'warung_angkringan_3d.glb' ? -17.0 : -21.5;
    placeGLB(fn, s, dLeft, -Math.PI / 2, 1.0, 0);
  }

  // 4. Second-Row Yogyakarta Background Kampung Houses + Sleman Hotel/Campus Skyline (InstancedMesh!)
  const bgHouseGeo = new THREE.BoxGeometry(10, 5.4, 9);
  const bgHouseMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.88 });
  const bgRoofGeo  = new THREE.ConeGeometry(7.8, 3.2, 4);
  const bgRoofMat  = new THREE.MeshStandardMaterial({ color: 0x9c4627, roughness: 0.82 });

  const bgTowerGeo = new THREE.BoxGeometry(16, 22, 14);
  const bgTowerMat = new THREE.MeshStandardMaterial({ color: 0x5c6674, roughness: 0.72, metalness: 0.15 });
  const bgWinGeo   = new THREE.BoxGeometry(16.2, 1.4, 14.2);
  const bgWinMat   = new THREE.MeshStandardMaterial({ color: 0xffe29c, emissive: 0xffb84d, emissiveIntensity: 0.15, roughness: 0.3 });

  const houseSpots = [];
  const towerSpots = [];
  for (let s = 30; s < RING_LEN; s += 32) {
    const jitter = ((s * 37) % 18);
    houseSpots.push({ s, d: 46 + jitter, sc: 0.85 + ((s * 11) % 5) * 0.1 });
    houseSpots.push({ s: s + 14, d: -42 - jitter, sc: 0.8 + ((s * 19) % 5) * 0.1 });
    if (s % 160 === 30) {
      towerSpots.push({ s: s + 10, d: 74 + (s % 16), hSc: 0.8 + ((s * 7) % 7) * 0.22 });
    }
    if (s % 224 === 30) {
      towerSpots.push({ s: s + 20, d: -68 - (s % 14), hSc: 0.75 + ((s * 13) % 6) * 0.2 });
    }
  }

  const dummy = new THREE.Object3D();
  const hInst = new THREE.InstancedMesh(bgHouseGeo, bgHouseMat, houseSpots.length);
  const rInst = new THREE.InstancedMesh(bgRoofGeo, bgRoofMat, houseSpots.length);
  houseSpots.forEach((p, i) => {
    const f = ringFrame(p.s, p.d);
    dummy.position.set(f.x, 2.7 * p.sc, f.z);
    dummy.scale.set(p.sc, p.sc, p.sc);
    dummy.rotation.set(0, f.yaw, 0);
    dummy.updateMatrix();
    hInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(f.x, 6.8 * p.sc, f.z);
    dummy.rotation.set(0, f.yaw + Math.PI / 4, 0);
    dummy.updateMatrix();
    rInst.setMatrixAt(i, dummy.matrix);
  });
  worldGroup.add(hInst, rInst);

  const tInst = new THREE.InstancedMesh(bgTowerGeo, bgTowerMat, towerSpots.length);
  const wInst = new THREE.InstancedMesh(bgWinGeo, bgWinMat, towerSpots.length * 3);
  towerSpots.forEach((p, i) => {
    const f = ringFrame(p.s, p.d);
    const H = 22 * p.hSc;
    dummy.position.set(f.x, H * 0.5, f.z);
    dummy.scale.set(1, p.hSc, 1);
    dummy.rotation.set(0, f.yaw, 0);
    dummy.updateMatrix();
    tInst.setMatrixAt(i, dummy.matrix);

    for (let k = 0; k < 3; k++) {
      dummy.position.set(f.x, H * (0.32 + k * 0.24), f.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wInst.setMatrixAt(i * 3 + k, dummy.matrix);
    }
  });
  worldGroup.add(tInst, wInst);

  // 5. Real Multi-Species Indonesian Trees (Tropical Palms + Multi-Cluster Angsana Shade Trees — NO lollipop balls!)
  const palmTrunkGeo = new THREE.CylinderGeometry(0.16, 0.30, 7.2, 6);
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b543e, roughness: 0.92 });
  const frondGeo = new THREE.BoxGeometry(0.62, 0.10, 3.6);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x357a34, roughness: 0.82 });

  const shadeTrunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 4.4, 6);
  const shadeCrownGeo = new THREE.DodecahedronGeometry(2.15, 1);
  const shadeCrownMat = new THREE.MeshStandardMaterial({ color: 0x2a612d, roughness: 0.88 });

  const palmSpots = [];
  const shadeSpots = [];
  for (let s = 32; s < RING_LEN; s += 30) {
    if (!isClearOfIntersection(s, 32)) continue;
    if ((s / 30) % 2 === 0) {
      palmSpots.push({ s, d: 15.6, sc: 0.88 + ((s * 17) % 10) * 0.03 });
    } else {
      shadeSpots.push({ s, d: 16.0, sc: 0.85 + ((s * 13) % 10) * 0.03 });
    }
    if (s % 60 === 32) {
      palmSpots.push({ s: s + 10, d: -11.4, sc: 0.92 + ((s * 7) % 8) * 0.03 });
    }
  }

  // Palms: trunk + 6 angled palm fronds per palm!
  const pTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmSpots.length);
  const pFrondInst = new THREE.InstancedMesh(frondGeo, frondMat, palmSpots.length * 6);
  pTrunkInst.castShadow = true;
  palmSpots.forEach((t, i) => {
    const f = ringFrame(t.s, t.d);
    dummy.position.set(f.x, 3.6 * t.sc, f.z);
    dummy.scale.set(t.sc, t.sc, t.sc);
    dummy.rotation.set(0.06, (i * 1.7) % 6.28, 0.05);
    dummy.updateMatrix();
    pTrunkInst.setMatrixAt(i, dummy.matrix);

    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + (i * 0.4);
      dummy.position.set(f.x + Math.cos(ang) * 1.3 * t.sc, 7.1 * t.sc, f.z + Math.sin(ang) * 1.3 * t.sc);
      dummy.scale.set(t.sc, t.sc, t.sc);
      dummy.rotation.set(0.38, -ang + Math.PI / 2, 0);
      dummy.updateMatrix();
      pFrondInst.setMatrixAt(i * 6 + k, dummy.matrix);
    }
  });
  worldGroup.add(pTrunkInst, pFrondInst);

  // Angsana shade trees: trunk + 3-cluster organic canopy!
  const sTrunkInst = new THREE.InstancedMesh(shadeTrunkGeo, palmTrunkMat, shadeSpots.length);
  const sCrownInst = new THREE.InstancedMesh(shadeCrownGeo, shadeCrownMat, shadeSpots.length * 3);
  sTrunkInst.castShadow = true; sCrownInst.castShadow = true;
  shadeSpots.forEach((t, i) => {
    const f = ringFrame(t.s, t.d);
    dummy.position.set(f.x, 2.2 * t.sc, f.z);
    dummy.scale.set(t.sc, t.sc, t.sc);
    dummy.rotation.set(0, i, 0);
    dummy.updateMatrix();
    sTrunkInst.setMatrixAt(i, dummy.matrix);

    const offsets = [[0, 4.9, 0, 1.1], [1.1, 4.2, 0.6, 0.85], [-1.0, 4.3, -0.5, 0.88]];
    offsets.forEach(([ox, oy, oz, rSc], k) => {
      dummy.position.set(f.x + ox * t.sc, oy * t.sc, f.z + oz * t.sc);
      dummy.scale.set(t.sc * rSc * 1.15, t.sc * rSc * 0.72, t.sc * rSc * 1.15);
      dummy.rotation.set(0, i + k, 0);
      dummy.updateMatrix();
      sCrownInst.setMatrixAt(i * 3 + k, dummy.matrix);
    });
  });
  worldGroup.add(sTrunkInst, sCrownInst);

  // 6. Streetlights along Center Median + Indonesian PLN Utility Poles on Sidewalk
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.4, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4c525b, roughness: 0.62, metalness: 0.42 });
  const lampGeo = new THREE.BoxGeometry(2.1, 0.22, 0.44);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc, emissive: 0xffb74d, emissiveIntensity: 0.35, roughness: 0.2,
  });

  const poleSpots = [];
  for (let s = 20; s < RING_LEN; s += 44) {
    let inTun = false;
    for (const u of UNDERPASSES) if (s > u.s0 + 28 && s < u.s1 - 28) inTun = true;
    if (inTun) continue;
    poleSpots.push(s);
  }
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleSpots.length);
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, poleSpots.length);
  const plnCrossGeo = new THREE.BoxGeometry(2.2, 0.14, 0.14);
  const plnPoleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleSpots.length);
  const plnCrossInst = new THREE.InstancedMesh(plnCrossGeo, poleMat, poleSpots.length);

  poleSpots.forEach((s, i) => {
    const f = ringFrame(s, 0);
    dummy.position.set(f.x, f.y + 4.2, f.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, f.yaw, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(f.x, f.y + 8.35, f.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);

    // Sidewalk PLN utility pole
    const fp = ringFrame(s, 14.5);
    dummy.position.set(fp.x, 4.4, fp.z);
    dummy.rotation.set(0, fp.yaw, 0);
    dummy.updateMatrix();
    plnPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fp.x, 8.2, fp.z);
    dummy.updateMatrix();
    plnCrossInst.setMatrixAt(i, dummy.matrix);
  });
  worldGroup.add(poleInst, lampInst, plnPoleInst, plnCrossInst);

  // 7. 3D Signalized Intersection Traffic Light Gantries
  const signalHeads = [];
  const gantrySteel = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.55, metalness: 0.5 });
  const housingMat  = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.7 });

  INTERSECTIONS.forEach((inter, idx) => {
    const fBase = ringFrame(inter.s - 12, 5.5);
    const sigGroup = new THREE.Group();
    sigGroup.position.set(fBase.x, 0, fBase.z);
    sigGroup.rotation.y = fBase.yaw;

    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.8, 8), gantrySteel);
    pR.position.set(8.6, 3.4, 0);
    sigGroup.add(pR);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.26, 0.26), gantrySteel);
    arm.position.set(1.2, 6.45, 0);
    sigGroup.add(arm);

    const redMats = [], ambMats = [], grnMats = [];
    [-1.2, 5.2].forEach((ox) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.95, 0.55), housingMat);
      box.position.set(ox, 5.65, -0.15);
      sigGroup.add(box);

      const rm = new THREE.MeshStandardMaterial({ color: 0x330808, emissive: 0xff1e27, emissiveIntensity: 0.0, roughness: 0.2 });
      const am = new THREE.MeshStandardMaterial({ color: 0x332206, emissive: 0xffb300, emissiveIntensity: 0.0, roughness: 0.2 });
      const gm = new THREE.MeshStandardMaterial({ color: 0x063315, emissive: 0x00e676, emissiveIntensity: 0.0, roughness: 0.2 });
      redMats.push(rm); ambMats.push(am); grnMats.push(gm);

      const lensGeo = new THREE.CircleGeometry(0.24, 14);
      const rL = new THREE.Mesh(lensGeo, rm); rL.position.set(ox, 6.20, -0.44); rL.rotation.y = Math.PI;
      const aL = new THREE.Mesh(lensGeo, am); aL.position.set(ox, 5.65, -0.44); aL.rotation.y = Math.PI;
      const gL = new THREE.Mesh(lensGeo, gm); gL.position.set(ox, 5.10, -0.44); gL.rotation.y = Math.PI;
      sigGroup.add(rL, aL, gL);
    });

    worldGroup.add(sigGroup);
    signalHeads.push({ idx, redMats, ambMats, grnMats });
  });

  scene.add(worldGroup);

  return {
    group: worldGroup,
    updateSignals(timeSec) {
      for (const sh of signalHeads) {
        const st = getLightState(timeSec, sh.idx).state;
        sh.redMats.forEach((m) => (m.emissiveIntensity = st === 'RED' ? 3.4 : 0.05));
        sh.ambMats.forEach((m) => (m.emissiveIntensity = st === 'AMBER' ? 3.2 : 0.05));
        sh.grnMats.forEach((m) => (m.emissiveIntensity = st === 'GREEN' ? 3.2 : 0.05));
      }
    },
    setNightMode(isNight) {
      lampMat.emissiveIntensity = isNight ? 3.0 : 0.30;
      bgWinMat.emissiveIntensity = isNight ? 1.55 : 0.08;
    },
  };
}
