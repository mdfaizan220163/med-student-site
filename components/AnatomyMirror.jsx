'use client';
// AnatomyMirror.jsx — educational real-time AR anatomy mirror (DrFaizan).
//
// What this is: your camera feed with generic 3D anatomical models pinned to tracked landmarks
// (MediaPipe face, hands and body pose). It is a SIMULATED overlay for learning. The camera cannot
// see inside your body, and this is not a radiograph, MRI or diagnostic tool.
//
// Setup (see the install notes that came with this file):
//   npm i three @mediapipe/tasks-vision
//   components/AnatomyMirror.jsx + components/anatomyData.js
//   public/models/anatomy/{head,hand,upper_body}.glb   <- licensed models you supply (optional but recommended)
//   public/mediapipe/...                                <- self-hosted tracking files (recommended)
//
// Without the .glb files the tool falls back to a clearly labelled SCHEMATIC (not anatomically accurate).
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STRUCTURES, GROUPS, layerOfHeadMesh, matchStructure, cleanName, sideOf } from './anatomyData';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const JAW_L = [132,58,172,136,150,149,176,148,152];
const JAW_R = [377,400,378,379,365,397,288,361];

// Model files you supply. rotationDeg corrects the model's orientation so that it is Y-up and FACES +Z.
const MODELS = {
  head: { url: '/models/anatomy/head.glb', rotationDeg: [0, 0, 0] },
  hand: { url: '/models/anatomy/hand.glb', rotationDeg: [0, 0, 0], side: null }, // side: 'r' | 'l' if names carry no marker
  upper: { url: '/models/anatomy/upper_body.glb', rotationDeg: [0, 0, 0] },
};

const DEFAULTS = {
  skull: true, brain: true, eyes: true, muscles: false, outline: true, hands: true, upper: false,
  labels: true, track: false, swapHands: false,
  look: 'xray', bright: 1, transp: 0.15, feather: 0.17,
  size: 1, w: 1, h: 1, d: 1, ox: 0, oy: 0, oz: 0,
};
const STORE_KEY = 'drfaizan-anatomy-v2';

const V3 = THREE.Vector3;
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Adaptive smoothing: follows fast moves, calms jitter. Works on {x,y,z} points.
function smooth(prev, next, k) {
  if (!prev || prev.length !== next.length) return next;
  return next.map((p, i) => {
    const q = prev[i], d = Math.hypot(p.x - q.x, p.y - q.y), a = Math.min(0.92, 0.28 + d * k);
    return { x: q.x + (p.x - q.x) * a, y: q.y + (p.y - q.y) * a, z: (q.z || 0) + ((p.z || 0) - (q.z || 0)) * a * 0.7 };
  });
}

const LOOKS = {
  xray: { fill: 'rgba(200,228,255,.16)', line: 'rgba(228,244,255,.92)', glow: '#7cc8ff', blur: 10, base: 'saturate(.75) contrast(1.05)', brain: ['rgba(170,130,255,.34)', 'rgba(90,170,255,.28)', 'rgba(80,225,205,.32)'], sulci: 'rgba(235,220,255,.55)' },
  solid: { fill: 'rgba(238,230,208,.97)', line: 'rgba(140,125,90,.95)', glow: 'rgba(0,0,0,.45)', blur: 4, base: '', brain: ['rgba(214,150,160,.95)', 'rgba(205,130,140,.95)', 'rgba(190,120,150,.95)'], sulci: 'rgba(120,60,75,.7)' },
};

function placeLabels(c, items, cx, fs, len, hits) {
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
      if (hits) { const tw = c.measureText(it.t).width, x0 = tx + side * fs * 0.3; hits.push({ x: side > 0 ? x0 : x0 - tw, y: ty - fs * 0.7, w: tw, h: fs * 1.5, sid: it.sid, name: it.t }); }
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
      { t: 'Proximal phalanx', p: mid(5, 6) }, { t: 'Distal phalanx', p: mid(7, 8) },
    ], cx, Math.max(11, W / 95), size * 0.9);
  }
  c.restore();
}

function drawFace(c, P, o, st, A, W) {
  const a = P[234], b = P[454], fw = dist(a, b);
  let ax = { x: b.x - a.x, y: b.y - a.y }; const l = Math.hypot(ax.x, ax.y) || 1;
  ax = { x: ax.x / l, y: ax.y / l }; if (ax.x < 0) ax = { x: -ax.x, y: -ax.y };
  const ay = { x: -ax.y, y: ax.x }, E0 = lerp(P[33], P[263], 0.5), mid = lerp(a, b, 0.5);
  const off = (mid.x - E0.x) * ax.x + (mid.y - E0.y) * ax.y, O = { x: E0.x + ax.x * off, y: E0.y + ax.y * off }; // eye height, centred between the ears
  const yaw = Math.max(-0.5, Math.min(0.5, ((P[1].x - mid.x) * ax.x + (P[1].y - mid.y) * ax.y) / fw));
  const kx = fw * o.size * o.w * (1 - 0.3 * Math.abs(yaw)), ky = fw * o.size * o.h;
  const L = (lx, ly) => {
    const X = lx * kx + (o.ox / 14) * fw, Y = ly * ky + (o.oy / 14) * fw;
    return { x: O.x + ax.x * X + ay.x * Y, y: O.y + ax.y * X + ay.y * Y };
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
    Ell(0, -0.38, 0.56, 0.46); c.fill(); c.stroke();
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
      c.save(); Ell(h * 0.25, -0.47, 0.25, 0.33); c.fillStyle = st.brain[0]; c.fill(); c.stroke(); c.clip();
      c.shadowBlur = 0; c.strokeStyle = st.sulci; c.lineWidth = Math.max(1, W / 900);
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const p = L(h * (0.03 + i * 0.045), -0.74 + j * 0.1 + Math.sin(i * 1.3 + j * 2) * 0.03); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
        c.stroke();
      }
      Ell(h * 0.2, -0.64, 0.2, 0.13); c.fillStyle = st.brain[1]; c.fill();
      Ell(h * 0.43, -0.24, 0.12, 0.09); c.fillStyle = st.brain[2]; c.fill();
      c.restore();
    }
    // brainstem + cerebellum hint
    Ell(0, -0.1, 0.07, 0.09); c.fillStyle = st.brain[2]; c.fill(); c.stroke();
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
      { t: 'Frontal bone', p: L(0.12, -0.76), c: '#fff' }, { t: 'Parietal bone', p: L(0.46, -0.62), c: '#fff' },
      { t: 'Orbit', p: lerp(P[263], P[362], 0.5), c: '#fff' }, { t: 'Nasal bone', p: lerp(P[168], P[6], 0.5), c: '#fff' },
      { t: 'Zygomatic bone', p: lerp(P[234], P[127], 0.2), c: '#fff' }, { t: 'Mandible', p: P[172], c: '#fff' });
    if (o.brain) items.push({ t: 'Frontal lobe', p: L(-0.2, -0.64), c: '#8cf' }, { t: 'Temporal lobe', p: L(-0.43, -0.24), c: '#6fe' });
    placeLabels(c, items, E0.x, Math.max(11, W / 85), fw * 0.7);
  }
  c.restore();
}

