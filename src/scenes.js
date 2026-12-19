/* 3D-сцены слайдов. Каждая сцена строит объекты и возвращает { light, map, cam, len, update(t, dt) } */
(function () {
'use strict';
const T = THREE, PI = Math.PI, E = window.E, rnd = E.rnd;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => cl((t - a) / (b - a));
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const V = (x, y, z) => new T.Vector3(x, y, z);
const S = window.SCENES = {};

/* всплывающие подписи с годами */
function pops(list) {
  const items = list.map(o => { const l = E.label(o.text, { h: o.h || 1.6, bg: o.bg }); l.position.copy(o.pos); l.visible = false; E.dyn.add(l); return { l, t0: o.t0, t1: o.t1 || 1e9, base: l.scale.clone() }; });
  return t => items.forEach(it => {
    const on = t >= it.t0 && t < it.t1; it.l.visible = on;
    if (on) { const k = ease(seg(t, it.t0, it.t0 + 0.5)); it.l.scale.set(it.base.x * k, it.base.y * k, 1); }
  });
}
const P = (name, y = 0) => { const c = E.CITY[name]; return E.ll(c[0], c[1], y); };
const mapCam = (lon, lat, h, d, dx = 0) => { const t = E.ll(lon, lat); return { pos: [t.x + dx, h, t.z + d], tgt: [t.x, 0, t.z] }; };

/* ================== ТИТУЛ: тронный зал ================== */
S.title = function () {
  E.light('hall');
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2d2018' : '#d9cdb5'; x.fillRect(i * 32, j * 32, 32, 32); }
  const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(10, 10); tx.encoding = T.sRGBEncoding;
  const fl = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: tx, roughness: 0.6 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; E.dyn.add(fl);
  E.dyn.add(E.box(3, 0.05, 30, '#8f1c22', 0, 0.03, 8));
  E.dyn.add(E.box(9, 0.4, 5, '#5a3b26', 0, 0.2, -1.5)); E.dyn.add(E.box(7, 0.4, 4, '#6a4830', 0, 0.6, -1.8));
  E.dyn.add(E.box(40, 14, 1, '#3a1f18', 0, 7, -6));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const g = new T.Group(); g.position.set(s * 8, 0, -3 + i * 6);
    g.add(E.cyl(0.55, 11, '#e7dcc6', 0, 5.5, 0)); g.add(E.box(1.5, 0.5, 1.5, E.GOLD(), 0, 11.1, 0)); g.add(E.box(1.4, 0.5, 1.4, '#cbbd9f', 0, 0.25, 0)); E.dyn.add(g);
  }
  const tb = new T.Group(); tb.position.set(-1.6, 0.8, -2.2); E.dyn.add(tb);
  tb.add(E.box(1.6, 0.7, 1.4, '#7a1d1d', 0, 0.35, 0)); tb.add(E.box(1.7, 3.2, 0.25, E.GOLD(), 0, 1.6, -0.65)); tb.add(E.box(1.3, 2.6, 0.1, '#8f1c22', 0, 1.6, -0.5));
  for (const s of [-1, 1]) tb.add(E.box(0.2, 0.5, 1.3, E.GOLD(), s * 0.85, 0.9, 0));
  const sig = E.person({ body: '#7a1d1d', robe: true, hat: 'crown', cape: '#f2efe6', beard: '#5a3a24', weapon: 'cross' });
  sig.position.set(-1.6, 0.8 + 0.55 - 0.92 + 0.15, -2.0); sig.userData.legL.rotation.x = sig.userData.legR.rotation.x = -1.45; sig.userData.armR.rotation.x = -0.9; E.dyn.add(sig);
  const wl = E.person({ body: '#1f3d6b', trim: '#d4a537', hat: 'cap', hatColor: '#8f1c22', cape: '#8f1c22', weapon: 'sabre', scale: 0.96 });
  wl.position.set(1.8, 0.8, -1.6); wl.rotation.y = -0.25; E.dyn.add(wl);
  const courtiers = [];
  [[-5, 3, '#2f4f3a'], [-5, 6, '#5b3d22'], [5, 3, '#4a2f5a'], [5, 6, '#7a5a1d']].forEach(([px, pz, c]) => { const p = E.person({ body: c, robe: true, hat: 'boyar', beard: '#3a2a1c' }); p.position.set(px, 0, pz); E.face(p, -px, -pz); E.dyn.add(p); courtiers.push(p); });
  const flags = [E.flag('pl', 7, 2.4), E.flag('pl', 7, 2.4)]; flags[0].position.set(-6.5, 0, -4); flags[1].position.set(4.2, 0, -4); flags.forEach(f => E.dyn.add(f));
  const cap = E.monomakh(0.55); E.dyn.add(cap);
  const glow = new T.PointLight(0xffd38a, 2.2, 10, 2); E.dyn.add(glow);
  const candles = [];
  [[-4, -4], [4, -4], [-3, 1], [3, 1]].forEach(([cx, cz]) => { E.dyn.add(E.cyl(0.12, 2.2, '#cbbd9f', cx, 1.1, cz)); const f = E.mesh(E.G.cone8, new T.MeshBasicMaterial({ color: 0xffc35a }), cx, 2.45, cz, false); f.scale.set(0.18, 0.4, 0.18); E.dyn.add(f); const l = new T.PointLight(0xffa040, 1.2, 9, 2); l.position.set(cx, 2.8, cz); E.dyn.add(l); candles.push([f, l]); });
  const lab = pops([{ text: 'отец: «трон — мне»', pos: V(-1.6, 4.6, -2), t0: 2.5, h: 0.6 }, { text: 'сын: избран царём', pos: V(1.8, 3.4, -1.6), t0: 4, h: 0.6 }]);
  return {
    light: 'hall', cam: { pos: [0.5, 5.2, 13.5], tgt: [0, 2.6, -1] }, len: 30,
    update(t) {
      const k = (Math.sin(t * 0.55) + 1) / 2;
      cap.position.set(-1.6 + k * 3.4, 4.0 + Math.sin(t * 1.7) * 0.15, -1.9); cap.rotation.y = t * 0.8;
      glow.position.copy(cap.position).add(V(0, -0.4, 0.8));
      courtiers.forEach(p => E.bow(p, t, 0.8)); E.idle(wl, t); wl.userData.armL.rotation.x = -0.3 - k * 0.5;
      flags.forEach(f => E.waveFlag(f, t * 0.4));
      candles.forEach(([f, l], i) => { const s = 0.9 + Math.sin(t * 13 + i * 3) * 0.1 + Math.random() * 0.06; f.scale.set(0.18, 0.4 * s, 0.18); l.intensity = 1.0 * s; });
      lab(t);
    }
  };
};

/* ================== 1. Сигизмунд: из Швеции в Польшу ================== */
S.mapSigismund = function () {
  E.light('map'); E.showCities(['Грипсхольм', 'Стокгольм', 'Гданьск', 'Варшава', 'Краков']);
  const sea = E.route([[18.07, 59.33], [19.6, 58.6], [19.7, 57.2], [19.3, 55.6], [18.7, 54.55]], { color: '#2f5aa8' });
  const land = E.route(['Гданьск', [19.6, 53.2], 'Варшава', [20.6, 51.2], 'Краков'], { color: '#b3202a' });
  const ship = E.ship(); ship.scale.setScalar(1.1); E.dyn.add(ship);
  const rider = E.rider({ body: '#7a1d1d', hat: 'crown', cape: '#f2efe6', scale: 1 }, '#e9e2d4'); rider.scale.setScalar(1.2); rider.visible = false; E.dyn.add(rider);
  const plC = E.crown(1.1, '#b3202a'); E.dyn.add(plC); plC.visible = false;
  const swC = E.crown(1.1, '#2f5aa8'); E.dyn.add(swC); swC.visible = false;
  const babe = E.person({ body: '#f2efe6', robe: true, scale: 0.9 }); babe.position.copy(P('Грипсхольм')).add(V(-1.6, 0, 0.6)); E.dyn.add(babe);
  const karl = E.person({ body: '#25508f', robe: true, hat: 'cap', hatColor: '#25508f', beard: '#6a4a2a', scale: 1.1 }); karl.position.copy(P('Стокгольм')).add(V(2.2, 0, 1.4)); karl.visible = false; E.dyn.add(karl);
  const kr = P('Краков'), st = P('Стокгольм');
  const lab = pops([
    { text: '1566 · родился в заключении', pos: P('Грипсхольм', 3.2).add(V(-4, 0, 0)), t0: 0.5, t1: 7 },
    { text: '1587 · плывёт за польской короной', pos: V(0, 4, 0).add(E.ll(19.8, 57)), t0: 2, t1: 9 },
    { text: '27.12.1587 · коронация в Кракове', pos: P('Краков', 6.2), t0: 12.5 },
    { text: '1592 · и король Швеции', pos: P('Стокгольм', 6.4), t0: 15, t1: 19 },
    { text: '1599 · свергнут, трон у Карла IX', pos: P('Стокгольм', 6.4), t0: 19 }
  ]);
  const camA = mapCam(19.2, 57.6, 40, 34), camB = mapCam(19.6, 54.9, 84, 66);
  E.setCam(camA.pos, camA.tgt, true);
  return {
    light: 'map', map: true, cam: camA, len: 26,
    update(t, dt) {
      const ks = ease(seg(t, 1.5, 7.5)); sea.set(ks); ship.position.copy(sea.at(ks)); ship.position.y = 0.1 + Math.sin(t * 2) * 0.08;
      const tg = sea.tan(ks); ship.rotation.y = Math.atan2(tg.x, tg.z); ship.rotation.z = Math.sin(t * 1.6) * 0.06; ship.visible = t < 8;
      E.waveFlag(ship.userData.flag, t);
      if (t > 4 && !this.cb) { this.cb = true; E.setCam(camB.pos, camB.tgt); }
      const kl = seg(t, 8, 12.5); land.set(kl);
      rider.visible = t >= 7.6; if (rider.visible) { const p = land.at(kl); rider.position.copy(p); const tg2 = land.tan(kl); rider.rotation.y = Math.atan2(tg2.x, tg2.z); if (kl < 1) E.gallop(rider, t); else E.stand(rider); }
      babe.visible = t < 7;
      plC.visible = t > 11.5; if (plC.visible) { const k = ease(seg(t, 11.5, 13.5)); plC.position.copy(kr).add(V(0, 12 - k * 8, 0)); plC.rotation.y = t * 0.6; }
      swC.visible = t > 14.5; if (swC.visible) { const k = ease(seg(t, 14.5, 16)); const k2 = ease(seg(t, 19, 21)); swC.position.copy(st).add(V(k2 * 2.2, 10 - k * 6 - k2 * 1.1, k2 * 1.4)); swC.rotation.y = t * 0.6; swC.scale.setScalar(1.1 - k2 * 0.4); }
      karl.visible = t > 18.5; if (karl.visible) E.idle(karl, t);
      lab(t);
    }
  };
};

/* ================== 2. Владислав: посольство и шапка Мономаха ================== */
S.boyars = function () {
  E.light('dusk'); E.ground('#7d7a4c');
  for (let i = 0; i < 9; i++) { const tt = E.tent(i % 3 ? '#efe6d2' : '#c9a0a0', 1); const a = PI * 0.95 + i / 8 * PI * 1.1; tt.position.set(Math.cos(a) * 20, 0, Math.sin(a) * 14 - 6); E.dyn.add(tt); }
  for (let i = 0; i < 10; i++) { const tr = E.tree(rnd(1.2, 1.8)); tr.position.set(rnd(-40, 40), 0, rnd(-40, -22)); E.dyn.add(tr); }
  E.dyn.add(E.box(5, 0.5, 4, '#6a4830', 0, 0.25, -2)); E.dyn.add(E.box(4, 0.5, 3, '#7a5a3a', 0, 0.75, -2.2));
  E.dyn.add(E.box(10, 0.04, 2.2, '#8f1c22', 0, 0.03, 4));
  const wl = E.person({ body: '#1f3d6b', hat: null, cape: '#8f1c22', weapon: 'sabre', scale: 0.92 }); wl.position.set(0.6, 1.0, -2.1); E.dyn.add(wl);
  const sig = E.person({ body: '#7a1d1d', robe: true, hat: 'crown', cape: '#f2efe6', beard: '#5a3a24' }); sig.position.set(-1.4, 1.0, -2.8); sig.rotation.y = 0.35; E.dyn.add(sig);
  const fl = [E.flag('pl', 6, 2), E.flag('pl', 6, 2)]; fl[0].position.set(-4, 0, -3.5); fl[1].position.set(3.2, 0, -3.5); fl.forEach(f => E.dyn.add(f));
  const boy = [];
  const cols = ['#8e1f1f', '#2f5d3a', '#7a5a1d', '#4a2f5a', '#8e1f1f', '#1f4a5a'];
  cols.forEach((c, i) => { const p = E.person({ body: c, robe: true, hat: 'boyar', beard: i % 2 ? '#3a2a1c' : '#9a8a7a' }); p.position.set(-5 + i * 2, 0, 5 + (i % 2) * 1.2); E.face(p, 0.6 - p.position.x, -2 - p.position.z); E.dyn.add(p); boy.push(p); });
  const cushion = E.box(0.9, 0.25, 0.9, '#8f1c22', 0, 0, 0); E.dyn.add(cushion);
  const cap = E.monomakh(0.42); E.dyn.add(cap);
  const glow = new T.PointLight(0xffd38a, 2, 8, 2); E.dyn.add(glow);
  const lab = pops([
    { text: 'август 1610 · бояре зовут Владислава в цари', pos: V(0, 5.4, 4), t0: 1, h: 0.75 },
    { text: 'условие: принять православие', pos: V(0, 4.6, 4), t0: 6, h: 0.65 },
    { text: 'Сигизмунд: «нет»', pos: V(-1.4, 3.9, -2.8), t0: 11, h: 0.65 }
  ]);
  return {
    light: 'dusk', cam: { pos: [7, 5.5, 15], tgt: [0, 2.2, 0] }, len: 22,
    update(t) {
      boy.forEach((p, i) => E.bow(p, t + i * 0.3, 1));
      const lead = boy[2]; const hp = V(); lead.userData.armR.updateWorldMatrix(true, false);
      cushion.position.set(-1 + 0.6, 2.2, 5.1);
      const up = ease(seg(t, 3, 7)), back = ease(seg(t, 12, 16));
      const to = V(0.6, 3.6, -2.1); const from = V(-0.4, 2.65, 5.1);
      cap.position.lerpVectors(from, to, up * (1 - back)); cap.position.y += Math.sin(t * 2) * 0.08 + Math.sin(up * PI) * 1.2;
      if (t > 7 && t < 12) cap.position.y = to.y + 0.35 + Math.sin(t * 3) * 0.18;
      cap.rotation.y = t; glow.position.copy(cap.position).add(V(0, 0.3, 0.8));
      E.idle(wl, t); wl.userData.armL.rotation.x = -0.8 * up * (1 - back);
      const no = seg(t, 10, 11) * (1 - seg(t, 16, 17)); sig.userData.armR.rotation.x = -2.2 * no; sig.userData.armL.rotation.x = -0.3;
      fl.forEach(f => E.waveFlag(f, t * 0.6)); lab(t);
    }
  };
};

/* ================== 3. Мотивы: карта ================== */
S.mapMotives = function () {
  E.light('map'); E.showCities(['Выборг', 'Новгород', 'Москва', 'Смоленск', 'Варшава', 'Самбор', 'Стокгольм', 'Краков', 'Вильно', 'Киев']);
  const swr = E.route(['Выборг', 'Новгород', [34.5, 57.3], 'Москва'], { color: '#2f5aa8' });
  const plr = E.route(['Варшава', [24.5, 53.6], [28.5, 54.4], 'Смоленск'], { color: '#b3202a', r: 0.3 });
  const fdr = E.route(['Самбор', 'Киев', [33.5, 52.5], [36, 54.5], 'Москва'], { color: '#7a6a5a', r: 0.16 });
  const sw = E.armyToken({ body: '#25508f', flag: 'sw', s: 0.95 }); E.dyn.add(sw);
  const pl = E.armyToken({ body: '#b3202a', flag: 'pl', s: 1.0, n: 9 }); E.dyn.add(pl);
  const fd = E.person({ body: '#7a6a5a', robe: true, hat: 'cap', scale: 0.8 }); E.dyn.add(fd);
  const cap = E.monomakh(0.9); cap.position.copy(P('Москва', 5)); E.dyn.add(cap);
  const swC = E.crown(0.9, '#2f5aa8'); swC.position.copy(P('Стокгольм', 4.5)); E.dyn.add(swC);
  const ring = new T.Mesh(new T.RingGeometry(1.8, 2.3, 32), new T.MeshBasicMaterial({ color: 0xb3202a, transparent: true, side: T.DoubleSide })); ring.rotation.x = -PI / 2; ring.position.copy(P('Смоленск', 0.2)); E.dyn.add(ring);
  const lab = pops([
    { text: 'февраль 1609 · Выборгский договор: Шуйский + Карл IX', pos: E.ll(32, 59.4, 4), t0: 0.5 },
    { text: 'сентябрь 1609 · армия короля у Смоленска', pos: E.ll(27, 52.6, 3.5), t0: 6.5 },
    { text: 'Смоленск — потерян Литвой в 1514', pos: P('Смоленск', 4.5), t0: 11 },
    { text: '1604–1605 · Лжедмитрий I и магнаты Мнишеки', pos: E.ll(30.5, 50.2, 3.5), t0: 15.5 },
    { text: 'цель: шапка Мономаха', pos: P('Москва', 8), t0: 19, h: 1.3 }
  ]);
  const c = mapCam(30, 55.8, 64, 54);
  return {
    light: 'map', map: true, cam: c, len: 26,
    update(t) {
      const k1 = ease(seg(t, 1, 6)); swr.set(k1); sw.position.copy(swr.at(k1)); const a = swr.tan(k1); sw.rotation.y = Math.atan2(a.x, a.z);
      sw.userData.men.forEach(m => k1 < 1 ? E.walk(m, t) : E.idle(m, t)); E.waveFlag(sw.userData.flag, t);
      const k2 = ease(seg(t, 6.5, 11)); plr.set(k2); pl.position.copy(plr.at(k2)); const b = plr.tan(k2); pl.rotation.y = Math.atan2(b.x, b.z);
      pl.userData.men.forEach(m => k2 < 1 ? E.walk(m, t) : E.fight(m, t, 5)); E.waveFlag(pl.userData.flag, t);
      const pr = (t * 0.8) % 1; ring.scale.setScalar(1 + pr * 1.5); ring.material.opacity = t > 10.5 ? 1 - pr : 0;
      const k3 = ease(seg(t, 15.5, 20)); fdr.set(k3); fd.position.copy(fdr.at(k3)); const d = fdr.tan(k3); fd.rotation.y = Math.atan2(d.x, d.z); fd.visible = t > 15.3; k3 < 1 ? E.walk(fd, t) : E.idle(fd, t);
      cap.rotation.y = t * 0.7; swC.rotation.y = -t * 0.5; cap.position.y = 5 + Math.sin(t * 2) * 0.3;
      lab(t);
    }
  };
};

/* ================== 4. Осада Смоленска ================== */
S.smolensk = function () {
  E.light('day'); E.ground('#7a7a48');
  const n = 10, R = 15, verts = [];
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + 0.31; const r = R * (0.9 + 0.12 * Math.sin(i * 2.3)); verts.push(V(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const segs = [];
  for (let i = 0; i < n; i++) {
    const a = verts[i], b = verts[(i + 1) % n]; const len = a.distanceTo(b); const mid = a.clone().add(b).multiplyScalar(0.5);
    const w = E.wallSeg(len - 1.6, 4, 1.4, '#a5432e', '#94382a'); w.position.copy(mid); w.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); E.dyn.add(w);
    const nrm = mid.clone().setY(0).normalize(); segs.push({ a, b, mid, len, w, nrm });
  }
  verts.forEach((v, i) => { const tw = E.tower({ round: i % 2 === 0, w: 2.6, h: 6.5, c: '#a5432e', roof: '#3e5a3e' }); tw.position.copy(v); E.dyn.add(tw); });
  const f = segs.reduce((m, s, i) => s.mid.z > segs[m].mid.z ? i : m, 0); const F = segs[f];
  const gate = E.tower({ w: 3.4, h: 8, c: '#9c3e2a', roof: '#3e5a3e' }); gate.position.copy(segs[(f + 1) % n].mid); gate.rotation.y = segs[(f + 1) % n].w.rotation.y; E.dyn.add(gate);
  const gflag = E.flag('ru', 3, 1.4); gflag.position.copy(gate.position).add(V(0, 11, 0)); E.dyn.add(gflag);
  E.dyn.add(E.box(9, 2, 9, '#8a7a50', -2, 1, -3));
  const cat = E.church({ w: 5, h: 5, five: true }); cat.position.set(-2, 2, -3); E.dyn.add(cat);
  for (let i = 0; i < 14; i++) { const a = rnd(0, PI * 2), r = rnd(5, 10); const h = E.hut(i % 2 ? '#8a6440' : '#7a5636', '#5b3d22', 0.8); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); h.rotation.y = rnd(0, 3); if (Math.hypot(h.position.x + 2, h.position.z + 3) > 6) E.dyn.add(h); }
  const defenders = [];
  segs.forEach((s, i) => { if (s.mid.z < -2) return; [0.3, 0.7].forEach(fr => { const p = E.person({ body: i % 2 ? '#8e1f1f' : '#2f5d3a', robe: true, hat: 'cap', hatColor: '#6a2a1a', weapon: 'musket', beard: '#3a2a1c' }); const pos = s.a.clone().lerp(s.b, fr).addScaledVector(s.nrm, -0.2); pos.y = 4; p.position.copy(pos); p.userData.baseY = 4; E.face(p, s.nrm.x, s.nrm.z); p.userData.armR.rotation.x = -1.4; E.dyn.add(p); defenders.push(p); }); });
  const tang = F.b.clone().sub(F.a).normalize();
  const camp = F.mid.clone().addScaledVector(F.nrm, 30);
  for (let i = 0; i < 7; i++) { const tt = E.tent(i % 2 ? '#efe6d2' : '#d8b0a0', 1.1); tt.position.copy(camp).addScaledVector(tang, -14 + i * 4.5).addScaledVector(F.nrm, rnd(0, 6)); E.dyn.add(tt); }
  const pf = E.flag('pl', 6, 2.2); pf.position.copy(camp).addScaledVector(F.nrm, -3); E.dyn.add(pf);
  const cannons = [];
  for (let i = 0; i < 4; i++) { const cn = E.cannon(); cn.position.copy(F.mid).addScaledVector(F.nrm, 14).addScaledVector(tang, -9 + i * 6); E.face(cn, -F.nrm.x, -F.nrm.z); E.dyn.add(cn); cn.userData.next = 0.6 + i * 0.7; cannons.push(cn);
    const g = E.person({ body: '#b3202a', hat: 'helmet' }); g.position.copy(cn.position).addScaledVector(F.nrm, 1.6).addScaledVector(tang, 0.9); E.face(g, -F.nrm.x, -F.nrm.z); E.dyn.add(g); }
  const ladders = [], climbers = [];
  [0.22, 0.5, 0.78].forEach((fr, i) => {
    const top = F.a.clone().lerp(F.b, fr).addScaledVector(F.nrm, 0.8); top.y = 4.2;
    const base = top.clone().addScaledVector(F.nrm, 2.4); base.y = 0;
    const L = new T.Group(); const len = top.distanceTo(base);
    for (const s of [-0.35, 0.35]) L.add(E.box(0.1, len, 0.1, '#6b4a2c', s, len / 2, 0));
    for (let r = 0; r < 8; r++) L.add(E.box(0.7, 0.07, 0.07, '#6b4a2c', 0, 0.4 + r * len / 8.5, 0));
    L.position.copy(base); L.rotation.order = 'YXZ'; L.rotation.y = Math.atan2(-F.nrm.x, -F.nrm.z); L.rotation.x = Math.atan2(2.4, 4.2); L.visible = false; E.dyn.add(L); ladders.push({ L, top, base });
    for (let j = 0; j < 2; j++) { const p = E.person({ body: '#b3202a', hat: 'helmet', weapon: 'sabre' }); E.face(p, -F.nrm.x, -F.nrm.z); E.dyn.add(p); climbers.push({ p, lad: i, j, base, top, start: F.mid.clone().addScaledVector(F.nrm, 22).addScaledVector(tang, (fr - 0.5) * 10 + j) }); }
  });
  const stormers = [];
  for (let i = 0; i < 14; i++) { const p = E.person({ body: i % 3 ? '#b3202a' : '#efe6d2', hat: 'helmet', weapon: i % 2 ? 'pike' : 'sabre' }); p.visible = false; E.dyn.add(p); stormers.push({ p, off: rnd(-3, 3), d: i * 0.35 }); }
  let gateBlown = false, catBlown = false;
  const lab = pops([
    { text: 'сентябрь 1609 · король под стенами', pos: camp.clone().setY(6), t0: 0.5, t1: 8 },
    { text: '20 месяцев осады', pos: V(0, 13, 0), t0: 4, t1: 14 },
    { text: '3 июня 1611 · пролом и штурм', pos: F.mid.clone().setY(10), t0: 14.5 }
  ]);
  const camPos = F.mid.clone().addScaledVector(F.nrm, 50).addScaledVector(tang, 20); camPos.y = 25;
  return {
    light: 'day', cam: { pos: camPos.toArray(), tgt: [F.mid.x * 0.4, 3, F.mid.z * 0.4] }, len: 25,
    update(t, dt) {
      cannons.forEach(cn => { if (t > cn.userData.next && t < 14) { cn.userData.next = t + rnd(1.4, 2.4); const m = cn.localToWorld(cn.userData.muzzle.clone()); const sgi = segs[(f + Math.floor(rnd(-1, 2)) + n) % n]; const tg = sgi.a.clone().lerp(sgi.b, rnd(0.2, 0.8)); tg.y = rnd(1.5, 3.5); E.shoot(m, tg, 1.2, 5); } });
      defenders.forEach((p, i) => { if (t > 14.5 + i * 0.2 && t < 18 && i % 2 === 0) E.fall(p, seg(t, 14.5 + i * 0.2, 15.5 + i * 0.2)); else { p.userData.armR.rotation.x = -1.4; if (Math.random() < 0.004 && t < 14) { const m = p.localToWorld(V(0.4, 1.6, 1.2)); E.puff(m, { size: 0.8, life: 1.2, rise: 0.3 }); } } });
      ladders.forEach((l, i) => { l.L.visible = t > 5 + i * 0.4 && t < 14.5; });
      climbers.forEach(c => {
        const t0 = 3 + c.lad * 0.4 + c.j * 0.6, walkEnd = t0 + 2.5, climbEnd = walkEnd + 2.6, p = c.p, u = p.userData;
        if (t < t0) { p.position.copy(c.start); E.idle(p, t); p.rotation.x = 0; }
        else if (t < walkEnd) { p.position.lerpVectors(c.start, c.base, seg(t, t0, walkEnd)); E.walk(p, t, 10); }
        else if (t < climbEnd) { const k = seg(t, walkEnd, climbEnd); p.position.lerpVectors(c.base, c.top, k * (c.j ? 0.6 : 0.85)); u.armL.rotation.x = u.armR.rotation.x = -2.6 + Math.sin(t * 8) * 0.3; u.legL.rotation.x = Math.sin(t * 8) * 0.5; u.legR.rotation.x = -Math.sin(t * 8) * 0.5; c.fy = p.position.y; }
        else { const k = seg(t, climbEnd, climbEnd + 0.9); const fall = c.top.clone().addScaledVector(F.nrm, 3.2); fall.y = 0; p.position.lerpVectors(c.base.clone().setY(c.fy || 2), fall, k); p.position.y = (c.fy || 2) * (1 - k * k); p.userData.baseY = p.position.y; E.fall(p, k); }
        p.visible = t < 14.5;
      });
      if (t > 14 && !gateBlown) { gateBlown = true; const g = F.mid.clone(); g.y = 2; E.burst(g, 18, 3); }
      F.w.position.y = -4.4 * ease(seg(t, 14.1, 15));
      stormers.forEach(s => { const t0 = 15.2 + s.d; s.p.visible = t > t0; if (!s.p.visible) return; const k = seg(t, t0, t0 + 5); const a = F.mid.clone().addScaledVector(F.nrm, 18).addScaledVector(tang, s.off), b = F.mid.clone().addScaledVector(F.nrm, -8).addScaledVector(tang, s.off * 0.6); s.p.position.lerpVectors(a, b, k); E.face(s.p, -F.nrm.x, -F.nrm.z); k < 1 ? E.walk(s.p, t, 11) : E.cheer(s.p, t); });
      if (t > 18 && gflag.userData.kind !== 'pl') { E.setFlag(gflag, 'pl'); gflag.userData.kind = 'pl'; }
      if (t > 20 && !catBlown) { catBlown = true; E.burst(V(-2, 6, -3), 22, 3.2); E.fire(V(-2, 5.5, -3), 1.6); }
      E.waveFlag(gflag, t); E.waveFlag(pf, t);
      lab(t);
    }
  };
};

/* ================== 5. Клушино ================== */
S.klushino = function () {
  E.light('dusk'); E.ground('#6f8a48');
  for (let i = 0; i < 9; i++) { const h = E.hut('#8a6440', '#6b5a3a', 1.2); h.position.set(rnd(10, 40), 0, rnd(-34, -24)); h.rotation.y = rnd(-0.4, 0.4); E.dyn.add(h); }
  for (let i = 0; i < 26; i++) { const tr = E.tree(rnd(1.2, 2)); const x = rnd(-60, 60), z = rnd(-50, -28); tr.position.set(x, 0, z); E.dyn.add(tr); }
  for (let z = -14; z <= 14; z += 2) { E.dyn.add(E.box(0.15, 1.4, 0.15, '#5b3d22', 5, 0.7, z)); }
  E.dyn.add(E.box(0.08, 0.12, 28, '#6b4a2c', 5, 0.6, 0)); E.dyn.add(E.box(0.08, 0.12, 28, '#6b4a2c', 5, 1.1, 0));
  const inf = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    const mus = (i + r) % 2 === 0;
    const p = E.person({ body: ['#2f5d3a', '#8e1f1f', '#5b4a2a'][(i + r) % 3], robe: true, hat: 'cap', hatColor: '#4a3021', weapon: mus ? 'musket' : 'pike', beard: '#3a2a1c' });
    const home = V(8 + r * 2, 0, -12 + i * 3); p.position.copy(home); E.face(p, -1, 0); E.dyn.add(p);
    inf.push({ p, home, fallT: Math.random() < 0.55 ? rnd(7, 13) : 1e9, flee: rnd(11, 13), mus, tgt: home.clone() });
  }
  const swe = [];
  for (let i = 0; i < 12; i++) { const p = E.person({ body: '#2c4f8a', hat: 'helmet', weapon: i % 2 ? 'pike' : 'musket', trim: '#f0c419' }); const home = V(9 + (i % 3) * 2, 0, 16 + Math.floor(i / 3) * 2.2); p.position.copy(home); E.face(p, -1, 0); E.dyn.add(p); swe.push({ p, home }); }
  const swf = E.flag('sw', 4, 1.6); swf.position.set(13, 0, 15); E.dyn.add(swf);
  const ruf = [E.flag('ru', 4.5, 1.8), E.flag('ru', 4.5, 1.8)]; ruf[0].position.set(14, 0, -5); ruf[1].position.set(14, 0, 6); ruf.forEach(f => E.dyn.add(f));
  const hus = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
    const h = E.rider({ body: '#b3202a', hat: 'helmet', weapon: 'lance', wings: true, leopard: (i + r) % 3 === 0 }, ['#3a2618', '#5a3a22', '#e3ddd2', '#2a1d14'][(i + r * 3) % 4]);
    const home = V(-34 - r * 3.5, 0, -12 + i * 3.3 + r * 1.5); h.position.copy(home); E.face(h, 1, 0); E.dyn.add(h);
    hus.push({ h, home, wander: V(rnd(6, 16), 0, rnd(-12, 14)), ph: rnd(0, 6) });
  }
  const pf = E.rider({ body: '#efe6d2', hat: 'helmet', wings: true }, '#e3ddd2'); pf.position.set(-38, 0, 1); E.face(pf, 1, 0); E.dyn.add(pf);
  const pflag = E.flag('pl', 4, 1.5); pflag.position.set(0.4, 1.4, 0); pf.add(pflag);
  const lab = pops([
    { text: '4 июля 1610 · рассвет', pos: V(-34, 6, 0), t0: 0.3, t1: 5 },
    { text: '≈ 7 000 поляков', pos: V(-36, 4.5, -10), t0: 0.8, t1: 5, h: 1.1 },
    { text: '≈ 30 000 русских и шведов', pos: V(12, 5, -10), t0: 1.2, t1: 6, h: 1.1 },
    { text: 'удар гусар', pos: V(-6, 6, 0), t0: 3, t1: 8 },
    { text: 'наёмники Делагарди переходят к полякам', pos: V(2, 6, 18), t0: 12.5 },
    { text: 'путь на Москву открыт', pos: V(0, 8, 0), t0: 17.5 }
  ]);
  return {
    light: 'dusk', cam: { pos: [-14, 15, 40], tgt: [-2, 1.5, 2] }, len: 23,
    update(t, dt) {
      if (t > 0.8 && t < 3 && Math.random() < 0.25) { const m = inf[Math.floor(rnd(0, inf.length))]; if (m.mus) E.puff(m.p.localToWorld(V(0.4, 1.6, 1.3)), { size: 1, life: 1.6, rise: 0.4 }); }
      hus.forEach((o, i) => {
        const h = o.h; const charge = ease(seg(t, 2.5, 6.5));
        if (t < 6.5) { const p = o.home.clone().lerp(V(4 + (i % 3), 0, o.home.z * 0.85), charge); h.position.copy(p); E.face(h, 1, 0); t > 2.5 ? E.gallop(h, t, 12) : E.stand(h); h.userData.man.userData.armR.rotation.x = t > 2.5 ? -0.15 : -1.4;
          if (t > 2.6 && Math.random() < 0.08) E.puff(h.position.clone().add(V(-1, 0.3, 0)), { color: 0x9a8a6a, size: 1.2, life: 1, rise: 0.4 }); }
        else if (t < 17) { const w = V(o.wander.x + Math.sin(t * 0.6 + o.ph) * 3, 0, o.wander.z + Math.cos(t * 0.5 + o.ph) * 3); const d = w.clone().sub(h.position); h.position.addScaledVector(d, Math.min(1, dt * 1.2)); if (d.length() > 0.3) E.face(h, d.x, d.z); E.gallop(h, t, 8, 0.5); E.fight(h.userData.man, t, 8); }
        else { const reg = V(-2 + (i % 4) * 2.5, 0, -8 + Math.floor(i / 4) * 4); const d = reg.clone().sub(h.position); h.position.addScaledVector(d, Math.min(1, dt * 1.5)); if (d.length() > 0.4) { E.face(h, d.x, d.z); E.gallop(h, t, 9, 0.5); } else { E.stand(h); E.face(h, 1, 0); } h.userData.man.userData.armR.rotation.x = -1.5; }
      });
      { const k = ease(seg(t, 3, 7.5)); pf.position.set(-38 + k * 34, 0, 1); k < 1 && t > 3 ? E.gallop(pf, t) : E.stand(pf); E.waveFlag(pflag, t); }
      inf.forEach(o => {
        const p = o.p;
        if (t > o.fallT) { E.fall(p, seg(t, o.fallT, o.fallT + 0.7)); return; }
        if (t < 6.3) { E.idle(p, t); if (o.mus) p.userData.armR.rotation.x = -1.4; }
        else if (t < o.flee) { E.fight(p, t); p.position.x = o.home.x + Math.sin(t * 2 + p.userData.phase) * 0.3; }
        else { p.position.x += dt * 7; E.face(p, 1, rnd(-0.1, 0.1)); E.walk(p, t, 14, 0.8); }
      });
      ruf.forEach((f, i) => { E.waveFlag(f, t); if (t > 12) f.rotation.z = -1.2 * seg(t, 12 + i, 13.5 + i); });
      swe.forEach((o, i) => { const k = ease(seg(t, 12.5 + i * 0.1, 18)); const tgt = V(-10 + (i % 4) * 1.6, 0, 16 + Math.floor(i / 4) * 2); o.p.position.lerpVectors(o.home, tgt, k); if (k > 0 && k < 1) { E.face(o.p, -1, 0); E.walk(o.p, t); } else E.idle(o.p, t); });
      { const k = ease(seg(t, 12.5, 18)); swf.position.set(13 - k * 22, 0, 15); E.waveFlag(swf, t); if (t > 12.5 && swf.userData.kind !== 'white') { E.setFlag(swf, 'white'); swf.userData.kind = 'white'; } }
      lab(t);
    }
  };
};

