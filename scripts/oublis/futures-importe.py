import json, os, re, shutil, collections, openpyxl
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
FUT = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/futures-cartes-a-chercher'
meta = json.load(open(S + '/metaf.json', encoding='utf8'))
assert len(meta) == 84
cat = json.load(open('.cache/v61.json', encoding='utf8'))
raw = json.load(open('.cache/brut-avantf.json', encoding='utf8'))
bylab = collections.defaultdict(list)
for s in cat['subs']:
    bylab[(s.get('theme'), s['label'].lower())].append(s['id'])
# nouveaux albums : (thème, id, libellé, code, groupe, libellé anglais)
NEW = {'Bloodborne': ('gaming', 'jv-bloodborne', 'Bloodborne', 'BDB', 'jeux-video', 'Bloodborne'),
       'Very Bad Trip': ('pop', 'very-bad-trip', 'Very Bad Trip', 'VBT', 'films', 'The Hangover'),
       'Le Monde incroyable de Gumball': ('pop', 'le-monde-incroyable-de-gumball', 'Le Monde incroyable de Gumball', 'GUM', 'dessins', 'The Amazing World of Gumball'),
       'Mary Poppins': ('pop', 'mary-poppins', 'Mary Poppins', 'MPP', 'films', 'Mary Poppins'),
       'Winx Club': ('pop', 'winx-club', 'Winx Club', 'WNX', 'dessins', 'Winx Club'),
       'Yakari': ('pop', 'yakari', 'Yakari', 'YKR', 'dessins', 'Yakari')}
codes = {s.get('code') for s in cat['subs']} | {s.get('code') for s in raw['subs']}
subids = {s['id'] for s in cat['subs']} | {s['id'] for s in raw['subs']}


def album(d):
    th = 'gaming' if d['id'].startswith('jv-') else 'pop'
    f = d['f']
    for lab in (f, f.replace(' (persos)', '')):
        hit = bylab.get((th, lab.lower()))
        if hit:
            assert len(hit) == 1, (f, hit)
            return th, hit[0]
    assert f in NEW and NEW[f][0] == th, (f, th)
    return th, NEW[f][1]


wb = openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx')
ws = wb['Cartes']
inbase = {row[4].value for row in ws.iter_rows(min_row=2)}
taken = inbase | {c['id'] for c in cat['cards']} | {c['id'] for c in raw['cards']}
curation = open('src/core/sets/curation.ts', encoding='utf8').read()

# 1. nouveaux albums
f = 'scripts/make-etoiles.py'
t = open(f, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
a = "    # (lot 6) albums absents"
assert t.count(a) == 1
lignes = ['    # (v2.1.62) futures cartes : nouveaux albums']
for lab, (th, sid, label, code, group, en) in NEW.items():
    k = 0
    base = code
    while code in codes:
        k += 1
        code = base[:2] + str(k)
    codes.add(code)
    assert sid not in subids and f"'{sid}':" not in t, sid
    lignes.append(f'    {sid!r}: ({label!r}, {code!r}, {group!r}, {en!r}),')
t = t.replace(a, nl.join(lignes) + nl + a)
open(f, 'w', encoding='utf8', newline='').write(t)

# 2. cartes + images
IMG = 'scripts/data/etoiles-images.json'
raw_log = open(IMG, encoding='utf8', newline='').read()
log = json.loads(raw_log)
out = []
for d in meta:
    th, sid = album(d)
    cid = d['id']
    assert cid not in taken, ('id pris', cid)
    assert f'"{cid}"' not in curation and f"'{cid}'" not in curation, ('retire expres', cid)
    taken.add(cid)
    name = re.sub(r' \(Télétubbies\)$', '', d['n'])
    sous = 'jv' if th == 'gaming' else 'pop'
    A, root = f'public/art/{sous}', f'C:/Users/soeti/Desktop/cardgamepriv/public/art/{sous}'
    for x in (A, root):
        os.makedirs(x + '/thumbs', exist_ok=True)
    stem = cid.split('-', 1)[1]
    if os.path.exists(f'{A}/{stem}.jpg') or os.path.exists(f'{root}/{stem}.jpg') or os.path.exists(f'{root}/{stem}.png'):
        stem += '-r2611301800'
    fn = stem + '.jpg'
    assert not os.path.exists(f'{root}/{fn}'), fn
    shutil.copy(f'{S}/outf/{cid}.jpg', f'{A}/{fn}')
    im = Image.open(f'{A}/{fn}')
    im.thumbnail((256, 256), Image.LANCZOS)
    im.save(f'{A}/thumbs/{stem}.webp', quality=80, method=5)
    shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
    shutil.copy(f'{A}/thumbs/{stem}.webp', f'{root}/thumbs/{stem}.webp')
    log[cid] = {'file': fn, 'art': 'c', 'src': 'futures-hugo'}
    ws.append([name, d['s'], th, sid, cid])
    out.append((cid, name, d['s'], th, sid, d['n']))
wb.save('donnees/base/Etoiles-8.xlsx')
NL, CR = chr(10), chr(13)
parts = raw_log.split(NL)
head = parts[1] if len(parts) > 1 else ''
txt = json.dumps(log, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in raw_log:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + raw_log[len(raw_log.rstrip()):])
json.dump(out, open(S + '/newidsf.json', 'w', encoding='utf8'), ensure_ascii=False)

# 3. noms anglais (colonne « Nom anglais (wiki) » de la liste, vérifiée avec elle)
x = openpyxl.load_workbook(FUT + '/futures-cartes-jeux-video.xlsx', data_only=True)['Nouvelles cartes']
en_x = {r[8]: r[6] for r in x.iter_rows(min_row=2, values_only=True) if r[8] and r[6]}
MANUEL = {'pop-maitre-shifu': 'Master Shifu'}
EN = {'jeuxvideo': {}, 'popculture': {}}
for cid, name, s, th, sid, n in out:
    v = MANUEL.get(cid) or en_x.get(cid)
    if v and v.strip() != name:
        EN['jeuxvideo' if th == 'gaming' else 'popculture'][cid] = v.strip()
json.dump({'names': dict(sorted({**EN['jeuxvideo'], **EN['popculture']}.items()))}, open('scripts/data/en/manuel-cartes-12.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
rx = re.compile(r'^  "([^"]+)": ')
for nom, N in EN.items():
    if not N:
        continue
    p = f'src/core/sets/{nom}.en.ts'
    t = open(p, encoding='utf8', newline='').read()
    nl = '\r\n' if '\r\n' in t else '\n'
    lines = t.split(nl)
    for k, v in sorted(N.items()):
        assert not any(l.startswith(f'  "{k}":') for l in lines), k
        idx = [i for i, l in enumerate(lines) if rx.match(l)]
        pos = next((i for i in idx if rx.match(lines[i])[1] > k), idx[-1] + 1)
        lines.insert(pos, f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},')
    t = nl.join(lines)
    m = re.search(r'\.ts, (\d+) cartes', t)
    if m:
        t = t.replace(m[0], f'.ts, {int(m[1]) + len(N)} cartes')
    open(p, 'w', encoding='utf8', newline='').write(t)
print(len(out), 'ajouts ; anglais', {k: len(v) for k, v in EN.items()})
for k, v in list(EN['jeuxvideo'].items()):
    print('  ', next(o[1] for o in out if o[0] == k), '->', v)
