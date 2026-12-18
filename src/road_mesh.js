// Ring Road Race Yogyakarta V3 — 1024px Asphalt PBR, B/W Kanstin Curbs, Cat's-Eye Studs, Textured Jogja Terrain, Detailed Underpasses & Flyover
import * as THREE from 'three';
import {
  RING_LEN, UNDERPASSES, FLYOVERS, INTERSECTIONS,
  ringFrame, fastLaneElev, hasDividerAt
} from './ring.js';

function makeUrbanGroundTexture(isNight) {
  const w = 512, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  // Base warm tropical Jogja soil / grass blend (NO flat uniform green void!)
  ctx.fillStyle = isNight ? '#131a15' : '#4a5a3a';
  ctx.fillRect(0, 0, w, h);

  // Organic tropical earth, grass & paving block patches
  for (let i = 0; i < 480; i++) {
    const x = (i * 97) % w, y = (i * 53) % h;
    const rw = 16 + (i % 5) * 14, rh = 14 + ((i * 3) % 5) * 12;
    const palette = isNight
      ? ['#101714', '#18211b', '#1b1d20', '#1e1a18']
      : ['#546442', '#3f5031', '#6a6552', '#756b58', '#4d5b3e'];
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(x, y, rw, rh);
  }
  // Subtle paved kampung alley lines & terracotta rooftop hints in the distance
  ctx.strokeStyle = isNight ? 'rgba(40,48,58,0.35)' : 'rgba(130,124,112,0.35)';
  ctx.lineWidth = 3;
  for (let g = 0; g < w; g += 64) {
    ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(w, g); ctx.stroke();
  }
  for (let i = 0; i < 120; i++) {
    const x = (i * 71 + 11) % (w - 18), y = (i * 113 + 7) % (h - 18);
    ctx.fillStyle = isNight ? '#241816' : (i % 3 === 0 ? '#8c442c' : '#6e5e4e');
    ctx.fillRect(x, y, 14, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(68, 68);
  tex.anisotropy = 4;
  return tex;
}

function makeKanstinTexture() {
  // Authentic Indonesian Black-and-White Striped Kanstin Curb!
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ebeae4' : '#1d2026';
    ctx.fillRect(i * 64, 0, 64, 64);
  }
  // Subtle road dust/grime along bottom edge
  const g = ctx.createLinearGradient(0, 38, 0, 64);
  g.addColorStop(0, 'rgba(70,65,55,0)');
  g.addColorStop(1, 'rgba(60,55,48,0.52)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 38, 256, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeChevronTexture() {
  // Indonesian Black-and-Yellow Tunnel/Bridge Hazard Chevrons
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2b824';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#181a1f';
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 88, 128); ctx.lineTo(x + 64, 128);
    ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePortalSignTexture(title, sub) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e6d3b';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 172);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 98);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(sub, 512, 152);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoadTextures(isWet) {
  const w = 1024, h = 1024;
  const ca = document.createElement('canvas');
  ca.width = w; ca.height = h;
  const ctx = ca.getContext('2d');

  // Rich Jogja asphalt base
  ctx.fillStyle = isWet ? '#191d24' : '#2a2e35';
  ctx.fillRect(0, 0, w, h);

  // Subtle weathered asphalt repair patches & aggregate noise
  for (let i = 0; i < 42; i++) {
    const px = (i * 137) % w, py = (i * 211) % h;
    ctx.fillStyle = isWet ? 'rgba(14,18,24,0.28)' : 'rgba(54,58,66,0.22)';
    ctx.fillRect(px, py, 60 + (i % 4) * 28, 90 + (i % 3) * 45);
  }
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    const v = isWet ? (18 + Math.random() * 22) : (34 + Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks on fast lanes & Jalur Lambat
  [310, 444, 576, 790].forEach((tx) => {
    const g = ctx.createLinearGradient(tx - 32, 0, tx + 32, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, isWet ? 'rgba(6,8,12,0.38)' : 'rgba(16,18,22,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(tx - 32, 0, 64, h);
  });

  // Lane markings (cross-section spans d = -9.0 .. +14.0 => 23m total)
  const dToX = (d) => ((d + 9.0) / 23.0) * w;

  // Solid outer white shoulder lines
  ctx.fillStyle = '#eceff5';
  ctx.fillRect(dToX(-8.55), 0, 7, h);
  ctx.fillRect(dToX(8.6), 0, 7, h);
  ctx.fillRect(dToX(13.55), 0, 7, h);

  // Yellow center median double lines
  ctx.fillStyle = '#f2b824';
  ctx.fillRect(dToX(-1.35), 0, 7, h);
  ctx.fillRect(dToX(1.25), 0, 7, h);

  // Crisp dashed white lane dividers
  ctx.fillStyle = '#f0f3f8';
  [-5.0, 3.75, 6.25, 11.45].forEach((ld) => {
    const x = dToX(ld);
    for (let y = 24; y < h; y += 256) {
      ctx.fillRect(x - 4, y, 8, 128);
    }
  });

  // Painted Indonesian Road Arrows & "JALUR LAMBAT" Pavement Stencil!
  ctx.fillStyle = 'rgba(236, 240, 245, 0.72)';
  [dToX(2.5), dToX(5.0), dToX(7.45)].forEach((ax) => {
    // Forward arrow stencil
    ctx.fillRect(ax - 5, 420, 10, 90);
    ctx.beginPath();
    ctx.moveTo(ax, 382); ctx.lineTo(ax - 22, 426); ctx.lineTo(ax + 22, 426);
    ctx.closePath(); ctx.fill();
  });
  // Jalur Lambat painted road chevron
  const jx = dToX(10.55);
  ctx.fillRect(jx - 4, 680, 8, 70);
  ctx.beginPath();
  ctx.moveTo(jx, 650); ctx.lineTo(jx - 16, 686); ctx.lineTo(jx + 16, 686);
  ctx.closePath(); ctx.fill();

  // Roughness map (Wet-vs-Dry Puddles in Midnight Rain mode per GAME.md!)
  const cr = document.createElement('canvas');
  cr.width = w; cr.height = h;
  const rctx = cr.getContext('2d');
  rctx.fillStyle = isWet ? '#5a5a5a' : '#d6d6d6';
  rctx.fillRect(0, 0, w, h);

  if (isWet) {
    for (let i = 0; i < 40; i++) {
      const px = Math.random() * w, py = Math.random() * h;
      const rx = 44 + Math.random() * 110, ry = 70 + Math.random() * 170;
      const pg = rctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
      pg.addColorStop(0.0, 'rgba(10,10,10,0.96)');
      pg.addColorStop(0.55, 'rgba(22,22,22,0.78)');
      pg.addColorStop(1.0, 'rgba(90,90,90,0.0)');
      rctx.fillStyle = pg;
      rctx.beginPath();
      rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      rctx.fill();
    }
  } else {
    for (let i = 0; i < 65; i++) {
      rctx.fillStyle = 'rgba(175,175,175,0.20)';
      rctx.fillRect(Math.random() * w, Math.random() * h, 70, 140);
    }
  }

  const albedo = new THREE.CanvasTexture(ca);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1, 220);
  albedo.anisotropy = 8;

  const roughMap = new THREE.CanvasTexture(cr);
  roughMap.wrapS = roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.repeat.set(1, 220);
  roughMap.anisotropy = 8;

  return { albedo, roughMap };
}

function buildRibbonGeometry(dLeft, dRight, steps, elevFn, vRepeat = 1) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * RING_LEN;
    const fL = ringFrame(s, dLeft);
    const fR = ringFrame(s, dRight);
    const yL = elevFn(s, dLeft);
    const yR = elevFn(s, dRight);
    positions.push(fL.x, yL, fL.z, fR.x, yR, fR.z);
    const v = (i / steps) * vRepeat;
    const u0 = (dLeft + 9.0) / 23.0;
    const u1 = (dRight + 9.0) / 23.0;
    uvs.push(u0, v, u1, v);
    if (i < steps) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildRoadSystem(scene) {
  const group = new THREE.Group();

  // 1. Textured Jogja Urban/Kampung Ground Terrain (NO flat green void!)
  const gndDayTex = makeUrbanGroundTexture(false);
  const gndNightTex = makeUrbanGroundTexture(true);
  const groundMat = new THREE.MeshStandardMaterial({
    map: gndDayTex,
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5400, 5400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.25;
  ground.receiveShadow = true;
  group.add(ground);

  const dryTex = makeRoadTextures(false);
  const wetTex = makeRoadTextures(true);
  const kanstinTex = makeKanstinTexture();
  const chevronTex = makeChevronTexture();

  const roadMat = new THREE.MeshStandardMaterial({
    map: dryTex.albedo,
    roughnessMap: dryTex.roughMap,
    roughness: 0.90,
    metalness: 0.05,
    envMapIntensity: 0.65,
    side: THREE.DoubleSide,
  });

  // 2. Main Fast Carriageway + Oncoming (d in [-9.0, 8.9])
  const fastMesh = new THREE.Mesh(buildRibbonGeometry(-9.0, 8.9, 960, (s) => fastLaneElev(s), 1), roadMat);
  fastMesh.receiveShadow = true;
  group.add(fastMesh);

  // 3. Drivable Jalur Lambat (d in [9.1, 14.0])
  const slowMesh = new THREE.Mesh(buildRibbonGeometry(9.1, 14.0, 720, () => 0.02, 1), roadMat);
  slowMesh.receiveShadow = true;
  group.add(slowMesh);

  // 4. Outer Sidewalks / Trotoar with concrete paving
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x949088, roughness: 0.90, metalness: 0.02, side: THREE.DoubleSide });
  const walkR = new THREE.Mesh(buildRibbonGeometry(14.0, 17.6, 480, () => 0.14, 1), walkMat);
  const walkL = new THREE.Mesh(buildRibbonGeometry(-12.4, -9.0, 480, () => 0.14, 1), walkMat);
  walkR.receiveShadow = true; walkL.receiveShadow = true;
  group.add(walkR, walkL);

  // 5. Authentic Indonesian Black-and-White Striped Kanstin Center Median + Planted Median Shrubs!
  const kanstinMat = new THREE.MeshStandardMaterial({ map: kanstinTex, roughness: 0.80, metalness: 0.04 });
  const curbGeo = new THREE.BoxGeometry(1.55, 0.44, 7.6);
  const curbN = Math.floor(RING_LEN / 8);
  const curbInst = new THREE.InstancedMesh(curbGeo, kanstinMat, curbN);
  curbInst.castShadow = true; curbInst.receiveShadow = true;

  // Tropical bougainvillea / green median shrubs planted along the center island
  const shrubGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2b6e2f, roughness: 0.88 });
  const flowerGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xd93674, roughness: 0.75 });
  const shrubSpots = [];

  const dummy = new THREE.Object3D();
  for (let i = 0; i < curbN; i++) {
    const s = i * 8 + 4;
    const f = ringFrame(s, 0);
    const y = fastLaneElev(s);
    dummy.position.set(f.x, y + 0.22, f.z);
    dummy.rotation.set(0, f.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbInst.setMatrixAt(i, dummy.matrix);

    if (y > -1.0 && y < 0.8 && i % 2 === 0) {
      shrubSpots.push({ x: f.x, y: y + 0.62, z: f.z, yaw: f.yaw });
    }
  }
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSpots.length);
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, shrubSpots.length);
  shrubSpots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(1.1, 0.72, 1.8);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 0.34, p.z);
    dummy.scale.set(0.9, 0.7, 0.9);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix);
  });
  group.add(curbInst, shrubInst, flowerInst);

  // 6. Black-and-White Striped Jalur Lambat Kanstin Divider (with 30m openings every 120m!)
  const divGeo = new THREE.BoxGeometry(0.66, 0.56, 7.8);
  const divList = [];
  for (let s = 4; s < RING_LEN; s += 8) {
    if (hasDividerAt(s)) divList.push(s);
  }
  const divInst = new THREE.InstancedMesh(divGeo, kanstinMat, divList.length);
  divInst.castShadow = true; divInst.receiveShadow = true;
  divList.forEach((s, idx) => {
    const f = ringFrame(s, 9.0);
    dummy.position.set(f.x, 0.28, f.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, f.yaw, 0);
    dummy.updateMatrix();
    divInst.setMatrixAt(idx, dummy.matrix);
  });
  group.add(divInst);

  // 7. Reflective Cat's-Eye Road Studs (gleam in Midnight Rain!)
  const studGeo = new THREE.BoxGeometry(0.18, 0.05, 0.24);
  const studAmberMat = new THREE.MeshStandardMaterial({ color: 0xffc43d, emissive: 0xffaa00, emissiveIntensity: 0.4, roughness: 0.2 });
  const studWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd8ecff, emissiveIntensity: 0.3, roughness: 0.2 });
  const studN = Math.floor(RING_LEN / 16);
  const studAmber = new THREE.InstancedMesh(studGeo, studAmberMat, studN);
  const studWhite = new THREE.InstancedMesh(studGeo, studWhiteMat, studN);
  for (let i = 0; i < studN; i++) {
    const s = i * 16 + 2;
    const fA = ringFrame(s, 1.25);
    dummy.position.set(fA.x, fastLaneElev(s) + 0.04, fA.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, fA.yaw, 0);
    dummy.updateMatrix();
    studAmber.setMatrixAt(i, dummy.matrix);

    const fW = ringFrame(s, 8.55);
    dummy.position.set(fW.x, fastLaneElev(s) + 0.04, fW.z);
    dummy.rotation.set(0, fW.yaw, 0);
    dummy.updateMatrix();
    studWhite.setMatrixAt(i, dummy.matrix);
  }
  group.add(studAmber, studWhite);

  // 8. Detailed Sunken Underpasses (Concrete walls + Jogja stone band + Black/Yellow Chevrons + Illuminated Name Portal!)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x676b72, roughness: 0.88, metalness: 0.05 });
  const stoneBandMat = new THREE.MeshStandardMaterial({ color: 0x9e8c72, roughness: 0.84 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.90 });
  const ledMat  = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa733, emissiveIntensity: 2.2, roughness: 0.2 });
  const chevMat = new THREE.MeshStandardMaterial({ map: chevronTex, roughness: 0.55 });

  UNDERPASSES.forEach((u) => {
    // Illuminated entrance portal gantry sign!
    const fEnt = ringFrame(u.s0 + 18, 0);
    const pMat = new THREE.MeshStandardMaterial({
      map: makePortalSignTexture(u.name, 'MAX HEIGHT 4.2M · KEEP LIGHTS ON'),
      emissive: 0x2a663c, emissiveIntensity: 0.45, roughness: 0.4,
    });
    const portalSign = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.35, 0.45), pMat);
    portalSign.position.set(fEnt.x, 4.9, fEnt.z);
    portalSign.rotation.y = fEnt.yaw;
    group.add(portalSign);
    // Entrance chevron piers
    [-9.1, 8.95].forEach((d) => {
      const fp = ringFrame(u.s0 + 18, d);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 0.9), chevMat);
      pier.position.set(fp.x, 2.6, fp.z);
      pier.rotation.y = fp.yaw;
      group.add(pier);
    });

    for (let s = u.s0 + 10; s <= u.s1 - 10; s += 10) {
      const y = fastLaneElev(s);
      if (y > -0.7) continue;
      const wallH = Math.max(2.2, -y + 0.6);
      [-9.1, 8.95].forEach((d) => {
        const f = ringFrame(s, d);
        const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.72, wallH, 10.4), wallMat);
        wMesh.position.set(f.x, y + wallH * 0.5, f.z);
        wMesh.rotation.y = f.yaw;
        wMesh.receiveShadow = true;
        group.add(wMesh);

        // Warm Jogja stone architectural accent band along lower wall
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.85, 10.35), stoneBandMat);
        band.position.set(f.x, y + 1.35, f.z);
        band.rotation.y = f.yaw;
        group.add(band);
      });
      if (y < -4.2) {
        const fc = ringFrame(s, 0);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.95, 10.6), roofMat);
        roof.position.set(fc.x, 0.22, fc.z);
        roof.rotation.y = fc.yaw;
        roof.receiveShadow = true;
        group.add(roof);

        if (Math.floor(s / 10) % 2 === 0) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 3.8), ledMat);
          led.position.set(fc.x, -0.32, fc.z);
          led.rotation.y = fc.yaw;
          group.add(led);
        }
      }
    }
  });

  // 9. Detailed Flyover Jombor (Ribbed piers + steel guardrails + bridge expansion joints + entrance sign!)
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x80848b, roughness: 0.84, metalness: 0.05 });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.45, metalness: 0.65 });
  FLYOVERS.forEach((fl) => {
    const fEnt = ringFrame(fl.s0 + 22, 0);
    const flySign = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 2.1, 0.4),
      new THREE.MeshStandardMaterial({
        map: makePortalSignTexture('FLYOVER JOMBOR', 'FAST LANE ONLY · MOTORBIKES KEEP RIGHT'),
        emissive: 0x245c36, emissiveIntensity: 0.42, roughness: 0.4,
      })
    );
    flySign.position.set(fEnt.x, fastLaneElev(fl.s0 + 22) + 6.2, fEnt.z);
    flySign.rotation.y = fEnt.yaw;
    group.add(flySign);

    for (let s = fl.s0 + 18; s <= fl.s1 - 18; s += 26) {
      const y = fastLaneElev(s);
      if (y < 1.2) continue;
      const fc = ringFrame(s, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.32, y, 12), pierMat);
      col.position.set(fc.x, y * 0.5 - 0.1, fc.z);
      col.castShadow = true; col.receiveShadow = true;
      group.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.98, 2.3), pierMat);
      cap.position.set(fc.x, y - 0.52, fc.z);
      cap.rotation.y = fc.yaw;
      group.add(cap);
    }
    for (let s = fl.s0 + 6; s <= fl.s1 - 6; s += 10) {
      const y = fastLaneElev(s);
      if (y < 0.4) continue;
      [-9.0, 8.9].forEach((d) => {
        const f = ringFrame(s, d);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 10.3), pierMat);
        rail.position.set(f.x, y + 0.48, f.z);
        rail.rotation.y = f.yaw;
        group.add(rail);
        // Sleek steel top handrail
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 10.3), railSteelMat);
        topBar.position.set(f.x, y + 1.18, f.z);
        topBar.rotation.y = f.yaw;
        group.add(topBar);
      });
    }
  });

  // 10. Intersection Zebra Crosswalks & Stop Lines
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.72 });
  INTERSECTIONS.forEach((inter) => {
    for (let d = 1.6; d <= 13.0; d += 1.45) {
      const f = ringFrame(inter.s - 10, d);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 3.6), zebraMat);
      stripe.position.set(f.x, 0.04, f.z);
      stripe.rotation.y = f.yaw;
      group.add(stripe);
    }
    const fc = ringFrame(inter.s, 2.0);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(74, 0.03, 18), roadMat);
    cross.position.set(fc.x, 0.015, fc.z);
    cross.rotation.y = fc.yaw;
    cross.receiveShadow = true;
    group.add(cross);
  });

  scene.add(group);

  return {
    group,
    setWeather(mode) {
      const wet = mode === 'night';
      roadMat.map = wet ? wetTex.albedo : dryTex.albedo;
      roadMat.roughnessMap = wet ? wetTex.roughMap : dryTex.roughMap;
      roadMat.roughness = wet ? 0.54 : 0.90;
      roadMat.metalness = wet ? 0.16 : 0.05;
      roadMat.envMapIntensity = wet ? 1.45 : 0.62;
      roadMat.needsUpdate = true;

      groundMat.map = wet ? gndNightTex : gndDayTex;
      groundMat.needsUpdate = true;

      studAmberMat.emissiveIntensity = wet ? 2.8 : 0.35;
      studWhiteMat.emissiveIntensity = wet ? 2.4 : 0.25;
    },
  };
}