/* ================== Кремль (общий строитель) ================== */
function kremlin(o = {}) {
  E.dyn.add(E.box(70, 0.1, 30, '#9a8f7a', 0, 0.05, 14));
  for (const [x0, x1] of [[-26, -2.4], [2.4, 26]]) { const w = E.wallSeg(x1 - x0, 5, 2, '#a33a2a', '#922f22'); w.position.set((x0 + x1) / 2, 0, 0); E.dyn.add(w); }
  for (const x of [-26, 26]) { const t = E.tower({ round: true, w: 3.4, h: 7.5, c: '#a33a2a', roof: '#2f4f3a', roofH: 4 }); t.position.set(x, 0, 0); E.dyn.add(t); }
  for (const x of [-14, 14]) { const t = E.tower({ w: 3, h: 7, c: '#a33a2a', roof: '#2f4f3a', tent: true, roofH: 3.5 }); t.position.set(x, 0, 0); E.dyn.add(t); }
  const sp = E.tower({ w: 4.6, h: 10, c: '#a33a2a', roof: '#2f4f3a', tent: true, roofH: 6, star: false }); E.dyn.add(sp);
  E.dyn.add(E.box(2.2, 3.2, 0.2, '#1a1210', 0, 1.6, 2.35));
  E.dyn.add(E.box(2.6, 2.6, 0.12, '#efe6d2', 0, 7.4, 2.32)); E.dyn.add(E.cyl(0.9, 0.1, '#1d2a4a', 0, 7.4, 2.4));
  const c1 = E.church({ w: 6, h: 6, five: true }); c1.position.set(-8, 0, -12); E.dyn.add(c1);
  const c2 = E.church({ w: 5, h: 5.5, five: true, gold: false }); c2.position.set(8, 0, -13); E.dyn.add(c2);
  const iv = new T.Group(); iv.position.set(0, 0, -18); E.dyn.add(iv);
  [[2.2, 5], [1.8, 4.5], [1.4, 4], [1.1, 3]].reduce((y, [r, h]) => { iv.add(E.cyl(r, h, '#efe9dc', 0, y + h / 2, 0)); return y + h; }, 0);
  const d = E.mesh(E.G.onion, E.GOLD(), 0, 17.4, 0); d.scale.set(2.2, 2.6, 2.2); iv.add(d);
  const fl = E.flag(o.flag || 'ru', 4, 2); fl.position.set(0, 10 + 6 + 2.2, 0); E.dyn.add(fl);
  for (let i = 0; i < 10; i++) { const tr = E.tree(rnd(1.2, 1.7)); tr.position.set(rnd(-60, 60), 0, rnd(-45, -26)); E.dyn.add(tr); }
  return { flag: fl, gateZ: 2.4 };
}

