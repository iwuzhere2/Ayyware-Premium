// CORE: canvas, input, audio, sprites, helpers.
window.W = 540; window.H = 960;
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const lerp = (a, b, t) => a + (b - a) * t;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } },
};

// ---------------- Canvas: HD pipeline ----------------
// World logic lives in a 540x960 space, drawn into a 270x480-unit "field" (0.5 scale). Everything renders
// straight onto the display canvas at device resolution: Q = device pixels per unit. The field is a clipped
// rectangle (shifted for screenshake); HUD bands sit above and below it, clear of the notch.
const FW = 270, FH = 480;
const PAL = {
  ink: '#07060c', ink2: '#120d18', umber: '#2a1d16', rust: '#541e13', brown: '#3a2a1a', olive: '#715a3b',
  clay: '#a46848', sand: '#d9b07a', dune: '#9e8676', bone: '#f1e6cf', parch: '#c8b496', ash: '#aeb0b2',
  steel: '#9196a0', slate: '#60606a', night: '#1c1a2a', deep: '#141222', mauve: '#4b444c', dusk: '#79625d',
  red: '#ff4a3a', amber: '#ffb347', cyan: '#46e0ff', hot: '#ff2a55', white: '#ffffff', gold: '#e8b35a', veyl: '#4fb8ff',
};
// Player-facing feel settings (screenshake strength, hitstop on/off)
const FEEL = Object.assign({ shake: 1, hitstop: true }, store.get('vf_feel', {}));
const cv = document.getElementById('game');
const out = cv.getContext('2d');
const pctx = out, fctx = out; // single-pass rendering: screen and field share the display canvas
const FO = { x: 0, y: 0 }; // field origin in native units (includes screenshake)
let ctx = fctx;
const ctxRef = { set(g) { ctx = g; } };
let DPR = 1;
const PX = { k: 1, Q: 1, BW: FW, BH: FH, fx: 0, fy: 0, safeT: 0, safeB: 0, overlay: false, cssPx: 1 };
function safeInsets() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d); const cs = getComputedStyle(d); const r = { t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 }; d.remove(); return r;
}
function smooth(g) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }
function fitCanvas() {
  const vw = window.innerWidth, vh = window.innerHeight;
  DPR = window.devicePixelRatio || 1;
  const dw = Math.round(vw * DPR), dh = Math.round(vh * DPR);
  const k = Math.min(dw / FW, dh / (FH + 40));
  const Q = k;
  const BW = Math.floor(dw / k), BH = Math.floor(dh / k);
  cv.width = dw; cv.height = dh; cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  const ins = safeInsets();
  const safeT = Math.ceil(ins.t * DPR / k), safeB = Math.ceil(ins.b * DPR / k);
  const HT = 22, HB = 20;
  let fy, overlay = false;
  const slack = BH - FH - safeT - safeB - HT - HB;
  if (slack >= 0) fy = safeT + HT + Math.floor(slack * 0.35);
  else { overlay = true; fy = Math.max(0, Math.floor((BH - FH) / 2)); }
  Object.assign(PX, { k, Q, BW, BH, fx: Math.floor((BW - FW) / 2), fy, safeT, safeB, overlay, cssPx: k / DPR });
  smooth(out); FO.x = PX.fx; FO.y = PX.fy;
  const fr = document.getElementById('frame');
  fr.style.width = vw + 'px'; fr.style.height = vh + 'px';
  const st = document.documentElement.style;
  st.setProperty('--px', (k / DPR) + 'px'); st.setProperty('--bw', BW); st.setProperty('--bh', BH);
  st.setProperty('--fx', PX.fx); st.setProperty('--fy', fy);
  st.setProperty('--scale', k / DPR * 0.5);
}
window.addEventListener('resize', fitCanvas);
window.visualViewport && window.visualViewport.addEventListener('resize', fitCanvas);
// Begin drawing the world (540x960 units into the field).
function beginField() { ctx = fctx; fctx.setTransform(0.5 * PX.Q, 0, 0, 0.5 * PX.Q, FO.x * PX.Q, FO.y * PX.Q); }
// Native-unit transform on a buffer (1 unit = Q pixels).
function nativeT(g, ox = 0, oy = 0) { g.setTransform(PX.Q, 0, 0, PX.Q, ox * PX.Q, oy * PX.Q); }
function present() { /* rendering is single-pass now */ }

