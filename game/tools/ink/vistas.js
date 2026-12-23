// Cameras, light, haze and painted skies for the story vistas. Coordinates are Blender's (z up).
// sky / post are GLSL bodies: p = (x from centre, y 0..1) in units of image height; write c (colour) and e (ink amount).
const hex = (h) => `vec3(${[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(',')})`;
const bands = (...a) => a.map(([y, h, w = .02, f = 3.], i) => i ? `c=mix(${hex(h)},c,st_(${y.toFixed(3)}+eg(vec2(p.x*${f.toFixed(1)}+${i}.7,p.y*8.),${w.toFixed(3)}),p.y));` : `c=${hex(h)};`).join('\n');
const disc = (x, y, r, col, w = .0012) => `{ float d=length(p-vec2(${x.toFixed(4)},${y.toFixed(4)}))-${r.toFixed(4)}; c=mix(${hex(col)},c,st_(0.,d)); ${w ? `e=max(e,ring(d,${w.toFixed(4)})*.9);` : ''} }`;
export const VISTAS = {
  title: { cam: { at: [0, 0, 1.6], look: [0, 100, 17.5], fov: 50, near: 1.5, far: 16000 }, sun: [-.80, -.22, .56], shade: [0, 330, 30, 480], shadow: '#7a5a8c', haze: { col: '#f3d3a0', ink: '#b06a4e', near: 420, far: 3600, max: .9, steps: 7, h0: 10, h1: 260 },
    sky: bands([1, '#23767e'], [.80, '#3c938f', .05, 2.2], [.665, '#7dbaa5', .06, 2.6], [.54, '#c9d8ae', .05, 3.4], [.455, '#f4d79d', .03, 4]) + disc(.0, .585, .215, '#fbeed0', .0014) },

  prologue: { cam: { at: [0, 0, 1.6], look: [0, 100, 15.5], fov: 50, near: 2, far: 16000 }, sun: [.72, .28, .34], shade: [0, 700, 100, 700], shadow: '#4c3f86', lit: '#ffb68a', ink: '#170e1f', groundLine: .6, haze: { col: '#8a3f6a', ink: '#3a1c48', near: 500, far: 4600, max: .8, steps: 6, h0: 20, h1: 420 },
    sky: bands([1, '#241d4f'], [.86, '#38265f', .06, 2.4], [.70, '#5d2f6c', .07, 2.7], [.55, '#97406a', .06, 3.2], [.46, '#d8634f', .05, 4], [.40, '#f59a4c', .03, 5]) + `if(p.y>.62) c=stars(c,p,46.,vec3(.96,.86,.80));`,
    post: `if(zn>300.){ float b=max(beam(p,vec2(-.055,.735),vec2(-.13,.47),.006,.030),beam(p,vec2(.085,.70),vec2(.10,.46),.004,.022)); col=mix(col,vec3(1.,.80,.50),b*.30); } col=mix(col,vec3(1.,.74,.36),motes(p,34.,.09)*step(.30,p.y)*.9);`,
    lights: [{ at: [0, 790, 70], r: 170, col: '#ff8a3c' }, { at: [150, 860, 110], r: 150, col: '#ff7a3a' }, { at: [-118, 850, 110], r: 130, col: '#ff7a3a' }],
    ships: [{ url: 'assets/models/p_kestrel.glb', at: [62, 420, 150], s: 34, rot: [30, -30, -52] }] },
  act1: { cam: { at: [0, 0, 26], look: [0, 100, 31], fov: 46, near: 2, far: 6000 }, sun: [-.70, -.35, .62], shade: [0, 400, 50, 520], shadow: '#7a5a86', haze: { col: '#6a3a56', ink: '#2c1730', near: 240, far: 1500, max: .72, steps: 5 },
    sky: `c=${hex('#33203f')}; c=mix(${hex('#432646')},c,st_(.80+eg(vec2(p.x*2.,p.y*3.),.16),p.y)); c=stars(c,p,38.,vec3(.98,.90,.78)); c=stars(c,p+3.1,17.,vec3(.98,.78,.58));
      { float d=length(p-vec2(-.175,.865))-.052; vec2 m=(p-vec2(-.175,.865))/.052; vec3 k=mix(${hex('#e9d3b4')},${hex('#8c6a7c')},step(.12,m.x*.8-m.y*.5+eg(m*3.,.35))); k=mix(k,k*.86,step(.62,fbm(m*2.6+4.))); if(d<0.) c=k; e=max(e,ring(d,.0011)); }
      { vec2 o=vec2(.05,-.62); float R=1.17; vec2 q=(p-o)/R; float r=length(q); if(r<1.){ float z=sqrt(1.-r*r); vec3 n=vec3(q,z); float la=n.y*.55+n.z*.83, lo=atan(n.x,n.z*.55-n.y*.83+1.4); vec2 s=vec2(lo*2.6,la*7.); s.x+=la*.7; float f=fbm(s*vec2(.7,1.7)+vec2(fbm(s*1.3)*2.2,0.)); 
          c=${hex('#d9743a')}; c=mix(c,${hex('#e99650')},step(.47,f)); c=mix(c,${hex('#f3b56a')},step(.56,f)); c=mix(c,${hex('#b9552f')},step(f,.36));
          float w=abs(fbm(vec2(s.x*.55+3.,s.y*.42))-.5+.05*sin(s.x*2.)); float wb=.012+.035*vn(s*1.1); float sw=1.-step(wb,w); float ew=abs(w-wb)/fwidth(w); c=mix(c,${hex('#e8d9c0')},sw); c=mix(c,${hex('#c7a99a')},sw*step(.52,fbm(s*4.))); e=max(e,(1.-smoothstep(1.6,3.2,ew))*.85*step(.02,wb)); float cl=abs(fract(f*9.)-.5)/fwidth(f*9.); e=max(e,(1.-smoothstep(1.,2.2,cl))*.42*step(.5,vn(s*2.+7.))*(1.-sw));
          float t=dot(n,normalize(vec3(-.62,.62,.42)))+eg(p*9.,.06); c=mix(c*vec3(.50,.36,.56),c,st_(.02,t)); c=mix(c*vec3(.62,.5,.7),c,st_(-.30,t)); }
        float d=(r-1.)*R; e=max(e,ring(d,.0019)); float at=1.-st_(.012,d); if(d>0.) c=mix(c,${hex('#f0a868')},at); if(d>0.) c=mix(c,mix(c,${hex('#c25d4c')},.55),(1.-st_(.030,d))*(1.-at)); }`,
    ships: [{ url: 'assets/models/p_kestrel.glb', at: [-9.5, 62, 5.5], s: 9, rot: [-26, 24, 160] }, { url: 'assets/models/boss_1.glb', at: [15, 110, 53], s: 46, rot: [-18, 10, 202] }] },
  act2: { cam: { at: [0, 0, 1.6], look: [0, 100, 19.5], fov: 50, near: 2, far: 9000 }, sun: [-.66, -.52, .54], shade: [0, 560, 100, 640], shadow: '#704a80', haze: { col: '#e59a62', ink: '#8c3a3c', near: 420, far: 2600, max: .82, steps: 6, h0: 0, h1: 160 },
    sky: bands([1, '#8c1f33'], [.88, '#a92b35', .05, 2.4], [.70, '#c84537', .06, 2.8], [.555, '#dd6b42', .05, 3.4], [.45, '#efa15c', .035, 4], [.395, '#f7c883', .02, 5]),
    lights: [{ at: [0, 90, -4], r: 60, col: '#ff8a3c' }],
    ships: [{ url: 'assets/models/boss_2.glb', at: [-150, 520, 250], s: 150, rot: [-40, 14, 215] }] },
  act3: { cam: { at: [0, 0, 1.8], look: [0, 100, 20], fov: 52, near: 2, far: 7000 }, sun: [-.62, -.44, .62], shade: [0, 560, 120, 700], shadow: '#4d5f86', ink: '#10201f', haze: { col: '#c9dcc4', ink: '#5b8a80', near: 420, far: 2400, max: .85, steps: 6 },
    sky: bands([1, '#4c8580'], [.90, '#6ea297', .05, 2.4], [.74, '#9cc4b0', .06, 2.8], [.58, '#cfe2c2', .05, 3.4], [.46, '#eef0cf', .03, 4]),
    lights: [{ at: [0, 600, -40], r: 260, col: '#a8f08a' }], post: `col=mix(col,vec3(.82,1.,.66),motes(p,30.,.10)*step(.32,p.y)*step(p.y,.86));` },
  haven: { cam: { at: [0, 0, 7.5], look: [0, 100, 20], fov: 58, near: 1.5, far: 900 }, sun: [-.52, -.30, .80], shade: [0, 95, 45, 135], shadow: '#8a5078', haze: { col: '#f3c98e', ink: '#a85c44', near: 60, far: 215, max: .6, steps: 5 },
    sky: bands([1, '#4fb0b4'], [.80, '#7cc6b8', .04, 6], [.66, '#c5dfb8', .04, 7], [.55, '#f5e3b0', .03, 7]), lights: [{ at: [-11, 34, 8], r: 13, col: '#ffcf7a' }, { at: [11, 46, 9], r: 14, col: '#ffcf7a' }] },
  market: { cam: { at: [0, 0, 9], look: [0, 100, 21], fov: 60, near: 1.5, far: 900 }, sun: [.10, -.30, .95], shade: [0, 130, 40, 170], shadow: '#4e4f8c', lit: '#fff0dc', ink: '#150f1f', haze: { col: '#7fb3a4', ink: '#37646a', near: 90, far: 300, max: .62, steps: 5 },
    sky: bands([1, '#bfe0c4'], [.75, '#dfeac4', .05, 4]),
    lights: [{ at: [-16, 40, 6], r: 24, col: '#ffc861' }, { at: [16, 52, 7], r: 24, col: '#ffc861' }, { at: [-17, 80, 16], r: 26, col: '#ffbf5a' }, { at: [18, 95, 18], r: 26, col: '#ffbf5a' }, { at: [0, 95, 36], r: 26, col: '#ffd98a' }, { at: [0, 150, 12], r: 40, col: '#ffcf70' }] },
  shrine: { cam: { at: [0, 0, 10], look: [0, 100, 14], fov: 42, near: 4, far: 4000 }, sun: [-.70, -.42, .56], shade: [0, 330, 20, 170], shadow: '#a07fae', haze: { col: '#f6d3c6', ink: '#a97a96', near: 330, far: 900, max: .8, steps: 5 },
    sky: bands([1, '#8f7fb4'], [.88, '#b193bd', .05, 2.3], [.70, '#d2a8bd', .06, 2.7], [.54, '#ecc0b9', .06, 3.1], [.38, '#f8d9bf', .05, 3.6], [.24, '#f4c8bd', .04, 4], [.12, '#e2adb6', .04, 4]) + disc(.13, .76, .13, '#fbeedd', .0011) + `{ vec2 m=(p-vec2(.13,.76))/.13; float d=length(m); if(d<1.){ c*=1.-.05*step(.56,fbm(m*2.3+2.)); } }`,
    lights: [{ at: [14, 306, 13], r: 26, col: '#ffcf80' }], post: `float cl=cloud(p,.115,.050,3.4,2.); float cl2=cloud(p,.055,.055,2.6,8.); if(cl>0.) col=mix(col,vec3(.97,.83,.79),1.); col=mix(col,ink,(1.-smoothstep(.0010,.0022,abs(cl)))*.62*step(.35,vn(p*30.))); if(cl2>0.) col=vec3(.90,.70,.72); col=mix(col,ink,(1.-smoothstep(.0012,.0024,abs(cl2)))*.7*step(.3,vn(p*24.)));` },
  derelict: { cam: { at: [0, 0, 1.8], look: [0, 100, 17], fov: 50, near: 2, far: 9000 }, sun: [-.74, -.40, .50], shade: [0, 330, 60, 430], shadow: '#7d5f8e', haze: { col: '#eadfae', ink: '#a48a5c', near: 420, far: 3200, max: .85, steps: 6, h0: 10, h1: 260 },
    sky: bands([1, '#7fa88c'], [.85, '#9dbd97', .05, 2.4], [.69, '#bfcf9f', .06, 2.8], [.54, '#dcdca6', .05, 3.4], [.43, '#f1e4ad', .03, 4]) + disc(-.19, .83, .036, '#fdf3cf', .001),
    ships: [] },
  vault: { cam: { at: [0, 0, 11], look: [0, 100, 24], fov: 60, near: 1.5, far: 900 }, sun: [-.42, -.35, .84], shade: [0, 110, 60, 170], shadow: '#454d92', ink: '#130f22', haze: { col: '#8fb0c8', ink: '#35507a', near: 170, far: 700, max: .4, steps: 3 },
    sky: `c=${hex('#fff0b8')};`, lights: [{ at: [-6, 178, 50], r: 95, col: '#ffd884' }, { at: [0, 130, 3], r: 62, col: '#ffd884' }],
    post: `` },
  observatory: { cam: { at: [0, 22, 12], look: [0, 100, 41], fov: 66, near: 1.5, far: 900 }, sun: [.05, .62, .78], shade: [0, 118, 50, 150], shadow: '#5a4a96', lit: '#e8e6ff', ink: '#140e24', haze: { col: '#8e86c8', ink: '#3b3070', near: 150, far: 420, max: .35, steps: 3 },
    sky: `c=${hex('#1f3a5c')}; c=mix(${hex('#2c5a74')},c,st_(.80+eg(p*vec2(3.,5.),.12),p.y)); c=mix(${hex('#4b8a90')},c,st_(.66+eg(p*vec2(4.,5.)+3.,.08),p.y)); c=stars(c,p,52.,vec3(1.,.95,.82)); c=stars(c,p+2.7,24.,vec3(1.,.84,.70));` + disc(.03, .80, .075, '#f2b3a0', .0011) + `{ vec2 m=(p-vec2(.03,.80))/.075; if(length(m)<1.){ float b=m.y*5.+m.x*1.6+eg(m*vec2(1.5,5.),1.1); c=mix(c,${hex('#d9786f')},step(.5,fract(b*.5))); c=mix(c,c*vec3(.55,.45,.7),step(.18,m.x*.8-m.y*.35)); } }`,
    lights: [{ at: [0, 118, 14], r: 34, col: '#ffd98a' }] },
  arena: { cam: { at: [0, 24, 16], look: [0, 124, 33], fov: 58, near: 2, far: 4000 }, sun: [-.58, .10, .80], shade: [0, 280, 100, 430], shadow: '#8c5f8c', haze: { col: '#f4c9a0', ink: '#a45a50', near: 330, far: 1100, max: .5, steps: 4 },
    sky: bands([1, '#c8483c'], [.86, '#db6a49', .05, 2.4], [.70, '#ea9160', .05, 2.8], [.56, '#f5bb82', .04, 3.4]) + disc(-.12, .80, .06, '#fff1cf', .0012), ships: [] },
  defeat: { cam: { at: [0, 0, 1.7], look: [0, 100, 16.5], fov: 50, near: 1.5, far: 9000 }, sun: [-.62, .30, .42], shade: [0, 80, 10, 110], shadow: '#6a3f78', lit: '#ffd2b4', ink: '#190b17', haze: { col: '#d2604c', ink: '#7a2a3c', near: 110, far: 2600, max: .85, steps: 6, h0: 10, h1: 200 },
    sky: bands([1, '#5a1a35'], [.87, '#7e2238', .05, 2.4], [.70, '#a93238', .06, 2.8], [.55, '#cf5140', .05, 3.4], [.44, '#e98553', .03, 4]) + disc(-.03, .655, .150, '#f7c98a', .0013) + disc(-.018, .662, .128, '#2b1226', .0012) + `for(int i=0;i<9;i++){ float k=float(i); vec2 b=vec2(h2(vec2(k,2.))-.5,h2(vec2(k,5.)))*vec2(.42,.20)+vec2(.08,.70); vec2 m=(p-b)/(.006+.006*h2(vec2(k,8.))); float w=abs(m.y-.35*sin(min(abs(m.x),1.)*3.1))-.12*(1.-abs(m.x)); e=max(e,step(abs(m.x),1.)*step(w,.02)); }`,
    post: `col=mix(col,vec3(.98,.66,.44),motes(p,26.,.10)*step(.3,p.y)*.9);` },
  victory: { cam: { at: [0, 0, 3.2], look: [0, 100, 16.8], fov: 50, near: 2, far: 16000 }, sun: [-.62, -.46, .52], shade: [0, 700, 100, 700], shadow: '#8a6fae', haze: { col: '#fbdcae', ink: '#b9797a', near: 460, far: 4000, max: .85, steps: 6, h0: 10, h1: 300 },
    sky: bands([1, '#4f8fc0'], [.87, '#7fb0c6', .05, 2.4], [.72, '#b8cfc4', .06, 2.8], [.58, '#f2dcb8', .05, 3.4], [.47, '#f9c493', .035, 4]) + disc(0, .52, .20, '#fff3d2', .0014),
    ships: [] },
};
