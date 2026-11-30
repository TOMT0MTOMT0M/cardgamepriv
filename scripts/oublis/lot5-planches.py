import json, os, re, unicodedata, openpyxl
from PIL import Image, ImageDraw, ImageFont
from sheet_lib import crop
exec(re.search(r'def slug\(s\):\n    return.*\n', open('img5.py',encoding='utf8').read())[0])
rows=[(r[1],int(r[0]),r[3]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-5-acteurs-youtube-notes-hugo.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1] and str(r[0]).upper()!='X']
order=[]
for r in rows:
    if r[2] not in order: order.append(r[2])
rows.sort(key=lambda r:(order.index(r[2]),-r[1],r[0]))
W_=json.load(open('wiki5.json',encoding='utf8'))
os.makedirs('out5',exist_ok=True); meta=[]; miss=[]; small=[]; multi=[]
for i,(n,s,g) in enumerate(rows,1):
    p=f'img5/{slug(n)}.png'
    if n in ('Terracid','Fary') or not os.path.exists(p): miss.append((i,n,s)); meta.append((i,n,s,g,None)); continue
    im=Image.open(p).convert('RGBA'); bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3])
    if n in ('Wankil Studio','T-Series'):
        bg.thumbnail((800,800)); bg.save(f'out5/{slug(n)}.jpg',quality=92); meta.append((i,n,s,g,'i')); continue
    out,nf,k=crop(bg)
    if out.size[0]>768: out=out.resize((768,1072),Image.LANCZOS)
    if out.size[0]<330: small.append((i,n,s))
    if nf==0 or nf>2: multi.append((i,n,nf))
    out.save(f'out5/{slug(n)}.jpg',quality=90); meta.append((i,n,s,g,'c'))
json.dump(meta,open('meta5.json','w',encoding='utf8'),ensure_ascii=False)
W,H,cols=180,251,7; ft=ImageFont.truetype('arial.ttf',13)
for k in range(0,len(meta),35):
    b=meta[k:k+35]; sh=Image.new('RGB',(cols*(W+8),-(-len(b)//cols)*(H+24)),(70,70,70)); d=ImageDraw.Draw(sh)
    for j,(i,n,s,g,art) in enumerate(b):
        x,y=j%cols*(W+8),j//cols*(H+24)
        if art:
            im=Image.open(f'out5/{slug(n)}.jpg'); im.thumbnail((W,H)); sh.paste(im,(x+(W-im.size[0])//2,y+20+(H-im.size[1])//2))
        d.text((x+2,y+3),f'{i}. {n} {s}*'[:27],fill='white',font=ft)
    sh.save(f'pl5-{k//35+1}.jpg',quality=85)
print(len(meta),'manque',miss); print('petites',small); print('visages 0 ou 3+',multi); print((len(meta)+34)//35,'planches')
print('descriptions :'); 
for n,v in W_.items():
    if not re.search(r'act(or|ress|eur|rice)|director|filmmaker|réalisat|comedian|humorist|comique|youtu|vid[ée]aste|stream|twitch', v['desc'], re.I): print('  ',n,'|',v['title'],'|',v['desc'])
