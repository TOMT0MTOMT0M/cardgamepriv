/**
 * (14/12, Hugo) TOUTE image posée part au prochain patch, « validée » ou non : plus aucun bouton à ne pas oublier. Et
 * `--fait` ne ferme que les lignes dont la carte a vraiment été ré-illustrée depuis (journal reillustrees.json) ; une
 * image appliquée à la main (Pokémon, LoL, Valorant, CS) : `--fait v3.X.Y --aussi id1,id2`.
 *
 * IMAGES VALIDÉES DEPUIS L'ADMIN (30/11) — onglet « 6★ tirés » de la page admin : Tom ou Hugo proposent une nouvelle
 * image pour une carte (lien ou photo), la regardent en aperçu et la valident. Rien ne change chez les joueurs avant
 * un patch ; ce script fait le lien avec le circuit habituel (scripts/reillustrer.py).
 *
 *   node scripts/images-validees.mjs --lister         liste JSON (lanceur Claude, page Admin)
 *   node scripts/images-validees.mjs                  télécharge dans donnees/suivi/a-reillustrer-admin/ (+ manifest.json)
 *   node scripts/images-validees.mjs --fait v2.1.60   après la mise en ligne : lignes « corrigées », photos retirées
 *
 * Lit la base du déploiement de .env.local (celle des joueurs), comme les autres lanceurs ; `npx convex run` sur des
 * fonctions internes : il faut être membre de l'équipe Convex (npx convex login). Ensuite, dans la session PATCH :
 *   python scripts/reillustrer.py donnees/suivi/a-reillustrer-admin   (nouveau nom de fichier, cache des cartes monté)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join('donnees', 'suivi', 'a-reillustrer-admin');
const IDS = join(DIR, 'lignes-admin.json');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function convex(fn, args = {}) {
  // (05/12) Windows : `shell: true` retirait les guillemets du JSON (« Failed to parse arguments as JSON ») → la CLI
  // Convex est lancée par node directement, sans shell
  const bin = join('node_modules', 'convex', 'bin', 'main.js');
  const out = existsSync(bin)
    ? execFileSync(process.execPath, [bin, 'run', fn, JSON.stringify(args)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })
    : execFileSync(npx, ['convex', 'run', fn, JSON.stringify(args)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  const i = out.search(/[[{"]/);
  return i < 0 ? null : JSON.parse(out.slice(i));
}

/** lignes ouvertes qui ont une image (lecture seule, sans fonction à déployer ; avant : `adminDash:imagesToApply`, validées seulement) */
const REQUETE = `const rows = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).take(500);
const out = [];
for (const f of rows) {
  const url = f.imageStorageId ? await ctx.storage.getUrl(f.imageStorageId) : f.imageUrl;
  if (url) out.push({ id: f._id, cardId: f.cardId, url, source: f.imageUrl, by: f.byName, at: f.updatedAt, validatedAt: f.validatedAt ?? 0 });
}
return out;`;
function enAttente() {
  const bin = join('node_modules', 'convex', 'bin', 'main.js');
  const out = execFileSync(process.execPath, [bin, 'run', '--inline-query', REQUETE], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out.slice(out.indexOf('[')));
}

const arg = process.argv[2];
if (arg === '--lister') {
  console.log(JSON.stringify(enAttente()));
} else if (arg === '--fait') {
  if (!existsSync(IDS)) throw new Error(`${IDS} introuvable : lance d'abord le script sans option.`);
  const lignes = JSON.parse(readFileSync(IDS, 'utf8'));
  const j = process.argv.indexOf('--aussi');
  const aussi = new Set(j > 0 ? (process.argv[j + 1] ?? '').split(',') : []);
  // le journal est écrit dans le dossier où reillustrer.py a tourné (.wt-master pendant un patch, puis la racine)
  const journaux = ['.', '.wt-master'].map((d) => join(d, 'donnees', 'suivi', 'reillustrees.json')).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const faite = (l) => aussi.has(l.cardId) || journaux.some((x) => (x[l.cardId]?.t ?? 0) * 1000 > (l.at ?? 0));
  for (const l of lignes.filter((x) => !faite(x))) console.log(`! ${l.cardId} : image PAS appliquée, la ligne reste en attente`);
  const ids = lignes.filter(faite).map((l) => l.id);
  console.log(convex('adminDash:markApplied', { ids, ...(process.argv[3] ? { patch: process.argv[3] } : {}) }));
} else {
  const list = enAttente();
  if (!list.length) {
    console.log('Aucune image en attente.');
    process.exit(0);
  }
  mkdirSync(DIR, { recursive: true });
  const manifest = {};
  const lignes = [];
  for (const im of list) {
    const r = await fetch(im.url);
    if (!r.ok) {
      console.log(`! ${im.cardId} : image injoignable (${r.status}), ignorée`);
      continue;
    }
    const type = (r.headers.get('content-type') ?? '').split(';')[0];
    const ext = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/avif': '.avif', 'image/gif': '.gif' }[type] ?? '.jpg';
    const file = `${im.cardId}${ext}`;
    writeFileSync(join(DIR, file), Buffer.from(await r.arrayBuffer()));
    manifest[file] = im.cardId;
    lignes.push({ id: im.id, cardId: im.cardId, file, by: im.by, at: im.at, source: im.source });
    console.log(`✓ ${im.cardId} → ${file} · ${im.by}`);
  }
  writeFileSync(join(DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  writeFileSync(IDS, JSON.stringify(lignes, null, 2));
  console.log(`\n${lignes.length} image(s) dans ${DIR}.`);
  console.log(`Suite (session PATCH) : python scripts/reillustrer.py ${DIR.replace(/\\/g, '/')} puis le patch ;`);
  console.log(`après la mise en ligne : node scripts/images-validees.mjs --fait v2.X.Y`);
}