/* ================== 6. 1610: гарнизон входит в Кремль ================== */
S.kremlin1610 = function () {
  E.light('day'); E.ground('#8a8656');
  const K = kremlin({ flag: 'ru' });
  const col = [];
  for (let i = 0; i < 26; i++) {
    const mounted = i % 7 === 0;
    const o = mounted ? E.rider({ body: '#b3202a', hat: 'helmet', wings: true }, '#3a2618') : E.person({ body: i % 3 ? '#b3202a' : '#efe6d2', hat: 'helmet', weapon: i % 2 ? 'pike' : 'musket' });
    E.dyn.add(o); col.push({ o, mounted, lane: (i % 2 ? 0.6 : -0.6), d: i * 1.1 });
  }
  const cf = E.flag('pl', 4.5, 1.6); E.dyn.add(cf);
  const boy = [];
  ['#8e1f1f', '#2f5d3a', '#7a5a1d', '#4a2f5a', '#1f4a5a'].forEach((c, i) => { const p = E.person({ body: c, robe: true, hat: 'boyar', beard: i % 2 ? '#3a2a1c' : '#a89a8a' }); p.position.set(6 + i * 1.7, 0, 9 + (i % 2)); E.face(p, -1, -0.3); E.dyn.add(p); boy.push(p); });
  const coin = E.coin(1.6); coin.position.set(-12, 9, 8); E.dyn.add(coin);
  const cg = new T.PointLight(0xffffff, 1.5, 12, 2); cg.position.set(-12, 9, 11); E.dyn.add(cg);
  const lab = pops([
    { text: 'август 1610 · Москва присягает Владиславу', pos: V(0, 15.5, 4), t0: 0.5, h: 1.3 },
    { text: 'копейка «Владислав Жигимонтович»', pos: V(-12, 11.6, 8), t0: 3, h: 1 },
    { text: 'Семибоярщина', pos: V(9.5, 3.6, 9.5), t0: 5, h: 0.9 },
    { text: 'осень 1610 · польский гарнизон в Кремле', pos: V(0, 13.8, 4), t0: 12, h: 1.1 }
  ]);
  return {
    light: 'day', cam: { pos: [16, 11, 36], tgt: [-1, 4.5, 2] }, len: 30,
    update(t, dt) {
      col.forEach(c => { const z = 44 - (t - c.d) * 2.4; c.o.visible = z > 2 && z < 46; c.o.position.set(c.lane, 0, z); E.face(c.o, 0, -1); c.mounted ? E.gallop(c.o, t, 5, 0.35) : E.walk(c.o, t, 7); });
      { const z = 46 - t * 2.4; cf.visible = z > 2; cf.position.set(1.3, 0, z); E.waveFlag(cf, t); }
      boy.forEach((p, i) => E.bow(p, t + i * 0.4, 0.9));
      coin.rotation.y = t * 0.9; coin.rotation.x = PI / 2 + Math.sin(t) * 0.2; coin.position.y = 9 + Math.sin(t * 1.5) * 0.3;
      if (t > 13 && K.flag.userData.kind !== 'pl') { E.setFlag(K.flag, 'pl'); K.flag.userData.kind = 'pl'; }
      E.waveFlag(K.flag, t); lab(t);
    }
  };
};

