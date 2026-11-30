import sys, json, os
S = sys.argv[1]; sys.path.insert(0, S); A = sys.argv; sys.argv = [A[0], S]
from sheet import *
import openpyxl
ids = json.load(open(S + '/newids.json', encoding='utf8'))
WK = set("Calogero;Christophe Maé;GIMS;Khaled;Louane;Tiakola;SDM;Josman;Helmut Fritz;Alpha Wann;Lorenzo;Wejdene;Zaho;Zaho de Sagazan;Santa;Mano Negra;Matmatah;Mickey 3D;Laurent Garnier;Licence IV;Bérurier Noir;Ariana Grande;Billie Eilish;Dua Lipa;Adele;Lana Del Rey;Selena Gomez;Mariah Carey;Pink Floyd;Radiohead;The Cure;The Rolling Stones;Björk;Duran Duran;Eurythmics;Jessie J;Jimin;Kygo;Marshmello;Mika;SZA;Massive Attack;NewJeans;Oum Kalthoum;The Chemical Brothers;Jessica Simpson;George Michael;Aya Nakamura;Amir".split(';'))
os.makedirs(S + '/out', exist_ok=True)
stars = {r[1]: int(r[0]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-1-musique-notes-hugo.xlsx', data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1]}
rep, meta = [], {}
for i, n in ids:
    s = slug(n); q = 'img' if n in WK else 'dz'; p = f'{S}/{q}/{s}.jpg'
    assert os.path.exists(p), (n, p)
    im = Image.open(p).convert('RGB')
    if n == 'Les Enfoirés':
        w = 1000; bg = Image.new('RGB', (w, int(w / R)), 'white'); bg.paste(im, (0, (bg.size[1] - im.size[1]) // 2)); c, nf, k = bg, 0, 1
    else: c, nf, k = crop(im)
    if c.size[0] > 768: c = c.resize((768, 1072), Image.LANCZOS)
    c.save(f'{S}/out/{i}.jpg', quality=90); meta[i] = (q, c.size, nf, k)
    if c.size[0] < 350 or (nf == 0 and q == 'dz') or k < .7: rep.append((n, stars[n], q, c.size, nf, round(k, 2)))
print(len(meta)); print(*sorted(rep, key=lambda r: -r[1]), sep='\n')
for st in (6, 5, 4):
    L = [(i, n) for i, n in ids if (stars[n] == st if st > 4 else stars[n] <= 4)]; W, H = 118, 165; cols = 13
    sh = Image.new('RGB', (cols * (W + 4), -(-len(L) // cols) * (H + 16)), 'white'); d = ImageDraw.Draw(sh); ft = ImageFont.truetype('arial.ttf', 11)
    for j, (i, n) in enumerate(L):
        x, y = j % cols * (W + 4), j // cols * (H + 16); sh.paste(Image.open(f'{S}/out/{i}.jpg').resize((W, H)), (x, y + 14)); d.text((x, y), n[:20], fill='black', font=ft)
    sh.save(f'{S}/final-{st}.jpg', quality=85)
