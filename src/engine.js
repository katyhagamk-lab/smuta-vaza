/* 3D-движок: сцена, свет, камера, люди, кони, крепости, частицы. Сцены слайдов — в scenes.js */
(function () {
'use strict';
const T = THREE, PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a);
if (T.ColorManagement) T.ColorManagement.legacyMode = false;
const E = window.E = {};

const canvas = document.getElementById('stage');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(38, 1, 0.1, 3000);
E.scene = scene; E.camera = camera; E.renderer = renderer;

const hemi = new T.HemisphereLight(0xfff4e0, 0x3a3326, 0.7); scene.add(hemi);
const sun = new T.DirectionalLight(0xffefd2, 1.6);
sun.position.set(-30, 50, 25); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 200;
sun.shadow.bias = -0.0008;
scene.add(sun); scene.add(sun.target);
const flash = new T.PointLight(0xffaa55, 0, 40, 2); scene.add(flash);
const sunDir = new T.Vector3(-30, 50, 25).normalize();
E.hemi = hemi; E.sun = sun;

const dyn = new T.Group(); scene.add(dyn); E.dyn = dyn;

/* ---------- материалы и общие геометрии ---------- */
const mc = {};
const M = E.M = (c, o) => {
  const k = c + JSON.stringify(o || {});
  if (!mc[k]) mc[k] = new T.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.78, metalness: 0 }, o || {}));
  return mc[k];
};
const GOLD = E.GOLD = () => M('#d6a93c', { metalness: 0.75, roughness: 0.32 });
const STEEL = () => M('#b8bec6', { metalness: 0.8, roughness: 0.3 });
const SKIN = '#e5bd96';
const sh = g => { g.userData.shared = true; return g; };
const G = {
  leg: sh(new T.BoxGeometry(0.2, 0.9, 0.22).translate(0, -0.45, 0)),
  arm: sh(new T.BoxGeometry(0.15, 0.72, 0.15).translate(0, -0.36, 0)),
  hand: sh(new T.IcosahedronGeometry(0.09, 0).translate(0, -0.74, 0)),
  torso: sh(new T.CylinderGeometry(0.29, 0.33, 0.82, 7)),
  robe: sh(new T.CylinderGeometry(0.27, 0.56, 1.5, 8)),
  belt: sh(new T.CylinderGeometry(0.335, 0.335, 0.1, 8)),
  head: sh(new T.IcosahedronGeometry(0.22, 1)),
  beard: sh(new T.ConeGeometry(0.16, 0.34, 6).rotateX(PI)),
  helm: sh(new T.SphereGeometry(0.25, 8, 6, 0, PI * 2, 0, PI / 2)),
  spike: sh(new T.ConeGeometry(0.05, 0.25, 5)),
  fur: sh(new T.CylinderGeometry(0.2, 0.25, 0.55, 8)),
  cap: sh(new T.CylinderGeometry(0.2, 0.24, 0.22, 8)),
  crownB: sh(new T.CylinderGeometry(0.21, 0.19, 0.15, 10, 1, true)),
  crownP: sh(new T.ConeGeometry(0.04, 0.12, 4)),
  sabre: sh(new T.BoxGeometry(0.04, 0.85, 0.09).translate(0, -0.42, 0)),
  pole: sh(new T.CylinderGeometry(0.03, 0.03, 1, 5)),
  tip: sh(new T.ConeGeometry(0.06, 0.25, 5)),
  musket: sh(new T.BoxGeometry(0.07, 0.07, 1.4)),
  hbody: sh(new T.BoxGeometry(0.55, 0.6, 1.5)),
  hneck: sh(new T.BoxGeometry(0.28, 0.75, 0.34)),
  hhead: sh(new T.BoxGeometry(0.24, 0.3, 0.62)),
  hleg: sh(new T.BoxGeometry(0.13, 0.86, 0.14).translate(0, -0.43, 0)),
  htail: sh(new T.BoxGeometry(0.1, 0.65, 0.12).translate(0, -0.32, 0)),
  feather: sh(new T.BoxGeometry(0.05, 0.22, 0.03)),
  box: sh(new T.BoxGeometry(1, 1, 1)),
  cyl: sh(new T.CylinderGeometry(0.5, 0.5, 1, 10)),
  cone4: sh(new T.ConeGeometry(0.72, 1, 4).rotateY(PI / 4)),
  cone8: sh(new T.ConeGeometry(0.5, 1, 8)),
  sphere: sh(new T.SphereGeometry(0.5, 12, 8)),
  onion: sh(new T.SphereGeometry(0.5, 10, 8)),
  ball: sh(new T.SphereGeometry(0.18, 8, 6))
};
E.G = G;

const mesh = E.mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = true; return m;
};
const box = E.box = (w, h, d, c, x = 0, y = 0, z = 0, o) => { const m = mesh(G.box, typeof c === 'string' ? M(c, o) : c, x, y, z); m.scale.set(w, h, d); return m; };
const cyl = E.cyl = (r, h, c, x = 0, y = 0, z = 0) => { const m = mesh(G.cyl, typeof c === 'string' ? M(c) : c, x, y, z); m.scale.set(r * 2, h, r * 2); return m; };

