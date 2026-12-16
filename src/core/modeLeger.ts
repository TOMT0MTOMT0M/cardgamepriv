/**
 * (16/12, Hugo + Tom) MODE LÉGER : réglage du joueur, au téléphone seulement (Profil › Paramètres › Affichage), coupé
 * par défaut. Pour les vieux téléphones : la 3D est rendue moins fine (×1,5 au plus, peut descendre à ×1), plus aucun
 * flou derrière les menus, les décors en boucle (cadres et fonds du profil, rayons, reflets) sont figés. Cartes,
 * raretés, animations des 6★ et sons ne changent pas. Mémorisé sur l'appareil (`bebou.leger`).
 */
const KEY = 'bebou.leger';
/** déjà proposé une fois sur cet appareil (`proposerLeger`) */
const KEY_PROPOSE = 'bebou.legerPropose';

const coarse = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** le réglage existe sur cet appareil (téléphone, tablette) ; sur ordinateur jamais */
export const legerDispo = (): boolean => coarse();

export function legerPref(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** mode léger en marche (réglage du joueur ET appareil tactile, ou `?leger` pour les mesures) */
export function leger(): boolean {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('leger')) return true;
  return legerDispo() && legerPref();
}

const listeners = new Set<(on: boolean) => void>();
/** prévenu à chaque changement du réglage (la 3D change de définition au prochain moment calme) */
export function onLegerChange(f: (on: boolean) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export function setLegerPref(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* stockage plein ou bloqué : le réglage reste celui de la session */
  }
  appliquerLeger();
  for (const f of listeners) f(leger());
}

/** pose (ou retire) la classe `leger` sur <html> : le CSS fige les décors et retire les flous */
export function appliquerLeger(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('leger', leger());
}

/** vrai une seule fois par appareil : le jeu peut proposer le mode léger (téléphone qui rame, réglage coupé) */
export function proposerLeger(): boolean {
  if (!legerDispo() || legerPref()) return false;
  try {
    if (localStorage.getItem(KEY_PROPOSE)) return false;
    localStorage.setItem(KEY_PROPOSE, '1');
    return true;
  } catch {
    return false;
  }
}