// Back-of-head (dorsal) view. Face tracking can't see the back of the head, so this uses body pose
// (ears + shoulders) to place the skull, brain and neck when you face away from the camera.
function drawBack(c, Q, V, o, st, A, W) {
  const sL = Q[11], sR = Q[12], sw = dist(sL, sR) || 1;
  const earsOk = V[7] > 0.35 && V[8] > 0.35 && dist(Q[7], Q[8]) > sw * 0.18;
  const [p1, p2] = earsOk ? [Q[7], Q[8]] : [sL, sR];
  let ax = { x: p2.x - p1.x, y: p2.y - p1.y }; const l = Math.hypot(ax.x, ax.y) || 1;
  ax = { x: ax.x / l, y: ax.y / l }; if (ax.x < 0) ax = { x: -ax.x, y: -ax.y };
  const ay = { x: -ax.y, y: ax.x }, sm = lerp(sL, sR, 0.5);
  const hw = earsOk ? dist(Q[7], Q[8]) * 1.05 : sw * 0.42;
  const C = earsOk ? lerp(Q[7], Q[8], 0.5) : { x: sm.x - ay.x * sw * 0.62, y: sm.y - ay.y * sw * 0.62 };
  const kx = hw * o.size * o.w, ky = hw * o.size * o.h;
  const L = (lx, ly) => {
    const X = lx * kx + (o.ox / 14) * hw, Y = ly * ky + (o.oy / 14) * hw;
    return { x: C.x + ax.x * X + ay.x * Y, y: C.y + ax.y * X + ay.y * Y };
  };
  const poly = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
  const Ell = (lx, ly, rx, ry) => {
    const m = L(lx, ly), pts = [];
    for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.2832, X = Math.cos(t) * rx * kx, Y = Math.sin(t) * ry * ky; pts.push({ x: m.x + ax.x * X + ay.x * Y, y: m.y + ax.y * X + ay.y * Y }); }
    poly(pts);
  };
  const curve = (a, ctl, b) => { const p = L(...a), q = L(...ctl), r = L(...b); c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(q.x, q.y, r.x, r.y); c.stroke(); };
  c.save(); setStyle(c, st, A, W);
  if (o.skull) {
    // cervical spine (atlas C1 downward)
    for (let i = 0; i < 7; i++) {
      const y = 0.32 + i * 0.14, w = i === 0 ? 0.1 : 0.075;
      poly([L(-w, y - 0.05), L(w, y - 0.05), L(w, y + 0.05), L(-w, y + 0.05)]); c.fill(); c.stroke();
    }
    Ell(0, -0.28, 0.5, 0.52); c.fill(); c.stroke();
    Ell(-0.5, 0.14, 0.06, 0.09); c.fill(); c.stroke(); Ell(0.5, 0.14, 0.06, 0.09); c.fill(); c.stroke();
  }
  if (o.brain) {
    for (const h of [-1, 1]) {
      c.save(); Ell(h * 0.23, -0.4, 0.26, 0.32); c.fillStyle = st.brain[0]; c.fill(); c.stroke(); c.clip();
      c.shadowBlur = 0; c.strokeStyle = st.sulci; c.lineWidth = Math.max(1, W / 900);
      for (let j = 0; j < 6; j++) {
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const p = L(h * (0.02 + i * 0.045), -0.68 + j * 0.1 + Math.sin(i * 1.3 + j * 2) * 0.03); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
        c.stroke();
      }
      Ell(h * 0.2, -0.58, 0.2, 0.11); c.fillStyle = st.brain[1]; c.fill();
      Ell(h * 0.2, -0.2, 0.19, 0.1); c.fillStyle = st.brain[2]; c.fill();
      c.restore();
    }
    c.save(); Ell(0, -0.02, 0.33, 0.12); c.fillStyle = st.brain[1]; c.fill(); c.stroke(); c.clip();
    c.shadowBlur = 0; c.strokeStyle = st.sulci;
    for (let j = 0; j < 5; j++) { const a = L(-0.34, -0.1 + j * 0.05), b = L(0.34, -0.1 + j * 0.05); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    c.restore();
  }
  if (o.skull) {
    c.lineWidth = Math.max(1, W / 800);
    const t = L(0, -0.8), lam = L(0, -0.52); c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(lam.x, lam.y); c.stroke();      // sagittal suture
    curve([0, -0.52], [-0.28, -0.44], [-0.42, -0.08]); curve([0, -0.52], [0.28, -0.44], [0.42, -0.08]);                      // lambdoid sutures
    curve([0, -0.06], [-0.22, -0.1], [-0.4, -0.04]); curve([0, -0.06], [0.22, -0.1], [0.4, -0.04]);                           // superior nuchal lines
    const e = L(0, -0.06); c.beginPath(); c.arc(e.x, e.y, hw * 0.025, 0, 7); c.fill(); c.stroke();                           // external occipital protuberance
  }
  if (o.labels) {
    c.shadowBlur = 0; const items = [];
    if (o.skull) items.push(
      { t: 'Parietal bone', p: L(0.34, -0.64) }, { t: 'Sagittal suture', p: L(0, -0.68) }, { t: 'Lambdoid suture', p: L(-0.3, -0.34) },
      { t: 'Occipital bone', p: L(0.3, -0.1) }, { t: 'Ext. occipital protuberance', p: L(0.03, -0.06) },
      { t: 'Mastoid process', p: L(0.5, 0.14) }, { t: 'Atlas (C1)', p: L(0, 0.32) }, { t: 'Cervical spine', p: L(0, 0.74) });
    if (o.brain) items.push({ t: 'Parietal lobe', p: L(-0.2, -0.58), c: '#8cf' }, { t: 'Occipital lobe', p: L(-0.2, -0.2), c: '#6fe' }, { t: 'Cerebellum', p: L(-0.2, -0.02), c: '#6fe' });
    placeLabels(c, items, C.x, Math.max(11, W / 85), hw * 0.8);
  }
  c.restore();
}

/* ======================= helpers ======================= */
const sp = (p) => new V3(p.x, -p.y, -(p.z || 0)); // tracked px point -> scene space (X right, Y up, Z toward camera)
const mir = (pts, W) => pts.map((p) => ({ x: W - p.x, y: p.y }));
const pretty = (n) => { const s = cleanName(n); return s.charAt(0).toUpperCase() + s.slice(1); };
const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const rad = (a) => a.map((d) => (d * Math.PI) / 180);

function drawOutline(c, P, W) {
  c.save(); c.strokeStyle = 'rgba(160,215,255,.85)'; c.lineWidth = Math.max(1.5, W / 700); c.shadowColor = '#7cc8ff'; c.shadowBlur = 8;
  c.beginPath(); OVAL.forEach((i, k) => (k ? c.lineTo(P[i].x, P[i].y) : c.moveTo(P[i].x, P[i].y))); c.closePath(); c.stroke(); c.restore();
}

/* ======================= materials ======================= */
const VERT = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `uniform vec3 uColor; uniform float uOpacity, uXray, uFeather, uBright, uSel; varying vec3 vN;
void main(){
  float ndv = abs(normalize(vN).z);
  float rim = pow(1.0 - ndv, 1.6);
  vec3 col; float a;
  if (uXray > 0.5) { col = uColor * (0.35 + 1.1 * rim) * uBright; a = uOpacity * (0.18 + 0.82 * rim); }
  else { col = uColor * (0.35 + 0.65 * ndv) * uBright; a = uOpacity; }
  col = mix(col, vec3(1.0, 0.85, 0.2), 0.6 * uSel);
  a = max(a, 0.85 * uSel);
  if (uFeather > 0.001) a *= smoothstep(0.0, uFeather, ndv);
  gl_FragColor = vec4(col, a);
}`;
const SOLID_COL = { skull: [0.93, 0.9, 0.8], brain: [0.85, 0.62, 0.7], eyes: [0.95, 0.95, 1], muscles: [0.7, 0.22, 0.2], hand: [0.93, 0.9, 0.8], upper: [0.93, 0.9, 0.8] };
const XRAY_COL = { skull: [0.7, 0.88, 1], brain: [0.75, 0.62, 1], eyes: [0.8, 1, 1], muscles: [1, 0.55, 0.5], hand: [0.7, 0.88, 1], upper: [0.7, 0.88, 1] };
const ORDER = { brain: 1, eyes: 1, skull: 2, hand: 2, upper: 2, muscles: 3 };