/* ---------- флаг из canvas ---------- */
const flagTex = {};
function flagTexture(kind) {
  if (flagTex[kind]) return flagTex[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x = c.getContext('2d');
  if (kind === 'pl') { x.fillStyle = '#c0202b'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#f4efe4'; x.beginPath(); x.moveTo(64, 14); x.lineTo(80, 34); x.lineTo(72, 66); x.lineTo(56, 66); x.lineTo(48, 34); x.closePath(); x.fill(); x.fillStyle = '#e2b33a'; x.fillRect(58, 8, 12, 8); }
  else if (kind === 'ru') { x.fillStyle = '#9b1b1b'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#e8c15a'; x.beginPath(); x.arc(64, 40, 22, 0, PI * 2); x.fill(); x.fillStyle = '#7a4a22'; x.beginPath(); x.arc(64, 40, 15, 0, PI * 2); x.fill(); x.fillStyle = '#e8c15a'; x.fillRect(61, 28, 6, 24); x.fillRect(54, 34, 20, 5); }
  else if (kind === 'sw') { x.fillStyle = '#25508f'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#f0c419'; x.fillRect(38, 0, 16, 80); x.fillRect(0, 32, 128, 16); }
  else if (kind === 'white') { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 128, 80); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; flagTex[kind] = t; return t;
}
E.flag = function (kind, h = 3.2, w = 1.1) {
  const g = new T.Group();
  const p = mesh(G.pole, M('#5b4027'), 0, h / 2, 0); p.scale.y = h; g.add(p);
  const geo = new T.PlaneGeometry(w, w * 0.62, 8, 1);
  const f = new T.Mesh(geo, new T.MeshStandardMaterial({ map: flagTexture(kind), side: T.DoubleSide, roughness: 0.9 }));
  f.position.set(w / 2, h - w * 0.36, 0); f.castShadow = true; g.add(f);
  g.userData.cloth = f; g.userData.kind = kind;
  return g;
};
E.setFlag = (fl, kind) => { fl.userData.cloth.material.map = flagTexture(kind); fl.userData.cloth.material.needsUpdate = true; };
function waveFlag(fl, t) {
  const f = fl.userData.cloth; if (!f) return; const pos = f.geometry.attributes.position;
  if (!f.userData.base) f.userData.base = Float32Array.from(pos.array);
  const b = f.userData.base;
  for (let i = 0; i < pos.count; i++) { const x = b[i * 3]; pos.array[i * 3 + 2] = Math.sin(t * 5 + x * 4) * 0.12 * (x + 0.6); }
  pos.needsUpdate = true;
}
E.waveFlag = waveFlag;

/* ---------- человек ---------- */
E.person = function (o = {}) {
  const g = new T.Group(); g.rotation.order = 'YXZ';
  const u = { phase: rnd(0, 6.28), alive: true };
  const body = o.body || '#8e1f1f';
  for (const s of [-1, 1]) {
    const p = new T.Group(); p.position.set(0.14 * s, 0.92, 0);
    p.add(mesh(G.leg, M(o.boots || '#2b1d14'))); g.add(p); u[s < 0 ? 'legL' : 'legR'] = p;
  }
  if (o.robe) { g.add(mesh(G.robe, M(body), 0, 0.98, 0)); }
  else { g.add(mesh(G.torso, M(body), 0, 1.3, 0)); g.add(mesh(G.belt, M(o.trim || '#d4a537'), 0, 1.0, 0)); }
  if (o.cape) { const c = box(0.7, 1.1, 0.06, o.cape, 0, 1.15, -0.3); c.rotation.x = 0.12; g.add(c); }
  const head = mesh(G.head, M(SKIN), 0, 1.92, 0); g.add(head); u.head = head;
  if (o.beard) g.add(mesh(G.beard, M(o.beard), 0, 1.72, 0.12));
  for (const s of [-1, 1]) {
    const p = new T.Group(); p.position.set(0.39 * s, 1.62, 0);
    p.add(mesh(G.arm, M(o.sleeve || body))); p.add(mesh(G.hand, M(SKIN))); g.add(p);
    u[s < 0 ? 'armL' : 'armR'] = p;
  }
  const hy = 2.04;
  switch (o.hat) {
    case 'helmet': g.add(mesh(G.helm, STEEL(), 0, hy, 0)); g.add(mesh(G.spike, STEEL(), 0, hy + 0.32, 0)); break;
    case 'crown': { const b = mesh(G.crownB, GOLD(), 0, hy + 0.04, 0); g.add(b); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.add(mesh(G.crownP, GOLD(), Math.cos(a) * 0.19, hy + 0.17, Math.sin(a) * 0.19)); } break; }
    case 'boyar': g.add(mesh(G.fur, M(o.hatColor || '#4a3021'), 0, hy + 0.2, 0)); break;
    case 'cap': g.add(mesh(G.cap, M(o.hatColor || '#a3262a'), 0, hy + 0.04, 0)); g.add(mesh(G.belt, M('#5a3b26'), 0, hy - 0.04, 0)); break;
    case 'klobuk': { const k = mesh(G.helm, M('#f2efe6'), 0, hy, 0); k.scale.set(1.15, 1.5, 1.15); g.add(k); break; }
  }
  const hand = new T.Group(); hand.position.y = -0.74; u.armR.add(hand);
  switch (o.weapon) {
    case 'sabre': { const s = mesh(G.sabre, STEEL()); s.rotation.x = PI * 0.62; hand.add(s); break; }
    case 'pike': { const p = mesh(G.pole, M('#6b4a2c'), 0, 0, 0); p.scale.y = 4.2; p.rotation.x = PI / 2; p.position.z = 0.9; hand.add(p); const tp = mesh(G.tip, STEEL(), 0, 0, 3.0); tp.rotation.x = PI / 2; hand.add(tp); u.pike = true; break; }
    case 'lance': { const p = mesh(G.pole, M('#f1e9da'), 0, 0, 0); p.scale.y = 5; p.rotation.x = PI / 2; p.position.z = 1.4; hand.add(p); const f = box(0.02, 0.28, 0.6, '#c0202b', 0, 0.18, 3.4); hand.add(f); u.lance = true; break; }
    case 'musket': { const m = mesh(G.musket, M('#3b2a1c')); m.position.set(0, 0, 0.45); hand.add(m); u.musket = hand; break; }
    case 'axe': { const p = mesh(G.pole, M('#6b4a2c')); p.scale.y = 1.1; p.rotation.x = PI * 0.62; hand.add(p); const b = box(0.04, 0.26, 0.3, STEEL(), 0, -0.25, 0.45); hand.add(b); break; }
    case 'cross': { const p = mesh(G.pole, GOLD()); p.scale.y = 1.2; p.position.y = 0.3; hand.add(p); hand.add(box(0.5, 0.06, 0.06, GOLD(), 0, 0.7, 0)); break; }
    case 'ladder': u.ladder = true; break;
  }
  if (o.wings) {
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.set(0.18 * s, 1.5, -0.32);
      const arc = new T.Mesh(new T.TorusGeometry(0.75, 0.035, 4, 12, PI * 0.75), M('#6b4a2c'));
      arc.rotation.y = PI / 2; arc.rotation.z = -PI * 0.15; w.add(arc);
      for (let i = 0; i < 9; i++) { const a = -PI * 0.15 + i / 8 * PI * 0.72; const f = mesh(G.feather, M('#f6f3ea'), 0, Math.sin(a) * 0.82, -Math.cos(a) * 0.82 + 0.75); f.rotation.x = -a; w.add(f); }
      w.rotation.z = 0.12 * s; g.add(w);
    }
  }
  if (o.leopard) g.add(box(0.7, 0.9, 0.05, '#c8963d', 0, 1.25, -0.33));
  g.userData = u;
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
};

E.walk = function (p, t, sp = 9, amp = 0.6) {
  const u = p.userData, a = Math.sin(t * sp + u.phase) * amp;
  u.legL.rotation.x = a; u.legR.rotation.x = -a; u.armL.rotation.x = -a * 0.7;
  if (!u.pike && !u.lance && !u.musket) u.armR.rotation.x = a * 0.7;
};
E.idle = function (p, t) {
  const u = p.userData; u.legL.rotation.x = u.legR.rotation.x = 0;
  u.armL.rotation.x = Math.sin(t * 1.3 + u.phase) * 0.05; if (!u.pike && !u.lance) u.armR.rotation.x = -0.1;
  if (u.pike || u.lance) u.armR.rotation.x = -0.4;
};
E.fight = function (p, t, sp = 9) {
  const u = p.userData;
  if (u.pike) { u.armR.rotation.x = -1.4 + Math.sin(t * sp * 0.6 + u.phase) * 0.35; }
  else u.armR.rotation.x = -1.7 + Math.sin(t * sp + u.phase) * 1.15;
  u.armL.rotation.x = -0.6 + Math.sin(t * sp * 0.5 + u.phase) * 0.3;
  u.legL.rotation.x = 0.35; u.legR.rotation.x = -0.25;
  p.rotation.z = Math.sin(t * sp * 0.5 + u.phase) * 0.06;
};
E.fall = function (p, k) { k = Math.min(1, Math.max(0, k)); const e = 1 - Math.pow(1 - k, 3); p.rotation.x = -e * 1.45; p.position.y = (p.userData.baseY || 0) + e * 0.12; };
E.cheer = function (p, t) { const u = p.userData; u.armR.rotation.x = -2.8 + Math.sin(t * 6 + u.phase) * 0.3; u.armL.rotation.x = -2.6; u.legL.rotation.x = u.legR.rotation.x = 0; p.position.y = (p.userData.baseY || 0) + Math.abs(Math.sin(t * 6 + u.phase)) * 0.15; };
E.bow = function (p, t, k = 1) { const s = (Math.sin(t * 1.6 + p.userData.phase) * 0.5 + 0.5) * k; p.rotation.x = s * 0.7; p.userData.armL.rotation.x = p.userData.armR.rotation.x = -s * 0.6; };
E.face = (p, dx, dz) => { p.rotation.y = Math.atan2(dx, dz); };

/* ---------- конь и всадник ---------- */
E.horse = function (c = '#5a3a22') {
  const g = new T.Group(); g.rotation.order = 'YXZ'; const u = { phase: rnd(0, 6.28), legs: [] };
  g.add(mesh(G.hbody, M(c), 0, 1.18, 0));
  const n = mesh(G.hneck, M(c), 0, 1.6, 0.72); n.rotation.x = 0.55; g.add(n);
  g.add(mesh(G.hhead, M(c), 0, 1.92, 1.02));
  g.add(box(0.06, 0.5, 0.5, '#1c140d', 0, 1.75, 0.6));
  const tl = mesh(G.htail, M('#1c140d'), 0, 1.38, -0.75); tl.rotation.x = 0.45; g.add(tl);
  for (const [x, z] of [[-0.17, 0.58], [0.17, 0.58], [-0.17, -0.58], [0.17, -0.58]]) {
    const p = new T.Group(); p.position.set(x, 0.88, z); p.add(mesh(G.hleg, M(c))); g.add(p); u.legs.push(p);
  }
  g.add(box(0.6, 0.06, 0.7, '#7a1d1d', 0, 1.5, -0.05));
  g.userData = u; return g;
};
E.rider = function (po, hc) {
  const h = E.horse(hc); const p = E.person(po);
  p.position.set(0, 0.6, -0.1); p.userData.legL.rotation.set(-0.5, 0, 0.45); p.userData.legR.rotation.set(-0.5, 0, -0.45);
  h.add(p); h.userData.man = p; return h;
};
E.gallop = function (h, t, sp = 11, amp = 0.75) {
  const u = h.userData;
  u.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * sp + u.phase + (i < 2 ? 0 : PI * 0.7) + (i % 2) * 0.4) * amp; });
  h.children[0].position.y = 1.18 + Math.abs(Math.sin(t * sp + u.phase)) * 0.08;
  if (u.man) u.man.position.y = 0.6 + Math.abs(Math.sin(t * sp + u.phase)) * 0.12;
};
E.stand = function (h) { h.userData.legs.forEach(l => l.rotation.x = 0); };

