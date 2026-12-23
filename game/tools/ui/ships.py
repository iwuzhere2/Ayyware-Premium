#!/usr/bin/env python3
"""python3 tools/ui/ships.py [name...]  ->  assets/ui/ship_<model>.webp: key drawings of hulls, captains and bosses
(for the hull cover, market tiles and boss splash), shot with the game's own ink shader, trimmed to the drawing."""
import json, os, subprocess, sys, tempfile
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); M = os.path.join(R, 'assets/models')
names = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(M) if f.startswith(('p_', 'cap_', 'boss_', 'serpent_head')) and f.endswith('.glb'))
T = tempfile.mkdtemp(); args = []
for n in names:
    hull = n.startswith('p_')
    o = dict(url=f'assets/models/{n}.glb', w=640 if hull else 460, h=640 if hull else 460, line=1.15 if hull else 1,
             view=[.25, 1, .45] if hull else [-.3, 1, .55], rot=[0, 0, 12] if hull else [0, 180 + (22 if n.startswith('cap_') else 8), 0], fit=1.12)
    args += [f'{T}/{n}.png', json.dumps(o)]
subprocess.run(['node', os.path.join(R, 'tools/ink/shoot.js'), *args], check=True)
for n in names:
    im = Image.open(f'{T}/{n}.png').convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()); s = (900 if n.startswith('p_') else 620) / max(im.size)
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(R, f'assets/ui/ship_{n}.webp'), quality=84, method=6); print(n, im.size)