function makeMat(layer, sid) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(1, 1, 1) }, uOpacity: { value: 1 }, uXray: { value: 1 }, uFeather: { value: 0.17 }, uBright: { value: 1 }, uSel: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false,
  });
  m.userData = { layer, sid };
  return m;
}

function syncScene(G, o, selSid) {
  if (!G || !G.mats) return;
  const x = o.look === 'xray';
  G.mats.forEach((m) => {
    const u = m.uniforms, c = (x ? XRAY_COL : SOLID_COL)[m.userData.layer] || [1, 1, 1];
    u.uColor.value.setRGB(c[0], c[1], c[2]); u.uOpacity.value = 1 - o.transp; u.uXray.value = x ? 1 : 0;
    u.uFeather.value = o.feather; u.uBright.value = o.bright; u.uSel.value = selSid && m.userData.sid === selSid ? 1 : 0;
    m.blending = x ? THREE.AdditiveBlending : THREE.NormalBlending; m.depthWrite = !x && o.transp < 0.05;
  });
  if (G.head) G.head.parts.forEach((p) => { p.m.visible = !!o[p.layer]; });
}

/* ======================= model loading ======================= */
const loader = new GLTFLoader();
const modelCache = {};
function loadModel(key) {
  if (!modelCache[key]) modelCache[key] = loader.loadAsync(MODELS[key].url).catch(() => null);
  return modelCache[key];
}
function applyRot(root, cfg) {
  const [rx, ry, rz] = rad(cfg.rotationDeg);
  root.rotation.set(rx, ry, rz); root.position.set(0, 0, 0); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
}

// Principal axis of a set of geometries (the long axis of a bone).
function pca(geoms) {
  const c = new V3(); let n = 0;
  geoms.forEach((g) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { c.x += a.getX(i); c.y += a.getY(i); c.z += a.getZ(i); n++; } });
  c.multiplyScalar(1 / Math.max(1, n));
  const m = [0, 0, 0, 0, 0, 0], p = new V3();
  geoms.forEach((g) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) {
    p.set(a.getX(i) - c.x, a.getY(i) - c.y, a.getZ(i) - c.z);
    m[0] += p.x * p.x; m[1] += p.x * p.y; m[2] += p.x * p.z; m[3] += p.y * p.y; m[4] += p.y * p.z; m[5] += p.z * p.z;
  } });
  let v = new V3(1, 0.7, 0.4).normalize();
  for (let i = 0; i < 24; i++) v = new V3(m[0] * v.x + m[1] * v.y + m[2] * v.z, m[1] * v.x + m[3] * v.y + m[4] * v.z, m[2] * v.x + m[4] * v.y + m[5] * v.z).normalize();
  let lo = Infinity, hi = -Infinity;
  geoms.forEach((g) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) {
    const t = (a.getX(i) - c.x) * v.x + (a.getY(i) - c.y) * v.y + (a.getZ(i) - c.z) * v.z; if (t < lo) lo = t; if (t > hi) hi = t;
  } });
  return { axis: v, len: Math.max(1e-6, hi - lo), center: c.clone().addScaledVector(v, (lo + hi) / 2) };
}

function reflectGeom(g, P0, n) {
  const a = g.attributes.position, p = new V3();
  for (let i = 0; i < a.count; i++) { p.set(a.getX(i), a.getY(i), a.getZ(i)); const d = p.clone().sub(P0).dot(n); p.addScaledVector(n, -2 * d); a.setXYZ(i, p.x, p.y, p.z); }
  a.needsUpdate = true;
  const nm = g.attributes.normal;
  if (nm) for (let i = 0; i < nm.count; i++) { p.set(nm.getX(i), nm.getY(i), nm.getZ(i)); const d = p.dot(n); p.addScaledVector(n, -2 * d); nm.setXYZ(i, p.x, p.y, p.z); }
}

/* ---------------------- head ---------------------- */
function buildHead(gltf, cfg, reg) {
  const scene = gltf.scene; applyRot(scene, cfg);
  const parts = [];
  scene.traverse((m) => {
    if (!m.isMesh) return;
    const layer = layerOfHeadMesh(m.name);
    if (!layer) { m.visible = false; return; }
    parts.push({ m, layer, sid: matchStructure(m.name, layer) });
  });
  if (!parts.length) return null;
  const sk = parts.filter((p) => p.layer === 'skull'), box = new THREE.Box3();
  (sk.length ? sk : parts).forEach((p) => box.expandByObject(p.m));
  const size = box.getSize(new V3()), mn = box.min, mx = box.max;
  // Registration: model origin = skull centre in X, ~45% up from the skull base (ear level), ~55% back from the front.
  const origin = new V3((mn.x + mx.x) / 2, mn.y + 0.45 * size.y, mx.z - 0.55 * size.z);
  const wrap = new THREE.Group(); wrap.scale.setScalar(1 / size.x);
  scene.position.copy(origin).negate(); wrap.add(scene);
  const root = new THREE.Group(); root.add(wrap); root.visible = false;
  parts.forEach((p) => reg(p.m, p.layer, p.sid, p.m.name));
  return { root, parts };
}

function faceFrame(P) {
  const a = sp(P[234]), b = sp(P[454]), r = b.clone().sub(a), w = r.length();
  r.normalize(); if (r.x < 0) r.negate();
  const u0 = sp(P[10]).sub(sp(P[152])).normalize();
  const f = new V3().crossVectors(r, u0).normalize(), u = new V3().crossVectors(f, r).normalize();
  return { C: a.add(b).multiplyScalar(0.5), r, u, f, w };
}

function isAway(V) { return (V[0] + V[1] + V[2] + V[3] + V[4] + V[5] + V[6]) / 7 < 0.45 && V[11] > 0.4 && V[12] > 0.4; }

// Back-of-head frame from body pose (ears, or shoulders if the ears are not visible). Model faces away from the camera.
function backFrame(Q, V) {
  const sL = sp(Q[11]), sR = sp(Q[12]), sw = sL.distanceTo(sR) || 1;
  const earsOk = V[7] > 0.35 && V[8] > 0.35 && dist(Q[7], Q[8]) > sw * 0.18;
  const [p1, p2] = earsOk ? [sp(Q[7]), sp(Q[8])] : [sL, sR];
  const r = p2.clone().sub(p1); r.z = 0; r.normalize(); if (r.x < 0) r.negate();
  const u = new V3(-r.y, r.x, 0), f = new V3().crossVectors(r, u);
  const sm = sL.clone().add(sR).multiplyScalar(0.5);
  const C = earsOk ? p1.clone().add(p2).multiplyScalar(0.5) : sm.addScaledVector(u, sw * 0.62);
  return { C, r: r.clone().negate(), u, f: f.negate(), w: earsOk ? dist(Q[7], Q[8]) * 1.05 : sw * 0.42 };
}

function poseHead(h, fr, o) {
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fr.r, fr.u, fr.f));
  if (h.init) h.root.quaternion.slerp(q, 0.5); else { h.root.quaternion.copy(q); h.init = true; }
  const cm = fr.w / 14.5; // landmark-to-landmark ear width ~14.5 cm, used only to convert the cm sliders
  h.root.position.copy(fr.C).addScaledVector(fr.r, o.ox * cm).addScaledVector(fr.u, o.oy * cm).addScaledVector(fr.f, o.oz * cm);
  const s = fr.w * 1.08 * o.size;
  h.root.scale.set(s * o.w, s * o.h, s * o.d);
}

/* ---------------------- hand ---------------------- */
const FINGERS = { thumb: [1, 2, 3, 4], index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], little: [17, 18, 19, 20] };
const ROMAN = { i: 'thumb', ii: 'index', iii: 'middle', iv: 'ring', v: 'little' };
const ORD = { first: 'thumb', '1st': 'thumb', second: 'index', '2nd': 'index', third: 'middle', '3rd': 'middle', fourth: 'ring', '4th': 'ring', fifth: 'little', '5th': 'little' };
const SEG_ORDER = ['meta', 'prox', 'mid', 'dist'];