/* ---------- постройки ---------- */
E.merlons = function (len, y, d, c, step = 0.9, w = 0.45) {
  const g = new T.Group(); const n = Math.floor(len / step);
  for (let i = 0; i < n; i++) { const m = box(w, 0.45, d, c, -len / 2 + step / 2 + i * step, y, 0); m.castShadow = false; g.add(m); }
  return g;
};
E.wallSeg = function (len, h, th, c, merlonC) {
  const g = new T.Group();
  g.add(box(len, h, th, c, 0, h / 2, 0));
  g.add(E.merlons(len, h + 0.22, th * 0.5, merlonC || c, 1, 0.5));
  return g;
};
E.tower = function (o = {}) {
  const g = new T.Group(); const w = o.w || 2.4, h = o.h || 6, c = o.c || '#a5432e';
  if (o.round) { g.add(cyl(w / 2, h, c, 0, h / 2, 0)); }
  else g.add(box(w, h, w, c, 0, h / 2, 0));
  const r = mesh(o.round ? G.cone8 : G.cone4, M(o.roof || '#2f4f3a'), 0, h + (o.roofH || w * 1.1) / 2, 0);
  r.scale.set(o.round ? w * 1.15 : w * 0.98, o.roofH || w * 1.1, o.round ? w * 1.15 : w * 0.98); g.add(r);
  if (o.tent) { const t2 = box(w * 0.7, w * 0.8, w * 0.7, c, 0, h + w * 0.4, 0); g.add(t2); r.position.y = h + w * 0.8 + (o.roofH || w * 1.6) / 2; r.scale.y = o.roofH || w * 1.6; r.scale.x = r.scale.z = w * 0.7; }
  if (o.star) { const s = mesh(G.sphere, M('#d23a2a', { emissive: '#7a1010' }), 0, r.position.y + r.scale.y / 2 + 0.3, 0); s.scale.setScalar(0.5); g.add(s); }
  return g;
};
E.church = function (o = {}) {
  const g = new T.Group(); const w = o.w || 4, h = o.h || 4;
  g.add(box(w, h, w * 1.1, o.c || '#efe9dc', 0, h / 2, 0));
  const pos = o.five ? [[0, 0, 1.25], [-1, -1, 0.8], [1, -1, 0.8], [-1, 1, 0.8], [1, 1, 0.8]] : [[0, 0, 1.2]];
  pos.forEach(([dx, dz, s]) => {
    const dr = cyl(0.42 * s, 1.1 * s, o.c || '#efe9dc', dx * w * 0.3, h + 0.55 * s, dz * w * 0.3); g.add(dr);
    const on = mesh(G.onion, o.gold === false ? M('#3d6b4f') : GOLD(), dx * w * 0.3, h + 1.1 * s + 0.4 * s, dz * w * 0.3); on.scale.set(1.05 * s, 1.15 * s, 1.05 * s); g.add(on);
    const tp = mesh(G.spike, GOLD(), dx * w * 0.3, h + 1.1 * s + 1.05 * s, dz * w * 0.3); tp.scale.setScalar(1.5 * s); g.add(tp);
  });
  return g;
};
E.hut = function (c = '#8a6440', roof = '#5b3d22', s = 1) {
  const g = new T.Group();
  g.add(box(2.4, 1.6, 2, c, 0, 0.8, 0));
  const r = mesh(G.cone4, M(roof), 0, 2.2, 0); r.scale.set(2.7, 1.3, 2.3); g.add(r);
  g.scale.setScalar(s); return g;
};
E.house = function (c, s = 1) {
  const g = new T.Group(); const h = 4 + Math.random() * 1.5;
  g.add(box(2.6, h, 3, c, 0, h / 2, 0));
  const r = mesh(G.cone4, M('#7b3a26'), 0, h + 0.9, 0); r.scale.set(2.6, 1.8, 3.0); g.add(r);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.add(box(0.45, 0.6, 0.05, '#2a2530', -0.6 + i * 1.2, 1.6 + j * 1.4, 1.52));
  g.scale.setScalar(s); return g;
};
E.tree = function (s = 1) {
  const g = new T.Group();
  g.add(cyl(0.15, 1, '#5b3d22', 0, 0.5, 0));
  for (let i = 0; i < 3; i++) { const c = mesh(G.cone8, M(i % 2 ? '#2f5232' : '#36603a'), 0, 1.3 + i * 0.8, 0); c.scale.set(2.2 - i * 0.5, 1.6, 2.2 - i * 0.5); g.add(c); }
  g.scale.setScalar(s); return g;
};
E.tent = function (c = '#efe6d2', s = 1) {
  const g = new T.Group(); const t = mesh(G.cone8, M(c), 0, 1.1, 0); t.scale.set(2.6, 2.2, 2.6); g.add(t);
  g.add(box(0.06, 0.6, 0.06, '#5b4027', 0, 2.5, 0)); g.scale.setScalar(s); return g;
};
E.cannon = function () {
  const g = new T.Group();
  g.add(box(0.9, 0.35, 1.5, '#5b3d22', 0, 0.45, 0));
  const w1 = cyl(0.38, 0.12, '#3b2a1c', -0.5, 0.4, 0.3); w1.rotation.z = PI / 2; g.add(w1);
  const w2 = cyl(0.38, 0.12, '#3b2a1c', 0.5, 0.4, 0.3); w2.rotation.z = PI / 2; g.add(w2);
  const b = mesh(G.cyl, M('#3a3f45', { metalness: 0.7, roughness: 0.4 }), 0, 0.85, 0.5); b.scale.set(0.42, 1.9, 0.42); b.rotation.x = PI / 2 - 0.25; g.add(b);
  g.userData.muzzle = new T.Vector3(0, 1.1, 1.4); return g;
};

