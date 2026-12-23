"""Rebuild assets/hd/art.json: which Blender sprites are loaded at boot (backdrops load on demand, map art via <img>)."""
import json, os, glob
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
n = lambda d, f: sorted(os.path.basename(p)[:-5] for p in glob.glob(d + '/*.webp') if f(os.path.basename(p)))
json.dump({'ships2': n('assets/hd/ships2', lambda b: True), 'world': n('assets/hd/world', lambda b: not b.startswith(('bg_', 'map_')))}, open('assets/hd/art.json', 'w'))