function parseHand(name) {
  const n = cleanName(name).toLowerCase();
  if (/scaphoid|lunate|triquetr|pisiform|trapezium|trapezoid|capitate|hamate|carpal bone|\bradius\b|\bulna\b/.test(n) && !/metacarp|phalan/.test(n)) return { rigid: true };
  const seg = /metacarp/.test(n) ? 'meta' : /proximal phalan/.test(n) ? 'prox' : /middle phalan/.test(n) ? 'mid' : /distal phalan/.test(n) ? 'dist' : null;
  if (!seg) return null;
  let finger = /thumb|pollex/.test(n) ? 'thumb' : /index|forefinger/.test(n) ? 'index' : /middle finger|medius/.test(n) ? 'middle' : /\bring\b/.test(n) ? 'ring' : /little|pinky|minimi/.test(n) ? 'little' : null;
  if (!finger) { const m = n.match(/\b(first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)\b/); if (m) finger = ORD[m[1]]; }
  if (!finger) { const m = n.match(/\b(iv|v|iii|ii|i)\b/); if (m) finger = ROMAN[m[1]]; }
  if (!finger || (finger === 'thumb' && seg === 'mid')) return null;
  return { finger, seg };
}

function segPts(L, finger, seg) {
  if (finger === 'thumb') return { meta: [L[1], L[2]], prox: [L[2], L[3]], dist: [L[3], L[4]] }[seg];
  const [m, p, d, t] = FINGERS[finger];
  if (seg === 'meta') return [L[0].clone().lerp(L[m], 0.2), L[m]];
  if (seg === 'prox') return [L[m], L[p]];
  if (seg === 'mid') return [L[p], L[d]];
  return [L[d], L[t]];
}

function buildHandSide(items, mirror, reg) {
  const data = items.map((i) => { const g = i.g.clone(); return { ...i, g, ...pca([g]) }; });
  const find = (f, s) => data.find((d) => !d.info.rigid && d.info.finger === f && d.info.seg === s);
  const frameBones = () => ({ m3: find('middle', 'meta') || find('middle', 'prox'), m2: find('index', 'meta') || find('index', 'prox'), m5: find('little', 'meta') || find('little', 'prox') });
  let fb = frameBones();
  if (!fb.m3 || !fb.m2 || !fb.m5) return null;
  if (mirror) { // model holds the other hand: reflect it across the hand's sagittal plane
    const n = fb.m5.center.clone().sub(fb.m2.center).normalize(), P0 = fb.m3.center.clone();
    data.forEach((d) => { reflectGeom(d.g, P0, n); Object.assign(d, pca([d.g])); });
    fb = frameBones();
  }
  // orient every finger bone axis proximal -> distal
  const fv = {};
  Object.keys(FINGERS).forEach((f) => {
    const bs = data.filter((d) => !d.info.rigid && d.info.finger === f).sort((a, b) => SEG_ORDER.indexOf(a.info.seg) - SEG_ORDER.indexOf(b.info.seg));
    if (bs.length >= 2) fv[f] = bs[bs.length - 1].center.clone().sub(bs[0].center);
  });
  const gdir = new V3(); Object.values(fv).forEach((v) => gdir.add(v.clone().normalize())); gdir.normalize();
  data.forEach((d) => { if (d.info.rigid) return; const ref = fv[d.info.finger] || gdir; if (d.axis.dot(ref) < 0) d.axis.negate(); });
  const Fm = fb.m3.axis.clone().normalize();
  const Sm = fb.m5.center.clone().sub(fb.m2.center); Sm.addScaledVector(Fm, -Sm.dot(Fm)).normalize(); // index -> little
  const Nm = new V3().crossVectors(Fm, Sm);
  const group = new THREE.Group(); group.visible = false;
  const units = data.filter((d) => !d.info.rigid).map((d) => {
    d.g.translate(-d.center.x, -d.center.y, -d.center.z);
    const mesh = new THREE.Mesh(d.g); reg(mesh, 'hand', d.sid, d.name);
    const gr = new THREE.Group(); gr.add(mesh); group.add(gr);
    return { gr, axis: d.axis, len: d.len, finger: d.info.finger, seg: d.info.seg };
  });
  // carpals + forearm bones move as one rigid block anchored at the wrist
  let rigid = null;
  const rg = data.filter((d) => d.info.rigid), carp = rg.filter((d) => !/radius|ulna/.test(cleanName(d.name).toLowerCase()));
  if (carp.length) {
    const W = carp.reduce((a, d) => a.add(d.center), new V3()).multiplyScalar(1 / carp.length);
    const M = fb.m3.center.clone().addScaledVector(Fm, fb.m3.len / 2);
    const handLen = W.distanceTo(M);
    if (handLen > 1e-6) {
      const g = new THREE.Group(); g.matrixAutoUpdate = false;
      rg.forEach((d) => { const mesh = new THREE.Mesh(d.g); reg(mesh, 'hand', d.sid, d.name); g.add(mesh); });
      group.add(g); rigid = { g, W, handLen };
    }
  }
  return { group, units, rigid, Fm, Sm, Nm };
}

function buildHand(gltf, cfg, reg) {
  const root = gltf.scene; applyRot(root, cfg);
  const items = [];
  root.traverse((m) => {
    if (!m.isMesh) return;
    const info = parseHand(m.name); if (!info) return;
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    items.push({ name: m.name, info, g, side: sideOf(m.name), sid: matchStructure(m.name, 'hand') });
  });
  if (!items.length) return null;
  const hasL = items.some((i) => i.side === 'l'), hasR = items.some((i) => i.side === 'r'), both = hasL && hasR;
  const modelSide = cfg.side || (hasL && !hasR ? 'l' : 'r');
  const inst = {};
  ['r', 'l'].forEach((side) => {
    const set = items.filter((i) => !both || !i.side || i.side === side);
    inst[side] = buildHandSide(set, !both && side !== modelSide, reg);
  });
  return inst.r || inst.l ? inst : null;
}

function poseHand(inst, L) {
  const fh = L[9].clone().sub(L[0]).normalize();
  const sh = L[17].clone().sub(L[5]); sh.addScaledVector(fh, -sh.dot(fh)).normalize();
  const nh = new V3().crossVectors(fh, sh);
  const Rm = new THREE.Matrix4().makeBasis(fh, sh, nh).multiply(new THREE.Matrix4().makeBasis(inst.Fm, inst.Sm, inst.Nm).transpose());
  const qR = new THREE.Quaternion().setFromRotationMatrix(Rm);
  inst.units.forEach((u) => {
    const [a, b] = segPts(L, u.finger, u.seg), dir = b.clone().sub(a), sl = dir.length();
    if (sl < 1e-3) { u.gr.visible = false; return; }
    u.gr.visible = true; dir.divideScalar(sl);
    u.gr.position.copy(a).add(b).multiplyScalar(0.5);
    const ax = u.axis.clone().applyQuaternion(qR);
    u.gr.quaternion.setFromUnitVectors(ax, dir).multiply(qR);
    u.gr.scale.setScalar((sl * 1.08) / u.len);
  });
  if (inst.rigid) {
    const { g, W, handLen } = inst.rigid, sc = L[0].distanceTo(L[9]) / handLen;
    g.matrix.makeTranslation(L[0].x, L[0].y, L[0].z).multiply(Rm).multiply(new THREE.Matrix4().makeScale(sc, sc, sc)).multiply(new THREE.Matrix4().makeTranslation(-W.x, -W.y, -W.z));
    g.matrixWorldNeedsUpdate = true;
  }
}

