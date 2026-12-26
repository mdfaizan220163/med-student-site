'use client';
// AnatomyMirror.jsx — live X-ray / MRI mirror with real hand + face tracking.
// Setup: npm i @mediapipe/tasks-vision
// Works in the Next.js App Router (client component) and Pages Router. Needs HTTPS for the camera.
import { useEffect, useRef, useState } from 'react';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const JAW_L = [132,58,172,136,150,149,176,148,152];
const JAW_R = [377,400,378,379,365,397,288,361];

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Smoothing: follows fast moves, calms jitter (this is what removes flicker).
function smooth(prev, next, k) {
  if (!prev || prev.length !== next.length) return next;
  return next.map((p, i) => {
    const q = prev[i], a = Math.min(0.92, 0.28 + dist(p, q) * k);
    return { x: q.x + (p.x - q.x) * a, y: q.y + (p.y - q.y) * a };
  });
}

const LOOKS = {
  xray: { fill: 'rgba(200,228,255,.16)', line: 'rgba(228,244,255,.92)', glow: '#7cc8ff', blur: 10, base: 'saturate(.75) contrast(1.05)', brain: ['rgba(170,130,255,.34)', 'rgba(90,170,255,.28)', 'rgba(80,225,205,.32)'], sulci: 'rgba(235,220,255,.55)' },
  solid: { fill: 'rgba(238,230,208,.97)', line: 'rgba(140,125,90,.95)', glow: 'rgba(0,0,0,.45)', blur: 4, base: '', brain: ['rgba(214,150,160,.95)', 'rgba(205,130,140,.95)', 'rgba(190,120,150,.95)'], sulci: 'rgba(120,60,75,.7)' },
  mri: { fill: 'rgba(255,255,255,.13)', line: 'rgba(255,255,255,.9)', glow: '#ffffff', blur: 8, base: 'grayscale(1) contrast(1.3)', brain: ['rgba(255,255,255,.4)', 'rgba(220,220,220,.3)', 'rgba(190,190,190,.35)'], sulci: 'rgba(255,255,255,.6)' },
};

function placeLabels(c, items, cx, fs, len) {
  c.font = `${fs}px system-ui, sans-serif`;
  for (const side of [-1, 1]) {
    const g = items.filter((i) => (i.p.x >= cx ? 1 : -1) === side).sort((a, b) => a.p.y - b.p.y);
    let last = -1e9;
    for (const it of g) {
      const ty = Math.max(it.p.y, last + fs * 1.6); last = ty;
      const ex = it.p.x + side * len, tx = ex + side * fs * 0.5;
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(it.p.x, it.p.y); c.lineTo(ex, ty); c.lineTo(tx, ty); c.stroke();
      c.fillStyle = it.c || '#fff';
      c.beginPath(); c.arc(it.p.x, it.p.y, fs * 0.2, 0, 7); c.fill();
      c.textAlign = side > 0 ? 'left' : 'right';
      c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 3;
      c.strokeText(it.t, tx + side * fs * 0.3, ty + fs * 0.35);
      c.fillStyle = '#fff'; c.fillText(it.t, tx + side * fs * 0.3, ty + fs * 0.35);
    }
  }
}

function setStyle(c, st, A, W) {
  c.globalAlpha = A; c.fillStyle = st.fill; c.strokeStyle = st.line;
  c.lineWidth = Math.max(1.2, W / 700); c.shadowColor = st.glow; c.shadowBlur = st.blur; c.lineJoin = 'round';
}

