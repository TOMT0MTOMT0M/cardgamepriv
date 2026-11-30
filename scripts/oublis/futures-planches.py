import json, os, re, glob, unicodedata, collections
from PIL import Image, ImageDraw, ImageFont, ImageOps, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
from sheet_lib import crop, R as RATIO
base='C:/Users/soeti/Desktop/cardgamepriv/donnees/futures-cartes-a-chercher'
t=open(base+'/OUTIL-IMAGES.html',encoding='utf8').read()
D={d['id']:d for d in json.JSONDecoder().raw_decode(t[t.index('const D=')+8:])[0]}
files={os.path.splitext(f)[0]:f for f in os.listdir(base+'/images')}
G=sorted((D[k] for k in files if k in D), key=lambda d:(d.get('lot',0)!=0, d['f'], -d['s'], d['n']))
def f(s):
    s=unicodedata.normalize('NFKD',s.lower().replace('œ','oe')).encode('ascii','ignore').decode()
    return re.sub(r'[^a-z0-9]+','',s)
cat=json.load(open('C:/Users/soeti/Desktop/cardgamepriv/.wt-master/.cache/apres.json',encoding='utf8'))
ids={c['id'] for c in cat['cards']}; byname=collections.defaultdict(list)
for c in cat['cards']: byname[f(c['name'])].append(c)
print('id deja en jeu:',[d['id'] for d in G if d['id'] in ids])
print('meme nom en jeu:'); 
for d in G:
    h=byname.get(f(d['n']))
    if h: print('  ',d['n'],'(',d['f'],') ->',[c['sub'] for c in h][:4])
os.makedirs('outf',exist_ok=True); meta=[]; small=[]; heavy=[]
for i,d in enumerate(G,1):
    im=ImageOps.exif_transpose(Image.open(f"{base}/images/{files[d['id']]}")).convert('RGBA')
    bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3]); w,h=bg.size
    corners=[bg.getpixel(q) for q in ((1,1),(w-2,1),(1,h-2),(w-2,h-2))]
    note=''
    if sum(min(c)>238 for c in corners)>=3:
        W_,H_=(w,round(w/RATIO)) if w/h>RATIO else (round(h*RATIO),h)
        out=Image.new('RGB',(W_,H_),'white'); out.paste(bg,((W_-w)//2,(H_-h)//2)); note='marges'
    else:
        out,nf,kept=crop(bg); perdu=1-(out.size[0]*out.size[1])/(w*h)
        if perdu>0.45: heavy.append((i,d['n'],round(perdu*100)))
    if out.size[1]>1072: out=out.resize((768,1072),Image.LANCZOS)
    if out.size[1]<(700 if d['s']>=4 else 450): small.append((i,d['n'],d['s'],out.size))
    out.save(f"outf/{d['id']}.jpg",quality=90); meta.append(dict(d,no=i,note=note,orig=[w,h]))
json.dump(meta,open('metaf.json','w',encoding='utf8'),ensure_ascii=False)
W,H,cols=180,251,7; ft=ImageFont.truetype('arial.ttf',13)
for k in range(0,len(meta),28):
    b=meta[k:k+28]; sh=Image.new('RGB',(cols*(W+8),-(-len(b)//cols)*(H+38)),(70,70,70)); dr=ImageDraw.Draw(sh)
    for j,d in enumerate(b):
        x,y=j%cols*(W+8),j//cols*(H+38)
        sh.paste(Image.open(f"outf/{d['id']}.jpg").resize((W,H)),(x,y+34))
        dr.text((x+2,y+3),f"{d['no']}. {d['n']} {d['s']}*"[:27],fill='white',font=ft); dr.text((x+2,y+18),d['f'][:27],fill=(255,220,120),font=ft)
    sh.save(f'plf-{k//28+1}.jpg',quality=85)
    sh.save(os.path.expanduser(f'~/Downloads/futures-planche-{k//28+1}.jpg'),quality=85)
print('petites:',small); print('beaucoup rogne:',heavy); print((len(meta)+27)//28,'planches')
