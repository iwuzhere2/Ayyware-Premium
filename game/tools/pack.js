// node tools/pack.js -> assets/packs/*.json : models, sound effects and upgrade emblems bundled for hosting (fewer requests on a phone)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), out = path.join(R, 'assets/packs'); fs.mkdirSync(out, { recursive: true });
const packOf = (n) => (n.startsWith('prop_') ? 'props' : /^(boss|cap|serpent)/.test(n) ? 'captains' : /^(e|sp)_/.test(n) ? 'fleet' : 'base'), P = { sfx: {} };
for (const f of fs.readdirSync(path.join(R, 'assets/models'))) if (f.endsWith('.glb')) { const n = f.slice(0, -4); (P[packOf(n)] = P[packOf(n)] || {})[n] = fs.readFileSync(path.join(R, 'assets/models', f)).toString('base64'); }
for (const f of fs.readdirSync(path.join(R, 'assets/sfx'))) if (f.endsWith('.mp3')) P.sfx[f.slice(0, -4)] = fs.readFileSync(path.join(R, 'assets/sfx', f)).toString('base64');
P.emblems = {}; for (const f of fs.readdirSync(path.join(R, 'assets/ui'))) if (f.startsWith('em_u_')) P.emblems[f.slice(0, -5)] = fs.readFileSync(path.join(R, 'assets/ui', f)).toString('base64');
for (const k in P) { const s = JSON.stringify(P[k]); fs.writeFileSync(path.join(out, k + '.json'), s); console.log(k, Object.keys(P[k]).length, (s.length / 1e6).toFixed(2) + ' MB'); }
