/**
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

const arg = process.argv[2];
if (arg === '--lister') {
  console.log(JSON.stringify(convex('adminDash:imagesToApply')));
} else if (arg === '--fait') {
  if (!existsSync(IDS)) throw new Error(`${IDS} introuvable : lance d'abord le script sans option.`);
  const ids = JSON.parse(readFileSync(IDS, 'utf8')).map((l) => l.id);
  console.log(convex('adminDash:markApplied', { ids, ...(process.argv[3] ? { patch: process.argv[3] } : {}) }));
} else {
  const list = convex('adminDash:imagesToApply') ?? [];
  if (!list.length) {
    console.log('Aucune image validée en attente.');
    process.exit(0);
  }
  mkdirSync(DIR, { recursive: true });
  const manifest = {};
  const lignes = [];
  for (const im of list) {
    const r = await fetch(im.url);
    if (!r.ok) {
      console.log(`! ${im.name} (${im.cardId}) : image injoignable (${r.status}), ignorée`);
      continue;
    }
    const type = (r.headers.get('content-type') ?? '').split(';')[0];
    const ext = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/avif': '.avif', 'image/gif': '.gif' }[type] ?? '.jpg';
    const file = `${im.cardId}${ext}`;
    writeFileSync(join(DIR, file), Buffer.from(await r.arrayBuffer()));
    manifest[file] = im.cardId;
    lignes.push({ id: im.id, cardId: im.cardId, name: im.name, file, validatedBy: im.validatedBy, source: im.source });
    console.log(`✓ ${im.name} (${im.cardId}) → ${file}${im.validatedBy ? ` · validée par ${im.validatedBy}` : ''}`);
  }
  writeFileSync(join(DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  writeFileSync(IDS, JSON.stringify(lignes, null, 2));
  console.log(`\n${lignes.length} image(s) dans ${DIR}.`);
  console.log(`Suite (session PATCH) : python scripts/reillustrer.py ${DIR.replace(/\\/g, '/')} puis le patch ;`);
  console.log(`après la mise en ligne : node scripts/images-validees.mjs --fait v2.X.Y`);
}
