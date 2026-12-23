// Models come from a few bundles (assets/packs, made by `npm run pack`) when they exist, else from the single files.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const ld = new GLTFLoader(), packs = {};
const packOf = (n) => (n.startsWith('prop_') ? 'props' : /^(boss|cap|serpent)/.test(n) ? 'captains' : /^(e|sp)_/.test(n) ? 'fleet' : 'base');
const get = (p) => (packs[p] = packs[p] || fetch('assets/packs/' + p + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null));
export async function loadModel(name) {
  const b = (await get(packOf(name)) || {})[name]; if (!b) return ld.loadAsync('assets/models/' + name + '.glb');
  const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return ld.parseAsync(u.buffer, '');
}
