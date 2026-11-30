/**
 * (30/11) ESSAI À BLANC du réparateur d'images (convex/imageAgentRun.ts) : les outils de l'agent sur le vrai web
 * (Wikimedia Commons, pages Wikipédia / Fandom / Liquipedia, téléchargement, aperçu) et le recadrage final — AUCUN appel
 * à Claude, rien d'envoyé dans R2 ni dans Convex.
 *   npx esbuild scripts/images-auto-essai.mts --bundle --platform=node --format=esm --packages=external --outfile=.cache/images-auto-essai.mjs
 *   node .cache/images-auto-essai.mjs [dossier de sortie]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Toolbox, finalImageForTest } from '../convex/imageAgentRun';
import { parseDecision } from '../convex/imageAgentLib';

const out = process.argv[2] ?? '.cache/images-auto-essai';
mkdirSync(out, { recursive: true });
const tb = new Toolbox();
const show = (title: string, s: string) => console.log(`\n── ${title}\n${s.split('\n').slice(0, 8).join('\n')}`);

show('search_commons « Kylian Mbappé »', await tb.searchCommons('Kylian Mbappé'));
show('page_images Wikipédia (fr) : Lac Tanganyika', await tb.pageImages('https://fr.wikipedia.org/wiki/Lac_Tanganyika'));
show('page_images Wikipédia (en) : Vincent Vega', await tb.pageImages('https://en.wikipedia.org/wiki/Vincent_Vega'));
show('page_images Fandom, titre approximatif', await tb.pageImages('https://breakingbad.fandom.com/wiki/Don_Eladio_Vuente'));
const fandom = await tb.pageImages('https://breakingbad.fandom.com/wiki/Eladio_Vuente');
show('page_images Fandom : Eladio Vuente', fandom);
const fid = /^(c\d+)/.exec(fandom)?.[1];
if (fid) show('view_images Fandom', (await tb.viewImages([fid])).map((b) => (b.type === 'text' ? b.text : '[image]')).join('\n'));
show('page_images Liquipedia : Viper', await tb.pageImages('https://liquipedia.net/leagueoflegends/Viper'));
show('page_images page quelconque', await tb.pageImages('https://www.imdb.com/title/tt0110912/'));
show('adresse refusée', (await tb.run('page_images', { url: 'http://169.254.169.254/latest/meta-data' })).content as string);

const first = [...tb.cands.values()].slice(0, 3).map((c) => c.id);
const seen = await tb.viewImages(first);
show('view_images', seen.map((b) => (b.type === 'text' ? b.text : `[image ${Math.round(((b.source as { data: string }).data.length * 3) / 4 / 1024)} Ko]`)).join('\n'));

for (const c of tb.cands.values()) {
  if (!c.img) continue;
  for (const crop of ['portrait', 'whole'] as const) {
    const d = parseDecision({ verdict: 'replace', candidate: c.id, crop, focus_x: 0.5, focus_y: 0.3, zoom: 1, confidence: 1 })!;
    const r = await finalImageForTest(c.img, d);
    if (typeof r === 'string') {
      console.log(`${c.id} ${crop} : ${r}`);
      continue;
    }
    writeFileSync(path.join(out, `${c.id}-${crop}.${r.ext}`), r.main);
    writeFileSync(path.join(out, `${c.id}-${crop}-mini.webp`), r.thumb);
    console.log(`${c.id} ${crop} : ${r.w}×${r.h} (${Math.round(r.main.length / 1024)} Ko, miniature ${Math.round(r.thumb.length / 1024)} Ko, art ${r.art})`);
  }
}
console.log(`\nImages dans ${out}`);