function drawHand(c, P, o, st, A, W) {
  c.save(); setStyle(c, st, A, W);
  const size = dist(P[0], P[9]), r = size * 0.075;
  const bone = (a, b, ra, rb) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const sa = ra * 0.7, sb = rb * 0.7;
    c.beginPath();
    c.moveTo(a.x + nx * sa, a.y + ny * sa); c.lineTo(b.x + nx * sb, b.y + ny * sb);
    c.lineTo(b.x - nx * sb, b.y - ny * sb); c.lineTo(a.x - nx * sa, a.y - ny * sa); c.closePath(); c.fill(); c.stroke();
    for (const [p, rr] of [[a, ra * 1.15], [b, rb * 1.15]]) { c.beginPath(); c.arc(p.x, p.y, rr, 0, 7); c.fill(); c.stroke(); }
  };
  // forearm (radius + ulna) and carpals
  const back = { x: P[0].x + (P[0].x - P[9].x) * 0.95, y: P[0].y + (P[0].y - P[9].y) * 0.95 };
  const fl = Math.hypot(P[9].x - P[0].x, P[9].y - P[0].y) || 1, px = -(P[9].y - P[0].y) / fl, py = (P[9].x - P[0].x) / fl;
  for (const s of [-1, 1]) bone({ x: P[0].x + px * r * 1.4 * s, y: P[0].y + py * r * 1.4 * s }, { x: back.x + px * r * 1.6 * s, y: back.y + py * r * 1.6 * s }, r * 0.9, r * 1.1);
  [[5, .14], [9, .16], [13, .14], [17, .12], [2, .3]].forEach(([i, t]) => { const p = lerp(P[0], P[i], t); c.beginPath(); c.arc(p.x, p.y, r * 0.95, 0, 7); c.fill(); c.stroke(); });
  // thumb
  bone(P[1], P[2], r * 0.95, r * 0.9); bone(P[2], P[3], r * 0.85, r * 0.75); bone(P[3], P[4], r * 0.75, r * 0.6);
  // fingers
  [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].forEach(([m, p, d, t], k) => {
    const f = k === 3 ? 0.82 : 1;
    bone(lerp(P[0], P[m], 0.3), P[m], r * 0.9 * f, r * 0.9 * f);
    bone(P[m], P[p], r * 0.8 * f, r * 0.72 * f); bone(P[p], P[d], r * 0.7 * f, r * 0.62 * f); bone(P[d], P[t], r * 0.62 * f, r * 0.5 * f);
  });
  if (o.labels) {
    c.shadowBlur = 0;
    const mid = (a, b) => lerp(P[a], P[b], 0.5), cx = lerp(P[0], P[9], 0.5).x;
    placeLabels(c, [
      { t: 'Carpals', p: lerp(P[0], P[9], 0.15) }, { t: 'Metacarpal', p: lerp(lerp(P[0], P[5], .3), P[5], .5) },
      { t: 'Proximal phalanx', p: mid(5, 6) }, { t: 'Middle phalanx', p: mid(6, 7) }, { t: 'Distal phalanx', p: mid(7, 8) },
      { t: 'Thumb metacarpal', p: mid(1, 2) }, { t: 'Thumb distal phalanx', p: mid(3, 4) },
    ], cx, Math.max(11, W / 95), size * 0.9);
  }
  c.restore();
}