/* ================== 7. Шуйский едет в Варшаву ================== */
S.mapShuisky = function () {
  E.light('map'); E.showCities(['Москва', 'Смоленск', 'Варшава', 'Гостынин', 'Вильно', 'Клушино']);
  const r = E.route(['Москва', 'Клушино', 'Смоленск', [27.6, 53.9], [24, 52.6], 'Варшава'], { color: '#7a1d1d' });
  const r2 = E.route(['Варшава', 'Гостынин'], { color: '#4a3a2a', r: 0.14 });
  const car = E.carriage(); car.scale.setScalar(1.1); E.dyn.add(car);
  const esc = []; for (let i = 0; i < 4; i++) { const h = E.rider({ body: '#b3202a', hat: 'helmet', wings: true }, i % 2 ? '#3a2618' : '#e3ddd2'); h.scale.setScalar(0.7); E.dyn.add(h); esc.push(h); }
  const wa = P('Варшава');
  const castle = new T.Group(); castle.position.copy(wa).add(V(2.4, 0, -1.5)); E.dyn.add(castle);
  castle.add(E.box(5, 2.2, 3, '#c96a4a', 0, 1.1, 0)); const ct = E.tower({ w: 1.4, h: 4, c: '#c96a4a', roof: '#3e5a3e' }); ct.position.set(0, 0, 0); castle.add(ct);
  const king = E.person({ body: '#7a1d1d', robe: true, hat: 'crown', cape: '#f2efe6', beard: '#5a3a24', scale: 1.1 }); king.position.copy(wa).add(V(-1.2, 0, 2.2)); king.visible = false; E.dyn.add(king);
  const shu = E.person({ body: '#5b4a2a', robe: true, hat: 'boyar', beard: '#9a8a7a', scale: 1.0 }); shu.visible = false; E.dyn.add(shu);
  const lab = pops([
    { text: '1610 · свергнутый царь в плену у Жолкевского', pos: P('Москва', 3.5), t0: 0.4, t1: 6 },
    { text: 'мимо павшего Смоленска', pos: P('Смоленск', 3.5), t0: 5.5, t1: 10 },
    { text: '29.10.1611 · поклон королю на сейме', pos: wa.clone().add(V(0, 5.5, 0)), t0: 12.5 },
    { text: '1612 · умер в Гостынинском замке', pos: P('Гостынин', 3.2).add(V(-3, 0, 0)), t0: 16 }
  ]);
  return {
    light: 'map', map: true, cam: mapCam(37, 55.6, 22, 24), len: 21,
    update(t) {
      const k = ease(seg(t, 0.5, 12)); r.set(k);
      car.position.copy(r.at(k)); const tg = r.tan(k); car.rotation.y = Math.atan2(tg.x, tg.z);
      car.userData.wheels.forEach(w => w.rotation.x = -t * 6 * (k < 1)); car.userData.horses.forEach(h => k < 1 ? E.gallop(h, t, 9, 0.6) : E.stand(h));
      car.visible = t < 12.6;
      esc.forEach((h, i) => { const kk = Math.max(0, k - 0.012 * (i + 1)); h.position.copy(r.at(kk)).add(V(i % 2 ? 1.1 : -1.1, 0, 0)); const a = r.tan(kk); h.rotation.y = Math.atan2(a.x, a.z); k < 1 ? E.gallop(h, t) : E.stand(h); });
      if (t < 12) { const p = car.position; E.setCam([p.x + 4, 24, p.z + 26], [p.x, 0, p.z]); }
      else E.setCam([wa.x + 4, 20, wa.z + 22], [wa.x, 0, wa.z]);
      king.visible = shu.visible = t > 12.4;
      if (shu.visible) { shu.position.copy(wa).add(V(-1.2, 0, 4.4)); E.face(shu, 0, -1); E.bow(shu, t * 1.4, 1); E.idle(king, t); E.face(king, 0, 1); }
      r2.set(seg(t, 15, 16.5));
      lab(t);
    }
  };
};

