/* Управление слайдами: текст, портреты, маршрут внизу, заметки спикера, таймер, автопоказ */
(function () {
'use strict';
const S = window.SLIDES, SEC = window.SECTIONS, E = window.E, SC = window.SCENES;
const $ = id => document.getElementById(id);
const panel = $('panel'), pics = $('pics'), veil = $('veil');
let cur = -1, sceneObj = null, st = 0, slideT = 0, allT = 0, talking = false, auto = false, busy = false, lastFact = -1;
const state = { fact: null, onFact: null };
const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

E.buildMap();

/* секции вверху */
$('chips').innerHTML = SEC.map((s, i) => `<span class="chip" data-s="${i}"><i>${i + 1}</i>${s}</span>`).join('');

/* маршрут внизу */
const track = $('track');
S.forEach((s, i) => {
  const b = document.createElement('button'); b.className = 'st'; b.style.left = (i / (S.length - 1) * 100) + '%';
  b.innerHTML = `<i></i><span>${s.year}</span>`; b.title = s.title.replace(/<[^>]+>/g, ''); b.onclick = () => go(i); track.appendChild(b);
});
const stations = [...track.querySelectorAll('.st')];

function picHTML(p, i, big) {
  return `<figure class="pic${big ? ' big' : ''}" style="--i:${i}"><div class="frame" data-src="${p.src}" data-cap="${p.name}${p.by ? ' — ' + p.by : ''}"><img src="${p.src}" alt="${p.name}"></div><figcaption><b>${p.name}</b><span>${p.yrs || ''}</span><em>${p.by || ''}</em></figcaption></figure>`;
}
function setPics(list) {
  pics.classList.remove('in');
  pics.innerHTML = list.map((p, i) => picHTML(p, i, i === 0)).join('');
  requestAnimationFrame(() => requestAnimationFrame(() => pics.classList.add('in')));
}

function renderUI(i) {
  const s = S[i];
  let h = `<div class="tag">${s.tag}</div><h1>${s.title}</h1>`;
  if (s.lead) h += `<p class="lead">${s.lead}</p>`;
  if (s.bullets) h += `<ul>${s.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
  if (s.facts) h += `<ol class="facts">${s.facts.map((f, k) => `<li class="fact" data-k="${k}"><h3>${f.h}</h3><p>${f.t}</p></li>`).join('')}</ol>`;
  if (s.legend) h += `<div class="legend"><span>Легенда</span>${s.legend}</div>`;
  if (s.sources) h += `<p class="src">${s.sources}</p>`;
  panel.classList.remove('in'); panel.innerHTML = h; panel.scrollTop = 0;
  [...panel.children].forEach((c, k) => c.style.setProperty('--i', k));
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('in')));
  if (s.facts) {
    panel.querySelectorAll('.fact').forEach(el => el.onclick = () => { state.fact = +el.dataset.k; });
    lastFact = -1;
    state.onFact = k => { if (k === lastFact) return; lastFact = k; panel.querySelectorAll('.fact').forEach((el, j) => el.classList.toggle('on', j === k)); setPics([s.facts[k].pic]); };
  } else { state.onFact = null; setPics(s.pics || []); }
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', +c.dataset.s === s.sec));
  stations.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); });
  const pct = i / (S.length - 1) * 100; $('fill').style.width = pct + '%'; $('marker').style.left = pct + '%';
  $('count').textContent = `${i + 1} / ${S.length}`;
  $('noteText').textContent = s.note; $('tDur').textContent = fmt(s.dur);
}

function buildScene(i, instantCam) {
  E.clear(); state.fact = null;
  const sc = SC[S[i].scene](state);
  E.mapGroup().visible = !!sc.map;
  if (instantCam) { E.resetView(); E.setCam(sc.cam.pos, sc.cam.tgt, true); } else E.setCam(sc.cam.pos, sc.cam.tgt);
  sceneObj = sc; st = 0;
}

function go(i) {
  i = Math.max(0, Math.min(S.length - 1, i));
  if (i === cur || busy) return;
  if (cur === 0 && i > 0) talking = true;
  busy = true; veil.classList.remove('off');
  setTimeout(() => {
    cur = i; slideT = 0;
    try { buildScene(i, true); } catch (e) { console.error('scene', S[i].scene, e); sceneObj = null; }
    renderUI(i);
    location.hash = i + 1;
    setTimeout(() => { veil.classList.remove('off'); veil.classList.add('off'); busy = false; }, 60);
  }, cur < 0 ? 0 : 360);
}

E.onFrame = dt => {
  if (!sceneObj) return;
  st += dt; slideT += dt; if (talking) allT += dt;
  if (st > sceneObj.len) { const keep = state.fact; try { buildScene(cur, false); } catch (e) { console.error(e); } state.fact = keep; }
  try { sceneObj.update(st, dt); } catch (e) { console.error('update', S[cur].scene, e); sceneObj = null; }
  const s = S[cur];
  $('tSlide').textContent = fmt(slideT); $('tSlide').classList.toggle('over', slideT > s.dur);
  $('tAll').textContent = fmt(allT); $('tAll').classList.toggle('over', allT > 300);
  $('tBar').style.width = Math.min(100, allT / 300 * 100) + '%';
  if (auto && slideT > s.dur && !busy) { if (cur < S.length - 1) go(cur + 1); else setAuto(false); }
};

function setAuto(v) { auto = v; $('bAuto').classList.toggle('on', v); $('bAuto').textContent = v ? '❚❚ Пауза' : '▶ Авто 5:00'; if (v) { talking = true; if (cur === S.length - 1) { allT = 0; go(0); } } }
function toggleNotes() { $('notes').classList.toggle('show'); }
function full() { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); }
$('bAuto').onclick = () => setAuto(!auto);
$('bNotes').onclick = toggleNotes;
$('bFull').onclick = full;
pics.addEventListener('click', e => { const f = e.target.closest('.frame'); if (!f) return; $('lbImg').src = f.dataset.src; $('lbCap').textContent = f.dataset.cap; $('lb').classList.add('show'); });
$('lb').onclick = () => $('lb').classList.remove('show');
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); go(cur + 1); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); go(cur - 1); }
  else if (k === 'Home') go(0); else if (k === 'End') go(S.length - 1);
  else if (k === 'n' || k === 'N' || k === 'т' || k === 'Т') toggleNotes();
  else if (k === 'f' || k === 'F' || k === 'а' || k === 'А') full();
  else if (k === 'a' || k === 'A' || k === 'ф' || k === 'Ф') setAuto(!auto);
  else if (k === 'r' || k === 'R' || k === 'к' || k === 'К') { allT = 0; slideT = 0; }
  else if (k === 'Escape') $('lb').classList.remove('show');
  else if (S[cur] && S[cur].facts && k >= '1' && k <= '5') state.fact = +k - 1;
});
setTimeout(() => $('hint').classList.add('hide'), 7000);
const h = parseInt(location.hash.slice(1), 10);
go(h > 0 ? h - 1 : 0);
})();
