// Ring Road Race Yogyakarta V3 — Unified Three.js Real 3D PBR Renderer, Golden Cumulus Sky, Merapi Volcanic Plume & Shadows
import * as THREE from 'three';

export function normalizeVehicleMaterials(root, opts = {}) {
  // CRITICAL HANIF RULE: Satin-gloss automotive PBR — ZERO glowing chrome / over-metallic paint!
  const isPolice = !!opts.isPolice;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const nextMats = mats.map((m) => {
      if (!m) return m;
      const mat = m.clone();
      const name = (mat.name || obj.name || '').toLowerCase();
      const isLight = /headlight|taillight|brake|lamp|strobe|siren|lightbar|led|neon|beacon/.test(name);
      const isGlass = /glass|window|windshield|windscreen/.test(name);
      const isTire  = /tire|tyre|rubber|wheel_r/.test(name);

      if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
        if (isLight) {
          mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 1.2, 2.2);
          mat.roughness = 0.2;
          mat.metalness = 0.05;
        } else if (isGlass) {
          mat.roughness = 0.14;
          mat.metalness = 0.15;
          mat.envMapIntensity = 0.85;
          if (mat.emissive) mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else if (isTire) {
          mat.roughness = 0.88;
          mat.metalness = 0.02;
          mat.envMapIntensity = 0.35;
          if (mat.emissive) mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else {
          const r = typeof mat.roughness === 'number' ? mat.roughness : 0.42;
          const met = typeof mat.metalness === 'number' ? mat.metalness : 0.22;
          mat.roughness = Math.max(0.28, Math.min(0.84, r < 0.28 ? 0.34 : r));
          mat.metalness = Math.max(0.0, Math.min(0.34, met));
          mat.envMapIntensity = 0.68;
          if ('clearcoat' in mat) mat.clearcoat = 0.25;
          if (mat.emissive) mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0.0;
          if (isPolice && mat.color) mat.roughness = Math.max(0.32, mat.roughness);
        }
        mat.needsUpdate = true;
      }
      return mat;
    });
    obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
  });
}

export function normalizeWorldMaterials(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!mat) return;
      if (mat.isMeshStandardMaterial) {
        mat.envMapIntensity = 0.55;
        if (mat.emissiveIntensity > 1.5) mat.emissiveIntensity = 1.4;
      }
    });
  });
}

// Reusable soft radial contact shadow texture so every vehicle feels planted on asphalt!
let _contactShadowTex = null;
export function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.34)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _contactShadowTex = new THREE.CanvasTexture(c);
  return _contactShadowTex;
}

