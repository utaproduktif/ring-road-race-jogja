// Ring Road Race Yogyakarta — Ultra-Clean Forza HUD, 2-Step Home/Garage, 9:16 Share Story Card & Friend Challenge
import { PLAYABLE_VEHICLES } from './physics.js';
import { getSector, RING_LEN } from './ring.js';

const LB_KEY = 'rrr_jogja_v2_lb';

export function loadLeaderboard() {
  try {
    const raw = JSON.parse(localStorage.getItem(LB_KEY) || '[]');
    if (Array.isArray(raw) && raw.length) return raw;
  } catch (_) {}
  return [
    { name: 'HANIF',  veh: 'Kawasaki Ninja H2',  score: 18450, km: 8.2 },
    { name: 'JOGJA1', veh: 'Honda Civic Type R', score: 14200, km: 6.4 },
    { name: 'PATWAL', veh: 'Toyota Fortuner',    score: 11800, km: 5.8 },
    { name: 'BANTUL', veh: 'Toyota GR Yaris',    score: 9400,  km: 4.5 },
    { name: 'SLEMAN', veh: 'Honda Jazz RS',      score: 7250,  km: 3.4 },
  ];
}

export function saveScore(name, vehName, score, km) {
  const lb = loadLeaderboard();
  lb.push({
    name: (name || 'RACER').trim().slice(0, 14).toUpperCase(),
    veh: vehName,
    score: Math.round(score),
    km: Number(km.toFixed(1)),
  });
  lb.sort((a, b) => b.score - a.score);
  const top = lb.slice(0, 5);
  try { localStorage.setItem(LB_KEY, JSON.stringify(top)); } catch (_) {}
  return top;
}