function drawFace(c, P, o, st, A, W) {
  const a = P[234], b = P[454], fw = dist(a, b);
  let ax = { x: b.x - a.x, y: b.y - a.y }; const l = Math.hypot(ax.x, ax.y) || 1;
  ax = { x: ax.x / l, y: ax.y / l }; if (ax.x < 0) ax = { x: -ax.x, y: -ax.y };
  const ay = { x: -ax.y, y: ax.x }, E0 = lerp(P[33], P[263], 0.5), mid = lerp(a, b, 0.5);
  const yaw = Math.max(-0.5, Math.min(0.5, ((P[1].x - mid.x) * ax.x + (P[1].y - mid.y) * ax.y) / fw));
  const kx = fw * o.size * o.w * (1 - 0.3 * Math.abs(yaw)), ky = fw * o.size * o.h;
  const L = (lx, ly) => {
    const X = lx * kx + (yaw * 0.25 + o.ox / 14) * fw, Y = ly * ky + (o.oy / 14) * fw;
    return { x: E0.x + ax.x * X + ay.x * Y, y: E0.y + ax.y * X + ay.y * Y };
  };
  const EP = (m, rx, ry) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * 6.2832, X = Math.cos(t) * rx, Y = Math.sin(t) * ry;
      const x = m.x + ax.x * X + ay.x * Y, y = m.y + ax.y * X + ay.y * Y; i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath();
  };
  const Ell = (lx, ly, rx, ry) => EP(L(lx, ly), rx * kx, ry * ky);
  const inset = (i, t) => lerp(P[i], P[1], t);
  c.save(); setStyle(c, st, A, W);

  if (o.outline) {
    c.globalAlpha = A * 0.8; c.beginPath();
    OVAL.forEach((i, k) => (k ? c.lineTo(P[i].x, P[i].y) : c.moveTo(P[i].x, P[i].y))); c.closePath(); c.stroke(); c.globalAlpha = A;
  }
  if (o.skull) {
    Ell(0, -0.32, 0.55, 0.45); c.fill(); c.stroke();
    const out = [P[234], ...JAW_L, ...JAW_R, P[454]].map((p) => lerp(p, P[1], 0.06));
    const inn = [P[234], ...JAW_L, ...JAW_R, P[454]].map((p) => lerp(p, P[1], 0.2));
    c.beginPath(); out.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    inn.reverse().forEach((p) => c.lineTo(p.x, p.y)); c.closePath(); c.fill(); c.stroke();
    // orbits
    const eyes = [lerp(P[33], P[133], 0.5), lerp(P[263], P[362], 0.5)], rO = fw * 0.115 * o.size;
    eyes.forEach((e) => { c.beginPath(); c.arc(e.x, e.y, rO, 0, 7); c.stroke(); });
    // nasal aperture
    EP(lerp(P[168], P[1], 0.62), fw * 0.05, fw * 0.075); c.stroke();
    // teeth that follow the real mouth
    const m = lerp(P[61], P[291], 0.5), mw = dist(P[61], P[291]), tw = mw / 9, th = fw * 0.07;
    for (let i = 0; i < 8; i++) {
      const base = lerp(P[61], P[291], 0.14 + 0.72 * ((i + 0.5) / 8));
      [[P[13], 1], [P[14], -1]].forEach(([lip, dir]) => {
        const q = { x: base.x + (lip.x - m.x), y: base.y + (lip.y - m.y) };
        c.beginPath();
        c.moveTo(q.x - ax.x * tw * 0.45, q.y - ax.y * tw * 0.45); c.lineTo(q.x + ax.x * tw * 0.45, q.y + ax.y * tw * 0.45);
        c.lineTo(q.x + ax.x * tw * 0.45 + ay.x * th * dir, q.y + ax.y * tw * 0.45 + ay.y * th * dir);
        c.lineTo(q.x - ax.x * tw * 0.45 + ay.x * th * dir, q.y - ax.y * tw * 0.45 + ay.y * th * dir);
        c.closePath(); c.fill(); c.stroke();
      });
    }
  }
  if (o.brain) {
    for (const h of [-1, 1]) {
      c.save(); Ell(h * 0.25, -0.33, 0.25, 0.37); c.fillStyle = st.brain[0]; c.fill(); c.stroke(); c.clip();
      c.shadowBlur = 0; c.strokeStyle = st.sulci; c.lineWidth = Math.max(1, W / 900);
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const p = L(h * (0.03 + i * 0.045), -0.62 + j * 0.1 + Math.sin(i * 1.3 + j * 2) * 0.03); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
        c.stroke();
      }
      Ell(h * 0.2, -0.52, 0.2, 0.13); c.fillStyle = st.brain[1]; c.fill();
      Ell(h * 0.43, -0.1, 0.12, 0.09); c.fillStyle = st.brain[2]; c.fill();
      c.restore();
    }
    // brainstem + cerebellum hint
    Ell(0, -0.02, 0.07, 0.09); c.fillStyle = st.brain[2]; c.fill(); c.stroke();
  }
  if (o.eyes) {
    [[33, 133, 468], [263, 362, 473]].forEach(([i, j, ir]) => {
      const e = lerp(P[i], P[j], 0.5), rr = fw * 0.07 * o.size, ip = P[ir] || e;
      c.beginPath(); c.arc(e.x, e.y, rr, 0, 7); c.fillStyle = 'rgba(235,245,255,.4)'; c.fill(); c.stroke();
      c.beginPath(); c.arc(ip.x, ip.y, rr * 0.45, 0, 7); c.fillStyle = 'rgba(40,120,200,.75)'; c.fill();
      c.beginPath(); c.arc(ip.x, ip.y, rr * 0.2, 0, 7); c.fillStyle = '#000'; c.fill();
    });
  }
  if (o.labels && (o.skull || o.brain)) {
    c.shadowBlur = 0; const items = [];
    if (o.skull) items.push(
      { t: 'Frontal bone', p: L(0.12, -0.7), c: '#fff' }, { t: 'Parietal bone', p: L(0.46, -0.6), c: '#fff' },
      { t: 'Orbit', p: lerp(P[263], P[362], 0.5), c: '#fff' }, { t: 'Nasal bone', p: lerp(P[168], P[6], 0.5), c: '#fff' },
      { t: 'Zygomatic bone', p: lerp(P[234], P[127], 0.2), c: '#fff' }, { t: 'Mandible', p: P[172], c: '#fff' });
    if (o.brain) items.push({ t: 'Frontal lobe', p: L(-0.2, -0.52), c: '#8cf' }, { t: 'Temporal lobe', p: L(-0.43, -0.1), c: '#6fe' });
    placeLabels(c, items, E0.x, Math.max(11, W / 85), fw * 0.7);
  }
  c.restore();
}