// ---------------- Input ----------------
const Input = { keys: {}, drag: null, dx: 0, dy: 0, tapBlink: false, pointerActive: false };
addEventListener('keydown', (e) => {
  Input.keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && Game.state === 'play') e.preventDefault();
  if ((e.code === 'Escape' || e.code === 'KeyP') && window.UI) UI.togglePause();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    const now = performance.now();
    if (now - (Input.lastShift || 0) < 300) Input.tapBlink = true;
    Input.lastShift = now;
  }
});
addEventListener('keyup', (e) => { Input.keys[e.code] = false; });
function toLogical(e) {
  const r = cv.getBoundingClientRect();
  const nx = (e.clientX - r.left) * DPR / PX.k, ny = (e.clientY - r.top) * DPR / PX.k;
  return { x: (nx - PX.fx) * 2, y: (ny - PX.fy) * 2 };
}
cv.addEventListener('pointerdown', (e) => {
  if (Game.state !== 'play') return;
  cv.setPointerCapture(e.pointerId);
  Input.drag = toLogical(e); Input.pointerActive = true;
  const now = performance.now();
  if (now - (Input.lastTap || 0) < 280) Input.tapBlink = true;
  Input.lastTap = now;
});
cv.addEventListener('pointermove', (e) => {
  if (!Input.drag) return;
  const p = toLogical(e);
  Input.dx += p.x - Input.drag.x; Input.dy += p.y - Input.drag.y;
  Input.drag = p;
});
const endDrag = () => { Input.drag = null; Input.pointerActive = false; };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);

// ---------------- Audio ----------------
const Audio2 = {
  ctx: null, buffers: {}, last: {}, vol: store.get('vf_vol', { music: 0.5, sfx: 0.6 }), music: null, musicName: null,
  init() {
    if (this.ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* unsupported */ }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol.sfx; this.master.connect(this.ctx.destination);
    for (const n of ['shoot', 'hit', 'explode', 'zap', 'click', 'pickup', 'boom', 'warp', 'blip', 'power', 'reaction', 'victory', 'hover']) {
      fetch('assets/sfx/' + n + '.mp3').then((r) => r.arrayBuffer()).then((b) => this.ctx.decodeAudioData(b)).then((buf) => { this.buffers[n] = buf; }).catch(() => {});
    }
  },
  play(n, vol = 1, rate = 1, gap = 0.05) {
    if (!this.ctx || !this.buffers[n]) return;
    const t = this.ctx.currentTime;
    if (this.last[n] && t - this.last[n] < gap) return;
    this.last[n] = t;
    const s = this.ctx.createBufferSource(); s.buffer = this.buffers[n]; s.playbackRate.value = rate * rand(0.95, 1.05);
    const g = this.ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(this.master); s.start();
  },
  playMusic(name) {
    if (this.musicName === name) return;
    this.musicName = name;
    const old = this.music;
    if (old) { const o = old; let v = o.volume; const f = setInterval(() => { v -= 0.05; if (v <= 0) { o.pause(); clearInterval(f); } else o.volume = v; }, 50); }
    if (!name) { this.music = null; return; }
    const a = new Audio('assets/music/' + name + '.mp3'); a.loop = true; a.volume = 0;
    this.music = a;
    a.play().then(() => { let v = 0; const f = setInterval(() => { v += 0.04; if (v >= this.vol.music || this.music !== a) { a.volume = this.music === a ? this.vol.music : a.volume; clearInterval(f); } else a.volume = v; }, 60); }).catch(() => {});
  },
  setVol(kind, v) {
    this.vol[kind] = v; store.set('vf_vol', this.vol);
    if (kind === 'sfx' && this.master) this.master.gain.value = v;
    if (kind === 'music' && this.music) this.music.volume = v;
  },
};

