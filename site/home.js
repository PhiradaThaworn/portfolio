// Portfolio home: one particle cloud that morphs between shapes as you scroll
//   core (hero) → SA architecture → BA flow chart → Dev </> → QA shield ✓ → Agent team network → core
// Morphing runs on the GPU: each particle has a "from" and "to" position/colour and the shader mixes them,
// so a scroll frame only updates a few uniforms. Buffers are swapped only when the scroll crosses a section.
import * as THREE from 'three';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = matchMedia('(max-width: 640px)').matches;

// ------------------------------------------------------------------ content from profile.json
const CH_ACC = { sa: '#4de2ff', ba: '#6dffb0', dev: '#b18cff', qa: '#ffb84d' };
// ---- language: th (profile.json) + en / ja / zh overrides (profile-i18n.json); switcher lives in site/nav.js
const LANG = window.PORTFOLIO_LANG || 'th';
const UI_TH = {
  title: 'Portfolio · SA BA Dev Tester', rail: 'บท', skills: 'ทักษะ',
  ctaOffice: 'ดูผลงาน', ctaOffice2: 'GitHub', ctaDash: 'GitHub',
  statsH: 'ตัวเลขจริงจากงานจริง', statsSub: 'ภาพรวมจาก git และประวัติงานของทีม AI แสดงเฉพาะยอดรวม ไม่มีข้อมูลลูกค้า',
  worksH: 'เครื่องมือและผลงาน', outroH: 'วิเคราะห์ ออกแบบ เขียน ทดสอบ<br><span class="grad">จบในคนเดียว</span>',
  commits: 'commit ของฉันใน R3 ปีนี้', tasks: 'งานที่สั่งทีม AI · {h} ชม.', tokens: 'token ที่ทีมใช้ทั้งหมด', cases: 'แฟ้มเคสที่สืบและแก้ร่วมกับทีม AI',
  fb: ['บอส · ดีบี · โค้ดดี้ · เดฟ · เทสซี่', 'SQL guard, gate, permit, snapshot', 'ออฟฟิศ, หมู่บ้าน, Flow', 'SA · BA · Dev · Tester'],
};
let UI = UI_TH;
// objects merge by key, arrays merge by index; a missing / empty override keeps the Thai value
function merge(base, over) {
  if (over === undefined || over === null || over === '') return base;
  if (Array.isArray(base) && Array.isArray(over)) return base.map((b, i) => merge(b, over[i]));
  if (base && typeof base === 'object' && typeof over === 'object' && !Array.isArray(over)) {
    const out = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return over;
}
let profile = null;
async function loadProfile() {
  try { profile = await (await fetch('site/profile.json', { cache: 'no-store' })).json(); } catch { profile = { name: 'Portfolio', roles: [], chapters: [], works: [], skills: [], contact: [] }; }
  if (LANG !== 'th') {
    try {
      const tr = ((await (await fetch('site/profile-i18n.json', { cache: 'no-store' })).json()) || {})[LANG] || {};
      UI = { ...UI_TH, ...(tr.ui || {}) };
      delete tr.ui;
      profile = merge(profile, tr);
    } catch {}
  }
  document.querySelectorAll('[data-i18n]').forEach((el) => { const v = UI[el.dataset.i18n]; if (v) el[el.dataset.i18n === 'outroH' ? 'innerHTML' : 'textContent'] = v; });
  document.querySelectorAll('[data-i18n-label]').forEach((el) => { const v = UI[el.dataset.i18nLabel]; if (v) el.setAttribute('aria-label', v); });
  const p = profile;
  document.title = `${p.nameEn || p.name} · Portfolio`;
  $('#heroName').textContent = p.name;
  $('#nameEn').textContent = p.nameEn || '';
  $('#headline').textContent = p.headline || '';
  $('#roleChips').innerHTML = (p.roles || []).map((r, i) => `<li><b>0${i + 1}</b>${esc(r)}</li>`).join('');

  $('#chapters').innerHTML = (p.chapters || []).map((c, i) => `
    <section class="chapter ${i % 2 ? 'right' : 'left'}" id="ch-${esc(c.id)}" data-anchor="${i + 1}" data-shape="${esc(c.id)}" style="--acc:${CH_ACC[c.id] || '#4de2ff'}">
      <div class="wrap"><article class="card glass reveal">
        <span class="num" aria-hidden="true">${esc(c.code)}</span>
        <p class="role">${esc(c.code)} / ${esc(c.role)}</p>
        <h2>${esc(c.title)}</h2>
        <p class="txt">${esc(c.text)}</p>
        <ul>${(c.points || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="bar"></div>
      </article></div>
    </section>`).join('');

  // static site: a card without href is a plain card (no link, no OPEN badge)
  $('#workGrid').innerHTML = (p.works || []).map((w, i) => {
    const tag = w.href ? `a href="${esc(w.href)}"` : 'div';
    return `
    <${tag} class="work glass reveal" style="--d:${(i % 3) * 0.08}s">
      <span class="glow"></span>${w.href ? '<span class="go">OPEN ↗</span>' : ''}
      <span class="ic" aria-hidden="true">${esc(w.icon)}</span>
      <h3>${esc(w.title)}</h3><span class="tag">${esc(w.tag)}</span>
      <p>${esc(w.text)}</p>
    </${w.href ? 'a' : 'div'}>`;
  }).join('');

  const chips = (p.skills || []).flatMap((g) => g.items.map((x) => `<span><b>${esc(g.group)}</b>${esc(x)}</span>`));
  const half = Math.ceil(chips.length / 2);
  const rows = [chips.slice(0, half), chips.slice(half)];
  $('#marquee').innerHTML = rows.map((r, i) => `<div class="mq-row${i ? ' rev' : ''}" style="--dur:${46 + i * 8}s">${r.join('')}${REDUCED ? '' : r.join('')}</div>`).join('');

  $('#contact').innerHTML = (p.contact || []).map((c) => `<li><span class="dim">${esc(c.label)}</span><a href="${esc(c.href)}">${esc(c.value)}</a></li>`).join('');
}

// ------------------------------------------------------------------ role scramble in the hero
function scrambleRoles() {
  const el = $('#roleText'), roles = (profile.roles && profile.roles.length ? profile.roles : ['System Analyst']);
  const GLYPH = '!<>-_\\/[]{}—=+*^?#01';
  let i = 0;
  const to = (text) => {
    if (REDUCED) { el.textContent = text; return; }
    const from = el.textContent, len = Math.max(from.length, text.length), start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 700);
      let out = '';
      for (let j = 0; j < len; j++) {
        const done = j / len < k * 1.1 - 0.1;
        out += done ? (text[j] || '') : (j < len * k + 3 ? GLYPH[(Math.random() * GLYPH.length) | 0] : (from[j] || ''));
      }
      el.textContent = out;
      if (k < 1) requestAnimationFrame(step); else el.textContent = text;
    };
    requestAnimationFrame(step);
  };
  setInterval(() => { i = (i + 1) % roles.length; to(roles[i]); }, 2600);
}

