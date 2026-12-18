// Ring Road Race Yogyakarta — 5,760m Closed 360° Ring Road Geometry & Signals
import * as THREE from 'three';

export const RING_LEN = 5760;

export const SECTORS = [
  { s: 0,    name: 'JOMBOR FLYOVER' },
  { s: 560,  name: 'RING ROAD UTARA' },
  { s: 960,  name: 'MONJALI · PALAGAN' },
  { s: 1120, name: 'UNDERPASS KENTUNGAN' },
  { s: 1520, name: 'KALIURANG CORRIDOR' },
  { s: 1820, name: 'UNDERPASS JAKAL' },
  { s: 2240, name: 'PAKUWON MALL · GEJAYAN' },
  { s: 2800, name: 'MAGUWOHARJO · SOLO' },
  { s: 3360, name: 'RING ROAD TIMUR' },
  { s: 3920, name: 'RING ROAD SELATAN' },
  { s: 4480, name: 'GIWANGAN · BANTUL' },
  { s: 5040, name: 'GAMPING · JOMBOR' },
];

// 3 Sunken Underpasses (fast lanes dip -5.6m, Jalur Lambat stays at y=0)
export const UNDERPASSES = [
  { name: 'UNDERPASS KENTUNGAN', s0: 1140, s1: 1460, depth: -5.6, ramp: 75 },
  { name: 'UNDERPASS JAKAL',     s0: 1840, s1: 2160, depth: -5.6, ramp: 75 },
  { name: 'UNDERPASS JOMBOR',    s0: 5260, s1: 5560, depth: -5.4, ramp: 70 },
];

// 1 Elevated Flyover (Jombor Flyover: fast lanes rise +6.8m, Jalur Lambat stays y=0)
export const FLYOVERS = [
  { name: 'FLYOVER JOMBOR', s0: 110, s1: 530, height: 6.8, ramp: 95 },
];

// 4 Signalized Intersections (10.5s cycle: 5.5s GREEN, 1.3s AMBER, 3.7s RED)
export const INTERSECTIONS = [
  { s: 820,  name: 'SIMPANG MONJALI',     phase: 0.0 },
  { s: 2660, name: 'SIMPANG GEJAYAN',     phase: 3.5 },
  { s: 3680, name: 'SIMPANG KETANDAN',    phase: 6.2 },
  { s: 4660, name: 'SIMPANG GIWANGAN',    phase: 1.8 },
];

export const LIGHT_CYCLE = 10.5;
export const GREEN_DUR = 5.5;
export const AMBER_DUR = 1.3;
export const RED_DUR   = 3.7;

export function wrapS(s) {
  let r = s % RING_LEN;
  return r < 0 ? r + RING_LEN : r;
}

export function deltaS(a, b) {
  let d = wrapS(b) - wrapS(a);
  if (d > RING_LEN * 0.5) d -= RING_LEN;
  if (d < -RING_LEN * 0.5) d += RING_LEN;
  return d;
}

export function getSector(s) {
  const ws = wrapS(s);
  let cur = SECTORS[0].name;
  for (let i = 0; i < SECTORS.length; i++) {
    if (ws >= SECTORS[i].s) cur = SECTORS[i].name;
  }
  return cur;
}

export function getLightState(timeSec, idx) {
  const inter = INTERSECTIONS[idx];
  const t = ((timeSec + inter.phase) % LIGHT_CYCLE + LIGHT_CYCLE) % LIGHT_CYCLE;
  if (t < GREEN_DUR) return { state: 'GREEN', rem: GREEN_DUR - t, t };
  if (t < GREEN_DUR + AMBER_DUR) return { state: 'AMBER', rem: GREEN_DUR + AMBER_DUR - t, t };
  return { state: 'RED', rem: LIGHT_CYCLE - t, t };
}

