import { setAutoFixes } from '../core/art/autoFix';
import { siteUrl } from '../core/siteRoot';

/**
 * (30/11) Lit l'index des images corrigées par le réparateur automatique (src/core/art/autoFix.ts) : un petit JSON
 * dans R2, propre à la base Convex du jeu (prod ou staging), servi par functions/art. L'adresse change toutes les
 * 5 minutes (`?v=` : immuable pour le navigateur et Cloudflare), donc au plus une lecture par 5 min et par joueur,
 * et AUCUNE lecture Convex. Relu quand le jeu revient au premier plan après 10 minutes.
 * Pas d'index (aucune image corrigée encore, démo, erreur réseau) : rien ne change.
 */
let lastAt = 0;

export async function loadAutoFixes(convexUrl: string | undefined): Promise<void> {
  const dep = /^https?:\/\/([a-z0-9-]+)\./i.exec(convexUrl?.trim() ?? '')?.[1];
  if (!dep) return;
  lastAt = Date.now();
  try {
    const r = await fetch(siteUrl(`art/auto/fixes-${dep}.json?v=${Math.floor(Date.now() / 300_000)}`));
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return;
    setAutoFixes(await r.json());
  } catch {
    /* pas d'index : images du catalogue */
  }
}

export function watchAutoFixes(convexUrl: string | undefined): void {
  void loadAutoFixes(convexUrl);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastAt > 10 * 60_000) void loadAutoFixes(convexUrl);
  });
}
