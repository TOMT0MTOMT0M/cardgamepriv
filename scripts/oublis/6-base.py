import openpyxl,json,sys
S=sys.argv[1]; ids=json.load(open(S+'/newids.json',encoding='utf8'))
src={r[1]:(int(r[0]),r[2]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-1-musique-notes-hugo.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1]}
f='donnees/base/Etoiles-8.xlsx'; wb=openpyxl.load_workbook(f); ws=wb['Cartes']
for i,n in ids: ws.append([n,src[n][0],'pop','musique-fr' if src[n][1]=='Musique FR' else 'musique-monde',i])
wb.save(f)
