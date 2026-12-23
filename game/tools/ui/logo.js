// node tools/ui/logo.js -> assets/ui/logo.svg. The masthead: brush capitals bent to an arch, colour slipped under the ink,
// and the last letters left as pencil and outline, because the name is still being written.
const I = require('../../js/inkline.js'), fs = require('fs'), path = require('path'), r = I.rng(11);
const q = (...n) => { const p = []; for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1] - 262]); return p; };
// cut capitals, 262 tall
const G = {
  U: { w: 104, c: [q(-3, 2, 38, -8, 37, 196, 53, 222, 67, 196, 66, 8, 107, -6, 104, 226, 88, 258, 56, 276, 26, 266, 2, 232)] }, N: { w: 104, c: [q(-2, 6, 33, -10, 70, 138, 67, 4, 107, -10, 104, 262, 72, 268, 33, 124, 37, 254, -3, 268)] },
  W: { w: 158, c: [q(-4, -8, 37, 4, 46, 158, 66, 44, 94, 44, 113, 158, 121, 2, 164, -12, 142, 256, 104, 268, 80, 128, 57, 274, 18, 254)] }, R: { w: 104, c: [q(-3, 4, 64, -8, 104, 34, 101, 112, 76, 140, 112, 262, 70, 272, 42, 160, 37, 160, 37, 256, -3, 266), q(37, 36, 58, 31, 66, 46, 65, 94, 53, 112, 37, 113)] },
  I: { w: 38, c: [q(-3, -10, 41, 2, 38, 256, 1, 274)] }, T: { w: 98, c: [q(-6, 4, 100, -12, 106, 34, 68, 40, 66, 254, 28, 276, 31, 45, -10, 50)] },
  E: { w: 88, c: [q(-2, 2, 94, -12, 86, 34, 38, 41, 38, 104, 74, 98, 68, 142, 38, 146, 38, 218, 96, 206, 90, 258, -3, 268)] }, H: { w: 104, c: [q(-3, -4, 38, 4, 37, 104, 67, 100, 66, 2, 107, -8, 104, 254, 66, 270, 67, 144, 37, 148, 37, 256, -3, 268)] },
};
const word = (t, sc, track) => { let x = 0; const o = []; for (const c of t) { const g = G[c]; o.push({ x, w: g.w * sc, c: g.c.map((p) => p.map(([a, b]) => [x + a * sc, b * sc])) }); x += g.w * sc + track; } o.W = x - track; return o; };
const U = word('UNWRITTEN', 1, 13), W = 1000, sx = W / U.W, H = 262;
// envelope: tall at both ends, waist in the middle, baseline sagging
const env = ([x, y]) => { const u = x / W * 2 - 1, k = 0.84 + 0.26 * u * u + 0.06 * u, base = 366 + 14 * (1 - u * u); return [x + 20 + u * 6, base + y * k * 1.04]; };
let defs = '', under = '', col = '', shade = '', ink = '', pencil = ''; const top = -Math.min(...G.U.c.flat().map((p) => p[1])) * 1;
U.forEach((L, i) => {
  const a = (r() - 0.5) * 0.045, dy = (r() - 0.5) * 10, cx = (L.x + L.w / 2) * sx, k = H / top; const ps = L.c.map((p) => I.resample([...p, p[0]].map(([x, y]) => { x = x * sx; y = y * k; const X = x - cx; return env([cx + X * Math.cos(a) - y * Math.sin(a) * 0.5, y * Math.cos(a) + X * Math.sin(a) + dy]); }), 7));
  const d = ps.map((p) => I.P(p)).join(''), done = [1, 1, 1, 1, 1, 1, 1, 0.5, 0][i];
  under += ps.slice(0, 1).map((p) => `<path d="${I.P(p)}"/>`).join('');
  defs += `<clipPath id="g${i}"><path clip-rule="evenodd" d="${d}"/></clipPath>`;
  if (done) col += `<path fill-rule="evenodd" d="${d}" ${done < 1 ? 'clip-path="url(#half)"' : ''}/>`;
  const sh = ps.map((p) => I.P(p.map(([x, y]) => [x - 9, y - 8]))).join('');
  if (done) shade += `<g clip-path="url(#g${i})"><path ${done < 1 ? 'clip-path="url(#half)"' : ''} fill-rule="evenodd" d="M-50-50H1100V500H-50Z${sh}"/></g>`;
  if (done < 1) { let q = ''; for (let j = -60; j < 420; j += 9) q += I.stroke([[cx - 110 + r() * 6, j + 60], [cx + 90 + r() * 6, j - 60]], 1.7, r, { taper: 0, amp: 1, step: 30 }); pencil += `<g clip-path="url(#g${i})"><path d="${q}"/></g>`; }
  ink += ps.map((p) => I.contour(p, true, done === 0 ? 5 : 7.5, r, { corner: 0.35, amp: 1.5, lit: 0.4, step: 9, over: 5, taper: 9 })).join('');
});
// pencil guide lines run past the unfinished end
let guide = ''; for (const y of [96, 372]) guide += I.stroke([[700, y + 14], [1036, y - 10]], 2, r, { amp: 1.5, step: 40, taper: 60 });
const T = word('THE', 0.33, 7), tk = 1; let the = ''; T.forEach((L) => { the += L.c.map((p) => I.P(p.map(([x, y]) => [x + 70, y + 76 - x * 0.05]))).join(''); });
const tb = [[40, -16], [T.W + 98, -26], [T.W + 92, 84], [46, 92]];
const plate = I.P(I.rough(tb, r, 1.5)), pl = I.contour(tb, true, 6, r, { over: 6 });
fs.writeFileSync(path.join(__dirname, '../../assets/ui/logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 -34 1030 450"><defs>${defs}<clipPath id="half"><path d="M-50 420L1100 420L760 90L700-60L-50-60Z"/></clipPath></defs>
<g transform="translate(10 9)" fill="#1a1117" stroke="#1a1117" stroke-width="12" stroke-linejoin="miter">${under}</g><g fill="#f3e6cb" stroke="#f3e6cb" stroke-width="9" stroke-linejoin="miter">${under}</g>
<g transform="translate(3.5 2.5)"><g fill="#d8432c">${col}</g><g fill="#8e2426">${shade}</g></g><g fill="#1a1117" opacity=".45">${pencil}</g><path d="${guide}" fill="#1a1117" opacity=".55"/><path d="${ink}" fill="#1a1117"/>
<g transform="translate(4 3)"><path d="${plate}" fill="#f2b53a"/></g><path d="${pl}" fill="#1a1117"/><path d="${the}" fill="#1a1117" fill-rule="evenodd"/></svg>`);
