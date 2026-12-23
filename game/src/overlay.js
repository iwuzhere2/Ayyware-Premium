// OVERLAY: shots, beams, warnings and flashes. One instanced quad batch drawn over the ink, each quad picks its drawing by kind.
import * as T from 'three'; import { NOISE } from './ink.js';
export const K = { ORB: 0, BOLT: 1, FLAME: 2, WAVE: 3, RAIL: 4, VOID: 5, RING: 6, BEAM: 7, WARN: 8, TARGET: 9, LANE: 10, STAR: 11, DOT: 12, ZAP: 13, POOL: 14, BUBBLE: 15, SPEED: 16, SHARD: 17 };
const FS = `precision highp float; ${NOISE} in vec2 u; in vec3 c; in vec4 k; uniform float t; out vec4 o; const vec3 INK=vec3(.10,.065,.09), PAP=vec3(1.,.97,.86);
void flat4(vec3 col,float a){ o=vec4(col*a,a); }
void main(){ int K=int(k.x+.5); float a=k.y,p=k.z,q=k.w; float r=length(u), an=atan(u.y,u.x); float wob=(vn(vec2(an*3.+q*9.,floor(t*9.)+q*7.))-.5);
 if(K==0){ r+=wob*.10; if(r>.98) discard; flat4(r>.76?INK:r>.46?c:PAP,a); }
 else if(K==1){ float w=abs(u.x)/(1.-pow(abs(u.y),2.6)*.98+.001); if(w>1.||abs(u.y)>.99) discard; flat4(w>.72?INK:w>.40?c:PAP,a); }
 else if(K==2){ r+=wob*.35; if(r>.92) discard; flat4(r>.8?INK:r>.5-p*.3?c:mix(vec3(1.,.93,.6),c,p),a); }
 else if(K==3){ float y=u.y+u.x*u.x*.9-.35; float w=abs(y)*(1.6+abs(u.x)*2.6); if(w>.42||abs(u.x)>.98) discard; flat4(w>.32?INK:w>.16?c:PAP,a); }
 else if(K==4){ float w=abs(u.x)+.04*sin(u.y*40.+t*60.); w/=.35+.65*smoothstep(1.,-1.,-u.y); if(w>1.) discard; flat4(w>.8?INK:w>.5?c:PAP,a); }
 else if(K==5){ float s=r+.12*sin(an*3.-t*9.+r*7.)+wob*.1; if(s>.95) discard; flat4(s>.84?INK:s>.62?c:s>.5?PAP:s>.44?c:vec3(.09,.04,.14),a); }
 else if(K==6){ float th=max(.02,q); float e=abs(r-(1.-th-.02))+wob*th*.5; if(e>th) discard; flat4(e>th*.62?INK:c,a); }
 else if(K==7){ float y=abs(u.y)+.05*sin(u.x*70.*p+t*50.)+(vn(vec2(u.x*30.*p-t*20.,q*9.))-.5)*.22; if(y>.95) discard; flat4(y>.78?INK:y>.48?c:PAP,a); }
 else if(K==8){ float y=abs(u.y); float d=fract(u.x*p*14.-t*2.2+u.y*.5); if(y>.98) discard; float on=y>.86?1.:step(.62,d)*.42; if(on<.01) discard; flat4(c,on*a); }
 else if(K==9){ r+=wob*.03; if(r>1.) discard; float rim=step(.92,r), h=step(.55,fract((u.x+u.y)*7.)); float f=step(r,p); if(rim+f<.5) discard; flat4(rim>.5?INK:c, rim>.5?a:(.30+.35*h)*a); }
 else if(K==10){ float y=fract(u.y*2.4+t*1.5+abs(u.x)*.35); float ed=step(.93,abs(u.x)); float ch=step(.6,y)*step(abs(u.x),.75); if(ed+ch<.5) discard; flat4(ed>.5?INK:c,a*(ed>.5?.7:.62)); }
 else if(K==11){ float n=8.+floor(q*5.); float sp=pow(abs(cos(an*n*.5+q*20.)),1.6)*.55+.36+.10*sin(an*5.+q*50.); float s=r/sp; if(s>1.) discard; flat4(s>.86?INK:s>.58?c:PAP,a); }
 else if(K==12){ if(r>.95) discard; flat4(r>.68?INK:c,a); }
 else if(K==13){ float y=u.y+(vn(vec2(u.x*5.*p+floor(t*24.)*3.7,q*31.))-.5)*1.3*(1.-abs(u.x)*.6); float w=abs(y); if(w>.34) discard; flat4(w>.22?INK:w>.11?c:PAP,a); }
 else if(K==14){ r+=wob*.22+.06*sin(an*5.+t*2.); if(r>.95) discard; float b=vn(u*5.+t*.8); flat4(r>.88?INK:b>.62?PAP:c,(r>.88?.9:.62)*a); }
 else if(K==15){ r+=wob*.02; if(r>1.) discard; float e=step(.93,r); float h=step(.78,fract((u.x-u.y)*4.+t*.4))*smoothstep(.45,.9,r); if(e+h<.5) discard; flat4(e>.5?c:PAP,a*(e>.5?.95:.45)); }
 else if(K==16){ float y=abs(u.x)/(.5+.5*u.y+.001); if(y>1.) discard; flat4(c,a); }
 else { float y=abs(u.x)+abs(u.y)*.9; if(y>.95) discard; flat4(y>.62?INK:c,a); } }`;
export class Overlay {
  constructor(cap = 1600) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * s), s).setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.P = at('iP', 4); this.S = at('iS', 2); this.C = at('iC', 3); this.D = at('iD', 4); this.cap = cap; this.g = g;
    this.mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, side: T.DoubleSide, uniforms: { t: { value: 0 } },
      vertexShader: `in vec4 iP; in vec2 iS; in vec3 iC; in vec4 iD; out vec2 u; out vec3 c; out vec4 k; void main(){ u=position.xy; c=iC; k=iD; vec2 q=position.xy*iS; float C=cos(iP.w),S=sin(iP.w); gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+q.x*C+q.y*S, iP.y, iP.z+q.x*S-q.y*C, 1.); }`, fragmentShader: FS });
    this.m = new T.Mesh(g, this.mat); this.m.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.m); this.n = 0; this._c = {};
  }
  begin(t) { this.n = 0; this.mat.uniforms.t.value = t % 100; }
  col(s) { let c = this._c[s]; if (!c) { const q = new T.Color(s.length > 7 ? s.slice(0, 7) : s).convertLinearToSRGB(); c = this._c[s] = [q.r, q.g, q.b]; } return c; }
  // position in game units (540x960); half sizes in game units; rot: 0 = local +y points up the screen, clockwise positive
  put(kind, x, y, sx, sy, rot, color, a = 1, p = 0, q = 0, h = 0) { const i = this.n; if (i >= this.cap) return; this.n++; this.P.array.set([(x - 270) / 10, h, (y - 480) / 10, rot], i * 4); this.S.array.set([sx / 10, sy / 10], i * 2); this.C.array.set(this.col(color), i * 3); this.D.array.set([kind, a, p, q], i * 4); }
  // a strip from a to b; local x runs along it
  line(kind, x0, y0, x1, y1, w, color, a = 1, q = 0) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; this.put(kind, (x0 + x1) / 2, (y0 + y1) / 2, L / 2, w / 2, Math.atan2(dy, dx), color, a, L / 300, q); }
  end() { this.g.instanceCount = this.n; for (const a of [this.P, this.S, this.C, this.D]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
