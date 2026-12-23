// BIOMES: one recipe per place. H = land height + paint fields f (baked once), F = how the paint fields become colour (per pixel),
// place() = the composition of landmarks along the strip. Colours in `pal` become GLSL constants of the same name.
// In H:  p = position, h = height, f = four free fields.   In F: h, l (light; under .47 is shade), b (= f), n/m noise, c = colour out, ink 0..1.
const DUNE = `float duneP(vec2 p,float kz,float cx,float wv,float s){ return p.y*kz/P+p.x*cx+(F(p,5.,3,s)-.5)*wv; }
float duneH(float ph,float A,float pk){ float x=fract(ph); if(x<pk){ float y=x/pk; return A*mix(y,y*y*(3.-2.*y),.55); } float y=1.-(x-pk)/(1.-pk); return A*pow(y,1.25); }`;
const pick = (r, a) => a[Math.floor(r() * a.length)];
// scatter n props, skipping anything already taken
const scatter = (L, name, n, rad, f) => { n = Math.round(n * L.k); for (let i = 0, t = 0; i < n && t < n * 12; t++) { const x = (L.r() * 2 - 1) * (L.HW - 8), z = L.r() * L.P; if (!L.free(x, z, rad)) continue; const o = f(x, z); if (!o) continue; L.put(name, x, z, { rad, ...o }); i++; } };
const A = Math.PI;