// ------------------------------------------------------------------ live numbers
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(0) + 'k' : Math.round(n).toLocaleString('en-US'));
async function loadStats() {
  const grid = $('#statGrid');
  let s = null;
  try { const r = await fetch('site/stats.json', { cache: 'no-store' }); if (r.ok) s = await r.json(); } catch {}
  const items = s ? [
    { k: `Commits ${s.year}`, v: s.commitsMine, n: UI.commits },
    { k: 'AI team tasks', v: s.team.tasks, n: UI.tasks.replace('{h}', s.team.hours) },
    { k: 'Tokens', v: s.team.tokens, n: UI.tokens, f: fmt },
    { k: 'Cases', v: s.cases.total, n: UI.cases.replace('{n}', s.sqlLibrary) },
  ] : [
    { k: 'Agents', v: 5, n: UI.fb[0] },
    { k: 'Guard rails', v: 4, n: UI.fb[1] },
    { k: 'Maps', v: 3, n: UI.fb[2] },
    { k: 'Roles', v: 4, n: UI.fb[3] },
  ];
  grid.innerHTML = items.map((it, i) => `<div class="stat glass reveal" style="--d:${i * 0.08}s"><div class="k">${esc(it.k)}</div><div class="v" data-v="${it.v}">0</div><div class="n">${esc(it.n)}</div></div>`).join('');
  grid.querySelectorAll('.v').forEach((el, i) => { el._fmt = items[i].f || ((n) => Math.round(n).toLocaleString('en-US')); });
  observeReveals(grid);
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target, end = Number(el.dataset.v) || 0, t0 = performance.now(), dur = REDUCED ? 1 : 1600;
      const tick = (now) => { const k = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - k, 4); el.textContent = el._fmt(end * ease); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  grid.querySelectorAll('.v').forEach((el) => io.observe(el));
}

