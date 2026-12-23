// VISTA: draws the story scenes. Same drawing language as src/ink.js, extended for landscapes: cast shadows, pooled lamps,
// distance haze in flat steps, painted skies and hand-inked surface strokes. Driven by vista_shoot.js; scenes live in vistas.js.
// Coordinates in scene configs are Blender's (z up). Material names: <kind>_<name>[~<stroke><scale>], kind p m g e s d(ground).
import * as T from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NOISE, OUT, mat3, makeTarget } from '../../src/ink.js'; import { VISTAS } from './vistas.js';
const R = new T.WebGLRenderer({ alpha: false, preserveDrawingBuffer: true }); R.outputColorSpace = T.LinearSRGBColorSpace; document.body.appendChild(R.domElement);
const V = (a) => new T.Vector3(a[0], a[2], -a[1]), C = (h) => { const c = new T.Color(); c.setStyle(h, T.LinearSRGBColorSpace); return c; };
const STROKE = { none: 0, dune: 1, strata: 2, block: 3, plate: 4, crack: 5, water: 6, vert: 7, scale: 8, name: 9 };
function paint(col, name, id, S) {
  const kind = name[0], m = /~([a-z]+)([\d.]*)/.exec(name) || [0, 'none', 1];
  return mat3({ side: T.DoubleSide, uniforms: { ...S.shared, c: { value: col }, id: { value: kind === 'd' ? .1 : id }, em: { value: kind === 'e' ? 1 : 0 }, met: { value: { m: 1, g: 2 }[kind] || 0 }, st: { value: STROKE[m[1]] || 0 }, ss: { value: +(m[2] || 1) } },
    vertexShader: `out vec3 n; out vec3 w; void main(){ n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; ${NOISE} in vec3 n; in vec3 w; uniform vec3 c,L,ink; uniform float id,em,met,st,ss,D,nL,amb,sbias; uniform sampler2D sm,sm2; uniform mat4 sM,sM2; uniform float sb2; uniform vec4 lp[6]; uniform vec3 lc[6]; ${OUT}
    // an inked line at every integer of u; wpx = half width in pixels; breaks up where mask is low
    float ln(float u,float wpx){ float d=abs(fract(u-.5)-.5), f=fwidth(u)+1e-6; return (1.-smoothstep(wpx,wpx+1.2,d/f))*(1.-smoothstep(.10,.22,f)); }
    vec2 vor(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+37.)),r=g+o*.8-f; float d=max(abs(r.x),abs(r.y))*.6+length(r)*.4; if(d<a){b=a;a=d;}else b=min(b,d);} return vec2(a,b-a); }
    void main(){ vec3 N=normalize(n), v=normalize(cameraPosition-w); if(dot(N,v)<0.) N=-N; float nl=dot(N,L), l=nl*.5+.5; vec3 col=c; float s=0.;
      vec4 q=sM*vec4(w+N*sbias,1.); vec3 u=q.xyz/q.w*.5+.5; float sh=0.; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&u.z<1.) sh=step(texture(sm,u.xy).r,u.z-.00035); q=sM2*vec4(w+N*sb2,1.); u=q.xyz*.5+.5; if(u.x>.01&&u.x<.99&&u.y>.01&&u.y<.99&&u.z<1.&&u.z>0.) sh=step(texture(sm2,u.xy).r,u.z-.0002);
      if(sh>.5) l=min(l*.5+.04,.36); l=mix(l,max(l,.52),amb);
      vec2 g=abs(N.y)>.7?w.xz:abs(N.x)>abs(N.z)?w.zy:w.xy; float py=D*.42;
      if(st>.5){ if(st<1.5){ float zd=length(cameraPosition-w), lod=exp2(floor(log2(max(zd,1.)/40.)+.5)); lod=max(lod,.25); vec2 k=w.xz/(ss*lod); float wv=fbm(k*.35)*3.4; float r=k.y*1.4+k.x*.35+wv; float mk=smoothstep(.54,.66,fbm(k*vec2(.12,.5)+9.)); s=ln(r,py*.75)*mk*.7; vec2 q2=k*2.6,qi=floor(q2),qf=fract(q2)-.5-(vec2(h2(qi),h2(qi+5.))-.5)*.6; float dd=length(qf*vec2(.55,1.)); s=max(s,(1.-smoothstep(.05,.09,dd))*step(.60,fbm(k*.22+31.))*step(.45,h2(qi+11.))*.6); vec2 k0=w.xz/ss; col*=1.-.05*step(.5,fbm(k0*.09+4.)); col*=1.+.05*step(.62,fbm(k0*vec2(.05,.2)+14.)); }
        else if(st<2.5){ float y=w.y/ss+(fbm(vec2(w.x+w.z,w.y*.3)/ss*.22)-.5)*1.6; float b=h2(vec2(floor(y*1.),7.)); col*=1.+(floor(b*3.)-1.)*.075; float a=atan(N.x,N.z); s=ln(y,py*(.6+b))*smoothstep(.50,.62,vn(vec2(w.x-w.z,w.y*4.)/ss*.35+b*30.)); s=max(s, ln((w.x*.7+w.z*.9)/ss*.55+fbm(g/ss*.5)*1.5,py*.7)*step(.62,vn(g/ss*vec2(.7,.25)+50.))*.9*step(abs(N.y),.6)); }
        else if(st<3.5){ vec2 k=g/ss*vec2(.5,1.); float r=floor(k.y+.5); k.x+=h2(vec2(r,3.))*.9; float t=h2(vec2(floor(k.x+.5),r)); col*=1.+(floor(t*3.)-1.)*.05; float mk=smoothstep(.40,.52,vn(g/ss*.23+20.)); s=max(ln(k.y,py*.7),ln(k.x,py*.7))*mk; }
        else if(st<4.5){ vec2 k=g/ss*vec2(.62,.4); float t=floor(h2(floor(k+.5))*4.)*.25; k.x+=floor(h2(vec2(floor(k.y+.5),1.))*3.)/3.; col*=1.+(floor(h2(floor(k+.5))*3.)-1.)*.07; s=max(ln(k.x,py*.8),ln(k.y,py*.8)); s*=.85; float rv=h2(floor(k*4.+.5)); }
        else if(st<5.5){ vec2 r=vor(g/ss+fbm(g/ss*1.5)*.5); float f=fwidth(g.x/ss)+fwidth(g.y/ss); s=(1.-smoothstep(py*.6,py*.6+1.5,r.y/(f*.6+1e-5)))*(1.-smoothstep(.08,.2,f)); }
        else if(st<6.5){ vec2 k=w.xz/ss; float r=fbm(k*vec2(.5,2.2)); col*=1.+.12*step(.56,r)-.10*step(r,.40); s=ln(k.y*1.1+vn(k*vec2(.6,1.))*1.2,py*.7)*smoothstep(.6,.68,vn(k*vec2(.5,1.3)+5.)); }
        else if(st<7.5){ float a=abs(N.y)>.7?w.x:(w.x*.8+w.z*.6); s=ln(a/ss+vn(g/ss*.3)*.6,py*.7)*smoothstep(.45,.55,vn(vec2(a,w.y*.25)/ss+8.)); }
        else if(st>8.5){ vec2 k=g/ss*vec2(.45,1.); float r=floor(k.y); float f=fwidth(k.y); float w0=step(.18,h2(vec2(floor(k.x*2.2+h2(vec2(r,1.))*4.),r))); float gl=step(.42,vn(vec2(k.x*14.,r*7.)))*step(.28,fract(k.y))*step(fract(k.y),.72); s=gl*w0*.8*(1.-smoothstep(.2,.5,f)); float sk=(1.-smoothstep(.05,.05+f,abs(fract(k.y)-.5+.1*sin(k.x*3.+r))))*w0; s=max(s,sk); }
        else { vec2 k=g/ss; float r=floor(k.y); k.x+=mod(r,2.)*.5; vec2 f=fract(k)-vec2(.5,1.); float d=length(f*vec2(1.,.8))-.62; s=(1.-smoothstep(py,py+1.5,abs(d)/fwidth(k.y)))*(1.-smoothstep(.1,.2,fwidth(k.y))); } }
      vec3 H=normalize(L+v); float sp=pow(max(dot(N,H),0.),met>1.5?90.:30.); if(met>.5&&sh<.5) col+=vec3(1.,.95,.8)*step(.5,sp)*.45;
      col=mix(col,ink,clamp(s,0.,1.)*.88);
      float bl=0.; for(int i=0;i<6;i++){ if(lp[i].w<=0.||em>.5) continue; vec3 d=lp[i].xyz-w; float r=length(d)/lp[i].w; float f=(1.-r)*(.45+.75*max(dot(N,d/max(length(d),1e-3)),0.)); f+=(vn(g*4./lp[i].w*3.)-.5)*.10; float k=step(.22,f)*.55+step(.48,f)*.45; col=mix(col,min(c*lc[i]*1.35+lc[i]*.10,1.2)*(1.-s*.8),k*.85); l=mix(l,max(l,.45+.4*k),step(.22,f)); }
      oC=vec4(col, em>.5?2.:l); oN=vec4(N*.5+.5,id); }` });
}
const DEP = () => mat3({ side: T.DoubleSide, vertexShader: `void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; ${OUT} void main(){ oC=vec4(1.); oN=vec4(1.); }` });
const SKYLIB = `
  float eg(vec2 p,float a){ return (fbm(p)-.5)*a; }
  float st_(float a,float b){ return smoothstep(a-.0009,a+.0009,b); }
  float ring(float d,float w){ return 1.-smoothstep(w,w+.0011,abs(d)); }
  vec3 stars(vec3 c,vec2 p,float n,vec3 sc){ vec2 q=p*n,i=floor(q),f=fract(q)-.5; float r=h2(i+3.); vec2 o=(vec2(h2(i),h2(i+9.))-.5)*.7; float d=length(f-o); float z=.02+.09*pow(h2(i+21.),5.); return r>.62?mix(c,sc,1.-smoothstep(z,z+.03,d)):c; }
  float beam(vec2 p,vec2 a,vec2 b,float wa,float wb){ vec2 d=b-a; float t=dot(p-a,d)/dot(d,d); float x=abs(dot(p-a,vec2(-d.y,d.x)))/length(d); return step(0.,t)*step(t,1.)*step(x,mix(wa,wb,t)); }
  float motes(vec2 p,float n,float dens){ vec2 q=p*n,i=floor(q),f=fract(q)-.5; float r=h2(i+13.); vec2 o=(vec2(h2(i+4.),h2(i+19.))-.5)*.7; float z=.03+.10*pow(h2(i+31.),4.); return step(1.-dens,r)*(1.-smoothstep(z,z+.03,length(f-o))); }
  // long horizontal cloud: flat fill with an inked, feathered edge. y = centre, h = half height
  float cloud(vec2 p,float y,float h,float f,float sd){ float a=fbm(vec2(p.x*f+sd,sd)); float b=fbm(vec2(p.x*f*3.+sd,p.y*9.+sd)); return (y+h*(a*2.-.9)+h*.35*(b-.5)) - p.y; }`;
