// Ring Road Race Yogyakarta — Main Entrypoint, Game Loop, Input & Deterministic ?rec=1 Stepper
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createEnvironment, normalizeVehicleMaterials } from './renderer.js';
import { buildRoadSystem } from './road_mesh.js';
import { buildJogjaWorld } from './world_builder.js';
import { createTrafficSystem } from './traffic.js';
import { PLAYABLE_VEHICLES, createParticlePool, createPlayerController } from './physics.js';
import { createAudioEngine } from './audio.js';
import { createUI } from './ui.js';
import { ringFrame, wrapS } from './ring.js';

async function boot() {
  const canvas = document.getElementById('game-canvas');
  const loaderEl = document.getElementById('loading-overlay');
  const loaderBar = document.getElementById('loading-bar');
  const recMode = new URLSearchParams(window.location.search).get('rec') === '1';

  const env = createEnvironment(canvas);
  const road = buildRoadSystem(env.scene);
  const audio = createAudioEngine();
  const particles = createParticlePool(env.scene);

  if (loaderBar) loaderBar.style.width = '25%';

  // Preload all 6 playable vehicle GLBs with satin-gloss PBR normalization (ZERO glowing chrome!)
  const gltfLoader = new GLTFLoader();
  const vehicleTemplates = {};
  await Promise.all(
    PLAYABLE_VEHICLES.map(async (v) => {
      try {
        const gltf = await gltfLoader.loadAsync(`./assets/cars/${v.glb}`);
        normalizeVehicleMaterials(gltf.scene);
        vehicleTemplates[v.glb] = gltf.scene;
      } catch (e) {
        console.warn('[BOOT] Failed playable GLB', v.glb, e);
      }
    })
  );
  if (loaderBar) loaderBar.style.width = '55%';

  // Load 10 3D Jogja architecture GLBs + Traffic GLB pool in parallel
  const [world, traffic] = await Promise.all([
    buildJogjaWorld(env.scene),
    createTrafficSystem(env.scene, vehicleTemplates),
  ]);
  if (loaderBar) loaderBar.style.width = '92%';

  let mode = 'home'; // 'home' | 'garage' | 'play' | 'demo' | 'gameover'
  let timeSec = 0;
  let weather = 'day';
  let ui = null;

  const player = createPlayerController(
    env.scene,
    vehicleTemplates,
    audio,
    particles,
    (msg, tone) => ui && ui.showAlert(msg, tone),
    (st) => {
      mode = 'gameover';
      audio.update(0, 200, player.getSpec().id, false, 999, timeSec, false);
      if (ui) ui.showGameOver(st, ui.getDriverName(), player.getSpec().name, player.getSpec().id);
    }
  );

  function applyWeather(nextMode) {
    weather = nextMode === 'night' ? 'night' : 'day';
    env.setMode(weather);
    road.setWeather(weather);
    world.setNightMode(weather === 'night');
    player.setNightLights(weather === 'night');
    if (ui) ui.setWeatherUI(weather);
    return weather;
  }

  ui = createUI({
    onOpenGarage() {
      audio.unlock();
      mode = 'garage';
      ui.showScreen('garage');
      player.setVehicle(ui.getSelectedVehicle());
    },
    onWatchDemo() {
      audio.unlock();
      mode = 'demo';
      player.setVehicle(ui.getSelectedVehicle());
      player.resetRun(120, 5.0);
      ui.showScreen('demo');
      ui.showAlert('▶ LIVE AI DEMO · TAP ☰ TO RACE', 'info');
    },
    onBackHome() {
      mode = 'home';
      ui.showScreen('home');
    },
    onSelectVehicle(id) {
      player.setVehicle(id);
    },
    onWeather(m) {
      applyWeather(m);
    },
    onToggleWeather() {
      return applyWeather(weather === 'day' ? 'night' : 'day');
    },
    onCycleCam() {
      return player.cycleCamera();
    },
    onStartRace(vehId) {
      audio.unlock();
      player.setVehicle(vehId);
      traffic.resetPositions();
      player.resetRun(40, 5.0);
      mode = 'play';
      ui.showScreen('play');
      ui.showAlert('🏁 GO! JOGJA RING ROAD', 'bonus');
    },
    onPlayAgain() {
      audio.unlock();
      traffic.resetPositions();
      player.resetRun(40, 5.0);
      mode = 'play';
      ui.showScreen('play');
    },
  });

  player.setVehicle(ui.getSelectedVehicle());
  player.resetRun(40, 5.0);
  applyWeather('day');
  ui.showScreen('home');

  // Keyboard & Mobile Touch Input
  const input = { left: false, right: false, gas: true, brake: false, nitro: false };
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = true;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      input.nitro = true;
      if (mode === 'play') e.preventDefault();
    }
    if (e.code === 'KeyC' && mode === 'play') {
      ui.showAlert(`📷 CAMERA: ${player.cycleCamera()}`, 'info');
    }
    if (e.code === 'KeyN') applyWeather(weather === 'day' ? 'night' : 'day');
    if (e.code === 'KeyM') {
      const m = audio.toggleMute();
      ui.showAlert(m ? '🔇 AUDIO MUTED' : '🔊 AUDIO ON', 'info');
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.nitro = false;
  });

  // Wire Mobile Touch Buttons
  const bindTouch = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (ev) => { ev.preventDefault(); audio.unlock(); input[key] = true; el.classList.add('pressed'); };
    const off = (ev) => { ev.preventDefault(); input[key] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointerleave', off);
    el.addEventListener('pointercancel', off);
  };
  bindTouch('touch-left', 'left');
  bindTouch('touch-right', 'right');
  bindTouch('touch-nitro', 'nitro');
  bindTouch('touch-brake', 'brake');

  window.addEventListener('resize', () => env.resize());

  function stepOneFrame(dt, render = true) {
    const clamped = Math.min(0.05, Math.max(0.001, dt));
    timeSec += clamped;
    world.updateSignals(timeSec);
    traffic.update(clamped, timeSec, player.state.s);
    player.update(clamped, timeSec, input, traffic, mode, env.renderer, env.camera);
    particles.update(clamped);
    env.updateEnvForPlayer(player.root.position.x, player.root.position.y, player.root.position.z, clamped);
    if (mode === 'play' || mode === 'demo') ui.updateHUD(player.state);
    if (render) env.renderer.render(env.scene, env.camera);
  }

  // Expose deterministic API for QA audits & TRUE 30 FPS Trailer capture (?rec=1)!
  window.game = {
    ready: true,
    stepFixed(dt = 1 / 30) {
      stepOneFrame(dt, true);
    },
    stepSim(steps = 1, dt = 1 / 30) {
      for (let i = 0; i < steps; i++) stepOneFrame(dt, i === steps - 1);
    },
    setInput(patch) {
      Object.assign(input, patch);
    },
    setSceneState(opts = {}) {
      if (opts.weather) applyWeather(opts.weather);
      if (opts.veh) {
        ui.selectVehicle(opts.veh);
        player.setVehicle(opts.veh);
      }
      if (opts.mode) {
        mode = opts.mode;
        ui.showScreen(mode);
      }
      if (typeof opts.s === 'number') {
        player.state.s = wrapS(opts.s);
        player.state.prevS = player.state.s;
      }
      if (typeof opts.d === 'number') player.state.d = opts.d;
      if (typeof opts.speedKmh === 'number') player.state.speed = opts.speedKmh / 3.6;
      if (typeof opts.camMode === 'number') player.state.camMode = opts.camMode;
      if (typeof opts.score === 'number') player.state.score = opts.score;
      if (typeof opts.distance === 'number') player.state.distance = opts.distance;
      if (typeof opts.integrity === 'number') player.state.integrity = opts.integrity;
      if (typeof opts.garageAngle === 'number') player.state.garageAngle = opts.garageAngle;
      if (opts.placeConvoyAhead && traffic.convoyLead && traffic.convoyVip) {
        traffic.convoyLead.s = wrapS(player.state.s + 26);
        traffic.convoyLead.d = 2.6;
        traffic.convoyVip.s = wrapS(player.state.s + 15.5);
        traffic.convoyVip.d = 2.6;
      }
      if (opts.triggerCrash) {
        player.state.integrity = 0;
        player.triggerCrash(env.renderer);
      }
      // Snap camera cleanly without lerp lag
      const f = ringFrame(player.state.s, player.state.d);
      if (mode === 'play' || mode === 'home' || mode === 'demo') {
        env.camera.position.set(f.x - f.tx * 6.4, f.y + 2.55, f.z - f.tz * 6.4);
      }
      stepOneFrame(1 / 30);
    },
    getTelemetry() {
      const slowBikes = traffic.vehicles.filter((v) => v.role === 'slowBike');
      const slowOutOfBounds = slowBikes.filter((v) => v.d < 9.85 || v.d > 12.75).length;
      const skySpawns = traffic.vehicles.filter((v) => v.knocked <= 0 && Math.abs(v.root.position.y - ringFrame(v.s, v.d).y) > 0.35).length;
      return {
        mode,
        weather,
        veh: player.getSpec().id,
        s: player.state.s,
        d: player.state.d,
        kmh: player.state.speed * 3.6,
        score: player.state.score,
        lap: player.state.lap,
        distance: player.state.distance,
        integrity: player.state.integrity,
        nitro: player.state.nitro,
        crashing: player.state.crashing,
        crashSnapLen: (player.state.crashSnapUrl || '').length,
        storyCardLen: (ui.getStoryCardUrl() || '').length,
        slowBikeCount: slowBikes.length,
        slowOutOfBounds,
        skySpawns,
        trafficCount: traffic.vehicles.length,
      };
    },
    getStoryCardUrl: () => ui.getStoryCardUrl(),
  };

  // Hide loading overlay
  if (loaderBar) loaderBar.style.width = '100%';
  if (loaderEl) {
    loaderEl.classList.add('fade-out');
    setTimeout(() => loaderEl.remove(), 420);
  }

  // Initial render
  stepOneFrame(1 / 30);

  if (!recMode) {
    let last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = (now - last) / 1000;
      last = now;
      stepOneFrame(dt);
    }
    requestAnimationFrame(loop);
  }
}

boot();