/* ================== 8. 1612: ополчение и сдача гарнизона ================== */
S.kremlin1612 = function () {
  E.light('dusk'); E.ground('#6e6a4a');
  const K = kremlin({ flag: 'pl' });
  [[-20, 18], [-30, 10], [24, 20], [-12, -8], [14, -6], [30, 6]].forEach(([x, z], i) => { const h = E.hut('#3a2c22', '#2a201a', 1.1); h.position.set(x, 0, z); E.dyn.add(h); E.fire(V(x, 1.5, z), 1.1 + (i % 2) * 0.4); });
  const def = [];
  for (let i = 0; i < 10; i++) { const x = -22 + i * 4.6 + (Math.abs(-22 + i * 4.6) < 3 ? 3 : 0); const p = E.person({ body: '#b3202a', hat: 'helmet', weapon: 'musket' }); p.position.set(x, 5, 0.3); p.userData.baseY = 5; E.dyn.add(p); def.push(p); }
  const mil = [];
  for (let i = 0; i < 30; i++) {
    const mounted = i % 8 === 0;
    const o = mounted ? E.rider({ body: '#5b5b5b', hat: 'helmet', weapon: 'sabre', beard: '#3a2a1c' }, '#3a2618') : E.person({ body: ['#8e1f1f', '#2f5d3a', '#7a5a1d', '#5b4a2a'][i % 4], robe: i % 3 === 0, hat: 'cap', hatColor: '#4a3021', weapon: ['axe', 'pike', 'sabre'][i % 3], beard: '#3a2a1c' });
    const home = V(-14 + (i % 10) * 3.1, 0, 40 + Math.floor(i / 10) * 3); o.position.copy(home); E.dyn.add(o);
    mil.push({ o, mounted, home, front: V(home.x * 0.7, 0, 9 + Math.floor(i / 10) * 2.5) });
  }
  const mf = [E.flag('ru', 5, 2), E.flag('ru', 5, 2)]; mf.forEach(f => E.dyn.add(f));
  const sally = [];
  for (let i = 0; i < 7; i++) { const p = E.person({ body: '#b3202a', hat: 'helmet', weapon: 'sabre' }); p.visible = false; E.dyn.add(p); sally.push({ p, x: -3 + i, fallT: 9 + i * 0.5 }); }
  const pris = [];
  for (let i = 0; i < 10; i++) { const p = E.person({ body: i % 2 ? '#b3202a' : '#efe6d2', hat: 'helmet' }); p.visible = false; E.dyn.add(p); pris.push(p); }
  const lab = pops([
    { text: 'март 1611 · Москва горит', pos: V(-22, 7, 16), t0: 0.4, t1: 7 },
    { text: 'ополчение Минина и Пожарского', pos: V(0, 9, 18), t0: 1.5, t1: 10, h: 1.2 },
    { text: 'октябрь 1612 · гарнизон сдаётся', pos: V(0, 14.5, 6), t0: 14 },
    { text: '→ праздник 4 ноября', pos: V(0, 12.7, 6), t0: 16, h: 1.1 }
  ]);
  let swapped = false;
  return {
    light: 'dusk', cam: { pos: [-22, 17, 54], tgt: [0, 4, 6] }, len: 24,
    update(t, dt) {
      mil.forEach((m, i) => {
        const k = ease(seg(t, 1, 7)); const p = m.home.clone().lerp(m.front, k); const o = m.o; o.position.copy(p); E.face(o, 0, -1);
        if (k < 1) { m.mounted ? E.gallop(o, t, 8, 0.5) : E.walk(o, t, 9); }
        else if (t < 13) { m.mounted ? E.stand(o) : E.fight(o, t); }
        else { m.mounted ? E.stand(o) : E.cheer(o, t); }
      });
      mf.forEach((f, i) => { f.position.copy(mil[3 + i * 4].o.position).add(V(0.7, 0, 0.4)); E.waveFlag(f, t); });
      def.forEach((p, i) => { if (t < 12) { p.userData.armR.rotation.x = -1.4; E.face(p, 0, 1); if (Math.random() < 0.01) E.puff(p.localToWorld(V(0.4, 1.6, 1.3)), { size: 0.9, life: 1.3, rise: 0.4 }); } p.visible = t < 13.5; });
      sally.forEach(s => { const p = s.p; p.visible = t > 6 && t < 14.5; if (!p.visible) return; if (t > s.fallT) { E.fall(p, seg(t, s.fallT, s.fallT + 0.7)); return; } const k = seg(t, 6, 8); p.position.set(s.x, 0, 2.5 + k * 5); E.face(p, 0, 1); k < 1 ? E.walk(p, t) : E.fight(p, t); });
      { const k = seg(t, 13, 14.5), k2 = seg(t, 14.5, 16); K.flag.position.y = 18.2 - k * 6 + k2 * 6; if (k >= 1 && !swapped) { swapped = true; E.setFlag(K.flag, 'ru'); K.flag.userData.kind = 'ru'; } E.waveFlag(K.flag, t); }
      pris.forEach((p, i) => { const t0 = 15.5 + i * 0.6; p.visible = t > t0; if (!p.visible) return; const z = 2.4 + (t - t0) * 1.6; p.position.set(-1 + (z > 6 ? (z - 6) * 0.9 : 0) + (i % 2) * 0.1, 0, Math.min(z, 6) + (z > 6 ? 0 : 0)); if (z > 6) p.position.z = 6; E.face(p, z > 6 ? 1 : 0, z > 6 ? 0 : 1); E.walk(p, t, 5, 0.35); p.rotation.x = 0.3; });
      lab(t);
    }
  };
};

