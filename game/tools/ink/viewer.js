// Ink viewer: draws GLBs with the game's own ink pass on a transparent (or dune-coloured) ground. Driven by shoot.js.
import * as T from 'three'; import { makeInk, makeTarget, loadModel, SUN } from '../../src/ink.js';
const R = new T.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); R.outputColorSpace = T.LinearSRGBColorSpace; document.body.appendChild(R.domElement);
window.shoot = async (o) => { // {url,w,h,view:'top'|'three'|'front'|[x,y,z],line,D,fit,look:[x,y,z],fov,rot}
  const D = o.D || 2, w = Math.round(o.w * D), h = Math.round(o.h * D); R.setPixelRatio(1); R.setSize(w, h); const rt = makeTarget(w, h), ink = makeInk(rt), sc = new T.Scene();
  const m = await loadModel(o.url); const g = new T.Group(); g.add(m); if (o.rot) g.rotation.set(...o.rot.map((d) => d * Math.PI / 180)); sc.add(g); g.updateMatrixWorld(true);
  const bb = new T.Box3().setFromObject(g), c = bb.getCenter(new T.Vector3()), r = bb.getSize(new T.Vector3()).length() / 2;
  const dir = new T.Vector3(...(Array.isArray(o.view) ? o.view : { top: [0, 1, .34], three: [.55, .62, .8], front: [0, .08, 1] }[o.view || 'top'])).normalize(), fov = o.fov || 24; if (o.look) c.set(...o.look);
  const dist = (o.dist || r / Math.sin(fov * Math.PI / 360)) / (o.fit || 1) ; const cam = new T.PerspectiveCamera(fov, w / h, dist * .05, dist * 4); cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); if (o.up) { cam.up.set(...o.up); cam.lookAt(c); }
  if (o.sun) SUN.set(...o.sun).normalize(); else SUN.set(-.55, .75, .35).normalize();
  // depth edges are tuned for the game's scale, so bring the model to it
  const S = 100 / dist; g.scale.setScalar(S); g.position.multiplyScalar(S); cam.position.multiplyScalar(S); cam.near *= S; cam.far *= S; cam.updateProjectionMatrix();
  ink.u.D.value = D; ink.u.nf.value.set(cam.near, cam.far); ink.u.alpha.value = 1; ink.u.line.value = o.line || 1; ink.u.t.value = o.t || 0;
  R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(ink.scene, cam); let n = 0; g.traverse((q) => { if (q.isMesh) n += q.geometry.index ? q.geometry.index.count / 3 : q.geometry.attributes.position.count / 3; });
  return { png: R.domElement.toDataURL('image/png'), tris: n };
}; window.ready = 1;
