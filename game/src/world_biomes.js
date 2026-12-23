// BIOMES: one recipe per place. H = land height + paint fields f (baked once), F = how the paint fields become colour (per pixel),
// place() = the composition of landmarks along the strip. Colours in `pal` become GLSL constants of the same name.
// In H:  p = position, h = height, f = four free fields.   In F: h, l (light; under .47 is shade), b (= f), n/m noise, c = colour out, ink 0..1.
const DUNE = `float duneP(vec2 p,float kz,float cx,float wv,float s){ return p.y*kz/P+p.x*cx+(F(p,5.,3,s)-.5)*wv; }
float duneH(float ph,float A,float pk){ float x=fract(ph); if(x<pk){ float y=x/pk; return A*mix(y,y*y*(3.-2.*y),.55); } float y=1.-(x-pk)/(1.-pk); return A*pow(y,1.25); }`;
const pick = (r, a) => a[Math.floor(r() * a.length)];
// scatter n props, skipping anything already taken
const scatter = (L, name, n, rad, f) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const x = (L.r() * 2 - 1) * 40, z = L.r() * L.P; if (!L.free(x, z, rad)) continue; const o = f(x, z); if (!o) continue; L.put(name, x, z, { rad, ...o }); i++; } };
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
      for (let i = 0, z = 20; i < 6; i++, z += L.P / 6) { const s = i % 2 ? 1 : -1, x = s * (15 + r() * 9); const big = i % 3; L.put(big === 0 ? 'mesa_a' : big === 1 ? 'mesa_b' : 'arch', x, z + r() * 18, { s: 0.9 + r() * 0.35, ry: r() * 6.3, rad: 14, mound: 2.5, mr: 13, sink: 2 }); }
      L.put('windtrap', -10, 95, { rad: 8, flat: -29, s: 1.1, ry: 0.4 }); L.put('camp', 14, 66, { rad: 10, flat: -30, ry: 0.5 }); L.put('camp', -17, 300, { rad: 10, flat: -30, ry: 2.4 }); L.put('gnomon', 8, 228, { rad: 14, flat: -31, ry: 0.35, s: 1.15 });
      scatter(L, 'needle', 9, 6, () => ({ s: 0.7 + r() * 0.8, ry: r() * 6.3, sink: 1, mound: 1.4 })); scatter(L, 'boulder', 26, 3, () => ({ s: 0.5 + r() * r() * 1.6, ry: r() * 6.3, sink: 0.5 })); },
    props: { mesa_a: {}, mesa_b: {}, arch: {}, needle: {}, boulder: {}, windtrap: { dusty: 0.6 }, camp: { dusty: 0 }, gnomon: {} } },

  basalt: { key: 'basalt', sky: '#6d5a66', shG: [0.62, 0.52, 0.66], accent: '#ff9a4a', gain: 1.0, floor: 0.36, shade: 0.38, dusty: 0, dust: '#8d7a80', haze: '#a8604e', hz0: -4, hz1: 12, inkA: 0.75,
    pal: { S1: '#a08c8e', S2: '#8d7a80', S3: '#786771', S4: '#625362', WARM: '#a8604e', EM: '#e8743a', EH: '#f6a65a', CR: '#5a4450' }, mat: { rock: '#85737b', rock2: '#9d8a8d', rock3: '#665866', hot: '#f0a050', iron: '#5c5260', rust: '#b06040' },
    rivers: [[0, 16, 6, 2, 8], [999, 0, 0, 0, 0]],
    H: `float d0=rv(p,0,1.6+5.*F(p,11.,2,3.)); float d=max(d0,(F(p,8.,3,24.)-.67)*60.); d+=(F(p,38.,3,6.)-.5)*2.6;
      float st=F(p,9.,3,12.)*7.+smoothstep(2.,24.,-d)*3.; float q=floor(st)+smoothstep(.62,.95,fract(st)); h+=q*1.7-7.; vec3 v=V(p+vec2(F(p,30.,2,1.),F(p,30.,2,2.))*3.,44.,.95,3.);
      h+=(v.y-.5)*.9; h-=(1.-smoothstep(.0,.5,v.x))*.5; h=mix(h,-34.5,smoothstep(-.8,.6,d)); f=vec4(v.x,v.y,d,st);`,
    F: `c=mix(S2,S1,X(.62,b.y+(n.x-.5)*.5)); c=mix(c,S3,X(.60,1.-b.y*.6-n.y*.35)); float ck=1.-X(.13+.16*m.x,b.x); ink=max(ink,ck*.55*step(.36,n.y));
      float gl=b.z+(m.x-.5)*1.6; c=mix(c,WARM,X(-2.4,gl)*.75);
      if(b.z>-1.){ float k=X(0.,b.z); vec4 w=texture(NT,vec2(q.x*.035,q.y*.0333333-t*.012)), w2=texture(NT,vec2(q.x*.09+.3,q.y*.0958333-t*.02)); float cr=w.x*.65+w2.y*.35-smoothstep(3.,0.,b.z)*.02; vec3 e=mix(EM,EH,X(.60,w.y*.5+w2.x*.5)); e=mix(e,CR,X(.52,cr)); e=mix(e,INK,(X(.495,cr)-X(.52,cr))*.8); c=mix(c,e,k); l=mix(l,cr>.52?.62:1.05,k); if(cr<.5) l=mix(l,1.05,k); ink=mix(ink,0.,k); ink=max(ink,(1.-smoothstep(.10,.34,abs(b.z)))); id=k>.5?.17:.1; }`,
    place: (L) => { const r = L.r; const dR = (x, z) => Math.min(Math.abs(x - L.rx(z, 0)) - 7, Math.abs(x - L.rx(z, 1)) - 4);
      const far = (z, w, s) => { let bx = 20 * s, bd = -9; for (let x = -26; x <= 26; x += 2) { const d = Math.min(dR(x, z), w + 4) + (x * s > 0 ? 3 : 0) - Math.abs(Math.abs(x) - 15) * 0.1; if (d > bd) { bd = d; bx = x; } } return bx; };
      L.put('foundry', far(120, 9, 1), 120, { rad: 12, flat: -31, ry: 0.3 }); L.put('vent', far(30, 9, -1), 30, { rad: 11, s: 1.2, ry: r() * 6, sink: 1 }); L.put('vent', far(270, 9, 1), 270, { rad: 9, s: 0.95, ry: r() * 6, sink: 1 }); L.put('span', L.rx(200, 0), 200, { rad: 10, y: -30, ry: 0.15 }); L.put('span', L.rx(390, 0), 390, { rad: 10, y: -30, ry: -0.2 });
      // organ-pipe terraces: hexagonal columns stepping down towards the lava
      const s = 1.5, dx = s * 1.7320508, rows = Math.round(L.P / (1.5 * s)), cl = []; for (let i = 0; i < 9; i++) { const z = i * L.P / 9 + r() * 20, x = far(z, 8, i % 2 ? 1 : -1); cl.push([x, z, 9 + r() * 6, 5 + r() * 6]); }
      for (let j = 0; j < rows; j++) for (let i = -17; i < 17; i++) { const x = (i + (j % 2) / 2) * dx, z = j * 1.5 * s; let h = 0; for (const c of cl) { let d = z - c[1]; d -= L.P * Math.round(d / L.P); const q = 1 - Math.hypot(x - c[0], d * 0.8) / c[2]; if (q > 0) h = Math.max(h, q * c[3] * 1.6); } if (h <= 0 || dR(x, z) < 0.5 || !L.free(x, z, 1)) continue; h = Math.floor((Math.min(h, 9) + r() * 1.6) / 1.4) * 1.4; if (h < 1.3) continue; L.put('column', x, z, { s, y: -31 + h, ry: 0 }); }
      scatter(L, 'shard', 16, 4, (x, z) => dR(x, z) > 2 && { s: 0.7 + r() * 0.7, ry: r() * 6.3, sink: 0.6 }); scatter(L, 'boulder', 16, 3, (x, z) => dR(x, z) > 1 && { s: 0.5 + r() * 0.9, ry: r() * 6.3, sink: 0.4 }); },
    props: { foundry: {}, vent: {}, span: {}, column: {}, shard: {}, boulder: {} } },

  salt: { key: 'salt', sky: '#b9dcd4', shG: [0.55, 0.62, 0.74], accent: '#1f5a55', gain: 1.0, floor: 0.38, shade: 0.39, dusty: 0.5, dust: '#e6efe2', haze: '#8fc4bd', hz0: -5, hz1: 12, ink: '#24404a',
    pal: { S1: '#eef3e4', S2: '#d9e8dc', S3: '#c2dcd3', W1: '#9fd0c6', W2: '#79b8b0', W3: '#5a9f9b', ROOT: '#7fa99a', RIM: '#f7f6e8', PINK: '#e6c3b4' }, mat: { root: '#58a08e', root2: '#7cbba4', deep: '#2f6b64', bone: '#e8dcc0', salt: '#f1f1e2', salt2: '#d3e2d8', glow: '#c8ffa0' },
    rivers: [[4, 17, 8, 4, 10]],
    H: `vec2 w=p+(vec2(F(p,22.,2,1.),F(p,22.,2,2.))-.5)*5.; vec3 v=V(w,40.,.9,3.), v2=V(w,130.,.9,9.); float po=F(p,8.,3,14.)-.56; float ed=(F(p,40.,3,6.)-.5); float d=max(po*70.+ed*4., rv(p,0,2.2+3.*F(p,9.,2,8.))+ed*3.);
      h+=(1.-smoothstep(.0,.9,v.x))*1.1*smoothstep(3.,-1.,d); h+=(F(p,7.,3,5.)-.5)*3.; float rim=exp(-pow((d+.9)*.9,2.)); h+=rim*.9; h=mix(h,-32.2-clamp(d,0.,8.)*.15,smoothstep(-.3,.8,d)); f=vec4(v.x,v.y,d,v2.x);`,
    F: `c=mix(S2,S1,X(.55,b.y*.6+n.x*.4)); c=mix(c,S3,X(.63,n.y*.7+(1.-b.y)*.3)); c=mix(c,PINK,X(.66,n.x*.6+n.w*.4)*.55); float cr=1.-X(.16+.2*m.x,b.x); c=mix(c,RIM,(1.-X(.75,b.x))); ink=max(ink*.6,cr*.5*step(.40,n.y+.1*m.y)); ink=max(ink,(1.-X(.07,b.w))*.28*step(.52,n.x));
      if(b.z>-.8){ float k=X(0.,b.z), z=b.z+(n.x-.5)*2.4; vec3 e=mix(W1,W2,X(2.2,z)); e=mix(e,W3,X(5.6,z)); float g=ln(z*.55+t*.05,.045); e=mix(e,RIM,g*step(.5,m.x)*.8); c=mix(c,e,k); l=mix(l,max(l,.40)>.47?.64:.40,k); ink=mix(ink,0.,k); ink=max(ink,1.-smoothstep(.08,.26,abs(b.z))); id=k>.5?.17:.1; }`,
    place: (L) => { const r = L.r; const side = (i) => (i % 2 ? 1 : -1);
      [['lspire', 40, 1.1, 10], ['rootarch', 118, 1.1, 14], ['eyepod', 178, 1, 9], ['lspire', 250, 0.9, 10], ['ribcage', 318, 1.1, 13], ['eyepod', 372, 0.8, 9], ['rootarch', 440, 0.9, 13]].forEach(([n, z, s, rad], i) => L.put(n, side(i) * (12 + r() * 8), z + r() * 10, { s, rad, ry: r() * 6.3, flat: -30, sink: 0.4 }));
      scatter(L, 'root', 20, 5, () => ({ s: 0.8 + r() * 0.8, ry: r() * 6.3, sink: 0.3 })); scatter(L, 'saltpillar', 22, 3.5, () => ({ s: 0.6 + r() * 0.9, ry: r() * 6.3, sink: 0.4 })); },
    props: { lspire: {}, rootarch: {}, eyepod: {}, ribcage: {}, root: {}, saltpillar: {} } },
};