/* ---------- частицы: дым, огонь, вспышки, ядра ---------- */
const spriteTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
})();
const parts = [];
E.puff = function (pos, o = {}) {
  const m = new T.SpriteMaterial({ map: spriteTex, color: o.color || 0xcfcac0, transparent: true, opacity: o.op || 0.8, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
  const s = new T.Sprite(m); s.position.copy(pos); const sz = o.size || 1; s.scale.setScalar(sz);
  dyn.add(s);
  parts.push({ s, life: 0, max: o.life || 2, grow: o.grow || 1.6, sz, vel: o.vel || new T.Vector3(rnd(-0.3, 0.3), o.rise || 0.8, rnd(-0.3, 0.3)), op: o.op || 0.8 });
};
E.burst = function (pos, n = 8, big = 1) {
  for (let i = 0; i < n; i++) E.puff(pos.clone().add(new T.Vector3(rnd(-0.5, 0.5), rnd(0, 0.6), rnd(-0.5, 0.5)).multiplyScalar(big)), { color: i < n / 2 ? 0xffb347 : 0x8a8480, add: i < n / 2, size: rnd(1, 2.2) * big, life: rnd(0.6, 1.8), vel: new T.Vector3(rnd(-2, 2), rnd(1, 3), rnd(-2, 2)).multiplyScalar(big * 0.7), op: 0.95 });
  flash.position.copy(pos).add(new T.Vector3(0, 1, 0)); flash.intensity = 6 * big;
};
const balls = [];
E.shoot = function (from, to, dur = 1.3, h = 6, onHit) {
  const b = mesh(G.ball, M('#222'), from.x, from.y, from.z); dyn.add(b);
  balls.push({ b, from: from.clone(), to: to.clone(), t: 0, dur, h, onHit });
  E.puff(from, { size: 1.6, life: 1.6, rise: 0.4 }); E.puff(from, { color: 0xffc066, add: true, size: 1.2, life: 0.25 });
};
E.fire = function (pos, s = 1) {
  const g = new T.Group(); g.position.copy(pos); g.userData.fire = s; g.userData.acc = 0; dyn.add(g); return g;
};
function stepParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life += dt; const k = p.life / p.max;
    if (k >= 1 || !p.s.parent) { if (p.s.parent) p.s.parent.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
    p.s.position.addScaledVector(p.vel, dt); p.vel.multiplyScalar(0.97);
    p.s.scale.setScalar(p.sz * (1 + k * p.grow)); p.s.material.opacity = p.op * (1 - k);
  }
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i]; b.t += dt; const k = Math.min(1, b.t / b.dur);
    if (!b.b.parent) { balls.splice(i, 1); continue; }
    b.b.position.lerpVectors(b.from, b.to, k); b.b.position.y += Math.sin(k * PI) * b.h;
    if (k >= 1) { dyn.remove(b.b); balls.splice(i, 1); E.burst(b.to, 8, 1); if (b.onHit) b.onHit(); }
  }
  dyn.children.forEach(c => {
    if (c.userData.fire) {
      c.userData.acc += dt;
      if (c.userData.acc > 0.08) { c.userData.acc = 0; const s = c.userData.fire;
        E.puff(c.position.clone().add(new T.Vector3(rnd(-0.6, 0.6) * s, 0, rnd(-0.6, 0.6) * s)), { color: Math.random() < 0.5 ? 0xff8a2a : 0xffcf5a, add: true, size: rnd(0.8, 1.5) * s, life: rnd(0.4, 0.9), rise: 2.2 * s, op: 0.9 });
        if (Math.random() < 0.35) E.puff(c.position.clone().add(new T.Vector3(0, 2 * s, 0)), { color: 0x3a3532, size: 1.8 * s, life: 3, rise: 2.5 * s, op: 0.55, grow: 2.5 });
      }
    }
  });
  flash.intensity *= Math.pow(0.02, dt);
}

