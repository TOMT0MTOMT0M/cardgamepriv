import openpyxl, collections, shutil, os
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
exec(open('cards2.py',encoding='utf8').read().split("for a in 'beyblade")[0])
C = {
'aladdin': '6 Aladdin;5 Jafar;3 Le Sultan;3 Le Tapis volant;1 Rajah',
'le-roi-lion': '6 Scar',
'la-reine-des-neiges': '6 Olaf;6 Anna',
'shrek': "6 L'Âne;5 Le Chat Potté;2 Dragonne",
'le-seigneur-des-anneaux': '5 Merry;5 Pippin',
'peter-pan': '5 Capitaine Crochet;5 La Fée Clochette',
'la-belle-et-la-bete': '4 Gaston;2 Madame Samovar;2 Zip',
'kung-fu-panda': '4 Maître Shifu;2 Grue;2 Mante;3 Maître Oogway',
'la-haine': '4 Saïd',
'dirty-dancing': '5 Johnny Castle',
'les-3-freres': '4 Bernard Latour;4 Pascal Latour',
'blanche-neige': '4 La Méchante Reine;3 Grincheux;3 Simplet;2 Prof;2 Atchoum;2 Dormeur;2 Joyeux;2 Timide;2 Le Prince',
'coco': '4 Héctor;3 Ernesto de la Cruz;2 Dante',
'vice-versa': '4 Tristesse;4 Colère;3 Peur;3 Dégoût;3 Bing Bong;3 Anxiété',
'encanto': '4 Bruno Madrigal;3 Isabela Madrigal;3 Luisa Madrigal;2 Abuela Alma',
'pocahontas': '4 John Smith;2 Meeko',
'le-monde-de-nemo': '5 Marin',
'le-monde-magique-de-disney': '5 Pluto;5 Picsou',
'tom-et-jerry': '6 Tom',
'bob-le-bricoleur': '5 Bob le bricoleur',
'samurai-jack': '5 Samouraï Jack',
'tortues-ninja': '5 Raphael;4 Shredder',
'zig-et-sharko': '5 Sharko',
'masha-et-michka': '5 Michka',
'code-lyoko': '5 Yumi Ishiyama;3 X.A.N.A.',
'totally-spies': '4 Sam;4 Alex;2 Jerry (Totally Spies)',
'scooby-doo': '4 Fred Jones',
'teen-titans': '4 Raven (Teen Titans);4 Robin (Teen Titans);3 Cyborg;3 Changelin',
'les-teletubbies': '5 Po (Télétubbies);4 Laa-Laa;4 Dipsy',
'grizzy-et-les-lemmings': '4 Les Lemmings',
'elfen-lied': '6 Lucy (Elfen Lied);4 Nana (Elfen Lied);3 Yuka (Elfen Lied)',
'evangelion': '4 Mari Makinami',
'pokemon-anime': '4 Pierre (Pokémon);4 Jessie (Team Rocket);4 James (Team Rocket);4 Miaouss (Team Rocket)',
'beyblade': '4 Tyson Granger;4 Kai Hiwatari',
'hannibal': '6 Hannibal Lecter (série)',
}
rows=[]; skip=[]
for a,s in C.items():
    assert a in A, a
    have={f(r[5]) for r in R if r[2]==a}
    for item in s.split(';'):
        e,n=item.split(' ',1)
        if f(n.split(' (')[0]) in have: skip.append((n,a)); continue
        other=sorted({f"{r[5]} ({r[3]})" for r in R if r[0]=='pop' and f(r[5])==f(n) and r[2]!=a})
        rows.append([int(e),n,T[a][1],len([1 for r in R if r[2]==a]),('même nom ailleurs : '+', '.join(other[:2])) if other else None])
rows.sort(key=lambda r:(-r[0],r[2],r[1]))
wb=openpyxl.Workbook(); ws=wb.active; ws.title='Lot 3 Héros'
ws.append(['Étoiles','Carte','Album','Cartes déjà dans l’album','Remarque'])
for r in rows: ws.append(r)
n=ws.max_row
for c in ws[1]: c.font=Font(bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor='333333'); c.alignment=Alignment(horizontal='center')
for col,w in zip('ABCDE',[10,30,34,26,56]): ws.column_dimensions[col].width=w
for row in ws.iter_rows(min_row=2,max_col=1):
    row[0].fill=PatternFill('solid',fgColor='FFF9DB'); row[0].alignment=Alignment(horizontal='center'); row[0].font=Font(bold=True)
dv=DataValidation(type='list',formula1='"6,5,4,3,2,1,X"',allow_blank=True); dv.error='6 à 1, ou X pour ne pas faire la carte'; ws.add_data_validation(dv); dv.add(f'A2:A{n+60}')
for k,v in {1:'D9D9D9',2:'C6E0B4',3:'BDD7EE',4:'D9C3F0',5:'FFE699',6:'F8B4B4'}.items():
    ws.conditional_formatting.add(f'A2:A{n+60}',CellIsRule(operator='equal',formula=[str(k)],fill=PatternFill('solid',bgColor=v)))
ws.freeze_panes='C2'; ws.auto_filter.ref=f'A1:E{n}'
h=wb.create_sheet('Mode d’emploi')
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte.','Tu peux trier, filtrer, ajouter une ligne en bas (Étoiles, Carte, Album).','Enregistre sous le même nom (ou en v2), ferme Excel, puis dis à Claude « lot 3 corrigé ».']: h.append([t])
h.column_dimensions['A'].width=110
k=wb.create_sheet('Compteur'); k.append(['Étoiles','Cartes'])
for x in (6,5,4,3,2,1): k.append([x,f"=COUNTIF('Lot 3 Héros'!A2:A500,{x})"])
k.append(['X',"=COUNTIF('Lot 3 Héros'!A2:A500,\"X\")"])
out='C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-3-heros.xlsx'; dl=os.path.expanduser('~/Downloads/oublie heros.xlsx')
assert not os.path.exists(out) and not os.path.exists(dl)
wb.save(out); shutil.copy(out,dl)
print(len(rows),dict(sorted(collections.Counter(r[0] for r in rows).items())),len({r[2] for r in rows}),'albums')
print('deja',skip)
print([(r[1],r[4]) for r in rows if r[4]])