// ---------------- Sprites ----------------
// ---------------- Sprites (HD) ----------------
// assets/hd: rendered ships (MillionthVector, CC-BY 3.0), nebulae/planets (Screaming Brain Studios, CC0),
// explosions (Sinestesia, CC0), lasers (Wenrexa, CC0). Sheets: {cols, rows, frames}.
const SHEETS = { boom1: [8, 8], boom2: [8, 8], boom3: [8, 8], boom4: [8, 8] };
const Sprites = {
  img: {}, meta: {}, ready: false,
  async load() {
    const jobs = [];
    const add = (k, src, meta) => { const im = new Image(); jobs.push(new Promise((res) => { im.onload = res; im.onerror = res; })); im.src = src; this.img[k] = im; this.meta[k] = meta || {}; };
    let ships = {}, proj = {};
    try { ships = await (await fetch('assets/hd/ships.json')).json(); proj = await (await fetch('assets/hd/proj.json')).json(); } catch (e) { /* offline */ }
    for (const k of Object.keys(ships)) add(k, 'assets/hd/ships/' + k + '.webp');
    for (const k of Object.keys(proj)) add(k, 'assets/hd/proj/' + k + '.webp');
    for (const k of ['neb_purple', 'neb_blue', 'neb_green', 'neb_gold', 'neb_red', 'stars', 'stars2']) add(k, 'assets/hd/bg/' + k + '.webp');
    for (const k of ['arid', 'dry', 'barren', 'magma', 'oasis', 'rocky', 'cratered', 'icy', 'lunar', 'muddy', 'terrestrial', 'lush', 'frozen', 'redgiant', 'orangegiant', 'greengiant', 'bluegiant', 'yellowgiant', 'redsun', 'bluesun', 'yellowsun', 'airless', 'aquamarine', 'arid_big', 'dry_big', 'magma_big', 'lunar_big', 'greengiant_big', 'orangegiant_big']) add('pl_' + k, 'assets/hd/planets/' + k + '.webp');
    for (const [k, [c, r]] of Object.entries(SHEETS)) add(k, 'assets/hd/fx/' + k + '.webp', { cols: c, rows: r, frames: c * r });
    await Promise.all(jobs);
    this.ready = true;
  },
  resolve(name) {
    const im = this.img[name];
    if (!im || !im.complete || !im.naturalWidth) return null;
    return { im, m: this.meta[name] || {} };
  },
  // Recolored copies (white hit-flash silhouette, mind-controlled tint), baked once with getImageData.
  vcache: {}, mode: null,
  RECOLOR: { white: () => [255, 255, 255], shadow: () => [0, 0, 0], turned: (r, g, b) => [g * 0.5 + 30, Math.max(r, g, b), b * 0.7 + 40] },
  variant(im, mode) {
    const key = im.src + '|' + mode;
    let c = this.vcache[key]; if (c) return c;
    const fn = this.RECOLOR[mode]; if (!fn) return im;
    c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const o = fn(a[i], a[i + 1], a[i + 2]); a[i] = o[0]; a[i + 1] = o[1]; a[i + 2] = o[2]; } g.putImageData(d, 0, 0); } catch (e) { return im; }
    c.naturalWidth = c.width; c.naturalHeight = c.height; c.complete = true;
    return (this.vcache[key] = c);
  },
  // Draw centered; size = target length of the image's longer side in world units. Sheets index frames.
  draw(name, x, y, size, frame = 0, rot = 0, alpha = 1) {
    const r = this.resolve(name); if (!r) return false;
    const { m } = r; const im = this.mode ? this.variant(r.im, this.mode) : r.im;
    let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
    if (m.cols) { sw = sw / m.cols; sh = sh / m.rows; const f = Math.min(m.frames - 1, Math.max(0, Math.floor(frame))); sx = (f % m.cols) * sw; sy = Math.floor(f / m.cols) * sh; }
    const s = size / Math.max(sw, sh);
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= alpha;
    ctx.drawImage(im, sx, sy, sw, sh, -sw * s / 2, -sh * s / 2, sw * s, sh * s);
    ctx.restore();
    return true;
  },
  frames(name) { const r = this.resolve(name); return r ? (r.m.frames || 1) : 1; },
  aspect(name) { const r = this.resolve(name); return r ? r.im.naturalWidth / r.im.naturalHeight : 1; },
};
// Soft additive glow sprites (cached radial gradients) for engines, shots, shields and pickups.
const _glow = {};
function glowSprite(color) { let c = _glow[color]; if (c) return c; c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(0.35, color + 'aa'); gr.addColorStop(1, color + '00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (_glow[color] = c); }
function glowAt(x, y, r, color, alpha = 1) { const pc = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; const a = ctx.globalAlpha; ctx.globalAlpha = a * alpha; ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = a; ctx.globalCompositeOperation = pc; }

// Vector fallback ship drawing (also used for tinted silhouettes).
function drawVectorShip(x, y, size, color, facingDown, style = 0) {
  ctx.save(); ctx.translate(x, y); if (facingDown) ctx.rotate(Math.PI);
  const s = size / 2;
  ctx.fillStyle = color; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (style === 0) { ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s * 0.7); ctx.lineTo(0, s * 0.35); ctx.lineTo(-s * 0.8, s * 0.7); }
  else if (style === 1) { ctx.moveTo(0, -s); ctx.lineTo(s * 0.35, -s * 0.2); ctx.lineTo(s, s * 0.4); ctx.lineTo(s * 0.3, s); ctx.lineTo(-s * 0.3, s); ctx.lineTo(-s, s * 0.4); ctx.lineTo(-s * 0.35, -s * 0.2); }
  else { ctx.moveTo(0, -s * 0.7); ctx.lineTo(s, -s * 0.1); ctx.lineTo(s * 0.7, s); ctx.lineTo(-s * 0.7, s); ctx.lineTo(-s, -s * 0.1); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.15, s * 0.3, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
