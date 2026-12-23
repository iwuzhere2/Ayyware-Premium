// STAGE: draws the simulation (js/*.js classic scripts: C, P, Game...) as an inked 3D comic. The simulation never knows about this file;
// it only calls drawCombat(dt), drawScene(dt, act, opts) and playAnim(name, x, y, size), which are installed here.
import * as T from 'three'; import { makeInk, makeTarget } from './ink.js'; import { Fleet, compose } from './fleet.js'; import { Overlay, K } from './overlay.js'; import { Puffs } from './puffs.js'; import { Impact } from './impact.js'; import { Beams } from './beams.js'; import { World, skyFor } from './world.js'; import { drawHUD, drawTexts, hudFit } from './hud.js';
const canvas = document.getElementById('gl');
const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 10, 400), fleet = new Fleet(sc), over = new Overlay(), puffs = new Puffs(sc), world = new World(sc, R), impact = new Impact(), beams = new Beams(fleet, over, puffs);
let rt, ink, D = 2, vw = 0, vh = 0, q = 1;
const v3 = new T.Vector3(), M = new T.Matrix4(), TILT = 0.24;
export const project = (gx, gy, h = 0) => { v3.set((gx - 270) / 10, h, (gy - 480) / 10).project(cam); return { x: (v3.x + 1) / 2 * vw, y: (1 - v3.y) / 2 * vh }; };
function fit() {
  vw = innerWidth; vh = innerHeight; D = Math.min(devicePixelRatio || 1, 2) * q; R.setPixelRatio(1); R.setSize(Math.round(vw * D), Math.round(vh * D), false); canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
  if (rt) { rt.depthTexture.dispose(); rt.dispose(); } rt = makeTarget(Math.round(vw * D), Math.round(vh * D)); if (!ink) ink = makeInk(rt); else { ink.u.A.value = rt.textures[0]; ink.u.B.value = rt.textures[1]; ink.u.Z.value = rt.depthTexture; ink.u.px.value.set(1 / rt.width, 1 / rt.height); } ink.u.D.value = D;
  cam.aspect = vw / vh; const top = PX.safeT * PX.cssPx + 34, bot = vh - PX.safeB * PX.cssPx - 30; let d = 150, z = 0;
  for (let i = 0; i < 60; i++) { cam.position.set(0, Math.cos(TILT) * d, z + Math.sin(TILT) * d); cam.lookAt(0, 0, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const b = project(540, 945), a = project(270, 15); const fw = (b.x - vw / 2) * 2 / vw, fh = (b.y - a.y) / (bot - top); d *= 0.4 + 0.6 * Math.max(fw, fh); z += (b.y - bot) / vh * 40; }
  // tall phones get a taller battlefield, so the enemy always enters at the true top edge
  v3.set(0, 1, 0.5).unproject(cam).sub(cam.position); const k = -cam.position.y / v3.y, gy = (cam.position.z + v3.z * k) * 10 + 480; window.H = Math.round(Math.max(960, Math.min(1180, 960 - gy - 6))); const sh = (window.H - 960) / 10; cam.position.z += sh; cam.updateMatrixWorld(true);
  home.copy(cam.position); hudFit(vw, vh, project);
}
const home = new T.Vector3(); let fitKey = '';
const chk = () => { const k = innerWidth + 'x' + innerHeight + 'x' + q + 'x' + PX.safeT; if (k !== fitKey) { fitKey = k; fit(); } };
// ---- quality: drop resolution if the phone can't hold the frame rate
let slow = 0, last = 0; function watch(now) { const dt = now - last; last = now; if (dt > 0 && dt < 200) { slow = slow * 0.97 + (dt > 21 ? 1 : 0) * 0.03; if (slow > 0.55 && q > 0.55) { q -= 0.15; slow = 0; } } }
// ---- biomes
const ACTS = { 0: ['title'], 1: ['dunes', 'dunes', 'graveyard'], 2: ['basalt', 'basalt', 'glass'], 3: ['salt', 'salt', 'city'] }, BY = { storm: 'storm', asteroid: 'debris', derelict: 'graveyard', rift: 'rift', minefield: 'minefield', convoy: 'city', hunter: 'graveyard', arena: 'city', siege: 'dunes' };
let biome = null, sky = null, bRef = null; function setBiome(b, fresh = false) { if (b === biome && !fresh) return; biome = b; fleet.noShade = b === 'rift'; world.set(b, Math.random() * 1000 | 0); sky = skyFor(b) || {}; if (sky.shadowGround) ink.u.shG.value.set(...sky.shadowGround); if (sky.shadowObject) ink.u.shO.value.set(...sky.shadowObject); }
const lsr = (h) => { const c = new T.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
// ---- entities
const HULLSZ = { kestrel: 84, strider: 82, bulwark: 98, wraith: 94 }, T4 = (h, a) => [...lsr(h), a], TURNED = T4('#7dff9a', .55), ICE = T4('#c8f2ff', .6), STASIS = T4('#a9a6ff', .55), RAGE = T4('#ff4a24', .28), GHOST = T4('#d9b8ff', .45), WARD = T4('#5cc4f0', .2), WARDHIT = T4('#9fe4fa', .36), SHUT = T4('#ffe9a8', .5), HOLO = T4('#6fd0f5', .62), HEIR = T4('#a01c3c', .5);
const FLAME = { corvane: '#ff8a2a', ashguard: '#ffc23a', lattice: '#a8f07a', riftborn: '#cf8cff', throne: '#7ab4ff' };
export function modelOf(e) { if (e.type === 'missile') return 'missile'; if (e.spr) return e.spr; if (e.boss) return 'boss_' + e.boss; if (ETYPE[e.type]?.spec) return 'sp_' + e.type; const f = e.ghost ? 'riftborn' : e.f; return 'e_' + f + '_' + (e.elite ? 'heavy' : e.type === 'phantom' ? 'diver' : ['fighter', 'diver', 'gunner', 'heavy', 'carrier'].includes(e.type) ? e.type : 'fighter'); }
const wx = (gx) => (gx - 270) / 10, wz = (gy) => (gy - 480) / 10;
function flames(m, mtx, color, t, k = 1) { for (let i = 0; i < m.eng.length; i++) { const e = m.eng[i]; if (e.z < 0.22) continue; v3.set(e.x, e.y, e.z).applyMatrix4(mtx); const s = mtx.getMaxScaleOnAxis() * e.r * 10, L = s * (2.4 + 0.7 * Math.sin(t * 47 + i * 2.1)) * k, a = mtx.elements; const dx = a[8], dz = a[10], n = Math.hypot(dx, dz) || 1; over.put(K.BOLT, v3.x * 10 + 270 + dx / n * L * 0.7, v3.z * 10 + 480 + dz / n * L * 0.7, s * 0.85, L, Math.atan2(dx, -dz) , color, 1, 0, 0, v3.y); } }
function enemy(e, t, dt) {
  if (e.delay > 0) return; const big = e.boss || e.elite || e.mini, name = modelOf(e); if (e._kn) { const d = Math.exp(-13 * dt); e._kx *= d; e._kz *= d; e._kr *= d; e._kn *= d; if (e._kn < 0.02) e._kn = 0; } const x = e.x + (e.kx || 0) + (e._kn ? e._kx : 0), y = e.y - (e.ky || 0) + (e._kn ? e._kz : 0);
  const size = (e.type === 'missile' ? 40 : e.vis || e.size * (big ? 1.6 : e.type === 'carrier' ? 1.75 : 1.55)) / 10;
  if (e._lx == null) { e._lx = x; e._b = 0; e._h = big || e.part ? 0 : (Math.random() - 0.5) * 3; } if (dt > 0) { e._b += (Math.max(-0.6, Math.min(0.6, (x - e._lx) / dt / 330)) - e._b) * Math.min(1, dt * 7); e._lx = x; }
  const rot = e.type === 'missile' ? (e.ang || 0) - Math.PI / 2 : e.rot != null ? e.rot : e.ang != null && !big ? e.ang - Math.PI / 2 : 0;
  let h = e.seg ? -1.1 * e.seg : e._h; if (e.part && e.host && !e.seg) { const hm = fleet.models[modelOf(e.host)], hs = (e.host.vis || 300) / 10; if (hm && hm.top) h = hm.top(-(x - e.host.x) / 10 / hs, -(y - e.host.y) / 10 / hs) * hs * 0.92; }
  const tint = e.turned > 0 ? TURNED : e.shut ? SHUT : e.stasis > 0 ? STASIS : e.frozen > 0 ? ICE : e.ghost ? GHOST : e.shieldHp > 0 && big ? (e.shieldFlash > 0 ? WARDHIT : WARD) : e.enraged ? RAGE : e.cap === 'falseheir' || (e.part && e.spr === 'p_kestrel') ? HEIR : null;
  e._br = (e._br || 0) + ((e.broken > 0 ? 1 : 0) - (e._br || 0)) * Math.min(1, dt * 4);
  compose(wx(x), h, wz(y), (big ? -0.05 - 0.2 * e._br : 0) + (e._kn ? e._kn * (big ? 0.05 : 0.22) : 0), Math.PI - rot + 0.1 * e._br + (e._kn ? e._kr : 0), e._b * (e.boss ? 0.3 : 1) + 0.24 * e._br * ((e.id || 0) % 2 ? 1 : -1), e.cap === 'reaver' && e.role ? [-size, size, size] : e._kn && !big ? size * (1 + 0.10 * e._kn) : size, M);
  const m = fleet.put(name, M, t + (e.id || 0) * 0.37, e.flash > 0.01 ? (big ? 0.22 : 0.7) : 0, tint, e.boss ? 1.6 : e.cap || e.seg ? 2.4 : 7, e.shut ? -1.1 : 0, e.boss || e.seg ? 0.07 : e.cap ? 0.13 : 0.22);
  if (m && m.nodes) flames(m, M, FLAME[e.f] || '#ff8a2a', t + e._h, e.boss || e.cap ? 0.5 : 0.7); else over.put(K.DOT, x, y, size * 4, size * 4, 0, '#8a5a4a');
  if (big && e.broken > 0) { // helpless: smoke pours out and the page shouts where to aim
    if (dt > 0 && Math.random() < 0.5) puffs.puff(x + (Math.random() - 0.5) * size * 5, y + (Math.random() - 0.5) * size * 4, 9 + Math.random() * 8, Math.random() < 0.4 ? 'fire' : 'dust', (Math.random() - 0.5) * 40, -70, 0.8);
    const q = size * 5.4, n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * 0.5, k = q * (1.05 + 0.08 * Math.sin(t * 9 + i * 2)); over.put(K.SPEED, x + Math.sin(a) * k, y - Math.cos(a) * k * 0.9, 3, size * 0.75, a, i % 2 ? '#1a1117' : '#ffc648'); }
  } else if (big && e.open > 0) { const k = 1 + 0.06 * Math.sin(t * 12); over.put(K.TARGET, x, y, e.r * 0.85 * k, e.r * 0.85 * k, t, '#ffc648', 1, 0); }
  if (e.grav && !(e.broken > 0)) for (let i = 0; i < 18; i++) { const a = i * 2.4 + (i % 3) * 0.3, u = (t * 0.7 + i * 0.137) % 1, k = 90 + 330 * (e.grav > 0 ? 1 - u : u); over.put(K.SPEED, x + Math.sin(a) * k, y - Math.cos(a) * k, 2.4, 26, a, e.grav > 0 ? '#5b2f8f' : '#f3e6cb', Math.sin(u * 3.14)); }
  if (e.leader && !big && !(e.mode === 'path' && e.y < 0)) { const q = e.r * 1.5; for (const d of [-1, 1]) over.put(K.SHARD, x + d * 9, y - q, 8, 11, d * 0.6, '#ffc648'); }
  if (e.tell > 0 && !big) { const k = 1 + 0.25 * Math.sin(t * 40); over.put(K.STAR, x, y + e.r * 0.6, e.r * 0.5 * k, e.r * 0.5 * k, t * 6, '#ffe9a8', 1, 0, 0.35); }
  if (e.champ) { const c = CHAMPS[e.champ].color; over.put(K.RING, x, y, size * 6.2, size * 6.2, t, c, 1, 0, 0.07); }
  if (e.shieldHp > 0 && !big) { const r = big && e.vis ? e.vis * 0.53 : e.r * 1.45; over.put(K.BUBBLE, x, y, r, big ? r * 0.8 : r, 0, e.shieldFlash > 0 ? '#ffffff' : '#8fdcf5', 0.45 + 0.5 * e.shieldHp / e.shieldMax); }
  if (e.barbA) for (const a of e.barbA) over.put(K.SPEED, x + Math.cos(a) * e.r * 1.02, y + Math.sin(a) * e.r * 1.02, 2.6, 11, a + Math.PI / 2, '#1a1117');
  let ix = x - 14; for (const el of ELEMENT_IDS) if (window.stAct ? stAct(e, el) : false) { over.put(K.DOT, ix, y - e.r - 14, 6, 6, 0, ELEMENTS[el].color); ix += 13; }
}
const PK = { xp: ['pk_xp', 21], salt: ['pk_salt', 26], heal: ['pk_heal', 40], core: ['pk_core', 48], key: ['pk_key', 46], boon: ['pk_boon', 46] };
function ship(name, gx, gy, size, bank, t, tint, flash, h = 0, pitch = 0) { compose(wx(gx), h, wz(gy), pitch, 0, -bank, size / 10, M); const m = fleet.put(name, M, t, flash, tint); if (m && m.nodes) flames(m, M, '#46c2ee', t, 1.15); }
let bank = 0;
function player(t, dt) {
  const n = 'p_' + (HULLS[P.hullId] ? P.hullId : 'kestrel'), sz = HULLSZ[P.hullId] || 86; bank += (Math.max(-0.65, Math.min(0.65, (P.vx || 0) / 620)) - bank) * Math.min(1, dt * 10); const blink = P.inv > 0 && P.surging <= 0 && Math.floor(t * 14) % 2 === 0, x = P.x, y = P.y + (C.recoil > 0 ? Math.min(7, C.recoil * 58) : 0);
  ship(n, x, y, sz, bank, t, blink ? T4('#ffffff', .75) : null, 0, 0.6);
  outfit(x, y, sz, t);
  if (P.defT > 0) { const r = defReach(), k = P.defT / (P.S.defT || 0.3); over.put(K.RING, x, y, r, r, 0, '#ffd36a', 1, 0, 0.16 * k + 0.05); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + t * 14; over.put(K.SPEED, x + Math.sin(a) * r * 0.9, y - Math.cos(a) * r * 0.9, 4, 17, a + 1.2, i % 2 ? '#fff4d0' : '#1a1117', k + 0.2); } }
  if (P.hp / P.S.maxHp < 0.35 && dt > 0 && Math.random() < 0.3) puffs.puff(x + (Math.random() - 0.5) * 24, y + 16, 7, 'fire', 0, 180, 0.6);
  if (P.nerve > 0) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + t * 2.2; over.put(K.SPEED, x + Math.sin(a) * 56, y - Math.cos(a) * 56, 2.6, 9, a, i % 2 ? '#1a1117' : '#46c2ee', Math.min(1, P.nerve * 2)); }
  if (P.tether) { const S = P.tether.src, n = 15, sag = 26 * Math.sin(t * 13); let px = S.x, py = S.y + S.r * 0.4; for (let i = 1; i <= n; i++) { const u = i / n, qx = S.x + (x - S.x) * u + Math.sin(u * 3.14) * sag * 0.4, qy = S.y + S.r * 0.4 + (y - S.y - S.r * 0.4) * u; const a = Math.atan2(qx - px, py - qy), d = Math.hypot(qx - px, qy - py); over.put(K.BOLT, (px + qx) / 2, (py + qy) / 2, i % 2 ? 5 : 8, d * 0.62, a, i % 2 ? '#c8862e' : '#ffc648'); px = qx; py = qy; } over.put(K.TARGET, x, y, 44, 44, -t * 2, '#ff8a2a', 1, 0); }
  if (P.shield > 0) over.put(K.BUBBLE, x, y, 54, 54, 0, '#6fd6f5', 0.9);
  if (P.drones) for (const d of P.drones) ship('drone', d.x, d.y, 38, 0, t, null, 0, 0.5);
  if (P.blades) for (const b of P.blades) over.put(K.BOLT, b.x, b.y, 5, 20, t * 12, '#bfeaff');
  if (P.surging > 0 && C.sfx) { if (C.sfx.id === 'kestrel') for (const g of C.sfx.ghosts || []) ship('p_kestrel', g.x, g.y, 76, bank, t, HOLO, 0); else if (C.sfx.id === 'bulwark') over.put(K.RING, x, y, 78, 78, 0, '#ffc04a', 1, 0, 0.12); else if (C.sfx.id === 'strider') for (let i = 0; i < 6; i++) over.put(K.SPEED, x + Math.sin(i * 2.4 + t * 9) * 34, y + 60 + i * 9, 3, 46, Math.PI, '#ffd98a', 0.8); }
  if ((P.boon && P.boon.id === 'twin') || P.S.flags.shadow) ship(n, P.twinX, P.y, sz * 0.92, -bank, t, HOLO, 0);
  if (Input.pointerActive || P.focus) over.put(K.DOT, x, y, 6.5, 6.5, 0, '#ffffff'); 
}
let Dt = 0; function zone(z, t) {
  switch (z.kind) {
    case 'safe': return;
    case 'elaser': beams.column(z, t, Dt); return;
    case 'ray': beams.ray(z, t); return;
    case 'lane': over.put(K.LANE, z.x, H / 2, z.w / 2, H / 2 + 80, 0, '#e8432a', 0.75); return;
    case 'emine': compose(wx(z.x), 0, wz(z.y), 0, z.spin + t * 0.7, 0, 4.2, M); fleet.put('mine', M, t); over.put(K.RING, z.x, z.y, 27 + 3 * Math.sin(t * 7 + z.spin), 27 + 3 * Math.sin(t * 7 + z.spin), 0, '#e8432a', 0.9, 0, 0.09); return;
    case 'rock': compose(wx(z.x), 0, wz(z.y), z.rot, z.rot * 0.7, 0, z.r / 10 * 1.05, M); rocks.put(M, z.flash > 0 ? 0.75 : 0); return;
    case 'lob': { const k = Math.max(0, Math.min(1, 1 - z.warn / z.w0)); if (!z.hit) { over.put(K.TARGET, z.x, z.y, z.r, z.r, 0, '#e8432a', 0.95, k); const bx = z.sx + (z.x - z.sx) * k, by = z.sy + (z.y - z.sy) * k; over.put(K.ORB, bx, by, 15, 15, 0, '#ff8a2a', 1, 0, 0, Math.sin(k * Math.PI) * 14); } else { if (!z._b) { z._b = 1; puffs.boom(z.x, z.y, z.r * 1.8); } over.put(K.POOL, z.x, z.y, z.r, z.r, 0, '#ff7a2a', Math.min(1, z.t * 1.5)); } return; }
    case 'bolt': if (z.warn > 0) over.put(K.TARGET, z.x, z.y, z.r, z.r, 0, '#f0c030', 0.95, 0.3 + 0.2 * Math.sin(t * 30)); else { over.line(K.ZAP, z.x + 30, -80, z.x, z.y, 90, '#ffe27a', 1, z.x % 1); over.put(K.STAR, z.x, z.y, z.r, z.r, 0, '#ffe27a', 1, 0, 0.4); } return;
    case 'mine': over.put(K.ORB, z.x, z.y, 10, 10, 0, Math.floor(t * 6) % 2 ? '#ffffff' : '#ffc04a'); return;
    default: { const c = { sun: '#ff7ab8', blight: '#8fd84a', well: '#8f55cf', fire: '#ff7a2a' }[z.kind] || '#f3e6cb', a = Math.min(1, z.t * 2) * 0.85; if (z.kind === 'well') { over.put(K.VOID, z.x, z.y, z.r * 0.42, z.r * 0.42, 0, c, a); const k = 1 - (t * 1.4) % 1; over.put(K.RING, z.x, z.y, z.r * k, z.r * k, 0, c, a, 0, 0.05); } else over.put(K.POOL, z.x, z.y, z.r, z.r, z.x % 6, c, a); }
  }
}
// between legs the ship runs through a wall of dust, and the country on the other side is different
const ROAM = { 1: ['dunes', 'graveyard', 'debris'], 2: ['basalt', 'glass', 'storm'], 3: ['salt', 'city', 'rift'] };
function wipe(b, dt) { const w = C.wipe; if (!w) return; w.t += dt; if (!w.done && w.t > w.l * 0.5) { w.done = 1; if (b && !BY[b.stage] && b.kind !== 'boss') { const l = ROAM[b.act].filter((q) => q !== b.biome); b.biome = l[(b.legN - 1) % l.length]; setBiome(b.biome, true); } } if (w.t > w.l) C.wipe = null; }
function dust(t) { const w = C.wipe; if (!w) return; const c = { 1: ['#c98a52', '#e2b075', '#a8653e'], 2: ['#5d4654', '#7d5b5c', '#40303f'], 3: ['#cfd8c8', '#a9c4b8', '#eae3cc'] }[C.battle ? C.battle.act : 1], k = w.t / w.l, Q = [[], []]; for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) { const y = -420 + (H + 860) * (k * 1.9 - 0.45) - (r - 4) * 118 + (i % 2) * 50; if (y < -240 || y > H + 240) continue; const e = Math.abs(r - 4) / 4; for (const ink of [1, 0]) Q[ink].push([i * 108 + (r % 2) * 54 - 20, y, 140 * (1 - e * 0.35) + ink * 9, 124 * (1 - e * 0.35) + ink * 9, r + i * 2, ink ? '#1a1117' : c[r % 4 < 2 ? 0 : r % 3], (r * 0.13 + i * 0.29) % 1]); }
  for (const L of [Q[1], Q[0]]) for (const m of L) over.put(K.SMOKE, m[0], m[1], m[2], m[3], m[4], m[5], 1, -1, m[6]);
  for (let i = 0; i < 14; i++) over.put(K.SPEED, (i * 97) % W, ((i * 173 + t * 2600) % (H + 200)) - 100, 3, 80, 3.1416, '#fff3d6', 0.7 * Math.sin(Math.min(1, k) * 3.14)); }