/* ---------- надписи-спрайты ---------- */
E.label = function (text, o = {}) {
  const c = document.createElement('canvas'); const fs = 64; const x = c.getContext('2d');
  x.font = `${o.bold ? '700' : '600'} ${fs}px "PT Serif", Georgia, serif`;
  const w = Math.ceil(x.measureText(text).width) + 48; c.width = w; c.height = fs + 36;
  x.font = `${o.bold ? '700' : '600'} ${fs}px "PT Serif", Georgia, serif`;
  if (o.bg !== false) { x.fillStyle = o.bg || 'rgba(20,14,8,.78)'; const r = 18; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, c.height, r) : x.rect(0, 0, w, c.height); x.fill(); }
  x.fillStyle = o.color || '#f6ead0'; x.textBaseline = 'middle'; x.fillText(text, 24, c.height / 2 + 2);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: o.depth !== false, transparent: true }));
  const h = o.h || 1.4; s.scale.set(h * w / c.height, h, 1); s.center.set(0.5, 0); s.renderOrder = 10;
  return s;
};

/* ---------- корона, шапка Мономаха, монета, свиток ---------- */
E.crown = function (s = 1, jewel = '#b3202a') {
  const g = new T.Group();
  const b = new T.Mesh(new T.CylinderGeometry(1, 0.92, 0.6, 16, 1, true), Object.assign(GOLD().clone(), { side: T.DoubleSide })); b.position.y = 0.3; g.add(b);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; const p = mesh(G.cone4, GOLD(), Math.cos(a) * 0.95, 0.85, Math.sin(a) * 0.95); p.scale.set(0.35, 0.55, 0.35); g.add(p); const j = mesh(G.sphere, M(jewel, { metalness: 0.3, roughness: 0.2, emissive: jewel, emissiveIntensity: 0.25 }), Math.cos(a) * 0.98, 0.3, Math.sin(a) * 0.98); j.scale.setScalar(0.2); g.add(j); }
  for (let i = 0; i < 2; i++) { const a = new T.Mesh(new T.TorusGeometry(0.95, 0.06, 6, 20, PI), GOLD()); a.position.y = 0.55; a.rotation.y = i * PI / 2; a.scale.y = 0.9; g.add(a); }
  const orb = mesh(G.sphere, GOLD(), 0, 1.45, 0); orb.scale.setScalar(0.28); g.add(orb);
  g.add(box(0.08, 0.4, 0.08, GOLD(), 0, 1.7, 0)); g.add(box(0.26, 0.08, 0.08, GOLD(), 0, 1.75, 0));
  g.scale.setScalar(s); return g;
};
E.monomakh = function (s = 1) {
  const g = new T.Group();
  const d = new T.Mesh(new T.SphereGeometry(1, 12, 8, 0, PI * 2, 0, PI / 2), GOLD()); d.position.y = 0.35; d.scale.y = 1.05; g.add(d);
  const w = new T.Mesh(new T.SphereGeometry(1.01, 8, 5, 0, PI * 2, 0, PI / 2), new T.MeshBasicMaterial({ color: 0x8a5a14, wireframe: true })); w.position.y = 0.35; w.scale.y = 1.05; g.add(w);
  const f = new T.Mesh(new T.TorusGeometry(1.02, 0.3, 8, 20), M('#4a2f1e', { roughness: 1 })); f.rotation.x = PI / 2; f.position.y = 0.35; g.add(f);
  const colors = ['#c0202b', '#1f6b3d', '#c0202b', '#2f5aa8', '#1f6b3d', '#c0202b'];
  colors.forEach((c, i) => { const a = i / 6 * PI * 2; const j = mesh(G.sphere, M(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.2 }), Math.cos(a) * 0.75, 0.95, Math.sin(a) * 0.75); j.scale.setScalar(0.22); g.add(j); });
  const orb = mesh(G.sphere, GOLD(), 0, 1.5, 0); orb.scale.setScalar(0.32); g.add(orb);
  g.add(box(0.08, 0.6, 0.08, GOLD(), 0, 1.95, 0)); g.add(box(0.38, 0.08, 0.08, GOLD(), 0, 2.05, 0));
  g.scale.setScalar(s); return g;
};
function textTex(lines, o = {}) {
  const c = document.createElement('canvas'); c.width = o.w || 512; c.height = o.h || 512; const x = c.getContext('2d');
  x.fillStyle = o.bg || '#c9cdd2'; x.fillRect(0, 0, c.width, c.height);
  if (o.ring) { x.strokeStyle = o.ink || '#4a4f57'; x.lineWidth = 10; x.beginPath(); x.ellipse(c.width / 2, c.height / 2, c.width / 2 - 18, c.height / 2 - 18, 0, 0, PI * 2); x.stroke(); }
  x.fillStyle = o.ink || '#3a3f47'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fs = o.fs || 54; lines.forEach((l, i) => { x.font = `700 ${l.fs || fs}px "PT Serif", Georgia, serif`; x.fillText(l.t || l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * (fs * 1.15)); });
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}
E.textTex = textTex;
E.coin = function (s = 1) {
  const tex = textTex(['ЦРЬ И ВЕЛИ', 'КИИ КНЗЬ', 'ВЛАДИСЛА', 'ВЪ ЖИГИМО', 'НТОВИЧЪ'], { ring: true, fs: 62 });
  const side = M('#9aa0a8', { metalness: 0.85, roughness: 0.3 });
  const face = new T.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.35 });
  const m = new T.Mesh(new T.CylinderGeometry(1, 1, 0.14, 40), [side, face, face]);
  m.scale.set(1.3 * s, s, s); m.castShadow = true; return m;
};
E.scroll = function (lines, s = 1) {
  const g = new T.Group();
  const tex = textTex(lines, { bg: '#efe2bf', ink: '#4a2a14', w: 512, h: 640, fs: 58 });
  const p = new T.Mesh(new T.PlaneGeometry(2, 2.5), new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.9 }));
  p.position.y = 1.25; g.add(p); g.userData.paper = p;
  for (const y of [0, 2.5]) { const r = cyl(0.12, 2.4, '#6b4a2c', 0, y, 0); r.rotation.z = PI / 2; g.add(r); }
  g.scale.setScalar(s); return g;
};