/* ================== 9. 1618: ночной штурм Арбатских ворот ================== */
S.arbat = function () {
  E.light('night'); E.ground('#2c3326');
  const w1 = E.wallSeg(24, 5.5, 2, '#d9d2c2', '#c9c2b2'); w1.position.set(-15, 0, 0); E.dyn.add(w1);
  const w2 = E.wallSeg(24, 5.5, 2, '#d9d2c2', '#c9c2b2'); w2.position.set(15, 0, 0); E.dyn.add(w2);
  const gt = E.tower({ w: 6, h: 9, c: '#d9d2c2', roof: '#3a3a44', roofH: 4.5 }); E.dyn.add(gt);
  E.dyn.add(E.box(2.6, 3.6, 0.2, '#3a2416', 0, 1.8, 3.05));
  for (const x of [-27, 27]) { const t = E.tower({ round: true, w: 3.2, h: 7, c: '#d9d2c2', roof: '#3a3a44' }); t.position.set(x, 0, 0); E.dyn.add(t); }
  const torches = [];
  [-10, -4, 4, 10, -18, 18].forEach(x => { const l = new T.PointLight(0xff8a3a, 1.6, 14, 2); l.position.set(x, 7, 1.5); E.dyn.add(l); E.fire(V(x, 6.2, 1), 0.35); torches.push(l); });
  const def = [];
  for (let i = 0; i < 10; i++) { const x = -24 + i * 5.2; if (Math.abs(x) < 3.5) continue; const p = E.person({ body: i % 2 ? '#8e1f1f' : '#2f5d3a', robe: true, hat: 'cap', weapon: i % 3 ? 'musket' : 'pike', beard: '#3a2a1c' }); p.position.set(x, 5.5, 0.4); p.userData.baseY = 5.5; E.face(p, 0, 1); E.dyn.add(p); def.push(p); }
  const att = [], ladders = [];
  [-16, -8, 8, 16].forEach((lx, li) => {
    const L = new T.Group(); for (const s of [-0.35, 0.35]) L.add(E.box(0.1, 6.6, 0.1, '#6b4a2c', s, 3.3, 0)); for (let r = 0; r < 9; r++) L.add(E.box(0.7, 0.07, 0.07, '#6b4a2c', 0, 0.5 + r * 0.7, 0));
    L.position.set(lx, 0, 3.6); L.rotation.x = -0.4; L.visible = false; E.dyn.add(L); ladders.push(L);
    for (let j = 0; j < 3; j++) { const p = E.person({ body: (li + j) % 2 ? '#b3202a' : '#2c4f8a', hat: j === 1 ? 'cap' : 'helmet', weapon: 'sabre' }); E.dyn.add(p); att.push({ p, lx, li, j, fallT: j === 0 ? 9.5 + li * 0.6 : (j === 1 && li % 2 ? 11 + li * 0.3 : 1e9), start: V(lx + rnd(-2, 2), 0, 34 + j * 2.5) }); }
  });
  const crowd = [];
  for (let i = 0; i < 10; i++) { const p = E.person({ body: i % 2 ? '#b3202a' : '#2c4f8a', hat: 'helmet', weapon: 'pike' }); const s = V(-6 + i * 1.4, 0, 30 + (i % 2) * 2); p.position.copy(s); E.dyn.add(p); crowd.push({ p, s }); }
  let petard = false, cannonNext = 4;
  const lab = pops([
    { text: 'ночь на 1 октября 1618 · Арбатские ворота', pos: V(0, 15, 3), t0: 0.4, h: 1.3 },
    { text: 'петарда у ворот', pos: V(0, 6, 8), t0: 7.6, t1: 11, h: 1 },
    { text: 'штурм отбит → Деулинское перемирие', pos: V(0, 13, 3), t0: 14.5, h: 1.2 }
  ]);
  return {
    light: 'night', cam: { pos: [17, 10, 34], tgt: [0, 3.5, 4] }, len: 22,
    update(t, dt) {
      torches.forEach((l, i) => l.intensity = 1.4 + Math.sin(t * 11 + i) * 0.25 + Math.random() * 0.2);
      ladders.forEach((L, i) => L.visible = t > 5.4 + i * 0.3 && t < 15);
      att.forEach(a => {
        const p = a.p, walkEnd = 5 + a.li * 0.3 + a.j * 0.5, climbS = walkEnd + a.j * 1.4, climbE = climbS + 2.8, retreat = 13.5;
        if (t > a.fallT) { const k = seg(t, a.fallT, a.fallT + 0.8); if (!a.fy) a.fy = p.position.y; p.position.y = a.fy * (1 - k * k); p.position.z = 3.2 + k * 3; p.userData.baseY = p.position.y; E.fall(p, k); return; }
        if (t < walkEnd) { p.position.lerpVectors(a.start, V(a.lx, 0, 6.2), seg(t, 0.5, walkEnd)); E.face(p, 0, -1); E.walk(p, t, 11); }
        else if (t < retreat) { const k = seg(t, climbS, climbE) * (a.j === 2 ? 0 : 1); p.position.set(a.lx, k * 5, 6.2 - k * 2.3); E.face(p, 0, -1); if (k > 0 && k < 1) { p.userData.armL.rotation.x = p.userData.armR.rotation.x = -2.6 + Math.sin(t * 8) * 0.3; } else E.fight(p, t); }
        else { const k = seg(t, retreat, retreat + 5); p.position.set(a.lx + k * 2, Math.max(0, p.position.y - dt * 6), 4 + k * 32); E.face(p, 0, 1); E.walk(p, t, 12); }
      });
      crowd.forEach(c => { const k = ease(seg(t, 1, 7)) * (1 - ease(seg(t, 13.5, 19))); c.p.position.lerpVectors(c.s, V(c.s.x, 0, 13), k); E.face(c.p, 0, t < 13.5 ? -1 : 1); (k > 0.02 && k < 0.98) ? E.walk(c.p, t) : E.fight(c.p, t, 6); });
      if (t > 8 && !petard) { petard = true; E.burst(V(0, 1.5, 3.4), 16, 2.2); }
      if (t > cannonNext && t < 15) { cannonNext = t + rnd(1.1, 2); const from = V(rnd(-2, 2), 8.5, 3); const to = V(rnd(-10, 10), 0.3, rnd(14, 26)); E.shoot(from, to, 1.0, 3); }
      def.forEach(p => { if (t < 15) { p.userData.armR.rotation.x = -1.4; if (Math.random() < 0.012) E.puff(p.localToWorld(V(0.4, 1.6, 1.3)), { color: 0xffd27a, add: true, size: 0.9, life: 0.3 }); } else E.cheer(p, t); });
      lab(t);
    }
  };
};

