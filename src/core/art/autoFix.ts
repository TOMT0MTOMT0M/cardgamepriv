/**
 * (30/11) IMAGES CORRIGÉES PAR LE RÉPARATEUR AUTOMATIQUE (convex/imageAgentRun.ts).
 *
 * L'agent pose la nouvelle illustration dans R2 (`art/auto/…`) et réécrit un petit index par base Convex
 * (`art/auto/fixes-<déploiement>.json`) ; le jeu le lit au démarrage (src/game/autoFixLoad.ts) et le range ici.
 * `artPath` / `thumbPath` / `hasArt` (themesCore.ts) passent par `autoFixOf` : une carte remplacée montre la nouvelle
 * image partout (collection, ouverture, 3D, échanges), sous une NOUVELLE adresse (jamais de vieux cache).
 *
 * Un remplacement ne vaut que tant que le catalogue a toujours le fichier qu'il remplace (`p`) : une ré-illustration à la
 * main (scripts/reillustrer.py) passe donc toujours devant, sans rien à nettoyer.
 * Module sans dépendance : aussi chargé par le serveur Convex (via themesCore), où la table reste vide.
 */
export interface AutoFix {
  /** illustration et miniature, chemins sous art/ */
  f: string;
  t: string;
  /** fichier du catalogue remplacé */
  p: string;
  /** 'c' image pleine, 'i' artwork détouré */
  a: 'c' | 'i';
}

const FIXES = new Map<string, AutoFix>();
const listeners = new Set<(ids: string[]) => void>();

/** remplacement en vigueur pour une carte (dont le fichier du catalogue est `file`) */
export function autoFixOf(id: string, file: string): AutoFix | undefined {
  const f = FIXES.get(id);
  return f && f.p === file ? f : undefined;
}

/** installe l'index lu dans R2 ; prévient les abonnés des cartes qui changent */
export function setAutoFixes(raw: unknown): void {
  const src = (raw as { fixes?: Record<string, unknown> } | null)?.fixes;
  if (!src || typeof src !== 'object') return;
  const next = new Map<string, AutoFix>();
  for (const [id, v] of Object.entries(src)) {
    if (!Array.isArray(v) || typeof v[0] !== 'string' || typeof v[1] !== 'string' || typeof v[2] !== 'string') continue;
    if (!v[0].startsWith('auto/') || !v[1].startsWith('auto/') || v[0].includes('..') || v[1].includes('..')) continue;
    next.set(id, { f: v[0], t: v[1], p: v[2], a: v[3] === 'i' ? 'i' : 'c' });
  }
  const changed: string[] = [];
  for (const id of new Set([...FIXES.keys(), ...next.keys()])) {
    const a = FIXES.get(id), b = next.get(id);
    if (a?.f !== b?.f || a?.p !== b?.p) changed.push(id);
  }
  FIXES.clear();
  next.forEach((v, k) => FIXES.set(k, v));
  if (changed.length) listeners.forEach((cb) => cb(changed));
}

export function onAutoFixes(cb: (ids: string[]) => void): void {
  listeners.add(cb);
}
