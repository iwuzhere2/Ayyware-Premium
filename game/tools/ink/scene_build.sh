#!/bin/bash
# full-res render and webp export
S=/tmp/claude-0/s/666842114555/scratchpad; for n in "$@"; do $S/scn/go.sh 1 $n | grep -E "tris|Err|ERR|CON|MISS"; $S/bl/bin/python - $n <<'P'
import sys,io; from PIL import Image; n=sys.argv[1]; S='/tmp/claude-0/s/666842114555/scratchpad/scn/out/'; im=Image.open(S+n+'.png').convert('RGB').resize((1080,1700),Image.LANCZOS)
for q in range(88,20,-4):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6)
    if b.tell()<=298*1024: break
open('/home/user/Ayyware-Premium/game/assets/scenes/'+n+'.webp','wb').write(b.getvalue()); im.save(S+n+'_v.jpg',quality=88); print(n,'q',q,b.tell()//1024,'KB')
P
done
