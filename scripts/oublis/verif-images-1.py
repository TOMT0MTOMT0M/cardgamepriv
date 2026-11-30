import json,os,collections
cat=json.load(open('.cache/final.json',encoding='utf8'))
C=[c for c in cat['cards'] if c['theme']!='bebous']
S={s['id']:s for s in cat['subs']}
roots=['public','../public']
def dirs(c):
    if c['theme'] in ('pop','sport','monde'): return ['art/'+c['theme']]
    return ['art/jv','art/lol','art/valorant','art/pokemon-151','art/cs']
def find(c):
    for r in roots:
        for d in dirs(c)+['art/merveilles','art/ardeche','art/animaux','art/lieux','art/nourriture','art/voitures']:
            p=f"{r}/{d}/{c['file']}"
            if os.path.isfile(p): return p
    return None
no=[c for c in C if not c['file']]
print('TOTAL',len(C),'| sans image',len(no))
print(' par theme',dict(collections.Counter(c['theme'] for c in no)))
print(' par etoiles',dict(sorted(collections.Counter(c['rarity'] for c in no).items())))
SIX=[c for c in C if c['rarity']=='mythic']
print('6*',len(SIX),'sans image',sum(not c['file'] for c in SIX))
miss=[c for c in SIX if c['file'] and not find(c)]
print('6* avec fichier introuvable en local:',len(miss),dict(collections.Counter(c['theme']+'/'+c['sub'].split('-')[0] for c in miss).most_common(8)))
json.dump({'miss':miss},open('.claude-tmp/miss.json','w',encoding='utf8'))

from PIL import Image, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK=64*1024*1024
def special(c):
    s=c['sub']
    if c['id'].startswith('mrv-') or s=='merveilles': return 'Merveilles (gabarit à part)'
    if s.startswith('cs') or c['id'].startswith('cs-'): return 'CS'
    return None
res=collections.defaultdict(list); sp=collections.Counter()
for c in SIX:
    k=special(c)
    if k: sp[k]+=1; continue
    if not c['file']: res['1 sans image'].append(c); continue
    p=find(c)
    if not p: res['0 introuvable'].append(c); continue
    im=Image.open(p); w,h=im.size
    alpha=False
    im2=im.convert('RGBA'); im2.thumbnail((200,200)); W,H=im2.size
    a=im2.split()[3]; alpha=sum(a.histogram()[:16])/(W*H)>0.06
    if alpha or c['art']=='i': res['2 logo ou détouré'].append(c); continue
    if w/h>=0.82: res['3 horizontale ou carrée'].append(c); continue
    px=[im2.getpixel(q)[:3] for q in ((1,1),(W-2,1),(1,H-2),(W-2,H-2))]
    if sum(min(x)>238 for x in px)>=3: res['4 portrait sur fond blanc'].append(c); continue
    if h<600: res['5 plein cadre mais petite (moins de 600 px de haut)'].append(c)
print('--- 6* a part:',dict(sp))
for k in sorted(res): print(k,len(res[k]),dict(collections.Counter(c['theme'] for c in res[k])))
json.dump({k:[{**c,'album':S[c['sub']]['label']} for c in v] for k,v in res.items()},open('.claude-tmp/six.json','w',encoding='utf8'),ensure_ascii=False)
for k in sorted(res):
    if k[0] in '12 34'.replace(' ',''):
        by=collections.defaultdict(list)
        for c in res[k]: by[S[c['sub']]['label']].append(c['name'])
        print('\n##',k,'| albums les plus touches:',[(a,len(v)) for a,v in sorted(by.items(),key=lambda x:-len(x[1]))[:12]])
