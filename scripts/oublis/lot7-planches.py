import json, os, re, unicodedata, openpyxl
from PIL import Image, ImageDraw, ImageFont
from sheet_lib import crop
from PIL import PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
exec(re.search(r'def slug\(s\):\n    return.*\n', open('img7.py',encoding='utf8').read())[0])
rows=[(r[1],int(r[0]),r[2]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-7-monde-notes-hugo.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1] and str(r[0]).upper()!='X']
order=[]
for r in rows:
    if r[2] not in order: order.append(r[2])
rows.sort(key=lambda r:(order.index(r[2]),-r[1],r[0]))
os.makedirs('out7',exist_ok=True); meta=[]
for i,(n,s,a) in enumerate(rows,1):
    p=f'img7/{slug(n)}.png'
    if n in ('Salade','Grenade','Diabolo menthe','Solex') or not os.path.exists(p): meta.append((i,n,s,a,None)); continue
    im=Image.open(p).convert('RGBA'); bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3])
    if n in ('PortAventura World','Tokyo Disneyland','Le Pal','Six Flags','Toverland','Vulcania','Walibi Rhône-Alpes','ZooParc de Beauval','Fraispertuis City','La Mer de Sable','Happy Meal','Dr Pepper','Harley-Davidson'):
        bg.thumbnail((800,800)); bg.save(f'out7/{slug(n)}.jpg',quality=92); meta.append((i,n,s,a,'i')); continue
    out=crop(bg)[0]
    if out.size[0]>768: out=out.resize((768,1072),Image.LANCZOS)
    out.save(f'out7/{slug(n)}.jpg',quality=90); meta.append((i,n,s,a,'c'))
json.dump(meta,open('meta7.json','w',encoding='utf8'),ensure_ascii=False)
W,H,cols=180,251,7; ft=ImageFont.truetype('arial.ttf',13)
for k in range(0,len(meta),35):
    b=meta[k:k+35]; sh=Image.new('RGB',(cols*(W+8),-(-len(b)//cols)*(H+24)),(70,70,70)); d=ImageDraw.Draw(sh)
    for j,(i,n,s,a,art) in enumerate(b):
        x,y=j%cols*(W+8),j//cols*(H+24)
        if art:
            im=Image.open(f'out7/{slug(n)}.jpg'); im.thumbnail((W,H)); sh.paste(im,(x+(W-im.size[0])//2,y+20+(H-im.size[1])//2))
        d.text((x+2,y+3),f'{i}. {n} {s}*'[:27],fill='white',font=ft)
    sh.save(f'pl7-{k//35+1}.jpg',quality=85)
print(len(meta),'sans image',len([m for m in meta if not m[4]]),[(m[0],m[1],m[2]) for m in meta if not m[4]]); print((len(meta)+34)//35,'planches')
