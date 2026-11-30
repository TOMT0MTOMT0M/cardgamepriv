import { THEMES, subthemeViews, catalogEntry } from 'C:/Users/soeti/Desktop/cardgamepriv/.wt-master/src/core/sets/themes';
import fs from 'fs';
const S=process.argv[2];
let o='',sum='';
for(const t of THEMES){ sum+=`# ${t.id} ${t.cards.length} / ${t.subthemes.length}\n`;
 for(const s of t.subthemes as any[]){ sum+=`${t.id}\t${s.group??''}\t${s.id}\t${s.label}\t${s.cards.length}\t${s.cards.filter((c:any)=>c.rarity==='mythic').length}\n`;
  for(const c of s.cards) o+=[t.id,s.group??'',s.id,s.label,c.id,c.name,c.rarity,(c as any).type??(c as any).kind??''].join('\t')+'\n'; } }
fs.writeFileSync(S+'/all.tsv',o);fs.writeFileSync(S+'/subs.tsv',sum);
