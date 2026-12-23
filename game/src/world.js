// WORLD: the ground the battle flies over. set() paints one looping strip of land (P units long) into two textures on the GPU:
// height, light with cast shadows, ink strokes and paint fields. While playing, the terrain costs three texture reads per pixel
// and every prop type is one instanced draw call. Biome recipes: world_biomes.js.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SUN, OUT, mat3 } from './ink.js';
import { BIOMES } from './world_biomes.js';

export const P = 480; // loop length in world units
let HW = 48, TX = 768, CX = 0.75; // half width of the land; landscape screens get a wider strip (see fitWidth)
const TZ = 3072, Y0 = -30, Z0 = -128, Z1 = 90, CZ = 0.8; // textures, reference height, visible z range, mesh cell
const hex = (h) => { const n = parseInt(h.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const glc = (h) => { const v = hex(h); return `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`; };
export function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- GLSL used while baking. All noise repeats every P units along z, so the strip has no seam.
const BAKE = `precision highp float; precision highp int; const float P=${P}.; uniform float seed; uniform vec4 R[6]; uniform vec4 S[48]; uniform vec4 S2[48]; uniform int nS;
uint hsh(ivec2 i,float s){ uvec2 v=uvec2(i+ivec2(4096))+uvec2(uint(seed)*7919u+uint(s*131.),uint(s*977.)); v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v.x^v.y; }
float h1(ivec2 i,float s){ return float(hsh(i,s)>>8u)/16777216.; }
vec2 h2d(ivec2 i,float s){ uint a=hsh(i,s); return vec2(float(a&65535u),float(a>>16u))/65535.; }
float gr(ivec2 i,vec2 f,float s){ float a=h1(i,s)*6.2831853; return dot(vec2(cos(a),sin(a)),f); }
// one octave, k cells along the loop. 0..1, mean .5
float N2(vec2 p,vec2 k,float s){ vec2 q=p*k/P, i=floor(q), f=q-i, u=f*f*f*(f*(f*6.-15.)+10.); ivec2 a=ivec2(i); int m=int(k.y); a.y=((a.y%m)+m)%m; int y1=(a.y+1)%m;
 return .5+.72*mix(mix(gr(a,f,s),gr(ivec2(a.x+1,a.y),f-vec2(1,0),s),u.x),mix(gr(ivec2(a.x,y1),f-vec2(0,1),s),gr(ivec2(a.x+1,y1),f-vec2(1,1),s),u.x),u.y); }
float N(vec2 p,float k,float s){ return N2(p,vec2(k),s); }
float F2(vec2 p,vec2 k,int o,float s){ float a=.5,r=0.,w=0.; for(int i=0;i<o;i++){ r+=a*N2(p,k,s+float(i)*3.7); w+=a; a*=.5; k*=2.; } return r/w; }
float F(vec2 p,float k,int o,float s){ return F2(p,vec2(k),o,s); }
// cells: x = distance to nearest border, y = random value of the cell, z = distance to its centre (all in world units)
vec3 V(vec2 p,float k,float jit,float s){ vec2 q=p*k/P, i=floor(q), f=q-i; int m=int(k); float d1=9.; vec2 mr,mg; float id=0.; 
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 c=ivec2(i)+ivec2(x,y); c.y=((c.y%m)+m)%m; vec2 o=.5+(h2d(c,s)-.5)*jit, r=vec2(x,y)+o-f; float d=dot(r,r); if(d<d1){ d1=d; mr=r; mg=vec2(x,y); id=h1(c,s+5.); } }
 float d2=9.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y); ivec2 c=ivec2(i)+ivec2(g); c.y=((c.y%m)+m)%m; vec2 o=.5+(h2d(c,s)-.5)*jit, r=g+o-f; vec2 e=r-mr; if(dot(e,e)>1e-5) d2=min(d2,dot(.5*(mr+r),normalize(e))); }
 return vec3(d2*P/k,id,sqrt(d1)*P/k); }
float river(float z,int j){ vec4 a=R[j*2],b=R[j*2+1]; float w=6.2831853*z/P; return a.x+a.y*sin(w*b.x+a.z)+a.w*sin(w*b.y+b.z)+b.w*sin(w*(b.y*2.+1.)+a.z*3.); }
// signed distance (approx) to the bank of river j; >0 inside
float rv(vec2 p,int j,float wd){ float x=river(p.y,j),e=(river(p.y+.5,j)-river(p.y-.5,j)); return wd-abs(p.x-x)/sqrt(1.+e*e); }
float dz(float a,float b){ float d=a-b; return d-P*floor(d/P+.5); }
`;
const VQ = `out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const passH = (b) => mat3({ depthTest: false, depthWrite: false, uniforms: UB(), vertexShader: VQ, fragmentShader: `${BAKE} in vec2 u; ${OUT}
 ${b.fn || ''}
 void main(){ vec2 p=vec2((u.x-.5)*${2 * HW}.,u.y*P); float h=${Y0}.; vec4 f=vec4(0.); float mound=0.;
  float flat_=0., fy=0., cr=9., ch=0.; vec2 rag=vec2(F(p,26.,3,71.),F(p,26.,3,72.))-.5; for(int i=0;i<nS;i++){ vec4 s=S[i],t=S2[i]; vec2 d=vec2(p.x-s.x,dz(p.y,s.y)); if(abs(d.y)>s.z*2.6||abs(d.x)>s.z*2.6) continue; float r=length(d)/s.z; r*=1.+(rag.x+rag.y*.6)*.55;
   if(t.x<.5) mound+=s.w*exp(-r*r*2.2)*(1.+.35*sin(atan(d.y,d.x)*3.+t.y*9.)*smoothstep(.2,1.,r)); else if(t.x>1.5){ cr=min(cr,r); ch+=r<1.?-s.w*(1.-r*r)*(1.+.25*smoothstep(.45,.4,r)):0.; ch+=s.w*.42*exp(-pow((r-1.02)*(r<1.?7.:2.6),2.)); } else { float w=smoothstep(1.35,.95,r); if(w>flat_){ flat_=w; fy=s.w; } } }
  ${b.H}
  h=mix(h,fy+(h-fy)*.12,flat_)+mound; h+=ch; float hi=floor((h-(${Y0}.))*4.)*.25; oC=vec4(hi,(h-(${Y0}.))-hi,0.,1.); oN=f; }` });
const passL = (b) => mat3({ depthTest: false, depthWrite: false, uniforms: { ...UB(), H: { value: null }, SH: { value: null }, L: { value: SUN } }, vertexShader: VQ, fragmentShader: `precision highp float; in vec2 u; uniform sampler2D H,SH; uniform vec3 L; layout(location=0) out vec4 o;
 const ivec2 SZ=ivec2(${TX},${TZ}); const vec2 TS=vec2(${(TX / (2 * HW)).toFixed(4)},${(TZ / P).toFixed(4)});
 float ht(ivec2 i){ i.x=clamp(i.x,0,SZ.x-1); i.y=(i.y+SZ.y)%SZ.y; vec2 v=texelFetch(H,i,0).xy; return v.x+v.y; }
 float hb(vec2 t){ t-=.5; vec2 i=floor(t),f=t-i; ivec2 a=ivec2(i); return mix(mix(ht(a),ht(a+ivec2(1,0)),f.x),mix(ht(a+ivec2(0,1)),ht(a+ivec2(1,1)),f.x),f.y); }
 void main(){ vec2 t=gl_FragCoord.xy; float h=hb(t); float e=.30; vec2 ex=vec2(e,0.)*TS, ez=vec2(0.,e)*TS; float a=hb(t-ex),b=hb(t+ex),c=hb(t-ez),d=hb(t+ez);
  vec3 n=normalize(vec3(a-b,2.*e,c-d)); float dl=dot(n,L); float l=.63+(dl-.735)*${(b.gain ?? 1.1).toFixed(2)};
  // strokes where the land turns: crest (x) and crease (y), wide enough to read, tapering as the turn softens
  float r=.62; vec2 rx=vec2(r,0.)*TS, rz=vec2(0.,r)*TS; float lap=(hb(t-rx)+hb(t+rx)+hb(t-rz)+hb(t+rz)-4.*h)/(r*r);
  float m=-9.; for(int i=1;i<44;i++){ float s=float(i)*.5; m=max(m,hb(t+L.xz*s*TS)-(h+L.y*s)); } float sh=smoothstep(-.05,.22,m);
  vec2 q=(t/TS-vec2(${HW}.,0.))-L.xz/L.y*h; float ps=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 k=(q+vec2(${HW}.,0.))*TS+vec2(x,y)*1.1; ivec2 i=ivec2(floor(k)); if(i.x<0||i.x>=SZ.x) continue; i.y=(i.y%SZ.y+SZ.y)%SZ.y; ps+=step(h+.25,texelFetch(SH,i,0).x); } ps/=9.;
  l=max(l,${(b.floor ?? 0.36).toFixed(2)}); l=min(l,mix(1.,${(b.shade ?? 0.38).toFixed(2)},max(sh,ps)));
  // openness: how far this point sits below its surroundings
  float ao=0.; for(int i=0;i<8;i++){ float g=float(i)*.785; ao+=hb(t+vec2(cos(g),sin(g))*3.2*TS)-h; } 
  o=vec4(h,l,clamp(-lap*.5,-2.,2.),clamp(ao/8.,-4.,4.)); }` });
const UB = () => ({ seed: { value: 1 }, R: { value: [] }, S: { value: [] }, S2: { value: [] }, nS: { value: 0 } });

// ---- while playing
const VT = `uniform sampler2D A; uniform float s; out vec2 q; out float hy; void main(){ vec3 p=position; float o=mod(s,${CZ}); p.z+=o; float z=p.z-s; q=vec2(p.x,z); hy=textureLod(A,vec2(p.x/${2 * HW}.+.5,z/${P}.),0.).x; p.y=hy+(${Y0}.); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`;
const FT = (b) => `precision highp float; in vec2 q; in float hy; uniform sampler2D A,B,NT; uniform float t,s; ${OUT}
 ${Object.entries(b.pal).map(([k, v]) => `const vec3 ${k}=${glc(v)};`).join('')} const vec3 INK=${glc(b.ink || '#2a1a22')};
 #define X(e,v) smoothstep(-fwidth(v)*.7,fwidth(v)*.7,(v)-(e))
 float ln(float v,float w){ float f=abs(fract(v)-.5), g=fwidth(v); return (1.-smoothstep(w,w+g*1.2+1e-4,f))*(1.-smoothstep(.25,.5,g)); }
 vec4 nz(float k){ return texture(NT,q*k/${P}.); }
 ${b.pfn || ''}
 void main(){ vec2 uv=vec2(q.x/${2 * HW}.+.5,q.y/${P}.); vec4 a=texture(A,uv), b=texture(B,uv), n=nz(16.), m=nz(74.); float h=a.x, l=a.y, id=.1, ink=0., iA=${(b.inkA ?? 0.8).toFixed(2)}; vec3 c=vec3(1.);
 ink=max(X(.42,a.z+(m.x-.5)*.35), ${b.crease === false ? '0.' : 'X(.55,-a.z+(m.y-.5)*.5)*.75'});
 ${b.F}
 c=mix(c,INK,ink*iA); oC=vec4(c,l); oN=vec4(.5,1.,.5,id); }`;
// veil: weather between the land and the ships, cut out in hard-edged strokes (no blending, so it stays paper-flat)
const FV = (b) => `precision highp float; in vec2 q; in float hy; uniform sampler2D NT; uniform float t,s; ${OUT} vec4 nz(vec2 k,vec2 o){ return texture(NT,q*k/${P}.+o); }
 void main(){ vec3 c=${glc(b.veil.col)}; float l=.64; ${b.veil.F} oC=vec4(c,l); oN=vec4(.5,1.,.5,.1); }`;
const VV = (b) => `uniform float s; out vec2 q; out float hy; void main(){ vec3 p=position; hy=0.; q=vec2(p.x,p.z-s); p.y=${b.veil ? b.veil.y.toFixed(1) : '0.'}; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`;
const VP = `in vec3 aC; in vec3 aI; uniform float s,rcv; out vec3 n,w; out vec3 vC; out vec3 vI; out vec2 q; out float ly; void main(){ mat4 M=modelMatrix*instanceMatrix; n=mat3(M)*normal; vec4 p=M*vec4(position,1.); w=p.xyz; ly=position.y; vC=aC; vI=aI; q=vec2(p.x,p.z-s)-vec2(${(SUN.x / SUN.y).toFixed(5)},${(SUN.z / SUN.y).toFixed(5)})*(p.y-(${Y0}.)); gl_Position=projectionMatrix*viewMatrix*p; }`;
const FP = `precision highp float; in vec3 n,w,vC,vI; in vec2 q; in float ly; uniform sampler2D SH,A,NT; uniform vec3 L,dust,haze; uniform float s,rcv,dusty,hz0,hz1; ${OUT}
 void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float d=dot(N,L), l=.60+(d-.5)*.62; l=max(l,.33); float y=w.y-(${Y0}.); vec4 k=texture(NT,vec2(w.x+w.y*.7,w.z-s+w.y*.5)*${(40 / P).toFixed(5)}); vec3 c=vC;
 if(rcv>.5){ vec2 f=vec2(q.x/${2 * HW}.+.5,q.y/${P}.), e=vec2(.5/${TX}.,.5/${TZ}.); float z=y+.55; float sh=step(z,texture(SH,f+e).x)+step(z,texture(SH,f-e).x)+step(z,texture(SH,f+vec2(e.x,-e.y)).x)+step(z,texture(SH,f+vec2(-e.x,e.y)).x); l=mix(l,min(l,.36),sh*.25); 
  float g=y-texture(A,vec2(w.x/${2 * HW}.+.5,(w.z-s)/${P}.)).x; c=mix(c,dust,dusty*step(g+(k.x-.5)*3.4*max(N.y,.25),.5+N.y*.5)); }
 c=mix(c,c*vec3(.9,.86,.88),step(.56,k.x)*.6); c=mix(c,haze,clamp((hz0-y)/hz1,0.,.85));
 oC=vec4(c, vI.y>.5?1.6:l); oN=vec4(.5,1.,.5,vI.x); }`;

// ---- props: weld, split at creases, colour neighbouring faces with different ids so the ink pass draws every crease
const load = new GLTFLoader(), cache = {};
export function getProp(url) { return cache[url] || (cache[url] = load.loadAsync(url).then((g) => facet(g.scene))); }
function facet(root) {
  root.updateMatrixWorld(true); const V = [], key = new Map(), tri = [], mats = []; const v = new T.Vector3();
  root.traverse((o) => { if (!o.isMesh) return; const mi = mats.length; mats.push(o.material.name); const p = o.geometry.attributes.position, ix = o.geometry.index, id = new Int32Array(p.count);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const k = Math.round(v.x * 200) + '_' + Math.round(v.y * 200) + '_' + Math.round(v.z * 200); let n = key.get(k); if (n === undefined) { n = V.length; V.push(v.clone()); key.set(k, n); } id[i] = n; }
    const c = ix ? ix.count : p.count; for (let i = 0; i < c; i += 3) { const a = id[ix ? ix.getX(i) : i], b = id[ix ? ix.getX(i + 1) : i + 1], d = id[ix ? ix.getX(i + 2) : i + 2]; if (a !== b && b !== d && a !== d) tri.push([a, b, d, mi]); } });
  const nf = tri.length, fn = tri.map(([a, b, c]) => new T.Vector3().subVectors(V[b], V[a]).cross(new T.Vector3().subVectors(V[c], V[a]))), un = fn.map((q) => q.clone().normalize());
  const ed = new Map(); tri.forEach((q, i) => { for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3], e = a < b ? a * 1e6 + b : b * 1e6 + a; const l = ed.get(e); if (l) l.push(i); else ed.set(e, [i]); } });
  const nb = Array.from({ length: nf }, () => []); for (const l of ed.values()) for (const a of l) for (const b of l) if (a !== b) nb[a].push(b);
  const grp = new Int32Array(nf).fill(-1); let ng = 0; const cos = Math.cos(27 * Math.PI / 180);
  for (let i = 0; i < nf; i++) { if (grp[i] >= 0) continue; const st = [i]; grp[i] = ng; while (st.length) { const f = st.pop(); for (const g of nb[f]) if (grp[g] < 0 && tri[g][3] === tri[f][3] && un[g].dot(un[f]) > cos) { grp[g] = ng; st.push(g); } } ng++; }
  const adj = Array.from({ length: ng }, () => new Set()); for (let i = 0; i < nf; i++) for (const g of nb[i]) if (grp[g] !== grp[i]) adj[grp[i]].add(grp[g]);
  const gc = new Int32Array(ng).fill(-1); for (let g = 0; g < ng; g++) { const used = new Set(); for (const a of adj[g]) used.add(gc[a]); let c = (g * 5) % 11, k = 0; while (used.has(c) && k++ < 12) c = (c + 1) % 11; gc[g] = c; }
  const pos = new Float32Array(nf * 9), nor = new Float32Array(nf * 9), ids = new Float32Array(nf * 9), slot = new Uint8Array(nf * 3); const acc = new Map();
  tri.forEach((q, i) => { for (let k = 0; k < 3; k++) { const e = grp[i] * 1e6 + q[k]; let a = acc.get(e); if (!a) acc.set(e, a = new T.Vector3()); a.add(fn[i]); } });
  tri.forEach((q, i) => { for (let k = 0; k < 3; k++) { const j = i * 3 + k, a = V[q[k]], n = v.copy(acc.get(grp[i] * 1e6 + q[k])).normalize(); pos.set([a.x, a.y, a.z], j * 3); nor.set([n.x, n.y, n.z], j * 3); ids.set([0.118 + gc[grp[i]] * 0.0072, mats[q[3]][0] === 'e' ? 1 : 0, 0], j * 3); slot[j] = q[3]; } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('aI', new T.BufferAttribute(ids, 3)); g.computeBoundingSphere();
  return { g, slot, mats: mats.map((m) => m.slice(2).replace(/\.\d+$/, '')), tris: nf };
}
function noiseTex() { // four tiling noises: broad, broad, grain, streaks
  const n = 256, d = new Uint8Array(n * n * 4), r = rng(77);
  const layer = (ch, kx, ky, oc) => { const out = new Float32Array(n * n); let a = 0.5, tot = 0; for (let o = 0; o < oc; o++) { const X = kx << o, Y = ky << o, g = new Float32Array(X * Y).map(() => r()); tot += a; for (let y = 0; y < n; y++) { let fy = y * Y / n, iy = Math.floor(fy); fy -= iy; fy = fy * fy * (3 - 2 * fy); const y1 = (iy + 1) % Y; for (let x = 0; x < n; x++) { let fx = x * X / n, ix = Math.floor(fx); fx -= ix; fx = fx * fx * (3 - 2 * fx); const x1 = (ix + 1) % X; out[y * n + x] += a * ((g[iy * X + ix] * (1 - fx) + g[iy * X + x1] * fx) * (1 - fy) + (g[y1 * X + ix] * (1 - fx) + g[y1 * X + x1] * fx) * fy); } } a *= 0.5; }
    for (let i = 0; i < n * n; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, ((out[i] / tot - 0.5) * 1.5 + 0.5) * 255)); };
  layer(0, 6, 6, 5); layer(1, 7, 7, 4); layer(2, 40, 40, 2); layer(3, 5, 34, 3);
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const rtO = (count, f, type = T.HalfFloatType) => ({ count, type, format: T.RGBAFormat, minFilter: f, magFilter: f, wrapS: T.ClampToEdgeWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, generateMipmaps: false });

export class World {
  constructor(scene, renderer, opt = {}) {
    this.R = renderer; this.base = opt.base || 'assets/models/'; this.group = new T.Group(); this.group.visible = false; scene.add(this.group); this.nt = noiseTex(); this.mats = {}; this.time = 0; this.scroll = 0; this.props = []; this.token = 0;
    this.qs = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mesh = new T.Mesh(new T.BufferGeometry(), null); this.veil = new T.Mesh(new T.BufferGeometry(), null); this.veil.visible = false; for (const [m, o] of [[this.mesh, -1], [this.veil, -0.5]]) { m.frustumCulled = false; m.renderOrder = o; this.group.add(m); }
    this.u = { s: { value: 0 }, t: { value: 0 }, A: { value: null }, B: { value: null }, SH: { value: null }, NT: { value: this.nt }, L: { value: SUN } }; this.fitWidth();
  }
  // Portrait needs 96 units of land; a landscape window shows far more, so it gets a strip 240 wide. Checked on every set().
  fitWidth() {
    const c = this.R.domElement, wide = c.width > c.height * 0.8; if (this.wide === wide) return; this.wide = wide; HW = wide ? 120 : 48; TX = wide ? 1920 : 768; CX = wide ? 1.3 : 0.75; this.mats = {};
    for (const k of ['rtH', 'rtA', 'rtS', 'rtC']) if (this[k]) { this[k].dispose(); this[k] = null; } this.rtA = new T.WebGLRenderTarget(TX, TZ, rtO(1, T.LinearFilter)); this.rtS = new T.WebGLRenderTarget(TX, TZ, rtO(1, T.NearestFilter));
    this.rtH = new T.WebGLRenderTarget(TX, TZ, rtO(2, T.NearestFilter)); this.rtH.textures[1].minFilter = this.rtH.textures[1].magFilter = T.LinearFilter; this.u.A.value = this.rtA.texture; this.u.B.value = this.rtH.textures[1]; this.u.SH.value = this.rtS.texture;
    const nx = Math.round(2 * HW / CX), nz = Math.round((Z1 - Z0) / CZ), g = new T.PlaneGeometry(2 * HW, nz * CZ, nx, nz).rotateX(-Math.PI / 2); g.translate(0, 0, Z0 + nz * CZ / 2); g.deleteAttribute('normal'); g.deleteAttribute('uv');
    this.mesh.geometry.dispose(); this.mesh.geometry = g; this.veil.geometry.dispose(); this.veil.geometry = new T.PlaneGeometry(2 * HW, Z1 - Z0).rotateX(-Math.PI / 2).translate(0, 0, (Z0 + Z1) / 2);
    // flattens props along the sun and keeps the highest point: one map gives crisp cast shadows on land and on the props themselves
    if (this.castM) this.castM.dispose(); this.castM = mat3({ depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, uniforms: { L: { value: SUN } }, vertexShader: `uniform vec3 L; out float y; void main(){ vec4 p=instanceMatrix*vec4(position,1.); y=p.y-(${Y0}.); vec2 q=p.xz-L.xz/L.y*y; gl_Position=vec4(q.x/${HW}.,q.y/${P / 2}.-1.,0.,1.); }`, fragmentShader: `precision highp float; in float y; layout(location=0) out vec4 o; void main(){ o=vec4(y,0.,0.,1.); }` });
  }
  // Call behind a transition: loads this biome's props, paints the land, then swaps. Resolves when it is on screen.
  async set(biome, seed = 1) {
    const k = ++this.token, b = BIOMES[biome] || BIOMES.dunes; this.biome = biome; const r = rng(seed * 31 + 7), geo = {};
    await Promise.all([...new Set(Object.keys(b.props || {}))].map(async (n) => { try { geo[n] = await getProp(this.base + 'prop_' + (b.props[n].model || n) + '.glb'); } catch (e) { geo[n] = null; } }));
    if (k !== this.token) return; this.fitWidth(); const W = this.layout(b, r, geo); this.paint(b, seed, W); this.b = b; this.group.visible = true; this.scroll = r() * P; this.update(0, 0);
  }
  get palette() { return skyFor(this.biome); }
  layout(b, r, geo) {
    const rivers = (b.rivers || []).slice(0, 3).map((v) => [v[0] + (r() - 0.5) * (v[4] || 0), v[1] * (0.8 + r() * 0.4), r() * 6.28, v[2] * (0.8 + r() * 0.4), 2 + Math.floor(r() * 2), 4 + Math.floor(r() * 3), r() * 6.28, v[3] || 0]);
    while (rivers.length < 3) rivers.push([999, 0, 0, 0, 1, 1, 0, 0]);
    const rx = (z, j) => { const a = rivers[j], w = 6.2831853 * z / P; return a[0] + a[1] * Math.sin(w * a[4] + a[2]) + a[3] * Math.sin(w * a[5] + a[6]) + a[7] * Math.sin(w * (a[5] * 2 + 1) + a[2] * 3); };
    const items = [], stamps = [], taken = [];
    const dz = (a, c) => { const d = a - c; return Math.abs(d - P * Math.round(d / P)); };
    const L = { r, rx, P, HW, k: HW / 48, m: r() < 0.5 ? -1 : 1, items, stamps,
      free: (x, z, rad) => taken.every(([a, c, q]) => Math.hypot(a - x, dz(z, c)) > rad + q), take: (x, z, rad) => taken.push([x, z, rad]),
      put: (name, x, z, o = {}) => { z = ((z % P) + P) % P; items.push({ name, x, z, y: o.y ?? null, s: o.s || 1, ry: o.ry ?? 0, rx: o.rx || 0, rz: o.rz || 0, sink: o.sink || 0, bob: o.bob || 0, spin: o.spin || 0, sy: o.sy || 1, sx: o.sx || 1, sz: o.sz || 1 }); if (o.rad) taken.push([x, z, o.rad]); if (o.mound) stamps.push([x, z, o.mr || (o.rad || 6), o.mound, 0, r()]); if (o.flat !== undefined) stamps.push([x, z, o.rad || 8, o.flat, 1, 0]); },
      stamp: (x, z, rad, h, type = 0) => stamps.push([x, ((z % P) + P) % P, rad, h, type, r()]) };
    b.place && b.place(L); return { rivers, items, stamps, geo };
  }
  setU(m, seed, W) { const u = m.uniforms; u.seed.value = seed % 9973; u.R.value = W.rivers.flatMap((a) => [new T.Vector4(a[0], a[1], a[2], a[3]), new T.Vector4(a[4], a[5], a[6], a[7])]); const S = W.stamps.slice(0, 48), pad = (f) => Array.from({ length: 48 }, (_, i) => (S[i] ? f(S[i]) : new T.Vector4(9999, 0, 1, 0))); u.S.value = pad((s) => new T.Vector4(s[0], s[1], s[2], s[3])); u.S2.value = pad((s) => new T.Vector4(s[4], s[5], 0, 0)); u.nS.value = S.length; }
  pass(m, rt) { this.quad.material = m; this.R.setRenderTarget(rt); this.R.render(this.qs, this.qc); }
  paint(b, seed, W) {
    const R = this.R, old = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; const M = this.mats[b.key] || (this.mats[b.key] = { H: passH(b), L: passL(b), T: mat3({ uniforms: this.u, vertexShader: VT, fragmentShader: FT(b) }), V: b.veil && mat3({ uniforms: this.u, vertexShader: VV(b), fragmentShader: FV(b), depthWrite: false }) });
    this.setU(M.H, seed, W); this.pass(M.H, this.rtH);
    this.build(b, W);
    const cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc); R.setRenderTarget(this.rtS); R.setClearColor(new T.Color(-99, 0, 0), 1); R.clear(true, false, false); // depth-of-shadow map starts "nothing above"
    this.quad.material = this.clearM || (this.clearM = mat3({ depthTest: false, depthWrite: false, vertexShader: VQ, fragmentShader: `precision highp float; layout(location=0) out vec4 o; void main(){ o=vec4(-99.,0.,0.,1.); }` })); R.render(this.qs, this.qc);
    const cs = new T.Scene(); for (const p of this.props) if (p.cast) { p.fill(true); const m = new T.InstancedMesh(p.mesh.geometry, this.castM, p.capS); m.instanceMatrix = p.castMtx; m.count = p.nCast; m.frustumCulled = false; cs.add(m); } R.render(cs, this.qc);
    M.L.uniforms.H.value = this.rtH.textures[0]; M.L.uniforms.SH.value = this.rtS.texture; this.pass(M.L, this.rtA); this.mesh.material = M.T; this.veil.visible = !!M.V; if (M.V) this.veil.material = M.V;
    R.setClearColor(cc, ca); R.setRenderTarget(old); R.autoClear = ac;
  }
  // Heights are needed on the CPU to stand props on the land: read back a coarse copy.
  heights() {
    if (!this.rtC) { this.rtC = new T.WebGLRenderTarget(2 * HW, 480, rtO(1, T.NearestFilter, T.UnsignedByteType)); this.cpM = mat3({ depthTest: false, depthWrite: false, uniforms: { H: { value: null } }, vertexShader: VQ, fragmentShader: `precision highp float; in vec2 u; uniform sampler2D H; layout(location=0) out vec4 o; void main(){ vec2 v=texture(H,u).xy; float h=clamp((v.x+v.y+40.)/80.,0.,.9999)*255.; o=vec4(floor(h)/255.,fract(h),0.,1.); }` }); }
    this.cpM.uniforms.H.value = this.rtH.textures[0]; this.pass(this.cpM, this.rtC); const d = new Uint8Array(2 * HW * 480 * 4); this.R.readRenderTargetPixels(this.rtC, 0, 0, 2 * HW, 480, d);
    return (x, z) => { const i = Math.max(0, Math.min(2 * HW - 1, Math.floor(x + HW))), j = ((Math.floor(z) % P) + P) % P, k = (j * 2 * HW + i) * 4; return (d[k] + d[k + 1] / 255) / 255 * 80 - 40 + Y0; };
  }
  build(b, W) {
    for (const p of this.props) { this.group.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.dispose(); } this.props = []; const hAt = this.heights(); this.hAt = hAt; this.stats = { terrain: this.mesh.geometry.index.count / 3, props: 0, calls: 1 };
    const by = {}; for (const i of W.items) (by[i.name] = by[i.name] || []).push(i);
    for (const n in by) { const def = b.props[n], G = def.make ? def.make() : W.geo[n]; if (!G) continue; const its = by[n].sort((a, c) => a.z - c.z), cnt = G.slot.length, col = new Float32Array(cnt * 3), pal = G.mats.map((m) => hex((def.col && def.col[m]) || b.mat[m] || DEF[m] || b.mat.rock || '#b5694a')); for (let i = 0; i < cnt; i++) { const c = pal[G.slot[i]]; col[i * 3] = c.x; col[i * 3 + 1] = c.y; col[i * 3 + 2] = c.z; }
      const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'aI']) g.setAttribute(k, G.g.attributes[k]); g.setAttribute('aC', new T.BufferAttribute(col, 3)); const rcv = !def.float;
      const m = mat3({ uniforms: { ...this.u, rcv: { value: rcv ? 1 : 0 }, dust: { value: hex(def.dust || b.dust || '#e6b06e') }, dusty: { value: def.dusty ?? b.dusty ?? 0.8 }, haze: { value: hex(b.haze || '#e6b06e') }, hz0: { value: b.hz0 ?? -99 }, hz1: { value: b.hz1 ?? 10 } }, vertexShader: VP, fragmentShader: FP, side: T.DoubleSide });
      const cap = its.length, mesh = new T.InstancedMesh(g, m, cap); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.group.add(mesh);
      const base = its.map((i) => { const s = i.s, y = (i.y ?? hAt(i.x, i.z)) - i.sink; return { i, y, m: new T.Matrix4().compose(new T.Vector3(i.x, y, i.z), new T.Quaternion().setFromEuler(new T.Euler(i.rx, i.ry, i.rz, 'YXZ')), new T.Vector3(s * i.sx, s * i.sy, s * i.sz)), rad: (G.g.boundingSphere.radius + G.g.boundingSphere.center.length()) * s * Math.max(i.sx, i.sz) }; });
      const p = { mesh, base, cast: def.shadow !== false, capS: cap * 2, tris: G.tris, moving: its.some((i) => i.bob || i.spin), fill: () => { const a = []; for (const q of base) { a.push(q.m); for (const [t, d] of [[q.i.z < 60, P], [q.i.z > P - 60, -P]]) if (t) { const c = q.m.clone(); c.elements[14] += d; a.push(c); } } p.nCast = a.length; const f = new Float32Array(a.length * 16); a.forEach((c, i) => c.toArray(f, i * 16)); p.castMtx = new T.InstancedBufferAttribute(f, 16); } };
      this.props.push(p); this.stats.calls++; this.stats.props += G.tris * cap; }
  }
  // fly = distance flown since the last call, in world units. focus.x leans the land slightly against the player's drift.
  update(dt, fly = 0, focus) {
    this.time += dt; this.scroll = (((this.scroll + fly) % P) + P) % P; if (!this.group.visible) return; const s = this.scroll; this.u.s.value = s; this.u.t.value = this.time; if (focus) this.group.position.x = -(focus.x || 0) * 0.05; let live = 0; const t = this.time;
    for (const p of this.props) { let n = 0; const A = p.mesh.instanceMatrix.array; for (const q of p.base) { let z = q.i.z + s; z -= P * Math.floor((z - Z0 + q.rad + 6) / P); if (z > Z1 + q.rad) continue; // wraps far above the screen
        const o = n * 16; if (p.moving) { MM.copy(q.m); if (q.i.spin) MM.multiply(RR.makeRotationFromEuler(EE.set(t * q.i.spin * 0.6, t * q.i.spin, 0))); MM.toArray(A, o); A[o + 13] = q.y + Math.sin(t * 0.7 + q.i.x) * q.i.bob; } else q.m.toArray(A, o); A[o + 14] = z; n++; }
      p.mesh.count = n; p.mesh.visible = n > 0; live += n * p.tris; if (n) { p.mesh.instanceMatrix.clearUpdateRanges(); p.mesh.instanceMatrix.addUpdateRange(0, n * 16); p.mesh.instanceMatrix.needsUpdate = true; } }
    this.stats.live = live + this.stats.terrain; this.stats.drawn = 1 + this.props.filter((p) => p.mesh.visible).length;
  }
}
const MM = new T.Matrix4(), RR = new T.Matrix4(), EE = new T.Euler();
const DEF = { pale2: '#d9c096', cloth2: '#3f7f86', iron: '#5c5260', iron2: '#7a6f7c',  rock: '#b5694a', rock2: '#cf8a5f', rock3: '#8e4b3d', pale: '#efdcb4', dark: '#4a3b46', cloth: '#2f8f8a', rust: '#b5502c', brass: '#d8a94c', bone: '#eadfc4', hot: '#ffb35c', glow: '#c8ffa0', glass: '#a9cfc4', glass2: '#d4ecdc' };
// Colours other parts need: clear colour, shadow tints for makeInk (shG ground, shO objects), ink, and the biome's main hues.
export function skyFor(biome) { const b = BIOMES[biome] || BIOMES.dunes; const c = (h) => { const v = hex(h); return new T.Color(v.x, v.y, v.z); }; return { sky: c(b.sky), clear: c(b.sky).toArray(), shadowGround: b.shG, shadowObject: b.shO || [0.42, 0.38, 0.58], shG: new T.Color(...b.shG), shO: new T.Color(...(b.shO || [0.42, 0.38, 0.58])), ink: c(b.inkPost || '#1a1117'), accent: b.accent, pal: b.pal }; }
export const BIOME_NAMES = Object.keys(BIOMES);
