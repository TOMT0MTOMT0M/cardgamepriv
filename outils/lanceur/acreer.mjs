// Admin › 🆕 À créer (14/12, Hugo) : cartes qui n'existent pas encore dans le jeu et attendent une image.
// Liste : donnees/futures-cartes-a-chercher/cartes.json (scripts/futures/recolte.py). Images posées : images/<id>.<ext>, sur ce
// PC seulement (pas versionné). Décisions (étoiles changées, image validée, carte écartée) : decisions.json, versionné.
// Rien ne part chez les joueurs d'ici : les cartes validées entrent dans le jeu par un patch.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' };
export const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif' };
const MAX = 12 << 20;

/** le vrai type d'après les premiers octets (l'en-tête d'un site ou d'un fichier peut mentir) */
function typeDe(b) {
  if (b.length < 12) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b.toString('latin1', 0, 3) === 'GIF') return 'image/gif';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (b.toString('latin1', 4, 8) === 'ftyp' && /avi[fs]/.test(b.toString('latin1', 8, 12))) return 'image/avif';
  return null;
}

export function creerACreer(racine, moi) {
  const dossier = join(racine, 'donnees', 'futures-cartes-a-chercher');
  const images = join(dossier, 'images');
  const fDecisions = join(dossier, 'decisions.json');
  const lire = (f, vide) => { if (!existsSync(f)) return vide; return JSON.parse(readFileSync(f, 'utf8')); };
  const cartes = () => lire(join(dossier, 'cartes.json'), []);
  const fichiers = () => {
    const m = new Map();
    try { for (const f of readdirSync(images)) { const x = /^(.+)\.(png|jpe?g|webp|avif|gif)$/i.exec(f); if (x) m.set(x[1], f); } } catch {}
    return m;
  };
  const connue = (id) => typeof id === 'string' && cartes().some((c) => c.id === id);
  function decider(id, patch) {
    if (!connue(id)) return 'Carte inconnue';
    const d = lire(fDecisions, {});
    const v = { ...(d[id] || {}), ...patch, par: moi(), t: Math.floor(Date.now() / 1000) };
    for (const k of Object.keys(v)) if (v[k] === null) delete v[k];
    d[id] = v;
    const tmp = `${fDecisions}.tmp`;
    writeFileSync(tmp, JSON.stringify(d, null, 1));
    renameSync(tmp, fDecisions);
    return null;
  }
  function poserImage(id, octets) {
    if (!connue(id)) return 'Carte inconnue';
    const type = typeDe(octets);
    if (!type) return 'Ce n’est pas une image (png, jpg, webp, avif ou gif)';
    if (octets.length > MAX) return 'Image trop lourde (12 Mo max)';
    mkdirSync(images, { recursive: true });
    const avant = fichiers().get(id);
    const nom = `${id}.${EXT[type]}`;
    writeFileSync(join(images, nom), octets);
    if (avant && avant !== nom) rmSync(join(images, avant));
    // posée à la main = choisie par la personne : validée tout de suite
    return decider(id, { ok: 1, main: 1, non: null });
  }
  return {
    etat() {
      const f = fichiers(), d = lire(fDecisions, {});
      return cartes().map((c) => {
        const x = d[c.id] || {};
        // date du fichier dans l'adresse : une image remplacée (Gemini, même nom) n'est pas servie depuis le cache
        let v = 0;
        try { if (f.has(c.id)) v = Math.round(statSync(join(images, f.get(c.id))).mtimeMs); } catch {}
        return { ...c, s: x.s || c.s, s0: c.s, img: f.get(c.id) || '', v, ok: !!x.ok && f.has(c.id), main: !!x.main, non: !!x.non };
      });
    },
    image(nom) {
      if (!/^[a-z0-9][a-z0-9_-]{1,120}\.(png|jpe?g|webp|avif|gif)$/i.test(nom)) return null;
      const f = join(images, nom);
      return existsSync(f) ? { type: TYPES[nom.split('.').pop().toLowerCase()], octets: readFileSync(f) } : null;
    },
    poserImage,
    async lien(id, url) {
      const u = String(url || '').trim();
      if (!/^https?:\/\/\S+$/i.test(u)) return 'Colle un lien d’image (http…)';
      const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/*' } });
      if (!r.ok) return `Le site refuse (${r.status}) : copie l’image et colle-la avec Ctrl+V`;
      if (Number(r.headers.get('content-length') || 0) > MAX) return 'Image trop lourde (12 Mo max)';
      return poserImage(id, Buffer.from(await r.arrayBuffer()));
    },
    /** geste : ok · refuser (l'image trouvée est mauvaise) · ecarter (carte inutile) · remettre · etoiles */
    geste(a) {
      const id = a?.id;
      if (a?.g === 'ok') return fichiers().has(id) ? decider(id, { ok: 1, non: null }) : 'Pas d’image sur cette carte';
      if (a?.g === 'ecarter') return decider(id, { non: 1, ok: null });
      if (a?.g === 'remettre') return decider(id, { non: null, ok: null });
      if (a?.g === 'etoiles') return Number.isInteger(a.s) && a.s >= 1 && a.s <= 6 ? decider(id, { s: a.s }) : 'De 1 à 6 étoiles';
      if (a?.g === 'refuser') {
        if (!connue(id)) return 'Carte inconnue';
        const f = fichiers().get(id);
        if (f) { const ref = join(dossier, 'images', 'refusees'); mkdirSync(ref, { recursive: true }); renameSync(join(images, f), join(ref, f)); }
        return decider(id, { ok: null, main: null, refusee: 1 });
      }
      return 'Geste inconnu';
    },
  };
}
