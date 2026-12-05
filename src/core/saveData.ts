/**
 * (05/12, Hugo) ÉCONOMIE DE DONNÉES : réglage du joueur (Profil › Paramètres › Hors connexion, surtout au téléphone),
 * ou celui du navigateur / un réseau 2G. Rien ne se précharge d'avance (pages, illustrations, paliers du paquet hors
 * connexion, pleine définition) : chaque image se charge à l'écran, en miniature dans les listes.
 */
const KEY = 'bebou.saveData';

export function saveDataPref(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setSaveDataPref(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* stockage plein ou bloqué : le réglage reste celui de la session */
  }
}

/** économie de données voulue (réglage du joueur ou du navigateur), ou réseau 2G */
export function saveData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return saveDataPref() || !!c?.saveData || /2g/.test(c?.effectiveType ?? '');
}
