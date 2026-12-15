/**
 * (14/12, Hugo) ATELIER DES 6★ — lanceur Claude › Admin › « 6★ à régler » : passe toutes les 6★ du catalogue en revue et
 * note ce qui cloche sur l'image réellement affichée aux joueurs (remplacement du réparateur compris) :
 *   sans   pas d'image                          (carte typographique ou silhouette)
 *   cadre  pas plein écran : posée entière dans un cadre (même règle que paintCoverSubject, imageSubject.ts), ou sujet
 *          détouré sur un décor
 *   flou   trop peu de détails une fois recadrée à la taille de la carte (petite source, ou agrandie) — estimation
 *   detour Pokémon et armes (Valorant, CS) détourés : voulu, listés à part
 *
 *   npx esbuild scripts/atelier-6etoiles.mts --bundle --platform=node --format=esm --packages=external --outfile=.cache/atelier-6etoiles.mjs
 *   node .cache/atelier-6etoiles.mjs            → .cache/atelier-6etoiles.json (lu par outils/lanceur/serveur.mjs, qui lance les deux)
 *
 * Lecture seule, hors ligne (sauf l'index et les images du réparateur, lus sur le site). Mesures gardées d'une fois sur
 * l'autre (clé = fichier + taille + date) : ≈ 1 min la première fois, quelques secondes ensuite.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import FACES from '../src/core/art/faceFocus.json';
import { autoFixOf, setAutoFixes } from '../src/core/art/autoFix';
import { FILL_MAX, PORTRAIT_MAX } from '../src/core/art/imageSubject';
import { ALL_THEMES, artKindOf, artPath, cardFamily, hasArt, isWonderId, thumbPath, type CatalogEntry } from '../src/core/sets/themes';

const SITE = 'https://cardgamepriv.pages.dev';
const INDEX = 'art/auto/fixes-wry-chicken-825.json';
const SORTIE = join('.cache', 'atelier-6etoiles.json');
const MESURES = join('.cache', 'atelier-mesures.json');
const BOT = join('.cache', 'atelier-bot');
const JOURNAL = join('donnees', 'suivi', 'reillustrees.json');
const REVUES = join('donnees', 'suivi', 'revues-images.json');
/** floue (calé à l'œil le 14/12 sur des planches) : largeur utile de la source une fois recadrée, ou détails trop faibles */
const LARGEUR_MIN = 350;
const NETTETE_MIN = 5;
const REV = 1;

interface Mesure { w: number; h: number; n: number; alpha: boolean }
const lire = (f: string) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const mesures: Record<string, Mesure> = lire(MESURES) ?? {};
const nouvelles: Record<string, Mesure> = {};

/** taille + netteté : écart moyen entre la carte (768 × 1072) et elle-même réduite de moitié puis agrandie, rapporté à son contraste */
async function mesurer(f: string): Promise<Mesure> {
  const s = statSync(f);
  const cle = `${REV}|${f.replace(/\\/g, '/')}|${s.size}|${Math.round(s.mtimeMs)}`;
  if (mesures[cle]) return (nouvelles[cle] = mesures[cle]);
  const src = readFileSync(f);
  const m = await sharp(src).metadata();
  const st = m.hasAlpha ? await sharp(src).stats() : null;
  const W = 768, H = 1072;
  const net = await sharp(src).flatten({ background: '#808080' }).resize(W, H, { fit: 'cover' }).greyscale().raw().toBuffer();
  const un = { raw: { width: W, height: H, channels: 1 as const } };
  const petit = await sharp(net, un).resize(W / 2, H / 2, { kernel: 'cubic' }).greyscale().raw().toBuffer();
  const flou = await sharp(petit, { raw: { width: W / 2, height: H / 2, channels: 1 } }).resize(W, H, { kernel: 'cubic' }).greyscale().raw().toBuffer();
  // par blocs de 64 px : une photo au fond flou garde un sujet net → on retient les 10 % de blocs les plus détaillés
  const B = 64, blocs: number[] = [];
  let somme = 0, carre = 0;
  for (let i = 0; i < net.length; i++) { somme += net[i]; carre += net[i] * net[i]; }
  const ecart = Math.sqrt(Math.max(1, carre / net.length - (somme / net.length) ** 2));
  for (let by = 0; by + B <= H; by += B) for (let bx = 0; bx + B <= W; bx += B) {
    let d = 0;
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) d += Math.abs(net[y * W + x] - flou[y * W + x]);
    blocs.push(d / (B * B));
  }
  blocs.sort((a, b) => b - a);
  const haut = blocs.slice(0, Math.ceil(blocs.length / 10));
  const n = (haut.reduce((a, b) => a + b, 0) / haut.length / ecart) * 100;
  return (nouvelles[cle] = { w: m.width ?? 0, h: m.height ?? 0, n: Math.round(n * 100) / 100, alpha: !!st && !st.isOpaque });
}