export default function AnatomyMirror() {
  const canvasRef = useRef(null), videoRef = useRef(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [o, setO] = useState({ skull: true, brain: true, eyes: true, outline: true, hands: true, labels: true, track: false, look: 'xray', bright: 0.9, through: 0.5, size: 1, w: 1, h: 1, ox: 0, oy: 0 });
  const opt = useRef(o);
  useEffect(() => { opt.current = o; }, [o]);
  const set = (k, v) => setO((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!running) return;
    let alive = true, raf, stream, hand, face;
    const v = videoRef.current, c = canvasRef.current, ctx = c.getContext('2d');
    const S = { hands: {}, face: null, lastT: -1, fps: 0, n: 0, t0: performance.now() };

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      const W = v.videoWidth, H = v.videoHeight; if (!W) return;
      if (c.width !== W) { c.width = W; c.height = H; }
      const op = opt.current, now = performance.now(), st = LOOKS[op.look];
      if (v.currentTime !== S.lastT) {           // detect only on new camera frames
        S.lastT = v.currentTime;
        const hr = hand.detectForVideo(v, now), fr = face.detectForVideo(v, now);
        hr.landmarks.forEach((lm, i) => {
          const side = hr.handednesses?.[i]?.[0]?.categoryName ?? hr.handedness?.[i]?.[0]?.categoryName ?? 'h' + i;
          const pts = lm.map((p) => ({ x: (1 - p.x) * W, y: p.y * H })), sz = dist(pts[0], pts[9]) || 1;
          S.hands[side] = { pts: smooth(S.hands[side]?.pts, pts, 1 / (sz * 0.3)), seen: now };
        });
        if (fr.faceLandmarks[0]) {
          const pts = fr.faceLandmarks[0].map((p) => ({ x: (1 - p.x) * W, y: p.y * H })), fw = dist(pts[234], pts[454]) || 1;
          S.face = { pts: smooth(S.face?.pts, pts, 1 / (fw * 0.25)), seen: now };
        }
        S.n++; if (now - S.t0 > 1000) { S.fps = S.n; S.n = 0; S.t0 = now; }
      }
      ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1);
      ctx.filter = `brightness(${op.bright}) ${st.base}`; ctx.drawImage(v, 0, 0, W, H); ctx.restore(); ctx.filter = 'none';
      // hold the last pose briefly, then fade, so brief detection drops never flicker
      const fade = (t) => Math.max(0, Math.min(1, 1 - (now - t - 200) / 250));
      const A0 = op.look === 'solid' ? 1 - op.through * 0.85 : 1;
      if (S.face) { const f = fade(S.face.seen); if (f > 0) drawFace(ctx, S.face.pts, op, st, A0 * f, W); }
      if (op.hands) Object.values(S.hands).forEach((h) => { const f = fade(h.seen); if (f > 0) drawHand(ctx, h.pts, op, st, A0 * f, W); });
      if (op.track) {
        ctx.fillStyle = '#0f0'; const pts = [...(S.face ? S.face.pts : []), ...Object.values(S.hands).flatMap((h) => h.pts)];
        pts.forEach((p) => ctx.fillRect(p.x - 1, p.y - 1, 3, 3));
        ctx.font = '14px monospace'; ctx.fillText(`${S.fps} fps · hands ${Object.keys(S.hands).length}`, 10, 20);
      }
    };

    (async () => {
      const T = (p, ms, what) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(what + ' timed out')), ms);
        Promise.resolve(p).then(
          (value) => { clearTimeout(timer); resolve(value); },
          (err) => { clearTimeout(timer); reject(err); }
        );
      });
      // Bound every asset probe so a stalled HEAD request cannot block startup.
      const has = async (u) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
          const response = await fetch(u, { method: 'HEAD', signal: controller.signal, cache: 'no-store' });
          return response.ok;
        } catch {
          return false;
        } finally {
          clearTimeout(timer);
        }
      };
      try {
        setStatus('Starting camera…');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
        v.srcObject = stream; await v.play();
        setStatus('Loading tracking engine…');
        const { FilesetResolver, HandLandmarker, FaceLandmarker } = await import('@mediapipe/tasks-vision');
        setStatus('Checking tracking files…');
        const localPaths = [
          '/mediapipe/models/hand_landmarker.task',
          '/mediapipe/models/face_landmarker.task',
          '/mediapipe/wasm/vision_wasm_internal.js',
          '/mediapipe/wasm/vision_wasm_internal.wasm',
        ];
        const localChecks = await Promise.all(localPaths.map(has));
        const local = localChecks.every(Boolean);
        const wasm = local ? '/mediapipe/wasm' : WASM;
        const hm = local ? localPaths[0] : HAND_MODEL;
        const fm = local ? localPaths[1] : FACE_MODEL;
        if (!local) setStatus('Using hosted tracking files…');
        const fs = await T(FilesetResolver.forVisionTasks(wasm), 30000, 'Loading engine');
        // Download model files explicitly with abortable timeouts. This avoids
        // MediaPipe silently waiting forever inside modelAssetPath network loading.
        const downloadModel = async (url, label) => {
          setStatus('Downloading ' + label + '…');
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 45000);
          try {
            const response = await fetch(url, { signal: controller.signal, cache: 'force-cache' });
            if (!response.ok) throw new Error(label + ' download failed (HTTP ' + response.status + ')');
            const bytes = await response.arrayBuffer();
            if (!bytes.byteLength) throw new Error(label + ' download returned an empty file');
            return new Uint8Array(bytes);
          } catch (err) {
            if (err && err.name === 'AbortError') throw new Error(label + ' download timed out after 45 seconds. Check your connection or use a different network.');
            throw err;
          } finally {
            clearTimeout(timer);
          }
        };
        const handBytes = await downloadModel(hm, 'hand model');
        const faceBytes = await downloadModel(fm, 'face model');
        const make = async (delegate) => {
          setStatus('Initializing hand tracker (' + delegate + ')…');
          const h = await T(HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: handBytes, delegate }, runningMode: 'VIDEO', numHands: 2 }), 30000, 'Hand tracker initialization');
          setStatus('Initializing face tracker (' + delegate + ')…');
          const f = await T(FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: faceBytes, delegate }, runningMode: 'VIDEO', numFaces: 1 }), 30000, 'Face tracker initialization');
          return [h, f];
        };
        try {
          [hand, face] = await make('GPU');
        } catch (gpuError) {
          if (hand) { hand.close(); hand = null; }
          setStatus('GPU unavailable; retrying CPU mode…');
          [hand, face] = await make('CPU');
        }
        if (!alive) return;
        setStatus(''); loop();
      } catch (e) {
        setError('Could not start: ' + (e && e.message ? e.message : e)); setStatus(''); setRunning(false);
      }
    })();

    return () => {
      alive = false; cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      try { hand && hand.close(); face && face.close(); } catch {}
    };
  }, [running]);

  const card = { background: '#10151c', color: '#e8ecf1', border: '1px solid #2a323d', borderRadius: 14, padding: 12 };
  const btn = (on) => ({ font: 'inherit', flex: 1, padding: '9px 8px', minHeight: 40, borderRadius: 8, cursor: 'pointer', border: '1px solid #2a323d', background: on ? '#8ecbff' : '#171c23', color: on ? '#04121f' : '#e8ecf1' });
  const Check = ({ k, label }) => (<label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, minHeight: 32 }}><input type="checkbox" checked={o[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>);
  const Slider = ({ k, label, min, max, step, unit = '' }) => (<label style={{ display: 'grid', gridTemplateColumns: '110px 1fr 54px', gap: 8, alignItems: 'center', fontSize: 13 }}>{label}<input type="range" min={min} max={max} step={step} value={o[k]} onChange={(e) => set(k, +e.target.value)} /><span style={{ color: '#9aa4b2', textAlign: 'right' }}>{o[k]}{unit}</span></label>);

  return (
    <section style={{ ...card, maxWidth: 1100, margin: '0 auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>Anatomy Mirror</h2>
      <p style={{ margin: '0 0 10px', color: '#9aa4b2', fontSize: 14 }}>Live camera-based anatomy learning overlay. Tracking aligns educational 3D-style structures to visible landmarks; it does not create diagnostic MRI images.</p>
      <button onClick={() => { setError(''); setRunning((r) => !r); }} style={{ ...btn(true), flex: 'none', width: '100%', marginBottom: 10, fontWeight: 600 }}>{running ? 'Stop camera' : 'Start camera'}</button>
      <div style={{ background: '#000', borderRadius: 10, minHeight: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 10 }}>
        {!running && <p style={{ color: '#9aa4b2', textAlign: 'center', padding: 24 }}>{error || 'Tap “Start camera”, allow access, and show your hand.'}</p>}
        {running && status && <p style={{ color: '#9aa4b2', padding: 24 }}>{status}</p>}
        <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
        <canvas ref={canvasRef} style={{ width: '100%', maxHeight: '75vh', objectFit: 'contain', display: running && !status ? 'block' : 'none' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 10 }}>
        <div style={{ ...card, background: '#171c23' }}>
          <b style={{ fontSize: 12, color: '#9aa4b2' }}>LAYERS</b>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <Check k="skull" label="Skull" /><Check k="brain" label="Brain" /><Check k="eyes" label="Eyes" />
            <Check k="outline" label="Head outline" /><Check k="hands" label="Hand bones" /><Check k="labels" label="Show labels" />
          </div>
          <b style={{ fontSize: 12, color: '#9aa4b2' }}>LOOK</b>
          <div style={{ display: 'flex', gap: 6, margin: '6px 0 10px' }}>
            {[['xray', 'X-ray'], ['mri', 'MRI'], ['solid', 'Solid']].map(([k, n]) => <button key={k} style={btn(o.look === k)} onClick={() => set('look', k)}>{n}</button>)}
          </div>
          <Slider k="bright" label="Brightness" min={0.4} max={1.4} step={0.05} />
          <Slider k="through" label="Real me showing" min={0} max={1} step={0.05} />
          <Check k="track" label="Show tracking data" />
        </div>
        <div style={{ ...card, background: '#171c23', display: 'grid', gap: 6 }}>
          <b style={{ fontSize: 12, color: '#9aa4b2' }}>FIT TO MY HEAD</b>
          <Slider k="size" label="Overall size" min={0.7} max={1.5} step={0.01} />
          <Slider k="w" label="Width" min={0.7} max={1.4} step={0.01} />
          <Slider k="h" label="Height" min={0.7} max={1.4} step={0.01} />
          <Slider k="ox" label="Left / right" min={-3} max={3} step={0.1} unit=" cm" />
          <Slider k="oy" label="Up / down" min={-3} max={3} step={0.1} unit=" cm" />
          <button style={btn(false)} onClick={() => setO((p) => ({ ...p, size: 1, w: 1, h: 1, ox: 0, oy: 0 }))}>Reset fit</button>
        </div>
      </div>
    </section>
  );
}