function makeVista(rt, o, D) {
  const u = { A: { value: rt.textures[0] }, B: { value: rt.textures[1] }, Z: { value: rt.depthTexture }, px: { value: new T.Vector2(1 / rt.width, 1 / rt.height) }, D: { value: D }, nf: { value: new T.Vector2() }, iVP: { value: new T.Matrix4() }, eye: { value: new T.Vector3() },
    shO: { value: C(o.shadow || '#6b6194') }, lit: { value: C(o.lit || '#ffffff') }, ink: { value: C(o.ink || '#1a1117') }, hz: { value: C(o.haze?.col || '#ffffff') }, hzI: { value: C(o.haze?.ink || o.haze?.col || '#ffffff') }, hp: { value: new T.Vector4(o.haze?.near ?? 1e6, o.haze?.far ?? 2e6, o.haze?.max ?? .8, o.haze?.steps ?? 5) }, hh: { value: new T.Vector2(o.haze?.h0 ?? 0, o.haze?.h1 ?? 0) }, line: { value: o.line || 1 }, gl: { value: o.groundLine ?? .75 }, asp: { value: rt.width / rt.height }, hatch: { value: o.hatch ?? 1 }, vig: { value: o.vig ?? .22 } };
  const m = mat3({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: `out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `precision highp float; ${NOISE} in vec2 u; uniform sampler2D A,B,Z; uniform vec2 px,nf,hh; uniform vec4 hp; uniform mat4 iVP; uniform vec3 eye,shO,lit,ink,hz,hzI; uniform float D,line,gl,asp,hatch,vig; out vec4 o; ${SKYLIB}
    float iz(vec2 p){ float z=texture(Z,p).r; return z>=1.?0.:(nf.y-z*(nf.y-nf.x))/(nf.x*nf.y); }
    float haze(float z,float y,vec2 f){ float h=clamp((z-hp.x)/(hp.y-hp.x),0.,1.); h=pow(h,.7); if(hh.y>hh.x) h=max(h*(1.-.75*smoothstep(hh.x,hh.y,y)),0.); h+=(vn(f*.012)-.5)*.05*step(.001,h); return floor(h*hp.w+.5)/hp.w*hp.z; }
    vec3 sky(vec2 p){ vec3 c=vec3(1.); float e=0.; ${o.sky || ''} return mix(c,ink,clamp(e,0.,1.)); }
    vec2 edge(vec2 p,float w){ vec4 n0=texture(B,p); float i0=iz(p),s=0.,sil=0.,sum=0.,mx=i0; const vec2 k[8]=vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),vec2(.7,.7),vec2(-.7,-.7),vec2(.7,-.7),vec2(-.7,.7));
      for(int i=0;i<8;i+=2){ vec2 a=p+k[i]*px*w,b=p+k[i+1]*px*w; float ia=iz(a),ib=iz(b); mx=max(mx,max(ia,ib)); sum=max(sum,abs(ia+ib-2.*i0)); vec4 na=texture(B,a),nb=texture(B,b); bool g=n0.a<.2; float dn=max(distance(na.xyz,n0.xyz),distance(nb.xyz,n0.xyz)); s=max(s,g?smoothstep(.34,.6,dn)*gl:smoothstep(.22,.5,dn)); s=max(s,max(step(.004,abs(na.a-n0.a)),step(.004,abs(nb.a-n0.a)))); }
      sil=smoothstep(.05,.12,sum/max(mx,1e-7)); return vec2(sil,s); }
    void main(){ vec2 f=gl_FragCoord.xy/D; vec2 wob=(vec2(vn(f*.09),vn(f*.09+40.))-.5)*px*D*2.2; vec2 p=vec2((u.x-.5)*asp,u.y); vec2 pw=p+(vec2(vn(f*.07),vn(f*.07+60.))-.5)*.0020;
      vec4 a=texture(A,u); float zz=texture(Z,u).r,id=texture(B,u).a; bool bg=zz>=1.,gnd=id<.2; vec4 wp=iVP*vec4(u*2.-1.,zz*2.-1.,1.); vec3 w=wp.xyz/wp.w; float z=bg?1e9:1./max(iz(u),1e-9), l=a.a; vec3 c=a.rgb,col;
      float g=vn(f*.55)*.06+(vn(f*.05)-.5)*.10,h=0.; vec3 S=sky(pw);
      if(bg) col=S; else { h=haze(z,w.y,f); float lt=l+g*.5; vec3 cl=c*lit;
        if(l<1.5){ float k=smoothstep(.47,.495,lt),k2=smoothstep(.81,.87,lt); vec3 ds=cl*shO; col=mix(ds,cl,k); col=mix(col,min(cl*1.13+.04,1.),k2); col*=1.-.16*(1.-smoothstep(.20,.22,lt));
          float hs=1.-smoothstep(.0,.6,h/max(hp.z,.01)); float ha=sin((f.x+f.y)*1.25+vn(f*.12)*2.2),hb=sin((f.x-f.y)*1.25+vn(f*.12+9.)*2.2),w1=smoothstep(.49,.34,lt),w2=smoothstep(.25,.14,lt);
          float hk=max(smoothstep(.76,.97,ha)*w1*.42,smoothstep(.76,.97,hb)*w2*.5)*hs*hatch*smoothstep(.36,.5,vn(f*.02+3.)); col=mix(col,ink*1.2,hk*(gnd?.7:1.)); }
        else col=mix(c,vec3(1.),.12)*1.03; col=mix(col,hz,h*(l>1.5?.4:1.)); }
      vec2 e1=edge(u+wob,D*.40*line),e2=edge(u+wob*1.2,D*.85*line); float th=.72+.6*vn(f*.03+7.); float zn=1./max(max(iz(u),max(iz(u+vec2(px.x,0.)*D),max(iz(u-vec2(px.x,0.)*D),max(iz(u+vec2(0.,px.y)*D),iz(u-vec2(0.,px.y)*D))))),1e-9); float hn=haze(zn,w.y,f); if(bg) hn=haze(zn,1e9*0.+eye.y,f);
      float far=hn/max(hp.z,.01); float e=max(e1.y,mix(e2.x,e1.x,smoothstep(.35,.8,far))); vec3 ik=mix(ink,mix(hzI,ink,.25),clamp(hn*1.05,0.,.92)); if(zn<1e8) col=mix(col,ik,clamp(e*th,0.,1.)*.96);
      p=vec2((u.x-.5)*asp,u.y); ${o.post || ''}
      col*=.972+.055*vn(f*1.3)*vn(f*.7+3.)*2.; col*=1.+(vn(f*.018+80.)-.5)*.05; vec2 v=u-.5; col*=1.-dot(v,v)*vig; o=vec4(col,1.); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; const s = new T.Scene(); s.add(q); return { scene: s, u };
}
const loader = new GLTFLoader();
window.vista = async (name, opt) => {
  const o = VISTAS[name], D = 4 * opt.scale, w = Math.round(2160 * opt.scale), h = Math.round(3400 * opt.scale); R.setPixelRatio(1); R.setSize(w, h);
  const L = V(o.sun).normalize(), rt = makeTarget(w, h); rt.depthTexture.type = T.FloatType; const vis = makeVista(rt, o, D), sc = new T.Scene();
  const SM = Math.round(8192 * Math.min(1, opt.scale * 1.4)), srt = new T.WebGLRenderTarget(SM, SM, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); srt.depthTexture = new T.DepthTexture(SM, SM); srt.depthTexture.type = T.FloatType;
  const [sx, sy, sz, sr] = o.shade || [0, 0, 0, 100], lc = new T.OrthographicCamera(-sr, sr, sr, -sr, 1, sr * 8); lc.position.copy(V([sx, sy, sz])).addScaledVector(L, sr * 4); lc.lookAt(V([sx, sy, sz])); lc.updateMatrixWorld(true); lc.updateProjectionMatrix();
  const [nx, ny, nz, nr] = o.shade2 || [0, 34, 2, 44], srt2 = new T.WebGLRenderTarget(SM, SM, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); srt2.depthTexture = new T.DepthTexture(SM, SM); srt2.depthTexture.type = T.FloatType;
  const lc2 = new T.OrthographicCamera(-nr, nr, nr, -nr, 1, sr * 4 + nr * 4); lc2.position.copy(V([nx, ny, nz])).addScaledVector(L, sr * 4); lc2.lookAt(V([nx, ny, nz])); lc2.updateMatrixWorld(true); lc2.updateProjectionMatrix();
  const li = (o.lights || []).slice(0, 6), shared = { L: { value: L }, D: { value: D }, ink: { value: C(o.ink || '#1a1117') }, sm: { value: srt.depthTexture }, sM: { value: new T.Matrix4().multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse) }, sbias: { value: sr / SM * 3 }, sm2: { value: srt2.depthTexture }, sM2: { value: new T.Matrix4().multiplyMatrices(lc2.projectionMatrix, lc2.matrixWorldInverse) }, sb2: { value: nr / SM * 3 }, amb: { value: 0 }, nL: { value: li.length },
    lp: { value: [0, 1, 2, 3, 4, 5].map((i) => li[i] ? new T.Vector4(...V(li[i].at).toArray(), li[i].r) : new T.Vector4()) }, lc: { value: [0, 1, 2, 3, 4, 5].map((i) => { const c = C(li[i] ? li[i].col : '#000000'); return new T.Vector3(c.r, c.g, c.b); }) } };
  let nid = .25, tris = 0; const add = async (url, tf) => { const g = (await loader.loadAsync(url)).scene; const G = new T.Group(); G.add(g); if (tf) { G.position.copy(V(tf.at)); G.scale.setScalar(tf.s || 1); const r = (tf.rot || [0, 0, 0]).map((d) => d * Math.PI / 180); G.rotation.set(r[0], r[2], -r[1], 'YXZ'); g.rotation.y = (tf.spin || 0) * Math.PI / 180; }
    G.traverse((m) => { if (!m.isMesh) return; const nm = m.material.name || 'p_x'; let c = m.material.color.clone().convertLinearToSRGB(); if (tf?.recolor?.[nm.replace(/\.\d+$/, '')]) c = C(tf.recolor[nm.replace(/\.\d+$/, '')]); if (tf?.mono) c.lerp(C(tf.mono), tf.monoK ?? 1); nid = nid > .95 ? .25 : nid + .0113; m.material = paint(c, nm, nid, { shared }); m.frustumCulled = false; const ix = m.geometry.index; tris += ix ? ix.count / 3 : 0; }); sc.add(G); return G; };
  await add(opt.glb); const missing = []; for (const s of o.ships || []) { try { const k = await fetch('/' + s.url, { method: 'HEAD' }); if (!k.ok) throw 0; const G = await add('/' + s.url, s); if (s.hide) G.traverse((m) => { if (s.hide.some((x) => m.name.startsWith(x))) m.visible = false; }); } catch (e) { missing.push(s.url); } }
  const cam = new T.PerspectiveCamera(o.cam.fov, w / h, o.cam.near || 1, o.cam.far || 20000); cam.position.copy(V(o.cam.at)); cam.lookAt(V(o.cam.look)); if (o.cam.roll) cam.rotateZ(o.cam.roll * Math.PI / 180); if (o.cam.shift) cam.setViewOffset(w, h, o.cam.shift[0] * w, o.cam.shift[1] * h, w, h); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); sc.updateMatrixWorld(true);
  vis.u.nf.value.set(cam.near, cam.far); vis.u.eye.value.copy(cam.position); vis.u.iVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
  sc.overrideMaterial = DEP(); R.setRenderTarget(srt); R.setClearColor(0, 0); R.clear(); const hid = []; sc.traverse((m) => { if (m.isMesh && /noshadow/.test(m.name)) { m.visible = false; hid.push(m); } }); R.render(sc, lc); R.setRenderTarget(srt2); R.clear(); R.render(sc, lc2); hid.forEach((m) => m.visible = true); sc.overrideMaterial = null;
  R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.setRenderTarget(null); R.render(vis.scene, cam); return { png: R.domElement.toDataURL('image/png'), tris, missing };
}; window.ready = 1;