/* ================== 10. Колонна Сигизмунда ================== */
S.column = function () {
  E.light('snow'); E.ground('#cfd4d8');
  E.dyn.add(E.box(50, 0.1, 50, '#b7ab98', 0, 0.05, 0));
  const cols = ['#d9a35f', '#c45a3c', '#e7d2a0', '#8fae8a', '#d97a5a', '#e8c07a', '#b0c4d8', '#d4a5a5'];
  for (let i = 0; i < 11; i++) { const a = PI * 1.05 + i / 10 * PI * 0.75; const h = E.house(cols[i % cols.length], 1.2); h.position.set(Math.cos(a) * 20, 0, Math.sin(a) * 20); E.face(h, -h.position.x, -h.position.z); E.dyn.add(h); }
  const castle = new T.Group(); castle.position.set(16, 0, -8); castle.rotation.y = -0.9; E.dyn.add(castle);
  castle.add(E.box(16, 7, 4, '#c96a4a', 0, 3.5, 0)); const ct = E.tower({ w: 3.2, h: 13, c: '#c96a4a', roof: '#3e5a3e', roofH: 4 }); ct.position.set(0, 0, 0.6); castle.add(ct);
  castle.add(E.box(1.6, 1.6, 0.1, '#efe6d2', 0, 10, 2.25));
  const base = new T.Group(); E.dyn.add(base);
  [[5, 0.5], [4, 0.5], [3, 0.5]].reduce((y, [w, h]) => { base.add(E.box(w, h, w, '#bdb3a2', 0, y + h / 2, 0)); return y + h; }, 0);
  base.add(E.box(2.2, 3, 2.2, '#cfc6b4', 0, 3, 0));
  const shaft = new T.Group(); shaft.position.y = 4.5; E.dyn.add(shaft);
  const sm = E.cyl(0.6, 12, '#b07766', 0, 6, 0); shaft.add(sm);
  shaft.add(E.box(1.5, 0.6, 1.5, '#5d6a57', 0, 12.3, 0));
  const king = E.person({ body: '#5d6a57', robe: true, hat: 'crown', cape: '#4d5a47', weapon: 'sabre', beard: '#4d5a47', scale: 1.5 });
  king.traverse(m => { if (m.isMesh) m.material = E.M('#5d6a57', { metalness: 0.6, roughness: 0.45 }); });
  king.position.y = 12.6; shaft.add(king);
  const crossG = new T.Group(); crossG.position.y = -0.74; king.userData.armL.add(crossG); crossG.add(E.box(0.06, 1.8, 0.06, E.GOLD(), 0, 0.7, 0)); crossG.add(E.box(0.6, 0.06, 0.06, E.GOLD(), 0, 1.25, 0));
  king.userData.armL.rotation.x = -0.5;
  const birds = [];
  for (let i = 0; i < 9; i++) { const b = new T.Group(); b.add(E.box(0.25, 0.2, 0.5, '#7a7f88')); const w1 = E.box(0.6, 0.04, 0.3, '#8a8f98', -0.35, 0, 0), w2 = E.box(0.6, 0.04, 0.3, '#8a8f98', 0.35, 0, 0); b.add(w1, w2); b.userData = { w1, w2, r: rnd(5, 9), h: rnd(10, 17), sp: rnd(0.4, 0.8), ph: rnd(0, 6) }; E.dyn.add(b); birds.push(b); }
  const people = [];
  for (let i = 0; i < 10; i++) { const p = E.person({ body: ['#2f3f5a', '#5a2f2f', '#3a4a3a', '#6a5a3a'][i % 4], robe: i % 2 === 0, hat: 'cap', hatColor: '#3a2a1c' }); const a = rnd(0, PI * 2), r = rnd(6, 12); p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.userData.a = a; p.userData.r = r; E.dyn.add(p); people.push(p); }
  const snow = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85 }));
  const sp = new Float32Array(1500 * 3); for (let i = 0; i < 1500; i++) { sp[i * 3] = rnd(-30, 30); sp[i * 3 + 1] = rnd(0, 30); sp[i * 3 + 2] = rnd(-30, 30); }
  snow.geometry.setAttribute('position', new T.BufferAttribute(sp, 3)); E.dyn.add(snow);
  let boom = false;
  const lab = pops([
    { text: '30 апреля 1632 · король умер', pos: V(-6, 6, 6), t0: 0.3, t1: 5, h: 1.1 },
    { text: '1644 · сын ставит Колонну Сигизмунда', pos: V(0, 21, 0), t0: 4.5, t1: 13 },
    { text: 'легенда: опустит саблю — быть беде', pos: V(0, 22.5, 0), t0: 9, t1: 13, h: 1 },
    { text: '1944 · колонну взорвали', pos: V(0, 9, 4), t0: 13.5, t1: 18 },
    { text: '1949 · восстановлена — стоит и сейчас', pos: V(0, 21, 0), t0: 18.5 }
  ]);
  return {
    light: 'snow', cam: { pos: [12, 9, 25], tgt: [0, 8, 0] }, len: 26,
    update(t, dt) {
      const g1 = ease(seg(t, 0.5, 2.5)); base.scale.y = Math.max(0.01, g1);
      const g2 = ease(seg(t, 2.5, 5.5)), r2 = ease(seg(t, 18.5, 21));
      const fallK = ease(seg(t, 13.5, 15.5));
      shaft.scale.y = Math.max(0.01, t < 13 ? g2 : (t < 18.5 ? 1 : 1));
      king.visible = t > 5.2;
      if (t < 13.5) { shaft.rotation.z = 0; shaft.position.set(0, 4.5, 0); king.position.y = 12.6 + (1 - ease(seg(t, 5.2, 7))) * 6; }
      else if (t < 18.5) { shaft.rotation.z = -fallK * (PI / 2 - 0.05); shaft.position.set(fallK * 1.5, 4.5 - fallK * 4.0, 0); }
      else { shaft.rotation.z = -(1 - r2) * (PI / 2 - 0.05); shaft.position.set((1 - r2) * 1.5, 4.5 - (1 - r2) * 4.0, 0); }
      if (t > 13.5 && !boom) { boom = true; E.burst(V(0, 5, 0), 20, 2.6); }
      const sabreDown = seg(t, 9.5, 10.8) * (1 - seg(t, 11.8, 12.8));
      king.userData.armR.rotation.x = -1.4 + sabreDown * 1.3;
      birds.forEach(b => { const u = b.userData; const a = t * u.sp + u.ph; b.position.set(Math.cos(a) * u.r, u.h + Math.sin(t * 2 + u.ph) * 0.5, Math.sin(a) * u.r); b.rotation.y = -a; u.w1.rotation.z = Math.sin(t * 14 + u.ph) * 0.6; u.w2.rotation.z = -Math.sin(t * 14 + u.ph) * 0.6; });
      people.forEach(p => { p.userData.a += dt * 0.05; p.position.set(Math.cos(p.userData.a) * p.userData.r, 0, Math.sin(p.userData.a) * p.userData.r); E.face(p, -Math.sin(p.userData.a), Math.cos(p.userData.a)); E.walk(p, t, 5, 0.4); });
      const pp = snow.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { let y = pp.array[i * 3 + 1] - dt * 2.2; if (y < 0) y = 30; pp.array[i * 3 + 1] = y; pp.array[i * 3] += Math.sin(t + i) * dt * 0.3; } pp.needsUpdate = true;
      lab(t);
    }
  };
};

/* ================== 11. Смоленская война и Поляновский мир ================== */
S.mapPolyanovka = function () {
  E.light('map'); E.showCities(['Москва', 'Смоленск', 'Варшава', 'Вильно', 'Поляновка', 'Мереч']);
  const rr = E.route(['Москва', 'Клушино', [33.2, 55.0], 'Смоленск'], { color: '#2f5d3a' });
  const pr = E.route(['Варшава', [23.5, 53.3], 'Вильно', [28.5, 54.9], 'Смоленск'], { color: '#b3202a', r: 0.3 });
  const dr = E.route(['Варшава', [22.5, 53.3], 'Мереч'], { color: '#2a2a2a', r: 0.14 });
  const ru = E.armyToken({ body: '#2f5d3a', robe: true, hat: 'cap', flag: 'ru', s: 0.95, n: 6 }); E.dyn.add(ru);
  const pl = E.armyToken({ body: '#b3202a', flag: 'pl', s: 1.0, n: 6 }); E.dyn.add(pl);
  const sm = P('Смоленск'), ringT = [];
  for (let i = 0; i < 8; i++) { const p = E.person({ body: '#b3202a', hat: 'helmet', weapon: 'pike', scale: 0.9 }); p.visible = false; E.dyn.add(p); ringT.push(p); }
  const cap = E.monomakh(0.8); E.dyn.add(cap);
  const scr = E.scroll(['ОТКАЗ', 'от титула', '«царь', 'московский»', '1634'], 1.6); E.dyn.add(scr); scr.visible = false;
  const coins = []; for (let i = 0; i < 12; i++) { const c = E.cyl(0.6, 0.18, E.GOLD(), 0, 0, 0); c.visible = false; E.dyn.add(c); coins.push(c); }
  const pol = P('Поляновка'), mer = P('Мереч');
  const crossM = new T.Group(); crossM.add(E.box(0.25, 2.4, 0.25, '#222', 0, 1.2, 0)); crossM.add(E.box(1.2, 0.25, 0.25, '#222', 0, 1.7, 0)); crossM.position.copy(mer); crossM.visible = false; E.dyn.add(crossM);
  const lab = pops([
    { text: '1632 · армия Шеина осаждает Смоленск', pos: P('Москва', 4).add(V(-6, 0, 3)), t0: 0.4, t1: 8 },
    { text: '1633 · Владислав идёт на выручку', pos: E.ll(25.5, 52.6, 3.5), t0: 4.5, t1: 12 },
    { text: 'февраль 1634 · Шеин капитулировал', pos: P('Смоленск', 5), t0: 10, t1: 14 },
    { text: 'Поляновский мир · 20 000 рублей', pos: pol.clone().add(V(4, 7.5, 0)), t0: 13.5, t1: 19.5 },
    { text: '20 мая 1648 · умер в Мерече', pos: mer.clone().add(V(0, 4, 0)), t0: 19.5 }
  ]);
  return {
    light: 'map', map: true, cam: mapCam(30, 54.8, 50, 44), len: 25,
    update(t) {
      const k1 = ease(seg(t, 0.5, 4.5)); rr.set(k1); const a = rr.at(Math.min(k1, 0.93)); ru.position.copy(a); const ta = rr.tan(k1); ru.rotation.y = Math.atan2(ta.x, ta.z);
      ru.userData.men.forEach(m => k1 < 1 ? E.walk(m, t) : (t < 10 ? E.fight(m, t, 5) : E.idle(m, t))); E.waveFlag(ru.userData.flag, t);
      if (t > 11 && ru.userData.flag.userData.kind !== 'white') { E.setFlag(ru.userData.flag, 'white'); ru.userData.flag.userData.kind = 'white'; }
      const k2 = ease(seg(t, 4.5, 9.5)); pr.set(k2); pl.position.copy(pr.at(Math.min(k2, 0.9))); const tb = pr.tan(k2); pl.rotation.y = Math.atan2(tb.x, tb.z);
      pl.userData.men.forEach(m => k2 < 1 ? E.walk(m, t) : E.idle(m, t)); E.waveFlag(pl.userData.flag, t);
      ringT.forEach((p, i) => { const k = ease(seg(t, 9.5, 11.5)); p.visible = t > 9.5; const ang = i / 8 * PI * 2; const R = 7 - k * 3.6; p.position.copy(ru.position).add(V(Math.cos(ang) * R, 0, Math.sin(ang) * R)); E.face(p, -Math.cos(ang), -Math.sin(ang)); k < 1 ? E.walk(p, t) : E.idle(p, t); });
      cap.position.copy(P('Москва', 5 + Math.sin(t * 2) * 0.3)); cap.rotation.y = t * 0.6;
      if (t > 15) { const k = seg(t, 15, 18); cap.position.lerp(pol.clone().setY(3), ease(k)); cap.scale.setScalar(0.8 * (1 - ease(seg(t, 17, 19)))); }
      scr.visible = t > 13.5 && t < 20; if (scr.visible) { scr.position.copy(pol).add(V(-1, 0.2, 0)); scr.scale.setScalar(1.6 * ease(seg(t, 13.5, 14.5))); scr.rotation.y = Math.sin(t) * 0.25; }
      coins.forEach((c, i) => { const t0 = 14.5 + i * 0.25; c.visible = t > t0 && t < 20; c.position.copy(pol).add(V(3, 0.1 + i * 0.2 + Math.max(0, 1 - (t - t0) * 2) * 4, 0.5)); });
      dr.set(seg(t, 19, 21)); crossM.visible = t > 20.5;
      if (t > 19 && !this.cb) { this.cb = true; const m = mapCam(24.5, 53.8, 30, 28); E.setCam(m.pos, m.tgt); }
      lab(t);
    }
  };
};

