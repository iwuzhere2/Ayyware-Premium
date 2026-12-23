// INK: the look of the game. Geometry is drawn into two targets (flat paint + light, normal + id), then one
// full-screen pass draws it: stepped gouache light, hatched shadow, wobbling ink contours, paper grain.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export const SUN = new T.Vector3(-0.55, 0.75, -0.42).normalize(); // light comes from the upper left of the screen
export const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=0.,s=.5;for(int i=0;i<4;i++){a+=s*vn(p);p=p*2.03+7.1;s*=.5;}return a;}`;
export const OUT = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;`;
export const mat3 = (o) => new T.ShaderMaterial({ glslVersion: T.GLSL3, ...o });

// Paint kinds come from the material-name prefix: p_ paint/cloth, m_ metal (hard highlight), g_ glass, e_ glowing, s_ skin (soft light).
// id: neighbouring surfaces with different ids get an ink line between them. Ids below 0.2 are ground.
export function paint(col, kind, id) {
  return mat3({
    uniforms: { c: { value: col }, L: { value: SUN }, id: { value: id }, em: { value: kind === 'e' ? 1 : 0 }, met: { value: { m: 1, g: 2, s: 3 }[kind] || 0 }, flash: { value: 0 }, tint: { value: new T.Vector4(0, 0, 0, 0) } },
    side: T.DoubleSide,
    vertexShader: `out vec3 n; out vec3 w; void main(){ n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; in vec3 n; in vec3 w; uniform vec3 c,L; uniform float id,em,met,flash; uniform vec4 tint; ${OUT}
    void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float l=dot(N,L)*.5+.5; vec3 V=normalize(cameraPosition-w); float s=pow(max(dot(reflect(-L,N),V),0.),met>1.5?60.:24.); vec3 col=c;
      if(met>.5&&met<2.5) col+=vec3(1.,.95,.8)*step(.45,s)*.5; float rim=pow(1.-max(dot(N,V),0.),3.); col=mix(col,tint.rgb,tint.a); col=mix(col,vec3(1.),flash);
      oC=vec4(col, (em>.5||flash>.5)?2.:l+rim*.12); oN=vec4(N*.5+.5, id); }`,
  });
}
// The model flattened along the sun onto the ground plane (y = GROUND): cheap, crisp comic shadows.
export const GROUND = -27;
export const shadowMat = mat3({ uniforms: { L: { value: SUN } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MinEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  vertexShader: `uniform vec3 L; void main(){ vec4 p=modelMatrix*vec4(position,1.); float k=(p.y-(${GROUND}.))/L.y; p.xyz-=L*k; gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `precision highp float; ${OUT} void main(){ oC=vec4(1.,1.,1.,.13); oN=vec4(1.); }` });

export function makeTarget(w, h) { const rt = new T.WebGLRenderTarget(w, h, { count: 2, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); rt.depthTexture = new T.DepthTexture(w, h); return rt; }
// The drawing pass. Uniforms: near/far of the camera, D (device px per css px), t (time), alpha (1 = transparent background),
// shG/shO shadow tints for ground/objects, ink colour, line (line weight).
export function makeInk(rt) {
  const m = mat3({ depthTest: false, depthWrite: false, transparent: true,
    uniforms: { A: { value: rt.textures[0] }, B: { value: rt.textures[1] }, Z: { value: rt.depthTexture }, px: { value: new T.Vector2(1 / rt.width, 1 / rt.height) }, D: { value: 2 }, t: { value: 0 }, nf: { value: new T.Vector2(10, 400) }, alpha: { value: 0 }, line: { value: 1 }, ortho: { value: 0 },
      shG: { value: new T.Color(0.45, 0.33, 0.52) }, shO: { value: new T.Color(0.42, 0.38, 0.58) }, ink: { value: new T.Color(0.1, 0.065, 0.09) } },
    vertexShader: `out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `precision highp float; ${NOISE} in vec2 u; uniform sampler2D A,B,Z; uniform vec2 px,nf; uniform float D,t,alpha,line,ortho; uniform vec3 shG,shO,ink; out vec4 o;
    float lin(vec2 p){ float z=texture(Z,p).r; return ortho>.5? nf.x+z*(nf.y-nf.x) : nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
    // x: contour against the ground or background, y: interior line
    vec2 edge(vec2 p,float w){ vec2 e=px*w; vec4 n0=texture(B,p); float z0=lin(p),s=0.,c=0.,zs=0.; vec2 k[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
      for(int i=0;i<4;i++){ vec2 q=p+k[i]*e; vec4 n=texture(B,q); zs+=lin(q)-z0; bool g0=n0.a<.2, g1=n.a<.2; if(g0!=g1) c=1.; if(!g0||!g1) s=max(s,smoothstep(.28,.6,distance(n.xyz,n0.xyz))); s=max(s,step(.004,abs(n.a-n0.a))); }
      return vec2(c, max(s,smoothstep(.5,1.1,abs(zs)))); }
    void main(){ vec2 f=gl_FragCoord.xy/D; float jt=floor(t*7.); vec2 wob=(vec2(vn(f*.09+jt*3.1),vn(f*.09+40.+jt*5.7))-.5)*px*D*1.9;
      vec4 a=texture(A,u); float id=texture(B,u).a; bool gnd=id<.2; float l=a.a; vec3 c=a.rgb; bool bg=alpha>.5&&texture(Z,u).r>=1.;
      float g=vn(f*.55)*.06+(vn(f*.05)-.5)*.10, lit=l+g*.5; vec3 sh=gnd?shG:shO, col=c;
      if(l<1.5){ float k=smoothstep(.47,.50,lit),k2=smoothstep(.80,.83,lit); col=mix(c*sh,c,k); col=mix(col,min(c*1.16+.05,1.),k2);
        float ha=sin((f.x+f.y)*1.55+vn(f*.12)*2.2),hb=sin((f.x-f.y)*1.55+vn(f*.12+9.)*2.2),w1=smoothstep(.50,.30,lit),w2=smoothstep(.26,.12,lit);
        float hk=max(smoothstep(.70,.95,ha)*w1*.55,smoothstep(.70,.95,hb)*w2*.7); col=mix(col,ink*1.3,hk*(gnd?.55:.8)); }
      else col=mix(c,vec3(1.),.3)*1.05;
      vec2 e1=edge(u+wob,D*.5*line), e2=edge(u+wob*1.1,D*1.05*line); float th=.75+.5*vn(f*.03+7.); float e=max(e1.y,e2.x); col=mix(col,ink,clamp(e*th,0.,1.)*(gnd&&e2.x<.5?.72:.96));
      col*=.965+.14*vn(f*1.3)*vn(f*.7+3.)-.02; vec2 v=u-.5; if(alpha<.5) col*=1.-dot(v,v)*.38;
      o=vec4(col, bg? clamp(e2.x*th*1.2,0.,1.) : 1.); if(alpha>.5) o.rgb*=o.a; }` });
  m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; const s = new T.Scene(); s.add(q); return { scene: s, u: m.uniforms, mat: m };
}
// ---- Models. A GLB holds `hull` plus optional moving nodes: spin_* (turns about its own up axis), flapL_* / flapR_* (beats about
// its own fore-aft axis), and empties eng_* (engine flames) and gun_* (muzzles). Forward is -Z in the file, longest side = 1 unit.
const loader = new GLTFLoader(); let nid = 0.25;
export async function loadModel(url) {
  const g = await loader.loadAsync(url); const root = g.scene; root.updateMatrixWorld(true);
  root.traverse((m) => { if (!m.isMesh) return; nid = nid > 0.95 ? 0.25 : nid + 0.0113; m.material = paint(m.material.color.clone().convertLinearToSRGB(), m.material.name[0], nid); m.geometry.computeBoundingSphere(); });
  return root;
}