export function generateStoryCard(stats, driverName, vehName) {
  // Generates crisp 1080x1920 9:16 PNG Race Report Card for IG/TikTok Stories!
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const ctx = c.getContext('2d');

  // Deep automotive gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, '#0a0f1d');
  bg.addColorStop(0.55, '#111a2e');
  bg.addColorStop(1, '#070a12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Header
  ctx.fillStyle = '#f5b82e';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOGYAKARTA · 5.76 KM FULL LOOP', 540, 128);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 78px system-ui, -apple-system, sans-serif';
  ctx.fillText('RING ROAD RACE', 540, 218);

  // Crash freeze-frame box
  ctx.fillStyle = '#1b2438';
  ctx.fillRect(72, 286, 936, 540);
  if (stats.crashImg) {
    ctx.drawImage(stats.crashImg, 84, 298, 912, 516);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 286, 936, 540);

  // Driver & Ride
  ctx.fillStyle = '#9bb0d0';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${(driverName || 'RACER').toUpperCase()}  ·  ${vehName.toUpperCase()}`, 540, 910);

  // Big Score
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.fillText(Math.round(stats.score).toLocaleString('en-US'), 540, 1068);

  ctx.fillStyle = '#f5b82e';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('FINAL SCORE', 540, 1126);

  // 4-Stat Grid
  const items = [
    ['TOP SPEED', `${Math.round(stats.topKmh)} KM/H`],
    ['DISTANCE',  `${(stats.distance / 1000).toFixed(2)} KM`],
    ['LAPS',      `${stats.lap}`],
    ['NEAR MISS', `${stats.nearMisses}`],
  ];
  items.forEach(([lbl, val], idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const x = col === 0 ? 300 : 780;
    const y = 1280 + row * 195;
    ctx.fillStyle = '#8fa4c4';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(lbl, x, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, -apple-system, sans-serif';
    ctx.fillText(val, x, y + 72);
  });

  // Footer CTA
  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(140, 1715, 800, 92);
  ctx.fillStyle = '#090d16';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('CAN YOU BEAT MY RUN? PLAY FREE', 540, 1773);

  ctx.fillStyle = '#9bb0d0';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('utaproduktif.github.io/ring-road-race-jogja', 540, 1865);

  return c.toDataURL('image/png');
}

export function createUI(callbacks) {
  const els = {
    home:      document.getElementById('screen-home'),
    garage:    document.getElementById('screen-garage'),
    hud:       document.getElementById('hud'),
    gameover:  document.getElementById('screen-gameover'),
    lbModal:   document.getElementById('modal-lb'),
    lbList:    document.getElementById('lb-list'),
    challenge: document.getElementById('home-challenge'),

    // Garage
    vehGrid:   document.getElementById('veh-grid'),
    vehName:   document.getElementById('g-veh-name'),
    vehTag:    document.getElementById('g-veh-tag'),
    vehSpeed:  document.getElementById('g-veh-speed'),
    nameInput: document.getElementById('driver-name'),
    btnDay:    document.getElementById('btn-day'),
    btnNight:  document.getElementById('btn-night'),

    // Ultra-Clean Forza HUD
    hudScore:  document.getElementById('hud-score'),
    hudMeta:   document.getElementById('hud-meta'),
    hudLoopBar:document.getElementById('hud-loop-fill'),
    speedLines:document.getElementById('speed-lines'),
    hudSpeed:  document.getElementById('hud-speed'),
    barInteg:  document.getElementById('bar-integrity'),
    barNitro:  document.getElementById('bar-nitro'),
    alertSlot: document.getElementById('hud-alert'),
    btnWeather:document.getElementById('hud-btn-weather'),
    btnCam:    document.getElementById('hud-btn-cam'),
    btnMenu:   document.getElementById('hud-btn-menu'),

    // Game Over
    goScore:   document.getElementById('go-score'),
    goSub:     document.getElementById('go-sub'),
    goSnap:    document.getElementById('go-snap'),
    goStats:   document.getElementById('go-stats'),
    btnStory:  document.getElementById('btn-story-card'),
    btnChal:   document.getElementById('btn-challenge'),
  };

  let alertTimeout = null;
  let lastStoryUrl = '';

  // Parse Friend Challenge URL (?beat=12000&by=HANIF&veh=ninja)
  const params = new URLSearchParams(window.location.search);
  const beatScore = params.get('beat');
  const beatBy = params.get('by');
  if (beatScore && beatBy && els.challenge) {
    els.challenge.textContent = `🔥 CHALLENGE: BEAT ${beatBy.toUpperCase()}'S ${Number(beatScore).toLocaleString('en-US')} PTS`;
    els.challenge.classList.remove('hidden');
  }

  // Build 6 vehicle selector pills
  let selectedVeh = params.get('veh') || 'jazz';
  if (!PLAYABLE_VEHICLES.some((v) => v.id === selectedVeh)) selectedVeh = 'jazz';

  function renderVehPills() {
    els.vehGrid.innerHTML = '';
    PLAYABLE_VEHICLES.forEach((v) => {
      const btn = document.createElement('button');
      btn.className = 'veh-pill' + (v.id === selectedVeh ? ' active' : '');
      btn.dataset.veh = v.id;
      btn.innerHTML = `<span class="vp-name">${v.name}</span><span class="vp-spd">${v.maxKmh} KM/H</span>`;
      btn.onclick = () => {
        selectedVeh = v.id;
        renderVehPills();
        updateGarageInfo();
        callbacks.onSelectVehicle(v.id);
      };
      els.vehGrid.appendChild(btn);
    });
  }

  function updateGarageInfo() {
    const sp = PLAYABLE_VEHICLES.find((v) => v.id === selectedVeh) || PLAYABLE_VEHICLES[0];
    els.vehName.textContent = sp.name;
    els.vehTag.textContent = sp.tag;
    els.vehSpeed.textContent = `TOP ${sp.maxKmh} KM/H`;
  }

  function setWeatherUI(mode) {
    els.btnDay.classList.toggle('active', mode === 'day');
    els.btnNight.classList.toggle('active', mode === 'night');
    els.btnWeather.textContent = mode === 'day' ? '☀' : '🌙';
  }

  function renderLeaderboard() {
    const lb = loadLeaderboard();
    els.lbList.innerHTML = lb.map((r, i) => `
      <div class="lb-row">
        <span class="lb-rank">#${i + 1}</span>
        <span class="lb-name">${r.name}</span>
        <span class="lb-veh">${r.veh}</span>
        <span class="lb-score">${r.score.toLocaleString('en-US')}</span>
      </div>
    `).join('');
  }

  // Wire Buttons
  document.getElementById('btn-start').onclick = () => callbacks.onOpenGarage();
  document.getElementById('btn-demo').onclick  = () => callbacks.onWatchDemo();
  document.getElementById('btn-race-now').onclick = () => {
    const name = (els.nameInput.value || 'RACER').trim();
    callbacks.onStartRace(selectedVeh, name);
  };
  document.getElementById('btn-back-home').onclick = () => callbacks.onBackHome();
  document.getElementById('btn-top5').onclick = () => {
    renderLeaderboard();
    els.lbModal.classList.remove('hidden');
  };
  document.getElementById('btn-lb-close').onclick = () => els.lbModal.classList.add('hidden');
  els.btnDay.onclick = () => { setWeatherUI('day'); callbacks.onWeather('day'); };
  els.btnNight.onclick = () => { setWeatherUI('night'); callbacks.onWeather('night'); };

  els.btnWeather.onclick = () => {
    const next = callbacks.onToggleWeather();
    setWeatherUI(next);
  };
  els.btnCam.onclick = () => {
    const lbl = callbacks.onCycleCam();
    showAlert(`📷 CAMERA: ${lbl}`, 'info');
  };
  els.btnMenu.onclick = () => callbacks.onOpenGarage();

  document.getElementById('btn-play-again').onclick = () => callbacks.onPlayAgain();
  document.getElementById('btn-go-garage').onclick  = () => callbacks.onOpenGarage();

  function showAlert(text, tone = 'info') {
    if (!els.alertSlot) return;
    els.alertSlot.textContent = text;
    els.alertSlot.className = `hud-alert show tone-${tone}`;
    if (alertTimeout) clearTimeout(alertTimeout);
    alertTimeout = setTimeout(() => {
      els.alertSlot.classList.remove('show');
    }, 2200);
  }

  function showScreen(mode) {
    els.home.classList.toggle('hidden', mode !== 'home');
    els.garage.classList.toggle('hidden', mode !== 'garage');
    els.hud.classList.toggle('hidden', mode !== 'play' && mode !== 'demo');
    els.gameover.classList.toggle('hidden', mode !== 'gameover');
    if (mode !== 'garage') els.lbModal.classList.add('hidden');
  }

  function updateHUD(st) {
    els.hudScore.textContent = Math.round(st.score).toLocaleString('en-US');
    const km = (st.distance / 1000).toFixed(1);
    const sec = getSector(st.s);
    els.hudMeta.textContent = `LAP ${st.lap} · ${km} KM · ${sec}`;
    if (els.hudLoopBar) {
      els.hudLoopBar.style.width = `${((st.s / RING_LEN) * 100).toFixed(1)}%`;
    }
    const kmh = st.speed * 3.6;
    els.hudSpeed.textContent = `${Math.round(kmh)}`;
    if (els.speedLines) {
      const intensity = st.nitroActive ? 0.65 : Math.max(0, Math.min(0.5, (kmh - 175) / 140));
      els.speedLines.style.opacity = intensity.toFixed(2);
    }
    els.barInteg.style.width = `${Math.max(0, Math.min(100, st.integrity))}%`;
    els.barInteg.style.background = st.integrity > 45 ? '#38e890' : (st.integrity > 20 ? '#f5b82e' : '#ff3b4e');
    els.barNitro.style.width = `${Math.max(0, Math.min(100, st.nitro))}%`;
  }

  function showGameOver(st, driverName, vehName, vehId) {
    saveScore(driverName, vehName, st.score, st.distance / 1000);
    els.goScore.textContent = Math.round(st.score).toLocaleString('en-US');
    els.goSub.textContent = `${driverName.toUpperCase()} · ${vehName.toUpperCase()}`;
    els.goStats.innerHTML = `
      <div><span>TOP SPEED</span><strong>${Math.round(st.topKmh)} KM/H</strong></div>
      <div><span>DISTANCE</span><strong>${(st.distance / 1000).toFixed(2)} KM</strong></div>
      <div><span>LAPS</span><strong>${st.lap}</strong></div>
      <div><span>NEAR MISS</span><strong>${st.nearMisses}</strong></div>
    `;

    // Attach live crash snapshot & pre-build 9:16 Share Story Card
    if (st.crashSnapUrl) {
      els.goSnap.src = st.crashSnapUrl;
      els.goSnap.classList.remove('hidden');
      const img = new Image();
      img.onload = () => {
        lastStoryUrl = generateStoryCard({ ...st, crashImg: img }, driverName, vehName);
      };
      img.src = st.crashSnapUrl;
    } else {
      els.goSnap.classList.add('hidden');
      lastStoryUrl = generateStoryCard(st, driverName, vehName);
    }

    els.btnStory.onclick = () => {
      const url = lastStoryUrl || generateStoryCard(st, driverName, vehName);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ring-road-race-${Math.round(st.score)}.png`;
      a.click();
    };

    els.btnChal.onclick = () => {
      const base = `${window.location.origin}${window.location.pathname}`;
      const shareUrl = `${base}?beat=${Math.round(st.score)}&by=${encodeURIComponent(driverName)}&veh=${encodeURIComponent(vehId)}`;
      if (navigator.clipboard) navigator.clipboard.writeText(shareUrl).catch(() => {});
      els.btnChal.textContent = '✓ LINK COPIED!';
      setTimeout(() => (els.btnChal.textContent = '🔥 CHALLENGE A FRIEND'), 2000);
    };

    showScreen('gameover');
  }

  renderVehPills();
  updateGarageInfo();
  setWeatherUI('day');

  return {
    showScreen,
    showAlert,
    updateHUD,
    showGameOver,
    setWeatherUI,
    getDriverName: () => (els.nameInput.value || 'RACER').trim(),
    getSelectedVehicle: () => selectedVeh,
    getStoryCardUrl: () => lastStoryUrl,
    selectVehicle(id) {
      selectedVeh = id;
      renderVehPills();
      updateGarageInfo();
    },
  };
}
