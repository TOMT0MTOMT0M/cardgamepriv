// Lanceur Claude pleine page (26/11/2026). Petit serveur local (127.0.0.1 seulement) : il lit git, EN-COURS.md,
// les tags, les sessions Claude et la présence de l'équipe, et ouvre les terminaux. La page : index.html.
// Lancé par LANCEUR-CLAUDE.cmd (via outils/lanceur-claude.vbs). S'arrête tout seul quand la fenêtre est fermée.
import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN_LIGNE_MS, etatLanceur, lirePresence, moi, nomAuteur, racine, sessionsLocales, titreSession } from './presence.mjs';
import { creerACreer } from './acreer.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const aCreer = creerACreer(racine, moi); // (14/12, Hugo) Admin › 🆕 À créer
const master = join(racine, '.wt-master');
const tmp = join(racine, '.claude-tmp');
const fichierEnCours = join(racine, 'docs', 'chantiers', 'EN-COURS.md');
const fichierNote = join(tmp, 'lanceur-note.json');
const journal = join(racine, 'logs', 'lanceur-claude.log');
const PORT = 4517;
const SANS_FENETRE = process.argv.includes('--sans-fenetre'); // pour les essais

function noter(texte) {
  try { mkdirSync(dirname(journal), { recursive: true }); appendFileSync(journal, `${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19)} ${texte}\r\n`); } catch {}
}
function lireJson(chemin) {
  try { return JSON.parse(readFileSync(chemin, 'utf8')); } catch { return null; }
}
function git(dossier, args, timeout = 20000) {
  return new Promise((ok) => {
    execFile('git', args, {
      cwd: dossier, encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 8 << 20,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
    }, (err, sortie) => ok(err ? null : sortie.trim()));
  });
}

