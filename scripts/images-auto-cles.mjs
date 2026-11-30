/**
 * (30/11) Pose les clés du RÉPARATEUR D'IMAGES AUTOMATIQUE (convex/imageAgentRun.ts) dans les variables du déploiement
 * Convex, depuis .env.local — sans jamais les afficher. À lancer une fois par déploiement, par Tom ou Hugo :
 *   node scripts/images-auto-cles.mjs            → staging (lien V3 : CONVEX_DEPLOYMENT de .env.v2.local)
 *   node scripts/images-auto-cles.mjs prod       → la prod (CONVEX_DEPLOYMENT de .env.local)
 * Clés lues dans .env.local : AGENT_CLAUDE_KEY (clé API Claude de Tom), R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
 * R2_SECRET_ACCESS_KEY (mêmes que scripts/r2-sync.mjs), R2_BUCKET / R2_ENDPOINT si présents.
 * Pose aussi IMGFIX_MP_SAUF=Hugo (les MP du réparateur vont à Tom seul) et, sur le staging, IMGFIX_PREFIX=[staging].
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const prod = process.argv.includes('prod');
const read = (f) =>
  existsSync(f)
    ? Object.fromEntries(
        readFileSync(f, 'utf8')
          .split(/\r?\n/)
          .map((l) => /^\s*([A-Z0-9_]+)\s*=\s*"?([^"#\r\n]*?)"?\s*(#.*)?$/.exec(l))
          .filter(Boolean)
          .map((m) => [m[1], m[2].trim()]),
      )
    : {};
const keys = read('.env.local');
const target = read(prod ? '.env.local' : '.env.v2.local');
const dep = (target.CONVEX_DEPLOYMENT ?? '').split(/\s/)[0].replace(/^[a-z]+:/, '');
if (!dep) {
  console.error(`CONVEX_DEPLOYMENT introuvable dans ${prod ? '.env.local' : '.env.v2.local'} (lancer depuis le dossier du projet).`);
  process.exit(1);
}
console.log(`Déploiement : ${dep} (${prod ? 'PROD' : 'staging'})`);

const want = {
  AGENT_CLAUDE_KEY: keys.AGENT_CLAUDE_KEY,
  R2_ACCOUNT_ID: keys.R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID: keys.R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY: keys.R2_SECRET_ACCESS_KEY,
  R2_BUCKET: keys.R2_BUCKET,
  R2_ENDPOINT: keys.R2_ENDPOINT,
  IMGFIX_MP_SAUF: 'Hugo',
  ...(prod ? {} : { IMGFIX_PREFIX: '[staging]' }),
};
let missing = 0;
for (const [name, value] of Object.entries(want)) {
  if (!value) {
    if (!['R2_BUCKET', 'R2_ENDPOINT'].includes(name)) {
      console.log(`  ${name} : ABSENTE de .env.local`);
      missing++;
    }
    continue;
  }
  if (!/^[\w.:\/\[\]-]+$/.test(value)) {
    console.log(`  ${name} : valeur avec des caractères inattendus, pas posée (à poser à la main dans le tableau de bord Convex)`);
    missing++;
    continue;
  }
  const r = spawnSync('npx', ['convex', 'env', 'set', '--deployment', dep, name, value], { shell: true, encoding: 'utf8' });
  console.log(`  ${name} : ${r.status === 0 ? 'posée' : `ÉCHEC (${(r.stderr || r.stdout || '').split('\n').find((l) => l.trim()) ?? 'erreur'})`}`);
  if (r.status !== 0) missing++;
}
console.log(missing ? `\n${missing} clé(s) manquante(s) : le réparateur restera en pause (MP à Tom) tant qu'elles ne sont pas posées.` : '\nTout est posé : le réparateur tourne dès le prochain signalement.');