// Smooth C2 cosine blend [0..1]
function smooth01(x) {
  const c = Math.max(0, Math.min(1, x));
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

// Fast-lane vertical profile y(s) (smooth C2 ramps)
export function fastLaneElev(s) {
  const ws = wrapS(s);
  let y = 0;
  for (const u of UNDERPASSES) {
    if (ws >= u.s0 && ws <= u.s1) {
      const a = smooth01((ws - u.s0) / u.ramp);
      const b = smooth01((u.s1 - ws) / u.ramp);
      y += u.depth * Math.min(a, b);
    }
  }
  for (const f of FLYOVERS) {
    if (ws >= f.s0 && ws <= f.s1) {
      const a = smooth01((ws - f.s0) / f.ramp);
      const b = smooth01((f.s1 - ws) / f.ramp);
      y += f.height * Math.min(a, b);
    }
  }
  return y;
}

// Elevation at (s, d): fast lanes (d < 9.0) follow underpass/flyover; Jalur Lambat (d >= 9.0) stays at surface y=0
export function ringElev(s, d = 5.0) {
  if (d >= 9.05) return 0;
  if (d <= 8.55) return fastLaneElev(s);
  const t = (d - 8.55) / 0.50;
  return fastLaneElev(s) * (1 - t);
}

export function ringSlope(s, d = 5.0) {
  const y0 = ringElev(s - 1.5, d);
  const y1 = ringElev(s + 1.5, d);
  return Math.atan2(y1 - y0, 3.0);
}

export function isInUnderpass(s, d = 5.0) {
  if (d >= 9.0) return false;
  const ws = wrapS(s);
  for (const u of UNDERPASSES) {
    if (ws >= u.s0 + u.ramp * 0.65 && ws <= u.s1 - u.ramp * 0.65) return true;
  }
  return false;
}

export function isOnFlyover(s, d = 5.0) {
  if (d >= 9.0) return false;
  const ws = wrapS(s);
  for (const f of FLYOVERS) {
    if (ws >= f.s0 + f.ramp * 0.5 && ws <= f.s1 - f.ramp * 0.5) return true;
  }
  return false;
}

// Divider exists between fast lane (d=8.8) and Jalur Lambat (d=9.5), with 30m openings every 120m & at intersections
export function hasDividerAt(s) {
  const ws = wrapS(s);
  // Continuous retaining wall in underpasses & flyover
  for (const u of UNDERPASSES) {
    if (ws >= u.s0 - 10 && ws <= u.s1 + 10) return true;
  }
  for (const f of FLYOVERS) {
    if (ws >= f.s0 - 10 && ws <= f.s1 + 10) return true;
  }
  // Open at intersections
  for (const inter of INTERSECTIONS) {
    if (Math.abs(deltaS(ws, inter.s)) < 28) return false;
  }
  // 30m opening every 120m (90m solid, 30m open)
  return (ws % 120) < 90;
}

// Build smooth closed Jogja Ring Road 2D spine (rounded superellipse matching Jogja Ring Road shape)
const SAMPLES = 1440;
const lutX = new Float32Array(SAMPLES + 1);
const lutZ = new Float32Array(SAMPLES + 1);
const lutTX = new Float32Array(SAMPLES + 1);
const lutTZ = new Float32Array(SAMPLES + 1);

(function buildRingLUT() {
  // Parametric rounded-rectangle / Jogja Ring Road shape: wider East-West, gentle curves
  const rawN = 4096;
  const rx = new Float64Array(rawN + 1);
  const rz = new Float64Array(rawN + 1);
  const cum = new Float64Array(rawN + 1);

  const A = 1040; // East-West semi-axis
  const B = 780;  // North-South semi-axis
  const p = 2.85; // Rounded rectangle exponent (authentic Jogja Ring Road shape!)

  for (let i = 0; i <= rawN; i++) {
    const th = (i / rawN) * Math.PI * 2;
    const c = Math.cos(th), sn = Math.sin(th);
    const sx = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
    const sz = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / p);
    // Subtle organic road bend on NW/SE Jogja corners
    const bend = 26 * Math.sin(3 * th + 0.4);
    rx[i] = (A + bend) * sx;
    rz[i] = (B + bend * 0.6) * sz;
    if (i > 0) {
      const dx = rx[i] - rx[i - 1], dz = rz[i] - rz[i - 1];
      cum[i] = cum[i - 1] + Math.hypot(dx, dz);
    }
  }

  const totalRaw = cum[rawN];
  const scale = RING_LEN / totalRaw;
  for (let i = 0; i <= rawN; i++) {
    rx[i] *= scale;
    rz[i] *= scale;
    cum[i] *= scale;
  }

  // Resample uniformly by arc length s in [0, RING_LEN]
  let j = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const target = (i / SAMPLES) * RING_LEN;
    while (j < rawN - 1 && cum[j + 1] < target) j++;
    const seg = Math.max(1e-6, cum[j + 1] - cum[j]);
    const f = Math.max(0, Math.min(1, (target - cum[j]) / seg));
    lutX[i] = rx[j] + (rx[j + 1] - rx[j]) * f;
    lutZ[i] = rz[j] + (rz[j + 1] - rz[j]) * f;
  }

  for (let i = 0; i <= SAMPLES; i++) {
    const i0 = (i - 1 + SAMPLES) % SAMPLES;
    const i1 = (i + 1) % SAMPLES;
    const dx = lutX[i1] - lutX[i0];
    const dz = lutZ[i1] - lutZ[i0];
    const len = Math.hypot(dx, dz) || 1;
    lutTX[i] = dx / len;
    lutTZ[i] = dz / len;
  }
})();

export function ringFrame(s, d = 0, outPos = null) {
  const ws = wrapS(s);
  const fi = (ws / RING_LEN) * SAMPLES;
  const i0 = Math.floor(fi) % SAMPLES;
  const i1 = (i0 + 1) % SAMPLES;
  const f = fi - Math.floor(fi);

  const cx = lutX[i0] + (lutX[i1] - lutX[i0]) * f;
  const cz = lutZ[i0] + (lutZ[i1] - lutZ[i0]) * f;
  let tx = lutTX[i0] + (lutTX[i1] - lutTX[i0]) * f;
  let tz = lutTZ[i0] + (lutTZ[i1] - lutTZ[i0]) * f;
  const tl = Math.hypot(tx, tz) || 1;
  tx /= tl; tz /= tl;

  // Right vector in XZ plane (clockwise: forward=(tx,tz) => right=(-tz, tx))
  const rx = -tz;
  const rz = tx;
  const y = ringElev(ws, d);

  const px = cx + rx * d;
  const pz = cz + rz * d;
  if (outPos) outPos.set(px, y, pz);
  return { x: px, y, z: pz, tx, tz, rx, rz, yaw: Math.atan2(tx, tz) };
}

export function ringPos(s, d = 0, target = new THREE.Vector3()) {
  ringFrame(s, d, target);
  return target;
}
