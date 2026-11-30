import json, os, re, unicodedata, openpyxl
from PIL import Image, ImageDraw, ImageFont, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
from sheet_lib import crop, R as RATIO
exec(re.search(r'def slug\(s\):\n    return.*\n', open('img6.py',encoding='utf8').read())[0])
rows=[(r[1],int(r[0]),r[2]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-6-albums-notes-hugo.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1] and str(r[0]).upper()!='X']
order=[]
for r in rows:
    if r[2] not in order: order.append(r[2])
rows.sort(key=lambda r:(order.index(r[2]),-r[1],r[0]))
os.makedirs('out6',exist_ok=True); meta=[]
for i,(n,s,a) in enumerate(rows,1):
    k=slug(a)+'--'+slug(n); p=f'img6/{k}.png'
    if not os.path.exists(p): meta.append((i,n,s,a,None)); continue
    im=Image.open(p).convert('RGBA'); bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3]); w,h=bg.size
    corners=[bg.getpixel(q) for q in ((1,1),(w-2,1),(1,h-2),(w-2,h-2))]
    if sum(min(c)>238 for c in corners)>=3:
        W_,H_=(w,round(w/RATIO)) if w/h>RATIO else (round(h*RATIO),h)
        out=Image.new('RGB',(W_,H_),'white'); out.paste(bg,((W_-w)//2,(H_-h)//2))
    else: out=crop(bg)[0]
    if out.size[0]>768: out=out.resize((768,1072),Image.LANCZOS)
    out.save(f'out6/{k}.jpg',quality=90); meta.append((i,n,s,a,'c'))
json.dump(meta,open('meta6.json','w',encoding='utf8'),ensure_ascii=False)
have=[m for m in meta if m[4]]
W,H,cols=180,251,7; ft=ImageFont.truetype('arial.ttf',13)
for k in range(0,len(have),35):
    b=have[k:k+35]; sh=Image.new('RGB',(cols*(W+8),-(-len(b)//cols)*(H+38)),(70,70,70)); d=ImageDraw.Draw(sh)
    for j,(i,n,s,a,art) in enumerate(b):
        x,y=j%cols*(W+8),j//cols*(H+38)
        sh.paste(Image.open(f'out6/{slug(a)}--{slug(n)}.jpg').resize((W,H)),(x,y+34))
        d.text((x+2,y+3),f'{i}. {n} {s}*'[:27],fill='white',font=ft); d.text((x+2,y+18),a[:27],fill=(255,220,120),font=ft)
    sh.save(f'pl6-{k//35+1}.jpg',quality=85)
miss=[m for m in meta if not m[4]]
txt=os.path.expanduser('~/Downloads/lot6-images-manquantes.txt')
open(txt,'w',encoding='utf8').write(f'{len(miss)} images à trouver (dossier « images albums »).\n\n'+'\n'.join(f'{i}. {s}★  {n}   ({a})' for i,n,s,a,_ in miss)+'\n')
print(len(have),'avec image',len(miss),'sans ;',(len(have)+34)//35,'planches ; 6* sans image:',[m[1] for m in miss if m[2]==6])