function makeSkyTexture(mode) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  if (mode === 'day') {
    g.addColorStop(0.00, '#184e9c');
    g.addColorStop(0.28, '#3f84cf');
    g.addColorStop(0.50, '#96c2e6');
    g.addColorStop(0.66, '#f6d29a');
    g.addColorStop(0.75, '#f2a85c');
    g.addColorStop(0.82, '#646e78');
    g.addColorStop(1.00, '#262b32');
  } else {
    g.addColorStop(0.00, '#040812');
    g.addColorStop(0.38, '#0b152c');
    g.addColorStop(0.64, '#182746');
    g.addColorStop(0.75, '#2a3450');
    g.addColorStop(0.83, '#121826');
    g.addColorStop(1.00, '#080b10');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  if (mode === 'day') {
    const sg = ctx.createRadialGradient(720, 304, 10, 720, 304, 180);
    sg.addColorStop(0, 'rgba(255,250,228,0.96)');
    sg.addColorStop(0.32, 'rgba(255,220,156,0.48)');
    sg.addColorStop(1, 'rgba(255,196,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(520, 120, 400, 360);

    // Layered sunlit Jogja tropical cumulus clouds
    for (let i = 0; i < 26; i++) {
      const cx = (i * 113 + 35) % 1024;
      const cy = 148 + (i % 5) * 32;
      const rx = 56 + (i % 4) * 34;
      const ry = 14 + (i % 3) * 9;
      ctx.fillStyle = 'rgba(255,248,236,0.34)';
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,222,175,0.22)';
      ctx.beginPath(); ctx.ellipse(cx + 12, cy + 7, rx * 0.85, ry * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Warm urban sodium city glow along Jogja horizon
    const ng = ctx.createLinearGradient(0, 320, 0, 415);
    ng.addColorStop(0, 'rgba(255,155,60,0.0)');
    ng.addColorStop(0.5, 'rgba(255,148,68,0.22)');
    ng.addColorStop(1, 'rgba(255,148,68,0.0)');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 320, 1024, 95);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createEnvironment(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.35, 2400);

  const hemi = new THREE.HemisphereLight(0xcbe2ff, 0x454038, 0.88);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 220;
  const sc = 78;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);

  const rim = new THREE.DirectionalLight(0x8bb6ff, 0.52);
  rim.position.set(-40, 28, -50);
  scene.add(rim);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const skyDayTex = makeSkyTexture('day');
  const skyNightTex = makeSkyTexture('night');
  const envDay = pmrem.fromEquirectangular(skyDayTex).texture;
  const envNight = pmrem.fromEquirectangular(skyNightTex).texture;

  // Gunung Merapi (with delicate volcanic plume!) & Merbabu Northern Horizon
  const mountainGroup = new THREE.Group();
  const mMat = new THREE.MeshStandardMaterial({ color: 0x3e5168, roughness: 0.96, metalness: 0.0, fog: true });
  const merapi = new THREE.Mesh(new THREE.ConeGeometry(440, 285, 22), mMat);
  merapi.position.set(160, 120, -1520);
  mountainGroup.add(merapi);

  // Subtle wispy volcanic plume drifting above Merapi summit
  const plumeMat = new THREE.MeshBasicMaterial({ color: 0xf6efe6, transparent: true, opacity: 0.28, depthWrite: false });
  const plumes = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(28 + i * 16, 10, 8), plumeMat);
    p.position.set(162 + i * 26, 268 + i * 22, -1520 - i * 10);
    p.scale.set(1.5, 0.75, 1.0);
    mountainGroup.add(p);
    plumes.push(p);
  }

  const merbabu = new THREE.Mesh(new THREE.ConeGeometry(380, 225, 18), mMat);
  merbabu.position.set(-230, 92, -1560);
  mountainGroup.add(merbabu);

  for (let i = -3; i <= 3; i++) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(340, 105 + (i & 1) * 32, 12), mMat);
    h.position.set(i * 340, 36, 1500);
    mountainGroup.add(h);
  }
  scene.add(mountainGroup);

  // Falling Rain Streaks (Midnight Rain mode)
  const rainCount = 950;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 60;
    const ry = Math.random() * 28;
    const rz = (Math.random() - 0.5) * 60;
    rainPos[i * 6 + 0] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.12; rainPos[i * 6 + 4] = ry - 1.4; rainPos[i * 6 + 5] = rz - 0.25;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xaad4ff, transparent: true, opacity: 0.44 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  scene.add(rainLines);

  let currentMode = 'day';
  let plumeT = 0;

  function setMode(mode) {
    currentMode = mode === 'night' ? 'night' : 'day';
    if (currentMode === 'day') {
      scene.background = skyDayTex;
      scene.environment = envDay;
      scene.fog = new THREE.FogExp2(0xd8c8b6, 0.00105);
      hemi.color.setHex(0xd4e8ff); hemi.groundColor.setHex(0x52493f); hemi.intensity = 0.88;
      sun.color.setHex(0xfff0d2); sun.intensity = 2.45;
      rim.color.setHex(0x9bc2ff); rim.intensity = 0.48;
      renderer.toneMappingExposure = 1.04;
      mMat.color.setHex(0x4b5e76);
      plumeMat.opacity = 0.30;
      rainLines.visible = false;
    } else {
      scene.background = skyNightTex;
      scene.environment = envNight;
      scene.fog = new THREE.FogExp2(0x0b1222, 0.0020);
      hemi.color.setHex(0x3a5482); hemi.groundColor.setHex(0x161922); hemi.intensity = 0.74;
      sun.color.setHex(0x9cb8f0); sun.intensity = 0.88;
      rim.color.setHex(0xffa04a); rim.intensity = 0.56;
      renderer.toneMappingExposure = 1.12;
      mMat.color.setHex(0x12192b);
      plumeMat.opacity = 0.10;
      rainLines.visible = true;
    }
  }

  function updateEnvForPlayer(px, py, pz, dt) {
    plumeT += dt;
    plumes.forEach((p, i) => {
      p.position.x = 162 + i * 26 + Math.sin(plumeT * 0.4 + i) * 6;
    });

    if (currentMode === 'day') {
      sun.position.set(px + 55, py + 72, pz - 42);
    } else {
      sun.position.set(px + 30, py + 64, pz - 30);
    }
    sun.target.position.set(px, py, pz);
    sun.target.updateMatrixWorld();

    if (rainLines.visible) {
      rainLines.position.set(px, py, pz);
      const arr = rainGeo.attributes.position.array;
      const fall = 34 * dt;
      for (let i = 0; i < rainCount; i++) {
        let y0 = arr[i * 6 + 1] - fall;
        if (y0 < -2) y0 += 28;
        arr[i * 6 + 1] = y0;
        arr[i * 6 + 4] = y0 - 1.4;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
  }

  setMode('day');

  return {
    renderer, scene, camera, sun, hemi,
    setMode, getMode: () => currentMode, updateEnvForPlayer,
    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
  };
}
