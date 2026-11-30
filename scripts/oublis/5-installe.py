import json,os,sys,time,shutil
from PIL import Image
S=sys.argv[1]; ids=json.load(open(S+'/newids.json',encoding='utf8')); A='public/art/pop'
os.makedirs(A+'/thumbs',exist_ok=True)
log=json.load(open('scripts/data/pop-harvest.json',encoding='utf8'))
for i,n in ids:
    f=i[4:]+'.jpg'; assert not os.path.exists(f'{A}/{f}'), f
    shutil.copy(f'{S}/out/{i}.jpg',f'{A}/{f}'); im=Image.open(f'{A}/{f}'); im.thumbnail((256,256),Image.LANCZOS); im.save(f'{A}/thumbs/{i[4:]}.webp',quality=80,method=5)
    log[i]={'file':f,'art':'c','src':'lot1-musique','t':int(time.time())}
json.dump(log,open('scripts/data/pop-harvest.json','w',encoding='utf8'),ensure_ascii=False,indent=0,sort_keys=True)