// ---------- dépôt ----------
async function etatDossier(dossier, nom) {
  if (!existsSync(dossier)) return null;
  const branche = await git(dossier, ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (!branche) return null;
  let amont = await git(dossier, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);
  if (!amont) amont = branche === 'master' || branche.startsWith('patch-') ? 'origin/master' : `origin/${branche}`;
  const compte = await git(dossier, ['rev-list', '--left-right', '--count', `HEAD...${amont}`]);
  const [avance, retard] = compte ? compte.split(/\s+/).map(Number) : [null, null];
  // sans les fichiers dont seules les fins de ligne diffèrent (.gitattributes : les .cmd paraissent modifiés)
  const modifs = await git(dossier, ['diff', '--ignore-cr-at-eol', '--numstat', 'HEAD']);
  return { nom, branche, amont, avance, retard, modifs: modifs ? modifs.split('\n').length : 0 };
}

let dernierFetch = 0;
async function recuperer() {
  const ok = await git(racine, ['fetch', '--quiet', '--no-write-fetch-head', 'origin'], 40000);
  if (ok !== null) dernierFetch = Date.now();
  return ok !== null;
}

// ---------- EN-COURS.md ----------
let enCours = { mtime: 0, donnees: null };
function lireEnCours() {
  let st;
  try { st = statSync(fichierEnCours); } catch { return { maj: null, chantiers: [], sections: [], pieges: [] }; }
  if (enCours.mtime === st.mtimeMs) return enCours.donnees;
  const lignes = readFileSync(fichierEnCours, 'utf8').split(/\r?\n/);
  const donnees = { maj: null, chantiers: [], sections: [], pieges: [], modifie: st.mtimeMs };
  let partie = '';
  let section = null;
  let dernier = null;
  for (const l of lignes) {
    const maj = l.match(/^_Mis à jour : (\S+)/);
    if (maj) { donnees.maj = maj[1]; continue; }
    if (l.startsWith('## ')) { partie = l.slice(3).trim(); section = null; dernier = null; continue; }
    if (/^Chantiers/i.test(partie)) {
      if (!l.startsWith('|') || /^\|\s*-/.test(l) || /^\|\s*Qui\s*\|/.test(l)) continue;
      const c = l.split('|').slice(1, -1).map((x) => x.trim());
      if (c.length >= 4) donnees.chantiers.push({ qui: c[0], dossier: c[1], chantier: c[2], etat: c.slice(3).join(' | ') });
    } else if (/^Reste/i.test(partie)) {
      if (l.startsWith('### ')) { section = { titre: l.slice(4).trim(), items: [] }; donnees.sections.push(section); dernier = null; continue; }
      if (!l.trim()) continue;
      if (!section) { section = { titre: 'Divers', items: [] }; donnees.sections.push(section); }
      const coche = l.match(/^- \[( |x|X)\] (.*)$/);
      if (coche) { dernier = { type: 'tache', fait: coche[1] !== ' ', texte: coche[2], sous: [] }; section.items.push(dernier); continue; }
      const sous = l.match(/^\s+- (.*)$/);
      if (sous && dernier) { dernier.sous.push(sous[1]); continue; }
      const puce = l.match(/^- (.*)$/);
      if (puce) { section.items.push({ type: 'note', texte: puce[1] }); dernier = null; continue; }
      section.items.push({ type: 'titre', texte: l.trim() }); dernier = null;
    } else if (/^Pi[èe]ges/i.test(partie)) {
      const puce = l.match(/^- (.*)$/);
      if (puce) donnees.pieges.push(puce[1]);
    }
  }
  enCours = { mtime: st.mtimeMs, donnees };
  return donnees;
}

// ---------- patchs (tags v2.X.Y) ----------
const stats = new Map(); // "prev..tag" -> { fichiers, plus, moins, sujets }
let patchs = [];
function versionsCitees(texte) {
  const v = [];
  for (const m of texte.matchAll(/v(\d+)\.(\d+)\.(\d+)(?:-(\d+))?/g)) {
    const fin = m[4] ? Number(m[4]) : Number(m[3]);
    for (let n = Number(m[3]); n <= fin && n < Number(m[3]) + 20; n++) v.push(`v${m[1]}.${m[2]}.${n}`);
  }
  return v;
}
async function lirePatchs() {
  const brut = await git(racine, ['for-each-ref', '--sort=-creatordate', '--count=40',
    '--format=%(refname:short)%09%(creatordate:unix)%09%(taggername)%09%(*objectname)%09%(objectname)', 'refs/tags/v2.*']);
  if (brut === null) return;
  const tags = brut.split('\n').filter(Boolean).map((l) => {
    const [tag, date, tagueur, cible, objet] = l.split('\t');
    return { tag, date: Number(date) * 1000, tagueur, commit: cible || objet };
  });
  const table = new Map();
  for (const c of lireEnCours().chantiers) {
    const cites = versionsCitees(c.chantier);
    // une ligne qui couvre plusieurs versions ne donne pas le titre : chaque tag prend le sien (doc ou commit)
    for (const v of cites) if (!table.has(v)) table.set(v, { ...c, partage: cites.length > 1 });
  }
  const liste = [];
  for (let i = 0; i < tags.length; i++) {
    const t = tags[i];
    const prec = tags[i + 1]?.tag;
    const cle = `${prec}..${t.tag}`;
    if (prec && !stats.has(cle)) {
      const court = await git(racine, ['diff', '--shortstat', prec, t.tag]);
      const sujets = await git(racine, ['log', '--no-merges', '--format=%s', '-4', `${prec}..${t.tag}`]);
      stats.set(cle, {
        fichiers: Number(court?.match(/(\d+) file/)?.[1] || 0),
        plus: Number(court?.match(/(\d+) insertion/)?.[1] || 0),
        moins: Number(court?.match(/(\d+) deletion/)?.[1] || 0),
        sujets: sujets ? sujets.split('\n') : [],
      });
    }
    const s = stats.get(cle) || { fichiers: 0, plus: 0, moins: 0, sujets: [] };
    const ligne = table.get(t.tag);
    let titre = ligne && !ligne.partage ? ligne.chantier.replace(/^patchs?\s+v[\d.\- etv]+:\s*/i, '') : null;
    const doc = join(racine, 'docs', 'chantiers', `${t.tag}.md`);
    const aDoc = existsSync(doc);
    if (!titre && aDoc) {
      try { titre = readFileSync(doc, 'utf8').split(/\r?\n/)[0].replace(/^#\s*(Patchs?\s+)?v[\d.]+((\s+et\s+|\s*[,-]\s*)v?[\d.]+)*\s*[—:-]\s*/i, '').replace(/\s*—\s*EN LIGNE.*$/i, '').replace(/\s*\([^)]*\)\s*$/, ''); } catch {}
    }
    if (!titre && s.sujets[0]) titre = s.sujets[0].replace(/\s*\(patch v[\d.]+\)\s*$/i, '').replace(/^\w+(\([^)]*\))?:\s*/, '');
    if (!titre) titre = t.tag;
    liste.push({
      tag: t.tag, date: t.date, commit: t.commit.slice(0, 7),
      qui: ligne ? ligne.qui.replace(/\s*\+\s*Claude/i, '') : nomAuteur(t.tagueur),
      titre, doc: aDoc, fichiers: s.fichiers, plus: s.plus, moins: s.moins, sujets: s.sujets,
    });
  }
  patchs = liste;
}

// ---------- activité (commits) ----------
let commits = [];
async function lireCommits() {
  const brut = await git(racine, ['log', '-60', '--format=%h%x09%an%x09%ct%x09%s', 'origin/v2']);
  if (brut === null) return;
  const manquants = new Set(((await git(racine, ['rev-list', '--abbrev-commit', 'HEAD..origin/v2'])) || '').split('\n').map((x) => x.slice(0, 7)));
  commits = brut.split('\n').filter(Boolean).map((l) => {
    const [sha, an, ct, ...sujet] = l.split('\t');
    return { sha, qui: nomAuteur(an), date: Number(ct) * 1000, sujet: sujet.join('\t'), nouveau: manquants.has(sha.slice(0, 7)) };
  });
}

// ---------- sites en ligne (version.json) ----------
const SITES = [
  { id: 'prod', nom: 'Site des joueurs', url: 'https://cardgamepriv.pages.dev' },
  { id: 'v3', nom: 'Lien V3 (équipe)', url: 'https://v2.cardgamepriv.pages.dev' },
];
let sites = SITES.map((s) => ({ ...s, version: null, at: null, ok: null }));
async function lireSites() {
  sites = await Promise.all(SITES.map(async (s) => {
    try {
      const r = await fetch(`${s.url}/version.json`, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      const j = await r.json();
      return { ...s, version: String(j.id || ''), at: j.at || null, ok: true };
    } catch {
      const avant = sites.find((x) => x.id === s.id);
      return { ...s, version: avant?.version ?? null, at: avant?.at ?? null, ok: false };
    }
  }));
}

// ---------- journaux des lanceurs ----------
function lireJournaux() {
  const liste = [];
  for (const [dossier, ou] of [[join(racine, 'logs'), 'racine'], [join(master, 'logs'), '.wt-master']]) {
    let fichiers = [];
    try { fichiers = readdirSync(dossier).filter((f) => f.endsWith('.log') && f !== 'lanceur-claude.log'); } catch {}
    for (const f of fichiers) {
      try {
        const st = statSync(join(dossier, f));
        if (Date.now() - st.mtimeMs > 7 * 86400000) continue;
        liste.push({ nom: f.replace(/\.log$/, ''), ou, date: st.mtimeMs, chemin: join(dossier, f) });
      } catch {}
    }
  }
  liste.sort((a, b) => b.date - a.date);
  return liste.slice(0, 6).map(({ chemin, ...j }) => {
    let verdict = null;
    try {
      const fin = readFileSync(chemin, 'latin1').slice(-3000);
      if (/ECHEC|=== ERREUR/i.test(fin)) verdict = 'echec';
      else if (/===[^=\r\n]*\bOK\b[^=\r\n]*===/.test(fin)) verdict = 'ok';
    } catch {}
    return { ...j, verdict };
  });
}

// ---------- sessions récentes (à reprendre) ----------
function sessionsRecentes(ouvertes) {
  const liste = [];
  for (const [dossier, ou] of [[racine, 'racine'], [master, '.wt-master']]) {
    const dir = join(homedir(), '.claude', 'projects', dossier.replace(/[^A-Za-z0-9]/g, '-'));
    let fichiers = [];
    try { fichiers = readdirSync(dir).filter((f) => f.endsWith('.jsonl')); } catch {}
    for (const f of fichiers) {
      const id = f.slice(0, -6);
      if (ouvertes.has(id)) continue;
      try {
        const st = statSync(join(dir, f));
        if (Date.now() - st.mtimeMs < 7 * 86400000) liste.push({ id, dossier: ou, chemin: dossier, date: st.mtimeMs });
      } catch {}
    }
  }
  liste.sort((a, b) => b.date - a.date);
  const sortie = [];
  for (const s of liste) {
    const titre = titreSession(s.chemin, s.id);
    if (titre) sortie.push({ id: s.id, dossier: s.dossier, date: s.date, titre });
    if (sortie.length >= 8) break;
  }
  return sortie;
}

// ---------- présence ----------
let distants = [];
let presenceOk = null;
function rafraichirPresence() {
  const p = lirePresence(); // ≈ 0,6 s
  presenceOk = p !== null;
  if (p) distants = p;
}
function equipe(locales) {
  const note = lireJson(fichierNote)?.note || '';
  const gens = [{ qui: moi(), moi: true, enLigne: true, at: Date.now(), lanceur: true, note, sessions: locales.map(({ id, ...s }) => s) }];
  for (const e of distants) {
    if (e.qui === moi()) continue;
    gens.push({
      qui: e.qui, moi: false, at: e.at, lanceur: !!e.lanceur, note: String(e.note || '').slice(0, 200),
      enLigne: !e.hors && Date.now() - e.at < EN_LIGNE_MS,
      sessions: Array.isArray(e.sessions) ? e.sessions.slice(0, 12) : [],
    });
  }
  for (const nom of ['Tom', 'Hugo']) {
    if (!gens.some((g) => g.qui === nom)) gens.push({ qui: nom, moi: false, enLigne: false, at: null, lanceur: false, note: '', sessions: [], jamais: true });
  }
  return gens;
}

// ---------- rafraîchissements ----------
let dossiers = [];
async function rafraichirGit(avecFetch) {
  if (avecFetch) await recuperer();
  dossiers = (await Promise.all([etatDossier(racine, 'racine'), etatDossier(master, '.wt-master')])).filter(Boolean);
  await lirePatchs();
  await lireCommits();
}
let enCoursGit = false;
async function tourGit(avecFetch) {
  if (enCoursGit) return;
  enCoursGit = true;
  try { await rafraichirGit(avecFetch); } catch (e) { noter(`ERREUR git : ${e.message}`); }
  enCoursGit = false;
}

function versionPage() {
  try { return statSync(join(ici, 'index.html')).mtimeMs; } catch { return 0; }
}
function etatComplet() {
  const locales = sessionsLocales();
  const ec = lireEnCours();
  const prod = sites.find((s) => s.id === 'prod');
  const enLigne = prod?.version ? patchs.find((p) => prod.version.endsWith(p.commit)) : null;
  return {
    maintenant: Date.now(),
    page: versionPage(),
    moi: moi(),
    equipe: equipe(locales),
    presenceOk,
    dossiers,
    dernierFetch,
    aMaster: existsSync(master),
    patchs: patchs.map((p) => ({ ...p, enLigne: enLigne?.tag === p.tag })),
    commits,
    sites,
    journaux: lireJournaux(),
    recentes: sessionsRecentes(new Set(locales.map((s) => s.id))),
    enCours: ec,
  };
}

// ---------- actions ----------
function terminal(dossier, titre, ligne) {
  noter(`action ${titre} : ${ligne} dans ${dossier}`);
  const repli = () => spawn('cmd.exe', ['/c', 'start', titre, '/d', dossier, 'cmd.exe', '/k', ligne], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
  try {
    const p = spawn('wt.exe', ['-d', dossier, '--title', titre, 'cmd', '/k', ligne], { detached: true, stdio: 'ignore' });
    p.on('error', repli);
    p.unref();
  } catch { repli(); }
}
function ouvrir(cible) {
  spawn('cmd.exe', ['/c', 'start', '', cible], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
}
async function depotWeb() {
  const url = await git(racine, ['remote', 'get-url', 'origin']);
  return url ? url.replace(/^(https?:\/\/)[^@/]*@/, '$1').replace(/\.git$/, '') : null;
}
const LIENS = {
  joueurs: 'https://cardgamepriv.pages.dev/jeu/',
  v3: 'https://v2.cardgamepriv.pages.dev/jeu/',
  miroir: 'https://v2.cardgamepriv.pages.dev/miroir/',
  admin: 'https://cardgamepriv.pages.dev/admin/',
  adminV3: 'https://v2.cardgamepriv.pages.dev/admin/',
};

// ---------- (30/11) catégorie Admin ----------
// Tout l'admin est sorti du jeu : la page admin en ligne (même lien depuis un téléphone) + ici, les lanceurs admin
// rangés et la file des images validées (onglet « 6★ tirés » de l'admin) à passer au prochain patch.
const ADMIN_ONGLETS = new Set(['', 'drops', 'retours', 'cartes', 'joueurs', 'evenements', 'alertes', 'outils', 'journal']);
const LANCEURS_ADMIN = [
  ['Donner', /^donner-/],
  ['Joueurs', /^(controler-joueur|parrainage-manuel|verrouiller)$/],
  ['Exports', /^(exporter-sondage|bilan-v2|sauvegarder-v1)$/],
  ['Discord', /^annonce-discord$/],
  ['Une seule fois', /^(activer-|creer-staging|corriger-tag|extraire-cs2)/],
];
function lanceursAdmin() {
  let noms = [];
  try { noms = readdirSync(join(racine, 'lanceurs')).filter((f) => f.endsWith('.cmd')).map((f) => f.slice(0, -4)); } catch {}
  return LANCEURS_ADMIN.map(([groupe, re]) => ({
    groupe,
    lanceurs: noms.filter((n) => re.test(n) && !/^NE-PAS-LANCER/i.test(n)).map((nom) => {
      let txt = '';
      try { txt = readFileSync(join(racine, 'lanceurs', `${nom}.cmd`), 'latin1'); } catch {}
      const rem = txt.split(/\r?\n/).filter((l) => /^\s*rem\b/i.test(l)).map((l) => l.replace(/^\s*rem\s?/i, '').trim()).filter((l) => l && !/^=+$/.test(l));
      return { nom, info: (rem[0] || '').slice(0, 220) };
    }),
  })).filter((g) => g.lanceurs.length);
}
let images = { liste: null, erreur: null, at: 0, enCours: false };
function lireImages() {
  if (images.enCours) return;
  if (!existsSync(join(racine, 'scripts', 'images-validees.mjs'))) { images = { ...images, erreur: 'scripts/images-validees.mjs absent de ce dossier (git pull ?)', at: Date.now() }; return; }
  images.enCours = true;
  execFile(process.execPath, [join('scripts', 'images-validees.mjs'), '--lister'], { cwd: racine, encoding: 'utf8', timeout: 90000, windowsHide: true, maxBuffer: 8 << 20 }, (err, sortie, serr) => {
    let liste = null, erreur = null;
    try { liste = JSON.parse(String(sortie).trim().split(/\r?\n/).pop() || 'null'); } catch { erreur = (String(serr || err?.message || 'lecture impossible').match(/[^\r\n]*(login|connect|Error)[^\r\n]*/i)?.[0] || 'lecture impossible').slice(0, 200); }
    images = { liste, erreur: liste ? null : erreur || 'lecture impossible', at: Date.now(), enCours: false };
    noter(`admin : images validées ${liste ? liste.length : 'ERREUR ' + images.erreur}`);
  });
}
// (30/11, retour de Tom : « mets-moi tout sur le lanceur admin ») réparateur d'images en direct + 6★ tirés DANS le
// lanceur. Lus par la CLI Convex de l'équipe (`npx convex login` suffit, déploiement de .env.local à la racine = celui des
// joueurs) sur les fonctions internes de convex/lanceurAdmin.ts. Seulement quand la page Admin est ouverte et visible,
// en cache court : `direct` 3 s (1 à 2 documents), `bot` 60 s ou quand un passage finit, `drops` 3 min.
const convexBin = join(racine, 'node_modules', 'convex', 'bin', 'main.js');
function convexRun(fn, args = {}, timeout = 120000) {
  return new Promise((ok, ko) => {
    if (!existsSync(convexBin)) return ko(new Error('node_modules absent à la racine : npm install'));
    execFile(process.execPath, [convexBin, 'run', fn, JSON.stringify(args)], { cwd: racine, encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 32 << 20 }, (err, sortie, serr) => {
      if (err) {
        const txt = `${serr || ''}\n${err.message || ''}`;
        const m = txt.match(/Uncaught (?:Convex)?Error:\s*([^\r\n]+)/) || txt.match(/(not logged in|login|Could not find[^\r\n]*|No CONVEX_DEPLOYMENT[^\r\n]*)/i);
        return ko(new Error((m ? m[1] : txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || 'erreur Convex').slice(0, 300)));
      }
      try { ok(JSON.parse(sortie)); } catch { ok(String(sortie).trim()); }
    });
  });
}
const vues = {
  direct: { fn: 'lanceurAdmin:direct', ttl: 3000 },
  bot: { fn: 'lanceurAdmin:bot', ttl: 60000 },
  drops: { fn: 'lanceurAdmin:drops', ttl: 180000 },
  memoire: { fn: 'lanceurAdmin:memoire', ttl: 300000 },
  // (05/12, Hugo) Économie : pièces créées / détruites par jour, prix moyens du marché (fonction du patch v3.0.22)
  eco: { fn: 'lanceurAdmin:economie', ttl: 600000 },
  // (02/12, Hugo) images posées à la main sur une carte du réparateur : lignes ouvertes de cardFixes, par carte
  manuels: { fn: 'cardFixes', run: lireManuels, ttl: 60000 },
  // (14/12, Hugo) atelier des 6★ : défauts d'image, toutes les 6★ déjà sorties, designs validés par l'équipe
  atelier: { fn: 'atelier-6etoiles', run: lireAtelier, ttl: 10 * 60000 },
  sorties: { fn: 'cardMints', run: lireSorties, ttl: 60 * 60000 },
  designs: { fn: 'designOk', run: lireDesigns, ttl: 5 * 60000 },
};
for (const vue of Object.values(vues)) Object.assign(vue, { data: null, erreur: null, at: 0, enCours: null });

// (02/12) « Réparer à la main » depuis une fiche du réparateur : même chemin que les 6★ tirés (cardFixes → validée →
// prochain patch, reillustrer.py donne un nouveau fichier, qui passe devant le remplacement du bot). Lu par
// `convex data cardFixes` (CLI de l'équipe, table de quelques dizaines de lignes) : aucune fonction Convex à déployer.
// L'adresse d'aperçu d'une photo n'est connue qu'à l'envoi (`proposer`) : gardée ici, sinon le lien d'origine.
const fichierApercus = join(tmp, 'lanceur-apercus.json');
const apercusServeur = lireJson(fichierApercus) || {};
function retenirApercu(carte, url) {
  if (!url) return;
  apercusServeur[carte] = url;
  try { mkdirSync(tmp, { recursive: true }); writeFileSync(fichierApercus, JSON.stringify(apercusServeur)); } catch {}
}
// ---------- (14/12, Hugo) atelier des 6★ ----------
const CACHE_ATELIER = join(racine, '.cache', 'atelier-6etoiles.json');
const CACHE_SORTIES = join(racine, '.cache', 'atelier-sorties-5-6.json'); // (16/12) + les 5★
const SORTIES_MS = 12 * 3600000;
const lancer = (args, timeout) => new Promise((ok, ko) => {
  execFile(process.execPath, args, { cwd: racine, encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 32 << 20 }, (err, sortie, serr) =>
    (err ? ko(new Error((String(serr || err.message).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || 'erreur').slice(0, 300))) : ok(String(sortie))));
});
/** scripts/atelier-6etoiles.mts : défauts de chaque 6★ (≈ 30 s la première fois, quelques secondes ensuite) */
async function lireAtelier() {
  // première lecture : le dernier résultat gardé s'affiche pendant que le nouveau se calcule
  if (!vues.atelier.data) vues.atelier.data = lireJson(CACHE_ATELIER);
  await lancer([join(racine, 'node_modules', 'esbuild', 'bin', 'esbuild'), 'scripts/atelier-6etoiles.mts', '--bundle', '--platform=node', '--format=esm', '--packages=external', '--outfile=.cache/atelier-6etoiles.mjs', '--log-level=warning'], 60000);
  await lancer([join('.cache', 'atelier-6etoiles.mjs')], 300000);
  return lireJson(CACHE_ATELIER);
}
const requete = async (q) => { const s = await lancer([convexBin, 'run', '--inline-query', q], 90000); return JSON.parse(s.slice(s.search(/[[{]/))); };
/** toutes les 5★, 6★ et secrètes déjà sorties (compteur d'exemplaires) : ≈ 4 Mo lus, donc gardé 12 h ; plus récent = `drops` */
async function lireSorties() {
  const garde = lireJson(CACHE_SORTIES);
  if (garde && Date.now() - garde.at < SORTIES_MS) return garde;
  const cartes = {};
  let apres = '';
  for (let tour = 0; tour < 20; tour++) {
    const r = await requete(`const a = await ctx.db.query('cardMints').withIndex('by_card_rarity', (q) => q.gt('cardId', ${JSON.stringify(apres)})).take(15000);
return { fin: a.length < 15000 ? '' : a[a.length - 1].cardId, l: a.filter((x) => x.rarity === 'mythic' || x.rarity === 'secret' || x.rarity === 'legendary').map((x) => [x.cardId, x.lastMintNumber]) };`);
    for (const [id, n] of r.l) cartes[id] = n;
    if (!r.fin) break;
    apres = r.fin;
  }
  const out = { at: Date.now(), cartes };
  mkdirSync(join(racine, '.cache'), { recursive: true });
  writeFileSync(CACHE_SORTIES, JSON.stringify(out));
  return out;
}
async function lireDesigns() {
  return requete("return (await ctx.db.query('designOk').take(4000)).map((d) => [d.cardId, d.at, d.by])");
}
/** une carte à la fois vers Convex (30 « Design OK » d'affilée = 30 écritures à la suite, pas 30 processus) */
let fileDesigns = Promise.resolve();
function partagerDesign(cardId, ok) {
  const par = moi();
  fileDesigns = fileDesigns.then(() => convexRun('lanceurAdmin:designOk', { cardId, ok, by: par })).catch((e) => noter(`admin : designOk ${cardId} ERREUR ${e.message}`));
}
const ETOILES = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6, secret: 7 };
/** chemin public d'une image → adresse pour la page : fichier du PC si présent, sinon celui du site */
function adresseArt(p) {
  if (!p) return '';
  const court = p.replace(/^art\//, '');
  for (const [b, ART] of Object.entries(ARTS)) if (existsSync(join(ART, court))) return `${b}:${court}`;
  return `https://cardgamepriv.pages.dev/${p}`;
}
function atelier() {
  const a = vues.atelier.data;
  if (!a) return { cartes: null };
  if (a.vu !== a.at) { for (const c of a.cartes) { c.img = adresseArt(c.vig); c.pleine = adresseArt(c.art); } a.vu = a.at; }
  const journal = lireJson(JOURNAL_REILL) || {};
  const revues = lireJson(REVUES) || {};
  const equipe = new Map((vues.designs.data || []).map(([id, at, par]) => [id, { s: 'ok', t: at / 1000, par }]));
  const sorties = vues.sorties.data?.cartes || {};
  return {
    at: a.at,
    cartes: a.cartes.map((c) => {
      const refaite = journal[c.id]?.t || 0;
      const r = revues[c.id] || equipe.get(c.id);
      // un avis donné avant la dernière ré-illustration ne compte plus : la nouvelle image est à revoir
      const vaut = r && r.t >= refaite;
      return { id: c.id, name: c.name, family: c.family, stars: ETOILES[c.rarity] || 0, img: c.img, pleine: c.pleine, pb: c.pb, w: c.w, h: c.h, n: c.n, bot: c.bot, tirees: sorties[c.id] || 0, refaite: refaite * 1000, s: vaut ? r.s : '', par: vaut ? r.par : '', t: vaut ? r.t * 1000 : 0 };
    }),
  };
}
function lireManuels() {
  return new Promise((ok, ko) => {
    if (!existsSync(convexBin)) return ko(new Error('node_modules absent à la racine : npm install'));
    execFile(process.execPath, [convexBin, 'data', 'cardFixes', '--limit', '2000', '--format', 'jsonArray'], { cwd: racine, encoding: 'utf8', timeout: 90000, windowsHide: true, maxBuffer: 32 << 20 }, (err, sortie, serr) => {
      if (err) return ko(new Error((String(serr || err.message).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || 'erreur Convex').slice(0, 300)));
      let lignes;
      try { lignes = JSON.parse(String(sortie).slice(Math.max(0, String(sortie).indexOf('[')))); } catch { return ko(new Error('cardFixes illisible')); }
      const parCarte = {};
      for (const f of lignes) {
        if (f.status !== 'afaire' || (!f.imageStorageId && !f.imageUrl)) continue;
        if (parCarte[f.cardId] && parCarte[f.cardId].at >= f.updatedAt) continue;
        parCarte[f.cardId] = { id: f._id, image: apercusServeur[f.cardId] || f.imageUrl || '', validatedAt: f.validatedAt || 0, validatedBy: f.validatedBy || '', by: f.byName, at: f.updatedAt };
      }
      ok(parCarte);
    });
  });
}
function rafraichirVue(nom, force = false) {
  const vue = vues[nom];
  if (!vue) return Promise.resolve();
  if (vue.enCours) return vue.enCours;
  if (!force && Date.now() - vue.at < vue.ttl) return Promise.resolve();
  vue.enCours = (vue.run ? vue.run() : convexRun(vue.fn))
    .then((d) => { vue.data = d; vue.erreur = null; }, (e) => { vue.erreur = e.message; noter(`admin : ${vue.fn} ERREUR ${e.message}`); })
    .finally(() => { vue.at = Date.now(); vue.enCours = null; });
  return vue.enCours;
}
const etatVue = (nom) => ({ data: vues[nom].data, erreur: vues[nom].erreur, at: vues[nom].at, enCours: !!vues[nom].enCours });
function etatAdmin(voir = [], force = []) {
  if (!images.at || Date.now() - images.at > 5 * 60000) lireImages();
  for (const nom of voir) rafraichirVue(nom, force.includes(nom)); // sans attendre : la page relit 1 à 4 s plus tard
  return {
    lanceurs: lanceursAdmin(), images, cadrages, publication, moi: moi(), liens: { admin: LIENS.admin, adminV3: LIENS.adminV3 },
    direct: etatVue('direct'), bot: etatVue('bot'), drops: etatVue('drops'), memoire: etatVue('memoire'), manuels: etatVue('manuels'), eco: etatVue('eco'),
    ...Object.fromEntries(['atelier', 'sorties', 'designs'].map((n) => [n, { ...etatVue(n), data: null, pret: !!vues[n].data }])), // contenu : /api/atelier
  };
}
// ---------- (14/12, Hugo) 🚀 Mettre en ligne : les images posées à la main partent chez les joueurs sans patch ----------
// Cadrage choisi dans le tiroir (point du visage + zoom), gardé ici par ligne ; ne vaut que pour l'image sur laquelle il
// a été fait (`url`). Le découpage, l'envoi R2 et l'index : convex/imageAgentRun.ts `mettreEnLigne`.
const fichierCadrages = join(tmp, 'lanceur-cadrages.json');
const cadrages = lireJson(fichierCadrages) || {};
const ecrireCadrages = () => { try { mkdirSync(tmp, { recursive: true }); writeFileSync(fichierCadrages, JSON.stringify(cadrages)); } catch {} };
const CADRE = { fx: 0.5, fy: 0.4, zoom: 1 };
let publication = { enCours: false, fait: 0, total: 0, erreurs: [], at: 0 };
async function mettreEnLigne(liste) {
  publication = { enCours: true, fait: 0, total: liste.length, erreurs: [], at: Date.now() };
  noter(`admin : mise en ligne de ${liste.length} image(s)`);
  for (let i = 0; i < liste.length; i += 8) {
    const lot = liste.slice(i, i + 8);
    try {
      const r = await convexRun('imageAgentRun:mettreEnLigne', { images: lot.map((x) => { const c = cadrages[x.id]?.url === x.url ? cadrages[x.id] : CADRE; return { id: x.id, fx: c.fx, fy: c.fy, zoom: c.zoom }; }) }, 300000);
      for (const x of r) {
        if (!x.ok) { publication.erreurs.push({ cardId: x.cardId, msg: x.msg }); continue; }
        publication.fait++;
        delete cadrages[x.id];
        delete apercusServeur[x.cardId];
        noterRevue(x.cardId, 'ok'); // choisie et cadrée à la main : plus rien à juger
      }
    } catch (e) {
      const msg = /Could not find/i.test(e.message) ? 'le serveur du jeu n’a pas encore cette fonction (patch v3.0.29)' : e.message;
      for (const x of lot) publication.erreurs.push({ cardId: x.cardId, msg });
    }
  }
  ecrireCadrages();
  noter(`admin : mise en ligne finie, ${publication.fait} / ${publication.total}${publication.erreurs.length ? ` — ${publication.erreurs.map((x) => `${x.cardId} ${x.msg}`).join(' ; ')}` : ''}`);
  for (const n of ['manuels', 'drops', 'bot', 'atelier']) rafraichirVue(n, true);
  images.at = 0; lireImages();
  publication.enCours = false; publication.at = Date.now();
}
/** (16/12) carte de la liste À créer : pas encore connue du serveur des joueurs → son image reste sur ce PC */
const pasEnLigne = (id) => aCreer.etat().some((c) => c.id === id);
const ACTIONS_BOT = new Set(['annuler', 'reessayer', 'valider', 'relancer', 'publier', 'oublier', 'cestbon']);
const idConvex = (x) => (typeof x === 'string' && /^[a-z0-9]{10,40}$/.test(x) ? x : undefined);
/** photo choisie dans le lanceur → stockage Convex → proposition (même chemin que /admin/) */
async function envoyerPhoto(carte, type, octets) {
  const adresse = await convexRun('lanceurAdmin:uploadUrl');
  const r = await fetch(adresse, { method: 'POST', headers: { 'content-type': type }, body: octets });
  if (!r.ok) throw new Error(`stockage Convex : envoi refusé (${r.status})`);
  const { storageId } = await r.json();
  const out = await convexRun('lanceurAdmin:proposer', { cardId: carte, storageId, by: moi() });
  retenirApercu(carte, out.url);
  rafraichirVue('drops', true); rafraichirVue('manuels', true); images.at = 0; lireImages();
  return out;
}
const DOSSIERS = { racine, '.wt-master': master };
async function action(id, arg) {
  switch (id) {
    case 'patch': if (!existsSync(master)) return 'Pas de dossier .wt-master sur ce PC'; terminal(master, 'PATCH', 'claude'); return null;
    case 'v3': terminal(racine, 'V3', 'claude --model opus'); return null;
    case 'continuer': terminal(racine, 'V3 (reprise)', 'claude --continue'); return null;
    case 'reprendre': {
      const dossier = DOSSIERS[arg?.dossier];
      if (!dossier || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(arg?.id || '')) return 'Session inconnue';
      terminal(dossier, 'REPRISE', `claude --resume ${arg.id}`);
      return null;
    }
    case 'lien': {
      if (LIENS[arg]) { ouvrir(LIENS[arg]); return null; }
      if (arg === 'github') { const u = await depotWeb(); if (u) ouvrir(u); return u ? null : 'Adresse GitHub introuvable'; }
      if (arg === 'encours') { spawn('notepad.exe', [fichierEnCours], { detached: true, stdio: 'ignore' }).unref(); return null; }
      if (arg === 'guide') { spawn('notepad.exe', [join(racine, 'docs', 'GUIDE-CLAUDE.md')], { detached: true, stdio: 'ignore' }).unref(); return null; }
      if (arg === 'dossier') { ouvrir(racine); return null; }
      if (arg === 'journaux') { ouvrir(join(racine, 'logs')); return null; }
      if (typeof arg === 'string' && /^doc:v\d+\.\d+\.\d+$/.test(arg)) {
        const doc = join(racine, 'docs', 'chantiers', `${arg.slice(4)}.md`);
        if (existsSync(doc)) { spawn('notepad.exe', [doc], { detached: true, stdio: 'ignore' }).unref(); return null; }
      }
      return 'Lien inconnu';
    }
    case 'note': {
      const note = String(arg || '').replace(/[\r\n]+/g, ' ').slice(0, 140);
      mkdirSync(tmp, { recursive: true });
      writeFileSync(fichierNote, JSON.stringify({ note }));
      return null;
    }
    case 'rafraichir': await tourGit(true); rafraichirPresence(); await lireSites(); return null;
    // (30/11) catégorie Admin
    case 'admin': {
      const [site, onglet = ''] = String(arg || '').split('#');
      if (!['admin', 'adminV3'].includes(site) || !ADMIN_ONGLETS.has(onglet)) return 'Page admin inconnue';
      navigateur(`${LIENS[site]}${onglet ? '#' + onglet : ''}`); // fenêtre à part, même profil : la connexion reste
      return null;
    }
    case 'admin-images': images.at = 0; lireImages(); return null;
    // (30/11) gestes du réparateur d'images, comme la fiche du MP : publier, annuler, valider, relancer, oublier une leçon
    case 'bot': {
      const a = arg || {};
      if (!ACTIONS_BOT.has(a.action)) return 'Geste inconnu';
      const args = { action: a.action, text: String(a.text || '').slice(0, 600) };
      for (const k of ['fixId', 'jobId', 'lessonId']) if (idConvex(a[k])) args[k] = a[k];
      const r = await convexRun('lanceurAdmin:botAction', args);
      rafraichirVue('direct', true); rafraichirVue('bot', true);
      if (a.action === 'oublier') rafraichirVue('memoire', true);
      return r.ok ? { msg: r.msg } : r.msg;
    }
    // (30/11) 6★ tirés : nouvelle image par lien (le serveur Convex la télécharge), validation pour le prochain patch
    case 'image-lien': {
      const a = arg || {};
      if (typeof a.cardId !== 'string' || !a.cardId || !/^https?:\/\/\S+$/i.test(String(a.url || '').trim())) return 'Colle un lien d’image (http…)';
      // (16/12, Hugo) carte pas encore chez les joueurs (Sovereign Tower…) : image gardée sur ce PC (À créer), posée au patch
      if (pasEnLigne(a.cardId)) { const err = await aCreer.lien(a.cardId, a.url); return err || { msg: 'Image gardée sur ce PC (onglet À créer) : la carte n’existe pas encore chez les joueurs, elle part avec le patch.' }; }
      const r = await convexRun('lanceurAdmin:proposer', { cardId: a.cardId, url: String(a.url).trim().slice(0, 1000), by: moi() });
      retenirApercu(a.cardId, r.url);
      rafraichirVue('drops', true); rafraichirVue('manuels', true); images.at = 0; lireImages();
      return { msg: `${r.name} : image reçue, cadre-la puis « Mettre en ligne ».`, url: r.url };
    }
    case 'image-valider': {
      const a = arg || {};
      if (!idConvex(a.id)) return 'Ligne inconnue';
      const msg = await convexRun('lanceurAdmin:valider', { id: a.id, ok: a.ok !== false, by: moi() });
      rafraichirVue('drops', true); rafraichirVue('manuels', true); images.at = 0; lireImages();
      return { msg };
    }
    // (14/12, Hugo) cartes à créer : image par lien, valider, refuser, écarter, étoiles
    case 'acreer-lien': return aCreer.lien(arg?.id, arg?.url);
    case 'acreer': return aCreer.geste(arg);
    case 'cadrage': {
      const a = arg || {};
      const n = [a.fx, a.fy, a.zoom];
      if (!idConvex(a.id) || !n.every((x) => typeof x === 'number' && x >= 0 && x <= 3)) return 'Cadrage inconnu';
      cadrages[a.id] = { url: String(a.url || '').slice(0, 2000), fx: a.fx, fy: a.fy, zoom: a.zoom };
      ecrireCadrages();
      return null;
    }
    case 'mettre-en-ligne': {
      if (publication.enCours) return 'Une mise en ligne est déjà en cours';
      // relecture de la base : on publie ce qui attend maintenant, pas une liste vieille de 5 min
      const s = await lancer([join('scripts', 'images-validees.mjs'), '--lister'], 90000);
      const liste = JSON.parse(s.trim().split(/\r?\n/).pop());
      if (!liste.length) return 'Aucune image en attente';
      void mettreEnLigne(liste);
      return { msg: `${liste.length} image${liste.length > 1 ? 's' : ''} en route.` };
    }
    // (14/12, Hugo) image posée par erreur : la ligne est fermée, la carte garde son image
    case 'image-retirer': {
      const a = arg || {};
      if (!idConvex(a.id)) return 'Ligne inconnue';
      await convexRun('adminDash:markApplied', { ids: [a.id] });
      if (typeof a.cardId === 'string' && apercusServeur[a.cardId]) { delete apercusServeur[a.cardId]; try { writeFileSync(fichierApercus, JSON.stringify(apercusServeur)); } catch {} }
      rafraichirVue('drops', true); rafraichirVue('manuels', true); images.at = 0; lireImages();
      return { msg: 'Image retirée : rien ne part pour cette carte.' };
    }
    // (05/12, Hugo) 6★ tirés : design validé, la carte ne revient plus dans la liste (convex/lanceurAdmin.ts, v3.0.22)
    case 'design-ok': {
      const a = arg || {};
      if (typeof a.cardId !== 'string' || !/^[\w-]{2,120}$/.test(a.cardId)) return 'Carte inconnue';
      const msg = await convexRun('lanceurAdmin:designOk', { cardId: a.cardId, ok: a.ok !== false, by: moi() });
      rafraichirVue('drops', true);
      return { msg };
    }
    case 'admin-preparer':
      if (!existsSync(join(racine, 'scripts', 'images-validees.mjs'))) return 'scripts/images-validees.mjs absent (git pull ?)';
      terminal(racine, 'IMAGES VALIDEES', 'node scripts\\images-validees.mjs');
      return null;
    case 'admin-patch':
      if (!existsSync(master)) return 'Pas de dossier .wt-master sur ce PC';
      terminal(master, 'PATCH images', 'claude "/patch toutes les images posees dans l admin : node scripts/images-validees.mjs, recadrer les 6 etoiles en 768x1072, puis python scripts/reillustrer.py, puis le patch ; apres la mise en ligne : node scripts/images-validees.mjs --fait vX.Y.Z"');
      return null;
    case 'lanceur': {
      const nom = String(arg || '');
      const ok = lanceursAdmin().some((g) => g.lanceurs.some((l) => l.nom === nom));
      if (!ok || !existsSync(join(racine, 'lanceurs', `${nom}.cmd`))) return 'Lanceur inconnu';
      terminal(racine, nom, `lanceurs\\${nom}.cmd`); // fenêtre visible : la personne suit et répond aux questions du lanceur
      return null;
    }
    default: return 'Action inconnue';
  }
}

// ---------- serveur ----------
// (30/11) relais : le serveur relancé après une mise à jour reprend le port et le jeton de l'ancien (fenêtre gardée)
const RELAIS = /^(\d{2,5}):([0-9a-f]{36})$/.exec(process.env.LANCEUR_RELAIS || '');
const jeton = RELAIS ? RELAIS[2] : randomBytes(18).toString('hex');
const clients = new Set();
let port = RELAIS ? Number(RELAIS[1]) : PORT;

// (30/11) le lanceur se met à jour tout seul : un `git pull` (garde-fous au démarrage d'une session) qui change ce
// fichier ou presence.mjs relance le serveur sur le même port avec le même jeton. La page, elle, se recharge déjà
// quand index.html change. Avant : il fallait fermer et rouvrir le lanceur (« Action inconnue » sinon).
const fichiersServeur = [fileURLToPath(import.meta.url), join(ici, 'presence.mjs'), join(ici, 'acreer.mjs')];
const versionServeur = () => fichiersServeur.map((f) => { try { return statSync(f).mtimeMs; } catch { return 0; } }).join(':');
const versionDepart = versionServeur();
let relance = false;
function relancerSiMisAJour() {
  if (relance || SANS_FENETRE || versionServeur() === versionDepart) return;
  relance = true;
  noter('lanceur mis à jour sur le disque : redémarrage sur le même port');
  for (const c of clients) { try { c.end(); } catch {} }
  const suite = () => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      detached: true, stdio: 'ignore', windowsHide: true, cwd: process.cwd(), env: { ...process.env, LANCEUR_RELAIS: `${port}:${jeton}` },
    }).unref();
    process.exit(0);
  };
  serveur.close(suite);
  serveur.closeAllConnections?.();
  setTimeout(suite, 3000);
}

// ---------- (05/12, Hugo) Admin : avis sur les images (« Design OK » / « À refaire ») ----------
// (14/12) le même avis partout (6★ tirés, À revoir, À refaire, 6★ à régler) : gardé dans donnees/suivi/revues-images.json (id → { s, t, par }).
// Les miniatures sont lues dans public/art (le dossier du PC), servies par /api/img (jeton exigé comme le reste de /api/).
const JOURNAL_REILL = join(racine, 'donnees', 'suivi', 'reillustrees.json');
const REVUES = join(racine, 'donnees', 'suivi', 'revues-images.json');
// deux dossiers d'images : la racine (v2) et .wt-master (le patch en cours, où arrivent les ré-illustrations)
const ARTS = { r: join(racine, 'public', 'art'), m: join(master, 'public', 'art') };
function noterRevue(id, statut) {
  if (!/^[a-z0-9][a-z0-9_-]{1,100}$/i.test(id) || !['ok', 'refaire', ''].includes(statut)) return 'Carte ou statut inconnu';
  const revues = lireJson(REVUES) || {};
  if (statut) revues[id] = { s: statut, t: Math.floor(Date.now() / 1000), par: moi() };
  else delete revues[id];
  writeFileSync(REVUES, JSON.stringify(revues, null, 1));
  partagerDesign(id, statut === 'ok');
  return null;
}
const TYPES_IMG = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

function repondre(res, code, corps, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(typeof corps === 'string' ? corps : JSON.stringify(corps));
}
const serveur = createServer(async (req, res) => {
  try {
    if (req.headers.host !== `127.0.0.1:${port}`) return repondre(res, 403, { erreur: 'hôte refusé' });
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/ping') return repondre(res, 200, { lanceur: true, maj: true }); // maj : se relance seul quand il change
    if (url.pathname === '/' && req.method === 'GET') return repondre(res, 200, readFileSync(join(ici, 'index.html'), 'utf8'), 'text/html; charset=utf-8');
    if (!url.pathname.startsWith('/api/')) return repondre(res, 404, { erreur: 'inconnu' });
    if ((req.headers['x-jeton'] || url.searchParams.get('k')) !== jeton) return repondre(res, 403, { erreur: 'jeton refusé' });
    if (url.pathname === '/api/etat') return repondre(res, 200, etatComplet());
    if (url.pathname === '/api/admin') {
      const liste = (p) => (url.searchParams.get(p) || '').split(',').filter((n) => n in vues);
      return repondre(res, 200, etatAdmin(liste('voir'), liste('force')));
    }
    // (30/11) photo pour une 6★ tirée : octets bruts (12 Mo max), envoyés au stockage Convex puis proposés
    if (url.pathname === '/api/photo' && req.method === 'POST') {
      const carte = url.searchParams.get('carte') || '';
      const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{1,80}$/i.test(carte)) return repondre(res, 400, { erreur: 'Carte inconnue' });
      if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(type)) return repondre(res, 400, { erreur: 'Photo en png, jpg, webp, avif ou gif seulement' });
      const bouts = [];
      let taille = 0;
      for await (const bout of req) {
        taille += bout.length;
        if (taille > 12 << 20) return repondre(res, 413, { erreur: 'Image trop lourde (12 Mo max)' });
        bouts.push(bout);
      }
      if (pasEnLigne(carte)) { const err = aCreer.poserImage(carte, Buffer.concat(bouts)); return err ? repondre(res, 400, { erreur: err }) : repondre(res, 200, { ok: true, msg: 'Image gardée sur ce PC (onglet À créer) : la carte n’existe pas encore chez les joueurs, elle part avec le patch.' }); }
      try {
        const r = await envoyerPhoto(carte, type, Buffer.concat(bouts));
        return repondre(res, 200, { ok: true, msg: `${r.name} : photo reçue, cadre-la puis « Mettre en ligne ».`, url: r.url });
      } catch (e) {
        return repondre(res, 400, { erreur: e.message });
      }
    }
    if (url.pathname === '/api/acreer' && req.method === 'GET') return repondre(res, 200, aCreer.etat());
    if (url.pathname === '/api/acreer-img') {
      const im = aCreer.image(url.searchParams.get('f') || '');
      if (!im) return repondre(res, 404, { erreur: 'image absente' });
      res.writeHead(200, { 'content-type': im.type, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' });
      return res.end(im.octets);
    }
    if (url.pathname === '/api/acreer-photo' && req.method === 'POST') {
      const bouts = [];
      let taille = 0;
      for await (const bout of req) { taille += bout.length; if (taille > 12 << 20) return repondre(res, 413, { erreur: 'Image trop lourde (12 Mo max)' }); bouts.push(bout); }
      const err = aCreer.poserImage(url.searchParams.get('carte') || '', Buffer.concat(bouts));
      return err ? repondre(res, 400, { erreur: err }) : repondre(res, 200, { ok: true });
    }
    if (url.pathname === '/api/atelier') return repondre(res, 200, atelier());
    if (url.pathname === '/api/revoir' && req.method === 'POST') {
      let corps = '';
      for await (const bout of req) { corps += bout; if (corps.length > 2000) return repondre(res, 413, { erreur: 'trop long' }); }
      const { id, statut } = JSON.parse(corps || '{}');
      const r = noterRevue(String(id || ''), String(statut || ''));
      return r ? repondre(res, 400, { erreur: r }) : repondre(res, 200, { ok: true });
    }
    if (url.pathname === '/api/img') {
      const [b, p = ''] = (url.searchParams.get('p') || '').split(':');
      const ext = (p.split('.').pop() || '').toLowerCase();
      if (!/^[a-z0-9_-]+\/(thumbs\/)?[^/\\]+$/i.test(p) || p.includes('..') || !TYPES_IMG[ext]) return repondre(res, 400, { erreur: 'image refusée' });
      if (!ARTS[b]) return repondre(res, 400, { erreur: 'image refusée' });
      const chemin = join(ARTS[b], p);
      if (!existsSync(chemin)) return repondre(res, 404, { erreur: 'image absente' });
      res.writeHead(200, { 'content-type': TYPES_IMG[ext], 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' });
      return res.end(readFileSync(chemin));
    }
    if (url.pathname === '/api/vie') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write('retry: 2000\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (url.pathname === '/api/action' && req.method === 'POST') {
      let corps = '';
      for await (const bout of req) { corps += bout; if (corps.length > 4000) return repondre(res, 413, { erreur: 'trop long' }); }
      const { id, arg } = JSON.parse(corps || '{}');
      let r;
      try { r = await action(id, arg); } catch (e) { r = e.message || 'erreur'; }
      // null = fait ; texte = refus ou erreur ; objet = fait, avec un message (et parfois une adresse d'image)
      if (typeof r === 'string') return repondre(res, 400, { erreur: r });
      return repondre(res, 200, { ok: true, ...(r || {}) });
    }
    return repondre(res, 404, { erreur: 'inconnu' });
  } catch (e) {
    noter(`ERREUR requête : ${e.message}`);
    try { repondre(res, 500, { erreur: e.message }); } catch {}
  }
});

function navigateur(url) {
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const candidats = [
    ...pf.map((p) => join(p, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    ...pf.map((p) => join(p, 'Google', 'Chrome', 'Application', 'chrome.exe')),
  ];
  const exe = candidats.find((c) => existsSync(c));
  if (!exe) { noter('navigateur : par défaut'); ouvrir(url); return; }
  // profil à part : la fenêtre s'ouvre toujours seule, agrandie, sans onglets ni barre d'adresse
  const profil = join(process.env.LOCALAPPDATA || tmp, 'cardgamepriv-lanceur');
  noter(`navigateur : ${exe}`);
  spawn(exe, [`--app=${url}`, '--start-maximized', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions'],
    { detached: true, stdio: 'ignore' }).unref();
}

async function dejaOuvert() {
  const e = lireJson(etatLanceur);
  if (!e?.port || !e.jeton) return false;
  let ping;
  try {
    const r = await fetch(`http://127.0.0.1:${e.port}/ping`, { signal: AbortSignal.timeout(1500) });
    ping = await r.json();
    if (!ping.lanceur) return false;
  } catch { return false; }
  // (30/11) serveur d'avant la mise à jour automatique (pas de `maj` au ping) : il ne connaît pas l'Admin et ne se
  // relance jamais seul (page bloquée sur « Lecture de la base des joueurs… »), et rouvrir le lanceur le réutilisait
  // tant qu'une fenêtre restait ouverte → on l'arrête et on prend sa place.
  if (!ping.maj) {
    noter(`lanceur déjà ouvert mais d'avant la mise à jour (pid ${e.pid}) : arrêté, nouveau serveur`);
    try { process.kill(e.pid); } catch {}
    for (let i = 0; i < 20; i++) {
      await new Promise((ok) => setTimeout(ok, 200));
      try { await fetch(`http://127.0.0.1:${e.port}/ping`, { signal: AbortSignal.timeout(500) }); } catch { break; }
    }
    return false;
  }
  noter('lanceur déjà ouvert : nouvelle fenêtre sur le même');
  if (!SANS_FENETRE) navigateur(`http://127.0.0.1:${e.port}/?k=${e.jeton}`);
  return true;
}

function fermer() {
  noter('lanceur fermé');
  try { if (lireJson(etatLanceur)?.pid === process.pid) rmSync(etatLanceur); } catch {}
  process.exit(0);
}

async function demarrer() {
  if (!SANS_FENETRE && !RELAIS && await dejaOuvert()) return;
  if (RELAIS) {
    // l'ancien serveur libère le port : quelques essais avant de prendre n'importe lequel (la fenêtre serait perdue)
    for (let essai = 0; essai < 20; essai++) {
      const pris = await new Promise((ok) => {
        const fin = (e) => { serveur.off('listening', bon); ok(!e); };
        const bon = () => { serveur.off('error', fin); ok(true); };
        serveur.once('error', fin);
        serveur.once('listening', bon);
        serveur.listen(port, '127.0.0.1');
      });
      if (pris) break;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  if (!serveur.listening) await new Promise((ok) => {
    serveur.once('error', () => { port = 0; serveur.listen(0, '127.0.0.1', ok); });
    serveur.listen(SANS_FENETRE ? 0 : RELAIS ? port : PORT, '127.0.0.1', ok);
  });
  port = serveur.address().port;
  mkdirSync(tmp, { recursive: true });
  if (!SANS_FENETRE) writeFileSync(etatLanceur, JSON.stringify({ pid: process.pid, port, jeton }));
  noter(`lanceur ouvert (port ${port}, ${moi()}${SANS_FENETRE ? ', essai' : ''})`);

  // le veilleur pousse notre présence (sessions, note) tant que le lanceur ou une session Claude est ouvert
  if (!SANS_FENETRE && !RELAIS) spawn(process.execPath, [join(ici, 'presence.mjs'), '--veille'], { detached: true, stdio: 'ignore', windowsHide: true, cwd: racine }).unref();
  setInterval(relancerSiMisAJour, 5000);

  tourGit(false).then(() => tourGit(true));
  lireSites();
  setTimeout(rafraichirPresence, 300);
  setInterval(() => tourGit(Date.now() - dernierFetch > 110000), 20000);
  setInterval(rafraichirPresence, 40000);
  setInterval(lireSites, 120000);
  setInterval(() => { for (const c of clients) c.write(': vie\n\n'); }, 20000);

  // plus aucune fenêtre depuis 20 s : on s'arrête
  let seulDepuis = Date.now() + 40000;
  setInterval(() => {
    if (clients.size) { seulDepuis = Date.now(); return; }
    if (!SANS_FENETRE && Date.now() - seulDepuis > 20000) fermer();
  }, 5000);

  if (RELAIS) return; // la fenêtre est déjà ouverte : elle se reconnecte seule
  if (!SANS_FENETRE) navigateur(`http://127.0.0.1:${port}/?k=${jeton}`);
  else console.log(`http://127.0.0.1:${port}/?k=${jeton}`);
}

process.on('uncaughtException', (e) => noter(`ERREUR : ${e.stack || e.message}`));
demarrer().catch((e) => { noter(`ERREUR démarrage : ${e.message}`); process.exit(1); });