export const BIOMES = {
  dunes: { key: 'dunes', sky: '#e2a868', shG: [0.70, 0.50, 0.58], accent: '#c23b22', gain: 1.0, floor: 0.34, shade: 0.37, dust: '#eebd7e', haze: '#d99a68', hz0: -6, hz1: 14,
    pal: { S1: '#f3cf94', S2: '#ecb877', S3: '#e09d5f', S4: '#cf8450', RIP: '#cf8a55' }, mat: { rock: '#b8694a', rock2: '#d18f62', rock3: '#96503f' },
    fn: DUNE, H: `float A=9.5*smoothstep(.34,.66,F(p,7.,2,11.)); float ph=duneP(p,11.,.017,1.5,2.); h+=duneH(ph,A,.70);
      float A2=2.2*smoothstep(.45,.62,F(p,13.,2,31.)); float p2=duneP(p,30.,-.03,1.9,8.); h+=duneH(p2,A2,.66)*(1.-smoothstep(3.,8.,A)*.7);
      h+=(F(p,6.,3,5.)-.5)*7.; f=vec4(F(p,9.,3,41.),p2,A,ph);`,
    F: `float x=fract(b.w), g=b.z*.1; c=mix(S2,S1,X(.40+.2*n.x,x*g+(1.-g)*b.x)); c=mix(c,S3,X(.60,b.x*.55+n.y*.5-g*.12)); 
      float v=b.w*15.+(n.x-.5)*1.9+(m.y-.5)*.25, rp=ln(v,.035+.07*m.x)*step(.45,n.y+.25*x*g)*step(.36,m.w); c=mix(c,RIP,rp*.75); c=mix(c,S4,ln(b.y*9.+n.y*2.,.04)*step(.58,n.w)*(1.-rp)*.5); `,
    place: (L) => { const r = L.r;
      for (let i = 0, z = 20; i < 6; i++, z += L.P / 6) { const s = (i % 2 ? 1 : -1) * L.m, x = s * (15 + r() * 9); const big = i % 3; L.put(big === 0 ? 'mesa_a' : big === 1 ? 'mesa_b' : 'arch', x, z + r() * 18, { s: 0.9 + r() * 0.35, ry: r() * 6.3, rad: 14, mound: 2.5, mr: 13, sink: 2 }); }
      L.put('windtrap', -10 * L.m, 95, { rad: 8, flat: -29, s: 1.1, ry: 0.4 }); L.put('camp', 14 * L.m, 66, { rad: 10, flat: -30, ry: 0.5 }); L.put('camp', -17 * L.m, 300, { rad: 10, flat: -30, ry: 2.4 }); L.put('gnomon', 8 * L.m, 228, { rad: 14, flat: -31, ry: 0.35, s: 1.15 });
      scatter(L, 'needle', 9, 6, () => ({ s: 0.7 + r() * 0.8, ry: r() * 6.3, sink: 1, mound: 1.4 })); scatter(L, 'boulder', 26, 3, () => ({ s: 0.5 + r() * r() * 1.6, ry: r() * 6.3, sink: 0.5 })); },
    props: { mesa_a: {}, mesa_b: {}, arch: {}, needle: {}, boulder: {}, windtrap: { dusty: 0.6 }, camp: { dusty: 0 }, gnomon: {} } },

  basalt: { key: 'basalt', sky: '#6d5a66', shG: [0.62, 0.52, 0.66], accent: '#ff9a4a', gain: 1.0, floor: 0.36, shade: 0.38, dusty: 0, dust: '#8d7a80', haze: '#a8604e', hz0: -4, hz1: 12, inkA: 0.75,
    pal: { S1: '#a08c8e', S2: '#8d7a80', S3: '#786771', S4: '#625362', WARM: '#a8604e', EM: '#d9683c', EH: '#eb9552', CR: '#5a4450' }, mat: { rock: '#85737b', rock2: '#9d8a8d', rock3: '#665866', hot: '#f0a050', iron: '#5c5260', rust: '#b06040' },
    rivers: [[0, 16, 6, 2, 8], [999, 0, 0, 0, 0]],
    H: `float d0=rv(p,0,1.6+5.*F(p,11.,2,3.)); float d=max(d0,(F(p,8.,3,24.)-.67)*60.); d+=(F(p,38.,3,6.)-.5)*2.6;
      float st=F(p,9.,3,12.)*7.+smoothstep(2.,24.,-d)*3.; float q=floor(st)+smoothstep(.62,.95,fract(st)); h+=q*1.7-7.; vec3 v=V(p+vec2(F(p,30.,2,1.),F(p,30.,2,2.))*3.,44.,.95,3.);
      h+=(v.y-.5)*.9; h-=(1.-smoothstep(.0,.5,v.x))*.5; h=mix(h,-34.5,smoothstep(-.8,.6,d)); f=vec4(v.x,v.y,d,st);`,
    F: `c=mix(S2,S1,X(.62,b.y+(n.x-.5)*.5)); c=mix(c,S3,X(.60,1.-b.y*.6-n.y*.35)); float ck=1.-X(.13+.16*m.x,b.x); ink=max(ink,ck*.55*step(.36,n.y));
      float gl=b.z+(m.x-.5)*1.6; c=mix(c,WARM,X(-2.4,gl)*.75);
      if(b.z>-1.){ float k=X(0.,b.z); vec4 w=texture(NT,vec2(q.x*.035,q.y*.0333333-t*.012)), w2=texture(NT,vec2(q.x*.09+.3,q.y*.0958333-t*.02)); float cr=w.x*.65+w2.y*.35+.035-smoothstep(3.,0.,b.z)*.02; vec3 e=mix(EM,EH,X(.64,w.y*.5+w2.x*.5)); e=mix(e,CR,X(.52,cr)); e=mix(e,INK,(X(.495,cr)-X(.52,cr))*.8); c=mix(c,e,k); l=mix(l,cr>.52?.62:1.05,k); if(cr<.5) l=mix(l,1.05,k); ink=mix(ink,0.,k); ink=max(ink,(1.-smoothstep(.10,.34,abs(b.z)))); id=k>.5?.17:.1; }`,
    place: (L) => { const r = L.r; const dR = (x, z) => Math.min(Math.abs(x - L.rx(z, 0)) - 7, Math.abs(x - L.rx(z, 1)) - 4);
      const far = (z, w, s) => { let bx = 20 * s, bd = -9; for (let x = -26; x <= 26; x += 2) { const d = Math.min(dR(x, z), w + 4) + (x * s > 0 ? 3 : 0) - Math.abs(Math.abs(x) - 15) * 0.1; if (d > bd) { bd = d; bx = x; } } return bx; };
      L.put('foundry', far(120, 9, 1), 120, { rad: 12, flat: -31, ry: 0.3 }); L.put('vent', far(30, 9, -1), 30, { rad: 11, s: 1.2, ry: r() * 6, sink: 1 }); L.put('vent', far(270, 9, 1), 270, { rad: 9, s: 0.95, ry: r() * 6, sink: 1 }); L.put('span', L.rx(200, 0), 200, { rad: 10, y: -30, ry: 0.15 }); L.put('span', L.rx(390, 0), 390, { rad: 10, y: -30, ry: -0.2 });
      // organ-pipe terraces: hexagonal columns stepping down towards the lava
      const s = 2, dx = s * 1.7320508, rows = Math.round(L.P / (1.5 * s)), cl = []; for (let i = 0; i < 9; i++) { const z = i * L.P / 9 + r() * 20, x = far(z, 8, i % 2 ? 1 : -1); cl.push([x, z, 9 + r() * 6, 5 + r() * 6]); }
      for (let j = 0; j < rows; j++) for (let i = -13; i < 13; i++) { const x = (i + (j % 2) / 2) * dx, z = j * 1.5 * s; let h = 0; for (const c of cl) { let d = z - c[1]; d -= L.P * Math.round(d / L.P); const q = 1 - Math.hypot(x - c[0], d * 0.8) / c[2]; if (q > 0) h = Math.max(h, q * c[3] * 1.6); } if (h <= 0 || dR(x, z) < 0.5 || !L.free(x, z, 1)) continue; h = Math.floor((Math.min(h, 9) + r() * 0.8) / 1.4) * 1.4; if (h < 1.3) continue; L.put('column', x, z, { s, y: -31 + h, ry: 0 }); }
      scatter(L, 'shard', 16, 4, (x, z) => dR(x, z) > 2 && { s: 0.7 + r() * 0.7, ry: r() * 6.3, sink: 0.6 }); scatter(L, 'boulder', 16, 3, (x, z) => dR(x, z) > 1 && { s: 0.5 + r() * 0.9, ry: r() * 6.3, sink: 0.4 }); },
    props: { foundry: {}, vent: {}, span: {}, column: {}, shard: {}, boulder: {} } },

  salt: { key: 'salt', sky: '#b9dcd4', shG: [0.55, 0.62, 0.74], accent: '#1f5a55', gain: 1.0, floor: 0.38, shade: 0.39, dusty: 0.5, dust: '#e6efe2', haze: '#8fc4bd', hz0: -5, hz1: 12, ink: '#24404a',
    pal: { S1: '#eef3e4', S2: '#d9e8dc', S3: '#c2dcd3', W1: '#9fd0c6', W2: '#79b8b0', W3: '#5a9f9b', ROOT: '#7fa99a', RIM: '#f7f6e8', PINK: '#e6c3b4' }, mat: { root: '#58a08e', root2: '#7cbba4', deep: '#2f6b64', bone: '#e8dcc0', salt: '#f1f1e2', salt2: '#d3e2d8', glow: '#c8ffa0' },
    rivers: [[4, 17, 8, 4, 10]],
    H: `vec2 w=p+(vec2(F(p,22.,2,1.),F(p,22.,2,2.))-.5)*5.; vec3 v=V(w,40.,.9,3.), v2=V(w,130.,.9,9.); float po=F(p,8.,3,14.)-.56; float ed=(F(p,40.,3,6.)-.5); float d=max(po*70.+ed*4., rv(p,0,2.2+3.*F(p,9.,2,8.))+ed*3.);
      h+=(1.-smoothstep(.0,.9,v.x))*1.1*smoothstep(3.,-1.,d); h+=(F(p,7.,3,5.)-.5)*3.; float rim=exp(-pow((d+.9)*.9,2.)); h+=rim*.9; h=mix(h,-32.2-clamp(d,0.,8.)*.15,smoothstep(-.3,.8,d)); f=vec4(v.x,v.y,d,v2.x);`,
    F: `c=mix(S2,S1,X(.55,b.y*.6+n.x*.4)); c=mix(c,S3,X(.63,n.y*.7+(1.-b.y)*.3)); c=mix(c,PINK,X(.66,n.x*.6+n.w*.4)*.55); float cr=1.-X(.16+.2*m.x,b.x); c=mix(c,RIM,(1.-X(.75,b.x))); ink=max(ink*.6,cr*.5*step(.40,n.y+.1*m.y)); ink=max(ink,(1.-X(.07,b.w))*.28*step(.52,n.x));
      if(b.z>-.8){ float k=X(0.,b.z), z=b.z+(n.x-.5)*2.4; vec3 e=mix(W1,W2,X(2.2,z)); e=mix(e,W3,X(5.6,z)); float g=ln(z*.55+t*.05,.045); e=mix(e,RIM,g*step(.5,m.x)*.8); c=mix(c,e,k); l=mix(l,max(l,.40)>.47?.64:.40,k); ink=mix(ink,0.,k); ink=max(ink,1.-smoothstep(.08,.26,abs(b.z))); id=k>.5?.17:.1; }`,
    place: (L) => { const r = L.r; const side = (i) => (i % 2 ? 1 : -1) * L.m;
      [['lspire', 40, 1.1, 10], ['rootarch', 118, 1.1, 14], ['eyepod', 178, 1, 9], ['lspire', 250, 0.9, 10], ['ribcage', 318, 1.1, 13], ['eyepod', 372, 0.8, 9], ['rootarch', 440, 0.9, 13]].forEach(([n, z, s, rad], i) => L.put(n, side(i) * (12 + r() * 8), z + r() * 10, { s, rad, ry: r() * 6.3, flat: -30, sink: 0.4 }));
      scatter(L, 'root', 20, 5, () => ({ s: 0.8 + r() * 0.8, ry: r() * 6.3, sink: 0.3 })); scatter(L, 'saltpillar', 22, 3.5, () => ({ s: 0.6 + r() * 0.9, ry: r() * 6.3, sink: 0.4 })); },
    props: { lspire: {}, rootarch: {}, eyepod: {}, ribcage: {}, root: {}, saltpillar: {} } },

  // ---- a fleet died here: bone-pink sand, wrecks and a fallen god
  graveyard: { key: 'graveyard', sky: '#d6ab8c', shG: [0.68, 0.52, 0.62], accent: '#b5502c', gain: 1.0, floor: 0.36, shade: 0.38, dust: '#e2bc98', haze: '#c99a80', hz0: -6, hz1: 14,
    pal: { S1: '#eed6b2', S2: '#e0bd98', S3: '#cfa285', S4: '#b98876', RUST: '#bd7a5c' }, mat: { rock: '#a87664', rock2: '#c79a80', rock3: '#8a5c55', pale: '#e2d3b6', pale2: '#c9b498', rust: '#b06a4a', iron: '#6d6068', iron2: '#92838a', dark: '#4e414c', cloth: '#5c908a' },
    fn: DUNE, H: `float A=6.*smoothstep(.36,.68,F(p,6.,2,11.)); float ph=duneP(p,8.,-.014,1.8,2.); h+=duneH(ph,A,.74); float p2=duneP(p,26.,-.03,1.9,8.); h+=duneH(p2,1.8*smoothstep(.45,.62,F(p,13.,2,31.)),.66); h+=(F(p,6.,3,5.)-.5)*6.; f=vec4(F(p,9.,3,41.),F(p,16.,4,61.),A,ph);`,
    F: `float x=fract(b.w), g=b.z*.15; c=mix(S2,S1,X(.40+.2*n.x,x*g+(1.-g)*b.x)); c=mix(c,S3,X(.61,b.x*.75+n.y*.3-g*.1)*.7); c=mix(c,RUST,X(.67,b.y+(m.x-.5)*.1)*.35); float v=b.w*20.+(n.x-.5)*2.2, rp=ln(v,.035+.07*m.x)*step(.45,n.y+.2*x*g)*step(.36,m.w); c=mix(c,S4,rp*.7);`,
    place: (L) => { const r = L.r, k = L.m; [['ribs', 13, 45, 1.05, 18, 1.25], ['colossus', -11, 118, 1.15, 17, 0.25], ['hand', 17, 142, 1.1, 9, -0.5], ['engine', 17, 196, 1.15, 10, 0.5], ['hull', -14, 236, 1.1, 18, 1.15], ['ribs', -15, 330, 0.8, 15, 1.9], ['engine', 12, 368, 0.85, 9, 2.4], ['hull', 16, 424, 0.95, 16, -1.2]].forEach(([n, x, z, s, rad, ry]) => L.put(n, x * k, z + r() * 8, { s, rad, ry: ry * k + (r() - .5) * .3, mound: 1.6, mr: rad * .9, sink: n === 'colossus' ? 0.6 : 1 }));
      scatter(L, 'fin', 9, 6, () => ({ s: 0.7 + r() * 0.7, ry: r() * 6.3, sink: 1, mound: 1.6 })); scatter(L, 'boulder', 22, 3, () => ({ s: 0.5 + r() * 1.1, ry: r() * 6.3, sink: 0.5 })); },
    props: { ribs: {}, colossus: {}, hand: {}, engine: {}, hull: {}, fin: {}, boulder: {} } },

  // ---- the great storm: long wind ridges, dust running in sheets over everything
  storm: { key: 'storm', sky: '#a98a78', shG: [0.72, 0.62, 0.70], accent: '#46c2ee', gain: 0.8, floor: 0.38, shade: 0.40, dust: '#c3a384', haze: '#a98a78', hz0: -4, hz1: 16, inkA: 0.65,
    pal: { S1: '#cfb290', S2: '#bd9d80', S3: '#a68672', S4: '#8d6f66' }, mat: { rock: '#8f6c62', rock2: '#b08c76', rock3: '#74565a', pale: '#cdb797', pale2: '#aa927e', rust: '#a05c44', iron: '#5d525c', iron2: '#7e7078', brass: '#c9a35a', cloth: '#4f7f80' },
    fn: DUNE, H: `float A=7.*smoothstep(.32,.62,F2(p,vec2(9.,4.),2,11.)); float ph=p.y*5./P+p.x*.021+(F2(p,vec2(6.,5.),3,2.)-.5)*1.5; h+=duneH(ph,A,.74); float p2=p.y*12./P+p.x*.07+(F(p,12.,2,8.)-.5)*1.7; h+=duneH(p2,1.5*smoothstep(.45,.6,F2(p,vec2(14.,5.),2,77.)),.7); f=vec4(F2(p,vec2(20.,6.),3,41.),p2,A,ph);`,
    F: `c=mix(S2,S1,X(.53,b.x)); c=mix(c,S3,X(.58,n.y*.6+(1.-b.x)*.35)); c=mix(c,S4,ln(b.w*24.+(n.x-.5)*1.2,.03+.05*m.x)*step(.55,n.y)*.6);`,
    veil: { y: -13, col: '#d9bf9c', F: `float a=q.x*.8+q.y*.35; vec4 w=texture(NT,vec2(q.x*.010-q.y*.00625-t*.05,q.y*.01875+q.x*.012-t*.16)), v=texture(NT,vec2(q.x*.03-q.y*.0125-t*.10,q.y*.0083333-t*.26)); float d=w.x*.6+v.y*.4; if(d<.56) discard; float ht=fract((q.x*1.0-q.y*.55)*.9); if(d<.625&&ht>smoothstep(.55,.625,d)*.85) discard; c=mix(c,vec3(.93,.84,.70),step(.70,d)); l=.66;` },
    place: (L) => { const r = L.r, k = L.m; [['anchor', 14, 50, 1.25, 9], ['mesa_b', -20, 112, 1, 14], ['baffle', 8, 170, 1, 15], ['anchor', -13, 215, 1.1, 9], ['ribs', 16, 275, 0.8, 15], ['anchor', 17, 338, 1.3, 9], ['mesa_a', -19, 372, 0.95, 14], ['baffle', -9, 440, 1, 15]].forEach(([n, x, z, s, rad]) => L.put(n, x * k, z + r() * 10, { s, rad, ry: n === 'baffle' ? 0.5 : r() * 6.3, mound: 1.4, mr: rad * .9, sink: 0.8 }));
      scatter(L, 'turbine', 11, 8, () => ({ s: 0.8 + r() * 0.35, ry: r() * 6.3, sink: 0.4 })); scatter(L, 'needle', 6, 6, () => ({ s: 0.7 + r() * 0.5, ry: r() * 6.3, sink: 1 })); scatter(L, 'boulder', 18, 3, () => ({ s: 0.5 + r(), ry: r() * 6.3, sink: 0.5 })); },
    props: { anchor: { dusty: 0.3 }, baffle: {}, ribs: {}, turbine: { dusty: 0 }, mesa_a: {}, mesa_b: {}, needle: {}, boulder: {} } },

  // ---- desert fused by an old weapon: pale green glass, frozen splashes, rings of shock
  glass: { key: 'glass', sky: '#cfd9bd', shG: [0.58, 0.62, 0.70], accent: '#2f8f8a', gain: 1.0, floor: 0.38, shade: 0.39, dusty: 0.3, dust: '#e4e6cd', haze: '#8fb5a5', hz0: -4, hz1: 9, ink: '#2c4348', inkA: 0.7,
    pal: { S1: '#ecedd4', S2: '#dbe2c6', S3: '#c3d3b9', G1: '#b4d0bf', G2: '#93bbad', G3: '#739f97', PEACH: '#ecc7a2', SHINE: '#f8f8e8' }, mat: { rock: '#a9b79c', rock2: '#d0d6b8', rock3: '#839a8a', glass: '#9cc7b8', glass2: '#d3ead6', glass3: '#6da295', pale: '#e8dfc4', pale2: '#cfc4a6' },
    H: `h+=(F(p,7.,3,5.)-.5)*6.; float gl=(F(p,8.,3,14.)-.485)*55.+(1.05-min(cr,3.))*9.; vec2 w=p+rag*6.; vec3 v=V(w,30.,1.,3.); h+=(v.y-.5)*1.3*smoothstep(-1.,1.,gl); h-=(1.-smoothstep(.0,.5,v.x))*.5*smoothstep(-1.,1.,gl); h-=smoothstep(-.4,.7,gl)*1.1; f=vec4(v.x,v.y,gl,cr);`,
    F: `c=mix(S2,S1,X(.5,n.x)); c=mix(c,S3,X(.60,1.-n.x)*.6); c=mix(c,PEACH,X(.64,n.y)*.5); c=mix(c,S3,ln(b.w*5.+(n.x-.5)*.5,.05+.05*m.x)*step(1.1,b.w)*step(b.w,2.6)*step(.4,m.y)); float k=X(0.,b.z);
      if(b.z>-.6){ vec3 e=mix(G1,G2,X(.55,b.y*.7+n.x*.3)); e=mix(e,G3,X(5.5,b.z+(n.y-.5)*5.)*.8); float sh=fract((q.x*.8+q.y*.6)*.085+b.y*3.); e=mix(e,SHINE,(step(.80,sh)*step(sh,.90)+step(.93,sh)*step(sh,.955))*step(.45,b.y)*.75); c=mix(c,e,k); ink=max(ink*(1.-k*.4),(1.-X(.12+.12*m.x,b.x))*.7*k); ink=max(ink,1.-smoothstep(.07,.24,abs(b.z))); id=k>.5?.17:.1; }`,
    place: (L) => { const r = L.r, k = L.m; [['crownsplash', 11, 60, 1.25, 17, 13], ['melted', -15, 128, 1.1, 10, 0], ['crownsplash', -14, 205, 0.95, 14, 10], ['glasspire', 16, 262, 1.3, 9, 0], ['crownsplash', 7, 338, 1.5, 20, 15], ['melted', 17, 398, 1, 10, 0], ['glasspire', -14, 440, 1.2, 9, 0]].forEach(([n, x, z, s, rad, c]) => { z += r() * 10; L.put(n, x * k, z, { s, rad, ry: r() * 6.3, sink: 0.4 }); if (c) L.stamp(x * k, z, c, 5, 2); });
      for (let i = 0; i < 9; i++) { const x = (r() * 2 - 1) * 34, z = r() * L.P, q = 3 + r() * 4; if (L.free(x, z, q + 2)) { L.stamp(x, z, q, q * .45, 2); L.take(x, z, q); } }
      scatter(L, 'fulgurite', 12, 5, () => ({ s: 0.8 + r() * 0.6, ry: r() * 6.3, sink: 0.4 })); scatter(L, 'shardplate', 14, 5, () => ({ s: 0.7 + r() * 0.7, ry: r() * 6.3 })); scatter(L, 'glasspire', 6, 5, () => ({ s: 0.45 + r() * 0.3, ry: r() * 6.3, sink: 0.4 })); },
    props: { crownsplash: {}, melted: {}, glasspire: {}, fulgurite: {}, shardplate: {} } },

  // ---- the Throne's capital from above: terraces, canals, processional courts
  city: { key: 'city', sky: '#e6dcc4', shG: [0.58, 0.58, 0.76], accent: '#e3ae3f', gain: 1.0, floor: 0.40, shade: 0.40, dusty: 0, haze: '#b9b7bd', hz0: -3, hz1: 14, ink: '#2b2a3c', inkA: 0.7, crease: false,
    pal: { S1: '#eee4cc', S2: '#e2d6bd', S3: '#d2c5af', W1: '#a5c3c0', W2: '#8bb0b1', RIM: '#f4ecd8', NAV: '#8c93a8' }, mat: { pale: '#eadfc6', pale2: '#d8cbb1', navy: '#5d6a8c', brass: '#d8b060', water: '#a5c3c0', green: '#9db08f' },
    fn: `float bx(vec2 d,vec2 b){ vec2 q=abs(d)-b; return -(length(max(q,0.))+min(max(q.x,q.y),0.)); }`,
    H: `float cx=R[0].x; float d=6.2-abs(p.x-cx); float zc=mod(p.y+60.,120.)-60.; d=max(d,2.6-abs(zc)); d=max(d,bx(vec2(p.x-cx,mod(p.y,240.)-60.),vec2(13.,11.))); d=max(d,bx(vec2(p.x-cx,mod(p.y,240.)-180.),vec2(10.,15.)));
      float st=clamp(floor((-d+.2)/2.2),0.,2.); h+=-2.+st*1.0; h=mix(h,-34.,smoothstep(-.15,.15,d)); vec2 g=vec2(p.x-cx,p.y)/4.; vec2 e=abs(fract(g)-.5); f=vec4(max(e.x,e.y),h1(ivec2(floor(g)),3.),d,h1(ivec2(floor(g/3.)),8.));`,
    F: `c=mix(S2,S1,step(.45,b.y)); c=mix(c,S3,step(.80,b.w)*.8); float jn=X(.475,b.x)*step(b.z,-6.6); c=mix(c,NAV,jn*.45); c=mix(c,S3,X(.62,n.x*.6+m.x*.4)*.6); float sp=-b.z/2.2+.09; c=mix(c,RIM,step(b.z,0.)*step(-1.1,b.z)); ink=max(ink*step(b.z,-6.6),(1.-smoothstep(.0,.055,abs(fract(sp+.5)-.5)))*step(b.z,-1.2)*step(-5.,b.z)*.6);
      if(b.z>-.3){ float k=X(0.,b.z); float w=n.x*.5+texture(NT,vec2(q.x*.05,q.y*.1-t*.02)).x*.5; vec3 e=mix(W1,W2,X(.52,w)); e=mix(e,RIM,ln(w*9.,.05)*step(.56,m.y)*.7); c=mix(c,e,k); l=mix(l,l<.47?.41:.64,k); ink=mix(ink,0.,k); ink=max(ink,1.-smoothstep(.06,.22,abs(b.z))); id=k>.5?.17:.1; }`,
    rivers: [[0, 0, 0, 0, 14]],
    place: (L) => { const r = L.r, cx = L.rx(0, 0); const kinds = ['zig', 'orb', 'slab', 'dome', 'court', 'block', 'block2'], bag = []; const next = () => { if (!bag.length) bag.push(...kinds, 'block', 'block2', 'court', 'block'); return bag.splice(Math.floor(r() * bag.length), 1)[0]; };
      const nz = L.P / 20, nc = Math.ceil((L.HW + 10) / 17); for (let j = 0; j < nz; j++) { const z = j * 20 + 10, zc = ((z + 60) % 120) - 60; const near = Math.abs(((z % 240) + 240) % 240 - 60) < 20 || Math.abs(((z % 240) + 240) % 240 - 180) < 24; for (const s of [-1, 1]) for (let i = 0; i < nc; i++) { const x = cx + s * (19 + (near ? 4 : 0) + i * 17); if (Math.abs(x) > L.HW - 2 || Math.abs(zc) < 9) continue; const n = next(); const q = Math.floor(r() * 4) * A / 2; L.put(n, x, z, { ry: n === 'zig' || n === 'slab' ? 0 : q, s: 1.02, sy: n === 'slab' ? 0.8 + r() * 0.25 : 1, y: -30 }); } }
      for (const z of [0, 120, 240, 360]) L.put('bridge', cx, z + 30 > 480 ? z : z + 26, { y: -31.6, s: 1.25 }); for (const z of [60, 180, 300, 420]) L.put(z % 240 === 60 ? 'orb' : 'dome', cx, z, { y: -33.6, s: 1.1 }); },
    props: { zig: {}, orb: {}, slab: {}, dome: {}, court: {}, block: {}, block2: {}, bridge: {} } },

  // ---- where space tore: islands of old ground adrift over a slow violet whirl
  rift: { key: 'rift', sky: '#8d78a3', shG: [0.70, 0.60, 0.80], accent: '#e3b0ff', gain: 0.3, floor: 0.5, shade: 0.6, dusty: 0, haze: '#8d78a3', hz0: -3, hz1: 26, ink: '#4a3560', inkA: 0.55, crease: false,
    pal: { V1: '#a793b8', V2: '#9580a9', V3: '#87729d', V4: '#7a6693', LT: '#d9bfe0' }, mat: { rock: '#b592b4', rock2: '#d0b0c4', rock3: '#8f6f9c', top: '#efdcd6', top2: '#dcc0c6', pale: '#efe0cc', shell: '#eab7c4', shell2: '#d49cb4', violet: '#8f6cb4', light: '#dcb8ea', glow: '#f3dcff' },
    H: `h=-68.; vec2 w=p; for(int i=0;i<3;i++){ float k=6.+float(i)*5.; w+=(vec2(F(w,k,2,3.+float(i)),F(w,k,2,9.+float(i)))-.5)*vec2(44.-float(i)*12.); } float a=F(w,7.,3,5.), b2=F2(w,vec2(16.,4.),2,15.); h+=a*8.; f=vec4(a,b2,F(w,11.,2,25.),0.);`,
    F: `float v=b.x*.75+b.y*.25+sin(t*.12+b.z*9.)*.012; c=mix(V2,V1,X(.52,v)); c=mix(c,V3,X(.54,1.-v)); c=mix(c,V4,X(.615,1.-v)); float w=v*26.+t*.05; c=mix(c,LT,ln(w,.03+.06*m.x)*step(.50,n.x)*.55); ink=max(ink*0.,ln(w+.5,.02+.05*n.y)*step(.44,m.y)*.75); l=.64;`,
    veil: { y: -44, col: '#b9a5c8', F: `vec4 w=texture(NT,vec2(q.x*.012+t*.004,q.y*.0125+t*.006)), v=texture(NT,vec2(q.x*.035-t*.006,q.y*.0333333)); float d=w.x*.72+v.y*.28; if(d<.60) discard; c=mix(c,vec3(.80,.72,.85),step(.66,d));` },
    place: (L) => { const r = L.r, k = L.m; [['isle_a', 14, 30, 1.25, -33], ['isle_b', -16, 82, 1.2, -29], ['isle_a', -15, 158, 1.0, -36], ['shell', 13, 128, 1.1, -30], ['isle_b', 16, 214, 1.35, -34], ['isle_a', -12, 262, 1.4, -38], ['tendril', 17, 300, 1, -30], ['isle_a', 17, 352, 1.05, -31], ['shell', -15, 330, 1.25, -33], ['isle_b', -14, 402, 1.25, -36], ['tendril', 8, 440, 0.9, -34]].forEach(([n, x, z, s, y]) => L.put(n, x * k, z + r() * 8, { s, y, rad: 13 * s, ry: r() * 6.3, bob: 0.5 }));
      scatter(L, 'isle_c', 34, 4, () => { const s = 0.5 + r() * 1.1; return { s, y: -50 + r() * 24, ry: r() * 6.3, rx: (r() - .5) * .6, rz: (r() - .5) * .6, bob: 0.9, spin: 0 }; }); scatter(L, 'crystal', 12, 5, () => ({ s: 0.6 + r() * 0.7, y: -46 + r() * 14, ry: r() * 6.3, rx: r() - .5, rz: r() - .5, bob: 0.8 })); },
    props: { isle_a: { float: 1 }, isle_b: { float: 1 }, isle_c: { float: 1 }, shell: { float: 1 }, tendril: { float: 1 }, crystal: { float: 1 } } },

  // ---- an old front line: shell craters, two trenches, dead crawlers, mines on stakes
  minefield: { key: 'minefield', sky: '#c2ac88', shG: [0.62, 0.52, 0.62], accent: '#c23b22', gain: 1.0, floor: 0.37, shade: 0.38, dusty: 0.5, dust: '#cdb48c', haze: '#8f7a6c', hz0: -4, hz1: 9, inkA: 0.75,
    pal: { S1: '#d9c39b', S2: '#c9b08a', S3: '#b59a7a', S4: '#9b8170', SC: '#8a7268', MUD: '#7d6860', WAT: '#a3ad92', WD: '#c2a279' }, mat: { rock: '#97796a', rock2: '#b89c82', rock3: '#7c625c', pale: '#cbb48e', pale2: '#ab957a', rust: '#a2583e', iron: '#625861', iron2: '#867a7c', cloth: '#a8403a', hot: '#ff9a5a' },
    rivers: [[-11, 6, 4, 2, 6], [25, 5, 4, 2, 6]],
    H: `float zz=abs(fract(p.y*20./P)-.5)*9.; vec2 pp=vec2(p.x+zz-2.2,p.y); float d=max(rv(pp,0,1.7),rv(pp,1,1.5)); h+=(F(p,8.,3,5.)-.5)*4.+(F(p,40.,3,15.)-.5)*1.4; h+=exp(-pow((d+1.4)*.75,2.))*1.3; h-=3.6*smoothstep(-.35,.5,d); f=vec4(cr,F(p,14.,3,41.),d,0.);`,
    F: `c=mix(S2,S1,X(.52,b.y*.6+n.x*.4)); c=mix(c,S3,X(.60,n.y*.7+(1.-b.y)*.3)); float cr=b.x+(m.x-.5)*.35; c=mix(c,S4,X(-1.62,-cr)); c=mix(c,SC,X(-1.12,-cr)); float ry=fract(cr*0.+n.x*3.); if(b.x<.42){ c=WAT; l=max(l,.60); ink=0.; } ink=max(ink,1.-smoothstep(.0,.03,abs(b.x-.42)));
      if(b.z>-.6){ float k=X(.1,b.z); vec3 e=mix(MUD,WD,step(abs(b.z-1.),.62)); ink=max(ink*(1.-k),k*step(abs(b.z-1.),.62)*ln(q.y*.9,.07)); c=mix(c,e,k); l=mix(l,max(l,.42),k); ink=max(ink,1.-smoothstep(.06,.22,abs(b.z-.1))); }`,
    place: (L) => { const r = L.r; const dR = (x, z) => Math.min(Math.abs(x - L.rx(z, 0)), Math.abs(x - L.rx(z, 1))); const spot = (n, z, s, rad) => { for (let i = 0; i < 40; i++) { const x = (r() * 2 - 1) * 24, y = z + r() * 24; if (dR(x, y) > rad * 0.75 + 2 && L.free(x, y, rad)) return L.put(n, x, y, { s, rad, ry: r() * 6.3, sink: 0.3, flat: -30 }); } };
      spot('crawler', 30, 1.15, 10); spot('bunker', 80, 1.2, 8); spot('gun', 130, 1.15, 9); spot('crawler', 190, 1.05, 10); spot('gun', 250, 1.05, 9); spot('bunker', 300, 1.1, 8); spot('crawler', 350, 1.2, 10); spot('gun', 420, 1.15, 9);
      for (let i = 0, t = 0; i < 22 && t < 200; t++) { const q = 2.4 + r() * r() * 7, x = (r() * 2 - 1) * 38, z = r() * L.P; if (dR(x, z) < q + 4 || !L.free(x, z, q * 1.2)) continue; L.stamp(x, z, q, q * 0.42, 2); L.take(x, z, q * 1.2); i++; }
      scatter(L, 'minestake', 24, 3.4, (x, z) => dR(x, z) > 4.5 && { s: 0.75 + r() * 0.25, ry: r() * 6.3 }); scatter(L, 'hedgehog', 24, 3.4, (x, z) => dR(x, z) > 4.5 && { s: 0.8 + r() * 0.3, ry: r() * 6.3 }); scatter(L, 'banner', 7, 4, (x, z) => dR(x, z) > 4 && { s: 0.9, ry: -0.3 + r() * 0.6 }); },
    props: { crawler: {}, bunker: {}, gun: {}, minestake: { dusty: 0 }, hedgehog: { dusty: 0 }, banner: { dusty: 0 } } },

  // ---- high above the weather: a sea of cloud, drifting rock and the bones of an orbital yard
  debris: { key: 'debris', sky: '#ecd9c0', shG: [0.74, 0.70, 0.82], accent: '#2f8f8a', gain: 0.55, floor: 0.42, shade: 0.42, dusty: 0, haze: '#ecd9c4', hz0: 4, hz1: 30, ink: '#6a5a70', inkA: 0.6, 
    pal: { C1: '#f6ecd8', C2: '#efdcc2', C3: '#e6c8b0', C4: '#d6b3aa', G1: '#a9c0bb', G2: '#93afae', G3: '#7f9d9f' }, mat: { rock: '#b98d74', rock2: '#d6b092', rock3: '#94706a', pale: '#e6d8ba', rust: '#b9674a', iron: '#6a606c', iron2: '#938890', dark: '#4a4250' },
    H: `float big=F(p,6.,3,5.); vec3 v=V(p,26.,1.,3.), v2=V(p+rag*3.,64.,1.,9.), v3=V(p,130.,1.,19.); float B=sqrt(max(0.,1.-pow(v.z/15.,2.)))*9.+sqrt(max(0.,1.-pow(v2.z/6.4,2.)))*3.6+sqrt(max(0.,1.-pow(v3.z/4.,2.)))*.35; float gp=(big-.50)*60.+B*.55-6.; h=-62.+B*smoothstep(-4.,8.,gp)+big*6.; h=mix(-68.,h,smoothstep(-.6,.6,gp)); f=vec4(big,B,gp,F(p,18.,4,33.));`,
    F: `float v=b.y+(n.x-.5)*1.6; c=mix(C2,C1,X(9.4,v)); c=mix(c,C3,X(-6.2,-v)); c=mix(c,C4,X(-4.,-v)); float k=X(0.,b.z); vec3 e=mix(G2,G1,X(.52,b.w)); e=mix(e,G3,X(.55,1.-b.w)); e=mix(e,G1,ln(b.w*16.,.04)*.6); c=mix(e,c,k); l=mix(.64,l,k); ink=ink*k; ink=max(ink,1.-smoothstep(.10,.45,abs(b.z))); id=k>.5?.1:.17;`,
    place: (L) => { const r = L.r, k = L.m; [['gantry', 13, 60, 1.35, -34], ['drift_a', -15, 112, 1.5, -30], ['chunk', 16, 150, 1.3, -28], ['drift_a', 14, 212, 1.2, -36], ['gantry', -14, 262, 1.1, -40], ['chunk', -16, 318, 1.5, -30], ['drift_a', 17, 350, 1.7, -34], ['drift_a', -13, 414, 1.25, -28]].forEach(([n, x, z, s, y]) => L.put(n, x * k, z + r() * 10, { s, y, rad: 10 * s, ry: r() * 6.3, rx: (r() - .5) * .5, rz: (r() - .5) * .5, bob: 0.6 }));
      scatter(L, 'drift_b', 44, 3, () => ({ s: 0.4 + r() * r() * 1.6, y: -48 + r() * 24, spin: (r() - .5) * 0.4, bob: 0.6 })); scatter(L, 'chunk', 8, 5, () => ({ s: 0.35 + r() * 0.35, y: -44 + r() * 18, ry: r() * 6.3, rx: r() - .5, spin: 0.1 })); },
    props: { gantry: { float: 1 }, drift_a: { float: 1 }, chunk: { float: 1 }, drift_b: { float: 1 } } },

  // ---- behind the title: long calm dunes at golden hour, the broken ring and the sleeping god
  title: { key: 'title', sky: '#e9b377', shG: [0.70, 0.48, 0.58], accent: '#c23b22', gain: 1.1, floor: 0.35, shade: 0.37, dust: '#f0c184', haze: '#d99a68', hz0: -6, hz1: 14,
    pal: { S1: '#f8d99c', S2: '#f0bf7e', S3: '#e4a366', RIP: '#d18e58' }, mat: { rock: '#bb6f4e', rock2: '#d6976a', rock3: '#985443', pale: '#f0dcb4', pale2: '#dcbf90', rust: '#b5623f' },
    fn: DUNE, H: `float A=12.*smoothstep(.30,.60,F(p,5.,2,11.)); float ph=duneP(p,9.,.013,1.3,2.); h+=duneH(ph,A,.74)-1.; h+=(F(p,6.,3,5.)-.5)*6.; f=vec4(F(p,9.,3,41.),0.,A,ph);`,
    F: `float x=fract(b.w), g=b.z*.08; c=mix(S2,S1,X(.42+.2*n.x,x*g+(1.-g)*b.x)); c=mix(c,S3,X(.62,b.x*.55+n.y*.5-g*.12)); float v=b.w*20.+(n.x-.5)*1.9+(m.y-.5)*.25; c=mix(c,RIP,ln(v,.035+.07*m.x)*step(.45,n.y+.25*x*g)*step(.36,m.w)*.75);`,
    place: (L) => { const r = L.r, k = L.m; [['ringgate', 0, 70, 1.1, 20, 0.35], ['colossus', -13, 160, 1.25, 17, 0.3], ['mesa_a', 19, 200, 1.1, 14, 1], ['gnomon', 9, 268, 1.2, 15, 0.35], ['mesa_b', -19, 318, 1.1, 14, 2], ['ringgate', 6, 380, 0.9, 18, -0.5], ['arch', -14, 440, 1, 14, 0.4]].forEach(([n, x, z, s, rad, ry]) => L.put(n, x * k, z + r() * 8, { s, rad, ry: ry + (r() - .5) * .2, mound: 1.6, mr: rad * .8, sink: 1 }));
      scatter(L, 'needle', 6, 6, () => ({ s: 0.7 + r() * 0.6, ry: r() * 6.3, sink: 1 })); scatter(L, 'boulder', 16, 3, () => ({ s: 0.5 + r() * 1.1, ry: r() * 6.3, sink: 0.5 })); },
    props: { ringgate: {}, colossus: {}, gnomon: {}, mesa_a: {}, mesa_b: {}, arch: {}, needle: {}, boulder: {} } },
};