/* ---------------------- upper body ---------------------- */
function parseUpper(name) {
  const n = cleanName(name).toLowerCase();
  return /clavic/.test(n) ? 'clavicle' : /humer/.test(n) ? 'humerus' : /\bradius\b|\bulna\b/.test(n) ? 'forearm' : null;
}

function buildUpper(gltf, cfg, reg) {
  const root = gltf.scene; applyRot(root, cfg);
  const items = [], box = new THREE.Box3();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const part = parseUpper(m.name); if (!part) return;
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); g.computeBoundingBox(); box.union(g.boundingBox);
    items.push({ name: m.name, part, g, side: sideOf(m.name), sid: matchStructure(m.name, 'upper') });
  });
  if (!items.length) return null;
  const midX = (box.min.x + box.max.x) / 2;
  items.forEach((i) => { if (!i.side) i.side = i.g.boundingBox.getCenter(new V3()).x < midX ? 'r' : 'l'; }); // model faces +Z: its right is at -X
  const groups = {};
  items.forEach((i) => { (groups[i.part + i.side] = groups[i.part + i.side] || []).push(i); });
  const units = Object.values(groups).map((its) => {
    const { axis, len, center } = pca(its.map((i) => i.g));
    const gr = new THREE.Group();
    its.forEach((i) => { i.g.translate(-center.x, -center.y, -center.z); const mesh = new THREE.Mesh(i.g); reg(mesh, 'upper', i.sid, i.name); gr.add(mesh); });
    return { gr, axis, len, center, part: its[0].part, side: its[0].side };
  });
  ['r', 'l'].forEach((s) => {
    const hum = units.find((u) => u.part === 'humerus' && u.side === s), fa = units.find((u) => u.part === 'forearm' && u.side === s), cl = units.find((u) => u.part === 'clavicle' && u.side === s);
    if (hum) { const ref = fa ? fa.center.clone().sub(hum.center) : new V3(0, -1, 0); if (hum.axis.dot(ref) < 0) hum.axis.negate(); }
    if (fa) { const ref = hum ? hum.axis : new V3(0, -1, 0); if (fa.axis.dot(ref) < 0) fa.axis.negate(); }
    if (cl && cl.axis.x * (cl.center.x - midX) < 0) cl.axis.negate();
  });
  const group = new THREE.Group(); group.visible = false; units.forEach((u) => group.add(u.gr));
  return { group, units };
}

function poseUpper(inst, Q, V) {
  const sh = { l: 11, r: 12 }, el = { l: 13, r: 14 }, wr = { l: 15, r: 16 }, mid = Q[11].clone().lerp(Q[12], 0.5);
  inst.units.forEach((u) => {
    const s = u.side; let a, b, ok;
    if (u.part === 'clavicle') { a = mid.clone().lerp(Q[sh[s]], 0.12); b = Q[sh[s]]; ok = V[11] > 0.5 && V[12] > 0.5; }
    else if (u.part === 'humerus') { a = Q[sh[s]]; b = Q[el[s]]; ok = V[sh[s]] > 0.5 && V[el[s]] > 0.5; }
    else { a = Q[el[s]]; b = Q[wr[s]]; ok = V[el[s]] > 0.5 && V[wr[s]] > 0.5; }
    const dir = b.clone().sub(a), sl = dir.length();
    u.gr.visible = ok && sl > 1e-3; if (!u.gr.visible) return;
    dir.divideScalar(sl); u.gr.position.copy(a).add(b).multiplyScalar(0.5);
    u.gr.quaternion.setFromUnitVectors(u.axis, dir); u.gr.scale.setScalar((sl * 1.05) / u.len);
  });
}

/* ======================= UI pieces (defined at module level so inputs keep focus while dragging) ======================= */
function Check({ o, set, k, label, hint }) {
  return (
    <label className="am-chk">
      <input type="checkbox" checked={!!o[k]} onChange={(e) => set(k, e.target.checked)} />
      <span>{label}</span>{hint ? <em>{hint}</em> : null}
    </label>
  );
}
function Slider({ o, set, k, label, min, max, step, unit = '', pct }) {
  const val = o[k];
  return (
    <label className="am-sl">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => set(k, +e.target.value)} />
      <b>{pct ? Math.round(val * 100) + '%' : (Math.round(val * 100) / 100) + unit}</b>
    </label>
  );
}
function InfoCard({ sel }) {
  if (!sel) return <p className="am-muted">Tap a labelled structure on the camera view, or choose one from the list, to read about it.</p>;
  const s = sel.sid ? STRUCTURES[sel.sid] : null;
  if (!s) return (<div><h4>{sel.name}</h4><p className="am-muted">This model part has no study entry in this build. Use the list above for the structures that do.</p></div>);
  const row = (t, v) => (<div className="am-row"><b>{t}</b><p>{v}</p></div>);
  return (
    <div>
      <h4>{s.name}</h4><p className="am-muted">{s.region}</p>
      {row('Location', s.location)}{row('Relations', s.relations)}{row('Function', s.function)}{row('Clinical significance', s.clinical)}{row('Study notes', s.study)}
    </div>
  );
}

const CSS = `
.am{background:#0b1016;color:#e8ecf1;border:1px solid #243040;border-radius:14px;padding:12px;max-width:1280px;margin:0 auto;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.am *{box-sizing:border-box}
.am h2{margin:0 0 2px;font-size:1.3rem}.am h3{margin:0 0 6px;font-size:.78rem;letter-spacing:.08em;color:#9aa4b2;font-weight:600}.am h4{margin:0;font-size:1.05rem}
.am-muted{color:#9aa4b2;font-size:13px;margin:4px 0}
.am-top-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.am-btn{font:inherit;background:#171f2a;color:#e8ecf1;border:1px solid #2a3544;border-radius:10px;padding:10px 12px;min-height:44px;cursor:pointer}
.am-btn.on{background:#8ecbff;color:#04121f;border-color:#8ecbff;font-weight:600}
.am-grid{display:grid;gap:12px;grid-template-columns:1fr}
@media(min-width:960px){.am-grid{grid-template-columns:minmax(0,1fr) 370px}}
.am-stage{position:relative;background:#000;border-radius:10px;overflow:hidden;width:100%}
.am-cv{position:absolute;inset:0;width:100%;height:100%}
.am-topcv{touch-action:manipulation;cursor:pointer}
.am-ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:#9aa4b2}
.am-panel{background:#121922;border:1px solid #243040;border-radius:10px;padding:10px;margin-bottom:10px}
.am-two{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}
.am-chk{display:flex;align-items:center;gap:8px;min-height:40px;font-size:14px}
.am-chk input{width:20px;height:20px;accent-color:#8ecbff}.am-chk em{font-size:11px;color:#e0b050;font-style:normal}
.am-sl{display:grid;grid-template-columns:96px 1fr 52px;gap:8px;align-items:center;font-size:13px;min-height:38px}
.am-sl input{width:100%;accent-color:#8ecbff}.am-sl b{font-weight:500;color:#9aa4b2;text-align:right;font-size:12px}
.am-seg{display:flex;gap:6px;margin:4px 0 8px}.am-seg .am-btn{flex:1;padding:8px}
.am-sel{width:100%;min-height:44px;background:#171f2a;color:#e8ecf1;border:1px solid #2a3544;border-radius:10px;padding:8px;font:inherit}
.am-row{margin-top:8px}.am-row b{font-size:12px;color:#8ecbff;letter-spacing:.04em}.am-row p{margin:2px 0 0;font-size:14px}
.am-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:13px}.am-kv span:nth-child(odd){color:#9aa4b2}
.am-warn{background:#2a2110;border:1px solid #6b5420;color:#f1d28a;border-radius:8px;padding:8px;font-size:13px;margin:8px 0}
.am-foot{font-size:12px;color:#9aa4b2;margin-top:8px}
`;

