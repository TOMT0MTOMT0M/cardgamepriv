import json, os, re, unicodedata, openpyxl
from PIL import Image, ImageDraw, ImageFont
from sheet_lib import crop, R
exec(re.search(r'def slug\(s\):\n    return.*\n', open('img4.py',encoding='utf8').read())[0])
rows=[(r[1],int(r[0]),r[2]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-4-sport-notes-hugo.xlsx',data_only=True)['Lot 4 Sport'].iter_rows(min_row=2,values_only=True) if r[1] and str(r[0]).upper()!='X']
order=[]
for r in rows:
    if r[2] not in order: order.append(r[2])
rows.sort(key=lambda r:(order.index(r[2]),-r[1],r[0]))
os.makedirs('out4',exist_ok=True); meta=[]; miss=[]; small=[]
for i,(n,s,a) in enumerate(rows,1):
    p=f'img4/{slug(n)}.png'
    if not os.path.exists(p): miss.append((i,n,s,a)); meta.append((i,n,s,a,None)); continue
    im=Image.open(p).convert('RGBA'); transp=sum(im.split()[3].histogram()[:16])/(im.size[0]*im.size[1])>0.06
    bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3]); w,h=bg.size
    team = a=='Football américain' and s<=4 and n not in ('Lamar Jackson','Josh Allen','Lawrence Taylor')
    if team: art='i'; out=bg
    else:
        art='c'; out=crop(bg)[0]
        if out.size[0]>768: out=out.resize((768,1072),Image.LANCZOS)
        if out.size[0]<330: small.append((i,n,s))
    out.save(f'out4/{slug(n)}.jpg',quality=90); meta.append((i,n,s,a,art))
json.dump(meta,open('meta4.json','w',encoding='utf8'),ensure_ascii=False)
W,H,cols=180,251,7; ft=ImageFont.truetype('arial.ttf',13)
for k in range(0,len(meta),35):
    b=meta[k:k+35]; sh=Image.new('RGB',(cols*(W+8),-(-len(b)//cols)*(H+24)),(70,70,70)); d=ImageDraw.Draw(sh)
    for j,(i,n,s,a,art) in enumerate(b):
        x,y=j%cols*(W+8),j//cols*(H+24)
        if art:
            im=Image.open(f'out4/{slug(n)}.jpg'); im.thumbnail((W,H)); sh.paste(im,(x+(W-im.size[0])//2,y+20+(H-im.size[1])//2))
        d.text((x+2,y+3),f'{i}. {n} {s}*'[:27],fill='white',font=ft)
    sh.save(f'pl4-{k//35+1}.jpg',quality=85)
print(len(meta),'manque',miss); print('petites',small); print((len(meta)+34)//35,'planches')
