// CORE: canvas, input, audio, sprites, helpers.
window.W = 540; window.H = 960; // the renderer raises H on tall phones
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
  if ((e.code === 'KeyE' || e.code === 'Space') && Game.state === 'play' && !e.repeat) window.trySurge && trySurge();
  if ((e.code === 'KeyQ' || e.code === 'KeyF') && Game.state === 'play' && !e.repeat) Input.deflect = true;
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
  if (Input.drag && e.pointerId !== Input.pid) { Input.deflect = true; if (P.S.flags.foldengine) Input.tapBlink = true; return; } // a second finger deflects
  cv.setPointerCapture(e.pointerId); Input.pid = e.pointerId;
  Input.drag = toLogical(e); Input.pointerActive = true;
  const now = performance.now();
  if (now - (Input.lastTap || 0) < 280) Input.tapBlink = true;
  Input.lastTap = now;
});
cv.addEventListener('pointermove', (e) => {
  if (!Input.drag || e.pointerId !== Input.pid) return;
  const p = toLogical(e);
  Input.dx += p.x - Input.drag.x; Input.dy += p.y - Input.drag.y;
  Input.drag = p;
});
const endDrag = (e) => { if (e.pointerId !== Input.pid) return; Input.drag = null; Input.pointerActive = false; };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);

// Audio2 lives in js/audio.js

// Art is 3D models drawn by src/ (app.js); nothing to preload here.
const Sprites = { load: () => Promise.resolve(), lazy: () => null, resolve: () => null, img: {} };
Object.assign(Sprites, { draw: () => false, aspect: () => 1, frames: () => 1 });
