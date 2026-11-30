import json,collections
A={c['id']:c for c in json.load(open('.cache/v49.json',encoding='utf8'))['cards']}; J=json.load(open('.cache/apres.json',encoding='utf8')); B={c['id']:c for c in J['cards']}
print(len(A),len(B),'perdues',set(A)-set(B),'ajout',len(set(B)-set(A)))
for f in('name','rarity','file','art','sub','num','label'): d=[k for k in A if A[k][f]!=B[k][f]]; print(f,len(d),[(k,A[k][f],B[k][f]) for k in d[:3]])
n=collections.Counter((B[k]['sub'],B[k]['rarity']) for k in set(B)-set(A)); print(n); x=B['pop-gims']; print(x)
print([ (s['id'],s['size']) for s in J['subs'] if s['id'] in('acteurs','musique-fr')])
