// FLEET: every ship is one merged, instanced mesh per moving node, so a full screen of enemies costs a handful of draw calls.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUN, OUT, GROUND, mat3 } from './ink.js';
const KIND = { p: 0, m: 1, g: 2, s: 3, e: 4 };
const VS = `in vec4 aC; in float aI; in float fxF; in vec4 fxT; out vec3 n,w; out vec4 vC; out float vI,vF; out vec4 vT;
void main(){ mat4 M=modelMatrix*instanceMatrix; n=mat3(M)*normal; vec4 p=M*vec4(position,1.); w=p.xyz; vC=aC; vI=aI; vF=fxF; vT=fxT; gl_Position=projectionMatrix*viewMatrix*p; }`;
const FS = `precision highp float; in vec3 n,w; in vec4 vC; in float vI,vF; in vec4 vT; uniform vec3 L; ${OUT}
void main(){ vec3 N=normalize(n); vec3 V=normalize(cameraPosition-w); if(dot(N,V)<0.) N=-N; float k=vC.a; float l=dot(N,L)*.5+.5; vec3 col=vC.rgb;
 if(k>.5&&k<2.5) col+=vec3(1.,.95,.8)*step(.45,pow(max(dot(reflect(-L,N),V),0.),k>1.5?60.:24.))*.5;
 float rim=pow(1.-max(dot(N,V),0.),3.); col=mix(col,vT.rgb,vT.a); col=mix(col,vec3(1.,.98,.9),vF); oC=vec4(col,(k>3.5||vF>.5)?2.:l+rim*.12); oN=vec4(N*.5+.5,vI); }`;