/* ======================= component ======================= */
export default function AnatomyMirror() {
  const videoRef = useRef(null), vcRef = useRef(null), glRef = useRef(null), lcRef = useRef(null);
  const gRef = useRef({}), opt = useRef(DEFAULTS), selRef = useRef(null);
  const [running, setRunning] = useState(false);
  const [runId, setRunId] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [aspect, setAspect] = useState(16 / 9);
  const [info, setInfo] = useState(null);
  const [o, setO] = useState(DEFAULTS);
  const [sel, setSel] = useState(null);
  const set = (k, v) => setO((p) => ({ ...p, [k]: v }));
  opt.current = o; selRef.current = sel;

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (s) setO((p) => ({ ...p, ...s })); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch {} }, [o]);
  useEffect(() => { syncScene(gRef.current, o, sel && sel.sid); }, [o, sel]);

  useEffect(() => {
    if (!running) return undefined;
    let alive = true, raf, stream, hand, face, pose, renderer, cam, delegate = '';
    const v = videoRef.current, vc = vcRef.current, lc = lcRef.current, gl = glRef.current;
    const vctx = vc.getContext('2d'), lctx = lc.getContext('2d');
    const G = gRef.current; Object.keys(G).forEach((k) => delete G[k]);
    G.mats = []; G.pickables = []; G.labelables = []; G.status = {}; G.hits = [];
    const scene = new THREE.Scene();
    const S = { hands: {}, face: null, pose: null, lastT: -1, lastTs: 0, frame: 0, fps: 0, n: 0, t0: performance.now(), infoT: 0, lostSince: 0 };

    const reg = (mesh, layer, sid, name) => {
      if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
      mesh.material = makeMat(layer, sid); mesh.frustumCulled = false; mesh.renderOrder = ORDER[layer] || 0;
      mesh.userData = { layer, sid, name }; mesh.geometry.computeBoundingBox();
      G.mats.push(mesh.material); G.pickables.push(mesh);
      G.labelables.push({ mesh, layer, sid, text: pretty(name), c: mesh.geometry.boundingBox.getCenter(new V3()) });
    };

    const init3D = (W, H) => {
      if (!renderer) { renderer = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true }); renderer.setClearColor(0x000000, 0); }
      renderer.setPixelRatio(1); renderer.setSize(W, H, false);
      cam = new THREE.OrthographicCamera(W, 0, 0, -H, -5000, 5000); // left > right: mirrors X to match the selfie view
      cam.updateProjectionMatrix(); G.cam = cam;
    };

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      const W = v.videoWidth, H = v.videoHeight; if (!W) return;
      if (vc.width !== W || vc.height !== H) {
        vc.width = lc.width = W; vc.height = lc.height = H; setAspect(W / H);
        if (!G.noGL) { try { init3D(W, H); } catch (e) { G.noGL = true; } }
      }
      const op = opt.current, now = performance.now();

      /* ---- detection (only on new camera frames) ---- */
      if (v.currentTime !== S.lastT) {
        S.lastT = v.currentTime; S.frame++;
        const ts = Math.max(S.lastTs + 1, Math.round(now)); S.lastTs = ts;
        const toRaw = (lm, z) => lm.map((p) => ({ x: p.x * W, y: p.y * H, z: z ? p.z * W : 0 }));
        try {
          const hr = hand.detectForVideo(v, ts), fr = face.detectForVideo(v, ts), used = {};
          hr.landmarks.forEach((lm, i) => {
            const cat = (hr.handednesses && hr.handednesses[i] && hr.handednesses[i][0] && hr.handednesses[i][0].categoryName) || (hr.handedness && hr.handedness[i] && hr.handedness[i][0] && hr.handedness[i][0].categoryName) || 'Right';
            // MediaPipe assumes a mirrored selfie input; we feed the raw camera image, so the label is the opposite of the real hand.
            let side = cat === 'Left' ? 'r' : 'l'; if (op.swapHands) side = side === 'r' ? 'l' : 'r';
            if (used[side]) side = side === 'r' ? 'l' : 'r';
            used[side] = true;
            const pts = toRaw(lm, true), sz = dist(pts[0], pts[9]) || 1;
            S.hands[side] = { pts: smooth(S.hands[side] && S.hands[side].pts, pts, 1 / (sz * 0.3)), seen: now };
          });
          const fl = fr.faceLandmarks && fr.faceLandmarks[0];
          if (fl) { const pts = toRaw(fl, true), fw = dist(pts[234], pts[454]) || 1; S.face = { pts: smooth(S.face && S.face.pts, pts, 1 / (fw * 0.25)), seen: now }; }
          if (pose && (op.upper || !fl) && S.frame % 2 === 0) {
            const pr = pose.detectForVideo(v, ts), lm = pr.landmarks && pr.landmarks[0];
            if (lm) { const pts = toRaw(lm, false), sw = dist(pts[11], pts[12]) || 1; S.pose = { pts: smooth(S.pose && S.pose.pts, pts, 1 / (sw * 0.3)), vis: lm.map((p) => (p.visibility == null ? 0 : p.visibility)), seen: now }; }
          }
        } catch (e) { S.err = String((e && e.message) || e); }
        S.n++; if (now - S.t0 > 1000) { S.fps = S.n; S.n = 0; S.t0 = now; }
      }

      const faceOn = !!(S.face && now - S.face.seen < 300), poseOn = !!(S.pose && now - S.pose.seen < 300);
      const away = poseOn && !faceOn && isAway(S.pose.vis), have3 = !!renderer && !G.noGL;

      /* ---- video ---- */
      vctx.save(); vctx.translate(W, 0); vctx.scale(-1, 1);
      vctx.filter = op.look === 'xray' ? 'brightness(.82) contrast(1.05)' : 'none'; vctx.drawImage(v, 0, 0, W, H); vctx.restore(); vctx.filter = 'none';

      /* ---- 3D update + render ---- */
      let fr = null; if (faceOn) fr = faceFrame(S.face.pts); else if (away) fr = backFrame(S.pose.pts, S.pose.vis);
      if (G.head) { G.head.root.visible = have3 && !!fr; if (fr && have3) poseHead(G.head, fr, op); }
      if (G.hand) ['r', 'l'].forEach((sd) => {
        const inst = G.hand[sd], h = S.hands[sd]; if (!inst) return;
        const on = have3 && op.hands && !!h && now - h.seen < 300; inst.group.visible = on; if (on) poseHand(inst, h.pts.map(sp));
      });
      if (G.upper) { const on = have3 && op.upper && poseOn; G.upper.group.visible = on; if (on) poseUpper(G.upper, S.pose.pts.map(sp), S.pose.vis); }
      if (have3) renderer.render(scene, cam);

      /* ---- overlay: outline, labels, schematic fallback ---- */
      lctx.clearRect(0, 0, W, H); G.hits = [];
      const st = LOOKS[op.look], A0 = op.look === 'solid' ? 1 - op.transp * 0.85 : 1; let schematic = false;
      if (faceOn) {
        if (G.head) { if (op.outline) drawOutline(lctx, mir(S.face.pts, W), W); }
        else { schematic = true; drawFace(lctx, mir(S.face.pts, W), op, st, A0, W); }
      } else if (away && !G.head && (op.skull || op.brain)) { schematic = true; drawBack(lctx, mir(S.pose.pts, W), S.pose.vis, op, st, A0, W); }
      if (!G.hand && op.hands) Object.values(S.hands).forEach((h) => { if (now - h.seen < 300) { schematic = true; drawHand(lctx, mir(h.pts, W), op, st, A0, W); } });

      if (have3 && op.labels) {
        const cap = { skull: 9, brain: 6, eyes: 3, muscles: 6, hand: 7, upper: 5 }, cnt = {}, seen = {}, groups = { head: [], hand: [], upper: [] };
        const proj = (p) => { const q = p.clone().project(cam); return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H }; };
        G.labelables.forEach((lb) => {
          if (!vis(lb.mesh) || (cnt[lb.layer] || 0) >= cap[lb.layer] || seen[lb.text]) return;
          const p = proj(lb.mesh.localToWorld(lb.c.clone())); if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) return;
          seen[lb.text] = 1; cnt[lb.layer] = (cnt[lb.layer] || 0) + 1;
          groups[lb.layer === 'hand' ? 'hand' : lb.layer === 'upper' ? 'upper' : 'head'].push({ t: lb.text, p, sid: lb.sid, c: '#8cf' });
        });
        const fs = Math.max(11, W / 90), avgX = (a) => a.reduce((s, i) => s + i.p.x, 0) / a.length;
        if (groups.head.length) { const hc = fr ? proj(fr.C) : { x: W / 2 }; placeLabels(lctx, groups.head, hc.x, fs, (fr ? fr.w : W * 0.2) * 0.75, G.hits); }
        if (groups.hand.length) placeLabels(lctx, groups.hand, avgX(groups.hand), fs, W * 0.07, G.hits);
        if (groups.upper.length) placeLabels(lctx, groups.upper, W / 2, fs, W * 0.1, G.hits);
      }
      if (op.track) {
        lctx.fillStyle = '#0f0';
        [...(S.face ? S.face.pts : []), ...(S.pose ? S.pose.pts : []), ...Object.values(S.hands).flatMap((h) => h.pts)].forEach((p) => lctx.fillRect(W - p.x - 1, p.y - 1, 3, 3));
      }
      if (schematic) { lctx.fillStyle = '#f1d28a'; lctx.font = `${Math.max(12, W / 70)}px system-ui`; lctx.textAlign = 'left'; lctx.fillText('SCHEMATIC FALLBACK: not anatomically accurate. Add 3D models for real anatomy.', 10, 20); }

      /* ---- info panel (4 Hz) ---- */
      if (now - S.infoT > 250) {
        S.infoT = now;
        let ang = null;
        if (faceOn && fr) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fr.r, fr.u, fr.f)), 'YXZ'); ang = { yaw: -e.y * 57.3, pitch: e.x * 57.3, roll: -e.z * 57.3 }; }
        if (!faceOn && !poseOn && !Object.values(S.hands).some((h) => now - h.seen < 300)) { if (!S.lostSince) S.lostSince = now; } else S.lostSince = 0;
        setInfo({ fps: S.fps, faceOn, away, ang, hands: ['r', 'l'].filter((s) => S.hands[s] && now - S.hands[s].seen < 300), pose: poseOn, models: G.status, noGL: !!G.noGL, delegate, dim: W + '×' + H, lost: S.lostSince && now - S.lostSince > 2500, err: S.err || '' });
      }
    };

    const errMsg = (e) => (e && e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access for this site in your browser settings, then press Start again.'
      : e && e.name === 'NotFoundError' ? 'No camera was found on this device.'
      : e && e.name === 'NotReadableError' ? 'The camera is being used by another app. Close it and try again.'
      : 'Could not start: ' + ((e && e.message) || e));
    // Timeout the wait without leaving a live timer behind. The underlying browser
    // model fetch may finish later, but the camera lifecycle remains under our control.
    const T = (p, ms, what) => {
      let timer;
      return Promise.race([
        Promise.resolve(p),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(what + ' timed out. Check your connection or self-host the files.')), ms); }),
      ]).finally(() => clearTimeout(timer));
    };
    const has = async (u) => { try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch { return false; } };

    (async () => {
      try {
        setStatus('Starting camera…');
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Camera access is unavailable. Open this page over HTTPS in a supported browser.');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
        v.srcObject = stream; await v.play();
        setStatus('Loading tracking engine…');
        const { FilesetResolver, HandLandmarker, FaceLandmarker, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        // Check each file independently: a partial local install must not make
        // the other trackers point at missing local paths. Also verify the WASM.
        const [localWasm, localHand, localFace, localPose] = await Promise.all([
          has('/mediapipe/wasm/vision_wasm_internal.js'),
          has('/mediapipe/models/hand_landmarker.task'),
          has('/mediapipe/models/face_landmarker.task'),
          has('/mediapipe/models/pose_landmarker_lite.task'),
        ]);
        const wasm = localWasm ? '/mediapipe/wasm' : WASM;
        const hm = localHand ? '/mediapipe/models/hand_landmarker.task' : HAND_MODEL;
        const fm = localFace ? '/mediapipe/models/face_landmarker.task' : FACE_MODEL;
        const pm = localPose ? '/mediapipe/models/pose_landmarker_lite.task' : POSE_MODEL;
        const fs = await T(FilesetResolver.forVisionTasks(wasm), 30000, 'Tracking engine');
        const make = async (d) => {
          let h = null, f = null, p = null;
          try {
            setStatus('Loading hand model…');
            h = await T(HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: hm, delegate: d }, runningMode: 'VIDEO', numHands: 2 }), 40000, 'Hand model');
            setStatus('Loading face model…');
            f = await T(FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: fm, delegate: d }, runningMode: 'VIDEO', numFaces: 1 }), 40000, 'Face model');
            try { setStatus('Loading body model…'); p = await T(PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: pm, delegate: d }, runningMode: 'VIDEO', numPoses: 1 }), 40000, 'Body model'); } catch (e) { p = null; }
            return [h, f, p];
          } catch (e) {
            try { h && h.close(); f && f.close(); p && p.close(); } catch {}
            throw e;
          }
        };
        try { [hand, face, pose] = await make('GPU'); delegate = 'GPU'; } catch (e1) { setStatus('Retrying in compatibility mode…'); [hand, face, pose] = await make('CPU'); delegate = 'CPU'; }
        if (!alive) { try { hand && hand.close(); face && face.close(); pose && pose.close(); } catch {} return; }

        setStatus('Loading 3D anatomy models…');
        const [hg, hdg, ug] = await Promise.all([
          T(loadModel('head'), 30000, 'Head anatomy model').catch(() => null),
          T(loadModel('hand'), 30000, 'Hand anatomy model').catch(() => null),
          T(loadModel('upper'), 30000, 'Upper-body anatomy model').catch(() => null),
        ]);
        if (!alive) { try { hand && hand.close(); face && face.close(); pose && pose.close(); } catch {} return; }
        try { if (hg) { G.head = buildHead(hg, MODELS.head, reg); if (G.head) scene.add(G.head.root); } } catch (e) { console.error('head model', e); G.head = null; }
        try { if (hdg) { G.hand = buildHand(hdg, MODELS.hand, reg); if (G.hand) ['r', 'l'].forEach((s) => G.hand[s] && scene.add(G.hand[s].group)); } } catch (e) { console.error('hand model', e); G.hand = null; }
        try { if (ug) { G.upper = buildUpper(ug, MODELS.upper, reg); if (G.upper) scene.add(G.upper.group); } } catch (e) { console.error('upper model', e); G.upper = null; }
        G.status = { head: !!G.head, hand: !!G.hand, upper: !!G.upper };
        G.labelables.sort((a, b) => (b.sid ? 1 : 0) - (a.sid ? 1 : 0));
        syncScene(G, opt.current, selRef.current && selRef.current.sid);
        if (!alive) return;
        setStatus(''); loop();
      } catch (e) { if (alive) { setError(errMsg(e)); setStatus(''); setRunning(false); } }
    })();

    return () => {
      alive = false; cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (v) v.srcObject = null;
      try { hand && hand.close(); face && face.close(); pose && pose.close(); } catch {}
      try { G.mats.forEach((m) => m.dispose()); renderer && renderer.dispose(); } catch {}
      setInfo(null); setStatus('');
    };
  }, [running, runId]);

  const onPick = (e) => {
    const c = lcRef.current, G = gRef.current, r = c.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height, px = nx * c.width, py = ny * c.height;
    const hit = (G.hits || []).find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h);
    if (hit) { setSel({ sid: hit.sid, name: hit.name }); return; }
    if (!G.cam || !G.pickables) return;
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1)), G.cam);
    const hits = rc.intersectObjects(G.pickables.filter(vis), false);
    if (hits.length) { const u = hits[0].object.userData; setSel({ sid: u.sid, name: pretty(u.name) }); }
  };

  const start = () => { setError(''); setRunId((n) => n + 1); setRunning(true); };
  const stop = () => setRunning(false);
  const m = info && info.models;

  return (
    <section className="am">
      <style>{CSS}</style>
      <h2>Anatomy Mirror</h2>
      <p className="am-muted">Educational AR: generic 3D anatomy pinned to your tracked face, hands and shoulders. This is a simulated overlay, not an X-ray, MRI or diagnostic tool. The camera cannot see inside your body. Video is processed on your device and never uploaded.</p>
      <div className="am-top-row">
        <button className="am-btn on" onClick={running ? stop : start}>{running ? 'Stop camera' : 'Start camera'}</button>
        {running && info ? <span className="am-muted">{info.fps} fps · {info.dim} · {info.delegate || '…'}</span> : null}
      </div>
      {error ? <div className="am-warn">{error}</div> : null}

      <div className="am-grid">
        <div>
          <div className="am-stage" style={{ aspectRatio: String(aspect), maxWidth: `${Math.round(78 * aspect)}vh`, margin: '0 auto' }}>
            <canvas ref={vcRef} className="am-cv" />
            <canvas ref={glRef} key={'gl' + runId} className="am-cv" />
            <canvas ref={lcRef} className="am-cv am-topcv" onPointerDown={onPick} />
            <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
            {!running && <div className="am-ph">Press “Start camera”, allow access, and stand back so your head and shoulders are visible. Good, even lighting helps tracking.</div>}
            {running && status && <div className="am-ph">{status}</div>}
          </div>
          {info && info.lost ? <div className="am-warn">No face, hand or body detected. Face the camera, improve the lighting and step back.</div> : null}
          {m && !m.head && !m.hand ? <div className="am-warn">No 3D anatomy models found in /models/anatomy/. Showing a clearly labelled schematic only. Add licensed models (see install notes) for real anatomy.</div> : null}
          {info && info.noGL ? <div className="am-warn">WebGL is unavailable on this device, so 3D models cannot be drawn.</div> : null}
        </div>

        <aside>
          <div className="am-panel">
            <h3>STRUCTURE INFORMATION</h3>
            <select className="am-sel" value={(sel && sel.sid) || ''} onChange={(e) => { const id = e.target.value; setSel(id ? { sid: id, name: STRUCTURES[id].name } : null); }}>
              <option value="">Choose a structure…</option>
              {GROUPS.map((g) => (<optgroup key={g.region} label={g.region}>{g.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>))}
            </select>
            <InfoCard sel={sel} />
          </div>

          <div className="am-panel">
            <h3>LAYERS</h3>
            <div className="am-two">
              <Check o={o} set={set} k="skull" label="Skull" hint={m && !m.head ? 'schematic' : ''} />
              <Check o={o} set={set} k="brain" label="Brain" hint={m && !m.head ? 'schematic' : ''} />
              <Check o={o} set={set} k="eyes" label="Eyes" hint={m && !m.head ? 'schematic' : ''} />
              <Check o={o} set={set} k="muscles" label="Facial muscles" hint={m && !m.head ? 'needs model' : ''} />
              <Check o={o} set={set} k="outline" label="Head outline" />
              <Check o={o} set={set} k="hands" label="Hand bones" hint={m && !m.hand ? 'schematic' : ''} />
              <Check o={o} set={set} k="upper" label="Upper body" hint={m && !m.upper ? 'needs model' : ''} />
              <Check o={o} set={set} k="labels" label="Show labels" />
            </div>
          </div>

          <div className="am-panel">
            <h3>LOOK (SIMULATED)</h3>
            <div className="am-seg">
              <button className={'am-btn' + (o.look === 'xray' ? ' on' : '')} onClick={() => set('look', 'xray')}>X-ray style</button>
              <button className={'am-btn' + (o.look === 'solid' ? ' on' : '')} onClick={() => set('look', 'solid')}>Solid</button>
            </div>
            <Slider o={o} set={set} k="bright" label="Brightness" min={0.4} max={1.8} step={0.05} />
            <Slider o={o} set={set} k="transp" label="Transparency" min={0} max={0.9} step={0.05} pct />
            <Slider o={o} set={set} k="feather" label="Edge feather" min={0} max={0.5} step={0.01} pct />
          </div>

          <div className="am-panel">
            <h3>FIT TO MY HEAD</h3>
            <Slider o={o} set={set} k="size" label="Overall size" min={0.6} max={1.6} step={0.01} pct />
            <Slider o={o} set={set} k="w" label="Width" min={0.6} max={1.5} step={0.01} pct />
            <Slider o={o} set={set} k="h" label="Height" min={0.6} max={1.5} step={0.01} pct />
            <Slider o={o} set={set} k="d" label="Depth" min={0.6} max={1.5} step={0.01} pct />
            <Slider o={o} set={set} k="ox" label="Left / right" min={-5} max={5} step={0.1} unit=" cm" />
            <Slider o={o} set={set} k="oy" label="Up / down" min={-5} max={5} step={0.1} unit=" cm" />
            <Slider o={o} set={set} k="oz" label="Forward / back" min={-5} max={5} step={0.1} unit=" cm" />
            <button className="am-btn" style={{ width: '100%' }} onClick={() => setO((p) => ({ ...p, size: 1, w: 1, h: 1, d: 1, ox: 0, oy: 0, oz: 0 }))}>Reset fit</button>
            <p className="am-muted">Tip: use Solid, set Transparency to about 50%, then line the skull up with your face. Centimetre values are approximate (scaled from your ear-to-ear width).</p>
          </div>

          <div className="am-panel">
            <h3>TRACKING</h3>
            <Check o={o} set={set} k="track" label="Show tracking points" />
            <Check o={o} set={set} k="swapHands" label="Swap left/right hands" />
            <div className="am-kv">
              <span>Face</span><span>{info ? (info.faceOn ? 'tracked' : info.away ? 'facing away (body pose)' : 'not detected') : '–'}</span>
              <span>Head angle</span><span>{info && info.ang ? `yaw ${info.ang.yaw.toFixed(0)}°  pitch ${info.ang.pitch.toFixed(0)}°  roll ${info.ang.roll.toFixed(0)}°` : '–'}</span>
              <span>Hands</span><span>{info ? (info.hands.length ? info.hands.map((s) => (s === 'r' ? 'right' : 'left')).join(' + ') : 'none') : '–'}</span>
              <span>Body pose</span><span>{info ? (info.pose ? 'tracked' : 'not detected') : '–'}</span>
              <span>3D models</span><span>{m ? `head ${m.head ? '✓' : '✗'}  hand ${m.hand ? '✓' : '✗'}  upper ${m.upper ? '✓' : '✗'}` : '–'}</span>
              {info && info.err ? (<><span>Last error</span><span>{info.err}</span></>) : null}
            </div>
          </div>
        </aside>
      </div>
      <p className="am-foot">Anatomy is a generic adult model scaled to your landmarks; it shows where structures typically sit, not where yours are. Do not use for diagnosis. Model credits: see /models/anatomy/ATTRIBUTION.txt.</p>
    </section>
  );
}