function gates(t) { const G = C.gates; if (!G) return; for (const [x, c, d] of [[G.home, '#5fbf8a', 0], [G.deep, '#ff5a3a', 1]]) { const r = G.r; compose(wx(x), 0.4, wz(G.y), 0, 0, 0, r / 10 * 2.3, M); over.put(d ? K.VOID : K.BUBBLE, x, G.y, r * 0.95, r * 0.95, 0, d ? '#ff5a3a' : '#5fbf8a', d ? 0.9 : 1); if (!d) over.put(K.DOT, x, G.y, r * 0.6, r * 0.6, 0, '#a9efc4', 0.55); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + t * (d ? -1.6 : 0.7); over.put(d ? K.SHARD : K.BALL, x + Math.sin(a) * r, G.y - Math.cos(a) * r, d ? 12 : 9, d ? 20 : 9, a, i % 2 ? c : '#f3e6cb'); } over.put(K.RING, x, G.y, r * 0.98, r * 0.98, 0, c, 1, 0, 0.09); for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i * 0.25) % 1; over.put(K.SHARD, x, G.y + r * (0.7 - 1.3 * u) * (d ? 1 : -1), 15, 13, d ? 0 : 3.1416, '#fff3d6', Math.sin(u * 3.14)); } } }
// turns and arena pieces
function scene2(t, dt) {
  const T = C.turn, A = C.arena; if (T) {
    if (T.id === 'beacon') { over.put(K.TARGET, T.x, T.y, T.r, T.r, 0, T.inside ? '#ffc648' : '#46c2ee', 0.95, T.p); over.put(K.RING, T.x, T.y, T.r * 1.12, T.r * 1.12, 0, T.inside ? '#ffc648' : '#46c2ee', 1, 0, 0.05); compose(wx(T.x), -0.5, wz(T.y), 0, t, 0, 5.4, M); fleet.put('node_shield', M, t); }
    else if (T.id === 'gates') { let nx = null; for (const g of T.g) if (!g.s && (!nx || g.y > nx.y)) nx = g; for (const g of T.g) if (g.s !== 1 && g.y > -80) { const on = g === nx, r = g.r * (on ? 1.05 + 0.07 * Math.sin(t * 9) : 0.9); over.put(K.RING, g.x, g.y, r, r, 0, on ? '#46c2ee' : '#8fb9c4', 1, 0, on ? 0.13 : 0.08); for (const s of [-1, 1]) over.put(K.SHARD, g.x + s * (r + 7), g.y, 7, 12, 0, on ? '#ffc648' : '#c9b48e'); if (on) for (let i = 0; i < 3; i++) over.put(K.SHARD, g.x, g.y + 22 - i * 15, 9, 6, 0, '#46c2ee', ((t * 3 + i) % 3) / 3 + 0.2); } }
    else if (T.id === 'rescue') { over.put(K.RING, T.x, T.y, T.r, T.r, 0, T.inside ? '#8dd6a0' : '#f3e6cb', 1, 0, 0.06); over.put(K.TARGET, T.x, T.y, T.r, T.r, 0, '#8dd6a0', 0.9, Math.min(1, T.p)); compose(wx(T.x), 0, wz(T.y), 0.4, t * 0.8, 0.3, 5.6, M); fleet.put('pk_heal', M, t); if (dt > 0 && Math.random() < 0.3) puffs.puff(T.x, T.y, 7, 'dust', 20, -50, 0.7); }
  }
  if (C.gale) for (let i = 0; i < 30; i++) { const y = (i * 173 + 40) % H, d = Math.sign(C.gale), x = ((i * 97 + t * 620 * (0.7 + (i % 5) * 0.14)) % (W + 160)) - 80; over.put(K.SPEED, d > 0 ? x : W - x, y, 2.6, 34 + (i % 4) * 14, d * 1.5708, i % 3 ? '#fff6dc' : '#1a1117', Math.min(0.85, Math.abs(C.gale) * 1.3)); }
  if (A) { const w = A.warn > 0; if (w) { over.line(K.WARN, A.tl, -80, A.tl, H + 80, 26, '#e8322a', 0.9); over.line(K.WARN, A.tr, -80, A.tr, H + 80, 26, '#e8322a', 0.9); } else for (const [x, s] of [[A.l, -1], [A.r, 1]]) if (s < 0 ? x > 2 : x < W - 2) { for (const [o, r, c] of [[150, 120, '#4a1f22'], [92, 84, '#7a2f22'], [44, 52, '#b5502c']]) for (let i = 0; i < 16; i++) { const y = ((i * 84 + o * 3 + t * (30 + o * 0.5)) % 1344) - 90; over.put(K.SMOKE, x + s * o, y, r, r, 0, c, 1, 0, ((i * 7 + o) % 23) / 23); } over.line(K.BEAM, x, -100, x, H + 100, 30, '#ff8a2a'); } }
  for (const z of C.zones) if (z.kind === 'safe') { const k = 1 - Math.max(0, z.warn) / z.w0; if (z.warn > 0) { for (let i = 0; i < 26; i++) { const x = (i % 6) * 104 + (i % 2) * 40, y = ((i * 71) % 12) * (H / 11); if (!z.spots.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < 110 ** 2)) over.put(K.TARGET, x, y, 50, 50, 0, '#ff5a2a', 0.3 + 0.55 * k, k); } } else over.put(K.STAR, W / 2, H * 0.4, 620 * (1 - z.t), 620 * (1 - z.t), 0, '#fff0b0', Math.min(1, z.t * 2)); for (const s of z.spots) { over.put(K.BUBBLE, s.x, s.y, z.r, z.r, 0, '#6fd6f5', 1); over.put(K.RING, s.x, s.y, z.r * (1.04 + 0.04 * Math.sin(t * 10)), z.r * 1.04, 0, '#46c2ee', 1, 0, 0.09); } }
}
const rg = new T.DodecahedronGeometry(1, 2); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - 0.3 * Math.max(0, Math.sin(x * 3.1 + y * 2.3) * Math.sin(z * 3.7 + 1)); p.setXYZ(i, Math.round(x * k * 3.2) / 3.2, Math.round(y * k * 3.2) / 3.2, Math.round(z * k * 3.2) / 3.2); } rg.computeVertexNormals(); rg.deleteAttribute('uv'); }
import { Batch, dress } from './fleet.js'; const rocks = new Batch(sc, dress(rg, new T.Color(0.62, 0.45, 0.38), 0), 40);
// enemy shots: whatever colour the simulation gives, print it saturated and mid-dark so the ring reads on sand, salt and ember
const _d = {}, deep = (h) => _d[h] || (_d[h] = (() => { const c = new T.Color(h), o = {}; c.getHSL(o, T.SRGBColorSpace); if (o.h > 0.09 && o.h < 0.19) o.h = 0.975; c.setHSL(o.h, Math.max(0.82, o.s), Math.min(0.5, o.l), T.SRGBColorSpace); return '#' + c.getHexString(); })());
// each house loads its guns with something of its own
const HOUSE_SHOT = { corvane: { k: K.SLUG, w: 1, h: 1, spin: 4 }, ashguard: { k: K.SUN, w: 1.1, h: 1.1, spin: 2 }, lattice: { k: K.SEED, w: 1, h: 1.08 }, riftborn: { k: K.RIFT, w: 1.05, h: 1.05 }, throne: { k: K.GEM, w: 0.92, h: 1.25 } };
// ---- player shots: element gives the colour and the cut, the heaviest payload gives the shape, everything else is hung on it
const SHAPE = { thermal: K.EMBER, cryo: K.CRYSTAL, arc: K.JAG, toxin: K.BLOB, void: K.BLOB };
const beamTint = (t) => { const l = ELEMENT_IDS.filter((e) => P.S.infuse[e] > 0); return l.length && Math.floor(t * 3) % 2 ? ELEMENTS[l[Math.floor(t * 1.5) % l.length]].color : '#46c2ee'; };
function shotLook(b, t, dt) {
  const el = b.prism || b.tin, c = el ? ELEMENTS[el].color : b.evo || b.color || '#46c2ee', fade = b.ghosted ? 0.72 : 1, a = Math.atan2(b.vx, -b.vy), v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v, ph = b.age * 0.7 + (b.d0 || 0) * 0.13;
  if (b.kind === 'flame') { over.put(K.FLAME, b.x, b.y, b.r * 0.95, b.r * 0.95, 0, el || b.evo ? c : b.life > 0.22 ? '#ff9a2e' : '#d8432a', fade, Math.max(0, 1 - b.life * 3), b.x * 0.37 % 1); return; }
  if (b.kind === 'wave') { over.put(K.WAVE, b.x, b.y, b.ww, 26 + (b.swell ? b.age * 12 : 0), a, c, Math.min(1, b.life * 2) * fade); if (b.saw || b.barb) for (const s of [-0.7, -0.35, 0, 0.35, 0.7]) over.put(K.SPEED, b.x - uy * b.ww * s, b.y + ux * b.ww * s, 3.5, 13, a, '#1a1117'); return; }
  if (b.kind === 'orb') { over.put(K.VOID, b.x, b.y, b.r * 1.5, b.r * 1.5, 0, el ? c : '#8f55cf'); return; }
  if (b.kind === 'rail') { over.put(K.RAIL, b.x - ux * 50, b.y - uy * 50, 9 * (b.swell ? 1 + b.age : 1), 62, a, c, fade); if (b.saw) over.put(K.SAW, b.x, b.y, 16, 16, t * 20, c); return; }
  if (b.kind === 'moon') { const r = Math.max(10, b.r * 1.5); over.put(b.saw ? K.SAW : K.BALL, b.x, b.y, r, r, b.saw ? t * 14 : 0, c); return; }
  if (b.kind === 'sky') { over.put(K.EMBER, b.x, b.y - 26, 15, 52, Math.PI, c); return; }
  const r = Math.max(6.4, b.r * 1.6);
  if (b.kind === 'missile') { compose(wx(b.x), 0, wz(b.y), 0, -a, 0, 3.4 * Math.max(0.8, b.r / 5), M); fleet.put('missile', M, t); if (dt > 0 && Math.random() < 0.35) puffs.puff(b.x, b.y + 12, 4.5, 'dust', 0, 60, 0.35); if (el) over.put(K.BOLT, b.x - ux * 16, b.y - uy * 16, 5, 13, a, c); }
  else if (b.saw > 0 || b.grind > 0 || b.bit) over.put(K.SAW, b.x, b.y, r * 2.1, r * 2.1, t * 22 + ph, c, fade);
  else if (b.boom >= 0 && b.boom !== undefined && b.boom !== null && fmHas('boom')) over.put(K.BOOM, b.x, b.y, r * 2.1, r * 2.1, b.back2 ? t * 16 + ph : a + Math.sin(b.age * 14) * 0.5, c, fade);
  else if (b.swell || b.melt) over.put(K.BALL, b.x, b.y, r * 1.35, r * 1.35, 0, c, fade);
  else over.put(b.kind === 'glob' ? K.BLOB : SHAPE[el || (b.el === 'kinetic' ? '' : b.el)] || K.BOLT, b.x, b.y, r * (b.kind === 'glob' ? 1.3 : 1.05), r * (b.kind === 'glob' ? 1.7 : 3.5), a, c, fade, 0, ph % 1);
  if (b.swell && el) over.put(SHAPE[el] || K.BOLT, b.x - ux * r * 1.8, b.y - uy * r * 1.8, r * 0.7, r * 1.9, a, c, fade, 0, ph % 1);
  if (b.barb) for (const s of [-1, 1]) over.put(K.SPEED, b.x + -uy * s * r * 1.2 - ux * r, b.y + ux * s * r * 1.2 - uy * r, 2.4, r * 1.3, a + s * 0.7, '#1a1117', fade);
  if (b.blast) over.put(K.DOT, b.x + ux * r * 1.7, b.y + uy * r * 1.7, 4.6 + b.blast, 4.6 + b.blast, 0, '#ff5230', fade);
  if (b.home && b.fx && fmHas('seek')) over.put(K.EYE, b.x + ux * r * 0.5, b.y + uy * r * 0.5, 5.4, 5.4, a, '#ffffff', fade);
}
const fmHas = (k) => P.S.m && P.S.m[k] > 0;
// ---- what the build bolts onto the ship
function outfit(x, y, sz, t) {
  const m = P.S.m || {}, bk = bank, put = (name, ox, oy, s, rot = 0, h = 0.7) => { compose(wx(x + ox * Math.cos(bk)), h - ox * 0.1 * Math.sin(bk), wz(y + oy), 0, -rot, -bk, s / 10, M); fleet.put(name, M, t); };
  const k = sz / 84; for (let j = 0; j < Math.min(4, m.fan || 0); j++) for (const s of [-1, 1]) put('turret_corvane', s * (15 + 9 * j) * k, (4 + 5 * j) * k, 15, Math.PI + s * (0.13 + 0.14 * (j + 1)));
  for (let j = 0; j < Math.min(3, m.flank || 0); j++) for (const s of [-1, 1]) put('turret_ashguard', s * (31 + 4 * j) * k, (14 + 9 * j) * k, 17, Math.PI + s * 1.35);
  for (let j = 0; j < Math.min(3, m.echo || 0); j++) put('turret_lattice', (j - (Math.min(3, m.echo) - 1) / 2) * 10 * k, -22 * k, 14, Math.PI);
  if (m.ring) { const n = 3 + 2 * Math.min(4, m.ring); for (let i = 0; i < n; i++) { const a = i * 6.283 / n + t * 0.8; over.put(K.SPEED, x + Math.sin(a) * 47, y - Math.cos(a) * 47, 3.4, 9, a, i % 2 ? '#1a1117' : '#ffc648'); } }
  if (m.helix) for (const s of [0, Math.PI]) over.put(K.BALL, x + Math.sin(t * 6 + s) * 18, y - 34 - Math.cos(t * 6 + s) * 5, 6, 6, 0, '#f3e6cb');
  if (m.barb) for (let i = 0; i < 2 + 2 * m.barb; i++) { const s = i % 2 ? 1 : -1, j = i >> 1; over.put(K.SPEED, x + s * (20 + j * 8) * k, y + (2 + j * 7) * k, 2.4, 10, s * 0.5, '#1a1117'); }
  if (P.evo) { const c = EVOLUTIONS[P.evo].color; for (let i = 0; i < 6; i++) { const a = i * 1.047 - t * 0.6; over.put(K.CRYSTAL, x + Math.sin(a) * 40, y - Math.cos(a) * 40, 4, 9, a, c); } }
}
let clock = 0, kick = 0;
function render() { R.setRenderTarget(rt); const c = sky && sky.clear || [0.86, 0.6, 0.4]; R.setClearColor(new T.Color(...c), 1); R.clear(); R.render(sc, cam); R.setRenderTarget(null); R.clear(); R.render(ink.scene, cam); R.render(over.scene, cam); }
function begin(dt) { chk(); clock += dt; ink.u.t.value = clock; over.begin(clock); fleet.begin(); rocks.begin(); const g = document.getElementById('game').getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(DPR, 0, 0, DPR, 0, 0); return g; }
window.drawCombat = (dt) => {
  watch(performance.now()); const g = begin(dt), b = C.battle, t = clock;
  if (b && b !== bRef) { bRef = b; beams.reset(); const l = b.kind === 'boss' ? [['dunes', 'basalt', 'salt'][b.act - 1]] : BY[b.stage] ? [BY[b.stage]] : ACTS[b.act] || ACTS[1]; b.biome = b.biome || l[Math.random() * l.length | 0]; setBiome(b.biome, true); for (const w of ['pk_xp', 'pk_salt', 'pk_heal', 'pk_core', 'missile', 'p_' + P.hullId]) fleet.want(w); }
  wipe(b, dt); const sp = (C.bossRef ? 9 : 15) * (1 + 3.4 * Math.sin(Math.min(1, C.rush || 0) * 3.14159 * 0.5)) * (P.surging > 0 && C.sfx && C.sfx.id === 'strider' ? 0.4 : 1); world.update(dt, sp * dt, { x: wx(P.x), z: wz(P.y) });
  // camera: leans with the ship, jolts with hits
  const s = Math.min(1.1, (C.shake || 0) / 16) * FEEL.shake; cam.position.set(home.x + (P.x - 270) * 0.012 + (Math.random() - 0.5) * s * 2, home.y, home.z + (Math.random() - 0.5) * s * 2); cam.updateMatrixWorld(true);
  Dt = dt; for (const z of C.zones) if (z.kind !== 'elaser' && z.kind !== 'ray') zone(z, t);
  scene2(t, dt);
  for (const p of C.pickups) { const a = PK[p.kind]; if (!a) continue; const sz = p.kind === 'xp' && p.v > 3 ? 30 : a[1]; compose(wx(p.x), 0.5, wz(p.y), 0.5, t * 2.4 + p.x, 0, sz / 10, M); const B = p.kind === 'boon' ? BOONS[p.id] : null; if (B) over.put(K.RING, p.x, p.y, 34 + 3 * Math.sin(t * 7), 34 + 3 * Math.sin(t * 7), 0, B.color, 1, 0, 0.09); fleet.put(a[0], M, t); }
  for (const e of C.enemies) enemy(e, t, dt); player(t, dt); puffs.step(dt, sp);
  for (const z of C.zones) if (z.kind === 'elaser' || z.kind === 'ray') zone(z, t); beams.leave(t, dt); // over the hulls they are bolted to
  for (const z of C.trails || []) { const k = Math.max(0, z.t / z.t0); over.put(K.FLAME, z.x, z.y, z.r * (0.35 + 0.65 * k), z.r * (0.35 + 0.65 * k), 0, ELEMENTS[z.el].color, Math.min(1, k * 2.2), 1 - k, z.x * 0.37 % 1); }
  let prev = null, links = 0; for (const b of C.pb) { if (b.wire && !b.dead) { if (prev && links < 34) { const d = Math.hypot(prev.x - b.x, prev.y - b.y); if (d > 14 && d < 110) { links++; over.line(K.ZAP, prev.x, prev.y, b.x, b.y, 34, '#ffe95a', 0.9, b.x * 0.013 % 1); } } prev = b; } shotLook(b, t, dt); }
  beams.lance(t, dt, beamTint);
  for (const z of C.bolts) for (let i = 1; i < z.pts.length; i++) over.line(K.ZAP, z.pts[i - 1].x, z.pts[i - 1].y, z.pts[i].x, z.pts[i].y, 56, z.color, Math.min(1, z.t * 10), i * 0.31);
  for (const f of C.fx) { const k = Math.max(0, f.t / f.t0); if (f.k === 'p') over.put(K.DOT, f.x, f.y, f.r * 0.5 + f.r * k, f.r * 0.5 + f.r * k, 0, f.color); else if (f.k === 'pop') over.put(K.STAR, f.x, f.y, f.r * (1.15 - 0.4 * k), f.r * (1.15 - 0.4 * k), f.x, k > 0.55 ? '#fff0b0' : f.color, 1, 0, f.x * 0.01 % 1); else if (f.k === 'ring') { const r = Math.max(2, f.inward ? f.r * k : f.r * (1 - k * 0.7)); over.put(K.RING, f.x, f.y, r, r, 0, f.color, 1, 0, 0.03 + 0.09 * k); } else if (f.k === 'boom' && !f._s) { f._s = 1; puffs.boom(f.x, f.y, f.size); } }
  puffs.over(over, dt); bursts(dt);
  for (const b of C.eb) { const age = 8 - (b.life ?? 8), g = age < 0.08 ? 0.5 + age * 6 : 1, r = b.r * 2.2 * g, c = deep(b.color), v = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vx, -b.vy), h = HOUSE_SHOT[b.f] || HOUSE_SHOT.corvane; if (v > 60 && !b.orbit && !(b.wait > 0)) { const L = r * (1.1 + Math.min(1.5, v / 260)); over.put(K.TAIL, b.x - b.vx / v * L * 0.95, b.y - b.vy / v * L * 0.95, r * 0.95, L, a, c, 0.95, 0, b.x * 0.01 % 1); } over.put(h.k, b.x, b.y, r * h.w, r * h.h, h.spin ? t * h.spin + b.r : a, c, 1, 0, (b.sp || b.r) * 0.0137 % 1); }
  impact.draw(over, dt, P.x, P.y); gates(t); dust(t);
  over.end(); fleet.end(); rocks.end(); render(); drawTexts(g, project, t); drawHUD(g, project, t, dt, hurt);
};
window.playAnim = (name, x, y, size) => { const f = C.battle && C.battle.faction; puffs.boom(x, y, size * 0.8, f === 'riftborn' ? 'rift' : f === 'lattice' ? 'verd' : 'fire', { corvane: [0.8, 0.4, 0.2], ashguard: [0.66, 0.2, 0.2], lattice: [0.36, 0.65, 0.57], riftborn: [0.5, 0.32, 0.7], throne: [0.9, 0.85, 0.75] }[f]); return true; };
window.drawScene = (dt, act = 0, o = {}) => {
  if (window.UI && typeof UI.opaque === 'function' && UI.opaque()) return; begin(dt); setBiome(o.ships ? 'title' : (ACTS[act] || ACTS[0])[0]); world.update(dt, 10 * dt, { x: 0, z: 20 }); cam.position.copy(home); cam.updateMatrixWorld(true);
  if (o.ships) { const h = store.get('vf_lasthull', 'kestrel'); ship('p_' + (HULLS[h] ? h : 'kestrel'), 270 + Math.sin(clock * 0.7) * 50, H * 0.62 + Math.sin(clock * 1.3) * 10, 130, Math.cos(clock * 0.7) * 0.2, clock, null, 0); } puffs.step(dt, 10); over.end(); fleet.end(); rocks.end(); render();
};
// moments the simulation announces
let lastTier = 0, hurt = 0, burst = []; export const hurtK = () => hurt;
window.FX = (type, d = {}) => { const x = d.x ?? P.x, y = d.y ?? P.y;
  if (type === 'surge') { burst.push({ x, y, r: 150, t: 0.4, l: 0.4, c: '#46c2ee' }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; puffs.puff(x + Math.cos(a) * 40, y + Math.sin(a) * 40, 16, 'dust', Math.cos(a) * 260, Math.sin(a) * 260, 0.6); } }
  else if (type === 'evolve') { for (const q of [90, 170]) burst.push({ x, y, r: q, t: 0.7, l: 0.7, c: d.color }); } else if (type === 'playerHit') { hurt = 1; impact.hit(x, y, 3.14, '#ff5230', 2.6, 'throne', true); }
  else if (type === 'strike') { const e = d.e, big = e.boss || e.cap || e.part; impact.hit(x, y, d.a, d.c, d.k, e.f, d.heavy); if (!e._kn || d.k > e._kn) { const f = (big ? 2.2 : 6.5) * Math.min(1.8, d.k); e._kx = Math.sin(d.a) * f; e._kz = -Math.cos(d.a) * f; e._kr = big ? 0 : (Math.random() - 0.5) * 0.35 * d.k; e._kn = Math.min(1.6, d.k); } }
  else if (type === 'muzzle') impact.muzzle(d.ox || 0, d.oy ?? -30, d.a || 0, d.s || 15, d.c);
  else if (type === 'kill') { const sz = d.size || 40; impact.chips(x, y, d.big || d.boss ? 26 : 5 + sz / 11, d.f, 200 + sz * 2.4, d.big ? 13 : 5 + sz / 16); impact.hit(x, y, 0, '#ffb04a', Math.min(4.5, 1 + sz / 40), d.f); if (sz > 60) burst.push({ x, y, r: sz * 1.5, t: 0.32, l: 0.32, c: '#ffc648' }); } else if (type === 'phase') { burst.push({ x, y, r: 260, t: 0.5, l: 0.5, c: '#ff7a3a' }); puffs.boom(x, y + 40, 150); }
  else if (type === 'partlost') puffs.boom(x, y, 90);
  else if (type === 'break') { burst.push({ x, y, r: 230, t: 0.5, l: 0.5, c: '#ffc648' }); puffs.boom(x, y, 130); }
  else if (type === 'foldIn' || type === 'foldOut') burst.push({ x, y, r: 70, t: 0.3, l: 0.3, c: '#a765e0' }); else if (type === 'surgeReady' || type === 'nerve') burst.push({ x, y, r: 80, t: 0.35, l: 0.35, c: '#46c2ee' });
  else if (type === 'rout') burst.push({ x, y, r: 110, t: 0.4, l: 0.4, c: '#ffc648' });
  else if (type === 'chain' && (d.tier || 0) > lastTier) burst.push({ x, y, r: 90, t: 0.3, l: 0.3, c: '#ffd36a' }); if (type === 'chain') lastTier = d.tier || 0; };
function bursts(dt) { hurt = Math.max(0, hurt - dt * 2.6); for (let i = burst.length; i--;) { const b = burst[i]; b.t -= dt; if (b.t <= 0) { burst.splice(i, 1); continue; } const k = 1 - b.t / b.l, r = b.r * (0.35 + 0.65 * Math.sqrt(k)); over.put(K.RING, b.x, b.y, r, r, 0, b.c, 1, 0, 0.1 * (1 - k) + 0.02); for (let j = 0; j < 14; j++) { const a = j * 0.449 + b.r, q = r * (1.1 + 0.15 * (j % 3)); over.put(K.SPEED, b.x + Math.sin(a) * q, b.y - Math.cos(a) * q, 3.5 * (1 - k), b.r * 0.22, a, j % 2 ? '#1a1117' : b.c); } } }
window.Stage3D = { fleet, world, project, setBiome, get q() { return q; }, info: () => R.info.render, frame: () => ({ q, w: rt && rt.width, h: rt && rt.height }) };