export const shipMat = mat3({ uniforms: { L: { value: SUN } }, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide });
const shadeMat = mat3({ uniforms: { L: { value: SUN } }, transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendEquation: T.MinEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  vertexShader: `uniform vec3 L; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); float k=(p.y-(${GROUND}.))/L.y; p.xyz-=L*k; gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `precision highp float; ${OUT} void main(){ oC=vec4(1.,1.,1.,.13); oN=vec4(1.); }` });
let nid = 0.25; const step = () => (nid = nid > 0.94 ? 0.25 : nid + 0.0113);
export function dress(g, col, kind) { const n = g.attributes.position.count, c = new Float32Array(n * 4), i = new Float32Array(n).fill(step()); for (let k = 0; k < n; k++) c.set([col.r, col.g, col.b, kind], k * 4); g.setAttribute('aC', new T.BufferAttribute(c, 4)); g.setAttribute('aI', new T.BufferAttribute(i, 1)); return g; }
export class Batch { // one geometry, many instances, optional shadow
  constructor(scene, geo, cap, shadow = true) {
    geo = geo.clone(); this.f = new T.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(T.DynamicDrawUsage); this.t = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('fxF', this.f); geo.setAttribute('fxT', this.t); this.cap = cap; this.m = new T.InstancedMesh(geo, shipMat, cap); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(this.m); this.m.count = 0;
    if (shadow) { this.s = new T.InstancedMesh(geo, shadeMat, cap); this.s.instanceMatrix = this.m.instanceMatrix; this.s.frustumCulled = false; this.s.renderOrder = 1; this.s.count = 0; scene.add(this.s); }
  }
  begin() { this.n = 0; }
  put(mtx, flash = 0, tint = null) { if (this.n >= this.cap) return; this.m.setMatrixAt(this.n, mtx); this.f.array[this.n] = flash; if (tint) this.t.array.set(tint, this.n * 4); else this.t.array.fill(0, this.n * 4, this.n * 4 + 4); this.n++; }
  end() { this.m.count = this.n; if (this.s) this.s.count = this.n; if (this.n) { this.m.instanceMatrix.needsUpdate = true; this.f.needsUpdate = true; this.t.needsUpdate = true; } }
}
const _m = new T.Matrix4(), _r = new T.Matrix4(), _p = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
export const compose = (x, y, z, rx, ry, rz, s, out = _p) => out.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? _s.setScalar(s) : _s.set(...s));
export class Fleet {
  constructor(scene) { this.scene = scene; this.models = {}; this.ld = new GLTFLoader(); }
  has(n) { const m = this.models[n]; return !!(m && m.nodes); }
  // Loads on first use; draws nothing until ready.
  want(name) { if (this.models[name]) return this.models[name].p; const M = this.models[name] = { nodes: null, eng: [], gun: [] }; M.p = this.ld.loadAsync('assets/models/' + name + '.glb').then((g) => this.build(M, g.scene, name), () => { M.missing = true; }); return M.p; }
  build(M, root, name) {
    root.updateMatrixWorld(true); const by = new Map();
    root.traverse((o) => {
      if (/^(eng|gun)_/.test(o.name) && !o.isMesh) { const e = new T.Matrix4().copy(o.matrixWorld), p = new T.Vector3().setFromMatrixPosition(e), s = new T.Vector3().setFromMatrixScale(e); M[o.name.slice(0, 3)].push({ x: p.x, y: p.y, z: p.z, r: s.x }); }
      if (!o.isMesh) return; let k = o; while (k && !/^(hull|spin_|flap)/.test(k.name)) k = k.parent; k = k || o; if (!by.has(k)) by.set(k, []);
      const g = o.geometry.clone(); g.applyMatrix4(new T.Matrix4().copy(k.matrixWorld).invert().multiply(o.matrixWorld)); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
      const mt = o.material; by.get(k).push(dress(g, mt.color.clone().convertLinearToSRGB(), KIND[mt.name[0]] ?? 0));
    });
    const cap = /^(boss|cap|p_|serpent_head|serpent_tail)/.test(name) ? 8 : /^(pk_|prop)/.test(name) ? 160 : 72; M.nodes = [];
    for (const [k, gs] of by) { const g = mergeGeometries(gs.map((q) => (q.index ? q.toNonIndexed() : q))); const nm = k.name; M.nodes.push({ ph: (+(/(\d+)/.exec(nm) || [0, 0])[1]) * 0.75, dir: M.nodes.filter((q) => q.kind === 1).length % 2 ? -0.7 : 1, kind: /^spin/.test(nm) ? 1 : /^flapL/.test(nm) ? 2 : /^flapR/.test(nm) ? 3 : 0, base: k.matrixWorld.clone(), b: new Batch(this.scene, g, cap, !/^pk_/.test(name)) }); }
    for (const n of M.nodes) n.b.begin(); 
    M.pts = M.nodes.filter((n) => n.kind === 0).map((n) => [n.b.m.geometry.attributes.position.array, n.base]); M.tops = {};
    // highest point of the hull near (x, z) in unit space: where turrets sit
    M.top = (x, z) => { const key = (x * 40 | 0) + ',' + (z * 40 | 0); if (key in M.tops) return M.tops[key]; let h = 0; for (const [a, b] of M.pts) { const ox = b.elements[12], oy = b.elements[13], oz = b.elements[14]; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] + ox - x) < 0.05 && Math.abs(a[i + 2] + oz - z) < 0.05 && a[i + 1] + oy > h) h = a[i + 1] + oy; } return (M.tops[key] = h); };
  }
  begin() { for (const k in this.models) { const M = this.models[k]; if (M.nodes) for (const n of M.nodes) n.b.begin(); } }
  end() { for (const k in this.models) { const M = this.models[k]; if (M.nodes) for (const n of M.nodes) { n.b.end(); if (n.b.s) n.b.s.visible = !this.noShade; } } }
  // mtx: world transform of a unit-length ship. t drives spinners and wings, beat = wing speed.
  put(name, mtx, t = 0, flash = 0, tint = null, beat = 7, open = 0, amp = 0.22) {
    const M = this.models[name]; if (!M) { this.want(name); return false; } if (!M.nodes) return !M.missing && false;
    for (const n of M.nodes) { _m.copy(mtx).multiply(n.base); if (n.kind === 1) _m.multiply(_r.makeRotationY(t * 1.6 * n.dir)); else if (n.kind) { const a = Math.sin(t * beat - n.ph) * amp + open; _m.multiply(_r.makeRotationZ(n.kind === 2 ? -a : a)); } n.b.put(_m, flash, tint); }
    return M;
  }
}