try {
  const r = await fetch(`${SITE}/${INDEX}?v=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
  if (r.ok) setAutoFixes(await r.json());
} catch { /* hors ligne : images du catalogue */ }

const visage = (p: string) => !!(FACES as unknown as Record<string, unknown>)[p.replace(/^art\//, '')];
async function fichierDe(e: CatalogEntry): Promise<string> {
  const p = artPath(e).split('?')[0];
  for (const base of ['.', '.wt-master']) { const f = join(base, 'public', p); if (existsSync(f)) return f; }
  // posée par le réparateur, ou par l'autre PC : lue sur le site
  const f = join(BOT, p.split('/').pop()!);
  if (existsSync(f)) return f;
  try {
    const r = await fetch(`${SITE}/${p}`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok || !(r.headers.get('content-type') ?? '').startsWith('image/')) return '';
    mkdirSync(BOT, { recursive: true });
    writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    return f;
  } catch { return ''; }
}

const cartes = [];
// les 5★, 6★ et secrètes, plus toute carte ré-illustrée ou déjà notée (À revoir / À refaire montrent aussi les autres étoiles)
const suivies = new Set([...Object.keys(lire(JOURNAL) ?? {}), ...Object.keys(lire(REVUES) ?? {})]);
const file = ALL_THEMES.flatMap((t) => t.cards as CatalogEntry[]).filter((e) => e.rarity === 'mythic' || e.rarity === 'legendary' || e.rarity === 'secret' || suivies.has(e.id));
for (let i = 0; i < file.length; i += 8) {
  cartes.push(...(await Promise.all(file.slice(i, i + 8).map(async (e) => {
    const c = { id: e.id, name: e.name, family: cardFamily(e.id)?.family ?? '', rarity: e.rarity, file: e.file, art: hasArt(e) ? artPath(e).split('?')[0] : '', vig: hasArt(e) ? thumbPath(e).split('?')[0] : '', bot: !!autoFixOf(e.id, e.file), w: 0, h: 0, n: 0, pb: [] as string[] };
    // Merveilles (diorama 3D) et Bébous (gabarit à eux) : jamais dans la liste
    if (isWonderId(e.id) || (e.rarity !== 'mythic' && e.rarity !== 'legendary')) return c; // (16/12) 5★ aussi : onglet « 5★ tirées »
    if (!c.art) { c.pb.push('sans'); return c; }
    const f = await fichierDe(e);
    if (!f) { c.pb.push('absente'); return c; }
    try {
      const m = await mesurer(f);
      Object.assign(c, { w: m.w, h: m.h, n: m.n });
      const a = m.w / m.h;
      if (artKindOf(e) !== 'c' && m.alpha) c.pb.push(/^(pkm|val|cs)-/.test(e.id) ? 'detour' : 'cadre');
      else if (a >= PORTRAIT_MAX && !(a < FILL_MAX && visage(c.art))) c.pb.push('cadre');
      if (!c.pb.includes('detour') && (Math.min(m.w, (m.h * 768) / 1072) < LARGEUR_MIN || m.n < NETTETE_MIN)) c.pb.push('flou');
    } catch { c.pb.push('absente'); }
    return c;
  }))));
}
mkdirSync('.cache', { recursive: true });
writeFileSync(MESURES, JSON.stringify(nouvelles));
writeFileSync(SORTIE, JSON.stringify({ at: Date.now(), cartes }));
const compte: Record<string, number> = {};
for (const c of cartes) for (const p of c.pb) compte[p] = (compte[p] ?? 0) + 1;
console.log(`${cartes.length} cartes`, compte);
