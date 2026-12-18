/**
 * (18/12, Hugo) INSTALLER L'APP (Profil › Paramètres › Affichage) : une icône sur l'écran d'accueil, le jeu en plein écran,
 * et sur iPhone les notifications (elles n'y marchent qu'une fois le jeu installé).
 * Android / ordinateur (Chrome, Edge…) : le navigateur annonce qu'il sait installer (`beforeinstallprompt`), une seule
 * fois au chargement — on garde l'annonce dès le démarrage (`watchInstall`, main.ts) pour l'ouvrir au toucher du bouton.
 * iPhone / iPad : pas d'annonce possible, on explique le geste (Partager › Sur l'écran d'accueil).
 */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());

/** déjà lancé depuis l'écran d'accueil (ou en application installée) */
export function installed(): boolean {
  return (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || (navigator as { standalone?: boolean }).standalone === true;
}

export const isIos = (): boolean => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** le navigateur sait installer d'un toucher (Android, Chrome / Edge ordinateur) */
export const canPrompt = (): boolean => !!deferred;

let watching = false;
export function watchInstall(): void {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // pas de bandeau du navigateur : le bouton est dans les Paramètres
    deferred = e as InstallPrompt;
    ping();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    ping();
  });
}

/** ouvre la fenêtre d'installation du navigateur ; vrai si le joueur a accepté */
export async function promptInstall(): Promise<boolean> {
  const d = deferred;
  if (!d) return false;
  deferred = null; // une annonce ne sert qu'une fois
  await d.prompt();
  const { outcome } = await d.userChoice;
  ping();
  return outcome === 'accepted';
}

export function onInstallChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