/* ---------- карта ---------- */
const MAP = { lon0: 11, lon1: 43, lat0: 47, lat1: 62.5, W: 110 };
MAP.H = MAP.W * (MAP.lat1 - MAP.lat0) / ((MAP.lon1 - MAP.lon0) * 0.574);
E.MAP = MAP;
E.ll = (lon, lat, y = 0) => new T.Vector3(((lon - MAP.lon0) / (MAP.lon1 - MAP.lon0) - 0.5) * MAP.W, y, ((MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0) - 0.5) * MAP.H);
const CITY = E.CITY = {
  'Стокгольм': [18.07, 59.33], 'Грипсхольм': [17.22, 59.26], 'Гданьск': [18.65, 54.35], 'Варшава': [21.01, 52.23], 'Краков': [19.94, 50.06],
  'Вильно': [25.28, 54.69], 'Смоленск': [32.05, 54.78], 'Клушино': [35.0, 55.55], 'Москва': [37.62, 55.75], 'Волоколамск': [35.95, 56.03],
  'Деулино': [38.2, 56.33], 'Выборг': [28.75, 60.71], 'Новгород': [31.27, 58.52], 'Рига': [24.1, 56.95], 'Гостынин': [19.46, 52.43],
  'Самбор': [23.2, 49.52], 'Поляновка': [34.3, 55.2], 'Мереч': [24.18, 54.16], 'Киев': [30.52, 50.45], 'Кострома': [40.93, 57.77]
};
let mapGroup = null;
function drawMap() {
  const cw = 2048, ch = Math.round(cw * MAP.H / MAP.W);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
  const P = (lon, lat) => [(lon - MAP.lon0) / (MAP.lon1 - MAP.lon0) * cw, (MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0) * ch];
  const poly = (pts, fill, stroke, lw = 3) => { x.beginPath(); pts.forEach((p, i) => { const [a, b] = P(p[0], p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } };
  const line = (pts, col, lw) => { x.beginPath(); pts.forEach((p, i) => { const [a, b] = P(p[0], p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(); };
  // пергамент
  x.fillStyle = '#d9c597'; x.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60},${60 + Math.random() * 40},20,${Math.random() * 0.06})`; x.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 6, 2 + Math.random() * 6); }
  // Русское царство (всё на востоке)
  poly([[28.2, 62.5], [43, 62.5], [43, 47], [36, 47], [35.5, 49.5], [33.5, 50.5], [33.5, 52.5], [32, 53.5], [31.2, 54.5], [30.8, 55.6], [28.2, 56.2], [27.5, 57.5], [27.8, 59.3], [28.5, 60.4], [30, 61.2]], 'rgba(86,122,74,.42)', 'rgba(60,80,48,.7)', 4);
  // Речь Посполитая
  poly([[14.6, 51], [14.6, 53.8], [18.6, 54.4], [21.2, 55.3], [21, 56.8], [24, 57.3], [27.5, 57.5], [28.2, 56.2], [30.8, 55.6], [31.2, 54.5], [32, 53.5], [33.5, 52.5], [33.5, 50.5], [35.5, 49.5], [33, 48.2], [29, 47.8], [26.5, 48.2], [23.5, 49], [22.5, 49.2], [19, 49.4], [17.5, 50.2], [15.5, 50.8]], 'rgba(176,44,48,.32)', 'rgba(140,30,34,.75)', 4);
  // Швеция с Финляндией
  poly([[11, 55.3], [13, 55.4], [14.7, 56.2], [16.4, 57], [16.5, 58.5], [18.5, 59.4], [18.9, 60.1], [17.3, 61.5], [17.6, 62.5], [11, 62.5]], 'rgba(52,86,150,.32)', 'rgba(40,66,120,.7)', 4);
  poly([[21.4, 60.8], [22.5, 59.9], [25, 60.2], [28.5, 60.5], [30, 61.2], [30.6, 62.5], [21.2, 62.5]], 'rgba(52,86,150,.32)', 'rgba(40,66,120,.7)', 4);
  // Балтика
  const sea = [[11, 54.2], [14, 54], [16, 54.5], [18.6, 54.4], [19.6, 54.5], [20.5, 54.9], [21.1, 55.7], [21, 56.8], [21.7, 57.5], [23.5, 57.1], [24.1, 57], [24.4, 58.3], [23.5, 58.9], [24.7, 59.5], [28, 59.5], [30.2, 59.9], [28.8, 60.6], [25, 60.2], [22.5, 59.9], [21.4, 60.8], [21.3, 62.5], [17.6, 62.5], [17.3, 61.5], [18.9, 60.1], [18.5, 59.4], [16.5, 58.5], [16.4, 57], [14.7, 56.2], [13, 55.4], [12.4, 56.1], [11, 56]];
  poly(sea, '#7fa3b4', '#4f7384', 5);
  x.save(); x.globalAlpha = 0.25; x.strokeStyle = '#e9f2f4'; x.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const lon = rnd(14, 22), lat = rnd(55, 61.5); const [a, b] = P(lon, lat); x.beginPath(); x.arc(a, b, 10, PI * 1.1, PI * 1.9); x.stroke(); }
  x.restore();
  poly([[31, 60], [32.6, 60.3], [32.8, 61.2], [31.3, 61.5], [30.3, 61], [30.6, 60.3]], '#7fa3b4', '#4f7384', 3);
  poly([[27.2, 58.0], [27.9, 58.2], [28, 59.0], [27.3, 58.9]], '#7fa3b4', '#4f7384', 3);
  // реки
  const riv = 'rgba(70,110,130,.85)';
  line([[19.94, 50.06], [21, 50.6], [21.8, 51.4], [21.01, 52.23], [19.5, 52.6], [18.6, 53.1], [18.8, 54.3]], riv, 5);
  line([[32, 55.9], [32.05, 54.78], [31, 54.3], [30.3, 53.9], [30.5, 52.8], [30.6, 51.3], [30.52, 50.45], [31.5, 49.5], [33, 48.6], [34.5, 48.2], [35.1, 47.6], [34, 47]], riv, 6);
  line([[32.9, 57.2], [34.5, 56.9], [36, 56.8], [37, 56.7], [38.5, 57.6], [39.9, 57.6], [41, 57.4], [43, 57.6]], riv, 6);
  line([[35.5, 55.6], [36.8, 55.7], [37.62, 55.75], [38.5, 55.4], [39, 55.1]], riv, 4);
  line([[32.6, 56.8], [30.8, 55.5], [28.8, 55.9], [26.5, 55.9], [25.5, 56.4], [24.1, 57]], riv, 4);
  line([[26.5, 53.5], [25, 53.9], [24, 54], [23.9, 54.9], [22, 55.1], [21.3, 55.3]], riv, 4);
  // подписи стран
  const big = (t, lon, lat, col, rot = 0, fs = 58) => { const [a, b] = P(lon, lat); x.save(); x.translate(a, b); x.rotate(rot); x.font = `700 ${fs}px "PT Serif", Georgia, serif`; x.fillStyle = col; x.textAlign = 'center'; x.letterSpacing = '8px'; x.fillText(t, 0, 0); x.restore(); };
  big('РЕЧЬ ПОСПОЛИТАЯ', 25.5, 51.2, 'rgba(120,24,28,.75)', -0.08);
  big('РУССКОЕ ЦАРСТВО', 38.5, 53.2, 'rgba(40,66,34,.8)', -0.05);
  big('ШВЕЦИЯ', 14.6, 61.4, 'rgba(36,60,112,.8)', 0, 52);
  big('Балтийское море', 19.2, 57.6, 'rgba(230,240,245,.85)', -0.5, 40);
  big('Днепр', 31.2, 51.8, 'rgba(50,80,100,.8)', -1.3, 30);
  big('Волга', 39.2, 57.95, 'rgba(50,80,100,.8)', 0.1, 30);
  big('Висла', 20.8, 51.0, 'rgba(50,80,100,.8)', -1.0, 28);
  // роза ветров
  const [ra, rb] = P(41.3, 49); x.save(); x.translate(ra, rb); x.strokeStyle = 'rgba(80,50,20,.7)'; x.fillStyle = 'rgba(80,50,20,.7)'; x.lineWidth = 3;
  x.beginPath(); x.arc(0, 0, 60, 0, PI * 2); x.stroke(); for (let i = 0; i < 4; i++) { x.rotate(PI / 2); x.beginPath(); x.moveTo(0, -80); x.lineTo(12, 0); x.lineTo(-12, 0); x.closePath(); x.fill(); }
  x.font = '700 34px Georgia'; x.textAlign = 'center'; x.rotate(0); x.fillText('С', 0, -92); x.restore();
  // рамка
  x.strokeStyle = 'rgba(90,60,25,.85)'; x.lineWidth = 14; x.strokeRect(7, 7, cw - 14, ch - 14);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
E.buildMap = function () {
  if (mapGroup) return mapGroup;
  mapGroup = new T.Group();
  const pl = new T.Mesh(new T.PlaneGeometry(MAP.W, MAP.H), new T.MeshStandardMaterial({ map: drawMap(), roughness: 0.95 }));
  pl.rotation.x = -PI / 2; pl.receiveShadow = true; mapGroup.add(pl);
  const base = box(MAP.W + 2, 2, MAP.H + 2, '#4a3220', 0, -1.02, 0); base.receiveShadow = false; mapGroup.add(base);
  mapGroup.userData.cities = {};
  Object.entries(CITY).forEach(([n, [lon, lat]]) => {
    const p = E.ll(lon, lat); const g = new T.Group(); g.position.copy(p);
    const major = ['Москва', 'Варшава', 'Краков', 'Стокгольм', 'Смоленск'].includes(n);
    g.add(cyl(major ? 0.55 : 0.35, major ? 1.4 : 0.8, major ? '#efe6d2' : '#d8ccb0', 0, major ? 0.7 : 0.4, 0));
    const r = mesh(G.cone8, M(major ? '#a3262a' : '#5b3d22'), 0, (major ? 1.4 : 0.8) + 0.4, 0); r.scale.set(major ? 1.3 : 0.9, 0.8, major ? 1.3 : 0.9); g.add(r);
    const lb = E.label(n, { h: major ? 1.6 : 1.15, bg: 'rgba(30,20,10,.72)' }); lb.position.set(0, major ? 2.4 : 1.6, 0); g.add(lb);
    g.visible = false; mapGroup.add(g); mapGroup.userData.cities[n] = g;
  });
  scene.add(mapGroup); mapGroup.visible = false; return mapGroup;
};
E.showCities = function (list) { const cs = mapGroup.userData.cities; Object.entries(cs).forEach(([n, g]) => g.visible = list === 'all' || list.includes(n)); };
E.route = function (names, o = {}) {
  const pts = names.map(n => Array.isArray(n) ? E.ll(n[0], n[1], 0.35) : E.ll(CITY[n][0], CITY[n][1], 0.35));
  const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
  const geo = new T.TubeGeometry(curve, Math.max(40, names.length * 30), o.r || 0.22, 6, false);
  const mat = new T.MeshStandardMaterial({ color: o.color || '#b3202a', emissive: o.color || '#b3202a', emissiveIntensity: 0.35, roughness: 0.5 });
  const m = new T.Mesh(geo, mat); m.castShadow = false; dyn.add(m);
  const total = geo.index.count; geo.setDrawRange(0, 0);
  return { mesh: m, curve, set(k) { geo.setDrawRange(0, Math.floor(total * Math.min(1, Math.max(0, k)) / 6) * 6); }, at: k => curve.getPointAt(Math.min(1, Math.max(0, k))), tan: k => curve.getTangentAt(Math.min(0.999, Math.max(0.001, k))) };
};
E.armyToken = function (o = {}) {
  const g = new T.Group(); const men = [];
  for (let i = 0; i < (o.n || 6); i++) {
    const p = E.person({ body: o.body || '#b3202a', hat: o.hat || 'helmet', weapon: o.weapon || 'pike', scale: o.s || 0.55, robe: o.robe });
    p.position.set((i % 3 - 1) * 0.7 * (o.s || 0.55) * 1.8, 0, Math.floor(i / 3) * -0.9); g.add(p); men.push(p);
  }
  if (o.flag) { const f = E.flag(o.flag, 3, 1.3); f.position.set(0, 0, 0.6); g.add(f); g.userData.flag = f; }
  g.userData.men = men; return g;
};
E.carriage = function () {
  const g = new T.Group(); g.rotation.order = 'YXZ';
  const c = new T.Group(); c.position.z = -1.6; g.add(c);
  c.add(box(1.4, 1.2, 2.1, '#5c1a1a', 0, 1.35, 0)); c.add(box(1.55, 0.12, 2.3, GOLD(), 0, 2.0, 0));
  c.add(box(1.42, 0.5, 0.6, '#1c1410', 0, 1.6, 0.4));
  const wheels = [];
  for (const [x, z] of [[-0.75, 0.7], [0.75, 0.7], [-0.75, -0.7], [0.75, -0.7]]) { const w = new T.Mesh(new T.TorusGeometry(0.42, 0.07, 5, 12), M('#3b2a1c')); w.position.set(x, 0.45, z); w.rotation.y = PI / 2; c.add(w); wheels.push(w); }
  const h1 = E.horse('#3a2618'); h1.position.set(-0.45, 0, 1.2); const h2 = E.horse('#5a3a22'); h2.position.set(0.45, 0, 1.2); g.add(h1, h2);
  g.userData = { wheels, horses: [h1, h2] }; return g;
};
E.ship = function () {
  const g = new T.Group();
  const hull = new T.Mesh(new T.CylinderGeometry(0.9, 0.5, 4.2, 8, 1), M('#5b3a1f')); hull.rotation.x = PI / 2; hull.scale.set(1, 1, 0.55); hull.position.y = 0.45; g.add(hull);
  g.add(box(1.2, 0.7, 1.2, '#4a2f19', 0, 1.0, -1.5));
  g.add(cyl(0.07, 4.2, '#4a2f19', 0, 2.6, 0.2)); g.add(cyl(0.06, 3, '#4a2f19', 0, 2.0, -1.2));
  const sail = (w, h, y, z) => { const s = new T.Mesh(new T.PlaneGeometry(w, h, 4, 4), new T.MeshStandardMaterial({ color: '#f3ecdc', side: T.DoubleSide, roughness: 0.9 })); s.position.set(0, y, z); const p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.25 * (1 - Math.pow(p.getX(i) / (w / 2), 2))); s.castShadow = true; return s; };
  g.add(sail(2.4, 1.7, 3.2, 0.25)); g.add(sail(1.7, 1.3, 2.2, -1.1));
  const f = E.flag('sw', 0.8, 0.8); f.position.set(0, 4.6, 0.2); g.add(f); g.userData.flag = f;
  return g;
};

/* ---------- свет-пресеты ---------- */
E.light = function (k) {
  const P = {
    day: { bg: '#a9c3d3', fog: [60, 220], hs: 0xfff4e0, hg: 0x55603a, hi: 0.75, sc: 0xffefd2, si: 1.7, sp: [-30, 50, 25], exp: 1.05 },
    dusk: { bg: '#c9a27a', fog: [50, 200], hs: 0xffd9a8, hg: 0x4a3a2a, hi: 0.6, sc: 0xffb070, si: 1.5, sp: [-40, 25, 20], exp: 1.0 },
    night: { bg: '#0b1426', fog: [30, 150], hs: 0x6d86c4, hg: 0x101522, hi: 0.35, sc: 0x9fb4ff, si: 0.55, sp: [20, 40, -10], exp: 1.15 },
    hall: { bg: '#1a120c', fog: [30, 120], hs: 0xffe2b8, hg: 0x2a1c12, hi: 0.55, sc: 0xffd29a, si: 1.3, sp: [-10, 30, 18], exp: 1.1 },
    map: { bg: '#141b24', fog: [120, 420], hs: 0xfff4e0, hg: 0x2a241c, hi: 0.8, sc: 0xffefd2, si: 1.4, sp: [-40, 70, 40], exp: 1.0 },
    snow: { bg: '#b9c6d2', fog: [50, 200], hs: 0xf2f6ff, hg: 0x8090a0, hi: 0.8, sc: 0xfff2e0, si: 1.4, sp: [-30, 45, 30], exp: 1.05 }
  }[k];
  scene.background = new T.Color(P.bg); scene.fog = new T.Fog(P.bg, P.fog[0], P.fog[1]);
  hemi.color.setHex(P.hs); hemi.groundColor.setHex(P.hg); hemi.intensity = P.hi;
  sun.color.setHex(P.sc); sun.intensity = P.si; sunDir.set(...P.sp).normalize(); renderer.toneMappingExposure = P.exp;
};
E.ground = function (c = '#6d7f4b', size = 260) {
  const geo = new T.PlaneGeometry(size, size, 40, 40);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const d = Math.hypot(x, y); if (d > 40) p.setZ(i, Math.sin(x * 0.05) * Math.cos(y * 0.06) * 3 * Math.min(1, (d - 40) / 40)); }
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, M(c, { roughness: 1 })); m.rotation.x = -PI / 2; m.receiveShadow = true; dyn.add(m); return m;
};

/* ---------- камера: положение слайда + мышь ---------- */
const cam = { pos: new T.Vector3(0, 20, 40), tgt: new T.Vector3(), curPos: new T.Vector3(0, 30, 60), curTgt: new T.Vector3(), az: 0, el: 0, zoom: 1, drift: 1 };
E.setCam = function (pos, tgt, instant) { cam.pos.set(...pos); cam.tgt.set(...tgt); if (instant) { cam.curPos.copy(cam.pos).add(new T.Vector3(0, 6, 14)); cam.curTgt.copy(cam.tgt); } };
E.resetView = () => { cam.az = 0; cam.el = 0; cam.zoom = 1; };
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az: cam.az, el: cam.el }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
canvas.addEventListener('pointermove', e => { if (!drag) return; cam.az = drag.az - (e.clientX - drag.x) * 0.006; cam.el = Math.max(-0.5, Math.min(0.9, drag.el + (e.clientY - drag.y) * 0.004)); });
canvas.addEventListener('pointerup', () => { drag = null; canvas.classList.remove('grab'); });
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = Math.max(0.45, Math.min(1.8, cam.zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
canvas.addEventListener('dblclick', () => E.resetView());

/* ---------- очистка и цикл ---------- */
E.clear = function () {
  dyn.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  while (dyn.children.length) dyn.remove(dyn.children[0]);
  parts.length = 0; balls.length = 0; flash.intensity = 0;
};
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const off = w > 900 ? -0.06 * w : 0; camera.setViewOffset(w, h, off, 0, w, h);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

let last = performance.now();
E.onFrame = null;
const tmp = new T.Vector3(), off = new T.Vector3();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (E.onFrame) E.onFrame(dt);
  stepParticles(dt);
  // камера
  const k = 1 - Math.pow(0.04, dt);
  cam.curTgt.lerp(cam.tgt, k); cam.curPos.lerp(cam.pos, k);
  off.copy(cam.curPos).sub(cam.curTgt);
  const r = off.length() * cam.zoom; let az = Math.atan2(off.x, off.z) + cam.az + Math.sin(now / 1000 * 0.12) * 0.06 * cam.drift;
  let el = Math.asin(Math.max(-1, Math.min(1, off.y / off.length()))) + cam.el; el = Math.max(0.05, Math.min(1.45, el));
  camera.position.set(cam.curTgt.x + r * Math.cos(el) * Math.sin(az), cam.curTgt.y + r * Math.sin(el), cam.curTgt.z + r * Math.cos(el) * Math.cos(az));
  camera.lookAt(cam.curTgt);
  sun.target.position.copy(cam.curTgt); sun.position.copy(cam.curTgt).addScaledVector(sunDir, 80);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
E.mapGroup = () => mapGroup;
E.rnd = rnd;
})();