/* ================== 12. Пять фактов: музейный зал ================== */
S.facts = function (state) {
  E.light('hall');
  E.dyn.add(E.box(80, 0.2, 30, '#2a1f18', 0, -0.1, 0)); E.dyn.add(E.box(80, 16, 1, '#1f1712', 0, 8, -7));
  const X = [-16, -8, 0, 8, 16], objs = [];
  X.forEach((x, i) => {
    E.dyn.add(E.box(2.2, 2.2, 2.2, '#3a2a20', x, 1.1, 0)); E.dyn.add(E.box(2.4, 0.15, 2.4, E.GOLD(), x, 2.25, 0));
    const n = E.label(String(i + 1), { h: 0.9, bg: 'rgba(180,140,60,.9)', color: '#1a120c' }); n.position.set(x, 0.6, 1.25); E.dyn.add(n);
    const g = new T.Group(); g.position.set(x, 2.35, 0); E.dyn.add(g); objs.push(g);
  });
  { const tw = E.tower({ round: true, w: 1.7, h: 3.2, c: '#cbbd9f', roof: '#4a3a2a', roofH: 1.6 }); objs[0].add(tw); objs[0].add(E.box(0.5, 0.7, 0.1, '#141010', 0, 2.1, 0.85)); for (let k = -1; k <= 1; k++) objs[0].add(E.box(0.04, 0.7, 0.05, '#777', k * 0.15, 2.1, 0.9)); const c = E.crown(0.32); c.position.set(0, 5.4, 0); objs[0].add(c); objs[0].userData.spin = c; }
  { const g = objs[1]; g.add(E.box(1.4, 0.1, 1.4, '#3a2a1c', 0, 0.9, 0)); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [0, 0.6]]) g.add(E.box(0.06, 0.9, 0.06, '#3a2a1c', a, 0.45, b));
    const glass = new T.Mesh(new T.SphereGeometry(0.75, 20, 14), new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 })); glass.position.y = 1.75; g.add(glass);
    const liq = new T.Mesh(new T.SphereGeometry(0.55, 16, 10, 0, PI * 2, PI * 0.45, PI * 0.55), new T.MeshStandardMaterial({ color: 0x3ad06a, emissive: 0x1f8a3a, emissiveIntensity: 0.8 })); liq.position.y = 1.75; g.add(liq);
    const neck = E.cyl(0.12, 1.4, new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.4 }), 0.45, 2.7, 0); neck.rotation.z = -0.6; g.add(neck);
    const ingot = E.box(0.6, 0.25, 0.3, E.GOLD(), 0.9, 0.25, 0.4); g.add(ingot); g.userData.flame = V(0, 0.95, 0); const l = new T.PointLight(0x4aff7a, 1.6, 6, 2); l.position.set(0, 2, 0.6); g.add(l); g.userData.glow = l; }
  { const g = objs[2]; const ax = new T.Group(); ax.position.y = 1.6; g.add(ax); ax.add(E.cyl(0.07, 2.6, '#5b3d22', 0, 0, 0)); ax.add(E.box(0.7, 0.28, 0.28, E.M('#9aa0a8', { metalness: 0.8, roughness: 0.3 }), 0.2, 1.15, 0)); const sp = E.mesh(E.G.cone4, E.M('#9aa0a8', { metalness: 0.8, roughness: 0.3 }), -0.4, 1.15, 0); sp.scale.set(0.3, 0.6, 0.3); sp.rotation.z = PI / 2; ax.add(sp); ax.rotation.z = 0.4; g.userData.spin = ax; const c = E.crown(0.28); c.position.set(0.8, 0.15, 0.4); c.rotation.z = 0.5; g.add(c); }
  { const g = objs[3]; const sn = new T.Group(); sn.position.y = 0.2; g.add(sn); for (let k = 0; k < 26; k++) { const a = rnd(0, PI * 2), r = rnd(0, 0.25); const st = E.cyl(0.035, 2.6, E.GOLD(), Math.cos(a) * r, 1.3, Math.sin(a) * r); st.rotation.set(Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25); sn.add(st); } sn.add(E.cyl(0.3, 0.22, '#8f1c22', 0, 1.3, 0)); g.userData.spin = sn;
    const mask = new T.Mesh(new T.SphereGeometry(0.4, 12, 8, 0, PI), E.M('#efe6d2')); mask.position.set(1, 1.0, 0.3); mask.rotation.y = -0.5; g.add(mask); }
  { const g = objs[4]; const c = E.coin(0.95); c.position.y = 1.4; c.rotation.x = PI / 2; g.add(c); g.userData.spin = c; }
  const spot = new T.SpotLight(0xfff0d0, 3.2, 30, 0.45, 0.6, 1.2); spot.castShadow = false; E.dyn.add(spot); E.dyn.add(spot.target);
  let bub = 0;
  return {
    light: 'hall', cam: { pos: [-13, 4.2, 10], tgt: [-16, 3, 0] }, len: 1e9,
    update(t, dt) {
      const i = state.fact != null ? state.fact : Math.min(4, Math.floor(t / 6.4));
      if (state.onFact) state.onFact(i);
      const x = X[i]; E.setCam([x + 3.2, 4.4, 9.5], [x, 3.2, 0]);
      spot.position.set(x + 1, 11, 4); spot.target.position.set(x, 2.5, 0);
      objs.forEach((g, k) => { const s = g.userData.spin; if (s) s.rotation.y = t * (k === 4 ? 1.4 : 0.6); g.position.y = 2.35 + (k === i ? Math.sin(t * 2) * 0.08 : 0); });
      objs[4].userData.spin.rotation.x = PI / 2; objs[4].userData.spin.rotation.z = t * 1.2;
      bub += dt; if (bub > 0.12) { bub = 0; const g = objs[1]; const base = g.localToWorld(g.userData.flame.clone()); E.puff(base, { color: Math.random() < 0.5 ? 0xff8a2a : 0xffd05a, add: true, size: 0.35, life: 0.5, rise: 1.2 }); if (Math.random() < 0.5) E.puff(g.localToWorld(V(0.7, 3.3, 0)), { color: 0x7affa0, add: true, size: 0.3, life: 1.2, rise: 0.8 }); }
      objs[1].userData.glow.intensity = 1.4 + Math.sin(t * 7) * 0.3;
    }
  };
};

/* ================== 13. Итоговая карта пути ================== */
S.mapFinal = function () {
  E.light('map'); E.showCities('all');
  const r = E.route(['Грипсхольм', [19.6, 58], [19.2, 55.5], 'Гданьск', 'Варшава', [26, 54.2], 'Смоленск', 'Клушино', 'Москва'], { color: '#b3202a', r: 0.3 });
  const r2 = E.route(['Москва', 'Деулино'], { color: '#7a1d1d', r: 0.2 });
  const sg = E.person({ body: '#7a1d1d', robe: true, hat: 'crown', cape: '#f2efe6', scale: 1.4 }); sg.position.copy(P('Варшава')).add(V(-1.5, 0, 1.5)); E.dyn.add(sg);
  const wl = E.person({ body: '#1f3d6b', hat: 'crown', cape: '#8f1c22', scale: 1.3 }); wl.position.copy(P('Варшава')).add(V(1.2, 0, 1.5)); E.dyn.add(wl);
  const mo = P('Москва');
  E.dyn.add(E.box(2.4, 1, 2.4, '#5a3b26', mo.x, 0.5, mo.z + 2.5));
  const cap = E.monomakh(0.7); E.dyn.add(cap);
  const mi = E.person({ body: '#9b1b1b', robe: true, hat: null, cape: '#d6a93c', scale: 1.3 }); mi.position.set(mo.x, 1, mo.z + 2.5); mi.visible = false; E.dyn.add(mi);
  const lab = pops([
    { text: '1566', pos: P('Грипсхольм', 3), t0: 0.6, h: 1.4 }, { text: '1587', pos: P('Гданьск', 3), t0: 1.8, h: 1.4 },
    { text: '1609–1611', pos: P('Смоленск', 3.2), t0: 3.4, h: 1.4 }, { text: '1610', pos: P('Клушино', 3.6), t0: 4.2, h: 1.4 },
    { text: '1610–1612', pos: P('Москва', 7), t0: 5, h: 1.4 }, { text: '1618', pos: P('Деулино', 3.2), t0: 6.2, h: 1.4 },
    { text: 'Вазы', pos: P('Варшава', 4.6), t0: 1, h: 1.5 }, { text: '1613 · Романовы', pos: mo.clone().add(V(0, 9, 2.5)), t0: 8, h: 1.5 }
  ]);
  return {
    light: 'map', map: true, cam: mapCam(27.5, 55.2, 74, 62), len: 1e9,
    update(t) {
      r.set(ease(seg(t, 0.4, 5.2))); r2.set(seg(t, 5.6, 6.4));
      const k = ease(seg(t, 7, 9)); cap.position.set(mo.x, 6 - k * 2.9 + (k < 1 ? Math.sin(t * 2) * 0.3 : 0), mo.z + 2.5); cap.rotation.y = t * 0.6; cap.scale.setScalar(0.7 - k * 0.38);
      mi.visible = t > 7.2; if (mi.visible) E.idle(mi, t);
      E.idle(sg, t); E.idle(wl, t); sg.rotation.y = 0.3; wl.rotation.y = -0.3;
      lab(t);
    }
  };
};
})();