// ------------------------------------------------------------------ reveals, tilt cards, rail
let revealIO;
function observeReveals(root = document) {
  revealIO ||= new IntersectionObserver((ents) => { for (const e of ents) if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  root.querySelectorAll('.reveal:not(.in)').forEach((el) => revealIO.observe(el));
}
function tiltCards() {
  if (REDUCED || matchMedia('(hover: none)').matches) return;
  document.querySelectorAll('.work').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      card.style.setProperty('--ry', (x - 0.5) * 10 + 'deg'); card.style.setProperty('--rx', (0.5 - y) * 10 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
}
function buildRail() {
  const items = [['top', '00', 'Intro'], ...(profile.chapters || []).map((c) => [`ch-${c.id}`, c.code, c.role]), ['stats', '05', 'Live data'], ['works', '06', 'Works']];
  $('#rail').innerHTML = items.map(([id, n, l]) => `<a href="#${esc(id)}" data-for="${esc(id)}"><span>${esc(n)} ${esc(l)}</span><i></i></a>`).join('');
}

// ------------------------------------------------------------------ shapes (each returns N positions + colours)
const N = MOBILE ? 4200 : 8000;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const C = (hex) => new THREE.Color(hex);
function out() { return { pos: new Float32Array(N * 3), col: new Float32Array(N * 3) }; }
function put(o, i, x, y, z, c) { o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z; o.col[i * 3] = c.r; o.col[i * 3 + 1] = c.g; o.col[i * 3 + 2] = c.b; }

// points spread along line segments, proportional to length
function onSegments(segs, count, jitter = 0.012) {
  const lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lens.reduce((s, l) => s + l, 0), pts = [];
  for (let i = 0; i < count; i++) {
    let r = rnd() * total, k = 0;
    while (r > lens[k] && k < lens.length - 1) r -= lens[k++];
    const [a, b] = segs[k], t = lens[k] ? r / lens[k] : 0;
    pts.push([a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * jitter, a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * jitter, a[2] + (b[2] - a[2]) * t + (rnd() - 0.5) * jitter, k]);
  }
  return pts;
}
function boxEdges(cx, cy, cz, w, h, d) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].map(([a, b]) => [v[a], v[b]]);
}
function ringSegs(cx, cy, cz, r, n = 40) {
  const s = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; s.push([[cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r], [cx + Math.cos(b) * r, cy, cz + Math.sin(b) * r]]); }
  return s;
}
// pixels of a 2D drawing → points (for glyphs and diagrams)
function fromCanvas(draw, w, h, count, width, depth = 0.18) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  draw(g, w, h);
  const data = g.getImageData(0, 0, w, h).data, lit = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (data[(y * w + x) * 4 + 3] > 120) lit.push([x, y]);
  const s = width / w, pts = [];
  for (let i = 0; i < count; i++) {
    const [x, y] = lit[(rnd() * lit.length) | 0] || [w / 2, h / 2];
    pts.push([(x - w / 2 + rnd() * 2) * s, -(y - h / 2 + rnd() * 2) * s, (rnd() - 0.5) * depth, x / w]);
  }
  return pts;
}

