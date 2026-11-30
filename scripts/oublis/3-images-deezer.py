import requests,io,os,sys,re,time,unicodedata
from PIL import Image
S=sys.argv[1]; D=S+'/dz'; os.makedirs(D,exist_ok=True)
def f(s): return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode())
def slug(s): return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s.replace('P!nk','pink')).encode('ascii','ignore').decode().lower()).strip('-')
for n in sys.argv[2:]:
    q,_,alias=n.partition('=')
    d=requests.get('https://api.deezer.com/search/artist',params={'q':alias or q,'limit':10},timeout=30).json().get('data',[])
    h=sorted([a for a in d if f(a['name'])==f(alias or q)],key=lambda a:-a['nb_fan'])
    if not h: print('RIEN',n,[a['name'] for a in d][:5]); continue
    a=h[0]; b=requests.get(a['picture_xl'],timeout=30).content
    im=Image.open(io.BytesIO(b)).convert('RGB'); im.save(f'{D}/{slug(q)}.jpg',quality=92); print(q,a['name'],a['nb_fan'],im.size,len(b)); time.sleep(.4)
