// Map studio (browser side, driven by build.js): landmark sprites and the painted land, both through the game's ink pass (src/ink.js)
// with one shared camera: orthographic, looking down at ELEV degrees, 1 world unit = 10 map units.
import * as T from 'three'; import { makeInk, makeTarget, loadModel, SUN, NOISE, OUT, mat3 } from '../../src/ink.js'; import { land, W, ELEV } from './land.js';
const R = new T.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); R.outputColorSpace = T.LinearSRGBColorSpace; R.setPixelRatio(1);
const sun = new T.Vector3(-.62, .76, .2).normalize(); SUN.copy(sun);
const se = Math.sin(ELEV), ce = Math.cos(ELEV); const DIR = new T.Vector3(0, se, ce);
const cache = {}; const model = async (n) => (cache[n] ||= await loadModel('/' + (n.startsWith('assets/') ? n : 'tools/map/glb/' + n + '.glb')));
const flat = mat3({ side: T.DoubleSide, uniforms: { L: { value: sun } }, vertexShader: `uniform vec3 L; void main(){ vec4 p=modelMatrix*vec4(position,1.); p.xyz-=L*(p.y/L.y); p.y+=.01; gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `precision highp float; ${OUT} void main(){ float h=step(.35,fract((gl_FragCoord.x+gl_FragCoord.y)/9.)); oC=vec4(vec3(.21,.1,.2)*mix(.78,.62,h),mix(.78,.62,h)); oN=vec4(1.); }` });
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function orthoCam(l, r, b, t) { const c = new T.OrthographicCamera(l, r, t, b, 1, 2000); c.position.copy(DIR).multiplyScalar(1000); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; }
// {n, s (width in map units), k (px per map unit), D, rot, top, line} -> {png,w,h,ax,ay} in map units; ax,ay = where the ground centre is
window.sprite = async (o) => { const S = o.s / 10, sc = new T.Scene(), g = new T.Group(); g.add((await model(o.n)).clone()); g.scale.setScalar(S); if (o.rot) g.rotation.set(...o.rot.map((d) => d * Math.PI / 180)); g.position.y = o.lift || 0; sc.add(g); g.updateMatrixWorld(true);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const v = new T.Vector3(), up = o.top ? new T.Vector3(0, 0, -1) : new T.Vector3(0, ce, -se), add = (p) => { const y = p.dot(up); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  g.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); add(v); if (!o.top) { v.addScaledVector(sun, -v.y / sun.y); add(v); } } });
  const pad = .5, k = o.k * 10; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad; const w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k); R.setSize(w, h);
  const cam = orthoCam(x0, x1, y0, y1); if (o.top) { cam.position.set(0, 1000, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); }
  const out = cnv(w, h), c2 = out.getContext('2d');
  if (!o.top) { sc.overrideMaterial = flat; R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); c2.drawImage(R.domElement, 0, 0); sc.overrideMaterial = null; }
  const rt = makeTarget(w, h), ink = makeInk(rt); ink.u.D.value = o.D || 4; ink.u.nf.value.set(1, 2000); ink.u.ortho.value = 1; ink.u.alpha.value = 1; ink.u.line.value = o.line || 1; ink.u.shO.value.setRGB(.5, .42, .6);
  R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); R.setRenderTarget(null); R.clear(); R.render(ink.scene, cam); c2.drawImage(R.domElement, 0, 0); rt.dispose();
  return { png: out.toDataURL('image/png'), w: +(w / o.k).toFixed(1), h: +(h / o.k).toFixed(1), ax: +(-x0 * 10).toFixed(1), ay: +(y1 * 10).toFixed(1) }; };
window.strip = (o) => land(o, { T, R, model, sun, orthoCam, makeInk, makeTarget, NOISE, OUT, mat3, cnv }); window.ready = 1;