function shapeCore() {
  const o = out(), a = C('#4de2ff'), b = C('#8b7bff'), c = C('#ff6fb5'), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const k = rnd();
    let x, y, z;
    if (k < 0.55) { // fibonacci shell
      const t = i / N, phi = Math.acos(1 - 2 * ((i * 0.618034) % 1)), th = Math.PI * 2 * i * 0.618034 + t;
      const r = 1.25 + (rnd() - 0.5) * 0.06;
      x = r * Math.sin(phi) * Math.cos(th); y = r * Math.cos(phi); z = r * Math.sin(phi) * Math.sin(th);
    } else if (k < 0.8) { // dense core
      const r = Math.pow(rnd(), 2.2) * 0.55, u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      x = r * s * Math.cos(th); y = r * u; z = r * s * Math.sin(th);
    } else { // two tilted orbit rings
      const ring = rnd() < 0.5, th = rnd() * Math.PI * 2, r = (ring ? 1.85 : 2.15) + (rnd() - 0.5) * 0.04, tilt = ring ? 0.45 : -0.7;
      x = Math.cos(th) * r; y = Math.sin(th) * r * Math.sin(tilt); z = Math.sin(th) * r * Math.cos(tilt);
    }
    const m = (y + 1.3) / 2.6;
    tmp.copy(a).lerp(b, Math.min(1, Math.max(0, m))); if (k > 0.8) tmp.lerp(c, 0.5); if (k > 0.55 && k < 0.8) tmp.lerp(C('#ffffff'), 0.5);
    put(o, i, x, y, z, tmp);
  }
  return o;
}
function shapeSA() { // 3-tier architecture: clients → API/agents → databases
  const segs = [
    ...boxEdges(-1.25, 1.15, 0, 0.62, 0.38, 0.42), ...boxEdges(0, 1.15, 0, 0.62, 0.38, 0.42), ...boxEdges(1.25, 1.15, 0, 0.62, 0.38, 0.42),
    ...boxEdges(0, 0, 0, 3.0, 0.5, 0.8),
    ...[-0.9, -0.3, 0.3, 0.9].flatMap((x) => boxEdges(x, 0.38, 0, 0.26, 0.2, 0.26)),
    ...ringSegs(-0.75, -1.0, 0, 0.42), ...ringSegs(-0.75, -1.5, 0, 0.42), ...ringSegs(0.75, -1.0, 0, 0.42), ...ringSegs(0.75, -1.5, 0, 0.42),
    ...[0, 1, 2, 3].flatMap((q) => { const a = q * Math.PI / 2 + 0.4; return [[[-0.75 + Math.cos(a) * 0.42, -1.0, Math.sin(a) * 0.42], [-0.75 + Math.cos(a) * 0.42, -1.5, Math.sin(a) * 0.42]], [[0.75 + Math.cos(a) * 0.42, -1.0, Math.sin(a) * 0.42], [0.75 + Math.cos(a) * 0.42, -1.5, Math.sin(a) * 0.42]]]; }),
  ];
  const links = [[[-1.25, 0.96, 0], [-0.6, 0.25, 0]], [[0, 0.96, 0], [0, 0.25, 0]], [[1.25, 0.96, 0], [0.6, 0.25, 0]], [[-0.5, -0.25, 0], [-0.75, -1.0, 0]], [[0.5, -0.25, 0], [0.75, -1.0, 0]]];
  const o = out(), main = C('#4de2ff'), mid = C('#3987e5'), link = C('#c9f6ff');
  const body = onSegments(segs, Math.floor(N * 0.86)), wires = onSegments(links, N - body.length, 0.02);
  body.forEach((p, i) => put(o, i, p[0], p[1], p[2], p[1] > 0.7 ? main : p[1] < -0.6 ? C('#8b7bff') : mid));
  wires.forEach((p, i) => put(o, body.length + i, p[0], p[1], p[2], link));
  return o;
}
function shapeBA() { // flow chart: start → task → decision → two branches → end
  const pts = fromCanvas((g, w, h) => {
    g.lineWidth = 7;
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x - ww / 2, y - hh / 2, ww, hh, r); g.stroke(); };
    const arrow = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 16 * Math.cos(a - 0.5), y2 - 16 * Math.sin(a - 0.5)); g.moveTo(x2, y2); g.lineTo(x2 - 16 * Math.cos(a + 0.5), y2 - 16 * Math.sin(a + 0.5)); g.stroke(); };
    rr(90, 70, 120, 56, 28); arrow(150, 70, 205, 70);
    rr(275, 70, 130, 64, 10); arrow(340, 70, 385, 70);
    g.beginPath(); g.moveTo(450, 20); g.lineTo(510, 70); g.lineTo(450, 120); g.lineTo(390, 70); g.closePath(); g.stroke();
    arrow(450, 120, 450, 170); arrow(510, 70, 560, 70); g.beginPath(); g.moveTo(560, 70); g.lineTo(580, 70); g.lineTo(580, 270); g.stroke();
    rr(450, 210, 130, 64, 10); arrow(385, 210, 300, 210);
    rr(240, 210, 110, 56, 10); arrow(240, 238, 240, 290);
    rr(240, 325, 120, 56, 28); arrow(580, 270, 580, 325); arrow(580, 325, 300, 325);
    g.font = '600 26px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', 450, 72); g.fillText('✓', 240, 327);
  }, 640, 380, N, 4.0, 0.25);
  const o = out(), a = C('#6dffb0'), b = C('#4de2ff'), tmp = new THREE.Color();
  pts.forEach((p, i) => { tmp.copy(a).lerp(b, p[3]); put(o, i, p[0], p[1] + 0.05, p[2], tmp); });
  return o;
}
function shapeDev() { // </> plus faint editor lines behind it
  const glyphN = Math.floor(N * 0.78);
  const g1 = fromCanvas((g, w, h) => { g.font = '700 230px "JetBrains Mono", Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('</>', w / 2, h / 2 + 8); }, 640, 300, glyphN, 3.9, 0.3);
  const lines = [];
  for (let r = 0; r < 12; r++) { const y = 1.3 - r * 0.24, x0 = -1.9 + (r % 3) * 0.25, len = 0.6 + ((r * 37) % 10) / 10 * 2.2; lines.push([[x0, y, -0.8], [x0 + len, y, -0.8]]); }
  const g2 = onSegments(lines, N - glyphN, 0.03);
  const o = out(), a = C('#b18cff'), b = C('#ff6fb5'), dim = C('#2a5aa8'), tmp = new THREE.Color();
  g1.forEach((p, i) => { tmp.copy(a).lerp(b, p[3]); put(o, i, p[0], p[1], p[2], tmp); });
  g2.forEach((p, i) => put(o, glyphN + i, p[0], p[1], p[2], dim));
  return o;
}
function shapeQA() { // shield + check, with a scanning ring
  const shN = Math.floor(N * 0.85);
  const s = fromCanvas((g, w, h) => {
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(w / 2, 22); g.quadraticCurveTo(w / 2 + 70, 52, w / 2 + 130, 52); g.lineTo(w / 2 + 125, 170);
    g.quadraticCurveTo(w / 2 + 110, 280, w / 2, 330); g.quadraticCurveTo(w / 2 - 110, 280, w / 2 - 125, 170); g.lineTo(w / 2 - 130, 52);
    g.quadraticCurveTo(w / 2 - 70, 52, w / 2, 22); g.closePath(); g.stroke();
    g.lineWidth = 22; g.beginPath(); g.moveTo(w / 2 - 58, 172); g.lineTo(w / 2 - 12, 220); g.lineTo(w / 2 + 66, 122); g.stroke();
  }, 400, 352, shN, 2.6, 0.22);
  const ring = onSegments(ringSegs(0, 0, 0, 1.9, 64).map(([a, b]) => [[a[0], a[2] * 0.25, a[2]], [b[0], b[2] * 0.25, b[2]]]), N - shN, 0.02);
  const o = out(), a = C('#6dffb0'), b = C('#ffb84d'), tmp = new THREE.Color();
  s.forEach((p, i) => { tmp.copy(a).lerp(C('#c8ffe1'), Math.abs(p[0]) < 0.45 && p[1] < 0.5 && p[1] > -0.6 ? 0.6 : 0); put(o, i, p[0], p[1], p[2], tmp); });
  ring.forEach((p, i) => put(o, shN + i, p[0], p[1], p[2], b));
  return o;
}
function shapeTeam() { // the five agents as glowing nodes linked to the boss
  const AG = [['#e0524a', 0, 0, 0, 0.5], ['#c08a3e', 1.7, 0.55, 0.2, 0.34], ['#8a6ae0', 0.6, -1.4, -0.3, 0.34], ['#33a873', -1.45, -0.75, 0.3, 0.34], ['#f39236', -1.05, 1.25, -0.2, 0.34]];
  const o = out(), linkC = C('#9fd8ff');
  const linkN = Math.floor(N * 0.16), per = Math.floor((N - linkN) / AG.length);
  let i = 0;
  AG.forEach(([hex, cx, cy, cz, r], k) => {
    const col = C(hex).lerp(C('#ffffff'), 0.15), cnt = k === AG.length - 1 ? N - linkN - per * (AG.length - 1) : per;
    for (let j = 0; j < cnt; j++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = r * (rnd() < 0.7 ? 1 : Math.cbrt(rnd()));
      put(o, i++, cx + rr * s * Math.cos(th), cy + rr * u, cz + rr * s * Math.sin(th), col);
    }
  });
  const links = AG.slice(1).map(([, x, y, z]) => [[0, 0, 0], [x, y, z]]);
  for (let a = 1; a < AG.length; a++) { const b = a === AG.length - 1 ? 1 : a + 1; links.push([[AG[a][1], AG[a][2], AG[a][3]], [AG[b][1], AG[b][2], AG[b][3]]]); }
  onSegments(links, N - i, 0.015).forEach((p) => put(o, i++, p[0], p[1], p[2], linkC));
  return o;
}

// ------------------------------------------------------------------ three.js scene
const SHAPES = { core: shapeCore(), sa: shapeSA(), ba: shapeBA(), dev: shapeDev(), qa: shapeQA(), team: shapeTeam() };
const LABEL = { core: 'CORE', sa: 'SA · ARCHITECTURE', ba: 'BA · PROCESS FLOW', dev: 'DEV · SOURCE', qa: 'QA · VERIFIED', team: 'AGENT TEAM' };
const SPIN3D = { core: 1, sa: 0.35, ba: 0, dev: 0, qa: 0, team: 0.6 }; // how freely each shape may rotate

const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setClearColor(0x04060c, 1);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x04060c, 0.06);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
camera.position.set(0, 0.2, 7.2);

const rig = new THREE.Group(); scene.add(rig);   // moved left/right per chapter
const spin = new THREE.Group(); rig.add(spin);   // rotation

// particles
const geo = new THREE.BufferGeometry();
const aFrom = new THREE.BufferAttribute(new Float32Array(N * 3), 3), aTo = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
const cFrom = new THREE.BufferAttribute(new Float32Array(N * 3), 3), cTo = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
const aRnd = new Float32Array(N); for (let i = 0; i < N; i++) aRnd[i] = rnd();
geo.setAttribute('position', aFrom); geo.setAttribute('aTo', aTo); geo.setAttribute('cFrom', cFrom); geo.setAttribute('cTo', cTo);
geo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 1));
geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
const uniforms = { uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: MOBILE ? 30 : 26 }, uPR: { value: renderer.getPixelRatio() }, uAlpha: { value: 1 }, uWobble: { value: REDUCED ? 0 : 1 } };
const pmat = new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute vec3 aTo; attribute vec3 cFrom; attribute vec3 cTo; attribute float aRnd;
    uniform float uMix, uTime, uSize, uPR, uWobble;
    varying vec3 vCol; varying float vA;
    void main() {
      float d = aRnd * 0.35;
      float m = smoothstep(d, d + 0.65, uMix);
      vec3 p = mix(position, aTo, m);
      float burst = sin(m * 3.14159);
      p += normalize(p + vec3(0.0001)) * burst * (0.25 + aRnd * 0.55);
      p += uWobble * 0.025 * vec3(sin(uTime * 1.3 + aRnd * 40.0), cos(uTime * 1.1 + aRnd * 31.0), sin(uTime * 0.9 + aRnd * 23.0));
      vCol = mix(cFrom, cTo, m);
      vA = 0.55 + 0.45 * sin(uTime * 2.0 + aRnd * 60.0) * uWobble * 0.4 + burst * 0.2;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = uSize * uPR * (0.45 + aRnd * 0.9) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform float uAlpha; varying vec3 vCol; varying float vA;
    void main() {
      float r = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, r); a *= a;
      gl_FragColor = vec4(vCol * (0.9 + a * 0.6), a * vA * uAlpha);
    }`,
});
spin.add(new THREE.Points(geo, pmat));

// core extras: wireframe icosahedron + glow, only visible around the "core" shape
const coreFx = new THREE.Group(); spin.add(coreFx);
const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.78, 1)), new THREE.LineBasicMaterial({ color: 0x4de2ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
coreFx.add(ico);
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(160,240,255,1)'); gr.addColorStop(0.25, 'rgba(77,226,255,.45)'); gr.addColorStop(1, 'rgba(77,226,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
glow.scale.set(2.6, 2.6, 1); coreFx.add(glow);

// background: stars + perspective grid floor
const starGeo = new THREE.BufferGeometry(), SN = MOBILE ? 700 : 1600, sp = new Float32Array(SN * 3);
for (let i = 0; i < SN; i++) { const r = 18 + rnd() * 40, u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u); sp[i * 3] = r * s * Math.cos(th); sp[i * 3 + 1] = r * u; sp[i * 3 + 2] = r * s * Math.sin(th) - 10; }
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x8fb0ff, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
scene.add(stars);
const grid = new THREE.GridHelper(80, 80, 0x2a5aa8, 0x16264a);
grid.position.y = -2.7; grid.material.transparent = true; grid.material.opacity = 0.5; grid.material.depthWrite = false;
scene.add(grid);

// ------------------------------------------------------------------ scroll → state
let anchors = [];   // [{el, shape, side}]
function collectAnchors() {
  anchors = [...document.querySelectorAll('[data-anchor]')].sort((a, b) => a.dataset.anchor - b.dataset.anchor)
    .map((el) => ({ el, shape: el.dataset.shape, side: el.classList.contains('left') ? 1 : el.classList.contains('right') ? -1 : 0, id: el.id || 'top' }));
}
let segFrom = null, segTo = null;
function loadSegment(a, b) {
  if (segFrom === a && segTo === b) return;
  segFrom = a; segTo = b;
  aFrom.array.set(SHAPES[a].pos); cFrom.array.set(SHAPES[a].col);
  aTo.array.set(SHAPES[b].pos); cTo.array.set(SHAPES[b].col);
  aFrom.needsUpdate = aTo.needsUpdate = cFrom.needsUpdate = cTo.needsUpdate = true;
}
// where are we between anchor i and i+1? (shapes hold while their section fills the screen)
function scrollState() {
  const mid = scrollY + innerHeight * 0.5;
  const centers = anchors.map((a) => a.el.offsetTop + a.el.offsetHeight * 0.5);
  let i = 0;
  while (i < centers.length - 2 && mid > centers[i + 1]) i++;
  const span = centers[i + 1] - centers[i] || 1;
  let f = Math.min(1, Math.max(0, (mid - centers[i]) / span));
  f = Math.min(1, Math.max(0, (f - 0.22) / 0.56)); // hold at both ends
  return { i, f };
}

// ------------------------------------------------------------------ loop
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.position.z = w < 700 ? 9.4 : 7.2;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let ang = 0, rigX = 0, mixSm = 0, last = performance.now(), lastRail = '', running = true;
const hudShape = $('#hudShape'), hudPct = $('#hudPct'), bar = $('#progressBar'), clock = $('#hudClock');
function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (anchors.length < 2) return;

  const { i, f } = scrollState();
  const A = anchors[i], B = anchors[i + 1];
  loadSegment(A.shape, B.shape);
  mixSm += (f - mixSm) * Math.min(1, dt * 7);
  if (Math.abs(mixSm - f) > 0.6) mixSm = f; // jumped (anchor link): don't play a long morph backwards
  uniforms.uMix.value = mixSm; uniforms.uTime.value = t;

  // rotation: 3D shapes spin, flat ones (</>, shield, flow) ease back to face the camera
  const w3 = SPIN3D[A.shape] * (1 - mixSm) + SPIN3D[B.shape] * mixSm;
  if (!REDUCED) ang += dt * 0.32 * w3;
  const home = Math.round(ang / (Math.PI * 2)) * Math.PI * 2;
  ang += (home - ang) * Math.min(1, dt * 1.6 * (1 - w3));
  mouse.x += (mouse.tx - mouse.x) * dt * 3; mouse.y += (mouse.ty - mouse.y) * dt * 3;
  spin.rotation.y = ang + mouse.x * 0.5 + (REDUCED ? 0 : Math.sin(t * 0.4) * 0.12 * (1 - w3));
  spin.rotation.x = mouse.y * 0.25 + (REDUCED ? 0 : Math.sin(t * 0.3) * 0.05);

  // model sits opposite the text column; centred on phones (text panel is opaque there)
  const sideX = innerWidth < 700 ? 0 : Math.min(2.9, innerWidth / innerHeight * 1.45);
  const targetX = (A.side * (1 - mixSm) + B.side * mixSm) * sideX;
  rigX += (targetX - rigX) * Math.min(1, dt * 4);
  rig.position.x = rigX;
  const sc = innerWidth < 700 ? 1 : 1 - Math.min(1, Math.abs(rigX) / 2) * 0.18; // a bit smaller when beside the text
  rig.scale.setScalar(sc);
  const listy = A.shape === 'team' && B.shape === 'team';
  rig.position.y += ((listy ? 0.6 : 0) - rig.position.y) * Math.min(1, dt * 3);
  uniforms.uAlpha.value += ((innerWidth < 700 && (A.side || B.side) ? 0.55 : listy ? 0.6 : 1) - uniforms.uAlpha.value) * Math.min(1, dt * 3);

  // core extras fade with the "core" weight
  const coreW = (A.shape === 'core' ? 1 - mixSm : 0) + (B.shape === 'core' ? mixSm : 0);
  coreFx.visible = coreW > 0.01;
  ico.material.opacity = 0.35 * coreW; glow.material.opacity = 0.75 * coreW;
  ico.rotation.x = t * 0.3; ico.rotation.z = t * 0.2;
  const pulse = 1 + Math.sin(t * 2.2) * 0.06;
  glow.scale.setScalar(2.6 * pulse * (0.3 + coreW * 0.7));

  stars.rotation.y = t * 0.01; grid.position.z = (t * 0.6) % 1; // endless forward drift
  camera.position.y = 0.2 - mouse.y * 0.25; camera.lookAt(rig.position.x * 0.25, 0, 0);
  renderer.render(scene, camera);

  // HUD
  const max = document.documentElement.scrollHeight - innerHeight;
  const pct = max > 0 ? scrollY / max : 0;
  bar.style.transform = `scaleX(${pct.toFixed(4)})`;
  const cur = mixSm < 0.5 ? A : B;
  hudShape.textContent = LABEL[cur.shape];
  hudPct.textContent = String(Math.round(pct * 100)).padStart(3, '0');
  if (cur.id !== lastRail) {
    lastRail = cur.id;
    document.querySelectorAll('#rail a').forEach((a) => a.classList.toggle('on', a.dataset.for === cur.id || (cur.id === 'skills' && a.dataset.for === 'works')));
  }
}
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(frame); }
});
setInterval(() => { clock.textContent = new Date().toLocaleTimeString('en-GB'); }, 1000);

// ------------------------------------------------------------------ boot
await loadProfile();
collectAnchors();
buildRail();
observeReveals();
tiltCards();
scrambleRoles();
loadStats();
requestAnimationFrame(frame);
addEventListener('load', collectAnchors);
