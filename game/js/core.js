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

// ---------------- Canvas ----------------
const cv = document.getElementById('game');
let ctx = cv.getContext('2d');
const ctxRef = { set(g) { ctx = g; } };
let DPR = 1;
function fitCanvas() {
  const box = document.getElementById('stage');
  const bw = box.clientWidth, bh = box.clientHeight;
  const s = Math.min(bw / W, bh / H);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
  const fr = document.getElementById('frame'); fr.style.width = cv.style.width; fr.style.height = cv.style.height;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const ps = s * DPR;
  cv.width = Math.round(W * ps); cv.height = Math.round(H * ps);
  ctx.setTransform(ps, 0, 0, ps, 0, 0);
  ctx.imageSmoothingEnabled = false;
  document.documentElement.style.setProperty('--scale', s);
}
window.addEventListener('resize', fitCanvas);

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
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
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
// Logical sprite names used by the game are resolved through SPRITE_MAP to files listed in assets/sprites/manifest.json.
// Anything missing falls back to vector drawing, so the game always renders.
const Sprites = {
  img: {}, meta: {}, ready: false,
  async load() {
    let man = {};
    try { man = await (await fetch('assets/sprites/manifest.json')).json(); } catch (e) { man = {}; }
    const jobs = [];
    for (const [k, m] of Object.entries(man)) {
      const im = new Image();
      jobs.push(new Promise((res) => { im.onload = res; im.onerror = res; }));
      im.src = 'assets/sprites/' + m.file;
      this.img[k] = im; this.meta[k] = m;
    }
    const extra = { nebula_a: 'assets/bg/nebula_a.jpg', nebula_c: 'assets/bg/nebula_c.jpg' };
    for (const [k, src] of Object.entries(extra)) {
      const im = new Image(); jobs.push(new Promise((res) => { im.onload = res; im.onerror = res; })); im.src = src; this.img[k] = im;
    }
    await Promise.all(jobs);
    this.ready = true;
  },
  resolve(name) {
    const k = (window.SPRITE_MAP && SPRITE_MAP[name]) || name;
    const im = this.img[k];
    if (!im || !im.complete || !im.naturalWidth) return null;
    return { im, m: this.meta[k] || { w: im.naturalWidth, h: im.naturalHeight, frames: 1 } };
  },
  // Draw centered. size = target height in logical px (keeps aspect). frame index loops.
  draw(name, x, y, size, frame = 0, rot = 0, alpha = 1, flipY = false) {
    const r = this.resolve(name);
    if (!r) return false;
    const { im, m } = r;
    const frames = m.frames || 1;
    const fw = m.w || im.naturalWidth / frames, fh = m.h || im.naturalHeight;
    const f = Math.floor(frame) % frames;
    const s = size / fh;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flipY) ctx.scale(1, -1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, f * fw, 0, fw, fh, -fw * s / 2, -fh * s / 2, fw * s, fh * s);
    ctx.restore();
    return true;
  },
  frames(name) { const r = this.resolve(name); return r ? (r.m.frames || 1) : 1; },
  aspect(name) { const r = this.resolve(name); return r ? (r.m.w || r.im.naturalWidth) / (r.m.h || r.im.naturalHeight) : 1; },
};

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
