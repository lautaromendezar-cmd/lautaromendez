import sys, json
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
im=Image.open(sys.argv[3] if len(sys.argv)>3 else 'atenas.jpg').convert('RGB')
# nombre: (caja en escala 1920, modo)
C={'apolo':((382,236,524,540),'luz'),'atenea':((1452,262,1580,566),'luz'),'diogenes':((1000,850,1270,1045),'sat'),
   'naranja':((1120,640,1225,915),'sat'),'cariatide':((518,1228,625,1488),'luz'),'platon':((895,635,1095,900),'sat')}
COLS=int(sys.argv[2]) if len(sys.argv)>2 else 64
out={}; prev=[]
for k,(b,modo) in C.items():
    cr=im.crop(tuple(v*2 for v in b)); w,h=cr.size
    cols=COLS if w<=h else int(COLS*1.5); rows=round(cols*h/w)
    a=np.asarray(cr.resize((cols*4,rows*4),Image.LANCZOS)).astype(float)/255
    mx=a.max(2); mn=a.min(2); lum=a@np.array([.3,.59,.11])
    if modo=='sat': t=(mx-mn)/np.maximum(mx,1e-3)*(.35+.65*mx)
    else:
        t=lum-np.percentile(lum,35); 
    t=np.clip(t,0,None)
    t=t.reshape(rows,4,cols,4).mean((1,3))
    t=np.clip((t-np.percentile(t,30))/(np.percentile(t,98)-np.percentile(t,30)+1e-6),0,1)**1.25
    # viñeta para que no quede el borde del recorte
    yy,xx=np.mgrid[0:rows,0:cols]; vx=np.minimum(xx,cols-1-xx)/(cols*.14); vy=np.minimum(yy,rows-1-yy)/(rows*.10)
    t*=np.clip(np.minimum(vx,vy),0,1)
    q=np.round(t*15).astype(int)
    out[k]={'cols':cols,'rows':rows,'celdas':''.join('0123456789abcdef'[v] for v in q.flatten())}
    P=6; pv=Image.new('RGB',(cols*P,rows*P),'#0A0B0D'); d=ImageDraw.Draw(pv)
    for y in range(rows):
        for x in range(cols):
            v=q[y,x]
            if v<2: continue
            l=P*(.22+v/15*.6); g=int(60+v/15*180); d.rectangle([x*P+P/2-l/2,y*P+P/2-l/2,x*P+P/2+l/2,y*P+P/2+l/2],fill=(g,g,g))
    prev.append(pv)
H=max(p.height for p in prev); s=Image.new('RGB',(sum(p.width for p in prev)+10*len(prev),H),'#222'); x=0
for p in prev: s.paste(p,(x,0)); x+=p.width+10
s.save(sys.argv[1]+'/figs-prev.png'); json.dump(out,open(sys.argv[1]+'/figs.json','w'))
print({k:(v['cols'],v['rows']) for k,v in out.items()})
